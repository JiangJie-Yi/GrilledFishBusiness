import * as THREE from 'three'
import { SHIKI_W, SHIKI_D } from '@/shops/grill/roasting/barTableware'
import { PAPER_GRIP_IN } from './service'

// (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」) a bar's paper in a floor server's hand: folded in half as it's lifted off its
// place (its far half along the bar, from them, over onto the near), in half again as it's put on those in their other hand (its far half
// across the bar over onto the near), so it's a quarter there, its plain back up; a new one opened out the other way as it's carried over its
// place. Its four quarters (barTableware's SHIKI_QUARTERS, each in the paper's own frame: x along the bar, z across it) turned over about
// the folds through its middle; held by its near edge, at the middle of its near half.

/** how far over the one under it a quarter turned over lies (the paper's own units): the first fold's, the second's (over two layers) */
const EPS1 = 0.0012, EPS2 = 0.0036
const TURN = new THREE.Matrix4(), LIFT = new THREE.Matrix4()
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** how far each fold's done, `fold` (0..1) of the two */
export const foldsOf = (fold: number): [number, number] => [Math.min(1, Math.max(0, fold * 2)), Math.min(1, Math.max(0, fold * 2 - 1))]
/**
 * Quarter `q` (its x half +1 if q & 1, its z half +1 if q & 2) turned as the paper's folded `fold`, in the paper's own frame: the x half
 * `s1` (±1) turned over about the line across its middle onto the other, then the z half `s2` over about the line along it onto the near
 */
export function foldQuarter(out: THREE.Matrix4, q: number, fold: number, s1: number, s2: number) {
  const [f1, f2] = foldsOf(fold), qx = q & 1 ? 1 : -1, qz = q & 2 ? 1 : -1
  out.identity()
  if (qx === s1 && f1 > 0) out.premultiply(TURN.makeRotationZ(s1 * Math.PI * f1)).premultiply(LIFT.makeTranslation(0, EPS1 * f1, 0))
  if (qz === s2 && f2 > 0) out.premultiply(TURN.makeRotationX(-s2 * Math.PI * f2)).premultiply(LIFT.makeTranslation(0, EPS2 * f2, 0))
  return out
}
const Y = new THREE.Vector3(0, 1, 0)
/** a paper's frame in the world: its middle at `o`, its own x and z along `x` and `z` (the world's, of length 1), `s` of the world to one of its own */
export const paperFrame = (out: THREE.Matrix4, o: THREE.Vector3, x: THREE.Vector3, z: THREE.Vector3, s: number) =>
  out.makeBasis(x, Y, z).scale(LIFT_S.set(s, s, s)).setPosition(o)
const LIFT_S = new THREE.Vector3()
/** where it's held (the world's): its near edge (across the bar, `s2`'s other side), in from it, along the bar at the middle of its near half
 * (the one that stays put as the other's turned over onto it: the hand on it from the first, flat or folded; at its middle it slid along
 * the edge as it was folded, 30 cm further out over the bar to begin with) */
export function gripOf(out: THREE.Vector3, o: THREE.Vector3, x: THREE.Vector3, z: THREE.Vector3, s: number, s1: number, s2: number) {
  return out.copy(o).addScaledVector(x, -s1 * (SHIKI_W / 4) * s).addScaledVector(z, -s2 * (SHIKI_D / 2 - PAPER_GRIP_IN) * s)
}
/** from its middle to the middle of it folded to a quarter (the world's) */
export const quarterMid = (out: THREE.Vector3, x: THREE.Vector3, z: THREE.Vector3, s: number, s1: number, s2: number) =>
  out.set(0, 0, 0).addScaledVector(x, -s1 * (SHIKI_W / 4) * s).addScaledVector(z, -s2 * (SHIKI_D / 4) * s)
export { ease as foldEase }
