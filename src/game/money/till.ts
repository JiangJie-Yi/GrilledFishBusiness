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
/** (item 1133) the customer's hand out with their note, toward the tray and let go of onto it: 0 to 1, from 0.28 to 0.5 of their paying */
const noteReach = (k: number) => (k >= 0.28 && k < 0.5 ? ease(0.28, 0.34, k) * (1 - ease(0.44, 0.5, k)) : 0)
/**
 * (item 1133, the owner's 「角色間行為避免僵硬」: no money going from hand to hand by itself) who has a hand on the money as a customer pays
 * at the till, by how far along their paying is (`k`, 0 to 1, below 0 not paying): the customer's hand out (`reach`, 0 to 1) and with what:
 * their card held to the reader while it's paid (0.24 to 0.68), or their note held out toward the change tray and let go of onto it (0.28 to
 * 0.5). A card's paid on the reader, no drawer, the cashier's hands free
 */
// (item 1356: what's done with the note once it's on the tray is the tray's (trayAt): the cashier's hands had waited at the drawer for it
// and it went into it by itself, a metre, and the change out onto the tray by itself)
export function payHands(k: number, card: boolean): { reach: number; with: 'note' | 'card' | null } {
  if (k < 0) return { reach: 0, with: null }
  const reach = card ? ease(0.24, 0.32, k) * (1 - ease(0.6, 0.68, k)) : noteReach(k)
  return { reach, with: reach > 0 ? (card ? 'card' : 'note') : null }
}

/**
 * (item 1356, the owner's 「如果有找零錢的話，記得員工要拿零錢盤並把錢放在上面給客人，以及與客人的互動，這個小細節希望能做到。」, and item 1382,
 * his 「不應該是L型拖曳，而是放在零錢盤上給彼此，請將零錢盤移至平板後方。」) Cash is paid by the change tray (カルトン), which stays where it's
 * put: on the till's walnut stand before the tablet's back, between the customer and the cashier, each reaching it from their own side. The
 * customer reaches up over the partition and lays their note on it, and their hand goes back; the cashier turns to it and leans out, her
 * hand round the pen cup to it, takes the note up off it and into the drawer, takes their change out of the drawer, round to it, lays it on
 * it, saying what it comes to, and sits back; they reach over again, take their change up off it, thank her and nod, and she bows a little.
 * Given exactly, she says so and lays nothing on it. A card's paid on the reader (payHands)
 */
// (item 1356's first go slid the tray to her and back from its place in the partition's opening at the till's bell end, over a metre along
// the counter from her: pushed off along the counter and round the stand's end, an L, which the owner didn't want)
export const trayPays = (card: boolean) => !card
/** how much longer a payment by the tray takes than one without: its own time (`u`, its k times this; a u of 1 at x1 is 5.6 s) runs on to
 * TRAY_K, the note laid on the tray when it always was */
export const TRAY_K = 1.56
export type TrayBeat = 'lay' | 'note' | 'change' | 'take'
/** (each beat's from and to in u: the customer's hand down at the tray with their note, laying it on it, and up off it (LAY); the cashier's
 * hand going round for it and taking it into the drawer (NOTE_BEAT); her hand with their change out of the drawer, round to the tray, laying
 * it on it and back (CHANGE_BEAT); the customer's hand down at the tray again, taking their change up off it, and up (TAKE)) */
const LAY = [0.345, 0.48] as const, NOTE_BEAT = [0.5, 0.84] as const, CHANGE_BEAT = [0.84, 1.16] as const, TAKE = [1.225, 1.355] as const
/** (item 1409) with their invoice printed on paper (game/money/invoice), how much longer the change's beat is: torn off the register by her
 * other hand, passed to the one with the change and laid on the tray with it (CHANGE_SLIP_STEPS); everything after it that much later */
export const SLIP_K = 0.18
/** when things happen in a payment, in its own time (u, to `end`): the cash key, the drawer out and the bill into the takings (`payIn`); the
 * drawer pushed shut; the takings' figure floated up (as the note goes into the drawer); the register's display from the bill to the change
 * (`changeShown`); what the change comes to said (by the tray only, -1 without); the customer's thanks (their change in their hand) */
// (by the tray, the cash key's pressed and the drawer out as the cashier's sat back with the note, taken up off the tray (NOTE_STEPS' pick)
// and on its way back round the pen cup, out before the note's at it (NOTE_STEPS' carried: it's out in 0.12 s, 0.043 of u at x2); shut as
// soon as the change is up out of it (CHANGE_STEPS' pick), before she leans out with it to the tray; the takings' figure up as the note goes
// into the drawer (NOTE_STEPS' carried), what it comes to said as it's laid on the tray, their thanks as their hand comes back with it
// (trayAt's `taken`))
// (item 1382: out while she leant out over the till to the tray, rocked forward in her chair (roasting/crewWalk's SEAT_BEND), its front
// came 4 to 7 mm into her middle, tests/e2e/_tray1382.mjs)
export type PayTimes = { end: number; payIn: number; drawerShut: number; float: number; changeShown: number; handOver: number; thanks: number }
const TRAY_TIMES: Readonly<PayTimes> = { end: TRAY_K, payIn: 0.73, drawerShut: 0.94, float: 0.79, changeShown: 0.73, handOver: 1.075, thanks: 1.37 }
const PLAIN_TIMES: Readonly<PayTimes> = { end: 1, payIn: 0.44, drawerShut: 0.78, float: 0.62, changeShown: 0.62, handOver: -1, thanks: 0.86 }
// (item 1409: `slip`, an invoice printed on paper to be laid on the tray and taken up: by card too (game/money/invoice's cardAt))
const TRAY_SLIP_TIMES: Readonly<PayTimes> = { ...TRAY_TIMES, end: TRAY_K + SLIP_K, handOver: TRAY_TIMES.handOver + SLIP_K, thanks: TRAY_TIMES.thanks + SLIP_K }
const PLAIN_SLIP_TIMES: Readonly<PayTimes> = { ...PLAIN_TIMES, end: 1.3, thanks: 1.135 }
export const payTimes = (tray: boolean, slip = false): Readonly<PayTimes> => (tray ? (slip ? TRAY_SLIP_TIMES : TRAY_TIMES) : slip ? PLAIN_SLIP_TIMES : PLAIN_TIMES)
/** what the customer's hand is at the tray for: to lay their note on it, or to take their change up off it */
export type TrayGrip = 'note' | 'change'
/** what the cashier's working hand's at: the note off the tray into the drawer, the change out of it onto the tray, or (item 1409) a card's
 * invoice off the tablet's printer onto it */
export type TrayWork = 'note' | 'change' | 'slip'
/**
 * where a payment by the tray is at (u its own time; `out`, made by newTrayNow, filled and returned: nothing new a frame): the beat and how
 * far through it (null and 0 outside them). The cashier: whether her hands are out (`hands`, from a little before she goes for the note
 * till a little after her hand's back from laying the change), what her working hand's at (`work`: the note off the tray into the drawer,
 * the change out of it onto the tray, how far through (`workT`); null: by her, ready), how far she's turned to it and leant out (`engaged`,
 * 0 to 1: as far as that hand's out from her, guestbar/register's) and her small bow with their thanks (0 to 1 through it, 0 none). The
 * customer: their hand out (`reach`, 0 to 1), up over the partition (`lift`, 0 to 1: down at the tray at 0), what for (`grip`), how far
 * their change has gone up into their hand (0 to 1) and their nod as they thank her
 */
export type TrayNow = {
  beat: TrayBeat | null; t: number
  hands: boolean; work: TrayWork | null; workT: number; engaged: number; bow: number
  reach: number; lift: number; grip: TrayGrip; taken: number; nod: number
}
export const newTrayNow = (): TrayNow => ({
  beat: null, t: 0, hands: false, work: null, workT: 0, engaged: 0, bow: 0, reach: 0, lift: 0, grip: 'note', taken: 0, nod: 0,
})
/**
 * the tray's beats, each from and to in a payment's own time (`u`): the customer's note laid on it; the cashier's hand going for it and
 * taking it into the drawer; her hand with their change out of the drawer to it, laying it on it and back; the customer taking it up
 */
export const TRAY_BEATS: readonly (readonly [TrayBeat, number, number])[] = [
  ['lay', LAY[0], LAY[1]], ['note', NOTE_BEAT[0], NOTE_BEAT[1]], ['change', CHANGE_BEAT[0], CHANGE_BEAT[1]], ['take', TAKE[0], TAKE[1]],
]
/** (item 1409) the same with their invoice printed on paper */
const SLIP_BEATS: typeof TRAY_BEATS = [
  ['lay', LAY[0], LAY[1]], ['note', NOTE_BEAT[0], NOTE_BEAT[1]], ['change', CHANGE_BEAT[0], CHANGE_BEAT[1] + SLIP_K], ['take', TAKE[0] + SLIP_K, TAKE[1] + SLIP_K],
]
export const trayBeats = (slip: boolean) => (slip ? SLIP_BEATS : TRAY_BEATS)
/**
 * the cashier's working hand through the 'note' and 'change' beats (`workT`, as far through the beat): each step's end. The note: out along
 * its way round to the tray and over the note on it, taken up off it, carried back along the way to its place in the drawer (the drawer out
 * by then: TRAY_TIMES' payIn) and let go of in it. The change: over to the drawer's coin cups, taken up out of them, carried along the way
 * round to over the tray, laid on it, and back along the way toward her
 */
// (item 1382: the change's way back from the tray as long in time as most of its way there: laid at 0.85 it had 0.15 of the beat to come
// back the 0.85 it went (a quarter of a second at x1), and at x2 her hand ran a frame ahead of it as she turned and sat back up after it,
// over the money tree's leaves and up 0.27 over the counter, tests/e2e/_tray1382.mjs)
export const NOTE_STEPS = { over: 0.32, pick: 0.42, carried: 0.85 } as const
export const CHANGE_STEPS = { reach: 0.15, pick: 0.24, carried: 0.62, laid: 0.72 } as const
/**
 * (item 1409) the change's beat with their invoice to tear off: the change up out of the drawer when it always is, then her working hand waits
 * with it before her (`met`) while her other goes over the keys to the slip stood out of the register (from `out`, once the drawer's on its
 * way in, there at `at`), tears it off (`torn`), brings it back to the hand with the change (`back`) and lets go of it there (`passed`); the
 * two carried round to the tray and laid on it, and back
 */
export const CHANGE_SLIP_STEPS = { reach: 0.096, pick: 0.154, met: 0.34, out: 0.21, at: 0.35, torn: 0.4, back: 0.52, passed: 0.56, carried: 0.77, laid: 0.83 } as const
export function trayAt(u: number, out: TrayNow, slip = false): TrayNow {
  out.beat = null
  out.t = 0
  const late = slip ? SLIP_K : 0, changeEnd = CHANGE_BEAT[1] + late, take0 = TAKE[0] + late, take1 = TAKE[1] + late, thanks = TRAY_TIMES.thanks + late
  for (const [b, from, to] of trayBeats(slip)) if (u >= from && u < to) { out.beat = b; out.t = (u - from) / (to - from); break }
  // (the cashier's hands: out a while before she goes for the note (StaffFigure's reach, REACH_S, there in a third of a second: 0.054 of u
  // at x1, 0.11 at x2, its time the screen's), her hand by her, ready, as she starts; in again a little after it's back from the tray)
  out.hands = u >= NOTE_BEAT[0] - 0.12 && u < changeEnd + 0.03
  out.work = null
  out.workT = 0
  if (u >= NOTE_BEAT[0] && u < NOTE_BEAT[1]) { out.work = 'note'; out.workT = (u - NOTE_BEAT[0]) / (NOTE_BEAT[1] - NOTE_BEAT[0]) }
  else if (u >= CHANGE_BEAT[0] && u < changeEnd) { out.work = 'change'; out.workT = (u - CHANGE_BEAT[0]) / (changeEnd - CHANGE_BEAT[0]) }
  // (turned to her hand and leant out after it as it goes, from as her hands come out till a little after they're in; a small bow with their
  // thanks)
  out.engaged = ease(NOTE_BEAT[0] - 0.1, NOTE_BEAT[0] - 0.02, u) * (1 - ease(changeEnd + 0.01, changeEnd + 0.07, u))
  const bow = (u - (thanks + 0.02)) / 0.12
  out.bow = bow > 0 && bow < 1 ? bow : 0
  // (the customer's hand: out with their note, up over the partition and down to over the tray, the note let go of onto it (0.4 to 0.46,
  // guestbar/register's), up over the partition again and back; out again once their change is on it, down to it, their change taken up off
  // it, up and back)
  const first = u < 1
  out.grip = first ? 'note' : 'change'
  const goOut = ease(0.28, 0.34, u), back = ease(LAY[1], LAY[1] + 0.06, u)
  const againOut = ease(take0 - 0.065, take0 - 0.005, u), done = ease(take1, take1 + 0.06, u)
  out.reach = first ? goOut * (1 - back) : againOut * (1 - done)
  out.lift = first
    ? 1 - ease(LAY[0], LAY[0] + 0.03, u) + ease(LAY[1] - 0.02, LAY[1], u)
    : 1 - ease(take0, take0 + 0.03, u) + ease(take1 - 0.02, take1, u)
  out.taken = ease(take0 + 0.045, take0 + 0.105, u)
  const nod = (u - (thanks + 0.01)) / 0.12
  out.nod = nod > 0 && nod < 1 ? nod : 0
  return out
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
 * drawer short of the coins for the change, they find the money exactly. (item 1414) `spare`: short of them, a note's changed for coins
 * at the spare drawer first (breakNote), as often as it takes; only with no note left to change do they find the money exactly */
export function payCash(d: DrawerCash, bill: number, tender: number, spare = false): DrawerCash {
  const due = Math.round(bill), given = Math.max(due, Math.round(tender))
  const add = breakDown(given)
  let withIt = Object.fromEntries(DENOMS.map((k) => [k, d[k] + add[k]])) as DrawerCash
  let ch = changeFrom(withIt, given - due)
  for (let i = 0; !ch && spare && i < 4; i++) {
    const b = breakNote(withIt)
    if (!b) break
    withIt = b.drawer
    ch = changeFrom(withIt, given - due)
  }
  if (!ch) return deposit(d, bill)
  const c = ch
  return Object.fromEntries(DENOMS.map((k) => [k, withIt[k] - c[k]])) as DrawerCash
}
/** a cash customer's bill put into the drawer exactly (what they handed over less their change comes to the bill) */
export const deposit = (d: DrawerCash, bill: number): DrawerCash => {
  const add = breakDown(bill)
  return Object.fromEntries(DENOMS.map((k) => [k, d[k] + add[k]])) as DrawerCash
}

/**
 * (item 1414, Origin's own find: the drawer's change ran out some eight cash bills in, the hundreds and tens first, and from then on every
 * cash customer found the money exactly) The coins kept up from the spare money in the locked drawer of the walnut stand under the till's
 * tablet (item 1399): a coin's cup down below COIN_LOW, the cashier takes a note there (the smallest the drawer has, a thousand or more)
 * and brings back its worth in coins; the drawer holds the same money all told
 */
export const COIN_LOW = 3
/** the coins' cups, the biggest first */
export const COINS: readonly Denom[] = DENOMS.filter((k) => k < 1000)
/** whether any coin's cup is down below COIN_LOW */
export const coinsLow = (d: DrawerCash) => COINS.some((k) => d[k] < COIN_LOW)
/** the note taken to the spare drawer: the smallest the drawer has, a thousand or more; null with none */
export function noteToBreak(d: DrawerCash): Denom | null {
  for (let i = DENOMS.length - 1; i >= 0; i--) if (DENOMS[i] >= 1000 && d[DENOMS[i]] > 0) return DENOMS[i]
  return null
}
/** the coins the spare drawer gives for a note: each cup brought back up to the float (`float`), the smallest first, as far as the note
 * goes; what's left of it in the fewest coins, the biggest first */
export function coinsFor(d: DrawerCash, note: Denom, float: Readonly<DrawerCash> = TILL_FLOAT): DrawerCash {
  const out = Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash
  let left: number = note
  for (let i = COINS.length - 1; i >= 0; i--) {
    const k = COINS[i], n = Math.min(Math.max(0, float[k] - d[k]), Math.floor(left / k))
    out[k] = n
    left -= n * k
  }
  for (const k of COINS) { const n = Math.floor(left / k); out[k] += n; left -= n * k }
  return out
}
/** a note changed at the spare drawer: the drawer with the note out and its coins in (the same money all told), the note, and the coins;
 * null with no note to change */
export function breakNote(d: DrawerCash, float: Readonly<DrawerCash> = TILL_FLOAT): { drawer: DrawerCash; note: Denom; coins: DrawerCash } | null {
  const note = noteToBreak(d)
  if (note === null) return null
  const coins = coinsFor(d, note, float)
  const drawer = Object.fromEntries(DENOMS.map((k) => [k, d[k] + coins[k] - (k === note ? 1 : 0)])) as DrawerCash
  return { drawer, note, coins }
}
/** how many notes the cashier takes to the spare drawer in one trip, at most */
export const TOP_UP_MOST = 4
/** whether any coin's cup is short of the float (`float`) */
export const coinsShort = (d: DrawerCash, float: Readonly<DrawerCash> = TILL_FLOAT) => COINS.some((k) => d[k] < float[k])
/** (item 1414) one trip to the spare drawer, the till quiet: a note changed after another, at most `most`; the drawer after (the same money
 * all told), the notes taken and all the coins brought back; null with nothing to change or nothing low. (item 1503: once she's going, every
 * cup brought back up to the float (coinsShort), not only out of the low (coinsLow): fewer trips a night, item 1414's own sums; set off only
 * with a cup low: bar's payIn, game/money/spareTrip) */
export function topUp(d: DrawerCash, float: Readonly<DrawerCash> = TILL_FLOAT, most = TOP_UP_MOST):
  { drawer: DrawerCash; notes: Denom[]; coins: DrawerCash } | null {
  if (!coinsLow(d)) return null
  let drawer = d
  const notes: Denom[] = [], coins = Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash
  while (notes.length < most && coinsShort(drawer, float)) {
    const b = breakNote(drawer, float)
    if (!b) break
    drawer = b.drawer
    notes.push(b.note)
    for (const k of DENOMS) coins[k] += b.coins[k]
  }
  return notes.length ? { drawer, notes, coins } : null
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
 * miso soup or the sake, booked into the takings and never on the bill); whether they pay it at the till (those sat in on the way out;
 * since item 1403 one fetching a takeaway for themselves too; a delivery's not, the platform pays the shop), and whether they have.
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
