import * as THREE from 'three'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { DRAW, comesUp, drawsOpen, goesOpen, newDrawing, newNearing } from '@/game/staff/gateShove'
import { GATE_SWING, inLeafWay, springShut } from '@/game/staff/gateSwing'
import { BAR_GATES, GATE_PULL, GATE_SHOVE } from '@/shops/grill/bar'
import { atGate, stepsBack } from '@/shops/grill/staff/gateWay'

// (item 2026: in from the floor by the gate that swings out only (the sink's), as the shop runs it: staff/gateWay for whoever's walking, and the leaf as roasting/barGate has it, a frame of each in turn)
const LEAF = BAR_GATES[1].leaf!, FULL = BAR_GATES[1].out!, PACE = 1.32
let clock = 0
type Row = { t: number; short: number; k: number; hand: number; moved: boolean; off: number }
/** how near one `short` of its line (the floor's side) the leaf comes, turned `ang` toward them */
const nearLeaf = (short: number, ang: number) => { let d = Infinity; for (let u = 0; u <= LEAF; u += LEAF / 24) d = Math.min(d, Math.hypot(u * Math.cos(ang) - LEAF / 2, u * Math.sin(ang) - short)); return d }
type World = { rows: Row[]; by: () => void }
/** the leaf's own frame (barGate's): drawn by whose hand's on it, held open while it's called for or anyone's in its way back, else sprung shut */
function leafOf() {
  const g = { ang: 0, vel: 0 }, D = newDrawing()
  return { g, D, step(h: number, short: number) {
    const dr = GATE_SHOVE.draws[1], c = GATE_SHOVE.comes[1], drawn = clock - c.at < 250 && dr.who === c.who && clock - dr.at < 250 && dr.t < DRAW.off
    D.drawn = -1; D.hand = 0
    if (drawn) drawsOpen(dr.t, dr.from, D)
    if (D.drawn >= 0 || clock - GATE_PULL.call[1] < 250 || inLeafWay(LEAF / 2, short, g.ang, LEAF)) goesOpen(g, FULL, D.drawn, h)
    else springShut(g, h, 64, 8, 1)
    GATE_PULL.out[1] = Math.min(1, Math.max(0, g.ang / FULL)); GATE_SHOVE.k[1] = Math.min(1, Math.abs(g.ang) / 1.4)
  } }
}
/** one walked in along their way from the floor (`keys`: by the player's keys, so many units a second toward it, no way of his own), a frame `h` */
function walksIn(h: number, keys = false): World {
  const who = new THREE.Group(), leaf = leafOf(), rows: Row[] = [], near = newNearing(-1.6, 0), kd = { to: 0, on: false }
  let to = 1.6, step = 0
  const frame = () => {
    clock += h * 1000
    const was = leaf.g.ang
    let short: number
    if (keys) {
      const on = kd.on, next = to - PACE * h, coming = comesUp(near, -next, 0, h) && next > 0, at = on || coming ? atGate(1, who, on ? kd.to : next, -1, h) : null
      if (at?.hold) { if (!on) kd.to = next; kd.on = true; to = kd.to - at.step } else { kd.on = false; to = next }
      short = to
    } else {
      const at = atGate(1, who, to, -1, h)
      step = at.hold ? at.step : stepsBack(step, h)
      if (!at.hold) to -= PACE * (1 - at.ease) * h
      short = to - step
    }
    leaf.step(h, -short)
    rows.push({ t: rows.length * h, short, k: leaf.g.ang / FULL, hand: leaf.D.hand, moved: Math.abs(leaf.g.ang - was) > 1e-4, off: nearLeaf(short, leaf.g.ang) })
  }
  return { rows, by: () => { for (let n = 0; n < 12 / h && to > -1.4; n++) frame() } }
}
beforeEach(() => {
  clock = 1e6
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  Object.assign(GATE_SHOVE.comes[1], { who: null, at: -1e9 }); Object.assign(GATE_SHOVE.draws[1], { who: null, at: -1e9 }); GATE_PULL.call[1] = -1e9; GATE_PULL.out[1] = 0; GATE_SHOVE.k[1] = 0
})
afterEach(() => vi.restoreAllMocks())

feature('水槽旁那道只往外開的閘門', () => {
  const FR = [1 / 60, 1 / 20]
  const EACH = FR.flatMap((h) => [[h, false], [h, true]] as const)
  scenario('從外場回廚房：自己伸手把門板拉開，不是還沒走到就彈開', ({ given, then, and }) => {
    given('老闆自己走回來，或玩家用方向鍵帶他走過去', () => {})
    then('門開始動的時候，他的手在門板上，人就站在門前', () => {
      for (const [h, keys] of EACH) {
        const w = walksIn(h, keys); w.by()
        const first = w.rows.find((r) => r.moved)!
        expect(first).toBeDefined()
        expect(first.hand).toBeGreaterThan(0.95)
        expect(first.short).toBeLessThan(0.45)
        beforeAgain()
      }
    })
    and('往後退著拉，門板掃不到他；門開了走進去，一次不到四秒', () => {
      for (const [h, keys] of EACH) {
        const w = walksIn(h, keys); w.by()
        // (never nearer him than it is stood right open beside him as he goes in)
        expect(Math.min(...w.rows.filter((r) => r.short > 0.05).map((r) => r.off))).toBeGreaterThan(Math.min(0.24, LEAF / 2 - 0.02))
        const inside = w.rows.find((r) => r.short < -0.5)
        expect(inside).toBeDefined()
        expect(inside!.t).toBeLessThan(4)
        expect(w.rows.find((r) => r.short < 0.1)!.k).toBeGreaterThan(GATE_SWING.open - 0.05)
        beforeAgain()
      }
    })
    and('不會一格跳一大步', () => {
      for (const [h, keys] of EACH) {
        const w = walksIn(h, keys); w.by()
        for (let i = 1; i < w.rows.length; i++) expect(Math.abs(w.rows[i].short - w.rows[i - 1].short)).toBeLessThan(4 * h)
        beforeAgain()
      }
    })
  })
})
/** the shop as it was, for the next one through */
function beforeAgain() {
  clock += 1e5
  Object.assign(GATE_SHOVE.comes[1], { who: null, at: -1e9 }); Object.assign(GATE_SHOVE.draws[1], { who: null, at: -1e9 }); GATE_PULL.call[1] = -1e9; GATE_PULL.out[1] = 0; GATE_SHOVE.k[1] = 0
}
