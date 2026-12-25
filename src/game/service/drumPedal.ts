// (item 1704, the owner's 「廚餘桶要有腳踏板，人在互動的時候需要有。」) the food waste drum's foot pedal and its lid: a lever on one pivot under the
// pail's floor, the pedal on its front end out of a notch in the pail's foot (item 1937, the owner's 「廚餘桶有踏板很好，但下面的輪子與背後的推把可以不用，
// 且設計不自然。」: no stand, casters or post any more); its back end pushes a rod up inside the pail's double wall, out of sight, against the lid's
// arm just before its hinge. The pedal trodden down, the lever's back end comes up, the arm with it and the lid's turned open about its hinge:
// as far as the pedal's down, so far the lid's up. All in the drum's model's frame (metres, y up, its front toward +z, its foot's middle at the
// origin), as blender/fooddrum.py builds them; the lid's angle as the game turns it (about x, open is less than 0), the pedal's the same way
// (trodden down is more than 0: its front down, its back up).

/** the lever's pivot (its axle across, y up, z along), how far forward of it the tread's middle is and its front edge, how far back the
 * lever's end (the rod's foot) is; the lid's hinge line; where the rod pushes its arm, from the hinge (up, forward), the lid shut; how far
 * it's opened trodden right down */
export const DRUM_PEDAL = {
  pivot: { y: 0.058, z: 0.03 },
  front: 0.234, edge: 0.276, back: 0.2,
  hinge: { y: 0.628, z: -0.3 },
  push: { y: -0.011, z: 0.017 },
  /** the lid's turn trodden right down (80 degrees: a pedal bin's lid stands short of upright, falling shut when let go) */
  open: 1.4,
  /** the pedal's underside at its front edge, shut; its tread, over the lever's line */
  under: 0.048, tread: 0.011,
}

const REACH = Math.hypot(DRUM_PEDAL.push.y, DRUM_PEDAL.push.z), FROM = Math.atan2(DRUM_PEDAL.push.y, DRUM_PEDAL.push.z)
/** how far down the pedal's trodden (radians) with the lid turned `a`: the lever's end up as far as the lid's arm is where it's pushed */
export function pedalFor(a: number): number {
  return a >= 0 ? 0 : Math.asin((REACH * (Math.sin(FROM - a) - Math.sin(FROM))) / DRUM_PEDAL.back)
}
/** the lid's turn with the pedal trodden `t` down (the other way round) */
export function lidFor(t: number): number {
  return t <= 0 ? 0 : FROM - Math.asin(Math.min(1, Math.sin(FROM) + (DRUM_PEDAL.back * Math.sin(t)) / REACH))
}
/** the pedal trodden right down */
export const PEDAL_DOWN = pedalFor(-DRUM_PEDAL.open)
/** the pedal's front edge's underside, trodden `t` down: off the ground always */
export const pedalUnder = (t: number) => DRUM_PEDAL.under - DRUM_PEDAL.edge * Math.sin(t)
