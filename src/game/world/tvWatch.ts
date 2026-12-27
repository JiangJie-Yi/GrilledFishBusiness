// Who looks up at the shop's TV over the way in, for how long, and what it does for them (item 1800, the owner's 「當一樓電視打開時會有機率使客人看及
// 店員閒下來時也會看，並增加客人耐心。」). Nobody ever looked at it: a set on a wall. Pure (BDD `tv-watch`); shops/grill/roasting/tvRound asks it
// every round of the customers' clock, scene/people turns them to it.
//
// - Who can: whoever the screen's to be seen from where they are (tvView): not too far round to its side, not so near under it that a neck won't
//   go up to it, not behind them (the head goes as far as a neck does, the body the rest of the way round on the seat).
// - Who does: those with nothing else on (no food before them, not talking, awake, not past caring with the wait), by a roll every few seconds:
//   what's on (the ball game draws the most eyes, the news the least), who they are (the working men the ball, the old folk and the mothers the
//   news and the weather, the gyaru neither), a taste of their own; at their phone or a book, seldom; the one they came with watching, sooner.
// - What it does: while they watch, the wait counts half (WATCH_WAIT). The share of the time they're at it is what the whole buff comes to:
//   from sat down to cross, about a sixth longer in the ball game (they're at it some 40% of the time), a tenth in the late news: near the
//   music's (15%), less than a vase of the shrine's 榊 (25%).
// - A run for the home town's club and they cheer, one for the others and they groan (runBy).
// - The staff: only with nothing to do for a while and free at their post; let go of the moment there's work. It's a look, no work of theirs
//   waits on it.
import type { GuestKind } from '@/data/guests'
import type { Lang } from '@/data/i18n'
import type { Role } from '@/data/staff'
import { TV_LANG, TV_LINES, type TvLine, type TvVoice } from '@/data/tvLines'
import { ofDrink } from '@/game/guests/ownTalk'
import { fill, talkMinute } from '@/game/guests/talkPick'
import { unit2 } from '@/game/staff/commute'
import { keep } from '@/game/system/hotKeep'
import { ballGame, forecastFor, forecastOf, gameAt, headlineOn, tvShowAt, type GameNow, type TvShow } from './doorTv'
import { businessDay } from './weather'

// ---------------------------------------------------------------------------------------------------- seeing it
/** how far to the screen's side it can still be watched from, how far up a neck goes to it, how far round they turn to it (the head and the body
 * on the seat together), in radians. To its side as far as the manager on the till's stool has it (69.5 degrees off its front, measured in the
 * game: idle most of the night, they're the one seen at it); the cashier on the till's chair, 82 off, all but edge on, can't make it out */
export const TV_SEE = { side: 1.25, up: 0.86, turn: 2.0 } as const
/** the screen: where its middle is and which way it faces (the world's) */
export type Screen = { x: number; y: number; z: number; nx: number; ny: number; nz: number }
/** how it's seen from somewhere: at all, how far round it is from the way they face (+ to their left), how far up */
export type TvView = { can: boolean; yaw: number; up: number }
export const newView = (): TvView => ({ can: false, yaw: 0, up: 0 })
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** the screen as seen by eyes at (`x`, `y`, `z`), theirs sat or stood facing `facing` (the angle of their front about the up axis: atan2(x, z)),
 * into `out` */
export function tvView(x: number, y: number, z: number, facing: number, tv: Screen, out: TvView, turn: number = TV_SEE.turn): TvView {
  const dx = tv.x - x, dy = tv.y - y, dz = tv.z - z, flat = Math.hypot(dx, dz), far = Math.hypot(flat, dy)
  out.yaw = wrap(Math.atan2(dx, dz) - facing)
  out.up = Math.atan2(dy, flat)
  // (the way back from the screen to them against the way it faces)
  const face = far > 1e-6 ? -(dx * tv.nx + dy * tv.ny + dz * tv.nz) / far : 0
  out.can = face > Math.cos(TV_SEE.side) && Math.abs(out.up) < TV_SEE.up && Math.abs(out.yaw) < turn
  return out
}

// ---------------------------------------------------------------------------------------------------- wanting to
/** what's on: the chance someone with nothing else to do looks up at it, each time they might */
export const TV_PULL: Record<TvShow, number> = { baseball: 0.55, sports: 0.42, pregame: 0.38, weather: 0.4, news: 0.3, cooking: 0.46, ocean: 0.36, coded: 0.12 }
/** who goes for what (1 anyone): `ball` the game, its warm-up and the sports news; `news` the news and the weather */
export const TV_TASTE: Record<GuestKind, { ball: number; news: number }> = {
  salaryman: { ball: 1.3, news: 1.1 }, officeLady: { ball: 0.8, news: 1 }, civilServant: { ball: 1, news: 1.3 },
  schoolboy: { ball: 1.3, news: 0.5 }, schoolgirl: { ball: 0.7, news: 0.5 }, collegeStudent: { ball: 1.1, news: 0.6 }, kid: { ball: 0.9, news: 0.4 },
  uncle: { ball: 1.4, news: 1.2 }, grandpa: { ball: 1.3, news: 1.4 }, grandma: { ball: 0.7, news: 1.3 }, ama: { ball: 0.8, news: 1.4 },
  yukataLady: { ball: 0.7, news: 0.9 }, foreignTourist: { ball: 1.1, news: 0.5 }, gyaru: { ball: 0.5, news: 0.4 }, maidCoser: { ball: 0.5, news: 0.5 },
  delinquent: { ball: 0.9, news: 0.5 }, bosozoku: { ball: 0.8, news: 0.5 }, housewife: { ball: 0.7, news: 1.3 },
  constructionWorker: { ball: 1.4, news: 1 }, taxiDriver: { ball: 1.3, news: 1.3 }, nurse: { ball: 0.7, news: 1.1 }, bandman: { ball: 0.6, news: 0.6 },
  offShiftChef: { ball: 1.2, news: 1 }, marketWorker: { ball: 1.3, news: 1.3 },
  // (item 1946)
  kidGirl: { ball: 0.6, news: 0.4 }, shrineMaiden: { ball: 0.6, news: 0.9 }, policeOfficer: { ball: 1, news: 1.4 }, postman: { ball: 1.2, news: 1.2 }, fireCorps: { ball: 1.3, news: 1.2 },
  monk: { ball: 0.6, news: 1.2 }, cabinCrew: { ball: 0.7, news: 1.2 }, florist: { ball: 0.6, news: 1 }, ballPlayer: { ball: 1.6, news: 0.5 }, wrestler: { ball: 1.2, news: 0.7 },
}
/** a phone or something to read in their hands: how much less they look up from it; the one they came with watching: how much more */
export const HANDS_FULL = 0.35, MATE_ON = 1.4
/** never surer than this */
const SUREST = 0.92
/** what's on is the ball's (the game, its warm-up, the sports news), or the news' and the weather's */
export const aboutBall = (show: TvShow) => show === 'baseball' || show === 'pregame' || show === 'sports'
/** one's own taste for it, the same all through their visit (0.65 to 1.35) */
const ownTaste = (id: number) => 0.65 + 0.7 * unit2(id, 1800)
/** the chance customer `id`, a `kind`, looks up at what's on, this time; `busy`, at their phone or a book; `mate`, the one they came with watching */
export function tvChance(show: TvShow, kind: GuestKind, id: number, busy = false, mate = false): number {
  const t = TV_TASTE[kind]
  return Math.min(SUREST, TV_PULL[show] * (aboutBall(show) ? t.ball : t.news) * ownTaste(id) * (mate ? MATE_ON : 1)) * (busy ? HANDS_FULL : 1)
}
/** the staff's, stood by with nothing to do */
export const STAFF_PULL: Record<TvShow, number> = { baseball: 0.6, sports: 0.42, pregame: 0.36, weather: 0.42, news: 0.32, cooking: 0.44, ocean: 0.34, coded: 0.12 }

// ---------------------------------------------------------------------------------------------------- a look at a time
/** how long a look goes on, and how long till they might look again (the shop's seconds: a minute of its clock each) */
export const TV_SPELL = { look: [4, 10], off: [4, 11] } as const
/** the staff's: idle this long first; theirs a little shorter, the gaps longer (an eye on the room); how far round from the way they stand the
 * whole of them turns to it (radians: the server by the till's gate, the second cook at the board and the manager on the till's stool have it a
 * quarter turn off or less; the server at the side counter's gate and the third cook in his bay have it behind them, and the cashier on the
 * till's chair sees its screen all but edge on, and don't). (Item 1959) On their feet with nothing in their hands, all the way round to it, as the
 * owner is at his fire (`round`): the server by the till's gate stands facing the room, and never once saw it */
export const STAFF_TV = { after: 5, look: [4, 9], off: [6, 15], turn: 1.3, round: Math.PI } as const
/** how far round one of them turns to it: stood free, all the way */
export const staffTurn = (standing: boolean, free: boolean) => (standing && free ? STAFF_TV.round : STAFF_TV.turn)
/** those of them who wait out of sight of it: the stock keeper, in the stock room (item 481), its wall between; it's its own set he has */
export const OUT_OF_SIGHT: ReadonlySet<Role> = new Set<Role>(['stock'])
/** at it or not, and till when (the shop's clock) */
export type Watch = { on: boolean; till: number }
/** one just come free (sat down, their word said, their plate gone): a moment before they might look */
export const newWatch = (now: number, r: number): Watch => ({ on: false, till: now + 1.5 + 4 * r })
const span = (s: readonly [number, number], r: number) => s[0] + (s[1] - s[0]) * r
/** a round of it: not `free`, let go of at once, and a moment before the next once they are; else, as each spell's over, whether they look
 * (`chance`) and for how long. Whether they're at it */
export function watchStep(w: Watch, now: number, free: boolean, chance: number, r: () => number, spell: { look: readonly [number, number]; off: readonly [number, number] } = TV_SPELL): boolean {
  if (!free) {
    if (w.on || w.till < now + 1.5) w.till = now + 1.5 + 2.5 * r()
    w.on = false
  } else if (now >= w.till) {
    w.on = r() < chance
    w.till = now + span(w.on ? spell.look : spell.off, r())
  }
  return w.on
}
/** drawn to it at once (a run in), for at least `s` */
export function lookNow(w: Watch, now: number, s: number) {
  w.till = w.on ? Math.max(w.till, now + s) : now + s
  w.on = true
}

// ---------------------------------------------------------------------------------------------------- what it does for the wait
/** of the time they spend watching, how much counts as waiting; put out past this (guestFace's cross face) the TV's no comfort: they don't look */
export const WATCH_WAIT = 0.5
export const PAST_CARING = 0.7
/** the seconds of a wait they don't feel, of `dt` spent watching */
export const easedBy = (dt: number, watching: boolean) => (watching ? dt * (1 - WATCH_WAIT) : 0)
/** how long the wait's felt: `waited` less what passed unnoticed (`eased`) */
export const feltWait = (waited: number, eased: number) => Math.max(0, waited - eased)

// ---------------------------------------------------------------------------------------------------- the score
/** the home town's club (data/doorTvText's `cur`) */
const OURS = 'cur'
/** whose run came in between two looks at business day `day`'s game: the home town's club's, the others', or none (both, the home town's) */
export function runBy(day: number, before: Pick<GameNow, 'home' | 'away'>, now: Pick<GameNow, 'home' | 'away'>): 'ours' | 'theirs' | null {
  const home = now.home > before.home, away = now.away > before.away
  if (!home && !away) return null
  return (ballGame(day).home === OURS ? home : away) ? 'ours' : 'theirs'
}
/** the game as it was last seen on the screen (`day` -1: it wasn't on: the weather, the news), what last came of it, and how many such so far
 * (up one at each: whoever watches goes by it) */
export type TvScore = { day: number; home: number; away: number; live: boolean; what: 'run' | 'rival' | 'won' | 'lost' | 'switched'; seq: number }
export const newScore = (): TvScore => ({ day: -1, home: 0, away: 0, live: false, what: 'run', seq: 0 })
/** another look at the screen, business day `day`'s game at this minute: whether something's come of it since the last (a run for the home
 * town's club, `run`, or the others, `rival`; it over, won or lost), only as it's seen: what came in while the weather was on, no one saw */
export function scoreStep(s: TvScore, day: number, minute: number, show: TvShow = tvShowAt(minute)): boolean {
  if (show !== 'baseball') { s.day = -1; return false }
  const g = gameAt(day, minute), run = s.day === day ? runBy(day, s, g) : null, over = s.day === day && s.live && g.phase === 'final'
  s.day = day; s.home = g.home; s.away = g.away; s.live = g.phase === 'live'
  if (!run && !over) return false
  s.what = over ? ((g.home > g.away) === (ballGame(day).home === OURS) ? 'won' : 'lost') : run === 'ours' ? 'run' : 'rival'
  s.seq++
  return true
}
/** the score as the shop's last seen it on the set (shops/grill/staff/tvIdle steps it; the customers go by it too) */
export const TV_SCORE = keep(import.meta.hot, 'TV_SCORE', newScore())
/** (in development, for the checks: off, nobody looks up at it and no one's wait is any shorter, as before it) */
export const TV_WATCH = keep(import.meta.hot, 'TV_WATCH', { on: true })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tvWatch: TV_WATCH, __tvScore: TV_SCORE })

// ---------------------------------------------------------------------------------------------------- what's said of it (item 1857)
/** what's on just now to be spoken of: its topics in data/tvLines' table, the nearest first (the forecast's sky, the headline behind the newsreader, how
 * the game stands; its programme last), and the figures in it */
export type TvTopic = { keys: readonly string[]; by: Record<string, string> }
/** hot from this high on, cold from this low down (°C): spoken of beside the sky */
export const TV_HOT = 33, TV_COLD = 13
const weatherTopic = (day: number, minute: number): TvTopic => {
  const f = forecastOf(forecastFor(day, minute).day)
  return { keys: [`weather:${f.sky}`, ...(f.hi >= TV_HOT ? ['weather:hot'] : f.lo <= TV_COLD ? ['weather:cold'] : []), 'weather'], by: { hi: `${f.hi}`, lo: `${f.lo}`, rain: `${f.rain}` } }
}
/** the runs so far, the home town's club's and the others' */
const scoreOf = (day: number, minute: number) => {
  const b = businessDay(day, minute), g = gameAt(b, minute), home = ballGame(b).home === OURS
  return { us: home ? g.home : g.away, them: home ? g.away : g.home }
}
const scoredTopic = (keys: readonly string[], s: { us: number; them: number }): TvTopic => ({ keys, by: { us: `${s.us}`, them: `${s.them}` } })
/** a programme's own topic, where there's more to say of it than its name (a new one with titles or episodes: a row here giving
 * `[\`cooking:\${which}\`, 'cooking']`, its lines in data/tvLines); none, its name alone */
export const TV_TITLE: Partial<Record<TvShow, (day: number, minute: number) => TvTopic>> = {
  weather: weatherTopic,
  news: (day, minute) => {
    const pic = headlineOn(day, minute, 'zh').pic
    if (pic === 'weather') return weatherTopic(day, minute)
    if (pic !== 'ballpark') return { keys: [`news:${pic}`, 'news'], by: {} }
    const s = scoreOf(day, minute)
    return scoredTopic([s.us > s.them ? 'sports:won' : 'sports:lost', 'news'], s)
  },
  sports: (day, minute) => {
    const s = scoreOf(day, minute)
    return scoredTopic([s.us > s.them ? 'sports:won' : 'sports:lost', 'sports'], s)
  },
  baseball: (day, minute) => {
    const s = scoreOf(day, minute)
    // (no score yet: nothing said of being level)
    return scoredTopic([...(s.us + s.them === 0 ? [] : [s.us > s.them ? 'baseball:lead' : s.us < s.them ? 'baseball:behind' : 'baseball:level']), 'baseball'], s)
  },
}
export function tvTopic(day: number, minute: number, show: TvShow = tvShowAt(minute)): TvTopic {
  return TV_TITLE[show]?.(day, minute) ?? { keys: [show], by: {} }
}
/** a line said of it isn't said again, by anyone, for this many of the clock's minutes (the weather's on every hour, and half a night the same) */
export const TV_FRESH = 170
/** what's been said of it lately (line → talkMinute) */
const TV_SAID = keep(import.meta.hot, 'TV_SAID', new Map<string, number>())
/** a line in one's own way of talking this much likelier than one anyone might say, and one of the topic itself than one of its programme's */
export const OWN_WEIGHT = 4, NEAR_WEIGHT = 3
/**
 * What `voice` says of `topic`: a line of its own or anyone's, of the nearest topics likelier; never one said lately (`recent`: said by anyone, TV_FRESH
 * of the clock back). '' if they've all been: nothing's said, sooner than the same again. `r` 0 to 1. (Item 1946) `dry`: from one who's sold no alcohol,
 * nothing of a drink (the constable on his beat: 「贏球夜，再來一杯！」).
 */
export function tvLine(topic: TvTopic, voice: TvVoice, lang: Lang, recent: ReadonlyMap<string, number>, nowMin: number, r: number, dry = false): string {
  const pool: { t: string; w: number }[] = [], at = TV_LANG[lang]
  const add = (lines: readonly TvLine[] | undefined, w: number) => {
    for (const l of lines ?? []) {
      if (dry && ofDrink(l[0] + l[1])) continue
      const t = fill(l[at], topic.by), said = recent.get(t)
      if (said === undefined || nowMin < said || nowMin - said >= TV_FRESH) pool.push({ t, w })
    }
  }
  topic.keys.forEach((key, i) => {
    const row = TV_LINES[key], near = i < topic.keys.length - 1 || topic.keys.length === 1 ? NEAR_WEIGHT : 1
    if (row) { add(row[voice], near * OWN_WEIGHT); add(row.any, near) }
  })
  let k = Math.min(0.999999, Math.max(0, r)) * pool.reduce((n, x) => n + x.w, 0)
  for (const x of pool) { if (k < x.w) return x.t; k -= x.w }
  return ''
}
/** it said now, and kept as said ('' for nothing to say) */
export function tvSay(topic: TvTopic, voice: TvVoice, lang: Lang, day: number, minute: number, dry = false): string {
  const now = talkMinute(day, minute), t = tvLine(topic, voice, lang, TV_SAID, now, Math.random(), dry)
  if (!t) return t
  TV_SAID.set(t, now)
  if (TV_SAID.size > 200) for (const [x, at] of TV_SAID) if (at > now || now - at >= TV_FRESH) TV_SAID.delete(x)
  return t
}
/** what's come of the game as they watched (TvScore's `what`), as a topic */
export const cameOf = (what: TvScore['what']): TvTopic => ({ keys: [what], by: {} })
/** something come of the game: the share of those who could see it who look up at it, not at it already; and for how long they do (s) */
export const RUN_LOOK = { share: 0.6, s: 4 } as const

// ---------------------------------------------------------------------------------------------------- the pointer's tag
/** the TV's tag's line on it: how many are watching, and what it does for them */
export function tvSays(on: boolean, watching: number) {
  if (!on) return '開著的話，客人會看，看的時候耐心只掉一半'
  return watching > 0 ? `${watching} 位客人在看，耐心只掉一半` : '客人抬頭看的時候，耐心只掉一半'
}
