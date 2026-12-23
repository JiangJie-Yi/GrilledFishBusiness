import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { settleIn, type InBasket } from '@/shops/grill/roasting/basketRest'
import { BASKET_R, BOWL_CURVE } from '@/shops/grill/roasting/tools'

// The potatoes in their foil in the bamboo basket (items 583, 1824): a potato's near enough a ball, a sweet potato is long, a row of balls.

type Tuber = InBasket & { long: number; was: THREE.Vector3 }
const K = 0.8, AT = new THREE.Vector3(-1.25, 0.02, 0.69)
/** let go over the basket as Roasting does it: the k-th of those waiting, lying along `yaw` */
const dropped = (k: number, r: number, long: number, yaw = 0.6): Tuber => ({
  node: { position: AT.clone().add(new THREE.Vector3(Math.cos(k * 2.4) * 0.12, 0.3 + (k % 4) * 0.06, Math.sin(k * 2.4) * 0.12)), quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw) },
  body: { v: new THREE.Vector3(0, -0.4, 0), r, live: true }, long, was: new THREE.Vector3(),
})
const potato = (k: number, yaw?: number) => dropped(k, 0.125, 0, yaw)
const sweet = (k: number, yaw?: number) => dropped(k, 0.13, 0.085, yaw)
/** seconds on at `fps`, and how far the last frame moved any of them */
const run = (l: Tuber[], seconds: number, fps = 60) => {
  let moved = 0
  for (let i = 0; i < seconds * fps; i++) {
    for (const p of l) p.was.copy(p.node.position)
    settleIn(l, AT, K, 1 / fps, (p) => p.long)
    moved = Math.max(...l.map((p) => p.was.distanceTo(p.node.position)))
  }
  return moved
}
const balls = (p: Tuber) => (p.long ? [0, 1, -1] : [0]).map((e) => new THREE.Vector3(p.long * e, 0, 0).applyQuaternion(p.node.quaternion).add(p.node.position))
/** how far a ball at `c` is into the basket's floor */
const into = (c: THREE.Vector3, r: number) => {
  let near = Infinity
  // (the floor's nearest point to it, looked for on the way out through it)
  const d = Math.hypot(c.x - AT.x, c.z - AT.z)
  for (let q = Math.max(0, d - r); q <= d + r; q += 0.002) near = Math.min(near, Math.hypot(q - d, AT.y + 0.03 * K + (BOWL_CURVE / K) * q * q - c.y))
  return r - near
}

describe('potatoes come to rest in the basket', () => {
  const heaps: [string, Tuber[]][] = [
    ['one potato', [potato(0)]],
    ['one sweet potato', [sweet(0)]],
    ['a sweet potato let go across the basket\'s side', [sweet(3, 2.1)]],
    ['a potato and a sweet potato', [potato(0), sweet(1)]],
    ['two of each', [potato(0), sweet(1), potato(2, 1.9), sweet(3, 2.4)]],
  ]
  for (const [name, heap] of heaps) it(name, () => {
    const moved = run(heap, 6)
    expect(moved, 'still moving').toBeLessThan(0.0008)
    for (const p of heap) {
      for (const c of balls(p)) {
        expect(into(c, p.body!.r), 'through the basket').toBeLessThan(0.004)
        expect(Math.hypot(c.x - AT.x, c.z - AT.z), 'over the rim').toBeLessThan(BASKET_R * K * 0.9)
      }
      expect(p.node.quaternion.length()).toBeCloseTo(1, 4)
    }
    for (const [i, a] of heap.entries()) for (const o of heap.slice(i + 1)) {
      const near = Math.min(...balls(a).flatMap((x) => balls(o).map((y) => x.distanceTo(y))))
      expect(near, 'one through another').toBeGreaterThan(a.body!.r + o.body!.r - 0.02)
    }
  })
  it('a long one lies on both its ends, never stood on one', () => {
    for (const yaw of [0, 0.7, 1.4, 2.1, 2.8]) for (const k of [0, 1, 2, 3]) {
      const p = sweet(k, yaw)
      run([p], 4)
      const lean = Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(p.node.quaternion).y)
      expect(lean, `let go at ${k}, turned ${yaw}`).toBeLessThan(0.12)
    }
  })
  it('the same at 30 frames a second', () => {
    const l = [potato(0), sweet(1)]
    expect(run(l, 6, 30)).toBeLessThan(0.0015)
    for (const p of l) for (const c of balls(p)) expect(into(c, p.body!.r)).toBeLessThan(0.004)
  })
})
