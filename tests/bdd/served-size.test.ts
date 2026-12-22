import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GRILLED, MODEL, ROAST, bodyOf, inPieces, servedPieces } from './foods'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { GARNISHES } from '@/game/service/garnish'
import { OWN_MOST } from '@/game/service/offSkewer'
import { PLATE_DIMS, PLATE_EDGE, SERVED_THICK, fitsOn, offPlate, plateFor, platePlan, servedBoost, widthOn } from '@/game/service/plateSize'
import { shapesOf } from '../../scripts/served-shapes.mjs'

// (item 1831, the owner's 「燒烤出來的食物看起來太虛、小小的，比例很不真實。請做得豐富、飽滿一些，讓東西看起來就很好吃」, items 272, 1333 and 1556 again:
// the food was drawn at three fifths of its size on the fire, then brought up to a length its kind was to have, on plates a third smaller. Now
// it's one size from the fire to the last bite, and the plates are made to it)
const metres = (id: string, own = 1) => SERVED_SHAPES[id].size.map((v) => (v / 1000) * own) as unknown as [number, number, number]
// (how big the food's drawn on a plate and in a takeaway's box, against the fire's, read off barPlaces' source: it brings in the fire, which
// needs a page)
const PLACES = readFileSync('src/shops/grill/roasting/barPlaces.ts', 'utf8')
const ON_PLATE = Number(/export const BAR_FOOD_SCALE = ([\d.]+) \* GRILL_SCALE/.exec(PLACES)?.[1]), IN_BOX = Number(/export const TAKEOUT_FOOD = ([\d.]+)/.exec(PLACES)?.[1])

/**
 * What's on a plate ordered with one thing on it, seen from above: how much of the whole plate the food covers, the food and its garnish, and
 * how much of the food's over the plate's edge (of the food); and how high it stands (the bar's metres). Its triangles as they lie, laid out as
 * the game lays them, over a grid of 2 mm
 */
function seen(id: string) {
  const plan = platePlan([id]), spot = plan.spots[0], unit = 0.5 * plan.size, { l, w } = PLATE_DIMS[plan.kind]
  const cell = 0.002, nx = Math.ceil((l + 0.04) / cell), nz = Math.ceil((w + 0.04) / cell), on = new Uint8Array(nx * nz)
  let tris: Float32Array[]
  if (spot.room) tris = servedPieces(id, `seat|${id}|0`).pieces
  else {
    // (in one piece: its middle at its place)
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], meshes = bodyOf(id)
    for (const { pos } of meshes) for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]) }
    tris = meshes.map(({ pos, index }) => Float32Array.from(Array.from(index!).flatMap((v) => [
      (pos[3 * v] - (lo[0] + hi[0]) / 2) * unit + spot.along, (pos[3 * v + 1] - lo[1]) * unit, (pos[3 * v + 2] - (lo[2] + hi[2]) / 2) * unit - spot.across])))
  }
  const at = (k: number, n: number) => (k - (n - 1) / 2) * cell
  let high = 0
  for (const t of tris) for (let i = 0; i < t.length; i += 9) {
    const [ax, , az, bx, , bz, cx, , cz] = t.subarray(i, i + 9), area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    high = Math.max(high, t[i + 1], t[i + 4], t[i + 7])
    if (Math.abs(area) < 1e-12) continue
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) / cell + (nx - 1) / 2)), i1 = Math.min(nx - 1, Math.ceil(Math.max(ax, bx, cx) / cell + (nx - 1) / 2))
    const j0 = Math.max(0, Math.floor(Math.min(az, bz, cz) / cell + (nz - 1) / 2)), j1 = Math.min(nz - 1, Math.ceil(Math.max(az, bz, cz) / cell + (nz - 1) / 2))
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const x = at(k, nx) - ax, z = at(j, nz) - az, f = (x * (cz - az) - (cx - ax) * z) / area, g = ((bx - ax) * z - x * (bz - az)) / area
      if (f >= 0 && g >= 0 && f + g <= 1) on[j * nx + k] = 1
    }
  }
  let plate = 0, food = 0, beside = 0, over = 0
  const g = plan.garnish, [gl, gw] = g ? GARNISHES[g.set].size : [1, 1]
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = at(i, nx), z = at(j, nz), inside = offPlate(plan.kind, x, z) <= 0, has = on[j * nx + i] === 1
    if (inside) plate++
    if (has && inside) food++; else if (has) over++
    else if (inside && g && ((x - g.x) / (gl / 200)) ** 2 + ((z - g.z) / (gw / 200)) ** 2 <= 1) beside++
  }
  return { id, kind: plan.kind, food: food / plate, all: (food + beside) / plate, over: over / (food + over), high }
}

feature('上桌的份量：豐富、飽滿，從火上到客人面前一樣大（第 1831 項）', () => {
  scenario('食物只有一個大小：火上、鐵盤、出餐口、客人面前都一樣', ({ then, and, but }) => {
    then('盤子上的食物跟火上的一樣大（以前上桌只剩六成）', () => { expect(ON_PLATE).toBe(0.5) })
    and('每一樣照模型的大小上桌，不再放大；最寬的花魚為了留住盤緣小 1.4%', () => { for (const id of GRILLED) { const b = servedBoost(id, metres(id)); expect(b, id).toBeLessThanOrEqual(1); expect(b, id).toBeGreaterThan(0.98) } })
    and('大一點的那份也放得進自己的盤子，頂多小一點點（6% 以內）', () => {
      for (const id of GRILLED) {
        const m = metres(id, OWN_MOST), b = servedBoost(id, m), k = plateFor([id])
        expect(b, id).toBeGreaterThan(0.94); expect(b, id).toBeLessThanOrEqual(1)
        if (!inPieces(id)) { expect(m[0] * b, id).toBeLessThanOrEqual(fitsOn(k) + 1e-9); expect(m[1] * b, id).toBeLessThanOrEqual(widthOn(k) + 1e-9); expect(m[2] * b, id).toBeLessThanOrEqual(SERVED_THICK + 1e-9) }
      }
    })
    and('量不到大小的，不變', () => { expect(servedBoost('Mackerel', [0, 0, 0])).toBe(1); expect(servedBoost('Mackerel', [NaN, 0.1, 0.05])).toBe(1); expect(servedBoost('MisoSoup', [0.05, 0.05, 0.02])).toBe(1) })
    but('外帶盒裡照盒子的格子縮小', () => { expect(IN_BOX).toBeGreaterThan(0.4); expect(IN_BOX).toBeLessThan(2 * ON_PLATE) })
  })

  scenario('擺盤用的大小與輪廓，就是模型的', ({ given, then, and }) => {
    given('菜單上每一樣烤的東西', (w) => { w.shapes = shapesOf(MODEL, Object.keys(ROAST.times), ROAST.loose) })
    then('菜單上每一樣上盤的烤物，表上都有', () => { expect(GRILLED).toHaveLength(38); for (const id of GRILLED) expect(SERVED_SHAPES[id], id).toBeDefined() })
    and('跟模型量出來的一模一樣（換了模型要重跑 scripts/served-shapes.mjs）', (w) => { for (const id of Object.keys(w.shapes)) expect(SERVED_SHAPES[id], id).toEqual(w.shapes[id]) })
  })

  scenario('份量多：串上的料一塊一塊的，至少三大塊，小的五塊以上', ({ then, and }) => {
    then('一串雞肉串是四塊雞肉、三段蔥（以前三小塊、兩段蔥）', () => { expect(SERVED_SHAPES.Yakitori.chunks).toBe(7) })
    and('五花、米血糕、番茄、小黃瓜、青椒、甜椒、竹莢魚乾那樣的小魚都五塊以上', () => { for (const id of ['PorkBelly', 'BloodCake', 'Tomato', 'Cucumber', 'Piman', 'Paprika', 'Iwashi', 'Shishamo']) expect(SERVED_SHAPES[id].chunks, id).toBeGreaterThanOrEqual(5) })
    and('秋葵、獅子唐、蘆筍七根以上', () => { for (const id of ['Okra', 'Shishito', 'Asparagus']) expect(SERVED_SHAPES[id].chunks, id).toBeGreaterThanOrEqual(7) })
    and('沒有一串少於三塊', () => { for (const id of GRILLED) if (inPieces(id)) expect(SERVED_SHAPES[id].chunks, id).toBeGreaterThanOrEqual(3) })
  })

  scenario('盤子看起來是滿的，不是空盤上一點點', ({ given, then, and }) => {
    given('每一樣單點一份，照遊戲的擺法放在它的盤子上，從正上方看', (w) => { w.plates = GRILLED.map(seen) })
    then('平均佔整個盤子（含盤緣）一半以上，連盤飾六成（以前平均兩成一）', (w) => {
      const mean = (k: 'food' | 'all') => w.plates.reduce((a: number, p: ReturnType<typeof seen>) => a + p[k], 0) / w.plates.length
      expect(mean('food')).toBeGreaterThan(0.52); expect(mean('all')).toBeGreaterThan(0.58)
    })
    and('每一樣都至少佔四成（年糕烤開以後才鼓起來，剛放上去時三成；秋刀魚本來就又長又細，兩成半，連盤飾三成半，底下還墊一片竹葉）', (w) => {
      for (const p of w.plates) expect(p.food, p.id).toBeGreaterThan(p.id === 'NetMochi' ? 0.3 : p.id === 'Saury' ? 0.25 : 0.4)
      expect(w.plates.find((p: ReturnType<typeof seen>) => p.id === 'Saury').all).toBeGreaterThan(0.35)
    })
    and('沒有東西掉出盤緣（最多盤外 2%）', (w) => { for (const p of w.plates) expect(p.over, p.id).toBeLessThan(0.02) })
    and('有高度：一串的料、一片魚都疊到或厚到 5 公分以上', (w) => { for (const p of w.plates) if (inPieces(p.id) || ['Salmon', 'Buri', 'Gindara'].includes(p.id)) expect(p.high, p.id).toBeGreaterThan(0.05) })
  }, 60000)

  scenario('秋刀魚是瘦長的一條，不是胖胖的一條', ({ given, then, and }) => {
    given('牠的輪廓，魚身到背鰭以前最寬的地方就是身高', (w) => {
      const { size, back, front } = SERVED_SHAPES.Saury
      w.long = size[0]; w.thick = size[2]; w.deep = Math.max(...back.slice(0, 9).map((b, i) => b + front[i]))
    })
    then('身長是身高的六倍以上（被退回的那版四倍多）', (w) => { expect(w.long / w.deep).toBeGreaterThan(6) })
    and('身體是扁的，厚度不到身高的三分之二，從吧台斜斜看下去也是瘦的', (w) => { expect(w.thick / w.deep).toBeLessThan(0.67) })
  })

  scenario('整條魚頭尾接近盤緣，不掉出去', ({ then }) => {
    then('秋刀魚、鯖魚、竹筴魚、香魚、喉黑、花魚、魷魚：盤長的八成五以上，兩端留得下盤緣', () => {
      for (const id of ['Saury', 'Mackerel', 'Aji', 'ExtraFish', 'Nodoguro', 'Hokke', 'Squid']) {
        expect(plateFor([id]), id).toBe('long')
        expect(metres(id)[0] / PLATE_DIMS.long.l, id).toBeGreaterThan(0.85); expect(metres(id)[0], id).toBeLessThanOrEqual(PLATE_DIMS.long.l - 2 * PLATE_EDGE)
      }
    })
  })
})
