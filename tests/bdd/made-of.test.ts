import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { kitchenDish } from '@/data/kitchenDishes'
import type { Entry } from '@/data/recipes'
import { canServe, costOf, CUTS, goodsOf, hasFood, needOf, portionsLeft, restockOrder, retire, RETIRED, takeNeed, takeStock, topUpOrder } from '@/game/money/economy'
import { BATTER, FRYOIL, GARNISH_PAR, SHISO, startingSupplies } from '@/game/stock/supplies'

const grill = DISHES.find((d) => d.id === 'grilledfish')!
const entry = (ids: string[]): Entry => ({ key: ids.join('/'), shop: 'grilledfish', name: '', ja: '', price: 100, parts: ids.map((id) => ({ id, dabs: [], name: '', ja: '' })) })
const item = (id: string) => grill.items.find((x) => x.id === id)!
const CUT = 'cut:SweetPotato'

feature('薯條與天婦羅由店裡的食材現做（第 1362 項）', () => {
  scenario('薯條：一顆馬鈴薯削皮切條，炸一份', ({ given, when, then, and }) => {
    given('倉庫有 3 顆馬鈴薯、5 份炸油', (w) => { w.stock = { Potato: 3, [FRYOIL]: 5 } })
    when('客人點一份薯條', (w) => { w.after = takeStock(entry(['Fries']), w.stock) })
    then('扣一顆馬鈴薯、一份炸油', (w) => { expect(w.after).toEqual({ Potato: 2, [FRYOIL]: 4 }) })
    and('沒有馬鈴薯就做不了薯條', () => { expect(canServe(entry(['Fries']), { Potato: 0, [FRYOIL]: 5 })).toBe(false) })
  })

  scenario('天婦羅是幾樣東西組成的：蝦一尾、地瓜片、紫蘇兩片、麵衣、炸油', ({ when, then }) => {
    when('看一份天婦羅要用什麼', (w) => { w.need = needOf(entry(['Tempura'])) })
    then('各從自己的庫存扣，不是一包「天婦羅料」', (w) => {
      expect(w.need).toEqual({ ShrimpSkewer: 1, [CUT]: 1, [SHISO]: 2, [BATTER]: 1, [FRYOIL]: 1 })
      expect(w.need.Tempura).toBeUndefined()
    })
  })

  scenario('地瓜一顆切成四盤的量：切好的用完才再切一顆', ({ given, when, then, and }) => {
    given('倉庫有 2 顆地瓜，還沒切；天婦羅的其他料都夠', (w) => {
      w.stock = { ShrimpSkewer: 10, SweetPotato: 2, [SHISO]: 30, [BATTER]: 20, [FRYOIL]: 20 }
    })
    when('做第一盤', (w) => { w.one = takeNeed(w.stock, needOf(entry(['Tempura']))) })
    then('切一顆，用掉一盤的量，剩三盤的量泡在水裡', (w) => {
      expect(w.one.SweetPotato).toBe(1)
      expect(w.one[CUT]).toBe(3)
    })
    and('再做三盤都用切好的，地瓜不再少', (w) => {
      let s = w.one
      for (let i = 0; i < 3; i++) s = takeNeed(s, needOf(entry(['Tempura'])))
      expect(s.SweetPotato).toBe(1)
      expect(s[CUT]).toBe(0)
      w.four = s
    })
    and('第五盤才切第二顆', (w) => {
      const s = takeNeed(w.four, needOf(entry(['Tempura'])))!
      expect(s.SweetPotato).toBe(0)
      expect(s[CUT]).toBe(3)
    })
    and('一顆地瓜四盤，跟定的一樣', () => { expect(CUTS[CUT]).toEqual({ from: 'SweetPotato', per: 4 }) })
  })

  scenario('還能做幾盤：切好的加上還沒切的', ({ given, then, but }) => {
    given('蝦 10 尾、地瓜 1 顆、切好的 1 盤的量，紫蘇、麵衣、炸油都夠', (w) => {
      w.stock = { ShrimpSkewer: 10, SweetPotato: 1, [CUT]: 1, [SHISO]: 30, [BATTER]: 20, [FRYOIL]: 20 }
    })
    then('地瓜夠 5 盤，所以 5 盤', (w) => { expect(portionsLeft(entry(['Tempura']), w.stock)).toBe(5) })
    but('地瓜和切好的都沒了，就一盤也做不了', (w) => {
      expect(canServe(entry(['Tempura']), { ...w.stock, SweetPotato: 0, [CUT]: 0 })).toBe(false)
    })
  })

  scenario('冷凍薯條、天婦羅料不再進貨，卡片拿掉', ({ then, and }) => {
    then('店裡買的東西裡沒有它們', () => {
      const ids = goodsOf(grill).map((g) => g.id)
      expect(ids).not.toContain('Fries')
      expect(ids).not.toContain('Tempura')
      expect(ids).toContain('Potato')
      expect(ids).toContain('SweetPotato')
      expect(ids).toContain('ShrimpSkewer')
    })
    and('一鍵補貨也不會叫它們', () => {
      const buy = topUpOrder(grill, {}).buy
      expect(buy.Fries).toBeUndefined()
      expect(buy.Tempura).toBeUndefined()
    })
    and('新開的店有紫蘇和天婦羅粉，補到常備量', () => {
      const s = startingSupplies()
      expect(s[SHISO]).toBe(GARNISH_PAR[SHISO])
      expect(s[BATTER]).toBe(GARNISH_PAR[BATTER])
    })
  })

  scenario('成本照真正用掉的算', ({ then, and }) => {
    then('薯條：一顆馬鈴薯', () => { expect(costOf(item('Fries'))).toBe(costOf(item('Potato'))) })
    and('天婦羅：一尾蝦加四分之一顆地瓜', () => {
      expect(costOf(item('Tempura'))).toBe(Math.round(costOf(item('ShrimpSkewer')) + costOf(item('SweetPotato')) / 4))
    })
    and('食材表上寫著它們是什麼做的', () => {
      expect(kitchenDish('Fries')?.madeOf).toEqual({ Potato: 1 })
      expect(kitchenDish('Tempura')?.madeOf).toEqual({ ShrimpSkewer: 1, [CUT]: 1 })
    })
  })

  scenario('菜單上有天婦羅，倉儲會補地瓜（菜單上沒有烤地瓜也一樣）', ({ given, when, then }) => {
    given('菜單只有天婦羅，地瓜沒了', (w) => { w.stock = { ...startingSupplies(), ShrimpSkewer: 10, SweetPotato: 0 } })
    when('倉儲巡一輪', (w) => { w.buy = restockOrder(grill, [entry(['Tempura'])], w.stock, 100000, 60).buy })
    then('叫了地瓜，沒有叫「切好的地瓜」', (w) => {
      expect(w.buy.SweetPotato).toBeGreaterThan(0)
      expect(w.buy[CUT]).toBeUndefined()
    })
  })

  scenario('以前的存檔裡的冷凍薯條、天婦羅料：退給供應商，錢退回來', ({ given, when, then, and }) => {
    given('存檔裡有冷凍薯條 3 份、天婦羅料 2 份、馬鈴薯 4 顆', (w) => { w.stock = { Fries: 3, Tempura: 2, Potato: 4 } })
    when('載入', (w) => { w.r = retire(w.stock) })
    then('那兩樣拿掉，馬鈴薯不動', (w) => { expect(w.r.stock).toEqual({ Potato: 4 }) })
    and('退回當初買的錢', (w) => { expect(w.r.back).toBe(3 * RETIRED.Fries + 2 * RETIRED.Tempura) })
  })

  scenario('有材料就能試做、排上菜單：薯條看馬鈴薯，天婦羅看蝦與地瓜（自己沒有庫存）', ({ given, then, and, but }) => {
    given('倉庫有 2 顆馬鈴薯、1 串蝦、1 顆地瓜，沒有薯條、天婦羅這兩項', (w) => { w.stock = { Potato: 2, ShrimpSkewer: 1, SweetPotato: 1 } })
    then('薯條有材料', (w) => { expect(hasFood(grill, w.stock, 'Fries')).toBe(true) })
    and('天婦羅有材料（地瓜還沒切，用到才切）', (w) => { expect(hasFood(grill, w.stock, 'Tempura')).toBe(true) })
    and('切好的地瓜片也算', () => { expect(hasFood(grill, { ShrimpSkewer: 1, [CUT]: 2 }, 'Tempura')).toBe(true) })
    but('沒有蝦就沒有天婦羅；沒有馬鈴薯就沒有薯條', () => {
      expect(hasFood(grill, { SweetPotato: 3, Potato: 0 }, 'Tempura')).toBe(false)
      expect(hasFood(grill, { SweetPotato: 3, Potato: 0 }, 'Fries')).toBe(false)
    })
    and('其他東西照舊看自己的庫存', () => { expect(hasFood(grill, { Saury: 1 }, 'Saury')).toBe(true); expect(hasFood(grill, { Saury: 0 }, 'Saury')).toBe(false) })
  })
})
