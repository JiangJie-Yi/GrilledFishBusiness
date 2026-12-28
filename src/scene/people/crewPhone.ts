import * as THREE from 'three'
import { type CrewPhone, CREW_PHONE, drops } from '@/game/staff/idleActs'
import { callAt, newPhoneDoes, newPhoneFlow, newPhoneSpan, ownAt, phoneAt, phoneDoes, phoneFlows, PHONE_STOW_S, roundAt, type PhoneDoes, type PhoneFlow, type PhoneSpan, type PhoneStance } from '@/game/people/phoneActs'
import type { ActPose } from '@/data/moodActs'
import { keep } from '@/game/system/hotKeep'
import { NO_RAY } from '@/scene/interact/pickable'
import { headGive } from './moodPose'
import { phoneBuzz } from './phoneBuzz'
import { bowTo, newPhonePose, phonePose, PHONE_IN_HAND, type PhoneNear, type PhonePose } from './phoneHold'
import { phonePieces } from './phoneLook'
import { phoneGlass, screenGlow, showScreen, type ScreenUniforms } from './phoneScreen'
import { PHONE_CUFF, reachArm } from './sleeves'

/*
 * (items 1951, 1958, 1959) One of the staff at their phone (scene/people/StaffFigure): everybody's own table of it (game/people/phoneActs) and hold (./phoneHold), here with what's theirs: it's out
 * while there's an entry for them in CREW_PHONE (shops/grill/staff/IdleLife's; DormRoom's upstairs, `own`), and the very frame there's something for them to do it's dropped, the hands gone to the
 * work at once, the phone into the apron on the way (PHONE_STOW_S): nothing of their work waits for it. The phone's body and the finger are parts of their one mesh; its glass, lit of
 * itself, is the one draw more, only while it's out.
 */

/**
 * (item 1954, the owner's 「增加接電話的動作，可以統一的就盡量統一，以利資源運用。」) A phone that's not their own, taken up off where it lies and laid down there again (the till's: shops/grill/till/phoneHands
 * says who's at it and what they're doing with it): where it lies, and the thing itself, moved off there with their hand. `lie`'s frame is its own: across it, up out of its glass, along it to
 * whoever's before it, from the middle of its back
 */
export const LAID = keep(import.meta.hot, 'LAID_1954', { who: '', span: newPhoneSpan(), does: newPhoneDoes(), lie: null as THREE.Object3D | null, it: null as THREE.Object3D | null })
/** everybody's phone's frame in that one's, and how far its middle's off its back (its own size's) */
const TO_LAID = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0))), LAID_MID = new THREE.Vector3(0, 0.0053, 0)
const LM = new THREE.Matrix4(), LV = new THREE.Vector3(), LS = new THREE.Vector3(), LQ0 = new THREE.Quaternion()
/** where it lies in the frame of what their hands hang from (`body`) */
export function laidIn(body: THREE.Object3D, out: { p: THREE.Vector3; q: THREE.Quaternion }) {
  const { lie } = LAID
  if (!lie) return null
  body.updateWorldMatrix(true, false); lie.updateWorldMatrix(true, false)
  LM.copy(body.matrixWorld).invert().multiply(lie.matrixWorld).decompose(out.p, LQ0, LS)
  out.p.add(LV.copy(LAID_MID).multiplyScalar(LS.x).applyQuaternion(LQ0))
  out.q.copy(LQ0).multiply(TO_LAID)
  return out
}
/** and it put where they have it (`pose`: the phone's middle and turn, `body`'s frame) */
export function laidTo(body: THREE.Object3D, pose: PhonePose) {
  const { lie, it } = LAID
  if (!lie || !it) return
  LM.copy(lie.matrixWorld).invert().multiply(body.matrixWorld).decompose(LV, it.quaternion, LS)
  LQ0.copy(TO_LAID).invert().premultiply(pose.phoneQ)
  it.quaternion.multiply(LQ0)
  // (its back's middle, from the phone's own: in the body's units)
  it.position.copy(LAID_MID).divideScalar(LS.x || 1).negate().applyQuaternion(LQ0).add(pose.phone).applyMatrix4(LM)
}

/** (1/s) how quickly they look up from it at a colleague, and back */
const NODS_RATE = 9
/** how far to one side a step of theirs on the phone takes them (their body's frame: 11 cm of the shop's) */
export const PHONE_STEP = 0.068

let GLASS_GEO: THREE.BufferGeometry | null = null
export type CrewPhoneAt = {
  /** the glass on it, in their right hand's phone, and what's on it */
  glass: THREE.Mesh; u: ScreenUniforms
  /** how much of their hands is at it (1; less as it's put away in a hurry), and how far that's got (0..1; -1 it's not) */
  k: number; stow: number
  e: CrewPhone | null; span: PhoneSpan; does: PhoneDoes; flow: PhoneFlow; pose: PhonePose; near: PhoneNear
  /** what it was at as it was dropped: how far up, at the ear, held high, the finger at it */
  was: { hand: number; up: number; ear: number; high: number; at: number; bow: number; lit: number }
  /** how far they've looked up from it, at a colleague going by (0..1, eased): it stays in their hand, what's on it waits */
  nods: number
  /** a server's tray or the stock keeper's list gone under the arm for it (0..1, eased) */
  tuck: number
  /** their hands were turned whole last frame */
  turned: boolean
  /** its light on their face (colour and how much together) */
  glow: THREE.Vector3
  /** it's one that lies on a counter they're at (LAID), not their own; where it lies, their frame */
  laid: boolean; lie: { p: THREE.Vector3; q: THREE.Quaternion }
}
export function newCrewPhoneAt(): CrewPhoneAt {
  GLASS_GEO ??= phonePieces().filter((p) => (p.pic === 4 ? true : (p.geo.dispose(), false)))[0].geo
  const { material, u } = phoneGlass(), glass = new THREE.Mesh(GLASS_GEO, material)
  glass.name = 'phone-glass'
  glass.matrixAutoUpdate = false
  glass.matrix.copy(PHONE_IN_HAND)
  glass.visible = false
  glass.castShadow = false
  glass.raycast = NO_RAY
  return { glass, u, k: 0, stow: -1, e: null, span: newPhoneSpan(), does: newPhoneDoes(), flow: newPhoneFlow(), pose: newPhonePose(), near: { rest: new THREE.Vector3(), other: new THREE.Vector3(), neck: new THREE.Vector3() },
    was: { hand: 0, up: 0, ear: 0, high: 0, at: 0, bow: 0, lit: 0 }, nods: 0, tuck: 0, turned: false, glow: new THREE.Vector3(), laid: false, lie: { p: new THREE.Vector3(), q: new THREE.Quaternion() } }
}

const ez = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** where they are with it this frame: `dt` s of the game's on, if theirs is the figure that's drawn (`shown`); what else there is for them to be at; `body` where they are, for its buzz (theirs has its glass in their hand). Whether it's in their hands */
export function phoneStep(H: CrewPhoneAt, id: string, dt: number, shown: boolean, now: { idle: boolean; free: boolean; owner: number; wanted: boolean; awake: boolean; nods?: boolean }, body: THREE.Object3D = H.glass): boolean {
  // (the till's phone taken up: what's done with it is the till's to say (shops/grill/till/phoneHands), their own away meanwhile)
  if (shown && LAID.who === id) {
    if (CREW_PHONE.has(id)) CREW_PHONE.delete(id)
    H.e = null; H.stow = -1; H.k = 1; H.laid = true
    Object.assign(H.does, LAID.does); Object.assign(H.span, LAID.span)
    phoneFlows(H.flow, H.span, H.does, dt)
    return true
  }
  if (H.laid) { H.laid = false; H.k = 0 }
  let e = shown ? CREW_PHONE.get(id) : undefined
  if (e && (!now.awake || (!e.own && drops('phone', now)))) { CREW_PHONE.delete(id); e = undefined }
  if (e) {
    if (H.e !== e) { H.e = e; H.stow = -1; H.nods = 0 }
    H.nods += ((now.nods && H.does.hand > 0.98 ? 1 : 0) - H.nods) * Math.min(1, dt * NODS_RATE)
    if (H.nods < 0.3) e.at = Math.min(e.len, e.at + dt)
    const s = e.round ? roundAt(e.round, e.at, H.span) : e.call ? callAt(e.seed, e.at, e.len, e.call, H.span) : e.reads ? ownAt(e.seed, e.at, e.len, H.span) : phoneAt(e.seed, e.at, e.len, e.habit, H.span)
    if (e.who !== undefined) s.who = e.who
    if (import.meta.env?.DEV) Object.assign(s, (globalThis as { __phoneSpan?: Partial<PhoneSpan> }).__phoneSpan)
    phoneFlows(H.flow, s, phoneDoes(s, e.seed, H.does), dt)
    if (H.nods > 0.01) { const d = H.does, r = 1 - H.nods; d.bow *= r; d.at *= r; d.up *= 1 - 0.14 * H.nods }
    if (H.does.rings) phoneBuzz(body, s.app === 'call')
    H.k = Math.min(1, H.k + dt / 0.12)
    return true
  }
  if (!H.e) return false
  const d = H.does, w = H.was
  if (H.stow < 0) { H.stow = 0; w.hand = d.hand; w.up = d.up; w.ear = d.ear; w.high = d.high; w.at = d.at; w.bow = d.bow; w.lit = d.lit }
  H.stow += dt / PHONE_STOW_S
  if (H.stow >= 1 || w.hand <= 0.02 || !shown) { H.e = null; H.stow = -1; H.k = 0; return false }
  const s = H.stow
  d.lit = w.lit * (1 - ez(s / 0.25)); d.at = w.at * (1 - ez(s / 0.4)); d.ear = w.ear * (1 - ez(s / 0.6)); d.high = w.high * (1 - ez(s / 0.5)); d.up = w.up * (1 - ez(s / 0.85)); d.hand = w.hand
  d.bow = w.bow * (1 - ez(s / 0.4)); d.lean *= 1 - s; d.nod = 0; d.shake = 0; d.pace *= 1 - s; d.step = 0; d.smile = 0; d.says = false; d.ring = -1; d.banner = 0; d.buzz = 0
  H.k = 1 - ez((s - 0.35) / 0.65)
  return true
}

const TURN = new THREE.Quaternion(), armOf = (o: THREE.Object3D) => (o.userData.armOut as number | undefined) ?? 0
/** their hands at it, over where they are otherwise (`right` the one with the phone, +x), the head's turn with it at the ear; what's seen of the phone and the finger; `t` the clock its screen goes by;
 * `under`: where the other hand's with nothing to touch, something of theirs under that arm */
export function phoneHands(H: CrewPhoneAt, stance: PhoneStance, right: THREE.Object3D, left: THREE.Object3D, phone: THREE.Object3D, point: THREE.Object3D, head: THREE.Object3D | null, t: number, under: THREE.Vector3 | null) {
  const n = H.near, p = H.pose, k = H.k
  n.rest.copy(right.position); n.other.copy(left.position)
  if (under) n.other.lerp(under, H.tuck)
  n.head = head?.quaternion
  n.over = H.laid ? undefined : H.e?.over
  n.lie = H.laid && right.parent ? laidIn(right.parent, H.lie) : null
  phonePose('staff', stance, H.does, n, p)
  // (one that lies there: turned to it as the hand gets to it, back as it goes; whole at once, they twitched round where they lay)
  const kr = H.laid ? ez(H.does.hand) : k, kl = H.laid ? ez(H.does.at / 0.75) * (1 - H.does.ear) : k
  right.position.lerp(p.hold, k); left.position.lerp(p.tap, k)
  right.quaternion.slerp(TURN.copy(p.holdQ), kr); left.quaternion.slerp(TURN.copy(p.tapQ), kl)
  H.turned = true
  // (their sleeves drawn out to the wrists as far as the hands are out at it)
  // (out over a counter to one that lies there, both of them)
  reachArm(right, Math.max(armOf(right), ez(H.laid ? H.does.hand : H.does.up) * k), PHONE_CUFF); reachArm(left, Math.max(armOf(left), ez(H.does.at / 0.75) * (1 - H.does.ear) * k), PHONE_CUFF)
  phone.scale.setScalar(H.laid ? 0 : p.shown); point.scale.setScalar(p.point * k)
  if (H.laid && right.parent) laidTo(right.parent, p)
  H.glass.visible = !H.laid && p.shown > 0.02
  if (H.glass.visible) { H.glass.matrixWorldNeedsUpdate = true; showScreen(H.u, H.does, t) }
  screenGlow(H.does, H.glow)
}
/** it's away: nothing of it seen */
export function phoneAway(H: CrewPhoneAt, phone: THREE.Object3D, point: THREE.Object3D) {
  if (!H.turned) return
  H.turned = false
  phone.scale.setScalar(0); point.scale.setScalar(0)
  H.glass.visible = false
  H.glow.set(0, 0, 0)
}
const BOW = { nod: 0, shake: 0, tip: 0 } as ActPose
/** the head to it: down till the eyes (`eye`, from the neck) are on the screen, up to look about, nodding to what's said, over to it at the ear. The neck's `up` from their feet */
export function phoneHead(H: CrewPhoneAt, head: THREE.Object3D, up: number, eye: { y: number; z: number }) {
  const d = H.does, k = H.k
  H.near.neck!.set(0, up, 0)
  const down = d.bow > 0 && H.pose.shown > 0 ? bowTo(H.pose.screen, H.near.neck!, eye) : 0.3
  BOW.nod = (down * d.bow + 0.3 * d.nod) * k; BOW.tip = 0.07 * d.ear * k
  head.rotation.x += BOW.nod
  head.rotation.z -= BOW.tip
  // (its chin kept in the collar as it goes down)
  head.position.add(headGive(BOW, up))
}
