// (item 1991, the owner's 「如果太高，跳起來拿就對了!」) A drink on a shelf over one's reach: jumped for, down into the knees first, up, the hand on it at the
// top of the jump, down with it and a squash as they land. A customer after a can of beer off the top shelf had stood there with an arm drawn out to twice its length;
// the owner and his staff never had one from there at all.
// Pure: fridgeHands' beats and GuestBar3D's go by it. In a body's own measure (the figures': a grown-up 1.07 tall).

/** where the shoulder is: how high, and how far before their middle */
export const SHOULDER = { y: 0.6, z: 0.08 } as const
/** how far a hand goes out on its arm at the top of a jump; how much too high a drink may be and still be had up on their toes; the highest anyone jumps */
export const ARM_UP = 0.78, TOES = 0.24, HOP_MOST = 0.9
/** how high to jump for a drink `y` up and `z` out before their middle (0: had from the floor) */
export function hopFor(y: number, z: number): number {
  const out = Math.max(0, z - SHOULDER.z), need = y - SHOULDER.y - Math.sqrt(Math.max(0, ARM_UP ** 2 - out ** 2))
  return need <= TOES ? 0 : Math.min(HOP_MOST, need)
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
