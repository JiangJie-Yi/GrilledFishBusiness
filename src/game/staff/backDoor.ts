// The stock room's back door slid by hand (item 1976, the owner's 「將垃圾桶往後院移動」): the stock keeper on his way out to the bins with a full bag stands side on
// to it, the bag held away from it on his other side, takes hold of its pull, leans his weight against it a moment before it goes, slides it open and lets it
// run on to its stop; back in with nothing in his hands he turns to it and draws it shut; gone home from the yard as the shop's left, he draws it shut behind
// him from the landing. He faces the same way at all three (along the house, the way it opens): opening it he pushes it on ahead of him, shutting it he draws it
// back to him. Beat by beat (s) and the shapes in between. Pure rules: guestbar/stocker draws them (his hands and the bag), guestbar/backyard the leaf.
import { type Beats, beatAt, ease, endOf, startOf } from './binRound'

/** turned side on to it, his hand to its pull; hold of it, his weight against it; slid; his hand off it, on his way */
export const SLIDE = [['reach', 0, 0.34], ['set', 0.34, 0.47], ['slide', 0.47, 1.05], ['away', 1.05, 1.35]] as const satisfies Beats<string>
export type SlideBeat = (typeof SLIDE)[number][0]
export const SLIDE_S = endOf(SLIDE)
/** how long the leaf takes to slide (s) */
export const SLIDE_RUN = startOf(SLIDE, 'away') - startOf(SLIDE, 'slide')
/** how far through its slide his hand's off the leaf: it runs on the rest by itself */
export const LET_AT = 0.86

/** how far the leaf's slid (0 as it was .. 1 there) `t` into it: a heavy start, then it rolls, slowing onto its stop */
export function leafSlid(t: number): number {
  const b = beatAt(SLIDE, t)
  if (b.name === 'reach' || b.name === 'set') return 0
  return b.name === 'slide' ? ease(Math.pow(b.k, 0.9)) : 1
}
/** when his hand's off it (s) */
const LET_T = (() => { for (let t = startOf(SLIDE, 'slide'); t < SLIDE_S; t += 0.005) if (leafSlid(t) >= LET_AT) return t; return startOf(SLIDE, 'away') })()
/** how much his hand's at the leaf's pull (0 where it was .. 1 on it): there by the time he sets his weight to it, on it till it runs by itself, back over a quarter
 * of a second */
export function handOn(t: number): number {
  const a = startOf(SLIDE, 'set')
  return t < a ? ease((t / a - 0.25) / 0.75) : t < LET_T ? 1 : 1 - ease((t - LET_T) / 0.26)
}
/** whether the bag's held away from the door, on his other side: from the first (brought over as he comes up to it) till the leaf runs on by itself; then before him
 * again as he turns to go out. How long bringing it over takes (s) */
export const bagAway = (t: number): boolean => t < LET_T
export const BAG_OVER_S = 0.42
/** how far forward he's leant (rad; back, less than 0): `push` it on ahead of him, his weight back a little first and into it as it goes; or draw it back to him,
 * reaching forward to it first, back as it comes; upright again as it's there */
export function slideLean(t: number, push: boolean): number {
  const b = beatAt(SLIDE, t), way = push ? 1 : -1
  if (b.name === 'reach') return push ? 0 : 0.08 * ease(b.k)
  if (b.name === 'set') return push ? -0.05 * ease(b.k) : 0.08 - 0.02 * ease(b.k)
  const from = push ? -0.05 : 0.06, most = 0.11 * way
  if (b.name === 'slide') return b.k < 0.35 ? from + (most - from) * ease(b.k / 0.35) : most * (1 - 0.8 * ease((b.k - 0.35) / 0.65))
  return most * 0.2 * (1 - ease(b.k / 0.6))
}
/** whether he's turned to go on (true) rather than side on to it, `t` into it */
export const turnsAway = (t: number): boolean => t >= startOf(SLIDE, 'away')
