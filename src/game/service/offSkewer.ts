// Item 1669, the owner's, again (「那下來還是有一串的感覺，應修正」): what's grilled on a stick, taken off it onto its plate, laid there as a cook
// lays it, not left in the stick's straight line. Before this the rod was drawn out of the food (11-11; item 317 on the iron tray by the fire)
// and each skewer laid on its plate as one thing (item 1333): its chunks stayed just as they'd been on the rod, in one straight line, the same
// way round, the same gap between each (three shishamo head to tail across a long plate, as if the rod were still through them).
//
// Item 1831, the owner's 「請做得豐富、飽滿一些，讓東西看起來就很好吃」: heaped over the room a plate has for it (game/service/plateSize), not strewn
// one deep in its middle.
//
// Pure (no three.js): the chunks a piece's food is made of found in its meshes (chunkLabels: each a run of joined triangles, the little bits
// on it, an eye, a fleck of salt, a tip, to the chunk they're on), and a way to lay them (layOff), seeded by the serving so the same plate
// always looks the same: rounds and cubes piled up, each turned its own way, those on top in the hollows between those under them; whole fish
// and lengths (leek, okra, asparagus) side by side as a bundle, a little fanned, all heads the one way, the last ones in the grooves on top.
// Every chunk down on the plate, on its lip or on what's under it (none hanging where the rod held it up), none in another, the lot within
// the plate.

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

/** one chunk as it was on the stick, in its plate's frame (x along the plate, y up, z across it): its vertices (x, y, z one after another) and
 * its triangles' corners (nine numbers each) */
export type Chunk = { pts: ArrayLike<number>; tris: ArrayLike<number> }
/** how a piece's chunks are laid: what's as long as it's broad piled up, lengths (whole shishamo, leek, asparagus) together as a bundle */
export type LayStyle = 'heap' | 'bundle'
/** each chunk's move (its 3 by 4 matrix, row by row, in the plate's frame), the way they're laid, and how far the lot's middle is from its
 * room's (along the plate and toward its customer) */
export type Laid = { style: LayStyle; m: Float32Array; mid: readonly [number, number] }
/** the room a piece has on its plate, its own units: along the plate and across it (game/plateSize's plans give each thing its own), and how
 * square its corners are (a superellipse's power: 2 an oval, a round plate's; 5 and more near square, its share of a long one); what of it's
 * another thing's (its garnish: an oval, its middle from the room's and half its size); and the plate round it: half its length and its width,
 * its corners' round, where the room's middle is on it (along it and toward its customer), and its lip (its floor flat to `foot` in from its
 * edge, then up to `high` over it, `top` in) */
export type LayRoom = { along: number; across: number; power: number; out?: LayOut; plate?: LayPlate }
export type LayOut = { x: number; z: number; a: number; b: number }
export type LayPlate = { a: number; b: number; round: number; x: number; z: number; foot: number; top: number; high: number }
/** a room `k` times as big (from the plate's metres to a piece's own units) */
export const scaleRoom = ({ along, across, power, out: o, plate: q }: LayRoom, k: number): LayRoom => ({
  along: along * k, across: across * k, power,
  ...(o ? { out: { x: o.x * k, z: o.z * k, a: o.a * k, b: o.b * k } } : {}),
  ...(q ? { plate: { a: q.a * k, b: q.b * k, round: q.round * k, x: q.x * k, z: q.z * k, foot: q.foot * k, top: q.top * k, high: q.high * k } } : {}),
})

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

/** a chunk about its own middle: its half sizes; the points it can come to rest on (its under side's and its flanks', x, y, z one after
 * another); its triangles; and the points farthest out round it, for whether it's within its room */
type Body = { c: Vec3; hx: number; hy: number; hz: number; low: Float32Array; tris: Float32Array; rim: Float32Array }
/** how many of a chunk's farthest points are kept (Body.rim): so many ways round it, of its upper half and of its lower (tipped, a tall
 * one's top goes out farther than its foot) */
const ROUND = 11, RIM = 2 * ROUND
function bodyOf(ch: Chunk): Body {
  const p = ch.pts
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0; i + 2 < p.length; i += 3) {
    x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i])
    y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1])
    z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2])
  }
  const c: Vec3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], hy = (y1 - y0) / 2
  const low: number[] = [], rim = new Float32Array(3 * RIM), far = new Float32Array(RIM).fill(-1)
  for (let i = 0; i + 2 < p.length; i += 3) {
    const x = p[i] - c[0], y = p[i + 1] - c[1], z = p[i + 2] - c[2]
    if (y < 0.3 * hy) low.push(x, y, z)
    const k = (Math.floor(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * ROUND) % ROUND) + (y > 0 ? 0 : ROUND), d = x * x + z * z
    if (d > far[k]) { far[k] = d; rim[3 * k] = x; rim[3 * k + 1] = y; rim[3 * k + 2] = z }
  }
  const t = ch.tris, tris = new Float32Array(t.length)
  for (let i = 0; i + 8 < t.length; i += 9) {
    for (let k = 0; k < 9; k++) tris[i + k] = t[i + k] - c[k % 3]
    const y = (tris[i + 1] + tris[i + 4] + tris[i + 7]) / 3
    if (y < 0.3 * hy) low.push((tris[i] + tris[i + 3] + tris[i + 6]) / 3, y, (tris[i + 2] + tris[i + 5] + tris[i + 8]) / 3)
  }
  return { c, hx: (x1 - x0) / 2, hy, hz: (z1 - z0) / 2, low: Float32Array.from(low), tris, rim }
}

/** where a chunk's middle is, and how it's turned: round (`yaw`), and tipped `tx` about the plate's length and `tz` about its width */
type Pose = { x: number; z: number; yaw: number; tx: number; tz: number }
/** a pose's turn, row by row (scratch) */
const R = new Float64Array(9)
function turnOf(p: Pose) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), a = Math.hypot(p.tx, p.tz)
  // (round the upright: x' = c x + s z, z' = -s x + c z; then about the level axis (tx, tz), Rodrigues)
  if (a < 1e-6) { R[0] = c; R[1] = 0; R[2] = s; R[3] = 0; R[4] = 1; R[5] = 0; R[6] = -s; R[7] = 0; R[8] = c; return }
  const ax = p.tx / a, az = p.tz / a, k = Math.cos(a), q = Math.sin(a), v = 1 - k
  const t0 = k + v * ax * ax, t1 = -q * az, t2 = v * ax * az, t3 = q * az, t5 = -q * ax, t6 = v * az * ax, t7 = q * ax, t8 = k + v * az * az
  R[0] = t0 * c - t2 * s; R[1] = t1; R[2] = t0 * s + t2 * c
  R[3] = t3 * c - t5 * s; R[4] = k; R[5] = t3 * s + t5 * c
  R[6] = t6 * c - t8 * s; R[7] = t7; R[8] = t6 * s + t8 * c
}

/** how high what's lying there already reaches over the plate's face, over a grid of CELLS by CELLS on it (scratch: one plate's at a time).
 * Cells of 2.2 mm on a round plate: at 4.5 a mushroom's cap was held up by another's side 4 mm off it, 14 mm over the plate */
const CELLS = 112
const TOP = new Float32Array(CELLS * CELLS)
let AT_X = 0, AT_Z = 0, STEP = 1
/** the plate bare: its floor, and its lip where the room comes to it */
function bare({ plate: q }: LayRoom) {
  TOP.fill(0)
  if (!q) return
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const x = Math.abs(q.x + AT_X + (i + 0.5) * STEP), z = Math.abs(q.z + AT_Z + (j + 0.5) * STEP)
    const dx = x - (q.a - q.round), dz = z - (q.b - q.round)
    // (how far in from the plate's edge)
    const d = dx > 0 && dz > 0 ? q.round - Math.hypot(dx, dz) : Math.min(q.a - x, q.b - z)
    if (d < q.foot) TOP[j * CELLS + i] = d <= q.top ? q.high : (q.high * (q.foot - d)) / (q.foot - q.top)
  }
}

/** how far its middle comes down to over the plate, set down there as `R` turns it: the first of its points to meet the plate or what's on it */
function restAt(b: Body, x: number, z: number): number {
  const p = b.low
  let y = 0
  for (let i = 0; i < p.length; i += 3) {
    const u = p[i], v = p[i + 1], w = p[i + 2]
    const ix = Math.floor((x + R[0] * u + R[1] * v + R[2] * w - AT_X) / STEP), iz = Math.floor((z + R[6] * u + R[7] * v + R[8] * w - AT_Z) / STEP)
    const under = ix < 0 || iz < 0 || ix >= CELLS || iz >= CELLS ? 0 : TOP[iz * CELLS + ix]
    const up = under - (R[3] * u + R[4] * v + R[5] * w)
    if (up > y) y = up
  }
  return y
}

/** every cell a chunk covers, turned by `R` about (x, y, z): `see` told each and how high each of its faces is there */
function cover(b: Body, x: number, y: number, z: number, see: (cell: number, h: number) => void) {
  const t = b.tris
  for (let i = 0; i + 8 < t.length; i += 9) {
    const ax = x + R[0] * t[i] + R[1] * t[i + 1] + R[2] * t[i + 2], ay = y + R[3] * t[i] + R[4] * t[i + 1] + R[5] * t[i + 2], az = z + R[6] * t[i] + R[7] * t[i + 1] + R[8] * t[i + 2]
    const bx = x + R[0] * t[i + 3] + R[1] * t[i + 4] + R[2] * t[i + 5], by = y + R[3] * t[i + 3] + R[4] * t[i + 4] + R[5] * t[i + 5], bz = z + R[6] * t[i + 3] + R[7] * t[i + 4] + R[8] * t[i + 5]
    const cx = x + R[0] * t[i + 6] + R[1] * t[i + 7] + R[2] * t[i + 8], cy = y + R[3] * t[i + 6] + R[4] * t[i + 7] + R[5] * t[i + 8], cz = z + R[6] * t[i + 6] + R[7] * t[i + 7] + R[8] * t[i + 8]
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(area) < 1e-12) continue
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - AT_X) / STEP - 0.5)), i1 = Math.min(CELLS - 1, Math.floor((Math.max(ax, bx, cx) - AT_X) / STEP - 0.5))
    const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - AT_Z) / STEP - 0.5)), j1 = Math.min(CELLS - 1, Math.floor((Math.max(az, bz, cz) - AT_Z) / STEP - 0.5))
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const px = AT_X + (k + 0.5) * STEP - ax, pz = AT_Z + (j + 0.5) * STEP - az
      const f = (px * (cz - az) - (cx - ax) * pz) / area, g = ((bx - ax) * pz - px * (bz - az)) / area
      if (f < -1e-6 || g < -1e-6 || f + g > 1 + 1e-6) continue
      see(j * CELLS + k, ay + f * (by - ay) + g * (cy - ay))
    }
  }
}

/** how steep a chunk may lie on another (radians): one of a pile, a length as part of a bundle */
const TIP = { heap: 0.5, bundle: 0.3 }
/** how far a bundle's lengths are off lying the one way (radians) */
const FAN = 0.13
/** how many of a piece's chunks go on top of the first layer at the least: a pile, not a row, once there's enough of them */
const ON_TOP = [0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4]
/** what lying a chunk's width off its place costs it, against its own height more over the plate: its first layer's kept near its place, those
 * on top left to find a hollow */
const HOLD = { base: 2.4, top: 0.5 }
/** how many places a chunk's tried in, how many of the best are gone on from, and in how many ever finer steps */
const TRIES = 20, BEST = 2, FINER = 4
/** how many ways of laying the lot are tried, and what one's height is worth against what it covers of its room: the lot broad and full, not a
 * tower with its plate bare round it. (Item 1927: 7 before; on the new plates' lip one of the shishamo's ways stood three high and left more of
 * its plate bare (0.40 of it covered, 0.44 before): one more tried, each kind's worst way covers as much as on the old ones, within 0.004) */
const LAYS = 8, HIGH = 0.09

/** what lying in a row as they were on the stick takes off a heap's worth (the owner's 「那下來還是有一串的感覺」, item 1669) */
const IN_LINE = 0.5
/** how much `n` chunks' middles (six numbers a pose, x and z first) lie in one line: 1 all in it, 0 off it by a quarter of a chunk's width */
function inLine(at: Float32Array, n: number, size: number): number {
  if (n < 3) return 0
  let mx = 0, mz = 0, xx = 0, zz = 0, xz = 0
  for (let i = 0; i < n; i++) { mx += at[6 * i] / n; mz += at[6 * i + 1] / n }
  for (let i = 0; i < n; i++) { const x = at[6 * i] - mx, z = at[6 * i + 1] - mz; xx += x * x / n; zz += z * z / n; xz += x * z / n }
  const thin = Math.sqrt(Math.max(0, (xx + zz) / 2 - Math.hypot((xx - zz) / 2, xz)))
  return Math.max(0, 1 - thin / (0.25 * size))
}

/** what of its box round it a superellipse of a power fills */
const filled = (power: number) => 1 - 0.72 / Math.pow(power, 1.75)
/** half a room's reach across, at `v` of its half depth `b` */
const chord = (v: number, a: number, b: number, power: number) => { const k = Math.abs(v) / b; return k >= 1 ? 0 : a * Math.pow(1 - Math.pow(k, power), 1 / power) }

/**
 * Where a pile's first layer goes, about its room's middle, its chunks as rounds `r` across settled in it (their radii): pushed out of each other,
 * off what's another thing's (`out`) and in from its edge, drawn to its middle; of a few tries the one with the least in each other. [x, z] each
 */
function rounds(r: readonly number[], a: number, b: number, power: number, out: LayOut | undefined, rand: () => number): [number, number][] {
  let best: [number, number][] = [], least = Infinity
  for (let t = 0; t < 3; t++) {
    const at = r.map((): [number, number] => [(rand() * 2 - 1) * a * 0.6, (rand() * 2 - 1) * b * 0.6])
    for (let it = 0; it < 70; it++) {
      for (let i = 0; i < r.length; i++) {
        at[i][0] *= 0.985; at[i][1] *= 0.985
        for (let j = i + 1; j < r.length; j++) {
          const dx = at[j][0] - at[i][0] || 1e-4, dz = at[j][1] - at[i][1], d = Math.hypot(dx, dz), o = r[i] + r[j] - d
          if (o <= 0) continue
          const k = o / d / 2
          at[i][0] -= dx * k; at[i][1] -= dz * k; at[j][0] += dx * k; at[j][1] += dz * k
        }
        if (out) {
          const dx = at[i][0] - out.x, dz = at[i][1] - out.z, s = Math.hypot(dx / (out.a + 0.8 * r[i]), dz / (out.b + 0.8 * r[i]))
          if (s < 1) { at[i][0] = out.x + dx / Math.max(s, 0.05); at[i][1] = out.z + dz / Math.max(s, 0.05) }
        }
        const aa = Math.max(0.02 * a, a - r[i] * 0.92), bb = Math.max(0.02 * b, b - r[i] * 0.92)
        const s = Math.pow(Math.pow(Math.abs(at[i][0]) / aa, power) + Math.pow(Math.abs(at[i][1]) / bb, power), 1 / power)
        if (s > 1) { at[i][0] /= s; at[i][1] /= s }
      }
    }
    let in_ = 0
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) in_ += Math.max(0, r[i] + r[j] - Math.hypot(at[j][0] - at[i][0], at[j][1] - at[i][1])) ** 2
    if (in_ < least) { least = in_; best = at }
  }
  return best
}
/**
 * Where a bundle's first layer goes: its lengths (`long`, and `wide` each, half sizes) side by side, the lot's middle `off` the room's, each as
 * far along as keeps it in the room (`au` and `av` half its size along them and across) and off what's another thing's, where there's room for
 * that. [along, across] each
 */
function ranked(wide: readonly number[], long: number, off: number, au: number, av: number, power: number, out: { u: number; v: number; a: number; b: number } | undefined): [number, number][] {
  const at: [number, number][] = []
  let v = off - wide.reduce((s, w) => s + w, 0), was = 0
  for (const w of wide) {
    const mid = v + w, c = chord(Math.min(av * 0.98, Math.abs(mid) + 0.4 * w), au, av, power)
    let lo = -c, hi = c
    const dv = out ? Math.max(0, Math.abs(mid - out.v) - 0.85 * w) : 1
    if (out && dv < out.b) { const e = 0.8 * out.a * Math.sqrt(1 - (dv / out.b) ** 2); if (out.u >= 0) hi = Math.min(hi, out.u - e); else lo = Math.max(lo, out.u + e) }
    // (no room for all of it: as far from what's in its way as keeps it on the plate)
    const half = (hi - lo) / 2 - long, at0 = (lo + hi) / 2
    was = half <= 0 ? at0 : Math.min(at0 + half, Math.max(at0 - half, was))
    at.push([was, mid])
    v += 2 * w
  }
  return at
}

/** how many ways a kind's laid in one room: enough that two plates of it side by side aren't alike, few enough that most of a night's are
 * known already (working one out takes 3 to 12 ms) */
const WAYS = 4
/** how big a portion comes against its kind's own size at the most (scene/props/Dish's jitter): a way's worked out for that, and drawn in for
 * the smaller ones */
export const OWN_MOST = 1.04
/** a way of laying a piece's chunks: each one's place and turn (a Pose's five numbers) and how high its middle is over the plate's floor */
type Way = { style: LayStyle; at: Float32Array }
/** the ways worked out so far, for a portion of its kind's own size */
const KNOWN = new Map<string, Way>()
/** a portion: its kind, and how big it is against its kind's own size (its node's own scale) */
export type Portion = { kind: string; own: number }

/** a chunk set down as `R` turns it: every bit of its under side against what's there, not only its points (a point's a little off its cell's
 * middle, so on a steep side it's told a little high); how high its middle is then */
function setDown(body: Body, x: number, z: number) {
  let y = Math.max(0, restAt(body, x, z) - 0.5 * STEP)
  cover(body, x, 0, z, (cell, h) => { y = Math.max(y, TOP[cell] - h) })
  cover(body, x, y, z, (cell, h) => { if (h > TOP[cell]) TOP[cell] = h })
  return y
}

/** the best found of a few ways (LAYS) of laying a piece's chunks (`bodies`) in a room */
function wayOf(bodies: readonly Body[], seed: string, room: LayRoom): Way {
  const n = bodies.length, mean = (f: (b: Body) => number) => bodies.reduce((a, b) => a + f(b), 0) / n
  const hx = mean((b) => b.hx), hz = mean((b) => b.hz), high = 2 * mean((b) => b.hy)
  // (short lengths in room for two of them end to end: a heap, not a stack in the middle with the plate bare either side)
  const style: LayStyle = Math.max(hx, hz) >= 1.5 * Math.min(hx, hz) && Math.max(room.along, room.across) < 3.6 * Math.max(hx, hz) ? 'bundle' : 'heap'
  const a = room.along / 2, b = room.across / 2, power = room.power, out = room.out, tip = TIP[style], rand = seededRandom(seed)
  const pm = (v: number) => (rand() * 2 - 1) * v
  STEP = (Math.max(room.along, room.across) * 1.2) / CELLS
  AT_X = AT_Z = -(STEP * CELLS) / 2
  const size = 2 * Math.min(hx, hz)
  // (the way a bundle lies: its lengths along the room's longer side; heads (their near ends across the stick) toward the plate's left)
  const across = room.across > 1.15 * room.along, way = (hz >= hx ? Math.PI / 2 : 0) - (across ? Math.PI / 2 : 0)
  // (how many the first layer takes at the most)
  const area = 4 * a * b * filled(power) - (out ? Math.PI * out.a * out.b : 0), wide = across ? a : b
  const fits = style === 'bundle' ? Math.floor((2.06 * wide) / size) : Math.ceil((1.05 * area) / (4 * hx * hz))
  const most = Math.max(1, Math.min(n - (ON_TOP[n] ?? 4), fits))
  const p: Pose = { x: 0, z: 0, yaw: 0, tx: 0, tz: 0 }
  /** what lying there costs: how high its middle is (in its own heights), how far off its place, how far over its room's edge, and how far on
   * what's another thing's */
  const cost = (body: Body, to: readonly [number, number], hold: number, lean: number) => {
    turnOf(p)
    const up = Math.max(0, restAt(body, p.x, p.z) / high - 0.5)
    let over = 0, on = out ? Math.max(0, 1 - Math.hypot((p.x - out.x) / out.a, (p.z - out.z) / out.b)) : 0
    for (let k = 0; k < RIM; k++) {
      const u = body.rim[3 * k], v = body.rim[3 * k + 1], w = body.rim[3 * k + 2]
      const px = p.x + R[0] * u + R[1] * v + R[2] * w, pz = p.z + R[6] * u + R[7] * v + R[8] * w
      if (out) on = Math.max(on, 1 - Math.hypot((px - out.x) / out.a, (pz - out.z) / out.b))
      const s = Math.pow(Math.abs(px) / a, power) + Math.pow(Math.abs(pz) / b, power)
      if (s > 1) over = Math.max(over, Math.pow(s, 1 / power) - 1)
    }
    const dx = (p.x - to[0]) / size, dz = (p.z - to[1]) / size
    return up + 0.5 * up * up + hold * (dx * dx + dz * dz) + 6 * over + 120 * over * over + 0.8 * on + 4 * on * on + (style === 'bundle' ? 5 * (p.yaw - lean) ** 2 : 0)
  }
  let best = new Float32Array(6 * n), worth = -Infinity
  for (let lay = 0; lay < LAYS; lay++) {
    bare(room)
    // (a layer's fewer the oftener it's tried)
    const base = Math.max(1, most - (lay % 3)), at: [number, number][] = []
    if (style === 'bundle') {
      const w = bodies.slice(0, base).map((q) => 0.97 * Math.min(q.hx, q.hz)), all = w.reduce((s, v) => s + v, 0), [au, av] = across ? [b, a] : [a, b]
      const slack = Math.max(0, av - all), o = out && (across ? { u: out.z, v: out.x, a: out.b, b: out.a } : { u: out.x, v: out.z, a: out.a, b: out.b })
      // (away from what's another thing's, as far as there's room)
      const off = -Math.sign(o?.v ?? 1) * slack * (lay < 3 ? 0.6 : rand())
      for (const [u, v] of ranked(w, 0.96 * Math.max(hx, hz), off, au, av, power, o)) { const s = u + pm(0.05) * Math.max(hx, hz); at.push(across ? [v, s] : [s, v]) }
    } else at.push(...rounds(bodies.slice(0, base).map((q) => (lay < 4 ? 0.98 : 1.04) * Math.sqrt(q.hx * q.hz)), a, b, power, out, rand))
    const mx = at.reduce((s, q) => s + q[0], 0) / base, mz = at.reduce((s, q) => s + q[1], 0) / base, poses = new Float32Array(6 * n)
    let bad = 0
    for (let i = 0; i < n; i++) {
      const body = bodies[i], first = i < base, hold = first ? HOLD.base : HOLD.top
      // (those on top round the middle of the first layer)
      const to: [number, number] = first ? at[i] : [mx + pm(0.3) * size, mz + pm(0.3) * size]
      const lean = way + pm(FAN), reach = (first ? 0.3 : 1.1) * size
      const good: { c: number; p: Pose }[] = []
      for (let k = 0; k < TRIES; k++) {
        p.x = to[0] + (k ? pm(reach) : 0); p.z = to[1] + (k ? pm(reach) : 0)
        p.yaw = style === 'bundle' ? lean : rand() * Math.PI * 2
        p.tx = p.tz = 0
        const c = cost(body, to, hold, lean)
        if (good.length === BEST && c >= good[BEST - 1].c) continue
        good.push({ c, p: { ...p } })
        good.sort((u, v) => u.c - v.c)
        if (good.length > BEST) good.pop()
      }
      for (const it of good) {
        let step = 0.25
        for (let r = 0; r < FINER; r++, step *= 0.5) for (let again = 0; again < 4; again++) {
          const was = it.c, q = it.p
          const go = (dx: number, dz: number, dy: number, tx: number, tz: number) => {
            p.x = q.x + dx * step * size; p.z = q.z + dz * step * size; p.yaw = q.yaw + 2 * dy * step; p.tx = q.tx + tx * step; p.tz = q.tz + tz * step
            if (p.tx * p.tx + p.tz * p.tz > tip * tip) return
            const c = cost(body, to, hold, lean)
            if (c < it.c - 1e-6) { it.c = c; it.p = { ...p } }
          }
          go(1, 0, 0, 0, 0); go(-1, 0, 0, 0, 0); go(0, 1, 0, 0, 0); go(0, -1, 0, 0, 0)
          go(0, 0, 0, 1, 0); go(0, 0, 0, -1, 0); go(0, 0, 0, 0, 1); go(0, 0, 0, 0, -1)
          go(0, 0, 1, 0, 0); go(0, 0, -1, 0, 0)
          if (it.c >= was - 1e-6) break
        }
      }
      Object.assign(p, good.reduce((u, v) => (v.c < u.c ? v : u)).p)
      // (how far over the room's edge, or on what's another thing's, that is)
      const here = cost(body, [p.x, p.z], 0, p.yaw), up = Math.max(0, restAt(body, p.x, p.z) / high - 0.5)
      bad += Math.max(0, here - up * (1 + 0.5 * up))
      poses.set([p.x, p.z, p.yaw, p.tx, p.tz, setDown(body, p.x, p.z)], 6 * i)
    }
    // (what it covers of its room, and how high it stands)
    let full = 0, top = 0
    for (let k = 0; k < TOP.length; k++) { if (TOP[k] > 0.2 * high) full++; if (TOP[k] > top) top = TOP[k] }
    const good = (full * STEP * STEP) / area - HIGH * Math.max(0, top / high - 1.5) - bad - (style === 'heap' ? IN_LINE * inLine(poses, n, size) : 0)
    if (good > worth) { worth = good; best = poses }
  }
  return { style, at: best }
}

/**
 * How a piece's chunks (`chunks`, as they lay on the stick: x along the plate, y up, z across, their feet anywhere the rod held them) are laid
 * on its plate, the same way every time for the same `seed`: each one's move (Laid.m). As a cook heaps them (item 1831, the owner's 「請做得豐富、
 * 飽滿一些」「蔬菜和菇疊出高度」): the first layer over its room, then the rest on top, each come to rest where it lies lowest near its place, in
 * a hollow between those under it, tipped till it's down on what holds it up; of a few ways of laying them the one that covers most of its room
 * and stands lowest. Chunks as long as they're broad (chicken, scallops, tomatoes) turned any way; lengths (whole shishamo, asparagus) side by
 * side along the room's longer side, a little fanned, heads the one way, the last in the grooves on top. None in another; all within `room`, or
 * as near as they'll go, and off what's another thing's in it; the lot where the stick's line was (its middle; Laid.mid tells how far from its
 * room's that is to lie). `of`: which kind's portion it is, laid one of the few ways its kind is in that room (WAYS), each worked out once.
 * Null: one chunk
 */
export function layOff(chunks: readonly Chunk[], seed: string, room: LayRoom, of?: Portion): Laid | null {
  const n = chunks.length
  if (n < 2) return null
  const bodies = chunks.map(bodyOf)
  let way: Way, own = 1
  if (of) {
    own = of.own
    const { along, across, power, out, plate } = room
    const key = [of.kind, n, Math.floor(seededRandom(seed)() * WAYS), ...[along, across, power, out?.x ?? 0, out?.z ?? 0, out?.a ?? 0, out?.b ?? 0, plate?.x ?? 0, plate?.z ?? 0].map((v) => Math.round(v * 200))].join('|')
    let known = KNOWN.get(key)
    if (!known) {
      const got = wayOf(bodies, key, scaleRoom(room, own / OWN_MOST))
      for (let i = 0; i < n; i++) for (const k of [0, 1, 5]) got.at[6 * i + k] /= own
      if (KNOWN.size > 600) KNOWN.clear()
      KNOWN.set(key, (known = got))
    }
    way = known
  } else way = wayOf(bodies, seed, room)
  const m = new Float32Array(12 * n), p: Pose = { x: 0, z: 0, yaw: 0, tx: 0, tz: 0 }
  for (let i = 0; i < n; i++) {
    const at = way.at, c = bodies[i].c, where = [at[6 * i] * own, at[6 * i + 5] * own, at[6 * i + 1] * own]
    p.yaw = at[6 * i + 2]; p.tx = at[6 * i + 3]; p.tz = at[6 * i + 4]
    turnOf(p)
    for (let r = 0; r < 3; r++) {
      m[12 * i + 4 * r] = R[3 * r]; m[12 * i + 4 * r + 1] = R[3 * r + 1]; m[12 * i + 4 * r + 2] = R[3 * r + 2]
      m[12 * i + 4 * r + 3] = where[r] - (R[3 * r] * c[0] + R[3 * r + 1] * c[1] + R[3 * r + 2] * c[2])
    }
  }
  // (the lot back where the stick's line was, its middle there and its foot the lowest any had)
  const box = (put: (i: number, k: number, out: number[]) => void) => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], v = [0, 0, 0]
    chunks.forEach((c, i) => {
      for (let k = 0; k + 2 < c.pts.length; k += 3) { put(i, k, v); for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], v[e]); hi[e] = Math.max(hi[e], v[e]) } }
    })
    return { lo, hi }
  }
  const was = box((i, k, v) => { const c = chunks[i].pts; v[0] = c[k]; v[1] = c[k + 1]; v[2] = c[k + 2] })
  const now = box((i, k, v) => { const c = chunks[i].pts; moved(m, 12 * i, c[k], c[k + 1], c[k + 2], v) })
  const mid: [number, number] = [(now.lo[0] + now.hi[0]) / 2, (now.lo[2] + now.hi[2]) / 2]
  const to = [(was.lo[0] + was.hi[0]) / 2 - mid[0], was.lo[1], (was.lo[2] + was.hi[2]) / 2 - mid[1]]
  for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) m[12 * i + 4 * r + 3] += to[r]
  return { style: way.style, m, mid }
}

/** a point moved by one of the matrices */
const moved = (m: ArrayLike<number>, at: number, x: number, y: number, z: number, out: number[]) => {
  out[0] = m[at] * x + m[at + 1] * y + m[at + 2] * z + m[at + 3]
  out[1] = m[at + 4] * x + m[at + 5] * y + m[at + 6] * z + m[at + 7]
  out[2] = m[at + 8] * x + m[at + 9] * y + m[at + 10] * z + m[at + 11]
  return out
}
/** a point of a chunk where its move puts it (for the tests and the probes) */
export function laidPoint(laid: Laid, chunk: number, x: number, y: number, z: number): [number, number, number] {
  const v = [0, 0, 0]
  moved(laid.m, 12 * chunk, x, y, z, v)
  return [v[0], v[1], v[2]]
}
