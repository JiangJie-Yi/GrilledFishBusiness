/**
 * The owner at his phone (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候」; item 1954, his 「可以統一的就盡量統一」): everybody's own table of it (game/people/phoneActs)
 * and everybody's hold (scene/people/phoneHold), stepped as his staff's is (scene/people/crewPhone), on his own model: its hands' bones are at his middle, the mittens well out from them.
 * His hands had it as he liked it before (held at his chest, a nudge of the hand for a flick), his other hand nowhere near it. What's on it: ./bossPhone.
 */
import * as THREE from 'three'
import type { PhoneStance } from '@/game/people/phoneActs'
import { NO_RAY } from '@/scene/interact/pickable'
import { laidIn, laidTo, newCrewPhoneAt, type CrewPhoneAt } from '@/scene/people/crewPhone'
import { bowTo, phoneFinger, phonePose, PHONE_IN_HAND } from '@/scene/people/phoneHold'
import { screenGlow } from '@/scene/people/phoneScreen'
import { PHONE_CUFF, reachArm } from '@/scene/people/sleeves'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'

const V3 = THREE.Vector3
/** his hands at rest, from his middle (Boss's REST) */
const REST = { R: new V3(0.31, 0.26, 0.05), L: new V3(-0.31, 0.26, 0.05) }
/** where his eyes are from his neck: up, and ahead */
const EYE = { y: 0.175, z: 0.262 }
export type BossCell = CrewPhoneAt & {
  /** his hands as they were before the phone went over them (the next frame's to go on from) */
  own: { on: boolean; r: THREE.Vector3; l: THREE.Vector3; qr: THREE.Quaternion; ql: THREE.Quaternion }
  /** where the phone is (his body's frame), and the finger's there */
  at: THREE.Matrix4; finger: THREE.Group
}
const FINGER_MAT = new THREE.MeshToonMaterial({ color: '#ffffff' })
let FINGER_GEO: THREE.BufferGeometry | null = null
const makeFinger = () => {
  const g = new THREE.Group(), m = new THREE.Mesh((FINGER_GEO ??= phoneFinger()), FINGER_MAT)
  g.add(m)
  inkModel(m, () => false, { width: 0.0022, weld: true })
  g.traverse((o) => { o.raycast = NO_RAY })
  return g
}
// (its programs linked with the page's, not as he first takes his phone out)
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(makeFinger()); warmLater(g) }
export function newBossCell(skin: THREE.Color): BossCell {
  FINGER_MAT.color.copy(skin)
  const finger = makeFinger()
  finger.visible = false
  return { ...newCrewPhoneAt(), own: { on: false, r: new V3(), l: new V3(), qr: new THREE.Quaternion(), ql: new THREE.Quaternion() }, at: new THREE.Matrix4(), finger }
}

const P = new V3(), ONE = new V3(1, 1, 1), M = new THREE.Matrix4(), FROM_R = new V3(), FROM_L = new V3()
/** his hands as they were before the phone went over them last frame: what he does with them goes on from there */
export function cellUndo(H: BossCell, right?: THREE.Object3D, left?: THREE.Object3D) {
  if (!H.own.on || !right || !left) return
  H.own.on = false
  right.position.copy(H.own.r); left.position.copy(H.own.l); right.quaternion.copy(H.own.qr); left.quaternion.copy(H.own.ql)
}
/** a hand's bone put for its mitten's middle to be `k` of the way from where it is to `at`, turned as much to `q` */
function put(bone: THREE.Object3D, rest: THREE.Vector3, from: THREE.Vector3, at: THREE.Vector3, q: THREE.Quaternion, k: number) {
  bone.quaternion.slerp(q, k)
  bone.position.copy(from).lerp(at, k).sub(P.copy(rest).applyQuaternion(bone.quaternion))
}
/** his hands at it, over where he has them otherwise; the phone and the finger where they are by them */
export function cellHands(H: BossCell, stance: PhoneStance, right: THREE.Object3D, left: THREE.Object3D, head: THREE.Object3D | undefined, neck: readonly number[] | undefined) {
  const n = H.near, p = H.pose, k = H.k, o = H.own
  o.on = true
  o.r.copy(right.position); o.l.copy(left.position); o.qr.copy(right.quaternion); o.ql.copy(left.quaternion)
  n.rest.copy(REST.R).applyQuaternion(right.quaternion).add(right.position)
  n.other.copy(REST.L).applyQuaternion(left.quaternion).add(left.position)
  n.head = head?.quaternion
  if (neck) n.neck!.fromArray(neck as number[])
  // (item 1954: or the till's phone, off the counter as he's sat at it)
  n.lie = H.laid && right.parent ? laidIn(right.parent, H.lie) : null
  phonePose('boss', stance, H.does, n, p)
  // (where the mittens are at rest, kept: `put` reads them after they're written)
  FROM_R.copy(n.rest); FROM_L.copy(n.other)
  put(right, REST.R, FROM_R, p.hold, p.holdQ, k)
  put(left, REST.L, FROM_L, p.tap, p.tapQ, k)
  if (H.laid && right.parent) laidTo(right.parent, p)
  reachArm(right, k * (H.laid ? H.does.hand : Math.min(1, H.does.up * 1.2)), PHONE_CUFF); reachArm(left, k * Math.min(1, H.does.at / 0.75) * (1 - H.does.ear), PHONE_CUFF)
  H.at.compose(P.copy(REST.R).applyQuaternion(right.quaternion).add(right.position), right.quaternion, ONE).multiply(PHONE_IN_HAND)
  H.finger.visible = p.point * k > 0.02
  if (H.finger.visible) {
    H.finger.position.copy(REST.L).applyQuaternion(left.quaternion).add(left.position)
    H.finger.quaternion.copy(left.quaternion)
    H.finger.scale.setScalar(p.point * k)
  }
  screenGlow(H.does, H.glow)
}
/** `o` where the phone is, his body `body`'s frame to its own parent's */
export function cellPlace(H: BossCell, o: THREE.Object3D, body: THREE.Object3D) {
  if (!o.parent) return
  o.parent.updateWorldMatrix(true, false); body.updateWorldMatrix(true, false)
  M.copy(o.parent.matrixWorld).invert().multiply(body.matrixWorld).multiply(H.at).decompose(o.position, o.quaternion, P)
  o.scale.setScalar(P.x * H.pose.shown)
}
/** how far down his head's bowed to it, nodding to what's said; over to it at his ear (`tip`) */
export function cellHead(H: BossCell, neck: readonly number[], out: { nod: number; tip: number }) {
  const d = H.does, k = H.k
  H.near.neck!.fromArray(neck as number[])
  const down = d.bow > 0 && H.pose.shown > 0 ? bowTo(H.pose.screen, H.near.neck!, EYE) : 0.3
  out.nod = (down * d.bow + 0.3 * d.nod) * k
  out.tip = 0.07 * d.ear * k
  return out
}
