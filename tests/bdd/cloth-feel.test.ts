import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COTTON, feelOf, wornFeel } from '@/scene/people/clothFeel'

feature('客人的衣服照布料反光（第 1856 項）', () => {
  scenario('皮衣、塑膠圍裙、緞面橫須賀外套會反光，棉布不會', ({ then, and }) => {
    then('樂團男的皮衣、魚市場的圍裙、暴走族的橫須賀外套有光', () => { for (const o of ['outfit_bandman_0', 'outfit_marketWorker_1', 'outfit_bosozoku_2']) expect(feelOf(o).gloss, o).toBeGreaterThan(0.15) })
    and('主婦、高中女生的水手服是棉布', () => { for (const o of ['outfit_housewife_0', 'outfit_schoolgirl_1']) expect(feelOf(o)).toBe(COTTON) })
    and('同一種客人的兩種穿法各照各的：皮衣換成法蘭絨襯衫就不反光', () => { expect(feelOf('outfit_bandman_1').gloss).toBeGreaterThan(0); expect(feelOf('outfit_bandman_3').gloss).toBe(0) })
  })
  scenario('反光只在那塊布上', ({ then, and }) => {
    then('圍裙的光在正面圍裙的範圍裡', () => { const on = feelOf('outfit_marketWorker_0').on!; expect(on[0]).toBeLessThan(0.25); expect(on[2]).toBeLessThan(0.8) })
    and('皮衣的光到下襬為止，牛仔褲沒有', () => expect(feelOf('outfit_bandman_0').on![1]).toBeGreaterThan(0.35))
  })
  scenario('毛衣邊緣有絨毛的光，褶子也淺', ({ then }) => {
    then('爺爺的開襟毛衣', () => { const f = feelOf('outfit_grandpa_0'); expect(f.fuzz).toBeGreaterThan(0.2); expect(f.folds).toBeLessThan(1) })
  })
  scenario('下雨穿上雨衣，反光的是雨衣', ({ given, then, and }) => {
    given('樂團男、爺爺、主婦都穿著雨衣', () => undefined)
    then('整件雨衣都有薄塑膠的光，底下是皮衣、毛衣或棉布都一樣', () => { for (const o of ['outfit_bandman_0', 'outfit_grandpa_0', 'outfit_housewife_0']) { const f = wornFeel(o, true); expect(f.gloss).toBeGreaterThan(0.1); expect(f.fuzz).toBe(0); expect(f.on).toBeUndefined() } })
    and('脫下來就是自己衣服的料子', () => { for (const o of ['outfit_bandman_0', 'outfit_grandpa_0']) expect(wornFeel(o, false)).toBe(feelOf(o)) })
  })
})
