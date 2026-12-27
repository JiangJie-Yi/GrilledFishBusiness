// The paper laid at each place (item 1957, the owner's 「墊紙也是圖案可以再更豐富、生動，然後墊紙也得算在耗材內，店員再鋪或收墊紙的時候，樣子可以再更流暢」): which of the
// shop's four prints goes down next, and the beats of its laying: drawn out of the apron folded, opened as it's carried over, its far edge down first, smoothed out from its
// middle to its two sides. The hands are GuestBar3D's, the sheet itself roasting/placemats'.

/** how many prints there are (scripts/placemat-art.mjs: the fish and the fire, the wave and the sea bream, the summer festival, the four seasons) */
export const PRINTS = 4
/** the print each place has to begin with, the places counted in the order they stand (round the corner too): no two side by side alike */
export const firstPrint = (order: number) => ((order % PRINTS) + PRINTS) % PRINTS
/** the print a place gets as its paper's changed: none its neighbours (`beside`) have down, and not the one just taken up: the next of them in turn */
export function nextPrint(now: readonly number[], place: number, beside: readonly number[]): number {
  const was = now[place] ?? 0
  for (let k = 1; k < PRINTS; k++) {
    const p = (was + k) % PRINTS
    if (!beside.some((n) => now[n] === p)) return p
  }
  return (was + 1) % PRINTS
}

const clamp01 = (k: number) => Math.min(1, Math.max(0, k)), ease = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
const of = ([a, b]: readonly [number, number], q: number) => clamp01((q - a) / (b - a))
/**
 * Laid as a place is cleared, in shares of barWipe's CLEAR_BEAT.paper: carried over the place by the left hand, opening out, the right at the waist with the cloth; let down, its far edge
 * first; both palms to its middle, the right one there from the waist; out over it to its two sides; the hands off it
 */
export const LAY_MAT = { over: [0, 0.32], down: [0.32, 0.48], mid: [0.48, 0.6], smooth: [0.6, 0.92], off: [0.92, 1] } as const
/** (s) so long before that the left hand goes for a fresh one, the right still at the last of the wipe: down in the apron's pocket by `at` of it, out before them with it by the end */
export const MAT_OUT = { s: 0.44, at: 0.5 } as const
export interface OutNow {
  /** the hand down in the pocket; up out of it before them, the sheet in it; the sheet stood up from the hand yet (1) or leant out level over the bar (0) */
  reach: number; up: number; stood: number }
export const newOutNow = (): OutNow => ({ reach: 0, up: 0, stood: 1 })
/** a fresh one drawn out, `u` (0 .. 1) into it */
export function outAt(u: number, o: OutNow): OutNow {
  o.reach = ease(u / MAT_OUT.at)
  const k = (u - MAT_OUT.at) / (1 - MAT_OUT.at)
  o.up = ease(k)
  o.stood = 1 - ease((k - 0.25) / 0.75)
  return o
}
export interface MatNow {
  /** from before them to over its place; folded in four (1) or open (0); held up over the bar (1) or on it; its near edge up yet (1) or down; the palms to its middle; how far out toward
   * its sides it's been smoothed; the hands drawn back off it */
  over: number; fold: number; up: number; air: number; mid: number; smooth: number; off: number }
export const newMatNow = (): MatNow => ({ over: 0, fold: 1, up: 1, air: 1, mid: 0, smooth: 0, off: 0 })
/** a sheet being laid, `q` (0 .. 1) into it */
export function matAt(q: number, o: MatNow): MatNow {
  const { over, down, mid, smooth, off } = LAY_MAT, d = of(down, q)
  o.over = ease(of(over, q))
  // (opened on the way, flat out before it's over its place)
  o.fold = 1 - ease(of([over[0], over[0] + (over[1] - over[0]) * 0.9], q))
  // (its far edge on the bar first, the near one let down after it)
  o.up = 1 - ease(d / 0.6)
  o.air = Math.min(1 - o.fold, 1 - ease(d))
  o.mid = ease(of(mid, q))
  o.smooth = ease(of(smooth, q))
  o.off = ease(of(off, q))
  return o
}

export interface PalmNow {
  /** the palm come to its middle; where it is over it (-1 .. 1, + their right); up off it on its way across; how far each side's been smoothed, their right first */
  mid: number; along: number; up: number; right: number; left: number }
export const newPalmNow = (): PalmNow => ({ mid: 0, along: 0, up: 0, right: 0, left: 0 })
/** where the palm is over it (a share of half its length) with that side smoothed so far */
export const PALM = { from: 0.17, to: 0.9 } as const
export const palmOut = (k: number) => PALM.from + (PALM.to - PALM.from) * k
/** smoothed with one hand, the rest of them on the other (the getting ready), `k` (0 .. 1) through it: to its middle, out to their right, over to the middle again, out to their left */
export function palmAt(k: number, o: PalmNow): PalmNow {
  const back = of([0.5, 0.64], k)
  o.mid = ease(of([0, 0.16], k))
  o.right = ease(of([0.16, 0.5], k))
  o.left = ease(of([0.64, 0.98], k))
  o.along = back <= 0 ? palmOut(o.right) : back >= 1 ? -palmOut(o.left) : PALM.to - (PALM.to + PALM.from) * ease(back)
  o.up = Math.sin(Math.PI * back)
  return o
}

/** how creased a fresh one is as it's opened (its folds, a few ridges between), and one that's been eaten over */
export const RIDGES = { fresh: 1, used: 0.3 } as const
