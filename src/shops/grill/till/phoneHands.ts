// The hands at the shop's phone (item 1403), and the phone in them, the till's frame (till/phoneState says who's at it and how far on they are, game/guests/
// phoneOrders where that has them): a delivery app's order is a tap on it as it lies there; a call's taken up to the ear and put back. guestbar/register calls
// this each frame, once the counter's hands are put to its own jobs; till/OrderPhone has the phone itself. Item 1545: a call taken up in the middle of a
// payment, in the other hand, wedged between ear and shoulder while the payment goes on, and to the ear in that hand once it's done. Item 1954: a call taken by
// whoever's sat there goes as anyone's at their own phone does (game/people/phoneActs, scene/people/phoneHold), their figure having it in hand (crewPhone's LAID).
import * as THREE from 'three'
import { BUSY, BUSY_TAKEN_AT, busyAt, newBusyNow } from '@/game/guests/busyCall'
import { keyedAt, newKeyedNow, newPhoneNow, phoneAt, phoneEnd, tillCall } from '@/game/guests/phoneOrders'
import type { CounterSeat } from '@/game/staff/counterCrew'
import { PAY_HANDS, TILL_STATE } from '@/shops/grill/bar'
import { LAID } from '@/scene/people/crewPhone'
import { figuresOf, shownOf } from '@/shops/grill/staff/staffFigures'
import { PAYING, STOOL_HANDS } from './paying'
import { PHONE, type AtPhone } from './phoneState'
import { glassSound } from './tillSounds'

/** where it lies (its piece's place), and the phone itself, moved off there in a hand */
export const PHONE_OBJ = { lie: null as THREE.Object3D | null, it: null as THREE.Object3D | null }

const V3 = THREE.Vector3
/** from the phone's back's middle, its own way round (its glass up, its foot to whoever's at the counter): the hand's middle as its button's pressed, how far up
 * over it before and after, and drawn back off the glass to read it (the stool's to the side: sat lower, with the phone right before them, theirs drawn back
 * to them went into their belly); round its foot as it's taken up, and behind it once it's at the ear */
const TAP_AT = new V3(0, 0.0635, 0.062), TAP_OVER = 0.03, GRIP = new V3(0, 0.0565, 0.072), BEHIND = new V3(0, -0.04, 0.018)
const TAP_BACK: Record<CounterSeat, THREE.Vector3> = { chair: new V3(-0.012, 0.006, 0.066), stool: new V3(-0.065, 0.014, 0) }
/** at the ear: the phone's back's middle in the figure's own body (its +x the side of the hand that's at it), the boss's in his head's bone; its glass to the head, its top
 * up by the ear and its foot forward to the mouth (EAR_FWD), in to the cheek a little (EAR_IN) */
const EAR = new V3(0.323, 0.795, 0.045), BOSS_EAR = new V3(0.314, -0.055, 0.045), EAR_FWD = 0.5, EAR_IN = 0.14
const earTurn = (fwd: number, inward: number) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  new V3(0, Math.sin(fwd), Math.cos(fwd)), new V3(-1, 0, 0), new V3(0, -Math.cos(fwd), Math.sin(fwd)))).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -inward))
const EAR_Q = earTurn(EAR_FWD, EAR_IN)
/** (item 1545) wedged between the ear and the shoulder while both hands are at a payment: a little lower than at the ear and out at its foot, on the
 * shoulder (from the ear's place, its +x the side it's on), its foot less forward and out over the shoulder */
const WEDGE_OFF = new V3(0.015, -0.06, -0.015), WEDGE_Q = earTurn(0.2, -0.25)
/** taken up at a payment it's in the hand that's free of it, the left: the ear's and the wedge's turns the other side round (x the other way) */
const leftTurn = (q: THREE.Quaternion) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w)
const EAR_QL = leftTurn(EAR_Q), WEDGE_QL = leftTurn(WEDGE_Q)
/** the boss's hands are bigger than the staff's: his held that much higher over the phone, or it went into the marble as he took it up and put it down */
const BOSS_LIFT = 0.008
/** the other hand meanwhile, flat on the marble before them, off their front (the till's frame, over its top): where it waits at the counter, it went into their belly
 * as it swelled with what they said (StaffFigure's squash as they speak) */
const FREE: Record<CounterSeat, readonly [number, number, number]> = { chair: [0.16, 0.08, 0.42], stool: [-0.33, 0.08, 0.41] }
/** a stand-in's, stood behind the counter in the chair's place: flat on the marble by the phone's side (its own frame, as TAP_AT), leant over it on its speaker
 * with both hands: before them on the marble it was up by their chin, 10 cm into their head as it nodded and swelled with what they said; let down by their side,
 * in the counter's end and the high chair's leg by them */
const STAND_FREE = new V3(0.09, 0.08, 0.02)
/** on its way up there and back, round the cheek: from the ear, out to the side, forward and down (the till's metres); the stool's further out, its phone right
 * before them: put back down, the hand came by the cheek and their front, 6 cm into them */
const ROUND: Record<CounterSeat, { readonly out: number; readonly fwd: number; readonly down: number }> = { chair: { out: 0.1, fwd: 0.15, down: 0.1 }, stool: { out: 0.18, fwd: 0.12, down: 0.08 } }
/** how far they turn to it as it lies (of the way), and lean out to it: from LEAN_NEAR to LEAN_FAR off, the till's frame; nods as they listen */
const TURN_TO = 0.85, LEAN = [0.06, 0.3] as const, LEAN_NEAR = 0.3, LEAN_FAR = 0.7, NOD = 0.07
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)

const NOW = newPhoneNow(), BUSY_NOW = newBusyNow()
const W = { p0: new V3(), p: new V3(), ear: new V3(), mid: new V3(), out: new V3(), fwd: new V3(), hand: new V3(), v: new V3(), at: new V3(), seat: new V3(), face: new V3(),
  q0: new THREE.Quaternion(), q: new THREE.Quaternion(), qe: new THREE.Quaternion(), qr: new THREE.Quaternion(), ql: new THREE.Quaternion(), qb: new THREE.Quaternion(),
  qw: new THREE.Quaternion() }
/** the one at it now, where their hand was as they set to it (the till's frame), what their head goes by, and the ear's place on it (the left's, item 1545) */
const JOB = { at: null as AtPhone | null, from: new V3(), head: null as THREE.Object3D | null, ear: new V3(), earL: new V3(), found: [] as THREE.Object3D[] }
/** their head: the boss's own bone; a staff's goes with their waist's, where they bend (StaffFigure) */
function headOf(scene: THREE.Object3D, who: string) {
  if (who === 'owner') {
    JOB.ear.copy(BOSS_EAR)
    JOB.earL.set(-BOSS_EAR.x, BOSS_EAR.y, BOSS_EAR.z)
    return scene.getObjectByName('BossFollow')?.getObjectByName('BossHeadBone') ?? null
  }
  const w = (who && shownOf(figuresOf(scene, who, JOB.found))?.getObjectByName('waist')) || null
  JOB.found.length = 0
  if (w) { JOB.ear.copy(EAR).sub(w.position); JOB.earL.set(-EAR.x, EAR.y, EAR.z).sub(w.position) }
  return w
}
const MARKS = new Map<string, THREE.Object3D>()

/** (item 1954) the free hand's `i`th touch of a call's order (`sends`: the one that sends it in), `up` off it (0..1), into `out` (the till's frame): the register's to say, by the seat */
export type CallKeys = (seat: CounterSeat, i: number, sends: boolean, up: number, whose: number, out: THREE.Vector3) => void
const KEYED = newKeyedNow(), KEY_A = new V3(), KEY_B = new V3()
/** up over the register's front to its keys and back, from the marble */
const KEYS_BY = [0.15, 0.36, 0.45] as const
/** the last touch heard: whose, which */
const KEYED_LAST = { id: 0, i: -1 }
type Seats = Record<CounterSeat, { readonly mark: string; readonly ready: readonly [number, number, number]; readonly other: readonly [number, number, number] }>
/** `turned`: how far each of the two's turned from how their seat is with nothing to do */
export function phoneHands(scene: THREE.Object3D, root: THREE.Object3D, top: number, seats: Seats, turned: (seat: CounterSeat) => number, keys: CallKeys) {
  const a = PHONE.at, r = PHONE.ring, { lie, it } = PHONE_OBJ
  PAY_HANDS.arm = STOOL_HANDS.arm = 0
  LAID.who = ''
  if (!a || !r || !a.seat || !lie || !it) {
    if (JOB.at) { JOB.at = null; JOB.head = null; if (it) { it.position.set(0, 0, 0); it.quaternion.identity() } }
    return
  }
  const seat = seats[a.seat], hands = a.seat === 'stool' ? STOOL_HANDS : PAY_HANDS, ready = W.v.set(seat.ready[0], top + seat.ready[1], seat.ready[2])
  if (JOB.at !== a) {
    // (from where their working hand was, at the tablet or at rest)
    JOB.at = a
    // (one come round to stand in from where they'd stand with nothing in hand: what the counter's hands had last was the seated one's)
    if (hands.on && !a.stand) root.worldToLocal(JOB.from.copy(hands.right)); else JOB.from.copy(ready)
    // (stood behind the counter, its top's at their chin: they talk into it where it lies, on its speaker, holding it, not up to their ear through the marble)
    JOB.head = a.stand || !a.busy ? null : headOf(scene, a.who)
  }
  // (item 1954: a call: up off the counter, who it is, the green button, to the ear, said and heard, down, the red button, laid back: their own figure's to do from where it lies
  // (scene/people/crewPhone, staff/bossCell); here, what they're doing with it, where their hands are otherwise, and how far they're turned and leant to it as it lies)
  if (r.by === 'call' && !a.busy && !a.stand && a.who) {
    const d = tillCall(a.t, LAID.span, LAID.does), free = FREE[a.seat]
    LAID.lie = lie; LAID.it = it; LAID.who = a.who
    root.localToWorld(hands.right.copy(JOB.from).lerp(ready, smooth(0, 0.8, a.t)))
    W.at.set(free[0], top + free[1], free[2])
    // (what they'd like, keyed in as it's heard: nothing of it to be had, nothing to key)
    const got = PHONE.got?.id === r.id ? PHONE.got.dishes.length : 0, K = got ? keyedAt(a.t, got, KEYED) : null
    if (K && K.reach > 0) {
      const i = Math.floor(K.at), f = K.at - i
      keys(a.seat, i, i === K.n, 1 - K.down, r.id, KEY_A)
      if (f > 0) KEY_A.lerp((keys(a.seat, i + 1, i + 1 === K.n, 1 - K.down, r.id, KEY_B), KEY_B), f)
      const e = K.reach
      if (a.seat === 'stool') W.at.lerp(KEY_A, e)
      else W.at.multiplyScalar((1 - e) * (1 - e)).addScaledVector(W.mid.set(KEYS_BY[0], top + KEYS_BY[1], KEYS_BY[2]), 2 * e * (1 - e)).addScaledVector(KEY_A, e * e)
      const now = Math.round(K.at)
      if (K.down > 0.8 && (KEYED_LAST.id !== r.id || KEYED_LAST.i !== now)) { KEYED_LAST.id = r.id; KEYED_LAST.i = now; glassSound(lie.getWorldPosition(W.v)) }
    }
    root.localToWorld(hands.left.copy(W.at))
    hands.on = true
    hands.arm = Math.max(d.hand, K?.reach ?? 0)
    root.getWorldQuaternion(W.qr)
    lie.updateWorldMatrix(true, false)
    root.worldToLocal(lie.getWorldPosition(W.p0))
    turnTo(scene, root, seat.mark, hands, turned(a.seat), d.hand * (1 - d.up))
    return
  }
  if (a.busy) { busyHands(root, top, a, a.seat, seat, hands, lie, it, turned); return }
  const n = phoneAt(r.by, a.t, NOW)
  lie.updateWorldMatrix(true, false)
  root.getWorldQuaternion(W.qr)
  lie.getWorldQuaternion(W.ql)
  root.worldToLocal(lie.getWorldPosition(W.p0))
  W.q0.copy(W.qr).invert().multiply(W.ql)
  W.p.copy(W.p0)
  W.q.copy(W.q0)
  const up = JOB.head ? n.up : 0
  if (up > 0) {
    const b = JOB.head!
    b.updateWorldMatrix(true, false)
    b.getWorldQuaternion(W.qb)
    root.worldToLocal(b.localToWorld(W.ear.copy(JOB.ear)))
    W.qe.copy(W.qr).invert().multiply(W.qb)
    W.out.set(1, 0, 0).applyQuaternion(W.qe)
    W.fwd.set(0, 0, 1).applyQuaternion(W.qe)
    W.qe.multiply(EAR_Q)
    const round = ROUND[a.seat]
    W.mid.copy(W.ear).addScaledVector(W.out, round.out).addScaledVector(W.fwd, round.fwd)
    W.mid.y -= round.down
    W.p.copy(W.p0).multiplyScalar((1 - up) * (1 - up)).addScaledVector(W.mid, 2 * up * (1 - up)).addScaledVector(W.ear, up * up)
    W.q.slerp(W.qe, smooth(0.15, 0.95, up))
  }
  // (the hand: to the button, down on it, then back off the glass; or round its foot, then behind it as it comes up)
  if (r.by === 'app') {
    W.at.copy(TAP_AT).addScaledVector(TAP_BACK[a.seat], n.clear)
    W.at.y += TAP_OVER * (1 - n.press) * (1 - n.clear)
  } else W.at.copy(GRIP).lerp(BEHIND, smooth(0.2, 0.75, up))
  if (a.who === 'owner') W.at.y += BOSS_LIFT * (1 - up)
  W.hand.copy(W.at).applyQuaternion(W.q).add(W.p)
  if (n.reach < 1) {
    W.hand.lerpVectors(a.t < phoneEnd(r.by) / 2 ? JOB.from : ready, W.hand, n.reach)
    W.hand.y += Math.sin(Math.PI * n.reach) * 0.02
  }
  root.localToWorld(hands.right.copy(W.hand))
  const free = FREE[a.seat]
  if (a.stand) root.localToWorld(hands.left.copy(STAND_FREE).applyQuaternion(W.q0).add(W.p0))
  else root.localToWorld(hands.left.set(free[0], top + free[1], free[2]))
  hands.on = true
  hands.arm = n.reach
  // (the phone in it)
  if (n.held) {
    lie.worldToLocal(root.localToWorld(it.position.copy(W.p)))
    it.quaternion.copy(W.ql).invert().multiply(W.qr).multiply(W.q)
  } else { it.position.set(0, 0, 0); it.quaternion.identity() }
  // (turned and leant to it as it lies, sat back with it at the ear, a nod or two as they listen)
  if (a.stand) { hands.turn = turned(a.seat); hands.lean = 0 } else turnTo(scene, root, seat.mark, hands, turned(a.seat), n.reach * (1 - up))
}
/** turned (from `base`) and leant to it as it lies (W.p0, the till's frame; W.qr its turn), as far as they're `engaged` with it there */
function turnTo(scene: THREE.Object3D, root: THREE.Object3D, mark: string, hands: typeof PAY_HANDS, base: number, engaged: number) {
  hands.turn = base
  hands.lean = 0
  let m = MARKS.get(mark)
  if (!m?.parent) { m = scene.getObjectByName(mark); if (m) MARKS.set(mark, m) }
  if (!m) return
  root.worldToLocal(m.getWorldPosition(W.seat))
  W.qb.copy(W.qr).invert().multiply(m.getWorldQuaternion(W.qe))
  W.face.set(0, 0, -1).applyQuaternion(W.qb)
  const x = W.p0.x - W.seat.x, z = W.p0.z - W.seat.z
  hands.turn = base + (Math.atan2(W.face.z * x - W.face.x * z, W.face.x * x + W.face.z * z) - base) * TURN_TO * engaged
  hands.lean = (LEAN[0] + LEAN[1] * smooth(LEAN_NEAR, LEAN_FAR, Math.hypot(x, z))) * engaged
}

/**
 * (item 1545) A call taken up in the middle of a payment (till/phoneState's busy one, game/guests/busyCall's clock): their left hand, free of the payment,
 * out to it as it lies, up with it round the cheek to between the ear and the shoulder, let go of there and back to the payment (the register's hand
 * this frame), the phone wedged there as they go on, moving with them; once the payment's done the hand up to it again, to the ear with it, and
 * it put down again as a call is. Their working hand and their turn the payment's while it's on; after it, by them at rest, a nod as they listen
 */
function busyHands(root: THREE.Object3D, top: number, a: AtPhone, at: CounterSeat, seat: Seats[CounterSeat], hands: typeof PAY_HANDS, lie: THREE.Object3D,
  it: THREE.Object3D, turned: (seat: CounterSeat) => number) {
  const n = busyAt(a.t, BUSY_NOW)
  lie.updateWorldMatrix(true, false)
  root.getWorldQuaternion(W.qr)
  lie.getWorldQuaternion(W.ql)
  root.worldToLocal(lie.getWorldPosition(W.p0))
  W.q0.copy(W.qr).invert().multiply(W.ql)
  W.p.copy(W.p0)
  W.q.copy(W.q0)
  const b = JOB.head
  if (b && n.up > 0) {
    // (wedged at the shoulder, or at the ear in the hand after it: the head's frame, the left side)
    b.updateWorldMatrix(true, false)
    b.getWorldQuaternion(W.qb)
    W.at.set(-WEDGE_OFF.x, WEDGE_OFF.y, WEDGE_OFF.z).multiplyScalar(1 - n.ear).add(JOB.earL)
    root.worldToLocal(b.localToWorld(W.ear.copy(W.at)))
    W.qe.copy(W.qr).invert().multiply(W.qb)
    W.out.set(-1, 0, 0).applyQuaternion(W.qe)
    W.fwd.set(0, 0, 1).applyQuaternion(W.qe)
    W.qe.multiply(W.qw.copy(WEDGE_QL).slerp(EAR_QL, n.ear))
    const round = ROUND[at]
    W.mid.copy(W.ear).addScaledVector(W.out, round.out).addScaledVector(W.fwd, round.fwd)
    W.mid.y -= round.down
    W.p.copy(W.p0).multiplyScalar((1 - n.up) * (1 - n.up)).addScaledVector(W.mid, 2 * n.up * (1 - n.up)).addScaledVector(W.ear, n.up * n.up)
    W.q.slerp(W.qe, smooth(0.15, 0.95, n.up))
  }
  // (the left hand: where the payment has it (the register's, this frame) or by them at rest; out to the phone, round its foot as it's taken up,
  // behind it once it's up, and back)
  const paying = TILL_STATE.k >= 0 && PAYING.seat === at
  if (hands.on) root.worldToLocal(W.seat.copy(hands.left))
  else W.seat.set(seat.other[0], top + seat.other[1], seat.other[2])
  W.at.copy(GRIP).lerp(BEHIND, smooth(0.2, 0.75, n.up))
  if (a.who === 'owner') W.at.y += BOSS_LIFT * (1 - n.up)
  W.hand.copy(W.at).applyQuaternion(W.q).add(W.p)
  if (n.hand < 1) {
    W.hand.lerpVectors(W.seat, W.hand, n.hand)
    W.hand.y += Math.sin(Math.PI * n.hand) * 0.02
  }
  if (!hands.on) root.localToWorld(hands.right.set(seat.ready[0], top + seat.ready[1], seat.ready[2]))
  root.localToWorld(hands.left.copy(W.hand))
  hands.on = true
  hands.arm = n.hand
  if (!paying) {
    hands.turn = turned(at)
    hands.lean = 0
    const h = a.t - BUSY_TAKEN_AT
    if (h > 0 && h < BUSY.hear) hands.lean += NOD * Math.max(0, Math.sin((h / BUSY.hear) * Math.PI * 4 - 0.6))
  }
  // (the phone in the hand, or wedged; else as it lies)
  if (n.held || n.wedged) {
    lie.worldToLocal(root.localToWorld(it.position.copy(W.p)))
    it.quaternion.copy(W.ql).invert().multiply(W.qr).multiply(W.q)
  } else { it.position.set(0, 0, 0); it.quaternion.identity() }
}
