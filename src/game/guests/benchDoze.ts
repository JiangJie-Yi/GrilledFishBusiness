import { drinksAlcohol, kindOf, type GuestKind } from '@/data/guests'
import { keep } from '@/game/system/hotKeep'

/**
 * (item 1550, the owner's 「候位長凳有些客人等太久會打瞌睡。」) Some of those kept waiting long on the bench nod off. Who, and how long they
 * sit first: by who they are (DOZY: the tired office workers and the night's trades most, the old folk easily, the young and the composed
 * less, a child never), and most of all how long they've been sat there (DOZE_AFTER: well before the bench's BENCH_WAIT, when they give up);
 * readier in the deep night (LATE_DOZE) and after a drink somewhere first (DRANK_DOZE: an adult who drinks, coming in the deep night, half
 * of them); and not everyone of a kind (DOZE_SHARE: each one's own roll, the same every time). Not while they're chatting with a friend
 * beside them (item 1540: they keep each other awake till they've talked themselves out): `napDue`.
 *
 * Asleep, they nod off (舟を漕ぐ, data/motions' nodOff) a couple of times, then sleep deeper with a nod now and then (nodDeep), till they wake of
 * themselves (`napLength`) or are woken: called to a stool, the shop asks the bench to wake them first (`wakeFirst`, Roasting) and calls them
 * once they're up; a friend beside them nudges them (guestbar/benchLife).
 */
/** how readily each kind nods off waiting (×; 0 never) */
export const DOZY: Record<GuestKind, number> = {
  salaryman: 1.45, officeLady: 1.1, civilServant: 1.2,
  schoolboy: 0.5, schoolgirl: 0.4, collegeStudent: 1.0, kid: 0,
  uncle: 1.3, grandpa: 1.35, grandma: 1.15, ama: 1.15,
  // (the composed lady in yukata seldom; the tourist on a day's sightseeing (and the time difference) readily)
  yukataLady: 0.45, foreignTourist: 1.25, gyaru: 0.6, maidCoser: 0.6,
  delinquent: 0.7, bosozoku: 0.6,
  housewife: 0.8, constructionWorker: 1.45, taxiDriver: 1.5, nurse: 1.4, bandman: 1.0, offShiftChef: 1.3, marketWorker: 1.5,
  // (item 1946: off a long flight, out on a round since six; the constable and the monk seldom let themselves)
  kidGirl: 0, shrineMaiden: 0.5, policeOfficer: 0.4, postman: 1.2, fireCorps: 1.1, monk: 0.3, cabinCrew: 1.45, florist: 0.8, ballPlayer: 1.2, wrestler: 1.3,
}
/** of those of an ordinary dozy kind (1), the share who nod off at all; the deep night times this; one who's had a drink first times this;
 * never more than DOZE_SHARE_MOST (not everyone sleeps)
 * (measured on a full bench at 02:00-04:00, the night's trades on it: at 0.42, ×1.5, ×1.3, at most 0.85, and from 20 s on, four of six asleep
 * at once (_doze1550b); some, not the whole bench, nodding off: about two of six now) */
export const DOZE_SHARE = 0.3
export const LATE_DOZE = 1.4
export const DRANK_DOZE = 1.25
export const DOZE_SHARE_MOST = 0.6
/** how long they've sat on the bench (s, the shop's) before they go, for a dozy kind of 1 by day; sooner the dozier, in the deep night
 * (LATE_SOONER) and after a drink (DRANK_SOONER); a little their own; never sooner than DOZE_SOONEST nor later than DOZE_LATEST (the bench's
 * BENCH_WAIT, 90, sees them give up and go) */
export const DOZE_AFTER = 50
export const LATE_SOONER = 0.75
export const DRANK_SOONER = 0.85
export const DOZE_SOONEST = 30
export const DOZE_LATEST = 75

/** customer `id`'s own roll for `salt` (0..1), the same every time */
export function guestRoll(id: number, salt: number): number {
  let h = Math.imul((id + 0x9e3779b9) ^ Math.imul(salt + 1, 0x85ebca6b), 0xc2b2ae35)
  h ^= h >>> 16
  h = Math.imul(h, 0x27d4eb2d)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}
/** whether `id` had a drink somewhere before they came: an adult who drinks, come in the deep night, about half of them */
export const drankBefore = (id: number, late: boolean) => late && drinksAlcohol(id) && guestRoll(id, 17) < 0.5

/** how likely one of `kind` nods off at all on the bench (0..DOZE_SHARE_MOST) */
export function dozeShare(kind: GuestKind, late: boolean, drank: boolean): number {
  const k = DOZY[kind]
  if (!(k > 0)) return 0
  return Math.min(DOZE_SHARE_MOST, DOZE_SHARE * k * (late ? LATE_DOZE : 1) * (drank ? DRANK_DOZE : 1))
}

/** how long customer `id` sits on the bench before nodding off (s); Infinity: they don't */
export function dozesAfter(id: number, late: boolean): number {
  const kind = kindOf(id).kind, drank = drankBefore(id, late)
  if (guestRoll(id, 3) >= dozeShare(kind, late, drank)) return Infinity
  const k = DOZY[kind]
  const s = DOZE_AFTER * (1.5 - 0.5 * k) * (late ? LATE_SOONER : 1) * (drank ? DRANK_SOONER : 1) * (0.85 + 0.3 * guestRoll(id, 5))
  return Math.min(DOZE_LATEST, Math.max(DOZE_SOONEST, s))
}

/** whether one sat `sat` s on the bench nods off now: past their time (`after`, dozesAfter), awake a while since they last woke (`awake`,
 * s, AWAKE_AGAIN), and not chatting with a friend beside them (game/guests/benchTalk's `chatting`: they keep each other awake till they've
 * talked themselves out) */
export const AWAKE_AGAIN = 14
export function napDue(sat: number, after: number, awake: number, chatting: boolean): boolean {
  return sat >= after && awake >= AWAKE_AGAIN && !chatting
}

/** how long one nap goes on before they wake of themselves (s, the shop's), each their own (`n`: which of theirs this is) */
export const NAP_S = [24, 40] as const
export const napLength = (id: number, n: number) => NAP_S[0] + (NAP_S[1] - NAP_S[0]) * guestRoll(id, 40 + n)

/** the clip asked of them for the `n`th nod of a nap (data/motions): nodding off twice (舟を漕ぐ), then sleeping deeper, a nod between now
 * and then */
export const dozeClip = (n: number, id: number): 'nodOff' | 'nodDeep' => (n < 2 ? 'nodOff' : guestRoll(id, 60 + n) < 0.3 ? 'nodOff' : 'nodDeep')

/** (item 1550) the bench's dozers and those to be woken: `asleep` the ones asleep there now (guestbar/benchLife keeps it); `wake` those the
 * shop wants to call to a stool, asked when (ms, performance.now()): the bench wakes them, and they're called once they're up */
export const BENCH_DOZE = keep(import.meta.hot, 'BENCH_DOZE', { asleep: new Set<number>(), wake: new Map<number, number>() })
/** never held up longer than this (ms) for one being woken: called whatever (the bench gone from under them) */
export const WAKE_HOLD_MS = 4000
/**
 * Roasting, about to call `id` off the bench to a stool at `nowMs`: true while they're asleep, the bench asked to wake them (call them on a
 * later round, once they're up); false, call them now
 */
export function wakeFirst(id: number, nowMs: number): boolean {
  if (!BENCH_DOZE.asleep.has(id)) { BENCH_DOZE.wake.delete(id); return false }
  const asked = BENCH_DOZE.wake.get(id)
  if (asked === undefined) { BENCH_DOZE.wake.set(id, nowMs); return true }
  if (nowMs - asked > WAKE_HOLD_MS) { BENCH_DOZE.asleep.delete(id); BENCH_DOZE.wake.delete(id); return false }
  return true
}
