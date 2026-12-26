// (item 1503, Origin's own, the next step of item 1414) The cashier's trip to the spare money in the walnut stand's drawers, seen: the coins
// in the register's drawer running low, she takes a thousand (or more) out of it, turns round in her chair to the stand, pulls out the right
// drawer (the coins'; item 1639 keeps it unlocked through her shift, the key left in its lock), lays the note in there, takes up a handful of
// coins, pushes it in again, turns back to the register and tips the coins into its cups. Item 1414 changed the money in the books at once,
// out of sight (bar's payIn); now it changes as her hand brings the coins into the register. Item 1639's own trips, made in the middle of a
// payment (the change wanted then: a note changed for coins at the right drawer, or a big note for smaller ones at the left, which has the
// key taken across to it, and is locked again at once after), are already in the books: she makes them as she's free after, the same way.
// The beats and their timing here; till/spareHands puts her hands where they say, the drawers and their key go as game/money/spareDrawer has
// them.
import { currencyNow, type Currency } from '@/data/currency'
import { spareNotesOf, topUpFromSpare, type Spare } from './spareCash'
import { coinsLow, noteToBreak, type Denom, type DrawerCash } from './till'

/**
 * One trip's beats, in order: `take` the register's drawer out, a note picked up out of its compartment, the drawer pushed home; `turn` round
 * in the chair to the stand; `open` the drawer pulled out by its front (waited on: the left one has the key brought across to it and turned
 * first); `note` the note laid on the money in it; `scoop` a handful taken up out of it (coins, or the left one's smaller notes); `shut` the
 * drawer pushed in (waited on: the left one locked again and the key back in the right one's lock); `back` turned back to the register; `pour`
 * its drawer out, the coins tipped into its cups along the front (or the notes laid in their compartment); `close` it pushed home, the hands
 * back to rest.
 */
export const TRIP_PHASES = ['take', 'turn', 'open', 'note', 'scoop', 'shut', 'back', 'pour', 'close'] as const
export type TripPhase = (typeof TRIP_PHASES)[number]
/** how long each takes (the shop's seconds); the waits at most this long (they go on as soon as the drawers and the key are so) */
export const TRIP_S: Readonly<Record<TripPhase, number>> = { take: 1.3, turn: 0.7, open: 2.4, note: 1.0, scoop: 1.2, shut: 2.4, back: 0.7, pour: 1.5, close: 0.6 }
/** the beats that wait on the key and the drawers (till/spareHands says when they're so), and how long at least each takes even then (the
 * hand's own reach to the drawer's front and its pull, never a snap) */
export const TRIP_WAITS: ReadonlySet<TripPhase> = new Set(['open', 'shut'])
export const TRIP_WAIT_MIN = 0.45
/** how long the till's to have been quiet (nobody paying, no call, no bag) before she goes: not between one customer and the next in line */
export const TRIP_QUIET_S = 2
/** when in the trip what she's brought back lands in the register (into the books then: a top-up of her own, not one of a payment's) */
export const COINS_IN: { phase: TripPhase; k: number } = { phase: 'pour', k: 0.45 }
/** when in the scoop it's in her hand */
export const COINS_OUT: { phase: TripPhase; k: number } = { phase: 'scoop', k: 0.55 }
/** the most notes one trip takes (a payment's few changes at the same drawer made as one) */
export const TRIP_NOTES_MOST = 4

/** a trip as it goes: the beat, the seconds into it; the drawer she goes to (0 the notes', the left; 1 the coins', the right), the notes she
 * takes there (how many, and the first of them), and whether it's in the books already (a payment's own, item 1639) or is to be as the coins
 * land in the register (her own top-up) */
export type Trip = { phase: TripPhase; t: number; drawer: 0 | 1; notes: number; note: Denom; paid: boolean }

/** what the till's like just now, for whether she sets off */
export type TripNow = {
  /** the register's drawer */
  drawer: DrawerCash
  /** a staff cashier sat in the till's chair (not the owner, not a stand-in on their feet) */
  seated: boolean
  /** how long nobody's been paying at the chair, nor on the phone, nor with a bag (s) */
  quiet: number
  /** the key ring in the player's hand, or a drawer of the stand open by the player's doing */
  keyBusy: boolean
  /** the owner taking the drawer up after closing, or the till being got ready before the doors open */
  counting: boolean
  /** (item 1842) from the last orders on, a customer up from the bar on their way to pay, or in line for it: they're seen to first. (She set off two seconds after the one before had paid, the next
   * stood at the step till she was back: 6 to 8 of the game's minutes a trip, the last customer's among them, everyone waited on) */
  coming?: boolean
}
/** whether she can set off for the stand now: sat there, the till quiet a while, nobody else at the drawers (nor on their way to pay, closing up) */
export const tripFree = (s: TripNow) => s.seated && !s.counting && !s.keyBusy && !s.coming && s.quiet >= TRIP_QUIET_S
/** whether she sets off to top the coins up: free, a coin's cup low (item 1414's COIN_LOW), a note to change */
export const tripWanted = (s: TripNow) => tripFree(s) && coinsLow(s.drawer) && noteToBreak(s.drawer) !== null

/** a trip of her own begun from the till as it is (the coins' drawer): the notes she'll take (topUpFromSpare); null with nothing to do or
 * no coins left there */
export function startTrip(d: DrawerCash, spare: Spare): Trip | null {
  const up = topUpFromSpare(d, spare), note = noteToBreak(d)
  return up && note !== null ? { phase: 'take', t: 0, drawer: 1, notes: up.notes, note, paid: false } : null
}
const NOTE_TO_COINS: Readonly<Record<Currency, Denom>> = { JPY: 1000, NTD: 100, USD: 500 }
/** (item 1639) the next of a payment's own trips, made as she's free: the first waiting, and as many after it at the same drawer as there are
 * (one trip for them all, TRIP_NOTES_MOST at most), taken off `queue`; null with none. In her hand the note she'd take there: a small one to the
 * coins, the biggest to the notes */
export function tripFromQueue(queue: (0 | 1)[], cur: Currency = currencyNow()): Trip | null {
  if (!queue.length) return null
  const drawer = queue[0]
  let notes = 0
  while (queue.length && queue[0] === drawer && notes < TRIP_NOTES_MOST) { queue.shift(); notes++ }
  return { phase: 'take', t: 0, drawer, notes, note: drawer ? NOTE_TO_COINS[cur] : spareNotesOf(cur)[0], paid: true }
}

/** the trip `dt` seconds (the shop's) on: `ready` whether the drawers and the key are as its wait wants (only asked at the waits); null once
 * it's done. Moves `tr` itself on (and says so), a beat at a time */
export function tripTick(tr: Trip, dt: number, ready: boolean): Trip | null {
  tr.t += dt
  for (;;) {
    const i = TRIP_PHASES.indexOf(tr.phase), len = TRIP_S[tr.phase]
    const over = TRIP_WAITS.has(tr.phase) ? (ready && tr.t >= TRIP_WAIT_MIN) || tr.t >= len : tr.t >= len
    if (!over) return tr
    if (i === TRIP_PHASES.length - 1) return null
    tr.t = TRIP_WAITS.has(tr.phase) ? 0 : tr.t - len
    tr.phase = TRIP_PHASES[i + 1]
    ready = false
  }
}
/** how far into its beat a trip is (0 .. 1; a wait's against its least time, its hands there by then) */
export const tripK = (tr: Trip) => Math.min(1, tr.t / (TRIP_WAITS.has(tr.phase) ? TRIP_WAIT_MIN : TRIP_S[tr.phase]))
/** whether the trip's past a moment of it (a beat and how far into it) */
export function tripPast(tr: Trip, at: { phase: TripPhase; k: number }) {
  const i = TRIP_PHASES.indexOf(tr.phase), j = TRIP_PHASES.indexOf(at.phase)
  return i > j || (i === j && tripK(tr) >= at.k)
}
/** about how long till a trip's done (s), its waits taken as their least: for those coming to pay, who wait in line till then */
export function tripLeft(tr: Trip) {
  const i = TRIP_PHASES.indexOf(tr.phase)
  let left = Math.max(0, (TRIP_WAITS.has(tr.phase) ? TRIP_WAIT_MIN : TRIP_S[tr.phase]) - tr.t)
  for (let j = i + 1; j < TRIP_PHASES.length; j++) left += TRIP_WAITS.has(TRIP_PHASES[j]) ? TRIP_WAIT_MIN : TRIP_S[TRIP_PHASES[j]]
  return left
}
/** the least a trip takes, every wait over at once (s) */
export const TRIP_LEAST = TRIP_PHASES.reduce((a, p) => a + (TRIP_WAITS.has(p) ? TRIP_WAIT_MIN : TRIP_S[p]), 0)
/** the most it can take, every wait to its end (s) */
export const TRIP_MOST = TRIP_PHASES.reduce((a, p) => a + TRIP_S[p], 0)
