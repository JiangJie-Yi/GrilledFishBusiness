// (item 2021, the owner's 「米袋要這樣放(圖1)」) Where the rice stands in the shop's corner, by the sake barrels, in ONE table: those sewn up laid one on another at the back, in the lee of the barrels,
// their mouths to the bin; two opened ones stood before them, the one nearer the bin the one that's used next. Every place is along the counter and in from it (m, as DiningRoom's `at` has
// them, less how far the counter's slid), every turn from that (degrees: 0, facing along it; 90 less, out into the room). What's round it: the low screen behind (lay 2.606 and less), the room's
// open edge (along 3.68), the barrels (a circle round 3.34, 3.62, of 0.295, up to 0.55), the counters' cook's way past the bin (along 2.41 and less).
import * as THREE from 'three'
import type { Counter } from '@/shops/grill/bar'
import { SACK, type SackSize } from './riceSackShape'

const D = Math.PI / 180
export const RICE_SPOTS = {
  /** the bin's middle */
  bin: [2.76, 2.94],
  /** the pile's middle; how far a longer and wider one's is from there (as much of it as it's longer, wider); each one, from the bottom: a little askew, a little off the one under it */
  pile: { at: [3.368, 2.826], big: [-0.33, 0.19], lies: [{ turn: -1, by: [0, 0] }, { turn: -3, by: [0.006, 0] }, { turn: -1.5, by: [-0.008, -0.012] }] },
  /** the opened ones' feet, their prints out to the room */
  front: [{ at: [3.14, 3.183], turn: -39 }, { at: [3.53, 3.183], turn: -56 }],
} as const

/** which way along the counter is, as a turn */
const alongYaw = (c: Counter) => Math.atan2(c.along.x, c.along.z)
const E = new THREE.Euler()
const put = (c: Counter, along: number, lay: number, up: number, out: THREE.Vector3) => out.copy(c.at).addScaledVector(c.along, along + (c.slid ?? 0)).addScaledVector(c.lay, lay).setY(c.at.y + up)

/** how high the middle of the `i`th from the bottom is over the mat, of ones so big: each down in the dip of the one under it */
export function pileUp(sizes: readonly SackSize[], i: number): number {
  let up = SACK.under * sizes[0].t
  for (let k = 1; k <= i; k++) up += SACK.top * sizes[k - 1].t + SACK.sag * sizes[k].t
  return up
}
/** where the middle of the `i`th lying from the bottom is, and which way it's turned: on its back, its print up, its mouth to the bin */
export function liesAt(c: Counter, i: number, sizes: readonly SackSize[], at: THREE.Vector3, turn: THREE.Quaternion) {
  const P = RICE_SPOTS.pile, l = P.lies[Math.min(i, P.lies.length - 1)], s = sizes[i]
  put(c, P.at[0] + P.big[0] * Math.max(0, s.l - 1) + l.by[0], P.at[1] + P.big[1] * Math.max(0, s.w - 1) + l.by[1], pileUp(sizes, i), at)
  turn.setFromEuler(E.set(-Math.PI / 2, alongYaw(c) + l.turn * D, 0, 'YXZ'))
}
/** where the middle of one stood open at the front is (0 by the bin, 1 past it), and which way it's turned */
export function standsAt(c: Counter, i: number, size: SackSize, at: THREE.Vector3, turn: THREE.Quaternion) {
  const s = RICE_SPOTS.front[Math.min(i, RICE_SPOTS.front.length - 1)]
  put(c, s.at[0], s.at[1], SACK.stands * size.l, at)
  turn.setFromEuler(E.set(0, alongYaw(c) + s.turn * D, 0, 'YXZ'))
}
