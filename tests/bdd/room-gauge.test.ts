import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { clockFace, outDegrees, roomDamp, roomDegrees } from '@/game/world/roomGauge'

feature('牆上的電子鐘：現實的時間、店裡的溫度與濕度（第 1909 項）', () => {
  scenario('時間與現實生活一樣，用二十四小時制', ({ given, when, then, and }) => {
    given('玩家的電腦是 12 月 24 日星期四下午 2 點 5 分', (w) => { w.now = new Date(2026, 11, 24, 14, 5, 59) })
    when('看電子鐘', (w) => { w.face = clockFace(w.now) })
    then('顯示 14:05', (w) => expect(`${w.face.hour}:${w.face.minute}`).toBe('14:05'))
    and('日期是 12/24、星期四', (w) => { expect(w.face.date).toBe('12/24'); expect(w.face.weekday).toBe(4) })
  })

  scenario('過了午夜照樣是兩位數', ({ when, then }) => {
    when('半夜 0 點 7 分看', (w) => { w.face = clockFace(new Date(2026, 0, 1, 0, 7)) })
    then('顯示 00:07', (w) => expect(`${w.face.hour}:${w.face.minute}`).toBe('00:07'))
  })

  scenario('外面清晨最冷、下午最熱，整天都在當天的高低溫之間', ({ given, then, and }) => {
    given('一天最高 21 度、最低 15 度', (w) => { w.f = { hi: 21, lo: 15 } })
    then('清晨 5 點是最低溫，下午 2 點是最高溫', (w) => { expect(outDegrees(w.f, 5 * 60)).toBeCloseTo(15); expect(outDegrees(w.f, 14 * 60)).toBeCloseTo(21) })
    and('每一分鐘都不會超出去，也不會突然跳', (w) => {
      for (let m = 0; m < 1440; m++) {
        const a = outDegrees(w.f, m), b = outDegrees(w.f, m + 1)
        expect(a).toBeGreaterThanOrEqual(15 - 1e-9); expect(a).toBeLessThanOrEqual(21 + 1e-9); expect(Math.abs(a - b)).toBeLessThan(0.05)
      }
    })
  })

  scenario('室內有冷氣：冬天比外面暖、夏天比外面涼，客滿又生著火就熱起來', ({ then, and }) => {
    then('冬夜外面 14 度，店裡超過 20 度', () => expect(roomDegrees(14, 0)).toBeGreaterThan(20))
    and('夏天外面 34 度，空店不到 28 度', () => expect(roomDegrees(34, 0)).toBeLessThan(28))
    and('坐滿、爐火燒著，比空店高 3 度以上，再熱也不過 33 度', () => { expect(roomDegrees(28, 1) - roomDegrees(28, 0)).toBeGreaterThan(3); expect(roomDegrees(36, 1)).toBeLessThan(33) })
  })

  scenario('下雨天比晴天潮，都在合理範圍', ({ then, and }) => {
    then('雨天的濕度比晴天高', () => expect(roomDamp('rain', 0.3)).toBeGreaterThan(roomDamp('clear', 0.3)))
    and('怎麼樣都在 40% 到 80% 之間', () => {
      for (const sky of ['clear', 'cloudy', 'shower', 'thunder', 'rain', 'typhoon'] as const) for (const warm of [0, 0.5, 1]) { const v = roomDamp(sky, warm); expect(v).toBeGreaterThanOrEqual(40); expect(v).toBeLessThanOrEqual(80) }
    })
  })
})
