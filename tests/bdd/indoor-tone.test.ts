import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { indoorTone, pendantByHour, warmthOf } from '@/game/world/indoorTone'
import { indoorShare } from '@/game/world/roomLights'
import type { Sky } from '@/game/world/clock'

const SKIES: Sky[] = ['dawn', 'day', 'dusk', 'night']

feature('店內的光色隨時段與開關改變（第 1473 項）', () => {
  scenario('晚上開著燈，店裡的補光是燈光照在木頭上的暖色', ({ given, then, and }) => {
    given('晚上，店內電燈開著', (w) => { w.t = indoorTone('night', true) })
    then('補光偏暖：紅多於藍', (w) => { expect(warmthOf(w.t.colour)).toBeGreaterThan(0.25) })
    and('補光大部分換成這個顏色，不是月光的藍灰', (w) => { expect(w.t.amount).toBeGreaterThanOrEqual(0.7) })
  })

  scenario('晚上關了燈，店裡只剩月光的冷色，窗邊比店裡深處亮', ({ given, then, and }) => {
    given('晚上，店內電燈關了', (w) => { w.t = indoorTone('night', false) })
    then('補光偏冷：藍多於紅', (w) => { expect(warmthOf(w.t.colour)).toBeLessThan(-0.1) })
    and('月光從窗戶照進來，窗邊照到的比店裡深處多', (w) => { expect(w.t.window).toBeGreaterThan(indoorShare(false, true).sun) })
    and('但窗邊仍比開燈時暗', (w) => { expect(w.t.window).toBeLessThan(indoorShare(true, true).win) })
  })

  scenario('白天是天光，不像傍晚；晚上開燈整間都是燈光的暖色', ({ then, and }) => {
    then('白天的補光不帶橘色', () => { expect(warmthOf(indoorTone('day', true).colour)).toBeLessThanOrEqual(0) })
    and('白天窗邊保留日光本來的顏色', () => { expect(indoorTone('day', true).keep).toBe(1) })
    and('晚上開燈比白天暖，窗邊也是燈光的顏色', () => {
      expect(warmthOf(indoorTone('night', true).colour)).toBeGreaterThan(warmthOf(indoorTone('day', true).colour))
      expect(indoorTone('night', true).keep).toBe(0)
    })
  })

  scenario('黃昏：夕陽從窗戶照進來是金色的，店裡深處是傍晚偏冷的陰影，跟白天、晚上都不一樣', ({ then, and }) => {
    then('黃昏時窗邊照進來的超過外面的一倍，不管開不開燈', () => { for (const on of [true, false]) expect(indoorTone('dusk', on).window).toBeGreaterThan(1) })
    and('窗邊保留夕陽本來的顏色', () => { for (const on of [true, false]) expect(indoorTone('dusk', on).keep).toBe(1) })
    and('離窗遠的地方偏冷', () => { for (const on of [true, false]) expect(warmthOf(indoorTone('dusk', on).colour)).toBeLessThan(0) })
    and('比白天暗一點', () => { expect(indoorTone('dusk', true).gain).toBeLessThan(indoorTone('day', true).gain) })
  })

  scenario('換的是顏色不是亮度：任何時段、開關，補光的亮度改變都不超過三成', ({ then }) => {
    then('亮度倍數在 0.85～1.3 之間', () => {
      for (const s of SKIES) for (const on of [true, false]) {
        const t = indoorTone(s, on)
        expect(t.gain).toBeGreaterThanOrEqual(0.85)
        expect(t.gain).toBeLessThanOrEqual(1.3)
        expect(t.amount).toBeGreaterThanOrEqual(0)
        expect(t.amount).toBeLessThanOrEqual(1)
      }
    })
  })

  scenario('吊燈白天弱、晚上強，晚上照得比白天遠', ({ then, and }) => {
    then('白天的強度比晚上低', () => { expect(pendantByHour('day').share).toBeLessThan(pendantByHour('night').share) })
    and('白天到晚上一路變強、照得一路變遠', () => {
      const order: Sky[] = ['day', 'dawn', 'dusk', 'night']
      for (let i = 1; i < order.length; i++) {
        expect(pendantByHour(order[i]).share).toBeGreaterThanOrEqual(pendantByHour(order[i - 1]).share)
        expect(pendantByHour(order[i]).reach).toBeGreaterThanOrEqual(pendantByHour(order[i - 1]).reach)
      }
    })
  })
})
