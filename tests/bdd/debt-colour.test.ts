import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DEEP_DEBT, debtTone } from '@/game/money/debt'

feature('現金赤字變紅（第 1363 項）', () => {
  scenario('沒有赤字時照舊是綠色，赤字一萬以內淡紅，一萬以上深紅', ({ then, and }) => {
    then('0 以上不變色', () => {
      for (const c of [0, 1, 16660, 200000]) expect(debtTone(c)).toBe(null)
    })
    and('-1 到 -9,999 是淡紅', () => {
      for (const c of [-1, -500, -9998, -9999]) expect(debtTone(c)).toBe('light')
    })
    and('-10,000 以下是深紅（店主截圖上的 -11,358 也是）', () => {
      for (const c of [-DEEP_DEBT, -10001, -11358, -500000]) expect(debtTone(c)).toBe('deep')
    })
  })
  scenario('照畫面上顯示的整數算：數字跳動時，跨過那條線才變色', ({ then }) => {
    then('-0.4 顯示 0 不變色，-0.6 顯示 -1 淡紅，-9,999.4 還是淡紅，-9,999.6 顯示 -10,000 深紅', () => {
      expect(debtTone(-0.4)).toBe(null)
      expect(debtTone(-0.6)).toBe('light')
      expect(debtTone(-9999.4)).toBe('light')
      expect(debtTone(-9999.6)).toBe('deep')
    })
  })
})
