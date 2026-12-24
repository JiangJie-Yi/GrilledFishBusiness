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
 * (item 1858, the owner's 「這樣要有個排班表，對吧?!」) What one of the staff is down for on a night: off; the early part of it (早段, 16:30 to 00:30); the late
 * part (晚段, 20:30 to the shutting); the whole night. Either part is eight hours, so no overtime's paid for it, and the two are over each other from 20:30
 * to 00:30, the night's busiest. A week of them is each one's own (`week`, by the day of it: weekSlot), round again week by week; one with none (a game
 * kept from before it, one just taken on) goes by their old shift, A, B or both, the whole night on its days
 */
export type Duty = 'off' | 'early' | 'late' | 'all'
export const DUTIES: readonly Duty[] = ['off', 'early', 'late', 'all']
export const WEEK_DAYS = 7
/** the hours of each, in the business night's minutes (on past 24:00) */
export const DUTY_HOURS: Readonly<Record<Exclude<Duty, 'off'>, readonly [from: number, to: number]>> = {
  early: [OPEN_AT, 24 * 60 + 30], late: [20 * 60 + 30, CLOSE_AT + 1440], all: [OPEN_AT, CLOSE_AT + 1440],
}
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
/** whether one down for `duty` is wanted in the shop at `minute` of the clock: the late part's from 20:30, `came` in by then or not; the early part's till
 * 00:30; none on a day off */
export function dutyWants(duty: Duty, minute: number, came = false) {
  if (duty === 'off') return false
  const m = nightMinute(minute), [from, to] = DUTY_HOURS[duty]
  return duty === 'early' ? m < to : duty === 'late' ? came || m >= from : true
}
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
/** the next of the four, as a cell of the rota's clicked round them */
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
  bondLog?: BondNote[]
  /** (items 770, 796, game/afterWork) the business day of their last hour with the owner after work, and of his last word of thanks */
  afterDay?: number; thankDay?: number
  /** (item 1694, game/staff/scold) the business days they were told off by the owner (the last SCOLD_KEEP of them), and the day of his last
   * word of thanks to them after a rush */
  scolds?: number[]; cheered?: number
  /** (item 1860, game/staff/attendance) their last days' attendance and pay, the latest last (none: a game kept from before it, or taken on
   * since the last closing), and the month's so far */
  att?: DayWork[]; mon?: MonthWork }
/** a thing that moved someone's bond (item 696): the business day, what (praise, meal, gift, raise, cut, lodgeYes, lodgeNo, stayYes, stayNo,
 * night, day: the day's own ups and downs together), by how much, the gift if it was one */
export type BondNote = { d: number; k: string; v: number; g?: string }

/** at opening on business day `day`: those working it count it to their run (a day missed, a run of one again), those off rest it all */
export function openDay(r: Rota, day: number): Rota {
  if (!worksOn(r, day)) return { ...r, streak: 0, floor: 0 }
  const streak = r.last === day - 1 ? (r.streak ?? 0) + 1 : 1
  return { ...r, streak, last: day }
}
/** at shutting: what of today's tiredness a night's rest won't take away, by their run */
export function shutDay(r: Rota, day: number): Rota {
  if (r.last !== day) return r
  return { ...r, floor: r.fatigue * (1 - recoverShare(r.streak ?? 1)) }
}

/**
 * (item 1469, the owner's 「目前每天支出費用很高昂，查驗一下，讓自動流程可以更順。」; it's what the day's sheet has said since item 329, 「人事費率
 * 118%，一般店約三成／排班可以少一兩位」, and the auto-run went on keeping every job in for the whole night: six people for 13 hours, NT$29,000
 * a night against takings of 21,000 to 22,000, the last four hours of it at time and a half, past eight hours and in the night) The auto-run's
 * hours for the jobs that are one part of the night's work, as a real shop's shifts are, each from AUTO_SHIFT for SHIFT_LEN, never into the
 * overtime: the counter from 17:30 (the first customers pay from about 18:00; before and after the servers ring them up, item 203); the stock
 * keeper from 19:30 to 03:30, the bins by the sink his (item 1178): in from the getting ready, he went home at midnight and the bins were
 * left the rest of the night (they're due their first emptying about 19:30); he takes a bag out as he goes (guestbar/stocker). (The pests of
 * those nights, 6 and 9 a customer seeing one, were the sink's: item 1486.) Till he comes the auto-run orders in itself, as with no
 * keeper in, and the fridges are as he left them full the night before. The kitchen and the floor are there the whole night
 */
export const SHIFT_LEN = 8 * 60
/** (item 1469) the minute of the day each such job comes in from under the auto-run; the manager's (掌櫃, item 1549) with no cashier on that day: the counter
 * his alone */
export const AUTO_SHIFT: Readonly<Record<string, number>> = { cashier: 18 * 60, stock: 19 * 60 + 30, manager: 18 * 60 }
/** (item 1842) the manager's, with a cashier on that day too: from 21:00, so to 05:00. The counter's the cashier's alone till then; from then he's on the stool
 * beside her, as the owner has him (item 1549, 「上班時會在在收銀檯副位幫忙」), and up into the chair as she goes home at 01:30 (game/staff/handover), the owner's
 * deputy the one to shut the shop. The two were in and off home together at 17:30 and 01:30, and with the shop closing the till had nobody at it: whoever closes
 * up was called round to it for each of the last customers (tests/e2e/_close1842.mjs). Not the cashier late instead: he'd have the chair from 17:30, and she'd
 * come to the stool, the two of them the wrong way round for half the night */
/* (item 1902, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」: a whole night of it, tests/e2e/_crew1902.mjs: the two of the counter idle 54 and 66%, four hours and more
 * of the night both in for some thirty bills; the manager in once the cashier's gone home now, from 23:30, one at the till at a time. Should she
 * be at a long payment as he comes, him on the stool in her way out, she goes as it's done, the next to pay waiting for him (game/staff/counterCrew's changing); a server
 * rings up between the two of them) */
export const MANAGER_LATE = 23 * 60 + 30
/** (item 1902) how long each such job's in for under the auto-run: the cashier with a manager on (alone, either of them SHIFT_LEN), the manager to 05:00, the stock keeper to
 * about 02:00 (fewer come after, and he was till past 05:00 finishing up), the third cook from the getting ready to past midnight (the second plates after him). None: the
 * whole night, the second cook and the two servers (the second in from 19:30 it was, tried: 2,700 less taken by 20:00, half of it refunds) */
export const AUTO_LEN: Readonly<Record<string, number>> = { cashier: 5 * 60, manager: 5 * 60 + 30, stock: 6 * 60 + 30, sous: 8 * 60 + 30 }
const autoLen = (role: string, both: boolean) => ((role === 'cashier' || role === 'manager') && !both ? SHIFT_LEN : AUTO_LEN[role] ?? Infinity)
/** the minute of the day one in `role` comes in from under the auto-run, `both` a cashier and a manager on that day; none: from the start */
export const autoFrom = (role: string, both = false): number | undefined => (role === 'manager' && both ? MANAGER_LATE : AUTO_SHIFT[role])
/** (item 1858) the hours one in `role` down for `duty` is in for, in the business night's minutes: the duty's own; under the auto-run (`auto`) no earlier and no longer than their
 * job's there (autoFrom, AUTO_LEN), `both` as autoFrom's; null, none of it */
export function hoursFor(duty: Duty, role: string, auto = false, both = false): readonly [from: number, to: number] | null {
  if (duty === 'off') return null
  const [a, b] = DUTY_HOURS[duty], from = auto ? Math.max(a, autoFrom(role, both) ?? a) : a
  return from < b ? [from, auto ? Math.min(b, from + autoLen(role, both)) : b] : null
}
/** (item 1842) whose the till is as the shop shuts, `both` as above: the manager's; the cashier's with no manager on */
const lastAtTill = (role: string, both: boolean) => role === 'manager' || (role === 'cashier' && !both)
/** a minute of the clock (0..1439) as the business night's: from midnight to noon, on past 24:00 */
export const nightMinute = (m: number) => (m < 12 * 60 ? m + 1440 : m)
/** (item 1469) whether one in `role` is wanted just now under the auto-run: `minute` the clock's, `since` the game's minute they came in at
 * today (none: not yet), `now` the game's minutes. The whole night, or from their job's time (autoFrom) for as long as it's in (AUTO_LEN); (item 1842) `both` as autoFrom's,
 * and `closing`, the shop shut to anyone more with customers still in: whoever the till is then (lastAtTill) stays till the last of them has paid and gone, however
 * long they've been in */
export function autoWants(role: string, minute: number, since: number | undefined, now: number, both = false, closing = false) {
  if (since !== undefined) return now - since < autoLen(role, both) || (closing && lastAtTill(role, both))
  const from = autoFrom(role, both)
  return from === undefined || nightMinute(minute) >= from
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
