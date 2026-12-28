/**
 * The yard behind the shop as a stray cat goes through it (item 1976, the owner's 「將垃圾桶往後院移動」): the bins one sniffs at and the dumpster whose
 * lids another sits on (items 1192, 1367) went there from before the shop, and some of the cats go by there now. Its street is game/world/strayCats'
 * with the floor turned half round (x along the back from the building's right end to its left, z out from the house to the lane): its way, its leaps
 * onto the lids and which way it faces are all as at the front, only the group it's drawn in turned round (guestbar/strayCat). (Item 2010) It lives there now: what it does there
 * and its ways about it are game/world/catHome's. Pure.
 */
import type { Rect } from './groundLayout'
import type { PuddleWater } from './puddles'
import { CRATES, PAPER_PUT, SLAB_Y, movedPaper, paperRects, type PaperMove, type YardPlan } from './yard'
import { lidAt, type LidModel } from './catPlay'
import type { CatStreet } from './strayCats'

/** something sniffed at: its stretch along the back, its front, and its share of the sniffs (the leftovers' drum the most) */
export type YardNose = { x: [number, number]; front: number; share: number }
export type YardStreet = CatStreet & { noses: readonly YardNose[]; ground: (x: number, z: number) => number; walkable: (x: number, z: number) => boolean }
/** how far out from what it sniffs at it stands (its nose at it), as at the front; how far in from its ends it's sniffed at */
export const NOSE_OUT = 0.19
const NOSE_IN = 0.12
/** how far from the walls, the steps, the bins and the ground's edge it can be stood (guestbar/ground's WALK_EDGE); how far either side of the strips' lines by the
 * building's ends */
const KEEP = 0.03, STRIP = 0.13

/** the yard's street: `sides` the lines along the earth by the building's two ends (the floor's x, its left end's first: the front street's sideX), `all` the
 * whole ground's square, `meter` the water meter's ground, the dumpster's lids as its model has them at `scale`, the earth's height, how far round along the strips its ways go to the
 * front (`front`, this street's z; none: a little way in from the house's back); (item 2010) where the cardboard's been moved to in the shop's editor (`paper`) */
export function yardStreet(p: YardPlan, o: { sides: readonly [number, number]; all: Rect; meter: Rect | null; lids: LidModel; scale: number; earth: number; front?: number; paper?: PaperMove }): YardStreet {
  const { dumpster: D, cart: C, drum: F } = p.boxes, edge = p.steps.edges[p.steps.edges.length - 1], front = -D[1]
  const pole = p.lamp.pole, [w0, w1] = p.wall.z, paper = paperRects(p), put = o.paper ?? PAPER_PUT
  const nose = (b: Rect, share: number): YardNose => ({ x: [-b[2] + NOSE_IN, -b[0] - NOSE_IN], front: -b[1], share })
  const stuff: Rect[] = [[p.steps.x[0], edge, p.steps.x[1], 0], D, C, F, [p.crates.x[0], p.crates.back - CRATES.deep, p.crates.x[1], 0],
    // (item 2011: the cardboard's corner and the roof's posts, where the pots stood)
    movedPaper(p, paper.pile, put), paper.box, movedPaper(p, paper.den, put), ...paper.posts, ...(o.meter ? [o.meter] : []), ...p.wall.runs.map(([a, b]) => [a, w0, b, w1] as Rect),
    [pole[0] - 0.05, pole[1] - 0.05, pole[0] + 0.05, pole[1] + 0.05]]
  const backZ = -p.door.outside - 1.0, foot = -p.foot.back
  return {
    laneZ: -p.lane, curbZ: front, sideX: [-o.sides[1], -o.sides[0]], backZ, round: 0.2, door: [-p.steps.x[1], -p.steps.x[0]], bins: [-F[2], -D[0]], sniffZ: front + NOSE_OUT,
    steps: null, dry: null, lid: lidAt(o.lids, [-p.dumpster[0], SLAB_Y, -p.dumpster[1]], o.scale), front: -p.door.outside,
    noses: [nose(F, 0.45), nose(C, 0.25), nose(D, 0.3)],
    ground: (x, z) => (p.slab.some((r) => -x >= r[0] && -x <= r[2] && -z >= r[1] && -z <= r[3]) ? SLAB_Y : o.earth),
    walkable: (X, Z) => {
      const x = -X, z = -Z
      if (Z < (o.front ?? backZ) || x < o.all[0] + KEEP || x > o.all[2] - KEEP || z < o.all[1] + KEEP) return false
      if (Z < foot + KEEP) return Math.min(Math.abs(x - o.sides[0]), Math.abs(x - o.sides[1])) < STRIP
      return !stuff.some((r) => x > r[0] - KEEP && x < r[2] + KEEP && z > r[1] - KEEP && z < r[3] + KEEP)
    },
  }
}

/** the puddles' water (the floor's frame) as the yard's street has it: turned half round with it */
export const turnedWater = (water: readonly PuddleWater[]): PuddleWater[] => water.map((w) => ({ x: -w.x, z: -w.z, hx: w.hx, hz: w.hz, turn: w.turn }))
