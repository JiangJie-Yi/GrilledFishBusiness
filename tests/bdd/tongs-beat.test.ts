import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLACKS, TONGS_BEATS, TONGS_REST, TONGS_WIDE, tongsClack, tongsOpen, tongsTurning } from '@/game/staff/tongsBeat'
import { FLIP_S, flipAt } from '@/game/staff/fireActs'

// (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」)
feature('老闆的燒烤夾：翻串時先張開、夾緊、翻完放開（第 1732 項）', () => {
  scenario('翻之前先張開（預備）', ({ given, then, and }) => {
    given('手上拿著夾子，正要伸手去翻', (w) => { w.rest = tongsTurning(0) })
    then(`平常半開（${TONGS_REST}）`, (w) => { expect(w.rest).toBeCloseTo(TONGS_REST, 5) })
    and('要翻之前張得比平常大，到全開', (w) => {
      expect(tongsTurning((TONGS_BEATS.reach + TONGS_BEATS.wide) / 2)).toBeGreaterThan(TONGS_REST)
      expect(tongsTurning(TONGS_BEATS.wide)).toBeCloseTo(TONGS_WIDE, 2)
    })
  })

  scenario('翻的時候夾緊，翻完放開回到半開（餘勢）', ({ then, and }) => {
    then('從夾到那一串，到翻完為止，夾子都是合起來的', () => {
      for (let t = 0; t <= FLIP_S.twist; t += 0.02) expect(tongsTurning(flipAt('twist', t))).toBe(0)
    })
    and('合起來比張開快（夾緊是一下子）', () => {
      const open = TONGS_BEATS.wide - TONGS_BEATS.reach, shut = TONGS_BEATS.shut - TONGS_BEATS.wide
      expect(shut).toBeLessThan(open)
    })
    and('放開時會稍微彈過半開，再回到半開', () => {
      let most = 0
      for (let u = TONGS_BEATS.letGo; u <= TONGS_BEATS.settled; u += 0.005) most = Math.max(most, tongsTurning(u))
      expect(most).toBeGreaterThan(TONGS_REST)
      expect(tongsTurning(1)).toBeCloseTo(TONGS_REST, 5)
    })
    and('開合一直在 0（合）到 1（全開）之間', () => {
      for (let u = 0; u < 1; u += 0.003) { const k = tongsTurning(u); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1) }
    })
  })

  scenario('上火、取下：夾著串時合起來，伸手去拿時張開', ({ then, and }) => {
    then('夾著東西：合', () => { expect(tongsOpen(true, true)).toBe(0) })
    and('伸手去拿：張開', () => { expect(tongsOpen(true, false)).toBeGreaterThan(TONGS_REST) })
    and('在爐前等著：微開', () => { expect(tongsOpen(false, false)).toBeGreaterThan(0); expect(tongsOpen(false, false)).toBeLessThan(TONGS_REST + 1e-9) })
  })

  scenario('沒事的時候敲夾子：每敲一下都真的合起來，兩下之間張開（第 1829 項）', ({ then, and }) => {
    then('敲的那幾下夾子是合的', () => { for (const u of CLACKS) expect(tongsClack(u)).toBeLessThan(1e-6) })
    and('兩下之間又張開了', () => { for (let i = 1; i < CLACKS.length; i++) expect(tongsClack((CLACKS[i - 1] + CLACKS[i]) / 2)).toBeGreaterThan(TONGS_REST) })
    and('開始和結束都是平常那樣半開', () => { expect(tongsClack(0)).toBeCloseTo(TONGS_REST, 5); expect(tongsClack(1)).toBeCloseTo(TONGS_REST, 5) })
  })
})
