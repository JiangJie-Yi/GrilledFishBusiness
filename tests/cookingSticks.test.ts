import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { cookingSticks, STICKS_LONG } from '@/scene/people/cookingSticks'

describe('廚師手裡的長筷（第 1829 項）', () => {
  const g = cookingSticks(), p = g.attributes.position, tris = p.count / 3
  const V = (i: number) => new THREE.Vector3().fromBufferAttribute(p, i)
  const key = (v: THREE.Vector3) => v.toArray().map((x) => Math.round(x * 1e6)).join(',')
  it('兩根加起來不到 50 面，都是封閉的、每一面朝外', () => {
    expect(tris).toBeLessThan(50)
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
  it('筷尖在手前面 STICKS_LONG 的地方併攏，手這一端分開', () => {
    const tip = [], butt = []
    for (let i = 0; i < p.count; i++) (V(i).z > 0 ? tip : butt).push(V(i))
    expect(tip.every((v) => Math.abs(v.z - STICKS_LONG) < 1e-6 && Math.abs(v.x) < 0.01)).toBe(true)
    expect(Math.min(...butt.map((v) => Math.abs(v.x)))).toBeGreaterThan(0.005)
  })
})
