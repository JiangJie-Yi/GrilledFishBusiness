// Charcoal put on the fire with the tongs, a stick at a time (item 1832, the owner's 「NPC 角色在火灶台取炭的時候，要做出用鉗子夾木炭、再放進火灶台
// 裡面的動畫」): the fire irons taken up, a stick gripped in the crate, lifted clear of it, swung round to the hearth, let down onto its place in the
// bed and let go; back for the next; the last one in, the bed poked twice and the irons put back. When each of those comes (the clock) and where
// the tongs' tips go in between (the path), round whoever's at it. Pure numbers: guestbar/coalAct puts them on the figure, the tongs and the stick.

import type { CoalPace } from '@/game/kitchen/fireTend'

/** the irons taken up, a stick from one let go to the next, (the bed only raked over:) round to the fire, the bed poked, the irons put back */
export type CoalBeat = 'take' | 'stick' | 'go' | 'poke' | 'back' | 'done'
/** what the hand or the tips come to touch, or let go of */
export type CoalTouch = null | 'taken' | 'grip' | 'drop' | 'poke' | 'put'

/** how long each takes (seconds, their own pace's); a stick by how pressed they are (game/kitchen/fireTend's coalPace) */
export const TAKE_S = 0.6
export const STICK_S: Record<CoalPace, number> = { easy: 2.2, busy: 1.7, low: 1.45 }
export const GO_S = 0.8
export const POKE_S = 0.9
export const BACK_S = 0.9
/** how far into a stick's time it's gripped */
export const GRIP_AT = 0.455
/** one poke's time (seconds): two of them in POKE_S, more in a longer raking over; how much of the poking comes before the first */
export const STROKE_S = POKE_S * 0.4
const POKE_IN = 0.2

export type CoalRound = {
  beat: CoalBeat
  /** seconds into the beat */
  t: number
  /** the sticks let go so far, and how many it's to be */
  n: number; of: number
  /** how long this stick's to take (the pace taken as it's begun: a stick's never hurried half way) */
  each: number
  /** a stick between the tips now */
  held: boolean
  /** how long the bed's poked, and the strokes struck */
  poke: number; struck: number
}

/** a round of `of` sticks; with none, the bed only raked over (`poke` seconds of it) */
export const startRound = (of: number, pace: CoalPace, poke = POKE_S): CoalRound =>
  ({ beat: 'take', t: 0, n: 0, of, each: STICK_S[pace], held: false, poke, struck: 0 })

/** how long the beat it's in takes */
export const beatLength = (r: CoalRound) =>
  r.beat === 'take' ? TAKE_S : r.beat === 'stick' ? r.each : r.beat === 'go' ? GO_S : r.beat === 'poke' ? r.poke : r.beat === 'back' ? BACK_S : 1
/** how far through it (0..1) */
export const beatAt = (r: CoalRound) => Math.min(1, r.t / beatLength(r))
/** how many strokes the poking has */
export const strokesOf = (poke: number) => Math.max(1, Math.round((poke * (1 - POKE_IN)) / STROKE_S))

/**
 * On by `dt`; what's come to be touched or let go of, if anything. Never past more than one of those at a time, however long the frame (a page
 * held up, the game at double speed): the clock stops at each, the tips just where it is then, so none's gone over and a stick's never let go of
 * before it's been gripped. `pace`: the sticks' begun from now on; `stop`: something more pressing (or the bed full): the one in the
 * tongs is still put in, no more begun, and the irons straight back.
 */
export function stepRound(r: CoalRound, dt: number, s: { pace: CoalPace; stop?: boolean }): CoalTouch {
  const len = beatLength(r), t = r.t + dt
  if (r.beat === 'done') return null
  if (r.beat === 'take') {
    if (t < len) { r.t = t; return null }
    r.t = 0
    r.beat = s.stop ? 'back' : r.of > 0 ? 'stick' : 'go'
    return 'taken'
  }
  if (r.beat === 'stick') {
    if (!r.held) {
      const grip = GRIP_AT * len
      if (t < grip) { r.t = t; return null }
      r.t = grip
      r.held = true
      return 'grip'
    }
    if (t < len) { r.t = t; return null }
    r.t = 0
    r.held = false
    r.n++
    r.each = STICK_S[s.pace]
    if (s.stop || r.n >= r.of) { r.of = r.n; r.beat = s.stop ? 'back' : 'poke' }
    return 'drop'
  }
  if (r.beat === 'go') {
    if (t < len) { r.t = t; return null }
    r.t = 0
    r.beat = 'poke'
    return null
  }
  if (r.beat === 'poke') {
    // (each stroke's told as it strikes: half way through its own time)
    const of = strokesOf(r.poke), next = r.poke * (POKE_IN + (1 - POKE_IN) * ((r.struck + 0.5) / of))
    if (r.struck < of && t >= next) { r.t = next; r.struck++; return 'poke' }
    if (t < len) { r.t = t; return null }
    r.t = 0
    r.beat = 'back'
    return null
  }
  if (t < len) { r.t = t; return null }
  r.t = len
  r.beat = 'done'
  return 'put'
}

// ---- where the tips go: round whoever's at it, in their own round measure

/** a point about whoever's at it: its bearing (radians, as a yaw is: atan2(x, z)), how far out from them, how high (the table's top 0) */
export type Spot = { a: number; d: number; y: number }
/** where a stick's let go of: `flick`, how fast (a second, their own pace's) the tips are to be going outward as they open, the rest of its way
 * its own (0: laid straight down); `above`: laid on from above, the tower's (item 2025), not brought in low under the net */
export type Drop = Spot & { flick: number; above?: boolean }
/**
 * Where the tongs and all with them are at a moment: the tips (a, d, y); how fast they're going out as they've just let go (`flick`); the way the
 * body faces (`yaw`); how high the hand is; `open` 0 closed on what's between them .. 1 wide; the wrist's `roll` and the stick in them (`over`)
 * from how they are at the crate (0) to how it lies in the bed (1), and its size (`size`) from the crate's (0) to the bed's (1); `lean` how far
 * forward the body's bent
 */
export type Tongs = Drop & { yaw: number; hand: number; open: number; roll: number; over: number; size: number; lean: number }
export const newTongs = (): Tongs => ({ a: 0, d: 0, y: 0, flick: 0, yaw: 0, hand: 0, open: 0, roll: 0, over: 0, size: 0, lean: 0 })

/** from the tips to the hand (metres) */
export const HAND_L = 0.46
/** how far out the tips are as they swing round: out past the head, in short of the skewer standing nearest at the fire */
export const SWING_D = 0.72
/** the furthest out the tips go (a place further in the bed's reached with a flick) */
export const REACH_D = 1.45
/** how high over the stick's grip the open tips come across before they're let down round it */
export const OVER_Y = 0.15
/** the body faces so far to the left of the tips (the tongs are in the right hand): reaching out at his right for the crate rather than turned right
 * round to it, and near square to the fire */
export const FACE = { crate: 0.6, fire: 0.25 }
/** how high over the grip the hand is at the crate, and over the place at the fire (the tongs' slope there: near flat, in under the net's ring); the
 * highest it goes (below the top of the head), and the lowest at the fire: the hearth's frame (its top 0.195 up) passes under it, 0.11 round, as it
 * lays one on the near side (measured offline: 0.24 up there, it was 6 cm into the wood) */
export const HAND_UP = { crate: 0.16, fire: 0.04, most: 0.72, least: 0.32 }
/** how far across to the left the tongs run from the hand, off straight out (radians): `least` of it reaching out (the hand by the right shoulder);
 * drawn in from `from` out, more, up to `most` as they swing round (metres out), so that the hand goes round the head's side and never through it */
const CROSS = { least: 0.25, most: 1.05, from: 1.27 }
/** when the tips go out to the bed's place (of the stick's time, to its end) */
const OUT_AT = 0.8

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
/** how far through (0..1, eased) the part of the beat from `a` to `b` it is */
const span = (k: number, a: number, b: number) => ease((k - a) / (b - a))
/** `a` told as the turn nearest `from` */
export const nearest = (a: number, from: number) => from + Math.atan2(Math.sin(a - from), Math.cos(a - from))

/** how far the tongs run across (radians) with the tips `d` out */
export const crossOf = (d: number) => CROSS.least + (CROSS.most - CROSS.least) * span(d, CROSS.from, SWING_D)

/** turned to the irons where they stand (`rest`: their tips there; `handAt`: how high they're taken hold of), bent to them a little */
export function takeTongs(k: number, from: Tongs, rest: Spot, handAt: number, out: Tongs): Tongs {
  const a = nearest(rest.a, from.yaw)
  out.a = a; out.d = rest.d; out.y = rest.y
  out.flick = 0
  out.yaw = from.yaw + (a + FACE.crate - from.yaw) * span(k, 0, 0.8)
  out.hand = handAt
  out.open = 0; out.roll = 0; out.over = 0; out.size = 0
  out.lean = from.lean + (0.12 - from.lean) * span(k, 0.2, 0.9)
  return out
}

/**
 * A stick's beat, `k` of the way through its `each` seconds: from where the tips were (`from`: the last one let go, the irons just taken up) round to
 * over the stick (`grip`), down on it, closed; up till its foot's clear of the crate (`clear`: the tips' height then), drawn in; round to the fire,
 * let down and tipped over as it goes out to its place (`lay`), let go.
 */
export function stickTongs(k: number, each: number, from: Tongs, grip: Spot, lay: Drop, clear: number, out: Tongs): Tongs {
  const aG = nearest(grip.a, from.a), aL = nearest(lay.a, aG), over = grip.y + OVER_Y
  // (drawn in first, off whatever the last was let go by; the irons only just off the table, straight up beside the crate)
  const inFirst = Math.min(SWING_D, from.d)
  // (item 2025: onto the tower it comes from above, over what's at the fire, and down; to the embers low, in under the net)
  const high = lay.above ? Math.max(clear, lay.y + 0.12) : clear, [down, laid] = lay.above ? [0.88, 1] : [0.73, 0.96]
  // (round to the fire only as it's out over the crate's front: before, it went through the next one standing on that side of it)
  out.a = from.a + (aG - from.a) * span(k, 0.08, 0.39) + (aL - aG) * span(k, 0.6, 0.87)
  // (a stick flicked on: the tips gather speed out to the let-go, and go on a little after it as they're drawn back)
  const go = lay.d - SWING_D, u = k <= OUT_AT ? 0 : k >= 1 ? 1 : (k - OUT_AT) / (1 - OUT_AT)
  const w = go > 1e-6 ? Math.min(1, (lay.flick * (1 - OUT_AT) * each) / (2 * go)) : 0
  const on = k < 0.07 ? from.flick * each * k * (1 - k / 0.07) ** 2 : 0
  out.d = from.d + on + (inFirst - from.d) * span(k, 0, 0.17) + (grip.d - inFirst) * span(k, 0.21, 0.4) + (SWING_D - grip.d) * span(k, 0.54, 0.72) + go * ((1 - w) * ease(u) + w * u * u)
  // (out from under the net before they're up)
  out.y = from.y + (over - from.y) * span(k, 0.04, 0.31) + (grip.y - over) * span(k, 0.36, 0.445) + (high - grip.y) * span(k, 0.465, 0.59) + (lay.y - high) * span(k, down, laid)
  out.flick = k >= 1 ? lay.flick : 0
  const yG = nearest(aG + FACE.crate, from.yaw), yL = nearest(aL + FACE.fire, yG)
  // (the body a little ahead of the tongs both ways: it turns, and they come after)
  out.yaw = from.yaw + (yG - from.yaw) * span(k, 0, 0.35) + (yL - yG) * span(k, 0.5, 0.83)
  const hG = Math.min(HAND_UP.most, grip.y + HAND_UP.crate), hL = Math.min(HAND_UP.most, Math.max(HAND_UP.least, lay.y + HAND_UP.fire))
  out.hand = from.hand + (hG - from.hand) * span(k, 0.04, 0.33) + (hL - hG) * span(k, 0.67, 0.93)
  // (a little to let go of it, wide on the way over to the next; drawn in as they go down among the others round it, then shut on it)
  out.open = k < GRIP_AT ? 0.35 * span(k, 0, 0.05) + 0.65 * span(k, 0.12, 0.24) - 0.8 * span(k, 0.33, 0.4) - 0.2 * span(k, 0.42, GRIP_AT) : 0
  // (tipped over only once it's past what stands between, its foot swung out ahead of it; the wrist rolled for it a little sooner)
  out.roll = span(k, 0.67, 0.95)
  out.over = span(k, 0.77, 0.95)
  out.size = span(k, 0.5, 0.94)
  // (bent in to the crate, up and back from the heat as it's swung over, in again to the fire)
  out.lean = from.lean + (0.12 - from.lean) * span(k, 0, 0.14) + 0.08 * span(k, 0.28, 0.44) - 0.18 * span(k, 0.5, 0.68) + 0.24 * span(k, 0.78, 0.98)
  return out
}

/** the poking, `k` of the way through its `each` seconds: in among the sticks at `at` and back, once a stroke */
export function pokeTongs(k: number, each: number, from: Tongs, at: Spot, strokes: number, out: Tongs): Tongs {
  const a = nearest(at.a, from.a), go = span(k, 0, POKE_IN), on = k < POKE_IN ? from.flick * each * k * (1 - k / POKE_IN) ** 2 : 0
  const s = Math.max(0, (k - POKE_IN) / (1 - POKE_IN)) * strokes, u = k >= 1 ? 0 : s - Math.floor(s), hit = Math.sin(Math.PI * u) ** 2, side = Math.floor(s) % 2 ? -1 : 1
  out.a = from.a + (a - from.a) * go + 0.02 * side * hit
  out.d = from.d + on + (at.d - STROKE - from.d) * go + STROKE * hit
  // (down between the sticks as it goes in)
  out.y = from.y + (at.y - from.y) * go - 0.035 * hit
  out.flick = 0
  out.yaw = from.yaw + (nearest(a + FACE.fire, from.yaw) - from.yaw) * go
  out.hand = from.hand + (at.y + HAND_UP.fire + 0.04 - from.hand) * go
  // (opened a little off the last stick, and shut again)
  out.open = from.open * (1 - go) + 0.35 * (span(k, 0, 0.06) - span(k, 0.1, 0.2))
  out.roll = 1; out.over = 1; out.size = 1
  out.lean = from.lean + (0.2 - from.lean) * go + 0.06 * hit
  return out
}
/** how far in a stroke goes (metres) */
const STROKE = 0.09

/** drawn in and up, round, and out and down to `to` (the hand so high there): the irons back to where they stand, or over to the fire with nothing in
 * them (`side`: which of FACE's it's faced by, how far bent to it) */
export function roundTongs(k: number, from: Tongs, to: Spot, hand: number, side: { face: number; lean: number }, out: Tongs): Tongs {
  const a = nearest(to.a, from.a), up = Math.max(0.56, from.y), high = 0.62, inFirst = Math.min(SWING_D + 0.06, from.d)
  out.a = from.a + (a - from.a) * span(k, 0.12, 0.7)
  out.d = from.d + (inFirst - from.d) * span(k, 0, 0.24) + (to.d - inFirst) * span(k, 0.62, 0.9)
  out.y = from.y + (up - from.y) * span(k, 0.06, 0.4) + (to.y - up) * span(k, 0.66, 1)
  out.flick = 0
  out.yaw = from.yaw + (nearest(a + side.face, from.yaw) - from.yaw) * span(k, 0.04, 0.64)
  out.hand = from.hand + (high - from.hand) * span(k, 0.05, 0.4) + (hand - high) * span(k, 0.66, 1)
  out.open = from.open * (1 - span(k, 0, 0.2))
  out.roll = 1; out.over = 1; out.size = 1
  out.lean = from.lean + (0.02 - from.lean) * span(k, 0, 0.3) + (side.lean - 0.02) * span(k, 0.6, 1)
  return out
}

/** the ways in to a place there are to try, its own bearing the first and then either side of it, further and further (radians apart) */
export const WAYS = 81
const WAY_STEP = 0.02
/**
 * The `i`-th way in to a place (`at`: the tips' own place with the stick lying there): where the tips let go of it by that way, over it if that's in
 * reach, else as near it as they come (`out`: its bearing and how far out). What's left of the stick's way told (metres)
 */
export function wayIn(at: Spot, i: number, out: Drop): number {
  const da = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * WAY_STEP
  out.a = at.a + da
  out.d = Math.min(REACH_D, Math.max(SWING_D, at.d * Math.cos(da)))
  return Math.hypot(at.d * Math.cos(da) - out.d, at.d * Math.sin(da))
}
/** the nearest two straight pieces come (metres, middle to middle): from a to b, and from c to d */
export function apart(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - cx, vy = dy - cy, vz = dz - cz, wx = ax - cx, wy = ay - cy, wz = az - cz
  const a = ux * ux + uy * uy + uz * uz + 1e-12, e = vx * vx + vy * vy + vz * vz + 1e-12, b = ux * vx + uy * vy + uz * vz
  const c = ux * wx + uy * wy + uz * wz, f = vx * wx + vy * wy + vz * wz, den = a * e - b * b
  let s = den > 1e-9 * a * e ? within((b * f - c * e) / den) : 0, t = (b * s + f) / e
  if (t < 0) { t = 0; s = within(-c / a) } else if (t > 1) { t = 1; s = within((b - c) / a) }
  return Math.hypot(wx + ux * s - vx * t, wy + uy * s - vy * t, wz + uz * s - vz * t)
}
const within = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)

/** the least time a stick let go of short of its place takes there (seconds), and one let down onto it */
export const SLIDE_S = 0.16, SET_S = 0.07
/**
 * What's left of its way done by a flick (`toss`, metres): how fast the tips have to be going as they let go for a stick begun `each` seconds before
 * (no faster than they can be from where they swing round, out to `d`), and how long it's then on its way, slower as it goes, to stop at its place
 */
export function flickOf(toss: number, d: number, each: number) {
  if (toss < 0.02) return { flick: 0, s: SET_S }
  const flick = Math.min((2 * toss) / SLIDE_S, (2 * Math.max(0.05, d - SWING_D)) / ((1 - OUT_AT) * each))
  return { flick, s: (2 * toss) / flick }
}
