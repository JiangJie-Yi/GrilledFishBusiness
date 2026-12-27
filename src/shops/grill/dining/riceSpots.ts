// (item 2021, the owner's 「米袋要這樣放(圖1)」) Where the rice stands in the shop's corner, by the sake barrels, in ONE table: those sewn up laid one on another at the back, in the lee of the barrels,
// their mouths to the bin; two opened ones stood before them, the one nearer the bin the one that's used next. Every place is along the counter and in from it (m, as DiningRoom's `at` has
// them, less how far the counter's slid), every turn from that (degrees: 0, facing along it; 90 less, out into the room). What's round it: the low screen behind (lay 2.608 and less), the
// end of the light indoors (along 3.62, for what's over 0.25 high: app/sceneParts' SHOP_INDOORS; past that it'd stand in the sun), the barrels (a circle round 3.32, 3.635, of 0.312, up to
// 0.55), the counters' cook's way past the bin (along 2.41 and less).
import * as THREE from 'three'
import { SACK_HOP, type SackOpen } from '@/game/kitchen/sackOpen'
import { ease } from '@/game/staff/binRound'
import type { Counter } from '@/shops/grill/bar'
import { SACK, type SackSize } from './riceSackShape'

const D = Math.PI / 180
export const RICE_SPOTS = {
  /** the bin's middle */
  bin: [2.7, 2.94],
  /** the pile's middle; how far a longer and wider one's is from there (as much of it as it's longer, wider); each one, from the bottom: a little askew, a little off the one under it */
  pile: { at: [3.31, 2.812], big: [-0.3, 0.19], lies: [{ turn: -1, by: [0, 0] }, { turn: -3, by: [0, 0.004] }, { turn: -1.5, by: [-0.004, -0.008] }] },
  /** the opened ones' feet, their prints out to the room */
  front: [{ at: [3.1, 3.182], turn: -39 }, { at: [3.442, 3.176], turn: -56 }],
  /** whoever fills the bin, all of it on the mat's open side and before it, never behind the screen. From the bin's middle: where they stand to the sacks, as far in as the bin and the barrels leave
   * them room, and which way they're turned there: to the opened one next to them, to the far place, to the pile; the ways between, round the bin, and with a sack in their arms, straight out from
   * between the bin and the barrel first; and where they stand to pour, the bin at their left hand, turned from it to fold the empty */
  crew: {
    at: { by: [0.09, 0.488], turn: [38, 22], pile: 62 },
    round: [[-0.5, 0.27], [-0.26, 0.46]], withIt: [[-0.12, 0.64], [-0.38, 0.49]],
    pour: { by: [-0.519, 0.18], turn: -17, fold: -62 },
  },
} as const

/** which way along the counter is, as a turn */
export const alongYaw = (c: Counter) => Math.atan2(c.along.x, c.along.z)
const E = new THREE.Euler(), U = new THREE.Vector3()
const put = (c: Counter, along: number, lay: number, up: number, out: THREE.Vector3) => out.copy(c.at).addScaledVector(c.along, along + (c.slid ?? 0)).addScaledVector(c.lay, lay).setY(c.at.y + up)

/** how high the middle of the `i`th from the bottom is over the mat, of ones so big: each down in the dip of the one under it (a little one on a bigger one's crown not so far down) */
export function pileUp(sizes: readonly SackSize[], i: number): number {
  let up = SACK.under * sizes[0].t
  for (let k = 1; k <= i; k++) up += SACK.top * sizes[k - 1].t + SACK.sag * sizes[k].t + 0.045 * Math.max(0, sizes[k - 1].w - sizes[k].w)
  return up
}
/** where the middle of the `i`th lying from the bottom is, and which way it's turned: on its back, its print up, its mouth to the bin */
export function liesAt(c: Counter, i: number, sizes: readonly SackSize[], at: THREE.Vector3, turn: THREE.Quaternion) {
  const P = RICE_SPOTS.pile, l = P.lies[Math.min(i, P.lies.length - 1)], s = sizes[i]
  put(c, P.at[0] + P.big[0] * Math.max(0, s.l - 0.96) + l.by[0], P.at[1] + P.big[1] * Math.max(0, s.w - 0.96) + l.by[1], pileUp(sizes, i), at)
  turn.setFromEuler(E.set(-Math.PI / 2, alongYaw(c) + l.turn * D, 0, 'YXZ'))
}
/** where the middle of one stood open at the front is (0 by the bin, 1 past it), and which way it's turned */
export function standsAt(c: Counter, i: number, size: SackSize, at: THREE.Vector3, turn: THREE.Quaternion) {
  const s = RICE_SPOTS.front[Math.min(i, RICE_SPOTS.front.length - 1)]
  put(c, s.at[0], s.at[1], SACK.stands * size.l, at)
  turn.setFromEuler(E.set(0, alongYaw(c) + s.turn * D, 0, 'YXZ'))
}
/** `go` of the way over the mat from one place at the front to the other (one that's slid): by the pile's side of the barrel that bulges out between them */
export function slidesTo(c: Counter, from: THREE.Vector3, to: THREE.Vector3, go: number, at: THREE.Vector3) { return at.lerpVectors(from, to, go).addScaledVector(c.lay, -0.03 * Math.sin(Math.PI * go)) }
const part = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
/**
 * Where one that's being opened is (game/kitchen/sackOpen's `o`) on its way from where it lay to where it stands: the top one (`under` 0) up over the heads of those at the front, turning onto its
 * foot, and down in its place (lower in somebody's hands, `carried`); one with others on it, those knocked up off it (sackOpen's SACK_HOP), stood up where it was and stepped out to the front before
 * they're down again. How far it's up on its foot (its shape's `stood`)
 */
export function sackGoes(o: Readonly<SackOpen>, c: Counter, under: number, from: THREE.Vector3, fromTurn: THREE.Quaternion, to: THREE.Vector3, toTurn: THREE.Quaternion, at: THREE.Vector3, turn: THREE.Quaternion, carried = false): number {
  if (!under) {
    // (as high from wherever it lay: over what stands at the front; up before it's on its way)
    at.lerpVectors(from, to, ease(part(o.go, 0.2, 1)))
    at.y += o.lift * Math.max(carried ? 0.27 : 0.3, (carried ? 0.5 : 0.62) + c.at.y - (from.y + to.y) / 2)
    turn.slerpQuaternions(fromTurn, toTurn, o.up)
    return o.up
  }
  // (along the pile first, over what it lay on, then out: past the one that stands there already)
  const up = ease(part(o.go, SACK_HOP.at + 0.16, 0.64)), out = ease(part(o.go, 0.64, 1))
  U.subVectors(to, from).setY(0)
  const along = U.dot(c.along) / c.along.lengthSq(), lay = U.dot(c.lay) / c.lay.lengthSq()
  at.copy(from).addScaledVector(c.along, along * ease(part(o.go, 0.5, 0.78))).addScaledVector(c.lay, lay * out + 0.05 * Math.sin(Math.PI * up) * (1 - out))
  const stood = from.y - SACK.under + (to.y - c.at.y)
  at.y = from.y + (stood - from.y) * up + 0.1 * Math.sin(Math.PI * up) + (to.y - stood) * part(out, 0.72, 1)
  turn.slerpQuaternions(fromTurn, toTurn, up)
  return up
}
