/*
 * (item 1692, the owner's 「然後試著長出短臂膀，先從老闆開始」) a short arm from a shoulder to a hand put anywhere: the hand's where the game
 * puts it (as it always was, a mitten floating at his side), the arm follows. Two parts the same length, upper arm and forearm; its elbow
 * in the plane through the shoulder and the wrist that's turned least from out to his side and a little back (as an arm hangs and bends),
 * turned further round only as far as keeps the elbow and the forearm out of his round body; past its length the arm straight, drawn that
 * much longer down its line (a cartoon's, as round as ever: the hands reach as far as they did with none). Plain numbers, no three.
 */

/** the elbow's way (`pole`: out to his side (x, by `side`), down, back); the turns round the shoulder-wrist line tried (radians from the
 * pole); how much further out of that line than its two halves would put it the elbow's tried (`out`, metres: past its reach, or round his
 * belly, the arm drawn longer down each part's line, as round as ever); how far its forearm's line is kept out of his body (`fore`, of its
 * radius: the elbow's line may touch him, its inside against his side as an arm hangs); what a turn off the pole, a reach out (past the
 * bend it's given, `bent`) and a change from the last frame weigh against a metre in him; and how fast the elbow goes over to a new place (`ease`, a second's) */
export const ARM = {
  pole: [0.8, -0.15, -0.55] as const,
  tries: [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.5, -1.5] as const,
  out: [0, 0.03, 0.06, 0.09, 0.12, 0.16, 0.2] as const,
  fore: 0.5,
  offPole: 0.002,
  reachOut: 0.02,
  /** (reached past its length, the elbow still a little out to his side and back, not a pole: as much as `bent` of the arm's reach past
   * its length, up to `most` out; a hand in front of his chest held with its elbow out, as an arm holds a thing) */
  bent: 0.18,
  most: 0.06,
  fromWas: 0.004,
  ease: 12,
}

/** his body's round as it goes up him: pairs of (height, radius) up it, heights rising */
export type BodyRound = readonly number[]

/** his body's radius at height `y` (0 off its top or under its foot) */
export function roundAt(body: BodyRound, y: number) {
  const n = body.length / 2
  if (n < 2 || y < body[0] || y > body[(n - 1) * 2]) return 0
  for (let i = 1; i < n; i++) {
    const y1 = body[i * 2]
    if (y <= y1) {
      const y0 = body[i * 2 - 2], r0 = body[i * 2 - 1], r1 = body[i * 2 + 1]
      return y1 > y0 ? r0 + (r1 - r0) * (y - y0) / (y1 - y0) : Math.max(r0, r1)
    }
  }
  return body[(n - 1) * 2 + 1]
}

/** how far a point of the arm's line is into him, `pad` out from his body counting as in: + in, - clear */
export function into(body: BodyRound, x: number, y: number, z: number, pad: number) {
  const r = roundAt(body, y)
  return r > 0 ? r + pad - Math.hypot(x, z) : -1
}

/** the arm this frame: its elbow, how much longer each part's drawn than made (1: as made), the turn of its bend round the shoulder-wrist
 * line and how far out it is, and how deep into him its elbow and forearm are (0: clear) */
export type Reach = { ex: number; ey: number; ez: number; up: number; fore: number; turn: number; out: number; deep: number }
export const newReach = (): Reach => ({ ex: 0, ey: 0, ez: 0, up: 1, fore: 1, turn: 0, out: 0, deep: 0 })

const V = new Float64Array(12)
/** where down the forearm it's looked at, from the elbow (as well as the elbow itself), and how much of its `fore` round each is kept off
 * him (by the wrist only its line: a hand held to his chest, a book or a cup, has its wrist at him) */
const ALONG = [1 / 3, 2 / 3] as const, PADS = [1, 0] as const

/** the elbow for a turn `t` round the line and `h` out of it (into V[6..8]), and how deep that arm is in him */
function elbowAt(sx: number, sy: number, sz: number, tx: number, ty: number, tz: number, d: number, h: number, t: number, body: BodyRound, round: number) {
  const dx = V[0], dy = V[1], dz = V[2], px = V[3], py = V[4], pz = V[5]
  // (the pole's way out of the line, turned round it by t: p cos t + (dir x p) sin t)
  const c = Math.cos(t), s = Math.sin(t)
  const qx = px * c + (dy * pz - dz * py) * s, qy = py * c + (dz * px - dx * pz) * s, qz = pz * c + (dx * py - dy * px) * s
  const ex = sx + dx * d * 0.5 + qx * h, ey = sy + dy * d * 0.5 + qy * h, ez = sz + dz * d * 0.5 + qz * h
  V[6] = ex; V[7] = ey; V[8] = ez
  // (the elbow's line may lie against him; the forearm's kept off him by part of its round. The upper arm's start is in him at his
  // shoulder, as made)
  let deep = Math.max(0, into(body, ex, ey, ez, 0))
  for (let i = 0; i < ALONG.length; i++) {
    const k = ALONG[i]
    deep += Math.max(0, into(body, ex + (tx - ex) * k, ey + (ty - ey) * k, ez + (tz - ez) * k, round * ARM.fore * PADS[i]))
  }
  return deep
}

/**
 * The arm of the shoulder at s to the wrist at w (his frame), `length` long from shoulder to wrist as made (its two parts each half), on his
 * `side` (-1 his left, +1 his right), `round` its radius, last frame's turn and reach out `was` ([turn, out]) and `dt` since: into `out`.
 */
export function reach(sx: number, sy: number, sz: number, wx: number, wy: number, wz: number, length: number, side: number, round: number,
  body: BodyRound, was: readonly [number, number], dt: number, out: Reach): Reach {
  let dx = wx - sx, dy = wy - sy, dz = wz - sz
  const d = Math.hypot(dx, dy, dz)
  if (d < 1e-6) { dx = 0; dy = -1; dz = 0 } else { dx /= d; dy /= d; dz /= d }
  V[0] = dx; V[1] = dy; V[2] = dz
  // (the pole's way, square to the line)
  let px: number = ARM.pole[0] * side, py: number = ARM.pole[1], pz: number = ARM.pole[2]
  const along = px * dx + py * dy + pz * dz
  px -= dx * along; py -= dy * along; pz -= dz * along
  let pl = Math.hypot(px, py, pz)
  if (pl < 1e-4) { px = 0; py = 0; pz = -1; pl = 1 }
  V[3] = px / pl; V[4] = py / pl; V[5] = pz / pl
  const half = length / 2
  // (how far out of the line its two halves as made put the elbow: none, straight, past its reach)
  const h0 = d >= length ? 0 : Math.sqrt(Math.max(0, half * half - d * d / 4))
  // (and how far out it's let bend reached past its length)
  const give = Math.min(ARM.most, Math.max(0, d - length) * ARM.bent)
  let bt = was[0], bo = was[1], cost = Infinity
  for (const t of ARM.tries) {
    for (const o of ARM.out) {
      const deep = elbowAt(sx, sy, sz, wx, wy, wz, d, h0 + o, t, body, round)
      const c = deep + Math.abs(t) * ARM.offPole + Math.abs(o - give) * ARM.reachOut + (Math.abs(t - was[0]) + Math.abs(o - was[1])) * ARM.fromWas
      if (c < cost) { cost = c; bt = t; bo = o }
      // (no need to reach further out at this turn once it's clear, past the bend it's given)
      if (deep === 0 && o >= give) break
    }
  }
  const k = Math.min(1, Math.max(0, dt) * ARM.ease)
  out.turn = was[0] + (bt - was[0]) * k
  out.out = was[1] + (bo - was[1]) * k
  out.deep = elbowAt(sx, sy, sz, wx, wy, wz, d, h0 + out.out, out.turn, body, round)
  out.ex = V[6]; out.ey = V[7]; out.ez = V[8]
  out.up = Math.hypot(out.ex - sx, out.ey - sy, out.ez - sz) / half
  out.fore = Math.hypot(wx - out.ex, wy - out.ey, wz - out.ez) / half
  // (its parts never drawn shorter than made: a hand at the shoulder folds the arm, it doesn't shrink it)
  out.up = Math.max(1, out.up)
  out.fore = Math.max(1, out.fore)
  return out
}
