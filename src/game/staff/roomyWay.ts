// (item 1458) A way laid again for someone wider than it was found for: the owner's, across the kitchen. The crew's routes (game/kitchen/kitchenPath)
// keep a body's middle 0.26 m off each piece, as wide as they are; he's 0.49 either side of his middle as he waddles, his head 0.62, his hands 0.68,
// and on his way between the fire and the bar's first gate he went through the used skewers' bucket, the bin under it, the serving counter and the
// warmer. So the crew's way is taken as a strip of cane run through its corners: drawn tight, too stiff to bend sharply, and held off what stands by
// it, as far as he needs where there's that much room, down the middle between two things where there isn't. Pure; any flat frame, what stands
// there as rectangles along its axes, its own units throughout.
import type { Rect } from '@/game/kitchen/kitchenPath'
import { TIGHT } from './gateHands'

type P = [number, number]
/** how much room he takes, from his middle: `free`, all of him, his hands at his sides; `body`, with his hands drawn in */
export type Girth = { free: number; body: number }

/** of `free`: how far apart the strip's points are; how stiff it is (about how far off a bend shows in it); how much off the middle it may be where
 * it's narrow but there's room for his body, to run the straighter; the ends of a stretch as good as straight are left standing, the rest is not */
const STEP = 0.2, STIFF = 0.4, EASE = 0.15, STRAIGHT = 0.004
/** coming away from a narrow place, or from where he stood, it's this much further off what's by it for each step along: his body at once, as good
 * as, the rest of his room little by little */
const BODY_OFF = 1, ROOM_OFF = 0.25
/** it's laid with its points far apart first, so the whole of it finds its place at once, then closer: how many times STEP, how often it's gone over
 * there and back; each time a point goes PULL of the way to where it would lie (over 1, it's there the sooner) */
const LAID = [[4, 60], [2, 60], [1, 60]] as const, PULL = 1.5

const OFF = { d: 0, x: 0, z: 0 }
/** how far (x, z) is from a rectangle (in it, less than 0), and the way straight away from it (a unit): into OFF */
function off(r: Rect, x: number, z: number) {
  const dx = x - Math.min(r.x1, Math.max(r.x0, x)), dz = z - Math.min(r.z1, Math.max(r.z0, z)), d = Math.sqrt(dx * dx + dz * dz)
  if (d > 1e-9) { OFF.d = d; OFF.x = dx / d; OFF.z = dz / d; return }
  const a = x - r.x0, b = r.x1 - x, c = z - r.z0, e = r.z1 - z, m = Math.min(a, b, c, e)
  OFF.d = -m; OFF.x = m === a ? -1 : m === b ? 1 : 0; OFF.z = OFF.x ? 0 : m === c ? -1 : 1
}
/** how far (x, z) is from the nearest of them */
export function roomAt(solids: readonly Rect[], x: number, z: number) {
  let d = Infinity
  for (const r of solids) { off(r, x, z); if (OFF.d < d) d = OFF.d }
  return d
}

const far = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const lengthOf = (way: readonly P[]) => way.reduce((s, p, i) => (i ? s + far(way[i - 1], p) : 0), 0)
/** the place so far along a way, and the corner after it */
function along(way: readonly P[], s: number): [P, number] {
  let left = s
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], L = far(a, b)
    if (left <= L && L > 0) return [[a[0] + ((b[0] - a[0]) * left) / L, a[1] + ((b[1] - a[1]) * left) / L], i]
    left -= L
  }
  return [way[way.length - 1], way.length]
}
/** a way's points `step` apart or about it, its two ends among them */
export function evenly(way: readonly P[], step: number): P[] {
  const len = lengthOf(way), n = Math.max(1, Math.round(len / step))
  return Array.from({ length: n + 1 }, (_, k) => [...(k === n ? way[way.length - 1] : along(way, (len * k) / n)[0])] as P)
}

/**
 * `way` (its corners) laid again round `solids` (the pieces as they stand), on the sides of them it went: the same ends. `hold`: so much of it at its
 * start and at its end left as it was (by a gate, where it's been laid by hand). As it was too if it would be nearer anything than it was and than
 * he's wide
 */
export function roomyWay(way: readonly P[], solids: readonly Rect[], girth: Girth, hold: readonly [number, number] = [0, 0]): P[] {
  const { free, body } = girth, step = STEP * free, was = way.map((p): P => [p[0], p[1]]), len = lengthOf(was)
  const h0 = Math.max(0, hold[0]), h1 = Math.max(0, hold[1])
  if (!solids.length || len - h0 - h1 < step * 3) return was
  const [A, a] = along(was, h0), [B, b] = along(was, len - h1), mid = [A, ...was.slice(a, b), B]
  const head = h0 ? [...was.slice(0, a), A] : [A], tail = h1 ? [B, ...was.slice(b)] : [B]
  let pts = mid
  for (const [times, sweeps] of LAID) {
    pts = evenly(pts, step * times)
    // (on into what's held of it at either end the strip runs on, so it comes away from it straight)
    if (pts.length > 3) settle(pts, evenly([...head].reverse(), step * times), evenly(tail, step * times), solids, free, body, STEP * times, sweeps)
  }
  const least = (w: readonly P[]) => Math.min(...evenly(w, step / 2).map((p) => roomAt(solids, p[0], p[1])))
  if (least(pts) < Math.min(body, least(mid)) - 0.02 * free) return was
  return [...head.slice(0, -1), ...straightened(pts, STRAIGHT * free), ...tail.slice(1)]
}

/** the strip's points (`apart` of `free` between them; its ends stay) let come to lie, gone over `sweeps` times there and back; `before`, `after`:
 * what it runs on into at its start (from there back) and its end */
function settle(pts: P[], before: readonly P[], after: readonly P[], solids: readonly Rect[], free: number, body: number, apart: number, sweeps: number) {
  const n = pts.length - 1, stiff = (STIFF / apart) ** 2, quick = BODY_OFF * apart * free, slow = ROOM_OFF * apart * free
  const at = (k: number): P | null => (k < 0 ? (before.length > -k ? before[-k] : null) : k > n ? (after.length > k - n ? after[k - n] : null) : pts[k])
  // (only what's near each point: it's moved no further than that)
  const by = pts.map((p) => solids.filter((r) => { off(r, p[0], p[1]); return OFF.d < free * 3 }))
  /** half of what's between the things either side of it, at each point (`free` with more than that); how far off them it's to be there */
  const half = new Float64Array(n + 1).fill(free), want = new Float64Array(n + 1).fill(free)
  half[0] = Math.min(free, roomAt(by[0], pts[0][0], pts[0][1])); half[n] = Math.min(free, roomAt(by[n], pts[n][0], pts[n][1]))
  const clear = (k: number) => {
    const p = pts[k], near = by[k]
    let it = -1, d = Infinity, x = 0, z = 0
    for (let j = 0; j < near.length; j++) { off(near[j], p[0], p[1]); if (OFF.d < d) { d = OFF.d; it = j; x = OFF.x; z = OFF.z } }
    half[k] = free
    if (d >= free) return
    // (away from the nearest of them, till there's all his room, or something across from it is as near)
    let go = free - d
    for (let m = 0; m < 4; m++) {
      let other = Infinity
      for (let j = 0; j < near.length; j++) if (j !== it) { off(near[j], p[0] + x * go, p[1] + z * go); if (OFF.d < other) other = OFF.d }
      if (other >= d + go - 1e-5) break
      go = Math.max(0, go - (d + go - other) / 2)
    }
    half[k] = d + go
    go = Math.min(go - Math.max(0, Math.min(EASE * free, free - half[k], half[k] - body)), want[k] - d)
    if (go > 0) { p[0] += x * go; p[1] += z * go }
  }
  for (let s = 0; s < sweeps; s++) {
    for (let q = 1; q < 2 * n - 1; q++) {
      // (where it lies between the two either side of it and the two past those, drawn tight and bent the least)
      const k = q < n ? q : 2 * n - 1 - q, p = pts[k], u = pts[k - 1], v = pts[k + 1], t = at(k - 2), w = at(k + 2)
      let m = 2 + 4 * stiff, x = (1 + 2 * stiff) * (u[0] + v[0]), z = (1 + 2 * stiff) * (u[1] + v[1])
      if (t) { m += stiff; x += stiff * (2 * u[0] - t[0]); z += stiff * (2 * u[1] - t[1]) }
      if (w) { m += stiff; x += stiff * (2 * v[0] - w[0]); z += stiff * (2 * v[1] - w[1]) }
      p[0] += (x / m - p[0]) * PULL; p[1] += (z / m - p[1]) * PULL
      clear(k)
    }
    want[0] = half[0]
    for (let k = 1; k <= n; k++) want[k] = Math.min(half[k], want[k - 1] + (want[k - 1] < body ? quick : slow))
    for (let k = n - 1; k >= 0; k--) want[k] = Math.min(want[k], want[k + 1] + (want[k + 1] < body ? quick : slow))
  }
}

/** a way without the points that are as good as on the straight between two others (no further off it than `by`) */
function straightened(pts: readonly P[], by: number): P[] {
  const out: P[] = [pts[0]]
  for (let a = 0; a < pts.length - 1;) {
    let b = a + 1
    for (let c = a + 2; c < pts.length; c++) {
      const dx = pts[c][0] - pts[a][0], dz = pts[c][1] - pts[a][1], L = Math.hypot(dx, dz) || 1
      if (pts.slice(a + 1, c).some((p) => Math.abs(dx * (p[1] - pts[a][1]) - dz * (p[0] - pts[a][0])) / L > by)) break
      b = c
    }
    out.push(pts[b]); a = b
  }
  return out
}

/** a thing's beside him, not before him or behind, when it's at least this much of the way round to his side (1 straight to it) */
const BESIDE_HIM = 0.5
/**
 * What's by him at each of a way's places as he goes along it, for his hands and his waddle (gateHands' HandWay): 1, something nearer than `reach`
 * (how far out they hang) on his right hand's side, 2 on his left's; TIGHT, less than `room` either side. `right`: his right hand's side, going the
 * way z runs, is the way x runs (1), or the other way in a frame that's the other way round (-1)
 */
export function besideWay(places: readonly P[], solids: readonly Rect[], right: number, reach: number, room: number) {
  const by = new Uint8Array(places.length)
  places.forEach(([x, z], i) => {
    const a = places[Math.max(0, i - 1)], b = places[Math.min(places.length - 1, i + 1)], l = far(a, b) || 1
    const rx = ((b[1] - a[1]) / l) * right, rz = ((a[0] - b[0]) / l) * right
    for (const r of solids) {
      off(r, x, z)
      // (straight away from it: it's on the other side)
      const side = OFF.x * rx + OFF.z * rz
      if (OFF.d < reach && Math.abs(side) > BESIDE_HIM) by[i] |= side < 0 ? 1 : 2
      if (OFF.d < room) by[i] |= TIGHT
    }
  })
  return by
}

/** (item 1646) whether he's to be drawn in (1) or not (0) for what of him's `half` out from his middle to be no further out than `room`: wholly,
 * wherever there's less room than that. Item 1678: drawn in he's no narrower (game/staff/firstGate), only held still, his waddle, rock and sway
 * (his head a few cm either way), and his hands in */
export const drawnFor = (room: number, half: number) => (room < half ? 1 : 0)

/**
 * (item 1646) How much room there's beside him at each of a way's places as he goes along it: how far from its middle the nearest thing that's
 * beside him there is, on either side (BESIDE_HIM of the way round to that side, at least: what's before him or behind, he's not drawn in for).
 * Infinity, nothing
 */
export function roomBeside(places: readonly P[], solids: readonly Rect[]) {
  const room = new Float32Array(places.length).fill(Infinity)
  places.forEach(([x, z], i) => {
    const a = places[Math.max(0, i - 1)], b = places[Math.min(places.length - 1, i + 1)], l = far(a, b) || 1, rx = (b[1] - a[1]) / l, rz = (a[0] - b[0]) / l
    for (const r of solids) { off(r, x, z); if (OFF.d < room[i] && Math.abs(OFF.x * rx + OFF.z * rz) > BESIDE_HIM) room[i] = OFF.d }
  })
  return room
}

/**
 * (item 1646) A place on a way moved on toward the next one (`to`), as little as it takes to be `room` off all of `solids` (looked at every `step` of the
 * way there; none such, the one furthest off them). The cashier's turn-off on the kitchen's floor toward the till's chair (roasting/crew's CASHIER_TURN)
 * is 0.56 off the warmer, his way along the warmer 0.7: turned there to the kitchen, his hands drawn in before him went 1.2 cm into it
 */
export function roomOn(at: P, to: P, solids: readonly Rect[], room: number, step = 0.005): P {
  const n = Math.max(1, Math.ceil(far(at, to) / step))
  let best: P = at, most = -Infinity
  for (let k = 0; k <= n; k++) {
    const p: P = [at[0] + ((to[0] - at[0]) * k) / n, at[1] + ((to[1] - at[1]) * k) / n], d = roomAt(solids, p[0], p[1])
    if (d >= room) return p
    if (d > most) { most = d; best = p }
  }
  return best
}

/** felt for a little forward and back of straight out to the side as well (rad either way of it) */
const FELT_TURN = 0.5
/** a way's right hand's side at its place `i` (a unit long), as besideWay has it */
function rightOf(places: readonly P[], i: number, right: number): P {
  const a = places[Math.max(0, i - 1)], b = places[Math.min(places.length - 1, i + 1)], l = far(a, b) || 1
  return [((b[1] - a[1]) / l) * right, ((a[0] - b[0]) / l) * right]
}
/** felt for out from (x, z) toward (sx, sz) (a unit long) and FELT_TURN either way of that, every `step`: how far off the nearest of it is, Infinity
 * past `most` */
function feltOff(x: number, z: number, sx: number, sz: number, taken: (x: number, z: number) => boolean, most: number, step: number) {
  const c = Math.cos(FELT_TURN), s = Math.sin(FELT_TURN)
  const dirs: P[] = [[sx, sz], [sx * c - sz * s, sx * s + sz * c], [sx * c + sz * s, sz * c - sx * s]]
  for (let d = step; d <= most + 1e-9; d += step) for (const [dx, dz] of dirs) if (taken(x + dx * d, z + dz * d)) return d
  return Infinity
}
/**
 * (item 1646) besideWay where what stands there is known only by asking (`taken`: whether anything's at a place, the way's frame: the shop's map at his
 * hands' height), felt for out either side of each of a way's places every `step`, as far as `reach`. Out of the bar's first gate to the way in's door,
 * the aisle between the first counter's stools and the bench and the shoe cupboard is 1.03 m across and his hands hang 1.2 to 1.36 apart: on his way
 * back in from the door his left hand went 2.1 cm into the cupboard and 3.3 into the bench's arm (tests/e2e/_trips1476.mjs outside git, 12-13)
 */
export function besideFelt(places: readonly P[], taken: (x: number, z: number) => boolean, right: number, reach: number, room: number, step: number) {
  const by = new Uint8Array(places.length)
  places.forEach(([x, z], i) => {
    const [rx, rz] = rightOf(places, i, right)
    for (const s of [1, -1]) {
      const d = feltOff(x, z, rx * s, rz * s, taken, reach, step)
      if (d < reach) by[i] |= s > 0 ? 1 : 2
      if (d < room) by[i] |= TIGHT
    }
  })
  return by
}
/** (item 1646) what stands against a wall by a way (guestbar/aisle's measureWall has the first counter's aisle's so): from `a0` to `a1` along the wall
 * (x), out from it as far as `front` (z: + out from the wall); skirtWall keeps a way off it */
export type WallBox = { a0: number; a1: number; front: number }
/** (item 1646) how much further out than asked a way's put where it's moved: between its points round a corner's round it's a little inside it */
const WALL_SPARE = 0.002
/**
 * (item 1646) A way (its corners; x along the wall, z out from it) kept `clear` off what stands against the wall (`boxes`), its front and round the
 * corners of its ends: where it's nearer than that, it's drawn tight from its corner before there to its corner after, as a string pulled round
 * what's by it (out from the wall no further than it takes, nowhere nearer it than it was, turning the one way all along there), the rest of it as
 * it was; looked at every `step` along it. Its first and last `hold` (along it) left as they were: the doorway it goes through. From the aisle in through the way in's genkan he went straight from its middle to the door's, by the shoe cupboard's end, his
 * body 2.2 cm into its front (tests/e2e/_trips1646.mjs outside git, 12-19; item 1678's kitchen slid on, his size his own: drawn in before)
 */
export function skirtWall(way: readonly P[], boxes: readonly WallBox[], clear: number, step: number, hold: readonly [number, number] = [0, 0]): P[] {
  const was = way.map((p): P => [p[0], p[1]]), len = lengthOf(was), h0 = Math.max(0, hold[0]), h1 = Math.max(0, hold[1])
  if (!boxes.length || way.length < 2 || len - h0 - h1 < step * 2) return was
  // (between what's held of it at either end, looked at every step: its ends there stay, as what's held does; its last corner taken once, the
  // sum of its lengths a digit past its own)
  const [A, a] = along(was, h0), [B, b] = h1 > 0 ? along(was, len - h1) : [was[was.length - 1], was.length - 1], mid: P[] = [A]
  for (const p of [...was.slice(a, b), B]) if (far(mid[mid.length - 1], p) > 1e-9) mid.push(p)
  const ml = lengthOf(mid), pts = evenly(mid, step), n = pts.length - 1, moved = new Uint8Array(n + 1)
  const r = clear + WALL_SPARE
  /** how far out from the wall it's to be at x (-Infinity: nothing there) */
  const need = (x: number) => {
    let z = -Infinity
    for (const box of boxes) {
      const d = x < box.a0 ? box.a0 - x : x > box.a1 ? x - box.a1 : 0
      if (d < r) z = Math.max(z, box.front + Math.sqrt(r * r - d * d))
    }
    return z
  }
  for (let k = 1; k < n; k++) { const z = need(pts[k][0]); if (pts[k][1] < z) { pts[k][1] = z; moved[k] = 1 } }
  if (!moved.includes(1)) return was
  // (each stretch of it moved, from the last of its corners before its first point moved that's far enough off to the first after its last (the
  // held ends, if there's none); stretches whose corners are within another's taken with it)
  const at = mid.map((_, i) => lengthOf(mid.slice(0, i + 1))), offIt = (p: P) => p[1] >= need(p[0]), spans: [number, number][] = []
  for (let k = 1; k < n; k++) {
    if (!moved[k]) continue
    let j = k
    while (moved[j + 1]) j++
    const s0 = (ml * k) / n, s1 = (ml * j) / n
    let i0 = 0, i1 = mid.length - 1
    for (let i = 1; i < mid.length - 1; i++) if (at[i] < s0 - 1e-9 && offIt(mid[i])) i0 = i
    for (let i = mid.length - 2; i > 0; i--) if (at[i] > s1 + 1e-9 && offIt(mid[i])) i1 = i
    const last = spans[spans.length - 1]
    if (last && i0 < last[1]) last[1] = Math.max(last[1], i1)
    else spans.push([i0, i1])
    k = j
  }
  const out: P[] = []
  const put = (p: P) => { if (!out.length || far(out[out.length - 1], p) > 1e-9) out.push(p) }
  let c = 0
  for (const [i0, i1] of spans) {
    while (c < i0) put(mid[c++])
    // (its corners there and its points between, each as far out as it's to be, the string pulled over them)
    const its: P[] = [mid[i0]]
    let k = 0
    while (k <= n && (ml * k) / n <= at[i0] + 1e-9) k++
    for (let i = i0 + 1; i <= i1; i++) {
      for (; k <= n && (ml * k) / n < at[i] - 1e-9; k++) its.push(pts[k])
      while (k <= n && (ml * k) / n <= at[i] + 1e-9) k++
      const p = mid[i], z = need(p[0])
      its.push(i < i1 && p[1] < z ? [p[0], z] : p)
    }
    for (const p of drawnTight(its)) put(p)
    c = i1 + 1
  }
  while (c < mid.length) put(mid[c++])
  return [...was.slice(0, a).filter((p) => far(p, A) > 1e-9), ...out, ...was.slice(b).filter((p) => far(p, B) > 1e-9)]
}
/** points one after another along a wall (x along it, either way on), a string pulled tight over them from the first to the last from the side away
 * from it (+z): those it rests on (none on the straight between two others, but for the sums' last digits). As they were if they don't go on along it */
function drawnTight(pts: readonly P[]): P[] {
  const flip = pts[pts.length - 1][0] < pts[0][0], seq = flip ? [...pts].reverse() : [...pts]
  if (seq.some((p, i) => i > 0 && p[0] <= seq[i - 1][0])) return [...pts]
  const on: P[] = []
  for (const p of seq) {
    while (on.length > 1) {
      const o = on[on.length - 2], q = on[on.length - 1]
      if ((q[0] - o[0]) * (p[1] - o[1]) - (q[1] - o[1]) * (p[0] - o[0]) < -1e-12) break
      on.pop()
    }
    on.push(p)
  }
  return flip ? on.reverse() : on
}

/** (item 1646) of two rounds' inner tangents (the lines between them touching both, `c`'s `rc` round on the one side, `l`'s `rl` on the other), each one's
 * points touching them: [on c's, on l's]; none if they meet */
function innerTangents(c: P, rc: number, l: P, rl: number): [P, P][] {
  const d = far(c, l), k = (rc + rl) / d
  if (k >= 1) return []
  const ux = (c[0] - l[0]) / d, uz = (c[1] - l[1]) / d, s = Math.sqrt(1 - k * k)
  return [1, -1].map((w): [P, P] => {
    const nx = ux * k - w * uz * s, nz = uz * k + w * ux * s
    return [[c[0] - rc * nx, c[1] - rc * nz], [l[0] + rl * nx, l[1] + rl * nz]]
  })
}
/** where the two lines from `b` touch the round `r` about `o`, the nearer `to` first; none from inside it */
function touchesFrom(b: P, o: P, r: number, to: P): P[] {
  const d = far(b, o)
  if (d <= r) return []
  const a = Math.atan2(b[1] - o[1], b[0] - o[0]), t = Math.acos(r / d)
  return [a + t, a - t].map((q): P => [o[0] + r * Math.cos(q), o[1] + r * Math.sin(q)]).sort((p, q) => far(p, to) - far(q, to))
}
/** how near `p` the stretch from `a` to `b` comes */
function nearOn(p: P, a: P, b: P) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
  const t = l2 > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz)
}
/**
 * (item 1646) A way's last stretch, from what skirtWall draws round a box by the wall (`boxes`, kept `clear` off them) on to `b`, kept `keep` off a
 * post on its far side from them as well (x along the wall, z out from it, as skirtWall's): b's straight way on to round the box's corner nearest the
 * post comes nearer the post than that, so the string's pulled tight between the two instead, from b round the post (a point every `step` round it)
 * and across between it and the corner along the line touching both rounds, which skirtWall then picks up. The points to put in before b, from the
 * corner's side to b's; none if b's straight way keeps that far off the post, if b's that near it, or if there's no room between the two. The genkan's
 * door: going out to the door's way past the shoe cupboard, his way round its corner went by the south door leaf slid open, his head into its edge
 */
export function threadPost(b: P, boxes: readonly WallBox[], clear: number, post: P, keep: number, step: number): P[] {
  if (!boxes.length) return []
  const corners = boxes.flatMap((x): P[] => [[x.a0, x.front], [x.a1, x.front]])
  const c = corners.reduce((m, p) => (far(p, post) < far(m, post) ? p : m)), rc = clear + WALL_SPARE, rl = keep + WALL_SPARE
  const [t] = touchesFrom(b, c, rc, post)
  if (!t || far(b, post) <= rl || nearOn(post, b, t) >= keep) return []
  const lines = innerTangents(c, rc, post, rl).sort((p, q) => far(p[1], b) - far(q[1], b))
  if (!lines.length) return []
  const [, pl] = lines[0], [q] = touchesFrom(b, post, rl, pl)
  if (!q) return [pl]
  // (round the post from where b's line touches it to where the line across touches it, the way it turns going from b: the short way round)
  const a0 = Math.atan2(q[1] - post[1], q[0] - post[0]), a1 = Math.atan2(pl[1] - post[1], pl[0] - post[0])
  const turn = Math.sign((q[0] - post[0]) * (q[1] - b[1]) - (q[1] - post[1]) * (q[0] - b[0]))
  let by = a1 - a0
  while (by * turn < 0) by += turn * 2 * Math.PI
  if (by * turn >= Math.PI || !turn) return [pl]
  const n = Math.ceil((Math.abs(by) * rl) / step), out: P[] = []
  for (let i = n; i >= 0; i--) out.push([post[0] + rl * Math.cos(a0 + (by * i) / n), post[1] + rl * Math.sin(a0 + (by * i) / n)])
  return out
}

/** (item 1646) how much room there's beside each of a way's places, felt for as besideFelt does, the nearer side; Infinity, nothing as near as `most` */
export function roomFelt(places: readonly P[], taken: (x: number, z: number) => boolean, right: number, most: number, step: number) {
  const room = new Float32Array(places.length)
  places.forEach(([x, z], i) => {
    const [rx, rz] = rightOf(places, i, right)
    room[i] = Math.min(feltOff(x, z, rx, rz, taken, most, step), feltOff(x, z, -rx, -rz, taken, most, step))
  })
  return room
}
