import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { yen } from '@/data/osaka'
import { DISHES } from '@/data/menu'
import type { Entry } from '@/data/recipes'
import { addDay, daySummary, type Books } from '@/game/money/daySummary'
import { cashInHand, restockOrder, SHOP_COST, SIDE_PAR, type Stock } from '@/game/money/economy'
import { SET_UP } from '@/game/money/ledgerPage'
import { BAG_COST, BAG_KG, bagsFor, bagsWanted, BED_BUSY, BED_DAY, BED_FIRST, BED_SALT, BUSY_GUESTS, lastNight, saltCost } from '@/game/stock/bedSalt'
import { PACKS } from '@/game/stock/consumables'
import { carryIn, noOrders, place, skippedTo, vanOf, withComing, type Orders } from '@/game/stock/deliveries'
import { CHARCOAL, startingSupplies, supplyName } from '@/game/stock/supplies'
import { packsOf, supplyRow } from '@/game/stock/supplyTable'

// (item 2025, the owner's 「還有鋪鹽床的用鹽及成本」)
const grill = DISHES.find((d) => d.id === 'grilledfish')!
const saury: Entry = { key: 'Saury', shop: 'grilledfish', name: '', ja: '', price: 100, parts: [{ id: 'Saury', dabs: [], name: '', ja: '' }] }
const books = (o: Partial<Books> = {}): Books => ({ revenue: 0, food: 0, fuel: 0, wage: 0, ...o })

feature('鋪鹽床用的鹽：每天倒多少、花多少、算在哪一天（第 2025 項）', () => {
  scenario('每天下午補一袋，前一晚客人多就補兩袋', ({ given, then, and }) => {
    given('昨晚的來客數', (w) => { w.normal = 45; w.busy = BUSY_GUESTS })
    then('平常的一晚：補 1 袋', (w) => { expect(bagsWanted(w.normal)).toBe(BED_DAY); expect(BED_DAY).toBe(1) })
    and(`${BUSY_GUESTS} 位以上：補 2 袋`, (w) => { expect(bagsWanted(w.busy)).toBe(BED_BUSY); expect(bagsWanted(w.busy - 1)).toBe(BED_DAY); expect(BED_BUSY).toBe(2) })
    and('新店還沒營業過，或昨晚沒開：照平常的 1 袋', () => { expect(bagsWanted(lastNight([], 3))).toBe(BED_DAY); expect(bagsWanted(lastNight([{ day: 1, guests: 80 }], 3))).toBe(BED_DAY) })
    and('看的是昨晚那一天的帳', () => { expect(lastNight([{ day: 1, guests: 80 }, { day: 2, guests: 31 }], 3)).toBe(31); expect(lastNight([{ day: 1, guests: 80 }, { day: 2, guests: 31 }], 2)).toBe(80) })
  })
  scenario('倉庫裡不夠，有幾袋倒幾袋；一袋都沒有，舊鹽篩過再鋪', ({ then, and }) => {
    then('要 2 袋、只剩 1 袋：倒 1 袋', () => { expect(bagsFor(BUSY_GUESTS, 1)).toBe(1) })
    and('沒有鹽：0 袋，不會變成負的', () => { expect(bagsFor(BUSY_GUESTS, 0)).toBe(0); expect(bagsFor(30, -1)).toBe(0) })
    and('夠的時候不會多倒', () => { expect(bagsFor(30, 9)).toBe(1); expect(bagsFor(BUSY_GUESTS, 9)).toBe(2) })
  })
  scenario('一袋 25 公斤的業務用粗鹽，照日本買得到的價錢', ({ then, and }) => {
    then('一袋在 ¥1,960 到 ¥2,510 之間，帳上約 NT$460', () => { expect(BAG_KG).toBe(25); expect(BAG_COST).toBeGreaterThanOrEqual(yen(1960)); expect(BAG_COST).toBeLessThanOrEqual(yen(2510)); expect(Math.round(BAG_COST)).toBe(462) })
    and('兩袋就是兩倍', () => { expect(saltCost(2)).toBeCloseTo(2 * BAG_COST, 6); expect(saltCost(0)).toBe(0) })
  })
  scenario('整張鹽床第一次鋪滿，算在開業費用裡', ({ then, and }) => {
    then(`老闆的帳本裡有一行：鹽床用鹽 ${BED_FIRST} 袋，金額是一袋的 ${BED_FIRST} 倍`, () => {
      const row = SET_UP.find((x) => x[0] === '鹽床用鹽')!
      expect(row[3]).toBe(String(BED_FIRST))
      expect(Math.abs(row[4] - saltCost(BED_FIRST))).toBeLessThan(10)
    })
    and('開業費用的總數沒有變', () => { expect(SET_UP.reduce((n, x) => n + x[4], 0)).toBe(SHOP_COST) })
  })
})

feature('鹽跟著耗材一起進貨（第 2025 項）', () => {
  scenario('在庫存的耗材表裡：用火那一類，一包兩袋，可以自己訂', ({ then, and }) => {
    then('有名稱、有單價', () => { expect(supplyRow(BED_SALT)!.group).toBe('fire'); expect(packsOf(BED_SALT, 1)).toEqual({ n: 2, cost: saltCost(2), fuel: false }); expect((['zh', 'ja', 'en'] as const).map((l) => supplyName(BED_SALT, l))).toEqual(['鹽床用鹽', '塩床の塩', 'Bed salt']) })
    and('新店、舊存檔都有幾袋可以用，不會一進來就叫貨', () => { expect(startingSupplies()[BED_SALT]).toBe(PACKS[BED_SALT].start); expect(PACKS[BED_SALT].start).toBeGreaterThanOrEqual(PACKS[BED_SALT].low) })
    and('跟木炭、紙巾同一台車送來', () => { expect(vanOf(BED_SALT)).toBe('goods') })
  })
  scenario('少了就跟著補貨叫一包', ({ given, when, then }) => {
    given('別的都夠，鹽剩 2 袋', (w) => { w.stock = { ...startingSupplies(), ...SIDE_PAR, [CHARCOAL]: 200, Saury: 30, [BED_SALT]: 2 } as Stock })
    when('補貨', (w) => { w.o = restockOrder(grill, [saury], w.stock, 1e9, 60) })
    then('只叫兩袋鹽', (w) => { expect(w.o.buy).toEqual({ [BED_SALT]: 2 }); expect(w.o.cost).toBeCloseTo(saltCost(2), 6); expect(w.o.fuel).toBe(0) })
  })
  scenario('收店前叫的，隔天整理完鹽床才送到，也不會斷：每天都忙也一樣', ({ given, when, then }) => {
    given('一間新的店，連續 40 天都很忙，每天下午兩點半倒鹽、收店前補貨、隔天下午三點到', (w) => { w.stock = PACKS[BED_SALT].start; w.o = noOrders() as Orders; w.short = 0; w.poured = 0 })
    when('一天一天過', (w) => {
      for (let day = 1; day <= 40; day++) {
        const at = (h: number) => day * 1440 + h * 60, came = (now: number) => { const r = skippedTo(w.o, now); w.o = r.orders; w.stock += r.goods[BED_SALT] ?? 0 }
        came(at(14.5))
        const n = bagsFor(BUSY_GUESTS, w.stock)
        if (n < BED_BUSY) w.short++
        w.stock -= n
        w.poured += n
        came(at(25))
        if ((withComing({ [BED_SALT]: w.stock }, w.o)[BED_SALT] ?? 0) < PACKS[BED_SALT].low) w.o = place(w.o, { [BED_SALT]: PACKS[BED_SALT].n }, saltCost(2), at(26), { open: true, wanted: at(24 + 15) }).orders
      }
    })
    then('沒有一天少倒', (w) => { expect(w.short).toBe(0); expect(w.poured).toBe(80) })
  })
  scenario('送貨員搬進門才算庫存', ({ given, when, then }) => {
    given('訂了兩袋', (w) => { w.o = place(noOrders(), { [BED_SALT]: 2 }, saltCost(2), 1440 + 14 * 60).orders })
    when('搬進來', (w) => { w.c = carryIn(w.o, w.o.list[0].id, 0) })
    then('多兩袋', (w) => { expect(w.c.goods).toEqual({ [BED_SALT]: 2 }); expect(w.c.orders.list).toEqual([]) })
  })
})

feature('鹽的成本：買的時候付錢，倒進鹽床那天才算成本（第 2025 項）', () => {
  scenario('開店前倒進去的鹽，算在當天的打烊結算', ({ given, when, then, and }) => {
    given('下午倒了 1 袋；四點半開店，晚上營業額 20,000、食材 6,000、炭 500', (w) => {
      w.open = books({ salt: saltCost(1), saltNight: saltCost(1) })
      w.shut = books({ salt: saltCost(1), saltNight: saltCost(1), revenue: 20000, food: 6000, fuel: 500 })
    })
    when('打烊', (w) => { w.s = daySummary(w.open, w.shut, [], {}) })
    then('結算單上有一筆鹽床用鹽', (w) => { expect(w.s.salt).toBeCloseTo(BAG_COST, 6) })
    and('利潤扣掉它', (w) => { expect(w.s.profit).toBeCloseTo(20000 - 6000 - 500 - BAG_COST, 6) })
    and('隔天沒倒鹽，就沒有這一筆，也不會再扣一次', (w) => { const s = daySummary({ ...w.shut, saltNight: 0 }, { ...w.shut, saltNight: 0, revenue: 40000 }, [], {}); expect(s.salt).toBeUndefined(); expect(s.profit).toBe(20000) })
  })
  scenario('現金只在買的時候少，倒的時候不再扣一次', ({ then }) => {
    then('倒了兩袋，手上的錢一樣', () => { const b = { revenue: 0, bought: 924, fuel: 0, wage: 0 }; expect(cashInHand({ ...b, salt: 924 } as typeof b)).toBe(cashInHand(b)) })
  })
  scenario('老闆帳本的「木炭、鹽」是兩樣加起來', ({ given, then }) => {
    given('一晚炭 500、鹽 1 袋', (w) => { w.days = addDay([], 3, daySummary(books(), books({ revenue: 9000, fuel: 500, salt: saltCost(1) }), [], {})) })
    then('記成一筆', (w) => { expect(w.days[0].went.fuel).toBeCloseTo(500 + BAG_COST, 6) })
  })
})
