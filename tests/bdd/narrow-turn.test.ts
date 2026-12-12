import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { type GateTurn } from '@/game/staff/gateTurn'
import { NARROW, NARROW_SWITCH, narrowGo, narrowStretches, stretchAhead, type AisleFrame, type InStretch, type Stretch, type WallBox } from '@/game/staff/narrowTurn'

// (item 1528: the first counter's aisle laid along x (the counter's along), across it z out from its wall to the stools' backs 0.9 out; the
// waiting benches against the wall from 1 to 3 along it, their front 0.38 out: 0.52 between them and the stools' backs, as in the shop. The
// bar's units; a frame a sixtieth of a second; at the servers' pace, 2.1 of the bar's units a game second (SERVER_SPEED))
const FRAME = 1 / 60, SPEED = 2.1, HALF = 0.19, LINE = 0.64
const F: AisleFrame = { x: 0, z: 0, ax: 1, az: 0, lx: 0, lz: 1 }
const STOOLS = { back: 0.9, a0: -2, a1: 8 }
const piece = (a0: number, a1: number, front: number): WallBox => ({ a0, a1, front, clear: front + HALF + 0.02 })
const BENCH = piece(1, 3, 0.38)
const STRETCHES = narrowStretches([BENCH], STOOLS, HALF)

type P = { x: number; z: number }
type Walker = { id: string; way: P[]; len: number; d: number; speed: number; waited: number; waitedAt: number[]; started: boolean }
/** one walking along the aisle's line from `from` to `to` (along it), `d` along their way already */
const walker = (id: string, from: number, to: number, d = 0, speed = SPEED): Walker =>
  ({ id, way: [{ x: from, z: LINE }, { x: to, z: LINE }], len: Math.abs(to - from), d, speed, waited: 0, waitedAt: [], started: false })
const xOf = (w: Walker) => w.way[0].x + Math.sign(w.way[1].x - w.way[0].x) * w.d
const going = (w: Walker) => Math.sign(w.way[1].x - w.way[0].x)
const inIt = (x: number, s: Stretch) => x >= s.a0 && x <= s.a1

/** each of them on along their way while the stretches let them (in the order given, each frame); how many frames two going opposite ways
 * were in the narrow stretch at once, how near two going opposite ways came while either was in it */
function walk(ws: Walker[], seconds = 8, turns: GateTurn[] = []) {
  let bothIn = 0, nearIn = Infinity
  for (let k = 0; k * FRAME < seconds; k++) {
    const now = k * FRAME
    for (const w of ws) {
      if (w.d >= w.len) continue
      if (narrowGo(turns, w.id, w.way, F, STRETCHES, w.d, now, FRAME)) w.d = Math.min(w.len, w.d + w.speed * FRAME)
      else { w.waited += FRAME; w.waitedAt.push(xOf(w)) }
    }
    for (let a = 0; a < ws.length; a++) for (let b = a + 1; b < ws.length; b++) {
      const A = ws[a], B = ws[b]
      if (going(A) === going(B)) continue
      const inA = inIt(xOf(A), STRETCHES[0]), inB = inIt(xOf(B), STRETCHES[0])
      if (inA && inB) bothIn++
      if (inA || inB) nearIn = Math.min(nearIn, Math.abs(xOf(A) - xOf(B)))
    }
  }
  return { bothIn, nearIn, turns }
}

feature('第一排吧台後面的窄走道一次過一個方向', () => {
  scenario('長凳前只剩一人寬的那段算窄處；跟它靠得很近的貓架那段算同一段；寬的地方、凳子外面不算', ({ given, when, then, and }) => {
    given('長凳前走道 0.52 寬、貓架前 0.42（離長凳 0.6）、矮櫃前 0.8，還有一件在吧台凳子排完之後', (w) => {
      w.boxes = [BENCH, piece(3.8, 4.2, 0.48), piece(6, 7, 0.1), piece(9, 10, 0.5)]
    })
    when('找出兩人錯不開的窄處', (w) => { w.s = narrowStretches(w.boxes, STOOLS, HALF) })
    then('只有一段：從長凳前到貓架前，兩端各多半個身體', (w) => {
      expect(w.s.length).toBe(1)
      expect(w.s[0].a0).toBeCloseTo(0.81, 5)
      expect(w.s[0].a1).toBeCloseTo(4.39, 5)
    })
    and('橫的範圍從擺設的正面到凳子的椅背', (w) => { expect(w.s[0].l0).toBeCloseTo(0.38, 5); expect(w.s[0].l1).toBeCloseTo(0.9, 5) })
  })

  scenario('沿著走道走的路：知道離進窄處還多遠、離出來還多遠、往哪個方向；倒著走回來的路也一樣', ({ given, when, then, and }) => {
    given('一條從長凳這頭外面彎進走道、穿過長凳前、再走出去的路（三段）', (w) => {
      w.way = [{ x: -1, z: LINE }, { x: 0.9, z: LINE }, { x: 2, z: 0.7 }, { x: 5, z: LINE }]
      w.a = { at: -1, to: 0, past: 0, side: 0 } as InStretch
      w.b = { at: -1, to: 0, past: 0, side: 0 } as InStretch
    })
    when('人在路的起點，以及從終點倒著走回來', (w) => {
      w.okA = stretchAhead(w.way, F, STRETCHES, 0, w.a)
      w.okB = stretchAhead(w.way, F, STRETCHES, 0, w.b, true)
    })
    then('往前走：離進窄處 1.81，三段路裡的那一段算在一起，出來在長凳的另一頭外面', (w) => {
      expect(w.okA).toBe(true)
      expect(w.a.to).toBeCloseTo(1.81, 2)
      const leg2 = Math.hypot(2 - 0.9, 0.7 - LINE), leg3 = Math.hypot(3, 0.7 - LINE)
      expect(w.a.past).toBeCloseTo(1.9 + leg2 + leg3 * ((3.19 - 2) / 3), 2)
      expect(w.a.side).toBe(1)
    })
    and('倒著走回來：從另一頭進去，方向相反', (w) => {
      expect(w.okB).toBe(true)
      expect(w.b.to).toBeGreaterThan(1.7)
      expect(w.b.to).toBeLessThan(1.9)
      expect(w.b.side).toBe(-1)
    })
  })

  scenario('兩個人從兩頭走向長凳前的窄處：先到的先過，另一位在窄處外的寬處等，兩人沒有在窄處裡迎面', ({ given, when, then, and }) => {
    given('外場從這頭往裡走、離窄處 1.7；二廚從另一頭往外走、離窄處 1.81，兩人一樣快', (w) => {
      w.a = walker('server', -0.89, 6); w.b = walker('cook', 5, -2)
    })
    when('兩人一起走', (w) => { w.r = walk([w.a, w.b]) })
    then('兩人從來沒有同時在窄處裡', (w) => { expect(w.r.bothIn).toBe(0) })
    and('有人在窄處裡時，另一位至少在窄處外等的地方（0.45）', (w) => { expect(w.r.nearIn).toBeGreaterThan(NARROW.wait - 0.05) })
    and('先到的外場一步都不用等', (w) => { expect(w.a.waited).toBe(0) })
    and('二廚等外場穿過窄處、從自己身邊走過去才走，不到兩秒', (w) => { expect(w.b.waited).toBeGreaterThan(1); expect(w.b.waited).toBeLessThan(2) })
    and('二廚等的地方在窄處外（寬的地方，讓得開）', (w) => {
      expect(Math.min(...w.b.waitedAt)).toBeGreaterThan(STRETCHES[0].a1 + NARROW.wait - 0.05)
    })
    and('兩人最後都走到了', (w) => { expect(w.a.d).toBe(w.a.len); expect(w.b.d).toBe(w.b.len) })
  })

  scenario('已經走進窄處的人不停下來（窄處裡沒有地方讓），後到的在外面等', ({ given, when, then, and }) => {
    given('二廚已經在長凳前（窄處中間）往外走；外場從另一頭外面 1 個身體遠的地方往裡走', (w) => {
      w.a = walker('cook', 4, -2, 2); w.b = walker('server', -1.2, 6)
    })
    when('兩人一起走', (w) => { w.r = walk([w.a, w.b]) })
    then('在窄處裡的二廚一步都沒停', (w) => { expect(w.a.waited).toBe(0) })
    and('外場在窄處外等他出來', (w) => { expect(w.b.waited).toBeGreaterThan(0); expect(Math.max(...w.b.waitedAt)).toBeLessThan(STRETCHES[0].a0 - NARROW.wait + 0.05) })
    and('兩人沒有同時在窄處裡', (w) => { expect(w.r.bothIn).toBe(0) })
  })

  scenario('同方向的人不用等對面的，隔一個身體跟在後面一起過', ({ given, when, then, and }) => {
    given('外場快走進窄處；另一位外場跟在他後面 0.2 往同一邊走', (w) => { w.a = walker('server1', 0.4, 6); w.b = walker('server2', 0.2, 6) })
    when('兩人一起走', (w) => {
      w.near = Infinity
      const turns: GateTurn[] = []
      for (let k = 0; k * FRAME < 5; k++) {
        for (const x of [w.a, w.b]) {
          if (x.d >= x.len) continue
          if (narrowGo(turns, x.id, x.way, F, STRETCHES, x.d, k * FRAME, FRAME)) x.d = Math.min(x.len, x.d + x.speed * FRAME)
          else x.waited += FRAME
        }
        if (inIt(xOf(w.a), STRETCHES[0]) || inIt(xOf(w.b), STRETCHES[0])) w.near = Math.min(w.near, xOf(w.a) - xOf(w.b))
      }
    })
    then('前面的不用等', (w) => { expect(w.a.waited).toBe(0) })
    and('後面的只停一下，等前面的離他一個身體', (w) => { expect(w.b.waited).toBeGreaterThan(0); expect(w.b.waited).toBeLessThan(0.2) })
    and('在窄處裡兩人前後隔著一個身體', (w) => { expect(w.near).toBeGreaterThan(NARROW.gap - 0.05) })
  })

  scenario('寬的地方迎面不用等（照舊各自讓開）', ({ given, when, then }) => {
    given('兩人在長凳過去、寬的那段迎面走', (w) => { w.a = walker('server', 5, 7.5); w.b = walker('cook', 7.5, 5) })
    when('兩人一起走', (w) => { w.r = walk([w.a, w.b], 3) })
    then('都沒停', (w) => { expect(w.a.waited).toBe(0); expect(w.b.waited).toBe(0) })
  })

  scenario('對方站在窄處裡不走（在等吧台的客人）：最多等 4 秒就走，不會卡住', ({ given, when, then, and }) => {
    given('外場站在長凳前不動；二廚從另一頭走過來', (w) => { w.a = walker('server', -1, 6, 3, 0); w.b = walker('cook', 5, -2) })
    when('過 8 秒', (w) => { w.r = walk([w.a, w.b], 8) })
    then('二廚等了約 4 秒', (w) => { expect(w.b.waited).toBeGreaterThan(NARROW.most - 0.1); expect(w.b.waited).toBeLessThan(NARROW.most + 0.1) })
    and('之後照舊走過去（到了另一頭）', (w) => { expect(w.b.d).toBe(w.b.len) })
  })

  scenario('關掉這個規則（量前後用）：照舊兩人都不等', ({ given, when, then }) => {
    given('兩人從兩頭走向長凳前的窄處，規則關掉', (w) => { NARROW_SWITCH.on = false; w.a = walker('server', -0.89, 6); w.b = walker('cook', 5, -2) })
    when('兩人一起走', (w) => { try { w.r = walk([w.a, w.b]) } finally { NARROW_SWITCH.on = true } })
    then('都沒停（在窄處裡迎面，跟以前一樣）', (w) => { expect(w.a.waited).toBe(0); expect(w.b.waited).toBe(0); expect(w.r.bothIn).toBeGreaterThan(0) })
  })
})
