// (item 1977, the owner's 「目前採買是東西一買，食材會瞬間跳出」) What's been ordered and is on its way, live (game/stock/deliveries has the rules): put down by whoever buys (the
// player's buttons, the manager, the auto-run, the stock keeper's cases of drinks), brought by a van, and into the stock a box at a time as the driver carries them in
// (guestbar/delivery), or by the clock when nobody's there to see it. Kept with the game at its save points, with how fast each good's been going (usePace), which the
// ordering goes by.
import { useSyncExternalStore } from 'react'
import { DISHES } from '@/data/menu'
import { ingredientName } from '@/data/storage'
import { deliverySays } from '@/data/deliveryText'
import type { Lang } from '@/data/i18n'
import { costOf, goodsOf, stockBudget } from '@/game/money/economy'
import {
  carryIn, drinkGoods, drinkIn, goodsOfOrder, nextOf, noOrders, ordersText, overdue, place, readOrders, skippedTo, stageOf, vanOf, withComing, type Goods, type Order, type Orders, type Stage,
  type Van,
} from '@/game/stock/deliveries'
import { handOver, ringing, rungIn, TAKE_MOST, throughAt } from '@/game/stock/stockTake'
import { CASE_SIZE, caseCost, unitCost } from '@/game/stock/drinkStock'
import { GARNISH_GOODS, SEASON_GOODS, supplyName } from '@/game/stock/supplies'
import { supplyRow } from '@/game/stock/supplyTable'
import { paceAfter, wantedFrom, type Pace } from '@/game/stock/usePace'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { hhmm } from '@/game/world/clock'
import { SHOP } from '@/game/world/shopState'
import { replaces } from '@/scene/kit/hot'
import { minutesNow, onClock } from '@/ui/kit/clockStore'
import { keptText } from '@/ui/kit/saveStore'
import { spendSound } from '@/ui/kit/uiSound'
import { DRINK_BACK, DRINKS } from '@/shops/grill/bar'

/** where they're kept (a key of its own: a game from before it has nothing on its way) */
export const ORDERS_KEY = 'jgs-deliveries-1'
export const ON_ORDER = keep(import.meta.hot, 'ON_ORDER', {
  orders: noOrders(), pace: {} as Pace, read: false, subs: new Set<() => void>(),
  /** a box's goods into the shop's stock (the app's: app/domains/supply); an order all in, for the log */
  stockIn: (goods: Goods) => { void goods }, came: (van: Van, goods: Goods) => { void van; void goods },
  /** what's ordered paid for, in the books (the app's too): `cost` in all, `fuel` of it charcoal */
  pay: (cost: number, fuel: number) => { void cost; void fuel },
  /** the last order in, for whoever's in to say a word about (`n` counts them) */
  last: { n: 0, van: 'food' as Van, goods: {} as Goods },
  /** the last frame the van's place was drawn (ms): while it is, it's the driver who carries the boxes in; whose van's stood at the door there (an order's id; null: none's) */
  seenAt: -Infinity, atDoor: null as number | null,
  /** what's been thrown out since the stock was last looked over: gone, but not used (app/domains/supply) */
  tossed: {} as Record<string, number>,
})
if (!ON_ORDER.read && typeof localStorage !== 'undefined') {
  ON_ORDER.read = true
  try {
    const text = keptText(ORDERS_KEY), pace = (JSON.parse(text ?? 'null') as { pace?: Record<string, unknown> } | null)?.pace
    ON_ORDER.orders = readOrders(text)
    ON_ORDER.pace = Object.fromEntries(Object.entries(pace ?? {}).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] >= 0))
  } catch { /* (storage blocked, or a text that isn't one: nothing on its way) */ }
}
keepsInSave(ORDERS_KEY, () => JSON.stringify({ ...(JSON.parse(ordersText(ON_ORDER.orders)) as object), pace: Object.fromEntries(Object.entries(ON_ORDER.pace).map(([k, n]) => [k, +n.toFixed(4)])) }))

const tell = () => ON_ORDER.subs.forEach((f) => f())
const subscribe = (f: () => void) => { ON_ORDER.subs.add(f); return () => { ON_ORDER.subs.delete(f) } }
/** the orders as they are, drawn again as they change */
export const useOrders = () => useSyncExternalStore(subscribe, () => ON_ORDER.orders)
/** a van stood at the door, or gone from it (guestbar/delivery's) */
export function vanAt(id: number | null) {
  if (ON_ORDER.atDoor === id) return
  ON_ORDER.atDoor = id
  tell()
}
/** where an order's got to as it's to be seen there: `soon`, its time come and its van not at the door yet (turning in, or another's there still) */
export type Seen = Stage | 'soon'
export function useStages() {
  const at = useSyncExternalStore(subscribe, () => ON_ORDER.atDoor)
  return (o: Order, now: number): Seen => {
    const s = stageOf(o, now)
    if (performance.now() - ON_ORDER.seenAt > SEEN_MS) return s
    return o.id === at || o.boxes.some((b) => b.in) ? 'door' : s === 'door' ? 'soon' : s
  }
}
/** a stock with what's coming in it: what more to order goes by it, and what there's room for */
export const withOrders = (stock: Goods) => (ON_ORDER.orders.list.length || ON_ORDER.orders.asked ? withComing(stock, ON_ORDER.orders) : (stock as Record<string, number>))
/** whether any food's on its way, or about to be ordered (the shop waits for it rather than shutting for want of it) */
export const foodComing = () => ON_ORDER.orders.list.some((o) => o.van === 'food') || Object.keys(ON_ORDER.orders.asked?.goods ?? {}).some((id) => vanOf(id) === 'food')
/** the soonest any food is at the door (absolute minutes; null: none's coming) */
export const foodDue = () => ON_ORDER.orders.list.find((o) => o.van === 'food')?.due ?? null

const PRICED = new Map([...DISHES.flatMap((d) => goodsOf(d)), ...SEASON_GOODS, ...GARNISH_GOODS].map((g) => [g.id, costOf(g)]))
/** what one of a good's worth, for what each van's load came to */
function worthOf(id: string) {
  const d = drinkIn(id), r = d ? null : supplyRow(id)
  return d ? unitCost(d) : r ? r.cost / r.n : PRICED.get(id) ?? 1
}
/**
 * Ordered, and paid for (by whoever calls this, in the books): `buy` put down with its suppliers. `closing`: the shop's shutting up, so it's for tomorrow. The shop's
 * first order of all comes at once, its van just round the corner. What was put down (an order it was added to counts)
 */
export function orderIn(buy: Goods, paid: number, closing = false): Order[] {
  const now = minutesNow()
  const r = place(ON_ORDER.orders, buy, paid, now, { open: SHOP.open, first: ON_ORDER.orders.next === 1, wanted: wantedFrom(now, closing), worth: worthOf })
  ON_ORDER.orders = r.orders
  if (r.placed.length) tell()
  return r.placed
}

// ---- handed over, and rung in (its second stage, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」)
/** who's there to see to an order, each frame they are: the manager sat at the counter with nothing to do (roasting/stockRound), the owner awake with his hands free (staff/Boss); and the last
 * frame either was seen at one (while they are, it goes through as they hang up, not by the clock) */
export const TAKING = keep(import.meta.hot, 'TAKING', { manager: '', managerAt: -Infinity, owner: -Infinity, seen: -Infinity })
/** a frame ago, or a few: whoever last said so still is */
const lately = (at: number) => performance.now() - at < 800
/** the manager, if he'd be the one to see to it now; the owner, if he would; else nobody: it's put through at once */
const taker = () => (!SHOP.open && lately(TAKING.managerAt) ? 'manager' as const : lately(TAKING.owner) ? 'owner' as const : null)
/**
 * What the player buys (and the auto-run, by day), `cost` in all, `fuel` of it charcoal: handed over to the manager to look over and ring in, with none in to the owner's phone, and paid for as
 * it's rung in; nobody free to, or the shop's first order of all: ordered and paid for there and then. The orders it was put on, or that it's been handed over
 */
export function askFor(buy: Goods, cost: number, fuel = 0): Order[] | 'asked' {
  const was = ON_ORDER.orders.asked, by = was?.by ?? (ON_ORDER.orders.next === 1 ? null : taker())
  if (!by) {
    ON_ORDER.pay(cost, fuel)
    return orderIn(buy, cost, SHOP.closing)
  }
  ON_ORDER.orders = handOver(ON_ORDER.orders, buy, cost, fuel, by, minutesNow())
  tell()
  return 'asked'
}
/** whoever's at it is on the phone */
export function ringUp() {
  const r = ringing(ON_ORDER.orders, minutesNow())
  if (r === ON_ORDER.orders) return
  ON_ORDER.orders = r
  tell()
}
/** and has hung up: ordered, paid for, its vans on their way */
export function hangUp(at = minutesNow()): Order[] {
  const r = rungIn(ON_ORDER.orders, at, { open: SHOP.open, wanted: wantedFrom(at, SHOP.closing), worth: worthOf })
  if (r.orders === ON_ORDER.orders) return []
  ON_ORDER.orders = r.orders
  ON_ORDER.pay(r.cost, r.fuel)
  spendSound()
  tell()
  return r.placed
}
/** what may be spent on stock with `savings` (game/money/economy's stockBudget), what's been handed over and is still to be paid for held back; as it's drawn, and there and then */
const owed = () => ON_ORDER.orders.asked?.cost ?? 0
export const useBudget = (savings: number) => Math.max(0, stockBudget(savings) - useSyncExternalStore(subscribe, owed))
export const budgetNow = (savings: number) => Math.max(0, stockBudget(savings) - owed())
/** `n` cases of a drink ordered for the back (paid for by whoever calls this) */
export const orderDrink = (id: string, n = 1, closing = false) => orderIn({ [drinkGoods(id)]: n * (CASE_SIZE[id] ?? 24) }, n * caseCost(id), closing)
/** the drinks on their way as the back counts them (the stock keeper's and the panel's) */
export const drinksComing = (orders: Orders = ON_ORDER.orders) => {
  const all: Record<string, number> = {}
  for (const goods of [orders.asked?.goods ?? {}, ...orders.list.filter((o) => o.van === 'drinks').map((o) => goodsOfOrder(o, true))])
    for (const [id, n] of Object.entries(goods)) { const d = drinkIn(id); if (d) all[d] = (all[d] ?? 0) + n }
  return all
}

/** goods come in: the drinks into the back's crates, everything else the app's stock */
function into(goods: Goods) {
  const rest: Record<string, number> = {}, back = { ...DRINK_BACK.back }
  let drinks = false
  for (const [id, n] of Object.entries(goods)) { const d = drinkIn(id); if (d) { back[d] = (back[d] ?? 0) + n; drinks = true } else rest[id] = n }
  if (drinks) { DRINK_BACK.back = back; DRINK_BACK.ver++ }
  if (Object.keys(rest).length) ON_ORDER.stockIn(rest)
}
/** box `k` of an order set down in the stock room (the driver's, or whoever's helping) */
export function boxIn(id: number, k: number) {
  const o = ON_ORDER.orders.list.find((x) => x.id === id), r = carryIn(ON_ORDER.orders, id, k)
  if (r.orders === ON_ORDER.orders) return
  ON_ORDER.orders = r.orders
  into(r.goods)
  if (o && !r.orders.list.some((x) => x.id === id)) allOf(o)
  tell()
}
/** an order all in: put down in the log, and for whoever's in to say so */
function allOf(o: Order) {
  const goods = goodsOfOrder(o)
  ON_ORDER.last = { n: ON_ORDER.last.n + 1, van: o.van, goods }
  ON_ORDER.came(o.van, goods)
}
function settled(r: { orders: Orders; goods: Record<string, number>; vans: Van[] }) {
  if (r.orders === ON_ORDER.orders) return
  const gone = ON_ORDER.orders.list.filter((o) => !r.orders.list.some((x) => x.id === o.id))
  ON_ORDER.orders = r.orders
  into(r.goods)
  for (const o of gone) allOf(o)
  tell()
}
/** a van that's been and gone with nobody there to see it, or stood far too long: its boxes in; what was handed over and nobody's seen at, or that's taken as long as it may: put through (once a
 * second, the app's) */
export function lookOver() {
  const a = ON_ORDER.orders.asked, now = minutesNow()
  if (a && now >= (performance.now() - TAKING.seen < SEEN_MS ? a.at + TAKE_MOST : throughAt(a))) hangUp()
  settled(overdue(ON_ORDER.orders, now, performance.now() - ON_ORDER.seenAt < SEEN_MS))
}
/** the van's place not drawn for so long: nobody's seeing to its boxes */
const SEEN_MS = 4000
/** everything ordered brought in at once (dev and the tests) */
export const allIn = () => settled(skippedTo(ON_ORDER.orders, Infinity))

/** (the clock set on by more than this between two of its ticks: time skipped over, every van due in it been) */
const SKIP = 20
let was = minutesNow()
const off = onClock(() => {
  const now = minutesNow(), by = now - was
  was = now
  if (by <= SKIP) return
  // (what was handed over rung in as it would have been, and its vans been too if there was time for them)
  if (ON_ORDER.orders.asked) hangUp(Math.min(now, throughAt(ON_ORDER.orders.asked)))
  settled(skippedTo(ON_ORDER.orders, now))
})
replaces(import.meta.hot, off)

/** so many more hours of the shop's gone by with `used` of each gone: how fast they go (the menu's, by what's been in stock to go) */
export const goneBy = (used: Readonly<Record<string, number>>, hours: number) => { ON_ORDER.pace = paceAfter(ON_ORDER.pace, used, hours) }

// ---- what it's called
/** a good's name, as the stock's cards have it */
export function goodsName(id: string, lang: Lang) {
  const d = drinkIn(id)
  if (d) { const x = DRINKS.find((q) => q.id === d); return x ? (lang === 'ja' ? x.ja : lang === 'en' ? x.en : x.zh) : d }
  const it = NAMED.get(id)
  return supplyName(id, lang) ?? (it ? ingredientName(it, lang) : id)
}
const NAMED = new Map(DISHES.flatMap((d) => [...d.bases, ...d.items]).map((it) => [it.id, it]))
/** what's in a load, its biggest first: the first `most` of them by name (and how many), and how many kinds more */
export function goodsSaid(goods: Goods, lang: Lang, most = 3) {
  const all = Object.entries(goods).sort((a, b) => b[1] - a[1])
  const said = all.slice(0, most).map(([id, n]) => { const d = drinkIn(id); return `${goodsName(id, lang)} ${d ? `${Math.round(n / (CASE_SIZE[d] ?? 24))}${lang === 'en' ? ' cs' : lang === 'ja' ? 'ケース' : ' 箱'}` : n}` })
  return said.join(lang === 'en' ? ', ' : '、') + (all.length > most ? (lang === 'en' ? ` ${deliverySays(lang).more(all.length - most)}` : ` ${deliverySays(lang).more(all.length)}`) : '')
}
/** when an order's at the door, said: 「15:00 到」, tomorrow's said so */
export const dueSaid = (due: number, lang: Lang, now = minutesNow()) => deliverySays(lang).at(hhmm(due % 1440), Math.floor(due / 1440) > Math.floor(now / 1440))
/** `n` of a good on their way, and when the first of them comes: a card's tip */
export function comingSaid(orders: Orders, id: string, n: number, lang: Lang) {
  const due = nextOf(orders, id)
  // (none of it ordered yet, only handed over to be)
  return due === null ? deliverySays(lang).handedHint(n) : deliverySays(lang).comingTip(n, dueSaid(due, lang))
}

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __supply: { ON_ORDER, TAKING, orderIn, askFor, ringUp, hangUp, boxIn, allIn, lookOver } })
