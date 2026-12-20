import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { costOf, eachOrder, goodsOf, restockOrder, topUpOrder } from '@/game/money/economy'
import { SEASON_GOODS, GARNISH_GOODS } from '@/game/stock/supplies'
import { dayFactor, dayPrice, dayTrend, FARM_GOODS, floats, marketDay, pricesOn, SEA_GOODS, SWING } from '@/game/money/market'

const grill = DISHES.find((d) => d.id === 'grilledfish')!
const goods = goodsOf(grill)
const byId = new Map(goods.map((g) => [g.id, g]))
const DAYS = Array.from({ length: 200 }, (_, i) => i)

feature('當日行情（第 1737 項）', () => {
  scenario('同一天同一樣食材的進價整天不變', ({ given, then }) => {
    given('秋刀魚、香魚與玉米', (w) => { w.ids = ['Saury', 'ExtraFish', 'GrilledCorn'] })
    then('同一個營業日問幾次都一樣，營業到半夜過後也還是同一天的價', (w) => {
      for (const id of w.ids as string[]) for (const d of [1, 7, 30]) {
        expect(dayPrice(byId.get(id)!, d)).toBe(dayPrice(byId.get(id)!, d))
        expect(dayFactor(id, d)).toBe(dayFactor(id, d))
      }
      // (17:00 and 02:00 the night after are the same business day; noon the next day a new one)
      expect(marketDay({ day: 5, minute: 17 * 60 })).toBe(marketDay({ day: 6, minute: 2 * 60 }))
      expect(marketDay({ day: 6, minute: 12 * 60 })).toBe(marketDay({ day: 5, minute: 17 * 60 }) + 1)
    })
  })

  scenario('魚的價錢每天會變，但鄰近幾天不會大跳', ({ given, then, and }) => {
    given('每一樣魚與海鮮兩百天的係數', (w) => { w.runs = [...SEA_GOODS].map((id) => DAYS.map((d) => dayFactor(id, d))) })
    then('每一樣都有很多不同的價，大部分的日子跟前一天不一樣', (w) => {
      for (const f of w.runs as number[][]) {
        expect(new Set(f.map((x) => x.toFixed(3))).size).toBeGreaterThan(100)
        expect(f.slice(1).filter((x, i) => Math.abs(x - f[i]) > 0.002).length).toBeGreaterThan(150)
      }
    })
    and('一天到下一天的差不超過 12%', (w) => {
      for (const f of w.runs as number[][]) for (let i = 1; i < f.length; i++) expect(Math.abs(f[i] / f[i - 1] - 1)).toBeLessThan(0.12)
    })
  })

  scenario('浮動都在範圍內：魚 0.8～1.25，蔬菜和肉幅度小', ({ then }) => {
    then('每一天每一樣都在自己那一類的範圍', () => {
      for (const d of DAYS) {
        for (const id of SEA_GOODS) { const f = dayFactor(id, d); expect(f).toBeGreaterThanOrEqual(SWING.sea[0] - 1e-9); expect(f).toBeLessThanOrEqual(SWING.sea[1] + 1e-9) }
        for (const id of FARM_GOODS) { const f = dayFactor(id, d); expect(f).toBeGreaterThanOrEqual(SWING.farm[0] - 1e-9); expect(f).toBeLessThanOrEqual(SWING.farm[1] + 1e-9) }
      }
      expect(SWING.farm[1] - SWING.farm[0]).toBeLessThan((SWING.sea[1] - SWING.sea[0]) / 2)
    })
  })

  scenario('調味料、白飯、乾貨、耗材不浮動，等於原價', ({ given, then }) => {
    given('不浮動的那幾類', (w) => { w.fixed = [...SEASON_GOODS, ...GARNISH_GOODS, ...goods.filter((g) => ['Onigiri', 'MisoSoup', 'Sake', 'Sausage', 'Edamame'].includes(g.id))] })
    then('每一天的當日價都等於平常的成本', (w) => {
      for (const g of w.fixed as { id: string; price: number; cost?: number }[]) {
        expect(floats(g.id)).toBe(false)
        for (const d of [0, 3, 50, 121]) expect(dayPrice(g, d)).toBe(costOf(g))
      }
    })
  })

  scenario('長期平均起來接近平常的價', ({ then }) => {
    then('兩百天的平均係數離 1 不到 4%', () => {
      for (const id of [...SEA_GOODS, ...FARM_GOODS]) {
        const mean = DAYS.reduce((n, d) => n + dayFactor(id, d), 0) / DAYS.length
        expect(Math.abs(mean - 1)).toBeLessThan(0.04)
      }
    })
  })

  scenario('叫貨照當日價扣錢，一次補貨的總價也是當日價', ({ given, when, then }) => {
    given('第 9 天的價目', (w) => { w.price = pricesOn(9) })
    when('各補 5、補滿、倉儲補貨', (w) => {
      w.each = eachOrder(grill, 5, {}, w.price)
      w.full = topUpOrder(grill, {}, undefined, w.price)
      w.keeper = restockOrder(grill, [], {}, 1e9, 60, undefined, w.price)
    })
    then('總價等於每樣的當日價乘份數', (w) => {
      const sum = (o: { buy: Record<string, number> }) => Object.entries(o.buy).reduce((n, [id, q]) =>
        n + dayPrice(byId.get(id) ?? [...SEASON_GOODS, ...GARNISH_GOODS].find((g) => g.id === id)!, 9) * q, 0)
      expect(w.each.cost).toBe(sum(w.each))
      expect(w.full.cost).toBe(sum(w.full))
      // (and not the usual: some fish's off its usual that day)
      expect(w.each.cost).not.toBe(eachOrder(grill, 5, {}).cost)
    })
  })

  scenario('貴或便宜超過 3% 才標漲跌', ({ then }) => {
    then('差 2% 不標，差 5% 標', () => {
      expect(dayTrend(102, 100).trend).toBe('same')
      expect(dayTrend(98, 100).trend).toBe('same')
      expect(dayTrend(105, 100)).toEqual({ trend: 'up', by: expect.closeTo(0.05, 6) })
      expect(dayTrend(95, 100).trend).toBe('down')
    })
  })
})
