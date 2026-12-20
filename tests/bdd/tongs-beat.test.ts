import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { TONGS_BEATS, TONGS_REST, TONGS_WIDE, tongsOpen, tongsTurning } from '@/game/staff/tongsBeat'

/** the beat's clock at a share `u` of a turn's circle */
const at = (u: number) => (u * Math.PI * 2) / 2.2

// (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」)
feature('老闆的燒烤夾：翻串時先張開、夾緊、翻完放開（第 1732 項）', () => {
  scenario('翻之前先張開（預備）', ({ given, then, and }) => {
    given('手上拿著夾子、兩次翻之間', (w) => { w.rest = tongsTurning(at(0)) })
    then(`平常半開（${TONGS_REST}）`, (w) => { expect(w.rest).toBeCloseTo(TONGS_REST, 5) })
    and('要翻之前張得比平常大，到全開', (w) => {
      expect(tongsTurning(at((TONGS_BEATS.reach + TONGS_BEATS.wide) / 2))).toBeGreaterThan(TONGS_REST)
      expect(tongsTurning(at(TONGS_BEATS.wide))).toBeCloseTo(TONGS_WIDE, 2)
    })
  })

  scenario('翻的時候夾緊，翻完放開回到半開（餘勢）', ({ then, and }) => {
    then('翻的那一下（轉一圈的頂點）夾子是合起來的', () => { expect(tongsTurning(at(0.25))).toBe(0) })
    and('合起來比張開快（夾緊是一下子）', () => {
      const open = TONGS_BEATS.wide - TONGS_BEATS.reach, shut = TONGS_BEATS.shut - TONGS_BEATS.wide
      expect(shut).toBeLessThan(open)
    })
    and('放開時會稍微彈過半開，再回到半開', () => {
      let most = 0
      for (let u = TONGS_BEATS.letGo; u <= TONGS_BEATS.settled; u += 0.005) most = Math.max(most, tongsTurning(at(u)))
      expect(most).toBeGreaterThan(TONGS_REST)
      expect(tongsTurning(at(0.9))).toBeCloseTo(TONGS_REST, 5)
    })
    and('開合一直在 0（合）到 1（全開）之間', () => {
      for (let u = 0; u < 1; u += 0.003) { const k = tongsTurning(at(u)); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1) }
    })
  })

  scenario('上火、取下：夾著串時合起來，伸手去拿時張開', ({ then, and }) => {
    then('夾著東西：合', () => { expect(tongsOpen('hold', 0, true)).toBe(0) })
    and('伸手去拿：張開', () => { expect(tongsOpen('hold', 0, false)).toBeGreaterThan(TONGS_REST) })
    and('在爐前等著：微開', () => { expect(tongsOpen('idle', 0, false)).toBeGreaterThan(0); expect(tongsOpen('idle', 0, false)).toBeLessThan(TONGS_REST + 1e-9) })
  })
})
