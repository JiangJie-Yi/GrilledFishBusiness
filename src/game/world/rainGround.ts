// (item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高」) Where the rain comes down outside: on the ground before the shop, out to its new edge
// over the road, and on the yard behind it, with the bins; nowhere past the ground's edge nor its rounded corners (item 1159, the owner's 「雨下在紅框內，不超出」),
// nowhere in the house. As many streaks to a square of either as there were to one of the strip before the shop. Pure: guestbar/doorRain draws it, in the
// way in's own frame (x along the front, z out to the street, twice the metres).
import { inFromEdge } from './groundEdge'
import type { Rect } from './groundLayout'
import { STREAKS } from './rainLook'

/** how far in from the ground's edge it's let fall: a drop's splash there is still on the ground */
export const RAIN_IN = 0.06
/** how many square units of the strip before the shop rainLook's STREAKS were for (item 1821's: the gravel and the earth out to 1.74, and the roof over
 * the way in) */
export const STREAKS_OVER = 8.1

/** the ground it falls on: its whole square (corners rounded `round`); what's before the shop and what's behind it, each a box; the house's foot along the front,
 * behind the stock room and, past `turn`, behind the rest of the house (a step in) */
export interface RainGround { ground: Rect; round: number; front: Rect; yard: Rect | null; foot: number; back: number; inner: number; turn: number }

/** the ground as it's laid (`ground`, its corners' rounding) and the house's feet, all in the floor's frame, taken into the drips' (`at` where that one's origin is) */
export function rainGround(ground: Rect, round: number, at: readonly [number, number], foot: number, yard: { back: number; inner: number; turn: number } | null): RainGround {
  const [ox, oz] = at, g: Rect = [ground[0] - ox, ground[1] - oz, ground[2] - ox, ground[3] - oz], e = RAIN_IN
  return {
    ground: g, round, foot: foot - oz, back: yard ? yard.back - oz : -Infinity, inner: yard ? yard.inner - oz : -Infinity, turn: yard ? yard.turn - ox : 0,
    front: [g[0] + e, foot - oz, g[2] - e, g[3] - e], yard: yard && [g[0] + e, g[1] + e, g[2] - e, yard.inner - oz],
  }
}

/** which of them (x, z) is on: 1 before the shop, 2 in the yard, 0 neither (the house, past the ground's edge) */
export function rainedGround(r: RainGround, x: number, z: number): 0 | 1 | 2 {
  if (inFromEdge(r.ground, r.round, x, z) < RAIN_IN) return 0
  if (z > r.foot) return 1
  return r.yard && z < (x < r.turn ? r.back : r.inner) ? 2 : 0
}

/** how many square units each is (`cell` how fine it's measured) */
export function groundSizes(r: RainGround, cell = 0.05): { front: number; yard: number } {
  const size = (b: Rect | null, on: 1 | 2) => {
    if (!b) return 0
    let n = 0
    for (let x = b[0] + cell / 2; x < b[2]; x += cell) for (let z = b[1] + cell / 2; z < b[3]; z += cell) if (rainedGround(r, x, z) === on) n++
    return n * cell * cell
  }
  return { front: size(r.front, 1), yard: size(r.yard, 2) }
}
/** how many streaks fall over `size` square units in the hardest rain */
export const streaksOver = (size: number) => Math.round((STREAKS * size) / STREAKS_OVER)

/** the rain in the yard's street lamp's light by night: every streak within `near` of its globe shows lit, fewer and fewer of them out to `far`; round it
 * (`round` out) they're let fall from `top` over the ground, over the lamp itself */
export const LAMP_RAIN = { near: 0.35, far: 1.6, round: 0.9, top: 2.75 } as const
/** whether a streak so far from the globe shows lit (`own` a number of its own, 0..1, the same all its way down): none over it, the shade keeps the light down */
export const litByLamp = (dx: number, dy: number, dz: number, own: number): boolean =>
  dy < 0.06 && Math.hypot(dx, dy, dz) < LAMP_RAIN.near + (LAMP_RAIN.far - LAMP_RAIN.near) * own * own

/** the side of the house nobody's looking at it from: this much of its rain drawn (seen over the house, or through its open back) */
export const FAR_SIDE = 0.5
