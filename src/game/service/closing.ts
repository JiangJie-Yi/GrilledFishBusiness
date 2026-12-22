/**
 * The night's shutting by who's still in, not by the clock alone (item 1842, the Commander's, 12-23: a busy night at x3, the day's sheet up at 07:13 and three
 * customers still in the till's line gone with it). As a real shop does it: whoever's sat on done is asked if they'd like the bill, the staff go home once the last
 * customer's out of the door, and the day's sheet comes up once the last of the staff is out of sight. The limits by the clock (items 339, 838) are for a window
 * that's put away: its timers go on, and nobody in the shop gets anywhere with no frame of it drawn. Measured with tests/e2e/_close1842.mjs.
 */
import { SEEN_MOST } from '@/game/guests/lastOrders'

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
