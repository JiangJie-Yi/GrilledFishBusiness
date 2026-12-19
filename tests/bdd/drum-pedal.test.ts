import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRUM_PEDAL, PEDAL_DOWN, ROD_LEN, leverEnd, lidFor, pedalFor, pedalUnder, rodAt, tabAt } from '@/game/service/drumPedal'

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
      expect(PEDAL_DOWN).toBeGreaterThan(0.15); expect(PEDAL_DOWN).toBeLessThan(15 * Math.PI / 180)
    })
    and('從踏板算回蓋子，跟原本的角度一樣', () => {
      for (const deg of [10, 35, 60, 80]) { const a = -deg * Math.PI / 180; expect(lidFor(pedalFor(a))).toBeCloseTo(a, 3) }
    })
  })
  scenario('連桿的長度不變、踏板不碰地', ({ then, and }) => {
    then('每個角度連桿兩頭的距離都是同一根的長度', () => {
      for (const deg of [0, 20, 45, 80]) {
        const a = -deg * Math.PI / 180, e = leverEnd(pedalFor(a)), p = tabAt(a)
        expect(Math.hypot(p.y - e.y, p.z - e.z)).toBeCloseTo(ROD_LEN, 4)
      }
    })
    and('踩到底踏板前緣的底面離地還有 1.5 公分以上', () => { expect(pedalUnder(PEDAL_DOWN)).toBeGreaterThan(0.015) })
    and('連桿幾乎直立（偏不到 10 度），沿著桶身後面上去', () => {
      for (const deg of [0, 40, 80]) expect(Math.abs(rodAt(-deg * Math.PI / 180).tilt)).toBeLessThan(10 * Math.PI / 180)
    })
  })
})
