import { keep } from '@/game/system/hotKeep'

/**
 * (item 1694, the owner's 「員工表現不好的時候，老闆會念他，而且這會影響老闆和員工之間的關係。」) The owner tells one of his staff off when
 * they've let the shop down where he could see it, and thanks them when they've pulled it through; either moves their bond with him
 * (game/staff/affinity's BOND_DELTA). Pure rules: shops/grill/staff/BossScold watches the shop for the moments, app/domains/bossTell decides
 * and says it.
 *
 * What he tells them off for, both things the shop already does, nothing made up for it:
 * - `doze`: caught nodding off at their post (game/staff/doze's 'boss': he came by them, or called over from his fire). Worn out, he only
 *   has a word with them (`chide`): a man who works his people that hard knows why.
 * - `pass`: food stood at the pass going cold (PASS_SLOW_S) while a server stood about free at their post (IDLE_S of it): theirs to carry.
 *   One busy with something else isn't told off for it.
 *
 * Once a day it's a telling-off (`scold`); a second time the same day, nagging (`nag`), harder to take; no more than SCOLD_PER_DAY a day
 * each (after that he lets it go), and never two within SCOLD_GAP_MS of each other in the shop (he's at his fire). Told off, they hang their
 * head (hangOf) and say sorry; for STUNG_MS after they mind their work (a little quicker, STUNG_PACE) but they're sore: their bond's down,
 * they keep their eyes off him as he passes, and a friend gives them a nod (CrewGreet). Told off SCOLD_OFTEN times in SCOLD_KEEP days, it
 * shows on the relations chart; their bond low enough long enough, they give notice as ever (affinity's givesNotice).
 *
 * And the way back: a rush got through (the shop's load RUSH_HIGH or more for RUSH_HOLD_S, then down to RUSH_LOW) with no one complaining
 * of the wait meanwhile, he thanks those on (`cheer`), once a day each.
 */
export type ScoldWhy = 'doze' | 'pass'
export type ScoldKind = 'chide' | 'scold' | 'nag'

/** the most times he tells one of them off in a business day; the least gap (ms) between any two telling-offs in the shop */
export const SCOLD_PER_DAY = 2
export const SCOLD_GAP_MS = 45000
/** (business days) how long a telling-off is remembered (Rota's `scolds`); told off this many times in it: often, shown on the chart */
export const SCOLD_KEEP = 7
export const SCOLD_OFTEN = 3

/** how many times they've been told off on `today`, and in the SCOLD_KEEP days up to it */
export const scoldsOn = (days: readonly number[] | undefined, today: number) => (days ?? []).filter((d) => d === today).length
export const scoldsWithin = (days: readonly number[] | undefined, today: number, span = SCOLD_KEEP) =>
  (days ?? []).filter((d) => d <= today && today - d < span).length
/** told off often of late */
export const scoldedOften = (days: readonly number[] | undefined, today: number) => scoldsWithin(days, today) >= SCOLD_OFTEN
/** their telling-offs after one more on `today`: the ones still remembered only */
export const scoldsAfter = (days: readonly number[] | undefined, today: number) => [today, ...(days ?? []).filter((d) => d <= today && today - d < SCOLD_KEEP)]

/** what one telling-off of `why` is, for one told off `days` (Rota's `scolds`) on `today`, worn out (`worn`) or not; null: he lets it go */
export function scoldKind(why: ScoldWhy, worn: boolean, today: number, days: readonly number[] | undefined): ScoldKind | null {
  const n = scoldsOn(days, today)
  if (n >= SCOLD_PER_DAY) return null
  if (n >= 1) return 'nag'
  return why === 'doze' && worn ? 'chide' : 'scold'
}
/** whether he'd tell someone off just now, his last at `last` (ms, -Infinity none) */
export const scoldGapOk = (last: number, now: number) => now - last >= SCOLD_GAP_MS

/** (item 1975) whether one of the staff's one of the floor's at work just now, food at the pass theirs to see to: not off home, nor on their break or on their way out for it (one stood
 * waiting for the way to be clear was told off for the food she'd left, her place already another's) */
export const onTheFloor = (s: { server: boolean; in: boolean; leaving: boolean; rests: boolean }) => s.server && s.in && !s.leaving && !s.rests
/** (s, the game's) food stood at the pass this long is going cold; a server stood free at their post this long of it is theirs to carry */
export const PASS_SLOW_S = 18
export const IDLE_S = 6
/** who's told off for food going cold at the pass, `waitS` (s) the longest stood there: of the servers stood free meanwhile (`idle`: how
 * long each has, s), the one who's stood about longest, if long enough; none if the food's not been there long */
export function passBlame(waitS: number, idle: readonly { id: string; idleS: number }[]): string | null {
  if (waitS < PASS_SLOW_S) return null
  let best: string | null = null, most = IDLE_S - 1e-9
  for (const s of idle) if (s.idleS > most) { most = s.idleS; best = s.id }
  return best
}

/** (ms) for this long after a telling-off they mind their work: this much quicker */
export const STUNG_MS = 120000
export const STUNG_PACE = 1.05
/** their pace (×) at `now` (ms), told off at `at` (undefined: not) */
export const stungPace = (at: number | undefined, now: number) => (at !== undefined && now >= at && now - at < STUNG_MS ? STUNG_PACE : 1)
export const stung = (at: number | undefined, now: number) => at !== undefined && now >= at && now - at < STUNG_MS

/** (s) after his word, their head hangs: as they answer (HANG_AT in), for HANG_S; and once again, smaller, as he goes by them while they're
 * still sore (LOOK_AWAY_S) */
export const HANG_AT = 0.9
export const HANG_S = 2.8
/** (s) and from the same moment, how long their face stays sore over it (app/domains/bossTell) */
export const SORE_S = 4.2
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
/** how far their head's hung (0..1) `t` s into it, `len` s long: down quick, held, up slow */
export function hangOf(t: number, len = HANG_S): number {
  if (t <= 0 || t >= len) return 0
  const IN = 0.35, OUT = 0.7
  return t < IN ? ease(t / IN) : t > len - OUT ? ease((len - t) / OUT) : 1
}
/** at the full of it: bent forward from the waist this far (radians: the head and shoulders are the body's, the figures' one piece), the
 * hands drawn in low before the belly, clasped (their frame, the +x hand's; the other's mirrored: in front of the belly's lowest, clear of it) */
export const HANG_BOW = 0.3
export const HANG_HANDS = [0.09, 0.2, 0.33] as const

/** the shop's load (0..1, game/staff/crewMood's) this high for RUSH_HOLD_S (s, the game's) is a rush; down to RUSH_LOW, it's through */
export const RUSH_HIGH = 0.55
export const RUSH_LOW = 0.2
export const RUSH_HOLD_S = 15
/** a rush being watched: how long the load's been high (s), whether it's a rush, when it began (ms) */
export type RushWatch = { high: number; on: boolean; since: number }
export const freshRush = (): RushWatch => ({ high: 0, on: false, since: 0 })
/** one look at the shop (changed in place): its load, `dt` s since the last, `now` ms, when a customer last complained of the wait (ms);
 * 'through' once a rush is over with none complaining since it began, 'gripes' over with a complaint in it, else null */
export function rushStep(w: RushWatch, load: number, dt: number, now: number, gripeAt: number): 'through' | 'gripes' | null {
  if (!w.on) {
    w.high = load >= RUSH_HIGH ? w.high + dt : 0
    if (w.high >= RUSH_HOLD_S) { w.on = true; w.since = now - w.high * 1000 }
    return null
  }
  if (load > RUSH_LOW) return null
  const out = gripeAt >= w.since ? 'gripes' : 'through'
  w.on = false
  w.high = 0
  return out
}
/** (item 1694) a colleague who gets on with them this well (their pair's bond) gives one still sore from a telling-off a nod going by */
export const COMFORT_AT = 60
/** whether he thanks them today: not already */
export const cheerOk = (cheered: number | undefined, today: number) => cheered !== today

/** (item 1694) those told off just now (by id): when (performance.now()), what for, how hard; StaffFigure hangs their head by it,
 * game/world/shopState's paceOfStaff has them mind their work, CrewGreet has them keep their eyes off him */
export const SCOLD_NOW = keep(import.meta.hot, 'SCOLD_NOW_1694', new Map<string, { at: number; why: ScoldWhy; kind: ScoldKind }>())
/** (item 1694) a head hung again a moment (as the owner goes by them while they're sore): from when (performance.now()) */
export const HANG_AGAIN = keep(import.meta.hot, 'HANG_AGAIN_1694', new Map<string, number>())
/** (item 1694) what BossScold saw, for app/domains/bossTell to act on (it sets `tell`) */
export type BossSaw = { kind: 'scold'; id: string; why: ScoldWhy } | { kind: 'cheer'; ids: string[] }
export const BOSS_TELL = keep(import.meta.hot, 'BOSS_TELL_1694', { tell: ((() => {}) as (e: BossSaw) => void), last: -Infinity })
/** (item 1827) he's cross just now, telling one of them off (not a word in kindness to one worn out): for this long (ms) from his word, the whole of
 * him shows it (staff/Boss) */
export const CROSS_MS = 2400
export function crossNow(now: number): boolean {
  if (now - BOSS_TELL.last >= CROSS_MS) return false
  for (const s of SCOLD_NOW.values()) if (now - s.at < CROSS_MS && s.kind !== 'chide') return true
  return false
}
/** (item 1901) and it's the same one over and over today: he's lost his temper with them */
export function ragingNow(now: number): boolean {
  if (now - BOSS_TELL.last >= CROSS_MS) return false
  for (const s of SCOLD_NOW.values()) if (now - s.at < CROSS_MS && s.kind === 'nag') return true
  return false
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __scoldNow: SCOLD_NOW, __bossTell: BOSS_TELL })
