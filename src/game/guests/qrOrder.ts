// The card to order by at the foot of each place's window (item 1957, the owner's 「並在下方增加QRCode，做為點餐用」): who takes their phone out for it instead of calling their order to the
// staff, and, done, pays by it too, sat where they are, instead of queueing at the till (掃碼點餐、線上結帳: what a card like it is for); and the beats of both: the phone up out of their
// pocket, held to the card till it's read it, back before them, what they'd like tapped, sent. Pure (BDD `qr-order`): guestbar/qrScan has where the phone and the hand on it are.
import { isChild, kindOf, type GuestKind } from '@/data/guests'
import { paysByCard } from '@/game/money/till'
import { unit2 } from '@/game/staff/commute'

/**
 * What the card's used for, each to be put off by itself: ordering by it (the owner's own word for it: 「做為點餐用」), and paying by it at the place (ours: with it off everyone goes up to the
 * till as before, and whoever's on the floor is called to it for them; item 1965's night has what that costs)
 */
export const QR_USE = { order: true, pay: true }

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
/** (item 1965) and who pays by it sat at their place: all who order by it, and of those who called theirs out most who'd have had their card out at the till anyway, the card at their place
 * held up to for it. Two in three over an evening, the rest still at the till: with no cashier in, a server stood in there (her walk to it, the chair, each one up from their place and paying)
 * four of every ten minutes of the busiest hours, what was done off the fire waiting for her */
const CARD_SHARE = 0.8
/** and with nobody sat at the till at all (`manned` false: no cashier in, no manager), most of those with only cash on them as well, but for those who'd hardly touch a phone (KNOWS_HOW, their
 * SHARE): the old ones go up to it as ever, and call for someone. Whoever's called over is a quarter of an hour of the game's getting there, onto the chair, waiting for the next one up and
 * back, for a payment of six minutes; thirteen of them in a night were four hours of the floor's */
const UNMANNED_SHARE = 0.8, KNOWS_HOW = 0.2
export function paysByPhone(id: number, mate?: number, manned = true): boolean {
  if (isChild(id)) return mate !== undefined && !isChild(mate) && paysByPhone(mate, undefined, manned)
  return byPhone(id) || (paysByCard(id) && unit2(id, 1965) < CARD_SHARE) || (!manned && (SHARE[kindOf(id).kind] ?? 0.5) >= KNOWS_HOW && unit2(id, 1966) < UNMANNED_SHARE)
}
/** whether customer `id` orders by the card at their place, and whether they pay by it there, `use` the two switches (QR_USE), each its own: ordering off, everyone calls it out (or over a
 * menu) and those who'd pay sat still do; paying off, those who order by it still do, and everybody's up to the till as before */
export const ordersHere = (use: { order: boolean }, id: number, mate?: number) => use.order && byPhone(id, mate)
export const paysSat = (use: { pay: boolean }, id: number, mate?: number, manned = true) => use.pay && paysByPhone(id, mate, manned)
/**
 * (item 1965) One who'd had all they ordered while they were off their stool (at the toilet, the fridge, on a call by the wall): whether they sit at it again before they go, their bill to pay
 * on their phone there (`owes`, `pays`), or that phone in the drawer at their place yet (`phone`). Not one off in a huff (`content` false). All of them went straight up to the till: over a
 * night 13 of 36 where six pay at it, somebody called over from the floor for each, twenty of the game's minutes a time
 */
export const sitsAgain = (s: { content: boolean; owes: boolean; pays: boolean; phone: boolean }) => s.content && ((s.owes && s.pays) || s.phone)
/** (a child's got none of their own out: it's on the grown-up's) */
export const hasPhoneOut = (id: number) => !isChild(id)

/** (item 1965: `bill`, paying of one who called their order out: the card read first, for what they've had; item 1966: `stow`, theirs into the drawer at their place as their food comes; `take`, out of
 * it as they get up to go) */
export type QrAct = 'order' | 'pay' | 'bill' | 'stow' | 'take'
/**
 * How long each takes (the bar's clock, s) and its beats, as shares of it: the hand down for the phone and it up before their eyes (`up`), out to the card (`over`), read (`read`: the
 * beep), back (`back`), a tap or two on what they'd like (`taps`), sent (`sent`: the slip's printed in the kitchen; paid: the money's in), looked at a moment, put away from `away` on.
 * To pay there's nothing to read: what they've had is on it already. Put in the drawer it's in their hand to begin with, and all of it's the drawer's (seatDrawer's phoneIn)
 */
export const QR_S: Readonly<Record<QrAct, number>> = { order: 4.4, pay: 3, bill: 4, stow: 0, take: 1.3 }
type Beats = { up: number; over: readonly [number, number]; read: number; back: readonly [number, number]; taps: readonly number[]; sent: number; away: number }
export const QR_BEATS: Readonly<Record<QrAct, Beats>> = {
  order: { up: 0.15, over: [0.16, 0.28], read: 0.4, back: [0.44, 0.55], taps: [0.61, 0.69, 0.79], sent: 0.8, away: 0.88 },
  pay: { up: 0.2, over: [1, 1], read: 1, back: [1, 1], taps: [0.36, 0.52], sent: 0.54, away: 0.8 },
  bill: { up: 0.165, over: [0.175, 0.31], read: 0.44, back: [0.485, 0.605], taps: [0.67, 0.77], sent: 0.78, away: 0.87 },
  stow: { up: 0.5, over: [1, 1], read: 1, back: [1, 1], taps: [], sent: 1, away: 0.5 },
  take: { up: 0.2, over: [1, 1], read: 1, back: [1, 1], taps: [], sent: 1, away: 0.55 },
}
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** what's on its screen: the camera, the card found, the menu (what they've had), done; nothing, put away */
export type QrPage = 'camera' | 'found' | 'menu' | 'done' | 'off'
/** where it is: up from their pocket (`up`, 0 .. 1 before their eyes), over to the card (`over`, 0 .. 1 before it), its thumb's tap (`tap`, 0 .. 1 down) */
export type QrBeat = { up: number; over: number; tap: number; page: QrPage }
export const newQrBeat = (): QrBeat => ({ up: 0, over: 0, tap: 0, page: 'menu' })
/** a tap: down and up again in this much of it all */
const TAP = 0.05
export function qrBeat(what: QrAct, k: number, o: QrBeat): QrBeat {
  const B = QR_BEATS[what]
  o.up = ss(k, 0, B.up) * (1 - ss(k, B.away, 1))
  o.over = what === 'pay' || what === 'stow' || what === 'take' ? 0 : ss(k, B.over[0], B.over[1]) * (1 - ss(k, B.back[0], B.back[1]))
  o.tap = 0
  for (const at of B.taps) if (k > at - TAP / 2 && k < at + TAP / 2) o.tap = 1 - Math.abs((k - at) / (TAP / 2))
  o.page = what === 'stow' || what === 'take' ? 'off' : k >= B.sent ? 'done' : what === 'pay' || k >= B.back[0] + 0.04 ? 'menu' : k >= B.read ? 'found' : 'camera'
  return o
}
