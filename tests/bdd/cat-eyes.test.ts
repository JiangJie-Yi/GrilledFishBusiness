// The cat wall clock's eyes after dark (item 1662, the owner's 「晚上貓的眼睛會發光」): a soft eyeshine by night, none by day, coming on through
// the dusk and going through the dawn, brighter with the room's lamps out (game/world/catEyes)
import { expect } from 'vitest'
import { eyeshine, darkness, EYESHINE_LIT, EYESHINE_DARK } from '@/game/world/catEyes'
import { SKIES } from '@/game/world/clock'
import { feature, scenario } from './bdd'

const at = (sky: string) => SKIES.find((s) => s.sky === sky)!.from
/** the shine minute by minute from `a` to `b` (game minutes) */
const along = (a: number, b: number, on: boolean) => Array.from({ length: b - a + 1 }, (_, i) => eyeshine(a + i, on))

feature('黑貓掛鐘的眼睛晚上會發光', () => {
  scenario('白天不發光，開燈關燈都一樣', ({ then }) => {
    then('從天亮到黃昏開始，每一分鐘都是 0', () => {
      for (const on of [true, false]) expect(Math.max(...along(at('day'), at('dusk'), on))).toBe(0)
    })
  })

  scenario('黃昏慢慢亮起來，黎明慢慢暗下去，不會一下跳亮', ({ given, then, and }) => {
    given('黃昏與黎明每一分鐘的亮度（店內電燈開著）', (w) => {
      w.dusk = along(at('dusk'), at('night'), true)
      w.dawn = along(at('dawn'), at('day'), true)
    })
    then('黃昏一開始是 0，入夜時到最亮，中間只增不減', (w) => {
      expect(w.dusk[0]).toBe(0)
      expect(w.dusk[w.dusk.length - 1]).toBeCloseTo(EYESHINE_LIT, 6)
      w.dusk.forEach((v, i) => { if (i) expect(v, `第 ${i} 分`).toBeGreaterThanOrEqual(w.dusk[i - 1]) })
    })
    and('黎明一開始還是最亮，天亮時熄掉，中間只減不增', (w) => {
      expect(w.dawn[0]).toBeCloseTo(EYESHINE_LIT, 6)
      expect(w.dawn[w.dawn.length - 1]).toBe(0)
      w.dawn.forEach((v, i) => { if (i) expect(v, `第 ${i} 分`).toBeLessThanOrEqual(w.dawn[i - 1]) })
    })
    and('任何一分鐘變化不超過最亮的 3%', (w) => {
      for (const s of [w.dusk, w.dawn]) s.forEach((v, i) => { if (i) expect(Math.abs(v - s[i - 1])).toBeLessThanOrEqual(EYESHINE_LIT * 0.03) })
    })
  })

  scenario('夜裡關掉店內電燈時亮一點，但不刺眼', ({ then, and }) => {
    then('半夜關燈比開燈亮', () => {
      expect(eyeshine(23 * 60, false)).toBeGreaterThan(eyeshine(23 * 60, true))
      expect(eyeshine(2 * 60, false)).toBeGreaterThan(eyeshine(2 * 60, true))
    })
    and('關燈也不超過開燈的兩倍，也不超過 1', () => {
      expect(EYESHINE_DARK).toBeLessThanOrEqual(EYESHINE_LIT * 2)
      expect(EYESHINE_DARK).toBeLessThanOrEqual(1)
    })
    and('整夜（入夜到黎明）一直是最亮，不會閃', () => {
      for (let m = at('night'); m < 24 * 60 + at('dawn'); m += 7) expect(darkness(m)).toBe(1)
    })
  })
})
