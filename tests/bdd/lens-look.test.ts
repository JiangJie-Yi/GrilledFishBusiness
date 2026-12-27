import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { lensLook, LENS_TURNS } from '@/game/world/lensLook'

// (item 1998, the owner's 「某些角度時而會有橫線光束，時而會有紅霞光」)
const N = 3600
const around = (over: number, own = 0) => Array.from({ length: N }, (_, k) => ({ ...lensLook((k / N) * Math.PI * 2, over, 0, own) }))
type Look = { streak: number; rosy: number }

feature('燈的光暈看角度：有時一道橫光，有時一圈紅霞，其他時候只有光暈（第 1998 項）', () => {
  scenario('繞著一盞燈走一圈', ({ given, then, and }) => {
    given('從稍高的地方繞一圈', (w) => { w.at = around(0.35) })
    then('有的角度橫光最亮，有的角度紅霞最亮', (w) => {
      expect(Math.max(...w.at.map((q: Look) => q.streak))).toBeCloseTo(1, 2)
      expect(Math.max(...w.at.map((q: Look) => q.rosy))).toBeCloseTo(1, 2)
    })
    and('兩種不會同時出現', (w) => { for (const q of w.at) expect(Math.min(q.streak, q.rosy)).toBe(0) })
    and('至少四分之一圈只有光暈', (w) => { expect(w.at.filter((q: Look) => q.streak < 0.02 && q.rosy < 0.02).length / N).toBeGreaterThan(0.25) })
    and('一圈裡輪流好幾次，轉三四十度就看得到換', (w) => {
      let n = 0
      for (let k = 0; k < N; k++) if (w.at[k].streak > 0.5 && w.at[(k + N - 1) % N].streak <= 0.5) n++
      expect(n).toBe(LENS_TURNS)
    })
  })
  scenario('鏡頭慢慢轉，光也慢慢進出；停著就不動', ({ given, then, and }) => {
    given('每次只轉十分之一度', (w) => { w.at = around(0.2) })
    then('每一步只差一點點，沒有閃跳', (w) => {
      for (let k = 0; k < N; k++) { const a = w.at[k], b = w.at[(k + 1) % N]; expect(Math.abs(a.streak - b.streak) + Math.abs(a.rosy - b.rosy)).toBeLessThan(0.03) }
    })
    and('同一個角度看幾次都一樣', () => { expect({ ...lensLook(1.2, 0.3, 0.1, 0.4) }).toEqual({ ...lensLook(1.2, 0.3, 0.1, 0.4) }) })
  })
  scenario('從正上方往下看，分不出是哪一邊：只有光暈', ({ then }) => {
    then('橫光和紅霞都沒有', () => { for (const q of around(1.5)) expect(q).toEqual({ streak: 0, rosy: 0 }) })
  })
  scenario('並排的燈不會一起亮橫光', ({ then }) => {
    then('同一個角度，兩盞燈看到的不一樣', () => { expect(lensLook(0, 0, 0, 0, { streak: 0, rosy: 0 }).streak).not.toBe(lensLook(0, 0, 0, 0.4, { streak: 0, rosy: 0 }).streak) })
  })
})
