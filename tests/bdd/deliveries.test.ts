// (item 1977, the owner's 「目前採買是東西一買，食材會瞬間跳出……掌櫃叫貨時，會有貨車停在門口卸貨，送貨員會幫忙抬進至倉庫」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  APART, BOXES_MOST, DAY_LEAD, FIRST_LEAD, LATE_MOST, LEAD_SPREAD, LOADS, NIGHT_LEAD, UNLOADS, boxesLeft, carryIn, coming, drinkGoods, goodsOfOrder, nextOf, noOrders,
  ordersText, overdue, packed, place, readOrders, skippedTo, stageOf, vanOf, withComing, type Orders,
} from '@/game/stock/deliveries'
import { buyPhase, buyPlan, likely, NIGHT_HOURS, NIGHT_IN, PACE_NEW, paceAfter, wantedFrom, WANTED_AT } from '@/game/stock/usePace'
import { DISHES } from '@/data/menu'
import { goodsOf, LEAN_PAR, restockOrder, topUpOrder, type Stock } from '@/game/money/economy'
import type { Entry } from '@/data/recipes'
import { CHARCOAL, CHARCOAL_START, startingSupplies } from '@/game/stock/supplies'
import { JUG } from '@/game/stock/jugStock'
import { TISSUE } from '@/game/stock/tissues'

const grill = DISHES.find((d) => d.id === 'grilledfish')!
const entryOf = (id: string): Entry => ({ key: id, shop: 'grilledfish', name: id, ja: id, price: 100, parts: [{ id, dabs: [], name: id, ja: id }] })
const at = (day: number, h: number, m = 0) => day * 1440 + h * 60 + m
const total = (g: Record<string, number>) => Object.values(g).reduce((a, b) => a + b, 0)

feature('買的東西要等送來，搬進倉庫才算庫存（第 1977 項）', () => {
  scenario('下午訂的食材，錢先付，一小時左右到，搬進一箱才多一箱的貨', ({ given, when, then, and }) => {
    given('冰箱裡有 2 份鮭魚，下午兩點訂 6 份鮭魚、30 份竹筴魚、25 份秋刀魚，付了 3,000', (w) => {
      w.now = at(3, 14)
      w.stock = { Salmon: 2 } as Stock
      w.r = place({ next: 5, list: [] }, { Salmon: 6, Aji: 30, Saury: 25 }, 3000, w.now)
      w.o = w.r.orders as Orders
    })
    then(`是一張單，記著付了多少，${DAY_LEAD - LEAD_SPREAD}～${DAY_LEAD + LEAD_SPREAD} 分鐘後到`, (w) => {
      expect(w.o.list).toHaveLength(1)
      expect(w.o.list[0].paid).toBe(3000)
      expect(Math.abs(w.o.list[0].due - w.now - DAY_LEAD)).toBeLessThanOrEqual(LEAD_SPREAD)
    })
    and('冰箱裡還是 2 份，路上有 6 份', (w) => { expect(w.stock.Salmon).toBe(2); expect(coming(w.o).Salmon).toBe(6); expect(withComing(w.stock, w.o).Salmon).toBe(8) })
    when('送貨員搬進第一箱', (w) => { w.n = boxesLeft(w.o.list[0]); w.c = carryIn(w.o, w.o.list[0].id, 0) })
    then('只有那一箱的貨進了庫存，剩下的還在門口', (w) => {
      expect(w.n).toBeGreaterThan(1)
      expect(total(w.c.goods)).toBe(total(w.o.list[0].boxes[0].goods))
      expect(total(coming(w.c.orders)) + total(w.c.goods)).toBe(61)
    })
    and('同一箱不會算兩次', (w) => { expect(carryIn(w.c.orders, w.o.list[0].id, 0).goods).toEqual({}) })
    when('每一箱都搬進去', (w) => { w.all = {}; w.k = w.o; w.o.list[0].boxes.forEach((_: unknown, k: number) => { const c = carryIn(w.k, w.o.list[0].id, k); w.k = c.orders; for (const [id, n] of Object.entries(c.goods)) w.all[id] = (w.all[id] ?? 0) + n }) })
    then('一份不少，單子也銷了', (w) => { expect(w.all).toEqual({ Salmon: 6, Aji: 30, Saury: 25 }); expect(w.k.list).toEqual([]) })
  })

  scenario('食材、飲料、耗材各有各的車，門口一次只停得下一台', ({ given, then, and }) => {
    given('同一刻訂了魚、一箱啤酒、桶裝水、木炭、衛生紙、鹽', (w) => {
      w.o = place(noOrders(), { Salmon: 10, [drinkGoods('beer')]: 20, [JUG]: 2, [CHARCOAL]: 60, [TISSUE]: 5, 'season:salt': 30 }, 9000, at(1, 14)).orders
    })
    then('分成三台車', (w) => { expect(w.o.list.map((o: { van: string }) => o.van).sort()).toEqual(['drinks', 'food', 'goods']) })
    and('調味料跟著食材的車，桶裝水跟著飲料的車', () => { expect(vanOf('season:salt')).toBe('food'); expect(vanOf('supply:nori')).toBe('food'); expect(vanOf(JUG)).toBe('drinks'); expect(vanOf('Sake')).toBe('drinks'); expect(vanOf(CHARCOAL)).toBe('goods') })
    and(`到的時間彼此隔 ${APART} 分鐘以上`, (w) => { const d = w.o.list.map((o: { due: number }) => o.due); for (let i = 1; i < d.length; i++) expect(d[i] - d[i - 1]).toBeGreaterThanOrEqual(APART) })
    and('三張單的錢加起來就是付的錢', (w) => { expect(w.o.list.reduce((t: number, o: { paid: number }) => t + o.paid, 0)).toBe(9000) })
  })

  scenario('還沒裝上車的單可以再加，裝了車就是下一台', ({ given, when, then }) => {
    given('兩點訂了 5 份鮭魚', (w) => { w.o = place({ next: 2, list: [] }, { Salmon: 5 }, 500, at(1, 14)).orders })
    when('五分鐘後再訂 3 份秋刀魚', (w) => { w.a = place(w.o, { Saury: 3 }, 300, at(1, 14, 5)).orders })
    then('同一張單，一起到', (w) => { expect(w.a.list).toHaveLength(1); expect(goodsOfOrder(w.a.list[0])).toEqual({ Salmon: 5, Saury: 3 }); expect(w.a.list[0].paid).toBe(800); expect(w.a.list[0].due).toBe(w.o.list[0].due) })
    when(`車出發以後（到之前 ${LOADS} 分鐘）再訂`, (w) => { w.b = place(w.a, { Aji: 3 }, 300, w.a.list[0].due - LOADS + 1).orders })
    then('是另一台車', (w) => { expect(w.b.list).toHaveLength(2) })
  })

  scenario('開店後才訂要等久一點；新店的第一張單，車就在路口', ({ then, and }) => {
    then('晚上七點訂的比下午訂的晚', () => {
      const day = place({ next: 5, list: [] }, { Salmon: 5 }, 1, at(1, 14)).orders.list[0], night = place({ next: 5, list: [] }, { Salmon: 5 }, 1, at(1, 19), { open: true }).orders.list[0]
      expect(night.due - night.at).toBe(day.due - day.at + NIGHT_LEAD - DAY_LEAD)
    })
    and(`第一張單 ${FIRST_LEAD} 分鐘就到`, () => { const o = place(noOrders(), { Salmon: 5 }, 1, at(0, 11), { first: true }).orders.list[0]; expect(o.due - o.at).toBe(FIRST_LEAD) })
  })

  scenario('新店第一次按「補滿」：五十幾樣貨也只有幾箱，搬得完', ({ when, then, and }) => {
    when('什麼都沒有時補滿', (w) => { w.buy = topUpOrder(grill, startingSupplies()).buy; w.o = place(noOrders(), w.buy, 1, at(0, 11), { first: true }).orders })
    then(`每台車不超過 ${BOXES_MOST} 箱`, (w) => { for (const o of w.o.list) expect(o.boxes.length).toBeLessThanOrEqual(BOXES_MOST) })
    and('一樣都沒少', (w) => { expect(total(coming(w.o))).toBe(total(w.buy)) })
    and('冰的、常溫的分開裝', (w) => { for (const o of w.o.list) for (const b of o.boxes) if (b.kind === 'foam') expect(b.goods.Potato).toBeUndefined() })
  })
  scenario('一箱啤酒就是一箱，桶裝水一桶一箱', ({ then }) => {
    then('啤酒 20 瓶一箱、水兩桶兩箱', () => {
      expect(packed({ [drinkGoods('beer')]: 20 })).toEqual([{ kind: 'crate', goods: { 'drink:beer': 20 } }])
      expect(packed({ [JUG]: 1 })).toHaveLength(1)
    })
  })

  scenario('看得出貨到哪了：已訂、路上、在門口', ({ given, then }) => {
    given('一張單', (w) => { w.o = place({ next: 2, list: [] }, { Salmon: 5 }, 500, at(1, 14)).orders.list[0] })
    then('照時間走', (w) => { expect(stageOf(w.o, w.o.at)).toBe('ordered'); expect(stageOf(w.o, w.o.due - 10)).toBe('road'); expect(stageOf(w.o, w.o.due)).toBe('door') })
  })

  scenario('跳過時間、分頁關著：到了的就是到了', ({ given, when, then, and }) => {
    given('下午兩點訂了魚，還訂了明天下午的雞肉', (w) => {
      const a = place({ next: 2, list: [] }, { Salmon: 5 }, 500, at(1, 14)).orders
      w.o = place(a, { Yakitori: 8 }, 500, at(1, 14, 1), { wanted: at(2, 15) }).orders
    })
    when('直接跳到開店的時間', (w) => { w.r = skippedTo(w.o, at(1, 16, 30)) })
    then('魚已經在庫存裡，明天的還在路上', (w) => { expect(w.r.goods).toEqual({ Salmon: 5 }); expect(coming(w.r.orders)).toEqual({ Yakitori: 8 }) })
    and(`沒人看著時，車到 ${UNLOADS} 分鐘後就算搬好；有人看著時由送貨員搬，除非卡住 ${LATE_MOST} 分鐘`, (w) => {
      const due = w.o.list[0].due
      expect(overdue(w.o, due + UNLOADS, false).goods).toEqual({ Salmon: 5 })
      expect(overdue(w.o, due + UNLOADS, true).goods).toEqual({})
      expect(overdue(w.o, due + LATE_MOST, true).goods).toEqual({ Salmon: 5 })
    })
  })

  scenario('存檔記得路上的貨，搬了一半的也記得；沒有這一項的舊存檔就是沒有訂單', ({ given, then, and }) => {
    given('一張搬了一箱的單', (w) => { const o = place({ next: 7, list: [] }, { Salmon: 40, Aji: 40 }, 900, at(1, 14)).orders; w.o = carryIn(o, 7, 0).orders })
    then('讀回來一模一樣', (w) => { expect(readOrders(ordersText(w.o))).toEqual(w.o) })
    and('沒有、壞掉的都是沒有訂單', () => { expect(readOrders(null)).toEqual(noOrders()); expect(readOrders('{')).toEqual(noOrders()); expect(readOrders('{"list":[{"id":1}]}').list).toEqual([]) })
  })

  scenario('一樣貨下一批幾點到', ({ then }) => {
    then('照它所在的單', () => { const o = place({ next: 2, list: [] }, { Salmon: 5 }, 500, at(1, 14)).orders; expect(nextOf(o, 'Salmon')).toBe(o.list[0].due); expect(nextOf(o, 'Aji')).toBeNull() })
  })
})

feature('叫貨會算等貨的時間（第 1977 項：「自動經營不會因為要等貨就缺料」）', () => {
  scenario('什麼時候叫', ({ then, and }) => {
    then('收店前叫明天的，下午叫還缺的，營業中只補等不及的，快打烊就不補了', () => {
      expect(buyPhase(2 * 60 + 5)).toBe('close')
      expect(buyPhase(14 * 60)).toBe('day')
      expect(buyPhase(20 * 60)).toBe('night')
      expect(buyPhase(1 * 60)).toBeNull()
      expect(buyPhase(9 * 60)).toBeNull()
    })
    and('晚上叫的，最晚一車在倉儲下班前就到、搬得完；沒有倉儲的晚上照剩下的時間算（第 1999 項）', () => {
      const till = 23 * 60 + 30, ends = (keeper: number | null) => { let m = 18 * 60; while (buyPhase(m % 1440, keeper) === 'night') m++; return m - 1 }
      expect(ends(till) + NIGHT_LEAD + LEAD_SPREAD + NIGHT_IN).toBe(till)
      expect(ends(null)).toBeGreaterThan(ends(till))
      expect(buyPhase(2 * 60 + 5, till)).toBe('close')
      expect(buyPlan(20 * 60)!.lead * 60).toBeCloseTo(NIGHT_LEAD + NIGHT_IN)
    })
    and('收店前叫的，明天下午兩點四十五分到；中午以後叫的照車程', () => {
      expect(wantedFrom(at(4, 2, 5))).toBe(at(4, 0) + WANTED_AT)
      expect(wantedFrom(at(4, 20))).toBeUndefined()
      const o = place({ next: 9, list: [] }, { Salmon: 5 }, 1, at(4, 2, 5), { open: true, wanted: wantedFrom(at(4, 2, 5)) }).orders.list[0]
      expect(o.due).toBe(at(4, 14, 45))
    })
  })
  const menu = grill.items.filter((i) => i.id !== 'Rice' && i.id !== 'Sake').slice(0, 12).map((i) => entryOf(i.id))
  /** everything but the dishes' own food at a new shop's, none of it to order */
  const besides = (): Stock => ({ ...startingSupplies(), [CHARCOAL]: CHARCOAL_START, Onigiri: 60, MisoSoup: 60 })
  scenario('賣得快的，營業中剩兩三份就叫；賣得慢的賣完了等明天', ({ given, then, and }) => {
    given('晚上八點，雞肉串一小時賣 2 份，其他都很慢', (w) => {
      w.pace = Object.fromEntries(goodsOf(grill).map((g) => [g.id, 0.1]))
      w.pace.Yakitori = 2
      w.stock = { ...besides(), ...Object.fromEntries(menu.map((e) => [e.key, 6])) } as Stock
      w.menu = [...menu.filter((e) => e.key !== 'Yakitori'), entryOf('Yakitori')]
      w.plan = { ...buyPlan(20 * 60)!, pace: w.pace }
    })
    then('雞肉串剩 3 份就叫，夠賣到打烊', (w) => {
      const o = restockOrder(grill, w.menu, { ...w.stock, Yakitori: 3 }, 1e9, 60, undefined, undefined, w.plan)
      expect((o.buy.Yakitori ?? 0) + 3).toBeGreaterThanOrEqual(2 * 8)
    })
    and('已經訂了、還在路上的算在裡面，不會重複叫', (w) => {
      const o = restockOrder(grill, w.menu, withComing({ ...w.stock, Yakitori: 3 }, place(noOrders(), { Yakitori: 17 }, 1, at(1, 20)).orders), 1e9, 60, undefined, undefined, w.plan)
      expect(o.buy).toEqual({})
    })
    and('只是一樣賣得慢的賣完了，不為它叫一台車', (w) => {
      const slow = w.menu[0].key
      expect(restockOrder(grill, w.menu, { ...w.stock, Yakitori: 20, [slow]: 0 }, 1e9, 60, undefined, undefined, w.plan).buy).toEqual({})
    })
  })
  scenario('收店前照平常一晚賣的量，叫明天的', ({ given, when, then, and }) => {
    given('雞肉串一晚賣 12 份，冰箱剩 4 份；一道新菜還不知道賣多快', (w) => {
      w.menu = [entryOf('Yakitori'), entryOf('PorkBelly')]
      w.stock = { ...besides(), Yakitori: 4, PorkBelly: 0 }
    })
    when('收店前叫貨', (w) => { w.o = restockOrder(grill, w.menu, w.stock, 1e9, 60, undefined, undefined, { ...buyPlan(2 * 60 + 5)!, pace: { Yakitori: 12 / NIGHT_HOURS } }) })
    then('雞肉串叫到夠賣一晚', (w) => { expect(4 + w.o.buy.Yakitori).toBeGreaterThanOrEqual(12) })
    and('新菜先照一般的量備', (w) => { expect(w.o.buy.PorkBelly).toBeGreaterThanOrEqual(LEAN_PAR.chilled); expect(w.o.buy.PorkBelly).toBe(likely(PACE_NEW, NIGHT_HOURS)) })
  })
  scenario('賣得多快，照最近的晚上慢慢算', ({ then }) => {
    then('連著賣得快就叫得多，忘得掉舊的', () => {
      let p = {}
      for (let i = 0; i < 60; i++) p = paceAfter(p, { Yakitori: 2 }, 1)
      expect((p as Record<string, number>).Yakitori).toBeGreaterThan(1.9)
      for (let i = 0; i < 60; i++) p = paceAfter(p, { Yakitori: 0 }, 1)
      expect((p as Record<string, number>).Yakitori).toBeLessThan(0.1)
    })
  })
})
