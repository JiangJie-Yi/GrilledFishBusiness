// How the teeth of the owner's tongs go from one thing to the next at his fire (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」):
// out to a skewer, over what's before him and in onto it; round him with it to where it goes, up out of the salt first, over the seasonings' rack and
// whatever stands in the way, a moment over its place and down into it; up off it again; and how the skewer lies in them meanwhile. Where they start
// and where they end is the work's (shops/grill/Roasting); before, they were put at the end of it in the first frame, and the whole skewer went a
// metre and more with them. Pure numbers, in the fire's frame (its middle at 0, its lengths the world's, the cook table's top at y 0); each answers
// into `out`.
import { CARRY_S } from './fireActs'

export type P3 = { x: number; y: number; z: number }

const clamp = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }

/**
 * How high and how far out he has one on the way: `low`, the teeth's height at the least (what's on the table's under it); `out`, so far up out of the
 * salt before it's tipped over; `near`, no nearer to him than this as he turns with it (his head's 0.45 out from his middle, a skewer's top 0.58 on
 * from the teeth); `hover`, held so far over its place a moment, then pushed down into it; `clear`, so far over what stands in the way; `most`, as high
 * as he goes with it (the hood's mouth is 1.38 over the table, over the middle of the fire)
 */
export const WAY = { low: 0.34, out: 0.3, near: 1.12, hover: 0.07, clear: 0.03, most: 1.28 }
/** off gathering, on at one pace, slowing in: `k` (0..1) of the time, so much of it (`a`) to gather and as much to slow. No quicker at its quickest than
 * it has to be (by `soft`, half as quick again as on the whole) */
export function glide(k: number, a: number) {
  const x = clamp(k), v = 1 / (1 - a)
  return x < a ? (v * x * x) / (2 * a) : x > 1 - a ? 1 - (v * (1 - x) * (1 - x)) / (2 * a) : v * (x - a / 2)
}
/** (s) the carrying over and the setting down: one way, from out of the one place to down in the other */
export const SWEEP_S = CARRY_S.carry + CARRY_S.place
/** the last of that time: over its place a moment and down into it (the way's own HOVER on) */
const DOWN_IN = 0.13, HOVER = 0.9
/** in how many steps the way over is measured (evenOut); as much of the time as this share of it for what hardly moves on it */
const EVEN = 40, LEAST = 0.12
/** how far along that way (0..1), `t` s into either step of it (past the end of the first: on into the second): at one pace over the length of it as it
 * is (evenOut), whether he's lifting it, turning with it or tipping it over. (By the way's own measure, the lift, the turn and the tip at their quickest
 * at once: at double speed most of a metre in a frame) */
export function sweepK(phase: 'carry' | 'place', t: number, w: Sweep) {
  const u = clamp(((phase === 'place' ? CARRY_S.carry : 0) + t) / SWEEP_S)
  if (u >= 1 - DOWN_IN) return HOVER + ((1 - HOVER) * (u - 1 + DOWN_IN)) / DOWN_IN
  const s = glide(u / (1 - DOWN_IN), 0.22)
  let i = 0
  while (i < EVEN - 1 && w.even[i + 1] < s) i++
  const a = w.even[i], b = w.even[i + 1]
  return (HOVER * (i + (b > a ? clamp((s - a) / (b - a)) : 0))) / EVEN
}
/** the way of `w` measured, up to over its place: how much of it's behind by each step along it (0..1), how far their teeth go and how far what's in them is
 * tipped over (so much of a metre a radian) counted together; or its top (`up` on past them: a saury's most of a metre) flung further than that, so much
 * of how far that goes */
const TIPPED = 0.45, FLUNG = 0.65
function evenOut(w: Sweep, up: number) {
  let long = 0
  carryWay(0, w, AT); lineWay(0, w, LINE)
  let x = AT.x, y = AT.y, z = AT.z, lx = LINE.x, ly = LINE.y, lz = LINE.z
  w.even[0] = 0
  for (let i = 1; i <= EVEN; i++) {
    const k = (HOVER * i) / EVEN
    carryWay(k, w, AT); lineWay(k, w, LINE)
    const dx = AT.x - x, dy = AT.y - y, dz = AT.z - z, ex = LINE.x - lx, ey = LINE.y - ly, ez = LINE.z - lz
    long += Math.max(Math.hypot(dx, dy, dz, TIPPED * ex, TIPPED * ey, TIPPED * ez), FLUNG * Math.hypot(dx + ex * up, dy + ey * up, dz + ez * up))
    w.even[i] = long
    x = AT.x; y = AT.y; z = AT.z; lx = LINE.x; ly = LINE.y; lz = LINE.z
  }
  for (let i = 1; i <= EVEN; i++) w.even[i] = (w.even[i] / (long || 1) + (LEAST * i) / EVEN) / (1 + LEAST)
}
/** the same way in so much of that time: a short one sooner done, one up over the others and round behind him longer about it */
export function paceOver(w: Sweep) {
  let long = 0
  copy(LINE, w.from)
  for (let i = 1; i <= 24; i++) { carryWay(i / 24, w, AT); long += Math.hypot(AT.x - LINE.x, AT.y - LINE.y, AT.z - LINE.z); copy(LINE, AT) }
  return Math.min(1.3, Math.max(0.86, 0.42 + 0.2 * long)) / SWEEP_S
}

/** something in the way: where it stands, how far out from there it goes, how high its top is */
export type Standing = { x: number; z: number; r: number; top: number }

/** from one bearing to another the short way (radians) */
export function roundTo(a: number, b: number) {
  const d = (b - a) % (2 * Math.PI)
  return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d
}
/** (radians) the bearing of `v` from `him`, and how far round him it is from the one to the other, the short way: more to his left (his own +x) */
const bearing = (him: P3, v: P3) => Math.atan2(v.x - him.x, v.z - him.z)
export const turnTo = (him: P3, from: P3, to: P3) => roundTo(bearing(him, from), bearing(him, to))

/** how far round to a side he comes with his tongs at what lies along `line` at `at` (radians: more to his left): across it, never along over what's on it
 * nearer him than ACROSS; nothing for what stands. In line with him: from his left, the hand that has them */
const ACROSS = 1.05
export function sideways(him: P3, at: P3, line: P3) {
  const lies = soft((Math.hypot(line.x, line.z) - 0.5) / 0.4)
  if (lies <= 0) return 0
  let off = roundTo(bearing(him, at), Math.atan2(line.x, line.z))
  if (off > Math.PI / 2) off -= Math.PI
  else if (off < -Math.PI / 2) off += Math.PI
  return Math.abs(off) >= ACROSS ? 0 : (off < -0.2 ? off + ACROSS : off - ACROSS) * lies
}

/** the seasonings' rack before him: so far either way of its middle along the table and across it, its pots so high over the table's top */
export const RACK = { l: 0.81, w: 0.1, top: 0.49 }
/** how high over the table's top his hand's to stay, the teeth of his tongs `a` along the table and `l` across it from the rack's middle, his hand `back` of
 * them from there (across it, toward him: he stands behind it): over the pots on it, if that's where it comes, by a hand's breadth */
export function handOver(a: number, l: number, back: number) {
  const over = soft((RACK.w + 0.18 - Math.abs(l + back)) / 0.1) * soft((RACK.l + 0.18 - Math.abs(a)) / 0.1)
  return over * (RACK.top + 0.1)
}

/** his right shoulder, so far out to his side (the world's), as he stands at `him` turned to `v`: his arm goes out to it from there, not from his middle */
const SHOULDER = 0.336
export function shoulderTo(him: P3, v: P3, out: P3): P3 {
  const x = v.x - him.x, z = v.z - him.z, l = Math.hypot(x, z) || 1
  out.x = him.x + (z / l) * SHOULDER; out.y = him.y; out.z = him.z - (x / l) * SHOULDER
  return out
}

/** his head and his round body (his own measure): the middle of each ball of them, so high, and how far off it the middle of his hand stays */
const HIM: readonly (readonly [number, number])[] = [[0.8, 0.385], [0.46, 0.345], [0.3, 0.345], [0.14, 0.345]]
/** how much sooner round by his right than over or under, the deeper in him it'd be: it's his right hand */
const ROUND = 1.5
/**
 * His hand kept out of himself, as he has his tongs out to something near him: `hand` where he'd have it, their teeth at `teeth` (both his own frame's),
 * moved to where it's clear of his head and his body, as far from the teeth as it was: round himself with it, never through. (What's nearly in reach of his
 * elbow has their grip back in his own face: 12 cm into it)
 */
export function clearOfHim(hand: P3, teeth: P3): P3 {
  for (let n = 0; n < 2; n++) for (const [y, r] of HIM) {
    // (`D` from the teeth to the middle of it, `G` to the hand: turned away from D in the plane of the two till it's the ball's round off it)
    const dx = -teeth.x, dy = y - teeth.y, dz = -teeth.z, d = Math.hypot(dx, dy, dz) || 1e-9
    const gx = hand.x - teeth.x, gy = hand.y - teeth.y, gz = hand.z - teeth.z, l = Math.hypot(gx, gy, gz) || 1e-9
    const c = Math.min(1, (gx * dx + gy * dy + gz * dz) / (d * l)), most = Math.min(1, Math.max(-1, (l * l + d * d - r * r) / (2 * l * d)))
    if (c <= most) continue
    const s = Math.sqrt(1 - most * most), deep = (1 - Math.acos(c) / Math.acos(most)) * s * ROUND
    let ox = gx / l - (c * dx) / d + deep * (1 - (dx * dx) / (d * d)), oy = gy / l - (c * dy) / d - (deep * dx * dy) / (d * d), oz = gz / l - (c * dz) / d - (deep * dx * dz) / (d * d)
    const o = Math.hypot(ox, oy, oz) || 1
    ox /= o; oy /= o; oz /= o
    hand.x = teeth.x + l * ((most * dx) / d + s * ox); hand.y = teeth.y + l * ((most * dy) / d + s * oy); hand.z = teeth.z + l * ((most * dz) / d + s * oz)
  }
  return hand
}

/** (s) how long he takes out to something: nothing's reached for in an instant, nor what's far, or round behind him, as quickly as what's near */
export function reachS(him: P3, from: P3, to: P3) {
  const r0 = Math.hypot(from.x - him.x, from.z - him.z), r1 = Math.hypot(to.x - him.x, to.z - him.z)
  return Math.min(0.66, Math.max(0.28, 0.2 + 0.18 * Math.hypot(r1 - r0, (turnTo(him, from, to) * (r0 + r1)) / 2, to.y - from.y)))
}
/** how far along the flat his tongs are on the way out, and how much of the height over the straight way: up over what's before him first, then in at
 * it on the level, not down on it from above through what's on it */
const outAt = (k: number) => glide(k / 0.94, 0.28)
const outUp = (k: number) => soft(k / 0.32) * (1 - soft((k - 0.36) / 0.38))
/** out to something at `to`, round `him` (never across him: his hand's a good way nearer him than their teeth), `k` (0..1) of the reach; `up`: so far
 * over the straight way at the most (reachUp). Gone over from the end of it to the beginning, the way back from it: off it on the level first, then
 * up and home */
export function reachWay(k: number, him: P3, from: P3, to: P3, up: number, out: P3): P3 {
  const w = outAt(k), a = bearing(him, from) + turnTo(him, from, to) * w
  const r0 = Math.hypot(from.x - him.x, from.z - him.z), r = r0 + (Math.hypot(to.x - him.x, to.z - him.z) - r0) * w
  out.x = him.x + Math.sin(a) * r
  out.y = from.y + (to.y - from.y) * w + up * outUp(k)
  out.z = him.z + Math.cos(a) * r
  return out
}
const AT = { x: 0, y: 0, z: 0 }, LINE = { x: 0, y: 0, z: 0 }
/** how far over the straight way they're to go for what's in it (nothing: a little, as a hand goes) */
export function reachUp(him: P3, from: P3, to: P3, others: readonly Standing[]) {
  let up = 0.06
  for (let k = 0.1; k < 0.7; k += 0.04) {
    const h = outUp(k)
    if (h <= 0.5) continue
    reachWay(k, him, from, to, 0, AT)
    for (const o of others) if (Math.hypot(AT.x - o.x, AT.z - o.z) < o.r + WAY.clear) up = Math.max(up, (o.top + WAY.clear - AT.y) / h)
  }
  return Math.min(up, 0.45)
}
/** what's left, `k` (0..1) of the way, of how fast they were going as they set off on it (`v` a second, the way `s` s long): on from there, not stopped
 * dead first */
export const coast = (v: number, s: number, k: number) => (k >= 1 ? 0 : v * s * k * (1 - k) * (1 - k))

/** a way over with one: round whom, from where to where, its line (its point to its top, a unit vector) as it is and as it's to be; the bearings he goes
 * round by, and which side of him its top is as he has it level (1 his left, his own +x; -1 his right); how high it's to go; and when on the way: lifted
 * by, begun to be let down from, him round from and to, it in toward him and out again from and to, it level from and by, set as it's to be from and by;
 * `wide`: so far round to one side of its place on the way out to it (radians), about the hood; `even`: how much of its length is behind by each step
 * along it (evenOut) */
export type Sweep = {
  him: P3; from: P3; to: P3; a: P3; b: P3; a0: number; a1: number; side: number; top: number; wide: number
  up: number; down: number; go: number; there: number; pull: number; put: number; tip: number; level: number; set: number; done: number
  even: Float64Array
}
const p3 = (): P3 => ({ x: 0, y: 0, z: 0 })
export const newSweep = (): Sweep => ({ him: p3(), from: p3(), to: p3(), a: p3(), b: p3(), a0: 0, a1: 0, side: 1, top: 0, wide: 0,
  up: 0, down: 0, go: 0, there: 0, pull: 0, put: 0, tip: 0, level: 0, set: 0, done: 0, even: new Float64Array(EVEN + 1) })
const copy = (o: P3, v: P3) => { o.x = v.x; o.y = v.y; o.z = v.z }
const standsUp = (line: P3) => Math.hypot(line.x, line.z) < 0.7
/** the middle of the fire, the hood over it; as near in line with it from him as BEHIND (radians), what's beyond it is right behind it; gone out by it no
 * nearer than BESIDE */
const MIDDLE: P3 = { x: 0, y: 0, z: 0 }, BEHIND = 0.12, BESIDE = 0.24
/** `w` for the way from `from` to `to` round `him`: straight up out of the fire first and straight down into it, among the others there; easily off a
 * board, a tray, onto a plate */
export function setSweep(w: Sweep, him: P3, from: P3, to: P3, a: P3, b: P3): Sweep {
  copy(w.him, him); copy(w.from, from); copy(w.to, to); copy(w.a, a); copy(w.b, b)
  w.a0 = bearing(him, from)
  w.a1 = w.a0 + turnTo(him, from, to)
  const out = standsUp(a), into = standsUp(b)
  // (its top to the side it's to lie on; put on the fire, away from the middle of it, where the hood hangs)
  const off = roundTo(into ? w.a1 : w.a0, bearing(him, MIDDLE))
  const across = into ? 0 : b.x * Math.cos(w.a1) - b.z * Math.sin(w.a1)
  w.side = Math.abs(across) > 0.3 ? Math.sign(across) : off >= 0 ? -1 : 1
  w.up = 0.34; w.down = into ? 0.58 : 0.56
  w.go = w.pull = out ? 0.2 : 0.06; w.there = w.put = into ? 0.64 : 0.8
  // (taken off it from beside the hood, to lie on the hood's side of him: drawn in toward him and kept standing till it's out before the fire, and only
  // then round; from right behind it: round first, then in)
  const past = out && !into && off * w.side > 0, behind = past && Math.abs(off) < BEHIND, late = past && !behind ? 0.2 : 0
  if (late) { w.pull = 0.16; w.put = 0.66; w.go = 0.36; w.there = 0.86 } else if (behind) { w.pull = 0.34; w.put = 0.86; w.there = 0.72 }
  // (to beyond the hood: out by the side of it, his hand and all, and in behind it; to past it from where he's turning, only once he's past)
  const beyond = into && Math.hypot(to.x - him.x, to.z - him.z) > Math.hypot(him.x, him.z)
  w.wide = beyond && Math.abs(off) < BESIDE ? (off >= 0 ? off - BESIDE : off + BESIDE) : 0
  if (beyond) { w.put = 0.78; if (off * (w.a1 - w.a0) < 0) { w.go = 0.04; w.there = 0.6; w.pull = 0.26; w.put = 0.82 } }
  w.tip = (out ? 0.14 : 0.04) + late; w.level = (out ? 0.4 : 0.36) + late
  w.set = into ? 0.46 : 0.56; w.done = into ? 0.82 : 0.88
  w.top = Math.max(WAY.low, from.y + (out ? WAY.out : 0.12), to.y + WAY.hover + 0.02)
  return w
}
/** which way round he goes with it: 1 to his left (his own +x), -1 to his right */
export const sideOf = (w: Sweep) => (w.a1 >= w.a0 ? 1 : -1)
const outOf = (k: number, w: Sweep) => soft((k - w.pull) / (w.put - w.pull))
function roundAt(k: number, w: Sweep) {
  const a = w.a0 + (w.a1 - w.a0) * soft((k - w.go) / (w.there - w.go))
  if (!w.wide) return a
  const g = outOf(k, w)
  return a + w.wide * soft(g / 0.5) * (1 - soft((g - 0.86) / 0.14))
}

/** how much of the way up it's come, `k` (0..1) of the way, and how much of the way down to over its place */
const lifted = (k: number, w: Sweep) => soft(k / w.up)
const lowered = (k: number, w: Sweep) => soft((k - w.down) / (0.9 - w.down))
/** round him with it, `k` (0..1) of the way (sweepK): up out of where it was, in toward him as he turns, out again over its place, held there a
 * moment and down */
export function carryWay(k: number, w: Sweep, out: P3): P3 {
  const { him, from, to } = w, a = roundAt(k, w), g = outOf(k, w)
  const r0 = Math.hypot(from.x - him.x, from.z - him.z), r1 = Math.hypot(to.x - him.x, to.z - him.z)
  const mid = 0.8 * Math.hypot((from.x + to.x) / 2 - him.x, (from.z + to.z) / 2 - him.z)
  // (on out or in as he goes round, as far in toward him half way as that is)
  const r = r0 + (r1 - r0) * g - Math.max(0, (r0 + r1) / 2 - Math.max(WAY.near, mid)) * 4 * g * (1 - g)
  out.x = him.x + Math.sin(a) * r
  out.z = him.z + Math.cos(a) * r
  out.y = from.y + (w.top - from.y) * lifted(k, w) + (to.y + WAY.hover - w.top) * lowered(k, w) - WAY.hover * soft((k - 0.9) / 0.085)
  return out
}

/** `v` (a unit vector) over to `to` by `k` (0..1), the short way round between the two */
function over(v: P3, to: P3, k: number) {
  const c = Math.min(1, Math.max(-1, v.x * to.x + v.y * to.y + v.z * to.z)), a = Math.acos(c), s = Math.sin(a)
  const p = s < 1e-4 ? 1 - k : Math.sin((1 - k) * a) / s, q = s < 1e-4 ? k : Math.sin(k * a) / s
  v.x = v.x * p + to.x * q; v.y = v.y * p + to.y * q; v.z = v.z * p + to.z * q
  const l = Math.hypot(v.x, v.y, v.z) || 1
  v.x /= l; v.y /= l; v.z /= l
}
/** its top as he carries it, so much over level (radians) */
const RISE = 0.05
const HELD = p3()
/** the line of a skewer in his tongs, `k` (0..1) of the way: from as it was, held level across before him (its top to one side of him, its point to the
 * other: turned over in his fingers from standing, neither end at his hand nor his face), to as it's to be */
export function lineWay(k: number, w: Sweep, out: P3): P3 {
  const a = roundAt(k, w)
  HELD.x = Math.cos(a) * w.side * Math.cos(RISE); HELD.y = Math.sin(RISE); HELD.z = -Math.sin(a) * w.side * Math.cos(RISE)
  copy(out, w.a)
  over(out, HELD, soft((k - w.tip) / (w.level - w.tip)))
  over(out, w.b, soft((k - w.set) / (w.done - w.set)))
  return out
}
/** how much of the turn round its own rod there is between the two it's come */
export const rolled = (k: number) => soft((k - 0.06) / 0.6)

/** `w` as high as it's to go for what's on it (`up` on past the teeth, `wide` out from its rod) to go over what stands in the way, not through it; no
 * higher than he can hold it under the hood */
export function overAll(w: Sweep, others: readonly Standing[], up: number, wide: number) {
  const y0 = w.from.y, y1 = w.to.y + WAY.hover
  for (let k = 0.12; k < 0.9; k += 0.026) {
    const u = lifted(k, w), d = lowered(k, w), high = u - d
    if (high < 0.3) continue
    carryWay(k, w, AT); lineWay(k, w, LINE)
    for (let n = 0; n <= 6; n++) {
      const s = (up * n) / 6, x = AT.x + LINE.x * s, z = AT.z + LINE.z * s
      for (const o of others) if (Math.hypot(x - o.x, z - o.z) < o.r + wide) w.top = Math.max(w.top, (o.top + wide + WAY.clear - LINE.y * s - y0 * (1 - u) - y1 * d) / high)
    }
  }
  w.top = Math.min(w.top, Math.max(WAY.most, y0 + 0.1, y1))
  evenOut(w, up)
  return w.top
}
