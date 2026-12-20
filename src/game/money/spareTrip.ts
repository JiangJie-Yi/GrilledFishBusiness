// (item 1503, Origin's own, the next step of item 1414) The cashier's trip to the spare money in the walnut stand's locked drawers, seen: the
// coins in the register's drawer running low, she takes a thousand (or more) out of it, turns round in her chair to the stand, has the key
// put in the left drawer's lock (the notes'), lays the note in there, has the key taken across to the right one (the coins'), takes up a
// handful of coins, has it locked again, turns back to the register and tips the coins into its cups. Item 1414 changed the money in the
// books at once, out of sight (bar's payIn); now it changes as her hand brings the coins out of the stand. The beats and their timing here;
// till/spareHands puts her hands where they say, the stand's drawers and their key go as game/money/spareDrawer has them.
import { coinsLow, noteToBreak, topUp, type DrawerCash } from './till'

/**
 * One trip's beats, in order: `take` the register's drawer out, a note picked up out of its compartment, the drawer pushed home; `turn`
 * round in the chair to the stand (the key sent for meanwhile); `open0` the key in the notes' drawer, turned, the drawer out (waited on:
 * the key's own steps); `note` the note laid on the bundles in it; `open1` the drawer pushed in, locked, the key across to the coins'
 * drawer, turned, it out (waited on); `scoop` a handful of coins taken up out of it; `shut` it pushed in and locked, the key back on its hook
 * (waited on); `back` turned back to the register; `pour` its drawer out, the coins tipped into its cups along the front; `close` it pushed
 * home, the hands back to rest.
 */
export const TRIP_PHASES = ['take', 'turn', 'open0', 'note', 'open1', 'scoop', 'shut', 'back', 'pour', 'close'] as const
export type TripPhase = (typeof TRIP_PHASES)[number]
/** how long each takes (the shop's seconds); the waits at most this long (they go on as soon as the drawers and the key are so) */
export const TRIP_S: Readonly<Record<TripPhase, number>> = { take: 1.3, turn: 0.7, open0: 2.4, note: 1.0, open1: 3.2, scoop: 1.2, shut: 2.6, back: 0.7, pour: 1.5, close: 0.6 }
/** the beats that wait on the key and the drawers (till/spareHands says when they're so), and how long at least each takes even then (the
 * hand's own reach to the lock and back, never a snap) */
export const TRIP_WAITS: ReadonlySet<TripPhase> = new Set(['open0', 'open1', 'shut'])
export const TRIP_WAIT_MIN = 0.45
/** how long the till's to have been quiet (nobody paying, no call, no bag) before she goes: not between one customer and the next in line */
export const TRIP_QUIET_S = 2
/** when in the trip the coins come out of the stand (into the books: the register's drawer as it'll be once they're in its cups), and when
 * in the pour they land in the register's cups (drawn there from then) */
export const COINS_OUT: { phase: TripPhase; k: number } = { phase: 'scoop', k: 0.55 }
export const COINS_IN: { phase: TripPhase; k: number } = { phase: 'pour', k: 0.45 }

/** a trip as it goes: the beat, the seconds into it, the notes she's taking (how many), and the drawer as it'll be after (the top-up) */
export type Trip = { phase: TripPhase; t: number; notes: number; drawer: DrawerCash; out: boolean }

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
}
/** whether she sets off for the stand now: a coin's cup low (item 1414's COIN_LOW), a note to change, sat there, the till quiet a while */
export const tripWanted = (s: TripNow) => s.seated && !s.counting && !s.keyBusy && s.quiet >= TRIP_QUIET_S && coinsLow(s.drawer) && noteToBreak(s.drawer) !== null

/** a trip begun from the drawer as it is: the notes she'll take and the drawer after (game/money/till's topUp); null with nothing to do */
export function startTrip(d: DrawerCash): Trip | null {
  const up = topUp(d)
  return up ? { phase: 'take', t: 0, notes: up.notes.length, drawer: up.drawer, out: false } : null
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
