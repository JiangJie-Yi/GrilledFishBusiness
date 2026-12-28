import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GATE_TURN, crossingAhead, gateGo, gateStood, gateTurn, gatesGo, waitingAt, type Crossing, type GateLine } from '@/game/staff/gateTurn'

// (item 1459: those walking through one of the bar's gates, on one line square through it: each one's place in metres from the gate's line,
// more than nothing on the kitchen's side; a frame a sixtieth of a second; at the servers' pace, 4.2 m a game second (SERVER_SPEED's 2.1 of
// the bar's units, 2 m each))
const FRAME = 1 / 60
type Walker = { id: string; pos: number; side: 1 | -1; speed: number; waited: number; through: number; startSeen: number[] | null }
const walker = (id: string, pos: number, side: 1 | -1, speed = 4.2): Walker => ({ id, pos, side, speed, waited: 0, through: -1, startSeen: null })
/** each of them walking on through the gate from their side while it lets them (in the order given, each frame; when each was through its line,
 * where they all were as each first went on); how near any two came while
 * either was in the doorway (half a metre either side of its line), how many frames two going opposite ways were in it at once */
function walk(ws: Walker[], seconds = 8, turn = gateTurn()) {
  let bothIn = 0, nearIn = Infinity
  for (let k = 0; k * FRAME < seconds; k++) {
    const now = k * FRAME
    for (const w of ws) {
      if (gateGo(turn, w.id, w.pos * w.side, w.side, now, FRAME)) {
        if (!w.startSeen) w.startSeen = ws.map((x) => x.pos)
        w.pos -= w.side * w.speed * FRAME
        if (w.through < 0 && w.pos * w.side < 0) w.through = now
      }
      else w.waited += FRAME
    }
    for (let a = 0; a < ws.length; a++) for (let b = a + 1; b < ws.length; b++) {
      const A = ws[a], B = ws[b], inA = Math.abs(A.pos) < 0.5, inB = Math.abs(B.pos) < 0.5
      if (inA && inB && A.side !== B.side) bothIn++
      if (inA || inB) nearIn = Math.min(nearIn, Math.abs(A.pos - B.pos))
    }
  }
  return { bothIn, nearIn, turn }
}

feature('吧台閘門一次過一個方向', () => {
  scenario('兩個人從兩邊同時走向同一個閘門：先到的先過，另一位在門外一步等', ({ given, when, then, and }) => {
    given('外場從裡面往外走、離門 1.4 公尺；收銀員從外面往裡走、離門 1.5 公尺，兩人一樣快', (w) => { w.a = walker('server', 1.4, 1); w.b = walker('cashier', -1.5, -1) })
    when('兩人一起往門走', (w) => { w.r = walk([w.a, w.b]) })
    then('兩人沒有同時在門口（門線前後 0.5 公尺）', (w) => { expect(w.r.bothIn).toBe(0) })
    and('有人在門口時，另一位離他至少一個身體（0.66 公尺）再多一點', (w) => { expect(w.r.nearIn).toBeGreaterThan(0.9) })
    and('先到的外場一步都不用等', (w) => { expect(w.a.waited).toBe(0) })
    and('收銀員等外場過了門、從自己身邊走過去才走，等不到一秒', (w) => { expect(w.b.waited).toBeGreaterThan(0.5); expect(w.b.waited).toBeLessThan(1) })
    and('收銀員起步時，外場已經在他外面（走過他身邊了，不是迎面還在那條路上）', (w) => { expect(w.b.startSeen![0]).toBeLessThan(w.b.startSeen![1] - 0.3) })
  })

  scenario('兩個人從不同地方同時走到門前、要往同一邊去：一個先過，另一個隔一個身體跟上，不並肩擠過', ({ given, when, then, and }) => {
    given('外場和二廚同時走到離門 1.2 公尺的地方，都要往外走', (w) => { w.a = walker('server', 1.2, 1); w.b = walker('cook', 1.2, 1) })
    when('兩人一起往門走', (w) => { w.r = walk([w.a, w.b]) })
    then('有人在門口時，兩人沒有近到碰在一起（0.66 公尺）', (w) => { expect(w.r.nearIn).toBeGreaterThan(0.66) })
    and('後面的只等一下（不到半秒）', (w) => { expect(w.b.waited).toBeGreaterThan(0); expect(w.b.waited).toBeLessThan(0.5) })
    and('之後兩人前後隔著一個身體走', (w) => { expect(w.b.pos - w.a.pos).toBeGreaterThan(GATE_TURN.gap - 0.05) })
  })

  scenario('對面已經有人在等：同方向後來的不插隊跟上，輪到對面的先過', ({ given, when, then, and }) => {
    given('外場正往外過門（離門 0.3 公尺）；收銀員在外面等著要進來；二廚在外場後面 1.3 公尺也要往外，比收銀員晚到', (w) => {
      w.t = gateTurn()
      w.a = walker('server', 0.3, 1); w.b = walker('cashier', -1.4, -1); w.c = walker('cook', 1.6, 1)
      expect(gateGo(w.t, 'server', 0.3, 1, 0, FRAME)).toBe(true)
    })
    when('三人一起往門走', (w) => { w.r = walk([w.a, w.b, w.c], 8, w.t) })
    then('兩個方向的人沒有同時在門口', (w) => { expect(w.r.bothIn).toBe(0) })
    and('收銀員比二廚先過門', (w) => { expect(w.b.through).toBeGreaterThan(0); expect(w.c.through).toBeGreaterThan(w.b.through) })
    and('二廚等收銀員過了門才走，也不超過最長的等待', (w) => { expect(w.c.waited).toBeGreaterThan(w.b.waited); expect(w.c.waited).toBeLessThan(GATE_TURN.most) })
  })

  scenario('有人停在門口不走：等的人最多等幾秒就照舊過去，不會一直卡住', ({ given, when, then, and }) => {
    given('有人停在門線上（離門 0）', (w) => { w.t = gateTurn(); expect(gateGo(w.t, 'stuck', 0, 1, 0, FRAME)).toBe(true) })
    when('另一位從對面走到門外一步，每格問一次能不能走', (w) => {
      w.waited = 0
      for (let k = 1; k < 60 * 10; k++) {
        gateGo(w.t, 'stuck', 0, 1, k * FRAME, FRAME)
        if (gateGo(w.t, 'other', 0.9, -1, k * FRAME, FRAME)) break
        w.waited += FRAME
      }
    })
    then(`等了 ${GATE_TURN.most} 秒左右就走`, (w) => { expect(w.waited).toBeGreaterThan(GATE_TURN.most - 0.1); expect(w.waited).toBeLessThan(GATE_TURN.most + 0.1) })
    and('門還是停著的人的（等的人沒有搶走）', (w) => { expect(w.t.by.has('stuck')).toBe(true); expect(w.t.by.has('other')).toBe(false) })
  })

  scenario('抱著貨的人站在門口讓路（第 2029 項）：兩邊的人都等他走開，不是等四秒就從他身上走過去', ({ given, when, then, and }) => {
    given('他站在門口外面，廚房裡一位要出來、外面一位要進去', (w) => { w.t = gateTurn(); w.now = 0 })
    when('他站了八秒', (w) => {
      w.let = 0
      for (; w.now < 8; w.now += FRAME) { gateStood(w.t, 'porter', 0.75, w.now); if (gateGo(w.t, 'server', 1.4, 1, w.now, FRAME)) w.let++; if (gateGo(w.t, 'cashier', 1.4, -1, w.now, FRAME)) w.let++ }
    })
    then('這八秒沒有人過去', (w) => { expect(w.let).toBe(0) })
    and('他走開半秒後，先等的先過，另一位接著等', (w) => {
      w.now += GATE_TURN.stale + 0.05
      expect([gateGo(w.t, 'server', 1.4, 1, w.now, FRAME), gateGo(w.t, 'cashier', 1.4, -1, w.now, FRAME)]).toEqual([true, false])
    })
  })
  scenario('佔著門的人走開了（換了路、看不見了）：門很快空出來，不會一直被占', ({ given, when, then, and }) => {
    given('外場拿了門，之後就沒再問（改走別條路）', (w) => { w.t = gateTurn(); gateGo(w.t, 'server', 0.5, 1, 0, FRAME) })
    when(`過了 ${GATE_TURN.stale} 秒多，收銀員從對面走到門外`, (w) => { w.go = gateGo(w.t, 'cashier', 0.8, -1, GATE_TURN.stale + 0.1, FRAME) })
    then('收銀員直接過，門換成他的', (w) => { expect(w.go).toBe(true); expect(w.t.by.has('cashier')).toBe(true); expect(w.t.by.has('server')).toBe(false) })
    and('他不算在等', (w) => { expect(waitingAt(w.t, 'cashier')).toBe(false) })
  })

  scenario('還沒走到門外一步的、已經過了門離開門口的，都照常走', ({ given, then, and }) => {
    given('門是往外走的外場的', (w) => { w.t = gateTurn(); gateGo(w.t, 'server', 0.2, 1, 0, FRAME) })
    then(`對面離門還有 ${GATE_TURN.wait + 0.2} 公尺的照常走`, (w) => { expect(gateGo(w.t, 'cook', GATE_TURN.wait + 0.2, -1, 0.01, FRAME)).toBe(true) })
    and(`已經過門 ${GATE_TURN.clear + 0.1} 公尺的照常走`, (w) => { expect(gateGo(w.t, 'boss', -GATE_TURN.clear - 0.1, -1, 0.01, FRAME)).toBe(true) })
    and('對面走到門外一步的停下來等', (w) => { expect(gateGo(w.t, 'cook', GATE_TURN.wait - 0.1, -1, 0.02, FRAME)).toBe(false); expect(waitingAt(w.t, 'cook')).toBe(true) })
  })
})

// (a gate's line along x through the middle, the kitchen's side +z; the doorway a metre wide)
const LINE: GateLine = { x: 0, z: 0, lx: 0, lz: 1, ax: 1, az: 0, half: 0.5 }
const p = (x: number, z: number) => ({ x, y: 0, z })
const out = (): Crossing => ({ gate: -1, to: 0, side: 0 })

feature('從走的路找出要過哪個閘門、還差多遠', () => {
  scenario('外場從自己的位置走出閘門到走道：找到那個門，離門線還有多遠、從廚房那邊來', ({ given, then, and }) => {
    given('外場的路：自己的位置（廚房裡 1.7 公尺、偏 0.6）、門前 0.84、門外 1.0、走道 2.46，再沿走道 2 公尺', (w) => {
      w.way = [p(0.6, 1.7), p(0, 0.84), p(0, -1), p(0, -2.46), p(2, -2.46)]
      w.c = out()
    })
    then('站在自己的位置時，離門線約 1.89 公尺、從廚房那邊來', (w) => {
      expect(crossingAhead(w.way, null, [LINE], 0, 1, w.c)).toBe(true)
      expect(w.c.gate).toBe(0); expect(w.c.to).toBeCloseTo(Math.hypot(0.6, 0.86) + 0.84, 3); expect(w.c.side).toBe(1)
    })
    and('過了門 0.4 公尺時還算在門口（負的，還沒離開）', (w) => {
      expect(crossingAhead(w.way, null, [LINE], Math.hypot(0.6, 0.86) + 0.84 + 0.4, 1, w.c)).toBe(true)
      expect(w.c.to).toBeCloseTo(-0.4, 3)
    })
    and(`過了門超過 ${GATE_TURN.clear} 公尺就沒有門了`, (w) => {
      expect(crossingAhead(w.way, null, [LINE], Math.hypot(0.6, 0.86) + 0.84 + GATE_TURN.clear + 0.05, 1, w.c)).toBe(false)
    })
  })

  scenario('外場從座位旁走回自己的位置：同一條路從尾端往回走，找得到要進的門、從外面那邊來', ({ given, then, and }) => {
    given('外場出去的那條路（自己的位置、門前 0.84、門外 1.0、走道 2.46，再沿走道 2 公尺），從尾端往回走', (w) => {
      w.way = [p(0.6, 1.7), p(0, 0.84), p(0, -1), p(0, -2.46), p(2, -2.46)]
      w.c = out()
    })
    then('剛從座位旁起步時，離門線 4.46 公尺（沿走道 2、走道到門線 2.46）、從外面那邊來', (w) => {
      expect(crossingAhead(w.way, null, [LINE], 0, 1, w.c, true)).toBe(true)
      expect(w.c.gate).toBe(0); expect(w.c.to).toBeCloseTo(4.46, 3); expect(w.c.side).toBe(-1)
    })
    and('走到門外 1 公尺時，離門線 1 公尺', (w) => {
      expect(crossingAhead(w.way, null, [LINE], 3.46, 1, w.c, true)).toBe(true)
      expect(w.c.to).toBeCloseTo(1, 3)
    })
    and('進了門 1.88 公尺（快到自己的位置）就沒有門了', (w) => {
      expect(GATE_TURN.clear).toBeLessThan(1.88)
      expect(crossingAhead(w.way, null, [LINE], 4.46 + 1.88, 1, w.c, true)).toBe(false)
    })
  })

  scenario('沿著吧台走、或在門洞外面越過那條線的，不算過門', ({ then, and }) => {
    then('沿著吧台走（不越過門線）沒有門', () => { expect(crossingAhead([p(-2, 0.3), p(2, 0.3)], null, [LINE], 0, 1, out())).toBe(false) })
    and('在門洞外 2 公尺越過那條線（是吧台本身的位置）也沒有門', () => { expect(crossingAhead([p(2, 1), p(2, -1)], null, [LINE], 0, 1, out())).toBe(false) })
  })

  scenario('上下班的路用自己的單位量（一單位兩公尺）：換算成公尺', ({ given, then }) => {
    given('一條從廚房 1 公尺穿過門到外面 1 公尺的路，它自己的長度是 1 單位', (w) => { w.way = [p(0, 1), p(0, -1)]; w.at = [0, 1]; w.c = out() })
    then('走了 0.25 單位時，離門線 0.5 公尺', (w) => {
      expect(crossingAhead(w.way, w.at, [LINE], 0.25, 2, w.c)).toBe(true)
      expect(w.c.to).toBeCloseTo(0.5, 5); expect(w.c.side).toBe(1)
    })
  })

  scenario('上下班的路從尾端往回走時，也照它自己的單位量', ({ given, then }) => {
    given('同一條路（廚房 1 公尺到外面 1 公尺，自己的長度 1 單位），從外面那頭往回走', (w) => { w.way = [p(0, 1), p(0, -1)]; w.at = [0, 1]; w.c = out() })
    then('走了 0.25 單位時，離門線 0.5 公尺、從外面那邊來', (w) => {
      expect(crossingAhead(w.way, w.at, [LINE], 0.25, 2, w.c, true)).toBe(true)
      expect(w.c.to).toBeCloseTo(0.5, 5); expect(w.c.side).toBe(-1)
    })
  })

  scenario('走回自己位置的外場，門口有人正往外走：在門外一步等，等那人走過自己身邊才走', ({ given, then, and }) => {
    given('二廚正往外過門（離門線 0.4 公尺）', (w) => {
      w.turns = [gateTurn()]
      w.long = [p(0, 1), p(0, -3)]
      expect(gatesGo(w.turns, 'cook', w.long, null, [LINE], 0.6, 1, 0, FRAME)).toBe(true)
    })
    then('從外面往回走、離門線 1 公尺的外場停下來等', (w) => {
      expect(gatesGo(w.turns, 'server', w.long, null, [LINE], 2, 1, FRAME, FRAME, true)).toBe(false)
      expect(waitingAt(w.turns[0], 'server')).toBe(true)
    })
    and('二廚出了門、走過他身邊（門外 1.9 公尺）後，他就走、門換成他的', (w) => {
      gatesGo(w.turns, 'cook', w.long, null, [LINE], 2.9, 1, 2 * FRAME, FRAME)
      expect(gatesGo(w.turns, 'server', w.long, null, [LINE], 2, 1, 2 * FRAME, FRAME, true)).toBe(true)
      expect(w.turns[0].by.has('server')).toBe(true)
    })
  })

  scenario('拿著門的人換了一條不過門的路：門馬上放開，不用等半秒', ({ given, when, then }) => {
    given('外場走在過門的路上、到了門口拿了門', (w) => {
      w.turns = [gateTurn()]
      expect(gatesGo(w.turns, 'server', [p(0, 1), p(0, -1)], null, [LINE], 0.8, 1, 0, FRAME)).toBe(true)
      expect(w.turns[0].by.has('server')).toBe(true)
    })
    when('下一格他改走沿著吧台的路', (w) => { gatesGo(w.turns, 'server', [p(-2, 0.3), p(2, 0.3)], null, [LINE], 0, 1, FRAME, FRAME) })
    then('門空了，對面的人可以直接過', (w) => {
      expect(w.turns[0].by.size).toBe(0)
      expect(gateGo(w.turns[0], 'cashier', 1, -1, 2 * FRAME, FRAME)).toBe(true)
    })
  })
})
