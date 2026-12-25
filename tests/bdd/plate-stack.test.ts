import { join } from 'node:path'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { PLATE_DIMS, PLATE_FOOT, plateHides, plateStep, type PlateKind } from '@/game/service/plateSize'

const KINDS: PlateKind[] = ['wide', 'long', 'round', 'mame']
/** the plates' own models (item 1890: blender/tableware.py's, every design of each), as big as the game draws them */
const FILES: Record<PlateKind, [string, number, number]> = { wide: ['WidePlate', 3, 1], long: ['LongPlate', 4, 1], round: ['RoundPlate', 4, PLATE_DIMS.round.w / 0.26], mame: ['MamePlate', 5, PLATE_DIMS.mame.w / 0.26] }
/** a plate's upper face and its under side over a grid of cells `CELL` across (the bar's metres; NaN off it) */
const CELL = 0.001, N = 430
/** how far in a round one's foot ring is, as it's made (0.26 across: blender/tableware.py's ROUND_FOOT) */
const FOOT_ROUND = 0.0396
type Faces = { top: Float32Array; under: Float32Array; size: [number, number] }
const { doc, read } = readGlb(join(__dirname, '../../public/models/plateWare.glb'))
function facesOf(kind: PlateKind, design: number): Faces {
  const [name, , k] = FILES[kind]
  const node = doc.nodes.find((n: { name: string }) => n.name === `${name}${design}`), top = new Float32Array(N * N).fill(NaN), under = new Float32Array(N * N).fill(NaN)
  const parts = doc.meshes[node.mesh].primitives.map((p: { attributes: { POSITION: number; TEXCOORD_0: number }; indices: number }) => {
    // (its ink line's shell left out: all of it on the picture's ink, one spot)
    const at = read(p.attributes.POSITION) as Float32Array, uv = read(p.attributes.TEXCOORD_0) as Float32Array, ix = read(p.indices) as Float32Array
    const ink = (v: number) => uv[2 * v] * 2048 > 1920 && uv[2 * v + 1] * 2048 > 1690 && uv[2 * v + 1] * 2048 < 1920
    return { at, ix: Float32Array.from(ix.filter((_, i) => !ink(ix[i - (i % 3)]))) }
  })
  let long = 0, wide = 0
  for (const { at, ix } of parts) for (const v of ix) { long = Math.max(long, 2 * Math.abs(at[3 * v])); wide = Math.max(wide, 2 * Math.abs(at[3 * v + 2])) }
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
  // (item 1927: its foot, far in under it, isn't drawn but for its ink: it stands on it all the same)
  const { l, w } = PLATE_DIMS[kind], flat = kind === 'long' || kind === 'wide', foot = flat ? PLATE_FOOT.in : FOOT_ROUND * k
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = Math.abs(i - N / 2) * CELL, z = Math.abs(j - N / 2) * CELL
    if ((flat ? Math.min(l / 2 - x, w / 2 - z) : l / 2 - Math.hypot(x, z)) >= foot) under[i * N + j] = 0
  }
  return { top, under, size: [long * k, wide * k] }
}

feature('疊起來的盤子剛好放在下面那一個上（第 1831 項：盤子換大了，照模型量出每一種疊在每一種上要高多少）', () => {
  scenario('四種盤子兩兩疊起來，不陷進去、也不浮著', ({ given, then, and }) => {
    given('長盤、大皿、圓盤、豆皿的模型', (w) => { w.faces = Object.fromEntries(KINDS.map((k) => [k, Array.from({ length: FILES[k][1] }, (_, i) => facesOf(k, i))])) })
    // (item 1890: each a little its own shape, its edge in by 2 mm at the most, never out past it)
    then('模型的大小就是程式裡記的大小：手作的歪最多往內 4 公釐（兩邊合計），不會更大', (w) => {
      for (const k of KINDS) for (const f of w.faces[k] as Faces[]) {
        expect(f.size[1], k).toBeLessThanOrEqual(PLATE_DIMS[k].w + 1e-4)
        expect(f.size[1], k).toBeGreaterThan(PLATE_DIMS[k].w - 0.0042)
        expect(f.size[0], k).toBeLessThanOrEqual(PLATE_DIMS[k].l + 1e-4)
      }
    })
    and('上面那個的底最靠近下面那個的地方，差 0～2 公釐，每一款疊在每一款上都是', (w) => {
      for (const below of KINDS) for (const above of KINDS) for (const lower of w.faces[below] as Faces[]) for (const upper of w.faces[above] as Faces[]) {
        let least = Infinity
        for (let i = 0; i < N * N; i++) { const d = plateStep(below, above) + upper.under[i] - lower.top[i]; if (d < least) least = d }
        expect(least, `${above} on ${below}`).toBeGreaterThan(0)
        expect(least, `${above} on ${below}`).toBeLessThan(0.002)
      }
    })
  })
})

/** a design's faces, how many are its own and how many its ink line's, and how many of its own are its underside (level, looking down) */
function countOf(kind: PlateKind, design: number) {
  const n = { body: 0, ink: 0, under: 0 }
  for (const p of doc.meshes[doc.nodes.find((x: { name: string }) => x.name === `${FILES[kind][0]}${design}`).mesh].primitives) {
    const at = read(p.attributes.POSITION) as Float32Array, uv = read(p.attributes.TEXCOORD_0) as Float32Array, ix = read(p.indices) as Float32Array
    for (let t = 0; t < ix.length; t += 3) {
      const v = [ix[t], ix[t + 1], ix[t + 2]], up = v.map((i) => at[3 * i + 1])
      if (uv[2 * v[0]] * 2048 > 1920 && uv[2 * v[0] + 1] * 2048 > 1690 && uv[2 * v[0] + 1] * 2048 < 1920) { n.ink++; continue }
      n.body++
      const [a, b, c] = v.map((i) => [at[3 * i], at[3 * i + 2]])
      if (Math.max(...up) - Math.min(...up) <= 1e-4 && (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) n.under++
    }
  }
  return n
}

feature('盤子的面數（第 1927 項，店主「我看目前盤子疊在一起會爆很高面數」「而且盤子這樣面數太高了」）', () => {
  scenario('一個盤子守著小物件 100 面的規矩', ({ given, then, and }) => {
    given('四種盤子、每一款的模型', (w) => { w.n = KINDS.flatMap((k) => Array.from({ length: FILES[k][1] }, (_, i) => ({ k, ...countOf(k, i) }))) })
    then('盤子本身 50～100 面', (w) => { for (const x of w.n) { expect(x.body, x.k).toBeGreaterThanOrEqual(50); expect(x.body, x.k).toBeLessThanOrEqual(100) } })
    and('連描線最多 160 面', (w) => { for (const x of w.n) expect(x.body + x.ink, x.k).toBeLessThanOrEqual(160) })
    and('被蓋住時不畫的盤底，佔盤子本身的一成四以上（盤面留著：從兩個盤子的縫裡看得到）', (w) => { for (const x of w.n) expect(x.under / x.body, x.k).toBeGreaterThan(0.14) })
  })
  scenario('疊起來時，盤面整個被蓋住的才省', ({ given, then, and }) => {
    given('四種盤子', () => {})
    then('同一種疊同一種，下面的盤面被整個蓋住', () => { for (const k of KINDS) expect(plateHides(k, k), k).toBe(true) })
    and('大皿疊在長盤、圓盤、豆皿上也蓋得住', () => { for (const k of KINDS) expect(plateHides(k, 'wide'), k).toBe(true) })
    and('長盤疊在大皿上蓋不住，下面的照樣整個畫', () => { expect(plateHides('wide', 'long')).toBe(false) })
    and('小的疊在大的上面，下面的照樣整個畫', () => { expect(plateHides('wide', 'mame')).toBe(false); expect(plateHides('round', 'mame')).toBe(false); expect(plateHides('long', 'round')).toBe(false) })
  })
})
