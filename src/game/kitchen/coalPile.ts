// How sticks of charcoal lie on the fire bed: each rests on the salt, or across whatever sticks lie
// beneath it, tipped to rest on the two sides it touches, laid across them rather than along them, as a pile is built; the bed laid in
// cribs (井桁) with air under them (bedStick, item 1544). Pure numbers (in the pit's own frame, plan x / z and height y) so the pile can be
// worked out and tested apart from the drawing.

import { CHARCOAL_BOOST, STICKS_PER_PORTION } from '@/game/money/economy'

/** a stick lying in the pile: its middle in plan, the way it points (plan angle), its middle's height, and how steeply it rises along its length;
 * (item 1544) its own half length and radius (STICK_HALF, STICK_R if not given), and its place in the bed (bedStick's) */
export type Lay = { x: number; z: number; yaw: number; y: number; slope: number; half?: number; r?: number; slot?: number }
/** half a stick's length, and its radius: as the sticks are drawn (about 0.3 long, 0.065 across), measured in the scene */
export const STICK_HALF = 0.15
export const STICK_R = 0.032
/** the salt's mound, fitted to the fire pit's mesh as it is (its height in the middle, how far it reaches, how full its shoulder): there's
 * no heap on it any more, so nothing is raised over the middle and nothing lies in the air there. (Item 1090: the hearth six tenths as wide,
 * its mound narrower, drawn flatter and set up higher (hearth's SALT_BOOST, SALT_UP): as high as before under the net's trivet's feet
 * (0.190 at 0.4 out, 0.188 it was), its slope under 13° out to 0.5; measured again, tests/e2e/_salt1090, within 1.1 mm out to 0.6:
 * 0.212, 1.15, 0.85 it was) */
const SALT_TOP = 0.2225, SALT_REACH = 0.92, SALT_FULL = 0.75

/** the height of the bed's surface at a place in plan */
export function surfaceY(x: number, z: number, lift = 0) {
  const r = Math.hypot(x, z)
  return lift + SALT_TOP * Math.max(0, 1 - (r / SALT_REACH) ** 2) ** SALT_FULL
}

/** how far a point is from a stick's axis in plan, and how far along the axis (from its middle) the nearest part is */
function near(px: number, pz: number, o: Lay) {
  const dx = Math.cos(o.yaw), dz = Math.sin(o.yaw)
  const u = Math.max(-STICK_HALF, Math.min(STICK_HALF, (px - o.x) * dx + (pz - o.z) * dz))
  return { d: Math.hypot(px - (o.x + dx * u), pz - (o.z + dz * u)), u }
}

/** how far along its length a stick is sampled for what holds it up, and the most it may tilt (steeper is clamped: it'd be sliding by then) */
const SAMPLES = 21, MAX_SLOPE = 1.5

/**
 * Where a stick laid at (x, z) pointing `yaw` comes to rest on the bed and the sticks `below` it: its middle's height, and its slope.
 * It's held up wherever the bed or a stick beneath rises highest along its length, and rests on the two highest supports on either side of its
 * middle (the upper hull of the heights along it, read at its middle), so it touches what holds it up and never hangs in the air or sinks in.
 */
export function restOf(x: number, z: number, yaw: number, below: Lay[], lift = 0) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw)
  const pts: [number, number][] = []
  for (let i = 0; i < SAMPLES; i++) {
    const t = -STICK_HALF + (2 * STICK_HALF * i) / (SAMPLES - 1)
    const px = x + dx * t, pz = z + dz * t
    let y = surfaceY(px, pz, lift) + STICK_R
    for (const o of below) {
      const { d, u } = near(px, pz, o)
      // (lying across it: resting on it at the height its surface has there)
      if (d < 2 * STICK_R) y = Math.max(y, o.y + o.slope * u + Math.sqrt(Math.max(0, (2 * STICK_R) ** 2 - d * d)))
    }
    pts.push([t, y])
  }
  // (the upper hull of those, left to right)
  const hull: [number, number][] = []
  for (const q of pts) {
    while (hull.length >= 2) {
      const [a, b] = [hull[hull.length - 2], hull[hull.length - 1]]
      if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) >= 0) hull.pop()
      else break
    }
    hull.push(q)
  }
  // (the hull's edge over its middle: the stick lies along it)
  let best = { y: pts[Math.floor(SAMPLES / 2)][1], slope: 0 }
  let flat = Infinity
  for (let i = 0; i + 1 < hull.length; i++) {
    const [a, b] = [hull[i], hull[i + 1]]
    if (a[0] <= 1e-9 && b[0] >= -1e-9) {
      const m = (b[1] - a[1]) / (b[0] - a[0])
      if (Math.abs(m) < flat) { flat = Math.abs(m); best = { y: a[1] + m * (0 - a[0]), slope: m } }
    }
  }
  return { y: best.y, slope: Math.max(-MAX_SLOPE, Math.min(MAX_SLOPE, best.slope)) }
}

/**
 * A stick let go at (x, z) comes to rest, then slides if it can: where the ground under it falls away (a steep heap, a tilted stick
 * beneath) it rolls and slips downhill, a couple of centimetres at a time (a hand's breadth at most), until it's flat enough, or low enough, to stay put.
 * Returns where it ends up, and the way it lies there.
 */
export function settle(x: number, z: number, yaw: number, below: Lay[], lift = 0) {
  let cx = x, cz = z
  let rest = restOf(cx, cz, yaw, below, lift)
  const STEP = 0.02, TRAVEL = 0.1
  for (let i = 0; i < 40; i++) {
    // (only a stick lying on others slips: one on the bed itself stays where it fell, the bed being nearly level; and none goes far, so the
    // heap stays a heap)
    if (rest.y - surfaceY(cx, cz, lift) < STICK_R + 0.01) break
    let low = { x: cx, z: cz, rest, y: rest.y }
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, nx = cx + Math.cos(a) * STEP, nz = cz + Math.sin(a) * STEP
      if (Math.hypot(nx - x, nz - z) > TRAVEL) continue
      const r = restOf(nx, nz, yaw, below, lift)
      if (r.y < low.y - 1e-6) low = { x: nx, z: nz, rest: r, y: r.y }
    }
    if (low.x === cx && low.z === cz) break
    if (rest.y - low.y < 0.004 && Math.abs(rest.slope) < 0.3) break
    cx = low.x; cz = low.z; rest = low.rest
  }
  return { x: cx, z: cz, rest }
}

/** a stick landing close to one already lying is laid across it: the way it should point (a right angle off, a little unsquare), or null if none is near */
export function crossYaw(x: number, z: number, below: Lay[], rnd: () => number = Math.random) {
  let best: Lay | null = null, bd = 0.14
  for (const o of below) {
    const { d } = near(x, z, o)
    if (d < bd) { bd = d; best = o }
  }
  return best ? best.yaw + (rnd() < 0.5 ? 1 : -1) * (Math.PI / 2 + (rnd() - 0.5) * 0.6) : null
}

/** a pile of sticks is only so many layers deep (each laid across the last): past that they'd roll off, so none rests higher */
export const MAX_LAYERS = 3

/** whether a stick resting with its middle at height y over (x, z) stays within the pile's depth */
export function withinPile(x: number, z: number, y: number, lift = 0) {
  return y - surfaceY(x, z, lift) <= STICK_R + (MAX_LAYERS - 1) * 2 * STICK_R + 0.012
}

/**
 * Where the next stick lands: a few places tried over the heap (within `reach` of the middle), the first that stays within the pile's depth
 * taken, and null if the heap is already as deep as it will go anywhere it was tried (the caller lets the oldest burn out first).
 */
export function placeStick(below: Lay[], rnd: () => number = Math.random, reach = 0.2, tries = 40, lift = 0) {
  for (let i = 0; i < tries; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * reach
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    const yaw = crossYaw(x, z, below, rnd) ?? rnd() * Math.PI
    const end = settle(x, z, yaw, below, lift)
    const { rest } = end
    // (judged at its highest end, not only its middle: a stick leaning on a pile must not reach past the depth either)
    const hi = rest.y + Math.abs(rest.slope) * STICK_HALF
    if (withinPile(end.x, end.z, rest.y, lift) && hi - surfaceY(end.x, end.z, lift) <= STICK_R + (MAX_LAYERS - 1) * 2 * STICK_R + 0.05) return { x: end.x, z: end.z, from: { x, z }, yaw, rest }
  }
  return null
}

/** whether the bed can take more sticks: under the most it holds, or some already burnt to ash that can be cleared (a burning stick is never pushed out) */
export const roomFor = (alive: number, ashed: number, max: number) => alive < max || ashed > 0

/** the most sticks the bed holds at once, and how many one load of charcoal puts on (6 or 7: a fire is laid close, the sticks touching, or it
 * won't catch): six loads (what it takes to bring the fire to 100%) fit */
export const COAL_MAX = 42
/**
 * How many of the sticks on the bed burn as the fire's level is (item 199, the owner's: 「庫存的東西沒對上」: the fire's gauge at 94% over a
 * bed burnt to grey ash: each stick went to ash on its own five minutes, the gauge took ninety to fall): a handful's sticks for each
 * handful the level holds (a full fire about 36); the newest that many kept burning, the rest going to ash as ever.
 */
export const glowingFor = (fire: number) => Math.max(0, Math.round(fire * STICKS_PER_PORTION / CHARCOAL_BOOST))
export const COAL_PER_ADD = { min: 6, max: 7 }

/** a broken-off piece of a stick that has burnt through: about this round (it's thinner than the stick it came from) */
export const CHUNK_R = STICK_R * 0.75

/** a piece of a burnt-through stick, where it comes to rest: plan x / z, height of its middle, the way it points, and its length */
export type Chunk = { x: number; z: number; y: number; yaw: number; len: number }

/** the height a piece of radius r comes to rest at over (x, z): on the bed, or on the highest stick under it there */
function supportAt(x: number, z: number, r: number, below: Lay[], lift: number) {
  let y = surfaceY(x, z, lift) + r
  for (const o of below) {
    const { d, u } = near(x, z, o)
    if (d < STICK_R + r) y = Math.max(y, o.y + o.slope * u + Math.sqrt(Math.max(0, (STICK_R + r) ** 2 - d * d)))
  }
  return y
}

/**
 * A stick burnt through gives way: it breaks into three to five pieces along its length (uneven ones), each falling straight down from where
 * it was onto what's under it there (the bed, or a stick beneath), a little askew. None rises above where it broke from, none floats.
 */
export function crumble(l: Lay, below: Lay[], rnd: () => number = Math.random, lift = 0): Chunk[] {
  const n = 3 + Math.floor(rnd() * 3), half = l.half ?? STICK_HALF
  // (where it breaks: n uneven lengths along it)
  const cuts = Array.from({ length: n }, () => 0.6 + rnd() * 0.8)
  const total = cuts.reduce((a, b) => a + b, 0)
  const dx = Math.cos(l.yaw), dz = Math.sin(l.yaw)
  const out: Chunk[] = []
  let t = -half
  for (const c of cuts) {
    const len = (2 * half * c) / total
    const u = t + len / 2
    t += len
    // (each piece drops where it was, nudged a little sideways as it goes)
    const side = (rnd() - 0.5) * 0.03
    const x = l.x + dx * u - dz * side, z = l.z + dz * u + dx * side
    const from = l.y + l.slope * u
    const y = Math.min(from, supportAt(x, z, CHUNK_R, below, lift))
    out.push({ x, z, y, yaw: l.yaw + (rnd() - 0.5) * 0.9, len: len * 0.92 })
  }
  return out
}

/**
 * How hard a stick dragged from the crate is thrown when it's let go: 0 (laid down) .. 1 (flung), from how fast it was moving (scene units a
 * second) and how long ago it last moved (ms): a swing stopped before letting go is no throw.
 */
export function throwForce(speed: number, stillFor: number) {
  if (stillFor > 120 || !(speed > 0)) return 0
  return Math.min(1, speed / 3.5)
}

/**
 * The bed the charcoal's laid in (item 1544, the owner's 「木炭一直是平放，很不合邏輯」: item 211's bed (the owner's 202 A) had every
 * stick flat on the salt side by side, no air under any of it, and a real fire laid so wouldn't draw). Laid as binchotan's laid to burn: in
 * cribs (井桁), sticks on the salt a few fingers apart and as many across on top of them, so the air comes in under the top ones and up
 * between the bottom ones. The middle a well, two under and two across a hand apart (the 井 under the net, the first four laid); eight cells
 * round it of three and three, their tops running the other way (laid by hand, a little askew, not a grating). Two layers, never a third:
 * the top under the net by a hand (0.34 at the middle, the net 0.46). The trivet's legs and feet stand in the gaps (a place they'd be in is
 * left empty), and none reaches further toward the skewers' ring than the old bed did.
 */
/** where the trivet's three feet stand in the bed (plan x, z: blender/grilledfish.py's FOOT_R, its legs at 90, 210 and 330 degrees, the model's
 * y the plan's -z) */
export const FEET: [number, number][] = [0, 1, 2].map((k) => {
  const a = Math.PI / 2 + (k * 2 * Math.PI) / 3
  return [Math.cos(a) * 0.4, -Math.sin(a) * 0.4] as [number, number]
})
/** how many layers deep the bed is: the cribs' sticks on the salt, and those across them */
export const MAX_BED_LAYERS = 2
/** where the net's wires lie over the pit (blender/grilledfish.py's NET_Z, the wires' card 2 mm under it) */
export const NET_Y = 0.458

/** a stick as a capsule: the segment down its middle, a radius short of each end (the capsule as long as the stick), and its radius */
type Rod = { ax: number; ay: number; az: number; bx: number; by: number; bz: number; r: number }
const rodOf = (l: Lay, lift = 0): Rod => {
  const r = l.r ?? STICK_R, h = (l.half ?? STICK_HALF) - r
  const c = 1 / Math.sqrt(1 + l.slope * l.slope), dx = Math.cos(l.yaw) * c * h, dz = Math.sin(l.yaw) * c * h, dy = l.slope * c * h
  return { ax: l.x - dx, ay: l.y - lift - dy, az: l.z - dz, bx: l.x + dx, by: l.y - lift + dy, bz: l.z + dz, r }
}
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
/** the nearest two rods' middle lines come, where along the first (0 at its a end, 1 at its b), and how much higher the first is there */
function rodNear(p: Rod, q: Rod) {
  const ux = p.bx - p.ax, uy = p.by - p.ay, uz = p.bz - p.az, vx = q.bx - q.ax, vy = q.by - q.ay, vz = q.bz - q.az
  const wx = p.ax - q.ax, wy = p.ay - q.ay, wz = p.az - q.az
  const a = ux * ux + uy * uy + uz * uz, e = vx * vx + vy * vy + vz * vz, f = vx * wx + vy * wy + vz * wz
  let s = 0, t = 0
  if (a < 1e-12 && e < 1e-12) { s = 0; t = 0 } else if (a < 1e-12) t = clamp01(f / e)
  else {
    const c = ux * wx + uy * wy + uz * wz
    if (e < 1e-12) s = clamp01(-c / a)
    else {
      const b = ux * vx + uy * vy + uz * vz, den = a * e - b * b
      s = den > 1e-12 ? clamp01((b * f - c * e) / den) : 0
      t = (b * s + f) / e
      if (t < 0) { t = 0; s = clamp01(-c / a) } else if (t > 1) { t = 1; s = clamp01((b - c) / a) }
    }
  }
  const dx = wx + ux * s - vx * t, dy = wy + uy * s - vy * t, dz = wz + uz * s - vz * t
  return { d: Math.sqrt(dx * dx + dy * dy + dz * dz), s, dy }
}
/** how far apart two sticks are, round to round (less than 0: one's into the other) */
export function gapBetween(a: Lay, b: Lay) {
  const p = rodOf(a), q = rodOf(b)
  return rodNear(p, q).d - p.r - q.r
}

/** how round the trivet's feet are (blender/grilledfish.py: little discs on the salt) */
const FOOT_ROUND = 0.02
/** the trivet the net sits on (blender/grilledfish.py): its ring 0.06 under the net, 0.86 of the net's round; three claws up from the ring to
 * the net's rim; three legs out and down, two straight pieces each, to little round feet on the salt at FOOT_R. As rods in the pit's frame */
const TRIVET: Rod[] = (() => {
  const NET_R = 0.34, NET_Z = 0.46, TRZ = NET_Z - 0.06, R0 = NET_R * 0.86, FOOT_R = 0.4
  // (its feet's height as the model was made: its bed_salt there, a centimetre up)
  const footY = 0.212 * Math.max(0, 1 - (FOOT_R / 1.15) ** 2) ** 0.85 + 0.01
  const out: Rod[] = []
  const rod = (a: number[], b: number[], r: number) => { out.push({ ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], r }) }
  for (let k = 0; k < 24; k++) {
    const a0 = (2 * Math.PI * k) / 24, a1 = (2 * Math.PI * (k + 1)) / 24
    rod([R0 * Math.cos(a0), TRZ, R0 * Math.sin(a0)], [R0 * Math.cos(a1), TRZ, R0 * Math.sin(a1)], 0.009)
  }
  for (const [fx, fz] of FEET) {
    const ca = fx / FOOT_R, sa = fz / FOOT_R, at = (rr: number, y: number) => [rr * ca, y, rr * sa]
    const mid = R0 + (FOOT_R - R0) * Math.sin(Math.PI / 4), midY = TRZ + (footY - TRZ) * 0.5 ** 1.2
    rod(at(R0, TRZ), at(R0, NET_Z - 0.006), 0.007)
    rod(at(R0, NET_Z - 0.006), at(NET_R + 0.012, NET_Z + 0.008), 0.006)
    rod(at(R0, TRZ), at(mid, midY), 0.009)
    rod(at(mid, midY), at(FOOT_R, footY), 0.009)
    // (the foot, a disc, as an upright rod)
    rod(at(FOOT_R, footY - 0.01), at(FOOT_R, footY), FOOT_ROUND)
  }
  return out
})()
/** how near a stick comes to the net's trivet, round to round */
export function trivetGap(l: Lay, lift = 0) {
  const p = rodOf(l, lift)
  let g = Infinity
  for (const q of TRIVET) g = Math.min(g, rodNear(p, q).d - p.r - q.r)
  return g
}
/** the highest a stick reaches (its top at its higher end) */
export function topOf(l: Lay) {
  const c = 1 / Math.sqrt(1 + l.slope * l.slope)
  return l.y + Math.abs(l.slope) * c * (l.half ?? STICK_HALF) + (l.r ?? STICK_R) * c
}

/** how far into the salt a stick's underside presses (it's soft: one lying on it beds in that much, a little of its round hidden) */
const NESTLE = 0.004
/** the steepest a stick lies (past that it'd slide off): the sine of its tilt */
const MAX_SIN = Math.sin((40 * Math.PI) / 180)
/** how many places along a stick are checked */
const ALONG = 25
/** how far off a stick's middle the round stick it lies across can be and still hold it, the two crossed (a plank on a log: it rocks a
 * little and the log's round rolls back under it); further off, it goes down at that end. As far as a stick laid by hand is off its place
 * (JIT), the one under it too, and turned (JIT_YAW) */
export const OVER = 0.02

/** the top of a rod grown by rho over the plan point (qx, qz): the highest a ball that round can be there touching it (-Infinity: none can) */
function topOver(o: Rod, qx: number, qz: number, rho: number) {
  const Dx = o.bx - o.ax, Dz = o.bz - o.az, a = o.by - o.ay, L2 = Dx * Dx + Dz * Dz
  const w0 = L2 > 1e-12 ? ((qx - o.ax) * Dx + (qz - o.az) * Dz) / L2 : 0
  const ex = qx - o.ax - w0 * Dx, ez = qz - o.az - w0 * Dz, e2 = ex * ex + ez * ez
  if (e2 >= rho * rho) return -Infinity
  const L = Math.sqrt(L2), k = Math.sqrt(rho * rho - e2), span = L > 1e-9 ? k / L : 1e9
  const lo = Math.max(0, w0 - span), hi = Math.min(1, w0 + span)
  if (lo > hi) return -Infinity
  // (the highest point of the circle the ball's middle can be on, over the rod's slope; within the rod's ends)
  let w = L > 1e-9 ? w0 + (a * k) / (L * Math.sqrt(L2 + a * a)) : 0
  w = w < lo ? lo : w > hi ? hi : w
  const px = o.ax + w * Dx - qx, pz = o.az + w * Dz - qz
  return o.ay + w * a + Math.sqrt(Math.max(0, rho * rho - px * px - pz * pz))
}

/** the least height a stick's middle can have tilted by slope m: its underside nowhere further into the salt than NESTLE, its round
 * nowhere into the rods near it (each place along it checked, tilted as it is) */
function clearAt(m: number, x: number, z: number, yaw: number, half: number, r: number, near: Rod[], lift: number) {
  const c = 1 / Math.sqrt(1 + m * m), s = m * c, dx = Math.cos(yaw), dz = Math.sin(yaw), seg = half - r
  let y = -Infinity
  for (let i = 0; i < ALONG; i++) {
    const t = -half + (2 * half * i) / (ALONG - 1)
    // (its underside there, a radius down from its middle line, square to it)
    const b = t * c + r * s
    const ys = surfaceY(x + dx * b, z + dz * b, lift) - NESTLE - t * s + r * c
    if (ys > y) y = ys
    const tc = (t * seg) / half, px = x + dx * tc * c, pz = z + dz * tc * c
    for (const o of near) { const top = topOver(o, px, pz, r + o.r); if (top - tc * s > y) y = top - tc * s }
  }
  return y
}

/** how near a point comes to a segment, in plan */
function toSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez, w = L > 1e-12 ? clamp01(((px - ax) * ex + (pz - az) * ez) / L) : 0
  return Math.hypot(px - ax - w * ex, pz - az - w * ez)
}
/** how near a stick's middle line (from (x, z), `half` either way along (dx, dz)) comes to a rod's, in plan */
function planGap(o: Rod, x: number, z: number, dx: number, dz: number, half: number) {
  const ax = x - dx * half, az = z - dz * half, bx = x + dx * half, bz = z + dz * half
  const side = (px: number, pz: number) => (bx - ax) * (pz - az) - (bz - az) * (px - ax)
  const other = (px: number, pz: number) => (o.bx - o.ax) * (pz - o.az) - (o.bz - o.az) * (px - o.ax)
  if (side(o.ax, o.az) * side(o.bx, o.bz) < 0 && other(ax, az) * other(bx, bz) < 0) return 0
  return Math.min(toSeg(o.ax, o.az, ax, az, bx, bz), toSeg(o.bx, o.bz, ax, az, bx, bz), toSeg(ax, az, o.ax, o.az, o.bx, o.bz), toSeg(bx, bz, o.ax, o.az, o.bx, o.bz))
}

/** where a stick's middle line (from (x, z) along (dx, dz), in plan) crosses over another's, in plan, from its middle; null if it doesn't
 * (along it, or past its ends) */
function crossAt(o: Rod, x: number, z: number, dx: number, dz: number) {
  const ex = o.bx - o.ax, ez = o.bz - o.az, det = dz * ex - dx * ez, len = Math.hypot(ex, ez)
  if (Math.abs(det) < 0.2 * len) return null
  const t = (ex * (o.az - z) - ez * (o.ax - x)) / det, w = (dx * (o.az - z) - dz * (o.ax - x)) / det
  const end = o.r / Math.max(len, 1e-9)
  return w >= -end && w <= 1 + end ? t : null
}

/**
 * Where a stick laid at (x, z) pointing `yaw` (`half` its half length, `r` its radius) comes to rest on the salt and the sticks `below` it:
 * its middle's height and its slope. Along its length, the heights its middle line has to clear (over the salt, bedded in a little; over each
 * stick under it); the upper hull of those, read over its middle, is the line it lies along, resting on the highest thing either side of its
 * middle (a stick under it where it crosses under it: left across one alone, it stays on it if it's across it at its middle, OVER, else
 * it goes down at the end its middle's toward, onto the salt or the next one). Worked out level first, then again tilted as that found it (a
 * tilted stick's ends come in and its underside moves over), and raised by whatever still comes into its round.
 */
export function lieAt(x: number, z: number, yaw: number, half: number, r: number, below: Lay[], lift = 0) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw), seg = half - r
  // (those under it somewhere, in plan)
  const near: Rod[] = []
  for (const o of below) {
    if (Math.hypot(o.x - x, o.z - z) > half + (o.half ?? STICK_HALF) + r + (o.r ?? STICK_R)) continue
    const q = rodOf(o)
    if (planGap(q, x, z, dx, dz, seg) < r + q.r) near.push(q)
  }
  const cross = near.map((o) => crossAt(o, x, z, dx, dz))
  let y = 0, m = 0
  for (let pass = 0; pass < 3; pass++) {
    const c = 1 / Math.sqrt(1 + m * m), s = m * c
    // (t along it from its middle, the height its middle line has to clear there, and what for: -1 the salt, else which stick)
    const hull: [number, number, number][] = []
    for (let i = 0; i < ALONG; i++) {
      // (the salt under its underside there; the sticks under its middle line, a radius short of its ends)
      const t = -half + (2 * half * i) / (ALONG - 1), b = t * c + r * s
      let h = surfaceY(x + dx * b, z + dz * b, lift) - NESTLE + r * c, src = -1
      const tc = (t * seg) / half
      for (let j = 0; j < near.length; j++) {
        const top = topOver(near[j], x + dx * tc * c, z + dz * tc * c, r + near[j].r) + (t - tc) * s
        if (top > h) { h = top; src = j }
      }
      // (the upper hull, left to right)
      while (hull.length >= 2) {
        const [p, q] = [hull[hull.length - 2], hull[hull.length - 1]]
        if ((q[0] - p[0]) * (h - p[1]) - (q[1] - p[1]) * (t - p[0]) >= 0) hull.pop()
        else break
      }
      hull.push([t, h, src])
    }
    // (the hull's edge with what holds it either side of its middle (the salt where it touches, a stick where it crosses under, OVER
    // either side), its rise along the stick the sine of its tilt; of two, the flatter; none, the edge right over its middle)
    const rise = (i: number) => (hull[i + 1][1] - hull[i][1]) / (hull[i + 1][0] - hull[i][0])
    const at = (i: number) => (hull[i][2] < 0 ? hull[i][0] : cross[hull[i][2]] === null ? hull[i][0] : cross[hull[i][2]]! / c)
    const over = (i: number) => (hull[i][2] < 0 ? 1e-9 : OVER)
    let e = -1, flat = Infinity
    for (let i = 0; i + 1 < hull.length; i++) {
      if (at(i) <= over(i) && at(i + 1) >= -over(i + 1) && Math.abs(rise(i)) < flat) { flat = Math.abs(rise(i)); e = i }
    }
    if (e < 0) for (let i = 0; i + 1 < hull.length; i++) {
      if (hull[i][0] <= 1e-9 && hull[i + 1][0] >= -1e-9 && Math.abs(rise(i)) < flat) { flat = Math.abs(rise(i)); e = i }
    }
    const k = Math.max(-MAX_SIN, Math.min(MAX_SIN, rise(e)))
    // (no steeper than it'd stay: then only as low as it goes at that)
    y = k === rise(e) ? hull[e][1] - k * hull[e][0] : -Infinity
    m = k / Math.sqrt(1 - k * k)
  }
  return { y: Math.max(y, clearAt(m, x, z, yaw, half, r, near, lift)), slope: m }
}

/** where along a stick (from its middle, either way) it's held: where it lies on the salt (within `tol`), and where it crosses over each
 * stick it lies on (one under it where they touch, not beside it or on it), in plan (its weight's on that one when its middle's over it,
 * whichever side of that one's round it touches) */
export function holdsOf(l: Lay, others: Lay[], lift = 0, tol = 0.003) {
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, c = 1 / Math.sqrt(1 + l.slope * l.slope), s = l.slope * c
  const dx = Math.cos(l.yaw), dz = Math.sin(l.yaw), out: number[] = []
  for (let i = 0; i < ALONG; i++) {
    const t = -half + (2 * half * i) / (ALONG - 1), b = t * c + r * s
    if (surfaceY(l.x + dx * b, l.z + dz * b, lift) - (l.y + t * s - r * c) >= -tol) out.push(t)
  }
  const me = rodOf(l), seg = half - r
  for (const o of others) {
    if (o === l) continue
    const q = rodOf(o), n = rodNear(me, q)
    if (n.d > me.r + q.r + tol || n.dy < 0.5 * n.d) continue
    const at = crossAt(q, l.x, l.z, dx, dz)
    out.push(at === null ? -seg + 2 * seg * n.s : at / c)
  }
  return out
}
/** how deep a stick's underside goes into the salt at the most */
export function sunkOf(l: Lay, lift = 0) {
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, c = 1 / Math.sqrt(1 + l.slope * l.slope), s = l.slope * c
  let d = -Infinity
  for (let i = 0; i < ALONG; i++) {
    const t = -half + (2 * half * i) / (ALONG - 1), b = t * c + r * s
    d = Math.max(d, surfaceY(l.x + Math.cos(l.yaw) * b, l.z + Math.sin(l.yaw) * b, lift) - (l.y + t * s - r * c))
  }
  return d
}

/** a stick out of the crate: half its length and its radius (0.28..0.32 long, 6.0..6.8 cm across): none longer than the bed's cells take
 * end to end (item 1544; they were thrown from 0.28 to 0.40 long, and lay over the next ones in the drawing) */
export const crateStick = (rnd: () => number = Math.random) => ({ half: 0.14 + rnd() * 0.02, r: 0.03 + rnd() * 0.004 })

/** the bed's cells (in the hearth's frame: `u` along it, `v` across it toward the cook): each one's middle, how many sticks it has on the salt
 * and across them, how far apart, and the way its top runs (`top`: along u, or across). The middle one first, then either side of it along
 * the hearth, the far side, the near one, the corners */
const CELL = 0.345
const CELLS: { u: number; v: number; under: number; over: number; apart: number; top: 'u' | 'v' }[] = [
  { u: 0, v: 0, under: 2, over: 2, apart: 0.17, top: 'u' },
  ...[[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ u: a * CELL, v: b * CELL, under: 3, over: 3, apart: 0.11, top: 'v' as const })),
]
/** a number in 0..1 from a cell and what it's for, the same each time */
const cellHash = (k: number, n: number) => { const s = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s) }
/** how far a stick's laid off its place, and off its way, at the most (by hand: item 270, 「木炭擺這麼整齊??!!」) */
const JIT = 0.008, JIT_YAW = 0.07
/** how far under the net a stick's top stays at the least, and off the trivet */
const NET_ROOM = 0.07, TRIVET_ROOM = 0.008
/** how far toward the skewers' ring (hearth's RING_FOOT: a superellipse square to the frame, 0.68 along it, 0.59 across) a stick's end may
 * reach: no further than the old flat bed's did (0.97 of the way) */
const RING = { along: 0.68, across: 0.59, most: 0.96 }

type Place = { slot: number; x: number; z: number; yaw: number }
/**
 * The bed's places, in the pit's frame (`turn`: the way the hearth's frame runs): each cell's sticks on the salt, then those across them,
 * each cell turned a little its own way. `slot` the order they're settled in (all the bottom layer, then the top); `fill` the order they're
 * laid in (cell by cell from the middle out, the bottom of each first). Only those a stick laid there would lie in well (held, clear of the
 * net's trivet, inside the skewers' ring): the trivet's legs and feet take a few. The same however high the bed's lifted (the salt, the net
 * and its trivet all with it), so worked out at 0, once for each way it's turned.
 */
const plans = new Map<number, { fill: Place[]; all: Place[] }>()
function bedPlan(turn: number) {
  let plan = plans.get(turn)
  if (plan) return plan
  const cand: (Place & { tier: number; cell: number; i: number })[] = []
  CELLS.forEach((k, cell) => {
    const ct = (cellHash(cell, 1) - 0.5) * 0.08, cc = Math.cos(turn + ct), cs = Math.sin(turn + ct)
    const mid = { x: Math.cos(turn) * k.u - Math.sin(turn) * k.v, z: Math.sin(turn) * k.u + Math.cos(turn) * k.v }
    // (in the cell's own terms: `a` along its top layer, `b` across it)
    const put = (a: number, b: number, top: boolean, tier: number) => {
      const [au, av] = k.top === 'u' ? [a, b] : [b, a]
      cand.push({ slot: 0, x: mid.x + cc * au - cs * av, z: mid.z + cs * au + cc * av, yaw: turn + ct + (k.top === 'u' ? 0 : Math.PI / 2) + (top ? 0 : Math.PI / 2), tier, cell, i: cand.length })
    }
    for (let j = 0; j < k.under; j++) put((j - (k.under - 1) / 2) * k.apart, 0, false, 0)
    for (let j = 0; j < k.over; j++) put(0, (j - (k.over - 1) / 2) * k.apart, true, 1)
  })
  cand.sort((p, q) => p.tier - q.tier || p.cell - q.cell || p.i - q.i)
  cand.forEach((p, i) => { p.slot = i })
  // (each kept if a stick laid there, on all those kept before it, lies in well)
  const kept: Lay[] = [], all: Place[] = []
  for (const p of cand) {
    const rest = lieAt(p.x, p.z, p.yaw, STICK_HALF, STICK_R, kept)
    const me: Lay = { x: p.x, z: p.z, yaw: p.yaw, y: rest.y, slope: rest.slope, slot: p.slot }
    if (!liesWell(me, kept, 0, turn)) continue
    kept.push(me)
    all.push(p)
  }
  const meta = new Map(cand.map((p) => [p.slot, p]))
  const fill = all.slice().sort((p, q) => meta.get(p.slot)!.cell - meta.get(q.slot)!.cell || meta.get(p.slot)!.tier - meta.get(q.slot)!.tier || p.slot - q.slot)
  plan = { fill, all }
  plans.set(turn, plan)
  return plan
}

/** whether a stick lies in the bed well: held either side of its middle (a new one never laid across just one), its top a hand under the
 * net, clear of the trivet (and still clear come down onto the salt, those under it burnt away), not over its feet, its ends inside the
 * skewers' ring */
function liesWell(l: Lay, others: Lay[], lift: number, turn: number) {
  if (topOf(l) > NET_Y + lift - NET_ROOM || trivetGap(l, lift) < TRIVET_ROOM) return false
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, dx = Math.cos(l.yaw), dz = Math.sin(l.yaw)
  const down = lieAt(l.x, l.z, l.yaw, half, r, [], lift)
  if (trivetGap({ ...l, y: down.y, slope: down.slope }, lift) < TRIVET_ROOM) return false
  for (const [fx, fz] of FEET) {
    const u = Math.max(-half, Math.min(half, (fx - l.x) * dx + (fz - l.z) * dz))
    if (Math.hypot(fx - l.x - dx * u, fz - l.z - dz * u) < r + FOOT_ROUND) return false
  }
  const c = Math.cos(turn), s = Math.sin(turn), h = half / Math.sqrt(1 + l.slope * l.slope)
  for (const k of [-1, 1]) for (const side of [-1, 1]) {
    // (the rim of its end, either side)
    const x = l.x + k * Math.cos(l.yaw) * h - side * Math.sin(l.yaw) * r, z = l.z + k * Math.sin(l.yaw) * h + side * Math.cos(l.yaw) * r
    const u = c * x + s * z, v = -s * x + c * z
    if (((Math.abs(u) / RING.along) ** 4 + (Math.abs(v) / RING.across) ** 4) ** 0.25 > RING.most) return false
  }
  const holds = holdsOf(l, others, lift)
  if (!holds.length) return false
  const lo = Math.min(...holds), hi = Math.max(...holds)
  return lo <= OVER && hi >= -OVER && hi - lo >= 0.02
}

/**
 * The bed as it lies: each stick laid again, in the order of its place (`slot`: the bottom layer before the top), on the salt and the sticks
 * laid again before it. After one's burnt away, those it held come down (onto what's left under them, or the salt); after one's put back
 * under them, they're up on it again. The same order, the same sizes; only the heights and slopes are new.
 */
export function settleBed(laid: Lay[], lift = 0): Lay[] {
  const order = laid.map((_, i) => i).sort((a, b) => (laid[a].slot ?? -1) - (laid[b].slot ?? -1) || a - b)
  const out = laid.slice(), done: Lay[] = []
  for (const i of order) {
    const l = laid[i]
    const rest = lieAt(l.x, l.z, l.yaw, l.half ?? STICK_HALF, l.r ?? STICK_R, done, lift)
    out[i] = { ...l, y: rest.y, slope: rest.slope }
    done.push(out[i])
  }
  return out
}

/**
 * The next stick laid in the bed (`size`: its own half length and radius), on the bed as it lies (settled): the first free place in the
 * order the bed's laid, a little off it by hand, resting on what's under it there; null when there's none it would lie in well. A place
 * under sticks already lying (the one under them burnt away) is laid into, and they're lifted back onto it (`lifts`: settleBed again); not if
 * that would take them up against the net or its trivet.
 */
export function bedStick(laid: Lay[], rnd: () => number = Math.random, lift = 0, turn = 0, size = { half: STICK_HALF, r: STICK_R }) {
  const plan = bedPlan(turn)
  const taken = new Set<number>()
  for (const l of laid) {
    if (l.slot !== undefined) { taken.add(l.slot); continue }
    // (one laid without its place: the place it's on)
    let best = -1, bd = 0.05
    for (const p of plan.all) { const d = Math.hypot(p.x - l.x, p.z - l.z); if (d < bd) { bd = d; best = p.slot } }
    if (best >= 0) taken.add(best)
  }
  for (const p of plan.fill) {
    if (taken.has(p.slot)) continue
    const x = p.x + (rnd() - 0.5) * JIT, z = p.z + (rnd() - 0.5) * JIT, yaw = p.yaw + (rnd() - 0.5) * JIT_YAW
    const under = laid.filter((l) => (l.slot ?? -1) < p.slot)
    const rest = lieAt(x, z, yaw, size.half, size.r, under, lift)
    const me: Lay = { x, z, yaw, y: rest.y, slope: rest.slope, half: size.half, r: size.r, slot: p.slot }
    if (!liesWell(me, under, lift, turn)) continue
    // (those it goes in under, lifted: still a hand under the net, clear of its trivet)
    let lifts = false
    if (laid.some((l) => (l.slot ?? -1) > p.slot && planGap(rodOf(l), x, z, Math.cos(yaw), Math.sin(yaw), size.half) < size.r + (l.r ?? STICK_R))) {
      const again = settleBed([...laid, me], lift)
      const up = again.filter((l, i) => i < laid.length && l.y > laid[i].y + 1e-4)
      if (up.some((l) => topOf(l) > NET_Y + lift - NET_ROOM || trivetGap(l, lift) < TRIVET_ROOM)) continue
      lifts = up.length > 0
    }
    return { x, z, from: { x, z }, yaw, rest, slot: p.slot, lifts }
  }
  return null
}
