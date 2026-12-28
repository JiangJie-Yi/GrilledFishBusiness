/**
 * (Item 1858, the owner's 「我發現營運很容易虧錢超難賺」「這樣要有個排班表，對吧?!」「我希望自動營運模式可以聰明一點，精打細算一些」) What a night's rota comes to: how many
 * customers it's likely to bring, what those down for it are paid, and how many customers it takes to pay for them; and a week made out by it. The rota's page
 * (ui/panels/WeekRota) and the auto-run (app/domains/autoPilot) both go by it, so what the page says is what the auto-run does. (Item 1975, the owner's 「基本工時為8H」: a crew of
 * eight hour shifts, the kitchen's and the floor's two taking over from each other, both in as it's busiest; it was the same two in the twelve hours and more, four of them overtime)
 */
import { RENT_PER_DAY } from '@/data/osaka'
import type { Role } from '@/data/staff'
import type { DayRecord } from '@/game/money/daySummary'
import { dateAt } from '@/game/world/clock'
import { CLOSE_AT, OPEN_AT, payRate, PREP_PAID } from '@/game/world/hours'
import type { Sky } from '@/game/world/weather'
import { PLACES, tempPay } from './handover'
import { breakPlan } from './mealBreak'
import { dutyOf, hoursFor, WEEK_DAYS, weekFrom, weekSlot, type Duty, type Rota, type Span } from './shifts'

const SHUT = CLOSE_AT + 1440
/** how many nights back a guess goes by, and how much each counts against the one after it */
export const BACK = 7, FADE = 0.8
/** how many customers a night's weather leaves of a fine one's: fewer out in the rain, half in a typhoon (game/guests/flow's gaps are longer than that, but the seats are full
 * part of any night) */
export const SKY_TRADE: Readonly<Record<Sky, number>> = { clear: 1, cloudy: 1, thunder: 0.9, rain: 0.78, typhoon: 0.5 }
/** a shop with no night behind it yet: how many come, what one of them leaves once their food's paid for (NT$), how long past closing it shuts (minutes): what two ordinary
 * nights at ten seats came to (item 1965: 36 and 39 customers, 349 and 313 each, 93 and 108 minutes) */
export const FIRST = { guests: 38, leaves: 330, late: 100 } as const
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

/** the pay at `wage` an hour for the hours in (none, nothing), the night's and the overtime's premiums in: in from the opening, the getting ready before it too (PREP_PAID); in to
 * closing, on `late` minutes past it; `rest`, their break (game/staff/mealBreak), not paid and no part of the eight hours */
export function hoursPay(wage: number, hours: Span | null | undefined, late: number, rest?: Span): number {
  if (!hours) return 0
  const [from, to] = hours, end = to === SHUT ? to + late : to
  let pay = 0, worked = 0
  for (let m = from === OPEN_AT ? from - PREP_PAID : from; m < end; m += 5) {
    if (rest && m >= rest[0] && m < rest[1]) continue
    const min = Math.min(5, end - m)
    worked += min
    pay += ((wage * min) / 60) * payRate((m + 2) % 1440, worked)
  }
  return pay
}
/** whose places a job's are: the counter's two its cashiers' and the manager's together */
const placeOf = (r: Role): Role => (r === 'manager' ? 'cashier' : r)
/** (item 1975) with less than this left of their hours by the time a place of their job's is free, they don't come in for it */
export const WORTH_COMING = 2 * 60
/**
 * (item 1975) The hours each of those down for a night (`on`) is really in for: their shift's, but there has to be a place for them (game/staff/handover's PLACES: one second cook,
 * one third, two on the floor, two at the counter, one in the stock room). One more down than there are places comes in as the first of them goes home, for what's left of theirs;
 * with next to nothing left (WORTH_COMING), not at all, and isn't in it. The first in the first to a place, the longest in of two together
 */
export function seatHours(on: readonly { id: string; role: Role; duty: Duty }[]): Map<string, Span> {
  const out = new Map<string, Span>(), free: Partial<Record<Role, number[]>> = {}
  const down = on.flatMap((h, k) => { const s = hoursFor(h.duty); return s ? [{ id: h.id, r: placeOf(h.role), s, k }] : [] }).sort((a, b) => a.s[0] - b.s[0] || b.s[1] - a.s[1] || a.k - b.k)
  for (const { id, r, s } of down) {
    const at = (free[r] ??= Array.from({ length: PLACES[r] }, () => -Infinity)), p = at.indexOf(Math.min(...at)), from = Math.max(s[0], at[p])
    if (s[1] - from < WORTH_COMING) continue
    at[p] = s[1]
    out.set(id, [from, s[1]])
  }
  return out
}
/** the jobs that have to have someone in the whole night: the floor's, and the kitchen's, its two each other's (handover's dutyList); with nobody, the shop's own stands in */
export const NEEDED: readonly { role: Role; by: readonly Role[] }[] = [{ role: 'server', by: ['server'] }, { role: 'chef', by: ['chef', 'sous'] }]
/** the parts of the night none of those hours covers (the business night's minutes) */
export function gapsIn(on: readonly Span[]): [number, number][] {
  const out: [number, number][] = []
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
  /** the jobs with more down than there are places for (seatHours): the ones over don't come, and aren't paid */
  over: Role[] }
/** a night of the rota: `hands` those hired, `rota` theirs, `late` how long past closing it's likely to shut */
export function nightOf(hands: readonly Hand[], rota: Readonly<Record<string, Pick<Rota, 'shift' | 'week'>>>, day: number, late: number): Night {
  const temps: Night['temps'] = [], over: Role[] = []
  let pay = 0
  const on = hands.map((h) => ({ ...h, duty: dutyOf(rota[h.id], day) })).filter((h) => h.duty !== 'off'), hours = seatHours(on), rests = breakPlan(on, hours)
  for (const h of on) {
    const s = hours.get(h.id), r = placeOf(h.role)
    if (s) pay += hoursPay(h.wage, s, late, rests.get(h.id)); else if (!over.includes(r)) over.push(r)
  }
  for (const { role, by } of NEEDED) {
    const gaps = gapsIn(on.flatMap((h) => { const s = by.includes(h.role) && hours.get(h.id); return s ? [s] : [] })), min = gaps.reduce((s, [a, b]) => s + b - a, 0)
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
/** how many customers a night is worth a third on the floor for, the middle shift (and so two of them from 17:30 till 01:30, not from 18:30 till 00:30), and a stock keeper of its own.
 * (Item 1965: a full night's, no ordinary one's (it was 32): two nights alike but for that, 36 customers each, 88 dishes without a third and 79 with, 1,500 NT$ more in wages) */
export const MID_AT = 44, STOCK_AT = 16
/** (item 1965, the owner's 「每位員工的效益最大化，盡可能不有閒置狀況」 (1902) and a night that pays its way) which nights of the week those are, by the calendar: Monday, Wednesday, Friday and Saturday,
 * so never two running without one. On an ordinary night the 55 to 85 drinks that go are a couple of hours' work for him, and the bins twice, out of the eight hours he's paid some 2,200 NT$ for; the
 * two fridges hold three nights' of them, the toilet rolls and the tissues as many, and the last of the bags are out by the morning with him or without */
export const STOCK_DAYS: ReadonlySet<number> = new Set([1, 3, 5, 6])
/** whether business day `day` has one, `guests` expected: a full night always; and a shop's very `first`, its fridges empty */
export const stockNight = (day: number, guests: number, first = false) =>
  guests >= STOCK_AT && (first || guests >= MID_AT || STOCK_DAYS.has(dateAt({ day, minute: 0 }).getDay()))
/**
 * (Item 2029, the owner's 「工讀生多半是打雜(打掃、洗碗、搬貨)」) how many customers a night's worth a part-timer for: as many as a third on the floor, in whose place he is, who asks for more; and the
 * week's two fullest nights (those with someone at the till). In the middle shift, the busiest of it in his hours (on a night with no stock keeper, the early one, in from a quarter to four: what the vans
 * have put down by the front door that afternoon's his to carry in). Not on an ordinary one: whole nights measured (docs/DETAILS.md), 29 to 39 customers, the kitchen's as many dishes as it can do
 * with him or without, 82 of them, for his 2,200 NT$ and more. And how many for two of them (a guess: no night so full's been measured)
 */
export const PART_AT = MID_AT, PARTS_AT = 56
/**
 * The crew a night of so many customers is worth, the ones it can least do without first; `till`: one of the nights with someone at the till. (Item 1975) Two halves of eight hours:
 * the second cook and a server open it, the third cook and the second server close it, the four of them in together from 18:30 till 00:30 (item 2008's hours; 20:30 before them); the stock keeper with
 * those who open it (item 1999: from 15:45, for what the vans have put down by the front door that afternoon; he was in the middle, from 17:30); the manager the whole of it, twelve hours, on hers. (Item
 * 1858's, whole nights of twelve hours measured: a second on the floor from the opening brought in no more than
 * one from 20:30, 23,445 against 23,425; the owner's own at the fire, the third cook's hands were the ones worth having.) An ordinary night's six against the four of them alone,
 * measured too: the two halves' four cost 3,600 less, had 29 customers and 62 dishes against 33 and 84, somebody waiting three hours for their first bite, and left the shop much the same.
 * (Item 2029) `parts`: how many part-timers the shop has to put down
 */
export function crewFor(guests: number, till = false, stock = true, parts = 0): Need[] {
  const out: Need[] = [{ role: 'chef', duty: 'early' }, { role: 'server', duty: 'early' }, { role: 'sous', duty: 'late' }, { role: 'server', duty: 'late' }]
  if (stock && guests >= STOCK_AT) out.push({ role: 'stock', duty: 'early' })
  const n = Math.min(parts, guests >= PARTS_AT ? 2 : guests >= PART_AT || till ? 1 : 0)
  for (let i = 0; i < n; i++) out.push({ role: 'part', duty: i || stock ? 'mid' : 'early' })
  if (guests >= MID_AT && !n) out.push({ role: 'server', duty: 'mid' })
  if (till) out.push({ role: 'manager', duty: 'all' })
  return out
}
/** and business day `day`'s own, by its place in the week as well (stockNight) */
export const crewOn = (day: number, guests: number, till = false, first = false, parts = 0) => crewFor(guests, till, stockNight(day, guests, first), parts)
/** (item 2029) how many of those hired are part-timers */
export const partsOf = (hands: readonly { role: Role }[]) => hands.reduce((n, h) => n + (h.role === 'part' ? 1 : 0), 0)
/** who can take a place: its own job's; the kitchen's two each other's; the till's, the manager first, then a cashier */
const jobsFor = (role: Role): readonly Role[] => (role === 'manager' ? ['manager', 'cashier'] : role === 'chef' ? ['chef', 'sous'] : role === 'sous' ? ['sous', 'chef'] : [role])
/** the jobs a night's opened and closed by, one after the other: one down for the whole of it is both */
const HALVED: ReadonlySet<Role> = new Set<Role>(['chef', 'sous', 'server'])
/** the most nights a week one's put down for (a sixth or a seventh wears them out, and is paid no better) */
export const NIGHTS_MOST = 5
/**
 * A week made out for `hands` (each job's best first) from business day `from`, `come` the customers expected on each of its seven nights: the busiest night first, each place
 * of its crew to whoever of that job has the fewest nights so far (the best of them, all even), NIGHTS_MOST at most; nobody left for the opening or the closing, the one down for the
 * other of the two is in for both, the four hours over sooner than a temp at a fifth more; nor for that, the place stays open (a temp's, on the floor and at the board). With too few of
 * them for two every night (two on the floor, say), the quieter nights have the one the whole of it, sooner than the two together on five and nobody of the shop's own on the other
 * two; and a third on the floor only with enough left for two every night after it. The cells in `keep` (the player's own) are left as they are and counted; `first`: the shop's never
 * opened yet (stockNight). Back: each one's week, by weekSlot
 */
export function planWeek(hands: readonly Hand[], from: number, come: readonly number[], keep: Readonly<Record<string, readonly (Duty | undefined)[]>> = {}, first = false): Record<string, Duty[]> {
  const week: Record<string, Duty[]> = {}, nights: Record<string, number> = {}
  const kept = (id: string, slot: number) => keep[id]?.[slot]
  for (const h of hands) {
    week[h.id] = Array.from({ length: WEEK_DAYS }, (_, s) => kept(h.id, s) ?? 'off')
    nights[h.id] = week[h.id].filter((d) => d !== 'off').length
  }
  const order = come.map((n, i) => ({ n, day: from + i })).sort((a, b) => b.n - a.n || a.day - b.day), till = tillNights(from, come)
  /** the nights those of such jobs still have in them, and how many of the nights after the `k`-th have none of them down by the player's hand yet */
  const left = (jobs: readonly Role[]) => hands.reduce((s, h) => s + (jobs.includes(h.role) ? Math.max(0, NIGHTS_MOST - nights[h.id]) : 0), 0)
  const bare = (jobs: readonly Role[], k: number) => order.slice(k + 1).filter((o) => !hands.some((h) => jobs.includes(h.role) && (kept(h.id, weekSlot(o.day)) ?? 'off') !== 'off')).length
  for (const [k, { n, day }] of order.entries()) {
    const slot = weekSlot(day), put: Hand[] = [], open: Need[] = []
    const has = hands.flatMap((h) => {
      const d = kept(h.id, slot)
      return !d || d === 'off' ? [] : (d === 'all' && HALVED.has(h.role) ? ['early', 'late'] as const : [d]).map((duty) => ({ role: h.role, duty }))
    })
    for (const need of crewOn(day, n, till.has(day), first && day === from, partsOf(hands))) {
      const jobs = jobsFor(need.role), at = has.findIndex((x) => jobs.includes(x.role) && (x.duty === need.duty || !HALVED.has(need.role)))
      if (at >= 0) { has.splice(at, 1); continue }
      if (HALVED.has(need.role) && (need.duty === 'mid' || put.some((h) => jobs.includes(h.role))) && left(jobs) - 1 < bare(jobs, k) * (need.duty === 'mid' ? 2 : 1)) { open.push(need); continue }
      const who = hands.filter((h) => jobs.includes(h.role) && kept(h.id, slot) === undefined && week[h.id][slot] === 'off' && nights[h.id] < NIGHTS_MOST)
        .sort((a, b) => jobs.indexOf(a.role) - jobs.indexOf(b.role) || nights[a.id] - nights[b.id])[0]
      if (!who) { open.push(need); continue }
      week[who.id][slot] = need.duty
      nights[who.id]++
      put.push(who)
    }
    for (const need of open) {
      const on = HALVED.has(need.role) && need.duty !== 'mid' && put.find((h) => jobsFor(need.role).includes(h.role) && ['early', 'late'].includes(week[h.id][slot]))
      if (on) week[on.id][slot] = 'all'
    }
  }
  return week
}
/**
 * (Item 2029, the owner's 「薪水條件也不會太高」: students, at their classes by day) A part-timer's week as they're taken on, whatever each night's crew is worth: the middle shift, NIGHTS_MOST nights of
 * the seven from business day `from` on, the busiest of them (`come`), the late end of the week where they're all alike; with another of them hired (`others`, their weeks), the nights that one's off
 * first, so somebody's in on all seven. `tonight`: the shop's open, so tonight's one of them. More than that is the player's to put down (整 is theirs to press, as for anyone)
 */
export function partWeek(from: number, come: readonly number[], others: readonly (readonly Duty[])[] = [], tonight = false): Duty[] {
  const weekday = (day: number) => dateAt({ day, minute: 0 }).getDay(), beside = (day: number) => others.filter((w) => w[weekSlot(day)] !== 'off').length
  const on = new Set(come.map((n, i) => ({ n, day: from + i, now: tonight && i === 0 }))
    .sort((a, b) => Number(b.now) - Number(a.now) || beside(a.day) - beside(b.day) || b.n - a.n || weekday(b.day) - weekday(a.day)).slice(0, NIGHTS_MOST).map((x) => weekSlot(x.day)))
  return Array.from({ length: WEEK_DAYS }, (_, s) => (on.has(s) ? 'mid' : 'off'))
}
/** a night's crew as a word to compare: each place's job and part of the night, in order (the till's one place, whoever has it) */
const crewWord = (on: readonly { role: Role; duty: Duty }[]) => on.filter((x) => x.duty !== 'off').map((x) => `${x.role === 'manager' ? 'cashier' : x.role}:${x.duty}`).sort().join()
/**
 * Those hired (`mine`) with the week made out anew for `hands` from business day `from`, by how many are expected each night. `open`: the shop's open, tonight's cells as they
 * are. `hold`: the auto-run's making it: the cells the player put down by hand left as they are, and the nights whose crew's already what they're worth (so it's the same week
 * round again, but for a night that changes); else all of it anew, none of it theirs any more. `only`: these just taken on, everyone else's cells as they are, but for the ones
 * standing in for what they do (the whole night for want of another of the job, a third cook in for the second), back to their own eight hours
 */
export function weekPlanned(mine: Readonly<Record<string, Rota>>, hands: readonly Hand[], days: readonly DayRecord[], from: number, skyOf: (day: number) => Sky,
  { hold = false, open = false, only }: { hold?: boolean; open?: boolean; only?: readonly string[] } = {}): Record<string, Rota> {
  const come = Array.from({ length: WEEK_DAYS }, (_, i) => expectGuests(days, skyOf(from + i), skyOf)), keep: Record<string, (Duty | undefined)[]> = {}
  const made = hold && hands.every((h) => mine[h.id]?.week), till = tillNights(from, come), first = !days.some((d) => d.guests > 0)
  const right = new Set(come.flatMap((n, i) => (made && crewWord(hands.map((h) => ({ role: h.role, duty: dutyOf(mine[h.id], from + i) }))) === crewWord(crewOn(from + i, n, till.has(from + i), first && !i, partsOf(hands))) ? [weekSlot(from + i)] : [])))
  const fresh = only && hands.filter((h) => only.includes(h.id)), standing = (h: Hand, d: Duty, s: number) => !mine[h.id]?.own?.[s] && !(open && s === weekSlot(from)) && HALVED.has(h.role)
    && (d === 'all' || (h.role === 'sous' && d === 'early') || (h.role === 'chef' && d === 'late')) && !!fresh?.some((f) => jobsFor(h.role).includes(f.role))
  for (const h of hands) keep[h.id] = weekFrom(mine[h.id], from).map((d, s) =>
    (only ? !only.includes(h.id) && !standing(h, d, s) : (hold && mine[h.id]?.own?.[s]) || (open && s === weekSlot(from)) || right.has(s)) ? d : undefined)
  const week = planWeek(hands, from, come, keep, first)
  // (every night the same crew as it has: who's in is left as it was too, a place there's nobody for left open and no one moved about over it)
  const words = (dutyAt: (id: string) => readonly Duty[]) => Array.from({ length: WEEK_DAYS }, (_, s) => crewWord(hands.map((h) => ({ role: h.role, duty: dutyAt(h.id)[s] })))).join('|')
  if (made && words((id) => weekFrom(mine[id], from)) === words((id) => week[id])) return { ...mine }
  // (item 2029: a part-timer's, as they're taken on, their own (partWeek))
  if (only) {
    const theirs = hands.filter((h) => h.role === 'part').map((h) => h.id), others = theirs.filter((id) => !only.includes(id)).map((id) => week[id])
    for (const id of theirs) if (only.includes(id)) others.push((week[id] = partWeek(from, come, others, open)))
  }
  // (one taken on with the shop open's wanted now: in tonight, if there's a place)
  if (only && open) for (const id of only) {
    const role = hands.find((h) => h.id === id)?.role, slot = weekSlot(from)
    if (role && role !== 'part' && hands.filter((h) => h.role === role && h.id !== id && week[h.id][slot] !== 'off').length < PLACES[role]) week[id][slot] = 'all'
  }
  return Object.fromEntries(Object.entries(mine).map(([id, r]) => [id, week[id] && (!only || only.includes(id) || r.week?.some((d, s) => week[id][s] !== d))
    ? { ...r, week: week[id], own: hold || (only && !only.includes(id)) ? r.own : undefined } : r]))
}
/** those hired with what each is down for on business day `day` put down for the whole week, by the player's hand */
export const nightCopied = (mine: Readonly<Record<string, Rota>>, day: number): Record<string, Rota> => Object.fromEntries(Object.entries(mine).map(([id, r]) => {
  const duty = dutyOf(r, day)
  return [id, { ...r, week: Array.from({ length: WEEK_DAYS }, () => duty), own: Array.from({ length: WEEK_DAYS }, () => true) }]
}))
/** how many customers pay for a night that costs `pay` in wages, each leaving `each` */
export const breakEven = (pay: number, each: number) => Math.ceil((pay + FIXED) / Math.max(1, each))
