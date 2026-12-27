import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { NARROW_RAMP, kitchenPath, kitchenPathThrough, legIn, midNarrows, outOfPieces, reachableNear, roundCounter, type Rect } from '@/game/kitchen/kitchenPath'

// (item 333, the owner's, 2026-11-18: 「外場路線有問題，可否設置碰撞點?」)
const MARGIN = 0.13
const piece = { x0: 1, z0: 1, x1: 2, z1: 2 }
const grown: Rect = { x0: piece.x0 - MARGIN, z0: piece.z0 - MARGIN, x1: piece.x1 + MARGIN, z1: piece.z1 + MARGIN }
const room: Rect = { x0: -1, z0: -1, x1: 4, z1: 4 }
const inPiece = (p: [number, number]) => p[0] > piece.x0 && p[0] < piece.x1 && p[1] > piece.z0 && p[1] < piece.z1

feature('廚房裡的路不穿過擺設（第 333 項）', () => {
  scenario('要去的地方設在擺設裡面時，停在擺設邊上', ({ given, when, then, and }) => {
    given('一件擺設，要去的地方在它裡面、靠近它的一邊', (w) => { w.to = [1.5, 1.9] })
    when('把要去的地方移出擺設', (w) => { w.at = outOfPieces(w.to, [grown], MARGIN) })
    then('站到最近的那一邊外面', (w) => { expect(w.at[0]).toBeCloseTo(1.5, 6); expect(w.at[1]).toBeGreaterThan(piece.z1) })
    and('走過去的每一段都不經過擺設本身', (w) => {
      const way = kitchenPath([0, 0], w.at, room, [grown])!
      for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.02) {
        const p: [number, number] = [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t]
        expect(inPiece(p)).toBe(false)
      }
    })
  })
  scenario('站在擺設旁邊留給人走的空間裡的不動', ({ given, then }) => {
    given('要去的地方在擺設外、留給人走的空間裡', (w) => { w.to = [1.5, 2.05] })
    then('位置不變', (w) => { expect(outOfPieces(w.to, [grown], MARGIN)).toBe(w.to) })
  })
})

// (item 670, the owner's, 2026-11-24: 「注意一下動線，別讓腳色穿越」: a piece put down across the kitchen's way, no way was found with the
// room round everything, and the way was drawn straight through the warmer, the fryer and the serving counter)
const grow = (r: Rect, m = MARGIN): Rect => ({ x0: r.x0 - m, z0: r.z0 - m, x1: r.x1 + m, z1: r.z1 + m })
const inBare = (bare: Rect[], p: [number, number]) => bare.some((r) => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.z0 && p[1] < r.z1)
/** how much of a way lies in the pieces themselves */
const lengthIn = (bare: Rect[], way: [number, number][]) => {
  let n = 0
  for (let i = 1; i < way.length; i++) {
    const L = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]), k = Math.max(1, Math.ceil(L / 0.01))
    for (let s = 0; s < k; s++) { const t = (s + 0.5) / k; if (inBare(bare, [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t])) n += L / k }
  }
  return n
}
const box: Rect = { x0: 0, z0: 0, x1: 4, z1: 3 }

feature('廚房的路被擋住時不拉直線穿過擺設（第 670 項）', () => {
  scenario('兩件擺設中間的縫比留給人走的空間窄，路貼著擺設擠過去', ({ given, when, then, and }) => {
    given('一道從牆到牆的擺設，中間只留 20 公分的縫', (w) => { w.bare = [{ x0: 1.5, z0: 0, x1: 2.0, z1: 1.4 }, { x0: 1.5, z0: 1.6, x1: 2.0, z1: 3 }] })
    when('從一邊走到另一邊', (w) => { w.way = kitchenPath([0.5, 1.5], [3.5, 1.5], box, w.bare.map((r: Rect) => grow(r))) })
    then('找得到路', (w) => { expect(w.way).not.toBeNull() })
    and('整條路都不經過擺設本身', (w) => { expect(lengthIn(w.bare, w.way)).toBe(0) })
  })
  scenario('站的地方被擺設整個圍住，走穿過最少的那條，不是直線', ({ given, when, then, and }) => {
    given('四面都被擋住的角落：上面那道薄，右邊那道厚', (w) => {
      w.bare = [{ x0: 1.0, z0: 0.5, x1: 1.2, z1: 2.5 }, { x0: 2.8, z0: 0.5, x1: 3.4, z1: 2.5 }, { x0: 1.0, z0: 2.3, x1: 3.4, z1: 2.45 }, { x0: 1.0, z0: 0.3, x1: 3.4, z1: 0.8 }]
      w.blocks = w.bare.map((r: Rect) => grow(r))
    })
    when('從角落裡走到右上方外面', (w) => { w.from = [2.0, 1.6]; w.to = [3.8, 2.85]; w.way = kitchenPath(w.from, w.to, box, w.blocks) ?? kitchenPathThrough(w.from, w.to, box, w.blocks) })
    then('繞不出去（擠也擠不過）', (w) => { expect(kitchenPath(w.from, w.to, box, w.blocks)).toBeNull() })
    and('走的那條經過擺設的長度比直線短', (w) => { expect(lengthIn(w.bare, w.way)).toBeLessThan(lengthIn(w.bare, [w.from, w.to]) - 0.1) })
    and('是從薄的那道出去', (w) => { expect(lengthIn(w.bare, w.way)).toBeLessThan(0.3) })
  })
  scenario('外場的站位被圍在角落裡，改站到從閘門走得到的最近那一格', ({ given, when, then, and }) => {
    given('房間左下角被一道 L 形的擺設圍住，站位在角落裡', (w) => {
      w.bare = [{ x0: 0, z0: 0.8, x1: 1.0, z1: 1.0 }, { x0: 0.8, z0: 0, x1: 1.0, z1: 1.0 }]
      w.blocks = w.bare.map((r: Rect) => grow(r))
    })
    when('從閘門那邊找站得住的地方', (w) => { w.at = reachableNear([0.3, 0.3], [3.0, 2.0], box, w.blocks, 0.1) })
    then('找得到', (w) => { expect(w.at).not.toBeNull() })
    and('不在角落裡', (w) => { expect(w.at[0] > 1.0 || w.at[1] > 1.0).toBe(true) })
    and('從那裡走得到閘門，不用穿過擺設', (w) => { const way = kitchenPath(w.at, [3.0, 2.0], box, w.blocks); expect(way).not.toBeNull(); expect(lengthIn(w.bare, way!)).toBe(0) })
    and('離原本的站位不遠', (w) => { expect(Math.hypot(w.at[0] - 0.3, w.at[1] - 0.3)).toBeLessThan(1.6) })
  })
  scenario('站位本來就走得到，就不動', ({ then }) => {
    then('照原本的位置', () => { expect(reachableNear([3.0, 1.0], [3.0, 2.0], box, [grow({ x0: 0, z0: 0.8, x1: 1.0, z1: 1.0 })], 0.1)).toEqual([3.0, 1.0]) })
  })
})

// (items 1031, 1034: the second server's way between the freezer and the serving counter's back (0.51 apart) went 0.19 off the freezer, the
// grid's squares (0.1) only at their middles; in through the first gate 0.197 off the till counter's end and 0.25 off the warmer's side)
const NARROW = 2 * (0.22 + 0.13), ROOM = 0.13
const below: Rect = { x0: 0, z0: 0, x1: 2, z1: 1 }, above: Rect = { x0: 0, z0: 1.51, x1: 2, z1: 2.5 }
const offOf = (p: [number, number], r: Rect) => Math.hypot(Math.max(r.x0 - p[0], 0, p[0] - r.x1), Math.max(r.z0 - p[1], 0, p[1] - r.z1))
/** a way's points every centimetre along it */
const pointsOf = (way: [number, number][]) => {
  const out: [number, number][] = []
  for (let i = 1; i < way.length; i++) {
    const L = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]), k = Math.max(1, Math.ceil(L / 0.01))
    for (let s = 0; s <= k; s++) out.push([way[i - 1][0] + ((way[i][0] - way[i - 1][0]) * s) / k, way[i - 1][1] + ((way[i][1] - way[i - 1][1]) * s) / k])
  }
  return out
}

feature('廚房的窄走道走正中間（第 1031、1034 項）', () => {
  scenario('兩件擺設之間比身體加兩邊空間窄的走道，路拉到正中間', ({ given, when, then, and }) => {
    given('兩件擺設相隔 0.51，路沿著走道、離下面那件 0.19 走過去', (w) => { w.way = [[-1, 1.19], [3, 1.19]] })
    when('拉到窄走道的中線', (w) => { w.out = midNarrows(w.way, [below, above], [ROOM, ROOM], NARROW) })
    then('在走道裡離兩邊一樣遠（各 0.255）', (w) => {
      for (const p of pointsOf(w.out)) if (p[0] > 0.05 && p[0] < 1.95) {
        expect(offOf(p, below)).toBeCloseTo(0.255, 2)
        expect(offOf(p, above)).toBeCloseTo(0.255, 2)
      }
    })
    and('起點與終點不動', (w) => { expect(w.out[0]).toEqual(w.way[0]); expect(w.out.at(-1)).toEqual(w.way.at(-1)) })
    and('只在走道前後一小段漸漸靠過去，再往外照原路', (w) => {
      for (const p of pointsOf(w.out)) if (p[0] < -NARROW_RAMP - 0.01 || p[0] > 2 + NARROW_RAMP + 0.01) expect(p[1]).toBeCloseTo(1.19, 6)
    })
  })
  scenario('夠寬的走道照原路', ({ given, when, then }) => {
    given('兩件擺設相隔 0.9，路離下面那件 0.3 走過去', (w) => { w.way = [[-1, 1.3], [3, 1.3]] })
    when('拉到窄走道的中線', (w) => { w.out = midNarrows(w.way, [below, { ...above, z0: 1.9 }], [ROOM, ROOM], NARROW) })
    then('路不變', (w) => { expect(w.out).toBe(w.way) })
  })
  scenario('拉過去不會比原本更靠近別的擺設', ({ given, when, then }) => {
    given('走道口外有一件擺設，路從它旁邊 0.14 經過再進走道', (w) => {
      w.third = { x0: -0.6, z0: 1.33, x1: -0.3, z1: 1.8 }
      w.way = [[-1, 1.19], [3, 1.19]]
    })
    when('拉到窄走道的中線', (w) => { w.out = midNarrows(w.way, [below, above, w.third], [ROOM, ROOM, ROOM], NARROW) })
    then('每一點離那件擺設都不比原本近，或還留著 0.13', (w) => {
      for (const p of pointsOf(w.out)) expect(offOf(p, w.third)).toBeGreaterThanOrEqual(Math.min(0.14, ROOM) - 1e-6)
    })
  })
})

// (item 2004, the owner's 「注意角色穿牆」: one of the staff in the bar between two customers)
feature('店員不從吧台裡穿過去（第 2004 項）', () => {
  // (the bar along x, its gate past its far end, the kitchen's floor behind it)
  type At = [number, number]
  const bar: Rect = { x0: 0, z0: -0.28, x1: 10, z1: 0.24 }, kitchen: Rect = { x0: -1, z0: 0.28, x1: 11, z1: 5 }
  const inBar = (a: At, b: At) => legIn(a, b, bar)
  const inside = (p: At) => p[1] > kitchen.z0
  const byGate = (inner: At, outer: At): At[] => [inner, [10.5, 1], [10.5, -1], [outer[0], -1], outer]
  const clear = (way: At[]) => way.every((p, i) => i === 0 || inBar(way[i - 1], p) === 0)
  scenario('在客人旁邊時差事取消了，走回自己的位置', ({ given, when, then, and }) => {
    given('她在客人旁邊，回去的路卻當作她在廚房裡排的，穿過吧台', (w) => { w.home = [9, 2]; w.at = [4, -0.7]; w.laid = [w.home, [6, 3], w.at]; expect(clear(w.laid)).toBe(false) })
    when('走這條路以前', (w) => { w.way = roundCounter<At>(w.laid, inBar, inside, byGate) })
    then('改從門繞出去，兩頭不變，沒有一段穿過吧台', (w) => { expect(clear(w.way)).toBe(true); expect(w.way[0]).toEqual(w.home); expect(w.way.at(-1)).toEqual(w.at) })
    and('從客人那側往廚房裡的路也一樣', (w) => { const way = roundCounter<At>([...w.laid].reverse(), inBar, inside, byGate); expect(clear(way)).toBe(true); expect(way[0]).toEqual(w.at); expect(way.at(-1)).toEqual(w.home) })
  })
  scenario('穿過吧台的那條路切成很多小段，也看得出來', ({ given, then }) => {
    given('同一條路，每走一小步就有一個轉折點', (w) => { const a: At = [6, 3], b: At = [4, -0.7]; w.way = [[9, 2], ...Array.from({ length: 101 }, (_, k): At => [a[0] + ((b[0] - a[0]) * k) / 100, a[1] + ((b[1] - a[1]) * k) / 100])] })
    then('一樣改從門繞出去', (w) => { const way = roundCounter<At>(w.way, inBar, inside, byGate); expect(clear(way)).toBe(true); expect(way).toEqual(byGate(w.way[0], w.way.at(-1))) })
  })
  scenario('本來就從門走的路一點都不動', ({ given, then }) => {
    given('一條從門出去的路', (w) => { w.way = byGate([9, 2], [4, -0.7]) })
    then('還是同一條', (w) => { expect(roundCounter<At>(w.way, inBar, inside, byGate)).toBe(w.way) })
  })
  scenario('繞過吧台尾端時擦到一點邊角，不算穿過去', ({ given, then }) => {
    given('一條從門出去、擦到吧台邊角的路', (w) => { w.way = [[9, 2], [9.9, 0.27], [10.1, 0.17], [10.5, -1], [4, -1], [4, -0.7]]; expect(clear(w.way)).toBe(false) })
    then('還是同一條', (w) => { expect(roundCounter<At>(w.way, inBar, inside, byGate)).toBe(w.way) })
  })
  scenario('要去的地方在貼著吧台的檯子裡，不停在檯子跟吧台中間', ({ given, when, then }) => {
    given('檯子離吧台只有一個手掌，要去的地方在它靠吧台的那半邊', (w) => { w.table = { x0: 3 - MARGIN, z0: 0.33 - MARGIN, x1: 6 + MARGIN, z1: 2.4 + MARGIN }; w.to = [4.5, 0.6] })
    when('把要去的地方移出檯子', (w) => { w.at = outOfPieces(w.to, [w.table], MARGIN, undefined, kitchen); w.was = outOfPieces(w.to, [w.table], MARGIN) })
    then('站到有地板的那一邊，不在夾縫裡', (w) => { expect(w.was[1]).toBeLessThan(0.33); expect(w.at[1] > 2.4 || w.at[0] < 3 || w.at[0] > 6).toBe(true) })
  })
})
