// The weather (item 623, the owner's, 2026-11-23: 「增加天氣系統，有時候窗外會下雨，進來的客人會穿雨衣或帶雨傘」): each business day's sky,
// the same however often it's asked, and the rain through its evening. Pure rules (BDD `weather`): ui/GameClock shows it, the grill's
// windows and its door (shops/grill) draw the rain and are heard with it, its customers come in under umbrellas or in raincoats.
//
// - A business day runs from its opening into the small hours: before noon, it's still the day before's (its weather too).
// - Rain all evening about one day in six (RAIN_DAY); cloudy about one in three, and a cloudy evening one time in three has a passing
//   shower (SHOWER_CHANCE): from six to midnight, 40 to 120 minutes of it, coming on over RAIN_EASE minutes and going off over twice that;
//   the rest clear.
// - A rain day's trade is the rainy day's (game/flow's 'rainy': fewer, slower, hungrier customers), and only a rain day's: the opening's own
//   pattern drawn as before (flowOf) otherwise, a rainy one drawn on a dry day made a steady one. A passing shower thins the door a little
//   while it lasts (showerGap).
// - Those who come in while it rains: most with an umbrella, some in a raincoat, a few with neither (each customer their own).
// - (Item 1686, the owner's 「新增天氣颱風天，雨會被斜著吹，傘會被吹開花。」) A typhoon now and then in its season (the shop's calendar,
//   clock's dateAt: July to October, rarely June or November), one day or two running: rain all evening, harder than a rain day's, and the
//   wind (windAt) never still and in gusts (gustAt) every few minutes of the clock, each one quick to come and slower to go, along the street
//   one way all day (windDir). Its trade the typhoon's (game/flow's 'typhoon': few come out in it); the delivery apps stop taking orders for
//   it (typhoonPhone: their riders kept off the road, as the platforms do once the day's work is called off for one), a takeaway rung in still
//   taken, fetched by whoever rang. Nothing of it saved: a save's day is a typhoon or not as its date has it (the days before item 1686 kept
//   their skies but for the few in its season it falls on).
import { unit2 } from '@/game/staff/commute'
import { flowOf, type FlowKind } from '@/game/guests/flow'
import { dateAt } from './clock'

export type Sky = 'clear' | 'cloudy' | 'rain' | 'typhoon'
/** a business day's weather: its sky, and when it rains (session minutes: from that day's midnight, past 24 * 60 after the next) */
export type Weather = { sky: Sky; showers: readonly { from: number; to: number }[]; hard: number }
/** how many days in a hundred are a rain day; a cloudy one; and how many cloudy evenings in a hundred have a shower */
export const RAIN_DAY = 0.17
export const CLOUDY_DAY = 0.33
export const SHOWER_CHANCE = 0.35
/** how many of the clock's minutes a shower takes to come on (twice that to go off) */
export const RAIN_EASE = 8

/** (item 1686) how many days in a hundred one starts in its season's heart (July to October) and at its ends (June, November); how many of those
 * last two days */
export const TYPHOON_START = 0.04, TYPHOON_EDGE = 0.012, TYPHOON_TWO = 0.5
/** the month (0 January) a day's in, by the shop's calendar */
const monthOf = (day: number) => dateAt({ day, minute: 12 * 60 }).getMonth()
const typhoonRoll = (day: number) => {
  const m = monthOf(day)
  const p = m >= 6 && m <= 9 ? TYPHOON_START : m === 5 || m === 10 ? TYPHOON_EDGE : 0
  return p > 0 && unit2(day, 21) < p
}
/** whether a typhoon starts on a day (none within two days of the last's start: one day or two, never three) */
const typhoonStarts = (day: number) => day > 1 && typhoonRoll(day) && !typhoonRoll(day - 1) && !typhoonRoll(day - 2)
/** (item 1686) whether a business day is a typhoon's: the day one starts, or the day after for one that lasts two */
export const isTyphoon = (day: number) => typhoonStarts(day) || (day > 2 && typhoonStarts(day - 1) && unit2(day - 1, 22) < TYPHOON_TWO)
/** (dev, the admin: a sky to see whatever the day; null as the days have it. Never saved) */
let forced: Sky | null = null
export function forceSky(s: Sky | null) { forced = s; last = null }
export const forcedSky = () => forced

/** the business day a moment of the clock belongs to: its small hours are the day before's */
export const businessDay = (day: number, minute: number) => (minute < 12 * 60 ? day - 1 : day)
/** a moment of the clock in its business day's minutes (the small hours past 24 * 60) */
export const sessionMinute = (minute: number) => (minute < 12 * 60 ? minute + 24 * 60 : minute)

/** a business day's weather (the last day asked kept: it's asked every frame) */
let last: { day: number; w: Weather } | null = null
export function weatherOf(day: number): Weather {
  if (last?.day === day) return last.w
  const w = weatherFresh(day)
  last = { day, w }
  return w
}
function weatherFresh(day: number): Weather {
  const r = unit2(day, 1), hard = 0.55 + 0.45 * unit2(day, 2)
  if (forced) return forced === 'clear' || forced === 'cloudy' ? { sky: forced, showers: [], hard } : { sky: forced, showers: [{ from: 12 * 60, to: 36 * 60 }], hard: forced === 'typhoon' ? 0.85 + 0.15 * unit2(day, 2) : hard }
  // (item 1686: a typhoon's day: rain all through it, hard)
  if (isTyphoon(day)) return { sky: 'typhoon', showers: [{ from: 12 * 60, to: 36 * 60 }], hard: 0.85 + 0.15 * unit2(day, 2) }
  // (the shop's first day fine: its guide's day, its first customers (item 175); a wet first day had the rainy trade's few)
  if (day <= 1) return { sky: 'clear', showers: [], hard }
  if (r < RAIN_DAY) return { sky: 'rain', showers: [{ from: 12 * 60, to: 36 * 60 }], hard }
  if (r < RAIN_DAY + CLOUDY_DAY) {
    if (unit2(day, 3) >= SHOWER_CHANCE) return { sky: 'cloudy', showers: [], hard }
    const from = 18 * 60 + Math.floor(unit2(day, 4) * 6 * 60), long = 40 + Math.floor(unit2(day, 5) * 80)
    return { sky: 'cloudy', showers: [{ from, to: from + long }], hard }
  }
  return { sky: 'clear', showers: [], hard }
}

/** how hard it's raining at a moment of the clock (0 dry .. 1 pouring): a shower coming on and going off; a rain day's own swells */
export function rainAt(w: Weather, minute: number) {
  const m = sessionMinute(minute)
  let k = 0
  for (const s of w.showers) {
    if (m <= s.from || m >= s.to) continue
    k = Math.max(k, Math.min(1, (m - s.from) / RAIN_EASE, (s.to - m) / (2 * RAIN_EASE)))
  }
  if (!k) return 0
  // (a rain day's heavier and lighter spells (slow waves); a shower as hard as the day's; item 1686: a typhoon's driven in with its gusts)
  if (w.sky === 'typhoon') return k * w.hard * (0.8 + 0.2 * gustAt(w, minute))
  const swell = w.sky === 'rain' ? 0.8 + 0.2 * Math.sin(m / 37) * Math.sin(m / 23 + 1.3) : 1
  return k * w.hard * swell
}

/** (item 1686) the gusts: one in each GUST_EVERY minutes of the clock (a game minute a second: one every few seconds, as a typhoon's come),
 * a few of those minutes missed (a lull: GUST_LULL of them), each starting somewhere in its first part, lasting GUST_LONG and as strong as it
 * draws; on in GUST_RISE (a squall's sudden), off over the last 45% of it */
export const GUST_EVERY = 7, GUST_LULL = 0.22, GUST_RISE = 0.35
export const GUST_LONG = [1.6, 3.2] as const
/** the wind a typhoon has between its gusts, against the hardest gust's 1 */
export const WIND_BASE = 0.42
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
/** (item 1686) how hard a gust is blowing at a moment of the clock (0 none .. 1 the hardest); none but on a typhoon's day */
export function gustAt(w: Weather, minute: number) {
  if (w.sky !== 'typhoon') return 0
  const m = sessionMinute(minute), slot = Math.floor(m / GUST_EVERY), seed = Math.floor(w.hard * 1e6)
  let g = 0
  // (this slot's, and the last's if it's lasting on into this one)
  for (const j of [slot - 1, slot]) {
    if (unit2(seed + j, 63) < GUST_LULL) continue
    const from = j * GUST_EVERY + unit2(seed + j, 64) * (GUST_EVERY - GUST_LONG[1]), long = GUST_LONG[0] + (GUST_LONG[1] - GUST_LONG[0]) * unit2(seed + j, 65)
    const a = m - from
    if (a <= 0 || a >= long) continue
    const up = ease(a / GUST_RISE), down = ease((long - a) / (0.45 * long))
    g = Math.max(g, (0.55 + 0.45 * unit2(seed + j, 66)) * Math.min(up, down))
  }
  return g
}
/** (item 1686) how hard the wind is at a moment of the clock (0 still .. 1 the hardest gust): a typhoon's never still, its gusts on it; coming
 * on as its rain does. None on any other day (the street's own air is the noren's, as it always was) */
export function windAt(w: Weather, minute: number) {
  if (w.sky !== 'typhoon') return 0
  const m = sessionMinute(minute), s = w.showers[0]
  const on = s ? Math.max(0, Math.min(1, (m - s.from) / RAIN_EASE, (s.to - m) / (2 * RAIN_EASE))) : 0
  return on * (WIND_BASE + (1 - WIND_BASE) * gustAt(w, minute))
}
/** (item 1686) which way along the street a day's wind blows (+1 or -1: the shop's front's x), the same all day */
export const windDir = (day: number) => (unit2(day, 62) < 0.5 ? 1 : -1)

/** the gap between customers against the usual while a passing shower lasts (a rain day's own trade has its rain in it already, a typhoon's too) */
export const showerGap = (w: Weather, minute: number) => (w.sky === 'rain' || w.sky === 'typhoon' ? 1 : 1 + 0.4 * rainAt(w, minute))

/** (item 1686) how an order to take away comes on a typhoon's day: none through the apps (their riders off the road); rung in or walked in for
 * as ever */
export const typhoonPhone = <T extends string>(sky: Sky, by: T): T | 'call' => (sky === 'typhoon' && by === 'app' ? 'call' : by)

/** the opening's pattern of trade by its weather: a rain day's the rainy one, a typhoon's the typhoon's; a dry day's drawn as ever, never the
 * rainy one (a steady day) */
export function flowFor(n: number, sky: Sky): FlowKind {
  if (sky === 'typhoon') return 'typhoon'
  if (sky === 'rain') return 'rainy'
  const f = flowOf(n)
  return f === 'rainy' ? 'steady' : f
}

/** what a customer coming in now has against the rain (by them): an umbrella, a raincoat, neither; nothing when it isn't raining */
export function rainGear(id: number, rain: number): 'umbrella' | 'coat' | null {
  if (rain < 0.15) return null
  const r = unit2(id, 11)
  return r < 0.65 ? 'umbrella' : r < 0.85 ? 'coat' : null
}
