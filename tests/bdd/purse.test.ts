import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { comesAlone, comesAt, kindOf, KINDS, type GuestKind } from '@/data/guests'
import { DISHES } from '@/data/menu'
import { yen } from '@/data/osaka'
import { besidesWay, findItem, HOUSE_DISHES, MENU_MIN, partName, recipeKey, signature, type Entry, type Seasoning } from '@/data/recipes'
import { TREAT_ORDER, TREAT_SEEN, TREAT_SERVED } from '@/data/treatLines'
import { dishCap, FLOW_KINDS, wantOf } from '@/game/guests/flow'
import { nameFor, isTreat, LOOK_WITHIN, OCCASION_OF, occasionOf, SEEN_SAYS, SERVED_SAYS, TREAT_IDS, treatIn, treatPull, TREATS_MOST, treatsOf, whoLooks, whoSpeaks, type Occasion } from '@/game/guests/purse'
import { likes, worthTo } from '@/game/guests/tastes'
import { entryPull, mainPull, pickOrders, takesAt } from '@/game/kitchen/orderPick'
import { sideAllowed } from '@/game/kitchen/station'
import { trialIdeas } from '@/game/kitchen/research'
import { platterHolds } from '@/game/service/plateSize'
import { mixFirst, standardsFirst } from '@/game/kitchen/menuMix'
import { costOf, DEAR_HAND, dearGood, fairPrice, menuPrice, partCost } from '@/game/money/economy'
import { GRILL_SEATS } from '@/shops/grill/bar'
import { treatServed, type Whereabouts } from '@/shops/grill/guestbar/treatServed'
import { sayingNow, sayOver, unsayOver } from '@/ui/kit/speechStore'
import { AGE_PER_GAME_MIN, ageFresh, INEDIBLE } from '@/game/stock/freshness'
import { GAZE } from '@/game/world/shopState'

// (item 2024, the owner's 「這邊的品項加入一下，價格也參考下」: the lobster at ¥19,800 and the kinki at ¥14,300: who has one, how often, and what the shop makes of it)

/** a small seeded random (mulberry32): the same every run */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const grill = DISHES.find((x) => x.id === 'grilledfish')!
/** a dish on the menu as the kitchen puts it up: `Potato|salt+miso` */
const dish = (id: string, dabs: Seasoning[]): Entry => {
  const item = findItem(grill, id)!, on = signature(dabs)
  const part = { id, dabs: on, name: partName(item, item.name, id, on, 'zh', 'grill'), ja: partName(item, item.name, id, on, 'ja', 'grill') }
  return { key: recipeKey(id, on), shop: 'grilledfish', name: part.name, ja: part.ja, price: menuPrice(grill, part), parts: [part] }
}
const LOBSTER = dish('IseEbi', ['salt']), KINKI = dish('Kinki', ['salt'])
/** the kitchen's own menu of forty, as makeMenu makes it up (nothing dear in it) */
const forty = (rand: () => number): Entry[] => {
  const pool = trialIdeas(grill).filter((x) => !dearGood(x.id)).map((x) => ({ ...x, pick: x.taste + rand() * 18 })).sort((a, b) => b.pick - a.pick)
  const per = new Map<string, number>()
  const chosen = pool.filter((x) => { const n = per.get(x.id) ?? 0; if (n >= 2) return false; per.set(x.id, n + 1); return true })
  return mixFirst(standardsFirst(chosen, []), [], MENU_MIN.grilledfish ?? 1).slice(0, 40).map((x) => dish(x.id, x.dabs))
}
/** those who sit down in a night of the shop's, in the order they come (their numbers), about thirty: by the kinds the hours bring (data/guests) */
const HOURS = [16.6, 17, 17.3, 17.7, 18, 18.2, 18.5, 18.8, 19, 19.2, 19.4, 19.7, 20, 20.2, 20.5, 20.8, 21, 21.3, 21.7, 22, 22.4, 22.8, 23.2, 23.6, 24, 24.4, 24.8, 25.2].map((h) => Math.round(h * 60) % 1440)
const sat = (rand: () => number) => HOURS.map((m) => { for (;;) { const id = 1 + Math.floor(rand() * 9e6); if (comesAt(id, m) && comesAlone(id, m)) return id } })

type Night = { food: number; treats: string[]; spoiled: number }
/** one night's orders at the bar off `menu`: every customer's own rolls the same whatever's on it */
const night = (menu: readonly Entry[], ids: readonly number[], day: number, stars: number | null, have: Record<string, number>): Night => {
  const flow = FLOW_KINDS[day % FLOW_KINDS.length], had = new Map<number, string>()
  let food = 0
  for (const id of ids) {
    const rand = rng(id * 7 + day), kind = kindOf(id).kind, orders: string[] = []
    const treat = () => treatPull({ id, day, stars, seated: true, treated: had.has(id), had: had.size })
    const want = Math.min(Math.max(1, wantOf(flow, rand(), rand())), dishCap(false))
    // (the same dishes whether or not they've one of the dear ones first: that one's picked first, by its own roll)
    pickOrders(menu, want, (e) => {
      const dear = treatIn(e.parts)
      if (dear && (!treat() || !(have[e.parts[0].id] > 0))) return false
      if (!platterHolds(orders, e.parts.map((p) => p.id))) return false
      if (!sideAllowed(orders, e.parts.map((p) => p.id), true)) return false
      if (rand() > takesAt(e.price, worthTo(id, fairPrice(e)))) return false
      orders.push(...e.parts.map((p) => p.id))
      if (dear) { had.set(id, e.parts[0].id); have[e.parts[0].id]-- }
      food += e.price - e.parts.reduce((n, p) => n + partCost(grill, p), 0)
      return true
    }, rand, (e) => (treatIn(e.parts) ? treat() : entryPull(e) * likes(kind, e.parts, e.price) * mainPull(orders, e.parts)))
  }
  return { food, treats: [...had.values()], spoiled: 0 }
}
/** `nights` in a row with the two of them on the menu as well as the forty, and the same nights without: one of each kept in (bought when there's none, with ten times its cost in hand), gone off after its time */
const run = (nights: number, stars: number | null, seed: number, cash = 200000) => {
  const rand = rng(seed), more: number[] = [], lobsters: number[] = [], kinkis: number[] = []
  let lost = 0
  const fresh: Record<string, number> = { IseEbi: 100, Kinki: 100 }, have: Record<string, number> = { IseEbi: 0, Kinki: 0 }
  const plain = forty(rng(seed + 1)), both = [...plain, LOBSTER, KINKI]
  for (let d = 0; d < nights; d++) {
    const ids = sat(rand), without = night(plain, ids, d, stars, {})
    for (const id of ['IseEbi', 'Kinki']) if (!have[id] && cash >= DEAR_HAND * costOf(findItem(grill, id)!)) { have[id] = 1; fresh[id] = 100 }
    const withThem = night(both, ids, d, stars, have)
    let waste = 0
    // (a day's ageing in the case; past eating, thrown out)
    for (const id of ['IseEbi', 'Kinki']) {
      if (!have[id]) continue
      fresh[id] = ageFresh(id, fresh[id], 1440 * AGE_PER_GAME_MIN)
      if (fresh[id] < INEDIBLE) { have[id] = 0; waste += costOf(findItem(grill, id)!) }
    }
    lost += waste
    more.push(withThem.food - without.food - waste)
    lobsters.push(withThem.treats.filter((t) => t === 'IseEbi').length)
    kinkis.push(withThem.treats.filter((t) => t === 'Kinki').length)
  }
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
  return { more: mean(more), most: Math.max(...more), least: Math.min(...more), lobsters: mean(lobsters), kinkis: mean(kinkis), any: mean(lobsters.map((n, i) => Number(n + kinkis[i] > 0))),
    each: Math.max(...lobsters.map((n, i) => n + kinkis[i])), lost: lost / nights }
}

feature('伊勢龍蝦、喜知次是誰點的（第 2024 項）', () => {
  scenario('點得起的是談成案子的上班族、慶祝的、熟客老饕、觀光客；小孩與學生從來不點', ({ given, then, and, but }) => {
    const NEVER: GuestKind[] = ['kid', 'kidGirl', 'schoolboy', 'schoolgirl', 'collegeStudent', 'delinquent', 'policeOfficer', 'postman', 'monk']
    given('一家四顆星的店，來過的六萬位客人、三個晚上', (w) => {
      w.by = new Map<GuestKind, { n: number; on: number; what: Set<Occasion> }>()
      for (let id = 1; id <= 60000; id++) for (let day = 0; day < 3; day++) {
        const k = kindOf(id).kind, o = occasionOf(id, day, 4), s = w.by.get(k) ?? { n: 0, on: 0, what: new Set() }
        s.n++
        if (o) { s.on++; s.what.add(o) }
        w.by.set(k, s)
      }
    })
    then('小孩、學生、值勤的，一次都沒有', (w) => { for (const k of NEVER) { expect(w.by.get(k).n, k).toBeGreaterThan(1000); expect(w.by.get(k).on, k).toBe(0) } })
    and('上班族是談成案子，粉領與太太是慶祝，大叔與阿公是犒賞自己，觀光客是專程來吃', (w) => {
      for (const [k, o] of [['salaryman', 'host'], ['officeLady', 'celebrate'], ['uncle', 'regular'], ['foreignTourist', 'traveller']] as const) expect([...w.by.get(k).what], k).toEqual([o])
    })
    and('每一種都是一百位裡幾位，跟訂的差不多', (w) => {
      for (const [k, [, share]] of Object.entries(OCCASION_OF)) { const s = w.by.get(k as GuestKind); expect(Math.abs(s.on / s.n - share), k).toBeLessThan(0.02) }
    })
    but('同一位客人同一晚問幾次都一樣', () => { for (let id = 1; id < 400; id++) expect(occasionOf(id, 9, 4)).toBe(occasionOf(id, 9, 4)) })
  })

  scenario('店的名聲不到三顆星，沒有人會點', ({ then, and }) => {
    then('兩顆半、還沒有評價：都是零', () => {
      expect(nameFor(2.5)).toBe(0)
      expect(nameFor(null)).toBe(0)
      for (let id = 1; id < 5000; id++) { expect(occasionOf(id, 1, 2.5)).toBeNull(); expect(occasionOf(id, 1, null)).toBeNull() }
    })
    and('三顆星有一些，三顆半快一倍，四顆星全部，四顆六以上再多一點', () => {
      expect(nameFor(3)).toBeCloseTo(0.4)
      expect(nameFor(3.5)).toBeCloseTo(0.9)
      expect(nameFor(4)).toBe(1)
      expect(nameFor(4.8)).toBeGreaterThan(1)
    })
  })

  scenario('一晚最多一兩份，外帶不點，一個人只點一份', ({ given, then, and }) => {
    given('一位今天有好事的客人', (w) => { w.id = 1; while (!occasionOf(w.id, 5, 4)) w.id++ })
    then('坐著、還沒點過、今晚不到兩份：會點', (w) => { expect(treatPull({ id: w.id, day: 5, stars: 4, seated: true, treated: false, had: TREATS_MOST - 1 })).toBeGreaterThan(100) })
    and('外帶、點過了、今晚已經兩份：都不點', (w) => {
      const o = { id: w.id, day: 5, stars: 4, seated: true, treated: false, had: 0 }
      expect(treatPull({ ...o, seated: false })).toBe(0)
      expect(treatPull({ ...o, treated: true })).toBe(0)
      expect(treatPull({ ...o, had: TREATS_MOST })).toBe(0)
    })
    and('隔天重新算', () => { treatsOf(3).set(7, 'host'); expect(treatsOf(3).size).toBe(1); expect(treatsOf(4).size).toBe(0) })
  })

  scenario('三百個晚上：菜單多了這兩道，平均一晚多賺八百到兩千', ({ given, when, then, and }) => {
    given('四顆星的店，一晚二十八位坐下來，菜單是廚房排的四十道', () => {})
    when('同樣的客人，菜單有沒有這兩道各跑一次，三家店、每家三百晚', (w) => {
      w.all = [11, 23, 37].map((s) => run(300, 4, s))
      const mean = (f: (r: ReturnType<typeof run>) => number) => w.all.reduce((n: number, r: ReturnType<typeof run>) => n + f(r), 0) / w.all.length
      w.r = { more: mean((r) => r.more), most: Math.max(...w.all.map((r: ReturnType<typeof run>) => r.most)), least: Math.min(...w.all.map((r: ReturnType<typeof run>) => r.least)), lobsters: mean((r) => r.lobsters),
        kinkis: mean((r) => r.kinkis), any: mean((r) => r.any), lost: mean((r) => r.lost), each: Math.max(...w.all.map((r: ReturnType<typeof run>) => r.each)) }
      if (process.env.PURSE_OUT) require('node:fs').writeFileSync(process.env.PURSE_OUT, JSON.stringify({ r: w.r, all: w.all, by: [3, 3.3, 3.5, 3.8, 4, 4.7].map((s) => [s, run(300, s, 11), run(300, s, 23)]) }, null, 1))
    })
    then('平均一晚多賺 NT$800 到 2,000（扣掉壞掉丟的）', (w) => { expect(w.r.more).toBeGreaterThan(800); expect(w.r.more).toBeLessThan(2000) })
    and('名聲普通（三顆半）也在這個範圍；只有三顆星就不划算', () => {
      const plain = [run(300, 3.5, 11).more], low = run(200, 3, 11).more
      for (const m of plain) { expect(m).toBeGreaterThan(800); expect(m).toBeLessThan(2000) }
      expect(low).toBeLessThan(200)
    })
    and('最好的一晚也不過多賺五千', (w) => { expect(w.r.most).toBeLessThan(5000) })
    and('兩三晚看得到一次，一晚不超過兩份', (w) => { expect(1 / w.r.any).toBeGreaterThan(1.3); expect(1 / w.r.any).toBeLessThan(3); expect(w.r.each).toBeLessThanOrEqual(TREATS_MOST) })
    and('兩顆半星的店進了貨也沒人點，壞掉是虧的', () => { const r = run(120, 2.5, 7); expect(r.lobsters + r.kinkis).toBe(0); expect(r.more).toBeLessThan(0) })
  }, 60000)

  scenario('上桌時旁邊的人轉頭看', ({ then, and }) => {
    const stools = GRILL_SEATS.map((s, seat) => ({ id: seat, x: s.stool.x, z: s.stool.z })), round = (seat: number) => whoLooks(stools[seat], seat, stools)
    then('左右三個位子以內的，最近的先看', () => {
      const l = round(2)
      expect(l.map((x) => x.id).slice(0, 2).sort()).toEqual([1, 3])
      expect(l[0].after).toBeLessThan(l[1].after)
      expect(l.length).toBeGreaterThanOrEqual(4)
      const gap = Math.hypot(stools[1].x - stools[0].x, stools[1].z - stools[0].z)
      expect(LOOK_WITHIN / gap).toBeGreaterThan(3)
      expect(LOOK_WITHIN / gap).toBeLessThan(4)
    })
    and('照椅子的位置算，不照號碼：5 號與 6 號隔著廚房，10 號與 1 號在轉角是鄰座', () => {
      expect(round(4).map((x) => x.id)).not.toContain(5)
      expect(round(5).map((x) => x.id)).not.toContain(4)
      expect(round(9).map((x) => x.id)).toContain(0)
      expect(round(0).map((x) => x.id)).toContain(9)
    })
    and('點的人先說，旁邊的人都轉過頭了才有一個開口；正在講別的話的不搶著說', () => {
      const l = GRILL_SEATS.map((_, seat) => round(seat)).sort((a, b) => b.length - a.length)[0]
      expect(SERVED_SAYS).toBeLessThan(l[0].after + 100)
      expect(SEEN_SAYS).toBeGreaterThan(l.at(-1)!.after)
      expect(whoSpeaks([2, 4, 6], (id) => id === 2)).toBe(4)
      expect(whoSpeaks([2, 4, 6], () => true)).toBe(2)
      expect(whoSpeaks([], () => false)).toBeUndefined()
    })
    and('點的時候、看的時候、上桌的時候，三語各兩三句，該填的都填得到', () => {
      const pools = [...Object.values(TREAT_ORDER), TREAT_SEEN, TREAT_SERVED]
      for (const p of pools) for (const lang of ['zh', 'ja', 'en'] as const) { expect(p[lang].length).toBeGreaterThanOrEqual(2); expect(p[lang].length).toBeLessThanOrEqual(3) }
      for (const p of Object.values(TREAT_ORDER)) for (const l of [...p.zh, ...p.ja, ...p.en]) expect(l).toContain('{l}')
      for (const l of [...TREAT_SEEN.zh, ...TREAT_SEEN.ja, ...TREAT_SEEN.en]) expect(l).toContain('{d}')
    })
  })
  // (seen in the shop: neither line ever was. The one it's for had begun their last dish, so counted as done with it and not asked; and the neighbour's was put away for the staff's six)
  scenario('這兩句話真的看得到', ({ given, when, then, and }) => {
    given('一位客人的喜知次端到面前，同一邊坐了兩位，隔壁那位正在講別的事', (w) => {
      vi.useFakeTimers()
      vi.stubGlobal('window', globalThis)
      w.up = []
      sayOver(702, { key: 1, text: '今天好熱', ms: 9000 })
    })
    when('放下來', async (w) => {
      treatServed({ dish: 'Kinki', name: '喜知次', guest: 701, seat: 4, at: { x: 0, y: 1, z: 0 }, near: [{ id: 701, seat: 4 }, { id: 702, seat: 3 }, { id: 703, seat: 2 }, { id: 704, seat: 5 }, { id: 705, seat: -1 }], lang: 'zh', where: () => 'here', whole: () => true })
      for (const ms of [SERVED_SAYS + 50, SEEN_SAYS]) { await vi.advanceTimersByTimeAsync(ms); w.up = [701, 703, 704, 705].flatMap((id) => { const s = sayingNow(id); return s ? [{ id, text: s.text, rare: !!s.rare }] : [] }) }
    })
    then('點的人與另一位各說一句，後者說得出是哪一道', (w) => {
      expect(w.up.map((x: { id: number }) => x.id)).toEqual([701, 703])
      expect(TREAT_SERVED.zh).toContain(w.up[0].text)
      expect(w.up[1].text).toContain('喜知次')
      expect(sayingNow(702)?.text).toBe('今天好熱')
    })
    and('排在店裡其他人的話前面，讀完就收掉', async (w) => {
      expect(w.up.every((x: { rare: boolean }) => x.rare)).toBe(true)
      await vi.advanceTimersByTimeAsync(12000)
      expect([sayingNow(701), sayingNow(703)]).toEqual([undefined, undefined])
      unsayOver(702, 1)
    })
    // (seen in the shop, three servings of four: up for a drink, or out of the toilet, as it was set down, and nothing said of it at all)
    and('端來的時候兩個人都去拿飲料了：先不說，回到位子上才看、才說', async (w) => {
      w.off = new Set([711, 712])
      treatServed({ dish: 'IseEbi', name: '伊勢龍蝦', guest: 711, seat: 4, at: { x: 0, y: 1, z: 0 }, near: [{ id: 711, seat: 4 }, { id: 712, seat: 3 }], lang: 'zh', where: (id) => (w.off.has(id) ? 'off' : 'here'), whole: () => true })
      await vi.advanceTimersByTimeAsync(6000)
      expect([sayingNow(711), sayingNow(712), GAZE.has(712)]).toEqual([undefined, undefined, false])
      w.off.clear()
      await vi.advanceTimersByTimeAsync(300)
      expect(TREAT_SERVED.zh).toContain(sayingNow(711)?.text)
      expect([sayingNow(712), GAZE.has(712)]).toEqual([undefined, true])
      await vi.advanceTimersByTimeAsync(1500)
      expect(sayingNow(712)?.text).toContain('伊勢龍蝦')
      await vi.advanceTimersByTimeAsync(12000)
    })
    and('已經吃掉一截、或人走了，就不說了', async () => {
      const how = { eaten: false }, serve = (guest: number, by: number, where: (id: number) => Whereabouts) =>
        treatServed({ dish: 'IseEbi', name: '伊勢龍蝦', guest, seat: 4, at: { x: 0, y: 1, z: 0 }, near: [{ id: guest, seat: 4 }, { id: by, seat: 3 }], lang: 'zh', where, whole: () => !how.eaten })
      serve(721, 722, (id) => (id === 721 ? 'gone' : 'off'))
      await vi.advanceTimersByTimeAsync(3000)
      how.eaten = true
      await vi.advanceTimersByTimeAsync(70000)
      expect([sayingNow(721), sayingNow(722), vi.getTimerCount()]).toEqual([undefined, undefined, 0])
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })
  })
  scenario('哪些算大菜：伊勢龍蝦與喜知次，別的都不是', ({ then, and }) => {
    then('五千日圓以上的只有這兩道', () => {
      expect([...TREAT_IDS].sort()).toEqual(['IseEbi', 'Kinki'])
      expect(isTreat(yen(2800))).toBe(false)
      expect(KINDS.length).toBeGreaterThan(20)
      expect(HOUSE_DISHES).toHaveLength(5)
      expect(besidesWay('IseEbi', ['salt'])).toEqual([])
    })
    and('平常的菜組成的大套餐，加起來過了五千也照平常賣；裡面有龍蝦的套餐才算', () => {
      const set = (...of: Entry[]) => ({ ...of[0], parts: of.flatMap((e) => e.parts) }), big = set(dish('Nodoguro', ['salt']), dish('Nodoguro', ['wasabi']), dish('Gindara', ['miso']))
      expect(isTreat(fairPrice(big))).toBe(true)
      expect(treatIn(big.parts)).toBe(false)
      expect(treatIn(set(dish('Yakitori', ['salt']), LOBSTER).parts)).toBe(true)
    })
  })
})
