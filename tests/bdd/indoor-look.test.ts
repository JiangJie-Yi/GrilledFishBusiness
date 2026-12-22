import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { meshIndoors, setIndoorBox } from '@/scene/render/indoorSun'

const MARGIN = 0.15
feature('整件都在室內的大擺設，太陽的影子不畫它；看得快，答案一樣（第 1833 項）', () => {
  /** the same points kept each way a model may keep them: a plain list, a list shared with something else, whole numbers for parts of one */
  const KEPT: Record<string, (p: Float32Array) => THREE.BufferAttribute | THREE.InterleavedBufferAttribute> = {
    一般: (p) => new THREE.BufferAttribute(p, 3),
    和別的資料穿插: (p) => {
      const n = p.length / 3, a = new Float32Array(n * 5)
      for (let i = 0; i < n; i++) a.set(p.subarray(3 * i, 3 * i + 3), 5 * i)
      return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 5), 3, 0)
    },
    壓成整數: (p) => new THREE.BufferAttribute(Int16Array.from(p, (x) => Math.round(x * 32767)), 3, true),
  }
  scenario('斜著擺的長吧台，斜著的店', ({ given, when, then, and }) => {
    given('一間轉了 30 度的店，和一座跟著轉、縮放過的吧台，四千個點', (w) => {
      w.room = new THREE.Matrix4().makeRotationY(Math.PI / 6).setPosition(3, 0, -5)
      setIndoorBox(5, { frame: w.room, min: [-4, 0, -2], max: [4, 3, 2], soft: 0.01 })
      let s = 7
      const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
      w.points = Float32Array.from({ length: 12000 }, () => r() * 1.6 - 0.8)
      w.at = new THREE.Matrix4().multiplyMatrices(w.room, new THREE.Matrix4().compose(new THREE.Vector3(0.5, 1.4, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.05, 0)), new THREE.Vector3(3.6, 1.2, 1.8)))
      w.bar = (attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr); const m = new THREE.Mesh(g); m.matrixAutoUpdate = false; m.matrix.copy(w.at); m.updateMatrixWorld(true); return m }
    })
    then('不管點是怎麼存的，都認得它整件在室內', (w) => { for (const k in KEPT) expect([k, meshIndoors(w.bar(KEPT[k](w.points)), MARGIN)]).toEqual([k, true]) })
    when('最後一個點伸到離牆不到 15 公分的地方', (w) => {
      const out = new THREE.Vector3(3.9, 1, 0).applyMatrix4(w.room).applyMatrix4(w.at.clone().invert())
      w.poking = w.points.slice(); w.poking.set(out.toArray(), 11997)
    })
    then('就不算（影子照畫）', (w) => { expect(Math.max(...w.poking)).toBeLessThan(1); for (const k in KEPT) expect([k, meshIndoors(w.bar(KEPT[k](w.poking)), MARGIN)]).toEqual([k, false]) })
    and('店收掉以後也不算', (w) => { setIndoorBox(5, null); expect(meshIndoors(w.bar(KEPT.一般(w.points)), MARGIN)).toBe(false) })
  })
})
