// (item 1541, the owner's 「老闆及客人的手機也應該跟著優化，跟櫃檯的品質差不多。」) What's on the boss's phone as he reads it, the shop shut
// (shops/grill/staff/bossPhone paints it): the app that tells of what he reads out (data/bossLines' PHONE_LINES' `app`), and what it shows, out of
// the game: the weather today and over the days ahead (game/world/weather's: the very tomorrow he speaks of, `skyTomorrow`), Osaka's temperatures
// for the month; the port's prices (the sweetfish cheap, the saury in its season). And what of it's painted again as the game goes on: all of it
// for another app, another day or another language; its clock alone as the minute turns; never more. Pure (BDD `boss-phone`).
import type { BossPhoneApp } from '@/data/bossLines'
import type { Lang } from '@/data/i18n'
import { type Clock, dateAt } from '@/game/world/clock'
import { type Sky, businessDay, weatherOf } from '@/game/world/weather'
import { unit2 } from '@/game/staff/commute'

/** Osaka's usual highs and lows by month, °C (the Japan Meteorological Agency's normals for Osaka, 1991-2020, rounded): the shop's in Tenma */
export const OSAKA_HIGH = [10, 11, 14, 20, 25, 28, 32, 34, 30, 24, 18, 12] as const
export const OSAKA_LOW = [3, 3, 6, 11, 16, 20, 24, 25, 22, 16, 10, 5] as const
/** the saury's months (its season: what Boss's bossNow calls `sauryTime`) */
export const SAURY_MONTHS: readonly number[] = [8, 9, 10]

/** the tomorrow he speaks of off his phone (bossNow's `rainTomorrow`, `fineTomorrow`): the business day after the one this moment's in */
export const skyTomorrow = (ck: Clock): Sky => weatherOf(businessDay(ck.day, ck.minute) + 1).sky

/** a day on the weather app: its sky, its high and low (°C), the chance of rain (per cent, in tens), its weekday (0 a Sunday) */
export type PhoneDay = { sky: Sky; hi: number; lo: number; rain: number; weekday: number }
/** a business day's weather as the app gives it: its sky the game's; its temperatures its month's, a degree or two either way, cooler under
 * cloud and rain; the chance of rain high on a rain day, middling on a cloudy one (higher with a shower due), low on a fine one */
export function phoneDay(day: number): PhoneDay {
  const w = weatherOf(day), date = dateAt({ day, minute: 12 * 60 }), m = date.getMonth()
  const cool = w.sky === 'typhoon' ? 3 : w.sky === 'rain' ? 2 : w.sky === 'cloudy' || w.sky === 'thunder' ? 1 : 0
  const hi = OSAKA_HIGH[m] + Math.round((unit2(day, 41) - 0.5) * 4) - cool
  const lo = Math.min(hi - 4, OSAKA_LOW[m] + Math.round((unit2(day, 42) - 0.5) * 3) - (w.sky === 'clear' ? 1 : 0))
  const r = unit2(day, 43)
  const rain = w.sky === 'typhoon' ? 9 + Math.floor(r * 2) : w.sky === 'rain' ? 7 + Math.floor(r * 3) : w.sky === 'thunder' ? 6 + Math.floor(r * 3) : w.sky === 'cloudy' ? (w.showers.length ? 4 : 2) + Math.floor(r * 2) : Math.floor(r * 2)
  return { sky: w.sky, hi, lo, rain: rain * 10, weekday: date.getDay() }
}
/** the temperature at a minute of the day: the day's low before dawn, its high at two in the afternoon */
export const tempAt = (d: PhoneDay, minute: number) => Math.round(d.lo + (d.hi - d.lo) * (0.5 + 0.5 * Math.cos(((minute / 60 - 14) / 24) * Math.PI * 2)))

/** the port's catch: each its own key (its name the app's to give), yen a kilo on an ordinary day; the saury only in its season */
export type Catch = 'ayu' | 'aji' | 'saba' | 'sanma' | 'tai' | 'ika' | 'ebi'
const PORT: readonly { fish: Catch; yen: number; months?: readonly number[] }[] = [
  { fish: 'ayu', yen: 2400 }, { fish: 'aji', yen: 900 }, { fish: 'saba', yen: 780 }, { fish: 'sanma', yen: 1200, months: SAURY_MONTHS },
  { fish: 'tai', yen: 1900 }, { fish: 'ika', yen: 1300 }, { fish: 'ebi', yen: 2800 },
]
/** a fish's price today: yen a kilo (to ten yen), how far it's moved since yesterday (per cent: down below 0), what's marked on it */
export type PortPrice = { fish: Catch; yen: number; change: number; tag: 'cheap' | 'season' | null }
/** the port's prices on a day of a month: the sweetfish cheap (what he reads out: well down on yesterday), the rest a little up or down */
export function portPrices(day: number, month: number): PortPrice[] {
  return PORT.filter((p) => !p.months || p.months.includes(month)).map((p, i) => {
    const cheap = p.fish === 'ayu'
    const change = cheap ? -(18 + Math.floor(unit2(day, 50) * 10)) : Math.round((unit2(day, 51 + i) - 0.45) * 14)
    return { fish: p.fish, yen: Math.round((p.yen * (1 + change / 100)) / 10) * 10, change, tag: cheap ? 'cheap' : p.months ? 'season' : null }
  })
}

/** what the screen shows: the app, today and the five days after it (today first), the temperature now, the port's prices (the market's) */
export type BossPhoneFace = { app: BossPhoneApp; days: PhoneDay[]; now: number; port: PortPrice[] }
export function bossPhoneFace(app: BossPhoneApp, ck: Clock): BossPhoneFace {
  const bd = businessDay(ck.day, ck.minute)
  const days = [0, 1, 2, 3, 4, 5].map((k) => phoneDay(bd + k))
  return { app, days, now: tempAt(days[0], ck.minute), port: app === 'market' ? portPrices(ck.day, dateAt(ck).getMonth() + 1) : [] }
}

/** what's on the screen as it was last painted: its app, the day and the business day, the minute on its clock, the language */
export type PhoneDrawn = { app: BossPhoneApp | null; day: number; bd: number; minute: number; lang: Lang }
export const phoneDrawn = (): PhoneDrawn => ({ app: null, day: -1, bd: -1, minute: -1, lang: 'zh' })
/** what of it to paint now: all of it (another app, another day, the language switched), its clock alone (another minute), or nothing */
export function phoneRepaint(was: PhoneDrawn, app: BossPhoneApp, ck: Clock, lang: Lang): 'all' | 'time' | null {
  if (was.app !== app || was.day !== ck.day || was.bd !== businessDay(ck.day, ck.minute) || was.lang !== lang) return 'all'
  return Math.floor(ck.minute) !== was.minute ? 'time' : null
}
/** the same record made what's now painted */
export function phonePainted(was: PhoneDrawn, app: BossPhoneApp, ck: Clock, lang: Lang) {
  was.app = app; was.day = ck.day; was.bd = businessDay(ck.day, ck.minute); was.minute = Math.floor(ck.minute); was.lang = lang
}
