/**
 * Shifts (the owner's: two lots of staff taken on, working turn about): each one hired is on the A shift, the B shift, or both. The shop's
 * business days take turns, the first A, the next B, and so on: on a day it's open only that shift's staff come in (and are paid, and
 * tire). Working days on end, a night's rest doesn't make up all of it: the second day running only 85% of the day's tiredness goes by
 * morning, the third 80%, the fourth 75%, and from then on 70%, never less (data/fatigue's runRecover; item 1624: it was four fifths, three
 * quarters, two thirds, then half); a day off and they're fresh again.
 */
import { FATIGUE } from '@/data/fatigue'
import { CLOSE_AT, OPEN_AT } from '@/game/world/hours'
import type { DayWork, MonthWork } from './attendance'

export type Shift = 'A' | 'B' | 'both'
/** the crew that works business day `day` (1 the first): A on odd days, B on even */
export const crewOf = (day: number): 'A' | 'B' => (day % 2 === 1 ? 'A' : 'B')
/** whether someone on `shift` works business day `day` */
export const onShift = (shift: Shift | undefined, day: number) => (shift ?? 'A') === 'both' || (shift ?? 'A') === crewOf(day)

/**
 * (item 1858, the owner's 「這樣要有個排班表，對吧?!」; item 1975, his 「基本工時為8H」「掌櫃的上班時間會比一般員工多4H」) What one of the staff is down for on a night: off; a shift of eight
 * hours, the early one (早班, 16:30 to 00:30), the middle one (中班, 17:30 to 01:30) or the late one (晚班, 18:30 to the shutting); or the whole night (整晚, ten hours, item 2008:
 * the manager's, twelve with the getting ready and the closing up; anyone else's, two of them overtime). The getting ready before the doors open and the closing up after they shut are worked as well, about three quarters of an
 * hour, and a break as long is taken out of the middle (game/staff/mealBreak), not paid: so a shift's eight hours' work. The three are all in from 18:30 to 00:30. A week of them
 * is each one's own (`week`, by the day of it: weekSlot), round again week by week; one with none (a game kept from before it, one just taken on) goes by their old shift, A, B
 * or both, the whole night on its days
 */
export type Duty = 'off' | 'early' | 'mid' | 'late' | 'all'
export const DUTIES: readonly Duty[] = ['off', 'early', 'mid', 'late', 'all']
export const WEEK_DAYS = 7
/** a stretch of the business night, in its minutes (on past 24:00) */
export type Span = readonly [from: number, to: number]
/** the hours of each */
export const DUTY_HOURS: Readonly<Record<Exclude<Duty, 'off'>, Span>> = {
  early: [OPEN_AT, 24 * 60 + 30], mid: [17 * 60 + 30, 25 * 60 + 30], late: [18 * 60 + 30, CLOSE_AT + 1440], all: [OPEN_AT, CLOSE_AT + 1440],
}
export const hoursFor = (duty: Duty): Span | null => (duty === 'off' ? null : DUTY_HOURS[duty])
/** (item 1975) how long before their hour one whose shift begins with the shop open sets off in, and one out on their break is called back (the game's minutes): from the street to their
 * place, somebody on their way out let by first, is about that long, so they're at it on the hour. Called in on the hour itself, the late shift was at its places at nine */
export const WALK_IN = 26
/** (item 1975) how long before his hours are up the stock keeper's told to finish: what he's at, the night's bag out of the bins (item 1469) and his way home are that long and more.
 * Told on the hour, two o'clock, he was out of the door at 03:34, an hour and a half of the dearest overtime there is */
export const LAST_ROUND = 60
/** the hours one in `role` is at it before finishing up: the stock keeper's less that, unless he's in to the shutting, the closing's his then (closing's bagGoesOut); the others' all of them */
export const atItFor = (role: string, hours: Span | undefined): Span | undefined =>
  role === 'stock' && hours && hours[1] !== CLOSE_AT + 1440 ? [hours[0], hours[1] - LAST_ROUND] : hours
/** (item 1975) the hours a day one in `role` has signed on for: eight; the manager's twelve */
export const signedFor = (role: string | undefined) => (role === 'manager' ? 12 : 8)
type Planned = { shift?: Shift; week?: readonly Duty[] }
/** which of a week's days business day `day` is */
export const weekSlot = (day: number) => ((day % WEEK_DAYS) + WEEK_DAYS) % WEEK_DAYS
/** what they're down for on business day `day` */
export const dutyOf = (r: Planned | undefined, day: number): Duty => r?.week?.[weekSlot(day)] ?? (onShift(r?.shift, day) ? 'all' : 'off')
/** whether they work business day `day` at all */
export const worksOn = (r: Planned | undefined, day: number) => dutyOf(r, day) !== 'off'
/** whether two of them are ever in on the same day, from business day `day` on (a fortnight of it: the week's round again, the old shifts' turn about) */
export const everTogether = (a: Planned | undefined, b: Planned | undefined, day: number) =>
  Array.from({ length: 2 * WEEK_DAYS }, (_, i) => day + i).some((d) => worksOn(a, d) && worksOn(b, d))
/** whether one whose hours those are is wanted in the shop at `minute` of the clock: from the getting ready on if they're from the opening, else from WALK_IN before they begin (`came`
 * in by then or not); to when they end, or till the shop's shut and closed up if they're to the shutting; none for them, no */
export function wantsAt(hours: Span | null | undefined, minute: number, came = false) {
  if (!hours) return false
  const m = nightMinute(minute), [from, to] = hours
  return (from === OPEN_AT || came || m >= from - WALK_IN) && (m < to || to === CLOSE_AT + 1440)
}
/** the same for one down for `duty`, nobody else at their place */
export const dutyWants = (duty: Duty, minute: number, came = false) => wantsAt(hoursFor(duty), minute, came)
/** their week with `duty` put down for business day `day`, the rest as they were (`from`, the first day of the week shown: one with no week of their own
 * yet has it made out of their old shift from then) */
export function withDuty<R extends Planned>(r: R, day: number, duty: Duty, from = day): R {
  const week = weekFrom(r, from)
  week[weekSlot(day)] = duty
  return { ...r, week }
}
/** a week of theirs, by weekSlot, from business day `from` on */
export const weekFrom = (r: Planned | undefined, from: number): Duty[] =>
  Array.from({ length: WEEK_DAYS }, (_, i) => dutyOf(r, from + ((i - weekSlot(from) + WEEK_DAYS) % WEEK_DAYS)))
/** the same, put down by the player's own hand (`own`) */
export function ownDuty(r: Rota, day: number, duty: Duty, from = day): Rota {
  const own = Array.from({ length: WEEK_DAYS }, (_, i) => !!r.own?.[i])
  own[weekSlot(day)] = true
  return { ...withDuty(r, day, duty, from), own }
}
/** the next of them, as a cell of the rota's clicked round them */
export const nextDuty = (d: Duty): Duty => DUTIES[(DUTIES.indexOf(d) + 1) % DUTIES.length]
/** (item 1164, the owner's 「沒得選，有BUG」) a shop's hired, each of them, on the day's shift or not: the people the owner knows by name and
 * can treat after work. One living upstairs on their day off was left out with the day's shift: sat up there under their job alone (外場,
 * no name), and a click on them, promised 「慰勞或陪伴」, opened nothing */
export const hiredAmong = <W extends { id: string }>(people: readonly W[], hired: Readonly<Record<string, unknown>> | undefined): W[] =>
  people.filter((w) => !!hired?.[w.id])
/** those of them on the shift that works business day `day` */
export const onDutyAmong = <W extends { id: string }>(people: readonly W[], hired: Readonly<Record<string, Planned>> | undefined, day: number): W[] =>
  hiredAmong(people, hired).filter((w) => worksOn(hired?.[w.id], day))
/** how much of a day's tiredness a night's rest takes away, by how many days running they've worked (1: the first, all of it) (item 1624:
 * data/fatigue's runRecover, gentler than the 4/5, 3/4, 2/3, 1/2 it was) */
export const RECOVER = FATIGUE.runRecover
export const recoverShare = (streak: number) => RECOVER[Math.min(Math.max(0, streak - 1), RECOVER.length - 1)]

/** one of the staff's place in the rota: their shift, how many days running they've worked (to `last`, the business day), and the tiredness
 * a night's rest can't take below (`floor`) */
/** (`bond`: their feeling for the owner, `low` how many days running it's been low, `praised` the business day they were last praised
 * (game/affinity, item 323)) */
/** (`week`, item 1858: what they're down for each day of the week (Duty), by weekSlot; none, by `shift`; `own` which of those the player put down by hand: the auto-run
 * leaves them) */
export type Rota = { fatigue: number; shift?: Shift; week?: Duty[]; own?: boolean[]; streak?: number; last?: number; floor?: number; bond?: number; low?: number; praised?: number
  /** (item 1645, game/affinity's owedDays) how many days running their day's ended with the shop unable to pay its way */
  unpaid?: number
  /** (game/affinity, item 370) NT$ an hour over (or under) what they were hired at; (game/lodging, item 361) living upstairs, the day they
   * asked to (not yet answered), the day they were last turned down or turned it down */
  raise?: number; lives?: boolean; lodgeAsk?: number; lodgeNo?: number
  /** (item 696, game/gifts) the business day of their last gift, what it was, and what they've been seen to make of each given them; (game/
   * companion) his companion, the day she asked to stay (not yet answered), the day she was last turned down; the last few things that moved
   * their bond (game/affinity's bondLogged: the day, what, by how much, the gift if one) */
  giftDay?: number; giftLast?: string; gifts?: Record<string, string>; companion?: boolean; compAsk?: number; compNo?: number
  /** (item 2007) the business day they were married to the owner. Nothing in the game marries anybody yet (item 1994's still being talked over): only what's shown of it is ready for it */
  wed?: number
  bondLog?: BondNote[]
  /** (items 770, 796, game/afterWork) the business day of their last hour with the owner after work, and of his last word of thanks */
  afterDay?: number; thankDay?: number
  /** (item 1694, game/staff/scold) the business days they were told off by the owner (the last SCOLD_KEEP of them), and the day of his last
   * word of thanks to them after a rush */
  scolds?: number[]; cheered?: number
  /** (item 1992, game/staff/drinkTab) the business day of the last drink the owner stood them */
  treated?: number
  /** (item 1860, game/staff/attendance) their last days' attendance and pay, the latest last (none: a game kept from before it, or taken on
   * since the last closing), and the month's so far */
  att?: DayWork[]; mon?: MonthWork }
/** a thing that moved someone's bond (item 696): the business day, what (praise, meal, gift, raise, cut, lodgeYes, lodgeNo, stayYes, stayNo,
 * night, day: the day's own ups and downs together), by how much, the gift if it was one */
export type BondNote = { d: number; k: string; v: number; g?: string }

/** at opening on business day `day`, the rota's `night` (the calendar's: rotaView's rotaNight): those working it count it to their run (a day missed, a run of one again), those off rest it all */
export function openDay(r: Rota, day: number, night = day): Rota {
  if (!worksOn(r, night)) return { ...r, streak: 0, floor: 0 }
  const streak = r.last === day - 1 ? (r.streak ?? 0) + 1 : 1
  return { ...r, streak, last: day }
}
/** at shutting: what of today's tiredness a night's rest won't take away, by their run */
export function shutDay(r: Rota, day: number): Rota {
  if (r.last !== day) return r
  return { ...r, floor: r.fatigue * (1 - recoverShare(r.streak ?? 1)) }
}

/* (items 1469, 1842 and 1902: the auto-run had each job in for its own part of the night, the counter from 18:00, the manager from 23:30, the stock keeper from 19:30, the third cook eight
 * hours and a half; item 1975: they're each one's shift on the rota now (game/staff/rotaPlan's crewFor), the same whoever runs the shop) */
/** a minute of the clock (0..1439) as the business night's: from midnight to noon, on past 24:00 */
export const nightMinute = (m: number) => (m < 12 * 60 ? m + 1440 : m)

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
