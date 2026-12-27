/*
 * (item 1692, the owner's 「然後試著長出短臂膀，先從老闆開始」; items 1699, 1700: 「紅圈部份挖空，肩膀要寬一些」, 「留紅圈部份即可」) the
 * owner's short sleeves: the upper arm only, from his shoulder out to about his elbow, its cuff open; his hand floats below it where the game
 * puts it (as it always did). The sleeve swings about his shoulder part of the way toward his hand (a hand held out in front, up over his
 * head, out at the fire: the sleeve lifted that way, as if the arm in it reached there), as far as `most`, and out of his round body (a hand
 * in front of his belly: the sleeve round its side, not into it). Plain numbers, no three.
 */

/** how much of the turn from the sleeve's hang toward his hand it takes (`follow`), at most (`most`, radians); how far its line is kept out
 * of his body at its middle and its cuff (`pad`, metres: 0 its line on his surface; it hangs against his side as made, its line 5 mm
 * inside his round at its middle, so up to 1 cm in is let be); how much a step out from him turns it when it's in him
 * (`push`) and at most how many steps; how fast it goes over to a new way (`ease`, a second's) */
export const SLEEVE = { follow: 0.55, most: 1.4, pad: -0.01, push: 0.25, steps: 8, ease: 10 }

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

/** how far a point is into him, `pad` out from his body counting as in: + in, - clear */
export function into(body: BodyRound, x: number, y: number, z: number, pad: number) {
  const r = roundAt(body, y)
  return r > 0 ? r + pad - Math.hypot(x, z) : -1
}

/** the sleeve this frame: the way down it (unit), the angle it's turned from its hang (radians), how many steps out of him it took, and how
 * deep its middle or cuff still is in him (0: clear) */
export type Aim = { x: number; y: number; z: number; turn: number; pushed: number; deep: number }
export const newAim = (): Aim => ({ x: 0, y: -1, z: 0, turn: 0, pushed: 0, deep: 0 })

/** how deep the sleeve's line from (tx, ty, tz) along (dx, dy, dz) is in him at its middle and its cuff */
function deepOf(body: BodyRound, tx: number, ty: number, tz: number, dx: number, dy: number, dz: number, len: number) {
  let deep = 0
  for (const k of [0.5, 1]) deep = Math.max(deep, into(body, tx + dx * len * k, ty + dy * len * k, tz + dz * len * k, SLEEVE.pad))
  return deep
}

/**
 * The way the sleeve hangs now: from its shoulder (t), its hang as made (a, unit), toward the hand's wrist (w); `len` its length, `body`
 * his round. Turned from `a` toward the wrist by `follow` of the angle between (up to `most`), then stepped out from him (out from his
 * middle at its cuff's height) while its middle or cuff is in him.
 */
export function aimSleeve(tx: number, ty: number, tz: number, ax: number, ay: number, az: number, wx: number, wy: number, wz: number,
  len: number, body: BodyRound, out: Aim) {
  let ux = wx - tx, uy = wy - ty, uz = wz - tz
  const ul = Math.hypot(ux, uy, uz)
  let dx = ax, dy = ay, dz = az
  if (ul > 1e-6) {
    ux /= ul; uy /= ul; uz /= ul
    const cos = Math.max(-1, Math.min(1, ax * ux + ay * uy + az * uz)), th = Math.acos(cos)
    if (th > 1e-4) {
      // (turned in the plane of the hang and the hand: slerp from a toward u by the angle taken)
      const take = Math.min(th * SLEEVE.follow, SLEEVE.most), s = Math.sin(th)
      const k0 = Math.sin(th - take) / s, k1 = Math.sin(take) / s
      dx = ax * k0 + ux * k1; dy = ay * k0 + uy * k1; dz = az * k0 + uz * k1
    }
  }
  let pushed = 0, deep = deepOf(body, tx, ty, tz, dx, dy, dz, len)
  while (deep > 0 && pushed < SLEEVE.steps) {
    // (out from his middle at its cuff, level)
    const cx = tx + dx * len, cz = tz + dz * len, cl = Math.hypot(cx, cz) || 1
    dx += cx / cl * SLEEVE.push; dz += cz / cl * SLEEVE.push
    const l = Math.hypot(dx, dy, dz)
    dx /= l; dy /= l; dz /= l
    pushed++
    deep = deepOf(body, tx, ty, tz, dx, dy, dz, len)
  }
  out.x = dx; out.y = dy; out.z = dz
  out.turn = Math.acos(Math.max(-1, Math.min(1, dx * ax + dy * ay + dz * az)))
  out.pushed = pushed
  out.deep = Math.max(0, deep)
  return out
}

/** (item 1953) an arm bent at its elbow: from the shoulder to the elbow (e), and on from there to the wrist (f, unit) */
export type Elbow = { ex: number; ey: number; ez: number; fx: number; fy: number; fz: number; upper: number; fore: number }
export const newElbow = (): Elbow => ({ ex: 0, ey: 0, ez: 0, fx: 0, fy: 0, fz: 0, upper: 0, fore: 0 })
/**
 * (item 1953, the owner's 「我看客人都要身很長的手來結帳」: nearer the counter now, an arm drawn straight out to the tray was still a pipe) The elbow of an arm that goes
 * `d` along (ux, uy, uz) (unit) from its shoulder to its wrist: `bend` of that off the straight line, out to the figure's own side (`side`, + its left) by `out` and up by the
 * rest of it (up over a counter's edge, as an arm goes in over one), as far along that its two halves are `ratio` to one another (upper to fore: a sleeve's own, either
 * side of its ring)
 */
export function elbowOf(ux: number, uy: number, uz: number, d: number, bend: number, side: number, out: number, ratio: number, to: Elbow) {
  // (the way it's off the line: out and up, less what of that lies along the line)
  const up = Math.sqrt(Math.max(0, 1 - out * out)), along = side * out * ux + up * uy
  let px = side * out - along * ux, py = up - along * uy, pz = -along * uz
  const pl = Math.hypot(px, py, pz) || 1
  px /= pl; py /= pl; pz /= pl
  const q = ratio * ratio, k = Math.abs(1 - q) < 1e-6 ? 0.5 : (-q + Math.sqrt(Math.max(0, q * q - (1 - q) * (bend * bend * (1 - q) - q)))) / (1 - q)
  to.ex = (ux * k + px * bend) * d; to.ey = (uy * k + py * bend) * d; to.ez = (uz * k + pz * bend) * d
  const fx = ux * d - to.ex, fy = uy * d - to.ey, fz = uz * d - to.ez
  to.upper = Math.hypot(to.ex, to.ey, to.ez); to.fore = Math.hypot(fx, fy, fz) || 1
  to.fx = fx / to.fore; to.fy = fy / to.fore; to.fz = fz / to.fore
  return to
}

/**
 * (item 1706, the owner's 「肩膀留意一下，要有連貫感」) How much of a point of the sleeve goes with his body rather than the sleeve, by how far
 * down the sleeve it is from its shoulder (`d`, boss.py's units, along the way it hangs; up into his shoulder is less than 0): the ring its top
 * lies on him by (SLEEVE_TOP: 3 cm and more back up it) all his body's, so it stays on him as the sleeve swings and the join never opens;
 * from just above the sleeve's own first ring down, all the sleeve's; eased between
 */
export const CAP = { on: -0.02, off: -0.006 }
export function capShare(d: number) {
  const t = Math.min(1, Math.max(0, (CAP.off - d) / (CAP.off - CAP.on)))
  return t * t * (3 - 2 * t)
}
