/**
 * (item 1612, the owner's 「這Zz看起來有重疊」) The Zz over one nodding off (scene/people/crewEmote's doze, the staff's and the waiting bench's):
 * three z's one after another, each born small just off the top of the head to one side, drifting up and out as it grows, fading away at
 * the top as the next is born under it; three up at once, small, middling, big, never one over another. Laid out in the picture's own
 * plane (crewEmote turns it to the camera's right and up), so whichever way they face it's the same: item 1551's rose off in the figure's
 * own frame, out to its side, and turned side on to the camera that was straight at it or away from it: the three stood in one column over
 * the big Z, its corner on the little z's besides.
 *
 * Units: the emote's size (crewEmote's `size`), the head's top the origin, x to the right as seen, y up.
 */

/** (s) each z's life, from born to gone; one born every third of it */
export const ZZ_PERIOD = 3.3
/** where one's born (its middle) and how far it goes up and out over its life */
export const ZZ_FROM = { x: 0.8, y: 0.25 }
export const ZZ_RISE = { x: 0.85, y: 1.8 }
/** its sprite's size born (once popped up) and at the top */
export const ZZ_SIZE = { from: 0.3, to: 0.62 }
/** a z sticker's share of its sprite: its white edge's box (crewEmote's z: drawn 96 by 108 at 16, 10 on a 128 canvas, the edge 8 out) */
export const ZZ_BOX = { w: 112 / 128, h: 124 / 128 }
/** how far it sways from side to side as it goes */
const SWAY = 0.05
/** (of its life) how long it takes to pop up; from how far along it fades away */
const POP = 0.1
const FADE_FROM = 0.78

export type Zz = { x: number; y: number; size: number; fade: number }
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
/** popping up from nothing, a little past its size, back (as crewEmote's pop, over POP of its life) */
const popUp = (u: number) => (u >= 1 ? 1 : u <= 0 ? 0 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2)

/** how far through its life (0..1) the `i`th of the three is, `t` s after they nodded off: one born after another (the first at once, then a
 * third of a life apart, as they drop off), each born again as it goes; -1 not born yet */
export const zzLife = (t: number, i: number) => {
  const u = t / ZZ_PERIOD - i / 3
  return u < 0 ? -1 : u - Math.floor(u)
}
/** the z `q` through its life: where its middle is, its sprite's size, how much of it shows (0..1); into `out` */
export function zzAt(q: number, out: Zz): Zz {
  out.x = ZZ_FROM.x + ZZ_RISE.x * q + SWAY * Math.sin(q * Math.PI * 3)
  out.y = ZZ_FROM.y + ZZ_RISE.y * q
  out.size = (ZZ_SIZE.from + (ZZ_SIZE.to - ZZ_SIZE.from) * q) * popUp(q / POP)
  out.fade = q < FADE_FROM ? 1 : smooth((1 - q) / (1 - FADE_FROM))
  return out
}

/** the box round the three wherever they are in their lives (their stickers' white edges): the page's bubbles and badges keep clear of
 * it (StaffWords' marks), one still box rather than three on the move (a badge would hop about after them) */
export const ZZ_ALL = (() => {
  const z: Zz = { x: 0, y: 0, size: 0, fade: 0 }, box = { l: Infinity, b: Infinity, r: -Infinity, t: -Infinity }
  for (let k = 0; k <= 1000; k++) {
    zzAt(k / 1000, z)
    const hw = (ZZ_BOX.w * z.size) / 2, hh = (ZZ_BOX.h * z.size) / 2
    box.l = Math.min(box.l, z.x - hw); box.r = Math.max(box.r, z.x + hw)
    box.b = Math.min(box.b, z.y - hh); box.t = Math.max(box.t, z.y + hh)
  }
  return box
})()
