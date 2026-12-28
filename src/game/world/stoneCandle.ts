// The candle in the stone lantern before the way in (item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」, with a shot of it lit at night
// on the gravel: its paper came on by itself, with the door's lanterns or with the dark, item 1318): lit by hand each evening by the owner,
// who walks out to it, opens its window's little door, strikes a match, lights it and shuts the door again; it burns through the night and
// is burnt down by daybreak. Pure: which night a moment's in, when he's to go and when he may, whether it still burns and how much of its
// flame's left, how its glow's colour stands, and his beats at it. (Item 1388, the owner's 「門口石燈籠，也可手動打開，自己點蠟燭，會慢慢燒完
// (比照真實生活)」) the candle has a length now and burns it down as the game's clock goes, as a real one does: a new one he puts in at dusk
// is burnt down at daybreak, shorter all the while; one put out keeps what's left. The player lights it by hand too, or puts it out: a click
// at the lantern, the same beats as his but for his walking up and his matchbox (HAND_*); lit or put out by hand, it's seen to for the night.
// (Item 1652, the owner's 「初次打開蠟燭會突然現行?! 應該是本來就有，然後老闆去點。如果手動的話就是打開後，旁邊有火柴盒可以點，細節要做到。」 and
// 「火柴盒與蠟燭也是耗材之一」) a click at it now only opens its little door (HAND_OPEN): the matchbox kept on the fire box's floor beside the
// candle is what lights it, clicked while the door waits open (HAND_LIGHT: the box taken up, its drawer pushed open, a match taken out, the
// drawer shut, the match struck along its side, the box set down, the wick lit, the match shaken out and laid down, the door shut), or the
// door shuts by itself. A candle burnt down is changed with the door open (his 'swap', the hand's): the stub lifted out and set aside in the
// fire box's corner, the spare lying at its back stood up in its place: nothing comes out of nowhere. Each lighting takes a match from stock,
// a new candle a candle (game/stock/candleStock; lightPlan): none to be had, it's not lit.
// (Item 1811, the owner's 「蠟燭僅需一根除非有換掉，要換記得要去儲藏室拿，然後蠟燭要大根點、有點黃白，燃燒時會滴，且會呈現燃燒度幾%…要熄滅必須用手去點一下，
// 要點燃就必須拖曳火柴盒放上去。」) one candle in it, no spare lying by: a new one is brought from the stock room by the owner (his round by way of it,
// lanternRound.tsx; asked for by the player at a burnt-down one, or at dusk as before), the old one taken away in his hand. A click at the
// lantern only ever opens its little door, or shuts it; the candle, clicked in there, is pinched out (HAND_SNUFF); the matchbox, dragged onto
// it, lights it (HAND_LIGHT); the door stays open after either, till it's clicked shut or left alone a while (HAND_WAIT). How much of it's
// burnt, a share of a new one, is what its label says (burntPct).
import { DAY_MINUTES, SKIES } from './clock'
import { CLOSE_AT } from './hours'

/** (game minutes) he goes out to light it as the sky turns to dusk (17:00: 灯ともし頃, the lamps' lighting time), not before: by day it's out
 * (item 1383, the owner's 「白天會自己熄滅，然後燈籠顏色要有變化」, with a shot of it by day, its paper yellow: item 1365 had him go from 16:00,
 * before the doors open (16:30), and it burnt in the daylight till the dusk) */
export const LIGHT_FROM = SKIES.find((s) => s.sky === 'dusk')?.from ?? 17 * 60
/** (item 1383) the sky's night (18:30): its glow's deepened to its full amber by then */
export const DARK_FROM = SKIES.find((s) => s.sky === 'night')?.from ?? 18 * 60 + 30
/** it's burnt down as the day comes (the sky's day, 06:30), as item 1318 had it lit till then */
export const OUT_AT = SKIES.find((s) => s.sky === 'day')?.from ?? 6 * 60 + 30
/** not gone out to light after the shop's shut for the night (02:30): no one's coming, and it'd be burnt down by daybreak */
export const DUE_TILL = CLOSE_AT
/** how long it gutters before it's out (game minutes): its flame down to nothing over them */
export const GUTTER_MIN = 15
/** where the candle's kept (localStorage, Candle as JSON; item 1365 kept only the night it was lit for, a number, read as a new candle lit
 * at that night's dusk): a reload keeps it burning, as short as it's burnt, or still waiting for him */
export const CANDLE_KEY = 'jgs-stone-candle-1'
/** (item 1388, game minutes) how long a new candle burns: the one he puts in, lit at dusk, is burnt down at daybreak (as it was out at
 * daybreak before it had a length): a big 和ろうそく's night, 13.5 hours (a minute of the game's a second at its own pace: 13.5 minutes) */
export const BURN_MIN = DAY_MINUTES - LIGHT_FROM + OUT_AT
/** (item 1388, game minutes) the least of a candle that's lit by hand as it is by day: under it, a new one's put in first */
export const HAND_LEAST = 30

/** (item 1388) the candle in it: how much of a new one's left (1 new .. 0 burnt down) as it stood when it was lit (`litAt`, game minutes from
 * day 0's midnight; null: not burning), and the night it was last seen to, lit or put out, by him or by hand (nightOf; null: none yet) */
export type Candle = { left: number; litAt: number | null; night: number | null }
/** a new candle, not lit: the lantern's as it's first put out */
export const NEW_CANDLE: Readonly<Candle> = { left: 1, litAt: null, night: null }
/** a moment as game minutes from day 0's midnight */
export const absMin = (day: number, minute: number) => day * DAY_MINUTES + minute

/** (item 1388) how many game minutes it has left to burn at `now` (game minutes from day 0's midnight): burnt down as long as it's been lit
 * (counted in minutes, not shares of one: its last GUTTER_MIN start on the minute) */
export function minsLeft(c: Candle, now: number) {
  const all = c.left * BURN_MIN
  return c.litAt === null ? all : Math.max(0, all - Math.max(0, now - c.litAt))
}
/** (item 1388) how much of a new one's left at `now` */
export const leftAt = (c: Candle, now: number) => minsLeft(c, now) / BURN_MIN
/** (item 1811) how much of a new one's burnt at `now`, in whole hundredths: 100 only once it's burnt down, 0 only while it's new */
export function burntPct(c: Candle, now: number) {
  const left = leftAt(c, now)
  if (left <= 0) return 100
  return left >= 1 ? 0 : Math.min(99, Math.max(1, Math.round((1 - left) * 100)))
}
/** (item 1388) whether it burns at `now`: lit and not yet burnt down */
export const burningAt = (c: Candle, now: number) => c.litAt !== null && minsLeft(c, now) > 0
/** (item 1388) how much of its flame's left at `now`: all of it till its last GUTTER_MIN, down to nothing as it's burnt down; none out */
export function flameLeft(c: Candle, now: number) {
  if (!burningAt(c, now)) return 0
  return Math.min(1, minsLeft(c, now) / GUTTER_MIN)
}
/** (item 1388) whether a new one's put in before it's lit now: by night, what's left wouldn't burn till daybreak (he goes out at dusk to a
 * burnt-down one, or to one put out with a while left in it, which he lights); by day (only ever by hand), what's left is under HAND_LEAST */
export function wantsNew(c: Candle, day: number, minute: number) {
  const mins = minsLeft(c, absMin(day, minute))
  if (nightOf(day, minute) === null) return mins < HAND_LEAST
  return mins < (OUT_AT - minute + DAY_MINUTES) % DAY_MINUTES
}
/** (item 1388) lit now (a new one put in first, `fresh`): burning from now on what's left; seen to for the night it is (by day, as it was) */
export function lightCandle(c: Candle, day: number, minute: number, fresh: boolean): Candle {
  const now = absMin(day, minute)
  return { left: fresh ? 1 : leftAt(c, now), litAt: now, night: nightOf(day, minute) ?? c.night }
}
/** (item 1388) put out now: what's left kept for the next time it's lit; seen to for the night it is (he leaves it be) */
export function snuffCandle(c: Candle, day: number, minute: number): Candle {
  const now = absMin(day, minute)
  return { left: leftAt(c, now), litAt: null, night: nightOf(day, minute) ?? c.night }
}
/** (item 1388) the candle as kept (CANDLE_KEY's text): as it's written (writeCandle); a whole number, item 1365's, the night it was lit for:
 * a new one lit at that night's dusk; none, or not either, a new one not lit */
export function readCandle(raw: string | null): Candle {
  if (raw === null || raw.trim() === '') return { ...NEW_CANDLE }
  let v: unknown
  try { v = JSON.parse(raw) } catch { return { ...NEW_CANDLE } }
  if (typeof v === 'number') return Number.isInteger(v) ? { left: 1, litAt: absMin(v, LIGHT_FROM), night: v } : { ...NEW_CANDLE }
  if (!v || typeof v !== 'object') return { ...NEW_CANDLE }
  const o = v as Record<string, unknown>
  const left = typeof o.left === 'number' && o.left >= 0 && o.left <= 1 ? o.left : null
  const litAt = o.litAt === null ? null : typeof o.litAt === 'number' && Number.isFinite(o.litAt) ? o.litAt : undefined
  const night = o.night === null ? null : Number.isInteger(o.night) ? (o.night as number) : undefined
  if (left === null || litAt === undefined || night === undefined) return { ...NEW_CANDLE }
  return { left, litAt, night }
}
/** (item 1388) the candle as it's kept (CANDLE_KEY's text) */
export const writeCandle = (c: Candle) => JSON.stringify({ left: c.left, litAt: c.litAt, night: c.night })

/** the night a moment's in, by the day its evening began on: from LIGHT_FROM till midnight that day's, from midnight till OUT_AT the
 * day before's; null by day (it's out, and none's due) */
export function nightOf(day: number, minute: number): number | null {
  if (minute >= LIGHT_FROM) return day
  if (minute < OUT_AT) return day - 1
  return null
}

/** whether it's waiting for him: a night, not seen to for it (lit or put out, by him or by hand: item 1388), not burning (lit by hand by
 * day, it may still be), and the shop not yet shut for it */
export function candleDue(day: number, minute: number, c: Candle): boolean {
  const n = nightOf(day, minute)
  if (n === null || n === c.night || burningAt(c, absMin(day, minute))) return false
  return minute >= LIGHT_FROM || minute < DUE_TILL
}

/**
 * (item 1965, game minutes) he sets out for it so long before the dusk: once the doors are open and the first in sat down, and with the walk there and his matches it's lit as the dusk comes (LIGHT_FROM),
 * not in the daylight (item 1383). Setting out at the dusk itself he was held at his fire till it was overdue, and then away from it from a quarter past five for half an hour and more, the evening's
 * first fish on his board with nobody to put it on; before, there's nothing on it yet
 */
export const GO_BEFORE = 25
/** the minute his setting out goes by: just before the dusk, as at the dusk (a candle's enough for the night, or it isn't) */
export const goMinute = (minute: number) => (minute >= LIGHT_FROM - GO_BEFORE && minute < LIGHT_FROM ? LIGHT_FROM : minute)
/** whether it's time he set out for it */
export const goesOut = (day: number, minute: number, c: Candle) => candleDue(day, goMinute(minute), c) && !burningAt(c, absMin(day, minute))

/**
 * (item 1383) how its glow's colour stands at a moment, lit: 0 a pale gold, as he lights it with the sky still light (dusk), deepening (eased
 * in and out) to 1, a deep amber, as the dark comes (night), and held there through it; 0 by day (item 1388: lit by hand); on to 2, a
 * guttering orange-red, as it burns down (`flame`, flameLeft: its last GUTTER_MIN minutes; item 1383 had them the last before daybreak)
 */
export function glowWarmth(minute: number, flame = 1): number {
  let w = 1
  if (minute >= LIGHT_FROM) {
    const s = Math.min(1, (minute - LIGHT_FROM) / (DARK_FROM - LIGHT_FROM))
    w = s * s * (3 - 2 * s)
  } else if (minute >= OUT_AT) w = 0
  return flame < 1 ? w + (2 - w) * (1 - Math.max(0, flame)) : w
}

/** how the moment stands for him to go out to it */
export type CandleMoment = {
  /** the doors are open */
  open: boolean
  /** the shop being shut up (its last order taken, the crew going) */
  closing: boolean
  /** shut: he's free for an errand out of the door (Boss's, as for the cat: at his place, nothing on, not off to bed, the till or upstairs) */
  free: boolean
  /** shut: the player's at his fire, grilling by hand (研製): he stays at it */
  atFire: boolean
  /** open: the pieces on his fire, and those on his board waiting to go on it */
  onFire: number
  onBoard: number
  /** open: how long since the doors opened (ms) */
  sinceOpen: number
  /** (item 1383) open: it's waited too long for him (`overdue`), his fire let clear for him to go */
  overdue: boolean
}
/** (ms) open, not gone till the first moments are over, as he waits to wash up (GuestBar3D) */
export const OPEN_SETTLE_MS = 9000

/** whether he may go out to light it now (it's due): shut, when he's free and the fire's not the player's; open, only while his fire's
 * quiet (nothing on it, nothing waiting on his board), or, once it's waited too long for him (item 1383), as soon as nothing's on his
 * fire, what's on his board waiting till he's back */
export function mayGoOut(m: CandleMoment): boolean {
  if (m.closing) return false
  if (!m.open) return m.free && !m.atFire
  if (m.sinceOpen < OPEN_SETTLE_MS || m.onFire > 0) return false
  return m.onBoard === 0 || m.overdue
}

/**
 * (item 1383, game minutes) how long past LIGHT_FROM it waits for his fire to be quiet with the doors open: an open evening's never was (from
 * the doors opening at 16:40 to 21:00 he never went: nothing on his fire and nothing on his board at once never came), and the lantern stood
 * dark all night. From then the kitchen puts nothing more on his fire (holdsFire): what's on it cooks and comes off, and he goes once it's bare
 */
export const OVERDUE_MIN = 15
/** whether it's waited too long for him (it being due): OVERDUE_MIN past LIGHT_FROM, or past midnight */
export const overdue = (minute: number) => minute >= LIGHT_FROM + OVERDUE_MIN || minute < DUE_TILL

/** (item 1383) how the moment stands for the kitchen's fire: the doors open, the shop being shut up, it due and waited too long for him, he
 * free to go but for his fire (at his place, on nothing else), and whether he's out at it now */
export type FireHold = { open: boolean; closing: boolean; due: boolean; overdue: boolean; canGo: boolean; out: boolean }
/** (item 1383) whether the kitchen keeps what's waiting on his board off his fire: with the doors open, while he's out at it (no one's at the
 * fire), and once it's waited too long for him and he's free to go but for his fire (let clear for him), not as the shop's shut up */
export function holdsFire(h: FireHold): boolean {
  if (!h.open) return false
  if (h.out) return true
  return h.due && h.overdue && h.canGo && !h.closing
}

/** his beats at it, one after the other: settled before its window (turned to it, a hand brought up before him), that hand to its little
 * door's edge, the door swung open, the matchbox out in his other hand and a match taken from it, struck along the box (it flares), carried
 * in to the wick (the box put away), held there till it's caught and its flame's grown, drawn out and shaken out, the door swung shut, his
 * hand brought back down */
export type LightBeat = 'stoop' | 'reach' | 'open' | 'box' | 'strike' | 'carry' | 'catch' | 'shake' | 'close' | 'rise' | 'swap' | 'snuff'
  | 'wait' | 'lift' | 'drawer' | 'pick' | 'set' | 'stow' | 'waft'
/** beats one after the other, and each one's length (seconds) */
export type Beats = readonly (readonly [LightBeat, number])[]
/** (game seconds) each beat's length */
export const LIGHT_BEATS: Beats = [
  ['stoop', 0.8], ['reach', 0.5], ['open', 0.8], ['box', 0.7], ['strike', 0.5], ['carry', 0.8], ['catch', 1.3], ['shake', 0.9], ['close', 0.8],
  ['rise', 0.8],
]
/** how long beats take, all told */
export const beatsS = (beats: Beats) => beats.reduce((s, [, d]) => s + d, 0)
/** all of them */
export const LIGHT_S = beatsS(LIGHT_BEATS)
/** (item 1652) his beats with a burnt-down candle to change first: the door opened, the stub lifted out in his hand and the new one he's
 * brought from the stock room (item 1811) stood in its place ('swap'), then his matches as ever */
export const LIGHT_FRESH: Beats = [...LIGHT_BEATS.slice(0, 3), ['swap', 3], ...LIGHT_BEATS.slice(3)]
/** (item 1811) and changing it by day, the player having asked for a new one: changed only, not lit (it's lit at dusk, or by the player) */
export const LIGHT_CHANGE: Beats = [...LIGHT_BEATS.slice(0, 3), ['swap', 3], ['close', 0.8], ['rise', 0.8]]
/** (item 1652, real seconds) how long its little door waits open before it's shut again by itself (item 1811: 6 before; the matchbox is
 * dragged now, the candle watched burning: the wait starts afresh with whatever's done in there) */
export const HAND_WAIT = 20
/**
 * (item 1388, real seconds: the player's hand, not the clock's; item 1652) the player's hand at it: a click at the lantern, lit or not (item
 * 1811), swings its little door open and leaves it open a while (`wait`), shut again then (or a click at the lantern shuts it now)
 */
export const HAND_OPEN: Beats = [['open', 0.55], ['wait', HAND_WAIT], ['close', 0.55]]
/**
 * (item 1652; item 1811: dragged onto the candle and let go there, clicked before) the matchbox put to the candle: the box held up at the
 * window from where it was let go (`lift`), its drawer pushed open
 * (`drawer`), a match taken out and the drawer pushed shut again before it's struck (`pick`: a box struck open goes up all at once), the
 * match struck along the box's side (`strike`: it flares), the box set back down as it settles (`set`), carried in to the wick and held
 * there till it's caught (`carry`, `catch`), drawn back and shaken out (`shake`: a thread of smoke off its head), laid down on the fire box's
 * floor (`stow`). The door's left open after (HAND_OPEN's `wait` again): the candle seen burning
 */
export const HAND_LIGHT: Beats = [['lift', 0.35], ['drawer', 0.4], ['pick', 0.55], ['strike', 0.5], ['set', 0.4], ['carry', 0.55], ['catch', 1.1],
  ['shake', 0.6], ['stow', 0.45]]
/** (item 1388) and putting it out (item 1811: the candle clicked with the door open, the flame pinched out; a breath at it before): the flame
 * drawn down to the wick and gone, a thread of smoke going up off it (`waft`: long enough to see it off) */
export const HAND_SNUFF: Beats = [['snuff', 0.8], ['waft', 0.9]]

/** the beat he's at `t` seconds after he's stood before it, and how far through it (0 to 1); null once he's done (`beats`: his, LIGHT_BEATS,
 * or the player's hand's) */
export function lightBeat(t: number, beats: Beats = LIGHT_BEATS): { beat: LightBeat; k: number } | null {
  let at = 0
  for (const [beat, d] of beats) {
    if (t < at + d) return { beat, k: Math.max(0, (t - at) / d) }
    at += d
  }
  return null
}

const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** (item 1652) when a beat starts (seconds from the first), -1 if it's not one of them */
export function beatFrom(beats: Beats, beat: LightBeat) {
  let at = 0
  for (const [b, d] of beats) { if (b === beat) return at; at += d }
  return -1
}
/** (item 1652) whether `beats` have one of `beat` */
export const hasBeat = (beats: Beats, beat: LightBeat) => beats.some(([b]) => b === beat)
/** where `t` is against a beat: -1 before it (or it's not one of them), 0 in it, 1 after it; and how far through it */
function against(t: number, b: LightBeat, beats: Beats = LIGHT_BEATS) {
  const j = beats.findIndex(([n]) => n === b)
  if (j < 0) return { side: -1, k: 0 }
  const now = lightBeat(t, beats)
  if (!now) return { side: 1, k: 1 }
  const i = beats.findIndex(([n]) => n === now.beat)
  return { side: i < j ? -1 : i > j ? 1 : 0, k: now.k }
}

/** how far open its little door is (0 shut, 1 open): swung open, open while he's at the candle, swung shut */
export function doorOpenAt(t: number, beats: Beats = LIGHT_BEATS): number {
  // (item 1652: the hand's at it with the door already open, and leaves it so: HAND_LIGHT, HAND_SNUFF)
  const o = hasBeat(beats, 'open') ? against(t, 'open', beats) : { side: 1, k: 1 }, c = against(t, 'close', beats)
  if (o.side < 0) return 0
  if (o.side === 0) return ease(o.k)
  if (c.side < 0) return 1
  if (c.side === 0) return 1 - ease(c.k)
  return 0
}

/** the match's flame (0 none, 1 burning, more as it flares): struck most of the way along the box it catches, flares and settles; burning as
 * it's carried in and held to the wick; shaken out */
export function matchAt(t: number, beats: Beats = LIGHT_BEATS): number {
  const s = against(t, 'strike', beats), sh = against(t, 'shake', beats)
  if (s.side < 0) return 0
  if (s.side === 0) return s.k < 0.6 ? 0 : s.k < 0.75 ? 1.4 * ((s.k - 0.6) / 0.15) : 1.4 - 0.25 * ((s.k - 0.75) / 0.25)
  // (item 1652: the hand's box set down as it settles, still a little flared)
  if (against(t, 'set', beats).side === 0) return 1.15
  const c = against(t, 'carry', beats)
  if (c.side === 0) return 1.15 - 0.15 * ease(c.k)
  if (sh.side < 0) return 1
  if (sh.side === 0) return sh.k < 0.35 ? 1 : sh.k < 0.55 ? 1 - (sh.k - 0.35) / 0.2 : 0
  return 0
}

/** the candle's flame as it catches (0 none, 1 grown): the wick catching a moment after the match is at it, the flame growing to its height */
export function caughtAt(t: number, beats: Beats = LIGHT_BEATS): number {
  const c = against(t, 'catch', beats)
  if (c.side < 0) return 0
  if (c.side > 0) return 1
  if (c.k < 0.3) return 0
  const x = (c.k - 0.3) / 0.7
  return 1 - (1 - x) * (1 - x)
}

/** whether the match is in his hand (taken out of the box, till put away after it's shaken out) */
export function matchHeld(t: number, beats: Beats = LIGHT_BEATS): boolean {
  const b = against(t, 'box', beats), sh = against(t, 'shake', beats)
  return (b.side > 0 || (b.side === 0 && b.k >= 0.4)) && (sh.side < 0 || (sh.side === 0 && sh.k < 0.85))
}

/** whether the matchbox is in his other hand (out of his sleeve, till put back as he carries the match in) */
export function boxHeld(t: number, beats: Beats = LIGHT_BEATS): boolean {
  const b = against(t, 'box', beats), c = against(t, 'carry', beats)
  return (b.side > 0 || (b.side === 0 && b.k >= 0.15)) && (c.side < 0 || (c.side === 0 && c.k < 0.5))
}

/** (item 1388; item 1652: its own beat, his and the hand's) how far through changing a burnt-down candle for a new one: 0 not yet, 1 done
 * (un-eased: swapParts) */
export function swapAt(t: number, beats: Beats = LIGHT_FRESH, beat: LightBeat = 'swap') {
  const s = against(t, beat, beats)
  return s.side < 0 ? 0 : s.side > 0 ? 1 : s.k
}
/** (item 1652; item 1811) a candle changed over the swap (`k` its share through it): the stub lifted off its stand and out through the window
 * into his left hand (`stub`, 0 in its place .. 1 in his hand), that hand down to his side with it (put away by SWAP_NEW), then the new one from
 * his right hand in through the window and down onto the stand (`spare`, 0 in his hand .. 1 in its place): one after the other, never both
 * in the window */
export const swapParts = (k: number) => ({ stub: ease((k - 0.1) / 0.22), spare: ease((k - SWAP_NEW) / 0.3) })
/** (item 1811) from when on the candle in it is the new one (the stub's put away, the new one at the window) */
export const SWAP_NEW = 0.52
/** (item 1811) the candle in it once a new one's been put in: whole, not lit, the night it was seen to as it was */
export const newCandle = (c: Candle): Candle => ({ left: 1, litAt: null, night: c.night })

/** (item 1652) whether the hand's door is open and waiting for the matchbox (HAND_OPEN's 'wait') */
export const waitingAt = (t: number, beats: Beats) => lightBeat(t, beats)?.beat === 'wait'
/** (item 1652) how far the matchbox is up off the fire box's floor (0 down .. 1 at the window): taken up (a little give as it's gripped, then up),
 * held while a match is taken and struck, set back down once it's struck */
export function boxUpAt(t: number, beats: Beats): number {
  const l = against(t, 'lift', beats), s = against(t, 'set', beats)
  if (l.side < 0) return 0
  if (l.side === 0) return l.k < 0.15 ? -0.04 * Math.sin((l.k / 0.15) * Math.PI) : ease((l.k - 0.15) / 0.85)
  if (s.side < 0) return 1
  if (s.side === 0) return 1 - ease(s.k)
  return 0
}
/** (item 1652) how far its drawer's slid out (0 shut .. 1 out): pushed out, slow to start then sliding, and back in once a match is out */
export function drawerAt(t: number, beats: Beats): number {
  const d = against(t, 'drawer', beats), p = against(t, 'pick', beats)
  if (d.side < 0) return 0
  if (d.side === 0) return ease(d.k * d.k * 1.2)
  if (p.side < 0) return 1
  if (p.side === 0) return p.k < 0.6 ? 1 : 1 - ease((p.k - 0.6) / 0.4)
  return 0
}

/** (item 1652) what lighting it takes now: a match (`matches` of them to be had), and a new candle (`candles`) if what's left is burnt down
 * or, by night, wouldn't burn till daybreak (wantsNew); with no spare candle, what's left is lit if there's any. Whether it can be, and with a
 * new one or not; or what's missing */
export type LightPlan = { ok: true; fresh: boolean } | { ok: false; lack: 'match' | 'candle' }
export function lightPlan(c: Candle, day: number, minute: number, candles: number, matches: number): LightPlan {
  if (matches <= 0) return { ok: false, lack: 'match' }
  if (!wantsNew(c, day, minute)) return { ok: true, fresh: false }
  if (candles > 0) return { ok: true, fresh: true }
  return minsLeft(c, absMin(day, minute)) > 0 ? { ok: true, fresh: false } : { ok: false, lack: 'candle' }
}
/** (item 1811) what the player's matchbox does to it now: lights what's left of it ('light'); or what keeps it from it: no match in it
 * ('match'), or the candle burnt down, a new one to be brought from the stock room first ('burnt') */
export function handPlan(c: Candle, now: number, matches: number): 'light' | 'match' | 'burnt' {
  if (minsLeft(c, now) <= 0) return 'burnt'
  return matches > 0 ? 'light' : 'match'
}
/** (item 1811) his beats for the player's asking him for a new candle (`asked`), as the moment stands: by night, changed and lit; by day,
 * changed only. Null: nothing to go for (the candle has some left, or there's none in the stock room) */
export function changePlan(c: Candle, day: number, minute: number, candles: number, matches: number): Beats | null {
  if (candles <= 0 || minsLeft(c, absMin(day, minute)) > 0) return null
  return nightOf(day, minute) !== null && matches > 0 ? LIGHT_FRESH : LIGHT_CHANGE
}

/** (item 1388) how much of its flame's left as it's put out: all of it till the fingers get to it, gone over the next while, none after */
export function snuffAt(t: number, beats: Beats = HAND_SNUFF) {
  const s = against(t, 'snuff', beats)
  if (s.side < 0) return 1
  if (s.side > 0) return 0
  return s.k < 0.15 ? 1 : 1 - ease((s.k - 0.15) / 0.25)
}

/** (item 1388) the thread of smoke off its wick once it's blown out: how far through its going up it is (0 just out, 1 gone), null none */
export function wispAt(t: number, beats: Beats = HAND_SNUFF): number | null {
  let from = -1, at = 0
  for (const [b, d] of beats) { if (b === 'snuff') { from = at + 0.35 * d; break } at += d }
  if (from < 0 || t < from) return null
  const k = (t - from) / 1.4
  return k < 1 ? k : null
}

// (Item 1782, the owner's 「這個應該也有做錯到，我現在沒法手動點燃他」, a shot of the lantern's label: 「蠟燭燒完了／老闆正要去點」) the player's
// hand at it comes first, and nothing of his round keeps it off for good. A click while he's on his way out to it is the player's: he turns
// back (lanternRound's recall), the hand's at it as ever (its little door, the matchbox); only while he stands at its window, his beats under
// way, is it his. And his round is watched: out too long without getting there, or holding him out with no round of his going at all (its
// frames no longer heard of), it's let go of.

/** (item 1782) how his round out to it stands (lanternRound's): none under way; on his way out to it (from his place, out of the door, along
 * the gravel, over to a cat on the way); at its window, his beats under way; on his way back in (lit, or turned back) */
export type RoundStage = 'none' | 'way' | 'at' | 'back'
/** (item 1782) whose a click at the lantern is, as his round stands: the player's hand's ('hand'); the hand's, and he's to turn back ('recall':
 * on his way out to it); his, the click doing nothing ('his': at its window, his beats under way) */
export type ClickTurn = 'hand' | 'recall' | 'his'
export function clickTurn(stage: RoundStage): ClickTurn {
  if (stage === 'at') return 'his'
  return stage === 'way' ? 'recall' : 'hand'
}

/** (item 1782, game seconds) the longest his way out to it may take, from setting out to standing at its window: his way out is some 8 s
 * (tests/e2e/_lantern1782.mjs, outside git), a cat stroked on the way some 15 s more, his turn at the bar's gate 4 s at the most (gateTurn's
 * GATE_TURN.most); past this he's held up somewhere for good, and his round's let go of */
export const ROUND_WAY_MOST = 60
/** (item 1782, game seconds) and the whole of it, out, at its window (his beats, under 10 s) and back in */
export const ROUND_MOST = 120
/** (item 1811, game seconds) and that much longer, each, with a new candle to fetch from the stock room first: some 17 s there and round by the aisles, the
 * candle taken, held up before the doorway by whoever's in there (lanternRound's WAIT_MOST) and at the side counter's gate */
export const ROUND_FETCH = 45
/** (item 1782) how many of the lantern's frames may go by without one of his round's own while something of it still holds (he's out for
 * it, his beats at it): past this, none's going (taken off as the page's code was swapped, say), and what holds is let go of. Counted in
 * the lantern's frames, not the page's clock: a page put away a while and back again has had none of either */
export const ROUND_QUIET = 90
/** (item 1782, ms of the page's clock) a round let go of, or turned back by a click: how long before he sets out to it again (the player's
 * to light it meanwhile; not out and back over and over) */
export const ROUND_REST_MS = 60000

/** (item 1782) what's known of his round: its stage and how long it's been under way (game seconds), how many of the lantern's frames since
 * one of its own; whether he's held out for it (OWNER_OUT's 'lantern') and whether his beats at it are on (STONE_CANDLE.beatT); (item 1811) whether it goes
 * by the stock room for a new candle */
export type RoundWatch = { stage: RoundStage; age: number; quiet: number; out: boolean; beats: boolean; fetch?: boolean }
/**
 * (item 1782) whether his round, or what's left of one, is to be let go of now, and why: he's held out for it, or his beats are on, with no
 * round going ('gone': none under way, or none of its frames for ROUND_QUIET of the lantern's); his beats on while he's not at its window
 * ('beats'); out too long ('long': on his way to it past ROUND_WAY_MOST, or the whole round past ROUND_MOST). Null: as it should be
 */
export function roundStuck(w: RoundWatch): 'gone' | 'beats' | 'long' | null {
  const going = w.stage !== 'none' && w.quiet <= ROUND_QUIET
  if (!going) return w.out || w.beats ? 'gone' : null
  if (w.beats && w.stage !== 'at') return 'beats'
  const age = w.age - (w.fetch ? ROUND_FETCH : 0)
  if ((w.stage === 'way' && age > ROUND_WAY_MOST) || age > ROUND_MOST) return 'long'
  return null
}
