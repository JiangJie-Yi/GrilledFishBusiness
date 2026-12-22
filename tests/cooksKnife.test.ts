import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { cooksKnife, KNIFE_PITCH } from '@/scene/people/cooksKnife'

describe('廚師手裡的刀（第 1829 項）', () => {
  const g = cooksKnife(), p = g.attributes.position, tris = p.count / 3
  const V = (i: number) => new THREE.Vector3().fromBufferAttribute(p, i)
  const key = (v: THREE.Vector3) => v.toArray().map((x) => Math.round(x * 1e5)).join(',')
  it('50～100 面，沒有十二個以上的三角形擠在同一點', () => {
    expect(tris).toBeGreaterThanOrEqual(50)
    expect(tris).toBeLessThanOrEqual(100)
    const at = new Map<string, number>()
    for (let i = 0; i < p.count; i++) at.set(key(V(i)), (at.get(key(V(i))) ?? 0) + 1)
    expect(Math.max(...at.values())).toBeLessThan(12)
  })
  it('刀身和刀柄都是封閉的，每一面朝外', () => {
    // (each edge of it is shared by two faces going opposite ways, the blade and the handle each a closed skin; a closed skin's volume, its faces
    // out, comes out above nothing)
    const edges = new Map<string, number>()
    let volume = 0
    for (let t = 0; t < tris; t++) {
      const c = [V(t * 3), V(t * 3 + 1), V(t * 3 + 2)]
      volume += c[0].dot(c[1].clone().cross(c[2])) / 6
      for (let k = 0; k < 3; k++) { const e = `${key(c[k])}|${key(c[(k + 1) % 3])}`; edges.set(e, (edges.get(e) ?? 0) + 1) }
    }
    const open = [...edges].filter(([e, n]) => n !== 1 || edges.get(e.split('|').reverse().join('|')) !== 1)
    expect(open).toEqual([])
    expect(volume).toBeGreaterThan(0)
  })
  it('切下去的時候，刀刃最低的地方在手心下 0.07（剛好碰到砧板），刀跟離開砧板', () => {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), KNIFE_PITCH)
    let low = Infinity, heel = Infinity
    for (let i = 0; i < p.count; i++) {
      const was = V(i), y = was.clone().applyQuaternion(q).y
      if (was.z < 0.07) continue
      low = Math.min(low, y)
      if (was.z < 0.08) heel = Math.min(heel, y)
    }
    expect(low).toBeLessThan(-0.066)
    expect(low).toBeGreaterThan(-0.0715)
    expect(heel).toBeGreaterThan(low + 0.012)
  })
})
