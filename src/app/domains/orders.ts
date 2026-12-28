// (item 1140: out of App.tsx) orders: starting over, refunds, the menu's entries ordered, drinks and sides sold
import { CREW_LOAD, SPEAKERS } from '@/game/world/shopState'
import { facedBy } from '@/game/staff/nerve'
import { hearsCross } from '@/shops/grill/till/paying'
import { SAVE_KEY, RESUME_KEY, GAME_KEY, SAVING } from '@/app/saved'
import { DRINKS_KEY, TISSUES_KEY, TASTED_KEY, TILL_CASH, SIDE_SALE, CALM_ASK, RIDERS, SOUP, SUPPLIES, type DrinkId, DRINKS, ONIGIRI_TRAY } from '@/shops/grill/bar'
import { CARE } from '@/shops/grill/kitchen/counterStore'
import { RICE_BIN, riceNow } from '@/shops/grill/kitchen/riceStore'
import { SOUP_DAYS } from '@/shops/grill/kitchen/soupStore'
import { HEARTH } from '@/shops/grill/kitchen/hearthStore'
import { HEARTH_KEY } from '@/game/kitchen/hearthKept'
import { BED_SALT, saltCost } from '@/game/stock/bedSalt'
import { CANDIDATES } from '@/game/staff/hiring'
import { personName } from '@/data/people'
import { METER_KEY, VISITS_KEY, DAYS_KEY, BOSS_FATIGUE_KEY } from '@/app/keys'
import { CANDLE_KEY } from '@/game/world/stoneCandle'
import { JUG_KEY } from '@/game/service/waterJug'
import { CUPS_KEY } from '@/game/service/paperCups'
import { FRY_PAPER, papersFor } from '@/game/stock/consumables'
import { noteUses, USE_KEY } from '@/shops/grill/stock/inUse'
import { TREASURES_KEY } from '@/ui/kit/treasureStore'
import { WALL_KEY } from '@/ui/kit/wallFameStore'
import { GAS_TAP_KEY } from '@/shops/grill/kitchen/gasState'
import { ROOM_KEY } from '@/shops/grill/rooms/dorm/roomState'
import { RICE_KEY } from '@/game/kitchen/riceBin'
import { ORDERS_KEY } from '@/shops/grill/stock/onOrder'
import { MARKET_KEY } from '@/shops/grill/stock/marketNow'
import { specialByKey, SPECIAL_SAVE } from '@/shops/grill/stock/specialNow'
import { startingSupplies } from '@/game/stock/supplies'
import { useRef, useEffect, useCallback } from 'react'
import { BOSS_FX } from '@/shops/grill/staff/Boss'
import { tl, nameIn } from '@/data/i18n'
import { calmSideOf, lessOwed, treatSide, whyNoSide } from '@/game/guests/calmSide'
import { soupReady } from '@/game/kitchen/soup'
import { cardFee, platformCut } from '@/game/money/costs'
import { type Dish as DishInfo, DISHES } from '@/data/menu'
import { drawerTotal, floatOf, refundFor } from '@/game/money/till'
import { cashText } from '@/data/cash'
import { ALL_ITEMS } from '@/app/dishes'
import { type Entry, type Part, partEn, findItem } from '@/data/recipes'
import { needOf, canServe, costOf, entryCost, evenTill, partsOf, plus, takeNeed } from '@/game/money/economy'
import { gramsOf, mixCost, riceSaid, tidy } from '@/game/kitchen/riceKinds'
import { RICE_SIDE } from '@/data/sides'
import { unitCost } from '@/game/stock/drinkStock'
import type { OwnerTillPart } from './ownerTill'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { KitchenCore } from '@/app/core/kitchen'
import type { StockPart } from './stock'
import type { GuestsPart } from './guests'
import type { MenuPart } from './menu'
import { money } from '@/data/currency'

export function useOrders(chatCore: ChatCore, moneyCore: MoneyCore, kitchenCore: KitchenCore, guestsPart: GuestsPart, stockPart: StockPart, ownerTillPart: OwnerTillPart, menuPart: MenuPart) {
  const { lang, langRef, say, talk } = chatCore
  const { bills, book, owing, setEntryCount, setLedger } = moneyCore
  const { active, sayOrder, sellSide, sellSideRef, setOrdersBy, setStock, shiftStockRef, stockRef } = kitchenCore
  const { feedSeq, setFeed } = guestsPart
  const { setPaidTick } = stockPart
  const { saveRef } = ownerTillPart
  const { menuByRef } = menuPart
  /** the game started over: every save cleared, the page loaded fresh (the shop menu's 重新開始 after it asks; the closing-down sheet's
   * button, item 239; the sign's drawer's 重起爐灶 once it's said yes, item 1480: the player's own press each way, the only thing that clears
   * the drinks' save). The same function every time (only refs and keys in it): the drawer's memo isn't broken by it */
  const startOver = useCallback(() => {
    // (nothing more written over the fresh start as the page goes (device's writer), and the game kept between visits let go (item 1480))
    SAVING.off = true
    try {
      localStorage.removeItem(SAVE_KEY)
      localStorage.removeItem(GAME_KEY)
      localStorage.removeItem(DRINKS_KEY)
      localStorage.removeItem(METER_KEY)
      localStorage.removeItem(VISITS_KEY)
      localStorage.removeItem(DAYS_KEY)
      localStorage.removeItem(TISSUES_KEY)
      // (and the sake the owner's tasted at the stand (item 363))
      localStorage.removeItem(TASTED_KEY)
      // (and how tired the owner is (item 444))
      localStorage.removeItem(BOSS_FATIGUE_KEY)
      // (and the stone lantern's candle: how much of it's left and when it was lit (item 1388; item 1365 kept which night it was lit for))
      localStorage.removeItem(CANDLE_KEY)
      // (and the water dispenser's bottle: how much is left in it and in its tank (item 1777))
      localStorage.removeItem(JUG_KEY)
      // (and the paper cups' tube and bin by it (item 1792))
      localStorage.removeItem(CUPS_KEY)
      // (and what's opened of the things used up, and how much of them goes in a night (item 1973))
      localStorage.removeItem(USE_KEY)
      // (and the soup's gas cock, shut or not (item 2003))
      localStorage.removeItem(GAS_TAP_KEY)
      // (and the things of the room upstairs: the lamp, the puddings, the bath (item 2031))
      localStorage.removeItem(ROOM_KEY)
      // (and the treasures in the chest under the beckoning cats (item 1879))
      localStorage.removeItem(TREASURES_KEY)
      // (and what's come to hang by the way in: the opening day's photograph alone again (item 2034))
      localStorage.removeItem(WALL_KEY)
      // (and the rice: the sacks still sewn up by the bin (item 1952))
      localStorage.removeItem(RICE_KEY)
      // (and what was ordered and still on its way, how fast each good went (item 1977))
      localStorage.removeItem(ORDERS_KEY)
      // (and the hearth's bed: how worn it is, the day it was last made ready (item 2025))
      localStorage.removeItem(HEARTH_KEY)
      // (and the owner's rides to the market, the rare fish, his most spirit and his book of fish rubbings (item 2032))
      localStorage.removeItem(MARKET_KEY)
      localStorage.removeItem(SPECIAL_SAVE)
      // (and this tab's kept progress, from a lost 3D view: never brought back over the fresh start)
      sessionStorage.removeItem(RESUME_KEY)
    } catch {
      // storage blocked
    }
    saveRef.current = { ledger: { revenue: 0, food: 0, fuel: 0, wage: 0, bought: 0, offering: 0, promo: 0, till: 0, tillIn: 0, utility: 0, overtime: 0, night: 0, rent: 0, platform: 0, cardFee: 0, tossed: 0, refunds: 0, gift: 0, salt: 0, saltNight: 0 }, stock: startingSupplies(), hired: {}, notes: {}, owner: null, opened: {} }
    window.location.replace(window.location.pathname + '?v=' + Date.now())
  }, [saveRef])
  // (the owner taking money out of the register's drawer: it goes into the shop's cash)
  const sayRef = useRef(say)
  sayRef.current = say
  useEffect(() => {
    // (item 1972: the rice balls left in their case as the counter's put away, taken home by whoever does it (kitchen/counterStore): the rice and the nori they were made of off the stock now
    // (till then still in it: nobody had ordered them), their cost the shop's own use as its people's drinks are, and a notice says whose they are)
    CARE.onTake = (n, who) => {
      const one: Entry = { key: '', shop: DISHES[0].id, name: '', ja: '', price: 0, parts: Array.from({ length: n }, () => ({ id: 'Onigiri', dabs: [], name: '', ja: '' })) }
      const had = stockRef.current, left = takeNeed(had, needOf(one)), lang = langRef.current
      if (!left) return
      shiftStockRef.current(Object.fromEntries(Object.keys(left).map((k) => [k, (left[k] ?? 0) - (had[k] ?? 0)] as const).filter(([, q]) => q !== 0)))
      // (item 2021: of the rice they were shaped from)
      const cost = entryCost(one, {}, ONIGIRI_TRAY.mix)
      book('food', cost, 'leftover')
      book('selfUse', cost)
      book('selfNight', cost)
      const w = who ? Object.values(CANDIDATES).flat().find((x) => x.id === who) : undefined
      const name = who === null ? SPEAKERS.get('owner') ?? tl(lang, '老闆', '店主', 'The owner') : w ? personName(w, lang) : tl(lang, '廚房', '厨房', 'The kitchen')
      sayRef.current(tl(lang, `${name}把剩下的 ${n} 顆飯糰包回家（成本 ${money(cost)}，記為店內自用）`, `${name}が残ったおにぎり${n}個を包んで持ち帰った（原価 ${money(cost)}、店の自家消費）`,
        `${name} took home the ${n === 1 ? 'rice ball' : `${n} rice balls`} left over (cost ${money(cost)}, the shop's own use)`))
    }
    // (item 1952: what was left in the cooker from the night before, tipped out for the day's own pot (kitchen/riceStore's tipsPot): off the stock now, on the day's sheet with what was
    // thrown away, of an afternoon before the shop opened too (`tossedNight`); a line of the day's log says so, as of what's gone off and thrown out)
    // (item 2021: so much raw rice, of whichever it was)
    RICE_BIN.onTip = (left, mix) => {
      const n = tidy(Math.min(left, stockRef.current[RICE_SIDE.stock] ?? 0)), lang = langRef.current
      if (n <= 0) return
      const cost = gramsOf(n) * mixCost(mix), weighs = riceSaid(n)
      shiftStockRef.current({ [RICE_SIDE.stock]: -n })
      book('food', cost, 'tossed')
      book('tossed', cost)
      book('tossedNight', cost)
      talk('stock', tl(lang, `昨晚飯鍋裡剩的飯倒掉了（生米 ${weighs}），今天的重新煮（${money(cost)} 記成食材損耗）`, `昨夜の残りごはん（米 ${weighs}分）を処分、今日の分は炊き直す（${money(cost)}を食材の損失に）`,
        `Last night's leftover rice thrown out (${weighs} of rice); today's is cooked fresh (${money(cost)} as a food loss)`))
    }
    // (item 1989: and what was left of the soup, poured away as the kitchen's put away for the night (kitchen/soupStore's tipsSoup))
    SOUP_DAYS.onToss = (left) => {
      const n = Math.min(Math.ceil(left), stockRef.current.MisoSoup ?? 0), lang = langRef.current
      if (n <= 0) return
      const cost = costOf(ALL_ITEMS.get('MisoSoup') ?? { price: 0 }) * n
      shiftStockRef.current({ MisoSoup: -n })
      book('food', cost, 'tossed')
      book('tossed', cost)
      book('tossedNight', cost)
      talk('stock', tl(lang, `收店把鍋裡剩的 ${n} 碗味噌湯倒掉了（${money(cost)} 記成食材損耗）`, `店じまいで鍋に残った味噌汁${n}杯を捨てた（${money(cost)}を食材の損失に）`,
        `The ${n} bowl${n === 1 ? '' : 's'} of miso soup left in the pot poured away for the night (${money(cost)} as a food loss)`))
    }
    // (item 2025, the owner's 「還有鋪鹽床的用鹽及成本」: a bag of salt cut open and tipped into the hearth's bed as he makes it ready of an afternoon (kitchen/hearthStore): off the stock as it
    // goes in, its cost on the sheet of the day it's for (it was paid for as it was bought); and once he's done, a line of the day's log says how much went in, or that there was none)
    HEARTH.onSalt = (n) => {
      const cost = saltCost(n)
      shiftStockRef.current({ [BED_SALT]: -n })
      book('salt', cost)
      book('saltNight', cost)
    }
    HEARTH.onDone = ({ bags, kind }) => {
      if (kind !== 'full') return
      const lang = langRef.current, cost = money(saltCost(bags))
      talk('stock', bags ? tl(lang, `老闆把爐子整理好了，鹽床添了 ${bags} 袋新鹽（${cost}）`, `店主が炉を整えた。塩床に新しい塩を${bags}袋（${cost}）`, `The owner has the hearth ready: ${bags} new sack${bags === 1 ? '' : 's'} of salt in its bed (${cost})`)
        : tl(lang, '鋪鹽床的鹽用完了，老闆把舊鹽過篩再鋪（庫存的補充用品可以訂）', '塩床用の塩が切れ、古い塩をふるって敷き直した（在庫の消耗品で注文できる）', 'No salt left for the hearth\'s bed: the old was sifted and laid again (order some under the stock\'s supplies)'))
    }
    return () => { CARE.onTake = null; RICE_BIN.onTip = null; SOUP_DAYS.onToss = null; HEARTH.onSalt = null; HEARTH.onDone = null }
  }, [langRef, book, stockRef, shiftStockRef, talk])
  useEffect(() => {
    TILL_CASH.onTake = (amount) => {
      book('till', amount)
      // (and the boss, wherever he is, delighted (the owner's): a line, a hop, coins and hearts)
      BOSS_FX.joyAt = performance.now()
      sayRef.current(tl(langRef.current, `從收銀機取出 ${money(amount)}`, `レジから ${money(amount)} を取り出しました`, `Took ${money(amount)} from the till`))
    }
    // (a bill paid at the till, as the cash key's pressed (bar's payIn): settled; cash into the drawer, apart from the cash in hand till it's
    // taken out; a card's in hand at once)
    SIDE_SALE.sell = (id, guest) => sellSideRef.current(id, guest)
    // (item 1837: a customer's burnt and thrown away, another made (Roasting's makeAgain): what it takes out of stock once more, its cost the
    // shop's, on the day's sheet with what was thrown away; the customer pays for the one)
    SUPPLIES.again = (id, dabs) => {
      const one: Entry = { key: '', shop: DISHES[0].id, name: '', ja: '', price: 0, parts: [{ id, dabs: dabs as Part['dabs'], name: '', ja: '' }] }
      const had = stockRef.current, left = takeNeed(had, needOf(one))
      if (!left) return false
      shiftStockRef.current(Object.fromEntries(Object.keys(left).map((k) => [k, (left[k] ?? 0) - (had[k] ?? 0)] as const).filter(([, n]) => n !== 0)))
      const cost = entryCost(one, {}, riceNow())
      book('food', cost, 'burnt')
      book('tossed', cost)
      return true
    }
    // (a customer kept waiting given a dish on the house (item 348, game/calm); item 1582: one off tonight's menu from its stock, the cheapest
    // to make (game/calmSide): a portion of it out of stock, what it costs to make the shop's food, the log says which and what it's on the
    // menu for; it was a plate of edamame at a flat NT$30, not on the menu)
    // (item 2023, the owner's 「如果送小菜會真的有人料理有人端去送。」: made and carried out to them now (guestbar/calmRun), so off the fire (treatSide), and out of stock and
    // booked as the cook takes its food up (`takeSide`: the one promised, or with none of it left by then another), not at the press of the button; those promised
    // and not begun on yet (`owed`) counted out)
    const menuNow = () => Object.values(menuByRef.current).flat()
    const given = (stock: typeof stockRef.current) => (m: readonly Entry[], fit?: (e: Entry) => boolean) => calmSideOf(m, stock, riceNow(), fit)
    const soupHot = () => soupReady(SOUP.pot, SOUP.left)
    CALM_ASK.sideNow = (not = [], owed = []) => { const m = menuNow(); return treatSide(m, not, given(lessOwed(stockRef.current, m, owed)), soupHot()) }
    CALM_ASK.sideWhy = (not = []) => whyNoSide(menuNow(), given(stockRef.current), soupHot(), not)
    CALM_ASK.takeSide = (dish, not = [], only = false) => {
      const m = menuNow(), lang = langRef.current, of = given(stockRef.current)
      // (the soup promised is there to be ladled as it's asked for here)
      const s = treatSide(m.filter((e) => e.parts[0].id === dish), [], of, true) ?? (only ? null : treatSide(m, not, of, soupHot()))
      if (!s) return null
      shiftStockRef.current(s.take)
      book('food', s.cost, 'calmSide')
      sayRef.current(tl(lang, `招待等太久的客人一份${s.names.zh}（菜單價 ${money(s.price)}，成本 ${money(s.cost)}）`,
        `お待たせしたお客さんに${s.names.ja}を一皿サービス（メニュー価格 ${money(s.price)}、原価 ${money(s.cost)}）`,
        `${s.names.en} on the house for a customer kept waiting (menu ${money(s.price)}, cost ${money(s.cost)})`))
      return s
    }
    // (item 2023: before them: a line of their bill, at nothing (one with no bill to pay hasn't one))
    CALM_ASK.onSide = (guest, dish) => {
      const t = bills.current[DISHES[0].id]?.[guest]
      if (t && !t.settled) (t.side ??= []).push({ id: `treat:${dish}`, price: 0 })
    }
    // (item 1293: a child calmed with a drink taken from the fridge on the house: what the bottle cost the shop into its food, as the dish's;
    // not on their bill; the log says what they had (item 1582: and what it sells for, beside what it was bought for))
    CALM_ASK.onTreat = (_guest, id) => {
      const cost = unitCost(id), d = DRINKS.find((x) => x.id === id), lang = langRef.current
      book('food', cost, 'kidTreat')
      if (!d) return
      const zhUnit = d.shape === 'can' ? '罐' : d.shape === 'pack' ? '盒' : '瓶', jaUnit = d.shape === 'pack' ? 'パック' : '本'
      const zhName = zhUnit === '罐' ? d.zh.replace(/^罐裝/, '') : d.zh
      sayRef.current(tl(lang, `招待小朋友一${zhUnit}${zhName}（售價 ${money(d.price)}，成本 ${money(cost)}）`, `お子さんに${d.ja}を1${jaUnit}サービス（売価 ${money(d.price)}、原価 ${money(cost)}）`,
        `A ${d.en.toLowerCase()} on the house for a child (sells for ${money(d.price)}, cost ${money(cost)})`))
    }
    // (item 1213: the owner taking the night's money up at the till after closing (staff/Boss.tsx), a compartment at a time: each into the
    // shop's cash as it comes out of the drawer (change put back in from it, out of it); once he's done, the log says what he took and the
    // float he left)
    TILL_CASH.onSettle = (step, done) => {
      if (step) book('till', step)
      if (done === undefined) return
      // (item 1978: the float as it is in the money shown; the drawer's money and the books' even for the night, to the odd coin)
      setLedger(evenTill)
      const left = cashText(drawerTotal(floatOf())), n = Math.abs(done).toLocaleString()
      sayRef.current(done > 0
        ? tl(langRef.current, `老闆收店：從收銀機收起 ${money(n)}，留下找零 ${left}`, `店主が閉店後にレジを締めました：${money(n)} を回収、釣り銭 ${left} を残す`, `Closing up, the owner took ${money(n)} from the till, leaving ${left} in change`)
        : tl(langRef.current, `老闆收店：收銀機的找零補到 ${left}（從現金放進 ${money(n)}）`, `店主が閉店後にレジの釣り銭を ${left} に補充（現金から ${money(n)}）`, `Closing up, the owner topped the till's change up to ${left} (${money(n)} from the cash)`))
    }
    TILL_CASH.onPaid = (guest, amount, card, phone) => {
      for (const tabs of Object.values(bills.current)) { const t = tabs[guest]; if (t) { t.settled = true; if (phone) t.byPhone = true; owing.current.delete(t) } }
      // (a card's money in the bank at once, less what the card company keeps of it (game/costs, item 210))
      if (card) { setPaidTick((n) => n + 1); book('cardFee', cardFee(amount)) }
      else book('tillIn', amount)
    }
    return () => { TILL_CASH.onTake = null; TILL_CASH.onPaid = null; TILL_CASH.onSettle = null; CALM_ASK.sideNow = null; CALM_ASK.sideWhy = null; CALM_ASK.takeSide = null; CALM_ASK.onSide = null; CALM_ASK.onTreat = null; SIDE_SALE.sell = () => false; SUPPLIES.again = () => true }
  }, [langRef, sellSideRef, bills, owing, setPaidTick, book, setLedger, menuByRef, stockRef, shiftStockRef])
  /** a customer walked out: take back the price of what they didn't eat */
  const refund = (ids: string[], d: DishInfo, guest?: number, why?: string) => {
    // (what they paid for the menu's dishes, in proportion to what of it they didn't get)
    // (a side at its own price, the rest their share of what the dishes came to (item 203))
    const bill = guest !== undefined ? bills.current[d.id]?.[guest] : undefined
    const back = bill ? refundFor(bill, ids) : null
    const total = back ? back.back
      : ids.reduce((n, id) => n + ((ALL_ITEMS.get(id) ?? d.bases.find((b) => b.id === id))?.price ?? 0), 0)
    // (and off what they pay at the till: it rang up the whole bill all the same, into the drawer (item 195))
    if (bill && back) Object.assign(bill, back.tab)
    // (item 1914: asked of whoever's at the counter, to their face: on them by their EQ, the customer the less cross with one who takes it well)
    if (total) { book('revenue', -total, `refund-${why ?? 'other'}`); book('refunds', total); facedBy(guest, hearsCross(), CREW_LOAD.value, performance.now()) }
    // (item 1403: a delivery's nobody took off: the platform keeps nothing of what it gave back)
    if (total && bill && bill.atTill === false) book('platform', -platformCut(total))
  }
  /**
   * A customer orders a dish off the menu: its parts come out of stock, it's paid at the menu's price, its cost is
   * the food and the seasonings, and its food is put out to be cooked. False if it can't be had now.
   */
  /** `reuse`: how many of each of its parts the kitchen makes from portions already put out and eaten (no new ones put out for those) */
  /** `atTill`: they pay at the till, as they leave (sat in) or fetch it (a takeaway, item 1403); not a delivery's: the platform pays the shop */
  /** `warm`: so many of its parts' ids served from what's kept warm, cooked and paid for already: none taken from stock nor costed again
   * (item 203) */
  const orderEntry = (e: Entry, guest: number, reuse: Record<string, number> = {}, atTill = true, warm: Record<string, number> = {}): boolean => {
    const d = DISHES.find((x) => x.id === e.shop)!
    const need = needOf(e, warm)
    if (!canServe(e, stockRef.current, warm)) return false
    // (a full fire doesn't turn the order away (item 203: with its eight places taken, every skewer ordered was refused, and the customer
    // went out with "nothing to be had"): the kitchen takes it all the same, and it waits its turn in the fridge, then on the board, till a
    // place round the fire comes free (game/fireSlots); the test grill, the shop closed, still holds to the fire's room)
    // (item 1362: what's cut, cut from a whole one as it's wanted: a sweet potato sliced for the tempura)
    const take = (st: Record<string, number>) => takeNeed(st, need) ?? Object.fromEntries([...Object.entries(st), ...Object.entries(need).map(([k, q]) => [k, plus(k, st[k] ?? 0, -q)])])
    stockRef.current = take(stockRef.current)
    setStock(take)
    // (item 1973: what of it's used up (the oil, a potato's foil) in the night's book; and the paper laid under what's fried)
    noteUses(Object.fromEntries(Object.entries(need).map(([k, q]) => [k, -q])))
    const papers = papersFor(e.parts.map((pt) => pt.id))
    if (papers) SUPPLIES.use(FRY_PAPER, papers)
    book('revenue', e.price, 'dish')
    book('food', entryCost(e, warm, riceNow()), 'dish')
    // (a delivery's order, placed through the platform its rider rides for: what it keeps of it (game/costs, item 210))
    if (!atTill && RIDERS.has(guest)) book('platform', platformCut(e.price))
    setOrdersBy((b) => {
      const cur = { ...b.open[d.id] }
      for (const [k, q] of Object.entries(partsOf(e))) cur[k] = (cur[k] ?? 0) + Math.max(0, q - (reuse[k] ?? 0))
      return { ...b, open: { ...b.open, [d.id]: cur } }
    })
    const tabs = (bills.current[d.id] ??= {})
    let bill = tabs[guest]
    if (!bill) { bill = tabs[guest] = { paid: 0, parts: 0, atTill }; if (atTill) owing.current.add(bill) }
    bill.paid += e.price
    bill.parts += e.parts.length
    setEntryCount((c) => ({ ...c, [e.key]: (c[e.key] ?? 0) + 1 }))
    const key = ++feedSeq.current
    setFeed((fd) => [...fd.slice(-2), { key, id: e.key, guest }])
    // (in English, its name made the menu's way, from its parts: the entry carries only the Chinese and the Japanese)
    const en = e.parts.map((pt) => partEn(findItem(d, pt.id)?.en, pt.dabs, d.roast ? 'grill' : 'plain', pt.id) ?? pt.name).join(' & ')
    sayOrder(guest, e.key, nameIn(lang, { ...e, en }))
    window.setTimeout(() => setFeed((fd) => fd.filter((x) => x.key !== key)), 3200)
    return true
  }
  /** a customer helped themselves to a drink from the fridge: paid for at its price, its cost what the bottle cost (its case's share, item 203) */
  const sellDrink = (guest: number, id: DrinkId) => {
    const d = DRINKS.find((x) => x.id === id)
    if (!d) return
    book('revenue', d.price, 'drink')
    book('food', unitCost(id), 'drink')
    // (dev: how many drinks have been sold, for tests/e2e)
    if (import.meta.env.DEV) { const w = window as unknown as { __drinksSold?: number }; w.__drinksSold = (w.__drinksSold ?? 0) + 1 }
    // (and on their bill, paid with their dishes at the till)
    const tabs = (bills.current[DISHES[active].id] ??= {})
    let t = tabs[guest]
    if (!t) { t = tabs[guest] = { paid: 0, parts: 0, atTill: true }; owing.current.add(t) }
    t.drink = (t.drink ?? 0) + d.price
    talk('order', lang === 'en' ? `took a ${((d as { en?: string }).en ?? d.zh).toLowerCase()} from the fridge` : lang === 'ja' ? `冷蔵庫から${d.ja}を取った` : `從冰箱拿了 ${d.zh}`, guest)
  }
  const sellDrinkRef = useRef(sellDrink)
  sellDrinkRef.current = sellDrink
  sellSideRef.current = sellSide
  const onDrink = useCallback((guest: number, id: DrinkId) => sellDrinkRef.current(guest, id), [])
  const orderEntryRef = useRef(orderEntry)
  orderEntryRef.current = orderEntry
  const onOrderEntry = useCallback((key: string, guest: number, reuse?: Record<string, number>, atTill?: boolean, warm?: Record<string, number>) => {
    // (item 2032: or the day's special, not one of the menu's own)
    const e = Object.values(menuByRef.current).flat().find((x) => x.key === key) ?? specialByKey(key, DISHES[0].id)
    return !!e && orderEntryRef.current(e, guest, reuse, atTill, warm)
  }, [menuByRef])
  // (in development, a dish on the menu ordered for a customer by its key, as Roasting's customers order: its parts out of stock, billed)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __orderEntry: onOrderEntry })
  return { onDrink, onOrderEntry, refund, startOver }
}
export type OrdersPart = ReturnType<typeof useOrders>
