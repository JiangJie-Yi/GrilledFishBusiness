/**
 * The player's own bowl of miso soup (item 1882, the owner's 「我要能互動裝湯」): a ladle of it out of the pot, two to a bowl as the staff's have it
 * (game/kitchen/sides' SOUP_BEATS), the bowl carried to whoever at the bar's asked for one, as a server's is; nobody asking, it stands on the counter
 * and goes cold, and cold it's no good to anyone: poured away. The pot's the one the staff ladle from: what's taken here's gone there. Pure rules;
 * guestbar/soupHand draws it and moves it by the pointer.
 */
import { emptyPot, SOUP_LOW, soupReady, type SoupPot } from './soup'

/** how much of a bowl a ladle holds, and so how much of a bowl's worth is out of the pot with it */
export const LADLE = 0.5
/** how long a bowl keeps hot enough to give someone, on the counter (game minutes) */
export const WARM_MIN = 40

/** the pot and how many bowls are left in it */
export type Pot = { pot: SoupPot; left: number }
/** a ladle dipped: full if there's any hot, that much the less in the pot; the last of it, the pot's empty, to be made again */
export function dipLadle({ pot, left }: Pot): Pot & { got: number } {
  if (!soupReady(pot, left)) return { pot, left, got: 0 }
  const got = Math.min(LADLE, left), now = left - got
  return now > 1e-6 ? { pot, left: now, got } : { pot: emptyPot(), left: 0, got }
}
/** what's in a ladle (or a bowl still hot) back in the pot: the same soup; the pot emptied by it meanwhile, it's what's in it again; one being made anew
 * takes it in (it's counted afresh once it's hot) */
export function pourBack({ pot, left }: Pot, much: number): Pot {
  if (much <= 0 || pot.state === 'heating') return { pot, left }
  return { pot: pot.state === 'empty' ? { state: 'hot', left: 0 } : pot, left: left + much }
}

/** a bowl on the counter: how full (0..1), and when the last ladle went in it (game minutes) */
export type SelfBowl = { fill: number; at: number }
export const freshBowl = (): SelfBowl => ({ fill: 0, at: 0 })
export type BowlState = 'empty' | 'part' | 'hot' | 'cold'
/** how it is `now`: empty, not full yet, full and hot, or gone cold (whatever's in it) */
export const bowlState = (b: Readonly<SelfBowl>, now: number): BowlState =>
  b.fill <= 1e-6 ? 'empty' : now - b.at >= WARM_MIN ? 'cold' : b.fill >= 1 - 1e-6 ? 'hot' : 'part'
/** how hot it still is (1 just ladled .. 0 cold): how much it steams */
export const bowlHeat = (b: Readonly<SelfBowl>, now: number) => (b.fill <= 1e-6 ? 0 : Math.max(0, 1 - (now - b.at) / WARM_MIN))
/** room in it for a ladle: not full, and what's in it not cold */
export const takesMore = (b: Readonly<SelfBowl>, now: number) => { const s = bowlState(b, now); return s === 'empty' || s === 'part' }
/** `much` (of a bowl) poured in from the ladle; what doesn't go in stays in the ladle (`over`) */
export function pourInto(b: Readonly<SelfBowl>, much: number, now: number): { bowl: SelfBowl; over: number } {
  if (!takesMore(b, now) || much <= 0) return { bowl: { ...b }, over: Math.max(0, much) }
  const fill = Math.min(1, b.fill + much)
  return { bowl: { fill: fill > 1 - 1e-6 ? 1 : fill, at: now }, over: b.fill + much - fill }
}

/** whether it can be given to someone at the bar (`wants`: they've asked for the soup and no one's bringing theirs already): the staff's rule, one bowl to
 * one who's ordered it, hot and full; else why not */
export function giveTo(b: Readonly<SelfBowl>, now: number, wants: boolean): 'give' | 'empty' | 'part' | 'cold' | 'unasked' {
  const s = bowlState(b, now)
  if (s !== 'hot') return s
  return wants ? 'give' : 'unasked'
}
/** whether the pot's just run low by what was taken (`was` bowls in it before, `left` now): said once, as it crosses */
export const ranLow = (was: number, left: number) => was > SOUP_LOW && left <= SOUP_LOW
/** as it's said: whole bowls, a ladle's worth counted as one more */
export const bowlsSaid = (left: number) => Math.max(0, Math.ceil(left - 1e-6))

/** (item 2045) the pot's lid as it leans once it's lifted off: its middle, the way straight up out of its face (unit), how wide from its middle */
export type LidAt = { x: number; y: number; z: number; nx: number; ny: number; nz: number; r: number }
/** how far round the ladle's cup, and over the lid, is to be clear of it (the bar's metres) */
const LID_CLEAR = 0.05, LID_OVER = 0.06
/** how far up that lid's slope (x, z) is, from its middle; and how far up its crest is (along the level) */
const upLid = (l: LidAt, x: number, z: number) => { const h = Math.hypot(l.nx, l.nz) || 1; return -((x - l.x) * l.nx + (z - l.z) * l.nz) / h }
/** how high the ladle's cup must be to go over the lid's crest */
export const lidCrest = (l: LidAt) => l.y + l.r * Math.hypot(l.nx, l.nz) + LID_OVER
/** how high it must be at (x, z) to be over the lid there; -Infinity where that isn't in its way. Its handle runs to the front (`fx`, `fz`, unit): only before the lid is it past it */
export function overLid(l: LidAt, x: number, z: number, fx: number, fz: number) {
  const up = upLid(l, x, z), half = l.r * l.ny
  if (up < -half - LID_CLEAR || up > half + LID_CLEAR || (x - l.x) * fx + (z - l.z) * fz > l.r + LID_CLEAR) return -Infinity
  return l.y + (Math.min(half, up + LID_CLEAR) * Math.hypot(l.nx, l.nz)) / l.ny + LID_OVER
}
/** whether the lid's crest is between the two */
export const lidBetween = (l: LidAt, ax: number, az: number, bx: number, bz: number) => (upLid(l, ax, az) > l.r * l.ny) !== (upLid(l, bx, bz) > l.r * l.ny)
