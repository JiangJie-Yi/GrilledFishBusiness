// (item 2025, the owner's 「照他的擺法調整……最重要的是前置作業」) What goes over the hearth's bed as he gets it ready, step by step (./hearthPrep has when): where the shovel, the block, the rake and
// the wiper are on it at any moment, where he sifts, where he pours; and the salt changed by each just there and just then (./saltField), so what's seen under a tool is what the tool's done.
// He's drawn at the other end of it by game/staff/hearthRound. In the fire's frame (./hearthBox): x along the table, y up from its top, z across it.
//
// The salt's changed in steps of the same length whatever the frame rate, so the bed's the same whether it was watched, hurried or gone over in one go (a page opened again half way through).
import { keyed, type Key } from '@/game/staff/keyed'
import { GUARD, PIPE, SALT } from './hearthBox'
import { LUMPS, POUR, TIP, type HearthPart, type HearthPlan } from './hearthPrep'
import { combSalt, digSalt, levelSalt, pipeBack, pipeHole, pourSalt, RAKE_W, RING_FROM, settleSalt, siftSalt, type SaltField } from './saltField'

/** how long a stroke of it takes, as it's planned */
export const eachOf = (p: HearthPart) => (p.to - p.from - p.take - p.put) / p.strokes

// ---- where things are
/** the pail he drops what's burnt into, its middle; its top so high over the table's */
export const PAIL = { x: 1.76, z: 0.54, top: 0.226 } as const
/** where he stands at the bed, as near its middle as the third cook's bay comes */
export const AT_BED = { x: 1.565, z: -0.33 } as const
/** the block's foot and the rake's claws under their joints; the cloth's middle; how far out of the salt each is carried */
export const FOOT = { block: 0.17, rake: 0.2, wiper: 0.095 } as const
/** a claw's so deep in it */
const CLAW_IN = 0.012
/** the hard lumps the night's fat baked, thrown up as the shovel comes by; how far back from the blade's tip one lies on it */
export const LUMP_AT = [[0.5, -0.33], [0.42, 0.36]] as const
export const ON_BLADE = 0.2
/** where the old salt's sifted, and the new poured */
export const SIFT_AT = [[0.76, -0.98], [0.62, -0.6], [0.5, -0.18], [0.62, 0.22]] as const
export const POUR_AT = [0.44, -0.3] as const

// Every head's way is so many numbers: [x, z, y, one of its own, and which side of the stand behind him its pole's butt goes by: 0 before it, 1 past it, over the table]; that changes only where
// it's lifted from one place to another, or so far out over the bed that the butt's nowhere near.
/** (how near the middle of the bed it changes at: what's nearer the customers than that has its pole come before the stand) */
const PAST = -0.6
const goesBy = (z: number) => (z > PAST ? 1 : 0)

// ---- the shovel's tip: [x, z, y, rolled over, goes by]
/** the shovel's lanes across the bed (their z), out along one and back along the next */
const LANES: Readonly<Record<number, readonly number[]>> = { 1: [-0.5], 2: [-1.2, 0.05], 3: [-1.5, -0.62, 0.36], 4: [-1.6, -0.97, -0.33, 0.38] }
const NEAR = 0.5, FAR = -0.86
const unit = (x: number, z: number): [number, number] => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
const TO_PAIL = unit(PAIL.x - AT_BED.x, PAIL.z - AT_BED.z)
/** half way between the bed and the pail, a pole's end carried over to it: round before him, as far off as either */
const ROUND_HIM = [0.93, 0.44] as const
/** how far into the putting back the shovel's still swung round over the bed (s) */
export const SWUNG = 0.95
/** a lump takes him so much longer than a lane through the salt */
const LUMP_X = 1.4
const lanesOf = (p: HearthPart) => { const lumps = Math.min(LUMPS, p.strokes - 1), n = p.strokes - lumps, e = eachOf(p), lump = e * LUMP_X; return { lumps, n, lump, lane: (e * p.strokes - lumps * lump) / n, z: LANES[Math.min(4, n)] } }
/** how far he is with the `j`th lump, `u` s into the digging (under 0: not come to it yet; over 1: done with it) */
export const lumpAt = (p: HearthPart, u: number, j: number) => { const l = lanesOf(p); return (u - p.take - l.n * l.lane) / l.lump - j }
/** how much of the `j`th lump is up out of the salt (0..1): thrown up as the shovel goes by it */
export function lumpUp(p: HearthPart, u: number, j: number) {
  const l = lanesOf(p), [x, z] = LUMP_AT[j]
  let i = 0
  for (let k = 1; k < l.n; k++) if (Math.abs(l.z[k] - z) < Math.abs(l.z[i] - z)) i = k
  const by = i % 2 === 0 ? (NEAR - x) / (NEAR - FAR) : (x - FAR) / (NEAR - FAR), k = (u - p.take) / l.lane - i - (0.12 + 0.7 * by)
  return Math.min(1, Math.max(0, k / 0.14)) ** 0.5
}
function digging(p: HearthPart): Key[] {
  const { lumps, n, lane: e, lump: f, z: lanes } = lanesOf(p), k: Key[] = []
  lanes.forEach((z, i) => {
    const t = p.take + i * e, out = i % 2 === 0, a = out ? NEAR : FAR, b = out ? FAR : NEAR, roll = out ? 0 : Math.PI, y = out ? 0.135 : 0.16, by = goesBy(z), next = i + 1 < n ? goesBy(lanes[i + 1]) : 1
    // (in at one end, through it to the other, and lifted and rolled over there for the way back)
    k.push([t, [a, z, y + 0.1, roll, by]], [t + 0.1 * e, [a + (b - a) * 0.05, z, y, roll, by]], [t + 0.8 * e, [b, z, y, roll, by]])
    k.push([t + 0.9 * e, [b, i + 1 < n ? z + (lanes[i + 1] - z) * 0.4 : z, 0.3, roll + (out ? 1.2 : -1.2), (by + next) / 2]])
  })
  for (let j = 0; j < lumps; j++) {
    const t = p.take + n * e + j * f, [x, z] = LUMP_AT[j], [dx, dz] = unit(x - AT_BED.x, z - AT_BED.z), px = PAIL.x + TO_PAIL[0] * ON_BLADE, pz = PAIL.z + TO_PAIL[1] * ON_BLADE
    k.push([t + 0.16 * f, [x - dx * 0.26, z - dz * 0.26, 0.27, 0, 1]], [t + 0.29 * f, [x + dx * ON_BLADE, z + dz * ON_BLADE, 0.17, 0, 1], 1], [t + 0.38 * f, [x + dx * 0.16, z + dz * 0.16, 0.42, 0, 1]], [t + 0.52 * f, [...ROUND_HIM, 0.44, 0, 1]])
    k.push([t + 0.69 * f, [px, pz, 0.44, 0, 1], 1], [t + 0.78 * f, [px, pz, 0.42, 1.9, 1], 1])
    // (and on over the bed again)
    k.push([t + f, [...ROUND_HIM, 0.46, 0.3, 1]])
  }
  // (and round before him with it, before it's stood up)
  k.push([p.take + p.strokes * eachOf(p) + SWUNG * 0.55, [0.2, 0.02, 0.46, 0, 0.8]], [p.take + p.strokes * eachOf(p) + SWUNG, [0.28, -0.5, 0.46, 0, 0], 1])
  return k
}
/** how far into a lump's own time it's on the blade, and off it */
export const LUMP_ON = 0.3, LUMP_OFF = 0.73

// ---- the block's joint: [x, z, y, which way it's going (radians, round from x to z), goes by]
const STRIPS = [-1.69, -1.25, -0.81, -0.37, 0, 0.43]
/** the heap carried out from where it was poured to the far side of the bed, and round by the customers' side back: [x, z], and how far through the spreading */
const SPREAD = [[0.8, -0.36, 0.05], [0.3, -0.3, 0.2], [-0.62, -0.12, 0.42], [-0.86, -0.42, 0.52], [-0.7, -0.95, 0.64], [-0.2, -1.38, 0.8], [0.45, -1.62, 0.98]] as const
const ROUND_PIPE = 0.34
function pressing(p: HearthPart): Key[] {
  const e = eachOf(p), k: Key[] = [], first = Math.max(0, p.strokes - STRIPS.length), low = SALT.y + FOOT.block, up = low + 0.09
  const WAYS = [Math.PI, Math.PI, 3.4, 4.3, 5.2, 5.8, 2 * Math.PI]
  if (first) SPREAD.forEach(([x, z, at], i) => k.push([p.take + at * first * e, [x, z, i ? low + 0.012 : up, WAYS[i], 0]]))
  // (the strips next: the block's the same either way round)
  const way = first ? 2 * Math.PI : Math.PI
  STRIPS.forEach((z, i) => {
    const t = p.take + (first + i) * e, out = i % 2 === 0, a = out ? 0.8 : -0.92, b = out ? -0.92 : 0.8, by = goesBy(z)
    k.push([t + (i ? 0.02 : first ? 0.24 : 0.1) * e, [a, z, i || first ? low : up, way, by]], [t + (i || !first ? 0.14 : 0.32) * e, [a + (b - a) * 0.05, z, low, way, by]])
    // (round the pipe: it stands up out of the salt)
    if (z === 0) k.push([t + 0.36 * e, [a + (b - a) * 0.34, 0.12, low, way, by]], [t + 0.5 * e, [a + (b - a) * 0.52, ROUND_PIPE, low, way, by]], [t + 0.64 * e, [a + (b - a) * 0.7, 0.12, low, way, by]])
    k.push([t + 0.88 * e, [b, z, low, way, by]])
  })
  k.push([p.to - p.from - p.put, [0.8, 0.43, up, way, 1], 1])
  return k
}

// ---- the wiper's joint
function wiping(p: HearthPart): Key[] {
  const T = p.to - p.from - p.take - p.put, z = GUARD.v + 0.047, k: Key[] = []
  for (let i = 0; i <= 6; i++) k.push([p.take + (T * i) / 6, [0.8 - 0.3 * i, z, i % 2 ? 0.4 : 0.56, 0, 0]])
  return k
}
/** how far along the guard it's wiped it (0..1, from the bay's end) */
export const wipedTo = (x: number) => Math.min(1, Math.max(0, (SALT.u[1] - x + 0.215) / (SALT.u[1] - SALT.u[0])))

// ---- the rake's: rings from the pipe outward, round one way and then the other
/** each go of it: the ring it's on (0 the innermost), the bearings the rake's drawn between (degrees, round from x toward z) as far as he can get it, and the salt's it leaves combed, out to the
 * frame; which way his pole goes by the stand. (Before the owner's own place the second ring's more than half under the frame: that stretch of it done with the rake drawn in, two of its claws in
 * the first ring's furrows.) The middle ring's in two: down the side by him, his pole over the table, and then, the rake carried over to the far side, on round from there to meet that */
const DRAWN_IN = RING_FROM + 1.5 * RAKE_W - 3 * (RAKE_W / 5)
const GOES: readonly (readonly [ring: number, a: number, b: number, from: number, to: number, by: number, r?: number])[] = [[0, 482, 122, 482, 122, 1], [1, 60, 120, 57, 123, 1, DRAWN_IN], [1, 122, 418, 122, 418, 1], [2, 50, -15, 52, -17, 1], [2, 146, 345, 125, 343, 0], [3, 312, 228, 318, 213, 0], [4, 240, 295, 230, 304, 0]]
const ARCS = GOES.map(([ring, a, b, from, to, by, r]) =>
  ({ ring, by, r: r ?? RING_FROM + (ring + 0.5) * RAKE_W, a: (a * Math.PI) / 180, b: (b * Math.PI) / 180, from: (from * Math.PI) / 180, to: (to * Math.PI) / 180 }))
const ARC_L = ARCS.map((c) => c.r * Math.abs(c.b - c.a)), ALL_L = ARC_L.reduce((s, l) => s + l, 0)
/** lifted over from the end of one to the start of the next (s): by how far it is, no quicker than he'd carry it (the first, set down in the salt) */
const HOPS = ARCS.map((c, n) => { const w = ARCS[n - 1]; return w ? Math.max(0.42, Math.hypot(c.r * Math.cos(c.a) - w.r * Math.cos(w.b), c.r * Math.sin(c.a) - w.r * Math.sin(w.b)) / 0.82) : 0.42 })
const ALL_HOPS = HOPS.reduce((s, h) => s + h, 0)
/** up to its pace, along at it, and eased to rest */
const paced = (k: number, r = 0.18) => (k <= 0 ? 0 : k >= 1 ? 1 : k < r ? (k * k) / (2 * r * (1 - r)) : k > 1 - r ? 1 - ((1 - k) * (1 - k)) / (2 * r * (1 - r)) : (k - r / 2) / (1 - r))
/** which go of it (`n`), on which ring, from which bearing it's combed it to which, how far by now (`at`), and where the rake is (`head`); `lift`: 1 out of the salt, gone over to the next */
export type Combing = { n: number; ring: number; from: number; to: number; at: number; head: number; lift: number }
const RAKED: Combing = { n: 0, ring: 0, from: 0, to: 0, at: 0, head: 0, lift: 1 }
export function combing(p: HearthPart, u: number, out: Combing = RAKED): Combing {
  const T = p.to - p.from - p.take - p.put, by = (T - ALL_HOPS) / ALL_L
  let t = Math.min(T, Math.max(0, u - p.take)), n = 0
  while (n < ARCS.length - 1 && t >= HOPS[n] + ARC_L[n] * by) { t -= HOPS[n] + ARC_L[n] * by; n++ }
  const c = ARCS[n], k = paced((t - HOPS[n]) / (ARC_L[n] * by))
  out.n = n; out.ring = c.ring; out.from = c.from; out.to = c.to; out.at = c.from + (c.to - c.from) * k; out.head = c.a + (c.b - c.a) * k
  out.lift = t < HOPS[n] ? 1 - t / HOPS[n] : 0
  return out
}
const inside = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** [x, z, y, which way out from the middle it lies (radians), goes by] */
function rakeAt(p: HearthPart, u: number, out: number[]) {
  const c = combing(p, u), arc = ARCS[c.n], place = (r: number, a: number): [number, number] => [inside(r * Math.cos(a), SALT.u[0] + 0.05, SALT.u[1] - 0.05), inside(r * Math.sin(a), SALT.v[0] + 0.05, SALT.v[1] - 0.05)]
  let [x, z] = place(arc.r, c.head), a = c.head, y = SALT.y + FOOT.rake - CLAW_IN, by: number = arc.by
  // (its outer claws over the frame: up on it)
  const ex = x + Math.cos(a) * RAKE_W * 0.5, ez = z + Math.sin(a) * RAKE_W * 0.5
  const past = Math.max(ex - SALT.u[1], SALT.u[0] - ex, ez - SALT.v[1], SALT.v[0] - ez, 0)
  y += 0.045 * Math.min(1, past / 0.05)
  if (c.lift > 0) {
    if (c.n > 0) {
      const was = ARCS[c.n - 1], [wx, wz] = place(was.r, was.b), k = 1 - c.lift, s = k * k * (3 - 2 * k), turn = Math.atan2(Math.sin(a - was.b), Math.cos(a - was.b))
      x = wx + (x - wx) * s; z = wz + (z - wz) * s; a = was.b + turn * s; by = was.by + (by - was.by) * Math.min(1, Math.max(0, (s - 0.45) / 0.4))
    }
    const up = 4 * c.lift * (1 - c.lift)
    y += 0.12 * (c.n > 0 ? up : c.lift)
  }
  out[0] = x; out[1] = z; out[2] = y; out[3] = a; out[4] = by
  return out
}

/** where the head of what's on the pole is, `u` s into the step (the shovel's: its tip) */
const TRACKS = new WeakMap<HearthPart, Key[]>()
export function headAt(p: HearthPart, u: number, out: number[]): number[] {
  if (p.id === 'comb') return rakeAt(p, u, out)
  let k = TRACKS.get(p)
  if (!k) TRACKS.set(p, (k = p.id === 'dig' ? digging(p) : p.id === 'press' ? pressing(p) : wiping(p)))
  return keyed(k, u, out)
}

// ---- the pipe out of it, and back in
/** how far into the step the irons have it (s, their own `take`'s), it's drawn clear up out of the salt; how far into the putting back it's stood in it again */
export const PIPE_UP = [1.9, 2.6] as const, PIPE_IN = [2.35, 3] as const
/** how high it's drawn before it's swung away (its foot clear of the frame) */
export const PIPE_LIFT = 0.385

// ---- the sieve and the sack
/** into a stroke of the sifting: it's dug into the salt and up, and shaken, by when */
export const SCOOPED = [0.12, 0.3] as const, SHAKEN = [0.36, 0.9] as const
/** where its middle is as it's shaken: to and fro and round */
export const shakeAt = (k: number): [number, number] => { const a = 2 * Math.PI * 4.5 * k, r = 0.045 * Math.sin(Math.PI * k) ** 0.5; return [r * Math.cos(a), 0.6 * r * Math.sin(a)] }

// ---- the salt, a moment's worth at a time
const STEP = 0.08
const A = [0, 0, 0, 0], B = [0, 0, 0, 0], CA: Combing = { ...RAKED }, CB: Combing = { ...RAKED }
function moment(plan: HearthPlan, f: SaltField, t0: number, t1: number) {
  const i = plan.parts.findIndex((p) => t1 <= p.to + 1e-9)
  if (i < 0) return
  const p = plan.parts[i], a = Math.max(0, t0 - p.from), b = t1 - p.from, e = eachOf(p), w = b - p.take, n = Math.floor(w / e), k = w / e - n, back = b - (p.to - p.from - p.put)
  const at = (from: number, to: number) => b >= from && a < to
  switch (p.id) {
    case 'dig': {
      if (w <= 0 || back > 0) return
      headAt(p, a, A); headAt(p, b, B)
      if (Math.min(A[2], B[2]) < SALT.y + 0.01) digSalt(f, A[0], A[1], B[0], B[1], lumpAt(p, b, 0) >= 0 ? 0.24 : 0.42)
      return
    }
    case 'tube': {
      const own = p.take - PIPE_OWN
      if (at(own + PIPE_UP[0] + 0.1, own + PIPE_UP[1])) pipeHole(f, 0.45)
      const in_ = p.to - p.from - p.put + PIPE_IN[1] - 0.12
      if (at(in_, in_ + STEP)) pipeBack(f)
      return
    }
    case 'sieve': {
      if (w <= 0 || back > 0) return
      const [x, z] = SIFT_AT[n % SIFT_AT.length]
      if (k > SCOOPED[0] && k < SCOOPED[1]) digSalt(f, x + 0.12, z, x - 0.05, z, 0.27)
      if (k > SHAKEN[0] && k < SHAKEN[1]) { const [dx, dz] = shakeAt((k - SHAKEN[0]) / (SHAKEN[1] - SHAKEN[0])); siftSalt(f, x + dx, z + dz, (0.075 * STEP) / (e * (SHAKEN[1] - SHAKEN[0])), 0.4) }
      return
    }
    case 'pour': {
      if (k <= TIP[0] || k >= TIP[1] || w <= 0 || back > 0) return
      const h = (k - TIP[0]) / (TIP[1] - TIP[0]), j = 0.03 * Math.sin(h * 17)
      pourSalt(f, POUR_AT[0] + j, POUR_AT[1] + 0.7 * j, (0.24 * STEP) / (POUR.each * (TIP[1] - TIP[0])), plan.bags > 1 ? 0.6 : 0.52, plan.bags > 1 ? 0.3 : 0.25)
      return
    }
    case 'press': {
      if (w <= 0) return
      const first = Math.max(0, p.strokes - STRIPS.length), all = p.strokes * e
      if (back <= 0) {
        headAt(p, a, A); headAt(p, b, B)
        if (Math.min(A[2], B[2]) < SALT.y + FOOT.block + 0.03) levelSalt(f, A[0], A[1], B[0], B[1], 0.235, n < first ? 0 : 1)
        // (what's been pushed out to the edges runs on into the corners)
        if (first && at(p.take + first * e - 0.4, p.take + first * e)) settleSalt(f, 0.24, 0, plan.bags ? 1 : 0.35)
      }
      if (at(p.take + all - 0.5, p.take + all)) settleSalt(f, 0.4, 1, plan.bags ? 1 : 0.35)
      if (back > 0 && back <= STEP) settleSalt(f, 1, 1, 0)
      return
    }
    case 'comb': {
      if (w <= 0) return
      combing(p, a, CA); combing(p, b, CB)
      if (CB.lift <= 0) combSalt(f, CB.ring, Math.min(CB.at, CA.n === CB.n ? CA.at : CB.from), Math.max(CB.at, CA.n === CB.n ? CA.at : CB.from))
      // (one go done between one moment and the next)
      if (CA.n < CB.n) combSalt(f, CA.ring, Math.min(CA.at, CA.to), Math.max(CA.at, CA.to))
      return
    }
  }
}
/** the irons' own time in that step's fetching, before his walk to it's counted */
const PIPE_OWN = 4.15
/** the bed worked from `from` to `to` (s into the plan); in whole moments: how far it's got to */
export function workBed(plan: HearthPlan, f: SaltField, from: number, to: number): number {
  let i = Math.round(from / STEP)
  for (; (i + 1) * STEP <= to + 1e-9; i++) moment(plan, f, i * STEP, (i + 1) * STEP)
  return i * STEP
}
/** (the pipe's place, for what goes round it) */
export const PIPE_R = PIPE.r
