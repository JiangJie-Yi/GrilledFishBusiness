// (Item 1693, the owner's, 2026-12-19: 「下班後，記得員工要收好椅子」) The bar's stools put away for the night: each one left pulled out or turned
// askew pushed back in under the bar and squared to its place by the floor's servers, one stool at a time, before they go home; and in the
// getting ready, before the bar's wiped, any still out from the night before (the shop stopped with customers on them: nobody was left to).
//
// How far a stool's out is said as in shops/grill/bar's SEAT_PULL: along its place's back (toward the aisle) from where it stands sat at, 0;
// put away it's -tuck (bar's STOOL_TUCK, in under the counter's top). `yaw` is how far it's turned off square to its place (radians).
// Pure: the shop (GuestBar3D) keeps where each one rests and draws it (guestbar/seats' Stools), the server's walk and figure from these.

/** a stool at rest, nobody at it: how far out (SEAT_PULL's terms) and how far turned off square */
export type StoolRest = { pull: number; yaw: number }

/** within this of put away (m, radians), it's put away: not worth a trip */
export const TIDY_EPS = { pull: 0.012, yaw: 0.03 } as const

/** whether a stool resting so wants putting away */
export const askew = (r: StoolRest | undefined, tuck: number) => !!r && (r.pull > -tuck + TIDY_EPS.pull || Math.abs(r.yaw) > TIDY_EPS.yaw)

/** a number 0..1 from a whole number and a salt, the same every time (who's neat, which way a stool's turned) */
export function unit(n: number, salt = 0) {
  let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(salt | 0, 0x85ebca77)) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/**
 * How a customer leaves their stool as they go (their own push home, item 203): most push it all the way in, square; some (NEAT_SHARE short of
 * all) push it nearly home, a few centimetres short and a little turned, as people do. Short of home by no more than LEFT_SHORT: still in under
 * the bar's top, never out on the aisle (nobody's way is narrower for it, tests/e2e/paths). Null: put away.
 */
export const NEAT_SHARE = 0.55
export const LEFT_SHORT = [0.03, 0.08] as const
export const LEFT_TURN = [0.06, 0.18] as const
export function leftAs(guest: number, tuck: number): StoolRest | null {
  if (unit(guest, 1) < NEAT_SHARE) return null
  const short = LEFT_SHORT[0] + (LEFT_SHORT[1] - LEFT_SHORT[0]) * unit(guest, 2)
  const turn = (LEFT_TURN[0] + (LEFT_TURN[1] - LEFT_TURN[0]) * unit(guest, 3)) * (unit(guest, 4) < 0.5 ? -1 : 1)
  return { pull: -tuck + short, yaw: turn }
}

/** a stool its customer was taken from at once (the shop stopped, or shut on them): left where it was, pulled out, and turned the more for
 * it (ABANDON_TURN), as a stool got up from and walked off from is */
export const ABANDON_TURN = [0.18, 0.42] as const
export function abandoned(seat: number, day: number, pull: number, tuck: number): StoolRest {
  const turn = (ABANDON_TURN[0] + (ABANDON_TURN[1] - ABANDON_TURN[0]) * unit(seat, day * 7 + 5)) * (unit(seat, day * 7 + 6) < 0.5 ? -1 : 1)
  return { pull: Math.max(-tuck, pull), yaw: turn }
}

/**
 * Which stool a server goes to next: the nearest one wanting putting away (their own counter's first, as the rounds for the papers and the
 * pairs), none that another's at or on their way to. `places` each stool's distance from them and whether it's their counter's; `taken` those
 * another's on; -1 none left.
 */
export function nextStool(rest: ReadonlyMap<number, StoolRest>, tuck: number, places: readonly { d: number; own: boolean }[], taken: ReadonlySet<number>) {
  let best = -1, bd = Infinity
  for (let s = 0; s < places.length; s++) {
    if (taken.has(s) || !askew(rest.get(s), tuck)) continue
    const d = places[s].d + (places[s].own ? 0 : 1000)
    if (d < bd) { bd = d; best = s }
  }
  return best
}

/** how many stools want putting away still */
export function stoolsLeft(rest: ReadonlyMap<number, StoolRest>, tuck: number) {
  let n = 0
  for (const r of rest.values()) if (askew(r, tuck)) n++
  return n
}

/**
 * Putting one away (seconds from when they're stood behind it): bent to it, both hands onto its seat's near edge (`reach`); drawn toward them a
 * little first, freeing it (`draw`, the wind-up: DRAW_BACK); pushed in under the bar and squared to its place in one stroke (`push`), its turn
 * swinging a touch past square and back (TURN_PAST); hands off it and straightening up (`let`), their lean carried on a moment past the push's
 * end before it comes back (the follow-through). The stool itself never goes in past put away: in under the counter's top its far edge is
 * close to the counter's base (bar's STOOL_TUCK).
 */
export const TIDY = { reach: 0.32, draw: 0.16, push: 0.5, let: 0.34 } as const
export const STOOL_TIDY_S = TIDY.reach + TIDY.draw + TIDY.push + TIDY.let
export const DRAW_BACK = 0.018
export const TURN_PAST = 0.12
/** how far they bend to it at most (radians, StaffFigure's lean): its seat's at their hip */
export const TIDY_LEAN = 0.42

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const smooth = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k) }
const outCubic = (x: number) => { const k = 1 - clamp01(x); return 1 - k * k * k }
/** eased out past 1 a little and back (an overshoot of about `past` of the way) */
const outBack = (x: number, past: number) => {
  const k = clamp01(x), s = past * 9.5
  return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2
}

/** where the stool is `t` into putting it away from `from` */
export function tidyAt(t: number, from: StoolRest, tuck: number, out: StoolRest = { pull: 0, yaw: 0 }): StoolRest {
  const d0 = TIDY.reach, d1 = d0 + TIDY.draw, p1 = d1 + TIDY.push
  if (t < d0) { out.pull = from.pull; out.yaw = from.yaw; return out }
  const drawn = from.pull + DRAW_BACK * smooth((t - d0) / TIDY.draw)
  if (t < d1) { out.pull = drawn; out.yaw = from.yaw; return out }
  const k = (t - d1) / TIDY.push
  out.pull = drawn + (-tuck - drawn) * outCubic(k)
  out.yaw = from.yaw * (1 - outBack(k, TURN_PAST))
  if (t >= p1) { out.pull = -tuck; out.yaw = 0 }
  return out
}

/** how far their hands are on its seat (0 off, at their sides .. 1 on it): onto it over the reach, off it over the first of the let go */
export function tidyGrip(t: number) {
  const p1 = TIDY.reach + TIDY.draw + TIDY.push
  if (t < TIDY.reach) return smooth(t / TIDY.reach)
  if (t < p1) return 1
  return 1 - smooth((t - p1) / (TIDY.let * 0.6))
}

/** how far they're bent to it (0 .. 1 of TIDY_LEAN): down over the reach, a little further as they push (their weight behind it), the most
 * a moment after the stool's stopped, then up */
export function tidyBend(t: number) {
  const d1 = TIDY.reach + TIDY.draw, p1 = d1 + TIDY.push, peak = p1 + TIDY.let * 0.25
  if (t < TIDY.reach) return 0.85 * smooth(t / TIDY.reach)
  if (t < d1) return 0.85 - 0.05 * smooth((t - TIDY.reach) / TIDY.draw)
  if (t < peak) return 0.8 + 0.2 * smooth((t - d1) / (peak - d1))
  return 1 - smooth((t - peak) / (STOOL_TIDY_S - peak))
}

/**
 * Where they stand behind it (along its place's back from where it's sat at, as the pulls): `gap` behind the stool, and never nearer the bar
 * than where they'd stand square to the place (`square`, barWipe's SQUARE_BACK): one put away from the aisle is pushed from there, a step in
 * after it.
 */
export const STAND_GAP = 0.27
export const standBehind = (pull: number, square: number, gap = STAND_GAP) => Math.max(square, pull + gap)
