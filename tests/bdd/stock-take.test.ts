// (item 1977, its second stage, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { coming, drinkGoods, noOrders, ordersText, place, readOrders, skippedTo, withComing, type Orders } from '@/game/stock/deliveries'
import { callS, handOver, hungUpAt, orderCall, partOf, ringing, rungIn, stopsOf, TAKE_MOST, throughAt, toldOf, vansOf } from '@/game/stock/stockTake'
import { CHARCOAL } from '@/game/stock/supplies'
import { JUG } from '@/game/stock/jugStock'
import { TISSUE } from '@/game/stock/tissues'

const at = (day: number, h: number, m = 0) => day * 1440 + h * 60 + m
const later = (): Orders => ({ next: 4, list: [] })

feature('白天補貨先交辦掌櫃：點貨、打電話，掛掉才付錢、才出車（第 1977 項 第二段）', () => {
  scenario('按下補貨只是交辦，電話掛掉那一刻才下單', ({ given, when, then, and }) => {
    given('冰箱裡有 2 份鮭魚；下午四點，掌櫃在，按了補貨：8 份鮭魚、5 份白蘿蔔，共 900', (w) => { w.o = handOver(later(), { Salmon: 8, Daikon: 5 }, 900, 0, 'manager', at(3, 16)) })
    then('還沒有任何一張單，也還沒有車', (w) => { expect(w.o.list).toEqual([]); expect(w.o.asked.cost).toBe(900) })
    and('交辦的已經算進「要來的」，不會重複叫，也不會超過放得下的', (w) => { expect(coming(w.o)).toEqual({ Salmon: 8, Daikon: 5 }); expect(withComing({ Salmon: 2 }, w.o).Salmon).toBe(10) })
    when('他打了電話，講完掛掉', (w) => { w.o = ringing(w.o, at(3, 16, 8)); w.r = rungIn(w.o, at(3, 16, 14)) })
    then('這一刻才付 900，單才成立', (w) => {
      expect(w.r.cost).toBe(900)
      expect(w.r.orders.asked).toBeUndefined()
      expect(w.r.orders.list).toHaveLength(1)
      expect(w.r.orders.list[0].at).toBe(at(3, 16, 14))
      expect(w.r.orders.list[0].paid).toBe(900)
    })
    and('點貨花掉的十四分鐘不會讓車晚到：跟一按就叫的同時到', (w) => { expect(w.r.orders.list[0].due).toBe(place(later(), { Salmon: 8 }, 900, at(3, 16)).orders.list[0].due) })
    and('掛第二次不會再下一張', (w) => { const again = rungIn(w.r.orders, at(3, 16, 15)); expect(again.cost).toBe(0); expect(again.orders).toBe(w.r.orders) })
  })

  scenario('只去單子上有東西的地方', ({ given, then, and }) => {
    given('叫鮭魚（冷凍）、馬鈴薯（常溫）、一箱啤酒', (w) => { w.goods = { Potato: 5, [drinkGoods('beer')]: 20, Salmon: 3 } })
    then('走冷凍、常溫、飲料三站，照順路的順序', (w) => { expect(stopsOf(w.goods)).toEqual(['frozen', 'ambient', 'drinks']) })
    and('耗材、木炭、桶裝水都在倉庫，只去一次', () => { expect(stopsOf({ [TISSUE]: 5, [CHARCOAL]: 60, [JUG]: 1 })).toEqual(['store']) })
    and('調味料看放的地方：鹽在常溫，開了要冰的在冷藏', () => { expect(stopsOf({ 'season:salt': 10 })).toEqual(['ambient']); expect(stopsOf({ 'season:tare': 10 })).toEqual(['chilled']) })
    and('數量是零的不算', () => { expect(stopsOf({ Salmon: 0 })).toEqual([]) })
  })

  scenario('點貨途中再按，併進同一張單，不會因此更慢', ({ given, when, then, and }) => {
    given('四點交辦了鮭魚', (w) => { w.o = handOver(later(), { Salmon: 8 }, 800, 0, 'manager', at(3, 16)) })
    when('五分鐘後又加了 2 份鮭魚、一箱木炭（燃料 300）', (w) => { w.o = handOver(w.o, { Salmon: 2, [CHARCOAL]: 60 }, 500, 300, 'manager', at(3, 16, 5)) })
    then('同一張單：鮭魚 10 份、木炭，共 1,300，其中燃料 300', (w) => { expect(w.o.asked.goods).toEqual({ Salmon: 10, [CHARCOAL]: 60 }); expect(w.o.asked.cost).toBe(1300); expect(w.o.asked.fuel).toBe(300) })
    and('多走倉庫一站', (w) => { expect(w.o.asked.stops).toEqual(['frozen', 'store']) })
    and(`最晚還是第一次按下去的 ${TAKE_MOST} 分鐘後`, (w) => { expect(throughAt(w.o.asked)).toBe(at(3, 16, TAKE_MOST)) })
    when('電話已經在講了，再加一樣', (w) => { w.c = ringing(w.o, at(3, 16, 7)); w.d = handOver(w.c, { Aji: 3 }, 100, 0, 'owner', at(3, 16, 9)) })
    then('也算進這一通，還是掌櫃打的', (w) => { expect(w.d.asked.by).toBe('manager'); expect(w.d.asked.call).toBe(at(3, 16, 7)); expect(w.d.asked.goods.Aji).toBe(3) })
  })

  scenario('老闆自己打只有短短一通', ({ then, and }) => {
    then('一家不到 7 秒就掛了；三家也趕得上掌櫃的時限', () => { expect(hungUpAt(1)).toBeLessThan(7); expect(hungUpAt(3)).toBeLessThan(TAKE_MOST - 4) })
    and('沒有人在畫面裡演，時間到了也會下單', () => {
      const o = handOver(later(), { Salmon: 3 }, 300, 0, 'owner', at(2, 11))
      expect(throughAt(o.asked!)).toBeCloseTo(at(2, 11) + hungUpAt(1), 6)
    })
  })

  scenario('掌櫃點的照白天的車程，老闆晚上打的照營業中的', ({ then, and }) => {
    const due = (o: Orders) => o.list[0].due
    then('四點二十八分交辦，掛掉時店已經開了，還是照白天到', () => {
      const r = rungIn(handOver(later(), { Aji: 3 }, 300, 0, 'manager', at(3, 16, 28)), at(3, 16, 41), { open: true })
      expect(due(r.orders)).toBe(due(place(later(), { Aji: 3 }, 300, at(3, 16, 28)).orders))
    })
    and('晚上八點老闆自己打，照營業中叫貨的時間到', () => {
      const r = rungIn(handOver(later(), { Aji: 3 }, 300, 0, 'owner', at(3, 20)), at(3, 20, 6), { open: true })
      expect(due(r.orders)).toBe(due(place(later(), { Aji: 3 }, 300, at(3, 20), { open: true }).orders))
      expect(due(r.orders)).not.toBe(due(place(later(), { Aji: 3 }, 300, at(3, 20)).orders))
    })
  })

  scenario('叫幾家就講幾家，一家一句，掛掉才結束', ({ then, and }) => {
    then('鮭魚、啤酒、衛生紙是三家', () => { expect(vansOf({ Salmon: 3, [drinkGoods('beer')]: 20, [TISSUE]: 5 })).toEqual(['food', 'drinks', 'goods']) })
    and('每一家只聽到自己的那一份', () => { expect(partOf({ Salmon: 3, [drinkGoods('beer')]: 20 }, 'drinks')).toEqual({ [drinkGoods('beer')]: 20 }) })
    and('一通電話裡依序講到每一家', () => {
      const said: number[] = []
      for (let t = 0; t < callS(3); t += 0.05) { const n = toldOf(3, t).n; if (n >= 0 && said[said.length - 1] !== n) said.push(n) }
      expect(said).toEqual([0, 1, 2])
      expect(orderCall(3).filter(([b]) => b === 'talk')).toHaveLength(3)
      expect(toldOf(3, hungUpAt(3)).n).toBe(-1)
    })
  })

  scenario('存檔、跳時間、重新整理，交辦的單子都還在', ({ given, when, then, and }) => {
    given('路上有一車，掌櫃正在點另一張', (w) => { w.o = handOver(place(noOrders(), { Aji: 5 }, 500, at(4, 13), { first: true }).orders, { Salmon: 8 }, 800, 0, 'manager', at(4, 16)) })
    when('存檔再讀回來', (w) => { w.k = readOrders(ordersText(w.o)) })
    then('一模一樣', (w) => { expect(w.k).toEqual(w.o) })
    and('以前的存檔沒有交辦，讀得回來，也沒有多出東西', () => {
      const old = JSON.stringify({ v: 1, next: 3, list: [{ id: 2, van: 'food', boxes: [{ kind: 'foam', goods: { Salmon: 4 } }], paid: 400, at: 10, due: 70 }], pace: {} })
      const k = readOrders(old)
      expect(k.list).toHaveLength(1)
      expect('asked' in k).toBe(false)
    })
    and('壞掉的交辦整筆不要，單子照樣讀', () => { expect(readOrders('{"v":1,"next":2,"list":[],"asked":{"at":"x","goods":{"Salmon":3}}}')).toEqual({ next: 2, list: [] }) })
    when('直接跳到隔天早上', (w) => { const t = throughAt(w.o.asked); w.s = skippedTo(rungIn(w.o, t).orders, at(5, 9)) })
    then('那張單早就下了，貨也到了', (w) => { expect(w.s.goods).toEqual({ Aji: 5, Salmon: 8 }); expect(w.s.orders.list).toEqual([]) })
  })
})
