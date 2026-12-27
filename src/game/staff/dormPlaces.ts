// (item 1960, the owner's 「員工在2樓，沒事的時候也會做做其它事，看看書、看看漫畫或電視、幫忙打掃…整體很生活化」) The room upstairs as those living in
// it go about it: what stands in it, where each thing they do is done, and the way from one place to another round the table, the futons'
// cushions and one another. Pure numbers, in blender/dorm.py's frame (metres, y up, the open front to +z, the mats' top at 0.055); what's new in it
// stands where blender/dormlife.py builds it.

export type Pt = { x: number; z: number }

/** the room: its walls' inner faces and its open front, where the mats end and the landing's boards begin, the floor's top */
export const ROOM = { x0: -1.8, x1: 1.8, z0: -1.35, z1: 1.35, mats: 0.9, floor: 0.055 } as const
/** (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」) the balcony outside the landing's wall, as high as the mats: that wall's outer face, its rails' inner ones; and the way out to it, the
 * glass door's opening in the wall (its leaf slides off toward -z) */
export const BALCONY = { x0: 1.9, x1: 3.005, z0: -1.303, z1: 1.303 } as const
export const DOORWAY = { x0: ROOM.x1, x1: BALCONY.x0, z0: -0.7, z1: -0.1 } as const
/** (item 2015) a basketful of washing: five to wear, four towels */
export const CLOTHES = 5, TOWELS = 4, WASH_ALL = CLOTHES + TOWELS
/** the balcony's pole for it (blender/dorm.py's LINE_X, LINE_Y), along it from end to end, over the heads of those living there; where along it the n-th piece hangs: the clothes from the front end on, each
 * across the pole on its hanger, then the towels as far as past the door, pegged along it */
export const LINE = { x: 2.7, y: 0.8 } as const
export const alongLine = (n: number) => (n < CLOTHES ? 1.06 - 0.235 * n : -0.13 - 0.27 * (n - CLOTHES))
/** which of the model's shapes it is (blender/dormlife.py) */
export const dryShape = (n: number) => (n < CLOTHES ? `DryShirt${n % 4}` : `DryTowel${n - CLOTHES}`)
/** one of them as they stand: their round body's half width, and with their hands at their sides */
export const BODY_R = 0.216
export const HANDS_R = 0.3

/** the low table: its middle, its half width, its top */
export const TABLE = { x: -0.45, z: 0, r: 0.42, top: 0.34 } as const
/** the television's screen, what those watching it turn to */
export const TV_AT = { x: 0.47, y: 0.73, z: -1.13 } as const
/** the stair's head on the landing (blender/dorm.py's DormStairTop) */
export const STAIR_TOP: Pt = { x: 1.355, z: -0.35 }

/** a cushion's half sizes and how thick it is */
export const CUSHION = { hx: 0.27, hz: 0.29, h: 0.07 } as const
/** the four cushions round the table: those living in have the first three, the fourth is the spare one (the owner's as he comes up to sit with them; the
 * washing's folded on it) */
export const CUSHIONS: readonly Pt[] = [{ x: -1.07, z: 0.08 }, { x: 0.17, z: 0.05 }, { x: -0.43, z: -0.62 }, { x: -1.18, z: 0.74 }]

/** sat this much further out from the table than the cushion's middle: a round body's front just clear of the table's edge */
const SEAT_OUT = 0.03
/** where one sits on the cushion `k`, turned to the table */
export function seatOf(k: number): Pt & { yaw: number } {
  const c = CUSHIONS[k], dx = TABLE.x - c.x, dz = TABLE.z - c.z, d = Math.hypot(dx, dz)
  return { x: c.x - (dx / d) * SEAT_OUT, z: c.z - (dz / d) * SEAT_OUT, yaw: Math.atan2(dx, dz) }
}
/** the way round from a place to a point (0 along +z, to the open front; positive turning to +x) */
export const facing = (from: Pt, to: Pt) => Math.atan2(to.x - from.x, to.z - from.z)

/** the things new in the room (blender/dormlife.py builds them here): the low shelf of books and comics under the window with the snacks, the pads and
 * the charger on it; the console beside the television; the towels' rack and the washing's basket in the front corner; the stick vacuum in its
 * dock by the closet */
export const SHELF = { x0: -0.72, x1: 0.08, z0: -1.34, z1: -1.1, top: 0.435 } as const
export const CONSOLE = { x0: -0.075, x1: 0.025, z0: -1.3, z1: -1.12, top: 0.735 } as const
export const RACK = { x0: -1.78, x1: -1.36, z0: 1.2, z1: 1.32, bar: 0.6 } as const
export const BASKET = { x: -0.86, z: 1.17, r: 0.15, h: 0.2 } as const
/** where the folded washing's piled up, before whoever's folding it on the spare cushion */
export const PILE: Pt = { x: -1.19, z: 1.18 }
export const DOCK: Pt = { x: -1.7, z: -0.76 }

/** where the things they do are done, and which way they face there */
export const SPOTS = {
  /** before the shelf's right end and the console, clear of whoever's sat behind the table; and before its left end, by the safe */
  shelf: { x: -0.02, z: -0.77, yaw: Math.PI + 0.32 },
  shelfL: { x: -0.95, z: -0.67, yaw: Math.PI - 0.62 },
  /** at the vacuum's dock */
  dock: { x: -1.44, z: -0.6, yaw: -2.1 },
  /** on the open mat, to the room's front */
  mat: { x: 0.12, z: 0.86, yaw: 1.1 },
  /** lying on the open mat with a comic: the feet end (clear of whoever's at the wastebasket), the head off to the left and to the front */
  lie: { x: 0.31, z: 0.92, yaw: -1.37 },
  /** the same, on their back: turned about, so their head's at the same end */
  lieBack: { x: 0.27, z: 0.93, yaw: Math.PI - 1.37 },
  /** folding the washing on the spare cushion, the basket and the pile before them */
  fold: { x: -1.18, z: 0.74, yaw: 0 },
  /** before the towels' rack */
  rack: { x: -1.56, z: 0.88, yaw: 0 },
  /** by the wastebasket */
  bin: { x: 0.68, z: 0.72, yaw: 0.05 },
  /** by the stair's head, seeing someone off or in */
  stair: { x: 0.98, z: -0.52, yaw: Math.PI / 2 },
  /** (item 2015) out on the balcony, at its front rail over the street */
  rail: { x: 2.22, z: 1, yaw: 0 },
} as const
/** (item 2015) before the n-th piece of the washing's place on the balcony's pole, turned to it: far enough from the clothes on their hangers, across the pole, for them to come down before one; the
 * towels, pegged along it, nearer */
export type LineId = `line${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`
export const lineAt = (n: number): Pt & { yaw: number } => ({ x: LINE.x - (n < CLOTHES ? 0.39 : 0.31), z: alongLine(n), yaw: Math.PI / 2 })
export type SpotId = keyof typeof SPOTS | 'seat0' | 'seat1' | 'seat2' | 'seat3' | LineId
export const spotAt = (s: SpotId): Pt & { yaw: number } => (s === 'seat0' ? seatOf(0) : s === 'seat1' ? seatOf(1) : s === 'seat2' ? seatOf(2) : s === 'seat3' ? seatOf(3) : s in SPOTS ? SPOTS[s as keyof typeof SPOTS] : lineAt(+s.slice(4)))

// ---------------------------------------------------------------- which way they're turned
/** (item 2014, the owner's 「這邊不曉得為何會面著牆壁」: those sat side by side on the mat looked the way the view comes in, 40 cm from the room's front wall) nearer than this straight before one's eyes, a
 * wall's stared at (m) */
export const WALL_NEAR = 0.6
/** how far off the wall is, straight ahead of one at `p` turned `yaw` (m): the front one like the others, though it's not drawn with the view come in past it (item 2015: out on the balcony, the house's
 * own; over its rails it's the street and the sky) */
export function wallAhead(p: Pt, yaw: number): number {
  const s = Math.sin(yaw), c = Math.cos(yaw), e = 1e-6
  if (p.x > DOORWAY.x1) return s < -e ? (BALCONY.x0 - p.x) / s : Infinity
  return Math.min(s > e ? (ROOM.x1 - p.x) / s : s < -e ? (ROOM.x0 - p.x) / s : Infinity, c > e ? (ROOM.z1 - p.z) / c : c < -e ? (ROOM.z0 - p.z) / c : Infinity)
}
/** the places at something that stands against a wall, or by it: turned to that, whatever's behind it */
export const AT_A_WALL: ReadonlySet<string> = new Set(['shelf', 'shelfL', 'dock', 'fold', 'rack', 'bin'])
/** across the room, three quarters to its front: how one with nothing particular to look at stands on the open mat (their face still seen as the view comes in) */
export const ACROSS = 1.2
export const across = (p: Pt) => (p.x > 0.45 ? -ACROSS : ACROSS)
/** as near as can be to the way they're turned, but not at a wall */
export function offWall(p: Pt, yaw: number): number {
  if (wallAhead(p, yaw) >= WALL_NEAR) return yaw
  for (let by = 0.15; by < Math.PI; by += 0.15) for (const to of [yaw + by, yaw - by]) if (wallAhead(p, to) >= WALL_NEAR + 0.2) return to
  return across(p)
}

/** the vacuum's rounds of the open mat: along before the table and back, turned at its ends (the nozzle's 0.6 m ahead of them) */
export const VACUUM_WAY: readonly Pt[] = [{ x: -1.42, z: 0.72 }, { x: -0.98, z: 0.76 }, { x: 0.0, z: 0.76 }, { x: 0.08, z: 0.8 }, { x: 0.0, z: 0.84 }, { x: -0.62, z: 0.82 }]

// ---------------------------------------------------------------- what's in the way
type Box = { x0: number; x1: number; z0: number; z1: number }
type Round = { x: number; z: number; r: number }
const BOXES: readonly Box[] = [
  // (the chest, the safe, the shelf, the console, the television's stand and set)
  { x0: -1.8, x1: -1.22, z0: -1.35, z1: -0.91 }, { x0: -1.18, x1: -0.76, z0: -1.35, z1: -0.935 }, SHELF, CONSOLE, { x0: 0.06, x1: 0.88, z0: -1.35, z1: -0.95 },
  // (the stair's well and its rail; the wall between the television and the bathroom's door)
  { x0: 0.92, x1: 1.8, z0: -0.1, z1: 1.35 }, { x0: 0.88, x1: 0.97, z0: -1.35, z1: -1.28 },
  RACK, { x0: PILE.x - 0.11, x1: PILE.x + 0.11, z0: PILE.z - 0.1, z1: PILE.z + 0.1 }, { x0: -1.8, x1: -1.62, z0: -0.86, z1: -0.66 },
  // (item 2015: the landing's wall either side of the balcony's door, its trims; the balcony's two ends; the air conditioner's box out there)
  { x0: DOORWAY.x0, x1: DOORWAY.x1 + 0.03, z0: ROOM.z0 - 0.01, z1: DOORWAY.z0 }, { x0: DOORWAY.x0, x1: DOORWAY.x1 + 0.03, z0: DOORWAY.z1, z1: ROOM.z1 + 0.01 },
  { x0: BALCONY.x0, x1: BALCONY.x1, z0: ROOM.z0 - 0.01, z1: BALCONY.z0 }, { x0: BALCONY.x0, x1: BALCONY.x1, z0: BALCONY.z1, z1: ROOM.z1 + 0.01 }, { x0: 2.63, x1: 2.98, z0: BALCONY.z0, z1: -1.11 },
]
// (item 2015: and the pot in the balcony's front corner)
const ROUNDS: readonly Round[] = [TABLE, { x: 0.7, z: 1.15, r: 0.136 }, BASKET, { x: 2.86, z: 1.14, r: 0.1 }]

const intoBox = (b: Box, x: number, z: number) => {
  const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1)
  return dx || dz ? Math.hypot(dx, dz) : -Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z)
}
/** how far a point is from the nearest thing standing in the room or on its balcony, or their walls and their open front (under 0: in it) */
export function clearAt(x: number, z: number): number {
  let d = Math.min(x - ROOM.x0, BALCONY.x1 - x, z - ROOM.z0, ROOM.z1 - z)
  for (const b of BOXES) d = Math.min(d, intoBox(b, x, z))
  for (const r of ROUNDS) d = Math.min(d, Math.hypot(x - r.x, z - r.z) - r.r)
  return d
}
/** over a cushion: 1 on it, falling to 0 a little out from its edge */
const ramp = (d: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (d - a) / (b - a))); return k * k * (3 - 2 * k) }
function onCushion(c: Pt, x: number, z: number) {
  return ramp(Math.min(CUSHION.hx - Math.abs(x - c.x), CUSHION.hz - Math.abs(z - c.z)), -0.1, 0.06)
}
/** how high over the floor one's feet are there: up on a cushion as they step onto it */
export function footOver(x: number, z: number): number {
  let up = 0
  for (const c of CUSHIONS) up = Math.max(up, onCushion(c, x, z))
  return up * CUSHION.h
}

// ---------------------------------------------------------------- the way there
const STEP = 0.06
const NX = Math.round((BALCONY.x1 - ROOM.x0) / STEP) + 1, NZ = Math.round((ROOM.z1 - ROOM.z0) / STEP) + 1
/** (item 2015) in under the balcony's pole from here on, among what hangs from it (it comes down to the middle of them) */
const UNDER_LINE = LINE.x - 0.25
/** what a cell costs to go through beside its length: past what's too near a thing, over a cushion or through the washing (nobody treads on one if there's a way round) */
function costOf(x: number, z: number): number {
  const d = clearAt(x, z)
  if (d < BODY_R - 0.07) return Infinity
  let c = d < BODY_R ? 7 : d < HANDS_R ? 1.25 : 1
  for (const q of CUSHIONS) if (Math.abs(x - q.x) < CUSHION.hx + 0.08 && Math.abs(z - q.z) < CUSHION.hz + 0.08) c = Math.max(c, 5)
  if (x > UNDER_LINE) c = Math.max(c, 5)
  return c
}
let GRID: Float32Array | null = null
function grid() {
  if (GRID) return GRID
  GRID = new Float32Array(NX * NZ)
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) GRID[j * NX + i] = costOf(ROOM.x0 + i * STEP, ROOM.z0 + j * STEP)
  return GRID
}
/** near someone else who's sat, lying or stood: as good as shut (two of them can't both be there), but there's always a way */
const BY_SOMEONE = 25
const nearCost = (others: readonly Pt[], x: number, z: number) => {
  let c = 0
  for (const o of others) { const d = Math.hypot(x - o.x, z - o.z); if (d < BODY_R * 2 - 0.02) c = Math.max(c, BY_SOMEONE); else if (d < BODY_R * 2 + 0.1) c = Math.max(c, 1.5) }
  return c
}
const cellCost = (others: readonly Pt[], x: number, z: number) => {
  const i = Math.round((x - ROOM.x0) / STEP), j = Math.round((z - ROOM.z0) / STEP)
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return Infinity
  return grid()[j * NX + i] + nearCost(others, x, z)
}

/**
 * The way from one place to another on the floor (`others`: whoever's in the room meanwhile, kept clear of): found over a grid of 6 cm cells, its corners
 * pulled straight where nothing's in between. Never through what stands there, whatever's asked: ends too near a thing (a seat at the table, the place before the
 * shelf) are walked straight in and out of. The first and last points are the two places.
 */
export function wayBetween(from: Pt, to: Pt, others: readonly Pt[] = []): Pt[] {
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.02) return [{ x: from.x, z: from.z }, { x: to.x, z: to.z }]
  const g = grid(), N = NX * NZ
  const cell = (p: Pt) => Math.max(0, Math.min(NZ - 1, Math.round((p.z - ROOM.z0) / STEP))) * NX + Math.max(0, Math.min(NX - 1, Math.round((p.x - ROOM.x0) / STEP)))
  const s = cell(from), e = cell(to)
  const cost = new Float32Array(N)
  // (item 2015: from one place in the room to another the balcony's doorway is the wall it's in: stepping round somebody on the landing they went into it, its door slid open for nobody)
  const within = from.x <= DOORWAY.x0 && to.x <= DOORWAY.x0
  for (let c = 0; c < N; c++) {
    const x = ROOM.x0 + (c % NX) * STEP, z = ROOM.z0 + Math.floor(c / NX) * STEP
    // (a place itself, and a step round it, may be nearer a thing than they'd walk: let through, dear)
    const own = Math.min(Math.hypot(x - from.x, z - from.z), Math.hypot(x - to.x, z - to.z)) < 0.2
    const wall = within ? DOORWAY.x0 - x : Infinity
    cost[c] = (Number.isFinite(g[c]) && wall >= BODY_R - 0.07 ? (wall < BODY_R ? Math.max(g[c], 7) : g[c]) : own ? 12 : Infinity) + nearCost(others, x, z)
  }
  const dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N)
  const ex = e % NX, ez = Math.floor(e / NX), ahead = (c: number) => Math.hypot((c % NX) - ex, Math.floor(c / NX) - ez)
  // (a small heap by how far it'd be in all)
  const heap: number[] = [], key: number[] = []
  const push = (c: number, k: number) => { let i = heap.length; heap.push(c); key.push(k); while (i > 0) { const p = (i - 1) >> 1; if (key[p] <= key[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [key[p], key[i]] = [key[i], key[p]]; i = p } }
  const pop = () => {
    const top = heap[0], c = heap.pop()!, k = key.pop()!
    if (heap.length) {
      heap[0] = c; key[0] = k
      let i = 0
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && key[l] < key[m]) m = l; if (r < heap.length && key[r] < key[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [key[m], key[i]] = [key[i], key[m]]; i = m }
    }
    return top
  }
  dist[s] = 0
  push(s, ahead(s))
  while (heap.length) {
    const c = pop()
    if (done[c]) continue
    done[c] = 1
    if (c === e) break
    const ci = c % NX, cj = Math.floor(c / NX)
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue
      const i = ci + di, j = cj + dj
      if (i < 0 || j < 0 || i >= NX || j >= NZ) continue
      const n = j * NX + i
      if (done[n] || !Number.isFinite(cost[n])) continue
      const d = dist[c] + (di && dj ? Math.SQRT2 : 1) * (cost[c] + cost[n]) / 2
      if (d < dist[n]) { dist[n] = d; prev[n] = c; push(n, d + ahead(n)) }
    }
  }
  if (prev[e] < 0 && e !== s) return [{ x: from.x, z: from.z }, { x: to.x, z: to.z }]
  const cells: Pt[] = []
  for (let c = e; c >= 0 && c !== s; c = prev[c]) cells.push({ x: ROOM.x0 + (c % NX) * STEP, z: ROOM.z0 + Math.floor(c / NX) * STEP })
  cells.reverse()
  const raw: Pt[] = [{ x: from.x, z: from.z }, ...cells.slice(0, -1), { x: to.x, z: to.z }]
  // (pulled straight: from each corner to the furthest one that costs no more straight than by the cells)
  const line = (a: Pt, b: Pt) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.03))
    let sum = 0
    for (let k = 0; k <= n; k++) { const c = cellCost(others, a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n); if (!Number.isFinite(c)) return Infinity; sum += c }
    return (sum / (n + 1)) * Math.hypot(b.x - a.x, b.z - a.z)
  }
  const upTo = [0]
  for (let k = 1; k < raw.length; k++) upTo.push(upTo[k - 1] + (line(raw[k - 1], raw[k]) || 0))
  const out: Pt[] = [raw[0]]
  let at = 0
  while (at < raw.length - 1) {
    let next = at + 1
    for (let k = raw.length - 1; k > at + 1; k--) if (line(raw[at], raw[k]) <= (upTo[k] - upTo[at]) * 1.02 + 0.01) { next = k; break }
    out.push(raw[next])
    at = next
  }
  return out
}

/** whether a way goes clear of everyone (`others`), but for its two ends */
export function clearOfAll(w: readonly Pt[], others: readonly Pt[]): boolean {
  if (!others.length) return true
  const len = lengthOfWay(w)
  for (let s = 0.12; s < len - 0.12; s += 0.05) {
    alongWay(w, s, Q)
    for (const o of others) if (Math.hypot(Q.x - o.x, Q.z - o.z) < BODY_R * 2 - 0.05) return false
  }
  return true
}
export const lengthOfWay = (w: readonly Pt[]) => { let s = 0; for (let i = 1; i < w.length; i++) s += Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z); return s }
/** a point `s` metres along a way (written into `out`) */
export function alongWay(w: readonly Pt[], s: number, out: Pt): Pt {
  let left = Math.max(0, s)
  for (let i = 1; i < w.length; i++) {
    const a = w[i - 1], b = w[i], d = Math.hypot(b.x - a.x, b.z - a.z)
    if (left <= d || i === w.length - 1) { const k = d > 1e-6 ? Math.min(1, left / d) : 1; out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k; return out }
    left -= d
  }
  out.x = w[0].x; out.z = w[0].z
  return out
}
/** the corners walked round, not turned on the spot: the way averaged over this much either side of where they are (less toward its ends) */
const ROUND = 0.13
const Q: Pt = { x: 0, z: 0 }
/** where one is `s` metres along a way of `len`, and which way they're going there (`out.yaw`) */
export function stepAlong(w: readonly Pt[], len: number, s: number, out: Pt & { yaw: number }): Pt & { yaw: number } {
  const half = Math.max(0, Math.min(ROUND, s, len - s))
  let x = 0, z = 0
  for (let k = -2; k <= 2; k++) { alongWay(w, s + (half * k) / 2, Q); x += Q.x / 5; z += Q.z / 5 }
  out.x = x; out.z = z
  const a = Math.max(0, s - 0.05), b = Math.min(len, s + 0.12)
  alongWay(w, a, Q); const ax = Q.x, az = Q.z
  alongWay(w, b, Q)
  if (Math.hypot(Q.x - ax, Q.z - az) > 1e-4) out.yaw = Math.atan2(Q.x - ax, Q.z - az)
  return out
}
