// (item 1830, the owner's 「飲料櫃裡的所有飲品都要加上黑線（描線），因為它們是可以互動的物件」) The ink line round every drink: each kind sold has
// one, all the way round its shape, as wide on every one of them; and it's put away with its drink (StaticBatch draws a part's points in to one)
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { depthOf } from '@/game/stock/drinkStock'
import { DRINKS, FRIDGE_UNITS, type DrinkId } from '@/shops/grill/bar'
import { DRINK_INK, DRINK_LINE, drinkLine } from '@/shops/grill/dining/drinkLine'
import { rankStep, shelfLayout, shelfSize, shelfTall } from '@/shops/grill/dining/shelves'

const IDS = DRINKS.map((d) => d.id as DrinkId)
const boxOf = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox! }
/** its hull's faces (those with a normal; the rest are its own, for their depth only) as triangles of points */
function faces(g: THREE.BufferGeometry, hull: boolean) {
  const p = g.attributes.position, n = g.attributes.normal, idx = g.index!, out: THREE.Triangle[] = []
  for (let i = 0; i < idx.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => idx.getX(i + k))
    const lined = Math.hypot(n.getX(a), n.getY(a), n.getZ(a)) > 0.5
    if (lined === hull) out.push(new THREE.Triangle(...([a, b, c].map((v) => new THREE.Vector3().fromBufferAttribute(p, v)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])))
  }
  return out
}

describe('the ink line round the drinks', () => {
  it('goes round every kind on the shelves and out of them, as wide on each', () => {
    const onShelves = new Set(FRIDGE_UNITS.flatMap((u) => u.shelves.flatMap((s) => s.ids)))
    expect(IDS.filter((id) => !onShelves.has(id)), 'every kind sold stands in a fridge').toEqual([])
    for (const id of IDS) {
      const b = boxOf(drinkLine(id, 'front')), [w, d] = shelfSize(id)
      const over = [(b.max.x - b.min.x - w) / 2, (b.max.z - b.min.z - d) / 2, b.max.y - shelfTall(id)]
      // (its lid or its label is a little wider than what its place is reckoned by: a couple of millimetres more at the most)
      for (const o of over) { expect(o, id).toBeGreaterThan(DRINK_LINE * 0.9); expect(o, id).toBeLessThan(DRINK_LINE * 2) }
      for (const of of ['front', 'back', 'full'] as const) {
        const g = drinkLine(id, of)
        expect(boxOf(g).min.y, `${id} ${of}: none of it under what it stands on`).toBeGreaterThan(0)
        expect(g.index!.count / 3, `${id} ${of}: its triangles`).toBeLessThanOrEqual(480)
      }
    }
  })
  it('has its hull facing out and what\'s seen through facing in, so what\'s drawn of it is the line alone', () => {
    for (const id of IDS) for (const of of ['front', 'back', 'full'] as const) {
      const g = drinkLine(id, of), n = new THREE.Vector3(), m = new THREE.Vector3()
      const outward = (t: THREE.Triangle) => { t.getNormal(n); t.getMidpoint(m); return Math.hypot(n.x, n.z) < 0.35 ? 0 : Math.sign(n.x * m.x + n.z * m.z) }
      expect(faces(g, true).filter((t) => outward(t) < 0).length, `${id} ${of}: hull faces turned in`).toBe(0)
      expect(faces(g, false).filter((t) => outward(t) > 0).length, `${id} ${of}: its own faces turned out`).toBe(0)
      expect(g.attributes.normal.array.some(Number.isNaN)).toBe(false)
    }
  })
  it('leaves room between one drink\'s line and the next\'s, along the shelf and back into it', () => {
    FRIDGE_UNITS.forEach((u, n) => u.shelves.forEach((s, r) => {
      const { xs } = shelfLayout(n, r)
      s.ids.forEach((id, k) => {
        const b = boxOf(drinkLine(id, 'front'))
        if (k) expect(xs[k] + b.min.x - (xs[k - 1] + boxOf(drinkLine(s.ids[k - 1], 'front')).max.x), `fridge ${n} shelf ${r} place ${k}`).toBeGreaterThan(0.002)
        if (depthOf(id) > 1) expect(rankStep(id) + b.min.z - boxOf(drinkLine(id, 'back')).max.z, `${id}: one behind the other`).toBeGreaterThan(-0.004)
      })
    }))
  })
  it('is pushed out in the shape, not in the shader: drawn in to a point, nothing of it is left', () => {
    expect((DRINK_INK as THREE.ShaderMaterial).uniforms.uWidth.value).toBe(0)
  })
})
