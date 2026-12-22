/**
 * What lies in the sink's basin, and where (item 1831: the customers' plates made to the food, the long one 39 cm and the platter 41 by 24.5, in
 * a basin 44.6 by 40.2). The plates lie in it along the counter, the servers' stack before its middle, where the tap's stream still falls on
 * every kind of plate; everything small in one row along its back: the rice bowls and the soup bowls in its two corners, the soaking pot, the soy
 * dishes and the rests between them. (Until then the bowls stood in its two front corners, where a long plate lies now, and the pot and the
 * dishes in its back ones.) In the basin's own frame (blender/sink.py's SinkBasin): x along the counter, z out to its front, from its middle.
 */
import { PLATE_DIMS, type PlateKind } from './plateSize'

/** the basin inside its walls (tests/e2e/_basin601.mjs, and again off its mesh by height: upright from 1.5 cm over its floor): half its length
 * and its depth, its corners' round, its floor under its middle */
export const BASIN = { x: 0.31, z: 0.28, round: 0.05, floor: -0.08 }
/** how many of the bar's metres one of its units is, as the sink stands in the shop (its place there measured by the frame that draws it:
 * GuestBar3D's sinkWareAt) */
export const BASIN_K = 0.7187
/** where each thing's middle is (`rest`: the first rest's, the next beside it, two a layer) */
export const BASIN_AT = {
  plates: [0, 0.07], rice: [-0.225, -0.195], pot: [-0.085, -0.2], dish: [0.045, -0.2], rest: [0.1221, -0.2], soup: [0.225, -0.195],
} as const
/** how far apart two rests lie side by side, and how much higher the next two (the bar's metres: 4.5 cm by 1.24, 0.93 tall) */
export const BASIN_REST = { gap: 0.0135, layer: 0.0096, per: 2 }
/** the line the small things' row keeps behind, and how far off a wall a plate let go in the basin is kept */
const ROW = -0.115, AIR = 0.012
/** a place in the basin for a plate let go of over it: where it was, kept off its walls and off the row along its back, its long side along the
 * counter (`k`: the bar's metres to one of its units) */
export function plateInBasin(kind: PlateKind, x: number, z: number, k = BASIN_K): [number, number] {
  const mx = Math.max(0, BASIN.x - AIR - PLATE_DIMS[kind].l / 2 / k), w = PLATE_DIMS[kind].w / 2 / k, lo = ROW + w, hi = Math.max(lo, BASIN.z - AIR - w)
  return [Math.min(mx, Math.max(-mx, x)), Math.min(hi, Math.max(lo, z))]
}
