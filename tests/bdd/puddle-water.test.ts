import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { RINGS_AFTER, ringsFor, ringsStep, splashes, STRIDE_WET } from '@/game/world/puddles'

feature('水坑的水面：雨滴的漣漪、雨停後靜下來、踩過濺起水花（第 1709 項）', () => {
  scenario('雨越大漣漪越密，雷雨（雨最大）最密；雨停後只剩偶爾一滴', ({ then, and }) => {
    then('毛毛雨少、大雨多、雨勢 1 最多', () => {
      expect(ringsFor(0.1)).toBeLessThan(ringsFor(0.6))
      expect(ringsFor(0.6)).toBeLessThan(ringsFor(1))
      expect(ringsFor(1)).toBe(1)
    })
    and('沒下雨時只有偶爾一滴，比毛毛雨少很多', () => {
      expect(ringsFor(0)).toBe(RINGS_AFTER)
      expect(ringsFor(0)).toBeLessThan(ringsFor(0.05) / 4)
    })
  })
  scenario('下雨時漣漪很快變密，雨停後水面慢慢靜下來（半分鐘以上）', ({ then, and }) => {
    then('下起雨來，兩秒內就有大半', () => {
      let k = RINGS_AFTER
      for (let i = 0; i < 120; i++) k = ringsStep(k, ringsFor(1), 1 / 60)
      expect(k).toBeGreaterThan(0.9)
    })
    and('雨停了十秒還沒靜下來，一分鐘後才差不多靜了', () => {
      let k = 1
      for (let i = 0; i < 600; i++) k = ringsStep(k, ringsFor(0), 1 / 60)
      expect(k).toBeGreaterThan(0.4)
      for (let i = 0; i < 3000; i++) k = ringsStep(k, ringsFor(0), 1 / 60)
      expect(k).toBeLessThan(0.08)
    })
  })
  scenario('踩進水坑濺一次，在水裡每走一步再濺一次，走出去不濺', ({ then }) => {
    then('踩進去、走一步、走出去', () => {
      expect(splashes(true, false, 0)).toBe(true)
      expect(splashes(true, true, STRIDE_WET / 2)).toBe(false)
      expect(splashes(true, true, STRIDE_WET + 0.01)).toBe(true)
      expect(splashes(false, true, 1)).toBe(false)
    })
  })
})
