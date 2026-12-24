import { join } from 'node:path'
import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { rackLays } from '@/shops/grill/kitchen/PlateRack'
import { DESIGNS, KIND_SCALE } from '@/shops/grill/kitchen/plateWare'
import { plateStep, type PlateKind } from '@/game/service/plateSize'

const { doc, read } = readGlb(join(__dirname, '../../public/models/plateWare.glb'))
const NODE: Record<PlateKind, string> = { wide: 'WidePlate', long: 'LongPlate', round: 'RoundPlate', mame: 'MamePlate' }
/** a plate's own points (its ink line's too: it's drawn), as large as it's drawn at `k` */
function pointsOf(kind: PlateKind, design: number, k: number) {
  const n = ((design % DESIGNS[kind]) + DESIGNS[kind]) % DESIGNS[kind], node = doc.nodes.find((x: { name: string }) => x.name === `${NODE[kind]}${n}`)
  const at = read(doc.meshes[node.mesh].primitives[0].attributes.POSITION) as Float32Array, s = k * KIND_SCALE[kind], out: THREE.Vector3[] = []
  for (let i = 0; i < at.length; i += 3) out.push(new THREE.Vector3(at[i] * s, at[i + 1] * s, at[i + 2] * s))
  return out
}
type Stood = { kind: PlateKind; p: THREE.Vector3; n: THREE.Vector3; pts: THREE.Vector3[]; lo: number; hi: number }

feature('碗盤櫃上的盤子站得好好的（第 1890 項）', () => {
  scenario('兩座櫃子：側立的一排、上層的兩疊，都在櫃子裡，不互相穿過，也不穿過籤子與層板', ({ given, then, and }) => {
    given('照遊戲裡的擺法把每個盤子的每一點算出來', (w) => {
      w.racks = [0, 1].map((part) => {
        const L = rackLays(part)
        const rows = L.rows.map((r) => r.at.map((s): Stood => {
          const n = new THREE.Vector3(0, 1, 0).applyQuaternion(s.q), pts = pointsOf(r.kind, s.design, L.k).map((v) => v.applyQuaternion(s.q).add(s.p)), d = pts.map((v) => v.clone().sub(s.p).dot(n))
          return { kind: r.kind, p: s.p, n, pts, lo: Math.min(...d), hi: Math.max(...d) }
        }))
        return { L, rows }
      })
    })
    then('側立的在左右柱子、背板、層板與上面那層之間', (w) => {
      for (const { L, rows } of w.racks) for (const row of rows as Stood[][]) for (const s of row) {
        const b = new THREE.Box3().setFromPoints(s.pts)
        expect(b.max.x, s.kind).toBeLessThan(L.inside.x)
        expect(b.min.x, s.kind).toBeGreaterThan(-L.inside.x)
        expect(b.min.z, s.kind).toBeGreaterThan(L.inside.back)
        expect(b.max.z, s.kind).toBeLessThan(L.inside.front)
        // (its ink line a millimetre or two into what it stands on, no more)
        expect(b.min.y, s.kind).toBeGreaterThan(L.inside.shelves[0] - 0.0025)
        expect(b.max.y, s.kind).toBeLessThan(L.inside.over[0])
      }
    })
    and('一個一個之間分得開：後一個的面在前一個的底後面', (w) => {
      for (const { rows } of w.racks) for (const row of rows as Stood[][]) for (let j = 1; j < row.length; j++) {
        const [a, b] = [row[j - 1], row[j]], away = Math.abs(b.p.clone().sub(a.p).dot(a.n))
        expect(away, `${a.kind} ${j}`).toBeGreaterThan(a.hi - a.lo)
      }
    })
    and('長角皿那一排跟丸皿那一排不碰到', (w) => {
      for (const { rows } of w.racks) {
        const [a, b] = (rows as Stood[][]).map((row) => new THREE.Box3().setFromPoints(row.flatMap((s) => s.pts)))
        expect(b.min.x).toBeGreaterThan(a.max.x)
      }
    })
    and('每一根籤子都在兩個盤子之間', (w) => {
      for (const { L, rows } of w.racks) for (const g of L.pegs) {
        const up = new THREE.Vector3(0, g.tall / 2, 0).applyEuler(new THREE.Euler(...g.lean)), at = new THREE.Vector3(...g.at)
        for (const s of (rows as Stood[][]).flat()) {
          const box = new THREE.Box3().setFromPoints(s.pts)
          if (at.x < box.min.x || at.x > box.max.x || at.z < box.min.z - 0.05 || at.z > box.max.z + 0.05) continue
          for (const p of [at.clone().add(up), at.clone().sub(up)]) {
            const d = p.sub(s.p).dot(s.n)
            // (behind its foot, or before its face; the plate's own foot is as far back as it goes)
            expect(d - L.peg > s.hi - 0.004 || d + L.peg < s.lo + 0.004, `${s.kind} ${d.toFixed(4)} ${s.lo.toFixed(4)}..${s.hi.toFixed(4)}`).toBe(true)
          }
        }
      }
    })
    and('上層兩疊：在柱子之間、不碰到彼此，最上面那個在頂板下面', (w) => {
      const { L } = w.racks[0]
      const boxes = L.piles.map((q: { kind: PlateKind; at: readonly number[]; n: number }) => {
        const b = new THREE.Box3().setFromPoints(pointsOf(q.kind, 0, L.k))
        b.max.y += (q.n - 1) * plateStep(q.kind, q.kind) * L.k
        return b.translate(new THREE.Vector3(...q.at))
      })
      expect(boxes[0].min.x).toBeGreaterThan(-L.inside.x)
      expect(boxes[1].min.x).toBeGreaterThan(boxes[0].max.x)
      for (const b of boxes) { expect(b.max.y).toBeLessThan(L.inside.over[1]); expect(b.min.z).toBeGreaterThan(L.inside.back - 0.003) }
    })
  })
})
