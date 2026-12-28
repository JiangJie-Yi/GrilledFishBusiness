// The shop's TV over the way in (item 1598, the owner's 「這邊塞一台電視」, his red box round the dark wall over the noren, beside the exit sign):
// what's on it by the game's clock, the evening's ball game as it stands, the next business day's weather as the forecast has it, and whether
// it's on. Pure (BDD `door-tv`); shops/grill/dining/doorTv draws it.
//
// - Evening into night the ball game (a real izakaya's TV): its warm-up from the opening, the first pitch at 17:30, nine innings of half an hour
//   each (a game minute's a second of ours: an inning's half a minute to watch), the night's result on the sports news till midnight; past
//   midnight the late news, a ticker running under it; the morning's and the midday's news by day, if it's switched on then.
// - Each hour of the clock begins with the weather (WEATHER_MIN of it): the next business day's, the game's own (game/world/weather), so its
//   rain's seen coming the night before.
// - On as the shop opens, off once the last customer has gone (the staff switch it off as they shut up); a click on it switches it the other
//   way, and that holds till the shop's own wish for it turns (game/staff/dormTv's hold, as the set upstairs has it).
import { TV_HEADLINES, TV_TEAMS, TV_WORDS, type TvPicture, type TvTeam } from '@/data/doorTvText'
import type { Lang } from '@/data/i18n'
import { TV_LIST } from '@/data/tvChannels'
import { unit2 } from '@/game/staff/commute'
import { tvNow, tvSwitched, type TvHold } from '@/game/staff/dormTv'
import { FIRST_DAY } from './clock'
import { OPEN_AT } from './hours'
import { businessDay, sessionMinute, weatherOf } from './weather'

export type TvShow = 'pregame' | 'baseball' | 'sports' | 'news' | 'weather' | 'cooking' | 'ocean' | 'coded'
/** the day's programmes (minutes from midnight): the warm-up from the shop's opening, the first pitch, each inning's length, the sports news
 * from the game's end to midnight; and how many minutes at the top of each hour are the weather's (20: an hour's a minute of ours, so a third
 * of it, about 20 seconds at the game's own speed) */
export const TV_TIMES = { pregame: OPEN_AT, firstPitch: 17 * 60 + 30, inning: 30, innings: 9, sports: 22 * 60, weather: 20 } as const

const dayMinute = (minute: number) => ((Math.floor(minute) % 1440) + 1440) % 1440

/** what's on at this minute of the clock */
export function tvShowAt(minute: number): TvShow {
  const m = dayMinute(minute)
  if (m % 60 < TV_TIMES.weather) return 'weather'
  if (m >= TV_TIMES.pregame && m < TV_TIMES.firstPitch) return 'pregame'
  if (m >= TV_TIMES.firstPitch && m < TV_TIMES.sports) return 'baseball'
  if (m >= TV_TIMES.sports) return 'sports'
  return 'news'
}
/** what's on a channel (its place in data/tvChannels' TV_LIST) at this minute: the first by the clock (tvShowAt), the ball's its game with the talk before and after
 * it, the rest their own all day (item 1886) */
export function showOn(ch: number, minute: number): TvShow {
  const id = TV_LIST[((Math.round(ch) % TV_LIST.length) + TV_LIST.length) % TV_LIST.length].id
  if (id === 'general') return tvShowAt(minute)
  if (id !== 'sports') return id
  const m = dayMinute(minute)
  return m >= TV_TIMES.pregame && m < TV_TIMES.firstPitch ? 'pregame' : m >= TV_TIMES.firstPitch && m < TV_TIMES.sports ? 'baseball' : 'sports'
}
/** what there is to say of it by the pointer and in the picture's corner: its number, its name, and on the first what's on it now */
export function channelWords(ch: number, minute: number, lang: Lang) {
  const c = TV_LIST[ch], show = showOn(ch, minute)
  return { no: ch + 1, name: c.name[lang], now: c.id === 'general' || c.id === 'sports' || c.id === 'news' ? showName(show, minute, lang) : null }
}

/** which news it is: from eleven at night the late news, from five the morning's, from eleven the midday's, from five in the afternoon the evening's (item 1886: the news channel's on at any hour) */
export type TvNews = 'late' | 'morning' | 'midday' | 'evening'
export const newsOf = (minute: number): TvNews => {
  const m = dayMinute(minute)
  return m < 5 * 60 || m >= 23 * 60 ? 'late' : m < 11 * 60 ? 'morning' : m < 17 * 60 ? 'midday' : 'evening'
}

// ---------------------------------------------------------------------------------------------------- the ball game
/** a business day's game: who's at home, who's come to play, the runs of each half inning (the top, the visitors', first), and how many
 * halves are played (17: the home side ahead after the top of the ninth, its bottom not played) */
export type BallGame = { home: TvTeam; away: TvTeam; runs: readonly number[]; halves: number }
const VISITORS: readonly TvTeam[] = ['cyp', 'mun', 'egr']
/** the runs a half inning has: mostly none, a run now and then, a big inning rarely (about five a side a game) */
const runsOf = (r: number) => (r < 0.7 ? 0 : r < 0.85 ? 1 : r < 0.94 ? 2 : r < 0.98 ? 3 : 4)
const sum = (a: readonly number[], from: number, to: number, step = 2) => { let s = 0; for (let i = from; i < to; i += step) s += a[i] ?? 0; return s }

let lastGame: { day: number; g: BallGame } | null = null
export function ballGame(day: number): BallGame {
  if (lastGame?.day === day) return lastGame.g
  const other = VISITORS[((day % 3) + 3) % 3]
  // (the Currents at home on even days, away on odd ones)
  const home: TvTeam = day % 2 === 0 ? 'cur' : other, away: TvTeam = day % 2 === 0 ? other : 'cur'
  const runs: number[] = Array.from({ length: 18 }, (_, i) => runsOf(unit2(day, 100 + i)))
  let halves = 18
  const top9 = sum(runs, 0, 17), home8 = sum(runs, 1, 16)
  if (home8 > top9) { halves = 17; runs[17] = 0 }
  // (no tie: level after the top of the ninth, the home side walks it off with a run; behind, they come back to win by one or don't)
  else if (home8 === top9) runs[17] = Math.max(1, Math.min(2, runs[17]))
  else if (home8 + runs[17] >= top9) runs[17] = top9 - home8 + 1
  const g = { home, away, runs, halves }
  lastGame = { day, g }
  return g
}

/** the game as it stands: before the first pitch, playing (the inning, its top or bottom, the outs, the runners on), or over */
export type GameNow = { phase: 'pre' | 'live' | 'final'; inning: number; top: boolean; outs: number; away: number; home: number; bases: readonly [boolean, boolean, boolean] }
const NONE: readonly [boolean, boolean, boolean] = [false, false, false]
/** the game of business day `day` at this minute of the clock (its small hours the day before's) */
export function gameAt(day: number, minute: number): GameNow {
  const g = ballGame(day), half = TV_TIMES.inning / 2
  const t = sessionMinute(minute) - TV_TIMES.firstPitch
  if (t < 0) return { phase: 'pre', inning: 1, top: true, outs: 0, away: 0, home: 0, bases: NONE }
  const h = Math.floor(t / half)
  if (h >= g.halves) return { phase: 'final', inning: Math.ceil(g.halves / 2), top: g.halves % 2 === 1, outs: 3, away: sum(g.runs, 0, g.halves), home: sum(g.runs, 1, g.halves), bases: NONE }
  const u = (t - h * half) / half, r = g.runs[h]
  // (its runs in through the half, the last of them before its last out; the outs one a third of the way)
  const scored = Math.min(r, Math.floor((u / 0.85) * (r + 1)))
  const outs = Math.min(2, Math.floor(u * 3))
  // (runners on while runs are still to come in, filling the bases from first; in a quiet half now and then one on first)
  const left = r - scored, on = left > 0 ? Math.min(3, left + (u > 0.4 ? 1 : 0)) : unit2(day * 32 + h, 7 + Math.floor(u * 3)) < 0.3 ? 1 : 0
  const bases: [boolean, boolean, boolean] = [on >= 1, on >= 2, on >= 3]
  const top = h % 2 === 0
  return { phase: 'live', inning: Math.floor(h / 2) + 1, top, outs, away: sum(g.runs, 0, h) + (top ? scored : 0), home: sum(g.runs, 1, h) + (top ? 0 : scored), bases }
}

/** a pitch as it's shown (dining/doorTvShows) and heard (world/tvSound): how long each takes, all told (s), when into it the ball's at the plate, and its outcome, the same
 * each time it's asked */
export type Pitch = 'ball' | 'strike' | 'swing' | 'foul' | 'play'
export const PITCH_S = 6, AT_PLATE = 2.75
export const pitchOf = (n: number): Pitch => { const r = unit2(n, 41); return r < 0.34 ? 'ball' : r < 0.5 ? 'strike' : r < 0.63 ? 'swing' : r < 0.83 ? 'foul' : 'play' }
/** each half inning's first moments the line score, no pitch: this far into it (0..1) */
export const LINE_SCORE = 0.13
/** whether pitches are being thrown on it at this minute (item 1921: what's heard with them) */
export function atBat(day: number, minute: number) {
  if (tvShowAt(minute) !== 'baseball' || gameAt(day, minute).phase !== 'live') return false
  const u = (sessionMinute(minute) - TV_TIMES.firstPitch) / (TV_TIMES.inning / 2)
  return u - Math.floor(u) >= LINE_SCORE
}

// ---------------------------------------------------------------------------------------------------- the weather
export type ForecastSky = 'clear' | 'cloudy' | 'shower' | 'rain' | 'typhoon' | 'thunder'
/** a business day's forecast: its sky (a cloudy day with a passing shower its own), the chance of rain (in tens, as the weather bureau gives
 * it), the day's high and low (Osaka's for the date: the shop's calendar, game/world/clock's FIRST_DAY on), and when a shower comes (its hour) */
export type Forecast = { day: number; sky: ForecastSky; rain: number; hi: number; lo: number; from: number | null }
/** Osaka's usual highs and lows, month by month (°C; item 2038: they were Taipei's, a December evening of 17 degrees with the snow boots out) */
const HI = [10, 11, 14, 20, 25, 28, 32, 34, 30, 24, 18, 12], LO = [3, 3, 6, 11, 16, 20, 25, 26, 22, 16, 10, 5]
/** the calendar's date of a business day (its month 0..11, the day of it, its weekday 0 a Sunday) */
export function dateOfDay(day: number) {
  const d = new Date(FIRST_DAY.year, FIRST_DAY.month - 1, FIRST_DAY.date + Math.max(0, Math.floor(day) - 1))
  return { month: d.getMonth(), date: d.getDate(), weekday: d.getDay() }
}
const forecasts = new Map<number, Forecast>()
export function forecastOf(day: number): Forecast {
  const kept = forecasts.get(day)
  if (kept) return kept
  const w = weatherOf(day)
  const sky: ForecastSky = w.sky === 'typhoon' ? 'typhoon' : w.sky === 'thunder' ? 'thunder' : w.sky === 'rain' ? 'rain' : w.sky === 'cloudy' ? (w.showers.length ? 'shower' : 'cloudy') : 'clear'
  const ten = unit2(day, 51) < 0.5 ? 0 : 10
  const rain = sky === 'typhoon' ? 90 + ten : sky === 'thunder' ? 70 + ten : sky === 'rain' ? 80 + ten : sky === 'shower' ? 60 + ten : sky === 'cloudy' ? 20 + ten : ten
  // (the month's usual, a few degrees either way; a wet day cooler, a clear night colder)
  const { month, date } = dateOfDay(day)
  const next = (month + (date >= 15 ? 1 : 11)) % 12, k = date >= 15 ? (date - 15) / 30 : (15 - date) / 30
  const usual = (a: number[]) => a[month] + (a[next] - a[month]) * k
  const hi = Math.round(usual(HI) + (unit2(day, 52) - 0.5) * 4 - (sky === 'typhoon' ? 3 : sky === 'rain' ? 2 : sky === 'clear' ? 0 : 1))
  const lo = Math.min(hi - 3, Math.round(usual(LO) + (unit2(day, 53) - 0.5) * 3 - (sky === 'clear' ? 1 : 0)))
  const from = sky === 'shower' || sky === 'thunder' ? Math.floor((w.showers[0].from % 1440) / 60) : null
  const f = { day, sky, rain, hi, lo, from }
  if (forecasts.size > 8) forecasts.clear()
  forecasts.set(day, f)
  return f
}
/** the business day the forecast at this moment is for (the next one: after midnight that's the evening of the day just begun), and whether
 * it's tomorrow by the calendar */
export function forecastFor(day: number, minute: number): { day: number; tomorrow: boolean } {
  const b = businessDay(day, minute)
  return { day: b + 1, tomorrow: b + 1 > day }
}

// ---------------------------------------------------------------------------------------------------- on and off
/** whether the shop wants it on: from its opening till its last customer's gone */
export const tvWish = (open: boolean, leaving: boolean) => open && !leaving
export { tvNow as tvSet, tvSwitched as tvClicked, type TvHold }

/** how many times a second its picture's drawn again at the most (its own frames: what moves on it moves in poses, as limited animation
 * does, a quarter of a second each); and how tall on the page (CSS pixels) its screen must be to be drawn at all */
export const TV_REDRAW = { fps: 4, least: 12 } as const
/** the frame of its picture at a moment (seconds of the page's clock) */
export const tvTick = (t: number) => Math.floor(t * TV_REDRAW.fps)
/** whether to draw its picture again now: on, seen and big enough to see, and its next frame due (`last`: the frame drawn last) */
export const tvRedraws = (s: { on: boolean; seen: boolean; tall: number; tick: number; last: number }) => s.on && s.seen && s.tall >= TV_REDRAW.least && s.tick !== s.last

// ---------------------------------------------------------------------------------------------------- the words on it
export type TvLang = Lang
const two = (n: number) => String(n).padStart(2, '0')
export const clockText = (minute: number) => { const m = dayMinute(minute); return `${two(Math.floor(m / 60))}:${two(m % 60)}` }
/** the programme's name (the corner's tag, the pointer's tip) */
export function showName(show: TvShow, minute: number, lang: TvLang) {
  const w = TV_WORDS[lang].shows
  if (show === 'cooking' || show === 'ocean' || show === 'coded') return TV_LIST.find((c) => c.id === show)!.name[lang]
  return show === 'news' ? w[newsOf(minute)] : w[show]
}
/** the score's box: each side's short name and runs, the inning */
export function scoreWords(g: GameNow, game: BallGame, lang: TvLang) {
  const w = TV_WORDS[lang]
  return { away: TV_TEAMS[game.away].short[lang], home: TV_TEAMS[game.home].short[lang], inning: g.phase === 'pre' ? w.pre : g.phase === 'final' ? w.final : w.inning(g.inning, g.top) }
}
/** the night's result as a headline (the game over), or null */
export function resultWords(day: number, lang: TvLang): string | null {
  const g = ballGame(day), a = sum(g.runs, 0, g.halves), h = sum(g.runs, 1, g.halves)
  const [win, lose, w, l] = h > a ? [g.home, g.away, h, a] : [g.away, g.home, a, h]
  return TV_WORDS[lang].result(TV_TEAMS[win].long[lang], TV_TEAMS[lose].long[lang], w, l)
}
/** the forecast's words */
export function forecastWords(f: Forecast, tomorrow: boolean, lang: TvLang) {
  const w = TV_WORDS[lang], d = dateOfDay(f.day)
  return { title: w.weather, city: w.city, when: w.when(tomorrow), date: w.date(d.month + 1, d.date, d.weekday), sky: w.sky[f.sky],
    shower: f.from === null ? null : w.showerFrom(f.from), rainLabel: w.rain, rain: `${f.rain}%`, temp: `${f.lo}–${f.hi}`,
    headline: w.forecast(tomorrow, w.sky[f.sky], f.rain) }
}
/** the news' headlines at this moment: the news' own, with the night's result once the game's over (and through the small hours) and the
 * weather to come; the one on now changes every HEADLINE_MIN of the clock */
export const HEADLINE_MIN = 12
export type Headline = { pic: TvPicture; text: string }
let lastNews: { key: string; list: Headline[] } | null = null
export function headlinesAt(day: number, minute: number, lang: TvLang): Headline[] {
  const b = businessDay(day, minute), over = gameAt(b, minute).phase === 'final', f = forecastFor(day, minute)
  // (the same list while nothing in it changes: it's asked with every frame of the picture)
  const key = `${b}|${lang}|${over}|${f.day}|${f.tomorrow}`
  if (lastNews?.key === key) return lastNews.list
  const list: Headline[] = TV_HEADLINES.map((h) => ({ pic: h.pic, text: h.text[lang] }))
  if (over) list.unshift({ pic: 'ballpark', text: resultWords(b, lang)! })
  list.push({ pic: 'weather', text: forecastWords(forecastOf(f.day), f.tomorrow, lang).headline })
  lastNews = { key, list }
  return list
}
/** which of them is on now */
export const headlineIndex = (minute: number, n: number) => Math.floor(dayMinute(minute) / HEADLINE_MIN) % Math.max(1, n)
/** the one behind the newsreader at this moment: the night's result all through the sports news once it's over, else the one it's come round to (what
 * those watching speak of too: tvWatch's tvTopic) */
export function headlineOn(day: number, minute: number, lang: TvLang): Headline {
  const list = headlinesAt(day, minute, lang)
  return tvShowAt(minute) === 'sports' && list[0].pic === 'ballpark' ? list[0] : list[headlineIndex(minute, list.length)]
}
