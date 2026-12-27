import * as THREE from 'three'
import type { PhoneDoes, PhoneStance } from '@/game/people/phoneActs'
import { GLASS, PHONE } from './phoneLook'

/*
 * (item 1954, the owner's 「可以統一的就盡量統一，以利資源運用。」) Where anyone's hands and their phone are, by what they're doing with it (game/people/phoneActs' PhoneDoes): one for the
 * customers, the owner, the staff and whoever has the till's phone, as they all have the same two mittens (blender/boss.py's and folk.py's: HAND_BIG). In their body's frame at rest: its
 * foot at y 0, forward +z, their left +x; the phone in the hand at +x, the other's finger at the screen.
 * (item 1951, 「每個人在使用手機的時候要有點回饋感」) The phone sits in the hand as one's held: the mitten behind its lower half, round its edge, the thumb over onto the glass there (it lay on top of a
 * fist, the thumb through it from under); and the other hand has a finger out for it (phoneFinger: a mitten's as wide as the screen, and hid all of what it touched), its tip put on the
 * glass right where the ring spreads.
 */
export type PhoneWho = 'folk' | 'staff' | 'boss'
/** (item 1966) the customers with their own phone in their hand just now (not on a call), and the part of their figure it's in (FolkFigure; PHONE_IN_HAND, where in that): put away from there
 * into the drawer at their place as their food comes (guestbar/qrScan) */
export const PHONES_HELD = new Map<number, THREE.Object3D>()
export type { PhoneStance }

const V3 = THREE.Vector3, Q = THREE.Quaternion
/** a turn that takes the way `a1` to `a2`, and as near as it can `b1` to `b2` */
function turned(a1: THREE.Vector3, b1: THREE.Vector3, a2: THREE.Vector3, b2: THREE.Vector3) {
  const basis = (a: THREE.Vector3, b: THREE.Vector3) => {
    const x = a.clone().normalize(), z = new V3().crossVectors(x, b).normalize()
    return new THREE.Matrix4().makeBasis(x, new V3().crossVectors(z, x), z)
  }
  return new Q().setFromRotationMatrix(basis(a2, b2).multiply(basis(a1, b1).transpose()))
}

// ---- the finger at the screen: out of the mitten's end by the thumb, its own round tip (the -x hand's frame: its fingers down its -y, its thumb at +x and +z)
const ROOT = new V3(0.015, -0.034, 0.012), TIP = new V3(0.012, -0.1, 0.036), TIP_R = 0.0152
/** its shape, in the hand's frame: 86 triangles, eight-sided (three hundredths of the figure across) */
export function phoneFinger() {
  const way = TIP.clone().sub(ROOT), dir = way.clone().normalize()
  const side = new V3(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), up = new V3().crossVectors(dir, side)
  const rings: [at: THREE.Vector3, r: number, n: number][] = [[0, 0.0178, 0], [0.4, 0.0168, 0], [0.75, 0.016, 0], [1, TIP_R, 0]].map(([k, r, n]) => [ROOT.clone().addScaledVector(way, k), r, n])
  for (const a of [0.8, 1.32]) rings.push([TIP.clone().addScaledVector(dir, TIP_R * Math.sin(a)), TIP_R * Math.cos(a), Math.sin(a)])
  const N = 8, pos: number[] = [], nrm: number[] = [], v = new V3()
  const put = (i: number, j: number) => {
    const [at, r, n] = rings[i], a = ((j % N) / N) * 2 * Math.PI + Math.PI / N, c = Math.cos(a), s = Math.sin(a), k = Math.sqrt(1 - n * n)
    v.copy(at).addScaledVector(side, c * r).addScaledVector(up, s * r); pos.push(v.x, v.y, v.z)
    v.set(0, 0, 0).addScaledVector(side, c * k).addScaledVector(up, s * k).addScaledVector(dir, n); nrm.push(v.x, v.y, v.z)
  }
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < N; j++) { put(i, j); put(i, j + 1); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i + 1, j) }
  // (its end closed with a ladder across it, not a fan)
  const last = rings.length - 1
  for (const [a, b, c, d] of [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]) { put(last, a); put(last, b); put(last, c); put(last, a); put(last, c); put(last, d) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  return g
}

// ---- how each hand is to the phone (the phone's own frame: across it +x their left, along it +y its top, out of its back +z)
/** the hand with it: the mitten's thumb (from its middle, its own frame) over onto the glass by the phone's edge, low down; its wrist toward the phone's foot */
const THUMB = new V3(-0.0475, 0.019, 0.031)
export const HOLD_Q = turned(THUMB, new V3(0, 1, 0), new V3(-0.05, 0.15, -0.985), new V3(0.3, -0.9, -0.3))
export const HOLD_AT = new V3(PHONE.w / 2 - 0.001, -0.03, -PHONE.d / 2 + 0.0005).sub(THUMB.clone().applyQuaternion(HOLD_Q))
/** and the phone to that hand: what a figure's phone is made at, in the hand's frame, so it goes with the hand whatever that does */
export const PHONE_IN_HAND = new THREE.Matrix4().compose(HOLD_AT, HOLD_Q, new V3(1, 1, 1)).invert()
/** the other: its finger down onto the glass from their right and the phone's foot, low over it (straight down at it, the hand was up before their mouth), the thumb's side of the hand up */
const TAP_Q = turned(TIP.clone().sub(ROOT), new V3(0, 0, 1), new V3(0.46, 0.54, 0.7), new V3(0, 0.6, -0.8))
/** how far the finger's off the glass at `lift` 1, and how much further on its way there over the phone's edge */
const LIFT = 0.045, OVER_EDGE = 0.055

type Hold = {
  /** the phone's middle before them; how far it's tipped back from upright, its screen up to their eyes, and its foot drawn round to them */
  at: readonly [number, number, number]; tilt: number; yaw: number
  /** the other hand between touches: held by the phone, low and to their right, clear of their face */
  by: readonly [number, number, number]
  /** the hand in the pocket it comes out of */
  pocket: readonly [number, number, number]
  /** how far they lean in over it at the most (radians) */
  lean: number
}
// (tipped back no more than their eyes need: nearly flat, all that was seen of it from before them was its edge; so, its back and its cameras are, and from behind and above them its screen)
const SIT: Hold = { at: [0.03, 0.43, 0.5], tilt: 0.86, yaw: 0, by: [-0.15, 0.35, 0.37], pocket: [0.24, 0.2, 0.14], lean: 0.1 }
const STAND: Hold = { at: [0.03, 0.43, 0.5], tilt: 0.78, yaw: 0, by: [-0.15, 0.35, 0.37], pocket: [0.24, 0.2, 0.14], lean: 0.07 }
/** sat behind the till's counter: held up over its marble; laid on their back upstairs: over their face, its screen down to it */
const COUNTER: Hold = { ...SIT, at: [0.03, 0.52, 0.47], tilt: 0.86, by: [-0.17, 0.44, 0.38] }
const LIE: Hold = { at: [0.03, 0.79, 0.56], tilt: 0.05, yaw: 0, by: [-0.15, 0.62, 0.42], pocket: [0.24, 0.24, 0.16], lean: 0 }
const HOLDS: Record<PhoneStance, Hold> = { stand: STAND, sit: SIT, counter: COUNTER, lie: LIE }
/** the staff's in their apron's pocket, before them at the hip */
const APRON = (h: Hold): Hold => ({ ...h, pocket: [0.17, 0.27, 0.262] })
export const PHONE_HOLDS: Readonly<Record<PhoneWho, Readonly<Record<PhoneStance, Hold>>>> = {
  folk: HOLDS, boss: HOLDS, staff: { stand: APRON(STAND), sit: APRON(SIT), counter: APRON(COUNTER), lie: LIE },
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __phoneHolds: PHONE_HOLDS })

/** at the ear on that side: the phone's middle, its screen in to the head, its top by the ear and back a little, its foot forward to the mouth and in to the cheek */
const EAR_AT = new V3(0.312, 0.775, 0.05), EAR_FWD = 0.5, EAR_IN = 0.14
export const EAR_Q = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, -Math.sin(EAR_FWD), -Math.cos(EAR_FWD)), new V3(0, Math.cos(EAR_FWD), -Math.sin(EAR_FWD)), new V3(1, 0, 0)))
  .multiply(new Q().setFromAxisAngle(new V3(1, 0, 0), EAR_IN))
/** held up before the eyes for a picture of what's before them */
const HIGH_AT = new V3(0.015, 0.655, 0.47), HIGH_Q = new Q().setFromAxisAngle(new V3(1, 0, 0), 0.62)
/** the hand's place and its turn with the phone at (`at`, `q`) */
const handAt = (at: THREE.Vector3, q: THREE.Quaternion) => ({ p: HOLD_AT.clone().applyQuaternion(q).add(at), q: q.clone().multiply(HOLD_Q) })
const EAR = handAt(EAR_AT, EAR_Q), HIGH = handAt(HIGH_AT, HIGH_Q)
/** on the way up to the ear, and up for a picture: out round the shoulder and the cheek */
const EAR_MID = new V3(0.41, 0.56, 0.4)
/** the other's beside the phone: its fingers up and in a little */
const BY_Q = new Q().setFromEuler(new THREE.Euler(-0.7, 0.2, 0.35))
/** the hand's turn in the pocket */
const POCKET_Q = new Q().setFromEuler(new THREE.Euler(-0.6, 0, 0))

/** (item 1954) one that lies on a counter, not in a pocket (the till's), its glass up and its foot to them: the hand over its foot as it's taken up and as it's laid down, its fingers hanging;
 * how far over the straight way up to them it goes */
const GRIP_AT = new V3(0, -0.098, -0.062), UP_OVER = 0.05

/** what's near them that the hands keep off: how much further over and out the phone's held (`off`), and how high a hand's middle has to be out there (`over`: a bar's top under it) */
export type PhoneNear = {
  /** where each hand is with nothing to do: the one with the phone, the other */
  rest: THREE.Vector3; other: THREE.Vector3
  off?: THREE.Vector3; over?: number
  /** the neck and how the head's turned about it: the phone at their ear goes with it as they nod */
  neck?: THREE.Vector3; head?: THREE.Quaternion
  /** where the phone lies with nobody at it (its middle and its turn), if it's one that does: up from there, not out of a pocket */
  lie?: { p: THREE.Vector3; q: THREE.Quaternion } | null }
export type PhonePose = {
  /** the hand with the phone (at +x), its place and turn; the other, its finger at the screen */
  hold: THREE.Vector3; holdQ: THREE.Quaternion; tap: THREE.Vector3; tapQ: THREE.Quaternion
  /** how far the phone's out of the pocket (its size), how far the finger's out */
  shown: number; point: number
  /** the screen's middle (their body's frame), for their eyes to go to; the phone's own middle and turn */
  screen: THREE.Vector3; phone: THREE.Vector3; phoneQ: THREE.Quaternion
  /** how far they lean over it (radians) */
  lean: number
}
export const newPhonePose = (): PhonePose => ({ hold: new V3(), holdQ: new Q(), tap: new V3(), tapQ: new Q(), shown: 0, point: 0, screen: new V3(), phone: new V3(), phoneQ: new Q(), lean: 0 })

const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const AT = new V3(), PQ = new Q(), PB = new V3(), PC = new V3(), QB = new Q(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), YAW = new Q(), POCKET = new V3(), BY = new V3(), MID = new V3(), ONE = new Q(), PE = new V3(), QE = new Q(), LP = new V3(), LQ = new Q()
/** from `a` by way of `m` to `b`, `e` along (into `out`, none of them) */
const bend = (out: THREE.Vector3, a: THREE.Vector3, m: THREE.Vector3, b: THREE.Vector3, e: number) =>
  out.copy(a).multiplyScalar((1 - e) * (1 - e)).addScaledVector(m, 2 * e * (1 - e)).addScaledVector(b, e * e)
/** a hand's way round their front: straight where that's clear of the body, else bowed out as far as clears it (the round body 0.26 out, and a mitten's half) */
const FRONT = 0.335
function round(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, e: number) {
  MID.copy(a).add(b).multiplyScalar(0.5)
  const r = Math.hypot(MID.x, MID.z)
  if (r < FRONT && r > 1e-4) { const k = (2 * (FRONT - r)) / r; MID.x += MID.x * k; MID.z += MID.z * k }
  return bend(out, a, MID, b, e)
}
/** up out of the pocket under a bar's top: up by the body first, out over its edge once over it */
function overTop(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, e: number, over: number) {
  const hi = Math.max(over, b.y) + 0.02, go = sm(0.25, 1, e)
  return out.set(a.x + (b.x - a.x) * go, a.y + (hi - a.y) * sm(0, 0.5, e) - (hi - b.y) * sm(0.7, 1, e), a.z + (b.z - a.z) * go)
}
/** where everything is for what they're at (`d`), into `out` */
export function phonePose(who: PhoneWho, stance: PhoneStance, d: PhoneDoes, near: PhoneNear, out: PhonePose): PhonePose {
  const h = PHONE_HOLDS[who][stance], over = near.over ?? -9
  AT.fromArray(h.at); BY.fromArray(h.by)
  if (near.off) { AT.add(near.off); BY.add(near.off) }
  PQ.setFromAxisAngle(X, h.tilt)
  if (h.yaw) PQ.premultiply(YAW.setFromAxisAngle(Y, h.yaw))
  // (before them: the hand under it over the bar's top)
  PB.copy(HOLD_AT).applyQuaternion(PQ).add(AT)
  if (PB.y < over) { AT.y += over - PB.y; PB.y = over }
  BY.y = Math.max(BY.y, over)
  QB.copy(PQ).multiply(HOLD_Q)
  POCKET.fromArray(h.pocket)
  // ---- the hand with the phone: to the pocket, out of it and up; from there up to the ear, or up before the eyes
  out.shown = near.lie ? 1 : sm(0.02, 0.22, d.up)
  if (near.lie) {
    // (up off the counter first, then to them, turning to face them on the way, the hand from over its foot to round its side as it goes; laid down the same way back)
    const u = d.up, re = sm(0.12, 0.72, u)
    LP.copy(near.lie.p).lerp(AT, sm(0.08, 1, u)); LP.y += UP_OVER * Math.sin(Math.PI * Math.min(1, u * 1.15))
    LQ.copy(near.lie.q).slerp(PQ, sm(0.12, 0.96, u))
    out.hold.copy(GRIP_AT).lerp(HOLD_AT, re).applyQuaternion(LQ).add(LP)
    out.holdQ.copy(ONE).slerp(QE.copy(LQ).multiply(HOLD_Q), re)
    if (d.hand < 1) { out.hold.lerp(near.rest, 1 - d.hand); out.hold.y += 0.03 * Math.sin(Math.PI * d.hand) }
  } else if (d.up <= 0) { out.hold.copy(near.rest).lerp(POCKET, d.hand); out.holdQ.copy(ONE).slerp(POCKET_Q, d.hand) } else {
    if (d.up >= 1) out.hold.copy(POCKET).lerp(PB, d.up)
    else if (POCKET.y < over) overTop(out.hold, POCKET, PB, d.up, over)
    else round(out.hold, POCKET, PB, d.up)
    out.holdQ.copy(POCKET_Q).slerp(QB, sm(0.05, 0.9, d.up))
  }
  if (d.ear > 0) {
    PE.copy(EAR.p); QE.copy(EAR.q)
    if (near.head && near.neck) { PE.sub(near.neck).applyQuaternion(near.head).add(near.neck); QE.premultiply(near.head) }
    bend(PC, out.hold, EAR_MID, PE, d.ear); out.hold.copy(PC); out.holdQ.slerp(QE, sm(0.05, 0.95, d.ear))
  }
  if (d.high > 0) { out.hold.lerp(HIGH.p, d.high); out.holdQ.slerp(HIGH.q, d.high) }
  // (its buzz: the hand and the phone shivering)
  if (d.buzz) { out.hold.x += 0.0035 * d.buzz; out.hold.y += 0.0015 * d.buzz }
  // ---- where the phone is by that (it goes with the hand), and the finger on it
  PQ.copy(HOLD_Q).invert().premultiply(out.holdQ)
  AT.copy(HOLD_AT).applyQuaternion(PQ).negate().add(out.hold)
  if (near.lie && d.up < 1 && d.ear <= 0) { AT.copy(LP); PQ.copy(LQ) }
  out.phone.copy(AT); out.phoneQ.copy(PQ)
  out.screen.set(0, 0, GLASS.z).applyQuaternion(PQ).add(AT)
  // (from beside them to beside the phone, and from there over onto the glass)
  const k = Math.min(1, d.at / 0.75) * (1 - d.ear), on = Math.max(0, (d.at - 0.75) / 0.25) * k
  out.point = sm(0, 0.5, on)
  out.lean = h.lean * d.lean
  if (k <= 0) { out.tap.copy(near.other); out.tapQ.copy(ONE); return out }
  if (k >= 1) out.tap.copy(BY); else round(out.tap, near.other, BY, k)
  out.tapQ.copy(BY_Q)
  if (k < 1) out.tapQ.slerp(ONE, 1 - k)
  if (on > 0) {
    // (by its finger's tip, all the way there: up over the phone's edge, and down where it's to touch)
    PB.copy(TIP).applyQuaternion(out.tapQ).add(out.tap)
    PC.set(-d.x * GLASS.x, d.y * GLASS.y, GLASS.z - TIP_R - LIFT * d.lift - OVER_EDGE * Math.sin(Math.PI * on)).applyQuaternion(PQ).add(AT)
    out.tapQ.slerp(QE.copy(PQ).multiply(TAP_Q), on)
    out.tap.copy(PB.lerp(PC, on)).sub(PC.copy(TIP).applyQuaternion(out.tapQ))
  }
  out.tap.y = Math.max(out.tap.y, over - 0.5 * (1 - k))
  return out
}

/** where the tip of the finger is (their body's frame), by where its hand is */
export const fingerTip = (p: PhonePose, out: THREE.Vector3) => out.copy(TIP).applyQuaternion(p.tapQ).add(p.tap)

/** how much of a look down at it is the eyes' own (the rest the head's) */
const EYES = 0.44
/**
 * How far down the head's bowed (radians) for the eyes to be on `at` (their body's frame), as they come down with it: it turns about `neck`, the eyes `eye` from there
 */
export function bowTo(at: THREE.Vector3, neck: THREE.Vector3, eye: { y: number; z: number }) {
  const y = at.y - neck.y, z = at.z - neck.z
  let d = 0.5
  for (let i = 0; i < 5; i++) {
    const c = Math.cos(d), s = Math.sin(d)
    // (up by their head on its way to the ear, it's beside their eyes, not before them: no more than a glance at it)
    d = Math.min(1, Math.max(-0.12, Math.atan2(eye.y * c - eye.z * s - y, Math.max(0.12, z - eye.y * s - eye.z * c)) - EYES))
  }
  return d
}
