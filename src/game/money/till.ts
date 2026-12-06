// The till's tablet and how each customer pays: rules kept out of the 3D so they can be tested.

/** how many groups waiting to pay at once puts the tablet to work as a second till */
export const BUSY_QUEUE = 3

/** whether a customer pays by card: about two in five do, the same customer always the same way (by their number) */
export const paysByCard = (id: number) => ((id * 2654435761) >>> 0) % 100 < 40

/** whether the tablet is in use: a card payment goes through it, and so does any payment while the queue's long */
export const tabletActive = (queue: number, card: boolean) => card || queue >= BUSY_QUEUE

/** whether the cash drawer comes out for a payment: only for cash (a card's paid on the reader) */
export const drawerOpens = (card: boolean) => !card

/** a smooth step from 0 at `e0` to 1 at `e1` */
const ease = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
/**
 * (item 1133, the owner's 「角色間行為避免僵硬」: no money going from hand to hand by itself) who has a hand on the money as a customer pays
 * at the till, by how far along their paying is (`k`, 0 to 1, below 0 not paying): the customer's hand out (`reach`, 0 to 1) and with
 * what: their note held out toward the tray in it and let go of onto it (0.28 to 0.5), their card held to the reader while it's paid
 * (0.24 to 0.68), their change taken up off the tray into it (0.82 on); the cashier's hands at the drawer while it's out, at the note going into it (0.5 to 0.64), then at
 * the coins coming out of its cups (to 0.76). A card's paid on the reader: no drawer, the cashier's hands free
 */
export function payHands(k: number, card: boolean): { reach: number; with: 'note' | 'card' | 'change' | null; cashier: 'note' | 'coins' | null } {
  if (k < 0) return { reach: 0, with: null, cashier: null }
  if (card) {
    const reach = ease(0.24, 0.32, k) * (1 - ease(0.6, 0.68, k))
    return { reach, with: reach > 0 ? 'card' : null, cashier: null }
  }
  const note = k >= 0.28 && k < 0.5, change = k >= 0.82
  const reach = note ? ease(0.28, 0.34, k) * (1 - ease(0.44, 0.5, k)) : change ? ease(0.82, 0.88, k) * (1 - ease(0.95, 1, k)) : 0
  return { reach, with: reach > 0 ? (note ? 'note' : 'change') : null, cashier: k >= 0.5 && k < 0.64 ? 'note' : k >= 0.64 && k < 0.76 ? 'coins' : null }
}

/** the notes and coins a till holds, biggest first */
export const DENOMS = [10000, 5000, 1000, 500, 100, 50, 10, 5, 1] as const
export type Denom = (typeof DENOMS)[number]
/** how many of each note and coin are in the drawer */
export type DrawerCash = Record<Denom, number>

/**
 * (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」) the change left in the
 * drawer for the next day as the owner takes the day's money up after closing, the same every night: ten of every coin and ten thousand-yen
 * notes (change for a five or ten thousand note: a real shop's float is so many of each); no five or ten thousand notes, they're takings
 */
export const TILL_FLOAT: Readonly<DrawerCash> = { 10000: 0, 5000: 0, 1000: 10, 500: 10, 100: 10, 50: 10, 10: 10, 5: 10, 1: 10 }
/** the change the day starts with: the owner's float (TILL_FLOAT; item 1213: a few small notes and some of every coin before, 18,765) */
export const openingFloat = (): DrawerCash => ({ ...TILL_FLOAT })

/** what's in the drawer, all told */
export const drawerTotal = (d: DrawerCash) => DENOMS.reduce((a, k) => a + k * d[k], 0)

/** a sum as the fewest notes and coins, biggest first */
export function breakDown(sum: number): DrawerCash {
  const out = Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash
  let left = Math.max(0, Math.round(sum))
  for (const k of DENOMS) { out[k] = Math.floor(left / k); left -= out[k] * k }
  return out
}

/** what a cash customer hands over for a bill (item 210), laid on the tray: mostly the next thousand up, now and then a five thousand note
 * (or the next ten thousand, the bill over five), by their number; a bill over ten thousand, the next ten thousand */
export function tenderOf(bill: number, id: number) {
  const b = Math.max(0, Math.ceil(bill))
  if (b > 10000) return Math.ceil(b / 10000) * 10000
  const big = ((id * 2246822519) >>> 0) % 100 < 25
  return big ? (b > 5000 ? 10000 : 5000) : Math.max(1000, Math.ceil(b / 1000) * 1000)
}
/** change of `due` out of the drawer, the biggest first as far as what's in it goes; null if it can't be made up */
export function changeFrom(d: DrawerCash, due: number): DrawerCash | null {
  const out = Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash
  let left = Math.max(0, Math.round(due))
  for (const k of DENOMS) { const n = Math.min(d[k], Math.floor(left / k)); out[k] = n; left -= n * k }
  return left === 0 ? out : null
}
/** a cash bill paid at the till (item 210): what they handed over into the drawer, their change out of it (the drawer's float for it); the
 * drawer short of the coins for the change, they find the money exactly */
export function payCash(d: DrawerCash, bill: number, tender: number): DrawerCash {
  const due = Math.round(bill), given = Math.max(due, Math.round(tender))
  const add = breakDown(given)
  const withIt = Object.fromEntries(DENOMS.map((k) => [k, d[k] + add[k]])) as DrawerCash
  const ch = changeFrom(withIt, given - due)
  if (!ch) return deposit(d, bill)
  return Object.fromEntries(DENOMS.map((k) => [k, withIt[k] - ch[k]])) as DrawerCash
}
/** a cash customer's bill put into the drawer exactly (what they handed over less their change comes to the bill) */
export const deposit = (d: DrawerCash, bill: number): DrawerCash => {
  const add = breakDown(bill)
  return Object.fromEntries(DENOMS.map((k) => [k, d[k] + add[k]])) as DrawerCash
}

/** the owner takes everything in one note's compartment or coin's cup: the drawer without it, and how much was taken */
export const takeOut = (d: DrawerCash, k: Denom): { drawer: DrawerCash; amount: number } => ({ drawer: { ...d, [k]: 0 }, amount: k * d[k] })
/** the day's takings taken out (item 366, the till's own panel): what the drawer holds over the float it opened with (`keep`), the biggest
 * notes first, so as much of the change as can be is left for the change; nothing taken from a drawer down to its float or less */
export function takeTakings(d: DrawerCash, keep: DrawerCash = openingFloat()): { drawer: DrawerCash; amount: number } {
  let want = Math.max(0, drawerTotal(d) - drawerTotal(keep))
  const drawer = { ...d }
  for (const k of DENOMS) { const n = Math.min(drawer[k], Math.floor(want / k)); drawer[k] -= n; want -= n * k }
  return { drawer, amount: drawerTotal(d) - drawerTotal(drawer) }
}
/**
 * (item 822, the owner's 「幫我測一下自動模式可以撐幾天」: on its seventh day the auto-run had no cash to buy in with, sold out and stopped,
 * NT$68,000 in the register's drawer it never took out) When the auto-run's manager brings the drawer's takings into the cash in hand (the
 * float left for change, takeTakings): every time once the shop's shut; while it's open only once the cash is running short (under
 * AUTO_SWEEP_LOW), and then at least AUTO_SWEEP_MIN at a time (not a few coins every few seconds)
 */
export const AUTO_SWEEP_LOW = 10000
export const AUTO_SWEEP_MIN = 1000
// (item 1213: not once the shop's shut any more: the owner takes the drawer up himself then (settleTill), at the till; swept by the auto-run
// first, the money was gone from the drawer before he got to it)
export const autoSweep = (open: boolean, cash: number, takings: number) => open && takings >= AUTO_SWEEP_MIN && cash < AUTO_SWEEP_LOW
/**
 * (item 1213) the owner's taking the day's money up after closing: every compartment and cup brought to the float (TILL_FLOAT), what's over
 * it taken out and what's short put in (change he's brought for it); `amount` what he takes away all told (what was in the drawer less the
 * float: below nought, he's put more in than he took), `out` and `in` what came out of each and went into each
 */
export function settleTill(d: DrawerCash, float: Readonly<DrawerCash> = TILL_FLOAT): { drawer: DrawerCash; amount: number; out: DrawerCash; in: DrawerCash } {
  const drawer = { ...float } as DrawerCash
  const out = Object.fromEntries(DENOMS.map((k) => [k, Math.max(0, d[k] - float[k])])) as DrawerCash
  const put = Object.fromEntries(DENOMS.map((k) => [k, Math.max(0, float[k] - d[k])])) as DrawerCash
  return { drawer, amount: drawerTotal(d) - drawerTotal(float as DrawerCash), out, in: put }
}
/** (item 1213) whether the drawer holds just the float, nothing over and nothing short: taken up for the night */
export const tillSettled = (d: DrawerCash, float: Readonly<DrawerCash> = TILL_FLOAT) => DENOMS.every((k) => d[k] === float[k])
/** everything out of the drawer, the change too */
export const takeAll = (d: DrawerCash): { drawer: DrawerCash; amount: number } =>
  ({ drawer: Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash, amount: drawerTotal(d) })


/**
 * A customer's bill as the shop's books keep it (App's; item 195): what they've had at the menu's prices, less what was let go and given
 * back, for how many things; the drink they took from the fridge; the sides ordered with the dishes, each at its own price (item 203: the
 * miso soup or the sake, booked into the takings and never on the bill); whether they pay it at the till on the way out (those sat in: a
 * takeaway's paid as it's ordered), and whether they have.
 */
export type Tab = { paid: number; parts: number; drink?: number; side?: Side[]; atTill?: boolean; settled?: boolean }
/** a side on a bill: what it is and its price */
export type Side = { id: string; price: number }
/** what the sides on a bill come to */
export const sideTotal = (t: Tab) => (t.side ?? []).reduce((a, s) => a + s.price, 0)
/** what a customer's bill comes to at the till: their dishes, their sides and their drink */
export const tabTotal = (t: Tab) => t.paid + sideTotal(t) + (t.drink ?? 0)
/** what's still owed at the till, by those sat in who haven't paid yet: not in the shop's hand till it's paid (a card's comes in then, cash
 * goes into the drawer) */
export function owedAtTill(tabs: Iterable<Tab>) {
  let n = 0
  for (const t of tabs) if (t.atTill && !t.settled) n += tabTotal(t)
  return n
}
/** what one who walks out gets back for so many of the things on their bill that they didn't get: that share of what they'd paid */
export const refundOf = (t: Tab, things: number) => (t.parts > 0 ? Math.round((t.paid * Math.min(things, t.parts)) / t.parts) : 0)
/** their bill once that's given back: the refund off what they pay, the things off how many they had (item 195: the till rang up the whole
 * bill all the same, and the money went into the drawer) */
export const afterRefund = (t: Tab, things: number): Tab => ({ ...t, paid: t.paid - refundOf(t, things), parts: Math.max(0, t.parts - things) })
/** what one who walks out gets back for the things (`ids`) they didn't get, and their bill after: a side at its own price, the rest the
 * dishes' share of what was paid for them (item 203: one whose sake never came was refunded the fish they'd eaten) */
export function refundFor(t: Tab, ids: readonly string[]): { back: number; tab: Tab } {
  const side = [...(t.side ?? [])]
  let back = 0, dishes = 0
  for (const id of ids) {
    const k = side.findIndex((s) => s.id === id)
    if (k >= 0) { back += side[k].price; side.splice(k, 1) } else dishes++
  }
  return { back: back + refundOf(t, dishes), tab: { ...afterRefund(t, dishes), side } }
}
/** whether one leaving has anything to pay at the till: one who'd nothing and drank nothing walks past it (one whose bill isn't known pays
 * as ever) */
export const paysAtTill = (t: Tab | null) => !t || tabTotal(t) > 0
/** the dishes rung up for a bill, one line each: the bill split over so many, the last line taking what doesn't divide */
export function dishLines(paid: number, n: number) {
  if (paid <= 0) return []
  const len = Math.max(1, n), each = Math.floor(paid / len)
  return Array.from({ length: len }, (_, i) => each + (i === len - 1 ? paid - each * len : 0))
}

/** a drawer as kept (across a lost 3D view): every note and coin a count, or none */
export function drawerFrom(x: unknown): DrawerCash | null {
  if (!x || typeof x !== 'object') return null
  const o = x as Record<string, unknown>
  for (const k of DENOMS) if (typeof o[k] !== 'number' || !Number.isInteger(o[k]) || (o[k] as number) < 0) return null
  return Object.fromEntries(DENOMS.map((k) => [k, o[k] as number])) as DrawerCash
}
