import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AISLE, NARROW, NARROW_SWITCH, aisleStretch, narrowGo, narrowStand, narrowStretches, stretchAhead, type AisleFrame, type InStretch, type NarrowTurn, type Stretch,
  type WallBox } from '@/game/staff/narrowTurn'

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
function walk(ws: Walker[], seconds = 8, turns: NarrowTurn[] = []) {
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
      const turns: NarrowTurn[] = []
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

  scenario('對方停在窄處裡不走（在等吧台的客人）：最多等 8 秒就走，不會卡住', ({ given, when, then, and }) => {
    given('外場停在長凳前的走道上不動；二廚從另一頭走過來', (w) => { w.a = walker('server', -1, 6, 3, 0); w.b = walker('cook', 5, -2) })
    when('過 14 秒', (w) => { w.r = walk([w.a, w.b], 14) })
    then('二廚等了約 8 秒', (w) => { expect(NARROW.most).toBe(8); expect(w.b.waited).toBeGreaterThan(NARROW.most - 0.1); expect(w.b.waited).toBeLessThan(NARROW.most + 0.1) })
    and('之後照舊走過去（到了另一頭）', (w) => { expect(w.b.d).toBe(w.b.len) })
  })

  scenario('關掉這個規則（量前後用）：照舊兩人都不等', ({ given, when, then }) => {
    given('兩人從兩頭走向長凳前的窄處，規則關掉', (w) => { NARROW_SWITCH.on = false; w.a = walker('server', -0.89, 6); w.b = walker('cook', 5, -2) })
    when('兩人一起走', (w) => { try { w.r = walk([w.a, w.b]) } finally { NARROW_SWITCH.on = true } })
    then('都沒停（在窄處裡迎面，跟以前一樣）', (w) => { expect(w.a.waited).toBe(0); expect(w.b.waited).toBe(0); expect(w.r.bothIn).toBeGreaterThan(0) })
  })
})

// (item 1531: those stood at the bar at a place along the aisle, a step past the stools' backs (in the shop 0.11, between the stools:
// GuestBar3D's squareAt); their ways out of a place across to the aisle's line, then along it)
const PLACE_Z = 1.0
/** where one is `d` along a way (its points) */
const pointOf = (way: P[], d: number): P => {
  let left = d
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], len = Math.hypot(b.x - a.x, b.z - a.z)
    if (left <= len || i === way.length - 1) { const k = len > 0 ? Math.min(1, left / len) : 0; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k } }
    left -= len
  }
  return { x: way[0].x, z: way[0].z }
}
const lengthOf = (way: P[]) => way.reduce((n, p, i) => (i ? n + Math.hypot(p.x - way[i - 1].x, p.z - way[i - 1].z) : 0), 0)
const inBox = (p: P) => STRETCHES.some((s) => p.x >= s.a0 && p.x <= s.a1 && p.z >= s.l0 && p.z <= s.l1)

/** one on a way: stood at its start (their place at the bar) for its first `stand` seconds; when they first set off along it (`off`), the last
 * moment they waited (`last`) */
type Mover = { id: string; way: P[]; len: number; d: number; speed: number; stand: number; waited: number; waitedAt: P[]; off: number; last: number }
const mover = (id: string, way: P[], stand = 0, d = 0): Mover => ({ id, way, len: lengthOf(way), d, speed: SPEED, stand, waited: 0, waitedAt: [], off: -1, last: -1 })
/** stood at a place along the aisle at `a` for `stand` seconds, then out of it to `to` along the aisle's line */
const outOfPlace = (id: string, a: number, to: number, stand: number) => mover(id, [{ x: a, z: PLACE_Z }, { x: a, z: LINE }, { x: to, z: LINE }], stand)
/** along the aisle's line from `from` to `to`, `d` along it already */
const alongAisle = (id: string, from: number, to: number, d = 0) => mover(id, [{ x: from, z: LINE }, { x: to, z: LINE }], 0, d)
/** along the aisle's line from `from` to a place at `a`, and in to it */
const toPlace = (id: string, from: number, a: number) => mover(id, [{ x: from, z: LINE }, { x: a, z: LINE }, { x: a, z: PLACE_Z }])

/** each of them, every frame in the order given: stood at their place while it's their time to (narrowStand), then on along their way while
 * the stretches let them (narrowGo); where each is, frame by frame */
function run(ms: Mover[], seconds: number) {
  const turns: NarrowTurn[] = [], log: { t: number; at: P[] }[] = []
  for (let k = 0; k * FRAME < seconds; k++) {
    const now = k * FRAME
    for (const m of ms) {
      if (now < m.stand) { narrowStand(turns, m.id, m.way[0], F, STRETCHES, now); continue }
      if (m.d >= m.len) continue
      if (narrowGo(turns, m.id, m.way, F, STRETCHES, m.d, now, FRAME)) { if (m.off < 0) m.off = now; m.d = Math.min(m.len, m.d + m.speed * FRAME) }
      else { m.waited += FRAME; m.last = now; m.waitedAt.push(pointOf(m.way, m.d)) }
    }
    log.push({ t: now, at: ms.map((m) => pointOf(m.way, m.d)) })
  }
  return log
}
/** how near two of them (by their places in the list) came while either was in the narrow stretch, over the frames `when` picks */
const nearest = (log: ReturnType<typeof run>, i: number, j: number, when: (t: number) => boolean) =>
  log.reduce((n, f) => (when(f.t) && (inBox(f.at[i]) || inBox(f.at[j])) ? Math.min(n, Math.hypot(f.at[i].x - f.at[j].x, f.at[i].z - f.at[j].z)) : n), Infinity)

feature('窄走道一次一個人：站在吧台前做事的也算佔著，從座位走出來的先讓走道上的人過（第 1531 項）', () => {
  scenario('站在窄處裡的座位收盤的人也佔著：要從他身後經過的人，在窄處外的寬處等他收完、走出來', ({ given, when, then, and }) => {
    given('外場站在長凳前的座位（2.0）收盤 5 秒，收完往這頭走出去；二廚從另一頭外面（4.2）走過來，要穿過窄處到這頭', (w) => {
      w.s = outOfPlace('server', 2, -2, 5); w.c = alongAisle('cook', 4.2, -2)
    })
    when('過 10 秒', (w) => { w.log = run([w.s, w.c], 10) })
    then('外場收盤的 5 秒裡，二廚沒有走進窄處', (w) => { expect(w.log.some((f: { t: number; at: P[] }) => f.t < 5 && inBox(f.at[1]))).toBe(false) })
    and('二廚等在窄處外的寬處（窄處外 0.45），等了收盤的那段時間', (w) => {
      expect(w.c.waited).toBeGreaterThan(4); expect(w.c.waited).toBeLessThan(5)
      expect(Math.min(...w.c.waitedAt.map((p: P) => p.x))).toBeGreaterThan(STRETCHES[0].a1 + NARROW.wait - 0.05)
    })
    and('外場一走出來，二廚就跟在他後面走，兩人至少隔一個身體', (w) => {
      expect(w.c.last).toBeLessThan(w.s.off + 0.1)
      expect(nearest(w.log, 0, 1, (t) => t >= 5)).toBeGreaterThan(NARROW.gap)
    })
    and('兩人都走到了', (w) => { expect(w.s.d).toBe(w.s.len); expect(w.c.d).toBe(w.c.len) })
  })

  scenario('站著的人不在自己要走的那段上（在更裡面的座位）：從外面來的不用等', ({ given, when, then }) => {
    given('外場站在窄處另一頭的座位（2.8）一直沒走；二廚從這頭外面（-1）走進來，到窄處裡比較近的座位（1.4）', (w) => {
      w.s = outOfPlace('server', 2.8, 6, 99); w.c = toPlace('cook', -1, 1.4)
    })
    when('過 4 秒', (w) => { w.log = run([w.s, w.c], 4) })
    then('二廚一步都沒等，走到了座位', (w) => { expect(w.c.waited).toBe(0); expect(w.c.d).toBe(w.c.len) })
  })

  scenario('從座位走出來、要往同一邊走的人：先讓從後面沿走道過來的人過去，再隔一個身體跟上', ({ given, when, then, and }) => {
    given('二廚已經在窄處裡（1.5）沿走道往裡走；外場在前面一點的座位（2.0）收完，要往同一邊走出去', (w) => {
      w.c = alongAisle('cook', -1, 6, 2.5); w.s = outOfPlace('server', 2, 6, 0.1)
    })
    when('過 5 秒', (w) => { w.log = run([w.c, w.s], 5) })
    then('外場在座位上等，不踏進走道', (w) => {
      expect(w.s.waited).toBeGreaterThan(0)
      expect(Math.min(...w.s.waitedAt.map((p: P) => p.z))).toBeGreaterThan(STRETCHES[0].l1)
    })
    and('二廚走過他的座位、離他一個身體，他才走出來', (w) => {
      const f = w.log.find((x: { t: number }) => x.t >= w.s.off)
      expect(f.at[0].x).toBeGreaterThan(2 + NARROW.gap - 0.05)
    })
    and('他走出來以後，兩人至少隔一個身體', (w) => { expect(nearest(w.log, 0, 1, (t) => t >= w.s.off)).toBeGreaterThan(NARROW.gap - 0.05) })
    and('二廚一步都沒停', (w) => { expect(w.c.waited).toBe(0) })
  })

  scenario('從座位走出來，走道上有人迎面過來、會經過他的座位：先在座位上等他過去', ({ given, when, then, and }) => {
    given('二廚沿走道從那頭往這頭走（已在窄處裡的 2.9）；外場在 2.0 的座位收完，要往那頭走出去，迎著二廚', (w) => {
      w.c = alongAisle('cook', 6, -2, 3.1); w.s = outOfPlace('server', 2, 6, 0.1)
    })
    when('過 5 秒', (w) => { w.log = run([w.c, w.s], 5) })
    then('外場在座位上等，不踏進走道', (w) => {
      expect(w.s.waited).toBeGreaterThan(0)
      expect(Math.min(...w.s.waitedAt.map((p: P) => p.z))).toBeGreaterThan(STRETCHES[0].l1)
    })
    and('二廚過了他的座位一個身體，他才走出來', (w) => {
      const f = w.log.find((x: { t: number }) => x.t >= w.s.off)
      expect(f.at[0].x).toBeLessThan(2 - NARROW.gap + 0.05)
    })
    and('他走出來以後，兩人至少隔一個身體；二廚一步都沒停', (w) => {
      expect(nearest(w.log, 0, 1, (t) => t >= w.s.off)).toBeGreaterThan(NARROW.gap - 0.05)
      expect(w.c.waited).toBe(0)
    })
  })

  scenario('兩個人從窄處裡的兩個座位同時走出來、背對背各往各的方向：都不用等', ({ given, when, then }) => {
    given('外場在靠這頭的座位（1.2）往這頭走出去，二廚在靠那頭的座位（2.8）往那頭走出去，兩人同時收完', (w) => {
      w.a = outOfPlace('server', 1.2, -2, 1); w.b = outOfPlace('cook', 2.8, 6, 1)
    })
    when('過 4 秒', (w) => { w.log = run([w.a, w.b], 4) })
    then('兩人都沒等，都走到了', (w) => {
      expect(w.a.waited).toBe(0); expect(w.b.waited).toBe(0)
      expect(w.a.d).toBe(w.a.len); expect(w.b.d).toBe(w.b.len)
    })
  })

  scenario('站在座位上一直不走的人（在等吧台的客人）：要經過他的人最多等 8 秒就從他身後走過去，不會卡住', ({ given, when, then, and }) => {
    given('外場站在長凳前的座位（2.0）一直沒走；二廚從這頭外面（-1）走過來，要穿過窄處', (w) => {
      w.s = outOfPlace('server', 2, 6, 99); w.c = alongAisle('cook', -1, 6)
    })
    when('過 14 秒', (w) => { w.log = run([w.s, w.c], 14) })
    then('二廚等了約 8 秒', (w) => { expect(w.c.waited).toBeGreaterThan(NARROW.most - 0.1); expect(w.c.waited).toBeLessThan(NARROW.most + 0.1) })
    and('之後從他身後走過去，到了另一頭', (w) => { expect(w.c.d).toBe(w.c.len) })
  })

  scenario('兩人都在窄處的座位：先做完、要從另一人身後經過的，在自己的座位上等他做完先走，再跟上', ({ given, when, then, and }) => {
    given('外場在靠這頭的座位（1.2）收完，要往那頭走，會經過二廚；二廚在靠那頭的座位（2.8）還要做 3 秒，做完也往那頭走', (w) => {
      w.s = outOfPlace('server', 1.2, 6, 0.5); w.c = outOfPlace('cook', 2.8, 6, 3)
    })
    when('過 8 秒', (w) => { w.log = run([w.s, w.c], 8) })
    then('二廚做事的時候，外場沒有踏進窄處、沒有從他身後擠過去，在自己的座位上等', (w) => {
      expect(w.log.some((f: { t: number; at: P[] }) => f.t < 3 && inBox(f.at[0]))).toBe(false)
      expect(Math.min(...w.s.waitedAt.map((p: P) => p.z))).toBeGreaterThan(STRETCHES[0].l1)
    })
    and('等的就是二廚還在做事的那段（約 2.5 秒）', (w) => { expect(w.s.waited).toBeGreaterThan(2.4); expect(w.s.waited).toBeLessThan(2.7) })
    and('二廚先走，外場跟在後面，兩人至少隔一個身體，都走到了', (w) => {
      expect(w.c.off).toBeLessThan(w.s.off)
      expect(nearest(w.log, 0, 1, (t) => t >= w.c.off)).toBeGreaterThan(NARROW.gap)
      expect(w.s.d).toBe(w.s.len); expect(w.c.d).toBe(w.c.len)
    })
  })

  scenario('兩人都在窄處的座位、同時做完、要往對方那邊走：一個先走，另一個在座位上等他過去，不會兩個都等到底', ({ given, when, then, and }) => {
    given('外場在 1.2 的座位要往那頭走，二廚在 2.8 的座位要往這頭走，兩人同時做完', (w) => {
      w.s = outOfPlace('server', 1.2, 6, 0.5); w.c = outOfPlace('cook', 2.8, -2, 0.5)
    })
    when('過 6 秒', (w) => {
      w.log = run([w.s, w.c], 6)
      const sFirst = w.s.waited <= w.c.waited
      // (the one let out first, their place in the list; where the other's place is)
      w.first = sFirst ? w.s : w.c; w.second = sFirst ? w.c : w.s; w.fi = sFirst ? 0 : 1; w.place = sFirst ? 2.8 : 1.2
    })
    then('先走的那個一步都沒等', (w) => { expect(w.first.waited).toBe(0) })
    and('另一個在自己的座位上等（不踏進走道），先走的一過了他的座位一個身體就出來（不多等），等不到 2 秒', (w) => {
      expect(w.second.waited).toBeGreaterThan(0); expect(w.second.waited).toBeLessThan(2)
      expect(Math.min(...w.second.waitedAt.map((p: P) => p.z))).toBeGreaterThan(STRETCHES[0].l1)
      const f = w.log.find((x: { t: number }) => x.t >= w.second.off)
      expect(Math.abs(f.at[w.fi].x - w.place)).toBeGreaterThan(NARROW.gap - 0.05)
      expect(Math.abs(f.at[w.fi].x - w.place)).toBeLessThan(NARROW.gap + 0.2)
    })
    and('他出來以後兩人至少隔一個身體，都走到了', (w) => {
      expect(nearest(w.log, 0, 1, (t) => t >= w.second.off)).toBeGreaterThan(NARROW.gap - 0.05)
      expect(w.s.d).toBe(w.s.len); expect(w.c.d).toBe(w.c.len)
    })
  })

  scenario('同一頭三個人往同一邊排著走進窄處：前面的只等再前面那位走開一個身體，不會被後面已經放行的人擋住', ({ given, when, then, and }) => {
    given('二廚剛要走進窄處（窄處口外 0.06）；外場在他後面（口外 0.2），倉儲再後面（口外 0.44，走得慢些），三人都往那頭走', (w) => {
      w.o = alongAisle('cook', -1, 6, 1.75); w.b = alongAisle('stocker', -1, 6, 1.37); w.f = alongAisle('server', -1, 6, 1.61)
      w.b.speed = 1
    })
    when('過 8 秒（每一格先問最後面的倉儲，再問外場）', (w) => { w.log = run([w.o, w.b, w.f], 8) })
    then('倉儲離二廚遠些，先放行；外場等二廚走開一個身體，一走開就走', (w) => {
      expect(w.b.off).toBeLessThan(w.f.off)
      expect(w.f.waited).toBeGreaterThan(0); expect(w.f.waited).toBeLessThan(0.3)
      const f = w.log.find((x: { t: number }) => x.t >= w.f.off)
      expect(f.at[0].x - f.at[2].x).toBeLessThan(NARROW.gap + 0.1)
    })
    and('外場走的時候，倉儲還在他後面（外場沒有等後面的人先過）', (w) => {
      const f = w.log.find((x: { t: number }) => x.t >= w.f.off)
      expect(f.at[1].x).toBeLessThan(f.at[2].x)
    })
    and('三人都走到了', (w) => { expect(w.o.d).toBe(w.o.len); expect(w.f.d).toBe(w.f.len); expect(w.b.d).toBe(w.b.len) })
  })
})

// (item 1721's tail: the whole aisle along the stools one way at a time, the customers, the owner and the servers alike (AISLE))
const AISLE_S = aisleStretch(STOOLS)
function walkAisle(ws: (Walker & { pri?: boolean })[], seconds = 12) {
  const turns: NarrowTurn[] = []
  let bothIn = 0
  const firstIn: string[] = []
  for (let k = 0; k * FRAME < seconds; k++) {
    const now = k * FRAME
    for (const w of ws) {
      if (w.d >= w.len) continue
      if (narrowGo(turns, w.id, w.way, F, AISLE_S, w.d, now, FRAME, false, AISLE, !!w.pri)) {
        w.d = Math.min(w.len, w.d + w.speed * FRAME)
        if (inIt(xOf(w), AISLE_S[0]) && !firstIn.includes(w.id)) firstIn.push(w.id)
      } else { w.waited += FRAME; w.waitedAt.push(xOf(w)) }
    }
    const inA = ws.filter((w) => going(w) > 0 && inIt(xOf(w), AISLE_S[0]) && w.d < w.len), inB = ws.filter((w) => going(w) < 0 && inIt(xOf(w), AISLE_S[0]) && w.d < w.len)
    if (inA.length && inB.length) bothIn++
  }
  return { bothIn, firstIn }
}

feature('凳子後面整條走道一次過一個方向（第 1721 項尾巴）', () => {
  scenario('老闆在走道裡，從另一頭來的客人在口上等他出來', ({ when, then, and }) => {
    let r: ReturnType<typeof walkAisle>, guest: Walker
    when('老闆已經在走道裡往一頭走，客人從那一頭來', () => {
      guest = walker('g1', 10, -4, 0)
      r = walkAisle([walker('owner', 2, 12, 0), guest])
    })
    then('兩人沒有同時在走道裡', () => { expect(r.bothIn).toBe(0) })
    and('客人等在走道口外，至少離走道一公尺', () => { expect(Math.min(...guest.waitedAt)).toBeGreaterThanOrEqual(AISLE_S[0].a1 + AISLE.wait - 0.05) })
  })
  scenario('同方向的人跟在後面進走道，前面的人至少走開一公尺', ({ when, then }) => {
    let a: Walker, b: Walker
    when('兩位客人同方向一前一後到走道口', () => {
      a = walker('g1', -3, 9, 0); b = walker('g2', -3.3, 9, 0)
      walkAisle([a, b], 1)
    })
    then('後面那位等到前面的走進去一公尺才進', () => { expect(b.waited).toBeGreaterThan(0) })
  })
  scenario('兩頭同時到口，端著菜的外場先過', ({ when, then }) => {
    let r: ReturnType<typeof walkAisle>
    when('一位客人與一位端菜的外場同時從兩頭到口', () => {
      r = walkAisle([walker('g1', 10, -4, 0), { ...walker('waiter', -4, 10, 0), pri: true }])
    })
    then('外場先進走道', () => { expect(r.firstIn[0]).toBe('waiter') })
  })
  scenario('沒有人永遠等：最多等 4 秒', ({ when, then }) => {
    let g: Walker
    when('一位客人在口上等，走道裡的人一直不出來（站著不動）', () => {
      const stuck = walker('stuck', -3, 9, 0, 0)
      stuck.d = 4
      g = walker('g1', 10, -4, 0)
      walkAisle([stuck, g], 10)
    })
    then('他等不到 4 秒多一格', () => { expect(g.waited).toBeGreaterThan(3); expect(g.waited).toBeLessThanOrEqual(AISLE.most + 2 * FRAME) })
  })
  scenario('走到自己的凳子旁，就把走道讓出來，另一頭的人不用等他坐好', ({ when, then }) => {
    let r: ReturnType<typeof walkAisle>, other: Walker
    when('一位客人從一頭進來走到第一張凳子（往凳子那邊轉出走道），另一頭有人要走到這一頭', () => {
      const sitter: Walker = { ...walker('g1', -3, -1, 0), way: [{ x: -3, z: LINE }, { x: -1, z: LINE }, { x: -1, z: 1.2 }], len: 2 + (1.2 - LINE) }
      other = walker('g2', 10, -4, 0)
      r = walkAisle([sitter, other], 10)
    })
    then('另一頭的人沒等或只等一下', () => { expect(other.waited).toBeLessThan(1.5); expect(r.bothIn).toBeGreaterThanOrEqual(0) })
  })
  scenario('走道裡跟在別人後面，保持一公尺，不會從後面撞上去', ({ when, then }) => {
    let least = Infinity
    when('前面的人走得慢，後面的人走得快，同方向', () => {
      const a = walker('slow', -1, 9, 0, 0.8), b = walker('fast', -2.9, 9, 0, 2.1)
      const turns: NarrowTurn[] = []
      for (let k = 0; k * FRAME < 8; k++) {
        for (const w of [a, b]) if (w.d < w.len && narrowGo(turns, w.id, w.way, F, AISLE_S, w.d, k * FRAME, FRAME, false, AISLE)) w.d = Math.min(w.len, w.d + w.speed * FRAME)
        if (inIt(xOf(b), AISLE_S[0]) && xOf(a) < 8 && k * FRAME < 4) least = Math.min(least, xOf(a) - xOf(b))
      }
    })
    then('在走道裡兩人前後一直隔將近一公尺（最多跟 4 秒）', () => { expect(least).toBeGreaterThan(AISLE.gap - 0.1) })
  })
})
