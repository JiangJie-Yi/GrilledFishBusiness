/**
 * (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」) The shallow drawer under the bar's top at each place, at the customer's right hand (the tissues' is at their left): how
 * far out each is just now, the hand that has it out (roasting/seatTray draws them, and pulls one out at a click), the phones lying in them; and the way a thing goes into one and out of
 * it: off the bar, back over its edge toward them, its far end in first under the top, the near one let down behind the front after. Worked out in the bar's own frame, from a place's
 * middle: nothing's made in a frame.
 */
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'

/** a place as the bar has it (its own frame): its middle on the top, the way along (the customer's left), over it (to the kitchen), the top's height there */
export type PlaceAt = { frame: THREE.Object3D; mid: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3; top: number }
/** along the place (half way between its tissues' drawer and the next place's: their fronts all as far apart along the bar), its case's front edge, the top's underside; how far it's pulled
 * out, by a click with no one sat there and by whoever's sat there; its felt's height under the top's underside, its pull's */
export const TRAY = { x: -0.19, z: -0.296, y: -0.06, out: 0.2, sat: 0.16, floor: -0.0285, pull: [-0.02, -0.021] } as const
/** each place's: how far out it is (the bar's units; set by roasting/seatTray), whose hand has it out and how far this frame (0 .. 1 of `sat`; let go of by itself if it isn't said again),
 * and the phone lying in it (whose); `inHand`, one a server's found in it and has in hand (its frame, the bar's) */
export const SEAT_TRAYS = keep(import.meta.hot, 'SEAT_TRAYS', { at: Array.from({ length: 12 }, () => 0), held: new Map<number, { k: number; at: number }>(), phones: new Map<number, number>(),
  inHand: null as { id: number; seat: number; m: THREE.Matrix4; shown: boolean } | null })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __trays: SEAT_TRAYS })
/** a hand has the drawer at `seat` out so far this frame */
export function holdTray(seat: number, k: number) {
  const h = SEAT_TRAYS.held.get(seat)
  if (h) { h.k = k; h.at = performance.now() } else SEAT_TRAYS.held.set(seat, { k, at: performance.now() })
}
/** how far a hand has it out, 0 .. 1; none has (or it's been let go of): -1 */
export function trayHeld(seat: number) {
  const h = SEAT_TRAYS.held.get(seat)
  if (!h) return -1
  if (performance.now() - h.at > 160) { SEAT_TRAYS.held.delete(seat); return -1 }
  return h.k
}

/** a point in the drawer at `seat` (across it, up from its felt, back from its front), or on its pull (`null`), as it stands now: the bar's frame */
export function inTray(st: PlaceAt, seat: number, at: readonly [number, number, number] | null, out: THREE.Vector3) {
  const z = TRAY.z - SEAT_TRAYS.at[seat] + (at ? at[2] : TRAY.pull[1])
  return out.copy(st.mid).addScaledVector(st.along, TRAY.x + (at ? at[0] : 0)).addScaledVector(st.lay, z).setY(st.top + TRAY.y + (at ? TRAY.floor + at[1] : TRAY.pull[0]))
}

/** the way in, at these shares of it: over the edge, before the drawer, in over its front, down */
const KS = [0, 0.38, 0.6, 0.9, 1] as const, TAN = new Float64Array(5)
/** a value going through `v` at KS, still at both ends, no stop between */
function through(v: readonly number[], k: number) {
  const n = KS.length
  TAN[0] = TAN[n - 1] = 0
  for (let i = 1; i < n - 1; i++) {
    const a = (v[i] - v[i - 1]) / (KS[i] - KS[i - 1]), b = (v[i + 1] - v[i]) / (KS[i + 1] - KS[i])
    // (no further than either side goes: it never overshoots, down through the drawer's floor)
    TAN[i] = a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  let i = 0
  while (i < n - 2 && k > KS[i + 1]) i++
  const h = KS[i + 1] - KS[i], t = Math.min(1, Math.max(0, (k - KS[i]) / h)), t2 = t * t, t3 = t2 * t
  return v[i] * (2 * t3 - 3 * t2 + 1) + TAN[i] * h * (t3 - 2 * t2 + t) + v[i + 1] * (3 * t2 - 2 * t3) + TAN[i + 1] * h * (t3 - t2)
}
const A = [0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0], L = [0, 0, 0, 0, 0], T = [0, 0, 0, 0, 0], V = new THREE.Vector3()
const EDGE = -0.341
/**
 * A thing `half` long either side of its middle, lying at `from` (its middle: along the bar from the place's, up from the top, over it; tipped so far, its far end down) on its way into the
 * drawer at `seat`, `k` (0 .. 1) of it: its middle into `p` (the bar's frame), and how far it's tipped, its far end down (radians)
 */
export function intoTray(st: PlaceAt, seat: number, half: number, to: readonly [number, number, number], from: readonly [number, number, number, number], k: number, p: THREE.Vector3): number {
  const x = TRAY.x + to[0], fl = TRAY.y + TRAY.floor + to[1], z = TRAY.z - SEAT_TRAYS.at[seat] + to[2]
  A[0] = from[0]; A[1] = from[0] + (x - from[0]) * 0.72; A[2] = A[3] = A[4] = x
  U[0] = from[1]; U[1] = 0.1; U[2] = -0.068 + 0.3 * half; U[3] = Math.max(fl, -0.071); U[4] = fl
  L[0] = from[2]; L[1] = EDGE - half - 0.03; L[2] = EDGE - half + 0.004; L[3] = z - 0.012; L[4] = z
  T[0] = from[3]; T[1] = 0.42; T[2] = 0.3; T[3] = Math.min(0.2, 0.015 / half); T[4] = 0
  p.copy(st.mid).addScaledVector(st.along, through(A, k)).addScaledVector(st.lay, through(L, k)).setY(st.top + through(U, k))
  return through(T, k)
}
/** which way a thing lies at a place, its foot to the customer, its top up, tipped `tip` with its far end down: the bar's frame */
const M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), QT = new THREE.Quaternion(), X1 = new THREE.Vector3(1, 0, 0)
export function facing(st: PlaceAt, tip: number, q: THREE.Quaternion) {
  M.makeBasis(X.copy(st.along).negate(), Y, Z.copy(st.lay).negate())
  return q.setFromRotationMatrix(M).multiply(QT.setFromAxisAngle(X1, -tip))
}
/** (the world's, of a point in the bar's frame) */
export const inWorld = (st: PlaceAt, p: THREE.Vector3) => st.frame.localToWorld(V.copy(p))
