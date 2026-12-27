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
//   wind (windAt) never still and in gusts (gustAt) every few minutes of the clock, each one quick to come and slower to go (which way it
//   blows is the shop's: shops/grill's windNow). Its trade the typhoon's (game/flow's 'typhoon': few come out in it); the delivery apps stop taking orders for
//   it (typhoonPhone: their riders kept off the road, as the platforms do once the day's work is called off for one), a takeaway rung in still
//   taken, fetched by whoever rang. Nothing of it saved: a save's day is a typhoon or not as its date has it (the days before item 1686 kept
//   their skies but for the few in its season it falls on).
// - (Item 1707, the owner's 「增添氣候，偶爾會有雷雨天」) A thunderstorm now and then (THUNDER_SUMMER of the days May to September, Taiwan's
//   afternoon storms; THUNDER_EDGE in March, April and October) on top of one in every STORM_EVERY days whatever the season (item 1822): more
//   often than a typhoon, less than a rain day. Its day's fine till the storm builds in the afternoon: the sky darkening and a wind getting up an hour before it breaks (stormAt, windAt's
//   gust front), then a hard rain for an hour or three, lightning all through it (boltAt: far off mostly, now and then a near one), going off
//   to a clear night. Its trade a dry day's, thinner while it storms (showerGap), more ordering to take away (stormTakeaway); the delivery apps
//   keep taking orders (their riders out in raincoats).
// - (Item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」) A rain day's rain comes in spells (spellsOf): three to six of them through its
//   evening, light and heavy by turns, each its own strength from 10 to 100 %, ten to thirty minutes going from one to the next, and now and then
//   a pause of twenty minutes to an hour between two. It rained the evening through at one strength before (44 to 80 %, a day's own), never a
//   drizzle and never a break. All that's to do with the rain goes by this one number (game/world/rainLook has what's drawn and heard by it);
//   it's told on the page (rainPercent, rainWord: ui/hud/GameClock). Its trade over the evening's the same as before, its customers only
//   quicker to come in a lull and slower in a downpour (showerGap).
// - (Item 1822, the owner's 「偶爾會有雷雨天記得做」, asked again: item 1707's storms kept to March to October, and the shop's calendar begins in
//   December: none before its 151st day) The storms all the year round, one at the least in any twenty days running (thunderDue), more of them
//   in the warm months.
import { unit2 } from '@/game/staff/commute'
import { flowOf, hourGap, type FlowKind } from '@/game/guests/flow'
import { dateAt } from './clock'
import { CLOSE_AT, OPEN_AT } from './hours'

export type Sky = 'clear' | 'cloudy' | 'rain' | 'typhoon' | 'thunder'
/** (item 1821) a stretch of a rain day's rain: from one session minute to another, how hard (0..1; 0 a pause) */
export type Spell = { from: number; to: number; k: number }
/** a business day's weather: its sky, and when it rains (session minutes: from that day's midnight, past 24 * 60 after the next). (Item 1821) a
 * rain day's: its spells, one after another through it, and how hard it rains over its hours on the whole, as its customers come (`usual`) */
export type Weather = { sky: Sky; showers: readonly { from: number; to: number }[]; hard: number; spells?: readonly Spell[]; usual?: number }
/** how many days in a hundred are a rain day; a cloudy one; and how many cloudy evenings in a hundred have a shower */
export const RAIN_DAY = 0.17
export const CLOUDY_DAY = 0.33
export const SHOWER_CHANCE = 0.35
/** how many of the clock's minutes a shower takes to come on (twice that to go off) */
export const RAIN_EASE = 8
/** (item 1821) a rain day's evening, its spells counted over it (session minutes: from the shop's getting ready to its closing) */
export const EVENING = [OPEN_AT - 30, CLOSE_AT + 24 * 60] as const
/** (item 1821) how many spells an evening has; how hard one is; how many minutes it takes going from one to the next (the more there's between
 * them the longer, so it's always seen to come on and go off); how many of the joins between two have a pause in them (two an evening at the
 * most) and how many minutes one is */
export const SPELLS = [3, 6] as const, SPELL_K = [0.1, 1] as const, SPELL_EASE = [10, 30] as const
export const PAUSE_ODDS = 0.22, PAUSE_LONG = [20, 60] as const
/** (item 1821) every evening has a light spell and a heavy one (between these); the rest of its spells anywhere between the lightest and the
 * hardest, their place there (0..1) to the power SPELL_BEND: from a light day's (its `hard` at the least) to a hard one's. Set so rain days have
 * on the whole the rain they had (62 % over the shop's hours, 58 % now: BDD rain-amount) */
const SPELL_LIGHT = [0.1, 0.25] as const, SPELL_HEAVY = [0.75, 1] as const, SPELL_BEND = [1, 0.4] as const, HARD_LEAST = 0.55
/** (item 1821) how much quicker a rain day's customers come in a lull and slower in a downpour: this much of the usual for each 1 the rain's
 * off its evening's own `usual` (their rate, not their gap: over the evening it comes to nothing) */
export const RAIN_SWING = 0.5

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
/** (item 1707) how many days in a hundred have a thunderstorm, May to September and in the months either side (March, April, October); when its
 * rain breaks (session minutes: 15:30 on, within STORM_FROM_SPAN), how long it lasts (STORM_LONG), and how long before it the sky darkens and the
 * wind gets up (STORM_OMEN), how long after it the clouds take to go */
// (item 1822: on top of those due whatever the season, thunderDue's: 0.1 and 0.03 were all there were)
export const THUNDER_SUMMER = 0.08, THUNDER_EDGE = 0.02
/** (item 1822) one storm in every STORM_EVERY days whatever the season, on one of the first STORM_SPREAD of them (its own roll), the first ones'
 * from day STORM_FIRST on: never more than 20 days from one to the next (17 + 4 - 1), so any 20 days running have one; in winter these are all */
export const STORM_EVERY = 17, STORM_SPREAD = 4, STORM_FIRST = 5
export const STORM_FROM = 15.5 * 60, STORM_FROM_SPAN = 4 * 60, STORM_LONG = [70, 180] as const, STORM_OMEN = 60, STORM_AFTER = 30
const thunderRoll = (day: number) => {
  const m = monthOf(day)
  const p = m >= 4 && m <= 8 ? THUNDER_SUMMER : m === 2 || m === 3 || m === 9 ? THUNDER_EDGE : 0
  return p > 0 && unit2(day, 23) < p
}
/** (item 1822) whether a day's the one its STORM_EVERY days have their storm on: the day they rolled, or the next of their first STORM_SPREAD
 * round from it that isn't a typhoon's (one lasts two days at the most: there's always one) */
const thunderDue = (day: number) => {
  if (day < STORM_FIRST) return false
  const n = Math.floor((day - STORM_FIRST) / STORM_EVERY), from = STORM_FIRST + n * STORM_EVERY, at = Math.floor(unit2(n, 26) * STORM_SPREAD)
  for (let i = 0; i < STORM_SPREAD; i++) {
    const d = from + ((at + i) % STORM_SPREAD)
    if (!isTyphoon(d)) return d === day
  }
  return false
}
/** (item 1707) whether a business day has a thunderstorm (never a typhoon's, nor the shop's first) */
export const isThunder = (day: number) => day > 1 && !isTyphoon(day) && (thunderDue(day) || thunderRoll(day))
/** (dev, the admin: a sky to see whatever the day; null as the days have it. Never saved) */
let forced: Sky | null = null
export function forceSky(s: Sky | null) { forced = s; WEATHERS.clear() }
export const forcedSky = () => forced
/** (item 1821; dev only, the probes: how hard it rains, 0..1, at every moment of every day; null as the days have it. Never saved) */
let forcedRain: number | null = null
export function forceRain(k: number | null) { forcedRain = k === null ? null : Math.min(1, Math.max(0, k)); WEATHERS.clear() }

/** the business day a moment of the clock belongs to: its small hours are the day before's */
export const businessDay = (day: number, minute: number) => (minute < 12 * 60 ? day - 1 : day)
/** a moment of the clock in its business day's minutes (the small hours past 24 * 60) */
export const sessionMinute = (minute: number) => (minute < 12 * 60 ? minute + 24 * 60 : minute)

/** a business day's weather (the last few days asked kept: it's asked every frame, the day's and the one's before it (game/world/puddles)) */
const WEATHERS = new Map<number, Weather>()
export function weatherOf(day: number): Weather {
  const kept = WEATHERS.get(day)
  if (kept) return kept
  const w = weatherFresh(day)
  if (WEATHERS.size >= 8) WEATHERS.clear()
  WEATHERS.set(day, w)
  return w
}
/** all through a business day (from its noon to the next) */
const ALL_DAY = { from: 12 * 60, to: 36 * 60 } as const
function weatherFresh(day: number): Weather {
  const r = unit2(day, 1), hard = HARD_LEAST + (1 - HARD_LEAST) * unit2(day, 2)
  // (item 1821: a set amount of rain called up for a probe: a rain day's, or a dry one's at 0)
  if (forcedRain !== null && !forced) return { sky: forcedRain > 0 ? 'rain' : 'clear', showers: forcedRain > 0 ? [ALL_DAY] : [], hard: 1 }
  // (item 1707: a thunderstorm called up for the admin or a probe storms all evening, at once)
  // (item 1821: a rain day called up has its spells, with no pause in them: it's to be seen raining at once)
  if (forced === 'rain') return rainDay(day, hard, false)
  if (forced) return forced === 'clear' || forced === 'cloudy' ? { sky: forced, showers: [], hard } : { sky: forced, showers: [ALL_DAY], hard: 0.85 + 0.15 * unit2(day, 2) }
  // (item 1686: a typhoon's day: rain all through it, hard)
  if (isTyphoon(day)) return { sky: 'typhoon', showers: [ALL_DAY], hard: 0.85 + 0.15 * unit2(day, 2) }
  // (item 1707: a thunderstorm's: its one hard rain in the afternoon or evening)
  if (isThunder(day)) {
    const from = STORM_FROM + Math.floor(unit2(day, 24) * STORM_FROM_SPAN), long = STORM_LONG[0] + Math.floor(unit2(day, 25) * (STORM_LONG[1] - STORM_LONG[0]))
    return { sky: 'thunder', showers: [{ from, to: from + long }], hard: 0.85 + 0.15 * unit2(day, 2) }
  }
  // (the shop's first day fine: its guide's day, its first customers (item 175); a wet first day had the rainy trade's few)
  if (day <= 1) return { sky: 'clear', showers: [], hard }
  if (r < RAIN_DAY) return rainDay(day, hard, true)
  if (r < RAIN_DAY + CLOUDY_DAY) {
    if (unit2(day, 3) >= SHOWER_CHANCE) return { sky: 'cloudy', showers: [], hard }
    const from = 18 * 60 + Math.floor(unit2(day, 4) * 6 * 60), long = 40 + Math.floor(unit2(day, 5) * 80)
    return { sky: 'cloudy', showers: [{ from, to: from + long }], hard }
  }
  return { sky: 'clear', showers: [], hard }
}

/** (item 1821) a rain day: its spells and how hard they come to over its hours */
function rainDay(day: number, hard: number, pauses: boolean): Weather {
  const w: Weather = { sky: 'rain', showers: [ALL_DAY], hard, spells: spellsOf(day, hard, pauses) }
  let r = 0, n = 0
  for (let m = OPEN_AT; m < CLOSE_AT + 24 * 60; m += 5) { const come = 1 / hourGap(m % (24 * 60)); r += come * rainAt(w, m % (24 * 60)); n += come }
  w.usual = r / n
  return w
}
/**
 * (item 1821) A rain day's spells, noon to noon: one as the shop gets ready, its evening's (SPELLS of them, light and heavy by turns, the heavier
 * the longer on the whole), two through the morning after; and the pauses among the evening's
 */
function spellsOf(day: number, hard: number, pauses: boolean): Spell[] {
  const u = (k: number) => unit2(day, k), along = (a: readonly [number, number], r: number) => a[0] + (a[1] - a[0]) * r
  const n = SPELLS[0] + Math.floor(u(81) * (SPELLS[1] - SPELLS[0] + 1)), bend = along(SPELL_BEND, (hard - HARD_LEAST) / (1 - HARD_LEAST))
  const strong = (r: number) => along(SPELL_K, r ** bend), join = (a: number, b: number) => along(SPELL_EASE, Math.abs(a - b))
  const ks = Array.from({ length: n }, (_, i) => (!i ? along(SPELL_LIGHT, u(90)) : i === n - 1 ? along(SPELL_HEAVY, u(90 + i)) : strong((i - 1 + u(90 + i)) / (n - 2))))
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(u(100 + i) * (i + 1)), a = ks[i]; ks[i] = ks[j]; ks[j] = a }
  // (by turns: each harder than the last, then lighter, or the other way about)
  const up = u(82) < 0.5
  for (let i = 1; i < n; i++) if (ks[i] > ks[i - 1] !== ((i % 2 === 1) === up)) { const a = ks[i]; ks[i] = ks[i - 1]; ks[i - 1] = a }
  const seq: { k: number; w: number; long: number }[] = []
  let rests = 0
  ks.forEach((k, i) => {
    if (pauses && i > 0 && rests < 2 && u(110 + i) < PAUSE_ODDS) { rests++; seq.push({ k: 0, w: 0, long: along(PAUSE_LONG, u(120 + i)) }) }
    seq.push({ k, w: (0.6 + 0.8 * u(130 + i)) * (0.75 + 0.5 * k), long: 0 })
  })
  let room = EVENING[1] - EVENING[0], all = 0
  seq.forEach((s, i) => { room -= s.long + (i ? join(seq[i - 1].k, s.k) : 0); all += s.w })
  const before = strong(u(83)), after = strong(u(84)), late = strong(u(85)), out: Spell[] = [{ from: ALL_DAY.from, to: EVENING[0] - join(before, seq[0].k), k: before }]
  let t: number = EVENING[0]
  seq.forEach((s, i) => {
    if (i) t += join(seq[i - 1].k, s.k)
    out.push({ from: t, to: (t += s.long || (room * s.w) / all), k: s.k })
  })
  const mid = 32 * 60
  out.push({ from: t + join(seq[seq.length - 1].k, after), to: mid, k: after }, { from: mid + join(after, late), to: ALL_DAY.to, k: late })
  return out
}
/** (item 1821) how hard a rain day's spells have it at a session minute: each its own, between two going from the one to the other */
function spellAt(spells: readonly Spell[], m: number) {
  for (let i = 0; i < spells.length; i++) {
    const s = spells[i]
    if (m > s.to) continue
    if (m >= s.from || !i) return s.k
    const p = spells[i - 1]
    return p.k + (s.k - p.k) * ease((m - p.to) / (s.from - p.to))
  }
  return spells.length ? spells[spells.length - 1].k : 0
}

/** how hard it's raining at a moment of the clock (0 dry .. 1 pouring): a shower coming on and going off; a rain day's own spells */
export function rainAt(w: Weather, minute: number) {
  if (forcedRain !== null) return forcedRain
  const m = sessionMinute(minute)
  let k = 0
  for (const s of w.showers) {
    if (m <= s.from || m >= s.to) continue
    k = Math.max(k, Math.min(1, (m - s.from) / RAIN_EASE, (s.to - m) / (2 * RAIN_EASE)))
  }
  if (!k) return 0
  // (a rain day's heavier and lighter spells (slow waves); a shower as hard as the day's; item 1686: a typhoon's driven in with its gusts)
  if (w.sky === 'typhoon') return k * w.hard * (0.8 + 0.2 * gustAt(w, minute))
  // (item 1821: a rain day's by its spells, each a little up and down as it goes on)
  if (w.spells) return Math.min(1, k * spellAt(w.spells, m) * (1 + 0.08 * Math.sin(m / 37) * Math.sin(m / 23 + 1.3)))
  // (item 1707: a thunderstorm's in bursts, quicker)
  const swell = w.sky === 'rain' ? 0.8 + 0.2 * Math.sin(m / 37) * Math.sin(m / 23 + 1.3) : w.sky === 'thunder' ? 0.85 + 0.15 * Math.sin(m / 9) * Math.sin(m / 5 + 0.7) : 1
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
  if (w.sky === 'thunder') return stormWind(w, minute)
  if (w.sky !== 'typhoon') return 0
  const m = sessionMinute(minute), s = w.showers[0]
  const on = s ? Math.max(0, Math.min(1, (m - s.from) / RAIN_EASE, (s.to - m) / (2 * RAIN_EASE))) : 0
  return on * (WIND_BASE + (1 - WIND_BASE) * gustAt(w, minute))
}
/** the gap between customers against the usual while a passing shower lasts (a rain day's own trade has its rain in it already, a typhoon's too);
 * (item 1707) a thunderstorm's thins it more while it storms (STORM_GAP), few out walking in it; (item 1821) a rain day's by its spells: more
 * come while it lets up and fewer in a downpour, as many over its evening as before (against its `usual`) */
export const STORM_GAP = 0.9
export function showerGap(w: Weather, minute: number) {
  if (w.sky === 'typhoon') return 1
  if (w.sky === 'rain') return w.usual === undefined ? 1 : 1 / (1 + RAIN_SWING * (w.usual - rainAt(w, minute)))
  return w.sky === 'thunder' ? 1 + STORM_GAP * stormAt(w, minute) : 1 + 0.4 * rainAt(w, minute)
}
/** (item 1707) the gap between orders to take away against the usual: while it storms, more of them (those kept in, ringing or on the apps) */
export const STORM_TAKEAWAY = 0.45
export const stormTakeaway = (w: Weather, minute: number) => (w.sky === 'thunder' ? 1 - STORM_TAKEAWAY * Math.min(1, rainAt(w, minute) / 0.5) : 1)

// ---- (item 1707) the thunderstorm
/** how far on the storm is (0 none .. 1 in it): the sky darkening and the wind getting up over STORM_OMEN before its rain breaks, in it while
 * it rains, clearing over STORM_AFTER after; 0 any other day */
export function stormAt(w: Weather, minute: number) {
  if (w.sky !== 'thunder' || !w.showers.length) return 0
  const m = sessionMinute(minute), s = w.showers[0]
  if (m < s.from) return ease((m - (s.from - STORM_OMEN)) / STORM_OMEN)
  if (m <= s.to) return 1
  return ease((s.to + STORM_AFTER - m) / STORM_AFTER)
}
/** its wind: the gust front ahead of the rain (STORM_FRONT strong, its middle STORM_FRONT_AT before it breaks, STORM_FRONT_W wide), and a
 * little (STORM_BREEZE) all through it: never as strong as a typhoon's once it rains, kept under what blows an umbrella inside out (game/guests
 * /rainGear's blowing needs WIND_NOW over 0.2) */
export const STORM_FRONT = 0.38, STORM_FRONT_AT = 12, STORM_FRONT_W = 9, STORM_BREEZE = 0.12
function stormWind(w: Weather, minute: number) {
  const s = w.showers[0]
  if (!s) return 0
  const m = sessionMinute(minute), front = STORM_FRONT * Math.exp(-(((m - (s.from - STORM_FRONT_AT)) / STORM_FRONT_W) ** 2))
  return Math.max(front, STORM_BREEZE * stormAt(w, minute))
}
/** the lightning: a strike may come in each BOLT_EVERY minutes of the clock (a game minute a second: one every few seconds at its height),
 * more likely the further on the storm is and in the first half of its rain (BOLT_ODDS at its height); how far off each is (0 overhead .. 1
 * on the horizon), BOLT_NEAR of them close (far under NEAR_FAR) */
export const BOLT_EVERY = 7, BOLT_ODDS = 0.8, BOLT_NEAR = 0.12, NEAR_FAR = 0.15
export type Bolt = { id: number; at: number; far: number }
/** the strike in the slot of the clock a moment's in, or the slot before, if it's struck by then (the latest), or null */
export function boltAt(w: Weather, minute: number): Bolt | null {
  if (w.sky !== 'thunder' || !w.showers.length) return null
  const m = sessionMinute(minute), s = w.showers[0], slot = Math.floor(m / BOLT_EVERY), seed = Math.floor(w.hard * 1e6) + s.from
  for (const j of [slot, slot - 1]) {
    const at = j * BOLT_EVERY + unit2(seed + j, 71) * BOLT_EVERY * 0.8
    if (at > m) continue
    // (how likely there's one: the storm's own build (its omen's last third), most in the first half of its rain, fewer as it goes off)
    const into = (at - s.from) / Math.max(1, s.to - s.from)
    const odds = BOLT_ODDS * ease((at - (s.from - STORM_OMEN / 3)) / (STORM_OMEN / 3)) * (into < 0.5 ? 1 : into < 1 ? 1 - 0.6 * (into - 0.5) / 0.5 : ease((s.to + STORM_AFTER / 2 - at) / (STORM_AFTER / 2)) * 0.4)
    if (unit2(seed + j, 72) >= odds) continue
    const far = unit2(seed + j, 73) < BOLT_NEAR ? NEAR_FAR * unit2(seed + j, 74) : NEAR_FAR + (1 - NEAR_FAR) * unit2(seed + j, 74)
    return { id: j, at, far }
  }
  return null
}
/** a flash's light (0..1) `t` seconds (the page's) after its strike: a flash, a dark beat, a second one (BOLT_FLICKER after, `seed` choosing
 * a third for some), then dying away slowly over FLASH_FADE: as a strike's stroke and its return strokes are seen */
export const BOLT_FLICKER = [0.12, 0.26] as const, FLASH_FADE = 0.9
export function flashAt(t: number, seed: number) {
  if (t < 0 || t >= FLASH_FADE * 1.5) return 0
  const spike = (at: number, k: number, w: number) => (t < at ? 0 : k * Math.exp(-(t - at) / w))
  const second = BOLT_FLICKER[0] + (BOLT_FLICKER[1] - BOLT_FLICKER[0]) * unit2(seed, 75), third = unit2(seed, 76) < 0.45 ? second + 0.14 + 0.1 * unit2(seed, 77) : -1
  const f = Math.max(spike(0, 1, 0.045), spike(second, 0.85, 0.06), third > 0 ? spike(third, 0.55, 0.05) : 0)
  // (the glow after them, the cloud lit from within, dying away)
  const glow = t < FLASH_FADE * 1.5 ? 0.22 * Math.exp(-t / (FLASH_FADE * 0.4)) : 0
  return Math.min(1, Math.max(f, glow))
}
/** the thunder after a strike: how long after it it's heard (seconds: three a kilometre, the farthest about eight kilometres off, the near
 * ones at once), how loud (0..1) and how much of its crack is left (0 a low rumble .. 1 the crack) */
export const thunderOf = (far: number) => ({ delay: 0.15 + 7.5 * far, loud: 1 - 0.7 * far, crack: Math.max(0, 1 - far / NEAR_FAR) })

/** (item 1686) how an order to take away comes on a typhoon's day: none through the apps (their riders off the road); rung in or walked in for
 * as ever */
export const typhoonPhone = <T extends string>(sky: Sky, by: T): T | 'call' => (sky === 'typhoon' && by === 'app' ? 'call' : by)

/** the opening's pattern of trade by its weather: a rain day's the rainy one, a typhoon's the typhoon's; a dry day's drawn as ever, never the
 * rainy one (a steady day) */
export function flowFor(n: number, sky: Sky): FlowKind {
  if (sky === 'typhoon') return 'typhoon'
  if (sky === 'rain') return 'rainy'
  // (item 1707: a thunderstorm's day drawn as a dry one's: its storm thins it while it lasts, showerGap)
  const f = flowOf(n)
  return f === 'rainy' ? 'steady' : f
}

/** (item 1764) how hard it has to rain (0..1, as the shop front has it, eased) for those out in it to have something over them: as soon as a
 * drop's drawn (guestbar/doorRain's from 0.02). At 0.15 before, a shower's coming on and going off was seen falling on those walking out
 * under a furled umbrella, or under nothing */
export const RAIN_GEAR = 0.03
/** (item 1821) how hard it's raining as the page has it: per cent, in fives (by ones it'd never stand still); 0 only when there's none to be seen */
export const rainPercent = (k: number) => (k < RAIN_GEAR ? 0 : Math.max(5, Math.round(Math.min(1, k) * 20) * 5))
/** (item 1821) and in a word, by that number: 毛毛雨 under 20 %, 小雨 to 40, 中雨 to 60, 大雨 to 80, 豪雨 from there */
export type RainWord = 'drizzle' | 'light' | 'steady' | 'heavy' | 'pour'
export function rainWord(k: number): RainWord {
  const p = rainPercent(k)
  return p < 20 ? 'drizzle' : p < 40 ? 'light' : p < 60 ? 'steady' : p < 80 ? 'heavy' : 'pour'
}
/**
 * (item 1764) whether it stays dry enough to go out with nothing over them (under RAIN_GEAR) from `minute` on for `ahead` of the clock's
 * minutes (the day's showers are known ahead: rainAt), looked at every `step` of them: the stock keeper's going out to the bins at the front
 * with a full bag (both hands on it and on the lids, no hand for an umbrella) waits while it isn't
 */
export function dryAhead(w: Weather, minute: number, ahead: number, step = 5): boolean {
  for (let m = 0; m <= ahead; m += step) if (rainAt(w, (minute + m) % (24 * 60)) >= RAIN_GEAR) return false
  return true
}
/** what a customer coming in now has against the rain (by them): an umbrella or a raincoat; nothing when it isn't raining. (Item 1764, the
 * owner's 「下雨天人在外面應該要撐傘」: none comes in through it with nothing over them any more, a share did before) */
export function rainGear(id: number, rain: number): 'umbrella' | 'coat' | null {
  if (rain < RAIN_GEAR) return null
  return unit2(id, 11) < 0.78 ? 'umbrella' : 'coat'
}
