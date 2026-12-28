// (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」) The washing of those living upstairs, out on the balcony (blender/dorm.py): hung over its pole late in the morning of a dry day, taken in
// again just before the shop opens, or at dusk if one of them has the day off, or as soon as it rains; folded then, the towels back over their rack. A wet day it doesn't go out at all, and dries indoors as
// it always did. Somebody's always seen to have done it: those up there, or the owner, up the stair for it and down again (his own washing, with nobody living in; theirs, with them all at work). He was never
// seen to do any, a new shop's pole stood empty all day, and it was in by a quarter to three, long before the hour the clock's put on to (four). Pure numbers: game/staff/dormHome has them see to it,
// staff/Boss him, rooms/dorm/Airing draws what hangs there.
import { LIGHT_AT } from '@/game/kitchen/fireTend'
import { OPEN_AT } from '@/game/world/hours'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { unit2 } from './commute'
import { WASH_ALL } from './dormPlaces'

/** raining this hard (game/world/weather's rainAt), it's not left out in it */
export const WET = 0.03
/** a day up there goes from ten to ten: the minutes of it gone by the clock's `minute` */
export const sinceTen = (minute: number) => (((minute - 600) % 1440) + 1440) % 1440
/** a day's hours for it, in minutes since ten: when it's hung out, when it's taken in (`in`, before the shop opens; `dusk`, with somebody up there for the day), and when it first rains on it (never:
 * Infinity); `own`, the owner's own, nobody living in; `asked`, the player's had it taken in there and then */
export type WashPlan = { out: number; in: number; dusk: number; wet: number; own?: boolean; asked?: boolean }
/** how long it takes to dry, at the least; to hang it all out, and to take it all in (minutes) */
const DRY = 90, AIRING = 40, TAKING = 30
/** (hung out from ten past eleven, they're up at eleven; no later than twenty past one; in from three minutes past four: the clock put on to four, there it still hangs, and it's in before the doors open at
 * half past) */
const OUT = [70, 30] as const, OUT_LAST = 200, IN = [363, 2] as const, DUSK = [430, 30] as const
/** it's worth hanging out with this long yet for it to dry (minutes) */
export const DRY_LEAST = 60
const rainOn = (day: number, minute: number) => rainAt(weatherOf(businessDay(day, minute)), minute)

/** the hours for it on the day `day` up there (the calendar's: from its ten in the morning); null: it's not to be hung out, there's no hour and a half without rain for it. `lodged`: somebody lives up
 * there, it's theirs; nobody does, it's the owner's */
export function washDay(day: number, rain: (day: number, minute: number) => number = rainOn, lodged = true): WashPlan | null {
  const wet = (m: number) => rain(day, m + 600) >= WET
  const dry = (from: number) => { for (let m = from; m <= from + DRY; m += 5) if (wet(m)) return false; return true }
  let out = OUT[0] + Math.round(OUT[1] * unit2(day, 2015))
  while (out <= OUT_LAST && !dry(out)) out += 10
  if (out > OUT_LAST) return null
  const dusk = DUSK[0] + Math.round(DUSK[1] * unit2(day, 2017))
  let first = Infinity
  for (let m = out + DRY; m < dusk; m += 5) if (wet(m)) { first = m; break }
  return { out, in: IN[0] + Math.round(IN[1] * unit2(day, 2016)), dusk, wet: first, own: !lodged }
}
/** where it'd be by the clock, seen to by whoever was there: in its basket yet, out on the pole, or in again (`stays`: somebody up there for the day) */
export function washAt(p: WashPlan, minute: number, stays: boolean): 'basket' | 'line' | 'in' {
  const m = sinceTen(minute)
  return m >= Math.min(stays ? p.dusk : p.in, p.wet) + TAKING ? 'in' : m >= p.out + AIRING ? 'line' : 'basket'
}

// ---------------------------------------------------------------- with nobody looking
/** how it stands, the room looked at or not: which day's it is (up there), the minute of it as last told (`m`, since ten), how many pieces of it are on the pole, whether that's done with for the day */
export type WashNow = { day: number; m: number; out: number; done: boolean }
export const newWash = (): WashNow => ({ day: -1, m: 0, out: 0, done: false })
/** the clock put on by more than this at once (minutes): what was skipped of the day went by for them as any does */
export const SKIPPED = 20
/** with them all off to work, it's the owner's to take in; back up here with it out still (he never got to it), whoever's up first sees to it from so long after its hour (minutes) */
export const LEFT_TO_HIM = 60
/** gone on with to the clock's `minute` of the day `day`, nobody looking: begun as another day begins; the hours skipped (or the page just opened), as they'd have it; else seen to in its time by whoever of
 * those living in is up there to (`up`), and left as it is with nobody there: that's for the owner (ownersWash). `stays`: one of them's off for the day */
export function washGoes(w: WashNow, day: number, minute: number, plan: WashPlan | null, up: boolean, stays: boolean): WashNow {
  const m = sinceTen(minute), another = w.day !== day, skipped = m - (another ? 0 : w.m) > SKIPPED
  if (another) { w.day = day; w.out = 0; w.done = !plan }
  w.m = m
  if (w.done || !plan) return w
  if (skipped) { const at = washAt(plan, minute, stays); w.out = at === 'line' ? WASH_ALL : 0; w.done = at === 'in'; return w }
  if (w.out) { if (up && m >= Math.min(plan.asked ? plan.in : stays ? plan.dusk : plan.in + LEFT_TO_HIM, plan.wet) + TAKING) { w.out = 0; w.done = true } } else if (m >= lastOut(plan, stays)) w.done = true
  else if (up && !plan.own && m >= plan.out + AIRING) w.out = WASH_ALL
  return w
}
/** no use hanging it out from then on: it dries indoors */
export const lastOut = (p: WashPlan, stays: boolean) => Math.min(stays ? p.dusk : p.in, p.wet) - DRY_LEAST
/** what of it there is for the owner to see to just now, up the stair for it as soon as he's free: his own hung out; what's out there taken in, its hour come or the rain on it (`rain`), with nobody of those
 * living in up there to (`up`); null: nothing */
export function ownersWash(w: WashNow, plan: WashPlan | null, rain: number, up: boolean): 'air' | 'bringIn' | null {
  if (!plan || w.done) return null
  if (w.out) return !up && (rain >= WET || w.m >= plan.in) ? 'bringIn' : null
  return plan.own && rain < WET && w.m >= plan.out && w.m < lastOut(plan, false) ? 'air' : null
}
/** whether the evening's fire comes before it: its charcoal laid (`laid` sticks) and black yet (`red`, how many burn), from its hour till the doors open (game/kitchen/fireTend). Lit, it catches while he's
 * up there; the washing first, there'd be no fire for the first orders. Not with the rain on the washing (`wet`) */
export const fireFirst = (s: { minute: number; laid: number; red: number; wet: boolean }) => !s.wet && s.laid > 0 && s.red === 0 && s.minute >= LIGHT_AT && s.minute < OPEN_AT
/** how long he's at it with nobody looking, his foot on the stair till he's off down it again (s), as it takes him looked at; and what's come of it once he's been `t` of them at it: all of it, or as far as
 * he'd got, called down again */
export const WASH_S = { air: 34, bringIn: 22 } as const
export function washedBy(w: WashNow, what: 'air' | 'bringIn', t: number) {
  // (the first piece and the last: out of the machine first, or back into the basket after)
  const [from, to] = what === 'air' ? [13, 33] : [3.5, 16], n = Math.floor(WASH_ALL * Math.max(0, Math.min(1, (t - from) / (to - from))))
  w.out = what === 'air' ? Math.max(w.out, n) : Math.min(w.out, WASH_ALL - n)
  if (what === 'bringIn' && !w.out) w.done = true
}
