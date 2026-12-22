/**
 * The night's shutting by who's still in, not by the clock alone (item 1842, the Commander's, 12-23: a busy night at x3, the day's sheet up at 07:13 and three
 * customers still in the till's line gone with it). As a real shop does it: whoever's sat on done is asked if they'd like the bill, the staff go home once the last
 * customer's out of the door, and the day's sheet comes up once the last of the staff is out of sight. The limits by the clock (items 339, 838) are for a window
 * that's put away: its timers go on, and nobody in the shop gets anywhere with no frame of it drawn. Measured with tests/e2e/_close1842.mjs.
 */
import { SEEN_MOST } from '@/game/guests/lastOrders'
import type { TakeoutOrder } from '@/game/guests/takeout'
import type { GuestView } from '@/game/types'

/** with no frame of the shop drawn for this long (ms), it isn't on the screen: the window's hidden, or the 3D view's lost for the moment (a glance at another
 * window's not that: the staff were sent home over the heads of those still in) */
export const UNSEEN_MS = 20000
/** whether it's on the screen, its last frame drawn at `drawnAt` (both performance.now()'s) */
export const seenNow = (now: number, drawnAt: number) => now - drawnAt < UNSEEN_MS

/** a beat with everyone gone before the day's sheet comes up (ms); and the longest it waits for those on their way out: put away, by the wall's clock (ms) or the
 * game's minutes, whichever's first; on the screen, the game's minutes with no customer in and nobody at anything any more (only someone stuck takes it) */
export const OVER_BEAT_MS = 1500, UNSEEN_OUT_MS = 40000, UNSEEN_OUT_MIN = 45, SEEN_OUT_MIN = 60
/** and on the screen, whatever's on, the game's minutes past closing further than any night goes: the last customer seen out at the latest (SEEN_MOST), and a worn-out
 * server on their own to close up after them, at half pace (at SEEN_MOST itself, one still at the sink with the last pairs was gone from it as the sheet came up) */
export const SHUT_MOST = SEEN_MOST + 180
/**
 * Whether the night's over and the day's sheet comes up: nobody left in sight for a beat (`bare`, ms: no staff on their way out, and on the screen no customer
 * either); or it's been put away (`away` ms, `awayMin` the game's minutes) as long as those on their way out were ever given; or on the screen, those going have
 * been at it `since` of the game's minutes (from when the last of them was done with what they were at), or it's `late` past closing, further than any night goes
 */
export function nightOver({ bare, seen, since, away, awayMin, late }: { bare: number; seen: boolean; since: number; away: number; awayMin: number; late: number }) {
  if (bare > OVER_BEAT_MS) return true
  return seen ? since >= SEEN_OUT_MIN || late >= SHUT_MOST : away > UNSEEN_OUT_MS || awayMin >= UNSEEN_OUT_MIN
}

/** who's asked next if they'd like the bill: of those done and still sat (`since`, when they were done), the one longest at it who hasn't been (`asked`); none, null */
export function askNext<T extends { id: number; since: number }>(sat: readonly T[], asked: ReadonlySet<number>): T | null {
  let first: T | null = null
  for (const s of sat) if (!asked.has(s.id) && (!first || s.since < first.since)) first = s
  return first
}

/** by one asked: how long the server stands there (seconds at their pace), and how far over they bow with it (radians, askBow's share of it) */
export const ASK_S = 2.4, ASK_LEAN = 0.24
const BOW_DOWN = 0.4, BOW_HELD = 0.9, BOW_UP = 0.6
/** how far into the bow `t` seconds into it, 0 to 1: down as the words begin, held, and up again before they go on */
export function askBow(t: number) {
  const k = t < BOW_DOWN ? t / BOW_DOWN : t < BOW_DOWN + BOW_HELD ? 1 : 1 - (t - BOW_DOWN - BOW_HELD) / BOW_UP
  const c = Math.min(1, Math.max(0, k))
  return c * c * (3 - 2 * c)
}

/** closing up, someone in sight who's got nowhere for this long (the game's minutes: held where they are, and not in a line that's moving) is let by whatever holds
 * them; and for how long (the next wait they come to's a new one). Nobody's taken off the screen for being stuck */
export const STUCK_MIN = 10, LET_BY_MIN = 4
/** one of them: how long they've got nowhere (`t`), how far they'd got as last looked at (`mark`), how much longer they're let by (`by`) */
export type Stuck = { t: number; mark: number; by: number }
export const newStuck = (): Stuck => ({ t: 0, mark: NaN, by: 0 })
/** any less than this isn't getting anywhere */
const STILL = 1e-4
/**
 * One of them `dt` on (the game's minutes): `mark` how far they've got (their own way's time, the same as long as they're held), `moving` whether what they wait
 * on's getting somewhere (the till's line; another let by). True while they're let by whatever holds them, `by` at its full LET_BY_MIN the moment that begins
 */
export function stuckStep(s: Stuck, dt: number, mark: number, moving: boolean) {
  if (s.by > 0) { s.by -= dt; s.t = 0; s.mark = mark; return s.by > 0 }
  s.t = moving || !(Math.abs(mark - s.mark) < STILL) ? 0 : s.t + dt
  s.mark = mark
  if (s.t < STUCK_MIN) return false
  s.t = 0
  s.by = LET_BY_MIN
  return true
}

// ---- the closing up shared out, and begun with the last of them still eating

/**
 * Whether the floor winds the bar up with customers in yet: from the last orders, nobody more given a seat, or the shop shut by hand at any hour, till it's left (the
 * rest of it done then); taken back by hand, no longer. It all waited for the last of them to go, and then went one job after another, by two: the last customer out
 * at 05:26, the day's sheet at 07:20
 */
export const windsUp = ({ open, leaving, last, closing }: { open: boolean; leaving: boolean; last: boolean; closing: boolean }) => open && !leaving && (last || closing)

/** how much quicker they go about it than the rest of the night's work, their steps with it (their own pace yet: a worn-out one's is half); not the serving, the asking or the till */
export const CLOSE_PACE = 1.25

/** the rounds along the bar, in the order they're set off on: what was left at the places (the plates, the bowls); the places' own things (the pairs, the rests, the soy dishes) and the
 * baskets' tissues, to the sink; the stools; the aisle swept behind those that are in; the papers */
export const ROUNDS = ['plates', 'sets', 'stools', 'sweep', 'papers'] as const
export type Round = (typeof ROUNDS)[number]
/** for each, how many places are ready for it with nobody on them; how many will be once whoever's at what goes before it there is done (`soon`); and how many are still to come: a customer
 * there yet, or what goes before it not begun on */
export type RoundNow = { ready: number; soon: number; toCome: number }
export type BarNow = Record<Round, RoundNow>
const none = (): RoundNow => ({ ready: 0, soon: 0, toCome: 0 })
export const newBarNow = (): BarNow => ({ plates: none(), sets: none(), stools: none(), sweep: none(), papers: none() })
/** a place at the bar as those rounds see it: `kept`, someone's there yet (sat, at the toilet, just up from their stool), `eating`, or waiting on their food; `left`, what the last of them left
 * on it still there, `free`, to be taken up now, `clearing`, a server at it or their tray down by it; its pair, rest or soy dish on it (`things`, `dish` the dish), something in the basket by it
 * (`basket`, at the first of the two that share one), its paper down; its stool left out or turned; its stretch of the aisle swept, and mopped; the round another of the floor's on it for (`on`) */
export type PlaceNow = { kept: boolean; eating: boolean; left: boolean; free: boolean; clearing: boolean; things: boolean; dish: boolean; basket: boolean; paper: boolean; stool: boolean; swept: boolean; mopped: boolean; on: Round | null }
export const newPlaceNow = (): PlaceNow => ({ kept: false, eating: false, left: false, free: false, clearing: false, things: false, dish: false, basket: false, paper: false, stool: false, swept: false, mopped: false, on: null })
/** whether a stretch of the aisle's kept from being swept by someone there or eating near by along the same counter (its places `from` to `to`, not itself) */
export function sweepOff(at: readonly PlaceNow[], s: number, from: number, to: number) {
  for (let i = from; i < to; i++) if (at[i].kept && keepsSweepOff(Math.abs(i - s), at[i].eating)) return true
  return false
}
/** which of its rounds a place is ready for (the counters' places `from` to `to` it's one of): the plates first; its pair, rest and dish once those are off it, and a basket's tissues once
 * both its places are done with; the stool once whoever had it is gone; its stretch swept once the crumbs are off the bar and the stool's in; its paper once the dish is off it */
export function readyFor(at: readonly PlaceNow[], s: number, from: number, to: number, r: Round): boolean {
  const p = at[s], clear = !p.kept && !p.left && !p.clearing
  if (p.on === r) return false
  switch (r) {
    case 'plates': return !p.kept && p.free
    case 'sets': return clear && (p.things || (p.basket && !(s + 1 < to && at[s + 1].kept)))
    case 'stools': return !p.kept && p.stool
    case 'sweep': return !p.swept && clear && !p.stool && !sweepOff(at, s, from, to)
    case 'papers': return p.paper && clear && !p.dish
  }
}
/** whether a round's still wanted at a place, now or later on */
const wantedAt = (p: PlaceNow, r: Round) => r === 'plates' ? p.kept || (p.left && !p.clearing) : r === 'sets' ? p.things || p.basket : r === 'stools' ? p.kept || p.stool : r === 'sweep' ? !p.swept : p.paper
/** how the bar stands for each round, `perCounter` how many places each counter has (numbered on from one to the next); `out` filled in. What another's at a place for isn't counted there; the
 * settings and the stools are gone on with from one place to the next by whoever's on one of them */
export function tally(at: readonly PlaceNow[], perCounter: readonly number[], out: BarNow): BarNow {
  let setting = false, pushing = false
  for (const p of at) { if (p.on === 'sets') setting = true; else if (p.on === 'stools') pushing = true }
  for (const r of ROUNDS) out[r].ready = out[r].soon = out[r].toCome = 0
  let from = 0
  for (const n of perCounter) {
    const to = Math.min(at.length, from + n)
    for (let s = from; s < to; s++) {
      const p = at[s], full = p.left || p.clearing, taking = full && (p.clearing || p.on === 'plates')
      for (const r of ROUNDS) {
        if (readyFor(at, s, from, to, r)) { out[r].ready++; continue }
        if (p.on === r || !wantedAt(p, r)) continue
        const soon = !p.kept && (r === 'sets' ? taking : r === 'sweep' ? (!full || taking) && (!p.stool || pushing) && !sweepOff(at, s, from, to) : r === 'papers' && (!full || taking) && (!p.dish || setting))
        if (soon) out[r].soon++; else out[r].toCome++
      }
    }
    from = to
  }
  return out
}
/** a round's set off on with this many places ready for it, or once the first of them's waited this long (the game's minutes), or with no more to come but what's being seen to now: the way out
 * and back, and the sink or the stock room at the end of it, take as long for one place as for eight. The settings, washed and put away, and the sweep, its broom fetched, wait for half the bar */
export const ROUND_LEAST: Readonly<Record<Round, number>> = { plates: 3, sets: 4, stools: 3, sweep: 4, papers: 3 }
export const ROUND_WAIT: Readonly<Record<Round, number>> = { plates: 12, sets: Infinity, stools: 12, sweep: Infinity, papers: 12 }
export const roundDue = (r: Round, { ready, toCome }: RoundNow, waited: number) => ready > 0 && (toCome <= 0 || ready >= ROUND_LEAST[r] || waited >= ROUND_WAIT[r])
/** since when (the game's minute) there's been a place ready for each */
export type RoundSince = Partial<Record<Round, number>>
/** the round to set off on now, of those they `can` (the first due); `since` kept up as it's asked; null, none yet */
export function nextRound(bar: BarNow, since: RoundSince, now: number, can: (r: Round) => boolean): Round | null {
  let go: Round | null = null
  for (const r of ROUNDS) {
    const b = bar[r]
    if (b.ready <= 0) { since[r] = undefined; continue }
    const from = (since[r] ??= now)
    if (!go && roundDue(r, b, now - from) && can(r)) go = r
  }
  return go
}
/** whether there's anything of it left for someone to stay for, of the rounds they `could` take on: to do now, or as soon as another's done with what goes before it. What never comes to be
 * ready keeps nobody in */
export const barLeft = (bar: BarNow, could: (r: Round) => boolean) => ROUNDS.some((r) => bar[r].ready + bar[r].soon > 0 && could(r))

/** whether one of the floor's servers may set off on a round of it (`others`, how many of the rest are on one; `hands`, how many servers there are): with anyone still to be served, a diner
 * or a takeaway, one of them's kept for that */
export const mayWindUp = (toServe: boolean, others: number, hands: number) => !toServe || others + 1 < hands

type Owed = Partial<Pick<TakeoutOrder, 'ready' | 'handed' | 'gone' | 'over' | 'sorry'>>
const going = (o: Owed) => !o.handed && !o.gone && !o.over && !o.sorry
/** whether there's food to make or to carry out yet: a diner with some of theirs still to come, a takeaway not all packed; and whether the floor's wanted for anyone: for that, or a takeaway to
 * be handed over */
export function foodToCome(guests: readonly Pick<GuestView, 'seat' | 'state' | 'items' | 'ate'>[], orders: readonly Owed[]) {
  for (const g of guests) if (g.seat !== undefined && (g.state === 'waiting' || (g.state === 'eating' && g.items > g.ate.length))) return true
  for (const o of orders) if (!o.ready && going(o)) return true
  return false
}
export function toServe(guests: readonly Pick<GuestView, 'seat' | 'state' | 'items' | 'ate'>[], orders: readonly Owed[]) {
  for (const o of orders) if (going(o)) return true
  return foodToCome(guests, orders)
}

/** a stretch of the aisle's swept with customers in yet only this many places or more from anyone still eating along the same counter; beside one who's done, or waiting to pay, it may be */
export const SWEEP_OFF = 2
/** whether someone sat `gap` places from it keeps a stretch from being swept (0, their own) */
export const keepsSweepOff = (gap: number, eating: boolean) => gap === 0 || (eating && gap < SWEEP_OFF)
/** whether a stretch swept is to be mopped now, nobody there nor eating near by; how many are */
export const mopFor = (at: readonly PlaceNow[], s: number, from: number, to: number) => at[s].swept && !at[s].mopped && !at[s].kept && !sweepOff(at, s, from, to)
export function toMop(at: readonly PlaceNow[], perCounter: readonly number[]) {
  let n = 0, from = 0
  for (const k of perCounter) {
    for (let s = from; s < Math.min(at.length, from + k); s++) if (mopFor(at, s, from, Math.min(at.length, from + k))) n++
    from += k
  }
  return n
}
/** the aisle mopped behind the sweep by whoever swept it, the mop taken out as the broom's put back: with this many stretches of it or more to do, and time for it, before closing or with this
 * many still sat past it. Not with the last of them going, nor the staff: it keeps nobody in */
export const MOP_LEAST = 4, MOP_SAT = 3
export const mopsAfter = (ready: number, sat: number, closing: boolean) => ready >= MOP_LEAST && (!closing || sat >= MOP_SAT)
/** sweeping as they go along the aisle, how much of their walk they go at (one place to the next took a stop at each, two and a half of the game's minutes of it); and how long they're
 * at it where the way ends (their pace's seconds) */
export const SWEEP_WALK = 0.26, SWEEP_END_S = 0.9
/** and the mop along it, slower, its head over all of the boards (3.2 s stood at each place's stretch, before) */
export const MOP_WALK = 0.18, MOP_END_S = 1.2

/** a drink of their own before they go home (item 1300) only with the shop shut no longer than this (the game's minutes): it's not to keep the rest of them waiting */
export const SIP_BY_MIN = 35
export const sipsBeforeHome = (late: number) => late >= 0 && late < SIP_BY_MIN

/** the night's bag out to the dumpster: the stock keeper sets off with it once the shop's shut, nobody's sat at the bar and the last of their plates have been scraped into the bin; at the
 * latest as the staff go home. (With the shop empty first and everything else done, he was an hour and a quarter at it after the last customer) */
export const bagGoesOut = ({ closing, leaving, sat, scraps }: { closing: boolean; leaving: boolean; sat: number; scraps: number }) => leaving || (closing && sat === 0 && scraps === 0)
