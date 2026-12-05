import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { sackSlump } from '@/game/stock/pantry'
import { PAR } from '@/game/money/economy'

// (item 1195, the owner's, 2026-12-06: 「庫存才+1就滿了，不合邏輯」, a sack of sweet potatoes standing full with one portion in stock)
feature('麻袋裡的量跟著庫存（第 1195 項）', () => {
  scenario('才 1 份：袋子幾乎塌到底，不是滿的', ({ then }) => {
    then('塌下去九成', () => { expect(sackSlump(1, PAR)).toBeGreaterThanOrEqual(0.85) })
  })
  scenario('一半：塌一半', ({ then }) => {
    then('塌下去一半', () => { expect(sackSlump(PAR / 2, PAR)).toBeCloseTo(0.5, 5) })
  })
  scenario('平常的量或更多：站得直直的', ({ then }) => {
    then('一點都不塌', () => { expect(sackSlump(PAR, PAR)).toBe(0); expect(sackSlump(PAR * 3, PAR)).toBe(0) })
  })
  scenario('越多越高', ({ then }) => {
    then('多一份就少塌一點', () => { for (let k = 1; k < PAR; k++) expect(sackSlump(k + 1, PAR)).toBeLessThan(sackSlump(k, PAR)) })
  })
  scenario('沒有了：整個塌下、捲起來', ({ then }) => {
    then('塌到底', () => { expect(sackSlump(0, PAR)).toBe(1) })
  })
  scenario('沒在營業（庫存不明）：照原樣滿著', ({ then }) => {
    then('不塌', () => { expect(sackSlump(-1, PAR)).toBe(0) })
  })
})
