// A payment at the till beyond bar's TILL_STATE (item 1409): the carrier, the invoice, and who at the counter is at it. GuestBar3D's customers'
// loop settles it as each steps up and moves it on; guestbar/register draws it and puts the hands to it; the register's keys, the tablet, the
// reader and the crew follow it.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { invoiceTimes, payK, type InvoiceTimes } from '@/game/money/invoice'
import { payTimes } from '@/game/money/till'
import { changeSeen, changing, manned, payPace, seatFor, type CounterSeat } from '@/game/staff/counterCrew'
import { strainPace } from '@/game/staff/nerve'
import { newQuiet, type QuietState } from '@/game/staff/quietTill'
import { printSlip, RECEIPT } from '@/game/money/receipts'
import { cashierIn, PRINTER, setPrinter, SUPPLIES, TILL_STATE } from '@/shops/grill/bar'
import { CREW_ROLES } from '@/game/world/shopState'

/**
 * The payment now (`u` its own time from as they stepped up, below 0 nobody paying: TILL_STATE.k is the same with the scan's time out,
 * game/money/invoice's payK). Settled as they step up, the same to its end: whether their invoice goes onto their phone (`carrier`) and
 * whether it's printed on paper (`paper`: no carrier, and paper to be had), how many are at the counter (`crew`) and whose payment it is
 * (`seat`). `n`: how many invoices the shop's given so far, the number of the one this payment's
 */
export const PAYING = keep(import.meta.hot, 'PAYING', { u: -1, carrier: false, paper: false, crew: 1, seat: 'chair' as CounterSeat, n: 0,
  /** this payment's slip has come off the roll (once, as it begins to print: slipOut) */
  printed: false,
  /** (item 1545) at a still moment in it now: the bill rung up, their money not out yet, both hands idle (guestbar/register, each frame): a call that's
   * rung on meanwhile may be taken up (till/phoneState) */
  still: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __paying: PAYING })

/** paper to be had: some left on the roll in the machines, or a spare roll (fewer than 0 of them: no end) */
const paperIn = () => PRINTER.slips >= 1 || SUPPLIES.has(RECEIPT) !== 0
/** one steps up to pay: what's settled for it */
export function stepUp(carrier: boolean, card: boolean) {
  const stool = stoolIn()
  PAYING.carrier = carrier
  PAYING.paper = !carrier && paperIn()
  PAYING.crew = (cashierIn() ? 1 : 0) + (stool ? 1 : 0)
  PAYING.seat = seatFor(card ? 'card' : 'cash', stool)
  PAYING.printed = false
  PAYING.n++
}
/** when things happen in the payment now */
export const payingTimes = (): Readonly<InvoiceTimes> => invoiceTimes(TILL_STATE.card, PAYING.paper)
/** the payment's own time, and the paying's (till's `k`) with it */
export function payAt(u: number) {
  PAYING.u = u
  TILL_STATE.k = u < 0 ? -1 : payK(u, PAYING.carrier)
}
/** the register's drawer out before whoever's in the chair, or just about to be */
export const drawerNear = () => {
  const T = payTimes(true)
  return TILL_STATE.drawer > 0 || (!TILL_STATE.card && TILL_STATE.k > T.payIn - 0.08 && TILL_STATE.k < T.drawerShut)
}
/** a slip off the roll (game/money/receipts): a spare roll put in from the stock when it's run out; false with none spare (no paper) */
export function slipOff() {
  const spares = SUPPLIES.has(RECEIPT)
  const r = printSlip(PRINTER.slips, spares < 0 ? Infinity : spares)
  if (r.changed) SUPPLIES.take(RECEIPT, 1)
  setPrinter(r.roll)
  return r.printed
}

/**
 * The second at the counter (game/staff/counterCrew), on the low stool behind the tablet: their hands at a payment by card and how they turn and
 * lean to it, as bar's PAY_HANDS are the chair's (guestbar/register puts them there); and when someone was last sat there (performance.now():
 * roasting/crewWalk, staff/Boss), as bar's TAKEOUT_STAND.cashierAt is the chair's
 */
export const STOOL_HANDS = { on: false, left: new THREE.Vector3(), right: new THREE.Vector3(), turn: 0, lean: 0, arm: 0 }
/** where one's hands rest at the counter, sat with nothing to do (the world; `on` once guestbar/register's put them there): the owner's in either seat (at
 * his sides, one was in whoever sat next to him and went through the marble's edge as he turned round), the second's on the stool, the same as they bow and
 * speak (held out before them, they went down with it, up to 2.1 cm into the marble) */
export const COUNTER_REST: Record<CounterSeat, { on: boolean; left: THREE.Vector3; right: THREE.Vector3 }> = {
  chair: { on: false, left: new THREE.Vector3(), right: new THREE.Vector3() }, stool: { on: false, left: new THREE.Vector3(), right: new THREE.Vector3() },
}
/**
 * (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」) each counter seat between its bills (game/staff/quietTill): its quiet,
 * stepped by whoever of the crew is sat there (roasting/crewWalk; `who` whose it is, someone new sat down starts afresh), and their hands at
 * its small job as guestbar/register puts them (the world; `on` while it says, `seen` when it last did, performance.now()) with how far they
 * lean and are turned to it (as roasting/crewWalk's payTurn); `work` when the register last had the stool's tablet at real work (an order of
 * the manager's, the day's menu before the doors open); their look about as it's turned to (shopState's STAFF_GAZE, this one kept: eased
 * round to it and back, `lx`, `lz` where it's to, the world's) and the last of them begun (QuietState's lookSeq)
 */
export type QuietSeat = { q: QuietState; who: string; on: boolean; left: THREE.Vector3; right: THREE.Vector3; lean: number; turn: number; seen: number
  work: number; gaze: { x: number; z: number; from: number; until: number }; lx: number; lz: number; looked: number }
const quietSeat = (): QuietSeat => ({ q: newQuiet(Math.random), who: '', on: false, left: new THREE.Vector3(), right: new THREE.Vector3(), lean: 0, turn: 0,
  seen: -1e9, work: -1e9, gaze: { x: 0, z: 0, from: 0, until: 0 }, lx: 0, lz: 0, looked: -1 })
export const QUIET_TILL = keep(import.meta.hot, 'QUIET_TILL', { chair: quietSeat(), stool: quietSeat() } as Record<CounterSeat, QuietSeat>)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __quietTill: QUIET_TILL })
/** the cashiers on tonight, whose seat's whose (roasting/crewWalk, while they're on the list, in yet or not): the owner's is what's left of the two */
export const COUNTER_CREW = keep(import.meta.hot, 'COUNTER_CREW', new Map<string, CounterSeat>())
/** (item 1549) the manager's order just put through (app/domains/shopSim's rounds): his id and when (performance.now()); on the stool he's at the tablet to it
 * at once (guestbar/register) */
export const BUYING = keep(import.meta.hot, 'BUYING', { who: '', at: -1e9 })
/** who's sat at the counter's places, for whose words are said there (a figure's id: '' nobody yet) */
export const COUNTER_WHO = keep(import.meta.hot, 'COUNTER_WHO', { chair: '', stool: '', stoolAt: -1e9 })
export const stoolIn = () => performance.now() - COUNTER_WHO.stoolAt < 800
/** (item 1549) the manager sat at the counter just now (his id; '' he isn't): what comes in is looked over by him there */
export const managerSat = (): string => (stoolIn() && CREW_ROLES.get(COUNTER_WHO.stool) === 'manager' ? COUNTER_WHO.stool
  : cashierIn() && CREW_ROLES.get(COUNTER_WHO.chair) === 'manager' ? COUNTER_WHO.chair : '')
/** when whoever's in the chair last asked to be let by (performance.now(): off with the shop open, sat till the stool's free, then on their way behind it,
 * no wider than one): whoever's on the stool gets down off it, done with what they're at (roasting/crewWalk, staff/Boss) */
export const COUNTER_BY = { askedAt: -1e9 }
export const askedBy = () => performance.now() - COUNTER_BY.askedAt < 300
/** (item 1902) the counter changing over (game/staff/counterCrew's changing; roasting/crewWalk, each frame of it) */
export const CHANGE_OVER = { at: -1e9, from: -1e9 }
export const overNow = () => changeSeen(CHANGE_OVER, performance.now())
export const changingOver = () => changing(CHANGE_OVER, performance.now())
/** (item 1546; item 1413) how far out the low stool is (game/staff/counterCrew's stoolTuck: 0 in under the counter's top, as it's left with nobody on it .. 1
 * out where it's sat on), and when someone's hand was last on it (performance.now()): whoever's to sit on it pulls it out and pushes it back in once they're off
 * it (roasting/crewWalk, staff/Boss); guestbar/register draws it so. The chair's way off is beside it, so the one in the chair waits while it's being moved */
export const TILL_STOOL_OUT = keep(import.meta.hot, 'TILL_STOOL_OUT', { k: 0, at: -1e9 })
/** (item 1859) where the till's chair is (game/staff/counterCrew's chairAt: 0 in under the counter's top, 1 pulled out, 2 sat on at the counter), and when whoever's
 * getting on it or off it last had it there (performance.now()): theirs to move while they are; else out with someone on it (bar's cashierIn), or, left out
 * (its sitter taken up off it, gone from the room), in under the counter again. guestbar/register draws it so */
export const TILL_CHAIR_OUT = keep(import.meta.hot, 'TILL_CHAIR_OUT', { k: 0, at: -1e9 })
export const holdChair = (k: number) => { TILL_CHAIR_OUT.k = k; TILL_CHAIR_OUT.at = performance.now() }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tillChair: TILL_CHAIR_OUT })
export const stoolBusy = () => performance.now() - TILL_STOOL_OUT.at < 300
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tillStool: TILL_STOOL_OUT })
/** (item 1914) who has it of a customer wanting their money back: the manager, sat there; else whoever's in the chair ('' nobody) */
export const hearsCross = () => managerSat() || (cashierIn() ? COUNTER_WHO.chair : '')
/** how long a payment takes them: by how many are at the counter, the longer with whoever's taking it rattled (game/staff/nerve) */
export const paceAtTill = () => payPace(PAYING.crew) / strainPace(PAYING.seat === 'stool' ? COUNTER_WHO.stool : COUNTER_WHO.chair)
/** whether someone's sat who takes a payment by card, or one by cash (game/staff/counterCrew) */
export const takesPay = (card: boolean) => manned(card ? 'card' : 'cash', cashierIn(), stoolIn())
