import * as THREE from 'three'

/**
 * (item 1473, the owner's 「運鏡」: the camera work as a cameraman would do it) How the camera flies from one view to the next (app/Scene's
 * homing), as a crane is moved:
 * - its time by how far it goes (`flightSeconds`: FLY_MIN for a step to the next part of the room, FLY_MAX across the shop; the owner's
 *   0.8 to 1 s), where every flight took the same 0.9 s, a hop of two metres as a flight of twenty-four;
 * - its path lifted a little in the middle (a crane's arc, LIFT of how far it goes over the floor, LIFT_MAX at most), where it went in a
 *   straight line through the room at the lamps' height;
 * - eased off gently and set down long (POS_EASE: its speed's peak before the middle, a long soft landing), the look turning a little ahead
 *   of the move (LOOK_EASE, anticipation) and going a hair past what it turns to before it settles (`settle`, follow-through);
 * - the lens changed with the move, there when the camera is (it was eased on its own, and settled up to half a second after the camera
 *   had stopped);
 * - a view chosen in the middle of a flight carried on from the way and the speed it was going (a term that fades out over the new
 *   flight), not stopped dead and started again from rest.
 */
export const FLY_MIN = 0.8, FLY_MAX = 1
/** the arc's height in the middle, of how far the camera goes over the floor, and its most (world units) */
export const LIFT = 0.1, LIFT_MAX = 2
/** how much of the speed it had when a new view was chosen it carries on with */
export const CARRY = 0.6
/** how far past what it turns to the look goes before it settles: of how far the look moves, and its most (world units) */
export const OVERSHOOT = 0.012, OVERSHOOT_MAX = 0.05
/** how far ahead of the camera's move the look's is (it's done turning by 1 / LOOK_LEAD of the flight, the camera still landing) */
export const LOOK_LEAD = 1.12
/** the most of a flight one frame moves it on (seconds): a long frame (the one a view is chosen on, and others while the HUD and the
 * panels redraw: 0.15 to 0.45 s on the dev page, the bench's slowest) taken whole moved the camera that much of the way at once, past
 * the slow start or a good part of the way; held to this, the camera waits the stall out and carries on from where it was (the flight
 * longer by the stall, its path the same) */
export const STEP_MAX = 1 / 20

/** how long (seconds) a flight takes, by how far it goes (world units: the camera's move, or the look's, a little less, if that's more) */
export function flightSeconds(travel: number) {
  return THREE.MathUtils.clamp(0.74 + 0.11 * Math.log(1 + Math.max(0, travel) / 1.5), FLY_MIN, FLY_MAX)
}

/** an easing curve as CSS's cubic-bezier(x1, y1, x2, y2): how far along (y) at a share of the time (x, 0..1) */
export function bezierEase(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const xOf = (s: number) => ((ax * s + bx) * s + cx) * s
  const slope = (s: number) => (3 * ax * s + 2 * bx) * s + cx
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    // (the curve's own parameter at time x: Newton's steps, and halving the interval should they not close in)
    let s = x
    for (let i = 0; i < 8; i++) {
      const e = xOf(s) - x, d = slope(s)
      if (Math.abs(e) < 1e-7) break
      if (Math.abs(d) < 1e-6) { s = -1; break }
      s -= e / d
      if (s < 0 || s > 1) { s = -1; break }
    }
    if (s < 0 || Math.abs(xOf(s) - x) > 1e-5) {
      let lo = 0, hi = 1
      s = x
      for (let i = 0; i < 40; i++) {
        if (xOf(s) < x) lo = s
        else hi = s
        s = (lo + hi) / 2
      }
    }
    return ((ay * s + by) * s + cy) * s
  }
}
/** the camera's move: off gently, its speed's peak before the middle, a long soft landing */
export const POS_EASE = bezierEase(0.45, 0.05, 0.2, 1)
/** the look's: off a little sooner, there a little sooner (and sooner still: LOOK_LEAD) */
export const LOOK_EASE = bezierEase(0.3, 0, 0.18, 1)
/** where in the flight the look's follow-through begins */
const SETTLE_FROM = 0.65
/** the look's follow-through, 0..1: none till SETTLE_FROM of the flight, its most half way from there to the end, none and still at its end */
export const settle = (u: number) => (u <= SETTLE_FROM || u >= 1 ? 0 : Math.sin((Math.PI * (u - SETTLE_FROM)) / (1 - SETTLE_FROM)) ** 2)
/** how far along its way the look is, `u` (0..1) of the way through a flight, `past` its follow-through's share */
export const lookAlong = (u: number, past: number) => LOOK_EASE(Math.min(1, u * LOOK_LEAD)) + past * settle(u)

/** a flight from where the camera is to a view: made once and started again for each (nothing made as it flies) */
export class CamFlight {
  readonly from = new THREE.Vector3()
  readonly to = new THREE.Vector3()
  readonly fromLook = new THREE.Vector3()
  readonly toLook = new THREE.Vector3()
  /** the speed (world units a second) it carries on with, the camera's and the look's */
  readonly carry = new THREE.Vector3()
  readonly carryLook = new THREE.Vector3()
  fromFov = 40
  toFov = 40
  seconds = FLY_MIN
  lift = 0
  /** how far past the look goes, of how far it moves */
  past = 0
  t = 0
  /** from `pos` looking at `look` through a `fov` lens, to `toPos` looking at `toLook` through `toFov`; `vPos`, `vLook` the speed it was
   * going (a view chosen in the middle of a flight), none if it was still */
  start(pos: THREE.Vector3, look: THREE.Vector3, fov: number, toPos: THREE.Vector3, toLook: THREE.Vector3, toFov: number,
    vPos?: THREE.Vector3 | null, vLook?: THREE.Vector3 | null) {
    this.from.copy(pos)
    this.to.copy(toPos)
    this.fromLook.copy(look)
    this.toLook.copy(toLook)
    this.fromFov = fov
    this.toFov = toFov
    if (vPos) this.carry.copy(vPos).multiplyScalar(CARRY)
    else this.carry.set(0, 0, 0)
    if (vLook) this.carryLook.copy(vLook).multiplyScalar(CARRY)
    else this.carryLook.set(0, 0, 0)
    const lookTravel = look.distanceTo(toLook)
    this.seconds = flightSeconds(Math.max(pos.distanceTo(toPos), 0.7 * lookTravel))
    this.lift = Math.min(LIFT_MAX, LIFT * Math.hypot(toPos.x - pos.x, toPos.z - pos.z))
    this.past = lookTravel > 1e-6 ? Math.min(OVERSHOOT, OVERSHOOT_MAX / lookTravel) : 0
    this.t = 0
    return this
  }
  /** whether there's anywhere to go: not already there, still, through the same lens */
  get still() {
    return this.from.distanceToSquared(this.to) < 1e-6 && this.fromLook.distanceToSquared(this.toLook) < 1e-6 && Math.abs(this.fromFov - this.toFov) < 0.01
      && this.carry.lengthSq() < 1e-6 && this.carryLook.lengthSq() < 1e-6
  }
  get done() {
    return this.t >= this.seconds
  }
  /** where the camera is and what it looks at, `u` (0..1) of the way through (written into `pos` and `look`); the lens it has then */
  at(u: number, pos: THREE.Vector3, look: THREE.Vector3) {
    const k = THREE.MathUtils.clamp(u, 0, 1)
    const e = POS_EASE(k), l = lookAlong(k, this.past)
    // (the speed carried on with: all of it at the start, fading out, none and still by the end)
    const h = k * (1 - k) ** 2 * this.seconds
    pos.lerpVectors(this.from, this.to, e).addScaledVector(this.carry, h)
    pos.y += this.lift * 4 * e * (1 - e)
    look.lerpVectors(this.fromLook, this.toLook, l).addScaledVector(this.carryLook, h)
    return this.fromFov + (this.toFov - this.fromFov) * e
  }
  /** moved on `dt` seconds: as `at` */
  step(dt: number, pos: THREE.Vector3, look: THREE.Vector3) {
    this.t = Math.min(this.seconds, this.t + THREE.MathUtils.clamp(dt, 0, STEP_MAX))
    return this.at(this.t / this.seconds, pos, look)
  }
  /** straight to its end */
  finish(pos: THREE.Vector3, look: THREE.Vector3) {
    this.t = this.seconds
    return this.at(1, pos, look)
  }
}
