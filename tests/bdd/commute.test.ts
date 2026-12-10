import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ARRIVE_LATE, comeInNow, LODGERS, PREP_CREW, SHOP } from '@/game/world/shopState'
import { ARRIVE_FROM, ARRIVE_TO, arrivalsOf, commuteOf, delayOf, lineOf, paceOf, talkersOf, yieldTo } from '@/game/staff/commute'
import { OPEN_AT } from '@/game/world/hours'
import { CLOSE_DORM, CLOSE_HOME, OPEN_DORM, OPEN_HOME } from '@/data/commuteLines'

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

feature('開店前員工陸續進店（第 1117 項：「再還未營業前員工就應該得陸續先進店裡來忙一些前置作業。」）', () => {
  const crew = ['chef-a', 'chef-b', 'sous-c', 'server-d', 'server-e', 'cashier-f', 'stock-g']
  scenario('每個人都在開店前到，有時間準備', ({ then, and }) => {
    then('每個人到的時間都在 15:40～16:25 之間', () => {
      for (let day = 1; day < 30; day++) for (const m of arrivalsOf(crew, day).values()) { expect(m).toBeGreaterThanOrEqual(ARRIVE_FROM); expect(m).toBeLessThanOrEqual(ARRIVE_TO) }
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
