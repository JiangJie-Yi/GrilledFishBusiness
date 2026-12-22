// Item 1829: a hand from one thing to the next (game/staff/handWay).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { backFrom, CLEAR_OF_HEAD, CLEAR_OF_TRAY, clearOf, handOn, HEAD_MID, newHandWay, roundHim } from '@/game/staff/handWay'

type P = { x: number; y: number; z: number }
const DT = 1 / 60
/** over the chopping board, and down at his side; the table's front and top before him, half a hand (his own units) */
const BOARD: P = { x: 0.16, y: 0.57, z: 0.37 }, SIDE: P = { x: 0.31, y: 0.26, z: 0.05 }, FRONT = 0.27, TOP = 0.474, HALF = 0.067
const apart = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
/** where it is each frame for a second, from the one to the other */
function going(from: P, to: P) {
  const h = newHandWay(), way: P[] = [{ ...from }]
  handOn(h, { ...from }, DT)
  for (let i = 0; i < 60; i++) { const at = { ...to }; handOn(h, at, DT); way.push(at) }
  return way
}
const steps = (way: P[]) => way.slice(1).map((p, i) => apart(p, way[i]))
const lasts = (way: P[]) => (steps(way).findLastIndex((x) => x > 1e-6) + 1) * DT

feature('手從一件事到下一件事', () => {
  scenario('從砧板放回身側', ({ given, when, then, and }) => {
    const w = { way: [] as P[] }
    given('手在砧板上，事情做完了', () => {})
    when('手放下來', () => { w.way = going(BOARD, SIDE) })
    then('起步和停下都慢，中間才快', () => {
      const s = steps(w.way), most = Math.max(...s)
      expect(s[0]).toBeLessThan(most * 0.35)
      expect(s[s.findLastIndex((x) => x > 1e-6)]).toBeLessThan(most * 0.35)
    })
    and('至少五分之一秒，不到半秒', () => {
      expect(lasts(w.way)).toBeGreaterThan(0.2)
      expect(lasts(w.way)).toBeLessThan(0.5)
    })
    and('先往裡收、再放下，不穿過桌緣', () => {
      for (const p of w.way) {
        const off = Math.hypot(Math.max(0, FRONT - p.z), Math.max(0, p.y - TOP))
        expect(off, `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`).toBeGreaterThan(HALF - 0.02)
      }
    })
    and('最後正好在身側', () => { expect(apart(w.way[w.way.length - 1], SIDE)).toBeLessThan(1e-9) })
  })

  scenario('近的比遠的快到', ({ given, then }) => {
    const w = { near: 0, far: 0 }
    given('一樣就在旁邊，一樣要伸長手', () => { w.near = lasts(going(BOARD, { ...BOARD, x: 0.32 })); w.far = lasts(going(BOARD, { x: -0.6, y: 0.6, z: 0.8 })) })
    then('近的先到', () => { expect(w.near).toBeLessThan(w.far) })
  })

  scenario('跟著同一件事動的時候，一格也不落後', ({ given, when, then }) => {
    const h = newHandWay(), w = { off: 0 }
    const at = (t: number): P => ({ x: 0.1 + 0.08 * Math.sin(t * 15), y: 0.64, z: 0.6 + 0.08 * Math.cos(t * 15) })
    given('手在刷碗，一秒兩圈多', () => {})
    when('看一秒', () => { for (let t = 0; t < 1; t += DT) { const p = at(t), q = { ...p }; handOn(h, q, DT); w.off = Math.max(w.off, apart(p, q)) } })
    then('手一直在它該在的地方', () => { expect(w.off).toBe(0) })
  })

  scenario('放到一半又換了一件事', ({ given, when, then }) => {
    const h = newHandWay(), w = { was: BOARD, now: BOARD }
    given('手正從砧板放下來', () => { handOn(h, { ...BOARD }, DT); for (let i = 0; i < 8; i++) { w.was = { ...SIDE }; handOn(h, w.was, DT) } })
    when('又要拿別的', () => { w.now = { x: 0.3, y: 0.7, z: 0.5 }; handOn(h, w.now, DT) })
    then('從手現在的地方過去，不跳', () => { expect(apart(w.now, w.was)).toBeLessThan(0.03) })
  })

  scenario('伸手去拿下巴前面的東西', ({ given, when, then, and }) => {
    // (as StaffFigure reaches: up first, then out; his head a ball 0.27 round at 0.8, his own units)
    const HANDLE: P = { x: 0, y: 0.7, z: 0.375 }, w = { way: [] as P[], straight: 9 }
    const deep = (p: P) => Math.hypot(p.x, p.y - 0.8, p.z) - 0.27
    given('手在身側，炸籃的把手就在下巴前面', () => {})
    when('手伸過去', () => {
      for (let i = 0; i <= 30; i++) {
        const k = i / 30, up = 1 - (1 - k) ** 3, out = k ** 3, p = { x: SIDE.x + (HANDLE.x - SIDE.x) * out, y: SIDE.y + (HANDLE.y - SIDE.y) * up, z: SIDE.z + (HANDLE.z - SIDE.z) * out }
        w.straight = Math.min(w.straight, deep(p))
        roundHim(p, SIDE, HANDLE, { x: 0, y: 0.8, z: 0 })
        w.way.push(p)
      }
    })
    then('從臉頰旁邊繞過去，不穿過頭', () => {
      expect(w.straight).toBeLessThan(0.02)
      for (const p of w.way) expect(deep(p), `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`).toBeGreaterThan(0.05)
    })
    and('一路不跳，頭尾都正好', () => {
      for (let i = 1; i < w.way.length; i++) expect(apart(w.way[i], w.way[i - 1])).toBeLessThan(0.09)
      expect(apart(w.way[0], SIDE)).toBeLessThan(1e-9)
      expect(apart(w.way[30], HANDLE)).toBeLessThan(1e-9)
    })
  })

  scenario('低著頭做事，手放回身側', ({ given, when, then, and }) => {
    // (nodded over the board: his head's middle forward and down of where it is upright)
    const NOD = 0.45, NECK = 0.64, head: P = { x: 0, y: NECK + HEAD_MID.up * Math.cos(NOD) - HEAD_MID.on * Math.sin(NOD), z: HEAD_MID.up * Math.sin(NOD) + HEAD_MID.on * Math.cos(NOD) }
    const FACE: P = { x: 0.05, y: 0.72, z: 0.42 }, w = { way: [] as P[], through: 9 }
    given('頭低到臉前面，兩手在臉的正前方', () => { expect(apart(FACE, head)).toBeGreaterThan(CLEAR_OF_HEAD - 0.01) })
    when('手放下來', () => {
      w.through = Math.min(...going(FACE, SIDE).map((p) => apart(p, head)))
      const h = newHandWay()
      handOn(h, { ...FACE }, DT, head)
      for (let i = 0; i < 60; i++) { const at = { ...SIDE }; handOn(h, at, DT, head); w.way.push(at) }
    })
    then('繞過低著的臉，不從臉上穿過去', () => {
      expect(w.through).toBeLessThan(CLEAR_OF_HEAD - 0.02)
      for (const p of w.way) expect(apart(p, head), `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`).toBeGreaterThan(Math.min(CLEAR_OF_HEAD, apart(FACE, head)) - 1e-6)
    })
    and('一路不跳，最後正好在身側', () => {
      for (let i = 1; i < w.way.length; i++) expect(apart(w.way[i], w.way[i - 1])).toBeLessThan(0.09)
      expect(apart(w.way[w.way.length - 1], SIDE)).toBeLessThan(1e-9)
    })
  })

  scenario('手空著、從身側換到身前的時候', ({ given, when, then, and }) => {
    const HEAD: P = { x: 0, y: 0.8, z: 0.015 }, w = { least: 9, head: 9, moved: 0 }
    const outOf = (p: { x: number; y: number; z: number }) => Math.hypot(p.x, p.z) / (0.329 * Math.sqrt(1 - ((p.y - 0.29) / 0.367) ** 2))
    given('一隻垂在身側的手，和它在身前拿托盤的位置', () => {})
    when('直直地移過去', () => {
      for (let k = 0; k <= 1.0001; k += 0.05) { const p = { x: -0.31 + 0.15 * k, y: 0.26 + 0.02 * k, z: 0.05 + 0.23 * k }; clearOf(p, HEAD); w.least = Math.min(w.least, outOf(p)) }
      const up = { x: 0.16, y: 0.95, z: 0.02 }; clearOf(up, HEAD); w.head = Math.hypot(up.x - HEAD.x, up.y - HEAD.y, up.z - HEAD.z)
      const by = { x: 0.31, y: 0.26, z: 0.05 }; clearOf(by, HEAD); w.moved = Math.hypot(by.x - 0.31, by.y - 0.26, by.z - 0.05)
    })
    then('不會從自己的肚子裡穿過去', () => { expect(w.least).toBeGreaterThan(0.89) })
    and('伸懶腰舉過頭的手在頭的外面', () => { expect(w.head).toBeGreaterThan(CLEAR_OF_HEAD - 1e-6) })
    and('垂在身側的手留在原位', () => { expect(w.moved).toBe(0) })
  })
  scenario('把托盤舉高過水槽，臉不會埋進托盤', ({ given, when, then, and }) => {
    // (the tray's near edge 0.3 out before them, their head's middle 0.8 up)
    const EDGE = 0.3, w = { lean: 0, out: 0 }
    given('托盤平舉在肚子前面', () => {})
    then('托盤離臉還遠，不用往後仰', () => { expect(backFrom(0.8, 0.1, 0.41, EDGE)).toBe(0) })
    when('走著、身體前傾，托盤舉到下巴的高度', () => { w.lean = 0.1; w.out = w.lean - backFrom(0.8, w.lean, 0.74, EDGE) })
    then('身體往後讓，臉離托盤邊緣剛好留一點空', () => { expect(Math.hypot(EDGE - w.out, 0.8 - 0.74)).toBeCloseTo(CLEAR_OF_TRAY, 6) })
    and('慢慢舉高的時候是慢慢往後，不會一下子彈開', () => {
      let was = backFrom(0.8, 0.1, 0.4, EDGE)
      for (let y = 0.4; y <= 1.2; y += 0.002) { const b = backFrom(0.8, 0.1, y, EDGE); expect(Math.abs(b - was)).toBeLessThan(0.02); was = b }
    })
  })
})
