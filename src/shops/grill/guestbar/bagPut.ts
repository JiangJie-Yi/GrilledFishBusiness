// A server putting a takeaway's paper bag in the warm bag on the round table behind the cashier (item 1952; its beats and its ways: game/guests/warmBag): where they stand for it, the paper
// bag from before them in over the side and down into its place, the warm bag's lid under their hands. GuestBar3D has the walk there and back: it asks here where to stand, gives this each
// frame of it, and puts their hands where this has them.
import * as THREE from 'three'
import { BAG_GRIP } from '@/game/guests/bagGive'
import { bagPutAt, newBagPut, putBeats, putLasts, WARM_SIDE, WARM_SLOTS, type BagPut, type LidJob } from '@/game/guests/warmBag'
import { ease, startOf, type Out3 } from '@/game/staff/binRound'
import { bagSound } from '@/shops/grill/sounds/bagSound'
import { lidBy, lidJob, lidTaken, WARM_BAG } from './warmBagState'

type Put = { job: LidJob; slot: readonly [number, number]; held: Out3; me: Out3; turn: number; now: BagPut; t: number
  /** as a figure takes them (StaffFigure's handsAt): `left` their own right hand */
  hands: { left: THREE.Vector3; right: THREE.Vector3 }; ud: Record<string, unknown> | null }
const PUTS = new Map<number, Put>()

const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), S = new THREE.Vector3(), S0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
const WAS_AT = new THREE.Vector3(), WAS_Q = new THREE.Quaternion()
/** where to stand for it, square to its side, and what to face from there (on the floor, in the bar's frame `fb`); null, not drawn yet */
export function putPlace(fb: THREE.Object3D): { at: THREE.Vector3; to: THREE.Vector3 } | null {
  const root = WARM_BAG.parts?.root
  if (!root) return null
  root.updateWorldMatrix(true, false)
  const on = (x: number, z: number) => fb.worldToLocal(root.localToWorld(new THREE.Vector3(x, 0, z))).setY(0)
  return { at: on(WARM_SIDE[0], WARM_SIDE[1]), to: on(WARM_SIDE[0] + 1, WARM_SIDE[1]) }
}

/** `t` s into it, server `wi` stood at `pos` turning to `yaw` (the bar's frame), the paper bag `b` before them as it's carried this frame: moved on into its place, the `slot`th; `waiting`,
 * its customer's there for it already, whoever's at the counter about to turn for it. False while somebody else is at the lid: not begun */
export function bagGoesIn(wi: number, t: number, pos: THREE.Vector3, yaw: number, b: THREE.Object3D, slot: number, waiting: () => boolean): boolean {
  const root = WARM_BAG.parts?.root, by = `server${wi}`, fb = b.parent
  if (!root || !fb) return true
  if (lidTaken(by)) return false
  root.updateWorldMatrix(true, false)
  fb.updateWorldMatrix(true, false)
  let p = PUTS.get(wi)
  if (!p) {
    // (before them as they'll be once they're turned to it, and which way it's turned then from how it'll stand in there)
    const out = Math.hypot(b.position.x - pos.x, b.position.z - pos.z), ahead = S.set(Math.sin(yaw), 0, Math.cos(yaw))
    root.worldToLocal(fb.localToWorld(V.copy(pos).addScaledVector(ahead, out).setY(b.position.y)))
    root.worldToLocal(fb.localToWorld(W.copy(pos)))
    PUTS.set(wi, p = { job: lidJob(waiting()), slot: WARM_SLOTS[slot] ?? WARM_SLOTS[0], held: [V.x, V.y, V.z], me: [W.x, W.y, W.z], turn: Math.atan2(V.x - W.x, V.z - W.z), now: newBagPut(), t: 0,
      hands: { left: new THREE.Vector3(), right: new THREE.Vector3() }, ud: null })
  }
  const was = p.t, n = bagPutAt(p.t = t, p.job, p.held, p.me, p.slot, BAG_GRIP, p.now), beats = putBeats(p.job)
  const passes = (at: number) => was < at && t >= at
  if (passes(startOf(beats, 'down') + 0.12)) bagSound(root.getWorldPosition(V), 'paper')
  if (p.job.shuts && passes(startOf(beats, 'pat') + 0.19)) bagSound(root.getWorldPosition(V), 'pat')
  lidBy(by, n.lid, !p.job.shuts)
  // (the paper bag, in the bar's frame as it's carried; from as they still had it, turning to it)
  const on = ease(t / 0.24)
  WAS_AT.copy(b.position)
  WAS_Q.copy(b.quaternion)
  fb.worldToLocal(root.localToWorld(b.position.fromArray(n.at)))
  b.quaternion.setFromAxisAngle(UP, p.turn * (1 - n.set)).premultiply(root.getWorldQuaternion(Q)).premultiply(fb.getWorldQuaternion(Q0).invert())
  if (on < 1) { b.position.lerp(WAS_AT, 1 - on); b.quaternion.slerp(WAS_Q, 1 - on) }
  root.getWorldScale(S).divide(fb.getWorldScale(S0))
  b.scale.setScalar(1).lerp(S, n.set)
  root.localToWorld(p.hands.left.fromArray(n.right))
  root.localToWorld(p.hands.right.fromArray(n.left))
  return true
}
/** they're done with it, `t` s into it */
export const bagIsIn = (wi: number, t: number) => { const p = PUTS.get(wi); return p ? t > putLasts(p.job) : !WARM_BAG.parts && t > 0.5 }
/** their figure `o` at it (`on`) or done with it, after whatever else poses it */
export function bagHands(wi: number, on: boolean, o: THREE.Object3D) {
  const p = PUTS.get(wi)
  if (!p) return
  const ud = p.ud = o.userData
  if (!on) {
    PUTS.delete(wi)
    if (ud.handsAt === p.hands) { ud.handsAt = undefined; ud.handsKeep = false; ud.armL = ud.armR = undefined; ud.lean = undefined }
    return
  }
  const all = putLasts(p.job)
  ud.handsAt = p.hands
  ud.handsKeep = true
  ud.lean = p.now.lean || undefined
  ud.armL = ud.armR = ease(p.t / 0.25) * ease((all - p.t) / 0.25)
}
