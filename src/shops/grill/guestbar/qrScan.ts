/**
 * (item 1957, the owner's 「並在下方增加QRCode，做為點餐用」) A customer sat at their place with their phone out: held to the card at the foot of the window before them till it beeps, what they'd
 * like tapped and sent (the slip's printed in the kitchen then, nobody called over); and, done, what they've had paid on it where they sit. Whose is out and where it is as it goes, worked
 * out from the bar's clock alone, so the hand (scene/people/FolkFigure's `dash`) and the phone (guestbar/qrPhones) are never apart. Item 1966: most still at it as their food's set
 * before them put it in the drawer at their place (game/guests/seatDrawer), straight out of the hand it's in, and have it out of that again to pay, or as they get up.
 */
import * as THREE from 'three'
import { hasPhoneOut, newQrBeat, QR_BEATS, QR_S, QR_USE, qrBeat, type QrAct, type QrBeat } from '@/game/guests/qrOrder'
import { newDrawerBeat, PHONE_IN_S, PHONE_OUT_S, phoneIn, phoneOut, PHONES_AWAY, type DrawerBeat } from '@/game/guests/seatDrawer'
import { keep } from '@/game/system/hotKeep'
import type { DashHand } from '@/scene/people/FolkFigure'
import { PHONE_IN_HAND } from '@/scene/people/phoneHold'
import { DASHING } from '@/shops/grill/bar'
import { approveSound, scanSound } from '@/shops/grill/till/tillSounds'
import type { Shown } from './seats'
import { holdTray, intoTray, inTray, SEAT_TRAYS, type PlaceAt } from './seatTrays'
import { phoneLeft } from './lostPhones'

/** a customer's place as the bar has it (its frame): their place's middle, the way along the bar (their left) and over it (to the kitchen), its top; where its card is from that middle
 * (along, up, over: roasting/lipPlan's cardAt); which place it is */
export type QrSeat = PlaceAt & { card: readonly [number, number, number]; n: number }
/** `from`, `into`: out of the drawer at their place to begin with, into it at the end (else their pocket); `hand`, where it was in their own hand as it began, had out already (item 1961: most
 * at it as they wait; the bar's frame) */
type Act = { id: number; what: QrAct; t0: number; seat: QrSeat; read: boolean; sent: boolean; beat: QrBeat; from: boolean; into: boolean; drawer: DrawerBeat; hand: { at: THREE.Vector3; q: THREE.Quaternion } | null }
/** those out now, by whose; how many of each there've been; `order`, `pay`: what the card's used for (QR_USE), each put off by hand to measure a night without it (tests/e2e/_night1965.mjs,
 * outside git) */
export const QR = keep(import.meta.hot, 'QR', { ...QR_USE, acts: new Map<number, Act>(), done: { order: 0, pay: 0, bill: 0, stow: 0, take: 0 } })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __qr: QR })
/** as many as are drawn at once (QrPhones): one more's taken out as another's put away */
export const QR_MOST = 4

/** where the phone's middle is, from their place's middle (along the bar, up from its top, over it): in their pocket (down by their right side, under the bar's edge); before their eyes;
 * how far off the card it's held, how far over that's middle, leant back so far that its lenses look down at it; how far it's leant back as it's looked at */
const POCKET = [-0.13, -0.09, -0.47] as const, EYES = [-0.045, 0.165, -0.335] as const, OFF = 0.125, OVER = 0.045, AIM = 0.35, LEAN = 0.5
/** a mitten's middle on it: under its foot and behind it, so that it stands up out of the hand */
const GRIP = [-0.004, -0.076, 0.02] as const
/** (item 1966) lying in the drawer (across it, up off its felt or off the menu there, back from its front), its glass up, its head to the kitchen; half as long as it is; and a hand's middle on
 * it there, at its foot */
const IN_DRAWER = [0.012, 0.0125, 0.1015] as const, HALF = 0.0845, FOOT = [0, -0.0925, -0.012] as const
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), SIZE = new THREE.Vector3(), M = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** (item 1966) from where it was in their hand to before their eyes as it's put away, and their right hand onto it out of the left's (s) */
const PASS_S = 0.55, TAKE_S = 0.24
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how far an act is: which part of it (up out of the drawer, the act itself, into the drawer), so far into that (s) and into the act (0 .. 1); all of it done, over */
const AT = { stage: 'act' as 'up' | 'act' | 'in', t: 0, k: 0, over: false }
function actAt(a: Act, now: number) {
  const B = QR_BEATS[a.what], S = QR_S[a.what], k1 = a.into ? B.away : 1, k0 = a.hand && a.into ? k1 : a.hand || a.from ? B.up : 0, before = a.from ? PHONE_OUT_S : 0, main = (k1 - k0) * S, t = Math.max(0, now - a.t0)
  AT.stage = t < before ? 'up' : t < before + main || !a.into ? 'act' : 'in'
  AT.t = AT.stage === 'in' ? t - before - main : t
  AT.k = AT.stage === 'up' ? k0 : AT.stage === 'in' ? k1 : Math.min(1, k0 + (t - before) / S)
  AT.over = t >= before + main + (a.into ? PHONE_IN_S : 0)
  return AT
}
/** (item 1966) a phone lying in the drawer at `seat`, as that stands now: its frame, the bar's */
export function phoneInTray(st: PlaceAt, seat: number, m: THREE.Matrix4) {
  inTray(st, seat, IN_DRAWER, P)
  return m.compose(P, Q.setFromAxisAngle(Y, Math.atan2(st.lay.x, st.lay.z)).multiply(T.setFromAxisAngle(X, Math.PI / 2)), S)
}
/** its frame (the bar's: up it, its face to -z) as it is `now`, into `m`; how big it's drawn as it comes out of their pocket */
export function qrPhoneAt(a: Act, now: number, m: THREE.Matrix4) {
  const at = actAt(a, now), b = qrBeat(a.what, at.k, a.beat)
  phoneOnWay(a, b, m)
  // (item 1966: come from where it was in their own hand)
  if (a.hand && at.t < PASS_S) { const e = ease(at.t / PASS_S); m.decompose(P, Q, SIZE); m.compose(P.lerp(a.hand.at, 1 - e), Q.slerp(a.hand.q, 1 - e), S) }
  return b
}
/** (its way through each part of it, AT) */
function phoneOnWay(a: Act, b: QrBeat, m: THREE.Matrix4) {
  const at = AT, c = a.seat.card
  if (at.stage !== 'act') {
    // (item 1966: between their eyes and the drawer)
    const d = at.stage === 'up' ? phoneOut(at.t, a.drawer) : phoneIn(at.t, a.drawer)
    if (d.way >= 1) phoneInTray(a.seat, a.seat.n, m)
    else {
      const tip = intoTray(a.seat, a.seat.n, HALF, IN_DRAWER, [EYES[0], EYES[1], EYES[2], 0], d.way, P), flat = Math.min(1, d.way * 1.9)
      m.compose(P, Q.setFromAxisAngle(Y, Math.atan2(a.seat.lay.x, a.seat.lay.z)).multiply(T.setFromAxisAngle(X, mix(LEAN, Math.PI / 2 + tip, flat * flat * (3 - 2 * flat)))), S)
    }
    if (at.stage === 'up') b.page = 'off'
    return
  }
  // (up out of the pocket clear of the bar's edge first, then in over it)
  const rise = Math.min(1, b.up * 1.35), over = Math.max(0, b.up * 1.35 - 0.35)
  const w = (i: 0 | 1 | 2) => mix(mix(POCKET[i], EYES[i], i === 2 ? over : rise), i === 2 ? c[2] - OFF : i === 1 ? c[1] + OVER : c[0], b.over)
  P.copy(a.seat.mid).addScaledVector(a.seat.along, w(0)).addScaledVector(a.seat.lay, w(2) + 0.006 * b.tap).setY(a.seat.top + w(1) - 0.004 * b.tap)
  Q.setFromAxisAngle(Y, Math.atan2(a.seat.lay.x, a.seat.lay.z)).multiply(T.setFromAxisAngle(X, mix(mix(1.2, LEAN, b.up), AIM, b.over) - 0.06 * b.tap))
  m.compose(P, Q, S)
}

/** one takes theirs out (their figure free of all else: GuestBar3D sees to that), or, `held` the part of their figure it's in already, goes on with it out of that hand (item 1966: puts it away,
 * out of that only). False, as many as are drawn are out */
export function qrBegin(id: number, what: QrAct, seat: QrSeat, now: number, held?: THREE.Object3D) {
  if (QR.acts.has(id)) return true
  if (QR.acts.size >= QR_MOST) return false
  const from = SEAT_TRAYS.phones.get(seat.n) === id
  let hand: Act['hand'] = null
  if (what === 'stow' && (!held || SEAT_TRAYS.phones.has(seat.n))) return false
  if (held && !from) {
    held.updateWorldMatrix(true, false); seat.frame.updateWorldMatrix(true, false)
    hand = { at: new THREE.Vector3(), q: new THREE.Quaternion() }
    M.copy(seat.frame.matrixWorld).invert().multiply(held.matrixWorld).multiply(PHONE_IN_HAND).decompose(hand.at, hand.q, SIZE)
    // (nothing's eaten, drunk or poured till it's in: a hand at something, as at the soy; theirs gone from their own hand as it's here)
    PHONES_AWAY.add(id)
    if (what === 'stow') DASHING.add(id)
  }
  QR.acts.set(id, { id, what, t0: now, seat, read: false, sent: false, beat: newQrBeat(), from, into: what === 'stow', drawer: newDrawerBeat(), hand })
  return true
}
const HEARD = new THREE.Vector3()
const heard = (a: Act) => a.seat.frame.localToWorld(HEARD.copy(a.seat.mid).addScaledVector(a.seat.along, a.seat.card[0]).addScaledVector(a.seat.lay, a.seat.card[2]).setY(a.seat.top + a.seat.card[1]))
/** over, or up off their stool in the middle of it: their hands free again; one that never got into the drawer theirs to have out again */
function letGo(a: Act) {
  QR.acts.delete(a.id)
  if (a.what === 'stow') DASHING.delete(a.id)
  if (a.hand && SEAT_TRAYS.phones.get(a.seat.n) !== a.id) PHONES_AWAY.delete(a.id)
}
/** one whose phone's out, this frame: `sent` the moment their order's off, or what they owe's in; `over` once it's away again; else null (nothing out: `over`) */
export function qrTurn(id: number, now: number): 'sent' | 'over' | null {
  const a = QR.acts.get(id)
  if (!a) return 'over'
  const at = actAt(a, now), k = at.k, B = QR_BEATS[a.what], n = a.seat.n
  // (item 1966: the drawer at their place out for it, and home again; the phone out of it, in it)
  if (at.stage === 'up') { const d = phoneOut(now - a.t0, a.drawer); if (d.out > 0) holdTray(n, d.out); if (d.way < 1) { SEAT_TRAYS.phones.delete(n); PHONES_AWAY.delete(id) } }
  if (at.stage === 'in') { const d = phoneIn(at.t, a.drawer); if (d.out > 0) holdTray(n, d.out); if (d.way >= 1) { SEAT_TRAYS.phones.set(n, id); PHONES_AWAY.add(id) } }
  if (!a.read && k >= B.read && a.what !== 'take') { a.read = true; if (a.what !== 'pay') scanSound(heard(a)) }
  if (!a.sent && k >= B.sent) { a.sent = true; QR.done[a.what]++; if (a.what === 'pay' || a.what === 'bill') approveSound(heard(a)); return 'sent' }
  if (!at.over) return null
  if (a.what === 'stow') QR.done.stow++
  letGo(a)
  return 'over'
}
/** once a frame, before the customers are gone over: those up off their stool or gone with theirs out still, let go of */
export function qrSweep(shown: readonly Shown[], now: number) {
  for (const a of QR.acts.values()) {
    const s = shown.find((x) => x.id === a.id)
    if (!s || s.phase !== 'sit' || now < a.t0) letGo(a)
  }
  // (item 1966: up to go, their phone in the drawer yet: left behind (guestbar/lostPhones))
  for (const [seat, id] of SEAT_TRAYS.phones) {
    const s = shown.find((x) => x.id === id)
    if (s && s.phase !== 'leave') continue
    PHONES_AWAY.delete(id)
    phoneLeft(id, seat)
  }
}
/** (item 1966) both hands of it, the drawer's part: the phone's in the right, the left on the drawer's pull, off the bar's edge (EDGE, along from the place's middle either way) and back to it */
const EDGE = [0.14, 0.02, -0.33] as const, L = new THREE.Vector3()
const atEdge = (s: QrSeat, sd: number, v: THREE.Vector3) => v.copy(s.mid).addScaledVector(s.along, sd * EDGE[0]).addScaledVector(s.lay, EDGE[2]).setY(s.top + EDGE[1])
const BOTH = { at: new THREE.Vector3(), bow: 0, face: 0 }, TWO: DashHand = { out: 0, held: false, tip: 0, at: new THREE.Vector3(), look: new THREE.Vector3(), both: BOTH }
function drawerHands(a: Act): DashHand {
  const s = a.seat, d = a.drawer, f = s.frame
  inTray(s, s.n, null, P).addScaledVector(s.lay, -0.012)
  // (the left: from the bar's edge over to the pull, and back)
  atEdge(s, 1, L).lerp(P, d.left)
  f.localToWorld(BOTH.at.copy(L))
  if (d.right === 'pull') f.localToWorld(TWO.at.copy(P))
  else {
    // (on the phone: behind it as it's before their eyes, at its foot in the drawer)
    const k = Math.min(1, d.way * 1.6)
    f.localToWorld(TWO.at.set(mix(GRIP[0], FOOT[0], k), mix(GRIP[1], FOOT[1], k), mix(GRIP[2], FOOT[2], k)).applyMatrix4(M))
    // (come to it from the pull)
    if (AT.stage === 'up' && AT.t < 1) { f.localToWorld(P); TWO.at.lerp(P, 1 - (AT.t - 0.8) / 0.2) }
    if (d.back > 0) TWO.at.lerp(f.localToWorld(atEdge(s, -1, L)), d.back)
  }
  f.localToWorld(TWO.look.setFromMatrixPosition(M))
  // (item 1966: put away out of the left hand, the right's onto it first)
  TWO.out = d.on * (a.hand ? ease(AT.t / TAKE_S) : 1)
  TWO.back = AT.t < 1.55 ? 1 : 0
  TWO.held = TWO.out > 0.95 && d.back < 0.05 && (d.right === 'phone' || d.out > 0.02)
  return TWO
}
/** their hand's part of it for their figure this frame: null, theirs isn't out */
export function qrHand(id: number, now: number, out: DashHand): DashHand | null {
  const a = QR.acts.get(id)
  if (!a || !hasPhoneOut(id)) return null
  const b = qrPhoneAt(a, now, M)
  if (AT.stage !== 'act') return drawerHands(a)
  a.seat.frame.localToWorld(out.at.set(GRIP[0], GRIP[1], GRIP[2]).applyMatrix4(M))
  // (their eyes on it; on the card while it's held to that)
  a.seat.frame.localToWorld(b.over > 0.5 ? out.look.copy(a.seat.mid).addScaledVector(a.seat.along, a.seat.card[0]).addScaledVector(a.seat.lay, a.seat.card[2]).setY(a.seat.top + a.seat.card[1]) : out.look.setFromMatrixPosition(M))
  out.out = Math.min(1, b.up * 1.6) * (a.hand ? ease(AT.t / TAKE_S) : 1)
  out.held = b.up > 0.05
  out.tip = out.back = 0
  return out
}
