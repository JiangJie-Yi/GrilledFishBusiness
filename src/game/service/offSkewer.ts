// Item 1669, the owner's, again (「那下來還是有一串的感覺，應修正」): what's grilled on a stick, taken off it onto its plate, laid there as a cook
// lays it, not left in the stick's straight line. Before this the rod was drawn out of the food (11-11; item 317 on the iron tray by the fire)
// and each skewer laid on its plate as one thing (item 1333): its chunks stayed just as they'd been on the rod, in one straight line, the same
// way round, the same gap between each (three shishamo head to tail across a long plate, as if the rod were still through them).
//
// Pure (no three.js): the chunks a piece's food is made of found in its meshes (chunkLabels: each a run of joined triangles, the little bits
// on it, an eye, a fleck of salt, a tip, to the chunk they're on), and a way to lay them (layOff), seeded by the serving so the same plate
// always looks the same: whole fish side by side, a little stepped, all heads the one way; rounds and cubes in a loose cluster, each turned its
// own way, one leant on its neighbour; lengths (leek, okra, asparagus) together as a bundle, a little fanned, one laid in the groove on top.
// Every chunk's foot on the plate (none hanging over it from where the rod held it up), none in another, the lot within the plate.

export type Vec3 = readonly [number, number, number]
/** one of a piece's food meshes: its vertices (x, y, z one after another, in its piece's own frame) and its triangles (three vertex indices
 * each; null: every three vertices in turn) */
export type FoodMesh = { pos: ArrayLike<number>; index: ArrayLike<number> | null }
/** the most chunks one piece is laid out in; more (or none found), it's left as it is */
export const CHUNKS_MAX = 12
/** what share of the biggest bit of a piece another must be (its box's diagonal) to be a chunk of its own, not something on one; and of its
 * surface (a shrimp's feelers reach as far as its body, a thread) */
export const CHUNK_SHARE = 0.4, CHUNK_AREA = 0.25
/** what share of the biggest chunk the smallest must be for the chunks to be laid out (a run of like things: three shishamo, chicken and
 * leek); one far smaller (a whole fish and its separate fin, its garnish) and it's one piece, left as it is */
export const CHUNK_ALIKE = 0.55

type Comp = { mesh: number; verts: number[]; min: number[]; max: number[]; a0: number; a1: number; size: number; area: number; chunk: number; whole: boolean }
type Box = { min: number[]; max: number[]; a0: number; a1: number; size: number }

const boxGap = (a: Box | Comp, b: Box | Comp) => {
  let s = 0
  for (let k = 0; k < 3; k++) { const d = Math.max(0, b.min[k] - a.max[k], a.min[k] - b.max[k]); s += d * d }
  return Math.sqrt(s)
}

/**
 * The chunks a piece's food is made of, along its stick (`axis`, in its own frame): for each of its meshes, which chunk each vertex is in (0
 * the first along the stick). Each run of joined triangles (welded where two vertices are in one place) is a bit; a bit at least CHUNK_SHARE
 * the size of the biggest is a chunk, unless it's touching one and over its middle along the stick, or lies along the stick mostly where it
 * does (a mushroom's cap on its stem, the inside of a pepper's piece, a shrimp's tail on its body); every other bit (an eye, salt, an
 * asparagus tip, a cut end) is on the chunk nearest it. n 1: one piece of food (or chunks too unlike to be a run of the same thing, as a
 * whole fish and its fin: CHUNK_ALIKE), nothing to lay out
 */
export function chunkLabels(meshes: readonly FoodMesh[], axis: Vec3): { n: number; labels: Uint8Array[] } {
  const al = Math.hypot(axis[0], axis[1], axis[2]) || 1
  const ax = axis[0] / al, ay = axis[1] / al, az = axis[2] / al
  const comps: Comp[] = []
  const compOf: Int32Array[] = []
  meshes.forEach(({ pos, index }, mi) => {
    const nv = Math.floor(pos.length / 3)
    const parent = new Int32Array(nv)
    for (let i = 0; i < nv; i++) parent[i] = i
    const find = (x: number) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
    const join = (a: number, b: number) => { a = find(a); b = find(b); if (a !== b) parent[b] = a }
    const at = new Map<string, number>()
    for (let i = 0; i < nv; i++) {
      const key = `${Math.round(pos[3 * i] * 1e5)},${Math.round(pos[3 * i + 1] * 1e5)},${Math.round(pos[3 * i + 2] * 1e5)}`
      const j = at.get(key)
      if (j === undefined) at.set(key, i); else join(j, i)
    }
    const nt = Math.floor((index ? index.length : nv) / 3)
    for (let t = 0; t < nt; t++) {
      const a = index ? index[3 * t] : 3 * t, b = index ? index[3 * t + 1] : 3 * t + 1, c = index ? index[3 * t + 2] : 3 * t + 2
      join(a, b); join(a, c)
    }
    const ids = new Int32Array(nv), byRoot = new Map<number, number>()
    for (let i = 0; i < nv; i++) {
      const r = find(i)
      let ci = byRoot.get(r)
      if (ci === undefined) {
        ci = comps.length
        byRoot.set(r, ci)
        comps.push({ mesh: mi, verts: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], a0: Infinity, a1: -Infinity, size: 0, area: 0, chunk: -1, whole: false })
      }
      ids[i] = ci
      const c = comps[ci], x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2]
      c.verts.push(i)
      if (x < c.min[0]) c.min[0] = x
      if (y < c.min[1]) c.min[1] = y
      if (z < c.min[2]) c.min[2] = z
      if (x > c.max[0]) c.max[0] = x
      if (y > c.max[1]) c.max[1] = y
      if (z > c.max[2]) c.max[2] = z
      const a = x * ax + y * ay + z * az
      if (a < c.a0) c.a0 = a
      if (a > c.a1) c.a1 = a
    }
    for (let t = 0; t < nt; t++) {
      const a = index ? index[3 * t] : 3 * t, b = index ? index[3 * t + 1] : 3 * t + 1, c = index ? index[3 * t + 2] : 3 * t + 2
      const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2]
      const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2]
      comps[ids[a]].area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
    }
    compOf.push(ids)
  })
  const none = () => ({ n: comps.length ? 1 : 0, labels: compOf.map((ids) => new Uint8Array(ids.length)) })
  if (!comps.length) return none()
  let big = 0, most = 0
  for (const c of comps) { c.size = Math.hypot(c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]); big = Math.max(big, c.size); most = Math.max(most, c.area) }
  const tol = 0.02 * big
  const chunks: Box[] = []
  for (const c of [...comps].sort((a, b) => b.size - a.size)) {
    if (c.size < CHUNK_SHARE * big) break
    if (c.verts.length < 8 || c.area < CHUNK_AREA * most) continue
    c.whole = true
    const mid = (c.a0 + c.a1) / 2
    const host = chunks.findIndex((h) => boxGap(h, c) <= tol && ((mid >= h.a0 - tol && mid <= h.a1 + tol)
      || Math.min(h.a1, c.a1) - Math.max(h.a0, c.a0) > 0.5 * Math.min(h.a1 - h.a0, c.a1 - c.a0)))
    if (host >= 0) { c.chunk = host; continue }
    c.chunk = chunks.length
    chunks.push({ min: [...c.min], max: [...c.max], a0: c.a0, a1: c.a1, size: c.size })
    if (chunks.length > CHUNKS_MAX) return none()
  }
  if (chunks.length > 1 && Math.min(...chunks.map((h) => h.size)) < CHUNK_ALIKE * Math.max(...chunks.map((h) => h.size))) return none()
  // (the rest on the chunk they touch; touching two (an eye on a fish's head, over the next one's tail on the stick), the one with its
  // surface nearest; touching none, the nearest)
  const near = (c: Comp, i: number) => {
    let most = Infinity
    const step = Math.max(1, Math.floor(c.verts.length / 48))
    for (const h of comps) {
      if (!h.whole || h.chunk !== i) continue
      const hp = meshes[h.mesh].pos
      for (let a = 0; a < c.verts.length; a += step) {
        const cp = meshes[c.mesh].pos, va = 3 * c.verts[a]
        for (const vb of h.verts) {
          const dx = cp[va] - hp[3 * vb], dy = cp[va + 1] - hp[3 * vb + 1], dz = cp[va + 2] - hp[3 * vb + 2]
          const d = dx * dx + dy * dy + dz * dz
          if (d < most) most = d
        }
      }
    }
    return most
  }
  for (const c of comps) {
    if (c.chunk >= 0) continue
    const mid = (c.a0 + c.a1) / 2
    const touching = chunks.map((h, i) => (boxGap(h, c) <= tol ? i : -1)).filter((i) => i >= 0)
    if (touching.length === 1) { c.chunk = touching[0]; continue }
    if (touching.length > 1) { c.chunk = touching.reduce((a, b) => (near(c, b) < near(c, a) ? b : a)); continue }
    let best = 0, bestD = Infinity
    chunks.forEach((h, i) => {
      const d = boxGap(h, c) * 1000 + Math.abs((h.a0 + h.a1) / 2 - mid)
      if (d < bestD) { bestD = d; best = i }
    })
    c.chunk = best
  }
  const rank = chunks.map((h, i) => ({ i, mid: (h.a0 + h.a1) / 2 })).sort((a, b) => a.mid - b.mid)
  const rankOf = new Uint8Array(chunks.length)
  rank.forEach((r, k) => { rankOf[r.i] = k })
  return { n: chunks.length, labels: compOf.map((ids) => Uint8Array.from(ids, (ci) => rankOf[comps[ci].chunk])) }
}

/** one chunk as it lies on the plate before it's laid out (the plate's own frame: x along it, y up, z across it): its vertices (x, y, z one
 * after another) and its triangles' corners (nine numbers each), for what's under one leant on it */
export type Chunk = { pts: ArrayLike<number>; tris: ArrayLike<number> }
/** how a piece's chunks are laid: whole fish side by side, rounds and cubes in a cluster, lengths in a bundle */
export type LayStyle = 'side' | 'heap' | 'bundle'
/** each chunk's move (its 3 by 4 matrix, row by row, in the plate's frame) and the way they're laid */
export type Laid = { style: LayStyle; m: Float32Array }

/** a seeded run of numbers 0..1 (mulberry32 on the seed's FNV hash): the same serving laid the same way every time */
export function seededRandom(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  let s = h >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Measure = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; cx: number; cz: number; hull: number[] }
const measure = (pts: ArrayLike<number>, outline = false): Measure => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  return { x0, x1, y0, y1, z0, z1, cx, cz, hull: outline ? hullOf(pts, cx, cz) : [] }
}
/** a chunk's foot where it's placed (its outline turned and moved there; a tipped one's as it was before it was tipped) */
const footOf = (m: Measure, p: { x: number; z: number; yaw: number }): Foot => ({ x: p.x, z: p.z, yaw: p.yaw, hull: m.hull })

/** where a chunk goes: its middle (its box's, at its foot) to x, z; turned `yaw` about the upright; tipped `tilt` about the level axis
 * (ax, az) through its foot; raised `lift` off the plate */
type Place = { x: number; z: number; yaw: number; tilt: number; ax: number; az: number; lift: number }

/** a chunk's move as a 3 by 4 matrix (row by row): its foot's middle `m` to its place, `base` the plate's face */
function matrixOf(m: Measure, p: Place, base: number, out: Float32Array, at: number) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw)
  // (turned about the upright: x' = c x + s z, z' = -s x + c z)
  const Y = [c, 0, s, 0, 1, 0, -s, 0, c]
  let R = Y
  if (p.tilt) {
    const k = Math.cos(p.tilt), q = Math.sin(p.tilt), v = 1 - k, ax = p.ax, az = p.az
    // (Rodrigues about (ax, 0, az))
    const T = [k + v * ax * ax, -q * az, v * ax * az, q * az, k, -q * ax, v * az * ax, q * ax, k + v * az * az]
    R = [0, 0, 0, 0, 0, 0, 0, 0, 0]
    for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) R[3 * r + col] = T[3 * r] * Y[col] + T[3 * r + 1] * Y[3 + col] + T[3 * r + 2] * Y[6 + col]
  }
  const px = m.cx, py = m.y0, pz = m.cz, tx = p.x, ty = base + p.lift, tz = p.z
  for (let r = 0; r < 3; r++) {
    out[at + 4 * r] = R[3 * r]; out[at + 4 * r + 1] = R[3 * r + 1]; out[at + 4 * r + 2] = R[3 * r + 2]
    out[at + 4 * r + 3] = [tx, ty, tz][r] - (R[3 * r] * px + R[3 * r + 1] * py + R[3 * r + 2] * pz)
  }
}

/** a point moved by one of the matrices */
const moved = (m: ArrayLike<number>, at: number, x: number, y: number, z: number, out: number[]) => {
  out[0] = m[at] * x + m[at + 1] * y + m[at + 2] * z + m[at + 3]
  out[1] = m[at + 4] * x + m[at + 5] * y + m[at + 6] * z + m[at + 7]
  out[2] = m[at + 8] * x + m[at + 9] * y + m[at + 10] * z + m[at + 11]
  return out
}

/** a chunk's outline seen from above (the convex hull of its vertices, x and z in turn, from its middle) */
function hullOf(pts: ArrayLike<number>, cx: number, cz: number): number[] {
  const p: [number, number][] = []
  for (let k = 0; k + 2 < pts.length; k += 3) p.push([pts[k] - cx, pts[k + 2] - cz])
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo: [number, number][] = [], hi: [number, number][] = []
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q) }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q) }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)].flat()
}
/** a chunk's foot on the plate: its outline (hullOf) turned `yaw` and moved to x, z */
type Foot = { x: number; z: number; yaw: number; hull: readonly number[] }
const footPts = (f: Foot) => {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), out: number[] = []
  for (let k = 0; k < f.hull.length; k += 2) out.push(f.x + c * f.hull[k] + s * f.hull[k + 1], f.z - s * f.hull[k] + c * f.hull[k + 1])
  return out
}
/** how far two feet lie in each other, `gap` apart at least (0: not at all), and the way to push the second out of the first */
function overlap(a: Foot, b: Foot, gap: number): { d: number; ux: number; uz: number } {
  const pa = footPts(a), pb = footPts(b)
  let least = Infinity, ux = 0, uz = 0
  for (const poly of [pa, pb]) for (let k = 0; k < poly.length; k += 2) {
    const k2 = (k + 2) % poly.length
    let nx = poly[k2 + 1] - poly[k + 1], nz = poly[k] - poly[k2]
    const l = Math.hypot(nx, nz)
    if (!(l > 1e-12)) continue
    nx /= l; nz /= l
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity
    for (let i = 0; i < pa.length; i += 2) { const d = pa[i] * nx + pa[i + 1] * nz; if (d < a0) a0 = d; if (d > a1) a1 = d }
    for (let i = 0; i < pb.length; i += 2) { const d = pb[i] * nx + pb[i + 1] * nz; if (d < b0) b0 = d; if (d > b1) b1 = d }
    const o = Math.min(a1, b1) - Math.max(a0, b0) + gap
    if (o <= 0) return { d: 0, ux: 0, uz: 0 }
    if (o < least) {
      // (pushed the way that takes the second out the shorter way)
      const way = (b0 + b1) / 2 >= (a0 + a1) / 2 ? 1 : -1
      least = o; ux = nx * way; uz = nz * way
    }
  }
  return least === Infinity ? { d: 0, ux: 0, uz: 0 } : { d: least, ux, uz }
}

/** how high what's under a chunk leant on it reaches, over a grid on the plate (its triangles' tops) */
type Heights = { x0: number; z0: number; step: number; n: number; h: Float32Array }
const HEIGHT_CELLS = 24
function heightsOf(chunks: readonly Chunk[], ids: readonly number[], m: Float32Array): Heights | null {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  const v = [0, 0, 0]
  for (const i of ids) {
    const p = chunks[i].pts
    for (let k = 0; k + 2 < p.length; k += 3) {
      moved(m, 12 * i, p[k], p[k + 1], p[k + 2], v)
      x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2])
    }
  }
  if (!(x1 > x0) || !(z1 > z0)) return null
  const n = HEIGHT_CELLS, step = Math.max(x1 - x0, z1 - z0) / (n - 2)
  const H: Heights = { x0: x0 - step, z0: z0 - step, step, n, h: new Float32Array(n * n).fill(-Infinity) }
  const raw = new Float32Array(n * n).fill(-Infinity)
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0]
  const S = 6
  for (const i of ids) {
    const t = chunks[i].tris
    for (let k = 0; k + 8 < t.length; k += 9) {
      moved(m, 12 * i, t[k], t[k + 1], t[k + 2], a)
      moved(m, 12 * i, t[k + 3], t[k + 4], t[k + 5], b)
      moved(m, 12 * i, t[k + 6], t[k + 7], t[k + 8], c)
      for (let u = 0; u <= S; u++) for (let w = 0; w <= S - u; w++) {
        const f = u / S, g = w / S, e = 1 - f - g
        const x = a[0] * e + b[0] * f + c[0] * g, y = a[1] * e + b[1] * f + c[1] * g, z = a[2] * e + b[2] * f + c[2] * g
        const ix = Math.floor((x - H.x0) / step), iz = Math.floor((z - H.z0) / step)
        if (ix < 0 || iz < 0 || ix >= n || iz >= n) continue
        if (y > raw[iz * n + ix]) raw[iz * n + ix] = y
      }
    }
  }
  // (each cell the highest of it and those round it: none of what's leant on it sinks in between where it was sampled)
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    let most = -Infinity
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const jx = ix + dx, jz = iz + dz
      if (jx >= 0 && jz >= 0 && jx < n && jz < n) most = Math.max(most, raw[jz * n + jx])
    }
    H.h[iz * n + ix] = most
  }
  return H
}
const heightAt = (H: Heights, x: number, z: number) => {
  const ix = Math.floor((x - H.x0) / H.step), iz = Math.floor((z - H.z0) / H.step)
  return ix < 0 || iz < 0 || ix >= H.n || iz >= H.n ? -Infinity : H.h[iz * H.n + ix]
}

/**
 * A chunk set down on what's under it (`H`) as well as on the plate: tipped toward it (about the level axis across the way to it, `dirX`,
 * `dirZ`) till its far side is down on the plate as its near side rests on what's under it; raised by as much. False where it'd stand steeper
 * than LEAN_MOST, or doesn't reach what's under it at all (left flat)
 */
const LEAN_MOST = 0.5
function leanOn(ch: Chunk, me: Measure, place: Place, H: Heights, dirX: number, dirZ: number, base: number, steep = true): boolean {
  const c = Math.cos(place.yaw), s = Math.sin(place.yaw)
  // (its points, turned and about its foot's middle: across each of its triangles, no farther apart than the grid of what's under it (a big
  // flat face between its corners went down round the edge it lay on))
  const P: number[] = []
  const add = (x: number, y: number, z: number) => { const dx = x - me.cx, dz = z - me.cz; P.push(c * dx + s * dz, y - me.y0, -s * dx + c * dz) }
  const t = ch.tris
  for (let k = 0; k + 8 < t.length; k += 9) {
    const edge = Math.max(Math.hypot(t[k + 3] - t[k], t[k + 4] - t[k + 1], t[k + 5] - t[k + 2]), Math.hypot(t[k + 6] - t[k], t[k + 7] - t[k + 1], t[k + 8] - t[k + 2]),
      Math.hypot(t[k + 6] - t[k + 3], t[k + 7] - t[k + 4], t[k + 8] - t[k + 5]))
    const S = Math.max(1, Math.min(24, Math.ceil(edge / H.step)))
    for (let u = 0; u <= S; u++) for (let w = 0; w <= S - u; w++) {
      const f = u / S, g = w / S, e = 1 - f - g
      add(t[k] * e + t[k + 3] * f + t[k + 6] * g, t[k + 1] * e + t[k + 4] * f + t[k + 7] * g, t[k + 2] * e + t[k + 5] * f + t[k + 8] * g)
    }
  }
  if (!P.length) for (let k = 0; k + 2 < ch.pts.length; k += 3) add(ch.pts[k], ch.pts[k + 1], ch.pts[k + 2])
  const ax = -dirZ, az = dirX
  const need = (tilt: number) => {
    const k = Math.cos(tilt), q = Math.sin(tilt), v = 1 - k
    let down = 0, over = -Infinity
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2]
      const rx = (k + v * ax * ax) * x - q * az * y + v * ax * az * z
      const ry = q * az * x + k * y - q * ax * z
      const rz = v * az * ax * x + q * ax * y + (k + v * az * az) * z
      if (-ry > down) down = -ry
      const h = heightAt(H, place.x + rx, place.z + rz)
      if (h > -Infinity) over = Math.max(over, h - base - ry)
    }
    return { down, over }
  }
  const size = me.y1 - me.y0
  const flat = need(0)
  if (!(flat.over > 0.002 * size)) return false
  if (!steep) { place.lift = Math.max(flat.down, flat.over + 0.004 * size); return true }
  const most = need(LEAN_MOST)
  if (most.over > most.down) return false
  let lo = 0, hi = LEAN_MOST
  for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2, n = need(mid); if (n.over > n.down) lo = mid; else hi = mid }
  const end = need(hi)
  place.tilt = hi; place.ax = ax; place.az = az
  place.lift = Math.max(end.down, end.over + 0.004 * size)
  return true
}

/** where the n chunks of a cluster go, by how many (in their width's units: along the plate, across it), as a zigzag: close (three a
 * triangle, four a diamond), or where that's wider than the plate leaves room for, a stepped row */
const HEAP_SLOTS: readonly (readonly [number, number])[][] = [
  [], [[0, 0]],
  [[-0.55, -0.2], [0.55, 0.22]],
  [[-0.62, -0.3], [0.6, -0.36], [-0.02, 0.5]],
  [[-1.05, -0.28], [-0.3, 0.38], [0.42, -0.34], [1.1, 0.3]],
  [[-1.4, -0.3], [-0.7, 0.4], [0, -0.33], [0.72, 0.38], [1.42, -0.26]],
]
/** (a stepped row: each a little behind or in front of the last, `swing` of its width either way) */
const heapSlot = (n: number, i: number, row: boolean, swing: number): readonly [number, number] =>
  row ? [(i - (n - 1) / 2) * 0.98, i % 2 ? swing : -swing] : HEAP_SLOTS[n]?.[i] ?? [(i - (n - 1) / 2) * 0.7, i % 2 ? 0.38 : -0.3]

/** the room a piece may take on its plate (the plate's frame, its own units: along it and across it) */
export type LayRoom = { along: number; across: number }

/**
 * How a piece's chunks (`chunks`, as they lay on the stick: x along the plate, y up, z across, their feet anywhere the rod held them) are laid
 * on its plate, the same way every time for the same `seed`: each one's move (Laid.m). By their shape, on average:
 * - longer along than across (whole shishamo, head to tail on the rod): side by side across the plate, each a little stepped from the last,
 *   all heads the one way, each turned a hair its own way;
 * - longer across (leek, okra, asparagus spears, king oyster slices): together as a bundle, a little fanned, uneven, four or more one laid in
 *   the groove on two others; lengths as long as the plate is wide turned to lie along it;
 * - else (cubes of chicken, rounds of eggplant, scallops): a loose zigzag cluster, each its own way round, the gaps uneven, one at the end
 *   leant on its neighbour.
 * Every foot down on the plate's face (the lowest any had), no two in each other, all within `room`, the lot where the stick's line was (its
 * middle). Null: one chunk, or no way found to lay them within `room` (left as they were)
 */
export function layOff(chunks: readonly Chunk[], seed: string, room: LayRoom): Laid | null {
  const n = chunks.length
  if (n < 2) return null
  const me = chunks.map((c) => measure(c.pts, true))
  const base = Math.min(...me.map((m) => m.y0))
  const ex = me.reduce((a, m) => a + (m.x1 - m.x0), 0) / n, ez = me.reduce((a, m) => a + (m.z1 - m.z0), 0) / n
  const style: LayStyle = ez >= 1.5 * ex ? 'bundle' : ex >= 1.5 * ez ? 'side' : 'heap'
  const all = measure(chunks.flatMap((c) => Array.from(c.pts)))
  const mid = [(all.x0 + all.x1) / 2, (all.z0 + all.z1) / 2]
  // (tried the way that suits it, then the other (a bundle turned or not, a cluster close or in a stepped row), each less spread out, till
  // it's within the room)
  for (let tries = 0; tries < 8; tries++) {
    const rand = seededRandom(`${seed}|${tries}`)
    const spread = 1 - Math.floor(tries / 2) * 0.22
    const places = plan(style, me, rand, spread, room, tries % 2 === 1)
    const m = new Float32Array(12 * n)
    places.forEach((p, i) => matrixOf(me[i], p, base, m, 12 * i))
    // (one leant on its neighbour (a cluster of three or more), or one of a bundle of three or more laid on the two beside it)
    if (tries < 6) settle(style, chunks, me, places, m, base, rand)
    // (the lot back where the stick's line was, and within the plate)
    const v = [0, 0, 0]
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (let i = 0; i < n; i++) {
      const p = chunks[i].pts
      for (let k = 0; k + 2 < p.length; k += 3) {
        moved(m, 12 * i, p[k], p[k + 1], p[k + 2], v)
        x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2])
      }
    }
    if (x1 - x0 > room.along || z1 - z0 > room.across) continue
    const sx = mid[0] - (x0 + x1) / 2, sz = mid[1] - (z0 + z1) / 2
    for (let i = 0; i < n; i++) { m[12 * i + 3] += sx; m[12 * i + 11] += sz }
    return { style, m }
  }
  return null
}

/** each chunk's place (its foot's middle on the plate, about where the stick's line was), its turn: by the way they're laid */
function plan(style: LayStyle, me: readonly Measure[], rand: () => number, spread: number, room: LayRoom, other: boolean): Place[] {
  const n = me.length
  const pm = (a: number) => (rand() * 2 - 1) * a
  const flat = (x: number, z: number, yaw: number): Place => ({ x, z, yaw, tilt: 0, ax: 0, az: 0, lift: 0 })
  const ex = me.map((m) => m.x1 - m.x0), ez = me.map((m) => m.z1 - m.z0)
  const avgX = ex.reduce((a, b) => a + b, 0) / n, avgZ = ez.reduce((a, b) => a + b, 0) / n
  let places: Place[]
  if (style === 'side') {
    // (side by side across the plate, in the order they were on the stick; stepped along it, one way or the other, unevenly; each a hair
    // its own way round, the lot a little askew)
    const step = rand() < 0.5 ? -1 : 1, askew = pm(0.12) * spread
    let z = 0
    places = me.map((_, i) => {
      if (i) z += (ez[i - 1] + ez[i]) / 2 * (1.04 + rand() * 0.16 * spread)
      return flat(step * (i - (n - 1) / 2) * avgX * (0.16 + rand() * 0.12) * spread + pm(0.05 * avgX), z, askew + pm(0.09) * spread)
    })
    const zm = z / 2
    for (const p of places) p.z -= zm
  } else if (style === 'bundle') {
    // (side by side along the plate, close, fanned a little; as long as the plate's nearly wide, turned to lie along it, if they fit side
    // by side across it)
    const along = (avgZ > 0.6 * room.across && ex.reduce((a, b) => a + b, 0) * 1.1 <= room.across) !== other
    const turn = along ? (rand() < 0.5 ? -1 : 1) * Math.PI / 2 : 0
    const fan = (rand() < 0.5 ? -1 : 1) * (0.07 + rand() * 0.09) * spread
    // (each one's thickness (along the stick it was on), side by side across the bundle)
    let at = 0
    places = me.map((_, i) => {
      if (i) at += (ex[i - 1] + ex[i]) / 2 * (1.02 + rand() * 0.22 * spread)
      const slide = pm(0.12) * Math.max(ex[i], ez[i]) * spread
      const yaw = turn + (i - (n - 1) / 2) * fan + pm(0.04) * spread
      return along ? flat(slide, at, yaw) : flat(at, slide, yaw)
    })
    const am = at / 2
    for (const p of places) { if (along) p.z -= am; else p.x -= am }
  } else {
    // (a loose zigzag: the chunks put in the slots in a shuffled order, the slots a little out each way, the lot turned and maybe mirrored;
    // each chunk turned its own way, no two alike)
    const d = me.reduce((a, m) => a + Math.max(m.x1 - m.x0, m.z1 - m.z0), 0) / n * (1.02 + rand() * 0.1) * Math.max(0.7, spread)
    const order = me.map((_, i) => i)
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
    // (close where it fits across the plate, else stepped, as far either way as there's room)
    const row = other || 1.9 * d > room.across, swing = Math.max(0.1, Math.min(0.34, (room.across / d - 1) / 2 - 0.04))
    const g = pm(row ? 0.12 : 0.35) * spread, flip = rand() < 0.5 ? -1 : 1, cg = Math.cos(g), sg = Math.sin(g)
    places = new Array<Place>(n)
    // (each turned on from the last by about the golden angle, give or take: no two alike however many there are)
    const yaw0 = rand() * Math.PI * 2
    order.forEach((ci, k) => {
      const [sx, sz] = heapSlot(n, k, row, swing)
      const x = (sx + pm(0.1)) * d, z = (sz + pm(0.1)) * d * flip
      places[ci] = flat(cg * x + sg * z, -sg * x + cg * z, yaw0 + k * 2.4 + pm(0.3))
    })
  }
  // (none in another: pushed apart, a little gap between, by their outlines seen from above)
  const gap = 0.02 * Math.min(avgX, avgZ)
  for (let it = 0; it < 40; it++) {
    let moved = false
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const o = overlap(footOf(me[i], places[i]), footOf(me[j], places[j]), gap)
      if (!o.d) continue
      moved = true
      const h = o.d / 2 + 1e-6
      places[i].x -= o.ux * h; places[i].z -= o.uz * h
      places[j].x += o.ux * h; places[j].z += o.uz * h
    }
    if (!moved) break
  }
  return places
}

/** (layOff's) one chunk leant on its neighbour (a cluster of three or more), or one of a bundle of four or more laid on the two it's between:
 * its matrix made again; left as it was where it won't lie so */
function settle(style: LayStyle, chunks: readonly Chunk[], me: readonly Measure[], places: Place[], m: Float32Array, base: number, rand: () => number) {
  const n = chunks.length
  if (style === 'side' || n < 3) return
  // (the bundle's: one off the end, on the groove between the two after it; the cluster's: the one farthest out, on the one nearest it)
  const dist = (a: number, b: number) => Math.hypot(places[a].x - places[b].x, places[a].z - places[b].z)
  const middle = places.reduce((a, p) => [a[0] + p.x / n, a[1] + p.z / n], [0, 0])
  let j = 0
  for (let i = 1; i < n; i++) if (Math.hypot(places[i].x - middle[0], places[i].z - middle[1]) > Math.hypot(places[j].x - middle[0], places[j].z - middle[1])) j = i
  const others = places.map((_, i) => i).filter((i) => i !== j).sort((a, b) => dist(j, a) - dist(j, b))
  const was = { ...places[j] }
  if (style === 'bundle') {
    const [a, b] = others
    const H = heightsOf(chunks, [a, b], m)
    if (!H) return
    const p = places[j]
    p.x = (places[a].x + places[b].x) / 2
    p.z = (places[a].z + places[b].z) / 2 + (rand() * 2 - 1) * 0.08 * (me[j].z1 - me[j].z0)
    p.yaw = (places[a].yaw + places[b].yaw) / 2 + (rand() * 2 - 1) * 0.05
    if (!leanOn(chunks[j], me[j], p, H, 0, 0, base, false)) { places[j] = was; return }
  } else {
    const i = others[0]
    const H = heightsOf(chunks, [i], m)
    if (!H) return
    const p = places[j]
    const dx = places[i].x - p.x, dz = places[i].z - p.z, d = Math.hypot(dx, dz) || 1
    const ux = dx / d, uz = dz / d
    // (drawn in on it by a quarter of its own width, tried a little less where it'd stand too steep)
    const w = Math.min(me[j].x1 - me[j].x0, me[j].z1 - me[j].z0)
    let ok = false
    for (const share of [0.28, 0.2, 0.12]) {
      p.x = was.x + ux * w * share; p.z = was.z + uz * w * share; p.tilt = 0; p.lift = 0
      if (leanOn(chunks[j], me[j], p, H, ux, uz, base)) { ok = true; break }
    }
    if (!ok || p.lift > 0.7 * (me[j].y1 - me[j].y0)) { places[j] = was; return }
    // (nor drawn in on another beside it)
    if (others.some((k) => k !== i && overlap(footOf(me[j], places[j]), footOf(me[k], places[k]), 0).d > 0)) { places[j] = was; return }
  }
  matrixOf(me[j], places[j], base, m, 12 * j)
}

/**
 * (for the plates' plans, game/plateSize's) how much bigger or smaller a piece laid out takes on its plate than its stick's line did: its
 * length along the plate and its width across it, each the most of `tries` servings (layOff with seeds seed|0, seed|1…) against the line's.
 * Null where it isn't laid out
 */
export function laidShare(chunks: readonly Chunk[], seed: string, room: LayRoom, tries = 6): [number, number] | null {
  const line = measure(chunks.flatMap((c) => Array.from(c.pts)))
  const lx = line.x1 - line.x0, lz = line.z1 - line.z0
  if (!(lx > 0) || !(lz > 0)) return null
  let mx = 0, mz = 0, any = false
  const v = [0, 0, 0]
  for (let t = 0; t < tries; t++) {
    const laid = layOff(chunks, `${seed}|${t}`, room)
    if (!laid) continue
    any = true
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    chunks.forEach((c, i) => {
      for (let k = 0; k + 2 < c.pts.length; k += 3) {
        moved(laid.m, 12 * i, c.pts[k], c.pts[k + 1], c.pts[k + 2], v)
        x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2])
      }
    })
    mx = Math.max(mx, (x1 - x0) / lx); mz = Math.max(mz, (z1 - z0) / lz)
  }
  return any ? [mx, mz] : null
}

/** a point of a chunk where its move puts it (for the tests and the probes) */
export function laidPoint(laid: Laid, chunk: number, x: number, y: number, z: number): [number, number, number] {
  const v = [0, 0, 0]
  moved(laid.m, 12 * chunk, x, y, z, v)
  return [v[0], v[1], v[2]]
}
