import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRUM_PEDAL, PEDAL_DOWN, lidFor, pedalFor, pedalUnder } from '@/game/service/drumPedal'

feature('廚餘桶的腳踏板：踩下多少，蓋子就掀多少（第 1704 項）', () => {
  scenario('沒踩的時候蓋子蓋著、踏板在原位', ({ then }) => {
    then('蓋子 0 度時踏板 0 度', () => { expect(pedalFor(0)).toBe(0); expect(lidFor(0)).toBe(0) })
  })
  scenario('踩得越下去，蓋子掀得越開', ({ then, and }) => {
    then('蓋子每多開一點，踏板就多踩下一點', () => {
      let last = -1
      for (let deg = 0; deg <= 80; deg += 5) { const t = pedalFor(-deg * Math.PI / 180); expect(t).toBeGreaterThan(last); last = t }
    })
    and('踩到底蓋子開 80 度，踏板轉不到 15 度', () => {
      expect(DRUM_PEDAL.open).toBeCloseTo(80 * Math.PI / 180, 1)
      expect(PEDAL_DOWN).toBeGreaterThan(0.12); expect(PEDAL_DOWN).toBeLessThan(15 * Math.PI / 180)
    })
    and('從踏板算回蓋子，跟原本的角度一樣', () => {
      for (const deg of [10, 35, 60, 80]) { const a = -deg * Math.PI / 180; expect(lidFor(pedalFor(a))).toBeCloseTo(a, 6) }
    })
  })
  scenario('桶子直接站在地上，踏板嵌在桶腳前面，踩到底也不碰地（第 1937 項，店主：「下面的輪子與背後的推把可以不用」）', ({ then, and }) => {
    then('踏板前緣的底面平時離地 4.8 公分，踩到底還有 1 公分以上', () => {
      expect(pedalUnder(0)).toBeCloseTo(0.048, 6)
      expect(pedalUnder(PEDAL_DOWN)).toBeGreaterThan(0.01)
    })
    and('踏板前緣踩下 3 到 5 公分，看得出有踩', () => {
      const down = pedalUnder(0) - pedalUnder(PEDAL_DOWN)
      expect(down).toBeGreaterThan(0.03); expect(down).toBeLessThan(0.05)
    })
  })
})
