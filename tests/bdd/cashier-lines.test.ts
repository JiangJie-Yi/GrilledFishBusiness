import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LINES, partOfDay } from '@/data/lines'

feature('收銀員的道別跟著時段', () => {
  scenario('早上不說夜深了', ({ given, when, then }) => {
    given('早上八點半', (w) => { w.hour = 8 })
    when('收銀員說謝謝', (w) => { w.line = LINES.zh.cashierThanks(w.hour) })
    then('祝今天愉快，不說夜深', (w) => { expect(w.line).toContain('今天'); expect(w.line).not.toContain('夜深') })
  })
  scenario('四個時段的分界（第 372 項：傍晚六點就說「晚了，路上小心」）', ({ then }) => {
    then('5～10 點是早上、11～16 點是下午、17～21 點是晚上、22～4 點是深夜', () => {
      expect([4, 5, 10, 11, 16, 17, 21, 22, 0].map(partOfDay)).toEqual(['late', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'late', 'late'])
    })
  })
  scenario('晚上七點不說「晚了」，深夜才說', ({ then, and }) => {
    then('19 點：慢走、歡迎再來', () => { expect(LINES.zh.cashierThanks(19)).toContain('歡迎再來'); expect(LINES.zh.cashierThanks(19)).not.toContain('晚了') })
    and('23 點：晚了，路上小心', () => { expect(LINES.zh.cashierThanks(23)).toContain('晚了，路上小心') })
    and('日文深夜是夜道、晚上是またお越し、早上是良い一日', () => {
      expect(LINES.ja.cashierThanks(23)).toContain('夜道')
      expect(LINES.ja.cashierThanks(19)).toContain('またお越し')
      expect(LINES.ja.cashierThanks(9)).toContain('良い一日')
    })
  })
  scenario('結帳時問載具：客人回答有或要紙本，再說總共多少（第 1409 項）', ({ then, and }) => {
    const K = [0, 1, 2, 3], L = ['zh', 'ja', 'en'] as const
    then('收銀員問有沒有載具', () => { for (const k of K) expect(LINES.zh.askCarrier(1, k)).toMatch(/載具.*？$/) })
    and('有的說有、沒有的說要印紙本，兩種聽得出來', () => {
      for (const k of K) { expect(LINES.zh.carrierYes(1, k)).not.toMatch(/印|紙/); expect(LINES.zh.carrierNo(1, k)).toMatch(/印|紙/) }
    })
    and('說總共多少，存進載具的說存好了', () => {
      for (const l of L) for (const s of [true, false]) expect(LINES[l].billIs('NT$1,140', s)).toContain('NT$1,140')
      expect(LINES.zh.billIs('NT$1,140', true)).toContain('存好了')
    })
  })
  scenario('付現金用找零盤：收銀員收鈔票時說收您多少，推回去時說找您多少（第 1356 項）', ({ then, and }) => {
    then('收鈔票時說收您多少', () => {
      expect(LINES.zh.cashTaken('NT$2,000', false)).toBe('收您 NT$2,000。')
      expect(LINES.ja.cashTaken('NT$2,000', false)).toBe('NT$2,000お預かりします。')
    })
    and('給得剛好就說剛好，不說找錢', () => {
      expect(LINES.zh.cashTaken('NT$1,200', true)).toContain('剛好')
      expect(LINES.ja.cashTaken('NT$1,200', true)).toContain('ちょうど')
      expect(LINES.en.cashTaken('NT$1,200', true)).toContain('exactly')
    })
    and('推回去時說找您多少、請點收', () => {
      expect(LINES.zh.changeBack('NT$800')).toBe('找您 NT$800，請點收。')
      expect(LINES.ja.changeBack('NT$800')).toBe('NT$800のお返しです。お確かめください。')
      expect(LINES.en.changeBack('NT$800')).toContain('NT$800')
    })
  })
})
