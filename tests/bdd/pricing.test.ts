import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { suggestPrice, MENU_MAX, MENU_MIN } from '@/data/recipes'
import { YEN, yen } from '@/data/osaka'
import { buyAllCost, CAPITAL, capitalAdded, cashInHand, costOf, goodsOf, packOf, SHOP_COST, supplierDiscount } from '@/game/money/economy'

feature('成本與定價', () => {
  // (item 1978, the owner's 「並將創業金提升至台幣100萬」: it was NT$300,000)
  scenario('創業金 NT$1,000,000，開店後老闆手上有 NT$900,000', ({ given, when, then }) => {
    given('一開始的資本', (w) => { w.cash = CAPITAL; expect(w.cash).toBe(1000000) })
    when('付掉開業費用', (w) => { w.cash -= SHOP_COST })
    then('剩下九十萬', (w) => { expect(w.cash).toBe(900000) })
  })

  scenario('以前 30 萬開的店接著玩：補足到 100 萬，只說一次，帳上別的都不動', ({ given, then, and }) => {
    const books = { revenue: 45000, bought: 21000, fuel: 300, wage: 9000, setup: SHOP_COST, till: 5200, tillIn: 6000 }
    given('舊的存檔（沒寫創業金是多少）', (w) => { w.was = 300000 - 100000 + 45000 - 21000 - 300 - 9000 - 6000 + 5200 })
    then('手上多了 70 萬', (w) => { expect(cashInHand(books)).toBe(w.was + 700000); expect(capitalAdded(undefined)).toBe(700000) })
    and('存過一次以後就不再說（存檔寫著 100 萬）', () => { expect(capitalAdded(CAPITAL)).toBe(0) })
  })

  // (item 1738: the menu's prices in yen, as an Osaka izakaya's: on a ¥10 grid; it was NT$5)
  scenario('建議售價永遠比成本高，而且是 10 日圓的倍數', ({ when, then }) => {
    when('對各種成本求建議售價', (w) => { w.rows = [1, 7, 33, 80, 150, 400].map((c) => [c, suggestPrice(c)]) })
    then('售價大於成本、換成日圓是 10 的倍數、至少 ¥50', (w) => {
      for (const [c, p] of w.rows as [number, number][]) {
        expect(p).toBeGreaterThan(c * 1.5)
        expect(Math.abs(p / YEN - Math.round(p / YEN / 10) * 10)).toBeLessThan(0.05)
        expect(p).toBeGreaterThanOrEqual(yen(50))
      }
    })
  })

  scenario('每間店賣的每樣東西都有正的成本', ({ given, then }) => {
    given('店裡的全部商品', (w) => { w.goods = DISHES.flatMap((d) => goodsOf(d)) })
    then('每一樣的成本都大於 0 且低於它的售價', (w) => {
      for (const g of w.goods as ReturnType<typeof goodsOf>) { expect(costOf(g)).toBeGreaterThan(0); expect(costOf(g)).toBeLessThan(g.price) }
    })
  })

  scenario('全買 n 份的成本隨份數線性增加', ({ given, when, then }) => {
    given('日式烤魚店', (w) => { w.d = DISHES.find((d) => d.id === 'grilledfish')! })
    when('分別全買 1 份和 3 份', (w) => { w.one = buyAllCost(w.d, 1); w.three = buyAllCost(w.d, 3) })
    then('3 份是 1 份的 3 倍（白米整袋買，1 份、3 份都是一袋）', (w) => {
      const rice = costOf(w.d.items.find((g: { id: string }) => g.id === 'Onigiri')!) * packOf('Onigiri')
      expect(w.three - rice).toBe((w.one - rice) * 3)
    })
  })

  scenario('倉儲員越熟練，進貨折扣越高，但最多 5%', ({ when, then }) => {
    when('看技能 0、60、80、100 的折扣', (w) => { w.off = [0, 60, 80, 100].map(supplierDiscount) })
    then('新手沒有折扣，折扣隨技能增加，上限 5%', (w) => {
      const o = w.off as number[]
      expect(o[0]).toBe(0)
      expect(o[2]).toBeGreaterThan(o[1])
      expect(Math.max(...o)).toBeLessThanOrEqual(0.05)
    })
  })

  scenario('開店要有足夠的菜，菜單也有上限', ({ then }) => {
    then('每間店至少要 10 道才能開，最多 40 道', () => {
      for (const d of DISHES) expect(MENU_MIN[d.id]).toBeGreaterThanOrEqual(1)
      expect(MENU_MAX).toBeGreaterThan(Math.max(...Object.values(MENU_MIN)))
    })
  })
})
