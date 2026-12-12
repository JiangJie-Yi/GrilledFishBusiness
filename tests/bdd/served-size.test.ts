import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { BOOST_MAX, FILLETS, LOOSE_DISHES, OFF_PLATE, PLATE_DIMS, SERVED_FOOT, SERVED_LEN, SERVED_THICK, SERVED_VARY, fitsOn, plateFor, servedBoost, servedLen, servedVary, widthOn } from '@/game/service/plateSize'

// (item 1333, the owner's 「食物比例真的太小了」, item 272 again: two scallop skewers circled on a long plate, each two fifths of its length)
const GRILLED = Object.keys(DISHES.find((d) => d.id === 'grilledfish')!.roast!.times).filter((id) => !OFF_PLATE.has(id))
const WHOLE = ['Fish', 'ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Hokke', 'Nodoguro', 'Squid']
/** in chunks or in a heap: a third of the long plate and more, not half (brought as long, a fist's chunks) */
const CHUNKY = ['Sausage', 'Tomato', 'Paprika', 'Shishito', 'BloodCake', 'Gobo']
const SKEWERED = GRILLED.filter((id) => !LOOSE_DISHES.has(id) && !FILLETS.has(id) && !WHOLE.includes(id))
/** the models' sizes at the plates' old size (the bar's metres, longest first: tests/e2e/_sizes1333.mjs, one portion each; item 1556, the food
 * drawn plumper: measured again, each model's own size without a portion's random size, _sizes1556.mjs) */
const MODEL: Record<string, [number, number, number]> = {
  Scallop: [0.1018, 0.0319, 0.0233], Gobo: [0.0668, 0.0601, 0.0163], Paprika: [0.0861, 0.0501, 0.0494], Squid: [0.2632, 0.0765, 0.0329],
  Nodoguro: [0.1909, 0.099, 0.0527], ShrimpSkewer: [0.2416, 0.062, 0.0472], Potato: [0.0833, 0.0499, 0.033], Yakitori: [0.1046, 0.0341, 0.0264]
}
const served = (id: string, vary = 1) => MODEL[id].map((v) => v * servedBoost(id, MODEL[id], vary))
/** every model, as _sizes1556.mjs measured it (the plain fish's is the extra fish's) */
const MODELS: Record<string, [number, number, number]> = {
  Aji: [0.1996, 0.0655, 0.0411], Asparagus: [0.0961, 0.0591, 0.0125], BloodCake: [0.048, 0.0225, 0.0165], Buri: [0.0771, 0.0472, 0.0284],
  Carrot: [0.1023, 0.0191, 0.012], Cucumber: [0.0964, 0.0384, 0.0135], Daikon: [0.039, 0.039, 0.015], Eggplant: [0.0902, 0.0251, 0.0135],
  ExtraFish: [0.2218, 0.0817, 0.0516], Fish: [0.2218, 0.0817, 0.0516], Gindara: [0.0695, 0.0429, 0.0337], Gobo: [0.0668, 0.0601, 0.0163],
  GrilledCorn: [0.126, 0.036, 0.036], GrilledShiitake: [0.1966, 0.0603, 0.0351], Hokke: [0.1398, 0.0535, 0.0204], Iwashi: [0.1452, 0.0473, 0.0315],
  KingOyster: [0.1205, 0.0817, 0.0156], Mackerel: [0.2435, 0.076, 0.0527], Negi: [0.1033, 0.0262, 0.0147], NetMochi: [0.0552, 0.0415, 0.0301],
  Nodoguro: [0.1909, 0.099, 0.0527], Okra: [0.1401, 0.1025, 0.03], Onigiri: [0.0644, 0.0609, 0.0312], Onion: [0.0586, 0.0509, 0.0126],
  Paprika: [0.0861, 0.0501, 0.0494], Piman: [0.0935, 0.0435, 0.0382], PorkBelly: [0.0873, 0.0292, 0.0279], Potato: [0.0833, 0.0499, 0.033],
  Salmon: [0.077, 0.0435, 0.0266], Saury: [0.2726, 0.0529, 0.0343], Sausage: [0.076, 0.0307, 0.0252], Scallop: [0.1018, 0.0319, 0.0233],
  Shishamo: [0.1382, 0.0277, 0.02], Shishito: [0.1381, 0.0971, 0.035], ShrimpSkewer: [0.2416, 0.062, 0.0472], Squid: [0.2632, 0.0765, 0.0329],
  SweetPotato: [0.1414, 0.0427, 0.0415], Tomato: [0.0722, 0.0267, 0.0239], Yakitori: [0.1046, 0.0341, 0.0264]
}

feature('上桌的份量：食物照盤子的比例（第 1333 項）', () => {
  scenario('每一樣烤物都有上桌時的長度', ({ then }) => {
    then('菜單上每樣烤的東西都有', () => { for (const id of GRILLED) expect(SERVED_LEN[id], id).toBeGreaterThan(0) })
  })
  scenario('單點一樣時，放得進它自己的盤子', ({ then, and }) => {
    then('長角皿兩端各留 1 公分、丸皿與豆皿不超過九成寬', () => {
      for (const id of GRILLED) { const k = plateFor([id]); expect(servedLen(id), `${id} 在 ${k}`).toBeLessThanOrEqual(fitsOn(k) + 1e-9) }
    })
    and('一整條秋刀魚剛好放得進長角皿', () => { expect(servedLen('Saury')).toBeLessThanOrEqual(PLATE_DIMS.long.l - 0.02) })
    and('比豆皿長的地瓜不上豆皿，改放長角皿', () => { expect(plateFor(['SweetPotato'])).toBe('long') })
    and('年糕、飯糰、馬鈴薯、白蘿蔔排單點還是豆皿', () => { for (const id of ['NetMochi', 'Onigiri', 'Potato', 'Daikon']) expect(plateFor([id]), id).toBe('mame') })
  })
  scenario('盤子看起來是滿的，不是空盤上一點點', ({ then, and }) => {
    then('細長的串燒至少佔長角皿長度的一半（店主圈的兩串干貝以前不到四成）', () => {
      for (const id of SKEWERED) if (!CHUNKY.includes(id)) expect(servedLen(id) / PLATE_DIMS.long.l, id).toBeGreaterThanOrEqual(0.5)
    })
    and('一塊一塊的、堆著的（香腸、番茄、甜椒、獅子唐、米血糕、牛蒡）至少佔三分之一', () => {
      for (const id of CHUNKY) expect(servedLen(id) / PLATE_DIMS.long.l, id).toBeGreaterThanOrEqual(1 / 3)
    })
    and('整條魚至少佔長角皿的一半', () => { for (const id of ['Saury', 'Aji', 'Iwashi', 'Shishamo', 'Hokke', 'Nodoguro']) expect(servedLen(id) / PLATE_DIMS.long.l, id).toBeGreaterThanOrEqual(0.5) })
    and('一片魚片至少佔丸皿的四分之三', () => { for (const id of FILLETS) expect(servedLen(id) / PLATE_DIMS.round.w, id).toBeGreaterThanOrEqual(0.75) })
    and('單點的小件至少佔豆皿的七成', () => { for (const id of GRILLED) if (plateFor([id]) === 'mame') expect(servedLen(id) / PLATE_DIMS.mame.w, id).toBeGreaterThanOrEqual(0.7) })
  })
  scenario('照模型量到的大小放大到上桌長度，但不超出盤子、不變成一大塊', ({ then, and, but }) => {
    then('干貝串模型 10.2 公分，放大到 18 公分', () => { expect(served('Scallop')[0]).toBeCloseTo(0.18, 6) })
    and('雞肉串放大到 15 公分', () => { expect(served('Yakitori')[0]).toBeCloseTo(0.15, 6) })
    and('已經夠長的（蝦串 24.2 公分）不變', () => { expect(servedBoost('ShrimpSkewer', MODEL.ShrimpSkewer)).toBe(1) })
    but('三根交叉的牛蒡不會比長角皿寬', () => { expect(served('Gobo')[1]).toBeLessThanOrEqual(widthOn('long') + 1e-9) })
    and('甜椒一塊一塊的，厚不超過 5.5 公分', () => { expect(SERVED_THICK).toBe(0.055); expect(served('Paprika')[2]).toBeLessThanOrEqual(SERVED_THICK + 1e-9) })
    and('比盤子長的魷魚（大的一份，模型的 1.2 倍）縮到放得進長角皿（兩端各留 1 公分）', () => {
      const big = MODEL.Squid.map((v) => v * 1.2) as [number, number, number]
      expect(big[0]).toBeGreaterThan(fitsOn('long')); expect(big[0] * servedBoost('Squid', big)).toBeCloseTo(fitsOn('long'), 6)
    })
    and('鰭張開的紅喉不比長角皿寬', () => { expect(served('Nodoguro')[1]).toBeLessThanOrEqual(PLATE_DIMS.long.w + 1e-9) })
    and('比豆皿長的馬鈴薯縮到放得進豆皿', () => { expect(served('Potato')[0]).toBeLessThanOrEqual(fitsOn('mame') + 1e-9) })
    but('最多放大 BOOST_MAX 倍', () => { expect(servedBoost('Daikon', [0.01, 0.01, 0.003])).toBe(BOOST_MAX) })
    and('沒有上桌長度或量不到大小的，不變', () => {
      expect(servedBoost('MisoSoup', [0.05, 0.05, 0.02])).toBe(1); expect(servedBoost('Scallop', [0, 0, 0])).toBe(1); expect(servedBoost('Scallop', [NaN, 0.04, 0.02])).toBe(1)
    })
  })
  scenario('擺盤用的大小，就是模型放大到上桌時的大小', ({ then }) => {
    then('每一樣的長、寬跟模型照 servedBoost 放大後差不到 2 公釐', () => {
      for (const id of GRILLED) {
        const m = MODELS[id], b = servedBoost(id, m)
        expect(Math.abs(SERVED_FOOT[id][0] - m[0] * b), `${id} 長`).toBeLessThan(0.002)
        expect(Math.abs(SERVED_FOOT[id][1] - m[1] * b), `${id} 寬`).toBeLessThan(0.002)
      }
    })
  })
  scenario('每一份長短差一點點，同一份每次一樣', ({ then, and }) => {
    const keys = Array.from({ length: 400 }, (_, i) => `Scallop-${i}`)
    then('每一份都在上桌長度的上下 8% 以內', () => {
      expect(SERVED_VARY).toBe(0.08)
      for (const k of keys) { const v = servedVary(k); expect(v, k).toBeGreaterThanOrEqual(1 - SERVED_VARY - 1e-9); expect(v, k).toBeLessThanOrEqual(1 + SERVED_VARY + 1e-9) }
    })
    and('同一份算幾次都一樣', () => { for (const k of keys.slice(0, 20)) expect(servedVary(k)).toBe(servedVary(k)) })
    and('不是每一份都一樣長：長的短的都有，平均在上桌長度上', () => {
      const vs = keys.map(servedVary), mean = vs.reduce((a, b) => a + b, 0) / vs.length
      expect(Math.min(...vs)).toBeLessThan(0.95); expect(Math.max(...vs)).toBeGreaterThan(1.05); expect(Math.abs(mean - 1)).toBeLessThan(0.01)
    })
    and('這一份要長 4% 時，干貝串放大到 18 公分的 1.04 倍', () => { expect(served('Scallop', 1.04)[0]).toBeCloseTo(0.18 * 1.04, 6) })
  })
})
