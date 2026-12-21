// (item 1809, the owner's 「可以的話縮放帶點物理，像是mac滑鼠滾軸那樣的感覺，微微的力道要控制好，符合feedback。」) The wheel's zoom with a little weight to it:
// each notch gives the view a push, it glides on and comes to rest by friction, as a page does under a Mac's mouse. It was eased to a goal set by
// each notch: off at its quickest at once and there in a third of a second, stopped dead at its ends. Pure, in the logarithm of how far the
// camera stands from what it's looking at (a push as strong near as far), the same at any frame rate. Pushed on while it's still going (a flick
// of the wheel), it carries further; pushed the other way it's braked first, then goes; the mouse pressed, it stops where it is; run into as near
// or as far as it goes, it gives a hair past it and comes back: the end felt, not a wall.
export const GLIDE = {
  /** how far one notch (100 px of wheel) brings it in the end, as a logarithm: 11% */
  notch: 0.115,
  /** (s) how long its going lasts: down to a third in this, to a tenth in 2.3 of it */
  carry: 0.22,
  /** (s) a push given over about this, not all in one frame */
  take: 0.03,
  /** how much further a push carries given while it's going at `quick` (a second, logarithm) or more */
  flick: 0.5, quick: 1.2,
  /** what's left of its going as it's pushed the other way */
  brake: 0.15,
  /** how far past its ends it can go (logarithm), and how quickly it's brought back (1/s, no swinging) */
  give: 0.05, spring: 15,
  /** the most it goes at (a second, logarithm) */
  most: 3,
} as const

/** how quickly it's going (logarithm a second; + further off), what's still to be given it of the pushes, whether it's going at all */
export type Glide = { v: number; due: number; on: boolean }
export const newGlide = (): Glide => ({ v: 0, due: 0, on: false })
export function stopGlide(g: Glide) { g.v = 0; g.due = 0; g.on = false }

/** the wheel turned by `dy` px (+ away: further off), `gain` times as strong */
export function pushGlide(g: Glide, dy: number, gain = 1) {
  if (!dy) return
  const by = (dy / 100) * GLIDE.notch * gain
  if (by * (g.v + g.due) < 0) { g.v *= GLIDE.brake; g.due *= GLIDE.brake }
  g.due += by * (1 + GLIDE.flick * Math.min(1, Math.abs(g.v) / GLIDE.quick))
  g.on = true
}

/** pressed: it stops where it is; but past one of its ends, only what's still to come of the pushes is dropped, and it comes back as it was going to */
export function haltGlide(g: Glide, dist: number, near: number, far: number) {
  if (dist >= near && dist <= far) stopGlide(g)
  else { g.due = 0; g.on = true }
}

/** how far a wheel event's turned it, in the page's px: a mouse's notches (whole steps of 120 in `wheelDeltaY`, whatever the system's lines and the
 * screen's scale make of them in `deltaY`) 100 each; a trackpad's, or a smooth wheel's, as they come; lines and pages as so many px */
export function wheelPx(e: { deltaY: number; deltaMode: number; wheelDeltaY?: number }) {
  const w = e.wheelDeltaY
  if (w && w % 120 === 0) return (-w / 120) * 100
  return e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY
}

const STEP = 1 / 240
/** how far off it stands `dt` s on, from `dist`, not nearer than `near` nor further than `far` but for the give at its ends */
export function stepGlide(g: Glide, dist: number, near: number, far: number, dt: number) {
  const lo = Math.log(near), hi = Math.max(lo, Math.log(far))
  let s = Math.log(dist)
  const n = Math.max(1, Math.ceil(Math.min(dt, 0.25) / STEP)), h = Math.min(dt, 0.25) / n
  for (let i = 0; i < n && h > 0; i++) {
    const past = s < lo ? s - lo : s > hi ? s - hi : 0
    // (at its end, and pushed on against it: a quarter as strong)
    const given = g.due * (1 - Math.exp(-h / GLIDE.take))
    g.due -= given
    g.v = Math.max(-GLIDE.most, Math.min(GLIDE.most, g.v + (given / GLIDE.carry) * (past * given > 0 ? 0.25 : 1)))
    if (past) g.v += (-GLIDE.spring * GLIDE.spring * past - 2 * GLIDE.spring * g.v) * h
    else g.v *= Math.exp(-h / GLIDE.carry)
    s += g.v * h
    if (s < lo - GLIDE.give) { s = lo - GLIDE.give; g.v = Math.max(0, g.v) }
    if (s > hi + GLIDE.give) { s = hi + GLIDE.give; g.v = Math.min(0, g.v) }
  }
  const out = s < lo ? s - lo : s > hi ? s - hi : 0
  if (Math.abs(g.v) < 0.006 && Math.abs(g.due) < 1e-4 && Math.abs(out) < 4e-4) { stopGlide(g); s -= out }
  return Math.exp(s)
}
/** all of it at once (someone who's asked for less motion) */
export function endGlide(g: Glide, dist: number, near: number, far: number) {
  const s = Math.log(dist) + g.due + g.v * GLIDE.carry
  stopGlide(g)
  return Math.exp(Math.max(Math.log(near), Math.min(Math.max(Math.log(near), Math.log(far)), s)))
}
