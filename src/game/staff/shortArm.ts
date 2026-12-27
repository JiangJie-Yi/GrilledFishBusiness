import { springTo, type Sprung } from './bodyFollow'

// (item 2012, the owner's 「人物手會伸長的BUG要修掉，手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」, said a second time) Everybody's
// arms are short, and stay so whatever they're after: a hand goes no further from its shoulder than an arm goes, and what's further off than that is had with the
// body: leant over to it, up on their toes and drawn out tall, and jumped for if it's higher still; bent and squat for what's low. Everything that moved a hand had
// put it at the thing itself, however far that was from the shoulder, and drawn the sleeve out after it, up to 7.6 times its length.
// Pure: from where the two shoulders and the two wrists are, in the frame they stand in (their feet at 0, +z before them, a grown-up 1.07 tall).

/** shoulder to wrist (the figures' measure): as an arm hangs; as far as it goes to a side, up and down; and out before them, where the round of their chest is 0.22 of it; how
 * much over that isn't seen (a hand on its way) */
export const SHORT_ARM = { hang: 0.19, most: 0.3, ahead: 0.4, slack: 0.012 } as const
/** how many times its own length a sleeve's drawn out to its hand at the most: to the wrist of a hand as far out before them as an arm goes, and no further whatever it's at */
export const SLEEVE_MOST = 3.2
const FLAT = SHORT_ARM.most / SHORT_ARM.ahead

/** how the body's had after a hand: leant (`lx` to its left, `lz` forward: radians), drawn out (`tall`, of its height), up (`up`: on its toes, or off the floor; `held` of it with its belly on a counter: it
 * stays up there, no jump), turned (`turn`: that hand's shoulder put forward, radians) */
export type BodyReach = { lx: number; lz: number; tall: number; up: number; held: number; turn: number }
export const newReach = (): BodyReach => ({ lx: 0, lz: 0, tall: 0, up: 0, held: 0, turn: 0 })
export const REACH_KEYS = ['lx', 'lz', 'tall', 'up', 'turn'] as const

/** how far each of its ways may go, by what they're at. `top`: how high what's before them comes (a counter's top: what's of them under it can't go forward, so they bend over
 * it); `lean` (radians), `tall` drawn out and `squat` pressed down, `toes`, and a `hop` off the floor for what none of that reaches (0: they don't); and
 * `turn`, how far round for one hand's thing before them (their shoulder put forward to it) */
export type Room = { top: number; lean: number; tall: number; squat: number; toes: number; hop: number; turn: number }
/** stood, after something: all of it */
export const REACHING: Room = { top: 0, lean: 0.75, tall: 0.3, squat: 0.2, toes: 0.07, hop: 0.6, turn: 0.7 }
/** at work with both hands (a board, a sink, a broom, a tray before them): not off the floor; and in the air already (game/guests/fridgeHop) */
export const WORKING: Room = { ...REACHING, hop: 0 }, HOPPING: Room = { ...REACHING, toes: 0, hop: 0 }
/** in at an open fridge: sideways, that arm's shoulder first, and drawn out long: their head's wider than its opening (a child's isn't: they lean in); in the air already if they jump
 * (game/guests/fridgeHop) */
export const FETCHING: Room = { ...REACHING, lean: 0.08, tall: 0.42, hop: 0, turn: 0.95 }, CHILD_FETCHING: Room = { ...FETCHING, lean: 0.4 }
/** sat: from the waist up, off their seat a little; and the pose's own (a stretch, a wave, a cheer: nothing they're after): their arms are as long as they are */
export const SAT: Room = { top: 0, lean: 0.6, tall: 0.28, squat: 0.1, toes: 0.05, hop: 0, turn: 0.6 }
export const POSED: Room = { top: 0, lean: 0.06, tall: 0.05, squat: 0, toes: 0, hop: 0, turn: 0 }
/** bent right over a counter it's nearer its edge they go over, this far before their middle (at `whole` of a lean and more: a little one's from the waist) */
const EDGE = { at: 0.1, whole: 0.5, high: [0.45, 0.51] } as const
/** and further over, their belly on it and their feet in the air, for what's on the far side of it (radians; no higher than `up` for it) */
const OVER = { most: 1.05, up: 0.3 } as const
/** how late the body is after its hands (s of the shop's) */
export const REACH_LATE = 0.075

type P3 = { x: number; y: number; z: number }
const R = { x: 0, y: 0, z: 0 }, F = { x: 0, y: 0, z: 0 }, G = { x: 0, y: 0, z: 0 }
/** the body's own frame in the frame it stands in, as nothing's done to it (a three matrix's elements: columns) */
export type Placed = ArrayLike<number>
export const UPRIGHT: Placed = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
/** how far before their middle they bend (the figures' measure): over a counter `top` high, `a` leant */
export const edgeOf = (top: number, a: number) => EDGE.at * Math.min(1, a / EDGE.whole) * Math.max(0, Math.min(1, (top - EDGE.high[0]) / (EDGE.high[1] - EDGE.high[0])))
/** (x, y, z) turned as they lean: about the axis across the way they do, k = (lz, 0, -lx) / a */
function leant(q: BodyReach, a: number, x: number, y: number, z: number, out: P3) {
  const kx = q.lz / a, kz = -q.lx / a, c = Math.cos(a), s = Math.sin(a), d = (kx * x + kz * z) * (1 - c)
  out.x = x * c - kz * y * s + kx * d
  out.y = y * c + (kz * x - kx * z) * s
  out.z = z * c + kx * y * s + kz * d
}
/** where a point of the body is (in the frame it stands in) with it at `q`: drawn out from its foot, as it's posed (`b`), turned about `top` up it, stepped and up; `unit` the
 * figure's measure there */
export function movedBy(q: BodyReach, top: number, b: Placed, unit: number, px: number, py: number, pz: number, out: P3): P3 {
  const thin = 1 - 0.4 * q.tall
  const co = Math.cos(q.turn), si = Math.sin(q.turn), x = (px * co + pz * si) * thin
  pz = (pz * co - px * si) * thin; px = x; py *= 1 + q.tall
  const a = Math.hypot(q.lx, q.lz), e = a > 1e-6 ? (edgeOf(top, a) * unit) / a : 0, ex = q.lx * e, ez = q.lz * e
  out.x = b[0] * px + b[4] * py + b[8] * pz + b[12] - ex
  out.y = b[1] * px + b[5] * py + b[9] * pz + b[13] - top * unit
  out.z = b[2] * px + b[6] * py + b[10] * pz + b[14] - ez
  if (a > 1e-6) leant(q, a, out.x, out.y, out.z, out)
  out.x += ex; out.y += (top + q.up) * unit; out.z += ez
  return out
}
/** the way their chest faces with them at `q` (length 1) */
export function facing(q: BodyReach, b: Placed, out: P3): P3 {
  const n = Math.hypot(b[8], b[9], b[10]) || 1, a = Math.hypot(q.lx, q.lz), co = Math.cos(q.turn) / n, si = Math.sin(q.turn) / n
  out.x = b[8] * co + b[0] * si; out.y = b[9] * co + b[1] * si; out.z = b[10] * co + b[2] * si
  if (a > 1e-6) leant(q, a, out.x, out.y, out.z, out)
  return out
}
/** how far a hand is off its shoulder, as an arm goes (`dx`.. from the one to the other): before them it goes further than to a side, the way their chest faces (`f`) or, leant
 * over, the way they would stood up (`g`), whichever it's nearer to */
export function armsLength(f: P3, dx: number, dy: number, dz: number, g: P3 = f) {
  const n = Math.max(dx * f.x + dy * f.y + dz * f.z, dx * g.x + dy * g.y + dz * g.z)
  return Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - n * n + (n > 0 ? n * n * FLAT * FLAT : n * n)))
}

/** how high what they lean over comes, by the lowest of the hands out past an arm (its wrist's height, their measure): a thing's on something, just under the hand; one on the
 * floor, or over their head (on a wall, a hook), isn't */
export const topUnder = (y: number) => (y < 0.25 ? 0 : y < 0.4 ? (y - 0.25) / 0.15 * 0.31 : y < 0.75 ? y - 0.09 : Math.max(0.45, 0.66 - (y - 0.75)))

/** how far past an arm the furthest of the hands they're after is with them at `q` (their measure) */
function past(s: readonly P3[], w: readonly (P3 | null)[], b: Placed, unit: number, top: number, q: BodyReach) {
  let over = -1
  facing(q, b, F); UP.turn = q.turn; facing(UP, b, G)
  for (let i = 0; i < s.length; i++) {
    const p = w[i]
    if (!p) continue
    movedBy(q, top, b, unit, s[i].x, s[i].y, s[i].z, R)
    over = Math.max(over, armsLength(F, p.x - R.x, p.y - R.y, p.z - R.z, G) / unit - SHORT_ARM.most)
  }
  return over
}
const ramp = (v: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** what they're after: the way to it along the floor (a unit), how much of it is up or down (-1..1); a counter before them as high as their shoulder; which way round
 * they'd turn for it (one hand's thing before them: its shoulder forward; for both hands' or one out to that side not at all) */
const AT = { x: 0, z: 0, rise: 0, wall: false, turn: 0 }
/** what the body does for it, `effort` 0..1: for something out before them it's leant first and drawn out then; for something high drawn out from the start and hardly leant; for
 * something low squat and leant; over a counter as high as their shoulder up first, or it's their chest against it */
function posture(effort: number, room: Room, out: BodyReach) {
  const high = Math.max(0, AT.rise), low = Math.max(0, -AT.rise), from = AT.wall ? 0.25 : AT.turn ? 0.12 : 0
  out.turn = AT.turn * room.turn * ramp(effort, 0, 0.55)
  const lean = room.lean * (1 - 0.75 * high * high) * ramp(effort, from, 0.85)
  out.lx = AT.x * lean; out.lz = AT.z * lean
  out.tall = low > 0.3 ? -room.squat * Math.min(1, low * 1.4) * ramp(effort, 0, 0.9) : room.tall * ramp(effort, AT.wall ? 0 : 0.45 * (1 - high), 1)
  out.up = low > 0.3 ? 0 : room.toes * ramp(effort, AT.wall ? 0 : 0.6 * (1 - high), 1)
  out.held = 0
}
const ENOUGH = 1e-3, BEST = newReach(), UP = newReach()
/**
 * The body after its hands: `s` the two shoulders (the body's own frame), `w` the two wrists as the pose has them (the frame it stands in; none: that hand's at nothing, or within
 * an arm of its shoulder); each wrist stays where it is, and the body goes no further than it takes for both to be an arm's length off at most: from where it stands; then right over
 * the counter before it, its belly on it; then off the floor, no higher than it takes. What's still past an arm after it all is told (0: had)
 */
export function reachFor(s: readonly P3[], w: readonly (P3 | null)[], b: Placed, unit: number, room: Room, out: BodyReach): number {
  out.lx = out.lz = out.tall = out.up = out.held = out.turn = 0
  let left = past(s, w, b, unit, room.top, out)
  if (left <= ENOUGH) return 0
  // ---- the way to what's out of reach, each hand's by how far it is
  let x = 0, y = 0, z = 0, high = 0, hands = 0, side = 0
  facing(out, b, F)
  for (let i = 0; i < s.length; i++) {
    const p = w[i]
    if (!p) continue
    movedBy(out, room.top, b, unit, s[i].x, s[i].y, s[i].z, R)
    const over = Math.max(0, armsLength(F, p.x - R.x, p.y - R.y, p.z - R.z) - SHORT_ARM.most * unit)
    x += (p.x - R.x) * over; y += (p.y - R.y) * over; z += (p.z - R.z) * over; high = Math.max(high, R.y / unit); hands++; side = Math.sign(s[i].x)
  }
  const m = Math.hypot(x, z)
  AT.x = m > 1e-9 ? x / m : 0; AT.z = m > 1e-9 ? z / m : 0
  AT.rise = y / (m + Math.abs(y) + 1e-9)
  AT.wall = room.top > high - 0.05
  // (how far it's out before their chest, of the way to it)
  AT.turn = hands === 1 && m > 1e-9 ? -side * Math.max(0, Math.min(1, ((x * F.x + z * F.z) / m - 0.2) / 0.5)) : 0
  // ---- as little of it as it takes
  let was = 0, best = 0
  for (let n = 1; n <= 12; n++) {
    posture(n / 12, room, out)
    const l = past(s, w, b, unit, room.top, out)
    // (not to be had: as far as they go for it, so it's seen they'd have it)
    if (l < left + 0.006) { left = Math.min(left, l); best = n / 12 }
    if (l <= ENOUGH) {
      let a = was, c = n / 12
      for (let k = 0; k < 5; k++) { const mid = (a + c) / 2; posture(mid, room, out); if (past(s, w, b, unit, room.top, out) <= ENOUGH) c = mid; else a = mid }
      posture(c, room, out)
      return 0
    }
    was = n / 12
  }
  posture(best, room, out)
  Object.assign(BEST, out)
  // ---- over the counter, up on their belly
  if (room.top > 0.4 && AT.rise < 0.5 && room.toes > 0) for (let n = 1; n <= 6; n++) {
    const k = n / 6, a = room.lean + (OVER.most - room.lean) * k
    out.turn = AT.turn * room.turn; out.lx = AT.x * a; out.lz = AT.z * a; out.tall = room.tall; out.up = out.held = room.toes + (Math.min(OVER.up, room.hop) - room.toes) * k
    const l = past(s, w, b, unit, room.top, out)
    if (l < left - 0.004) { left = l; Object.assign(BEST, out); if (l <= ENOUGH) return 0 }
  }
  // ---- off the floor: when it's worth it
  if (AT.rise > 0.25) for (let up = room.toes + 0.05; up <= room.hop + 1e-6; up += 0.05) {
    posture(1, room, out)
    const lx = out.lx, lz = out.lz
    for (let n = 0; n < 3; n++) {
      out.lx = lx * (1 - n * 0.4); out.lz = lz * (1 - n * 0.4); out.up = up
      const l = past(s, w, b, unit, room.top, out)
      if (l < left - (up - BEST.up) * 0.35) { left = l; Object.assign(BEST, out); if (l <= ENOUGH) return 0 }
    }
  }
  Object.assign(out, BEST)
  return Math.max(0, left)
}

/** a jump for something: crouched for it first, off the floor as long as its height has it, a squash as they land; one after another while it's still up there, so many and
 * then a breath on their toes (s) */
export const JUMP = { crouch: 0.09, dip: 0.12, air: 0.3, more: 0.36, land: 0.2, squash: 0.13, times: 3, rest: 1.1, least: 0.03 } as const
/** the body as it's drawn: brought to where the hands have it a little late, with some weight to it. `t`: s into what it's at of a jump (`at`: 0 not in one, 1 crouched, 2 off the
 * floor, 3 landing, 4 having a breath), `high` how high this one goes, `n` how many so far */
export type ReachEase = { v: Record<(typeof REACH_KEYS)[number], Sprung>; at: 0 | 1 | 2 | 3 | 4; t: number; high: number; n: number }
export const newReachEase = (): ReachEase => ({ v: Object.fromEntries(REACH_KEYS.map((k) => [k, { v: 0, d: 0 }])) as ReachEase['v'], at: 0, t: 0, high: 0, n: 0 })
export function easeReach(e: ReachEase, to: BodyReach, toes: number, dt: number, out: BodyReach) {
  const stay = Math.max(to.held, Math.min(to.up, toes))
  for (const k of REACH_KEYS) out[k] = springTo(e.v[k], k === 'up' ? stay : to[k], REACH_LATE, dt)
  out.held = 0
  const need = to.up - stay
  e.t += dt
  if (e.at === 0) { if (need > JUMP.least) { e.at = 1; e.t = 0; e.high = need } else e.n = 0 }
  if (e.at === 1) {
    e.high = Math.max(e.high, need)
    if (e.t >= JUMP.crouch) { e.at = 2; e.t -= JUMP.crouch; e.n++ } else out.tall -= JUMP.dip * Math.sin((Math.PI / 2) * (e.t / JUMP.crouch))
  }
  if (e.at === 2) {
    const s = e.t / (JUMP.air + JUMP.more * e.high)
    if (s >= 1) { e.at = 3; e.t = 0 } else { out.up += e.high * 4 * s * (1 - s); out.tall -= JUMP.dip * Math.max(0, 1 - s * 8) }
  }
  if (e.at === 3) {
    if (e.t >= JUMP.land) { e.at = need > JUMP.least ? (e.n >= JUMP.times ? 4 : 1) : 0; e.t = 0; e.high = Math.max(0, need) } else out.tall -= JUMP.squash * Math.sin(Math.PI * (e.t / JUMP.land) ** 0.8)
  }
  if (e.at === 4 && (e.t >= JUMP.rest || need <= JUMP.least)) { e.at = 0; e.n = 0 }
  return out
}
