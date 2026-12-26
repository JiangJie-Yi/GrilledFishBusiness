// The till's two machines and their invoices (item 1409, the owner's 「要記得收銀機跟平板是不同的，有就是說會有兩個地方會印發票，但收錢統一再收銀櫃，
// 櫃台總共可以雇用兩位。」「只是刷卡是同一個地方」「然後會問要不要刷載具，這再加入一下，這部份是兩台都可以用。」「如果是刷卡是僅有平版區」): which of them
// takes a payment and prints for it, who keeps their invoice on their phone (a carrier, 載具) and has none printed, what's on one, and when each
// thing happens. Rules kept out of the 3D so they can be tested; the money and the change tray are till's, who at the counter does what is
// game/staff/counterCrew's.
import { kindOf, type GuestKind } from '@/data/guests'
import { CHANGE_SLIP_STEPS, payHands, payTimes, trayBeats, type PayTimes, type TrayNow } from './till'

/** the till's two machines: the tablet on its walnut stand (the one card reader and its own printer by it) and the cash register */
export type TillMachine = 'tablet' | 'register'
/** which of them a payment's taken on and its invoice printed by: a card only ever on the tablet's side; cash only ever in the register */
export const machineFor = (card: boolean): TillMachine => (card ? 'tablet' : 'register')

/** who has no carrier to show: a pupil with no phone of their own, a tourist with none of Taiwan's */
const NO_CARRIER: ReadonlySet<GuestKind> = new Set(['kid', 'kidGirl', 'foreignTourist'])
/** the old, who mostly take it on paper */
const ELDERS: ReadonlySet<GuestKind> = new Set(['grandpa', 'grandma', 'ama'])
/** how many in a hundred keep their invoices on their phone: the old, and everyone else who could */
export const CARRIER_SHARE = { elder: 20, other: 55 } as const
const scatter = (id: number, salt: number) => {
  let h = Math.imul(id ^ salt, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  return (h ^ (h >>> 13)) >>> 0
}
/** whether a customer keeps their invoices on their phone: the same one always, by who they are and their number */
export const hasCarrier = (id: number) => {
  const { kind } = kindOf(id)
  return !NO_CARRIER.has(kind) && scatter(id, 0x5bd1e995) % 100 < (ELDERS.has(kind) ? CARRIER_SHARE.elder : CARRIER_SHARE.other)
}
/** their phone's barcode: a stroke and seven of its signs, theirs always */
export const carrierCode = (id: number) => {
  const S = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ+-.'
  let out = '/'
  for (let i = 0; i < 7; i++) out += S[scatter(id, 0x1b873593 + i * 7919) % S.length]
  return out
}

/** an invoice as it's printed: its two months (the Republic's year), its number, when, its four random figures, what it comes to */
export type Invoice = { period: string; no: string; at: string; code: string; total: number }
/** the shop's number on it: made up (it fails the sum a real one must pass, `realSellerId`) */
export const SELLER_ID = '24681357'
/** whether eight figures could be a real company's number: each by its weight, the figures of what that comes to added up, a multiple of five
 * (a seven in the seventh place may count as one less) */
export function realSellerId(id: string) {
  const sum = [1, 2, 1, 2, 1, 2, 4, 1].reduce((n, w, i) => { const p = Number(id[i]) * w; return n + Math.floor(p / 10) + (p % 10) }, 0)
  return sum % 5 === 0 || (id[6] === '7' && (sum + 1) % 5 === 0)
}
/** the `n`th invoice of the game, for `total`, on `day` at the game's `minute` */
export function invoiceOf(n: number, total: number, minute: number, day: Date): Invoice {
  const two = (x: number) => String(x).padStart(2, '0'), m = Math.floor(day.getMonth() / 2) * 2 + 1, A = 65, h = scatter(n, 0x2c1b3c6d)
  return {
    period: `${day.getFullYear() - 1911}年${two(m)}-${two(m + 1)}月`,
    no: `${String.fromCharCode(A + ((m * 5 + 3) % 26), A + ((m * 11 + 7) % 26))}-${String(10000000 + ((h + n * 7) % 89999999))}`,
    at: `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())} ${two(Math.floor(minute / 60) % 24)}:${two(Math.floor(minute) % 60)}:${two(h % 60)}`,
    code: String(scatter(n, 0x45d9f3b) % 10000).padStart(4, '0'), total: Math.round(total),
  }
}

/**
 * When the carrier's asked for and scanned, in a payment's own time from as they step up (`u`, a second about 0.18 of it): the cashier asks for
 * it as they step up, the dishes being rung up (`ask`); they answer (`answer`). With one, their hand's on its way out with their phone as they
 * do, over the partition and down to the scanner on the stand (`out`, `over`, `down`: half a second, a third was a flick of it), it's read with
 * a beep (`read`), and back (`up`, `back`, `home`); the
 * paying itself stands still for it (SCAN_K, from HELD_AT: nobody's hand out yet), their money or their card out after it. What it comes to
 * is said once it's all rung up and they've answered, or it's been read (totalAt)
 */
export const CARRIER = { ask: 0.015, answer: 0.15, out: 0.14, over: 0.225, down: 0.243, read: 0.267, up: 0.285, back: 0.3, home: 0.385 } as const
export const SCAN_K = 0.15
const HELD_AT = 0.235
/** the bill rung up, its dishes one after another, from once their hand's out to the keys (or the tablet) to RUNG_K (`k`, and `u`: the paying
 * hasn't stood still yet); in so many goes at most, a long bill's several to a go (one by one, ten were a press every 80 ms; six goes, one every
 * 0.13 s, the hand darting about the tablet's menu) */
export const RING_FROM = 0.05, RUNG_K = 0.19, RING_MOST = 4
const ringGoes = (lines: number) => Math.min(RING_MOST, Math.max(1, lines))
/** how many of a bill's `lines` are rung up by `k` */
export const rungLines = (k: number, lines: number) => (k < RING_FROM || lines <= 0 ? 0 : k >= RUNG_K ? lines
  : Math.min(lines, Math.ceil((Math.floor(((k - RING_FROM) / (RUNG_K - RING_FROM)) * ringGoes(lines) + 1e-9) + 1) * (lines / ringGoes(lines)))))
/** the go it's on (0 the first) and how far on to the next: 0 as the hand's down on it, 0.5 up between the two, and at 1 down on the next. Before the
 * first and after the last, up */
export const ringGo = (k: number, lines: number) => (k < RING_FROM ? -0.5 + (0.5 * k) / RING_FROM
  : Math.min(ringGoes(lines) - 0.5, ((k - RING_FROM) / (RUNG_K - RING_FROM)) * ringGoes(lines)))
/** when the hand's down on the last of them */
export const lastRung = (lines: number) => RING_FROM + ((ringGoes(lines) - 1) / ringGoes(lines)) * (RUNG_K - RING_FROM)
/** a card's bill rung up, the tablet touched to settle it (`u`): what it comes to on its screen and on the reader's */
export const PAY_TAP = 0.225
/** when what it comes to is said (`u`) */
export const totalAt = (carrier: boolean) => (carrier ? CARRIER.read + 0.015 : RUNG_K + 0.005)
/** how far on the paying itself is (its `k`: till's trayAt and payHands, cardAt) at `u` of the payment's own time, and the other way about */
export const payK = (u: number, carrier: boolean) => (!carrier || u < HELD_AT ? u : Math.max(HELD_AT, u - SCAN_K))
export const payU = (k: number, carrier: boolean) => (carrier && k > HELD_AT ? k + SCAN_K : k)

/** a smooth step from 0 at `e0` to 1 at `e1` */
const ease = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
/** their hand with their phone at `u` (`out` filled and returned: nothing new a frame): how far out (0 to 1), up over the partition (`lift`, 0
 * down at the scanner), and the scanner lit under it, red till it's read it, green after and a moment longer as the phone goes (`lit`) */
export type ScanNow = { reach: number; lift: number; lit: 'red' | 'green' | null }
export const newScanNow = (): ScanNow => ({ reach: 0, lift: 0, lit: null })
export function scanAt(u: number, carrier: boolean, out: ScanNow): ScanNow {
  const C = CARRIER, on = carrier && u > C.out && u < C.home
  out.reach = on ? ease(C.out, C.over, u) * (1 - ease(C.back, C.home, u)) : 0
  out.lift = on ? 1 - ease(C.over, C.down, u) + ease(C.up, C.back, u) : 0
  out.lit = on && u >= C.over && u < C.home - 0.03 ? (u < C.read ? 'red' : 'green') : null
  return out
}

/**
 * When things happen in a payment (till's payTimes, in `k`) and when its invoice begins to come out (`print`; -1 none printed: it's on their
 * phone, or the roll's run out with no spare): once the money's in or the card's gone through, never before. Cash: out of the register as the
 * cash key's pressed, torn off by the cashier and laid on the tray with the change (till's CHANGE_SLIP_STEPS). By card: out of the tablet's
 * printer, torn off and laid on the tray for them to take up (cardAt); none printed, nothing's laid, and they're off as their card's back in
 * their hand
 */
export type InvoiceTimes = PayTimes & { print: number }
const times = (card: boolean, slip: boolean): Readonly<InvoiceTimes> => ({ ...payTimes(!card, slip), print: slip ? (card ? 0.6 : payTimes(true).payIn + 0.015) : -1 })
const TIMES = { cash: { paper: times(false, true), none: times(false, false) }, card: { paper: times(true, true), none: times(true, false) } }
export const invoiceTimes = (card: boolean, paper: boolean) => TIMES[card ? 'card' : 'cash'][paper ? 'paper' : 'none']
/** how long a payment lasts in all, in its own time: the paying, and the scan */
export const paySpan = (card: boolean, carrier: boolean, paper = !carrier) => invoiceTimes(card, paper).end + (carrier ? SCAN_K : 0)
/** how long an invoice takes to come out of its machine (`k`), and how much of it's out (0 to 1) */
export const FEED_K = 0.1
export const fedOut = (k: number, print: number) => (print < 0 ? 0 : Math.min(1, Math.max(0, (k - print) / FEED_K)))

/**
 * A card's invoice (`k`): the beat of whoever's taking the card, their working hand out to the tablet's printer, the slip torn off it, over to
 * the tray with it, laid on it, and back (each step's end as far through the beat); and the customer's, their hand out again to take it up
 */
const CARD_SLIP = [0.6, 1.02] as const, CARD_TAKE = [1.01, 1.12] as const
export const SLIP_STEPS = { over: 0.32, torn: 0.44, carried: 0.74, laid: 0.81 } as const
/** when a slip's torn off the tablet's printer, and off the register (`k`) */
export const TORN_K = (() => { const [, a, b] = trayBeats(true).find(([n]) => n === 'change')!; return { tablet: CARD_SLIP[0] + (CARD_SLIP[1] - CARD_SLIP[0]) * SLIP_STEPS.torn, register: a + (b - a) * CHANGE_SLIP_STEPS.torn } })()
/** the card gone through, the reader says so (CARD_OK, `k`); the tablet touched for the invoice (CARD_TAP): printed, or onto their phone; nothing
 * printed, the hands in again by CARD_DONE */
export const CARD_OK = 0.5, CARD_TAP = 0.565, CARD_DONE = 0.68
/** where a payment by card is at (`out`, till's newTrayNow, filled and returned, as till's trayAt): the bill rung up on the tablet, their card up
 * over the partition to the reader and back (till's payHands), the tablet touched; with its invoice printed (`paper`) the slip onto the tray and
 * taken up off it; their nod and the cashier's little bow */
export function cardAt(k: number, out: TrayNow, paper = true): TrayNow {
  const [w0, w1] = CARD_SLIP, [t0, t1] = CARD_TAKE, { thanks } = paper ? TIMES.card.paper : TIMES.card.none, working = paper && k >= w0 && k < w1
  const handsIn = paper ? w1 + 0.03 : CARD_DONE
  out.beat = paper && k >= t0 && k < t1 ? 'take' : null
  out.t = out.beat ? (k - t0) / (t1 - t0) : 0
  out.hands = k >= 0 && k < handsIn
  out.work = working ? 'slip' : null
  out.workT = working ? (k - w0) / (w1 - w0) : 0
  out.engaged = ease(0, 0.07, k) * (1 - ease(handsIn - 0.02, handsIn + 0.04, k))
  const bow = (k - (thanks + 0.02)) / 0.12, nod = (k - (thanks + 0.01)) / 0.12
  out.bow = bow > 0 && bow < 1 ? bow : 0
  out.nod = nod > 0 && nod < 1 ? nod : 0
  const first = !paper || k < 0.8
  out.grip = first ? 'note' : 'change'
  out.reach = first ? payHands(k, true).reach : ease(t0 - 0.065, t0 - 0.005, k) * (1 - ease(t1, t1 + 0.06, k))
  out.lift = first ? 1 - ease(0.318, 0.345, k) + ease(0.58, 0.602, k) : 1 - ease(t0, t0 + 0.03, k) + ease(t1 - 0.02, t1, k)
  out.taken = paper ? ease(t0 + 0.04, t0 + 0.085, k) : 0
  return out
}

/** whether there's anything on the tray for them to take up: their change, their invoice on paper, or both */
export const takesUp = (change: number, card: boolean, paper: boolean) => paper || (!card && change > 0)
