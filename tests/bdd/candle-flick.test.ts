// The stone lantern's candle behind its paper (item 1401, the owner's 「應該要有光暈一閃一閃」): its paper, its halo and its light on the ground all go by
// this one beat (game/world/candleFlick)
import { expect } from 'vitest'
import { candleFlick } from '@/game/world/candleFlick'
import { feature, scenario } from './bdd'

const HZ = 60, MINUTES = 20
const LIGHT = Array.from({ length: HZ * 60 * MINUTES }, (_, i) => candleFlick(i / HZ))

/** the swings of at least `by` from a bright moment to a dark one: when each reached its dark end (s) */
function dips(light: number[], by: number) {
  const at: number[] = []
  let high = light[0], low = light[0], falling = false
  light.forEach((v, i) => {
    if (falling) {
      if (v < low) { low = v; at[at.length - 1] = i / HZ }
      else if (v > low + by) { falling = false; high = v }
    } else if (v > high) high = v
    else if (v < high - by) { falling = true; low = v; at.push(i / HZ) }
  })
  return at
}

feature('石燈籠的燭光一閃一閃', () => {
  scenario<{ light: number[] }>('一直在閃，看得出來，但不會熄', ({ given, then, and }) => {
    given('蠟燭點著二十分鐘', (w) => { w.light = LIGHT })
    then('任何四秒裡都明暗過一次，至少差兩成', (w) => {
      for (let i = 0; i + 4 * HZ <= w.light.length; i += HZ) {
        const s = w.light.slice(i, i + 4 * HZ)
        expect(Math.max(...s) - Math.min(...s), `${i / HZ} 秒起`).toBeGreaterThanOrEqual(0.2)
      }
    })
    and('最暗也有平常的一半亮，最亮不超過平常的 1.25 倍', (w) => {
      expect(Math.min(...w.light)).toBeGreaterThanOrEqual(0.5)
      expect(Math.max(...w.light)).toBeLessThanOrEqual(1.25)
    })
  })

  scenario<{ at: number[] }>('有風吹過時抖幾下，但不會像閃光燈', ({ given, then, and }) => {
    given('二十分鐘裡每一次明顯變暗（差一成以上）的時刻', (w) => { w.at = dips(LIGHT, 0.1) })
    then('平均每一到三秒暗一次', (w) => {
      const every = MINUTES * 60 / w.at.length
      expect(every).toBeGreaterThanOrEqual(0.6)
      expect(every).toBeLessThanOrEqual(3)
    })
    and('任何一秒裡不超過三次', (w) => {
      w.at.forEach((t, i) => expect(w.at.filter((q, j) => j >= i && q < t + 1).length, `${t.toFixed(1)} 秒起`).toBeLessThanOrEqual(3))
    })
  })
})
