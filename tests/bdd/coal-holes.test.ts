import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FISH_EMBLEM } from '@/ui/art/fishEmblem'

// 第 2043 項（店主 12-29，附炭箱從上面看的截圖：一排排的炭看起來都是實心的）：「木炭都要有孔洞」。

type Piece = { name: string; tri: [number, number][][]; half: number }
/** every stick and broken piece of the charcoal's model: its triangles as they're seen from its end, and half its side */
function charcoal(): Piece[] {
  const b = readFileSync('public/models/binchotan.glb'), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')), at = 28 + n
  const read = (i: number, wide: number) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], from = at + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
    if (wide === 3) return Array.from({ length: a.count }, (_, k) => [0, 1, 2].map((c) => b.readFloatLE(from + k * (v.byteStride ?? 12) + c * 4)))
    return Array.from({ length: a.count }, (_, k) => (a.componentType === 5125 ? b.readUInt32LE(from + k * 4) : b.readUInt16LE(from + k * 2)))
  }
  return j.nodes.filter((o: { name?: string }) => /^Bin(Stick|Chunk)/.test(o.name ?? '')).map((o: { name: string; mesh: number }) => {
    const p = j.meshes[o.mesh].primitives[0], pos = read(p.attributes.POSITION, 3) as number[][], ix = read(p.indices, 1) as number[]
    const flat = pos.map((q) => [q[0], q[2]] as [number, number])
    return { name: o.name, half: Math.max(...flat.flat().map(Math.abs)), tri: Array.from({ length: ix.length / 3 }, (_, k) => [flat[ix[3 * k]], flat[ix[3 * k + 1]], flat[ix[3 * k + 2]]]) }
  })
}
const side = (a: [number, number], b: [number, number], x: number, y: number) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])
/** whether any of it is in the way at (x, y), looked at along it */
const covered = (p: Piece, x: number, y: number) => p.tri.some(([a, b, c]) => {
  const s = [side(a, b, x, y), side(b, c, x, y), side(c, a, x, y)]
  return Math.abs(side(a, b, ...c)) > 1e-9 && (s.every((v) => v > 0) || s.every((v) => v < 0))
})

feature('木炭都要有孔洞', () => {
  scenario('每一根炭、每一塊碎炭，從這頭都看得穿到那頭', ({ given, then, and }) => {
    given('炭箱、火上、手上、麻袋共用的六根炭與六種碎塊', (w) => { w.all = charcoal(); expect(w.all.map((p: Piece) => p.name)).toHaveLength(12) })
    then('正中間沒有東西擋著，孔至少有炭寬的三分之一', (w) => {
      const shut = w.all.filter((p: Piece) => [[0, 0], ...Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236) * 0.35, Math.sin(i * 0.5236) * 0.35])].some(([x, y]) => covered(p, x * p.half, y * p.half)))
      expect(shut.map((p: Piece) => p.name)).toEqual([])
    })
    and('孔的旁邊還是實心的炭，不是一個空殼', (w) => {
      const thin = w.all.filter((p: Piece) => Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236) * 0.6, Math.sin(i * 0.5236) * 0.6]).some(([x, y]) => !covered(p, x * p.half, y * p.half)))
      expect(thin.map((p: Piece) => p.name)).toEqual([])
    })
  })

  scenario('載入畫面的炭堆也一樣', ({ given, then }) => {
    given('載入畫面裡正對著你的炭的斷面', (w) => { w.faces = FISH_EMBLEM.split('class="fe-face"').length - 1; expect(w.faces).toBeGreaterThan(0) })
    then('每一個斷面都有孔', (w) => {
      const holes = [...FISH_EMBLEM.matchAll(/class="fe-bore" d="([^"]*)"/g)].reduce((n, m) => n + m[1].split('M').length - 1, 0)
      expect(holes).toBeGreaterThanOrEqual(w.faces)
    })
  })
})
