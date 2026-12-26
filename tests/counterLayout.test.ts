import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { COUNTER, restOf, THINGS, type Thing } from '@/game/staff/counterRound'
import { PREP_TRAY } from '@/shops/grill/bar'

/** a model's parts by name: each one's own box, and its corners, where the model has them, `up` higher */
function parts(file: string, up = 0) {
  const b = readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')), at = 28 + n, out = new Map<string, THREE.Vector3[]>()
  const walk = (i: number, m: THREE.Matrix4) => {
    const q = j.nodes[i], own = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...(q.translation ?? [0, 0, 0])), new THREE.Quaternion(...(q.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(q.scale ?? [1, 1, 1]))))
    if (q.mesh !== undefined) {
      const pts: THREE.Vector3[] = []
      for (const p of j.meshes[q.mesh].primitives) {
        const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], from = at + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? 12
        for (let k = 0; k < a.count; k++) pts.push(new THREE.Vector3(b.readFloatLE(from + k * step), b.readFloatLE(from + k * step + 4), b.readFloatLE(from + k * step + 8)).applyMatrix4(own))
      }
      out.set(q.name, pts)
    }
    for (const k of q.children ?? []) walk(k, own)
  }
  for (const r of j.scenes[j.scene ?? 0].nodes) walk(r, new THREE.Matrix4().makeTranslation(0, up, 0))
  return out
}
const TOP = COUNTER.top, model = new Map([...parts('public/models/prepCounter.glb'), ...parts('public/models/prepCare.glb', TOP)])
/** what stands on the counter's top, each with all it's made of; what's taken in hand by its own name (kitchen/PrepCounter's MADE_OF: where its middle is as it's modelled) */
const OF: Record<string, { of: RegExp; thing?: Thing; at?: [number, number, number] }> = {
  '砧板': { of: /^board$/, thing: 'board', at: [0.47, TOP + 0.0175, 0.19] },
  '菜刀': { of: /^knife(blade|handle)$/, thing: 'knife', at: [0.54, 1.036, 0.026] },
  '手水碗': { of: /^(bowl|bowlin|bowlfoot)$/, thing: 'bowl', at: [0.13, TOP, 0.15] },
  '飯糰盒': { of: /^Care(Case|CaseLid|Leaves)$/ },
  '小菜盒': { of: /^CareTop(Lid)?$/, thing: 'box', at: [0.472, TOP, -0.195] },
  '海苔盒': { of: /^nori(box.|sheets)$/ },
  '鹽罐': { of: /^salt(lid)?$/ }, '芝麻罐': { of: /^sesame/ },
  '磨泥盤': { of: /^(CareTray|grater)$/ }, '刀座': { of: /^CareStand$/ }, '筷筒': { of: /^CareCrock$/ },
}
const boxOf = (name: string, away: boolean) => {
  const { of, thing, at } = OF[name], box = new THREE.Box3(), p = new THREE.Vector3(), r = thing ? restOf(thing, away, PREP_TRAY) : null
  const m = r ? new THREE.Matrix4().compose(new THREE.Vector3(r[1], r[2], r[3]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[4], r[5], r[6], 'YXZ')), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-at![0], -at![1], -at![2])) : null
  for (const [n, pts] of model) if (of.test(n)) for (const v of pts) { p.copy(v); if (m) p.applyMatrix4(m); box.expandByPoint(p) }
  return box
}
/** the counter's own top (blender/warmer.py) */
const EDGE = { x: [-0.74, 1.47], z: [-0.5, COUNTER.front] }

describe('料理台上的東西各有位置（第 1972 項：店主的「請看一下料理台桌，不能這樣!」）', () => {
  for (const away of [false, true]) {
    const names = Object.keys(OF).filter((n) => !(away && n === '小菜盒')), boxes = names.map((n) => [n, boxOf(n, away)] as const), when = away ? '收好以後' : '營業中'
    it(`${when}：每一樣都找得到，也都沒有超出檯面`, () => {
      for (const [n, b] of boxes) {
        expect(b.isEmpty(), n).toBe(false)
        expect(b.min.x, n).toBeGreaterThan(EDGE.x[0]); expect(b.max.x, n).toBeLessThan(EDGE.x[1])
        expect(b.min.z, n).toBeGreaterThan(EDGE.z[0]); expect(b.max.z, n).toBeLessThan(EDGE.z[1])
        // (stood on it, or on the board; not down in it, nor over it)
        expect(b.min.y, n).toBeGreaterThan(TOP - 0.002); expect(b.min.y, n).toBeLessThan(TOP + 0.05 + (n === '菜刀' && away ? 0.2 : 0))
      }
    })
    it(`${when}：兩樣東西不重疊`, () => {
      const hits: string[] = []
      for (let i = 0; i < boxes.length; i++) for (let k = i + 1; k < boxes.length; k++) {
        const [a, A] = boxes[i], [b, B] = boxes[k]
        // (the knife in its block)
        if (away && [a, b].includes('菜刀') && [a, b].includes('刀座')) continue
        const o = A.clone().intersect(B), s = o.isEmpty() ? null : o.getSize(new THREE.Vector3())
        if (s && s.x > 0.001 && s.y > 0.001 && s.z > 0.001) hits.push(`${a} × ${b} ${s.toArray().map((x) => (x * 100).toFixed(1)).join('/')} 公分`)
      }
      expect(hits).toEqual([])
    })
  }
  it('收好以後，檯面上沒有吃的：小菜盒和蘿蔔都在檯面下的冷藏櫃裡', () => {
    for (const th of ['box', 'radish'] as const) { const r = restOf(th, true, PREP_TRAY); expect(r[2], th).toBeLessThan(TOP - 0.2); expect(r[7], th).toBe(1) }
    for (const th of THINGS) if (/spread|bundle|pad/.test(th)) for (const away of [false, true]) expect(restOf(th, away, PREP_TRAY)[7], th).toBe(0)
  })
})
