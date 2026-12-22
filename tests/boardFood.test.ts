import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { boardFood } from '@/scene/people/boardFood'
import { BATTER, BOWL, COATED, HEAP, LOG, POTATO, PRAWN, PREP_BOWL, PREP_PIECES, ROW, SHRIMP, SKIN, SLAB, SLICE, YAM } from '@/game/staff/prepWork'

describe('三廚砧板上的料（第 1829 項）', () => {
  const food = boardFood()
  const V = (g: THREE.BufferGeometry, i: number) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, i)
  const key = (v: THREE.Vector3) => v.toArray().map((x) => Math.round(x * 1e5)).join(',')
  const tris = (g: THREE.BufferGeometry) => g.attributes.position.count / 3
  const box = (i: number) => { food[i].geo.computeBoundingBox(); return food[i].geo.boundingBox! }

  it('每一塊都有，不多不少', () => {
    expect(food).toHaveLength(PREP_PIECES)
    for (const f of food) expect(tris(f.geo)).toBeGreaterThan(0)
  })
  it('面數少：單一塊不超過 150，全部加起來不到 1,600；沒有十二個以上的三角形擠在同一點', () => {
    food.forEach((f, i) => {
      if (i !== COATED) expect(tris(f.geo), `#${i}`).toBeLessThanOrEqual(i === HEAP ? 11 * 12 : 150)
      const at = new Map<string, number>()
      for (let k = 0; k < f.geo.attributes.position.count; k++) at.set(key(V(f.geo, k)), (at.get(key(V(f.geo, k))) ?? 0) + 1)
      expect(Math.max(...at.values()), `#${i}`).toBeLessThan(12)
    })
    expect(food.reduce((n, f) => n + tris(f.geo), 0)).toBeLessThan(1600)
  })
  it('每一塊都是封閉的、面朝外（碗裡的麵糊只有一個面，不描線）', () => {
    food.forEach((f, i) => {
      const edges = new Map<string, number>()
      let volume = 0
      for (let t = 0; t < tris(f.geo); t++) {
        const c = [V(f.geo, t * 3), V(f.geo, t * 3 + 1), V(f.geo, t * 3 + 2)]
        volume += c[0].dot(c[1].clone().cross(c[2])) / 6
        for (let k = 0; k < 3; k++) { const e = `${key(c[k])}|${key(c[(k + 1) % 3])}`; edges.set(e, (edges.get(e) ?? 0) + 1) }
      }
      const open = [...edges].filter(([e, n]) => edges.get(e.split('|').reverse().join('|')) !== n)
      if (i === BATTER) { expect(f.inked).toBe(false); for (let k = 0; k < f.geo.attributes.normal.count; k++) expect(f.geo.attributes.normal.getY(k)).toBeCloseTo(1, 5); return }
      expect(f.inked, `#${i}`).toBe(true)
      expect(open, `#${i}`).toEqual([])
      expect(volume, `#${i}`).toBeGreaterThan(0)
    })
  })
  it('切成片、翻面切成條，還是同一顆馬鈴薯：外框一樣大（翻過去長寬對調）', () => {
    const all = (from: number, n: number) => { const b = new THREE.Box3(); for (let i = from; i < from + n; i++) b.union(box(i)); return b.getSize(new THREE.Vector3()) }
    const whole = all(SLAB, 5), over = all(ROW, 5)
    expect(whole.x).toBeCloseTo(2 * POTATO.wide, 2)
    expect(whole.y).toBeCloseTo(2 * POTATO.high, 2)
    expect(over.x).toBeCloseTo(whole.y, 2)
    expect(over.y).toBeCloseTo(whole.x, 2)
    expect(whole.z).toBeCloseTo(2 * POTATO.long, 3)
    // (the skin on it: a little further out all round, no further than a couple of thousandths)
    const skin = all(SKIN, 4)
    expect(skin.x - whole.x).toBeGreaterThan(0)
    expect(skin.x - whole.x).toBeLessThan(0.006)
  })
  it('放在砧板上的東西都從底部算起，不陷進砧板', () => {
    expect(box(HEAP).min.y).toBeGreaterThan(-1e-4)
    expect(box(BOWL).min.y).toBeCloseTo(0, 5)
    expect(box(BOWL).max.y).toBeCloseTo(PREP_BOWL.high, 5)
    // (the batter's top is under the rim, inside it)
    expect(PREP_BOWL.batter).toBeLessThan(PREP_BOWL.high)
    expect(box(BATTER).max.x).toBeLessThan(PREP_BOWL.wide - 0.004)
    for (const i of [LOG, SLICE]) expect(-box(i).min.y).toBeLessThan(YAM.high * 1.03)
    expect(-box(PRAWN).min.y).toBeLessThanOrEqual(SHRIMP.high + 1e-6)
  })
})
