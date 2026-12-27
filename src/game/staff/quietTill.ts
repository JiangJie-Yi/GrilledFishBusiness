// (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」 over a shot of the shop open at 23:17 with nobody in: the cashier
// and the manager sat at the till, the manager's hand on the tablet and his other by the register, as if ringing someone up) The counter
// between its bills: what its two do with nothing at the till, as a real izakaya's do in a dead hour. Before, with no one to serve, the
// chair's hands tapped at the register's keys two seconds in every seven (StaffFigure's `tapping`, whatever was on), the stool's were held
// one at the tablet and one by the register (till/paying's COUNTER_REST), and touched three to five of the tablet's dishes every six to
// twelve seconds (guestbar/register's spells, item 1409): busy for no one.
//
// Now their hands go to the till only for its work (a payment, a takeaway's bag, the phone, the till before the doors open, an order of
// the manager's on the tablet). Between, they sit easy, a look at the door, the clock or the room now and then, and a few small jobs, each
// now and then and never the same twice running: the counter before the register wiped once (the chair's, with the cloth the till's readied
// with), the change counted once with nobody in (the chair's: the drawer out, the notes and the big coins, as before the doors open), the
// change tray squared on its stand, the tablet looked at (the stool's: the orders, with customers in the room; with none, a touch or two and
// it's done). Customers in the room: readier, a job and a look sooner; nobody at all: long stretches of sitting still. Pure timing, as
// game/staff/tillPrep is: roasting/crewWalk keeps each seat's state, guestbar/register puts the hands where it says.
import { currencyNow, type Currency } from '@/data/currency'
import { emptyDrawer, type DrawerCash } from '@/game/money/till'
import { tabletEnd, type CounterSeat } from './counterCrew'
import { countLen, PREP_BEAT, WIPE_BOW, WIPE_STROKES } from './tillPrep'

/** what's going on at the till for one of its seats just now */
export type TillNow = {
  /** work at this seat: a payment, a takeaway's bag, the phone, the day's till before the doors open, the manager's order going in */
  job: boolean
  /** someone at the till or about to be: waiting to pay, the phone ringing */
  calls: boolean
  /** customers in the room (eating, waiting for their food, on the bench, come for a takeaway) and takeaways still being made */
  guests: number
}
/** the till's hour for a seat: at its work; between bills with customers in (service); nobody at all (quiet) */
export type TillHour = 'work' | 'service' | 'quiet'
export const tillHour = (n: TillNow): TillHour => (n.job || n.calls ? 'work' : n.guests > 0 ? 'service' : 'quiet')
/**
 * (item 1959) Whether those sat at the till are called to it this instant: someone paying (`paying`), how many are waiting to (`queue`), its phone ringing (`rings`), a takeaway's customer up at
 * it or on their way up for their bag (`bag`). Whatever they're at of their own (their phone, a few words, the TV) is dropped that very frame, and one nodding off wakes: nobody's left stood there
 * before them. None of the small jobs between are among them (quietStep's `held`: those wait till the phone's away)
 */
export const tillWants = (paying: boolean, queue: number, rings: boolean, bag: boolean) => paying || queue > 0 || rings || bag

/** the small jobs between bills; `rest`: none, sat easy */
export type QuietJob = 'wipe' | 'tray' | 'tablet' | 'count'
export type QuietAct = 'rest' | QuietJob
/** where a look round goes */
export type LookTo = 'door' | 'clock' | 'room'

/** each seat's small jobs: the chair the cloth along before the register, the change counted and the change tray; the stool the tablet and the
 * tray (the cloth and the drawer the chair's: one of them at it at a time) */
const JOBS: Record<CounterSeat, readonly QuietJob[]> = { chair: ['wipe', 'tray', 'count'], stool: ['tablet', 'tray'] }
export const jobsOf = (seat: CounterSeat) => JOBS[seat]
/** the change counted once in a quiet hour: the notes and the big coins in the drawer (tillPrep's count of the day's float before the doors open,
 * all of it: 19 s), ten of each, as they're left there: (item 1978) three compartments in any currency, so it takes as long in each */
export const QUIET_COUNTS: Readonly<Record<Currency, Readonly<DrawerCash>>> = {
  JPY: { ...emptyDrawer('JPY'), 1000: 10, 500: 10, 100: 10 },
  NTD: { ...emptyDrawer('NTD'), 500: 10, 50: 10, 10: 10 },
  USD: { ...emptyDrawer('USD'), 500: 10, 25: 10, 10: 10 },
}
export const quietCount = (cur: Currency = currencyNow()) => QUIET_COUNTS[cur]

/** the wipe's start and end: the hand down to the counter with the cloth, and up off it with it (s) */
export const WIPE_EDGE = 0.45
export const QUIET = {
  /** between two small jobs (the game's s: a second of it is a minute on the shop's clock at x1), with customers in the room and with nobody */
  gap: { service: [16, 34], quiet: [34, 75] } as Record<'service' | 'quiet', readonly [number, number]>,
  /** the first after the till's work (a payment just done, the doors just open): sat back a while before anything else */
  settle: [6, 14] as const,
  /** the counter wiped once: the hand down to it (WIPE_EDGE, the cloth put down under it), the cloth over the patch before the register, along to
   * its right and over that (tillPrep's patches 1 and 2), the cloth taken up (WIPE_EDGE) */
  wipe: 2 * PREP_BEAT.wipe + PREP_BEAT.shift + 2 * WIPE_EDGE,
  /** the change tray squared on its stand: the hand out to it (SQUARE_BEATS.out), a nudge (drawn back a little first, then in), and back */
  tray: 3.2,
  /** the change counted: the register's key, the drawer's compartments (quietCount), pushed home */
  count: countLen(QUIET_COUNTS.JPY),
  /** the tablet's touches: customers in (the orders), nobody (a look at it and it's done) */
  touches: { service: [3, 4], quiet: [1, 2] } as Record<'service' | 'quiet', readonly [number, number]>,
  /** a look round, sat easy: between two, and how long each */
  look: { service: [5, 11], quiet: [9, 20] } as Record<'service' | 'quiet', readonly [number, number]>,
  lookLen: [1.4, 2.6] as const,
}
/** where a look goes, by the hour: nobody in, mostly to the door (anyone coming?), the clock now and then; customers in, mostly the room */
const LOOKS: Record<'service' | 'quiet', readonly [LookTo, number][]> = {
  quiet: [['door', 0.55], ['clock', 0.25], ['room', 0.2]],
  service: [['room', 0.55], ['door', 0.3], ['clock', 0.15]],
}

/** a seat's quiet: what it's at (`t` s into it, `len` long, `n` the tablet's touches), the time till the next small job (`wait`), the last one
 * (not again next), a look round (where, how far into it, how long) and the time till the next, the hour it was last step, and `seq` (one more
 * each small job begun: the register starts a tablet's touches once for each), `lookSeq` (one more each look begun); `counted`, the change
 * counted (once for whoever's sat there) */
export type QuietState = { act: QuietAct; t: number; len: number; n: number; wait: number; last: QuietJob | null
  look: LookTo | null; lookT: number; lookLen: number; lookWait: number; hour: TillHour; seq: number; lookSeq: number; counted: boolean }

const span = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u
export const newQuiet = (r: () => number): QuietState => ({ act: 'rest', t: 0, len: 0, n: 0, wait: span(QUIET.settle, r()), last: null,
  look: null, lookT: 0, lookLen: 0, lookWait: span(QUIET.look.quiet, r()), hour: 'quiet', seq: 0, lookSeq: 0, counted: false })

function lookOf(hour: 'service' | 'quiet', u: number): LookTo {
  for (const [to, w] of LOOKS[hour]) { if (u < w) return to; u -= w }
  return LOOKS[hour][0][0]
}
/** how long a small job takes (the tablet's by its touches: counterCrew's tabletEnd) */
export const jobLen = (job: QuietJob, n = 0) => (job === 'wipe' ? QUIET.wipe : job === 'tray' ? QUIET.tray : job === 'count' ? QUIET.count : tabletEnd(n))

/**
 * A step of `dt` (the game's s) of a seat's quiet, its till's `hour` and its small jobs (jobsOf) now; `taken`: the small job the other seat's
 * at (not both at the tray at once). At work: whatever it was at is put down, no look round, and once the work's done it sits back a while
 * (QUIET.settle) before anything else. Between: sat easy, a look round now and then (none in the middle of a job), and a small job once
 * its wait is up and it's not in the middle of a look, never the one it did last; the change counted only with nobody in, and once. (item 1959) `held`:
 * at something of their own (their phone, a few words with someone): the job that's due waits, and is begun as soon as that's done
 */
export function quietStep(s: QuietState, dt: number, hour: TillHour, jobs: readonly QuietJob[], r: () => number, taken: QuietJob | null = null, held = false): QuietState {
  if (hour === 'work') {
    if (s.hour !== 'work') { s.act = 'rest'; s.t = 0; s.look = null }
    s.hour = 'work'
    return s
  }
  if (s.hour === 'work') { s.wait = span(QUIET.settle, r()); s.lookWait = span(QUIET.look[hour], r()) }
  // (customers come in: readier, the next job no later than a busy evening's gap)
  else if (hour === 'service' && s.hour === 'quiet') s.wait = Math.min(s.wait, span(QUIET.gap.service, r()))
  s.hour = hour
  if (s.act !== 'rest') {
    s.t += dt
    if (s.t < s.len) return s
    s.last = s.act; s.act = 'rest'; s.t = 0; s.len = 0; s.n = 0
    s.wait = span(QUIET.gap[hour], r())
    s.lookWait = Math.max(s.lookWait, span(QUIET.lookLen, r()))
    return s
  }
  if (s.look) {
    s.lookT += dt
    if (s.lookT >= s.lookLen) { s.look = null; s.lookT = 0; s.lookWait = span(QUIET.look[hour], r()) }
  } else if ((s.lookWait -= dt) <= 0) { s.look = lookOf(hour, r()); s.lookT = 0; s.lookLen = span(QUIET.lookLen, r()); s.lookSeq++ }
  s.wait -= dt
  if (s.wait > 0 || s.look || held) return s
  const pool = jobs.filter((j) => j !== s.last && j !== taken && (j !== 'count' || (hour === 'quiet' && !s.counted)))
  if (!pool.length) { s.wait = span(QUIET.settle, r()); return s }
  const job = pool[Math.min(pool.length - 1, Math.floor(r() * pool.length))]
  s.act = job; s.t = 0; s.seq++
  if (job === 'count') s.counted = true
  s.n = job === 'tablet' ? Math.round(span(QUIET.touches[hour], r())) : 0
  s.len = jobLen(job, s.n)
  return s
}

/** how far round to a look (0 sat as they are .. 1 turned to it), `t` s into one `len` long: round in LOOK_IN, held, back over LOOK_OUT, eased
 * at both ends (roasting/crewWalk eases what they look at along it) */
export const LOOK_IN = 0.4, LOOK_OUT = 0.55
export function lookK(t: number, len: number) {
  const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
  return ease(t / LOOK_IN) * (1 - ease((t - (len - LOOK_OUT)) / LOOK_OUT))
}

/** the change tray squared, `t` s into it: how far the hand's out to the tray (`reach`, 0 at rest .. 1 at its near edge) and the nudge
 * (`nudge`: a little drawn back first (-), then in (+), and settled back to its edge), eased; out over SQUARE_BEATS.out, the nudge, back */
export const SQUARE_BEATS = { out: 1, back: 1 } as const
export function squareAt(t: number, out: { reach: number; nudge: number }) {
  const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
  const len = QUIET.tray, mid = len - SQUARE_BEATS.out - SQUARE_BEATS.back
  out.reach = ease(t / SQUARE_BEATS.out) * (1 - ease((t - (len - SQUARE_BEATS.back)) / SQUARE_BEATS.back))
  const u = Math.min(1, Math.max(0, (t - SQUARE_BEATS.out) / mid))
  // (back a little as one takes hold of it, in, and a touch back as it's let go: a nudge, not a shove)
  out.nudge = u <= 0 || u >= 1 ? 0 : u < 0.25 ? -0.35 * Math.sin((u / 0.25) * Math.PI) : Math.sin(((u - 0.25) / 0.75) * Math.PI) * (1 - 0.3 * ((u - 0.25) / 0.75))
  return out
}

/** the counter wiped once, `t` s into it: whether the cloth's down under the hand (`cloth`), how far it's gone along from the first patch to the
 * second (`k`, eased: tillPrep's patches 1 and 2 before the register), and the stroke from side to side over the patch it's on (`along`, -1..1;
 * `across` in toward them at a stroke's two ends), as tillPrep's prepAt has its wiping */
export function wipeAt(t: number, out: { cloth: boolean; k: number; along: number; across: number }) {
  const B = PREP_BEAT
  out.k = 0; out.along = 0; out.across = 0
  out.cloth = t >= WIPE_EDGE && t < QUIET.wipe - WIPE_EDGE
  let u = t - WIPE_EDGE
  if (u <= 0) return out
  if (u >= 2 * B.wipe + B.shift) { out.k = 1; return out }
  if (u >= B.wipe && u < B.wipe + B.shift) { const a = (u - B.wipe) / B.shift; out.k = a * a * (3 - 2 * a); return out }
  if (u >= B.wipe + B.shift) { out.k = 1; u -= B.wipe + B.shift }
  out.along = Math.sin((u / B.wipe) * Math.PI * 2 * WIPE_STROKES)
  out.across = WIPE_BOW * out.along * out.along
  return out
}
