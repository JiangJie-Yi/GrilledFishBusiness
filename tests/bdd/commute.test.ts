import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ARRIVE_LATE, comeInNow, LODGERS, ON_DUTY, PREP_CREW, SHOP } from '@/game/world/shopState'
import { ARRIVE_FROM, ARRIVE_TO, COOK_BY, FIRST_BY, FLOOR_FROM, arrivalsOf, commuteOf, delayOf, lineOf, paceOf, talkersOf, yieldTo } from '@/game/staff/commute'
import { OPEN_AT } from '@/game/world/hours'
import { BREAK_BACK, BREAK_GO, CLOSE_DORM, CLOSE_HOME, LAST_ORDER, linesFor, NEW_HERE, NIGHT_OFF_CALL, OPEN_DORM, OPEN_HOME, SHIFT_DONE, SHIFT_IN, STAND_IN_OFF, TAKES_OVER, type Heard, type Spoken } from '@/data/commuteLines'
import { NATURE_PRAISED, NATURE_SELF } from '@/data/natureLines'
import { NATURE_IDS } from '@/data/natures'
import { BOSS_CHEER } from '@/data/scoldLines'
import type { Role } from '@/data/staff'
import { heardBy, staffIn } from '@/game/staff/hearers'

feature('打烊與開店：員工上下班', () => {
  // (item 361: who lives upstairs is each one's own matter (game/lodging), not their job's: the lodgers' list says)
  scenario('老闆住樓上；員工住不住看各自（住宿名單），住的走員工門上樓，其他人回家', ({ then, and }) => {
    then('老闆走員工門上樓', () => { expect(commuteOf('owner')).toBe('dorm') })
    and('沒住宿的廚師、外場、收銀、倉儲、三廚：從大門回家', () => { for (const r of ['chef', 'server', 'cashier', 'stock', 'sous']) expect(commuteOf(r, 'nobody-lodging')).toBe('home') })
    and('住宿名單上的人（不論職位）：走員工門上樓', () => {
      LODGERS.add('lodger-1')
      try { expect(commuteOf('server', 'lodger-1')).toBe('dorm'); expect(commuteOf('chef', 'lodger-1')).toBe('dorm') } finally { LODGERS.delete('lodger-1') }
    })
  })

  scenario('不會同一秒一起走：每人收尾的時間與步速不同', ({ given, then, and }) => {
    given('六位員工', (w) => { w.ids = ['a1', 'b2', 'c3', 'd4', 'e5', 'f6'] })
    then('每人收尾 0.5～4 秒，而且不是全都一樣', (w) => {
      const d = w.ids.map((id: string) => delayOf(id))
      for (const x of d) { expect(x).toBeGreaterThanOrEqual(0.5); expect(x).toBeLessThanOrEqual(4) }
      expect(new Set(d.map((x: number) => x.toFixed(2))).size).toBeGreaterThan(3)
    })
    and('步速在九成到一點一倍之間', (w) => { for (const id of w.ids) { const p = paceOf(id); expect(p).toBeGreaterThanOrEqual(0.9); expect(p).toBeLessThanOrEqual(1.1) } })
    and('同一個人每天收尾的時間不同、步速一樣', () => { expect(delayOf('a1', 1)).not.toBe(delayOf('a1', 2)); expect(paceOf('a1')).toBe(paceOf('a1')) })
  })

  scenario('前面有人就放慢禮讓，不會疊在一起', ({ then, and }) => {
    then('就在正前方：幾乎停下來等', () => { expect(yieldTo(0.2, 1)).toBeLessThan(0.2); expect(yieldTo(0.75, 1)).toBeLessThan(0.2) })
    and('前面一小段：放慢保持距離', () => { expect(yieldTo(1.1, 0.9)).toBeGreaterThan(0.2); expect(yieldTo(1.1, 0.9)).toBeLessThan(1) })
    and('在旁邊或後面：照常走', () => { expect(yieldTo(0.3, 0)).toBe(1); expect(yieldTo(0.3, -1)).toBe(1) })
    and('前一位停在門口點頭（兩秒），後一位在一個身體寬（0.72 公尺）外等他', () => {
      let front = 1.2, me = 0, near = Infinity
      for (let t = 0; t < 6; t += 1 / 60) {
        if (t < 1 || t > 3) front += 1.6 / 60
        me += (yieldTo(front - me, 1) * 1.6) / 60
        near = Math.min(near, front - me)
      }
      expect(near).toBeGreaterThan(0.72)
    })
  })

  scenario('寒暄只有一兩句，每人說的不一樣', ({ given, then, and }) => {
    given('四位要回家的員工', (w) => { w.ids = ['s1', 's2', 'c1', 'k1'] })
    then('說話的是一到兩位', (w) => { for (let day = 0; day < 20; day++) { const n = talkersOf(w.ids, day).length; expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(2) } })
    and('每天不一定是同一位', (w) => { expect(new Set(Array.from({ length: 20 }, (_, d) => talkersOf(w.ids, d)[0])).size).toBeGreaterThan(1) })
    and('台詞都從池子裡挑、中日英都有', () => {
      for (const pool of [CLOSE_HOME, CLOSE_DORM, OPEN_DORM, OPEN_HOME]) {
        for (const lang of ['zh', 'ja', 'en'] as const) { expect(pool[lang].length).toBeGreaterThan(1); expect(pool[lang]).toContain(lineOf(pool[lang], 0, 3)) }
      }
    })
    and('同一天說話的兩位不會說同一句', () => { for (let day = 0; day < 20; day++) expect(lineOf(CLOSE_HOME.zh, 0, day)).not.toBe(lineOf(CLOSE_HOME.zh, 1, day)) })
  })
})

// (the owner, 2026-12-26, of the floor's first in, only him in the shop: 「大家好～！我來開外場囉！」)
feature('說話看當下有誰在聽（第 1983 項，店主：「她第一個到(員工)，卻說大家好。」）', () => {
  const LANGS = ['zh', 'ja', 'en'] as const
  const JOBS: Role[] = ['chef', 'sous', 'server', 'cashier', 'stock', 'manager']
  /** words to a roomful */
  const TO_ALL = { zh: /大家|各位|你們/, ja: /みんな|みなさん/, en: /everyone|you all|all of (you|us)|hello, all/i }
  const TO_HIM = { zh: /老闆/, ja: /店長/, en: /boss/i }
  const words = (pool: Spoken, heard: Heard, role?: Role) => LANGS.flatMap((l) => linesFor(pool, heard, role)[l].map((s) => [l, s] as const))
  const toAll = (ws: readonly (readonly [(typeof LANGS)[number], string])[]) => ws.filter(([l, s]) => TO_ALL[l].test(s)).map(([, s]) => s)

  scenario('第一個進門的員工，跟老闆打招呼，不說「大家好」', ({ given, when, then, and }) => {
    given('老闆在店裡，別的員工都還沒到', (w) => { w.others = 0 })
    when('一位員工走進門', (w) => { w.heard = heardBy(true, w.others) })
    then('聽的人只有老闆', (w) => { expect(w.heard).toBe('owner') })
    and('不管是哪個職位，說的每一句都沒有「大家」（中日英）', (w) => { for (const r of JOBS) expect(toAll(words(OPEN_HOME, w.heard, r))).toEqual([]) })
    and('是跟老闆說的', (w) => { for (const r of JOBS) for (const [l, s] of words(OPEN_HOME, w.heard, r)) expect(s).toMatch(TO_HIM[l]) })
    and('第一天上班的新人也一樣', (w) => { expect(toAll(words(NEW_HERE, w.heard))).toEqual([]) })
  })
  scenario('第二個進門的員工，才跟大家打招呼', ({ when, then, and }) => {
    when('老闆與一位同事在店裡', (w) => { w.heard = heardBy(true, 1) })
    then('是跟大家說的', (w) => { expect(w.heard).toBe('all'); for (const r of JOBS) expect(toAll(words(OPEN_HOME, w.heard, r)).length).toBeGreaterThan(0) })
    and('跟第一個說的沒有一句一樣', () => {
      for (const a of JOBS) for (const b of JOBS) { const first = new Set(words(OPEN_HOME, 'owner', a).map(([, s]) => s)); expect(words(OPEN_HOME, 'all', b).filter(([, s]) => first.has(s))).toEqual([]) }
    })
  })
  scenario('老闆不在樓下', ({ then, and }) => {
    then('一個人都沒有：不跟老闆打招呼，也不說「大家」', () => {
      expect(heardBy(false, 0)).toBe('nobody')
      for (const r of JOBS) { const ws = words(OPEN_HOME, 'nobody', r); expect(toAll(ws)).toEqual([]); for (const [l, s] of ws) expect(s).not.toMatch(TO_HIM[l]) }
    })
    and('只有一位同事：跟那一位說', () => { expect(heardBy(false, 1)).toBe('one'); for (const r of JOBS) expect(toAll(words(OPEN_HOME, 'one', r))).toEqual([]) })
  })
  scenario('外場的事只有外場說', ({ then }) => {
    then('廚師、收銀、倉儲、掌櫃先到，不說「開外場」「補調味瓶」', () => {
      for (const r of JOBS) if (r !== 'server') for (const h of ['nobody', 'owner', 'one', 'all'] as const) expect(words(OPEN_HOME, h, r).filter(([, s]) => /外場|調味瓶|ホール|調味料|the floor|condiments/.test(s))).toEqual([])
    })
  })
  // (item 1975: three shifts: the middle one in at 18:00, the late one at 20:30, the shop open)
  scenario('中班、晚班進門時已經在營業：跟在的人說「來上班了」', ({ then, and }) => {
    then('店裡有好幾位，跟大家打招呼（中日英）', () => { for (const r of JOBS) expect(toAll(words(SHIFT_IN, heardBy(true, 3), r)).length).toBeGreaterThan(0) })
    and('只有老闆或一位同事時，不說「大家」', () => { for (const h of ['owner', 'one', 'nobody'] as const) for (const r of JOBS) expect(toAll(words(SHIFT_IN, h, r))).toEqual([]) })
    and('不說開店前的話（準備、開外場、第一個到），跟早班說的沒有一句一樣', () => {
      const early = new Set((['nobody', 'owner', 'one', 'all'] as const).flatMap((h) => JOBS.flatMap((r) => words(OPEN_HOME, h, r).map(([, s]) => s))))
      for (const h of ['nobody', 'owner', 'one', 'all'] as const) for (const r of JOBS) for (const [, s] of words(SHIFT_IN, h, r)) { expect(early.has(s)).toBe(false); expect(s).not.toMatch(/準備|開外場|第一個|ホール開け|一番乗り|get ready|first one/i) }
    })
    and('去休息、休息回來、接手廚房，都不說「大家」，也不說忙不忙', () => {
      for (const p of [BREAK_GO, BREAK_BACK, TAKES_OVER]) for (const h of ['nobody', 'owner', 'one', 'all'] as const) { const ws = words(p, h); expect(toAll(ws)).toEqual([]); for (const [, s] of ws) expect(s).not.toMatch(/忙|一段落|rush|busy/i) }
    })
  })
  scenario('每種性格自己的話，什麼時候說都對（第 1969 項）', ({ then, and }) => {
    then('自言自語不說「大家」，也不說今天多忙、天氣怎樣', () => {
      for (const n of NATURE_IDS) for (const l of LANGS) for (const s of NATURE_SELF[n][l]) { expect(s).not.toMatch(TO_ALL[l]); expect(s).not.toMatch(/好忙|忙完|客人|月亮|雨|冷|忙しい|お客|月|busy|customer|moon|rain|cold/i) }
    })
    and('被老闆誇，店裡沒有別的員工時，不說「是大家一起幫忙的」', () => { for (const n of NATURE_IDS) expect(toAll(words(NATURE_PRAISED[n], 'owner'))).toEqual([]) })
  })
  scenario('下班、交班也看還有誰在', ({ then, and }) => {
    then('只剩老闆一個人時，不說「大家辛苦了」', () => { for (const p of [CLOSE_HOME, SHIFT_DONE, STAND_IN_OFF]) expect(toAll(words(p, 'owner'))).toEqual([]) })
    and('還有別的同事時照舊跟大家說', () => { for (const p of [CLOSE_HOME, SHIFT_DONE, STAND_IN_OFF]) expect(toAll(words(p, 'all')).length).toBeGreaterThan(0) })
  })
  scenario('老闆說話也看聽的人有幾個', ({ then, and }) => {
    then('只有一位員工時，開店、收店、開不了店、撐過尖峰，都不說「大家」', () => { for (const p of [OPEN_DORM, CLOSE_DORM, NIGHT_OFF_CALL, BOSS_CHEER]) expect(toAll(words(p, 'one'))).toEqual([]) })
    and('打烊時店裡沒有客人，不說「慢慢吃」', () => { for (const [, s] of words(LAST_ORDER, 'nobody')) expect(s).not.toMatch(/慢慢吃|ごゆっくり|no rush|take your time/i) })
    and('只剩一位客人，不說「各位」「大家」', () => { expect(toAll(words(LAST_ORDER, 'one'))).toEqual([]) })
  })
  scenario('算的是真的在店裡的人', ({ given, when, then, and }) => {
    given('外場剛進門，收銀還沒到', () => { ON_DUTY.in.clear(); ON_DUTY.out.clear(); ON_DUTY.coming.clear(); ON_DUTY.coming.add('server-d') })
    then('對外場來說，店裡沒有別的員工', () => { expect(staffIn('server-d')).toBe(0) })
    when('收銀也進門了', () => { ON_DUTY.in.set('server-d', 1); ON_DUTY.coming.delete('server-d'); ON_DUTY.coming.add('cashier-f') })
    then('對收銀來說有一位', () => { expect(staffIn('cashier-f')).toBe(1) })
    and('外場下班了，就不算', () => { ON_DUTY.out.add('server-d'); try { expect(staffIn('cashier-f')).toBe(0) } finally { ON_DUTY.in.clear(); ON_DUTY.out.clear(); ON_DUTY.coming.clear() } })
  })
  scenario('每一種說法中日英都有，句數一樣', ({ then }) => {
    then('一句對一句', () => {
      for (const p of [OPEN_HOME, SHIFT_IN, BREAK_GO, BREAK_BACK, TAKES_OVER, NEW_HERE, CLOSE_HOME, SHIFT_DONE, STAND_IN_OFF, OPEN_DORM, CLOSE_DORM, NIGHT_OFF_CALL, LAST_ORDER, BOSS_CHEER, ...NATURE_IDS.map((n) => NATURE_PRAISED[n])] as Spoken[])
        for (const v of [p, p.floor, ...Object.values(p.to ?? {}).flatMap((x) => [x, x?.floor])]) if (v) { expect(v.zh.length).toBeGreaterThan(1); expect(v.ja.length).toBe(v.zh.length); expect(v.en.length).toBe(v.zh.length) }
    })
  })
})

feature('開店前員工陸續進店（第 1117 項：「再還未營業前員工就應該得陸續先進店裡來忙一些前置作業。」）', () => {
  const crew = ['chef-a', 'chef-b', 'sous-c', 'server-d', 'server-e', 'cashier-f', 'stock-g']
  scenario('每個人都在開店前到，有時間準備', ({ then, and }) => {
    then('每個人到的時間都在 15:40～16:25 之間', () => {
      for (let day = 1; day < 30; day++) for (const m of arrivalsOf(crew, day).values()) { expect(m).toBeGreaterThanOrEqual(FLOOR_FROM); expect(m).toBeLessThanOrEqual(ARRIVE_TO) }
    })
    and('最晚到的也比開店早', () => { for (let day = 1; day < 30; day++) expect(Math.max(...arrivalsOf(crew, day).values())).toBeLessThan(OPEN_AT) })
  })
  scenario('一個接一個陸續到，不會同時湧進來', ({ then, and }) => {
    then('照到店的先後排，兩人之間至少隔兩分多鐘', () => {
      for (let day = 1; day < 30; day++) {
        const t = [...arrivalsOf(crew, day).values()].sort((a, b) => a - b)
        for (let k = 1; k < t.length; k++) expect(t[k] - t[k - 1]).toBeGreaterThan(2)
      }
    })
    and('人少的時候也一樣散開，不擠在一起', () => {
      const t = [...arrivalsOf(['a', 'b'], 3).values()].sort((x, y) => x - y)
      expect(t[1] - t[0]).toBeGreaterThan(10)
    })
  })
  scenario('每天到的順序不同，同一天算幾次都一樣', ({ then, and }) => {
    const order = (day: number) => [...arrivalsOf(crew, day)].sort((a, b) => a[1] - b[1]).map(([id]) => id).join()
    then('同一天算兩次一樣', () => { expect(order(5)).toBe(order(5)) })
    and('一週裡至少有好幾種先後', () => { expect(new Set([1, 2, 3, 4, 5, 6, 7].map(order)).size).toBeGreaterThan(3) })
  })
  // (item 1237, the owner's 「等到要開業時才會擦過一遍再全部鋪上」: the bar wiped all along and a paper laid at every place, half an hour's work
  // for two, before the doors open)
  scenario('外場最先到：開店前要把整條吧台擦過一遍、鋪好餐桌紙', ({ then, and }) => {
    const floor = new Set(['server-d', 'server-e'])
    const order = (day: number) => [...arrivalsOf(crew, day, floor)].sort((a, b) => a[1] - b[1]).map(([id]) => id)
    then('一個月裡每天最先到的兩位都是外場', () => {
      for (let day = 1; day < 31; day++) expect(new Set(order(day).slice(0, 2)), `第 ${day} 天`).toEqual(floor)
    })
    and('外場 16:00 以前就都到了（離開店還有半小時以上）', () => {
      for (let day = 1; day < 31; day++) for (const id of floor) expect(arrivalsOf(crew, day, floor).get(id)!).toBeLessThan(16 * 60)
    })
    and('其他人的先後每天還是不同', () => {
      expect(new Set([1, 2, 3, 4, 5, 6, 7].map((d) => order(d).slice(2).join())).size).toBeGreaterThan(3)
    })
    and('還是一個接一個到，兩人之間隔兩分多鐘', () => {
      for (let day = 1; day < 31; day++) {
        const t = [...arrivalsOf(crew, day, floor).values()].sort((a, b) => a - b)
        for (let k = 1; k < t.length; k++) expect(t[k] - t[k - 1]).toBeGreaterThan(2)
      }
    })
  })
  // (item 1977, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」: somebody in by day to hand it to, and to sign for what comes)
  scenario('有掌櫃的日子，收銀台的人在準備廚房的廚師之後、其他人之前到：白天就能交辦點貨', ({ then, and }) => {
    const floor = new Set(['server-d', 'server-e']), cook = new Set(['chef-a']), keeper = new Set(['stock-g']), all = [...crew, 'cashier-x', 'manager-y'], till = ['cashier-x', 'manager-y']
    const on = (day: number) => arrivalsOf(all, day, floor, cook, keeper, till), by = (day: number) => [...on(day)].sort((a, b) => a[1] - b[1])
    then('廚師先，再來坐椅子的、坐矮凳的，15:40 以前就都到了', () => {
      for (let day = 1; day < 31; day++) { expect(by(day).slice(0, 3).map(([id]) => id), `第 ${day} 天`).toEqual(['chef-a', ...till]); expect(by(day)[2][1]).toBeLessThan(FLOOR_FROM) }
    })
    and('廚師、倉儲、外場都不因為他們晚到一分鐘', () => {
      for (let day = 1; day < 31; day++) {
        const t = on(day), was = arrivalsOf(all, day, floor, cook, keeper)
        for (const id of ['chef-a', 'stock-g', ...floor]) expect(t.get(id)!, `第 ${day} 天 ${id}`).toBeCloseTo(was.get(id)!, 6)
        expect(Math.max(...t.values())).toBeLessThanOrEqual(ARRIVE_TO); expect(Math.min(...t.values())).toBeGreaterThanOrEqual(ARRIVE_FROM)
      }
    })
    and('還是一個接一個進門', () => { for (let day = 1; day < 31; day++) { const t = by(day).map(([, m]) => m); for (let k = 1; k < t.length; k++) expect(t[k] - t[k - 1]).toBeGreaterThan(1.5) } })
    and('只有掌櫃一個人顧收銀台，也一樣', () => { for (let day = 1; day < 31; day++) { const t = arrivalsOf([...crew.slice(0, 5), 'manager-y'], day, floor, cook, undefined, ['manager-y']).get('manager-y')!; expect(t).toBeGreaterThan(COOK_BY); expect(t).toBeLessThan(FLOOR_FROM) } })
    and('沒有掌櫃的日子跟以前一樣', () => { for (let day = 1; day < 31; day++) expect([...arrivalsOf(crew, day, floor, cook, keeper, [])]).toEqual([...arrivalsOf(crew, day, floor, cook, keeper)]) })
  })
  // (item 1965: one server and one cook on the early shift: the cook came in at the very minute the doors opened, the counter still to be set out and the soup to be made; and again: third in, at
  // twenty past four, he was at it till five, and the first customers' food was fetched at a quarter past)
  scenario('準備廚房的那位廚師最先到，門一開就能去拿第一張單的料：早班只有一位外場、一位廚師時也一樣', ({ then, and }) => {
    const floor = new Set(['server-d']), cook = new Set(['chef-a'])
    then('擺飯糰台 24 分、煮湯 8 分、拿盤子 10 分，加上走進來 10 分，開店前都做得完', () => { expect(OPEN_AT - COOK_BY).toBeGreaterThanOrEqual(24 + 8 + 10 + 10) })
    and('廚師 15:35 以前到，外場第二個，16:05 以前', () => {
      for (let day = 1; day < 31; day++) {
        const t = arrivalsOf(['chef-a', 'server-d'], day, floor, cook)
        expect(t.get('chef-a')!, `第 ${day} 天`).toBeLessThan(COOK_BY); expect(COOK_BY).toBe(15 * 60 + 35)
        expect(t.get('server-d')!).toBeGreaterThan(t.get('chef-a')! + 2); expect(t.get('server-d')!).toBeLessThan(FIRST_BY); expect(FIRST_BY).toBe(16 * 60 + 5)
      }
    })
    and('人多的晚上：那位廚師、外場、其他人，還是一個接一個到，都在開店前', () => {
      for (let day = 1; day < 31; day++) {
        const t = arrivalsOf(crew, day, new Set(['server-d', 'server-e']), cook), by = [...t].sort((a, b) => a[1] - b[1])
        expect(by[0][0]).toBe('chef-a'); expect(new Set([by[1][0], by[2][0]])).toEqual(new Set(['server-d', 'server-e']))
        for (let k = 1; k < by.length; k++) expect(by[k][1] - by[k - 1][1]).toBeGreaterThan(2)
        expect(by[by.length - 1][1]).toBeLessThanOrEqual(ARRIVE_TO); expect(by[0][1]).toBeGreaterThanOrEqual(ARRIVE_FROM)
      }
    })
  })
  // (item 1999: one of the servers' lot, he was in at seven past four, and the last of what the vans had brought was still being carried in at six to five, the shop open)
  scenario('有貨在門口等著搬的下午，倉儲最先到，再來是外場', ({ then, and }) => {
    const floor = new Set(['server-d', 'server-e']), keeper = new Set(['stock-g'])
    then('倉儲第一個到，15:50 以前', () => {
      for (let day = 1; day < 31; day++) {
        const t = arrivalsOf(crew, day, floor, undefined, keeper), by = [...t].sort((a, b) => a[1] - b[1])
        expect(by[0][0], `第 ${day} 天`).toBe('stock-g'); expect(by[0][1]).toBeLessThan(15 * 60 + 50)
        expect(new Set([by[1][0], by[2][0]])).toEqual(floor)
      }
    })
    and('有廚師要先準備的話：廚師、倉儲、外場', () => {
      for (let day = 1; day < 31; day++) {
        const by = [...arrivalsOf(crew, day, floor, new Set(['chef-a']), keeper)].sort((a, b) => a[1] - b[1])
        expect([by[0][0], by[1][0]], `第 ${day} 天`).toEqual(['chef-a', 'stock-g']); expect(by[1][1]).toBeLessThan(15 * 60 + 50); expect(new Set([by[2][0], by[3][0]])).toEqual(floor)
      }
    })
    and('沒有倉儲的晚上，順序跟以前一樣', () => {
      for (let day = 1; day < 31; day++) expect([...arrivalsOf(crew, day, floor, undefined, new Set())]).toEqual([...arrivalsOf(crew, day, floor)])
    })
  })
})

feature('開店前到店的員工怎麼進門（第 1117 項）', () => {
  const ready = (open: boolean) => {
    SHOP.open = open
    SHOP.day = 4
    SHOP.counted = open
    SHOP.openedAt = open ? performance.now() : -1e9
    PREP_CREW.day = 5
    PREP_CREW.at = new Map([['a', 1000], ['b', 1010]])
    PREP_CREW.came.clear()
  }
  scenario('還沒到自己的時間：還不出現', ({ then }) => {
    then('時間未到，等著', () => { ready(false); expect(comeInNow('a', 999)).toBe('wait') })
  })
  scenario('到了自己的時間：從門口走進來，記下已經來了', ({ then, and }) => {
    then('時間一到就走進來', () => { ready(false); expect(comeInNow('a', 1000.5)).toBe('walk') })
    and('記在已經來的名單上', () => { expect(PREP_CREW.came.has('a')).toBe(true) })
  })
  scenario('時間被跳過（按了下一個營業日）：已經到了，直接在位置上，不會一群人一起從門口湧進來', ({ then }) => {
    then('過了自己的時間好幾分鐘才看到：已經在位置上', () => { ready(false); expect(comeInNow('b', 1010 + ARRIVE_LATE + 5)).toBe('there') })
  })
  scenario('開店那一刻：開店前已經進來的不會再從門口走一次；還沒來的照舊走進來', ({ then, and }) => {
    then('開店前已經來的：直接在位置上', () => { ready(false); comeInNow('a', 1001); SHOP.open = true; SHOP.counted = true; SHOP.openedAt = performance.now(); expect(comeInNow('a', 1100)).toBe('there') })
    and('不在名單上的（開店前沒排到的）：開店頭幾秒從門口走進來', () => { expect(comeInNow('x', 1100)).toBe('walk') })
  })
})
