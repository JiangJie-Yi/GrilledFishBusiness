/**
 * (item 1957, the owner's 「並在下方增加QRCode，做為點餐用」) A customer sat at their place with their phone out: held to the card at the foot of the window before them till it beeps, what they'd
 * like tapped and sent (the slip's printed in the kitchen then, nobody called over); and, done, what they've had paid on it where they sit. Whose is out and where it is as it goes, worked
 * out from the bar's clock alone, so the hand (scene/people/FolkFigure's `dash`) and the phone (guestbar/qrPhones) are never apart.
 */
import * as THREE from 'three'
import { hasPhoneOut, newQrBeat, QR_BEATS, QR_S, qrBeat, type QrAct, type QrBeat } from '@/game/guests/qrOrder'
import { keep } from '@/game/system/hotKeep'
import type { DashHand } from '@/scene/people/FolkFigure'
import { approveSound, scanSound } from '@/shops/grill/till/tillSounds'
import type { Shown } from './seats'

/** a customer's place as the bar has it (its frame): their place's middle, the way along the bar (their left) and over it (to the kitchen), its top; where its card is from that middle
 * (along, up, over: roasting/lipPlan's cardAt) */
export type QrSeat = { frame: THREE.Object3D; mid: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3; top: number; card: readonly [number, number, number] }
type Act = { id: number; what: QrAct; t0: number; seat: QrSeat; read: boolean; sent: boolean; beat: QrBeat }
/** those out now, by whose; how many of each there've been; `on`, `cards` (item 1965: those who'd have paid by card, paysByPhone): put off by hand to measure a night without them
 * (tests/e2e/_night1965.mjs, outside git) */
export const QR = keep(import.meta.hot, 'QR', { on: true, cards: true, acts: new Map<number, Act>(), done: { order: 0, pay: 0, bill: 0 } })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __qr: QR })
/** as many as are drawn at once (QrPhones): one more's taken out as another's put away */
export const QR_MOST = 4

/** where the phone's middle is, from their place's middle (along the bar, up from its top, over it): in their pocket (down by their right side, under the bar's edge); before their eyes;
 * and how far off the card it's held, how far it's leant back as it's looked at */
const POCKET = [-0.13, -0.09, -0.47] as const, EYES = [-0.045, 0.165, -0.335] as const, OFF = 0.125, LEAN = 0.5
/** a mitten's middle on it: under its foot and behind it, so that it stands up out of the hand */
const GRIP = [-0.004, -0.062, 0.02] as const
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** its frame (the bar's: up it, its face to -z) as it is `now`, into `m`; how big it's drawn as it comes out of their pocket */
export function qrPhoneAt(a: Act, now: number, m: THREE.Matrix4) {
  const b = qrBeat(a.what, Math.min(1, Math.max(0, (now - a.t0) / QR_S[a.what])), a.beat), c = a.seat.card
  // (up out of the pocket clear of the bar's edge first, then in over it)
  const rise = Math.min(1, b.up * 1.35), over = Math.max(0, b.up * 1.35 - 0.35)
  const w = (i: 0 | 1 | 2) => mix(mix(POCKET[i], EYES[i], i === 2 ? over : rise), i === 2 ? c[2] - OFF : i === 1 ? c[1] + 0.012 : c[0], b.over)
  P.copy(a.seat.mid).addScaledVector(a.seat.along, w(0)).addScaledVector(a.seat.lay, w(2) + 0.006 * b.tap).setY(a.seat.top + w(1) - 0.004 * b.tap)
  Q.setFromAxisAngle(Y, Math.atan2(a.seat.lay.x, a.seat.lay.z)).multiply(T.setFromAxisAngle(X, mix(mix(1.2, LEAN, b.up), 0.12, b.over) - 0.06 * b.tap))
  m.compose(P, Q, S)
  return b
}

/** one takes theirs out (their figure free of all else: GuestBar3D sees to that); false, as many as are drawn are out */
export function qrBegin(id: number, what: QrAct, seat: QrSeat, now: number) {
  if (QR.acts.has(id)) return true
  if (QR.acts.size >= QR_MOST) return false
  QR.acts.set(id, { id, what, t0: now, seat, read: false, sent: false, beat: newQrBeat() })
  return true
}
const HEARD = new THREE.Vector3()
const heard = (a: Act) => a.seat.frame.localToWorld(HEARD.copy(a.seat.mid).addScaledVector(a.seat.along, a.seat.card[0]).addScaledVector(a.seat.lay, a.seat.card[2]).setY(a.seat.top + a.seat.card[1]))
/** one whose phone's out, this frame: `sent` the moment their order's off, or what they owe's in; `over` once it's away again; else null (nothing out: `over`) */
export function qrTurn(id: number, now: number): 'sent' | 'over' | null {
  const a = QR.acts.get(id)
  if (!a) return 'over'
  const k = (now - a.t0) / QR_S[a.what], B = QR_BEATS[a.what]
  if (!a.read && k >= B.read) { a.read = true; scanSound(heard(a)) }
  if (!a.sent && k >= B.sent) { a.sent = true; QR.done[a.what]++; if (a.what !== 'order') approveSound(heard(a)); return 'sent' }
  if (k < 1) return null
  QR.acts.delete(id)
  return 'over'
}
/** once a frame, before the customers are gone over: those up off their stool or gone with theirs out still, let go of */
export function qrSweep(shown: readonly Shown[], now: number) {
  for (const a of QR.acts.values()) {
    const s = shown.find((x) => x.id === a.id)
    if (!s || s.phase !== 'sit' || now < a.t0) QR.acts.delete(a.id)
  }
}
/** their hand's part of it for their figure this frame: null, theirs isn't out */
export function qrHand(id: number, now: number, out: DashHand): DashHand | null {
  const a = QR.acts.get(id)
  if (!a || !hasPhoneOut(id)) return null
  const b = qrPhoneAt(a, now, M)
  a.seat.frame.localToWorld(out.at.set(GRIP[0], GRIP[1], GRIP[2]).applyMatrix4(M))
  // (their eyes on it; on the card while it's held to that)
  a.seat.frame.localToWorld(b.over > 0.5 ? out.look.copy(a.seat.mid).addScaledVector(a.seat.along, a.seat.card[0]).addScaledVector(a.seat.lay, a.seat.card[2]).setY(a.seat.top + a.seat.card[1]) : out.look.setFromMatrixPosition(M))
  out.out = Math.min(1, b.up * 1.6)
  out.held = b.up > 0.05
  out.tip = 0
  return out
}
