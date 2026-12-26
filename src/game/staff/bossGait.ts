// (item 1441) The owner's waddle, by how far he goes: up at each step, rocked from one side to the other, squashed a little as he comes down, his
// walk's and his run's; eased in as he sets off and out as he stops, as the staff's is (scene/people/StaffFigure's `walk`) and his stand-in's
// (guestbar/ownerWalker). On or off with whether he was moving, he dropped all he was up by in the frame he stopped, and jumped up as much
// setting off: up to 5.9 cm walking, 9.2 running (his head's top up to 11.8, squashed as he was too), his rock gone with it. And his step was
// counted off how far he'd ever gone, at his walk's rate or his run's: changing from one to the other put him at another part of it.
// And how much higher he stands leant into his run, for the front of his round foot to be on the floor, not in it. Pure; his own frame's units
// (1.68 of the world's).

/** his walk's and his run's: how many steps a unit he goes; how far up at each; how far he rocks to a side (radians) */
const STEPS = [3.4, 2.6] as const, BOB = [0.035, 0.055] as const, ROCK = [0.09, 0.13] as const
/** how much of his height he's squashed by as he comes down on each */
const SQUASH = 0.04
/** how fast he walks (units a second); faster than `RUN_FROM` he runs */
export const WALK_SPEED = 0.9, RUN_FROM = 1
/** how far he's leant into his walk and his run (radians); how far his hands swing in each, that much of it up as they come forward, and held that much higher
 * running */
export const LEANT = [0.09, 0.26] as const
const SWING = [0.08, 0.13] as const, SWING_UP = 0.6, RUN_UP = 0.05
/** from this fast on it's the whole of his waddle, slower less of it (the staff's 0.6 of the world's a second); how quickly it comes and goes (a
 * second, theirs too: in the frame he stops he comes down 0.8 cm at the most walking, 1.2 running, about what he does in any frame going along) */
const FULL = 0.36, EASE = 8

/** how far through his steps he is (radians, half a turn a step); how much he's walking (0 stood .. 1); how much of that's his run's */
export type Gait = { ph: number; walk: number; run: number }
export const newGait = (): Gait => ({ ph: 0, walk: 0, run: 0 })
const of = (a: readonly [number, number], g: Gait) => a[0] + (a[1] - a[0]) * g.run

/** a frame of it, `dt` seconds: gone `went` in it, at `speed` (units a second; 0, stood: his step left where it is as the rest of it goes) */
export function gaitStep(g: Gait, went: number, speed: number, dt: number) {
  const k = Math.min(1, dt * EASE)
  g.walk += (Math.min(1, speed / FULL) - g.walk) * k
  if (speed > 0) g.run += ((speed > RUN_FROM ? 1 : 0) - g.run) * k
  g.ph += went * of(STEPS, g) * Math.PI
}
/** how far up he is by it now */
export const bobOf = (g: Gait) => Math.abs(Math.sin(g.ph)) * of(BOB, g) * g.walk
/** how far he's rocked to a side (radians) */
export const rockOf = (g: Gait) => Math.sin(g.ph) * of(ROCK, g) * g.walk
/** where his hand's swung to by it, from as it hangs: `side` 1 his +x one, -1 the other */
export function handSwing(out: { set: (x: number, y: number, z: number) => unknown }, g: Gait, side: 1 | -1, run: boolean) {
  const on = side * Math.sin(g.ph) * SWING[run ? 1 : 0]
  out.set(0, Math.max(0, on) * SWING_UP + (run ? RUN_UP : 0), on)
}
/** how much of his height he's squashed by */
export const squashOf = (g: Gait) => Math.abs(Math.cos(g.ph)) * SQUASH * g.walk

/**
 * His round foot (a daruma's, no legs) underneath: the points that stand out of it, so far out from its middle, so high (the same all round), as
 * measured (tests/e2e/_gait1441.mjs outside git; stairWay's STAIR_HEEL is the ball round them). Leant a little he's on the flat of its middle;
 * past 0.12 the first of them comes down under it
 */
export const FOOT = [[0.08, 0.0099], [0.155, 0.0372], [0.21, 0.0868]] as const
/**
 * How much higher than his feet's height he has to stand, leant `lean` forward and rocked `rock` to a side (radians, as three turns about x and
 * z), `wide` and `tall` times his own size, for none of his foot to be in the floor. Turned about its middle and no more, its front went up to
 * 2 cm into the floor each time he came down running, and as he stopped, leant still. His bob's enough of it most of the way: whichever's the
 * more. Leant back, none: that's only by the stair with his futon (stairWay's heelLift)
 */
export function footLift(lean: number, rock: number, wide: number, tall: number) {
  if (lean <= 0) return 0
  const up = Math.cos(lean) * Math.cos(rock), out = Math.sqrt(Math.max(0, 1 - up * up))
  let lift = 0
  for (const [d, y] of FOOT) lift = Math.max(lift, d * wide * out - y * tall * up)
  return lift
}
