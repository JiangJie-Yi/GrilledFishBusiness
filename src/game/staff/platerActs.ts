// How the third cook goes about his jobs off the fire, and when what's in his hands moves with them (item 1829, the owner's 「優化現有的角色動作。目前的動作太過
// 拘束、死板，尤其是正在燒烤的時候」): he stood stock-still over his pots and his board; the plates came into his hands of themselves and flew off them onto the stack; his
// hand hopped off the handle of a pan that never moved; the fryer's basket went down once he'd gone and was up again before he was back. His jobs, how long each takes
// and where he stands for it are the shop's (GuestBar3D); where his hands are at them guestbar/platerActing's; how his body goes crewMotions'. Pure numbers, nothing
// made a frame.
import type { Cookware } from '@/data/kitchenDishes'
import { POUR_S, POUR_TOTAL } from '@/game/kitchen/sakePour'
import { SHAPE_EACH } from '@/game/kitchen/rice'
import { CASE_S } from './counterRound'
import { RICE_BEATS, SOUP_BEATS, type Beats } from '@/game/kitchen/sides'
import { BASKET_FINISH_S, FINISH_S, LOAD_S } from '@/game/kitchen/station'
import { trackAt, type Track } from './acting'
import { beatAt } from './binRound'
import type { Said } from './crewActs'
import type { CrewMotionId } from './crewMotions'
import type { PrepNow } from './prepWork'
import { MEASURES, SCOOPS } from './riceBowl'
import { BUNCH } from './skewerBunch'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }

/** how long before he's at the end of a way he's turning to what he's come for (his own seconds: he stood there side on, and turned to it, his hands out at it through
 * himself meanwhile) */
export const TURN_EARLY = 0.28

/** how far he stays bent over what he's at (radians: eased into and out of, platerActing's platerLeans): well down to the low rack's plates, bending to them as he comes up to
 * it, `near` s to go; at the fryer hardly at all, its basket's handle right before him */
const BENDS: Record<string, number> = { cookStation: 0.12, prepCut: 0.05, scoopRaw: 0.2, put: 0.12, dishPut: 0.12, left: 0.14, shape: 0.12, caseUp: 0.12, caseShut: 0.12, stir: 0.14, grate: 0.16, pourSake: 0.06, pulpPack: 0.06 }
export function platerBends(phase: string, near: number, src: 'low' | 'rack' | undefined, fryer: boolean): number {
  if (phase === 'putLow' || (phase === 'take' && src === 'low') || (near < TURN_EARLY && (phase === 'toLow' || (phase === 'toRack' && src === 'low')))) return 0.3
  return phase === 'cookStation' && fryer ? 0.04 : BENDS[phase] ?? 0
}
/** and where he's bent, of his height (StaffFigure's `leanAt`: at the waist, but for the plates set down on their stack: the low rack's right behind him there, and what's
 * under where he bends goes back into it) */
export const platerBendsAt = (phase: string) => (phase === 'put' ? 0.15 : 0.55)

// ---- the plates, off a rack and onto a stack (his own seconds from when he's stood there; under 0, on his way still: his half a second at them's the shop's)

/** his hands out to them from `lead` before he's there, round them at `hold`, up in his arms by `up`; onto the stack from `early` before he's there, down on it at
 * `down`, his hands off it after */
export const PLATES = { lead: 0.2, hold: 0.2, up: 0.5, early: 0.15, down: 0.28 } as const
/** how far they've come with him, off the rack into his arms */
export const upWith = (t: number) => clamp01((t - PLATES.hold) / (PLATES.up - PLATES.hold))
/** and out of his arms down onto the stack */
export const downWith = (t: number) => clamp01((t + PLATES.early) / (PLATES.early + PLATES.down))
/** plates off a shelf with another over it, `k` of the way from where they lie (0) to his arms (1), or back onto it: how far out they are from under that one's edge (1: clear
 * of it), how far up, how far on from there to his arms (0..1 each). Straight from the one to the other, they came up through it */
export type Round = { out: number; up: number; on: number }
export function roundShelf(k: number, r: Round): Round {
  r.out = soft(k / 0.4)
  r.up = soft((k - 0.28) / 0.6)
  r.on = soft((k - 0.6) / 0.4)
  return r
}

// ---- whose hand's at what by the stove and the fryer

/** what one of his hands is at there: on the counter's edge before him, on the handle (the pan's, the pot's, the basket's), on the frying pan's as it's drawn off the
 * burner out of the way of another, at the crock of long chopsticks behind the stove, over the pan with them, on the burner's knob, under the finished dish */
export type HandAt = 'edge' | 'grip' | 'aside' | 'crock' | 'sticks' | 'knob' | 'dish'
type Turn = readonly [from: number, at: HandAt]
/** ... each from when on: s into it, and s before its end */
type Hand = { start: readonly Turn[]; end: readonly Turn[] }
/** the pans, the pot and the basket: his left hand's the pan's, his right the chopsticks' and then the plate's (the square pan's got down off its hook, on his right, with
 * that one); at the fryer his right the basket's (item 1971: off it while it hangs on its bar to drip, and back to it to turn it out) */
export type Ware = Exclude<Cookware, 'board'>
export const HANDS: Record<Ware, { right: Hand; left: Hand }> = {
  fry: { left: { start: [[0, 'grip']], end: [[-0.3, 'dish']] }, right: { start: [[0, 'crock'], [0.45, 'sticks']], end: [[-1.55, 'crock'], [-1.1, 'dish']] } },
  square: { left: { start: [[0, 'aside'], [0.75, 'grip']], end: [[-0.32, 'dish']] }, right: { start: [[0, 'grip'], [0.8, 'crock'], [1.25, 'sticks']], end: [[-2.2, 'crock'], [-1.75, 'dish']] } },
  pot: { left: { start: [[0, 'grip'], [0.95, 'edge']], end: [[-FINISH_S, 'grip'], [-0.16, 'dish']] }, right: { start: [[0, 'aside'], [0.6, 'knob'], [1.15, 'edge']], end: [[-1.24, 'dish']] } },
  basket: { left: { start: [[0, 'edge']], end: [[-0.42, 'dish']] }, right: { start: [[0, 'grip'], [1.22, 'edge']], end: [[-BASKET_FINISH_S, 'grip'], [1.02 - BASKET_FINISH_S, 'edge'], [1.62 - BASKET_FINISH_S, 'grip'], [-0.32, 'dish']] } },
}
/** how long a hand takes from one of them to the next (s) */
export const SHIFT_S = 0.26
/** where a hand is between two of them */
export type Shift = { was: HandAt; at: HandAt; k: number }
export const newShift = (): Shift => ({ was: 'edge', at: 'edge', k: 1 })
/** his hand `t` s into `of` (and on past its end, off with the dish), into `s` */
export function handAt(h: Hand, t: number, of: number, s: Shift): Shift {
  let from = -Infinity
  s.was = s.at = 'edge'
  for (let i = 0; i < h.start.length + h.end.length; i++) {
    const e = i >= h.start.length, turn = e ? h.end[i - h.start.length] : h.start[i], when = e ? of + turn[0] : turn[0]
    if (t < when) break
    if (turn[1] !== s.at) { s.was = from === -Infinity && when <= 0 ? turn[1] : s.at; s.at = turn[1]; from = when }
  }
  s.k = s.was === s.at ? 1 : clamp01((t - from) / SHIFT_S)
  return s
}

// ---- a pan over the flame

/** how a pan's held just now, by its handle: drawn along it toward him, up (m); its far lip tipped up, and over to his right (radians); what's in it up off its floor
 * (m), and turned over (radians); set on the burner from where it waited (0..1: the square pan off its hook, the little pot from beside the stove, the frying pan from
 * before it); whether what he's making is in it */
export type PanAt = { slide: number; up: number; tip: number; roll: number; fly: number; over: number; on: number; full: boolean }
export const newPan = (): PanAt => ({ slide: 0, up: 0, tip: 0, roll: 0, fly: 0, over: 0, on: 1, full: true })
/** a round of the `toss` motion (s) */
export const TOSS_S = 2.73
/** when he's at it: from so long in to so long before its end (s); how long before its end it's turned out onto the plate */
export const AT_PAN: Record<'fry' | 'square' | 'pot', { from: number; back: number; out: number }> = {
  fry: { from: 0.75, back: 1.7, out: 0.76 }, square: { from: 1.55, back: 2.25, out: 1.25 }, pot: { from: 0.95, back: 1.1, out: 0.8 },
}
/** from when what he's making is in it, and the flame's up under it (s in) */
export const IN_PAN: Record<'fry' | 'square' | 'pot', number> = { fry: 0.62, square: 1.1, pot: 0.8 }, LIT: Record<'fry' | 'square' | 'pot', number> = { fry: 0.3, square: 0.7, pot: 0.95 }
/** what the pan does over a round of the motion (its throw at 0.25): pushed away and down, snatched back and up, met as it lands; then shaken over the flame */
const TOSSED: Record<'slide' | 'up' | 'tip' | 'fly', Track> = {
  slide: [{ t: 0.04, v: 0 }, { t: 0.15, v: -0.045 }, { t: 0.24, v: 0.035, e: 'hit' }, { t: 0.34, v: 0 }, { t: 0.47, v: 0 }, { t: 0.52, v: -0.014 }, { t: 0.62, v: 0.014 }, { t: 0.72, v: -0.014 }, { t: 0.82, v: 0.014 }, { t: 0.92, v: -0.008 }],
  up: [{ t: 0.04, v: 0 }, { t: 0.15, v: 0.006 }, { t: 0.24, v: 0.07, e: 'hit' }, { t: 0.335, v: 0.012 }, { t: 0.42, v: 0 }, { t: 0.94, v: 0 }],
  tip: [{ t: 0.04, v: 0 }, { t: 0.15, v: -0.12 }, { t: 0.235, v: 0.38, e: 'hit' }, { t: 0.33, v: 0.02 }, { t: 0.42, v: 0 }, { t: 0.94, v: 0 }],
  fly: [{ t: 0.225, v: 0 }, { t: 0.285, v: 0.17, e: 'snap' }, { t: 0.342, v: 0, e: 'hit' }, { t: 0.94, v: 0 }],
}
/** a rolled omelette's: never thrown, its far end held up as it's rolled down toward him, let down for the roll to be pushed back up it */
const ROLLED: Record<'slide' | 'up' | 'tip', Track> = {
  slide: [{ t: 0.06, v: 0 }, { t: 0.3, v: -0.012 }, { t: 0.6, v: 0 }, { t: 0.95, v: 0 }],
  up: [{ t: 0.06, v: 0 }, { t: 0.2, v: 0.024 }, { t: 0.48, v: 0.02 }, { t: 0.6, v: 0 }, { t: 0.95, v: 0 }],
  tip: [{ t: 0.06, v: 0 }, { t: 0.2, v: 0.2 }, { t: 0.48, v: 0.24 }, { t: 0.62, v: 0 }, { t: 0.95, v: 0 }],
}
/** one toss in three's a real one, what's in the pan turned right over in it; the others hops */
const real = (n: number) => ((n % 3) + 3) % 3 === 1
/** how big the toss he's in is (`r` the rounds of it by now), from the last one's to this one's over the first of it */
export function tossSize(r: number) {
  const n = Math.floor(r), was = real(n - 1) ? 1 : 0.5
  return was + ((real(n) ? 1 : 0.5) - was) * soft((r - n) / 0.05)
}
/** the rounds of it by `t` s at the pan */
export const tossesBy = (ware: 'fry' | 'square', t: number) => Math.max(0, t - AT_PAN[ware].from) / TOSS_S
/** the pan's waiting place left for the burner (s), and gone back to (s before its end: the square one to its hook, the pot beside the stove) */
const FETCHED = [0.3, 0.75] as const, PUT_BACK = { square: [0.9, 0.4], pot: [0.62, 0.18] } as const
/** the frying pan's off the burner by here, stood before the stove, for another to go on; and back on it by here, wanted again (s in: item 1829, it was gone from
 * the burner the moment another dish was begun, and there again as that was done) */
const CLEARED = [0.3, 0.56] as const, RETURNED = [0.3, 0.6] as const
/** the frying pan `t` s into a dish made in `ware`, 1 on the burner, 0 before the stove; `aside`: whether it stood there as the dish was begun */
export const fryPanOn = (ware: 'fry' | 'square' | 'pot', t: number, aside: boolean) =>
  ware === 'fry' ? (aside ? soft((t - RETURNED[0]) / (RETURNED[1] - RETURNED[0])) : 1) : aside ? 0 : 1 - soft((t - CLEARED[0]) / (CLEARED[1] - CLEARED[0]))
/** a pan's lifted so high on its way on or off the burner (m) */
const SHIFTED_UP = 0.05
/** the frying pan so far on the burner (0..1) as he draws it off by its handle for another, or as it stands by, into `p` */
export function panAside(on: number, p: PanAt): PanAt {
  p.slide = p.tip = p.roll = p.fly = p.over = 0
  p.up = SHIFTED_UP * Math.sin(Math.PI * on); p.on = on; p.full = false
  return p
}
/** the pan as it's held `t` s into `of` with what he's making in it, into `p` (`aside`: the frying pan stood before the stove as he began) */
export function panAt(ware: 'fry' | 'square' | 'pot', t: number, of: number, p: PanAt, aside = false): PanAt {
  const W = AT_PAN[ware], e = t - of
  p.slide = p.up = p.tip = p.roll = p.fly = p.over = 0
  p.full = t >= IN_PAN[ware] && e < -W.out
  p.on = ware === 'fry' ? fryPanOn(ware, t, aside)
    : soft((t - FETCHED[0]) / (FETCHED[1] - FETCHED[0])) * (1 - soft((e + PUT_BACK[ware][0]) / (PUT_BACK[ware][0] - PUT_BACK[ware][1])))
  if (ware === 'pot') {
    // (the beaten egg swirled in: the pot swung round by its handle, twice, as it comes off the flame)
    const s = e + FINISH_S, round = soft((s - 0.26) / 0.1) * (1 - soft((s - 0.5) / 0.1))
    p.slide = 0.012 * Math.sin((2 * Math.PI * (s - 0.26)) / 0.17) * round
  } else {
    const r = tossesBy(ware, t), u = r - Math.floor(r), at = soft((t - W.from) / 0.3) * (1 - soft((e + W.back + 0.3) / 0.3))
    if (ware === 'square') { p.slide = trackAt(ROLLED.slide, u, true) * at; p.up = trackAt(ROLLED.up, u, true) * at; p.tip = trackAt(ROLLED.tip, u, true) * at }
    else {
      const z = tossSize(r) * at
      p.slide = trackAt(TOSSED.slide, u, true) * z; p.up = trackAt(TOSSED.up, u, true) * z; p.tip = trackAt(TOSSED.tip, u, true) * z; p.fly = trackAt(TOSSED.fly, u, true) * z * z
      p.over = real(Math.floor(r)) && at > 0.99 ? 2 * Math.PI * soft((u - 0.23) / 0.108) : 0
    }
  }
  // (turned out: up off the flame, over to his right over the plate in that hand, high enough over the counter for the hand under it, and back)
  const o = soft((e + W.out + 0.44) / 0.4) * (1 - soft((e + W.out - 0.08) / 0.38))
  p.up += 0.3 * o + SHIFTED_UP * Math.sin(Math.PI * p.on); p.roll = 1.05 * o; p.slide += 0.03 * o
  return p
}
/** how full of soup the little pot is (0..1): filled over the flame, poured out into the bowls at the end */
export const potFill = (t: number, of: number) => soft((t - IN_PAN.pot) / 0.5) * (1 - soft((t - of + AT_PAN.pot.out + 0.3) / 0.3))
/** how much of the egg's in the pan and spread over it (0..1); of the rolled omelette rolled up */
export const eggSpread = (t: number) => soft((t - IN_PAN.fry) / 2.2)
export const rolledUp = (t: number, of: number) => clamp01((t - IN_PAN.square) / Math.max(1, of * 0.85))
/** a pan the size of the square one's floor, half a roll as it's begun and rolled up: how far the roll can go along it */
const FLOOR_HALF = 0.084, ROLL_HALF = 0.08
/** ... and where the roll is along the pan (m, toward him), rolled down it and pushed back up it by the chopsticks as far as there's room left for it */
export function rollAlong(t: number, of: number) {
  const r = tossesBy('square', t), room = Math.max(0, FLOOR_HALF - ROLL_HALF * (0.55 + 0.45 * rolledUp(t, of)))
  return Math.min(room, Math.max(-room, trackAt(ROLLING.z, r - Math.floor(r), true)))
}
/** how many times what's thrown up in the frying pan's landed in it by `t` s (the motion's landing: TOSSED's) */
export const landedBy = (t: number) => Math.max(0, Math.floor(tossesBy('fry', t) + 1 - 0.342))

/** where the tips of the long chopsticks in his right hand are over a pan's floor (m: across it to his right, toward him from its middle, up off it) */
export type SticksAt = { x: number; z: number; y: number }
export const newSticks = (): SticksAt => ({ x: 0, z: 0, y: 0 })
/** a rolled omelette's: from its far end down toward him with it, lifted, and pushed back up the pan (a round of the motion) */
const ROLLING: Record<'z' | 'y', Track> = {
  z: [{ t: 0.08, v: -0.055 }, { t: 0.18, v: -0.055 }, { t: 0.48, v: 0.045 }, { t: 0.64, v: 0.05 }, { t: 0.86, v: -0.05 }],
  y: [{ t: 0.08, v: 0.03 }, { t: 0.18, v: 0.006 }, { t: 0.48, v: 0.008 }, { t: 0.56, v: 0.05 }, { t: 0.66, v: 0.012 }, { t: 0.86, v: 0.012 }, { t: 0.95, v: 0.05 }],
}
/** how much of them's to be seen (0..1): out of the crock in his hand, back in it at the end */
export function sticksSeen(ware: 'fry' | 'square', t: number, of: number) {
  const h = HANDS[ware].right
  return soft((t - h.start[h.start.length - 1][0] + 0.17) / 0.16) * (1 - soft((t - of - h.end[0][0] - SHIFT_S) / 0.16))
}
export function sticksAt(ware: 'fry' | 'square', t: number, s: SticksAt): SticksAt {
  const r = tossesBy(ware, t), u = r - Math.floor(r)
  if (ware === 'square') { s.x = 0.012; s.z = trackAt(ROLLING.z, u, true); s.y = trackAt(ROLLING.y, u, true); return s }
  // (stirred round in it as it's shaken; up and clear of it over by his right as it's thrown)
  const at = soft((u - 0.38) / 0.09) * (1 - soft((u - 0.95) / 0.07)), a = (2 * Math.PI * 3 * (u - 0.42)) / 0.55
  s.x = 0.1 * (1 - at) + 0.036 * Math.sin(a) * at; s.z = 0.02 * (1 - at) - 0.036 * Math.cos(a) * at; s.y = 0.13 * (1 - at) + 0.008 * at
  return s
}

// ---- the fryer's basket

/** the basket just now: how far it's let down into the oil (0..1), up over where it hangs (m), out over the rack beside it and tipped (0..1); how far what was in it is out of it
 * and down on the rack (0..1); drawn forward off its hooks (0..1: they're over the bar behind it) and shaken across (m) (item 1971); which of the two it is, the left (-1) or the
 * right, the rack's side */
export type BasketAt = { down: number; up: number; over: number; out: number; off: number; jog: number; side: -1 | 1 }
export const newBasket = (side: -1 | 1 = 1): BasketAt => ({ down: 0, up: 0, over: 0, out: 0, off: 0, jog: 0, side })
/** what's on the rack taken up off it on its plates, so long before the dish's end (s) */
const RACK_OUT = 0.26
/**
 * (item 1971) how it goes in, by s into it: up off its hooks and forward clear of the bar, down into the oil, shaken once across so nothing sticks to it; and how it comes out, by s from
 * when he's back to it (BASKET_FINISH_S from its end): up out of the oil, shaken twice over it, hung back on the bar to drip while he lets go of it, off again, over the rack beside
 * it, tipped out, and hung up. Off for the rack it's lifted no more than it has to be on the rack's side; the other over the one beside it, and its handle
 */
const HOOKED_UP = 0.018, LIFTED = 0.055
const LOADED: Record<'up' | 'off' | 'down', Track> = {
  up: [{ t: 0.4, v: 0 }, { t: 0.48, v: HOOKED_UP }, { t: 0.56, v: HOOKED_UP }, { t: 0.64, v: 0 }],
  off: [{ t: 0.46, v: 0 }, { t: 0.56, v: 1 }], down: [{ t: 0.56, v: 0 }, { t: 0.92, v: 1 }],
}
const risen = (high: number): Track => [{ t: 0.3, v: 0 }, { t: 0.52, v: LIFTED }, { t: 0.82, v: LIFTED }, { t: 0.92, v: HOOKED_UP }, { t: 0.99, v: 0 }, { t: 1.89, v: 0 }, { t: 1.95, v: HOOKED_UP }, { t: 2.06, v: high }, { t: 2.4, v: high },
  { t: 2.5, v: HOOKED_UP }, { t: 2.56, v: 0 }]
const DRAINED: Record<'down' | 'off' | 'over' | 'near' | 'far', Track> = {
  down: [{ t: 0.27, v: 1 }, { t: 0.51, v: 0 }], near: risen(0.03), far: risen(0.135),
  off: [{ t: 0.86, v: 1 }, { t: 0.94, v: 0 }, { t: 1.94, v: 0 }, { t: 2.02, v: 1 }, { t: 2.42, v: 1 }, { t: 2.5, v: 0 }],
  over: [{ t: 2.04, v: 0 }, { t: 2.26, v: 1 }, { t: 2.29, v: 1 }, { t: 2.44, v: 0 }],
}
/** shaken across as it's gone in: from when till when (s), and once how long; and up and down over the oil as it's come out of it, as the `drain` motion has it */
const JOG = { from: 0.94, to: 1.2, round: 0.13 }, SHOOK = { from: 0.54, to: 0.8 }
/** `t` s into a dish's `of` at the fryer: let down by his hand while he's at it first (LOAD_S), left bubbling, and seen to as he's back to it */
export function basketAt(t: number, of: number, b: BasketAt): BasketAt {
  const e = t - (of - BASKET_FINISH_S)
  b.jog = t > JOG.from && t < JOG.to ? 0.007 * Math.sin((2 * Math.PI * (t - JOG.from)) / JOG.round) : 0
  if (e <= 0) { b.down = trackAt(LOADED.down, t); b.up = trackAt(LOADED.up, t); b.off = trackAt(LOADED.off, t); b.over = b.out = 0; return b }
  b.down = trackAt(DRAINED.down, e)
  b.up = trackAt(b.side < 0 ? DRAINED.far : DRAINED.near, e) - (e > SHOOK.from && e < SHOOK.to ? 0.022 * Math.abs(Math.sin((2 * Math.PI * (e - SHOOK.from)) / (SHOOK.to - SHOOK.from))) : 0)
  b.off = trackAt(DRAINED.off, e)
  b.over = trackAt(DRAINED.over, e)
  b.out = clamp01((e - 2.2) / 0.14)
  return b
}
/** ... and how far on he is in the `drain` motion then (0..1): up with it and shaken, stood watching it drip, and over to the rack with it */
const drainAt = (e: number) => (e < 0.82 ? e / FINISH_S : e < 2 ? 0.547 : clamp01(0.547 + (e - 2) * 0.5033))

// ---- the dish he's made, from where it's done into his arms, and down on the serving counter

/** how long before its end a dish's out of what it was made in (s), and how long it takes into his arms from there */
export const DISH_OUT: Record<Cookware, number> = { fry: AT_PAN.fry.out, square: AT_PAN.square.out, pot: AT_PAN.pot.out, basket: RACK_OUT, board: 0.45 }
const DISH_UP: Record<Cookware, number> = { fry: 0.6, square: 0.6, pot: 0.6, basket: RACK_OUT, board: 0.45 }
/** how far it's come (0 where it was made .. 1 in his arms); under 0, not out yet */
export const dishUp = (ware: Cookware, t: number, of: number) => {
  const e = t - of + DISH_OUT[ware]
  return e < 0 ? -1 : soft(e / DISH_UP[ware])
}
/** two of the pot's: the second on his right forearm by the first till his left's back from the pot for it (0..1, `t` s past the dish's end) */
export const dishApart = (ware: Cookware, t: number) => (ware === 'pot' ? soft((t - 0.1) / 0.26) : 1)
/** how long one's on its way down onto the serving counter (s), and how long after the one in his other hand the second goes (over at the same moment, their rims
 * went through each other): both down by the time the shop has them there (BOWL_PUT_S) */
export const DISH_DOWN_S = 0.34, DISH_NEXT_S = 0.14

/** what he makes at the board (a roll of nori and rice, beans, pickles, tofu) is put together there by both hands, a push in and off again at a time (a round of the
 * `gather` motion: closed on it half way through), from here on (s) */
const BOARD_FROM = 0.45, BOARD_ROUND_S = 0.62
/** the rounds of it by `t` s there */
export const boardRound = (t: number) => (t - BOARD_FROM) / BOARD_ROUND_S
/** a portion of it done, on its plate in his hand, `t` s in: as his hands are closed on it, the first past the middle of its time `of`, his right going on with it
 * there or with a second, that one well before they're taken up */
export const boardOut = (nth: number, of: number) =>
  BOARD_FROM + BOARD_ROUND_S * (0.5 + (nth ? Math.floor((of - 1.2 - BOARD_FROM) / BOARD_ROUND_S - 0.5) : Math.ceil((0.55 * of - BOARD_FROM) / BOARD_ROUND_S - 0.5)))

// ---- his body at each

/** how he is at it: the shop's phase of it, how long he's been (s of his), a dish's whole time at its station, how long yet till he's there if he's walking to it (s),
 * what it's made in, which way he faces (radians); at the board before the fryer, what he's at there (prepWork) */
export type PlaterNow = { phase: string; t: number; of: number; near: number; ware: Cookware | null; yaw: number; prep?: Pick<PrepNow, 'act' | 't' | 'amp'> | null }
type Beat = readonly [from: number, to: number, id: CrewMotionId, amp: number]
const beatsOf = (b: Beats, as: Record<string, readonly [CrewMotionId, number]>): readonly Beat[] => {
  let at = 0
  return b.map(([name, s]) => { const from = at; at += s; return [from, at, as[name][0], as[name][1]] as const })
}
const RICE = beatsOf(RICE_BEATS, { lid: ['take', 0.6], bowl: ['take', 0.5], paddle: ['take', 0.4], scoop: ['scoop', 0.8], pat: ['press', 0.5], paddleBack: ['plate', 0.35], lidOn: ['plate', 0.5] })
const SOUP = beatsOf(SOUP_BEATS, { bowl: ['take', 0.5], ladle: ['take', 0.4], dip: ['scoop', 0.7], pour: ['pour', 0.6], ladleBack: ['plate', 0.35] })
/** (the tokkuri set out, the bottle taken up, tipped and set back, a cup put down beside it) */
const SAKE: readonly Beat[] = [[0, POUR_S.jug, 'plate', 0.6], [POUR_S.jug, POUR_TOTAL - POUR_S.cup, 'pour', 0.9], [POUR_TOTAL - POUR_S.cup, POUR_TOTAL, 'plate', 0.5]]
/** (a takeaway's clamshell set down open and the dish laid in, its lid swung over, its tab pressed in (kitchen/PulpBoxes' beats)) */
const PULP: readonly Beat[] = [[0, 1.1, 'plate', 0.7], [1.1, 1.62, 'take', 0.4], [1.62, 2.06, 'press', 0.8]]
/** (a rice ball, of the time it takes: his hand in the water, the motion's three presses as riceBall has them, the nori clapped on, down in the case) */
const BALL: readonly Beat[] = [[0, 0.18, 'take', 0.5], [0.258, 0.573, 'shape', 1], [0.64, 0.77, 'press', 0.6], [0.77, 1, 'plate', 0.6]]

const say = (o: Said, id: CrewMotionId, t: number, amp = 1): Said => { o.id = id; o.t = t; o.amp = amp; o.free = 0; o.freeL = 0; o.side = 1; return o }
const sayBeat = (o: Said, l: readonly Beat[], t: number): Said | null => {
  for (let i = 0; i < l.length; i++) { const b = l[i]; if (t < b[1]) return say(o, b[2], clamp01((t - b[0]) / (b[1] - b[0])), b[3]) }
  return null
}
/** something taken up, the `take` motion's: on it (its 0.49) `on` s after he's there, begun `lead` before he is */
const taking = (o: Said, t: number, on: number, lead: number, amp = 1) => (t < -lead ? null : say(o, 'take', Math.min(1, (0.49 * (t + lead)) / (on + lead)), amp))
/** and set down, the `plate` motion's (its 0.5) */
const putting = (o: Said, t: number, on: number, lead: number, amp = 1) => (t < -lead ? null : say(o, 'plate', Math.min(1, (0.5 * (t + lead)) / (on + lead)), amp))

/** which motion goes over him and how far on in it, into `out`; null for none of a job's own (on his way, back at his place, ringing up, scrubbing the skewers:
 * crewActs has those) */
export function platerSays(n: PlaterNow, out: Said): Said | null {
  const { phase, t, of } = n
  switch (phase) {
    case 'toRack': case 'toRackLow': return taking(out, -n.near, PLATES.hold, PLATES.lead)
    case 'take': case 'takeLow': return taking(out, t, PLATES.hold, PLATES.lead)
    case 'toPass': case 'toLow': return putting(out, -n.near, PLATES.down, PLATES.early)
    case 'put': case 'putLow': return putting(out, t, PLATES.down, PLATES.early)
    case 'toSkTray': return taking(out, -n.near, BUNCH.grip, BUNCH.lead, 0.8)
    case 'takeSk': return taking(out, t, BUNCH.grip, BUNCH.lead, 0.8)
    case 'toHolder': return putting(out, -n.near, BUNCH.down, BUNCH.lead, 0.8)
    case 'putSk': return putting(out, t, BUNCH.down, BUNCH.lead, 0.8)
    case 'bowlPut': case 'dishPut': return putting(out, t, 0.42, 0.1, 0.8)
    case 'liftSack': return say(out, 'heave', t / 0.9, 0.8)
    case 'fillCrate': return say(out, 'pour', t / 0.9, 0.9)
    case 'scoopWater': return say(out, 'scoop', t / 0.8)
    case 'sprinkle': return say(out, 'splash', t / 0.8)
    // (the bin's lid off, its measure, three of it out of the rice, and both put back: game/staff/riceBowl)
    case 'scoopRaw': { const b = beatAt(SCOOPS, t); return b.name === 'dips' ? say(out, 'scoop', (b.k * MEASURES) % 1, 0.7) : say(out, b.name === 'lid' ? 'heave' : b.name === 'hook' ? 'take' : 'plate', b.k, 0.5) }
    // (the rice swirled round in its bowl: a round of it as GuestBar3D turns the bowl)
    case 'wash': return say(out, 'wash', (t * 9) / (2 * Math.PI))
    case 'load': return say(out, 'pour', t / 0.8)
    case 'grate': return say(out, 'grate', t * 1.7)
    // (the ladle goes round in the pot by the shop's own axes: the motion's round has it away from him at 0)
    case 'stir': return say(out, 'stir', (5 * t - n.yaw) / (2 * Math.PI))
    case 'riceBowl': return sayBeat(out, RICE, t)
    case 'soupBowl': return sayBeat(out, SOUP, t)
    case 'pourSake': return sayBeat(out, SAKE, t)
    case 'pulpPack': return sayBeat(out, PULP, t)
    case 'shape': return sayBeat(out, BALL, t / SHAPE_EACH)
    // (item 1972: the glass lid of the case they go in, over onto its roof; down again)
    case 'caseUp': return say(out, 'take', t / CASE_S.up, 0.45)
    case 'caseShut': return say(out, 'plate', t / CASE_S.shut, 0.4)
    case 'cookStation': return atStation(n.ware, t, of, out)
    case 'prepCut': {
      if (!n.prep) return null
      say(out, n.prep.act, n.prep.t, n.prep.amp)
      // (the knife's own lift off the board between the strokes is the motion's)
      if (n.prep.act === 'chop') out.freeL = 1
      return out
    }
  }
  return null
}

/** (the pan got hold of, and the chopsticks out of their crock: both at once, or one after the other) */
const FETCH: Record<'fry' | 'square', readonly Beat[]> = { fry: [[0, AT_PAN.fry.from, 'take', 0.7]], square: [[0, 0.75, 'take', 0.7], [0.75, AT_PAN.square.from, 'take', 0.45]] }

function atStation(ware: Cookware | null, t: number, of: number, out: Said): Said | null {
  const e = t - of
  switch (ware) {
    case 'basket': return e < -BASKET_FINISH_S ? say(out, 'plate', clamp01(t / LOAD_S), 0.9) : say(out, 'drain', drainAt(e + BASKET_FINISH_S))
    // (over the bowl in his other hand with it as it's poured)
    case 'pot': return e < -FINISH_S ? say(out, 'plate', clamp01((0.5 * t) / FETCHED[1]), 0.8) : say(out, 'pour', clamp01(1 + e / FINISH_S), 0.8)
    case 'fry': case 'square': {
      const W = AT_PAN[ware]
      if (t < W.from) return sayBeat(out, FETCH[ware], t)
      // (its down, half way through the motion, as it's turned out)
      if (e > -W.back) return say(out, 'plate', clamp01(0.55 * (e + W.back) / (W.back - W.out)), 0.8)
      const r = tossesBy(ware, t)
      return say(out, 'toss', r, ware === 'square' ? 0.45 : tossSize(r))
    }
    // (reached out over it, put together a hand's push at a time, and up with it)
    case 'board': return t < BOARD_FROM ? say(out, 'take', (0.49 * t) / BOARD_FROM, 0.6) : e < -DISH_OUT.board ? say(out, 'gather', boardRound(t), 0.8) : say(out, 'take', 0.45 + 0.55 * clamp01(1 + e / DISH_OUT.board), 0.7)
  }
  return null
}
