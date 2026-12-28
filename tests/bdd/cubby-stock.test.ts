// What stands in the two fridges under the cook table (public/models/cubbyStock.glb, blender/cubbystock.py) against the table that shows each
// thing by its own stock (kitchen/cubbyParts): items 275, 1824 and 1831.
import { join } from 'node:path'
import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { storageOf } from '@/data/storage'
import { unitsShown } from '@/game/stock/pantry'
import { CUBBY_PARTS, cubbyPartsOf } from '@/shops/grill/kitchen/cubbyParts'
import { dearGood } from '@/game/money/economy'
import { GRILLED } from './foods'
import { readGlb } from '../../scripts/served-shapes.mjs'

const glb = readGlb(join(__dirname, '../../public/models/cubbyStock.glb'))
type Node = { name: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
const nodes: Node[] = glb.doc.nodes
/** what stands in one of the fridges: each thing's name and its box, over the fridge's floor (x along the table, z toward its doors) */
const thingsIn = (side: 'StockLeft' | 'StockRight') => nodes.find((n) => n.name === side)!.children!.map((i) => {
  const n = nodes[i], box = new THREE.Box3(), v = new THREE.Vector3()
  const at = new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
    new THREE.Vector3(...(n.scale ?? [1, 1, 1])))
  for (const p of glb.doc.meshes[n.mesh!].primitives) {
    const pos = glb.read(p.attributes.POSITION)
    for (let k = 0; k < pos.length; k += 3) box.expandByPoint(v.set(pos[k], pos[k + 1], pos[k + 2]).applyMatrix4(at))
  }
  return { name: n.name, box }
})
const LEFT = thingsIn('StockLeft'), RIGHT = thingsIn('StockRight')
/** the fridge's lining either side, how far back and forward its goods may stand, how high its shelf and its ceiling are (roasting/cookTable) */
const SIDE = 0.569, BACK = -0.5, FRONT = 0.44, RACK = 0.288, SHELF = 0.3, CEILING = 0.531

feature('料理台下兩座冰箱裡擺的東西跟庫存一樣（第 275、1824、1831 項）', () => {
  scenario('冷藏的燒烤食材在左邊冰箱裡都看得到自己的樣子', ({ given, then, and }) => {
    let chilled: string[] = []
    // (item 2024: but the two bought one at a time, the lobster and the kinki: as big as they are neither goes in with the rest)
    given('菜單上要冷藏的燒烤食材（一次只進一尾的龍蝦、喜知次太大，另外放）', () => { chilled = GRILLED.filter((id) => storageOf(id) === 'chilled' && !dearGood(id)); expect(chilled.length).toBeGreaterThan(10) })
    then('每一樣都擺著好幾份', () => {
      for (const id of chilled) {
        const mine = CUBBY_PARTS.filter((e) => e.counted && e.ids.includes(id))
        expect(LEFT.filter((x) => mine.some((e) => e.re.test(x.name))).length, id).toBeGreaterThanOrEqual(3)
      }
    })
    and('二廚伸手進去拿得到', () => { for (const id of chilled) expect(cubbyPartsOf(id).some((re) => LEFT.some((x) => re.test(x.name))), id).toBe(true) })
  })
  // (item 1896, the owner's 「我發現飯糰冰冰箱?」)
  scenario('冰箱裡只擺要冷藏的東西：米放常溫，飯糰是現捏的，不冰', ({ then, and }) => {
    then('擺著的每一樣，庫存都寫著冷藏', () => { for (const id of new Set(CUBBY_PARTS.flatMap((e) => e.ids))) expect(storageOf(id), id).toBe('chilled') })
    and('沒有飯糰', () => { expect(cubbyPartsOf('Onigiri')).toEqual([]) })
    and('涼拌豆腐和漬物的料也在裡面，各好幾份', () => {
      for (const id of ['Hiyayakko', 'Tsukemono']) {
        const mine = CUBBY_PARTS.filter((e) => e.counted && e.ids.includes(id))
        expect(LEFT.filter((x) => mine.some((e) => e.re.test(x.name))).length, id).toBeGreaterThanOrEqual(3)
      }
    })
  })
  scenario('擺著的每一件都知道是哪一樣庫存', ({ then }) => {
    then('一件對到一樣，不會跟著別的東西出現', () => {
      for (const { name } of [...LEFT, ...RIGHT]) expect(CUBBY_PARTS.filter((e) => e.re.test(name)).length, name).toBe(1)
    })
  })
  scenario('用掉一份就少一份：編號從 0 排起，不跳號', ({ given, then, and }) => {
    const counts = new Map<string, number>()
    given('每一樣會數的東西各擺了幾個', () => {
      for (const e of CUBBY_PARTS) {
        if (!e.counted) continue
        const nos = new Set([...LEFT, ...RIGHT].flatMap((x) => { const m = e.re.exec(x.name); return m ? [+m[1]] : [] }))
        expect([...nos].sort((a, b) => a - b), String(e.re)).toEqual([...nos].map((_, i) => i))
        counts.set(e.ids[0], nos.size)
      }
    })
    then('滿的時候全部在，剩一份時還有一個，沒有了就空', () => {
      for (const [id, all] of counts) { expect(unitsShown(12, all, 12), id).toBe(all); expect(unitsShown(1, all, 12), id).toBeGreaterThanOrEqual(1); expect(unitsShown(0, all, 12), id).toBe(0) }
    })
    and('一半的時候看得出來少了', () => { for (const [id, all] of counts) if (all > 2) expect(unitsShown(6, all, 12), id).toBeLessThan(all) })
  })
  scenario('東西都在冰箱裡面：不穿出去，也不頂到層架與天花板', ({ then }) => {
    then('左右、前後、上下都在', () => {
      for (const { name, box } of [...LEFT, ...RIGHT]) {
        expect(Math.max(-box.min.x, box.max.x), `${name} x`).toBeLessThanOrEqual(SIDE)
        expect(box.min.z, `${name} back`).toBeGreaterThanOrEqual(BACK)
        expect(box.max.z, `${name} front`).toBeLessThanOrEqual(FRONT)
        expect(box.min.y, `${name} floor`).toBeGreaterThanOrEqual(-0.002)
        // (the right one's shelf over its outer half only: what stands in the other half has the whole height)
        const under = box.min.y < SHELF - 0.005 && (LEFT.some((x) => x.name === name) || box.max.x > 0.02)
        expect(box.max.y, `${name} top`).toBeLessThanOrEqual(under ? RACK : CEILING)
      }
    })
  })
})
