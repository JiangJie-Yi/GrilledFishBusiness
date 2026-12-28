// (item 1977) How fast each good goes, so what's ordered lasts till its van comes and through the night after it. Till now what was ordered was in stock that
// moment, so a couple of portions on hand did (economy's LEAN_PAR); with an hour or more to wait it runs out first.
//
// Pure: portions an hour of each good, an average over the shop's last open hours that forgets the older ones, told by whoever does the ordering as it looks round.
import { CLOSE_AT, LAST_CALL_MIN, OPEN_AT, inHours } from '@/game/world/hours'
import { DAY_LEAD, LEAD_SPREAD, NIGHT_LEAD } from './deliveries'
import { allInBy } from './doorStack'

export type Pace = Record<string, number>
/** how far back the average looks, in open hours: a night and a bit */
export const PACE_OVER = 14
/** what a dish is taken to go at before it's known (portions an hour: some six a night) */
export const PACE_NEW = 0.5

/** the pace once `hours` more have gone by with `used` of each gone (nought for one that was there and didn't go; one not named, as it was: there was none to go);
 * one never seen before starts from what a new dish is taken to go at */
export function paceAfter(pace: Readonly<Pace>, used: Readonly<Record<string, number>>, hours: number): Pace {
  const out: Pace = { ...pace }
  if (!(hours > 0)) return out
  const keep = Math.exp(-hours / PACE_OVER)
  for (const id in used) out[id] = (pace[id] ?? PACE_NEW) * keep + (Math.max(0, used[id]) / hours) * (1 - keep)
  return out
}
/** how much over the average is kept in hand, of its root: what keeps a night or more; what goes off by the next evening (at room temperature); and to say whether a
 * van's wanted now, the shop open */
export const MARGIN = 1.6, MARGIN_SHORT = 0.8, MARGIN_CALL = 0.7
/** how many portions short the rest of the night must look, all told, for a van to be called out for it: a slow dish's last one gone waits for tomorrow's order */
export const WORTH_A_VAN = 2
/** as many as are likely to go in `hours` at that pace: what goes on the average, and a margin for the evenings it goes faster (the root of it: orders come in as they
 * please), `q` portions to a dish */
export function likely(rate: number, hours: number, q = 1, margin = MARGIN) {
  const n = (rate * Math.max(0, hours)) / q
  return n > 0 ? Math.ceil((n + margin * Math.sqrt(n)) * q - 1e-9) : 0
}

/** the minute tomorrow's order is wanted at the door: an hour and three quarters before the shop opens, so it's put away by then. (Item 1999: from 15:00 what three vans bring, put down by the
 * front door, signed for and carried in by the shop's own, wasn't all of it in the stock room as the doors opened: game/stock/doorStack's allInBy) */
export const WANTED_AT = OPEN_AT - 105
/** (item 1999) an evening's van due, how long till what it's brought is all in the stock room: two armfuls put down by the front door, signed for and carried in by one of the shop's own */
export const NIGHT_IN = allInBy([{ due: 0, lots: 2 }], [0])
/** the shop's day begins to order this long before that (a van takes an hour): with nobody in to order at closing time, the owner on the phone after lunch */
export const DAY_FROM = WANTED_AT - DAY_LEAD - 10

/**
 * When the ordering's done, and what for: `close`, at the last call, the night's done, what tomorrow night takes, for tomorrow afternoon; `day`, before the shop
 * opens, the same, what's still wanting of it; `night`, the shop open, only what won't last till a van could come, and only while there's an evening left to sell it in;
 * null, not now. `keeper`, till when the stock keeper's in tonight (the night's minutes, on past 24:00; null: none is): the last van's there, and what it's brought carried in, before he's off
 */
export type BuyPhase = 'close' | 'day' | 'night'
export function buyPhase(minute: number, keeper: number | null = null): BuyPhase | null {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  if (m >= DAY_FROM && m < OPEN_AT) return 'day'
  if (!inHours(m)) return null
  const left = hoursLeft(m)
  if (left <= 0) return 'close'
  if (keeper !== null && (m < OPEN_AT ? m + 1440 : m) + NIGHT_LEAD + LEAD_SPREAD + NIGHT_IN > keeper) return null
  return left * 60 >= NIGHT_LEAD + NIGHT_IN + 30 ? 'night' : null
}
/** the hours still to go till the last call (0 from then on) */
export const hoursLeft = (minute: number) => {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return inHours(m) ? Math.max(0, (((CLOSE_AT - m + 1440) % 1440) - LAST_CALL_MIN) / 60) : 0
}
/** a night's open hours, to the last call */
export const NIGHT_HOURS = ((CLOSE_AT - OPEN_AT + 1440) % 1440) / 60 - LAST_CALL_MIN / 60
/** what an order's for at this minute (buyPhase): the hours it has to last once it's in, and how long before that it comes */
export function buyPlan(minute: number, closing = false, keeper: number | null = null): { phase: BuyPhase; hours: number; lead: number } | null {
  const phase = closing ? 'close' : buyPhase(minute, keeper)
  if (!phase) return null
  const lead = (phase === 'night' ? NIGHT_LEAD + NIGHT_IN : 0) / 60
  return { phase, lead, hours: phase === 'night' ? Math.max(0, hoursLeft(minute) - lead) : NIGHT_HOURS }
}
/** the minute an order put down now is wanted no sooner than (absolute minutes): at closing time (or `closing`: the shop shutting up early), tomorrow afternoon's */
export function wantedFrom(now: number, closing = false): number | undefined {
  if (!closing && buyPhase(now % 1440) !== 'close') return undefined
  const day = Math.floor(now / 1440), m = now % 1440
  return (m < WANTED_AT ? day : day + 1) * 1440 + WANTED_AT
}
