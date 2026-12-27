/**
 * The yard behind the shop as a stray cat goes through it (item 1976, the owner's 「將垃圾桶往後院移動」): the bins one sniffs at and the dumpster whose
 * lids another sits on (items 1192, 1367) went there from before the shop, and some of the cats go by there now. Its street is game/world/strayCats'
 * with the floor turned half round (x along the back from the building's right end to its left, z out from the house to the lane): its way, its leaps
 * onto the lids and which way it faces are all as at the front, only the group it's drawn in turned round (guestbar/strayCat). As many still come by the
 * front as did (yardGap); with the view on the yard, most of them there. No eave there: caught in the rain it's off round a corner. Pure.
 */
import type { Rect } from './groundLayout'
import type { PuddleWater } from './puddles'
import { CRATES, SLAB_Y, paperRects, type YardPlan } from './yard'
import { lidAt, perchSpots, type LidModel } from './catPlay'
import { CAT_COATS, DOOR_CLEAR, STOP_GAP, STOP_SECS, THIRD, THIRD_DO, stopReach, type CatStop, type CatStopKind, type CatStreet, type CatVisit } from './strayCats'

/** of the visits, how many are to the yard: with the view elsewhere, and with it on the yard */
export const YARD_SHARE = { away: 0.35, seen: 0.75 } as const
/** whether one's to the yard (`rnd` 0..1); `seen`: the view's on it, from behind the house */
export const toYard = (rnd: number, seen: boolean) => rnd < (seen ? YARD_SHARE.seen : YARD_SHARE.away)
/** how long till the next one (the game's minutes: strayCats' catGap), shorter for the ones to the yard: as many by the front as before */
export const yardGap = (gap: number) => gap * (1 - YARD_SHARE.away)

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
 * whole ground's square, `meter` the water meter's ground, the dumpster's lids as its model has them at `scale`, the earth's height */
export function yardStreet(p: YardPlan, o: { sides: readonly [number, number]; all: Rect; meter: Rect | null; lids: LidModel; scale: number; earth: number }): YardStreet {
  const { dumpster: D, cart: C, drum: F } = p.boxes, edge = p.steps.edges[p.steps.edges.length - 1], front = -D[1]
  const pole = p.lamp.pole, [w0, w1] = p.wall.z, paper = paperRects(p)
  const nose = (b: Rect, share: number): YardNose => ({ x: [-b[2] + NOSE_IN, -b[0] - NOSE_IN], front: -b[1], share })
  const stuff: Rect[] = [[p.steps.x[0], edge, p.steps.x[1], 0], D, C, F, [p.crates.x[0], p.crates.back - CRATES.deep, p.crates.x[1], 0],
    // (item 2011: the cardboard's corner and the roof's posts, where the pots stood)
    paper.pile, paper.box, paper.den, ...paper.posts, ...(o.meter ? [o.meter] : []), ...p.wall.runs.map(([a, b]) => [a, w0, b, w1] as Rect),
    [pole[0] - 0.05, pole[1] - 0.05, pole[0] + 0.05, pole[1] + 0.05]]
  const backZ = -p.door.outside - 1.0, foot = -p.foot.back
  return {
    laneZ: -p.lane, curbZ: front, sideX: [-o.sides[1], -o.sides[0]], backZ, round: 0.2, door: [-p.steps.x[1], -p.steps.x[0]], bins: [-F[2], -D[0]], sniffZ: front + NOSE_OUT,
    steps: null, dry: null, lid: lidAt(o.lids, [-p.dumpster[0], SLAB_Y, -p.dumpster[1]], o.scale), front: -p.door.outside,
    noses: [nose(F, 0.45), nose(C, 0.25), nose(D, 0.3)],
    ground: (x, z) => (p.slab.some((r) => -x >= r[0] && -x <= r[2] && -z >= r[1] && -z <= r[3]) ? SLAB_Y : o.earth),
    walkable: (X, Z) => {
      const x = -X, z = -Z
      if (Z < backZ || x < o.all[0] + KEEP || x > o.all[2] - KEEP || z < o.all[1] + KEEP) return false
      if (Z < foot + KEEP) return Math.min(Math.abs(x - o.sides[0]), Math.abs(x - o.sides[1])) < STRIP
      return !stuff.some((r) => x > r[0] - KEEP && x < r[2] + KEEP && z > r[1] - KEEP && z < r[3] + KEEP)
    },
  }
}

/** of the visits to the yard, how many go up to the bins, how many of those up onto the dumpster's lids, and how many sit a while before the back door's
 * steps, looking up at the door the leftovers come out by */
export const YARD_DO = { bins: 0.8, perch: 0.5, sit: 0.3 } as const
const span = (rnd: () => number, [a, b]: readonly [number, number]) => a + rnd() * (b - a)
const pick = <T,>(rnd: () => number, xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]

/** a visit to the yard: in by the earth along one end of the building, along the lane and out by the other (or back from its last stop), stopping twice at most: up on the
 * dumpster's lids or a sniff at one of the bins, sat before the back door's steps, or a groom, a look round, a leaf played with or a roll on the
 * concrete (clear of the steps, the stock keeper's way) */
export function planYardVisit(rnd: () => number, st: YardStreet): CatVisit {
  const coat = pick(rnd, CAT_COATS)
  const from: 0 | 1 = rnd() < 0.5 ? 0 : 1, over: 0 | 1 = from === 0 ? 1 : 0, back = rnd() >= 0.7
  const lo = st.sideX[0] + st.round, hi = st.sideX[1] - st.round, [d0, d1] = st.door
  const stops: CatStop[] = []
  if (rnd() < YARD_DO.bins) {
    const spots = st.lid ? perchSpots(st.lid) : []
    if (spots.length && rnd() < YARD_DO.perch) stops.push({ kind: 'perch', x: pick(rnd, spots), secs: span(rnd, STOP_SECS.perch) })
    else {
      let r = rnd() * st.noses.reduce((s, n) => s + n.share, 0), i = 0
      while (i < st.noses.length - 1 && r >= st.noses[i].share) r -= st.noses[i++].share
      const n = st.noses[i]
      stops.push({ kind: 'sniff', x: span(rnd, n.x), z: n.front + NOSE_OUT, secs: span(rnd, STOP_SECS.sniff) })
    }
  }
  if (rnd() < YARD_DO.sit) stops.push({ kind: 'sit', x: d0 + (0.25 + 0.5 * rnd()) * (d1 - d0), secs: span(rnd, STOP_SECS.sit) })
  if (stops.length < 2) {
    const r = rnd(), kind: CatStopKind = r < THIRD.groom ? 'groom' : r < THIRD.look ? 'look' : r < THIRD.play ? 'play' : 'roll'
    const [below, above] = stopReach(kind, from)
    // (the stretch it takes clear of the ends' corners, of the steps and of the stop before it or after it: tried a few times, else none)
    if (rnd() < (THIRD_DO[kind] ?? 0)) for (let k = 0; k < 8; k++) {
      const x = span(rnd, [lo + 0.2 + below, hi - 0.2 - above]), a = x - below, b = x + above
      if (b > d0 - DOOR_CLEAR && a < d1 + DOOR_CLEAR) continue
      if (stops.some((s) => s.x > a - STOP_GAP && s.x < b + STOP_GAP)) continue
      stops.push({ kind, x, secs: span(rnd, STOP_SECS[kind]) })
      break
    }
  }
  stops.sort((a, b) => (from === 0 ? a.x - b.x : b.x - a.x))
  const turn = back && stops.length ? stops[stops.length - 1].x : null
  return { coat, from, to: turn === null ? over : from, stops, turn, yard: true }
}

/** the puddles' water (the floor's frame) as the yard's street has it: turned half round with it */
export const turnedWater = (water: readonly PuddleWater[]): PuddleWater[] => water.map((w) => ({ x: -w.x, z: -w.z, hx: w.hx, hz: w.hz, turn: w.turn }))
