// The candle in the stone lantern before the way in (item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」, with a shot of it lit at night
// on the gravel: its paper came on by itself, with the door's lanterns or with the dark, item 1318): lit by hand each evening by the owner,
// who walks out to it, opens its window's little door, strikes a match, lights it and shuts the door again; it burns through the night and
// is burnt down by daybreak. Pure: which night a moment's in, when he's to go and when he may, whether it still burns and how much of its
// flame's left, how its glow's colour stands, and his beats at it.
import { SKIES } from './clock'
import { CLOSE_AT } from './hours'

/** (game minutes) he goes out to light it as the sky turns to dusk (17:00: 灯ともし頃, the lamps' lighting time), not before: by day it's out
 * (item 1383, the owner's 「白天會自己熄滅，然後燈籠顏色要有變化」, with a shot of it by day, its paper yellow: item 1365 had him go from 16:00,
 * before the doors open (16:30), and it burnt in the daylight till the dusk) */
export const LIGHT_FROM = SKIES.find((s) => s.sky === 'dusk')?.from ?? 17 * 60
/** (item 1383) the sky's night (18:30): its glow's deepened to its full amber by then */
export const DARK_FROM = SKIES.find((s) => s.sky === 'night')?.from ?? 18 * 60 + 30
/** it's burnt down as the day comes (the sky's day, 06:30), as item 1318 had it lit till then */
export const OUT_AT = SKIES.find((s) => s.sky === 'day')?.from ?? 6 * 60 + 30
/** not gone out to light after the shop's shut for the night (04:30): no one's coming, and it'd be burnt down by daybreak */
export const DUE_TILL = CLOSE_AT
/** how long it gutters before it's out (game minutes): its flame down to nothing over them */
export const GUTTER_MIN = 15
/** where it's kept which night it was lit for (localStorage): a reload keeps it burning, or still waiting for him */
export const CANDLE_KEY = 'jgs-stone-candle-1'

/** the night a moment's in, by the day its evening began on: from LIGHT_FROM till midnight that day's, from midnight till OUT_AT the
 * day before's; null by day (it's out, and none's due) */
export function nightOf(day: number, minute: number): number | null {
  if (minute >= LIGHT_FROM) return day
  if (minute < OUT_AT) return day - 1
  return null
}

/** whether it burns now, lit for the night `litFor` (null: not lit since it was last burnt down) */
export const burning = (day: number, minute: number, litFor: number | null) => litFor !== null && nightOf(day, minute) === litFor

/** whether it's waiting for him: a night, not lit for it, and the shop not yet shut for it */
export function candleDue(day: number, minute: number, litFor: number | null): boolean {
  const n = nightOf(day, minute)
  if (n === null || n === litFor) return false
  return minute >= LIGHT_FROM || minute < DUE_TILL
}

/** how much of its flame's left as it burns down (lit): all of it till GUTTER_MIN before OUT_AT, down to nothing at it; none by day */
export function burnLeft(minute: number): number {
  if (minute >= OUT_AT && minute < LIGHT_FROM) return 0
  if (minute >= OUT_AT - GUTTER_MIN && minute < OUT_AT) return (OUT_AT - minute) / GUTTER_MIN
  return 1
}

/**
 * (item 1383) how its glow's colour stands at a moment, lit: 0 a pale gold, as he lights it with the sky still light (dusk), deepening (eased
 * in and out) to 1, a deep amber, as the dark comes (night), and held there through it; on past 1 to 2, a guttering orange-red, as it burns
 * down at daybreak (its flame's last GUTTER_MIN minutes); 0 by day (it's out)
 */
export function glowWarmth(minute: number): number {
  if (minute >= LIGHT_FROM) {
    const s = Math.min(1, (minute - LIGHT_FROM) / (DARK_FROM - LIGHT_FROM))
    return s * s * (3 - 2 * s)
  }
  if (minute >= OUT_AT) return 0
  const gutter = OUT_AT - GUTTER_MIN
  return minute < gutter ? 1 : 1 + (minute - gutter) / GUTTER_MIN
}

/** the night kept (localStorage's text), or null if there's none or it's not a whole number */
export function readLitFor(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null
  const n = Number(raw)
  return Number.isInteger(n) ? n : null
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
export type LightBeat = 'stoop' | 'reach' | 'open' | 'box' | 'strike' | 'carry' | 'catch' | 'shake' | 'close' | 'rise'
/** (game seconds) each beat's length */
export const LIGHT_BEATS: readonly (readonly [LightBeat, number])[] = [
  ['stoop', 0.8], ['reach', 0.5], ['open', 0.8], ['box', 0.7], ['strike', 0.5], ['carry', 0.8], ['catch', 1.3], ['shake', 0.9], ['close', 0.8],
  ['rise', 0.8],
]
/** all of them */
export const LIGHT_S = LIGHT_BEATS.reduce((s, [, d]) => s + d, 0)

/** the beat he's at `t` seconds after he's stood before it, and how far through it (0 to 1); null once he's done */
export function lightBeat(t: number): { beat: LightBeat; k: number } | null {
  let at = 0
  for (const [beat, d] of LIGHT_BEATS) {
    if (t < at + d) return { beat, k: Math.max(0, (t - at) / d) }
    at += d
  }
  return null
}

const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const order = (b: LightBeat) => LIGHT_BEATS.findIndex(([n]) => n === b)
/** where `t` is against a beat: -1 before it, 0 in it, 1 after it; and how far through it */
function against(t: number, b: LightBeat) {
  const now = lightBeat(t)
  if (!now) return { side: 1, k: 1 }
  const i = order(now.beat), j = order(b)
  return { side: i < j ? -1 : i > j ? 1 : 0, k: now.k }
}

/** how far open its little door is (0 shut, 1 open): swung open, open while he's at the candle, swung shut */
export function doorOpenAt(t: number): number {
  const o = against(t, 'open'), c = against(t, 'close')
  if (o.side < 0) return 0
  if (o.side === 0) return ease(o.k)
  if (c.side < 0) return 1
  if (c.side === 0) return 1 - ease(c.k)
  return 0
}

/** the match's flame (0 none, 1 burning, more as it flares): struck most of the way along the box it catches, flares and settles; burning as
 * it's carried in and held to the wick; shaken out */
export function matchAt(t: number): number {
  const s = against(t, 'strike'), sh = against(t, 'shake')
  if (s.side < 0) return 0
  if (s.side === 0) return s.k < 0.6 ? 0 : s.k < 0.75 ? 1.4 * ((s.k - 0.6) / 0.15) : 1.4 - 0.25 * ((s.k - 0.75) / 0.25)
  const c = against(t, 'carry')
  if (c.side === 0) return 1.15 - 0.15 * ease(c.k)
  if (sh.side < 0) return 1
  if (sh.side === 0) return sh.k < 0.35 ? 1 : sh.k < 0.55 ? 1 - (sh.k - 0.35) / 0.2 : 0
  return 0
}

/** the candle's flame as it catches (0 none, 1 grown): the wick catching a moment after the match is at it, the flame growing to its height */
export function caughtAt(t: number): number {
  const c = against(t, 'catch')
  if (c.side < 0) return 0
  if (c.side > 0) return 1
  if (c.k < 0.3) return 0
  const x = (c.k - 0.3) / 0.7
  return 1 - (1 - x) * (1 - x)
}

/** whether the match is in his hand (taken out of the box, till put away after it's shaken out) */
export function matchHeld(t: number): boolean {
  const b = against(t, 'box'), sh = against(t, 'shake')
  return (b.side > 0 || (b.side === 0 && b.k >= 0.4)) && (sh.side < 0 || (sh.side === 0 && sh.k < 0.85))
}

/** whether the matchbox is in his other hand (out of his sleeve, till put back as he carries the match in) */
export function boxHeld(t: number): boolean {
  const b = against(t, 'box'), c = against(t, 'carry')
  return (b.side > 0 || (b.side === 0 && b.k >= 0.15)) && (c.side < 0 || (c.side === 0 && c.k < 0.5))
}
