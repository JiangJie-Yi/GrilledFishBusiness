// (item 1830, the owner's 「飲料櫃裡的所有飲品都要加上黑線（描線），因為它們是可以互動的物件」) The ink line round every drink: each kind sold has
// one, all the way round its shape, as wide on every one of them; and it's put away with its drink (StaticBatch draws a part's points in to one)
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { depthOf } from '@/game/stock/drinkStock'
import { DRINKS, FRIDGE_UNITS, type DrinkId } from '@/shops/grill/bar'
import { DRINK_INK, DRINK_LINE, drinkLine } from '@/shops/grill/dining/drinkLine'
import { BOTTLE_GEO, BOTTLE_SHAPE, mouthOf } from '@/shops/grill/dining/bottleGeometry'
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
      for (const of of ['front', 'back', 'full', 'open'] as const) {
        const g = drinkLine(id, of)
        expect(boxOf(g).min.y, `${id} ${of}: none of it under what it stands on`).toBeGreaterThan(0)
        expect(g.index!.count / 3, `${id} ${of}: its triangles`).toBeLessThanOrEqual(480)
      }
    }
  })
  it('has its hull facing out and what\'s seen through facing in, so what\'s drawn of it is the line alone', () => {
    for (const id of IDS) for (const of of ['front', 'back', 'full', 'open'] as const) {
      const g = drinkLine(id, of), n = new THREE.Vector3(), m = new THREE.Vector3()
      const outward = (t: THREE.Triangle) => { t.getNormal(n); t.getMidpoint(m); return Math.hypot(n.x, n.z) < 0.35 ? 0 : Math.sign(n.x * m.x + n.z * m.z) }
      expect(faces(g, true).filter((t) => outward(t) < 0).length, `${id} ${of}: hull faces turned in`).toBe(0)
      expect(faces(g, false).filter((t) => outward(t) > 0).length, `${id} ${of}: its own faces turned out`).toBe(0)
      expect(g.attributes.normal.array.some(Number.isNaN)).toBe(false)
    }
  })
  it('(item 1947) stops at the mouth of one that\'s been opened, its cap off', () => {
    const top = (id: DrinkId, of: 'full' | 'open') => boxOf(drinkLine(id, of)).max.y
    for (const id of IDS) expect(top(id, 'open'), id).toBeLessThanOrEqual(top(id, 'full') + 1e-6)
    for (const id of ['sports', 'greenTea', 'cola', 'ramune', 'milk'] as DrinkId[]) expect(top(id, 'full') - top(id, 'open'), id).toBeGreaterThan(0.004)
  })
  it('(item 1947) and the mouth of an open one is covered from side to side, facing up, a hair over its glass: the line\'s inside isn\'t seen down it as a black lid', () => {
    for (const body of [...Object.values(BOTTLE_SHAPE).map((b) => b.body), BOTTLE_GEO.ramune]) {
      const pts = (body as THREE.LatheGeometry).parameters.points, { x: r, y } = pts[pts.length - 2], { lip, inside } = mouthOf(body), n = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), ray = new THREE.Raycaster()
      const both = new THREE.Group()
      for (const g of [lip, inside]) {
        const p = g.attributes.position, idx = g.index!
        for (let i = 0; i < idx.count; i += 3) expect(new THREE.Triangle(...([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, idx.getX(i + k))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])).getNormal(n).y).toBeGreaterThan(0.99)
        expect(boxOf(g).min.y).toBeGreaterThan(y)
        expect(boxOf(g).max.y).toBeLessThan(y + DRINK_LINE / 2)
        both.add(new THREE.Mesh(g))
      }
      // (`at` how far out, of the way to the middle of one of its eight sides)
      for (let a = 0.05; a < 6.2; a += 0.31) for (const at of [0.02, 0.3, 0.66, 0.72, 0.9]) {
        ray.set(new THREE.Vector3(Math.sin(a) * r * at, y + 0.05, Math.cos(a) * r * at), down)
        expect(ray.intersectObject(both).length, `${r} ${a} ${at}`).toBeGreaterThan(0)
      }
    }
  })
  it('(item 2027) and the foot of one tipped up is shut from side to side for its depth too: the line\'s inside isn\'t seen through its glass as a black disc', () => {
    for (const id of IDS) for (const of of ['full', 'open'] as const) {
      const own = faces(drinkLine(id, of), false)
      // (a can, a paper pack: nothing of them is seen through)
      if (!own.length) continue
      const low = Math.min(...own.flatMap((t) => [t.a.y, t.b.y, t.c.y])), foot = own.filter((t) => Math.max(t.a.y, t.b.y, t.c.y) < low + 1e-6)
      const r = Math.max(0.01, ...foot.flatMap((t) => [t.a, t.b, t.c].map((p) => Math.hypot(p.x, p.z))))
      for (let a = 0.05; a < 6.2; a += 0.31) for (const at of [0, 0.4, 0.9]) {
        const p = new THREE.Vector3(Math.sin(a) * r * at, low, Math.cos(a) * r * at)
        expect(foot.some((t) => t.containsPoint(p)), `${id} ${of} ${a} ${at}`).toBe(true)
      }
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
