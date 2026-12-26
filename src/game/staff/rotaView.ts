// (Item 1948, the owner's 「看不太懂班表的排法，且避免漸層」) The week's rota as it's read: where each one's hours lie across the night, who's in with whom, and where a job is short of
// hands. Pure rules, and one set of them for the strip on each one's card (ui/panels/WeekStrip) and the whole shop's page (ui/panels/WeekRota); what a night's worth is the planner's own
// (rotaPlan's crewFor), so a place the page says is short is one the auto-run would fill.
import type { Role } from '@/data/staff'
import { CLOSE_AT, OPEN_AT } from '@/game/world/hours'
import { PLACES } from './handover'
import type { Need } from './rotaPlan'
import { dutyOf, hoursFor, type Rota } from './shifts'

/** a stretch of the business night, in its minutes (on past 24:00) */
export type Span = readonly [from: number, to: number]
export const NIGHT: Span = [OPEN_AT, CLOSE_AT + 1440]
/** the busiest of it: 18:00 to 22:00, the rows for a table at their longest (measured, a night of each: docs/DETAILS.md) */
export const PEAK: Span = [18 * 60, 22 * 60]
/** where a stretch lies across its night's cell, and how much of it it takes, as shares of the cell */
export const across = ([from, to]: Span) => ({ left: (from - NIGHT[0]) / (NIGHT[1] - NIGHT[0]), width: (to - from) / (NIGHT[1] - NIGHT[0]) })
const covers = ([from, to]: Span, m: number) => m >= from && m < to

export type OnRota = { id: string; role: Role }
/** those of `hands` down for business day `day`, each with the hours they're in for (`auto`: the auto-run's on, its jobs' own hours) */
export function hoursOn(hands: readonly OnRota[], rota: Readonly<Record<string, Pick<Rota, 'shift' | 'week'>>>, day: number, auto = false): Map<string, Span> {
  const on = hands.map((h) => ({ ...h, duty: dutyOf(rota[h.id], day) })).filter((h) => h.duty !== 'off')
  const both = on.some((h) => h.role === 'cashier') && on.some((h) => h.role === 'manager'), out = new Map<string, Span>()
  for (const h of on) { const s = hoursFor(h.duty, h.role, auto, both); if (s) out.set(h.id, s) }
  return out
}
/** who else is in the shop while `id` is, half an hour of it or more, whoever's in with them the longest first */
export function inWith(id: string, on: ReadonlyMap<string, Span>): string[] {
  const mine = on.get(id)
  if (!mine) return []
  const together = ([a, b]: Span) => Math.min(b, mine[1]) - Math.max(a, mine[0])
  return [...on].filter(([o, s]) => o !== id && together(s) >= 30).sort((a, b) => together(b[1]) - together(a[1])).map(([o]) => o)
}
/** a stretch of the night a job's short in: how many more are wanted, and whether there's nobody at all in it */
export type Short = { from: number; to: number; n: number; none: boolean }
/** the jobs that can be short: the till can't, whoever serves rings them up with nobody at it */
export const SHORT_ROLES: readonly Role[] = ['chef', 'sous', 'server', 'stock']
/** where `role` is short on a night: `in_` the hours of those of the job down for it, `needs` the crew the night's worth (rotaPlan's crewFor); no more in at once than it has places for */
export function shortOf(role: Role, in_: readonly Span[], needs: readonly Need[], auto = false): Short[] {
  const want = needs.filter((n) => n.role === role).map((n) => hoursFor(n.duty, role, auto)).filter((s): s is Span => !!s), out: Short[] = []
  for (let m = NIGHT[0]; m < NIGHT[1]; m += 30) {
    const have = Math.min(PLACES[role], in_.filter((s) => covers(s, m)).length), n = want.filter((s) => covers(s, m)).length - have, last = out.at(-1)
    if (n <= 0) continue
    if (last?.to === m && last.n === n && last.none === !have) last.to = m + 30; else out.push({ from: m, to: m + 30, n, none: !have })
  }
  return out
}
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
/** a stretch of the night as the clock has it: 16:30–00:30 */
export const spanText = ([from, to]: Span) => `${clock(from)}–${clock(to)}`
