/**
 * Shifts (the owner's: two lots of staff taken on, working turn about): each one hired is on the A shift, the B shift, or both. The shop's
 * business days take turns, the first A, the next B, and so on: on a day it's open only that shift's staff come in (and are paid, and
 * tire). Working days on end, a night's rest doesn't make up all of it: the second day running only four fifths of the day's tiredness goes
 * by morning, the third three quarters, the fourth two thirds, and from then on half, never less; a day off and they're fresh again.
 */
export type Shift = 'A' | 'B' | 'both'
/** the crew that works business day `day` (1 the first): A on odd days, B on even */
export const crewOf = (day: number): 'A' | 'B' => (day % 2 === 1 ? 'A' : 'B')
/** whether someone on `shift` works business day `day` */
export const onShift = (shift: Shift | undefined, day: number) => (shift ?? 'A') === 'both' || (shift ?? 'A') === crewOf(day)
/** (item 1164, the owner's 「沒得選，有BUG」) a shop's hired, each of them, on the day's shift or not: the people the owner knows by name and
 * can treat after work. One living upstairs on their day off was left out with the day's shift: sat up there under their job alone (外場,
 * no name), and a click on them, promised 「慰勞或陪伴」, opened nothing */
export const hiredAmong = <W extends { id: string }>(people: readonly W[], hired: Readonly<Record<string, unknown>> | undefined): W[] =>
  people.filter((w) => !!hired?.[w.id])
/** those of them on the shift that works business day `day` */
export const onDutyAmong = <W extends { id: string }>(people: readonly W[], hired: Readonly<Record<string, { shift?: Shift }>> | undefined, day: number): W[] =>
  hiredAmong(people, hired).filter((w) => onShift(hired?.[w.id]?.shift, day))
/** how much of a day's tiredness a night's rest takes away, by how many days running they've worked (1: the first, all of it) */
export const RECOVER = [1, 4 / 5, 3 / 4, 2 / 3, 1 / 2]
export const recoverShare = (streak: number) => RECOVER[Math.min(Math.max(0, streak - 1), RECOVER.length - 1)]

/** one of the staff's place in the rota: their shift, how many days running they've worked (to `last`, the business day), and the tiredness
 * a night's rest can't take below (`floor`) */
/** (`bond`: their feeling for the owner, `low` how many days running it's been low, `praised` the business day they were last praised
 * (game/affinity, item 323)) */
export type Rota = { fatigue: number; shift?: Shift; streak?: number; last?: number; floor?: number; bond?: number; low?: number; praised?: number
  /** (game/affinity, item 370) NT$ an hour over (or under) what they were hired at; (game/lodging, item 361) living upstairs, the day they
   * asked to (not yet answered), the day they were last turned down or turned it down */
  raise?: number; lives?: boolean; lodgeAsk?: number; lodgeNo?: number
  /** (item 696, game/gifts) the business day of their last gift, what it was, and what they've been seen to make of each given them; (game/
   * companion) his companion, the day she asked to stay (not yet answered), the day she was last turned down; the last few things that moved
   * their bond (game/affinity's bondLogged: the day, what, by how much, the gift if one) */
  giftDay?: number; giftLast?: string; gifts?: Record<string, string>; companion?: boolean; compAsk?: number; compNo?: number
  bondLog?: BondNote[]
  /** (items 770, 796, game/afterWork) the business day of their last hour with the owner after work, and of his last word of thanks */
  afterDay?: number; thankDay?: number }
/** a thing that moved someone's bond (item 696): the business day, what (praise, meal, gift, raise, cut, lodgeYes, lodgeNo, stayYes, stayNo,
 * night, day: the day's own ups and downs together), by how much, the gift if it was one */
export type BondNote = { d: number; k: string; v: number; g?: string }

/** at opening on business day `day`: those working it count it to their run (a day missed, a run of one again), those off rest it all */
export function openDay(r: Rota, day: number): Rota {
  if (!onShift(r.shift, day)) return { ...r, streak: 0, floor: 0 }
  const streak = r.last === day - 1 ? (r.streak ?? 0) + 1 : 1
  return { ...r, streak, last: day }
}
/** at shutting: what of today's tiredness a night's rest won't take away, by their run */
export function shutDay(r: Rota, day: number): Rota {
  if (r.last !== day) return r
  return { ...r, floor: r.fatigue * (1 - recoverShare(r.streak ?? 1)) }
}

/** (item 1409) how many a shift a job's rota is made out for, `n` taken on for it: all its places (`max`), or, where fewer are wanted (data/staff's
 * `want`: the counter), no more than its people share out to over the two shifts: the counter's two, one each; three or four, two each */
export const perShift = (n: number, max: number, want = max) => Math.min(max, Math.max(want, Math.ceil(n / 2)))
/**
 * The rota made out (the auto-run's, the owner's): for each job, `max` a shift, its people (best first) put on A till it's full, then B; a
 * shift short of hands (fewer than two shifts' worth taken on), the best of A on both too
 */
export function arrange(people: { id: string }[], max: number): Record<string, Shift> {
  const out: Record<string, Shift> = {}
  const a = people.slice(0, max), b = people.slice(max, max * 2)
  for (const w of a) out[w.id] = 'A'
  for (const w of b) out[w.id] = 'B'
  for (const w of a.slice(0, Math.max(0, max - b.length))) out[w.id] = 'both'
  return out
}
