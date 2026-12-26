import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COTTON, feelOf, wornFeel } from '@/scene/people/clothFeel'
import { KINDS } from '@/data/guests'
import { OUTFITS } from '@/data/outfits'

feature('客人的衣服照布料反光（第 1856 項）', () => {
  scenario('皮衣、塑膠圍裙、緞面橫須賀外套會反光，棉布不會', ({ then, and }) => {
    then('樂團男的皮衣、魚市場的圍裙、暴走族的橫須賀外套有光', () => { for (const o of ['outfit_bandman_0', 'outfit_marketWorker_1', 'outfit_bosozoku_2']) expect(feelOf(o).gloss, o).toBeGreaterThan(0.15) })
    and('主婦的圍裙、小學女生的白襯衫是棉布', () => { for (const o of ['outfit_housewife_0', 'outfit_kidGirl_0']) expect(feelOf(o)).toBe(COTTON) })
    and('同一種客人的兩種穿法各照各的：皮衣換成法蘭絨襯衫就不反光', () => { expect(feelOf('outfit_bandman_1').gloss).toBeGreaterThan(0); expect(feelOf('outfit_bandman_3').gloss).toBe(0) })
  })
  scenario('反光只在那塊布上', ({ then, and }) => {
    then('圍裙的光在正面圍裙的範圍裡', () => { const on = feelOf('outfit_marketWorker_0').on!; expect(on[0]).toBeLessThan(0.25); expect(on[2]).toBeLessThan(0.8) })
    and('皮衣的光到下襬為止，牛仔褲沒有', () => expect(feelOf('outfit_bandman_0').on![1]).toBeGreaterThan(0.35))
  })
  scenario('毛衣邊緣有絨毛的光，褶子也淺', ({ then }) => {
    then('爺爺的開襟毛衣', () => { const f = feelOf('outfit_grandpa_0'); expect(f.fuzz).toBeGreaterThan(0.2); expect(f.folds).toBeLessThan(1) })
  })
  // (item 1946: 「衣服的布料要看得出來（毛料、牛仔、針織的法線）」)
  scenario('布料看得出是怎麼織的：上衣、下身各一種（第 1946 項）', ({ then, and }) => {
    then('毛衣是一針一針的針織，西裝與制服是斜紋毛料，斜紋軟呢是人字紋', () => {
      for (const o of ['outfit_grandpa_0', 'outfit_schoolgirl_1', 'outfit_officeLady_5']) expect(feelOf(o).weave![0], o).toBe('knit')
      for (const o of ['outfit_salaryman_0', 'outfit_schoolboy_2', 'outfit_policeOfficer_0', 'outfit_cabinCrew_1']) expect(feelOf(o).weave![0], o).toBe('twill')
      expect(feelOf('outfit_salaryman_5').weave![0]).toBe('tweed')
    })
    and('大學生的棒球外套底下是牛仔褲，高中女生的毛衣底下是毛料百褶裙', () => {
      expect(feelOf('outfit_collegeStudent_4').weave!.slice(0, 2)).toEqual(['twill', 'denim'])
      expect(feelOf('outfit_schoolgirl_1').weave!.slice(0, 2)).toEqual(['knit', 'twill'])
    })
    and('前襟敞開處是裡面那件：毛衣的 V 領裡是襯衫、皮衣裡是汗衫，不跟著織成毛衣；圍裙的胸前是圍裙的帆布', () => {
      for (const o of ['outfit_grandpa_0', 'outfit_nurse_2', 'outfit_schoolboy_1', 'outfit_salaryman_5', 'outfit_bandman_0']) { const f = feelOf(o); expect(f.open![0], o).toBeGreaterThan(0.03); expect(f.weave![3] ?? 'plain', o).toBe('plain') }
      expect(feelOf('outfit_florist_1').weave).toEqual(['knit', 'canvas', expect.any(Number), 'canvas']); expect(feelOf('outfit_florist_1').open![2]).toBeLessThan(0.85)
    })
    and('上下交界都在衣服的高度裡', () => {
      for (const { kind } of KINDS) for (const n of [0, 1, 2, 3, ...Object.keys(OUTFITS[kind] ?? {}).map(Number)]) { const at = feelOf(`outfit_${kind}_${n}`).weave?.[2] ?? 0; expect(at, `${kind} ${n}`).toBeGreaterThanOrEqual(0); expect(at, `${kind} ${n}`).toBeLessThan(0.7) }
    })
  })
  scenario('下雨穿上雨衣，反光的是雨衣', ({ given, then, and }) => {
    given('樂團男、爺爺、主婦都穿著雨衣', () => undefined)
    then('整件雨衣都有薄塑膠的光，底下是皮衣、毛衣或棉布都一樣', () => { for (const o of ['outfit_bandman_0', 'outfit_grandpa_0', 'outfit_housewife_0']) { const f = wornFeel(o, true); expect(f.gloss).toBeGreaterThan(0.1); expect(f.fuzz).toBe(0); expect(f.on).toBeUndefined() } })
    and('脫下來就是自己衣服的料子', () => { for (const o of ['outfit_bandman_0', 'outfit_grandpa_0']) expect(wornFeel(o, false)).toBe(feelOf(o)) })
  })
})
