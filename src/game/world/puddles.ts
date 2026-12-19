import { businessDay, rainAt, weatherOf } from '@/game/world/weather'

/**
 * The ground round the shop after rain (item 752, the owner's 「下過雨後還會有水坑」): its earth darkens as it's rained on and dries again over
 * a couple of hours; its puddles fill as the rain goes on, slower, and go on standing a good while after it's stopped, drying slower by night
 * than by day. Worked out for any moment of the clock from the weather before it (game/weather's showers, a rain day's all-day rain into the
 * next noon), in steps of STEP minutes over the LOOK_BACK before it: the same answer however the clock got there (a skip to the next day
 * too), and nothing kept.
 *
 * (Item 1341, the owner's 「下雨後應該會有水坑」, said again: a rain day's puddles were gone by three the next afternoon, before the shop
 * opened, and a shower's within a few hours; the owner, in the shop from its opening, never saw any after the rain.) A long rain fills
 * them deeper than they show (PUDDLE_DEEP): a deep one stands full a while after the rain's stopped before it starts to shrink; and they
 * dry slower (PUDDLE_DRY), as standing water does with no sun on it. A rain day's still stand at the next day's opening, shrinking through
 * its evening, gone before midnight; a heavy shower's last the night. The earth keeps a little of the wet round them while they stand
 * (DAMP_BY_PUDDLES). It looks back a whole day (LOOK_BACK), longer than the deepest takes to dry by night.
 */
/** minutes of hard rain to fill the puddles; to wet the earth through */
export const PUDDLE_FILL = 40, DAMP_FILL = 12
/** how deep they can fill, in fills (2: as much again as shows full, another PUDDLE_FILL of hard rain) */
export const PUDDLE_DEEP = 2
/** minutes to dry a fill's worth off them, by day and by night (water goes up off them at a steady rate: a full one shrinks to nothing in
 * that time, a shallow one sooner, a deep one stands full till it's down to a fill); the earth's own damp, from soaked */
export const PUDDLE_DRY = { day: 240, night: 480 }
export const DAMP_DRY = { day: 90, night: 200 }
/** how damp the earth still looks while the puddles stand, for each of their fill */
export const DAMP_BY_PUDDLES = 0.3
/** how far back it looks (minutes), and its step */
const LOOK_BACK = 24 * 60, STEP = 5

export type GroundWet = { puddles: number; damp: number }
const dark = (minute: number) => minute < 6 * 60 || minute >= 18 * 60

/** the puddles' fill (0 none .. 1 brimming) and the earth's damp (0 dry .. 1 soaked) at `minute` of `day` */
export function groundWet(day: number, minute: number): GroundWet {
  let w = 0, d = 0
  const T = day * 1440 + minute
  for (let t = T - LOOK_BACK; t < T; t += STEP) {
    const dd = Math.floor(t / 1440), mm = t - dd * 1440
    const r = rainAt(weatherOf(businessDay(dd, mm)), mm)
    const n = dark(mm)
    // (rain in by how hard it falls; out as it dries, at a steady rate, only while it isn't raining hard)
    const dry = 1 - Math.min(1, r * 2)
    w = Math.max(0, Math.min(PUDDLE_DEEP, w + (r * STEP) / PUDDLE_FILL) - (dry * STEP) / (n ? PUDDLE_DRY.night : PUDDLE_DRY.day))
    d = Math.max(0, Math.min(1, d + (r * STEP) / DAMP_FILL) - (dry * STEP) / (n ? DAMP_DRY.night : DAMP_DRY.day))
  }
  const p = Math.min(1, w)
  return { puddles: p, damp: Math.max(d, DAMP_BY_PUDDLES * p) }
}

/**
 * (item 1341) The puddles' shapes, one to a quarter of their picture (guestbar/ground's PUDDLE_TEX; each puddle its own by its place in
 * the row): each a few round pools run together, hollows between them where the earth bulges in (a lone oval, shaded round its line, read
 * as a stone), and in the third a little pool of its own beside it. `[u, v, r]` in the quarter's frame (-0.5..0.5, its far side -v), run
 * together over PUDDLE_BLEND (the third's last one apart, 0.074 from the rest: run together, it hung off by a neck, a spoon); their water
 * and rim 0.393 of a quarter out at most
 */
export const PUDDLE_POOLS: readonly (readonly [number, number, number])[][] = [
  [[0, 0.01, 0.25], [0.13, 0.11, 0.16], [-0.17, -0.08, 0.15]],
  [[-0.11, 0.03, 0.22], [0.13, -0.03, 0.2], [0.02, 0.16, 0.12]],
  [[-0.06, 0.03, 0.22], [0.1, 0.12, 0.13], [-0.2, -0.06, 0.12], [0.235, -0.165, 0.06]],
  [[-0.16, 0.04, 0.16], [0, -0.01, 0.2], [0.16, -0.05, 0.17]],
]
export const PUDDLE_BLEND = 0.06
/** how far (u, v) is from shape `k`'s water line, in its quarter's frame: below 0 in the water (its pools' smooth union, a little uneven) */
export function puddleLine(k: number, u: number, v: number) {
  let d = Infinity
  for (const [cu, cv, r] of PUDDLE_POOLS[k]) {
    const e = Math.sqrt((u - cu) * (u - cu) + (v - cv) * (v - cv)) - r, h = Math.max(PUDDLE_BLEND - Math.abs(d - e), 0) / PUDDLE_BLEND
    d = Math.min(d, e) - (h * h * PUDDLE_BLEND) / 4
  }
  const a = Math.atan2(v, u)
  return d + 0.006 * Math.sin(7 * a + k * 1.7) + 0.004 * Math.sin(11 * a + k * 0.9)
}
/** each shape's water's box in its quarter's frame, `[u0, u1, v0, v1]` (measured off puddleLine, a little over: BDD puddles checks it) */
export const PUDDLE_BOX: readonly (readonly [number, number, number, number])[] = [
  [-0.33, 0.295, -0.245, 0.276], [-0.34, 0.331, -0.23, 0.29], [-0.316, 0.296, -0.235, 0.26], [-0.321, 0.334, -0.232, 0.203],
]
/**
 * A puddle's water where it lies on the earth (the floor's frame), for those out there to keep out of it (a cat steps round it, sits
 * clear of it): a box round it, its middle, its half length along its turn and its half width across it, its turn (as guestbar/ground
 * lays it: its along (cos turn, -sin turn), its across (sin turn, cos turn))
 */
export type PuddleWater = { x: number; z: number; hx: number; hz: number; turn: number }
/** a puddle's water as it's laid: shape `k`'s box, `span` across a quarter of its picture for each of its size (guestbar/ground's
 * PUDDLE_UV), its size `r`, `long` times that along, at `x, z` turned `turn`, as full as `s` (1 brimming); into `out` (one kept for it,
 * laid again as it fills and dries), or a new one */
export function puddleWater(k: number, span: number, p: { x: number; z: number; r: number; long: number; turn: number }, s: number,
  out: PuddleWater = { x: 0, z: 0, hx: 0, hz: 0, turn: 0 }): PuddleWater {
  const [u0, u1, v0, v1] = PUDDLE_BOX[k % PUDDLE_BOX.length], ka = span * p.r * p.long * s, kc = span * p.r * s
  const lx = ((u0 + u1) / 2) * ka, lz = ((v0 + v1) / 2) * kc, c = Math.cos(p.turn), sn = Math.sin(p.turn)
  out.x = p.x + lx * c + lz * sn; out.z = p.z - lx * sn + lz * c; out.hx = ((u1 - u0) / 2) * ka; out.hz = ((v1 - v0) / 2) * kc; out.turn = p.turn
  return out
}
/** whether (x, z) is in any of the puddles' water, or within `pad` of it */
export function inWater(ps: readonly PuddleWater[], x: number, z: number, pad = 0) {
  for (const p of ps) {
    const c = Math.cos(p.turn), sn = Math.sin(p.turn), dx = x - p.x, dz = z - p.z
    if (Math.abs(dx * c - dz * sn) < p.hx + pad && Math.abs(dx * sn + dz * c) < p.hz + pad) return true
  }
  return false
}

// ---- (item 1709, the owner's 「水坑品質要再提升，會有光澤與波紋」) the water's surface
/** how thick rain's rings are on the puddles (the share of the drops' places struck each round, 0..1) as hard as it's raining (0..1, eased):
 * a few in a drizzle, crossing all over in a downpour (a thunderstorm's, its rain the hardest); after it's stopped, a drop now and then
 * (RINGS_AFTER: off the eave and the leaves) */
export const RINGS_LEAST = 0.22, RINGS_AFTER = 0.035
export const ringsFor = (rain: number) => (rain > 0.03 ? RINGS_LEAST + (1 - RINGS_LEAST) * Math.min(1, rain) : RINGS_AFTER)
/** how the rings follow it: on quickly as the rain comes, off slowly as it stops (the water settling to still over half a minute and more):
 * a step of `dt` seconds from `now` toward `want` */
export const RINGS_ON = 1.5, RINGS_OFF = 0.08
export const ringsStep = (now: number, want: number, dt: number) => now + (want - now) * Math.min(1, dt * (want > now ? RINGS_ON : RINGS_OFF))
/** a foot's splash in the water: one as it first comes down in it, then one a stride on (STRIDE_WET); none for a step out of it */
export const STRIDE_WET = 0.14
export const splashes = (inside: boolean, wasIn: boolean, went: number) => inside && (!wasIn || went > STRIDE_WET)
