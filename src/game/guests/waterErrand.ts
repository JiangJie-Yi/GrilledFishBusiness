/**
 * (item 1792, the owner's 「杯子要像台灣小吃那樣，從牆壁上取」) A customer up for a cup of water at the dispenser, beat by beat, as a Taiwanese
 * eatery's customer does it: stood before the paper cups' tube on the wall, a hand up to its foot, the bottom cup tugged (it gives a little,
 * its rim squeezing past the tube's lip, then comes free with a pop and the stack drops a step) and brought down, turned mouth up in the
 * hand; a step over to the taps; held under one while it fills (game/service/waterJug: or pressed for nothing, the bottle dry); then drunk
 * there, a step over to the bin beside it and dropped in, or turned from it to take back to their place. The tube empty, a hand up to its
 * foot finds nothing: felt round its lip, a look up into it, a word, and back to their place. GuestBar3D walks them through it and draws it.
 */
import { WATER_DRY_GO, WATER_DRINK, WATER_FILL, WATER_TURN } from './waterTimes'

export type WaterBeat = 'pull' | 'grope' | 'toTaps' | 'pour' | 'dry' | 'drink' | 'turn' | 'toBin' | 'toss' | 'done'
/** what's known of the errand so far: whether a cup came out of the tube (as they reach for it), whether the taps were dry (as they press
 * one), whether the cup's going back to their place (as they set off; or once it's drunk, the bin full) */
export type WaterRun = { cup: boolean; dry: boolean; keep: boolean }

/** the pull, from its start (s): the hand up to the bottom cup by REACH, the cup tugged out by TUG, brought down and turned over by PULL_S (item
 * 1808: the reach half as long again (0.35 s), round the dispenser's corner now and into the gap the tube's in) */
export const PULL_REACH = 0.5, PULL_TUG = 0.8, PULL_S = 1.45
/** a step over to the taps, or from them to the bin (s) */
export const STEP_S = 0.7
/** dropping it in the bin (s): the hand out over its mouth, let go at TOSS_LET, back by TOSS_S */
export const TOSS_LET = 0.45, TOSS_S = 0.9
/** the tube found empty (s): the hand up at its foot, felt round its lip, a look up into it from GROPE_LOOK, a word at GROPE_SAY, the hand down
 * from GROPE_DOWN, done by GROPE_S */
export const GROPE_LOOK = 1.1, GROPE_SAY = 1.4, GROPE_DOWN = 1.9, GROPE_S = 2.4

type Beats = readonly (readonly [WaterBeat, number])[]
/** the five ways it goes, made once (read every frame a customer's at it: nothing made each time) */
const HEAD: Beats = [['pull', PULL_S], ['toTaps', STEP_S]]
const GROPE: Beats = [['grope', GROPE_S]]
const DRY_KEEP: Beats = [...HEAD, ['dry', WATER_DRY_GO]]
const DRY_TOSS: Beats = [...HEAD, ['dry', WATER_DRY_GO], ['toBin', STEP_S], ['toss', TOSS_S]]
const KEEP: Beats = [...HEAD, ['pour', WATER_FILL], ['turn', WATER_TURN]]
const DRINK: Beats = [...HEAD, ['pour', WATER_FILL], ['drink', WATER_DRINK], ['toBin', STEP_S], ['toss', TOSS_S]]
/** the beats, in turn, as far as what's known says */
export function waterBeats(r: WaterRun): Beats {
  if (!r.cup) return GROPE
  if (r.dry) return r.keep ? DRY_KEEP : DRY_TOSS
  return r.keep ? KEEP : DRINK
}

/** the beat they're at `t` seconds in: which, when it began, how long it is, and how far through it they are (0..1); past the last, 'done' */
export function waterBeat(t: number, r: WaterRun): { beat: WaterBeat; at: number; len: number; k: number } {
  let at = 0
  for (const [beat, len] of waterBeats(r)) {
    if (t < at + len) return { beat, at, len, k: Math.max(0, (t - at) / len) }
    at += len
  }
  return { beat: 'done', at, len: 0, k: 1 }
}
/** when a beat begins (seconds in), or -1 if it isn't one of theirs */
export function beatStart(r: WaterRun, beat: WaterBeat): number {
  let at = 0
  for (const [b, len] of waterBeats(r)) {
    if (b === beat) return at
    at += len
  }
  return beat === 'done' ? at : -1
}
/** how long the whole errand at the dispenser is (s) */
export const errandLength = (r: WaterRun) => waterBeats(r).reduce((n, [, len]) => n + len, 0)

const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/**
 * (item 1808) The hand's way to the tube or the bin, `u` of the way there (0 at their side .. 1 at it): both are in the gap between the drinks
 * fridge and the dispenser, and straight to them it went through the dispenser's corner. First to before the gap (`gapHand`: how far from their
 * side to where it's sent), then in from there (`gapInto`: 0 before the gap .. 1 at what it's after), the one running on into the other.
 */
export const gapHand = (u: number) => smooth(u / 0.55)
export const gapInto = (u: number) => smooth((u - 0.35) / 0.65)
/**
 * How far the bottom cup's come out of the tube (0 in it .. 1 free), `t` seconds into the pull: nothing till the hand's on it, then a little
 * give (its rim squeezing past the lip: a tenth of the way, held there a moment), then out with a rush.
 */
export function pullSlide(t: number): number {
  if (t <= PULL_REACH) return 0
  const u = (t - PULL_REACH) / (PULL_TUG - PULL_REACH)
  if (u >= 1) return 1
  return u < 0.4 ? 0.1 * smooth(u / 0.4) : 0.1 + 0.9 * smooth((u - 0.4) / 0.6) ** 1.6
}
/** how far over the cup's turned in the hand (0 mouth down, as it came out of the tube .. 1 mouth up), `t` seconds into the pull */
export const pullTurn = (t: number) => smooth((t - PULL_TUG) / (PULL_S - PULL_TUG))
/**
 * How full the cup in their hand is (0..1), `t` seconds into the errand: filling as the tap runs into it, drunk off there once it's up at their
 * mouth, full as it's turned from the taps to take back to their place; nothing in one held under a dry tap.
 */
export function cupFull(t: number, r: WaterRun): number {
  if (!r.cup || r.dry) return 0
  const { beat, k } = waterBeat(t, r)
  if (beat === 'pour') return k
  if (beat === 'drink') return 1 - smooth((k - 0.2) / 0.65)
  return beat === 'turn' || (beat === 'done' && r.keep) ? 1 : 0
}
/**
 * The stack in the tube settling onto the lip after the bottom cup's come free, `s` seconds after (in steps above where it rests: 1, a
 * cup's step up, as it was, to 0): it drops onto the lip and rebounds a little, the rebound dying away (a stiff spring, a quick one).
 */
export function stackDrop(s: number): number {
  if (s <= 0) return 1
  if (s >= 0.4) return 0
  return Math.exp(-s / 0.035) * Math.cos((2 * Math.PI * s) / 0.1)
}

/** (item 2045) their cup held under a tap: with their arms as short as they are (item 2040) it was at their side, and the water ran past it into the tray. How far from where they stand
 * the cup in their hand is (to their right, and before them: a grown-up's, the bar's frame; out far enough that their face and hat keep clear of the taps' hood); how long the hand's on its way in under the tap, and out again (s) */
export const CUP_HAND = { side: 0.145, out: 0.32 } as const, UNDER_S = 0.35
type Flat = { x: number; z: number }
/** where one `size` of a grown-up stands for that (`at`), and what they face there (`face`), for a tap at `tap`, out from the dispenser along `out` (its length 1): straight before it, turned to
 * their left by as much as their hand's out to their right */
export function tapStand(tap: Flat, out: Flat, size: number, at: Flat, face: Flat) {
  const far = Math.hypot(CUP_HAND.side, CUP_HAND.out) * size, yaw = Math.atan2(-out.x, -out.z) + Math.atan2(CUP_HAND.side, CUP_HAND.out)
  at.x = tap.x + out.x * far; at.z = tap.z + out.z * far
  face.x = at.x + Math.sin(yaw); face.z = at.z + Math.cos(yaw)
}
/** how far on its way under the tap the hand is, `t` into `len` of it (0 .. 1) */
export const underTap = (t: number, len: number) => smooth(Math.min(t, len - t) / UNDER_S)
