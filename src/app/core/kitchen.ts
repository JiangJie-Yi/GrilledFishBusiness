// (item 1140: out of App.tsx) the dish, the orders, the stock and selling a portion
import { useEffect, useState, useMemo, useRef } from 'react'
import { DISHES, type Dish as DishInfo } from '@/data/menu'
import { startingSupplies, isSupply } from '@/game/stock/supplies'
import { SAVED } from '@/app/saved'
import { type Lot, lotsFrom, stalest } from '@/game/stock/lots'
import { keepsDry, canServe, bowlCost, bowlPrice, partCost, plus, retire, RETIRED, takeNeed, usedBy, CUTS } from '@/game/money/economy'
import { riceIn } from '@/game/kitchen/riceKinds'
import { riceNow } from '@/shops/grill/kitchen/riceStore'
import { treatIn } from '@/game/guests/purse'
import { type OrderSaid, orderSaid, withOrder } from '@/game/kitchen/orderTally'
import { emptyTable, openedFresh, type OrderTables } from '@/game/kitchen/dayOrders'
import { tallyNames } from '@/data/lines'
import { guestLabel } from '@/data/guests'
import { servings, ALL_ITEMS, FIRE_CAPACITY } from '@/app/dishes'
import { SHOP_STOCK } from '@/shops/grill/bar'
import { noteUses } from '@/shops/grill/stock/inUse'
import { UI, nameIn } from '@/data/i18n'
import { ingredientName } from '@/data/storage'
import { BOARD } from '@/shops/grill/bar'
import { BOARD_SLOTS } from '@/game/kitchen/fireSlots'
import { RICE_SIDE, riceName } from '@/data/sides'
import type { ShopCore } from './shop'
import type { ChatCore } from './chat'
import type { MoneyCore } from './money'

/** the dishes' ids, for the order tables */
const DISH_IDS = DISHES.map((d) => d.id)
export function useKitchenCore(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore) {
  const { lang, ordered, say, talk } = chatCore
  const { bills, book, entriesOf, owing } = moneyCore
  const { ai } = shopCore
  const [active, setActive] = useState(0)
  // portions ordered per item (and per base: soup, bowl, set meal), per dish. Nothing to start with
  // two tables: what the player has out to try (shop closed) and what the shop has out for its customers (open);
  // switching keeps each as it was, but for the customers': emptied as the shop opens (openFresh, item 1187: game/kitchen/dayOrders)
  const [ordersBy, setOrdersBy] = useState<OrderTables>(() => ({ closed: emptyTable(DISH_IDS), open: emptyTable(DISH_IDS) }))
  /** (item 1187) the customers' table emptied as the shop opens: the last day's counts were all still on it, and the grill made them all
   * again at the opening (the owner's 「才一開店烤爐上就一堆東西」) */
  const openFresh = () => setOrdersBy((b) => openedFresh(b, DISH_IDS))
  const space: 'closed' | 'open' = ai ? 'open' : 'closed'
  const orders = ordersBy[space]
  const setOrders = (fn: (all: Record<string, Record<string, number>>) => Record<string, Record<string, number>>) =>
    setOrdersBy((b) => ({ ...b, [space]: fn(b[space]) }))
  // ingredients in stock, by portion; nothing until it's bought (but the seasonings and the charcoal: a new shop has some of those, game/supplies)
  // (item 1362: an older game's frozen fries and pack of tempura's makings sent back: app/core/money returns what they cost)
  const [stock, setStock] = useState<Record<string, number>>(() => ({ ...startingSupplies(), ...retire(SAVED?.stock ?? {}).stock }))
  // (item 1516: what the owner counts over his order book, as it is)
  useEffect(() => { SHOP_STOCK.count = stock }, [stock])
  // each food in stock as the lots it was bought in (game/lots; the owner's: buying fresh stock used to lift the nearly spoiled with it): a
  // purchase is a lot of its own at 100, each goes off on its own, what's used comes out of the stalest first. An old save's one mixed
  // freshness becomes a single lot.
  const [lots, setLots] = useState<Record<string, Lot[]>>(() => (SAVED?.lots && Object.fromEntries(Object.entries(SAVED.lots).filter(([k]) => !(k in RETIRED))))
    ?? Object.fromEntries(Object.entries(retire(SAVED?.stock ?? {}).stock).filter(([k]) => !isSupply(k) && !keepsDry(k)).map(([k, n]) => [k, lotsFrom(n, SAVED?.fresh?.[k] ?? 100)])))
  // (what's shown for each food: its stalest lot, the one to use up first)
  const fresh = useMemo(() => Object.fromEntries(Object.entries(lots).map(([k, l]) => [k, stalest(l)])), [lots])
  const recentOrders = useRef<OrderSaid[]>([])
  const sayOrder = (guest: number, dish: string, name: string) => {
    const o = orderSaid(recentOrders.current, guest, dish, performance.now())
    const shown = o.n > 1 ? tallyNames(Array(o.n).fill(name), lang === 'en' ? ' ×' : '×')[0] : name
    const line = talk('order', ordered(shown), guest, o.again ? o.line : undefined)
    recentOrders.current = withOrder(recentOrders.current, { ...o, line: line ?? -1 })
    // (in development, the last few hundred orders said: whose (and how they're called), which dish, how many, merged or not, its line
    // (tests/e2e/_56orders.mjs))
    if (import.meta.env.DEV) {
      const w = window as unknown as { __orders?: { guest: number; who: string; dish: string; n: number; again: boolean; at: number; line: number }[] }
      ;(w.__orders ??= []).push({ guest, who: guestLabel(guest, lang), dish, n: o.n, again: o.again, at: Math.round(o.at), line: line ?? -1 })
      if (w.__orders.length > 600) w.__orders.splice(0, 200)
    }
  }
  const dish = DISHES[active]
  const stockRef = useRef(stock)
  /** a change to the stock, at once (stockRef, for what reads it before the next draw) and in state */
  const shiftStock = (delta: Record<string, number>) => {
    noteUses(delta)
    stockRef.current = { ...stockRef.current }
    for (const [k, q] of Object.entries(delta)) stockRef.current[k] = plus(k, stockRef.current[k] ?? 0, q)
    setStock((st) => {
      const next = { ...st }
      for (const [k, q] of Object.entries(delta)) next[k] = plus(k, next[k] ?? 0, q)
      return next
    })
  }
  const shiftStockRef = useRef(shiftStock)
  /** whether a customer could order anything at the grill now (only what's on the menu, and in stock; item 2024: with nothing left but a lobster it's sold out all the same: few come for one) */
  function sellable(d: DishInfo) {
    return entriesOf(d.id).some((e) => !treatIn(e.parts) && canServe(e, stock))
  }
  const MAX_PORTIONS = 99
  // the fire only holds so many skewers; past that, take something off before ordering more
  // (item 804: kept, not drawn: only an order asks them, as it's placed; as state each change drew the page again, a third of its drawing with
  // the shop open)
  const offFire = useRef(0)
  // potatoes and sweet potatoes still around (in the ash or the basket, not yet eaten)
  const loose = useRef(0)
  // skewers count toward the fire's limit; potatoes in the ash and mochi on the net have their own
  const isSkewer = (id: string) => !!dish.roast && id in dish.roast.times && !dish.roast.loose.includes(id)
  const onTheFire = () => {
    if (!dish.roast) return 0
    const served = servings(dish, orders[dish.id])
    const total = Object.entries(served).reduce((n, [id, q]) => n + (isSkewer(id) ? q : 0), 0)
    return total - offFire.current
  }
  /** `reuse`: the portion's one already put out and eaten, made again (the open shop's kitchen reuses them): paid for and taken from stock
   * as ever, the order's count left as it is */
  const changeQty = (id: string, delta: number, reuse = false): boolean => {
    const isBase = dish.bases.some((b) => b.id === id)
    // what it sells for and what its ingredients cost (a set is priced as a whole)
    const priced = isBase ? dish.bases.find((b) => b.id === id)! : dish.items.find((i) => i.id === id)
    // (only paying customers bring money in; tasting with the shop closed only costs the ingredients)
    const sell = (n: number) => {
      if (!priced || !n) return
      if (ai) book('revenue', priced.price * n, 'item')
      // (item 2021: its rice by what's in the pot)
      book('food', partCost(dish, { id, dabs: [], name: '', ja: '' }, riceNow()) * n, ai ? 'item' : 'tasting')
    }
    // what it uses up from stock: a set takes its parts, anything else one portion of itself (item 1362: or what it's made of, the fries
    // their potato, the tempura its prawn and sweet potato; item 2021: what has rice in it, the weight of it)
    const uses = (x: string): [string, number][] => Object.entries(usedBy(dish, x))
    const take = (x: string, n: number) => {
      const need = uses(x), want = Object.fromEntries(need.map(([k, q]) => [k, q * n]))
      if (n > 0 && !takeNeed(stock, want)) {
        // (what's short named as it's kept: a cut thing as the whole one it's cut from; item 1665: the ingredient, 鮮蝦 not 蝦串)
        const short = need.find(([k, q]) => !takeNeed(stock, { [k]: q * n })) ?? need[0]
        const id = CUTS[short[0]]?.from ?? short[0]
        const it = ALL_ITEMS.get(id) ?? dish.bases.find((bb) => bb.id === id)
        if (!ai) say(UI[lang].outOfStock(it ? ingredientName(it, lang) : id))
        return false
      }
      setStock((st) => {
        // (a cut thing cut from a whole one as it's wanted; one put back (n < 0) goes back as it was taken)
        if (n > 0) { const next = takeNeed(st, want); if (next) return next }
        const next = { ...st }
        for (const [k, q] of need) next[k] = plus(k, next[k] ?? 0, -q * n)
        return next
      })
      return true
    }
    // a set brings its own skewers, so check the fire's room for those too
    const adds = isBase ? dish.bases.find((b) => b.id === id)!.includes ?? {} : { [id]: 1 }
    const addsSkewers = Object.entries(adds).reduce((n, [k, q]) => n + (isSkewer(k) ? q : 0), 0)
    if (delta > 0 && addsSkewers && onTheFire() + addsSkewers > FIRE_CAPACITY) {
      say(UI[lang].fireFull(FIRE_CAPACITY))
      return false
    }
    // (the cook table's board holds so many raw pieces at once (item 115): researching, no more out of the freezer once it's full)
    const addsBoard = Object.entries(adds).reduce((n, [k, q]) => n + (dish.roast?.rawDish?.items.includes(k) ? 0 : q), 0)
    if (!ai && delta > 0 && !reuse && addsBoard && BOARD.n + addsBoard > BOARD_SLOTS) {
      say(UI[lang].boardFull(BOARD_SLOTS))
      return false
    }
    // the bamboo basket only holds so many potatoes and sweet potatoes
    const basket = dish.roast?.basket
    const addsLoose = Object.entries(adds).reduce((n, [k, q]) => n + (dish.roast?.basketItems?.includes(k) ? q : 0), 0)
    if (delta > 0 && basket && addsLoose && loose.current + addsLoose > basket.capacity) {
      say(UI[lang].basketFull(basket.capacity))
      return false
    }
    // some things only fit so many at once (on the table, tried by hand; the shop open, a customer's miso soup on the side is ladled from its
    // pot, as many as are ordered: held to two, every one after the second all night was refused, and "Miso soup: two at most" put up)
    const item = dish.items.find((i) => i.id === id)
    const max = ai ? Infinity : item?.max ?? MAX_PORTIONS
    if (delta > 0 && !reuse && (orders[dish.id][id] ?? 0) >= max) {
      say(UI[lang].itemFull(item ? nameIn(lang, item) : id, max))
      return false
    }
    if (delta < 0 && !(orders[dish.id][id] ?? 0)) return false
    if (!take(id, delta)) return false
    sell(delta)
    if (reuse) return true
    setOrders((all) => {
      const qty = Math.min(max, Math.max(0, (all[dish.id][id] ?? 0) + delta))
      return { ...all, [dish.id]: { ...all[dish.id], [id]: qty } }
    })
    return true
  }
  /** a bowl of rice ordered with their dishes (item 205, the owner's: 「我看客人都沒叫白飯跟味噌湯」): a portion of the rice cooked for the
   * rice balls off the stock, its price on their bill (paid at the till as the soup's is), its cost the rice's; said with their order.
   * (Item 2021: the rice by its weight; a dearer one's bowl costs more, and is asked more for (economy's bowlPrice).) False: no rice to be had */
  const sellSide = (id: string, guest: number) => {
    const one = riceIn(RICE_SIDE.id), rice = riceNow(), price = bowlPrice(rice)
    if (id !== RICE_SIDE.id || !ai || (stockRef.current[RICE_SIDE.stock] ?? 0) < one) return false
    shiftStock({ [RICE_SIDE.stock]: -one })
    book('revenue', price, 'rice')
    book('food', bowlCost(rice), 'rice')
    const tabs = (bills.current[dish.id] ??= {})
    let t = tabs[guest]
    if (!t) { t = tabs[guest] = { paid: 0, parts: 0, atTill: true }; owing.current.add(t) }
    ;(t.side ??= []).push({ id: RICE_SIDE.id, price })
    sayOrder(guest, RICE_SIDE.id, riceName(lang))
    return true
  }
  const sellSideRef = useRef(sellSide)
  return { active, changeQty, dish, fresh, loose, lots, offFire, openFresh, orders, ordersBy, sayOrder, sellSide, sellSideRef, sellable, setActive, setLots, setOrders, setOrdersBy, setStock, shiftStock, shiftStockRef, space, stock, stockRef }
}
export type KitchenCore = ReturnType<typeof useKitchenCore>
