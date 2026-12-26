/**
 * (Item 1929, the owner's 「撐傘的時候，雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺，人沒撐傘會淋濕」 and, his circles round the bins, the menu board and the
 * stone lantern before the shop, 「打在這些物件也會有不同變化」) What a drop does where it comes down, by what it comes down on. Before it the rain fell
 * through the bins, the board and the lantern to the gravel under them, and on an umbrella it left the ground's own ring, smaller.
 *
 * Pure: the rain before the shop (guestbar/doorRain) draws it. The units are the doorway's (twice the metres), the speeds a second's.
 */
import { landSize } from './rainLook'

const clamp = (k: number) => Math.min(1, Math.max(0, k))

/** what it can come down on: an umbrella's cloth, stretched on its ribs; a raincoat; someone with nothing over them (hair, clothes); a plastic lid
 * (the bins'); an iron one (the food waste's, item 1944); the menu board's little roof and any wood or card; the lantern's granite */
export type Rained = 'cloth' | 'vinyl' | 'bare' | 'plastic' | 'metal' | 'wood' | 'stone'

/**
 * How it lands on each:
 * - `odds`: of the streaks that end on it, how many leave something seen (the rest between them);
 * - `ring`: how big a ring it leaves, of a streak's on the ground (0 none);
 * - `beads`: how many beads it breaks into, at the most; `hop`: how fast they hop up, from the least to the most; `out`: how fast outward; `bead`:
 *   how big each is drawn, of a drip's;
 * - `runs`: how many drops a second run off its edge for each square unit the rain's on, in the hardest rain.
 *
 * Taut cloth throws them off crisply, small and many; hollow plastic high, as a drum does; iron, that gives not at all, the highest, in a spray of small
 * ones; vinyl hangs loose and gives: one, low, that rolls
 * off; on hair and clothes none, it soaks in (game/guests/soak); wood takes the bounce out of it; granite breaks it into a wide low crown and drinks it
 */
export type Hit = { odds: number; ring: number; beads: number; hop: readonly [number, number]; out: number; bead: number; runs: number }
export const HITS: Readonly<Record<Rained, Hit>> = {
  cloth: { odds: 0.55, ring: 0.5, beads: 2, hop: [1, 1.7], out: 0.75, bead: 0.8, runs: 50 },
  vinyl: { odds: 0.4, ring: 0, beads: 1, hop: [0.55, 0.9], out: 0.5, bead: 0.75, runs: 30 },
  bare: { odds: 0.25, ring: 0, beads: 0, hop: [0, 0], out: 0, bead: 0, runs: 12 },
  plastic: { odds: 0.5, ring: 0.8, beads: 2, hop: [1.5, 2.5], out: 0.55, bead: 1, runs: 26 },
  metal: { odds: 0.5, ring: 0.65, beads: 3, hop: [1.8, 3], out: 0.7, bead: 0.7, runs: 32 },
  wood: { odds: 0.4, ring: 0.45, beads: 1, hop: [0.6, 1], out: 0.35, bead: 0.8, runs: 30 },
  stone: { odds: 0.45, ring: 1.05, beads: 1, hop: [0.35, 0.65], out: 0.7, bead: 0.65, runs: 20 },
}
/** how many beads one landing there breaks into in rain this hard (`u` 0..1 its own roll): none now and then, the most of them in a downpour */
export const beadsOf = (on: Rained, k: number, u: number) => Math.floor(HITS[on].beads * (0.45 + 0.55 * clamp(k)) + clamp(u) * 0.999)
/** how fast one of them hops up, in rain this hard (`u` its own roll) */
export const hopOf = (on: Rained, k: number, u: number) => { const [a, b] = HITS[on].hop; return (a + (b - a) * clamp(u)) * (0.75 + 0.25 * clamp(k)) }
/** how high that takes it (the doorway's units), falling as a drop does (guestbar/doorRain's GRAVITY) */
export const hopHigh = (v: number, gravity = 19.6) => (v * v) / (2 * gravity)
/** how big its ring is (guestbar/doorRain's plop), in rain this hard */
export const ringOf = (on: Rained, k: number) => HITS[on].ring * landSize(k)
/** how many drops a second run off something `area` square units of which the rain's on, as wet as it is */
export const runsOf = (on: Rained, area: number, wet: number) => HITS[on].runs * area * clamp(wet)
/** how loudly it's heard landing on each, close by, in the hardest rain (0..1): a hollow lid the loudest, as a drum is, an iron one's ring next; then cloth
 * stretched on its ribs; vinyl's crackle and a board's dull taps under those; granite's hardly there, and on hair and clothes nothing, it soaks in */
export const PATTERS: Readonly<Record<Rained, number>> = { plastic: 1, metal: 0.9, cloth: 0.8, vinyl: 0.5, wood: 0.45, stone: 0.18, bare: 0 }
/** how far off it's still heard (the doorway's units): by those out there with it, not in the views of the whole shop */
export const PATTER_REACH = 9
/** how loud that is `far` off, it raining `k` hard */
export const patterOf = (on: Rained, k: number, far: number) => PATTERS[on] * clamp(k) ** 0.8 * (1 - clamp(far / PATTER_REACH)) ** 2
/** an umbrella's drops leave it at its ribs' tips (blender/kasatate.py's RIBS, the first straight ahead of it): how far round the `i`-th is, its canopy
 * turned `yaw`. Anywhere round its rim, before: a haze of drops, not the strings of them that hang round one */
export const RIBS = 8
export const ribAngle = (i: number, yaw: number) => yaw + (i % RIBS) * ((Math.PI * 2) / RIBS)

// ---- what's over the ground before the shop, seen from above: how high its top is there, and which of the things out there it is

/** a grid over the strip the rain falls on (`x0`, `z0` its corner, `cell` a square's side): each square's top's height (-Infinity open) and which thing
 * it is (0 none, else its number) */
export type RainMap = { x0: number; z0: number; cell: number; nx: number; nz: number; top: Float32Array; on: Uint8Array }
export function rainMap(x: readonly [number, number], z: readonly [number, number], cell: number): RainMap {
  const nx = Math.ceil((x[1] - x[0]) / cell), nz = Math.ceil((z[1] - z[0]) / cell)
  return { x0: x[0], z0: z[0], cell, nx, nz, top: new Float32Array(nx * nz).fill(-Infinity), on: new Uint8Array(nx * nz) }
}
/** thing `i` taken off it (measured again, as it's been moved, or gone) */
export function liftOff(m: RainMap, i: number) {
  for (let q = 0; q < m.on.length; q++) if (m.on[q] === i) { m.on[q] = 0; m.top[q] = -Infinity }
}
/** which square (x, z) is in, or -1 off it */
export function squareAt(m: RainMap, x: number, z: number): number {
  const i = Math.floor((x - m.x0) / m.cell), j = Math.floor((z - m.z0) / m.cell)
  return i < 0 || j < 0 || i >= m.nx || j >= m.nz ? -1 : j * m.nx + i
}
/** one triangle of thing `i` (its corners, the map's frame) laid on it: every square whose middle is under it as high as it is there, where nothing's
 * higher. One seen edge on, nothing */
export function layFace(m: RainMap, i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) {
  const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
  if (Math.abs(area) < 1e-9) return
  const { cell, x0, z0, nx, nz } = m
  const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / cell - 0.5)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / cell - 0.5))
  const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0) / cell - 0.5)), j1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - z0) / cell - 0.5))
  for (let j = j0; j <= j1; j++) for (let c = i0; c <= i1; c++) {
    const px = x0 + (c + 0.5) * cell, pz = z0 + (j + 0.5) * cell
    const u = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) / area, v = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) / area
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
    const y = ay + (by - ay) * u + (cy - ay) * v, q = j * nx + c
    if (y > m.top[q]) { m.top[q] = y; m.on[q] = i }
  }
}

/** where the water leaves a thing: just off its edge there, a hair under it (`x`, `y`, `z`) */
export type Eave = { x: number; y: number; z: number }
/** how far down past an edge it has to be for the water to fall off it; how level two places on an edge are for it to leave at either; how far along the
 * edge it runs to a lower one; and the upper part of it that's its top at all (of its height off the ground: a bin's lid, the lantern's roof, not its
 * wheels, its base) */
const OVER_EDGE = 0.1, LEVEL = 0.012, ALONG = 3, UPPER = 0.5
/** thing `i`'s: the water runs down its top to its edge and along that to where it's lowest, and drips off there: all along a level edge (a lid's front),
 * at the low corners of a sloping one. `ground`: how high the ground is; `rained`: whether the rain gets to a place at all (none said, everywhere: part
 * of it's under the shop's own eave). And how much of it the rain's on (square units) */
export function eavesOf(m: RainMap, i: number, ground: number, rained?: (x: number, z: number) => boolean): { eaves: Eave[]; area: number } {
  let most = -Infinity, n = 0
  const wet = (q: number) => !rained || rained(m.x0 + ((q % m.nx) + 0.5) * m.cell, m.z0 + (Math.floor(q / m.nx) + 0.5) * m.cell)
  for (let q = 0; q < m.on.length; q++) if (m.on[q] === i) { if (wet(q)) n++; if (m.top[q] > most) most = m.top[q] }
  const eaves: Eave[] = []
  if (!n) return { eaves, area: 0 }
  const least = ground + (most - ground) * UPPER
  /** the ways off its edge there: each side it falls away on by OVER_EDGE */
  const side = (c: number, j: number, out: [number, number]) => {
    out[0] = out[1] = 0
    const y = m.top[j * m.nx + c]
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const a = c + dx, b = j + dz
      const by = a < 0 || b < 0 || a >= m.nx || b >= m.nz ? -Infinity : m.top[b * m.nx + a]
      if (by < y - OVER_EDGE) { out[0] += dx; out[1] += dz }
    }
    return out[0] !== 0 || out[1] !== 0
  }
  const out: [number, number] = [0, 0], by: [number, number] = [0, 0]
  for (let j = 0; j < m.nz; j++) for (let c = 0; c < m.nx; c++) {
    const q = j * m.nx + c, y = m.top[q]
    if (m.on[q] !== i || y < least || !wet(q) || !side(c, j, out)) continue
    // (its top lower further in, ALONG from there: the water runs the other way, off its back edge none)
    const inward = squareAt(m, m.x0 + (c + 0.5 - Math.sign(out[0]) * ALONG) * m.cell, m.z0 + (j + 0.5 - Math.sign(out[1]) * ALONG) * m.cell)
    let lower = inward >= 0 && m.on[inward] === i && m.top[inward] >= least && m.top[inward] < y - LEVEL
    // (a lower place on the same edge within ALONG of it: it runs on there)
    for (let b = Math.max(0, j - ALONG); b <= Math.min(m.nz - 1, j + ALONG) && !lower; b++) for (let a = Math.max(0, c - ALONG); a <= Math.min(m.nx - 1, c + ALONG); a++) {
      const w = b * m.nx + a
      if (m.on[w] === i && m.top[w] >= least && m.top[w] < y - LEVEL && side(a, b, by)) { lower = true; break }
    }
    if (lower) continue
    const far = Math.hypot(out[0], out[1]) || 1
    eaves.push({ x: m.x0 + (c + 0.5 + (out[0] / far) * 0.7) * m.cell, y: y - 0.01, z: m.z0 + (j + 0.5 + (out[1] / far) * 0.7) * m.cell })
  }
  return { eaves, area: n * m.cell * m.cell }
}

/** someone out in the rain, for it to come down on: the top of them (a dome: `r` out from there it's `drop` lower), how high over (x, z), or null past them */
export function overThem(c: { x: number; y: number; z: number; r: number; drop: number }, x: number, z: number): number | null {
  const d2 = ((x - c.x) ** 2 + (z - c.z) ** 2) / (c.r * c.r)
  return d2 < 1 ? c.y - c.drop * d2 : null
}
