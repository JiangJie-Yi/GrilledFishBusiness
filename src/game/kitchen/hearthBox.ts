// (item 2025, the owner's 「整個照影片改」「照他的擺法調整」: a robatayaki in Hakata, its hearth a whole table's worth of salt in a low black frame, filled level with it) The hearth's box on the
// cook's table: its frame, the salt in it, the air pipe the fire stands on, the guard on the customers' side. In the fire's own frame: `u` along the table (+ toward the third cook's bay),
// `v` across it (+ toward the owner's side), both from the fire's middle, y up from the table's top. All that asks how big the hearth is asks it here.
//
// The fire's middle, and the ring the skewers stand in round it, are where they were (item 1090's: near enough for him to reach); it's the salt that goes on past them, over what the sake's
// stand had: to the customers' guard, to the third cook's bay, and past the printer's old place.

/** the frame's outside, `rim` wide, its top so high; the cooks' face of it where the old one's was (the seasonings' ledge before it) */
export const HEARTH_BOX = { u: [-1.2, 1.09], v: [-2, 0.744], rim: 0.07, top: 0.215 } as const
/** the salt in it: its edges, and how high it's filled: a finger under the frame's top (as high as the old mound was under the net's trivet, so what's cooked is as high over the table) */
export const SALT = {
  u: [HEARTH_BOX.u[0] + HEARTH_BOX.rim, HEARTH_BOX.u[1] - HEARTH_BOX.rim], v: [HEARTH_BOX.v[0] + HEARTH_BOX.rim, HEARTH_BOX.v[1] - HEARTH_BOX.rim], y: 0.19,
} as const
/** the iron pipe down through the salt in the middle, the air's way up under the charcoal: how round, how far up out of the salt, how long */
export const PIPE = { r: 0.085, up: 0.045, long: 0.36 } as const
/** the clear guard along the customers' side, on the frame: how high over it, its middle in v */
export const GUARD = { up: 0.36, v: HEARTH_BOX.v[0] + HEARTH_BOX.rim / 2 } as const
/** whether a spot's over the salt, `in_` in from its edges */
export const onSalt = (u: number, v: number, in_ = 0) => u > SALT.u[0] + in_ && u < SALT.u[1] - in_ && v > SALT.v[0] + in_ && v < SALT.v[1] - in_
/** how far a round thing of reach `r` at (u, v) has to go to be off the hearth, the short way: [du, dv] (none: it's off it); never toward the customers, where there's no table to stand on */
export function offHearth(u: number, v: number, r: number, w = 0, d = 0): [number, number] {
  const a = u - (HEARTH_BOX.u[0] - r - w / 2), b = HEARTH_BOX.u[1] + r + w / 2 - u, c = HEARTH_BOX.v[1] + r + d / 2 - v, e = v - (HEARTH_BOX.v[0] - r - d / 2)
  if (a <= 0 || b <= 0 || c <= 0 || e <= 0) return [0, 0]
  const least = Math.min(a, b, c)
  return least === c ? [0, c] : least === a ? [-a, 0] : [b, 0]
}
