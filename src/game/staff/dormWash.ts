// (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」) The washing of those living upstairs, out on the balcony (blender/dorm.py): hung over its pole late in the morning of a dry day, taken in
// again before the last of them goes down to work, or at dusk if one of them has the day off, or as soon as it rains; folded then, the towels back over their rack. A wet day it doesn't go out at all, and
// dries indoors as it always did. Pure numbers: game/staff/dormHome has them see to it, rooms/dorm/Airing draws what hangs there.
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { unit2 } from './commute'

/** raining this hard (game/world/weather's rainAt), it's not left out in it */
export const WET = 0.03
/** a day up there goes from ten to ten: the minutes of it gone by the clock's `minute` */
export const sinceTen = (minute: number) => (((minute - 600) % 1440) + 1440) % 1440
/** a day's hours for it, in minutes since ten: when it's hung out, when it's taken in (`in`, before work; `dusk`, with somebody up there for the day), and when it first rains on it (never: Infinity) */
export type WashPlan = { out: number; in: number; dusk: number; wet: number }
/** how long it takes to dry, at the least; to hang it all out, and to take it all in (minutes) */
const DRY = 90, AIRING = 40, TAKING = 30
/** (hung out from ten past eleven, they're up at eleven; no later than twenty past one; in from twenty-five to three: the first of them's due downstairs at twenty to four) */
const OUT = [70, 30] as const, OUT_LAST = 200, IN = [275, 10] as const, DUSK = [430, 30] as const
const rainOn = (day: number, minute: number) => rainAt(weatherOf(businessDay(day, minute)), minute)

/** the hours for it on the day `day` up there (the calendar's: from its ten in the morning); null: it's not to be hung out, there's no hour and a half without rain for it, or nobody lives up there
 * (`lodged`: it's theirs) */
export function washDay(day: number, rain: (day: number, minute: number) => number = rainOn, lodged = true): WashPlan | null {
  if (!lodged) return null
  const wet = (m: number) => rain(day, m + 600) >= WET
  const dry = (from: number) => { for (let m = from; m <= from + DRY; m += 5) if (wet(m)) return false; return true }
  let out = OUT[0] + Math.round(OUT[1] * unit2(day, 2015))
  while (out <= OUT_LAST && !dry(out)) out += 10
  if (out > OUT_LAST) return null
  const dusk = DUSK[0] + Math.round(DUSK[1] * unit2(day, 2017))
  let first = Infinity
  for (let m = out + DRY; m < dusk; m += 5) if (wet(m)) { first = m; break }
  return { out, in: IN[0] + Math.round(IN[1] * unit2(day, 2016)), dusk, wet: first }
}
/** where it'd be by the clock, seen to by whoever was there: in its basket yet, out on the pole, or in again (`stays`: somebody up there for the day) */
export function washAt(p: WashPlan, minute: number, stays: boolean): 'basket' | 'line' | 'in' {
  const m = sinceTen(minute)
  return m >= Math.min(stays ? p.dusk : p.in, p.wet) + TAKING ? 'in' : m >= p.out + AIRING ? 'line' : 'basket'
}
