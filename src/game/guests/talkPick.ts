import { FOOD_KINDS } from '@/data/foodKinds'
import { SIDE_IDS, kitchenDish } from '@/data/kitchenDishes'
import type { Said, TalkWhen } from '@/data/talkLines'
import { REGULARS_DAY } from '@/game/guests/acquaint'
import { keep } from '@/game/system/hotKeep'
import { CREW_LOAD } from '@/game/world/shopState'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'

/**
 * (item 1723, the owner's 「對話內容略顯單調，可以的話再豐富些。」) Which of a set of lines is said. Before, most were picked by the
 * customer's number off two to four (`pick(id, [...])`): the same customer always said the same, and a night's hundred customers said the
 * handful round and round (a day counted: 「這是我吃過最好吃的！」 19 times, the cashier's 「謝謝光臨，晚了，路上小心！」 14). Now each
 * occasion has more lines (data/talkLines, data/crewLines), some only for when they fit (raining, a thunderstorm or typhoon, late at night,
 * early in the evening, the shop busy or quiet, a day of regulars, the dish fish or meat or veg); those that fit just now are likelier than
 * the plain ones; and a line said lately (by anyone, FRESH_MIN game minutes back) isn't said again while there's another to say.
 */
export type TalkCtx = {
  /** the game's hour, 0-23 */
  hour: number
  /** raining (any), and a thunderstorm's or a typhoon's */
  wet?: boolean
  storm?: boolean
  /** (item 1821) how hard, 0 to 1 (rainAt); not raining now, but it was within CLEARED_MIN */
  rain?: number
  cleared?: boolean
  /** how busy the shop is, 0 to 1 (CREW_LOAD) */
  busy?: number
  /** a day of regulars (game/guests/acquaint's REGULARS_DAY): 「老樣子」 and the like */
  regular?: boolean
  /** what they're eating or ordered: 'fish', 'sea', 'meat', 'veg' (talkDish) */
  dish?: string
}
/** a line said within this many game minutes isn't said again while another's to be had (a night of business is 720) */
export const FRESH_MIN = 45
/** one that fits the moment (has a `when` and it's met) is this much likelier than a plain one */
export const FIT_WEIGHT = 2.5
/** busy from this much load, quiet under that; late from midnight to five, early before seven in the evening */
export const BUSY_AT = 0.55, CALM_UNDER = 0.2, LATE_TO = 5, EARLY_TO = 19
/** raining this hard or more counts as raining (rainAt's 0 to 1) */
export const WET_AT = 0.08
/** (item 1821) pouring from this hard on, light under that (rainWord's 大雨 and 小雨); how long after it's stopped it's still said to have (minutes) */
export const POUR_AT = 0.6, LIGHT_UNDER = 0.4, CLEARED_MIN = 60

export const textOf = (s: Said) => (typeof s === 'string' ? s : s.t)
const whenOf = (s: Said) => (typeof s === 'string' ? undefined : s.when)
/** whether a line's `when` is met at `c` (a plain line always is) */
export function fits(when: TalkWhen | undefined, c: TalkCtx): boolean {
  if (!when) return true
  if (when.wet !== undefined && when.wet !== !!(c.wet || c.storm)) return false
  if (when.storm !== undefined && when.storm !== !!c.storm) return false
  if (when.pour !== undefined && when.pour !== ((c.rain ?? 0) >= POUR_AT)) return false
  if (when.light !== undefined && when.light !== (!!c.wet && (c.rain ?? 0) < LIGHT_UNDER)) return false
  if (when.cleared !== undefined && when.cleared !== !!c.cleared) return false
  if (when.late !== undefined && when.late !== (c.hour >= 0 && c.hour < LATE_TO)) return false
  if (when.early !== undefined && when.early !== (c.hour >= 12 && c.hour < EARLY_TO)) return false
  if (when.busy !== undefined && when.busy !== ((c.busy ?? 0) >= BUSY_AT)) return false
  if (when.calm !== undefined && when.calm !== ((c.busy ?? 0) < CALM_UNDER)) return false
  if (when.regular !== undefined && when.regular !== !!c.regular) return false
  if (when.dish !== undefined && when.dish !== c.dish) return false
  return true
}
/**
 * Which of `n` lines (the i-th's text `text(i)`, its condition `when(i)`) is said at `c`, `nowMin` the game's minute, `r` 0 to 1: of those
 * that fit, those not said in the last FRESH_MIN (`recent`: text → minute last said), a fitting one FIT_WEIGHT as likely as a plain one;
 * every fitting one said lately, the one said longest ago; none fits, the first plain one (or the first). -1 for none at all.
 */
export function pickAt(n: number, text: (i: number) => string, when: (i: number) => TalkWhen | undefined, c: TalkCtx,
  recent: ReadonlyMap<string, number>, nowMin: number, r: number): number {
  let total = 0, oldest = -1, oldestAt = Infinity, plain = -1, okN = 0
  const w = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const wh = when(i)
    if (!wh && plain < 0) plain = i
    if (!fits(wh, c)) continue
    const at = recent.get(text(i))
    if (at !== undefined && nowMin >= at && nowMin - at < FRESH_MIN) {
      if (at < oldestAt) { oldestAt = at; oldest = i }
      continue
    }
    w[i] = wh ? FIT_WEIGHT : 1
    total += w[i]
    okN++
  }
  if (!okN) return oldest >= 0 ? oldest : plain >= 0 ? plain : n ? 0 : -1
  let k = Math.min(0.999999, Math.max(0, r)) * total
  let last = -1
  for (let i = 0; i < n; i++) {
    if (!w[i]) continue
    last = i
    if (k < w[i]) return i
    k -= w[i]
  }
  return last
}
/** the line to say of `pool` at `c` (pickAt's); '' for an empty pool */
export function pickSaid(pool: readonly Said[], c: TalkCtx, recent: ReadonlyMap<string, number>, nowMin: number, r: number): string {
  const i = pickAt(pool.length, (j) => textOf(pool[j]), (j) => whenOf(pool[j]), c, recent, nowMin, r)
  return i < 0 ? '' : textOf(pool[i])
}
/** `text` said at `nowMin`: kept as said lately; those said FRESH_MIN or more ago let go once there are many */
export function heard(recent: Map<string, number>, text: string, nowMin: number) {
  recent.set(text, nowMin)
  if (recent.size > 300) for (const [t, at] of recent) if (nowMin - at >= FRESH_MIN || at > nowMin) recent.delete(t)
}
/** a line's `{name}` places filled in */
export const fill = (t: string, by: Record<string, string>) => t.replace(/\{(\w+)\}/g, (m, k: string) => by[k] ?? m)

/** what kind of thing a dish is, for the lines (data/foodKinds): fish, other seafood, meat, veg (mushrooms with it); from the kitchen's other stations (data/kitchenDishes), hot off the
 * stove, fried, or a small cold plate; undefined, other */
export function talkDish(id: string | undefined): string | undefined {
  if (!id) return undefined
  const base = id.replace(/[-_].*$/, '')
  const of = (w: string) => FOOD_KINDS.find((k) => k.words[0] === w)?.ids.includes(base)
  const made = kitchenDish(base)
  if (made) return SIDE_IDS.has(base) ? 'cold' : made.station === 'fryer' ? 'fried' : made.station === 'stove' ? 'hot' : undefined
  return of('魚') ? 'fish' : of('海鮮') ? 'sea' : of('肉') ? 'meat' : of('蔬菜') || of('菇') ? 'veg' : undefined
}
/** the shop's moment for the lines, at the game's `day` and `minute`: its hour, the rain, how busy, a day of regulars */
export function talkCtx(day: number, minute: number): TalkCtx {
  const w = weatherOf(businessDay(day, minute)), m = ((minute % 1440) + 1440) % 1440
  const rain = rainAt(w, m), wet = rain >= WET_AT
  let cleared = false
  if (!wet) for (let ago = 10; ago <= CLEARED_MIN && !cleared; ago += 10) cleared = rainAt(w, (m - ago + 1440) % 1440) >= WET_AT
  return { hour: Math.floor(m / 60), rain, wet, cleared, storm: wet && (w.sky === 'thunder' || w.sky === 'typhoon'), busy: CREW_LOAD.value, regular: REGULARS_DAY.on }
}
/** the game's minute running on (day × 1440 + minute), the minute FRESH_MIN is counted in */
export const talkMinute = (day: number, minute: number) => day * 1440 + minute

/** what's been said lately, the whole shop's (line → talkMinute) */
export const TALK_RECENT = keep(import.meta.hot, 'TALK_RECENT', new Map<string, number>())
/** the line to say of `pool` now (the game's `day` and `minute`; `dish` what it's about), kept as said */
export function sayFresh(pool: readonly Said[], day: number, minute: number, dish?: string, r = Math.random()): string {
  const now = talkMinute(day, minute)
  const t = pickSaid(pool, { ...talkCtx(day, minute), dish }, TALK_RECENT, now, r)
  if (t) heard(TALK_RECENT, t, now)
  return t
}
/** of `n` things (`text(i)` what's said first of each, `when(i)` its condition), the index to say now, kept as said; -1 none */
export function freshIndex(n: number, text: (i: number) => string, when: (i: number) => TalkWhen | undefined, day: number, minute: number,
  r = Math.random()): number {
  const now = talkMinute(day, minute)
  const i = pickAt(n, text, when, talkCtx(day, minute), TALK_RECENT, now, r)
  if (i >= 0) heard(TALK_RECENT, text(i), now)
  return i
}
