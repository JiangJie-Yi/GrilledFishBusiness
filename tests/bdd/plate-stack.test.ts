import { join } from 'node:path'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { PLATE_DIMS, plateStep, type PlateKind } from '@/game/service/plateSize'

const KINDS: PlateKind[] = ['wide', 'long', 'round', 'mame']
/** the plates' own models, their widths and lengths as the game draws them */
const FILES: Record<PlateKind, [string, string]> = { wide: ['longPlate.glb', 'WidePlate'], long: ['longPlate.glb', 'LongPlate'], round: ['roundPlate.glb', 'RoundPlate'], mame: ['roundPlate.glb', 'RoundPlate'] }
/** a plate's upper face and its under side over a grid of cells `CELL` across (the bar's metres; NaN off it) */
const CELL = 0.001, N = 430
type Faces = { top: Float32Array; under: Float32Array; size: [number, number] }
function facesOf(kind: PlateKind): Faces {
  const [file, name] = FILES[kind], { doc, read } = readGlb(join(__dirname, '../../public/models', file))
  const node = doc.nodes.find((n: { name: string }) => n.name === name), top = new Float32Array(N * N).fill(NaN), under = new Float32Array(N * N).fill(NaN)
  const parts = doc.meshes[node.mesh].primitives.map((p: { attributes: { POSITION: number }; indices: number }) => ({ at: read(p.attributes.POSITION) as Float32Array, ix: read(p.indices) as Float32Array }))
  let long = 0, wide = 0
  for (const { at } of parts) for (let i = 0; i < at.length; i += 3) { long = Math.max(long, 2 * Math.abs(at[i])); wide = Math.max(wide, 2 * Math.abs(at[i + 2])) }
  const k = PLATE_DIMS[kind].l / long
  for (const { at, ix } of parts) for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]].map((v) => [at[3 * v] * k, at[3 * v + 1] * k, at[3 * v + 2] * k])
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
    if (Math.abs(area) < 1e-12) continue
    const cell = (v: number) => v / CELL + N / 2
    for (let i = Math.ceil(cell(Math.min(a[0], b[0], c[0]))); i <= cell(Math.max(a[0], b[0], c[0])); i++) for (let j = Math.ceil(cell(Math.min(a[2], b[2], c[2]))); j <= cell(Math.max(a[2], b[2], c[2])); j++) {
      const x = (i - N / 2) * CELL - a[0], z = (j - N / 2) * CELL - a[2]
      const f = (x * (c[2] - a[2]) - (c[0] - a[0]) * z) / area, g = ((b[0] - a[0]) * z - x * (b[2] - a[2])) / area
      if (f < -1e-6 || g < -1e-6 || f + g > 1 + 1e-6) continue
      const y = a[1] + f * (b[1] - a[1]) + g * (c[1] - a[1]), at_ = i * N + j
      if (!(top[at_] >= y)) top[at_] = y
      if (!(under[at_] <= y)) under[at_] = y
    }
  }
  return { top, under, size: [long * k, wide * k] }
}

feature('疊起來的盤子剛好放在下面那一個上（第 1831 項：盤子換大了，照模型量出每一種疊在每一種上要高多少）', () => {
  scenario('四種盤子兩兩疊起來，不陷進去、也不浮著', ({ given, then, and }) => {
    given('長盤、大皿、圓盤、豆皿的模型', (w) => { w.faces = Object.fromEntries(KINDS.map((k) => [k, facesOf(k)])) })
    then('模型的大小就是程式裡記的大小', (w) => {
      for (const k of KINDS) expect(w.faces[k].size[1], k).toBeCloseTo(PLATE_DIMS[k].w, 3)
    })
    and('上面那個的底最靠近下面那個的地方，差 0～1 公釐', (w) => {
      for (const below of KINDS) for (const above of KINDS) {
        const lower: Faces = w.faces[below], upper: Faces = w.faces[above]
        let least = Infinity
        for (let i = 0; i < N * N; i++) { const d = plateStep(below, above) + upper.under[i] - lower.top[i]; if (d < least) least = d }
        expect(least, `${above} on ${below}`).toBeGreaterThan(0)
        expect(least, `${above} on ${below}`).toBeLessThan(0.001)
      }
    })
  })
})
