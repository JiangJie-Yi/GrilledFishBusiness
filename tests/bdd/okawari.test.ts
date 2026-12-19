import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { OKAWARI_BEFORE_MIN, OKAWARI_CHANCE_MAX, OKAWARI_CHANCE_MIN, OKAWARI_LEFT, asksOkawari, foodLeftOf, okawariChance, thinksOfOkawari, type RiceAgain } from '@/game/guests/okawari'

// (item 1604, Origin 接手's own, left by item 1595: rice is had with the food; with food left and the rice gone, another bowl's asked for)
const eating = (o: Partial<RiceAgain> = {}): RiceAgain => ({ hadRice: true, riceLeft: 0.12, foodLeft: 0.6, before: 1, asked: false, takeout: false, lastOrders: false, ...o })

feature('白飯先吃完、菜還多的客人會加點一碗（おかわり，第 1604 項）', () => {
  scenario('飯吃完了、面前的魚還在吃，才會想再要一碗', ({ given, then, but }) => {
    given('一位點了白飯的客人，碗裡只剩最後幾粒，面前還有一整條魚，菜還有六成', () => {
      expect(eating().riceLeft).toBeLessThanOrEqual(OKAWARI_LEFT)
    })
    then('會想再要一碗', () => {
      expect(thinksOfOkawari(eating())).toBe(true)
    })
    but('碗裡還有飯、菜快吃完、本來就沒點白飯的，不會想', () => {
      expect(thinksOfOkawari(eating({ riceLeft: 0.5 }))).toBe(false)
      expect(thinksOfOkawari(eating({ foodLeft: 0.1 }))).toBe(false)
      expect(thinksOfOkawari(eating({ hadRice: false }))).toBe(false)
    })
  })

  scenario('飯先吃完、魚還沒上：先等魚上來，魚到了面前才要第二碗', ({ given, then, when }) => {
    given('飯已經吃完，點的魚還在火上，面前什麼都沒有', () => {
      expect(eating({ foodLeft: 1, before: 0 }).before).toBeLessThan(OKAWARI_BEFORE_MIN)
    })
    then('現在不會要（沒有菜可以配）', () => {
      expect(thinksOfOkawari(eating({ foodLeft: 1, before: 0 }))).toBe(false)
      expect(asksOkawari(eating({ foodLeft: 1, before: 0 }), 0)).toBe(false)
    })
    when('魚端到面前', () => {
      expect(thinksOfOkawari(eating({ foodLeft: 1, before: 1 }))).toBe(true)
    })
    then('才可能要第二碗', () => {
      expect(asksOkawari(eating({ foodLeft: 1, before: 1 }), 0)).toBe(true)
    })
  })

  scenario('一位客人最多加一次；外帶、最後點餐過後都不加', ({ then }) => {
    then('問過一次就不再問', () => {
      expect(thinksOfOkawari(eating({ asked: true }))).toBe(false)
      expect(asksOkawari(eating({ asked: true }), 0)).toBe(false)
    })
    then('外帶的、最後點餐過後的不加', () => {
      expect(asksOkawari(eating({ takeout: true }), 0)).toBe(false)
      expect(asksOkawari(eating({ lastOrders: true }), 0)).toBe(false)
    })
  })

  scenario('大多數人不加；菜剩越多，越可能加', ({ then, and }) => {
    then('菜剩得越多，機率越高，最高也不到一半', () => {
      expect(okawariChance(0.2)).toBeCloseTo(OKAWARI_CHANCE_MIN, 5)
      expect(okawariChance(0.6)).toBeGreaterThan(okawariChance(0.3))
      expect(okawariChance(1)).toBeCloseTo(OKAWARI_CHANCE_MAX, 5)
      expect(OKAWARI_CHANCE_MAX).toBeLessThan(0.5)
    })
    and('同一個機率下，抽到的數小於它才加', () => {
      const p = okawariChance(0.6)
      expect(asksOkawari(eating(), p - 0.01)).toBe(true)
      expect(asksOkawari(eating(), p + 0.01)).toBe(false)
    })
  })

  scenario('還剩多少菜：照點的菜、吃完的與手上那份吃到哪', ({ then, and }) => {
    then('點三份、吃完一份、手上那份吃了一半：還有一半', () => {
      expect(foodLeftOf(3, 1, 0.5)).toBeCloseTo(0.5, 5)
    })
    and('全吃完是 0，沒點菜（只點飯）也是 0，不會因為只點飯就想再要', () => {
      expect(foodLeftOf(2, 2)).toBe(0)
      expect(foodLeftOf(0, 0)).toBe(0)
      expect(thinksOfOkawari(eating({ foodLeft: foodLeftOf(0, 0) }))).toBe(false)
    })
  })
})
