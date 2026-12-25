// (item 1704, the owner's 「廚餘桶要有腳踏板，人在互動的時候需要有。」) the food waste drum's foot pedal and what it works: a lever on one pivot
// inside the stand the pail's in, the pedal on its front end before the stand; on its back end a rod, up inside the post behind the pail to
// the lid's arm, a hand's breadth in from the hinge (item 1930: it was a lever and a rod each side, bare round the drum). The pedal trodden
// down, the lever's back end comes up, the rod pushes the arm up and the lid's turned open about its hinge: as far as the pedal's down, so
// far the lid's up. All in the drum's
// model's frame (metres, y up, its front toward +z, its foot's middle at the origin), as blender/fooddrum.py builds them; the lid's angle as
// the game turns it (about x, open is less than 0), the pedal's the same way (trodden down is more than 0: its front down, its back up).

/** the lever's pivot (its axle across, y up, z along), how far forward of it the pedal's middle is and its front edge, how far back the
 * lever's end (the rod's foot pin) is; the lid's hinge line; the rod's pin in its arm, the lid shut; how far it's opened trodden right down */
export const DRUM_PEDAL = {
  pivot: { y: 0.092, z: 0.06 },
  front: 0.255, edge: 0.325, back: 0.342,
  hinge: { y: 0.628, z: -0.318 },
  tab: { y: 0.606, z: -0.28 },
  /** the lid's turn trodden right down (80 degrees: a pedal bin's lid stands short of upright, falling shut when let go) */
  open: 1.4,
  /** the pedal's underside at its front edge, shut; its tread, over the lever's line */
  under: 0.082, tread: 0.011,
}

type YZ = { y: number; z: number }
/** the lid's pin with the lid turned `a` */
export function tabAt(a: number): YZ {
  const P = DRUM_PEDAL, y = P.tab.y - P.hinge.y, z = P.tab.z - P.hinge.z
  return { y: P.hinge.y + y * Math.cos(a) - z * Math.sin(a), z: P.hinge.z + y * Math.sin(a) + z * Math.cos(a) }
}
/** the lever's back end (the rod's foot pin) with the pedal trodden `t` */
export function leverEnd(t: number): YZ {
  const P = DRUM_PEDAL
  return { y: P.pivot.y + P.back * Math.sin(t), z: P.pivot.z - P.back * Math.cos(t) }
}
/** the rod's length: from the lever's end to the lid's pin, shut */
export const ROD_LEN = (() => { const e = leverEnd(0), t = tabAt(0); return Math.hypot(t.y - e.y, t.z - e.z) })()

const gap = (a: number, t: number) => { const e = leverEnd(t), p = tabAt(a); return Math.hypot(p.y - e.y, p.z - e.z) - ROD_LEN }
/** how far the pedal's trodden down (radians) with the lid turned `a` (the rod keeps its length: one pedal for each lid) */
export function pedalFor(a: number): number {
  if (a >= 0) return 0
  let lo = 0, hi = 0.6
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (gap(a, m) > 0) lo = m; else hi = m }
  return (lo + hi) / 2
}
/** the lid's turn with the pedal trodden `t` down (the other way round) */
export function lidFor(t: number): number {
  if (t <= 0) return 0
  let lo = -DRUM_PEDAL.open * 1.2, hi = 0
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (pedalFor(m) > t) lo = m; else hi = m }
  return (lo + hi) / 2
}
/** the pedal trodden right down */
export const PEDAL_DOWN = pedalFor(-DRUM_PEDAL.open)
/** the rod with the lid turned `a`: its foot pin, and its turn about x off straight up (toward +z more than 0), as three turns it */
export function rodAt(a: number): { y: number; z: number; tilt: number } {
  const e = leverEnd(pedalFor(a)), p = tabAt(a)
  return { y: e.y, z: e.z, tilt: Math.atan2(p.z - e.z, p.y - e.y) }
}
/** the pedal's front edge's underside, trodden `t` down: off the ground always */
export const pedalUnder = (t: number) => DRUM_PEDAL.under - DRUM_PEDAL.edge * Math.sin(t)
