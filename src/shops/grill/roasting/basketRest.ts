import * as THREE from 'three'
import { BASKET_R, BOWL_CURVE } from './tools'

/** a potato in the basket: where it is and how it's turned, how it's going, and how big a ball it is */
export interface InBasket { node: { position: THREE.Vector3; quaternion: THREE.Quaternion }; body: { v: THREE.Vector3; r: number; live: boolean } | null }

const AXIS = new THREE.Vector3(), END = new THREE.Vector3(), OTHER = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion()
const BALL = [0], ENDS = [1, -1], ROW = [0, 1, -1]
/** a long one's own way, its own x */
const way = (p: InBasket, out: THREE.Vector3) => out.set(1, 0, 0).applyQuaternion(p.node.quaternion)

/** The basket's little physics: each potato is a ball under gravity, resting on the bowl (a paraboloid matching the basket's shape, its floor and
 * rim at its size `k`, its foot at `at`) and pushed apart from its neighbours, so they tumble in, roll down to the middle and heap up. Rolling
 * turns them; friction and damping let them come to rest. (item 1824) A long one (a sweet potato, `long` its end balls' way out from its middle)
 * is a row of balls: it lies on both its ends, and rolls about its own length only (it was one ball too, rolled end over end, and came to rest
 * with an end through the basket's floor and the table's top). `dt` seconds on */
export function settleIn<P extends InBasket>(live: readonly P[], at: THREE.Vector3, k: number, dt: number, long: (p: P) => number) {
  const curve = BOWL_CURVE / k, foot = at.y + 0.03 * k, steps = 4, h = dt / steps
  // (the steps counted by `s`, not `k` (item 1757): item 553's `k`, the basket's size, was shadowed by the step loop's counter, so each frame's
  // first step had the rim at 0 (every piece thrown through the middle to the other side) and the floor rose 3 cm a step: the potatoes jumped
  // 7 cm every frame, never at rest)
  for (let s = 0; s < steps; s++) {
    for (const p of live) {
      const { v, r } = p.body!, pos = p.node.position, l = long(p)
      v.y -= 6 * h
      pos.addScaledVector(v, h)
      let down = false
      for (const e of l ? ENDS : BALL) {
        // the bowl: floor rising toward the rim
        way(p, AXIS)
        END.copy(AXIS).multiplyScalar(l * e).add(pos)
        const dx = END.x - at.x, dz = END.z - at.z, dist = Math.hypot(dx, dz) || 1e-6, slope = 2 * curve * dist
        N.set((-slope * dx) / dist, 1, (-slope * dz) / dist).normalize()
        const deep = foot + curve * dist * dist + r / N.y - END.y
        if (deep > 0) {
          down = true
          // (a long one's end: half of it by lifting it, half by turning it about its middle)
          pos.addScaledVector(N, deep * N.y * (l ? 0.5 : 1))
          if (l) p.node.quaternion.premultiply(Q.setFromAxisAngle(D.set(-AXIS.z, 0, AXIS.x).normalize(), (e * deep * 0.5) / l))
          const vn = v.dot(N)
          if (vn < 0) v.addScaledVector(N, -vn * 1.25)
        }
        // the rim keeps them in
        const wall = BASKET_R * k * 0.9 - r * 0.6
        if (dist > wall) {
          pos.x -= (dx / dist) * (dist - wall)
          pos.z -= (dz / dist) * (dist - wall)
          const out = (v.x * dx + v.z * dz) / dist
          if (out > 0) { v.x -= (dx / dist) * out * 1.3; v.z -= (dz / dist) * out * 1.3 }
        }
      }
      if (!down) continue
      v.multiplyScalar(0.96)
      // roll along the floor
      const speed = Math.hypot(v.x, v.z)
      if (speed > 1e-4) {
        D.set(v.z, 0, -v.x).divideScalar(speed)
        let by = ((speed * h) / r) * 0.6
        if (l) { by *= way(p, AXIS).dot(D); D.copy(AXIS) }
        p.node.quaternion.premultiply(Q.setFromAxisAngle(D, by))
      }
    }
    // potatoes push each other apart, where they're nearest
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], o = live[j], la = long(a), lo = long(o), min = a.body!.r + o.body!.r
      if (a.node.position.distanceTo(o.node.position) >= min + la + lo) continue
      let near = Infinity
      for (const e of la ? ROW : BALL) {
        way(a, END).multiplyScalar(la * e).add(a.node.position)
        for (const f of lo ? ROW : BALL) {
          way(o, OTHER).multiplyScalar(lo * f).add(o.node.position)
          const d = END.distanceTo(OTHER)
          if (d < near) { near = d; D.subVectors(END, OTHER) }
        }
      }
      if (near >= min) continue
      if (near < 1e-6) D.set(1, 0, 0); else D.divideScalar(near)
      const push = (min - near) / 2, rel = a.body!.v.dot(D) - o.body!.v.dot(D)
      a.node.position.addScaledVector(D, push)
      o.node.position.addScaledVector(D, -push)
      if (rel < 0) { a.body!.v.addScaledVector(D, -rel * 0.6); o.body!.v.addScaledVector(D, rel * 0.6) }
    }
  }
  for (const p of live) {
    p.body!.v.multiplyScalar(1 - 0.8 * dt)
    if (p.body!.v.lengthSq() < 0.0004) p.body!.v.multiplyScalar(0.5)
  }
}
