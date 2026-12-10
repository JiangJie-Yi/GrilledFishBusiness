// (item 1430) The owner's way down the steps out of the door and up them again (out to a cat at it, or to light the stone lantern: bossBed's
// BOSS_BED.cat): how high he stands along it. His points' heights were each the floor's right under his middle, a point every 0.05: his middle
// past a step's edge, he was down the whole of it within 0.05, his back still over it (coming home, his front into the next one up): his skirt
// and his feet up to 0.16 in the stone. Pure.
//
// The way in's own frame and units (shops/grill/bar's doorAt, half the world's): `z` out to the street, heights over the room's floor.

/** a stretch of what's underfoot on his way out: how far out it reaches (from where the one before it ends), how high its top is */
export type Tread = { to: number; top: number }
/** the gravel bed between the lower step and its curb: from where to where; how far out he turns along it for what's on it (the lantern), his
 * round bottom clear of the step and of the curb both; how near to where he'll stand there he keeps to that; and how high the stepping stone
 * in it is (guestbar/ground's STEP_TOP), 0.0085 over where he walks, just under the lowest of him */
export const BED = { from: 0.879, to: 1.289, turn: 1.13, near: 0.2, stone: -0.4415 } as const
/**
 * What's underfoot on his way out, as drawn there (every face of it laid on a grid of 0.001: tests/e2e/_edges1430.mjs outside git): the room's floor
 * to the lip of the beam it ends in over the genkan; the genkan, as high as its rug (its stones 0.006 lower), to its door's rail; its sill,
 * and the band of stone under that; the two stone steps; the gravel bed; its curb (the highest of its stones); the street's earth. The same
 * steps as bar's genkanY has for everyone (tests/bdd/door-steps holds the two together), each edge where it's drawn (genkanY's are 0.024
 * nearer in), and what it leaves out: the sill, the curb
 */
export const DOOR_TREADS: readonly Tread[] = [
  { to: -0.833, top: 0 },
  { to: 0.43, top: -0.086 },
  { to: 0.459, top: -0.096 },
  { to: 0.472, top: -0.116 },
  { to: 0.669, top: -0.228 },
  { to: BED.from, top: -0.3405 },
  { to: BED.to, top: -0.45 },
  { to: 1.339, top: -0.4155 },
  { to: Infinity, top: -0.462 },
]

/**
 * His round bottom (a daruma's: no legs), going over them upright: how far up off where he stands it is, so far from under his middle ([how
 * far, how far up]; further out than the last of them, on up at LIFT). 0.002 to 0.004 under the lowest it's before him or behind him at any moment
 * of his waddle, his own figure's and his stand-in's (tests/e2e/_shape1430.mjs outside git; tests/bdd/door-steps has them as measured)
 */
const SOLE: readonly (readonly [number, number])[] = [[0.06, 0], [0.08, 0.005], [0.14, 0.023], [0.19, 0.063]]
/** how steep his hop up a step or down it is at the most (how far up, over how far along) */
const LIFT = 2.4
/** of his bob as he waddles, what's left him over them (each step's his hop): what his rock to one side takes off under him there */
export const STEPS_BOB = 0.4
/** how far up off where he stands his bottom is, `d` from under his middle */
export function soleUp(d: number) {
  let a = SOLE[0]
  if (d <= a[0]) return 0
  for (const b of SOLE) {
    if (d <= b[0]) return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])
    a = b
  }
  return a[1] + (d - a[0]) * LIFT
}

/**
 * How high he stands so far out on his way: as low as his bottom lets him be with none of it in what's under it, so always rested on one of
 * them. Going down, on the step behind him till his back's off its edge, then down to the next; coming home the same backwards: up on the
 * next before his middle's there, as his front comes to it
 */
export function doorStepY(z: number) {
  let y = -Infinity, from = -Infinity
  for (const t of DOOR_TREADS) {
    y = Math.max(y, t.top - soleUp(Math.max(0, from - z, z - t.to)))
    from = t.to
  }
  return y
}

/**
 * His soft shadow over them: how far he is over what's right under his middle, so far out and standing `y` high (between two steps he rests on
 * the higher, the lower up to the whole of a step under him), so how far under his feet his shadow lies, on it. At his feet, it lay flat in
 * mid-air over the lower one. In the gravel bed, as high as the stepping stone in it (a little over his feet: at them, it was under the stone as
 * he went over that), and over the bed's curb too (the curb a quarter as wide as it: on that, most of it would hang over either side); past it,
 * on the `street` as high as it is under him (its earth, the stepping stone; not given, he's on it); none in the room (the kitchen's floor's
 * higher)
 */
export function overTread(z: number, y: number, street = y) {
  const i = DOOR_TREADS.findIndex((t) => z < t.to), curb = DOOR_TREADS.length - 2
  if (i <= 0) return 0
  return i === curb - 1 || i === curb ? y - BED.stone : Math.max(0, y - (i > curb ? street : DOOR_TREADS[i].top))
}
/** and how big it is, that far under him, of its size at his feet: less the higher he is (as the cat's in its jump, guestbar/strayCat) */
export const shadeSize = (over: number) => 1 / (1 + 5 * Math.max(0, over))
