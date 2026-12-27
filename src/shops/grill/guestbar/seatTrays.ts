/**
 * (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」) The shallow drawer under the bar's top at each place, at the customer's right hand (the tissues' is at their left): how
 * far out each is just now, the hand that has it out (roasting/seatTray draws them, and pulls one out at a click), the phones lying in them; and where a thing is on its way into one or out of
 * it (its measure and that way: game/service/seatTray). Worked out in the bar's own frame, from a place's middle: nothing's made in a frame.
 */
import * as THREE from 'three'
import { TRAY, wayIn, type OnWay } from '@/game/service/seatTray'
import { keep } from '@/game/system/hotKeep'

/** a place as the bar has it (its own frame): its middle on the top, the way along (the customer's left), over it (to the kitchen), the top's height there */
export type PlaceAt = { frame: THREE.Object3D; mid: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3; top: number }
export { TRAY }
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

const ON_WAY: OnWay = { along: 0, up: 0, over: 0, tip: 0 }, V = new THREE.Vector3()
/**
 * A thing `half` long either side of its middle, lying at `from` (its middle: along the bar from the place's, up from the top, over it; tipped so far, its far end down) on its way into the
 * drawer at `seat`, `k` (0 .. 1) of it: its middle into `p` (the bar's frame), and how far it's tipped, its far end down (radians)
 */
export function intoTray(st: PlaceAt, seat: number, half: number, to: readonly [number, number, number], from: readonly [number, number, number, number], k: number, p: THREE.Vector3): number {
  const o = wayIn(half, to, from, SEAT_TRAYS.at[seat], k, ON_WAY)
  p.copy(st.mid).addScaledVector(st.along, o.along).addScaledVector(st.lay, o.over).setY(st.top + o.up)
  return o.tip
}
/** which way a thing lies at a place, its foot to the customer, its top up, tipped `tip` with its far end down: the bar's frame */
const M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), QT = new THREE.Quaternion(), X1 = new THREE.Vector3(1, 0, 0)
export function facing(st: PlaceAt, tip: number, q: THREE.Quaternion) {
  M.makeBasis(X.copy(st.along).negate(), Y, Z.copy(st.lay).negate())
  return q.setFromRotationMatrix(M).multiply(QT.setFromAxisAngle(X1, -tip))
}
/** (the world's, of a point in the bar's frame) */
export const inWorld = (st: PlaceAt, p: THREE.Vector3) => st.frame.localToWorld(V.copy(p))
