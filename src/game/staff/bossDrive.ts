// The owner walked by the player through his own eyes (item 748, the owner's 「當老闆視角切成第一人稱時，可WASD移動，空白跳躍。」): W and S
// along the way he faces, A and D to turn him (the view's his eyes, turning as he turns: no mouse to look round with there), Space a jump.
// Pure: the 3D (staff/Boss) reads the keys, asks where he may stand (the shop's walk map, his round's line) and moves him.

/** his pace walked forward, stepping back (units a second, his frame's), turning (radians a second), and a jump's spring (world units a
 * second up, as his gravity's world 9 a second a second: a hop of about 0.3 up) */
export const DRIVE = { walk: 1.1, back: 0.55, turn: 2.4, jump: 2.4 }
/** the keys held: forward, turn left, back, turn right */
export type DriveKeys = { w: boolean; a: boolean; s: boolean; d: boolean }
export const noKeys = (k: DriveKeys) => !k.w && !k.a && !k.s && !k.d

/** a frame of it: his new facing (A left, D right: yaw up turns him from +z toward +x), and the step along it (W forward, S back) */
export function driveStep(k: DriveKeys, yaw: number, dt: number): { yaw: number; dx: number; dz: number } {
  const y = yaw + ((k.a ? 1 : 0) - (k.d ? 1 : 0)) * DRIVE.turn * dt
  const along = ((k.w ? DRIVE.walk : 0) - (k.s ? DRIVE.back : 0)) * dt
  return { yaw: y, dx: Math.sin(y) * along, dz: Math.cos(y) * along }
}

// ---- seen from behind him (item 1950, the owner's 「老闆的鏡頭改成第三人稱」): W on into the picture, S out toward it, A and D to its sides, two of
// them between; he turns to it by degrees and sets off as he comes round, and pulls up in a step as they're let go
/** the way the keys would have him go, the camera looking `look` round (his frame's); none held, or only two against each other: null */
export function headingOf(k: DriveKeys, look: number): number | null {
  const on = (k.w ? 1 : 0) - (k.s ? 1 : 0), left = (k.a ? 1 : 0) - (k.d ? 1 : 0)
  return on || left ? look + Math.atan2(left, on) : null
}
/** how he's going: his turn (radians a second) and his pace (units a second) */
export type DriveGo = { spin: number; pace: number }
/** the quickest he turns (radians a second), how directly he turns to it (1/s), how soon he's up to that (1/s); how soon he's walking, and stood */
export const DRIVE_TOWARD = { turn: 8.5, to: 9, spin: 16, start: 7, stop: 11 }
/** a frame of it, toward `want` (null: let go): his new facing and the step along it. Turned from where he's to go he turns first, on the spot,
 * and walks as he comes round to it */
export function driveToward(want: number | null, yaw: number, go: DriveGo, dt: number): { yaw: number; dx: number; dz: number } {
  const D = DRIVE_TOWARD, off = want === null ? 0 : Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw))
  go.spin += (Math.max(-D.turn, Math.min(D.turn, off * D.to)) - go.spin) * (1 - Math.exp(-D.spin * dt))
  // (never on past it)
  let by = go.spin * dt
  if (want === null || by * off <= 0) { if (want === null || Math.abs(off) < 0.01) by = 0 } else if (Math.abs(by) > Math.abs(off)) by = off
  const pace = want === null ? 0 : DRIVE.walk * Math.max(0, Math.min(1, (Math.cos(off) + 0.15) / 1.05))
  go.pace += (pace - go.pace) * (1 - Math.exp(-(pace > go.pace ? D.start : D.stop) * dt))
  const y = yaw + by
  return { yaw: y, dx: Math.sin(y) * go.pace * dt, dz: Math.cos(y) * go.pace * dt }
}

/** from (x, z) by (dx, dz), where `ok` says he may stand: the whole step, else along x or along z alone (sliding along what's in his way,
 * as one walking into a wall at a slant does), else not at all */
export function slide(x: number, z: number, dx: number, dz: number, ok: (x: number, z: number) => boolean): [number, number] {
  if (ok(x + dx, z + dz)) return [x + dx, z + dz]
  if (dx && ok(x + dx, z)) return [x + dx, z]
  if (dz && ok(x, z + dz)) return [x, z + dz]
  return [x, z]
}

/** on his feet (on the floor, not already up in a jump or coming down from one): may jump */
export const canJump = (y: number, ground: number, vy: number) => Math.abs(y - ground) < 0.005 && Math.abs(vy) < 1e-3
