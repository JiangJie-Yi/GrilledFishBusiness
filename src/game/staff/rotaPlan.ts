/**
 * (Item 1858, the owner's 「我發現營運很容易虧錢超難賺」「這樣要有個排班表，對吧?!」「我希望自動營運模式可以聰明一點，精打細算一些」) What a night's rota comes to: how many
 * customers it's likely to bring, what those down for it are paid, and how many customers it takes to pay for them; and a week made out by it. The rota's page
 * (ui/panels/WeekRota) and the auto-run (app/domains/autoPilot) both go by it, so what the page says is what the auto-run does.
 */
import { RENT_PER_DAY } from '@/data/osaka'
import type { Role } from '@/data/staff'
import type { DayRecord } from '@/game/money/daySummary'
import { dateAt } from '@/game/world/clock'
import { CLOSE_AT, OPEN_AT, payRate } from '@/game/world/hours'
import type { Sky } from '@/game/world/weather'
import { PLACES, tempPay } from './handover'
import { DUTY_HOURS, dutyOf, hoursFor, WEEK_DAYS, weekFrom, weekSlot, type Duty, type Rota } from './shifts'

const SHUT = CLOSE_AT + 1440
/** how many nights back a guess goes by, and how much each counts against the one after it */
export const BACK = 7, FADE = 0.8
/** how many customers a night's weather leaves of a fine one's: fewer out in the rain, half in a typhoon (game/guests/flow's gaps are longer than that, but the seats are full
 * part of any night) */
export const SKY_TRADE: Readonly<Record<Sky, number>> = { clear: 1, cloudy: 1, thunder: 0.9, rain: 0.78, typhoon: 0.5 }
/** a shop with no night behind it yet: how many come, what one of them leaves once their food's paid for (NT$), how long past closing it shuts (minutes) */
export const FIRST = { guests: 38, leaves: 370, late: 120 } as const
/** what a night costs beside the wages and the food: the rent, and about the power and water */
export const FIXED = RENT_PER_DAY + 260

/** the nights a guess goes by: the last BACK with anyone in, each with what it counts for */
function backOver(days: readonly DayRecord[]) {
  const last = days.filter((d) => d.guests > 0).slice(-BACK)
  return last.map((d, i) => ({ d, k: FADE ** (last.length - 1 - i) }))
}
/** how many customers a night under `sky` is likely to bring, by the nights before it and their weather (`skyOf`) */
export function expectGuests(days: readonly DayRecord[], sky: Sky, skyOf: (day: number) => Sky): number {
  let n = 0, k = 0
  for (const x of backOver(days)) { n += (x.k * x.d.guests) / SKY_TRADE[skyOf(x.d.day)]; k += x.k }
  return Math.round((k ? n / k : FIRST.guests) * SKY_TRADE[sky])
}
/** what one customer leaves once their food, the cards' fee and the rest that goes by the customer are paid for, by those nights: the takings less all but the wages, the
 * rent and the power, over how many came; kept within reason (one night's goods bought in, or a refund, isn't what they leave) */
export function leavesEach(days: readonly DayRecord[]): number {
  let left = 0, n = 0
  for (const { d, k } of backOver(days)) if (d.wage !== undefined) { left += k * (d.profit + d.wage + FIXED); n += k * d.guests }
  return n ? Math.min(700, Math.max(250, left / n)) : FIRST.leaves
}
/** how long past closing the shop's been shutting (minutes, those nights') */
export function lateBy(days: readonly DayRecord[]): number {
  let m = 0, n = 0
  for (const { d, k } of backOver(days)) if (d.late !== undefined) { m += k * d.late; n += k }
  return n ? Math.round(m / n) : FIRST.late
}

/** the pay at `wage` an hour for the hours in (game/staff/shifts' hoursFor; none, nothing), the night's and the overtime's premiums in; in to closing, on `late` minutes past it */
export function hoursPay(wage: number, hours: readonly [from: number, to: number] | null, late: number): number {
  if (!hours) return 0
  const [from, to] = hours, end = to === SHUT ? to + late : to
  let pay = 0
  for (let m = from; m < end; m += 15) pay += ((wage * Math.min(15, end - m)) / 60) * payRate((m + 7) % 1440, m + 7 - from)
  return pay
}
/** the parts of the night none of `duties` covers (the business night's minutes) */
export function gapsIn(duties: readonly Duty[]): [number, number][] {
  const on = duties.filter((d): d is Exclude<Duty, 'off'> => d !== 'off').map((d) => DUTY_HOURS[d]), out: [number, number][] = []
  for (let m = OPEN_AT; m < SHUT; m += 30) {
    if (on.some(([a, b]) => m >= a && m < b)) continue
    const last = out.at(-1)
    if (last?.[1] === m) last[1] = m + 30; else out.push([m, m + 30])
  }
  return out
}
export type Hand = { id: string; role: Role; wage: number }
export type Night = {
  /** what those down for it are paid, a temp's for the parts nobody's down for the floor or the board in it */
  pay: number
  /** the parts of it with a temp: whose job, and how many minutes */
  temps: { role: Role; min: number }[]
  /** the jobs with more down at once than there are places for (game/staff/handover's PLACES): the ones over don't come, and aren't paid */
  over: Role[] }
/** a night of the rota: `hands` those hired, `rota` theirs, `late` how long past closing it's likely to shut, `auto` the auto-run's on (its jobs' own hours, hoursFor) */
export function nightOf(hands: readonly Hand[], rota: Readonly<Record<string, Pick<Rota, 'shift' | 'week'>>>, day: number, late: number, auto = false): Night {
  const temps: Night['temps'] = [], over: Role[] = [], n: Partial<Record<Role, number>> = {}
  let pay = 0
  const on = hands.map((h) => ({ ...h, duty: dutyOf(rota[h.id], day) })).filter((h) => h.duty !== 'off')
  // (the counter's two places its cashiers' and the manager's together)
  const place = (r: Role): Role => (r === 'manager' ? 'cashier' : r), both = on.some((h) => h.role === 'cashier') && on.some((h) => h.role === 'manager')
  for (const h of on) {
    const r = place(h.role)
    if ((n[r] = (n[r] ?? 0) + 1) > PLACES[r]) {
      // (one more than there are places is let in where the two parts of the night make up one place between them)
      const [a, b] = [on.filter((x) => place(x.role) === r && x.duty !== 'late').length, on.filter((x) => place(x.role) === r && x.duty !== 'early').length]
      if (Math.max(a, b) > PLACES[r]) { if (!over.includes(r)) over.push(r); continue }
    }
    pay += hoursPay(h.wage, hoursFor(h.duty, h.role, auto, both), late)
  }
  for (const role of ['server', 'chef'] as const) {
    const gaps = gapsIn(on.filter((h) => h.role === role).map((h) => h.duty)), min = gaps.reduce((s, [a, b]) => s + b - a, 0)
    if (!min) continue
    temps.push({ role, min })
    for (const [a, b] of gaps) for (let m = a; m < b + (b === SHUT ? late : 0); m += 15) pay += (tempPay(role, day) / 4) * payRate((m + 7) % 1440, m - a)
  }
  return { pay: Math.round(pay), temps, over }
}
/** a place to fill on a night: whose job, and which part of it */
export type Need = { role: Role; duty: Exclude<Duty, 'off'> }
/** how many nights a week the till has someone of its own. Measured (whole nights, docs/DETAILS.md's item 1858): with one the takings were no higher (21,109 a night
 * against 22,288) and the wages 3,000 more; the other nights one of the floor, or a cook, comes round to it for each who pays (tillHelp; item 1936). The manager's kept on for the two
 * fullest (item 1666, the owner's: he's to be in under the auto-run too), a Saturday and a Friday where they're all alike */
export const TILL_NIGHTS = 2, TILL_GUESTS = 20
/** which business days those are, of the seven from `from` on, `come` the customers expected on each */
export function tillNights(from: number, come: readonly number[]): ReadonlySet<number> {
  const weekday = (day: number) => dateAt({ day, minute: 0 }).getDay()
  return new Set(come.map((n, i) => ({ n, day: from + i })).filter((x) => x.n >= TILL_GUESTS).sort((a, b) => b.n - a.n || weekday(b.day) - weekday(a.day))
    .slice(0, TILL_NIGHTS).map((x) => x.day))
}
/** the crew a night of so many customers is worth (measured, whole nights of each: docs/DETAILS.md's item 1858); `till`: one of the nights with someone at the till */
export function crewFor(guests: number, till = false): Need[] {
  const out: Need[] = [{ role: 'chef', duty: 'all' }, { role: 'server', duty: 'all' }]
  // (measured, a whole night of each: a second on the floor from the opening brought in no more than one from 20:30, 23,445 against 23,425; the whole night only when it's
  // fuller than eight places usually turn over)
  if (guests >= 16) out.push({ role: 'server', duty: guests >= 46 ? 'all' : 'late' })
  // (a third cook pays for himself on a full night and not on a thin one: 22,288 taken and 34 served with him, 18,379 and 31 without, his pay 3,450 of the 3,909 more)
  if (guests >= 28) out.push({ role: 'sous', duty: 'late' })
  out.push({ role: 'stock', duty: 'late' })
  if (till) out.push({ role: 'manager', duty: 'late' })
  return out
}
/** who can take a place: its own job's; the till's, the manager first, then a cashier */
const jobsFor = (role: Role): readonly Role[] => (role === 'manager' ? ['manager', 'cashier'] : [role])
/** the most nights a week one's put down for (a sixth or a seventh wears them out, and is paid no better) */
export const NIGHTS_MOST = 5
/**
 * A week made out for `hands` (each job's best first) from business day `from`, `come` the customers expected on each of its seven nights: the busiest night first, each place
 * of its crew to whoever of that job has the fewest nights so far (the best of them, all even), NIGHTS_MOST at most; nobody left, the place stays open (a temp's, on the floor
 * and at the board). The cells in `keep` (the player's own) are left as they are and counted. Back: each one's week, by weekSlot
 */
export function planWeek(hands: readonly Hand[], from: number, come: readonly number[], keep: Readonly<Record<string, readonly (Duty | undefined)[]>> = {}): Record<string, Duty[]> {
  const week: Record<string, Duty[]> = {}, nights: Record<string, number> = {}
  const kept = (id: string, slot: number) => keep[id]?.[slot]
  for (const h of hands) {
    week[h.id] = Array.from({ length: WEEK_DAYS }, (_, s) => kept(h.id, s) ?? 'off')
    nights[h.id] = week[h.id].filter((d) => d !== 'off').length
  }
  const order = come.map((n, i) => ({ n, day: from + i })).sort((a, b) => b.n - a.n || a.day - b.day), till = tillNights(from, come)
  for (const { n, day } of order) {
    const slot = weekSlot(day)
    const has = hands.filter((h) => kept(h.id, slot) !== undefined && kept(h.id, slot) !== 'off').map((h) => h.role)
    for (const need of crewFor(n, till.has(day))) {
      const jobs = jobsFor(need.role), at = has.findIndex((r) => jobs.includes(r))
      if (at >= 0) { has.splice(at, 1); continue }
      const who = hands.filter((h) => jobs.includes(h.role) && kept(h.id, slot) === undefined && week[h.id][slot] === 'off' && nights[h.id] < NIGHTS_MOST)
        .sort((a, b) => jobs.indexOf(a.role) - jobs.indexOf(b.role) || nights[a.id] - nights[b.id])[0]
      if (!who) continue
      week[who.id][slot] = need.duty
      nights[who.id]++
    }
  }
  return week
}
/** a night's crew as a word to compare: each place's job and part of the night, in order (the till's one place, whoever has it) */
const crewWord = (on: readonly { role: Role; duty: Duty }[]) => on.filter((x) => x.duty !== 'off').map((x) => `${x.role === 'manager' ? 'cashier' : x.role}:${x.duty}`).sort().join()
/**
 * Those hired (`mine`) with the week made out anew for `hands` from business day `from`, by how many are expected each night. `open`: the shop's open, tonight's cells as they
 * are. `hold`: the auto-run's making it: the cells the player put down by hand left as they are, and the nights whose crew's already what they're worth (so it's the same week
 * round again, but for a night that changes); else all of it anew, none of it theirs any more. `only`: these just taken on, everyone else's cells as they are
 */
export function weekPlanned(mine: Readonly<Record<string, Rota>>, hands: readonly Hand[], days: readonly DayRecord[], from: number, skyOf: (day: number) => Sky,
  { hold = false, open = false, only }: { hold?: boolean; open?: boolean; only?: readonly string[] } = {}): Record<string, Rota> {
  const come = Array.from({ length: WEEK_DAYS }, (_, i) => expectGuests(days, skyOf(from + i), skyOf)), keep: Record<string, (Duty | undefined)[]> = {}
  const made = hold && hands.every((h) => mine[h.id]?.week), till = tillNights(from, come)
  const right = new Set(come.flatMap((n, i) => (made && crewWord(hands.map((h) => ({ role: h.role, duty: dutyOf(mine[h.id], from + i) }))) === crewWord(crewFor(n, till.has(from + i))) ? [weekSlot(from + i)] : [])))
  for (const h of hands) keep[h.id] = weekFrom(mine[h.id], from).map((d, s) =>
    (only ? !only.includes(h.id) : (hold && mine[h.id]?.own?.[s]) || (open && s === weekSlot(from)) || right.has(s)) ? d : undefined)
  const week = planWeek(hands, from, come, keep)
  // (every night the same crew as it has: who's in is left as it was too, a place there's nobody for left open and no one moved about over it)
  const words = (dutyAt: (id: string) => readonly Duty[]) => Array.from({ length: WEEK_DAYS }, (_, s) => crewWord(hands.map((h) => ({ role: h.role, duty: dutyAt(h.id)[s] })))).join('|')
  if (made && words((id) => weekFrom(mine[id], from)) === words((id) => week[id])) return { ...mine }
  // (one taken on with the shop open's wanted now: in tonight, if there's a place)
  if (only && open) for (const id of only) {
    const role = hands.find((h) => h.id === id)?.role, slot = weekSlot(from)
    if (role && hands.filter((h) => h.role === role && h.id !== id && week[h.id][slot] !== 'off').length < PLACES[role]) week[id][slot] = 'all'
  }
  return Object.fromEntries(Object.entries(mine).map(([id, r]) => [id, week[id] && (!only || only.includes(id)) ? { ...r, week: week[id], own: hold ? r.own : undefined } : r]))
}
/** those hired with what each is down for on business day `day` put down for the whole week, by the player's hand */
export const nightCopied = (mine: Readonly<Record<string, Rota>>, day: number): Record<string, Rota> => Object.fromEntries(Object.entries(mine).map(([id, r]) => {
  const duty = dutyOf(r, day)
  return [id, { ...r, week: Array.from({ length: WEEK_DAYS }, () => duty), own: Array.from({ length: WEEK_DAYS }, () => true) }]
}))
/** how many customers pay for a night that costs `pay` in wages, each leaving `each` */
export const breakEven = (pay: number, each: number) => Math.ceil((pay + FIXED) / Math.max(1, each))
