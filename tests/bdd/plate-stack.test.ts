import { join } from 'node:path'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { DRAIN_DEEP, DRAIN_RODS, PLATE_DIMS, PLATE_FOOT, plateHides, plateStep, standsUp, type PlateKind } from '@/game/service/plateSize'
import { DRAIN_CAP, drainBay, drainRow } from '@/game/service/plates'
import { OFF_HAND, OFF_PAIR, offHand, offOver, offS } from '@/game/service/washerLoad'

const KINDS: PlateKind[] = ['wide', 'long', 'round', 'mame']
/** the plates' own models (item 1890: blender/tableware.py's, every design of each), as big as the game draws them */
const FILES: Record<PlateKind, [string, number, number]> = { wide: ['WidePlate', 3, 1], long: ['LongPlate', 4, 1], round: ['RoundPlate', 4, PLATE_DIMS.round.w / 0.26], mame: ['MamePlate', 5, PLATE_DIMS.mame.w / 0.26] }
/** a plate's upper face and its under side over a grid of cells `CELL` across (the bar's metres; NaN off it) */
const CELL = 0.001, N = 430
/** how far in a round one's foot ring is, as it's made (0.26 across: blender/tableware.py's ROUND_FOOT) */
const FOOT_ROUND = 0.0396
/** whether a point of the plates' picture is the ink's (blender/tableware.py's INK: its middle) */
const onInk = (u: number, v: number) => Math.abs(u * 2048 - 1674) < 30 && Math.abs(v * 2048 - 1930) < 12
type Faces = { top: Float32Array; under: Float32Array; size: [number, number] }
const { doc, read } = readGlb(join(__dirname, '../../public/models/plateWare.glb'))
function facesOf(kind: PlateKind, design: number): Faces {
  const [name, , k] = FILES[kind]
  const node = doc.nodes.find((n: { name: string }) => n.name === `${name}${design}`), top = new Float32Array(N * N).fill(NaN), under = new Float32Array(N * N).fill(NaN)
  const parts = doc.meshes[node.mesh].primitives.map((p: { attributes: { POSITION: number; TEXCOORD_0: number }; indices: number }) => {
    // (its ink line's shell left out: all of it on the picture's ink, one spot)
    const at = read(p.attributes.POSITION) as Float32Array, uv = read(p.attributes.TEXCOORD_0) as Float32Array, ix = read(p.indices) as Float32Array
    const ink = (v: number) => onInk(uv[2 * v], uv[2 * v + 1])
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
      if (onInk(uv[2 * v[0]], uv[2 * v[0] + 1])) { n.ink++; continue }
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

/** the sink as big as it's drawn, against the bar's metres (decor/Decor's SINK_AT, over the bar's own 2) */
const SINK_K = (1.15 * 1.25) / 2
/** the draining rack's own marks and wires (blender/sink.py), in the bar's metres: how far on along the way its plates face each is from its first place */
function rackOf() {
  const sink = readGlb(join(__dirname, '../../public/models/sink.glb')), node = (n: string) => sink.doc.nodes.find((x: { name: string }) => x.name === n), K = SINK_K
  const mark = (n: string) => node(n).translation.map((v: number) => v * K) as [number, number, number], first = mark('SinkRackSlot0')
  const off = (p: readonly number[]) => p.map((v, i) => v - first[i]), dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const f = off(mark('SinkRackFace')), len = Math.hypot(f[0], f[1], f[2]), face = f.map((v) => v / len)
  const pointsOf = (n: string) => {
    const o = node(n), out: [number, number, number][] = [], t = o.translation ?? [0, 0, 0]
    for (const p of sink.doc.meshes[o.mesh].primitives) { const at = sink.read(p.attributes.POSITION) as Float32Array; for (let i = 0; i < at.length; i += 3) out.push([(at[i] + t[0]) * K, (at[i + 1] + t[1]) * K, (at[i + 2] + t[2]) * K]) }
    return out
  }
  return { first, face, second: dot(off(mark('SinkRackSlot1')), face), bay: -dot(off(mark('SinkRackSlot2')), face), at: (p: readonly number[]) => dot(off(p), face), pointsOf }
}

feature('瀝水架插得下三十個盤子（第 1955 項，店主「濾水籃有點過於簡陋」）', () => {
  scenario('一格插兩個，不管是哪兩款，都不互相穿過，也不穿過鋼線', ({ given, then, and }) => {
    given('瀝水架與四種盤子、每一款的模型', (w) => { w.rack = rackOf(); w.faces = Object.fromEntries(KINDS.map((k) => [k, Array.from({ length: FILES[k][1] }, (_, i) => facesOf(k, i))])) })
    // (each as it stands: its middle so far up from the rods, its depth as it's drawn there)
    const least = (w: { faces: Record<string, Faces[]> }, apart: number) => {
      let most = Infinity, which = ''
      for (const a of KINDS) for (const b of KINDS) {
        const up = Math.round((standsUp(a) - standsUp(b)) / CELL)
        w.faces[a].forEach((A, i) => w.faces[b].forEach((B, j) => {
          for (let x = Math.max(0, -up); x < Math.min(N, N - up); x++) for (let z = 0; z < N; z++) {
            const d = apart + (B.under[(x + up) * N + z] - A.top[x * N + z]) * DRAIN_DEEP
            if (d < most) { most = d; which = `${b}${j} before ${a}${i}` }
          }
        }))
      }
      return { most, which }
    }
    then('同一格的兩個之間還有縫', (w) => { const g = least(w as never, w.rack.second); expect(g.most, g.which).toBeGreaterThan(0) })
    and('隔壁格靠水槽那一邊的，也碰不到這一格外面那一個', (w) => { const g = least(w as never, w.rack.bay - w.rack.second); expect(g.most, g.which).toBeGreaterThan(0) })
    and('每一根鋼線都在兩格中間：前面那一格的靠在它上面，後面那一個的盤緣碰不到它', (w) => {
      const lip = Math.max(...KINDS.flatMap((k) => (w.faces[k] as Faces[]).map((f) => f.top.reduce((m, v) => (v > m ? v : m), 0)))) * DRAIN_DEEP
      let near = -Infinity, far = Infinity
      for (const p of w.rack.pointsOf('SinkBasketWire')) { const s = w.rack.at(p), k = Math.round(s / w.rack.bay), d = s - k * w.rack.bay; near = Math.max(near, d); far = Math.min(far, d) }
      expect(near, '線的正面，到靠著它的盤底').toBeLessThan(0)
      expect(near, '真的靠著：不到 1 公釐').toBeGreaterThan(-0.001)
      expect(w.rack.second + lip, '外面那一個的盤緣').toBeLessThan(w.rack.bay + far)
    })
    and('盤子站在兩根橫桿上：橫桿隔多遠，程式裡就記多遠', (w) => {
      const z = (w.rack.pointsOf('SinkBasketWireRod') as [number, number, number][]).map((p) => Math.abs(p[2] - w.rack.first[2])), inner = z.filter((d) => d < DRAIN_RODS + 0.009)
      expect((Math.min(...inner) + Math.max(...inner)) / 2).toBeCloseTo(DRAIN_RODS, 3)
    })
  }, 30000)
  scenario('先每格插一個、靠水槽的先；每格都有了，才插第二個', ({ then, and }) => {
    const all = Array.from({ length: DRAIN_CAP }, (_, k) => [drainBay(k), drainRow(k)])
    then('前十五個各在自己的一格，從靠水槽的那頭排過去，隔得開、滴得乾', () => { expect(all.slice(0, 15)).toEqual(Array.from({ length: 15 }, (_, k) => [k, 0])) })
    and('後十五個插在前面那一個的外面，也從靠水槽的那頭開始', () => { expect(all.slice(15)).toEqual(Array.from({ length: 15 }, (_, k) => [k, 1])) })
    and('三十個，沒有兩個插在同一個位子', () => { expect(new Set(all.map(String)).size).toBe(DRAIN_CAP) })
  })
  scenario('乾了收回碗盤架：兩個兩個用手拿到托盤上，不是一次全到', ({ given, when, then, and }) => {
    const over = (t: number, n: number) => Array.from({ length: n }, (_, i) => offOver(t, i))
    given('一趟拿五個', (w) => { w.n = 5 })
    when('手才剛伸過去', (w) => { w.t = OFF_PAIR * OFF_HAND * 0.9; expect(offHand(w.t, 0)).toBeGreaterThan(0.9) })
    then('盤子都還插在自己的格子裡', (w) => { expect(over(w.t, w.n)).toEqual([0, 0, 0, 0, 0]) })
    and('先是頭兩個跟著手過來，後面的還在架上', () => {
      const o = over(OFF_PAIR * 0.8, 5)
      expect(o[0]).toBeGreaterThan(0.3)
      expect(o[1]).toBe(o[0])
      expect(o.slice(2)).toEqual([0, 0, 0])
    })
    and('拿完的那一刻，五個都在托盤上', (w) => { expect(over(offS(w.n), w.n)).toEqual([1, 1, 1, 1, 1]); expect(offS(w.n)).toBeGreaterThan(offS(2)) })
  })
})
