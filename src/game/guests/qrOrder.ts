// The card to order by at the foot of each place's window (item 1957, the owner's 「並在下方增加QRCode，做為點餐用」): who takes their phone out for it instead of calling their order to the
// staff, and, done, pays by it too, sat where they are, instead of queueing at the till (掃碼點餐、線上結帳: what a card like it is for); and the beats of both: the phone up out of their
// pocket, held to the card till it's read it, back before them, what they'd like tapped, sent. Pure (BDD `qr-order`): guestbar/qrScan has where the phone and the hand on it are.
import { isChild, kindOf, type GuestKind } from '@/data/guests'
import { unit2 } from '@/game/staff/commute'

/** how many of a kind order by their phone: the young nearly all, the old hardly any (they call it out, as ever), the rest about half. Over an evening, one customer in two */
const SHARE: Partial<Record<GuestKind, number>> = {
  collegeStudent: 0.9, gyaru: 0.9, schoolgirl: 0.85, schoolboy: 0.85, maidCoser: 0.85, officeLady: 0.8, cabinCrew: 0.8, foreignTourist: 0.8, bandman: 0.75, nurse: 0.75,
  delinquent: 0.7, florist: 0.7, salaryman: 0.65, housewife: 0.6, ballPlayer: 0.6, bosozoku: 0.5, civilServant: 0.5, fireCorps: 0.5, policeOfficer: 0.4, shrineMaiden: 0.4,
  offShiftChef: 0.4, yukataLady: 0.35, constructionWorker: 0.35, wrestler: 0.35, postman: 0.35, taxiDriver: 0.3, marketWorker: 0.3, uncle: 0.25, monk: 0.15, ama: 0.1, grandpa: 0.08, grandma: 0.05,
  kid: 0, kidGirl: 0,
}
/** whether customer `id`, sat in, orders and pays by the card at their place: always the same way, the same one; a child whoever they're with (`mate`), who sees to theirs */
export function byPhone(id: number, mate?: number): boolean {
  if (isChild(id)) return mate !== undefined && !isChild(mate) && byPhone(mate)
  return unit2(id, 1957) < (SHARE[kindOf(id).kind] ?? 0.5)
}
/** (a child's got none of their own out: it's on the grown-up's) */
export const hasPhoneOut = (id: number) => !isChild(id)

export type QrAct = 'order' | 'pay'
/**
 * How long each takes (the bar's clock, s) and its beats, as shares of it: the hand down for the phone and it up before their eyes (`up`), out to the card (`over`), read (`read`: the
 * beep), back (`back`), a tap or two on what they'd like (`taps`), sent (`sent`: the slip's printed in the kitchen; paid: the money's in), looked at a moment, put away from `away` on.
 * To pay there's nothing to read: what they've had is on it already
 */
export const QR_S: Readonly<Record<QrAct, number>> = { order: 4.4, pay: 3 }
type Beats = { up: number; over: readonly [number, number]; read: number; back: readonly [number, number]; taps: readonly number[]; sent: number; away: number }
export const QR_BEATS: Readonly<Record<QrAct, Beats>> = {
  order: { up: 0.15, over: [0.16, 0.28], read: 0.4, back: [0.44, 0.55], taps: [0.61, 0.69, 0.79], sent: 0.8, away: 0.88 },
  pay: { up: 0.2, over: [1, 1], read: 1, back: [1, 1], taps: [0.36, 0.52], sent: 0.54, away: 0.8 },
}
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** what's on its screen: the camera, the card found, the menu (what they've had), done */
export type QrPage = 'camera' | 'found' | 'menu' | 'done'
/** where it is: up from their pocket (`up`, 0 .. 1 before their eyes), over to the card (`over`, 0 .. 1 before it), its thumb's tap (`tap`, 0 .. 1 down) */
export type QrBeat = { up: number; over: number; tap: number; page: QrPage }
export const newQrBeat = (): QrBeat => ({ up: 0, over: 0, tap: 0, page: 'menu' })
/** a tap: down and up again in this much of it all */
const TAP = 0.05
export function qrBeat(what: QrAct, k: number, o: QrBeat): QrBeat {
  const B = QR_BEATS[what]
  o.up = ss(k, 0, B.up) * (1 - ss(k, B.away, 1))
  o.over = what === 'pay' ? 0 : ss(k, B.over[0], B.over[1]) * (1 - ss(k, B.back[0], B.back[1]))
  o.tap = 0
  for (const at of B.taps) if (k > at - TAP / 2 && k < at + TAP / 2) o.tap = 1 - Math.abs((k - at) / (TAP / 2))
  o.page = k >= B.sent ? 'done' : what === 'pay' || k >= B.back[0] + 0.04 ? 'menu' : k >= B.read ? 'found' : 'camera'
  return o
}
