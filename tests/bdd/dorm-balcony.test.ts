import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { sinceTen, washAt, washDay } from '@/game/staff/dormWash'
import { BALCONY, BODY_R, CUSHIONS, DOORWAY, SPOTS, STAIR_TOP, WASH_ALL, alongLine, clearAt, lengthOfWay, lineAt, spotAt, stepAlong, wayBetween, type Pt, type SpotId } from '@/game/staff/dormPlaces'
import { armful, askIn, askOut, callAway, doorway, enterHome, leaveHome, newDay, newHome, setAct, stepHome, type Home, type HomeCtx } from '@/game/staff/dormHome'
import { AIR, BRING, SOLO_ACTS, weightOf, type HomeNow } from '@/game/staff/dormActs'
import { POLE, homePose, newPose, type PoseIn } from '@/game/staff/dormPoses'

// (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」)
const DT = 1 / 20, DRY = () => 0
const from = (at: number, to = 1e9) => (_: number, m: number) => (m >= at && m < to ? 0.6 : 0)
const ctxOf = (over: Partial<HomeCtx> = {}): HomeCtx => ({ minute: 11 * 60, of: () => ({ nature: 'gentle', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false, rain: 0, ...over })
function homeOf(seed: number, ctx: HomeCtx, ids: readonly string[], rain: (day: number, minute: number) => number = DRY) {
  const h = newHome(seed)
  newDay(h, 3, ctx.minute, washDay(3, rain), ctx.stays)
  for (const [k, id] of ids.entries()) enterHome(h, id, k, null, ctx)
  return h
}
/** the clock and the room on together (a second a minute), what's looked at each step */
function run(h: Home, ctx: HomeCtx, s: number, rain: (day: number, minute: number) => number, each: (t: number) => void) {
  for (let t = 0; t < s; t += DT) { ctx.minute += DT; ctx.rain = rain(3, ctx.minute); stepHome(h, DT, ctx); each(t) }
}
/** (item 2031: in the machine of a morning, in its basket once it's been taken out) */
const inBasket = (h: Home) => h.wash.clothes + h.wash.towels + h.wash.drum

feature('二樓的陽台與曬衣服（第 2015 項）', () => {
  scenario('幾點曬、幾點收，看當天的天氣', ({ then, and }) => {
    then('整天沒雨：十一點十分到四十分之間拿出去曬，兩點三十五到四十五之間收，都在第一個人上班以前', () => {
      for (let d = 1; d < 60; d++) { const p = washDay(d, DRY)!; expect(p.out).toBeGreaterThanOrEqual(70); expect(p.out).toBeLessThanOrEqual(100); expect(p.in).toBeGreaterThanOrEqual(275); expect(p.in).toBeLessThanOrEqual(285); expect(p.wet).toBe(Infinity) }
    })
    and('上午還在下、十二點半停：等雨停了再曬；下午一點半前都沒有乾的一個半小時：不拿出去', () => {
      const p = washDay(3, (_, m) => (m < 12 * 60 + 30 ? 0.5 : 0))!
      expect(p.out + 600).toBeGreaterThanOrEqual(12 * 60 + 30); expect(p.out + 600).toBeLessThanOrEqual(13 * 60)
      expect(washDay(3, () => 0.4)).toBeNull(); expect(washDay(3, (_, m) => (Math.floor(m / 60) % 2 ? 0.4 : 0))).toBeNull()
    })
    and('下午三點會下雨：知道是三點', () => { expect(washDay(3, from(15 * 60))!.wet + 600).toBeCloseTo(15 * 60, -1) })
    and('從哪一個時刻上樓看，衣服都在該在的地方：籃子裡、竿子上、收好了；有人休假的那天，曬到傍晚', () => {
      const p = washDay(3, DRY)!, at = (m: number, stays = false) => washAt(p, m, stays)
      expect([at(10 * 60 + 30), at(13 * 60), at(16 * 60), at(22 * 60), at(3 * 60)]).toEqual(['basket', 'line', 'in', 'in', 'in'])
      expect([at(16 * 60, true), at(18 * 60 + 30, true)]).toEqual(['line', 'in'])
    })
  })

  scenario('在樓梯口繞開別人的人，不會繞進陽台的門口，門不會自己拉開', ({ then, and }) => {
    const landing: Pt[] = []
    for (let x = 0.7; x < 1.61; x += 0.15) for (let z = -1.15; z < -0.25; z += 0.17) landing.push({ x, z })
    const ends: Pt[] = [...CUSHIONS, SPOTS.mat, SPOTS.shelf, SPOTS.lie, SPOTS.rack, SPOTS.bin, { x: 1.335, z: -1.12 }]
    const each = (f: (way: Pt[]) => void) => { for (const to of ends) for (const by of landing) { f(wayBetween(STAIR_TOP, to, [by])); f(wayBetween(to, STAIR_TOP, [by])) } }
    then('從樓梯口到房裡每個地方、從每個地方到樓梯口，都離那道牆夠遠', () => { let most = 0; each((w) => { for (const p of w) most = Math.max(most, p.x) }); expect(most).toBeLessThan(DOORWAY.x0 - 0.14) })
    and('走在那些路上，門都不必開', () => {
      const ctx = ctxOf(), h = homeOf(1, ctx, ['a']), p = h.who.get('a')!
      each((w) => { p.way = w; p.len = lengthOfWay(w); for (p.s = 0; p.s < p.len; p.s += 0.1) { const q = stepAlong(w, p.len, p.s, { x: 0, z: 0, yaw: 0 }); p.x = q.x; p.z = q.z; expect(doorway(h)).toBeNull() } })
    })
    and('真的要出去、要進來的，人還沒到門就開了', () => {
      const ctx = ctxOf(), h = homeOf(1, ctx, ['a']), p = h.who.get('a')!
      for (const [a, b, x0, x1] of [[STAIR_TOP, SPOTS.rail, 1.5, 2], [SPOTS.rail, STAIR_TOP, 1.65, 2.2]] as const) { const w = (p.way = wayBetween(a, b)); p.len = lengthOfWay(w); for (p.s = 0; p.s < p.len; p.s += 0.05) { const q = stepAlong(w, p.len, p.s, { x: 0, z: 0, yaw: 0 }); p.x = q.x; p.z = q.z; if (p.x > x0 && p.x < x1) expect(doorway(h)).toBe('through') } }
    })
  })

  scenario('沒下雨的一天：有人把洗好的衣服拿到陽台一件一件掛上，下午收進來摺好', ({ given, when, then, and }) => {
    given('兩個人在樓上，早上十一點', (w) => { w.days = [2, 9, 31, 44, 57, 63].map((seed) => { const ctx = ctxOf(); return { ctx, h: homeOf(seed, ctx, ['a', 'b']) } }) })
    when('過到下午四點', (w) => {
      w.bad = new Set<string>(); w.log = []
      for (const { ctx, h } of w.days) {
        const was = new Map<string, { x: number; z: number }>(), log = { full: 0, empty: 0, folded: 0, steps: new Set<number>(), who: new Set<string>() }
        let out = 0, came = -1e9
        run(h, ctx, 300, DRY, () => {
          const n = armful(h), l = h.line, carrying = [...h.who.values()].filter((p) => p.hold === 'bundle' && (p.act === 'air' || p.act === 'bringIn'))
          if (inBasket(h) + h.wash.piled + h.wash.hung + l.out + n !== WASH_ALL) w.bad.add(`數量不對 ${inBasket(h)}+${l.out}+${n}`)
          if (n > 0 && !carrying.length && !l.done) w.bad.add(`有 ${n} 件不在籃子、竿子，也沒人拿著`)
          if (!l.done && (h.wash.piled || h.wash.hung)) w.bad.add('還沒收進來就摺了')
          if (Math.abs(l.out - out) > 1) w.bad.add(`一次 ${l.out - out} 件`); else if (l.out !== out) log.steps.add(l.out)
          out = l.out
          if (l.out === WASH_ALL && !log.full) log.full = ctx.minute
          if (log.full && !log.empty && l.out === 0) log.empty = ctx.minute
          if (h.wash.piled === 5 && !log.folded) log.folded = ctx.minute
          for (const p of carrying) log.who.add(p.id)
          const door = doorway(h)
          for (const p of h.who.values()) {
            const q = was.get(p.id)
            if (q && Math.hypot(p.x - q.x, p.z - q.z) > 0.09) w.bad.add(`${p.id} 一格走了 ${Math.hypot(p.x - q.x, p.z - q.z).toFixed(2)}`)
            was.set(p.id, { x: p.x, z: p.z })
            if (p.x > 1.7 && clearAt(p.x, p.z) < BODY_R - 0.09) w.bad.add(`碰到 (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) ${clearAt(p.x, p.z).toFixed(2)}`)
            if (p.x > DOORWAY.x0 - 0.05 && p.x < DOORWAY.x1 + 0.05 && door !== 'through') w.bad.add(`門關著穿過去 ${p.x.toFixed(2)}`)
          }
          if (door !== 'through') came = ctx.minute
          else if ([...h.who.values()].some((p) => p.x > DOORWAY.x0 - 0.12 && p.x < DOORWAY.x0) && ctx.minute - came < 0.5) w.bad.add('門才剛要開，人就到了')
        })
        w.log.push(log)
      }
    })
    then('中午以前到十二點半之間九件都掛上了，一次一件', (w) => { for (const l of w.log) { expect(l.full).toBeGreaterThan(11 * 60 + 25); expect(l.full).toBeLessThan(12 * 60 + 45); expect(l.steps.size).toBe(10) } })
    and('三點十五分以前全收進來，接著五件衣服都摺好', (w) => { for (const l of w.log) { expect(l.empty).toBeGreaterThan(14 * 60 + 40); expect(l.empty).toBeLessThan(15 * 60 + 15); expect(l.folded).toBeGreaterThan(l.empty); expect(l.folded).toBeLessThan(16 * 60) } })
    and('九件一件都不少；不碰牆、不碰欄杆、不瞬移；門先拉開，人才過', (w) => { expect([...w.bad]).toEqual([]) })
  }, 60000)

  scenario('曬到一半下雨了：有人放下手上的事去收，濕的回到室內晾', ({ given, when, then, and }) => {
    given('兩個人在樓上，一點半開始下雨；其中一間正在聊天，另一間正掛到一半', (w) => {
      const c1 = ctxOf({ minute: 13 * 60 }), h1 = homeOf(4, c1, ['a', 'b']); setAct(h1, 'a', 'chat', 'b', c1)
      const c2 = ctxOf({ minute: 13 * 60 + 15 }), h2 = homeOf(6, c2, ['a', 'b']); setAct(h2, 'a', 'air', null, c2)
      w.two = [{ h: h1, ctx: c1 }, { h: h2, ctx: c2 }]
    })
    when('雨下起來，再過一分半鐘', (w) => { w.log = w.two.map(({ h, ctx }: { h: Home; ctx: HomeCtx }) => { const l = { top: 0, empty: 0, hung: 0 }; run(h, ctx, (13 * 60 + 30 - ctx.minute) + 90, from(13 * 60 + 30), () => { l.top = Math.max(l.top, h.line.out); if (ctx.minute > 13 * 60 + 30 && !h.line.out && !l.empty) l.empty = ctx.minute; l.hung = h.wash.hung }); return l }) })
    then('本來竿子上有衣服，雨下不到四十五秒就全收進來了', (w) => { for (const l of w.log) { expect(l.top).toBeGreaterThan(2); expect(l.empty).toBeGreaterThan(0); expect(l.empty - (13 * 60 + 30)).toBeLessThan(45) } })
    and('毛巾掛到室內原本的架子上，今天不再拿出去', (w) => { for (const [i, l] of w.log.entries()) { expect(l.hung).toBeGreaterThan(0); expect(w.two[i].h.line.done).toBe(true); expect(w.two[i].h.line.out).toBe(0) } })
  }, 60000)

  scenario('下雨天：衣服照樣晾在室內的架子，也不站到陽台上', ({ given, when, then, and }) => {
    given('一整天都在下', (w) => { w.ctx = ctxOf(); w.h = homeOf(5, w.ctx, ['a', 'b'], () => 0.5) })
    when('過到下午四點', (w) => { w.far = 0; w.acts = new Set<string>(); run(w.h, w.ctx, 300, () => 0.5, () => { for (const p of w.h.who.values()) { w.far = Math.max(w.far, p.x); w.acts.add(p.act) } }) })
    then('沒有人出去，衣服沒掛到外面', (w) => { expect(w.far).toBeLessThan(DOORWAY.x0); expect(w.h.line.out).toBe(0); expect(w.acts.has('air')).toBe(false) })
    and('室內的毛巾掛了、衣服摺了，跟以前一樣', (w) => { expect(w.h.wash.hung + w.h.wash.piled).toBeGreaterThan(3) })
    and('在陽台吹風的人，雨一下就進來', () => {
      const ctx = ctxOf({ minute: 17 * 60 }), h = homeOf(3, ctx, ['a', 'b']), p = h.who.get('a')!
      setAct(h, 'a', 'breeze', null, ctx); run(h, ctx, 3, DRY, () => {})
      expect(p.x).toBeGreaterThan(DOORWAY.x1); run(h, ctx, 6, () => 0.5, () => {}); expect(p.x).toBeLessThan(DOORWAY.x0)
    })
    and('沒下雨的時候，會有人到陽台吹吹風；衣服還在外面，不會有人去摺', () => {
      const now = (over: Partial<HomeNow> = {}): HomeNow => ({ minute: 17 * 60 + 30, watching: 0, chores: 0, tvOff: false, taken: new Set(), last: [], table: true, done: {}, asleep: false, ...over })
      expect(weightOf('breeze', { worn: false }, now())).toBeGreaterThan(0.5)
      expect(weightOf('breeze', { worn: false }, now({ not: new Set(['breeze']) }))).toBe(0)
      expect(weightOf('fold', { worn: false }, now({ not: new Set(['fold', 'towels']) }))).toBe(0)
      for (const act of ['air', 'bringIn'] as const) expect(weightOf(act, { worn: false }, now())).toBe(0)
    })
  }, 60000)

  scenario('掛到一半被叫去上班、或被叫去洗澡：剩下的放回籃子，別人接著掛', ({ given, when, then, and }) => {
    given('一個人剛掛了三件', (w) => { w.ctx = ctxOf({ minute: 11 * 60 + 20 }); w.h = homeOf(8, w.ctx, ['a', 'b']); setAct(w.h, 'a', 'air', null, w.ctx); run(w.h, w.ctx, 12, DRY, () => {}); w.at = w.h.line.out })
    when('他被叫走，十幾秒後離開房間', (w) => { callAway(w.h, 'a'); run(w.h, w.ctx, 14, DRY, () => {}); w.left = { hold: w.h.who.get('a')!.hold, basket: inBasket(w.h), out: w.h.line.out }; leaveHome(w.h, 'a') })
    then('手上是空的，剩下的都在籃子裡', (w) => { expect(w.at).toBeGreaterThan(1); expect(w.left.hold).toBeNull(); expect(w.left.basket + w.left.out).toBe(WASH_ALL) })
    and('另一個人接手，九件都掛好', (w) => { run(w.h, w.ctx, 80, DRY, () => {}); expect(w.h.line.out).toBe(WASH_ALL) })
    and('抱著衣服就走掉的，衣服也回到籃子', () => {
      const ctx = ctxOf({ minute: 11 * 60 + 20 }), h = homeOf(8, ctx, ['a']); setAct(h, 'a', 'air', null, ctx); run(h, ctx, 5, DRY, () => {})
      expect(armful(h)).toBeGreaterThan(0); leaveHome(h, 'a'); expect(armful(h)).toBe(0); expect(inBasket(h) + h.line.out).toBe(WASH_ALL)
    })
  }, 60000)

  scenario('該收的時候樓上沒有人：不會一直掛到半夜', ({ given, when, then, and }) => {
    given('中午衣服都掛在外面，兩個人在樓上', (w) => { w.ctx = ctxOf({ minute: 12 * 60 + 40 }); w.h = homeOf(11, w.ctx, ['a', 'b']); expect(w.h.line.out).toBe(WASH_ALL) })
    when('時間一下子跳到四點，兩個人馬上下樓上班', (w) => { w.ctx.minute = 16 * 60; for (const id of ['a', 'b']) callAway(w.h, id); run(w.h, w.ctx, 1, DRY, () => {}); for (const id of ['a', 'b']) leaveHome(w.h, id); run(w.h, w.ctx, 1, DRY, () => {}) })
    then('衣服已經收進來：毛巾在架子上、衣服摺好，一件不少', (w) => { expect(w.h.line).toMatchObject({ out: 0, done: true }); expect(w.h.wash).toEqual({ clothes: 0, towels: 0, piled: 5, hung: 4, drum: 0 }) })
    and('跳了時間、但還有人在樓上：由他去收，不是憑空不見', () => {
      const ctx = ctxOf({ minute: 12 * 60 + 40 }), h = homeOf(11, ctx, ['a', 'b'])
      ctx.minute = 16 * 60; callAway(h, 'a'); let one = true, was = WASH_ALL
      run(h, ctx, 90, DRY, () => { if (was - h.line.out > 1) one = false; was = h.line.out })
      expect(one).toBe(true); expect(h.line).toMatchObject({ out: 0, done: true })
    })
    and('沒有人住樓上的日子，不曬', () => { expect(washDay(3, DRY, false)).toBeNull(); const h = newHome(2); newDay(h, 3, 12 * 60 + 40, null); expect(h.line.out).toBe(0) })
  }, 60000)

  scenario('點陽台上的衣服，請人現在收；點欄杆，請人出來吹風', ({ then, and }) => {
    then('衣服馬上有人去收，今天不再曬', () => {
      const ctx = ctxOf({ minute: 13 * 60 }), h = homeOf(3, ctx, ['a', 'b'])
      expect(h.line.out).toBe(WASH_ALL); h.minute = ctx.minute; expect(askIn(h)).toBe(true)
      run(h, ctx, 75, DRY, () => {})
      expect(h.line.out).toBe(0); expect(h.line.done).toBe(true)
    })
    and('請得到有空的人；正在下雨、陽台上已經有人，就不請', () => {
      const ctx = ctxOf({ minute: 17 * 60 }), h = homeOf(3, ctx, ['a', 'b'])
      setAct(h, 'a', 'book', null, ctx); setAct(h, 'b', 'tea', null, ctx); run(h, ctx, 6, DRY, () => {})
      expect(askOut(h, { ...ctx, rain: 0.5 })).toBeNull()
      const id = askOut(h, ctx)!
      expect(id).not.toBeNull()
      const p = h.who.get(id)!
      let there = 0
      run(h, ctx, 16, DRY, () => { if (p.act === 'breeze' && !p.way && Math.hypot(p.x - SPOTS.rail.x, p.z - SPOTS.rail.z) < 0.03) { if (!there) expect(askOut(h, ctx)).toBeNull(); there += DT } })
      expect(there).toBeGreaterThan(4)
    })
  })

  scenario('走得到：從房裡任何一處到竿子下每一件的位置，都從門口過，不穿牆也不穿欄杆', ({ then, and }) => {
    then('路上每一點都離牆與擺設夠遠', () => {
      const at = { x: 0, z: 0, yaw: 0 }, spots = [...Object.keys(SPOTS), 'seat0', 'seat1', 'seat2', 'seat3'] as SpotId[]
      for (const s of spots) for (let n = 0; n < WASH_ALL; n++) {
        const to = lineAt(n), way = wayBetween(spotAt(s), to), len = lengthOfWay(way)
        for (let d = 0.25; d < len - 0.25; d += 0.04) {
          stepAlong(way, len, d, at)
          expect(clearAt(at.x, at.z), `${s} -> ${n} (${at.x.toFixed(2)}, ${at.z.toFixed(2)})`).toBeGreaterThan(BODY_R - 0.09)
          if (at.x > DOORWAY.x0 && at.x < DOORWAY.x1) expect(at.z > DOORWAY.z0 + 0.12 && at.z < DOORWAY.z1 - 0.12, `${s} -> ${n} 過門 z ${at.z.toFixed(2)}`).toBe(true)
        }
      }
      expect(lengthOfWay(wayBetween(STAIR_TOP, lineAt(0)))).toBeLessThan(3)
    })
    and('竿子上九件一件挨一件，都在陽台裡', () => { for (let n = 0; n < WASH_ALL; n++) { expect(Math.abs(alongLine(n))).toBeLessThan(BALCONY.z1 - 0.1); if (n) expect(alongLine(n - 1) - alongLine(n)).toBeGreaterThan(0.2) } })
  })

  scenario('竿子比手高：用小跳去搆，手不拉長', ({ given, when, then, and }) => {
    const IN: PoseIn = { pose: 'air', t: 0, s: 1, hold: 'bundle', seed: 0.4, r: 0.4, seat: 3, pt: -1, side: 0, says: false, hears: false, steer: 0, tense: 0, end: 0, ended: 0 }
    const far = (h: { x: number; y: number; z: number }, s: 1 | -1) => Math.hypot(h.x - s * 0.21, h.y - 0.475, h.z)
    given('掛一件衣服、一條毛巾，再收下來；到欄杆邊吹風', (w) => { w.all = [['air', 0, AIR.s], ['air', 6, AIR.s], ['bringIn', 0, BRING.s], ['bringIn', 6, BRING.s], ['drop', 0, 1.25], ['breeze', 0, 24]] })
    when('每二十分之一秒量一次兩手離肩膀多遠', (w) => {
      w.rows = w.all.map(([pose, piece, s]: [PoseIn['pose'], number, number]) => {
        const o = newPose(); let most = 0, up = 0, front = 9
        for (let t = 0; t <= s; t += 0.05) { homePose({ ...IN, pose, piece, t }, o); most = Math.max(most, far(o.l, -1), far(o.r, 1)); up = Math.max(up, o.a.up); if (o.v > 0) front = Math.min(front, o.q.z) }
        return { pose, piece, most, up, front }
      })
    })
    then('最遠四十五公分（身高九十七），跟伸手到檯面差不多', (w) => { for (const r of w.rows) if (r.pose !== 'drop') expect(r.most, `${r.pose} ${r.piece}`).toBeLessThan(0.455) })
    and('掛與收都離地，吹風時最多踮一下腳', (w) => { for (const r of w.rows) if (r.pose === 'air' || r.pose === 'bringIn') expect(r.up).toBeGreaterThan(0.2); else expect(r.up).toBeLessThan(0.05) })
    and('最高點那一刻，手上那件正好在竿子上', () => {
      const o = newPose()
      for (const piece of [0, 6]) { homePose({ ...IN, pose: 'air', piece, t: AIR.at - 1e-4 }, o); expect(o.q.y + o.a.up * 0.97).toBeCloseTo(POLE.y, 2); expect(o.q.z).toBeCloseTo(piece ? POLE.towel : POLE.hanger, 2) }
      for (const piece of [0, 6]) { homePose({ ...IN, pose: 'bringIn', piece, t: BRING.at }, o); expect(o.q.y + o.a.up * 0.97).toBeCloseTo(POLE.y, 2); expect(o.q.z).toBeCloseTo(piece ? POLE.towel : POLE.hanger, 2) }
      // (the same pole as the model's: 0.8 up in the room, 0.055 of it floor, a figure's measure 0.823 of a metre)
      expect((0.8 - 0.055) / 0.823).toBeCloseTo(POLE.y, 2); expect((2.7 - lineAt(0).x) / 0.823).toBeCloseTo(POLE.hanger, 2); expect((2.7 - lineAt(6).x) / 0.823).toBeCloseTo(POLE.towel, 2)
      expect(sinceTen(9 * 60 + 59)).toBe(1439)
    })
    and('衣服拿在身前，不埋進肚子', (w) => { for (const r of w.rows) if (r.front < 9 && r.pose === 'air') expect(r.front).toBeGreaterThan(0.29) })
  })
})
