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
/** the models' sizes at the plates' old size (the bar's metres, longest first: tests/e2e/_sizes1333.mjs, one portion each) */
const MODEL: Record<string, [number, number, number]> = {
  Scallop: [0.119, 0.042, 0.025], Gobo: [0.057, 0.038, 0.012], Paprika: [0.083, 0.042, 0.041], Squid: [0.317, 0.1, 0.034],
  Nodoguro: [0.195, 0.112, 0.037], ShrimpSkewer: [0.247, 0.058, 0.048], Potato: [0.092, 0.057, 0.034], Yakitori: [0.08, 0.023, 0.019],
}
const served = (id: string, vary = 1) => MODEL[id].map((v) => v * servedBoost(id, MODEL[id], vary))
/** every model, as _sizes1333.mjs measured it (the plain fish's is the extra fish's) */
const MODELS: Record<string, [number, number, number]> = {
  Aji: [0.1863, 0.06, 0.0238], Asparagus: [0.1224, 0.0672, 0.0125], BloodCake: [0.0574, 0.0229, 0.0127], Buri: [0.0641, 0.0437, 0.0173],
  Carrot: [0.1081, 0.0179, 0.0089], Cucumber: [0.1134, 0.0391, 0.012], Daikon: [0.0377, 0.0377, 0.011], Eggplant: [0.0996, 0.024, 0.0098],
  ExtraFish: [0.1855, 0.0582, 0.0283], Fish: [0.1855, 0.0582, 0.0283], Gindara: [0.0561, 0.0331, 0.0234], Gobo: [0.0573, 0.0384, 0.012],
  GrilledCorn: [0.0917, 0.0291, 0.0283], GrilledShiitake: [0.2143, 0.054, 0.0364], Hokke: [0.1163, 0.0431, 0.0104], Iwashi: [0.1264, 0.0337, 0.0188],
  KingOyster: [0.1049, 0.0788, 0.0088], Mackerel: [0.2149, 0.0597, 0.0304], Negi: [0.0993, 0.0248, 0.0109], NetMochi: [0.0579, 0.0436, 0.0316],
  Nodoguro: [0.1952, 0.1115, 0.0372], Okra: [0.1571, 0.1121, 0.0297], Onigiri: [0.064, 0.0605, 0.025], Onion: [0.0584, 0.0508, 0.009],
  Paprika: [0.0833, 0.0417, 0.041], Piman: [0.1082, 0.0449, 0.0382], PorkBelly: [0.0832, 0.027, 0.0189], Potato: [0.0918, 0.0569, 0.0342],
  Salmon: [0.0719, 0.0434, 0.0187], Saury: [0.2862, 0.0552, 0.0223], Sausage: [0.0817, 0.0374, 0.0336], Scallop: [0.1193, 0.0417, 0.0255],
  Shishamo: [0.111, 0.0202, 0.0114], Shishito: [0.1108, 0.0749, 0.0448], ShrimpSkewer: [0.2466, 0.058, 0.0483], Squid: [0.3165, 0.0995, 0.0341],
  SweetPotato: [0.1371, 0.0448, 0.0369], Tomato: [0.0706, 0.0217, 0.0209], Yakitori: [0.0802, 0.0227, 0.0188]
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
    then('干貝串模型 11.9 公分，放大到 18 公分', () => { expect(served('Scallop')[0]).toBeCloseTo(0.18, 6) })
    and('雞肉串放大到 15 公分', () => { expect(served('Yakitori')[0]).toBeCloseTo(0.15, 6) })
    and('已經夠長的（蝦串 24.7 公分）不變', () => { expect(servedBoost('ShrimpSkewer', MODEL.ShrimpSkewer)).toBe(1) })
    but('三根交叉的牛蒡不會比長角皿寬', () => { expect(served('Gobo')[1]).toBeLessThanOrEqual(widthOn('long') + 1e-9) })
    and('甜椒一塊一塊的，厚不超過 5.5 公分', () => { expect(SERVED_THICK).toBe(0.055); expect(served('Paprika')[2]).toBeLessThanOrEqual(SERVED_THICK + 1e-9) })
    and('比盤子長的魷魚縮到放得進長角皿（兩端各留 1 公分）', () => { expect(served('Squid')[0]).toBeCloseTo(fitsOn('long'), 6) })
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
