import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GRILLED, inPieces, servedPieces } from './foods'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { chunkLabels, layOff, laidPoint, OWN_MOST, type Chunk, type FoodMesh, type LayRoom } from '@/game/service/offSkewer'
import { PLATE_LIP, offPlate, plateFor } from '@/game/service/plateSize'
import { DISH_TITLE_EM, dishTitle, lineEm } from '@/game/service/plateTip'
import { tipIn } from '@/data/tipText'

// (a box as a mesh: its 8 corners, its 12 triangles; x along the stick, y up, z across)
type Box = { c: [number, number, number]; s: [number, number, number] }
const corners = ({ c, s }: Box) => {
  const p: number[] = []
  for (let i = 0; i < 8; i++) p.push(c[0] + (i & 1 ? 0.5 : -0.5) * s[0], c[1] + (i & 2 ? 0.5 : -0.5) * s[1], c[2] + (i & 4 ? 0.5 : -0.5) * s[2])
  return p
}
const FACES = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]
const meshOf = (boxes: Box[]): FoodMesh => ({ pos: boxes.flatMap(corners), index: boxes.flatMap((_, b) => FACES.map((f) => f + 8 * b)) })
const chunkOf = (b: Box): Chunk => { const p = corners(b); return { pts: p, tris: FACES.flatMap((f) => [p[3 * f], p[3 * f + 1], p[3 * f + 2]]) } }
// (three shishamo head to tail on the stick, as the model had them before item 1831: each 16.6 long, 13 apart, a little into the next)
const FISH: Box[] = [-0.13, 0, 0.13].map((x) => ({ c: [x, 0, 0], s: [0.166, 0.066, 0.07] }))
/** a round plate's room, in the pieces' own units; and half a long one's, with room for two of those fish end to end */
const ROOM: LayRoom = { along: 0.28, across: 0.28, power: 2 }, LONGER: LayRoom = { along: 0.42, across: 0.28, power: 5 }

/** what comes off a stick in pieces, and the way it's laid: the short ones (chicken, mushrooms, tomatoes) heaped, the long ones side by side */
const PIECES = GRILLED.filter(inPieces)
const LONG = ['Iwashi', 'Shishamo', 'Sausage', 'Shishito', 'KingOyster', 'Asparagus', 'Okra', 'Carrot', 'Gobo', 'Eggplant', 'EbiMaki']
const SEEDS = ['a', 'b', 'c', 'd']

/** a piece as it lies on its plate (each triangle's nine numbers): the box round it */
const boxOf = (t: Float32Array) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < t.length; i++) { lo[i % 3] = Math.min(lo[i % 3], t[i]); hi[i % 3] = Math.max(hi[i % 3], t[i]) } return { lo, hi } }
/** its points: its triangles' corners, the middles of their sides and of themselves, each once */
const pointsOf = (t: Float32Array) => {
  const seen = new Map<string, number[]>(), at = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]]
  for (let i = 0; i < t.length; i += 9) for (const [a, b, c] of at) { const p = [0, 1, 2].map((k) => a * t[i + k] + b * t[i + 3 + k] + c * t[i + 6 + k]); seen.set(p.map((v) => Math.round(v * 1e5)).join(), p) }
  return [...seen.values()]
}
/** the heights a line straight up through (x, z) goes through its skin at, the lowest first */
function through(t: Float32Array, x: number, z: number) {
  const out: number[] = []
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], az = t[i + 2], bx = t[i + 3], bz = t[i + 5], cx = t[i + 6], cz = t[i + 8]
    if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx) || z < Math.min(az, bz, cz) || z > Math.max(az, bz, cz)) continue
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(area) < 1e-14) continue
    const f = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area, g = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area
    if (f >= 0 && g >= 0 && f + g <= 1) out.push(t[i + 1] + f * (t[i + 4] - t[i + 1]) + g * (t[i + 7] - t[i + 1]))
  }
  return out.sort((a, b) => a - b)
}
/** how far a point is from the triangle at `i` */
function offTriangle(t: Float32Array, i: number, p: readonly number[]) {
  const ab = [0, 1, 2].map((k) => t[i + 3 + k] - t[i + k]), ac = [0, 1, 2].map((k) => t[i + 6 + k] - t[i + k]), ap = [0, 1, 2].map((k) => p[k] - t[i + k])
  const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], far = (u: number, v: number) => Math.hypot(...[0, 1, 2].map((k) => ap[k] - u * ab[k] - v * ac[k]))
  const aa = dot(ab, ab), bb = dot(ac, ac), ob = dot(ab, ac), pa = dot(ap, ab), pb = dot(ap, ac), den = aa * bb - ob * ob
  const u = den > 1e-18 ? (bb * pa - ob * pb) / den : -1, v = den > 1e-18 ? (aa * pb - ob * pa) / den : -1
  if (u >= 0 && v >= 0 && u + v <= 1) return far(u, v)
  // (past its sides: the nearest on any of the three)
  const in01 = (x: number) => Math.min(1, Math.max(0, x)), s = in01(pa / (aa || 1)), r = in01(pb / (bb || 1)), bc = aa + bb - 2 * ob, w = in01((pb - pa - ob + aa) / (bc || 1))
  return Math.min(far(s, 0), far(0, r), far(1 - w, w))
}
/** the most any piece is in another, and the most any is off what's to hold it up (the plate, its lip, another piece), metres */
function faults(id: string, seed: string, own = 1) {
  const { pieces } = servedPieces(id, seed, own), kind = plateFor([id]), box = pieces.map(boxOf), pts = pieces.map(pointsOf)
  let deep = 0, hang = 0
  const over = (i: number, x: number, z: number) => x >= box[i].lo[0] && x <= box[i].hi[0] && z >= box[i].lo[2] && z <= box[i].hi[2]
  pieces.forEach((t, i) => {
    let gap = Infinity
    for (const [x, y, z] of pts[i]) {
      const d = -offPlate(kind, x, z)
      if (d > 0) gap = Math.min(gap, Math.abs(y - (d > PLATE_LIP.foot ? 0 : d <= PLATE_LIP.top ? PLATE_LIP.high : (PLATE_LIP.high * (PLATE_LIP.foot - d)) / (PLATE_LIP.foot - PLATE_LIP.top))))
      pieces.forEach((u, j) => {
        if (j === i || !over(j, x, z)) return
        const c = through(u, x + 1.3e-7, z - 0.7e-7)
        if (c.length && c.length % 2 === 0 && c.filter((h) => h > y).length % 2 === 1) { let n = Infinity; for (let q = 0; q < u.length; q += 9) n = Math.min(n, offTriangle(u, q, [x, y, z])); deep = Math.max(deep, n) }
        if (c.length) gap = Math.min(gap, Math.abs(y - c[c.length - 1]))
      })
    }
    pieces.forEach((_, j) => { if (j !== i) for (const [x, y, z] of pts[j]) if (over(i, x, z)) { const c = through(t, x + 1.3e-7, z - 0.7e-7); if (c.length) gap = Math.min(gap, Math.abs(c[0] - y)) } })
    hang = Math.max(hang, gap)
  })
  return { deep, hang }
}

feature('從串上取下的料擺在盤上（店主要的，第 1669 項：「那下來還是有一串的感覺，應修正」；第 1831 項：「請做得豐富、飽滿一些」）', () => {
  scenario('串上的每一塊分得出來，眼睛、鹽粒跟著它所在的那一塊', ({ given, then, and }) => {
    let got: ReturnType<typeof chunkLabels>
    given('三尾柳葉魚頭接尾串在一起，每尾一顆眼睛（另一個網格）', (w) => {
      w.eyes = FISH.map((f) => ({ c: [f.c[0] + 0.07, 0.01, 0.036], s: [0.02, 0.02, 0.004] }))
      got = chunkLabels([meshOf(FISH), meshOf(w.eyes)], [1, 0, 0])
    })
    then('分成三塊，照串上的順序', () => {
      expect(got.n).toBe(3)
      expect([...got.labels[0]].filter((_, i) => i % 8 === 0)).toEqual([0, 1, 2])
    })
    and('每顆眼睛在它那尾魚上', () => { expect([...got.labels[1]].filter((_, i) => i % 8 === 0)).toEqual([0, 1, 2]) })
  })
  scenario('一整條魚、一隻蝦不會被拆開', ({ then, and }) => {
    then('整條魚和牠的鰭是一塊', () => {
      const fin: Box = { c: [0.11, 0, 0], s: [0.05, 0.06, 0.004] }
      expect(chunkLabels([meshOf([{ c: [0, 0, 0], s: [0.18, 0.07, 0.04] }]), meshOf([fin])], [1, 0, 0]).n).toBe(1)
    })
    and('蝦身和伸到前面的細長觸鬚是一塊', () => {
      const feelers: Box[] = [0.03, -0.03].map((z) => ({ c: [-0.35, 0, z], s: [0.36, 0.004, 0.004] }))
      expect(chunkLabels([meshOf([{ c: [0, 0, 0], s: [0.35, 0.12, 0.09] }]), meshOf(feelers)], [1, 0, 0]).n).toBe(1)
    })
    and('菜單上的整條魚、魚片、魷魚都是一塊', () => { for (const id of ['Saury', 'Mackerel', 'Aji', 'ExtraFish', 'Nodoguro', 'Hokke', 'Salmon', 'Buri', 'Gindara', 'Squid', 'Kinki', 'OdoriAyu', 'ToroIwashi']) expect(SERVED_SHAPES[id].chunks, id).toBe(1) })
  })
  scenario('從串上取下的料堆成一堆或排成一把，不會排成一直線', ({ given, then, and }) => {
    given(`菜單上 ${PIECES.length} 種串燒，每種看四盤`, (w) => { w.served = PIECES.flatMap((id) => SEEDS.map((seed) => ({ id, ...servedPieces(id, seed) }))) })
    then('長條的（沙丁魚、柳葉魚、蘆筍、秋葵…）排成一把，方塊、圓塊的堆成一堆', (w) => { for (const s of w.served) expect(s.laid.style, s.id).toBe(LONG.includes(s.id) ? 'bundle' : 'heap') })
    and('一把的頭都朝同一邊，散開不超過四十度', (w) => {
      for (const s of w.served) if (s.laid.style === 'bundle') {
        const ways = s.pieces.map((_: Float32Array, i: number) => Math.atan2(-s.laid.m[12 * i + 8], s.laid.m[12 * i]))
        for (const a of ways) for (const b of ways) expect(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), s.id).toBeLessThan(0.7)
      }
    })
    and('一堆的各轉各的，中心不在一條線上', (w) => {
      for (const s of w.served) if (s.laid.style === 'heap') {
        const mid = s.pieces.map((t: Float32Array) => { const b = boxOf(t); return [(b.lo[0] + b.hi[0]) / 2, (b.lo[2] + b.hi[2]) / 2] }), n = mid.length
        // (how broad the lot of middles is across the way they're longest)
        const mx = mid.reduce((q: number, p: number[]) => q + p[0], 0) / n, mz = mid.reduce((q: number, p: number[]) => q + p[1], 0) / n
        let xx = 0, zz = 0, xz = 0
        for (const [x, z] of mid) { xx += (x - mx) ** 2; zz += (z - mz) ** 2; xz += (x - mx) * (z - mz) }
        const least = (xx + zz) / 2 - Math.hypot((xx - zz) / 2, xz)
        expect(Math.sqrt(least / n), s.id).toBeGreaterThan(0.004)
      }
    })
    and('五塊以上的疊得起來：至少一塊在別塊上面', (w) => { for (const s of w.served) if (s.pieces.length >= 5) expect(s.pieces.some((t: Float32Array) => boxOf(t).lo[1] > 0.012), s.id).toBe(true) })
  })
  scenario('每一塊都有東西托著，不會浮著，也不會陷進另一塊', ({ given, when, then, and }) => {
    given('每一種串燒，連大一點、小一點的份', (w) => { w.of = PIECES.flatMap((id) => [...SEEDS.map((seed) => [id, seed, 1] as const), [id, 'a', OWN_MOST] as const, [id, 'b', 0.96] as const]) })
    when('一塊一塊量', (w) => { w.got = w.of.map(([id, seed, own]: [string, string, number]) => ({ id, ...faults(id, seed, own) })) })
    then('每一塊都碰著盤面、盤緣或下面那一塊（上下差不到 4 公釐：描邊的線差不多就那麼寬）', (w) => { for (const g of w.got) expect(g.hang, g.id).toBeLessThan(0.004) })
    and('沒有一塊陷進另一塊超過 2.5 公釐，平均不到半公釐', (w) => {
      for (const g of w.got) expect(g.deep, g.id).toBeLessThan(0.0025)
      expect(w.got.reduce((q: number, g: { deep: number }) => q + g.deep, 0) / w.got.length).toBeLessThan(0.0005)
    })
  }, 60000)
  scenario('同一份每次擺得一樣，不同份擺得不一樣，整份都在盤子裡', ({ given, then, and }) => {
    given('五尾柳葉魚、一串蔥肉串', () => {})
    then('同一份擺兩次一模一樣', () => { for (const id of ['Shishamo', 'Yakitori']) expect(Array.from(servedPieces(id, 'a').laid.m), id).toEqual(Array.from(servedPieces(id, 'a').laid.m)) })
    and('另一份不一樣', () => { for (const id of ['Shishamo', 'Yakitori']) expect(new Set(SEEDS.map((s) => servedPieces(id, s).laid.m.join())).size, id).toBeGreaterThan(1) })
    and('不管大小，伸出盤緣不到 7 公釐（蘆筍的尖），碰不到旁邊的醬油碟', () => {
      for (const id of PIECES) for (const seed of SEEDS) for (const own of [0.96, 1, OWN_MOST]) for (const t of servedPieces(id, seed, own).pieces) for (let i = 0; i < t.length; i += 3) expect(offPlate(plateFor([id]), t[i], t[i + 2]), id).toBeLessThan(0.007)
    })
    and('只有一塊的不用擺', () => { expect(layOff([chunkOf(FISH[0])], 'a', ROOM)).toBeNull() })
  }, 60000)
  scenario('長條的料在圓盤上排成一把；放得下兩條頭接尾的長地方，就散開來堆，不擠成一把留下兩邊空著', ({ given, then, and }) => {
    given('三尾 16.6 公分的魚', (w) => { w.fish = FISH.map(chunkOf) })
    then('圓盤大的地方排成一把，長的地方散開', (w) => { expect(layOff(w.fish, 'a', ROOM)!.style).toBe('bundle'); expect(layOff(w.fish, 'a', LONGER)!.style).toBe('heap') })
    and('都在那個地方裡（超出不到一成）', (w) => {
      for (const room of [ROOM, LONGER]) {
        const laid = layOff(w.fish, 'a', room)!, pts = FISH.flatMap((b, i) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => laidPoint(laid, i, ...corners(b).slice(3 * k, 3 * k + 3) as [number, number, number])))
        for (const [k, most] of [[0, room.along], [2, room.across]] as const) expect(Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k]))).toBeLessThanOrEqual(most * 1.1)
      }
    })
  })
})

feature('指著盛了菜的盤子會說是什麼菜（店主要的，第 1669 項：「我hover過去應該要標示出是甚麼料理」）', () => {
  scenario('一道菜就說那道菜的名字，跟菜單一樣', ({ then, and }) => {
    then('中文', () => { expect(dishTitle([{ full: '鹽烤柳葉魚', short: '柳葉魚' }, { full: '鹽烤柳葉魚', short: '柳葉魚' }], 'zh')).toBe('鹽烤柳葉魚') })
    and('日文', () => { expect(dishTitle([{ full: '塩焼きししゃも', short: 'ししゃも' }], 'ja')).toBe('塩焼きししゃも') })
    and('英文', () => { expect(dishTitle([{ full: 'Salt Grilled Shishamo', short: 'Shishamo' }], 'en')).toBe('Salt Grilled Shishamo') })
    and('盤子上沒有菜了，就照舊說盤子的名字', () => { expect(dishTitle([], 'zh')).toBeNull() })
    and('畫面翻譯時不會改掉菜名', () => { expect(tipIn('塩焼きししゃも', 'ja')).toBe('塩焼きししゃも'); expect(tipIn('Salt Grilled Shishamo', 'en')).toBe('Salt Grilled Shishamo') })
  })
  scenario('兩道以上的菜、名字很長的菜，都擠在一行裡不斷行', ({ then, and }) => {
    then('兩道放得下就都說', () => { expect(dishTitle([{ full: '鹽烤柳葉魚', short: '柳葉魚' }, { full: '鹽烤雞肉串', short: '雞肉串' }], 'zh')).toBe('鹽烤柳葉魚、鹽烤雞肉串') })
    and('三道說第一道和還有幾道', () => {
      expect(dishTitle([{ full: '鹽烤柳葉魚', short: '柳葉魚' }, { full: '鹽烤雞肉串', short: '雞肉串' }, { full: '烤香菇', short: '香菇' }], 'zh')).toBe('鹽烤柳葉魚等 3 道')
      expect(dishTitle([{ full: '塩焼きししゃも', short: 'ししゃも' }, { full: '焼き鳥', short: '焼き鳥' }, { full: '焼き椎茸', short: '椎茸' }], 'ja')).toBe('塩焼きししゃもほか 2 品')
    })
    and('英文的長菜名先拿掉配料，還太長就只說食材', () => {
      expect(dishTitle([{ full: 'Salt & Soy Grilled Saury with Wasabi & Lemon', short: 'Saury' }], 'en')).toBe('Salt & Soy Grilled Saury')
      expect(dishTitle([{ full: 'Salt & Soy & Miso Grilled King Oyster Mushroom with Shichimi', short: 'King Oyster' }], 'en')).toBe('King Oyster')
    })
    and('說出來的每一行都不超過標題的寬度', () => {
      const lists = [[{ full: 'Salt & Soy Grilled Saury with Wasabi & Lemon', short: 'Saury' }, { full: 'Miso Grilled Pork Belly with Yuzu Kosho', short: 'Pork Belly' }],
        [{ full: '鹽醬烤秋刀魚佐檸檬芥末', short: '秋刀魚' }, { full: '味噌烤五花肉串', short: '五花肉串' }, { full: '烤玉米', short: '玉米' }]]
      for (const l of lists) for (const lang of ['zh', 'ja', 'en'] as const) expect(lineEm(dishTitle(l, lang)!)).toBeLessThanOrEqual(DISH_TITLE_EM)
    })
  })
})
