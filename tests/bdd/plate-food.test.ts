import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AT_SEAT_K, PLATED_M, WORLD_PER_M } from '@/data/foodSize'
import { DISHES } from '@/data/menu'
import { PLATE_K_RANGE, plateFoodK, platedBarLen, platedLen } from '@/game/service/plateFood'
import { OFF_PLATE, PLATE_DIMS, plateFor } from '@/game/service/plateSize'

// (item 1131, the owner's 12-02: 「物件的比例都有對照清楚了嗎?確定有的不會太大或太小?」)
feature('盤上的食物照自己真實的大小（座位的尺，1.2 倍）', () => {
  scenario('每樣上盤的烤物都有真實大小', ({ then }) => {
    then('菜單上烤的東西（另外裝碗的除外）都在表裡', () => {
      const grilled = Object.keys(DISHES.find((d) => d.id === 'grilledfish')!.roast!.times).filter((id) => !OFF_PLATE.has(id))
      const missing = grilled.filter((id) => !(PLATED_M[id] > 0))
      expect(missing).toEqual([])
    })
  })
  scenario('盤上的長度是真實長度乘座位的尺', ({ then, and }) => {
    then('一條秋刀魚在盤上是 32 公分的 1.2 倍（換成世界單位）', () => { expect(platedLen('Saury')).toBeCloseTo(0.32 * AT_SEAT_K * WORLD_PER_M, 6) })
    and('鮭魚切身比秋刀魚短，香魚比秋刀魚短', () => {
      expect(platedLen('Salmon')).toBeLessThan(platedLen('Saury'))
      expect(platedLen('ExtraFish')).toBeLessThan(platedLen('Saury'))
    })
    and('吧台的單位是世界的一半', () => { expect(platedBarLen('Saury')).toBeCloseTo(platedLen('Saury') / 2, 9) })
  })
  scenario('模型畫得太大就縮、太小就放大，照到自己的大小', ({ given, then, and }) => {
    given('一條秋刀魚的模型在盤上原本會是 0.55（世界單位）', (w) => { w.drawn = 0.55 })
    then('縮到剛好是它在盤上該有的長度', (w) => { expect(w.drawn * plateFoodK('Saury', w.drawn)).toBeCloseTo(platedLen('Saury'), 9) })
    and('原本只有該有的一半的，放大兩倍', () => { expect(plateFoodK('Hokke', platedLen('Hokke') / 2)).toBeCloseTo(2, 9) })
  })
  scenario('同一種食物在盤上照真實的 1.2 倍', ({ then, and }) => {
    then('秋刀魚、香魚、鮭魚切身、飯糰各是真實長度的 1.2 倍', () => {
      for (const [id, real] of [['Saury', 0.32], ['ExtraFish', 0.2], ['Salmon', 0.11], ['Onigiri', 0.08]] as const) {
        expect(platedLen(id) / WORLD_PER_M / real).toBeCloseTo(AT_SEAT_K, 9)
      }
    })
    and('飯糰在盤上約 9.6 公分，跟料理台上做好的（第 1132 項，9 公分）看起來一樣大', () => {
      expect(platedLen('Onigiri') / WORLD_PER_M).toBeGreaterThan(0.09); expect(platedLen('Onigiri') / WORLD_PER_M).toBeLessThan(0.1)
    })
  })
  scenario('每樣烤物都放得進自己的盤子（店主：魚尾不能掛出盤子、香菇不能排出盤外）', ({ then, and }) => {
    then('秋刀魚不會超出長角皿', () => { expect(platedBarLen('Saury')).toBeLessThan(PLATE_DIMS[plateFor(['Saury'])].l) })
    and('單點的每一樣都不比它的盤子長', () => {
      const grilled = Object.keys(DISHES.find((d) => d.id === 'grilledfish')!.roast!.times).filter((id) => !OFF_PLATE.has(id))
      const over = grilled.filter((id) => platedBarLen(id) > PLATE_DIMS[plateFor([id])].l).map((id) => `${id} ${platedBarLen(id).toFixed(3)} > ${plateFor([id])}`)
      expect(over).toEqual([])
    })
  })
  scenario('量錯或表裡沒有的不亂縮放', ({ then, and }) => {
    then('表裡沒有的照原本的大小', () => { expect(plateFoodK('NotAFood', 0.3)).toBe(1) })
    and('量不到長度的照原本的大小', () => { expect(plateFoodK('Saury', 0)).toBe(1) })
    and('差很多的也只縮放到一個範圍內', () => {
      expect(plateFoodK('Saury', 100)).toBe(PLATE_K_RANGE[0])
      expect(plateFoodK('Saury', 0.0001)).toBe(PLATE_K_RANGE[1])
    })
  })
})
