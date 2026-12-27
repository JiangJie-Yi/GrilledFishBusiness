// How sticks of charcoal lie on the fire: each rests on the salt, or across whatever sticks lie beneath it, tipped to rest on the two
// sides it touches (lieAt); the pieces they break into, and the way one goes on over them to its place. Where each is to go, a crib with long
// ones leant round it, is ./coalTower's (item 2025). Pure numbers (in the pit's own frame, plan x / z and height y) so it can be worked out
// and tested apart from the drawing.

import { CHARCOAL_BOOST, STICKS_PER_PORTION } from '@/game/money/economy'
import { SALT } from './hearthBox'

/** a stick lying in the pile: its middle in plan, the way it points (plan angle), its middle's height, and how steeply it rises along its length;
 * (item 1544) its own half length and radius (STICK_HALF, STICK_R if not given), and its place in the bed (bedStick's) */
export type Lay = { x: number; z: number; yaw: number; y: number; slope: number; half?: number; r?: number; slot?: number }
/** half a stick's length, and its radius: as the sticks are drawn (about 0.3 long, 0.065 across), measured in the scene */
export const STICK_HALF = 0.15
export const STICK_R = 0.032
/** the salt's level: pressed flat from one side of the frame to the other (item 2025, ./hearthBox; a mound it was, high in the middle) */
export const SALT_TOP = SALT.y
/** the height of the bed's surface at a place in plan: the same all over it */
export const surfaceY = (_x: number, _z: number, lift = 0) => lift + SALT_TOP

/** how far a point is from a stick's axis in plan, and how far along the axis (from its middle) the nearest part is */
function near(px: number, pz: number, o: Lay) {
  const dx = Math.cos(o.yaw), dz = Math.sin(o.yaw)
  const h = o.half ?? STICK_HALF, u = Math.max(-h, Math.min(h, (px - o.x) * dx + (pz - o.z) * dz))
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
 * handful the level holds (a full fire about 36): that many kept burning, the rest going to ash as ever (which: keepBurning).
 */
export const glowingFor = (fire: number) => Math.max(0, Math.round(fire * STICKS_PER_PORTION / CHARCOAL_BOOST))
/** a stick on the bed as it burns: how long it has (s), how long it'd last against the others (lastsFor), and whether it's kept burning */
export type Burning = { age: number; lasts?: number; held?: boolean }
/**
 * `keep` of the sticks on the bed (`on`) kept burning, the rest let go to ash (their `held` set): the ones that last the least first, by their place in the tower alone (coalTower's
 * lastsFor), however lately they were laid. (Item 2025: the oldest had gone before one just laid, as in item 1835's heap, and the tower's foot went from under what had just been put on it)
 */
export function keepBurning(on: Burning[], keep: number) {
  for (const c of on) c.held = keep > 0
  if (keep <= 0) return
  for (let go = on.length - keep; go > 0; go--) {
    let next: Burning | null = null
    for (const c of on) if (c.held && (!next || (c.lasts ?? Infinity) < (next.lasts ?? Infinity))) next = c
    next!.held = false
  }
}
/**
 * How far a stick of `age` has burnt `dt` seconds on: kept burning (`held`, up to `at`), as far as that and no further, or back to it twice as fast (fanned up,
 * the level up again); else on to its ash. (Item 1847) `dt` as the scene's clock gives it: that goes at the game's speed already. Times the speed once more,
 * a stick was ash in half its time at x2, a third at x3.
 */
export const burntOn = (age: number, held: boolean, dt: number, at: number) => (!held ? age + dt : age < at ? Math.min(at, age + dt) : Math.max(at, age - 2 * dt))
export const COAL_PER_ADD = { min: 6, max: 7 }

/** a broken-off piece of a stick that has burnt through: about this round (it's thinner than the stick it came from) */
export const CHUNK_R = STICK_R * 0.75

/** a piece of a burnt-through stick, where it comes to rest: plan x / z, height of its middle, the way it points, and its length */
export type Chunk = { x: number; z: number; y: number; yaw: number; len: number }

/** the height a piece of radius r comes to rest at over (x, z): on the bed, or on the highest stick under it there */
function supportAt(x: number, z: number, r: number, below: Lay[], lift: number) {
  let y = surfaceY(x, z, lift) + r
  for (const o of below) {
    const { d, u } = near(x, z, o), R = (o.r ?? STICK_R) + r
    if (d < R) y = Math.max(y, o.y + o.slope * u + Math.sqrt(Math.max(0, R * R - d * d)))
  }
  return y
}

/**
 * A stick burnt through gives way: it breaks along its length into three to five pieces (uneven ones; a stub two or three), each falling
 * straight down from where it was onto what's under it there (the bed, or a stick beneath), a little askew. None rises above where it broke
 * from, none floats.
 */
export function crumble(l: Lay, below: Lay[], rnd: () => number = Math.random, lift = 0): Chunk[] {
  const half = l.half ?? STICK_HALF, n = Math.max(2, Math.min(5, Math.round(half / 0.05) + Math.floor(rnd() * 3)))
  // (where it breaks: n uneven lengths along it)
  const cuts = Array.from({ length: n }, () => 0.6 + rnd() * 0.8)
  const total = cuts.reduce((a, b) => a + b, 0)
  const dx = Math.cos(l.yaw), dz = Math.sin(l.yaw), flat = 1 / Math.sqrt(1 + l.slope * l.slope)
  const out: Chunk[] = []
  let t = -half
  for (const c of cuts) {
    const len = (2 * half * c) / total
    // (how far along it in plan: one that leant falls in under where it leant)
    const u = (t + len / 2) * flat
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

/** a broken piece as something lying in the bed: its own round (CHUNK_R), and at least as long as it's thick */
export const pieceOf = (x: number, z: number, y: number, yaw: number, len: number): Lay => ({ x, z, y, yaw, slope: 0, half: Math.max(len / 2, CHUNK_R + 0.002), r: CHUNK_R })
/**
 * Where a broken piece comes to rest among what lies in the bed: straight down onto what's under it, if it stays there; else (on the round of one
 * stick alone, or the heap's come down where it was) out and on down the side of the heap, as long as there's lower close by, till it's in a gap
 * or out at the heap's foot, where a real one's broken bits lie. One already lying well stays as it is.
 */
export function pieceRest(p: Lay, others: Lay[], lift = 0, turn = 0): Lay {
  const half = p.half ?? STICK_HALF, r = p.r ?? STICK_R
  // (what's about it, looked round for again as it goes: the far side of the heap's foot is out of reach of where it starts)
  let by: Lay[] = [], rods: Rod[] = [], hx = NaN, hz = NaN
  const lookRound = (x: number, z: number, far: number) => {
    if (Math.hypot(x - hx, z - hz) <= far) return
    hx = x; hz = z
    by = others.filter((o) => Math.hypot(o.x - x, o.z - z) < 0.34 + (o.half ?? STICK_HALF))
    rods = by.map((o) => rodOf(o, lift))
  }
  lookRound(p.x, p.z, -1)
  const lying = (x: number, z: number, yaw: number, on: Lay[]): Lay => { const rest = lieAt(x, z, yaw, half, r, on, lift); return { ...p, x, z, yaw, y: rest.y, slope: rest.slope } }
  // (how far out toward the skewers' ring)
  const c = Math.cos(turn), s = Math.sin(turn), out = (x: number, z: number) => ((Math.abs(c * x + s * z) / BITS_OUT.along) ** 4 + (Math.abs(c * z - s * x) / BITS_OUT.across) ** 4) ** 0.25
  // (on the salt, or wedged between two of what's there, no higher than the heap: on the round of one alone, it'd roll off)
  const stays = (l: Lay) => l.y - lift < surfaceY(l.x, l.z) + r + 0.003 || (topOf(l) < SALT_TOP + lift + BITS_UP && holdsOf(l, by, lift).length > 1 && staysPut(l, by))
  const down = lying(p.x, p.z, p.yaw, by.filter((_, i) => topOver(rods[i], p.x, p.z, r + rods[i].r) <= p.y - lift + 0.01))
  // (lying there already, nothing under it or over it changed: left as it is)
  const same = Math.abs(down.y - p.y) < 5e-4 && Math.abs(down.slope - p.slope) < 5e-3
  if (by.every((o) => gapBetween(down, o) > -0.002) && (same || (stays(down) && out(down.x, down.z) < 0.9 && trivetGap(down, lift) > 0))) return down
  // (the top of what's there, wherever it goes)
  const high = (x: number, z: number) => { let y = surfaceY(x, z) + r; for (const o of rods) y = Math.max(y, topOver(o, x, z, r + o.r)); return y }
  let x = p.x, z = p.z, y = high(x, z)
  for (let i = 0; i < 20 && y > surfaceY(x, z) + r + 0.001; i++) {
    lookRound(x, z, 0.24)
    let bx = x, bz = z, low = y
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, nx = x + Math.cos(a) * 0.022, nz = z + Math.sin(a) * 0.022, h = high(nx, nz)
      if (h < low - 1e-4) { low = h; bx = nx; bz = nz }
    }
    if (low === y) break
    x = bx; z = bz; y = low
  }
  // (and about there, the way it lies lowest and flattest and stays: short of the skewers' ring, clear of the trivet)
  lookRound(x, z, 0.02)
  let best = down, least = Infinity
  for (let i = 0; i < 81 && least > 0.002 + 0.2 * 0.02 * Math.ceil(i / 8); i++) {
    const d = 0.02 * Math.ceil(i / 8), a = (i * Math.PI) / 4 + d * 20, nx = x + Math.cos(a) * d, nz = z + Math.sin(a) * d
    const far = 0.2 * d + 2 * Math.max(0, out(nx, nz) - 0.88)
    if (far + Math.max(0, high(nx, nz) - surfaceY(nx, nz) - r) >= least) continue
    for (const t of [0, 1.2]) {
      const it = lying(nx, nz, p.yaw + t, by), bad = it.y - lift - surfaceY(nx, nz) - r + 0.04 * Math.abs(it.slope) + far
      if (bad >= least || trivetGap(it, lift) < 0.002) continue
      const all = stays(it) ? bad : bad + 0.06
      if (all < least) { least = all; best = it }
    }
  }
  return best
}
/** how high a piece may lie wedged among the sticks over the salt, and how far out on it one rolls (short of the skewers' ring, hearth's RING_FOOT: square to the frame) */
const BITS_UP = 0.2, BITS_OUT = { along: 0.68, across: 0.59 }
/** the broken pieces as they come to rest, one after another, among the sticks as they lie (settleBed's) */
export function settlePieces(pieces: Lay[], bed: Lay[], lift = 0, turn = 0): Lay[] {
  const lain = bed.slice()
  for (const p of pieces) lain.push(pieceRest(p, lain, lift, turn))
  return lain.slice(bed.length)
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
 * Where the grill net stands (item 2025, the owner's 「照他的擺法調整」: it had stood over the middle of the fire; the video's shop keeps that for the charcoal, and has its net off to the
 * side with a few embers raked under it): its middle, from the fire's (plan x, z), in the hearth's corner by the third cook, on the cook's side; and how far it's turned round
 * there, a foot of its trivet to the frame's corner, the other two clear of the charcoal
 */
export const NET_AT = { x: 0.7184, z: -0.1348 }, NET_TURN = (26 * Math.PI) / 180
/** how wide it is, from its middle */
export const NET_R = 0.34
/** where its trivet's three feet stand on the salt (plan x, z, from the fire's middle: blender/grilledfish.py's FOOT_R, its legs at 90, 210 and 330 degrees, the model's y the
 * plan's -z) */
export const FEET: [number, number][] = [0, 1, 2].map((k) => {
  const a = Math.PI / 2 + (k * 2 * Math.PI) / 3 + NET_TURN
  return [NET_AT.x + Math.cos(a) * 0.4, NET_AT.z - Math.sin(a) * 0.4] as [number, number]
})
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
  return { d: Math.sqrt(dx * dx + dy * dy + dz * dz), s, dx, dy, dz }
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
  const NET_Z = 0.46, TRZ = NET_Z - 0.06, R0 = NET_R * 0.86, FOOT_R = 0.4
  // (its feet's height as the model was made: its bed_salt there, a centimetre up)
  const footY = 0.212 * Math.max(0, 1 - (FOOT_R / 1.15) ** 2) ** 0.85 + 0.01
  const out: Rod[] = []
  const rod = (a: number[], b: number[], r: number) => { out.push({ ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], r }) }
  for (let k = 0; k < 24; k++) {
    const a0 = (2 * Math.PI * k) / 24, a1 = (2 * Math.PI * (k + 1)) / 24
    rod([NET_AT.x + R0 * Math.cos(a0), TRZ, NET_AT.z + R0 * Math.sin(a0)], [NET_AT.x + R0 * Math.cos(a1), TRZ, NET_AT.z + R0 * Math.sin(a1)], 0.009)
  }
  for (const [fx, fz] of FEET) {
    const ca = (fx - NET_AT.x) / FOOT_R, sa = (fz - NET_AT.z) / FOOT_R, at = (rr: number, y: number) => [NET_AT.x + rr * ca, y, NET_AT.z + rr * sa]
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
export const NESTLE = 0.004
/** the steepest a stick lies (past that it'd slide off): the sine of its tilt */
const MAX_SIN = Math.sin((40 * Math.PI) / 180)
/** how many places along a stick are checked */
const ALONG = 25
/** how far off a stick's middle the round stick it lies across can be and still hold it, the two crossed (a plank on a log: it rocks a
 * little and the log's round rolls back under it); further off, it goes down at that end */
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

/** the sticks somewhere under (or over) one at (x, z) lying along (dx, dz), in plan */
function underAt(x: number, z: number, dx: number, dz: number, half: number, r: number, below: Lay[]) {
  const near: Rod[] = []
  for (const o of below) {
    if (Math.hypot(o.x - x, o.z - z) > half + (o.half ?? STICK_HALF) + r + (o.r ?? STICK_R)) continue
    const q = rodOf(o)
    if (planGap(q, x, z, dx, dz, half - r) < r + q.r) near.push(q)
  }
  return near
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
  const dx = Math.cos(yaw), dz = Math.sin(yaw), seg = half - r, near = underAt(x, z, dx, dz, half, r, below)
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

/** the least height a stick's middle can have as it's held over the bed (`l`: where, how it's turned and tipped), none of it in the sticks there or the
 * salt */
export function heightOver(l: Lay, others: Lay[], lift = 0) {
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R
  return clearAt(l.slope, l.x, l.z, l.yaw, half, r, underAt(l.x, l.z, Math.cos(l.yaw), Math.sin(l.yaw), half, r, others), lift)
}
/** and the most: under the net's wires where it goes in under those, and under its trivet's ring */
function heightUnder(l: Lay, lift: number) {
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, f = Math.hypot(1, l.slope), plan = half / f
  const x = l.x - NET_AT.x, z = l.z - NET_AT.z, b = x * Math.cos(l.yaw) + z * Math.sin(l.yaw), off = x * x + z * z - b * b
  // (from where to where along it, in plan, it's within so far of the net's middle)
  const within = (far: number) => { const h = far * far - off; return h > 0 ? [-b - Math.sqrt(h), Math.sqrt(h) - b] : null }
  let y = Infinity
  const net = within(NET_R), ring = within(RING_AT.r)
  if (net && net[0] < plan && net[1] > -plan) for (const t of [Math.max(net[0], -plan), Math.min(net[1], plan)]) y = Math.min(y, NET_Y - UNDER_NET - r * f - t * l.slope)
  if (ring) for (const t of ring) if (Math.abs(t) < plan) y = Math.min(y, RING_AT.y - r * f - t * l.slope)
  return y + lift
}
/** its trivet's ring: how far out it is, its underside; how near the net's wires one going in under them comes at the most; how high one over it goes, clear of what's grilling there */
const RING_AT = { r: 0.292, y: 0.391 }, UNDER_NET = 0.004
export const OVER_NET = 0.56
/** and the least one's middle can have over the net (0: it isn't over it, any of it) */
function heightAbove(l: Lay, lift: number) {
  const half = l.half ?? STICK_HALF, r = l.r ?? STICK_R, f = Math.hypot(1, l.slope), plan = half / f
  const x = l.x - NET_AT.x, z = l.z - NET_AT.z, b = x * Math.cos(l.yaw) + z * Math.sin(l.yaw), h = NET_R * NET_R - (x * x + z * z - b * b)
  if (h <= 0) return 0
  const t0 = Math.max(-plan, -b - Math.sqrt(h)), t1 = Math.min(plan, Math.sqrt(h) - b)
  return t0 < t1 ? OVER_NET + r * f - Math.min(t0 * l.slope, t1 * l.slope) + lift : 0
}
/** how a stick on its way over the bed may be tipped, either way (one to be leant on the crib comes in upright) */
const TIPS = [-72, -64, -56, -48, -40, -32, -24, -16, -8, 0, 8, 16, 24, 32, 40, 48, 56, 64, 72].map((d) => Math.tan((d * Math.PI) / 180))
/** how many steps a way over the heap's told in */
const WAY = 16
/**
 * A stick let go of short of its place (item 1832: the irons reach no further in) goes on there over the heap, not through it: its way, evenly along it
 * from how it's let go of (`from`) to how it lies (`to`). Tipped, a step at a time, as goes in best between what lies there and the net with its trivet
 * (of all the ways to tip it on its way, the one with the least in either, then the least tipping to and fro), falling as it goes, up on what's in its
 * way, smoothly. (Item 2025: let go of higher than the net, laid on the tower, it goes over that and what's on it, not in under)
 */
export function wayOver(from: Lay, to: Lay, others: Lay[], lift = 0): Lay[] {
  const above = from.y - lift > NET_Y && !(heightAbove(to, lift) > to.y)
  const least = (l: Lay) => (above ? Math.max(heightOver(l, others, lift), heightAbove(l, lift)) : heightOver(l, others, lift)), most = (l: Lay) => (above ? Infinity : heightUnder(l, lift))
  const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw))
  // (it slows as it goes along: Roasting's layOn)
  const fall = (i: number) => from.y + (to.y - from.y) * (1 - Math.sqrt(1 - i / WAY)) ** 2
  const at = (i: number, slope: number): Lay => ({ ...to, x: from.x + ((to.x - from.x) * i) / WAY, z: from.z + ((to.z - from.z) * i) / WAY, yaw: from.yaw + (turn * i) / WAY, slope })
  // (where there's no room for it between: half in what's under it, half in what's over it)
  const fit = (l: Lay, i: number) => { const low = least(l), high = most(l); return low > high ? (low + high) / 2 : Math.min(high, Math.max(fall(i), low)) }
  // (the cheapest way to each tilt of each step from how it's let go of; then back from how it lies)
  let was = [{ slope: from.slope, y: from.y, cost: 0, by: -1 }]
  const steps = [was]
  for (let i = 1; i <= WAY; i++) {
    const now = (i === WAY ? [to.slope] : TIPS).map((slope) => {
      const l = at(i, slope), low = least(l), y = i === WAY ? to.y : Math.min(most(l), Math.max(fall(i), low)), into = i === WAY ? 0 : Math.max(0, low - y)
      let cost = Infinity, by = 0
      was.forEach((p, k) => { const c = p.cost + 0.05 * Math.abs(Math.atan(slope) - Math.atan(p.slope)) + 0.3 * Math.abs(y - p.y); if (c < cost) { cost = c; by = k } })
      return { slope, y, cost: cost + 10 * into, by }
    })
    steps.push(now); was = now
  }
  const tips: number[] = []
  for (let i = WAY, k = 0; i >= 0; i--) { const s = steps[i][k]; tips[i] = s.slope; k = s.by }
  for (let n = 0; n < 2; n++) for (let i = 1, p = tips[0]; i < WAY; i++) { const m = tips[i]; tips[i] = (p + 2 * m + tips[i + 1]) / 4; p = m }
  // (told twice as finely)
  const out = Array.from({ length: 2 * WAY + 1 }, (_, n) => {
    const i = n / 2, l = at(i, n % 2 ? (tips[i - 0.5] + tips[i + 0.5]) / 2 : tips[i])
    l.y = i === 0 ? from.y : i === WAY ? to.y : fit(l, i)
    return l
  })
  for (let n = 0; n < 4; n++) for (let i = 1; i < 2 * WAY; i++) out[i].y = Math.max(out[i].y, Math.min(most(out[i]), (out[i - 1].y + out[i + 1].y) / 2))
  return out
}
/** how it is `k` of the way along that (into `out`) */
export function alongWay(way: Lay[], k: number, out: Lay) {
  const n = way.length - 1, i = Math.min(n - 1, Math.floor(k * n)), f = k * n - i, a = way[i], b = way[i + 1]
  out.x = a.x + (b.x - a.x) * f; out.y = a.y + (b.y - a.y) * f; out.z = a.z + (b.z - a.z) * f
  out.yaw = a.yaw + (b.yaw - a.yaw) * f; out.slope = a.slope + (b.slope - a.slope) * f
  return out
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

/** how far off square under it (its tangent) what a stick lies on can be before it'd roll off that side, nothing holding it from the other */
const ROLL = 0.62
/** whether a stick stays where it lies: neither end of it on one side only of a round stick under it (it'd roll off) */
function staysPut(l: Lay, others: Lay[]) {
  const me = rodOf(l), sx = -Math.sin(l.yaw), sz = Math.cos(l.yaw), lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]
  for (const o of others) {
    if (o === l) continue
    const q = rodOf(o), n = rodNear(me, q)
    if (n.d > me.r + q.r + 0.003 || n.dy < 0.25 * n.d) continue
    const push = (n.dx * sx + n.dz * sz) / n.dy
    for (const k of n.s < 0.35 ? [0] : n.s > 0.65 ? [1] : [0, 1]) { lo[k] = Math.min(lo[k], push); hi[k] = Math.max(hi[k], push) }
  }
  return [0, 1].every((k) => lo[k] === Infinity || (lo[k] <= ROLL && hi[k] >= -ROLL))
}

