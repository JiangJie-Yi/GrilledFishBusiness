import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { YEN } from '@/data/osaka'
import { fair } from '@/data/staff'
import { costOf } from '@/game/money/economy'
import { nightBooks, type NightPlan } from '@/game/money/nightBooks'
import { unitCost } from '@/game/stock/drinkStock'
import { dishesOn } from '@/game/guests/flow'
import { DRINKS, GRILL_SEATS } from '@/shops/grill/bar'

// (item 1738) the shop's books at Osaka's prices, a whole night in outline: what a customer orders (game/guests/flow's dishesOn, the
// fridge's drinks), the bar's places sat at as an izakaya's are (each place turned about every two hours from six to three), a crew sized
// to the counter as a Tenma counter izakaya is run (the owner at the fire, a second cook and one on the floor, their fair wage at skill 50)
const SETS = DISHES[0].bases
const SET = SETS.reduce((n, b) => n + b.price, 0) / SETS.length
const SET_FOOD = SETS.reduce((n, b) => n + costOf(b), 0) / SETS.length
// (the fridge's drinks taken alike: a beer or a highball for most, an oolong or a cola for some)
const DRINK = DRINKS.reduce((n, d) => n + d.price, 0) / DRINKS.length
const DRINK_FOOD = DRINKS.reduce((n, d) => n + unitCost(d.id), 0) / DRINKS.length
/** two drinks a head (おかわり as the glass is emptied: guestbar/service's REFILL_RATE, up to DRINKS_MAX) */
const DRINKS_EACH = 2
const head = (flow: 'steady' | 'eveningRush') => {
  const dishes = dishesOn(flow)
  return { check: dishes * SET + DRINKS_EACH * DRINK, food: dishes * SET_FOOD + DRINKS_EACH * DRINK_FOOD }
}
const crew = (hours: number): NightPlan['crew'] => [{ wage: fair('sous', 50), hours }, { wage: fair('server', 50), hours }]

feature('改成大阪的價錢以後的一晚收支', () => {
  scenario('一位客人的帳約 ¥3,000～4,000', ({ when, then, and }) => {
    when('平常的一天，客人照店裡的點法點菜、喝兩杯', (w) => { w.h = head('steady') })
    then('一人份的帳換成日圓在 3,000 到 4,000 之間', (w) => {
      const yen = (w.h as { check: number }).check / YEN
      expect(yen).toBeGreaterThanOrEqual(3000)
      expect(yen).toBeLessThanOrEqual(4000)
    })
    and('食材佔帳的三到四成', (w) => {
      const h = w.h as { check: number; food: number }
      expect(h.food / h.check).toBeGreaterThan(0.25)
      expect(h.food / h.check).toBeLessThan(0.42)
    })
  })

  scenario('客滿的一晚收支為正', ({ given, when, then, and }) => {
    given('吧台每個位子從六點到三點大約兩小時換一輪（四輪），店主掌爐、一位二廚、一位外場', (w) => {
      w.plan = { seats: GRILL_SEATS.length, turns: 4, ...head('eveningRush'), crew: crew(12) } satisfies NightPlan
    })
    when('算這一晚的帳', (w) => { w.b = nightBooks(w.plan as NightPlan) })
    then('收支為正', (w) => { expect((w.b as { net: number }).net).toBeGreaterThan(0) })
    and('人事約三成、房租約一成（各不超過四成、一成五）', (w) => {
      const b = w.b as { revenue: number; labour: number; rent: number }
      expect(b.labour / b.revenue).toBeLessThan(0.4)
      expect(b.rent / b.revenue).toBeLessThan(0.15)
    })
  })

  scenario('冷清的一晚小虧', ({ given, when, then }) => {
    given('同樣的人手，每個位子平均只坐一輪半', (w) => {
      w.plan = { seats: GRILL_SEATS.length, turns: 1.5, ...head('steady'), crew: crew(12) } satisfies NightPlan
    })
    when('算這一晚的帳', (w) => { w.b = nightBooks(w.plan as NightPlan) })
    then('虧，但不到一晚的人事費', (w) => {
      const b = w.b as { net: number; labour: number }
      expect(b.net).toBeLessThan(0)
      expect(-b.net).toBeLessThan(b.labour)
    })
  })
})
