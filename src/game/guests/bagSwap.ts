// (item 1764, the owner's 「下雨天人在外面應該要撐傘」) A takeaway's customer stopped out at the eave in the rain, the bag in the hand their
// folding umbrella's to go in (the figure's right): handed over to the other before the umbrella's looked for. Both hands round before them to
// meet, the bag from the one to the other there, where it hangs; then that one off to its side with it, and the first back to theirs, free for
// the umbrella. On the umbrella's own clock (rainGear's umbFoldBeat: `t` 0 as they look for it, in the hand at FOLD_AT), begun BAG_S before it:
// they stand there that much longer. Where the hands are at each moment, not only how far along: the figure's put there outright
// (scene/people/FolkFigure). It had gone from their one side to the other in a frame as the umbrella came out; then (the third review) squeezed
// into the umbrella's first 0.3 s, the hands, easing after their places, were little over half way together as it changed over: 16 cm across
// in a frame, and into the belly; a briefcase brought to their middle went through it on the way.
//
// The body's frame (FolkFigure's: x across, the figure's right hand's side less than 0, y up, z before them), a customer of size 1; pure.
import { BAG_S, FOLD_AT } from './rainGear'

export type At = { x: number; y: number; z: number }

/** when on the umbrella's clock the bag changes hands (s; begun BAG_S before nought), and how long either side of that the hands stay together */
export const BAG_MEET = -0.1
const PAUSE = 0.04
/** the round body at its widest (FolkFigure's BODY_RING), and how far whatever's in a hand is kept off it going by */
const BELLY = 0.262, CLEAR = 0.015
/** the kraft bag as it hangs from a hand on a figure of size 1 (blender/takeout.py: 0.15 by 0.09, its lips over that; its broad sides to their
 * side; sized to the bar's units, 0.823 of which their frame is, whatever their size): half of it through and half of it along, and how far
 * its middle is before the hand's (the hand's tipped as it's carried) */
export const BAG_HALF = 0.0608, BAG_ALONG = 0.0955, BAG_AHEAD = 0.023
/** the briefcase in the other hand: half of it across at its latches, half of it along (its hand's frame, the same at every size) */
export const CASE_HALF = 0.0217, CASE_ALONG = 0.098
/** (item 1864) what else hangs from that hand: a shopping bag, wider and longer than the case (blender/folk.py's hand_bag) */
export type InHand = { half: number; along: number }
export const TOTE: InHand = { half: 0.045, along: 0.117 }
const CASE: InHand = { half: CASE_HALF, along: CASE_ALONG }
/** (`briefcase` below: whether there's something in it: the case, or what it is) */
const sizeOf = (b: InHand | true) => (b === true ? CASE : b)
/** how far off their middle each hand is as they meet; and with a briefcase in the other, where that one is then: out to its own side, the
 * bag's round to it, and further out than the case is long before it */
const MEET_X = 0.03, CASE_X = 0.19
/** how far out from their middle line a hand's way round them goes at its middle: a hand's (FolkFigure's ROUND_OUT), one with a bag or a case in it */
const ROUND = 0.335, ROUND_FULL = 0.4

const ss = (x: number, a: number, b: number) => (x <= a ? 0 : x >= b ? 1 : ((x - a) / (b - a)) ** 2 * (3 - 2 * ((x - a) / (b - a))))
/** how far together the hands are, coming in; and how far apart again, after (0..1) */
export const bagInK = (t: number) => ss(t, -BAG_S, BAG_MEET - PAUSE)
export const bagOutK = (t: number) => ss(t, BAG_MEET + PAUSE, FOLD_AT)
/** how closely the hands are kept to their places (0 easing after them as ever, 1 there outright): over the first of it, from wherever they were */
export const bagHoldK = (t: number) => ss(t, -BAG_S, -BAG_S + 0.15)

/** beside a briefcase in the same hand, how far across from it the bag hangs: on their own side of it, 1.3 cm between the two */
export const bagAside = (briefcase: boolean | InHand, size: number) => (briefcase ? sizeOf(briefcase).half + (BAG_HALF + 0.0155) / size : 0)
/** where the other hand carries it, from where the first does (`at`), into `p`: the same across from it; with a briefcase, a little further out
 * and before them, the bag between it and them */
export function bagOverAt(p: At, at: At, briefcase: boolean | InHand): At {
  p.x = -at.x + (briefcase ? 0.02 : 0); p.y = at.y; p.z = at.z + (briefcase ? 0.04 : 0)
  return p
}

/** a hand's way from where it is (`p`) to (x, y, z), `k` along it, into `p`: bowed out round their front where straight there comes nearer their
 * middle line than `out` (as FolkFigure's roundFront) */
function round(p: At, x: number, y: number, z: number, k: number, out: number) {
  let mx = (p.x + x) / 2, mz = (p.z + z) / 2
  const r = Math.hypot(mx, mz)
  if (r < out && r > 1e-4) { const f = 1 + (2 * (out - r)) / r; mx *= f; mz *= f }
  const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k
  p.x = p.x * a + mx * b + x * c
  p.y = p.y * a + ((p.y + y) / 2) * b + y * c
  p.z = p.z * a + mz * b + z * c
}
/**
 * The hands at `t` on the umbrella's clock (before FOLD_AT): `l` the one it's in (and the umbrella's to be), `r` the other, each where it'd be
 * but for this (the one carrying it at `at`, the other at their side), and where the first hangs at theirs (`rest`); both written to where they are
 * now. Back: how far across from the hand it's in the bag hangs (the first's till BAG_MEET, then the other's: from under the first as they met
 * to its place there), so it's where it was as it changes over
 */
export function bagSwapAt(t: number, l: At, r: At, at: At, rest: At, briefcase: boolean | InHand, size: number): number {
  const aside = bagAside(briefcase, size), apart = briefcase ? aside : 2 * MEET_X, x = briefcase ? CASE_X : MEET_X
  const z = Math.max(BELLY + CLEAR + BAG_ALONG / size - BAG_AHEAD, briefcase ? BELLY + CLEAR + sizeOf(briefcase).along : 0)
  if (t < BAG_MEET) {
    const k = bagInK(t)
    round(l, x - apart, at.y, z, k, ROUND_FULL)
    round(r, x, at.y, z, k, briefcase ? ROUND_FULL : ROUND)
    return 0
  }
  const k = bagOutK(t)
  l.x = x - apart; l.y = at.y; l.z = z
  round(l, rest.x, rest.y, rest.z, k, ROUND)
  bagOverAt(r, at, briefcase)
  const tx = r.x, ty = r.y, tz = r.z
  r.x = x; r.y = at.y; r.z = z
  round(r, tx, ty, tz, k, ROUND_FULL)
  return -(apart + (aside - apart) * k)
}
