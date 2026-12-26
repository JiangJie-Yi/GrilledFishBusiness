// The lip along the bar between the customers and the kitchen, on plan (item 379: both counters' as one L; item 1957: what stands in it): where each counter's runs, where the two
// meet, the rail along its top that something can be set down on, and where the posts, windows and bamboo of the screen in it stand. Its pieces: roasting/barTop (BarLip), roasting/barScreen.
import * as THREE from 'three'
import { screenRun, type ScreenRun } from '@/game/service/barScreen'
import { ALONG, BAR_GATES, gateCut, type Counter, type Gate, GRILL_COUNTERS, LAY, LIP_H, seatAlong, SIDE_PULL } from '@/shops/grill/bar'

/** the low panel at its foot and the rail along its top, how high each is */
export const KOSHI_H = 0.05, RAIL_H = 0.036
/** the sill on the panel (its top as high as blender/barscreen.py's SILL); how far it and the rail stand out past the panel's faces */
export const SILL_H = 0.012, SILL_OUT = 0.0085, RAIL_OUT = 0.018
/** how far the first counter's lip runs on towards the side counter's, so the two meet at the corner with no gap (the bar's own sizes) */
const LIP_JOIN = 0.29
/** how far in from the first counter's start its lip begins (with two counters: where the side counter's stands) */
const LIP_TRIM = 0.62
/** the raised lip's run along its counter (from, to: its own frame): stopping short of where the other counter butts on, and of the gate's
 * flap; the first counter's starts where the side counter's now stands, drawn in from the wall by SIDE_PULL */
function lipSpanOf(c: Counter, trim: number, butt: boolean, gate?: Gate): [number, number] {
  const L = c.length, G = gate ? gateCut(gate) : 0, end = gate?.end ?? 1
  let x0 = -(L + 0.3) / 2 + trim - (trim ? 0.02 : 0) + (trim ? SIDE_PULL - LIP_JOIN : 0), x1 = (L + 0.3) / 2 + (butt ? 0.05 : 0)
  if (gate) {
    if (end > 0) x1 -= G
    else x0 += G
  }
  return [x0, x1]
}
/** the lip's faces across its counter (its own frame): the customers', the cook's */
export const LIP_FACES = [0.25, 0.31] as const
type LipRect = { a0: number; a1: number; l0: number; l1: number }
let lipRects: [LipRect, LipRect] | null | undefined
/**
 * The two counters' lips in the bar's frame (along, lay): the first counter's, and the side counter's; null unless they meet at a corner the
 * side counter's on the low-along side of and the first counter's on the low-lay side of (as laid out: GRILL_COUNTERS)
 */
export function lipCorner() {
  if (lipRects !== undefined) return lipRects
  if (GRILL_COUNTERS.length < 2) return (lipRects = null)
  const rect = (c: Counter, [x0, x1]: [number, number]): LipRect => {
    const pts = [[x0, LIP_FACES[0]], [x1, LIP_FACES[0]], [x1, LIP_FACES[1]], [x0, LIP_FACES[1]]]
      .map(([x, z]) => c.at.clone().addScaledVector(c.along, x).addScaledVector(c.lay, z))
    const as = pts.map((p) => p.dot(ALONG)), ls = pts.map((p) => p.dot(LAY))
    return { a0: Math.min(...as), a1: Math.max(...as), l0: Math.min(...ls), l1: Math.max(...ls) }
  }
  const [c0, c1] = GRILL_COUNTERS
  const r0 = rect(c0, lipSpanOf(c0, LIP_TRIM, false, BAR_GATES[0])), r1 = rect(c1, lipSpanOf(c1, 0, true, BAR_GATES[1]))
  const ok = r1.a0 < r0.a0 + 0.001 && r0.l0 < r1.l0 + 0.001 && r1.a1 > r0.a0 && r0.l1 > r1.l0
  return (lipRects = ok ? [r0, r1] : null)
}
/** the rail's rounds over its top edges (and under), up and down and in from its faces */
export const RAIL_ROUND = 0.012, RAIL_ROUND_IN = 0.013
/** (item 1979) the rail to set something down on: its middle, over from its counter's own toward the cook; half as deep as it is; its edges' round */
export const RAIL = { lay: (LIP_FACES[0] + LIP_FACES[1]) / 2, half: (LIP_FACES[1] - LIP_FACES[0]) / 2 + RAIL_OUT, round: RAIL_ROUND_IN } as const
/** (the same) how high it stands over the bar's top by a place (its middle on the counter's line, the bar's frame), there being `side` of it either way: 0, there's none */
export function railBy({ mid, along, lay }: { mid: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3 }, side: number) {
  const lips = lipCorner() ?? [], on = (x: number) => {
    const p = mid.clone().addScaledVector(lay, RAIL.lay).addScaledVector(along, x), a = p.dot(ALONG), l = p.dot(LAY)
    return lips.some((r) => a > r.a0 && a < r.a1 && l > r.l0 && l < r.l1)
  }
  return on(-side) && on(side) ? LIP_H : 0
}
/** (item 1957) how far over from each counter's middle line the screen's middle is (toward the cook) */
export const SCREEN_LAY = (LIP_FACES[0] + LIP_FACES[1]) / 2
export type BarRun = ScreenRun & { from: number; to: number; corner: 'from' | 'to' | null }
let runs: BarRun[] | undefined
/** each counter's run of the screen, in its own frame (along it, from its middle): from the corner the two share to its gate's end */
export function screenRuns(): BarRun[] {
  if (runs) return runs
  const lips = lipCorner()
  if (!lips) return (runs = [])
  const [r0, r1] = lips, half = (LIP_FACES[1] - LIP_FACES[0]) / 2
  // (the first counter's along is ALONG, the corner's at its start; the side one's runs the other way from LAY, the corner at its end)
  const ends: [number, number, 'from' | 'to'][] = [
    [r1.a0 + half - GRILL_COUNTERS[0].at.dot(ALONG), r0.a1 - GRILL_COUNTERS[0].at.dot(ALONG), 'from'],
    [GRILL_COUNTERS[1].at.dot(LAY) - r1.l1, GRILL_COUNTERS[1].at.dot(LAY) - (r0.l0 + half), 'to'],
  ]
  return (runs = ends.map(([from, to, corner], c) => {
    const at = GRILL_COUNTERS[c]
    return { from, to, corner, ...screenRun(from, to, Array.from({ length: at.seats }, (_, n) => seatAlong(at, n)), corner) }
  }))
}
/** where place `n` of counter `c` has its card to order by (blender/barscreen.py's SeatQr), along the counter and over from its middle line toward the cook, and how high its squares'
 * middle is over the bar's top: what a phone's held up to */
export const cardAt = (c: number, n: number) => ({ along: screenRuns()[c]?.windows[n] ?? seatAlong(GRILL_COUNTERS[c], n), lay: SCREEN_LAY - 0.05, up: 0.075 })
