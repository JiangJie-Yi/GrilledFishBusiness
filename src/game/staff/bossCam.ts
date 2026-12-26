// (item 1950, the owner's 「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」) The owner's view from behind him and a little over him: where the camera
// stands about him. It was his own eyes (item 771), held to them: nothing of himself seen, and the empty lot behind the shop as he went up the
// stair. Pure: the scene (app/bossView) tells it where he is, which way he faces and what the player's hand and wheel did, and stands its camera so.
//
// Everything's in the room's own frame (x along the bar, z across it, y up; world units), so what can come between the two is a short list of
// upright boxes (shops/grill/staff/bossCamWalls: the walls with their doorways, what stands taller than the counters): no ray into the scene.

/** what the camera doesn't go through nor look through: an upright box. `soft`: furniture, that may be in the way for a moment rather than have the
 * camera up against him; a wall, never */
export interface CamBox { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; soft?: boolean }

export const CAM = {
  /** how far off him it stands (world; he's 1.9 tall), and how far down it looks: the player's own after */
  arm: 4.4, down: 0.46,
  /** the wheel's nearest behind him (pushed on in from there, `push` px of it, it's his own eyes; out of them again, `pull`) and its furthest */
  near: 1.9, far: 9, push: 90, pull: 40,
  /** round him by hand: from a little under level to nearly over him (radians) */
  low: -0.1, high: 1.2,
  /** kept this far off what's in the way */
  off: 0.2,
  /** left alone this long, it comes round behind him as he walks (s), in by degrees over `ease`, once he's walked on for `after` (a step to and fro at
   * his fire turns nothing); this quickly at the most (radians a second), walked by the keys slower (the way he goes is by the way it looks:
   * brought round quicker he'd go in circles), getting under way at `spin` (1/s) */
  idle: 1.6, ease: 1.2, after: 0.6, turn: 1.15, byKeys: 0.5, spin: 3.2,
  /** stood still with less than `tight` behind him, it goes round to where there's `room`; with less than `enough`, it's tipped over what's in its way */
  tight: 2, room: 2.9, enough: 2.4,
  /** brought in, and let out again more slowly and only after a moment, each off gently and set down gently (about how long it takes, and its most:
   * s, world a second); tipped likewise (s, radians a second) */
  inIn: 0.24, inMost: 5.5, outIn: 0.7, outMost: 2.4, outWait: 0.25, tipIn: 0.34, tipMost: 1.1,
  /** furniture draws it in no nearer than this */
  soft: 2,
  /** it looks this long ahead of him along his way (s): what'll be in the way when he's there (the head of a doorway he's gone through) is made room
   * for before it is */
  lead: 0.6,
  /** this near the middle of his head it's inside it: his head isn't drawn then */
  inside: 0.7,
} as const

/** whether the camera, `d` off the middle of his head, is inside it. (By how far it was off his eyes, his head went as he faced it from close by, and for a
 * moment whenever another figure of him took over, his eyes handed to it from where the camera was) */
export const inHead = (d: number) => d < CAM.inside

export interface BossCam {
  /** the way it looks: round (0 along +z, toward +x as it grows) and down (radians) */
  yaw: number
  down: number
  /** how far off him the player has it; how far it is, what's in the way counted, and how fast that's going */
  want: number
  arm: number
  armV: number
  /** tipped further down (or up) than the player has it, for what's in the way */
  tip: number
  tipV: number
  /** the least it looks down, so as to stay over the counters where he is (radians) */
  low: number
  /** through his own eyes, pushed in past the nearest; how far the wheel's pushed at that (px) */
  first: boolean
  push: number
  /** (s) since the player's hand was on it; since he last walked; how long he's walked on; since there was more room than it takes */
  idle: number
  still: number
  walked: number
  spare: number
  /** how quickly it's going round by itself (radians a second), and to where, making room for itself (null: not) */
  spin: number
  aim: number | null
}

export const newBossCam = (yaw = 0): BossCam =>
  ({ yaw, down: CAM.down, want: CAM.arm, arm: CAM.arm, armV: 0, tip: 0, tipV: 0, low: CAM.low, first: false, push: 0, idle: 99, still: 0, walked: 0, spare: 0, spin: 0, aim: null })

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** an angle the short way round (−π..π) */
export const shortWay = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const smooth = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k) }
const toward = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
/** (what `glide` comes to, and how quickly it's going there) */
const GLIDE = { v: 0, to: 0 }
/** from `v`, going `speed` a second, on to `to` in about `time` s, off gently and set down gently, no quicker than `most` a second; there, it's
 * there exactly (the room's picture is kept while the camera's quite still: scene/render/keptRoom) */
export function glide(v: number, speed: number, to: number, time: number, most: number, dt: number) {
  if (dt <= 0) { GLIDE.v = v; GLIDE.to = speed; return GLIDE }
  const w = 2 / time, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const far = clamp(v - to, -most * time, most * time), t = (speed + w * far) * dt
  GLIDE.to = (speed - w * t) * k
  GLIDE.v = v - far + (far + t) * k
  if ((to > v) === (GLIDE.v > to) || (Math.abs(GLIDE.v - to) < 2e-4 && Math.abs(GLIDE.to) < 4e-3)) { GLIDE.v = to; GLIDE.to = 0 }
  return GLIDE
}

/** how far from (x, y, z) along the unit way (dx, dy, dz) it's clear, `far` at the most: up to `off` short of each box (as much less as he
 * stands nearer it than that; one he's in himself, a counter leant over, isn't in the way). `walls`: the walls alone */
export function clearAlong(boxes: readonly CamBox[], x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, walls = false) {
  let clear = far
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i]
    if (walls && b.soft) continue
    // (how far outside it he is: the most of it along any one axis)
    const gap = Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1, b.z0 - z, z - b.z1)
    if (gap <= 0) continue
    const g = Math.min(CAM.off, gap * 0.9)
    let from = 0, to = clear
    // (each pair of its sides in turn: between which lengths of the way they're both passed)
    if (Math.abs(dx) < 1e-9) { if (x < b.x0 - g || x > b.x1 + g) continue }
    else { const a = (b.x0 - g - x) / dx, c = (b.x1 + g - x) / dx; from = Math.max(from, Math.min(a, c)); to = Math.min(to, Math.max(a, c)) }
    if (from >= to) continue
    if (Math.abs(dz) < 1e-9) { if (z < b.z0 - g || z > b.z1 + g) continue }
    else { const a = (b.z0 - g - z) / dz, c = (b.z1 + g - z) / dz; from = Math.max(from, Math.min(a, c)); to = Math.min(to, Math.max(a, c)) }
    if (from >= to) continue
    if (Math.abs(dy) < 1e-9) { if (y < b.y0 - g || y > b.y1 + g) continue }
    else { const a = (b.y0 - g - y) / dy, c = (b.y1 + g - y) / dy; from = Math.max(from, Math.min(a, c)); to = Math.min(to, Math.max(a, c)) }
    if (from >= to) continue
    clear = from
  }
  return clear
}

/** how far off him it may stand, looking `yaw` round and `down` */
export function clearBehind(boxes: readonly CamBox[], x: number, y: number, z: number, yaw: number, down: number, far: number, walls = false) {
  const c = Math.cos(down)
  return clearAlong(boxes, x, y, z, -Math.sin(yaw) * c, Math.sin(down), -Math.cos(yaw) * c, far, walls)
}

/** the looks to either side, and over: what's about to come in the way draws it in by degrees before it does (how far round, how far down, how
 * much of the way it's let stay out of it) */
const FEEL = [[0.13, 0, 0.3], [-0.13, 0, 0.3], [0.27, 0, 0.6], [-0.27, 0, 0.6], [0.42, 0, 0.85], [-0.42, 0, 0.85], [0, 0.12, 0.3], [0, 0.26, 0.6], [0, 0.42, 0.85]] as const
/** how far off him it's to stand, what's near its way counted: a wall as near as it is, furniture no nearer than CAM.soft */
export function armFor(boxes: readonly CamBox[], x: number, y: number, z: number, yaw: number, down: number, want: number) {
  let arm = want, wall = want
  const feel = (a: number, d: number, part: number) => {
    const l = clearBehind(boxes, x, y, z, yaw + a, down + d, want)
    if (l < want) arm = Math.min(arm, l + (want - l) * part)
    if (l < CAM.soft) { const h = clearBehind(boxes, x, y, z, yaw + a, down + d, want, true); if (h < want) wall = Math.min(wall, h + (want - h) * part) }
  }
  feel(0, 0, 0)
  for (const [a, d, part] of FEEL) feel(a, d, part)
  return Math.max(arm, Math.min(wall, CAM.soft))
}

/** the player's hand: turned `yaw` round and `down` */
export function turnBossCam(c: BossCam, yaw: number, down: number) {
  if (!yaw && !down) return
  c.yaw = shortWay(c.yaw + yaw)
  c.down = clamp(c.down + down, CAM.low, CAM.high)
  c.idle = 0
  c.spin = 0
  c.aim = null
}

/** the wheel's (or a pinch's): how far off the player has it now. Let out, it's as far off as that at once (what's in its way aside) */
export function reachBossCam(c: BossCam, want: number) {
  const to = clamp(want, CAM.near * 0.94, CAM.far * 1.06)
  c.arm = to > c.want ? c.arm + (to - c.want) : Math.min(c.arm, to)
  c.want = to
}
/** the wheel turned (`px`, less than 0 in): at its nearest, pushed on in, his own eyes; out of them, behind him again. Says whether it was that */
export function pushBossCam(c: BossCam, px: number) {
  if (c.first) {
    c.push = px > 0 ? c.push + px : 0
    if (c.push >= CAM.pull) { c.first = false; c.push = 0; c.want = CAM.near * 1.3; c.arm = c.want; c.armV = 0 }
    return true
  }
  c.push = px < 0 && c.want <= CAM.near * 1.04 ? c.push - px : 0
  if (c.push < CAM.push) return c.push > 0
  c.first = true
  c.push = 0
  return true
}

/** where he is, for a frame of it: the point it goes round, the way he faces, how quickly he goes (world a second), whether it's by the player's
 * keys; `hold`: it goes round nothing by itself (lying down, on the stair) */
export interface CamSubject { x: number; y: number; z: number; face: number; speed: number; keys?: boolean; hold?: boolean
  /** the way he's going (world a second) */
  vx?: number; vz?: number
  /** the lowest the camera may be (over the counters' tops, not in under them) */
  least?: number }

const TIPS = [0, 0.16, -0.16, 0.32, -0.32, 0.48, -0.46, 0.64, 0.8] as const
/** how much further down (or up) it looks so as to have room: over him by a wall, under the head of a doorway he goes through; as he is and
 * where he'll be in a moment (`ax`, `az`) */
function tipFor(boxes: readonly CamBox[], s: CamSubject, c: BossCam, ax: number, az: number) {
  const need = Math.min(c.want, CAM.enough)
  let best = 0, most = -1
  for (const t of TIPS) {
    const d = c.down + t
    if (d > CAM.high + 0.12 || (d < c.low && t < 0)) continue
    let l = Math.min(need, clearBehind(boxes, s.x, s.y, s.z, c.yaw, d, c.want))
    if (ax || az) l = Math.min(l, clearBehind(boxes, s.x + ax, s.y, s.z + az, c.yaw, d, c.want))
    // (as good as there's room for, less for each step away from the player's own)
    if (l >= need - 1e-6 && t === 0) return 0
    const good = l - Math.abs(t) * 0.35
    if (good > most + 1e-6) { most = good; best = t }
  }
  return best
}

const LOOKS = 12
/** where to go round to, the nearest way there's room (null: nowhere better) */
export function roomierYaw(boxes: readonly CamBox[], s: CamSubject, c: BossCam) {
  const need = Math.min(c.want, CAM.room), here = clearBehind(boxes, s.x, s.y, s.z, c.yaw, c.down, c.want)
  let best: number | null = null, most = here + 0.5
  // (the side that keeps more of the way he faces in the picture first)
  const first = shortWay(s.face - c.yaw) >= 0 ? 1 : -1
  for (let i = 1; i <= LOOKS; i++) {
    const a = (i / LOOKS) * Math.PI * 0.94
    for (const k of [first, -first]) {
      const l = Math.min(need, clearBehind(boxes, s.x, s.y, s.z, c.yaw + k * a, c.down, c.want))
      if (l >= need) return shortWay(c.yaw + k * (a + 0.08))
      if (l - a * 0.3 > most) { most = l - a * 0.3; best = shortWay(c.yaw + k * a) }
    }
  }
  return best
}

/** the least it may look down, `arm` off him, to be over `least` */
const lowest = (s: CamSubject, arm: number) => (s.least === undefined ? CAM.low : clamp(Math.asin(clamp((s.least - s.y) / Math.max(1, arm), -1, 1)), CAM.low, 0.7))

/** stood behind him at once, as the view's chosen (or come back to): where there's room, if there's none right behind him */
export function putBehind(c: BossCam, s: CamSubject, boxes: readonly CamBox[]) {
  c.yaw = shortWay(s.face)
  c.first = false
  c.idle = 99
  c.spin = c.walked = c.still = c.push = 0
  c.aim = null
  c.want = clamp(c.want, CAM.near, CAM.far)
  c.low = lowest(s, c.want)
  if (clearBehind(boxes, s.x, s.y, s.z, c.yaw, c.down, c.want) < CAM.tight) c.yaw = roomierYaw(boxes, s, c) ?? c.yaw
  c.tip = tipFor(boxes, s, c, 0, 0)
  c.arm = armFor(boxes, s.x, s.y, s.z, c.yaw, downOf(c), c.want)
  c.tipV = c.armV = 0
}

/** a frame of it (`dt` s of the real clock) */
export function stepBossCam(c: BossCam, s: CamSubject, boxes: readonly CamBox[], dt: number) {
  c.idle += dt
  const walking = s.speed > 0.25
  c.still = walking ? 0 : c.still + dt
  c.walked = walking ? c.walked + dt : c.still < 0.3 ? c.walked : 0
  // ---- round by itself: behind him as he walks, or to where there's room as he stands
  let spin = 0
  if (s.hold || c.first) c.aim = null
  else if (walking) {
    c.aim = null
    const off = shortWay(s.face - c.yaw)
    // (walked toward it by the keys: left as it is; it'd go round as he came, and he with it)
    if (c.idle > CAM.idle && !(s.keys && Math.abs(off) > 2)) {
      spin = Math.sign(off) * Math.min(1, Math.abs(off) / 0.6) * (s.keys ? CAM.byKeys : CAM.turn) * smooth((c.idle - CAM.idle) / CAM.ease) * smooth(c.walked / CAM.after)
    }
  } else if (c.idle > 0.9 && c.still > 0.45) {
    if (c.aim === null && c.want > CAM.tight && clearBehind(boxes, s.x, s.y, s.z, c.yaw, c.down, c.want) < CAM.tight) c.aim = roomierYaw(boxes, s, c)
    if (c.aim !== null) {
      const off = shortWay(c.aim - c.yaw)
      if (Math.abs(off) < 0.02) c.aim = null
      else spin = Math.sign(off) * Math.min(1, Math.abs(off) / 0.45) * CAM.turn
    }
  }
  c.spin += (spin - c.spin) * toward(CAM.spin, dt)
  if (Math.abs(c.spin) < 1e-3 && !spin) c.spin = 0
  if (c.spin) c.yaw = shortWay(c.yaw + c.spin * dt)
  // ---- where he'll be in a moment, as far as the way there's clear: what'll be in the way then is made room for before it is (the head of a
  // doorway he's gone through comes down between them all at once)
  let ax = 0, az = 0
  const v = Math.hypot(s.vx ?? 0, s.vz ?? 0)
  if (v > 0.25) {
    const ux = (s.vx ?? 0) / v, uz = (s.vz ?? 0) / v, on = clearAlong(boxes, s.x, s.y, s.z, ux, 0, uz, v * CAM.lead)
    if (on > 0.05) { ax = ux * on; az = uz * on }
  }
  // ---- over (or under) what's in the way, and over the counters' tops
  c.low = lowest(s, c.arm)
  let g = glide(c.tip, c.tipV, tipFor(boxes, s, c, ax, az), CAM.tipIn, CAM.tipMost, dt)
  c.tip = g.v; c.tipV = g.to
  // ---- as far off as there's room for
  const down = downOf(c)
  let room = armFor(boxes, s.x, s.y, s.z, c.yaw, down, c.want)
  if (ax || az) room = Math.min(room, armFor(boxes, s.x + ax, s.y, s.z + az, c.yaw, down, c.want))
  const inward = room < c.arm - 1e-6
  c.spare = inward ? 0 : c.spare + dt
  // (let out only after a moment: till then it stays, still)
  const to = inward || c.spare > CAM.outWait ? room : c.arm
  g = glide(c.arm, c.armV, to, inward ? CAM.inIn : CAM.outIn, inward ? CAM.inMost : CAM.outMost, dt)
  c.arm = g.v; c.armV = g.to
  // (never the other side of a wall)
  const most = clearBehind(boxes, s.x, s.y, s.z, c.yaw, down, c.want, true)
  if (c.arm > most) { c.arm = most; c.armV = Math.min(0, c.armV) }
  return c
}

/** how far down it looks, what it's tipped by counted */
export const downOf = (c: BossCam) => clamp(c.down + c.tip, c.low, CAM.high + 0.12)

/** where it stands off the point it goes round (`out`, the room's frame) */
export function standOff(c: BossCam, out: { x: number; y: number; z: number }) {
  const d = downOf(c), k = Math.cos(d) * c.arm
  out.x = -Math.sin(c.yaw) * k
  out.y = Math.sin(d) * c.arm
  out.z = -Math.cos(c.yaw) * k
  return out
}

/** where a camera stands (the world), the way it looks (round, and down), how far off what it looks at is, its lens (degrees) */
export interface CamPose { x: number; y: number; z: number; yaw: number; down: number; dist: number; fov: number }
export const newPose = (): CamPose => ({ x: 0, y: 0, z: 0, yaw: 0, down: 0, dist: 1, fov: 50 })
/** `k` of the way from one to another, turned the short way round (`out` may be either) */
export function mixPose(a: CamPose, b: CamPose, k: number, out: CamPose) {
  const m = (p: number, q: number) => p + (q - p) * k
  out.x = m(a.x, b.x); out.y = m(a.y, b.y); out.z = m(a.z, b.z)
  out.yaw = shortWay(a.yaw + shortWay(b.yaw - a.yaw) * k)
  out.down = m(a.down, b.down); out.dist = m(a.dist, b.dist); out.fov = m(a.fov, b.fov)
  return out
}
/** turned to look at (x, y, z) */
export function lookTo(p: CamPose, x: number, y: number, z: number) {
  const dx = x - p.x, dy = y - p.y, dz = z - p.z, flat = Math.hypot(dx, dz)
  p.dist = Math.max(0.05, Math.hypot(flat, dy))
  if (flat > 1e-6) p.yaw = Math.atan2(dx, dz)
  p.down = Math.atan2(-dy, flat)
  return p
}
/** a change over `s` seconds: off gently, set down more gently (0..1) */
export const easeTo = (t: number, s: number) => { const k = s > 0 ? clamp(t / s, 0, 1) : 1; return k * k * k * (k * (k * 6 - 15) + 10) }

/** the point the camera goes round: his neck, but held where it is while he's at his place (his steps to and fro at the fire, his leaning, a jump
 * move nothing: the camera's still, and what he does is what moves in the picture), gone on with once he walks */
export interface CamPivot { x: number; y: number; z: number; vx: number; vy: number; vz: number
  /** going with him; how long he's been still (s) */
  on: boolean; still: number }
export const PIVOT = {
  /** how far off he may be before it goes after him (over the floor; up and down), how slow he goes to count as still (world a second), for how long
   * (s), about how long it takes to be where he is (s: over the floor; up and down, slower, a step up or a hop smoothed) */
  slack: 0.32, lift: 0.36, slow: 0.12, wait: 0.35, time: 0.16, rise: 0.4,
} as const
export const newPivot = (): CamPivot => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: false, still: 0 })
export function putPivot(p: CamPivot, x: number, y: number, z: number) {
  p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.on = false; p.still = 0
}
export function stepPivot(p: CamPivot, x: number, y: number, z: number, speed: number, dt: number) {
  const d = Math.hypot(x - p.x, z - p.z), up = Math.abs(y - p.y)
  p.still = speed > PIVOT.slow ? 0 : p.still + dt
  if (!p.on && (d > PIVOT.slack || up > PIVOT.lift)) p.on = true
  if (!p.on) return p
  let g = glide(p.x, p.vx, x, PIVOT.time, 40, dt)
  p.x = g.v; p.vx = g.to
  g = glide(p.z, p.vz, z, PIVOT.time, 40, dt)
  p.z = g.v; p.vz = g.to
  g = glide(p.y, p.vy, y, PIVOT.rise, 12, dt)
  p.y = g.v; p.vy = g.to
  // (there, and he's stood: still, till he's off again)
  if (p.still > PIVOT.wait && d < 0.02 && up < 0.03) { p.on = false; p.vx = p.vy = p.vz = 0 }
  return p
}

/**
 * Up the stair behind the staff's door (game/staff/stairWay's frame: x along the doorway, y up from its floor, z back from its pane; the door's own
 * units). What's seen in the doorway is a picture worked out from where the eye is, right from anywhere in the shop but not from past the pane
 * (behind the wall there's the lot): so the camera stays in the shop, and as he goes in it comes up to the doorway and looks up the stair after
 * him, all the way to where he turns off at its top. Coming down, the same backwards, out of his way.
 */
export const STAIR_SHOT = {
  /** where it stands before the doorway, low, so its line up to him at the top is under the doorway's head and the stair's ceiling */
  y: 0.66, z: -0.52,
  /** from how far before the pane he goes to how far behind it, it comes there */
  from: -0.35, to: 1.5,
} as const
/** how far it's come there, he at depth `z` (0..1) */
export const stairShare = (z: number) => smooth((z - STAIR_SHOT.from) / (STAIR_SHOT.to - STAIR_SHOT.from))

/**
 * Out at the front (each evening as the shop opens, to light the stone lantern; to the cat at the door): the camera behind him was up against the
 * shop's own front, squeezed onto the back of his neck, and what it looked at was the empty lot. So out there he's seen from the street: the shop's
 * front with its lanterns lit, and him before it. As he comes to the door the picture goes into that one, him coming out of it; and, in through the
 * door again, into one from inside, him coming in (behind him there it'd be up against the door, slid to at his back), from which it comes round
 * behind him as he walks on. Turned by hand as inside; gone round by itself, it's back to this way
 */
export const CAM_OUT = {
  /** the way it looks, in at the front (the room's frame: the door's at the bar's end, the street on along x), from a little to the lantern's side:
   * he's not before it as he lights it, the bamboo by the door's not before him; how far down */
  yaw: -Math.PI / 2 - 0.45, down: 0.24,
  /** how far in from the door he is as it goes over to the street's side, he on his way out; to inside again, on his way in: just through it (seen from the
   * street he's behind its lattice from there on) (world) */
  out: 1.1, in: 0.3,
  /** having come this far that way since it last went over (he's not on his way in or out, he's at something by the door), or, seen from the street,
   * stood inside the door this long (s) */
  gone: 0.7, wait: 2,
  /** the way it looks in the shop at someone come in by the door, this near it or nearer: at the door */
  back: Math.PI / 2 + 0.15, near: 2.6,
} as const
/** which side of the front he's seen from: `out`, the street's; the furthest he's been the other way since it went over (along the room), how long he's been
 * inside the door seen from out there (s). New (one each time the view's come to), it's by where he is; from there on only by his going out and coming in:
 * asked afresh as it went over, he on his way out and still inside the door, it went straight back */
export interface FrontSide { out: boolean; far: number; in: number }
export const newFrontSide = (): FrontSide => ({ out: false, far: Infinity, in: 0 })
/** a frame (`dt` s) of it, he at `x` along the room, the door at `door` */
export function stepFront(f: FrontSide, x: number, door: number, dt: number) {
  const inside = x < door - CAM_OUT.in
  if (f.far === Infinity) { f.out = !inside; f.far = x; return f.out }
  f.far = f.out ? Math.max(f.far, x) : Math.min(f.far, x)
  f.in = f.out && inside ? f.in + dt : 0
  if (f.out ? inside && (x < f.far - CAM_OUT.gone || f.in > CAM_OUT.wait) : x > Math.max(door - CAM_OUT.out, f.far + CAM_OUT.gone)) { f.out = !f.out; f.far = x; f.in = 0 }
  return f.out
}

/** upstairs: the room there is open to its front like a doll's house (rooms/DormRoom), so it looks in from there (`front`), from further off, and
 * comes round behind him by itself nowhere (its walls would be before it); by hand all the way round, as the view upstairs is (item 1640: the
 * walls between taken away as it goes past them), its own nearest, furthest, lowest and steepest */
export const CAM_UP = { front: Math.PI, arm: 6.6, down: 0.42, near: 3.4, far: 13, low: 0.12, high: 1.25,
  /** what it goes round: him, drawn this much of the way to the room's middle, so more of the room is in the picture */
  middle: 0.3 } as const
export interface UpCam { yaw: number; down: number; want: number }
export const newUpCam = (): UpCam => ({ yaw: CAM_UP.front, down: CAM_UP.down, want: CAM_UP.arm })
/** the player's hand up there: turned `yaw` round and `down`; `want` off him */
export function turnUpCam(c: UpCam, yaw: number, down: number) {
  c.yaw = shortWay(c.yaw + yaw)
  c.down = clamp(c.down + down, CAM_UP.low, CAM_UP.high)
}
export const reachUpCam = (c: UpCam, want: number) => { c.want = clamp(want, CAM_UP.near * 0.94, CAM_UP.far * 1.06) }
