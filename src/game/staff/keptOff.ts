/**
 * As wide as he is (item 1950). Walked by the keys, seen from behind, the owner went up against the plate rack with a third of his head in it: he was let as
 * near what stands there as the crew are, 0.26 m off it, and his head's half a metre either side of his middle, more as he waddles. So he's kept that far off
 * all of it, and goes down the middle of a way through that's narrower than he is. Every side of him at once, and nothing in it that comes and goes with a
 * hair's difference in where he is: held against two things, one after the other each frame, he shook. Pure; the world's metres, any flat frame.
 */
import type { Rect } from '@/game/kitchen/kitchenPath'
import type { TakenRect } from './roundClear'

/** something that stands by a place: how far off it is, and the way straight off it (a unit long) */
export interface Near { d: number; x: number; z: number }
/** each thing within `r` of a place, where it's nearest to there, into `out` (made longer as it needs to be): how many */
export type NearOf = (x: number, z: number, r: number, out: Near[]) => number
const put = (out: Near[], n: number, d: number, x: number, z: number) => { const o = (out[n] ??= { d: 0, x: 0, z: 0 }); o.d = d; o.x = x; o.z = z; return n + 1 }

/** those of `solids` within `r` of (x, z), after the `n` there already (he's in it: less than 0 off, the shortest way out of it) */
export function piecesBy(solids: readonly Rect[], x: number, z: number, r: number, out: Near[], n = 0) {
  for (let k = 0; k < solids.length; k++) {
    const b = solids[k], dx = x - Math.min(b.x1, Math.max(b.x0, x)), dz = z - Math.min(b.z1, Math.max(b.z0, z)), d = Math.sqrt(dx * dx + dz * dz)
    if (d >= r) continue
    if (d > 1e-9) { n = put(out, n, d, dx / d, dz / d); continue }
    const a = x - b.x0, c = b.x1 - x, e = z - b.z0, f = b.z1 - z, m = Math.min(a, c, e, f), way = m === a ? -1 : m === c ? 1 : 0
    n = put(out, n, -m, way, way ? 0 : m === e ? -1 : 1)
  }
  return n
}

/** how many ways round a place the map's looked at, and the nearest square's nearest point each way: how far (squared), and from there to the place */
const WAYS = 32, FAR = new Float64Array(WAYS), FROM_X = new Float64Array(WAYS), FROM_Z = new Float64Array(WAYS)
/** (squares gone through a block at a time, empty blocks not) */
const BLOCK = 4
/** the same on the shop's floor map (roundClear's), its squares `cell` across, counted from `from`: one for each way round where what's there comes nearer than
 * a little to either side of it (a wall's one, a corner's two walls two, a stool's one) */
export function takenBy(taken: TakenRect, x: number, z: number, r: number, cell: number, from: number, out: Near[]) {
  if (!taken(x - r, x + r, z - r, z + r)) return 0
  const on = (w: number) => Math.floor((w - from) / cell), e = cell * 0.01, i0 = on(x - r), i1 = on(x + r), j0 = on(z - r), j1 = on(z + r)
  FAR.fill(r * r)
  for (let bj = j0; bj <= j1; bj += BLOCK) for (let bi = i0; bi <= i1; bi += BLOCK) {
    if (!taken(from + bi * cell + e, from + (bi + BLOCK) * cell - e, from + bj * cell + e, from + (bj + BLOCK) * cell - e)) continue
    for (let j = bj; j < bj + BLOCK; j++) for (let i = bi; i < bi + BLOCK; i++) {
      const u0 = from + i * cell, v0 = from + j * cell, dx = x - Math.min(u0 + cell, Math.max(u0, x)), dz = z - Math.min(v0 + cell, Math.max(v0, z)), q = dx * dx + dz * dz
      if (q >= r * r || q < 1e-12 || !taken(u0 + e, u0 + cell - e, v0 + e, v0 + cell - e)) continue
      const k = Math.floor((Math.atan2(dz, dx) / (2 * Math.PI) + 1) * WAYS + 0.5) % WAYS
      if (q < FAR[k]) { FAR[k] = q; FROM_X[k] = dx; FROM_Z[k] = dz }
    }
  }
  let n = 0
  for (let k = 0; k < WAYS; k++) {
    const q = FAR[k]
    if (q >= r * r || q > FAR[(k + WAYS - 1) % WAYS] || q >= FAR[(k + 1) % WAYS]) continue
    const d = Math.sqrt(q)
    n = put(out, n, d, FROM_X[k] / d, FROM_Z[k] / d)
  }
  return n
}

/** how far off it his middle's kept (his head's 0.50 either side of it at its widest, 0.61 as he waddles); nearer than that as it is, how much of what's wanting he's
 * eased off it a metre walked; how far off things are looked for (across a way through from him); a way through's one he'd get through: from, and well so, wide */
export const WIDE = { room: 0.64, ease: 2.5, reach: 1.02, through: [0.52, 0.58] } as const
/** a way through between two things: its middle, half as wide as it is, the way across it (a unit long), and how much of one it is (0 to 1) */
interface Gap { x: number; z: number; half: number; ax: number; az: number; is: number }
const BY: Near[] = [], THERE: Near[] = [], GAPS: Gap[] = [], WANT: number[] = []
const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }

const gapOf = (k: number) => (GAPS[k] ??= { x: 0, z: 0, half: 0, ax: 0, az: 0, is: 0 })
/** from `g`, half way between two things, to where the way through between them's narrowest: half way again between what's nearest there and what's across
 * from that, and so on; none there (a corner's nothing across), false */
function narrowest(near: NearOf, g: Gap) {
  const { room } = WIDE
  for (let k = 0; k < 4; k++) {
    const n = near(g.x, g.z, k ? 2 * g.half + 0.02 : 2 * room, THERE)
    let p = -1, q = -1
    for (let c = 0; c < n; c++) if (p < 0 || THERE[c].d < THERE[p].d) p = c
    for (let c = 0; c < n; c++) if (THERE[c].x * THERE[p].x + THERE[c].z * THERE[p].z < -0.6 && (q < 0 || THERE[c].d < THERE[q].d)) q = c
    if (q < 0) return false
    const P = THERE[p], Q = THERE[q], dx = P.x * P.d - Q.x * Q.d, dz = P.z * P.d - Q.z * Q.d, wide = Math.hypot(dx, dz)
    const mx = (P.x * P.d + Q.x * Q.d) / 2, mz = (P.z * P.d + Q.z * Q.d) / 2
    g.x -= mx; g.z -= mz
    g.half = wide / 2; g.ax = dx / wide; g.az = dz / wide
    if (Math.abs(mx) + Math.abs(mz) < 0.001) break
  }
  g.is = smooth((2 * g.half - WIDE.through[0]) / (WIDE.through[1] - WIDE.through[0]))
  return g.half < room && g.is > 0
}
/** the ways through by (x, z), of the `n` things there: between each two, as they stand either side of him, and where it's narrowest: how many */
function gapsBy(near: NearOf, x: number, z: number, n: number) {
  const { room, through } = WIDE
  let gaps = 0
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = BY[i], b = BY[j], turn = a.x * b.x + a.z * b.z, dx = a.x * a.d - b.x * b.d, dz = a.z * a.d - b.z * b.d, half = Math.hypot(dx, dz) / 2
    if (Math.min(a.d, b.d) >= room || turn > 0.7 || half > room * 1.7) continue
    const mx = x - (a.x * a.d + b.x * b.d) / 2, mz = z - (a.z * a.d + b.z * b.d) / 2, g = gapOf(gaps)
    g.x = mx; g.z = mz; g.half = half; g.ax = dx / (2 * half); g.az = dz / (2 * half)
    g.is = smooth((-turn - 0.6) / 0.2) * smooth((2 * half - through[0]) / (through[1] - through[0]))
    if (g.is > 0 && half < room) gaps++
    const at = gapOf(gaps)
    at.x = mx; at.z = mz; at.half = half
    if (narrowest(near, at)) gaps++
  }
  return gaps
}

/**
 * He's at (x, z), just stepped (sx, sz) to there: where he's left (`out`). As far off each thing by him as he's wide; off either side of a way through narrower
 * than that, as far as they'd be from its middle line where he is. What of the step's into one is taken back; nearer it than that before the step, he's eased
 * off it as he walks, not at once
 */
export function keptOff(near: NearOf, x: number, z: number, sx: number, sz: number, out: [number, number]) {
  const { room, ease, reach } = WIDE, walked = Math.hypot(sx, sz), stays = 1 - Math.min(1, walked * ease)
  out[0] = x; out[1] = z
  if (!(walked > 0)) return out
  const n = near(x, z, reach, BY)
  let least: number = reach, most = 0
  for (let i = 0; i < n; i++) least = Math.min(least, BY[i].d)
  if (least >= room) return out
  const gaps = gapsBy(near, x, z, n)
  for (let i = 0; i < n; i++) {
    const a = BY[i]
    let far: number = room
    // (before he's quite there he's let a little nearer than its corners are to its middle line, or he'd have to come at it dead straight)
    for (let k = 0; k < gaps; k++) {
      const g = GAPS[k], to = Math.hypot(g.half, (x - g.x) * 0.7, (z - g.z) * 0.7)
      if (to < room) far = Math.min(far, room + (to - room) * g.is * smooth((Math.abs(a.x * g.ax + a.z * g.az) - 0.3) / 0.2))
    }
    // (how much further off it he should be; how much of that he'd still be let want, having wanted it before he stepped)
    const wants = far - a.d
    WANT[i] = wants - Math.max(0, wants + a.x * sx + a.z * sz) * stays
    most = Math.max(most, WANT[i])
  }
  if (!(most > 0)) return out
  // the least move that gives every side its due (as good as: they can't all have it, the middle of it)
  let mx = 0, mz = 0
  for (let k = 0; k < 12; k++) {
    let xx = 1e-3, xz = 0, zz = 1e-3, bx = 0, bz = 0
    for (let i = 0; i < n; i++) {
      const a = BY[i]
      if (WANT[i] <= a.x * mx + a.z * mz) continue
      xx += a.x * a.x; xz += a.x * a.z; zz += a.z * a.z; bx += WANT[i] * a.x; bz += WANT[i] * a.z
    }
    const det = xx * zz - xz * xz, ux = (bx * zz - bz * xz) / det - mx, uz = (bz * xx - bx * xz) / det - mz
    if (Math.abs(ux) + Math.abs(uz) < 1e-7) break
    const half = k < 5 ? 1 : 0.5
    mx += ux * half; mz += uz * half
  }
  // (between two things not quite across from each other that's a long way off: not all of it)
  const k = Math.min(1, (most * 1.5) / Math.hypot(mx, mz))
  out[0] += mx * k; out[1] += mz * k
  return out
}

/** walked at what he can't get by he stands still at it, not a hair this way and that way, as he'd be put back a little differently each frame. Which way he's
 * walked (rad), for how long, and about where he's been meanwhile (`x`, `z`), and a while before (`x0`, `z0`); once he's got no further he's `held` there, and
 * goes on being walked unseen (`gx`, `gz`): let go as soon as that gets anywhere (a door opened, someone gone by) */
export interface Held { way: number; t: number; x: number; z: number; x0: number; z0: number; held: boolean; gx: number; gz: number }
export const notHeld = (): Held => ({ way: NaN, t: 0, x: 0, z: 0, x0: 0, z0: 0, held: false, gx: 0, gz: 0 })
/** how he's followed (s), how often he's looked at (s): no further than `by` since, he's held; let go `out` from there (both his frame's units: 6 mm, 6 cm), or
 * walked another way (rad) */
export const HOLD = { ease: 0.1, look: 0.25, by: 0.0035, out: 0.035, turn: 0.06 } as const
/** a frame of it, his walk having him at (x, z), walked toward `way` (NaN: not walked): whether he's held where he was (`h.x`, `h.z`) */
export function heldStill(h: Held, x: number, z: number, way: number, dt: number) {
  if (!(Math.abs(Math.atan2(Math.sin(way - h.way), Math.cos(way - h.way))) < HOLD.turn)) {
    // (walked another way, on from where he's stood)
    if (!h.held) { h.x = x; h.z = z }
    h.way = way; h.t = 0; h.x0 = h.x; h.z0 = h.z; h.held = false
    return false
  }
  if (h.held) {
    h.gx = x; h.gz = z
    if (Math.hypot(x - h.x, z - h.z) < HOLD.out) return true
    h.held = false; h.t = 0; h.x0 = h.x; h.z0 = h.z
    return false
  }
  const k = 1 - Math.exp(-dt / HOLD.ease)
  h.x += (x - h.x) * k; h.z += (z - h.z) * k; h.t += dt
  if (h.t < HOLD.look) return false
  const still = Math.hypot(h.x - h.x0, h.z - h.z0) < HOLD.by
  h.t = 0; h.x0 = h.x; h.z0 = h.z
  if (still) { h.held = true; h.x = h.gx = x; h.z = h.gz = z }
  return still
}
