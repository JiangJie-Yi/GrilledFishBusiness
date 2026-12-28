import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HOUSE_DISHES, houseLeft } from '@/data/recipes'
import { DISHES_FROM, tipFor, tipShown, TIPS } from '@/game/play/dailyTip'

// (item 175: from the second day, one thing worth finding a day, while the shop's shut)
feature('每天一個「今天可以試試」', () => {
  scenario('第一天沒有提示，那天有第一天的引導', ({ then }) => {
    then('第 1 天沒有', () => { expect(tipFor(1, [])).toBeNull() })
  })
  scenario('第二天起照順序一天一個', ({ then, and }) => {
    then('第 2 天是自己烤魚', () => { expect(tipFor(2, [])).toBe('grill') })
    and('看過烤魚以後，下一天是供御神酒', () => { expect(tipFor(3, ['grill'])).toBe('altar') })
  })
  scenario('跳過沒看的那天，隔天還是從還沒看過的開始', ({ given, then }) => {
    given('第 2 天沒看提示（沒開遊戲）', (w) => { w.seen = [] })
    then('第 5 天打開還是先看烤魚', (w) => { expect(tipFor(5, w.seen)).toBe('grill') })
  })
  // (item 2024: the lobster, the kinki and the three made another way: a game gone on with is told of them, the first time it's shut)
  scenario('開店一週以後，先告訴你有五道新菜可以試做', ({ given, then, and, but }) => {
    given('玩到第 30 天的舊存檔，別的提示有的看過、有的沒有', (w) => { w.seen = ['grill', 'altar']; w.notes = { Aji: { tries: [1] } } })
    then('打烊時的提示是試做新菜', (w) => { expect(tipFor(30, w.seen, !houseLeft(w.notes).length)).toBe('dishes') })
    and('按過或看過以後，換回原本的下一個', (w) => { expect(tipFor(31, [...w.seen, 'dishes'])).toBe('rating') })
    and('五道都已經試做過的不再提', (w) => {
      w.notes = Object.fromEntries(HOUSE_DISHES.map((id) => [id, { tries: [1] }]))
      expect(houseLeft(w.notes)).toEqual([]); expect(tipFor(30, w.seen, !houseLeft(w.notes).length)).toBe('rating')
    })
    but('新開的店第一週先學別的，不提它', () => { for (let d = 1; d < DISHES_FROM; d++) expect(tipFor(d, TIPS.filter((t) => t !== 'dishes'))).toBeNull() })
  })
  scenario('全部看過就不再出現', ({ then }) => {
    then('看過全部以後沒有提示', () => { expect(tipFor(9, [...TIPS])).toBeNull() })
  })
  scenario('只在打烊時、當天還沒收起來、前面沒有別的東西時出現', ({ given, then, and, but }) => {
    given('第 3 天的提示是供酒', (w) => { w.base = { tip: 'altar' as const, open: false, dismissedDay: null, day: 3, busy: false } })
    then('打烊時出現', (w) => { expect(tipShown(w.base)).toBe(true) })
    and('營業中不出現', (w) => { expect(tipShown({ ...w.base, open: true })).toBe(false) })
    and('當天收起來以後不再出現', (w) => { expect(tipShown({ ...w.base, dismissedDay: 3 })).toBe(false) })
    but('結算單或引導在前面時先不出現', (w) => { expect(tipShown({ ...w.base, busy: true })).toBe(false) })
    and('隔天又出現（下一個提示）', (w) => { expect(tipShown({ ...w.base, dismissedDay: 3, day: 4 })).toBe(true) })
  })
})
