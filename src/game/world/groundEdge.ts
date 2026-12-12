// (item 1585, the owner's 「嚴禁角色在區域外還顯示」, a red ring round a customer going home stood off the earth's front corner, over the dark
// round the shop, half faded) How much of someone may show where their feet are: nothing off the ground (the earth round the shop as it's
// laid: guestbar/ground's square, its corners rounded), nothing at its very edge, all of them a span in from it, evenly between; whatever
// their own fade (coming in through the door, going out of it) has them at, the less of the two. Before, the customers and the takeaways
// walked in from 39 cm out past the earth's front edge (DOOR_LANE's street, from before the earth was drawn in, items 1011 and 1049) and
// were whole before they set foot on it, and one going stood out there fading for a second, their soft shadow whole under them all the
// while. Pure (BDD ground-edge): the shop's walkers ask it for each one every frame (guestbar/onGround).

import type { Rect } from './groundLayout'

/** how far in from the edge of the earth's square (`sq` [x0, z0, x1, z1], its corners rounded `round`) a point is: less than 0 outside it */
export function inFromEdge(sq: Rect, round: number, x: number, z: number): number {
  const hx = (sq[2] - sq[0]) / 2, hz = (sq[3] - sq[1]) / 2
  const r = Math.max(0, Math.min(round, hx, hz))
  // (a rounded box's distance: past its corner's quarter circle, from that; along a side, straight across)
  const qx = Math.abs(x - (sq[0] + sq[2]) / 2) - hx + r, qz = Math.abs(z - (sq[1] + sq[3]) / 2) - hz + r
  return r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0)
}

/** how much of someone may show `inward` in from the ground's edge: none at it or past it, all of them `span` in, evenly between (a span of
 * nothing: all of them anywhere on it) */
export function groundShow(inward: number, span: number): number {
  if (!(inward > 0)) return 0
  return span > 0 ? Math.min(1, inward / span) : 1
}

/** their own fade (`fade`: 1 whole, 0 gone; none: whole) kept to the ground: the less of it and what the ground lets show there */
export const keptOnGround = (fade: number | undefined, inward: number, span: number) => Math.min(fade ?? 1, groundShow(inward, span))

/**
 * The spans the shop's walkers fade over toward the ground's edge (the floor's units), walking in from the street and out to it across the
 * strip of earth before the gravel bed's curb: whole till they're this near its edge, gone at it.
 * - `walk`: the customers, the takeaways and the riders, in from the street and out to it: as far as their own fade in from the street
 *   ran (GuestBar3D's d / 0.6), half a second at an easy pace (a quarter at x2), so it's seen as a fade and not a blink; none of them stops
 *   nearer the edge on the way than the customers' place before the door's steps (DOOR_LANE's wait and DOOR_STOPS' back: 88 cm in from it),
 *   so nobody stood is faded;
 * - `outside`: one coming in to wait outside the door to the side of the lane (the second takeaway: DOOR_STOPS' street and aside, 28 cm in
 *   from the edge): no wider than that, so they're whole stood there (it was the takeaways' and the riders' every way in and out, a fade of
 *   three frames at x2 the Tester's way, 0.35 at a frame);
 * - `edge`: anyone whose ways keep to the ground (the stock keeper out at the bins along the front, his walk home along it): only the last
 *   hand's breadth, so nobody on their way along it is faded by it, and nobody's drawn past it.
 */
export const GROUND_FADE = { walk: 0.6, outside: 0.25, edge: 0.06 }
