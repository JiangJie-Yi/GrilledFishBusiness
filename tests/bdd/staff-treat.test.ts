// (item 2032, the owner's 「烤給員工犒賞(提升親密值)」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { NATURE_IDS } from '@/data/natures'
import { bondLogged, pairKey, pairNow } from '@/game/staff/affinity'
import { FEAST_LINES, feastLine, MEAL_BOND, MEAL_PAIR, mealBond, mealPairs } from '@/game/staff/crewTreat'

feature('烤給員工犒賞：在場的人跟老闆、跟彼此都更好（第 2032 項）', () => {
  scenario('在場每一個人：對老闆 +4，彼此 +2', ({ given, when, then, and }) => {
    given('三個人在場，一個休假', (w) => { w.ids = ['a', 'b', 'c']; w.pairs = { [pairKey('a', 'b')]: 60, [pairKey('a', 'off')]: 40 } })
    when('一起吃了烤魚', (w) => { w.bond = mealBond(50, 'feast'); w.after = mealPairs(w.pairs, w.ids, 'feast', (a, b) => pairNow(w.pairs, a, b)) })
    then(`對老闆的好感 +${MEAL_BOND.feast}`, (w) => { expect(MEAL_BOND.feast).toBe(4); expect(w.bond).toBe(54) })
    and(`三個人兩兩之間 +${MEAL_PAIR.feast}，沒來的那位不變`, (w) => {
      expect(w.after[pairKey('a', 'b')]).toBe(62); expect(w.after[pairKey('a', 'c')]).toBe(52); expect(w.after[pairKey('b', 'c')]).toBe(52)
      expect(w.after[pairKey('a', 'off')]).toBe(40)
    })
    and('不會超過滿分；只有一個人在場就只有他跟老闆', () => {
      expect(mealBond(99, 'feast')).toBe(100)
      expect(mealPairs({ [pairKey('a', 'b')]: 99 }, ['a', 'b'], 'feast', () => 99)[pairKey('a', 'b')]).toBe(100)
      expect(mealPairs({}, ['a'], 'feast', () => 50)).toEqual({})
    })
  })

  scenario('沒用掉的、賣剩的，收店後大家吃：也有一點，比特地烤的少', ({ then }) => {
    then('對老闆 +1，彼此 +1', () => { expect(mealBond(50, 'supper')).toBe(51); expect(MEAL_PAIR.supper).toBe(1); expect(MEAL_BOND.supper).toBeLessThan(MEAL_BOND.feast) })
  })

  scenario('關係頁的「最近」寫得出原因', ({ then }) => {
    then('加了多少、為了什麼，都記進去', () => { expect(bondLogged([], { d: 9, k: 'feast', v: 4 })).toEqual([{ d: 9, k: 'feast', v: 4 }]) })
  })

  scenario('每個人照個性說一句', ({ then, and }) => {
    then('八種個性都有中日英，每種兩句以上', () => {
      for (const n of NATURE_IDS) { expect(FEAST_LINES[n].length).toBeGreaterThanOrEqual(2); for (const s of FEAST_LINES[n]) { expect(s.zh).toBeTruthy(); expect(s.ja).toBeTruthy(); expect(s.en).toBeTruthy() } }
    })
    and('句子短，泡泡裝得下', () => { for (const n of NATURE_IDS) for (const s of FEAST_LINES[n]) { expect(s.zh.length).toBeLessThanOrEqual(14); expect(s.ja.length).toBeLessThanOrEqual(24); expect(s.en.length).toBeLessThanOrEqual(42) } })
    and('同一餐問幾次都同一句；個性不明的也說得出話', () => { expect(feastLine('bold', 5)).toBe(feastLine('bold', 5)); expect(feastLine(undefined, 3).zh).toBeTruthy() })
  })
})
