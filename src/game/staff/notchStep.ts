// (item 1404) The low wooden step in the owner's notch at the fire, under his place: how high he stands on it, going out over its edge and coming
// home up it. Each way of his out of his place had its own go at it: to the till, to his futon and to a cat he was down on the floor 0.37 out, 0.2
// short of the step's edge, his round bottom in it; home from the till he walked in on the floor, in the step to his middle, and was up on it
// in the last frame, 0.09 at once. One rule for them all now, by where he is. Pure.
import { soleUp } from './doorSteps'

/** the step, from his place's middle (his own frame's measure): how far out its edge is, half how wide it is (from wall to wall across the
 * notch), how high its top is over the floor */
export type NotchStep = { to: number; half: number; h: number }

/**
 * The lowest he can stand with none of his round bottom (doorSteps' soleUp) in the step, `out` along his way out of the notch from his place and
 * `side` across it: up on it till the flat of his bottom's past its edge, then down as the rest of it clears it; far under the floor anywhere
 * else (so: no lower than this, else as high as his way has him). `unit`: how long his measure is in the bar's units (soleUp's)
 */
export function notchStepY(step: NotchStep, out: number, side: number, unit: number) {
  const gap = Math.hypot(Math.max(0, out - step.to), Math.max(0, Math.abs(side) - step.half))
  return step.h - soleUp(gap * unit) / unit
}
