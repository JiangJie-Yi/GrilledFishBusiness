// (Item 1948, the owner's 「看不太懂班表的排法，且避免漸層」) The week's rota as it's read: where each one's hours lie across the night, who's in with whom, and where a job is short of
// hands. Pure rules, and one set of them for the strip on each one's card (ui/panels/WeekStrip) and the whole shop's page (ui/panels/WeekRota); what a night's worth is the planner's own
// (rotaPlan's crewFor), so a place the page says is short is one the auto-run would fill.
import type { Role } from '@/data/staff'
import { CLOSE_AT, OPEN_AT } from '@/game/world/hours'
import { seatHours, type Need } from './rotaPlan'
import { dutyOf, type Rota, type Span } from './shifts'

export type { Span } from './shifts'
export const NIGHT: Span = [OPEN_AT, CLOSE_AT + 1440]
/** the busiest of it: 18:00 to 22:00, the rows for a table at their longest (measured, a night of each: docs/DETAILS.md) */
export const PEAK: Span = [18 * 60, 22 * 60]
/** where a stretch lies across its night's cell, and how much of it it takes, as shares of the cell */
export const across = ([from, to]: Span) => ({ left: (from - NIGHT[0]) / (NIGHT[1] - NIGHT[0]), width: (to - from) / (NIGHT[1] - NIGHT[0]) })
const covers = ([from, to]: Span, m: number) => m >= from && m < to

/** the business night it is by the clock: past midnight till closing time, the evening before's still; from then on, the one to come */
export const nightAt = (c: { day: number; minute: number }) => (c.minute < CLOSE_AT ? c.day - 1 : c.day)
/**
 * The business night the rota's 「今天」 is: the calendar's, whose day of the week, date and weather it says. `last`, the last one the shop opened for (none yet: -1); `open`, that one's on;
 * shut, the next it can open for, that evening's over. (It was the count of the nights it had opened, the calendar's own till a night went by with the shop shut or it opened twice in one:
 * from then on the rota's 「今天」 was another day than the clock's, its weather and its days of the week with it, and who was off on a Wednesday off on a Thursday)
 */
export const rotaNight = (c: { day: number; minute: number }, last: number, open: boolean) => (open && last >= 0 ? last : Math.max(nightAt(c), last + 1))

export type OnRota = { id: string; role: Role }
/** those of `hands` down for business day `day`, each with the hours they're in for: their shift's, or, one more of the job down than there are places for, from when there's one
 * (rotaPlan's seatHours; none at all, not in it) */
export const hoursOn = (hands: readonly OnRota[], rota: Readonly<Record<string, Pick<Rota, 'shift' | 'week'>>>, day: number): Map<string, Span> =>
  seatHours(hands.map((h) => ({ id: h.id, role: h.role, duty: dutyOf(rota[h.id], day) })))
/** who else is in the shop while `id` is, half an hour of it or more, whoever's in with them the longest first */
export function inWith(id: string, on: ReadonlyMap<string, Span>): string[] {
  const mine = on.get(id)
  if (!mine) return []
  const together = ([a, b]: Span) => Math.min(b, mine[1]) - Math.max(a, mine[0])
  return [...on].filter(([o, s]) => o !== id && together(s) >= 30).sort((a, b) => together(b[1]) - together(a[1])).map(([o]) => o)
}
/** a stretch of the night a job's short in: how many more are wanted, and whether there's nobody at all in it */
export type Short = { from: number; to: number; n: number; none: boolean }
/** the ones who can be short of hands, the kitchen's two jobs one of them (each does the other's with nobody else in); the till can't, whoever serves rings them up with nobody at it;
 * (item 2029) nor the part-timers: a help, the night runs without one as it always has */
export const SIDES: readonly (readonly Role[])[] = [['chef', 'sous'], ['server'], ['stock']]
/** where those jobs are short on a night: `in_` the hours of those of them down for it (hoursOn's), `needs` the crew the night's worth (rotaPlan's crewOn) */
export function shortOf(side: readonly Role[], in_: readonly Span[], needs: readonly Need[]): Short[] {
  const hours = seatHours(needs.map((n, i) => ({ id: String(i), ...n }))), want = needs.flatMap((n, i) => { const s = side.includes(n.role) && hours.get(String(i)); return s ? [s] : [] }), out: Short[] = []
  for (let m = NIGHT[0]; m < NIGHT[1]; m += 30) {
    const have = in_.filter((s) => covers(s, m)).length, n = want.filter((s) => covers(s, m)).length - have, last = out.at(-1)
    if (n <= 0) continue
    if (last?.to === m && last.n === n && last.none === !have) last.to = m + 30; else out.push({ from: m, to: m + 30, n, none: !have })
  }
  return out
}
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
/** a stretch of the night as the clock has it: 16:30–00:30 */
export const spanText = ([from, to]: Span) => `${clock(from)}–${clock(to)}`
