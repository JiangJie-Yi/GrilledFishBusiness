import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { APART, NIGHT_LEAD, coming, drinkGoods, noOrders, place, skippedTo, type Orders } from '@/game/stock/deliveries'
import { CASE_SIZE } from '@/game/stock/drinkStock'
import { drinksToOrder } from '@/game/stock/stocker'

const beer = drinkGoods('beer'), cola = drinkGoods('cola')
const at = (h: number, m = 0) => 1440 + h * 60 + m
/** what's come by a minute */
const by = (o: Orders, now: number) => skippedTo(o, now).goods

// (item 1977: the liquor shop's van is one of three now (deliveries.test), its cases paid for as they're ordered and kept with the save)
feature('飲料箱叫了要等酒屋送來（第 243 項：以前一買就到；第 1977 項起跟其他的貨一樣有車送）', () => {
  scenario('叫一箱啤酒：先在路上，時間到才送到', ({ given, then, and }) => {
    given('晚上 5 點叫一箱啤酒', (w) => { w.o = place({ next: 4, list: [] }, { [beer]: CASE_SIZE.beer }, 0, at(17), { open: true }).orders; w.due = w.o.list[0].due })
    then('在路上一箱', (w) => { expect(coming(w.o)[beer]).toBe(CASE_SIZE.beer) })
    and('時間還沒到就還沒到', (w) => { expect(by(w.o, w.due - 1)).toEqual({}); expect(w.due - at(17)).toBeGreaterThan(NIGHT_LEAD - 20) })
    and('時間到送到，路上沒了', (w) => { expect(by(w.o, w.due)).toEqual({ [beer]: CASE_SIZE.beer }); expect(skippedTo(w.o, w.due).orders.list).toEqual([]) })
  })
  scenario('緊接著叫的跟同一台車；車裝好以後叫的，下一台', ({ given, then, and }) => {
    given('5 點叫啤酒、5 點 05 叫可樂', (w) => { w.o = place(place(noOrders(), { [beer]: 20 }, 0, at(17), { open: true }).orders, { [cola]: 24 }, 0, at(17, 5), { open: true }).orders })
    then('一台車，兩箱', (w) => { expect(w.o.list).toHaveLength(1); expect(w.o.list[0].boxes).toHaveLength(2) })
    and('快到了才叫的可樂，啤酒到的時候還在路上', () => {
      const a = place(noOrders(), { [beer]: 20 }, 0, at(17), { open: true }).orders, due = a.list[0].due
      const b = place(a, { [cola]: 24 }, 0, due - 10, { open: true }).orders
      expect(by(b, due)).toEqual({ [beer]: 20 })
      expect(b.list[1].due - due).toBeGreaterThanOrEqual(APART)
    })
  })
  scenario('營業中快沒了才叫車，其他的收店前一起叫明天的', ({ then, and }) => {
    then('後場啤酒剩 5 瓶（一箱 20）：馬上叫；可樂剩半箱：收店前再叫', () => {
      const back = { beer: 5, cola: 12 }
      expect(drinksToOrder(back, ['beer', 'cola'], {}, true)).toEqual(['beer'])
      expect(drinksToOrder(back, ['beer', 'cola'], {})).toEqual(['beer', 'cola'])
    })
    and('在路上的算在內', () => { expect(drinksToOrder({ beer: 5 }, ['beer'], { beer: 20 }, true)).toEqual([]) })
  })
})
