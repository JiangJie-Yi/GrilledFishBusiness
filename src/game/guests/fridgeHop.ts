import { CHILD_FETCHING, FETCHING, JUMPS, newReach, reachFor, UPRIGHT } from '@/game/staff/shortArm'

// (item 1991, the owner's 「如果太高，跳起來拿就對了!」) A drink on a shelf over one's reach: jumped for, down into the knees first, up, the hand on it at the
// top of the jump, down with it and a squash as they land. A customer after a can of beer off the top shelf had stood there with an arm drawn out to twice its length;
// the owner and his staff never had one from there at all.
// Pure: fridgeHands' beats and GuestBar3D's go by it. In a body's own measure (the figures': a grown-up 1.07 tall).

/** their shoulder; the highest anyone jumps (a small child for the top shelf, twice their height up); how near enough (their measure) a hand is to a drink it has, and how far short of one from the
 * floor it may be and still have it, no jump for that: it's off its shelf toward them into it, a fifth of their height at the most (item 2012: a grown-up's second shelf, no higher than their eyes) */
const SHOULDER = [{ x: 0.21, y: 0.475, z: 0 }], DRINK = [{ x: 0.13, y: 0, z: 0 }], AT = newReach(), NEAR = 0.06, BY_FINGERS = 0.2
export const HOP_MOST = 1.4
/** how high to jump for a drink `y` up and `z` out before their middle (0: had from the floor, sideways in to it and drawn out tall on their toes). (Item 2012: on an arm as short as
 * everybody's (game/staff/shortArm): it had been 0.78 of their height long up there; as high as it takes for the body that goes after the hand to have it) */
export function hopFor(y: number, z: number, child = false): number {
  // (item 2040, the owner's 「跳躍的部份先取消」)
  if (!JUMPS) return 0
  const room = child ? CHILD_FETCHING : FETCHING
  DRINK[0].z = z
  const left = (up: number) => { DRINK[0].y = y - up; return reachFor(SHOULDER, DRINK, UPRIGHT, 1, room, AT) }
  let best = 0, least = left(0)
  if (least <= BY_FINGERS) return 0
  // (no higher than it's worth: what's too far in for them, not too high, is no nearer for a jump)
  for (let up = 0.02; least > NEAR && up <= HOP_MOST; up += 0.02) { const l = left(up); if (l < least - (up - best) * 0.4) { least = l; best = up } }
  return best < 0.1 ? 0 : Math.min(HOP_MOST, best)
}
/** how things fall here (the world's, a metre near enough): quicker than they do, as everybody here moves */
const FALL = 16
/** from leaving the floor to the top of a jump `rise` high (the world's) (s); as long again down */
export const upS = (rise: number) => Math.sqrt((2 * Math.max(0, rise)) / FALL)
/** down into the knees before it, and as they land (s) */
export const DIP_S = 0.24, LAND_S = 0.24
/** `y` how far up of the jump's height (0..1), `dip` down in the knees (0..1), `tall` drawn out long on the way up or down (0..1) */
export type Hop = { y: number; dip: number; tall: number }
export const newHop = (): Hop => ({ y: 0, dip: 0, tall: 0 })
/** `t` seconds in, the top of the jump at `top`, `up` seconds up to it (0: no jump) */
export function hopAt(t: number, top: number, up: number, out: Hop): Hop {
  const k = up > 0 ? Math.abs(t - top) / up : 2, off = k < 1
  out.y = off ? 1 - k * k : 0
  out.tall = off ? 4 * k * (1 - k) : 0
  const a = (t - top + up + DIP_S) / DIP_S, b = (t - top - up) / LAND_S
  out.dip = up <= 0 || off ? 0 : a > 0 && a < 1 ? Math.sin(Math.PI * a ** 1.3) : b >= 0 && b < 1 ? Math.sin(Math.PI * b ** 0.8) : 0
  return out
}
/** how much a body's squashed (or drawn out) by it: its height's, about its foot */
export const hopTall = (h: Hop) => 1 - 0.17 * h.dip + 0.07 * h.tall
