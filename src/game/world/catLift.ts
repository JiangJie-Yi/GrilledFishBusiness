/**
 * (Item 1376, the owner's 「野貓可以手動拖曳，cursor會呈現手的符號」「就是另外設計過的那種」「可以把貓拎起來」) A stray cat on the street before
 * the shop taken up by its scruff in the player's hand (guestbar/strayCat), carried hanging from it, and let down again. Pure: where the hand
 * can hold it (over the earth it walks on, with room round it for its body hanging below: holdAt; under the pointer, at the hand's height
 * or a little higher or lower along the pointer's ray: onRay; the pointer under where it can hang, kept as far from the eye: besideRay;
 * the pointer over where it can't be, the nearest to it as the player sees it: nearestSeen), where it comes down (where it's let go,
 * or the nearest point it can stand: dropAt), how it swings from the hand (a pendulum: swingStep), and its way on from where it's put down
 * (back onto its own way where it's nearest, the stops still ahead of it kept: rejoin). The floor's frame, the street's
 * (game/world/strayCats).
 */
import type { CatPoint } from './strayCats'

/** a test of the ground at a point (the floor's frame): whether a cat can stand there */
export type CatGround = (x: number, z: number) => boolean
/** how far round a point the ground has to be as a cat can stand on, for it to be held over it or put down there: its body hanging under
 * the hand, its feet under it as it's put down (the floor's units) */
export const LIFT_ROOM = 0.09
/** how far from where it's let go it can be put down at most, and how finely that's looked for (the floor's units) */
export const DROP_REACH = 2.5, DROP_STEP = 0.03
/** how finely the straight from where it's held to where the hand's going is looked along for the ground giving out (the floor's units) */
const HOLD_STEP = 0.02
/** its scruff's height over the ground under it as it's held, at least (its paws and its tail's tip clear of the ground as it hangs) and
 * at most (the floor's units) */
export const HOLD_LOW = 0.56, HOLD_HIGH = 0.95
/** (onRay) how finely the pointer's ray is looked along (the floor's units, over the ground), how far out at most, and in how many steps */
const RAY_STEP = 0.03, RAY_FAR = 60, RAY_MOST = 400
/** (nearestSeen) how many ways out from the pointer it's looked along on the screen, how far apart (pixels) and how far at most */
export const SEEN_RAYS = 16, SEEN_STEP = 6, SEEN_FAR = 480

/** whether a cat can be held over p, or put down there: the ground as it can stand on there and `room` round it (eight ways) */
export function roomAt(ok: CatGround, p: CatPoint, room = LIFT_ROOM): boolean {
  if (!ok(p.x, p.z)) return false
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    if (!ok(p.x + room * Math.cos(a), p.z + room * Math.sin(a))) return false
  }
  return true
}

/** where it comes down let go over p: there, if it has room; else the nearest point that has, looked for in rings round p (DROP_STEP apart,
 * out to `reach`); none within that */
export function dropAt(ok: CatGround, p: CatPoint, room = LIFT_ROOM, reach = DROP_REACH, step = DROP_STEP): CatPoint | null {
  if (roomAt(ok, p, room)) return { x: p.x, z: p.z }
  for (let r = step; r <= reach + 1e-9; r += step) {
    const n = Math.max(8, Math.ceil((2 * Math.PI * r) / step))
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n, q = { x: p.x + r * Math.cos(a), z: p.z + r * Math.sin(a) }
      // (the point itself first: most of what's looked at fails there, before its room round it's looked at)
      if (ok(q.x, q.z) && roomAt(ok, q, room)) return q
    }
  }
  return null
}

/** what a straight looked along came to (reach): where it keeps room to, and how far along (1 all the way); three kept (holdAt's way on and
 * its two slides), and the point looked at, written over each time (none made new each frame it's carried) */
type Reach = { p: CatPoint; k: number }
const R0: Reach = { p: { x: 0, z: 0 }, k: 0 }, R1: Reach = { p: { x: 0, z: 0 }, k: 0 }, R2: Reach = { p: { x: 0, z: 0 }, k: 0 }
const AT: CatPoint = { x: 0, z: 0 }, TO1: CatPoint = { x: 0, z: 0 }, TO2: CatPoint = { x: 0, z: 0 }

/** how far along the straight from `from` toward `to` it keeps room all the way (looked at every HOLD_STEP, then to within a few millimetres
 * of where it gives out), into `out` */
function reach(ok: CatGround, from: CatPoint, to: CatPoint, room: number, out: Reach): Reach {
  const fx = from.x, fz = from.z, dx = to.x - fx, dz = to.z - fz, len = Math.hypot(dx, dz)
  out.p.x = to.x; out.p.z = to.z; out.k = 1
  if (len < 1e-9) return out
  const n = Math.max(1, Math.ceil(len / HOLD_STEP))
  let lo = 0
  for (let i = 1; i <= n; i++) {
    const k = i / n
    AT.x = fx + dx * k; AT.z = fz + dz * k
    if (!roomAt(ok, AT, room)) {
      let hi = k
      for (let j = 0; j < 6; j++) {
        const mid = (lo + hi) / 2
        AT.x = fx + dx * mid; AT.z = fz + dz * mid
        if (roomAt(ok, AT, room)) lo = mid
        else hi = mid
      }
      out.p.x = fx + dx * lo; out.p.z = fz + dz * lo; out.k = lo
      return out
    }
    lo = k
  }
  return out
}

/** where the hand holds it as it's carried toward `to` from where it's held (`from`, with room): there, if it has room all the way; else
 * stopped where the ground gives out (a wall, the gravel, a pot), and slid on along that edge as far as it goes (the nearer to `to` of
 * keeping its z or its x from there). Held where it has no room (taken up off the lids, under the eave), it's let go to the nearest point
 * that has (dropAt) before it's carried. Into `out` (a new point if none's given) */
export function holdAt(ok: CatGround, from: CatPoint, to: CatPoint, room = LIFT_ROOM, out: CatPoint = { x: 0, z: 0 }): CatPoint {
  const tx = to.x, tz = to.z
  const r = reach(ok, from, to, room, R0)
  if (r.k < 1) {
    TO1.x = tx; TO1.z = r.p.z
    TO2.x = r.p.x; TO2.z = tz
    const ax = reach(ok, r.p, TO1, room, R1).p, az = reach(ok, r.p, TO2, room, R2).p
    const p = Math.hypot(tx - ax.x, tz - ax.z) <= Math.hypot(tx - az.x, tz - az.z) ? ax : az
    out.x = p.x; out.z = p.z
  } else { out.x = r.p.x; out.z = r.p.z }
  return out
}

/** the pointer's ray (the floor's frame): where it's from (the eye) and which way it goes (a unit) */
export type CatRay = { ox: number; oy: number; oz: number; dx: number; dy: number; dz: number }
/** where it's held: its scruff's place (the floor's frame: x, z, and its height y) */
export type HeldPoint = { x: number; y: number; z: number }
const HP: CatPoint = { x: 0, z: 0 }
/**
 * (item 1376) where along the pointer's ray it can be held (the hand's height under the pointer over where it can't be: the street seen
 * low, that's far out over the road, the ray over the earth it walks on a little higher): its scruff on the ray between `low` and `high`
 * over the ground under it (`ground`'s height), over ground with room round it; the nearest such to where it's held (`near`: no jumping
 * across what's between), into `out`; none (false)
 */
export function onRay(ok: CatGround, ground: (x: number, z: number) => number, ray: CatRay, near: CatPoint, out: HeldPoint,
  low = HOLD_LOW, high = HOLD_HIGH, room = LIFT_ROOM): boolean {
  const { ox, oy, oz, dx, dy, dz } = ray, g0 = ground(near.x, near.z)
  // (the stretch of the ray between those heights over the ground where it's held (a little past them both: the ground isn't flat
  // everywhere), each point of it then looked at over the ground under it)
  let t0 = 0, t1 = RAY_FAR
  if (dy < -1e-6) { t0 = (oy - (g0 + high + 0.1)) / -dy; t1 = (oy - (g0 + low - 0.1)) / -dy }
  else if (dy > 1e-6) { t0 = (g0 + low - 0.1 - oy) / dy; t1 = (g0 + high + 0.1 - oy) / dy }
  t0 = Math.max(0, t0); t1 = Math.min(RAY_FAR, t1)
  if (t1 < t0) return false
  const n = Math.max(1, Math.min(RAY_MOST, Math.ceil(((t1 - t0) * Math.hypot(dx, dz)) / RAY_STEP)))
  let best = Infinity
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n
    HP.x = ox + t * dx; HP.z = oz + t * dz
    const y = oy + t * dy, h = y - ground(HP.x, HP.z), d = Math.hypot(HP.x - near.x, HP.z - near.z)
    if (h < low || h > high || d >= best || !roomAt(ok, HP, room)) continue
    best = d; out.x = HP.x; out.y = y; out.z = HP.z
  }
  return best < Infinity
}
/**
 * (item 1376) the pointer under where it can hang (pressed on its body, near the ground): kept as far from the eye as it's held (on the
 * upright plane through `near` square to the eye: along after the pointer, not drawn in toward the eye to be lower on the screen), its
 * scruff at `low` over the ground there; into `out`, if it can be held there (false: it can't, or the pointer isn't under where it can hang)
 */
export function besideRay(ok: CatGround, ground: (x: number, z: number) => number, ray: CatRay, near: CatPoint, out: HeldPoint,
  low = HOLD_LOW, room = LIFT_ROOM): boolean {
  let nx = near.x - ray.ox, nz = near.z - ray.oz
  const nl = Math.hypot(nx, nz)
  if (nl < 1e-6) return false
  nx /= nl; nz /= nl
  const dn = ray.dx * nx + ray.dz * nz
  if (dn < 1e-6) return false
  const t = ((near.x - ray.ox) * nx + (near.z - ray.oz) * nz) / dn
  HP.x = ray.ox + t * ray.dx; HP.z = ray.oz + t * ray.dz
  const g = ground(HP.x, HP.z)
  if (ray.oy + t * ray.dy - g >= low || !roomAt(ok, HP, room)) return false
  out.x = HP.x; out.y = g + low; out.z = HP.z
  return true
}

/** the place under a point of the screen (`sx`, `sy`: the page's pixels) at the hand's height (the floor's frame), into `out`: none (false) if
 * that's off the hand's height (over the horizon) or too far out to be held */
export type Unseen = (sx: number, sy: number, out: CatPoint) => boolean
const Q: CatPoint = { x: 0, z: 0 }
/**
 * (item 1376) where it's to be held with the pointer at `aim` (the screen's): the place under the pointer at the hand's height (`unseen`),
 * if it can be held there (room round it); else the one nearest the pointer on the screen it can be (looked along SEEN_RAYS ways out from
 * the pointer, a SEEN_STEP at a time, to within a pixel of where it can: as the player sees it, whatever way they look at the street: seen
 * low, a step down the screen is a long way out toward the road), into `out`; none within SEEN_FAR (false). The hand's carried on to it
 * over the ground (holdAt): never across what it can't be held over
 */
export function nearestSeen(ok: CatGround, aim: readonly [number, number], unseen: Unseen, out: CatPoint, room = LIFT_ROOM): boolean {
  if (unseen(aim[0], aim[1], Q) && roomAt(ok, Q, room)) { out.x = Q.x; out.z = Q.z; return true }
  let far = SEEN_FAR, found = false
  for (let i = 0; i < SEEN_RAYS; i++) {
    const a = (2 * Math.PI * i) / SEEN_RAYS, dx = Math.cos(a), dy = Math.sin(a)
    // (on a step past the nearest found so far: where it can first be held this way may be just short of that)
    let lo = 0
    for (let d = SEEN_STEP; d - SEEN_STEP < far; d += SEEN_STEP) {
      if (unseen(aim[0] + dx * d, aim[1] + dy * d, Q) && roomAt(ok, Q, room)) {
        // (back in to where it can first be held that way, to within a fraction of a pixel)
        let hi = d, qx = Q.x, qz = Q.z
        for (let j = 0; j < 5; j++) {
          const m = (lo + hi) / 2
          if (unseen(aim[0] + dx * m, aim[1] + dy * m, Q) && roomAt(ok, Q, room)) { hi = m; qx = Q.x; qz = Q.z }
          else lo = m
        }
        if (hi < far) { far = hi; out.x = qx; out.z = qz; found = true }
        break
      }
      lo = d
    }
  }
  return found
}

/** its swing hanging from the hand, one way (its pitch, its front up or down; or its roll, to one side): how far it is from where it'd hang
 * (rad) and how fast it's going (rad/s) */
export type Swing = { a: number; v: number }
/** gravity (the floor's units a second, a second), and its swing as a pendulum: how quick (rad/s: a cat's body, the hand at its scruff
 * some 14 cm above where its weight is, swings to and fro in about 0.74 s) and how soon it settles (its damping ratio: a few swings, a cat
 * stiffening as it swings); the most of the hand's acceleration it hangs back from (a flick of the pointer stops dead: some 25 degrees) */
export const G = 9.8, SWING_W = 8.5, SWING_Z = 0.22, SWING_ACC = 4.5
/** (item 1376) its swing a step on (`dt` s): hanging at `rest` (rad) with the hand still, it hangs back from where the hand's speeding to,
 * as far as that is to gravity (`acc`, the hand's acceleration that way, the floor's units/s²: as a pendulum's bob does), and swings to and
 * fro about there till it settles; worked in steps of at most 1/120 s */
export function swingStep(s: Swing, acc: number, dt: number, rest = 0, w = SWING_W, z = SWING_Z) {
  const to = rest - Math.atan(Math.max(-SWING_ACC, Math.min(SWING_ACC, acc)) / G)
  let left = Math.max(0, dt)
  while (left > 1e-9) {
    const h = Math.min(left, 1 / 120)
    s.v += (-w * w * (s.a - to) - 2 * z * w * s.v) * h
    s.a += s.v * h
    left -= h
  }
}

/** how finely what's left of its way is looked along for where to join it, and the straight to there for the ground (the floor's units) */
const JOIN_STEP = 0.1, CLEAR_STEP = 0.05

/** (item 1376) back onto its way from where it's put down (`p`): what's left of it from `s` on, joined at its nearest point that it can walk
 * to straight from p over ground it can stand on (`ok`; none, or none clear: the nearest), on along it from there. Its stops still ahead of
 * that point (from the visit's `next`) at their lengths along the new way, and the first of those (the visit's stops on from it are these) */
export function rejoin(pts: readonly CatPoint[], s: number, stopAt: readonly number[], next: number, p: CatPoint, ok?: CatGround):
  { pts: CatPoint[]; stopAt: number[]; first: number } {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
  const total = cum[cum.length - 1]
  const at = (d: number): CatPoint => {
    let i = 1
    while (i < pts.length - 1 && cum[i] < d) i++
    const l = cum[i] - cum[i - 1] || 1e-9, k = Math.min(1, Math.max(0, (d - cum[i - 1]) / l))
    return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k }
  }
  const clear = (q: CatPoint) => {
    if (!ok) return true
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / CLEAR_STEP)
    for (let i = 1; i < n; i++) if (!ok(p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n)) return false
    return true
  }
  const from = Math.min(total, Math.max(0, s))
  let best = from, far = Infinity, bestClear = from, farClear = Infinity
  for (let d = from; ; d = Math.min(total, d + JOIN_STEP)) {
    const q = at(d), dd = Math.hypot(q.x - p.x, q.z - p.z)
    if (dd < far) { far = dd; best = d }
    if (dd < farClear && clear(q)) { farClear = dd; bestClear = d }
    if (d >= total) break
  }
  const join = farClear < Infinity ? bestClear : best
  const q = at(join), d0 = Math.hypot(q.x - p.x, q.z - p.z)
  let i = 1
  while (i < pts.length && cum[i] <= join + 1e-9) i++
  const out: CatPoint[] = [{ x: p.x, z: p.z }]
  if (d0 > 1e-6) out.push(q)
  for (; i < pts.length; i++) {
    const l = out[out.length - 1]
    if (Math.hypot(pts[i].x - l.x, pts[i].z - l.z) > 1e-6) out.push({ x: pts[i].x, z: pts[i].z })
  }
  if (out.length < 2) out.push({ x: q.x, z: q.z + 1e-3 })
  let first = stopAt.length
  for (let k = Math.max(0, next); k < stopAt.length; k++) if (stopAt[k] > join + 1e-6) { first = k; break }
  return { pts: out, stopAt: stopAt.slice(first).map((a) => a - join + d0), first }
}
