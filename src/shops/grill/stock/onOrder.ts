// (item 1977, the owner's 「目前採買是東西一買，食材會瞬間跳出」) What's been ordered and is on its way, live (game/stock/deliveries has the rules): put down by whoever buys (the
// player's buttons, the manager, the auto-run, the stock keeper's cases of drinks), brought by a van, and into the stock a box at a time as the driver carries them in
// (guestbar/delivery), or by the clock when nobody's there to see it. Kept with the game at its save points, with how fast each good's been going (usePace), which the
// ordering goes by.
import { useSyncExternalStore } from 'react'
import { DISHES } from '@/data/menu'
import { ingredientName } from '@/data/storage'
import { deliverySays } from '@/data/deliveryText'
import type { Lang } from '@/data/i18n'
import { costOf, goodsOf, stockBudget, type RiceBuy } from '@/game/money/economy'
import { RICE_KINDS, riceKindName, type RiceId } from '@/data/rice'
import { bagsHold, RICE_STOCK, riceGood, riceGoodIn, sackCost, sackHolds, tidy } from '@/game/kitchen/riceKinds'
import {
  boxesDown, carryIn, drinkGoods, drinkIn, goodsOfOrder, nextOf, noOrders, ordersText, overdue, place, readOrders, skippedTo, stageOf, toCome, vanOf, withComing, type Asked, type Goods, type Order, type Orders, type Signer, type Stage, type Van,
} from '@/game/stock/deliveries'
import { setDown, signFor, skippedToDay } from '@/game/stock/doorStack'
import { goesThrough, handOver, ringing, rungIn, takenBy, takenOver, throughAt, timeUp, wasRung, type OwnerNow } from '@/game/stock/stockTake'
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
import { DRINK_BACK, DRINKS, SUPPLIES } from '@/shops/grill/bar'
import { RICE_BIN, sacksIn, sacksSewn } from '@/shops/grill/kitchen/riceStore'
import { withPicks } from '@/game/stock/marketStalls'
import { onTheRoad } from './marketNow'
import { bringing } from './specialNow'

/** where they're kept (a key of its own: a game from before it has nothing on its way) */
export const ORDERS_KEY = 'jgs-deliveries-1'
export const ON_ORDER = keep(import.meta.hot, 'ON_ORDER', {
  orders: noOrders(), pace: {} as Pace, read: false, subs: new Set<() => void>(),
  /** a box's goods into the shop's stock (the app's: app/domains/supply); how much of a good's in it now; an order all in, for the log */
  stockIn: (goods: Goods) => { void goods }, have: ((): number => Infinity) as (id: string) => number, came: (van: Van, goods: Goods) => { void van; void goods },
  /** (item 1999) an order put down by the front door and signed for, by whom (its log line: app/domains/supply) */
  signed: (() => {}) as (van: Van, n: number, who: Signer) => void,
  /** (its second stage) what's ordered paid for, in the books (the app's too): `cost` in all, `fuel` of it charcoal; and what was handed over rung in (`rang`; else only sent over), by whom, its first van due when (its log line) */
  pay: (cost: number, fuel: number) => { void cost; void fuel }, rung: (() => {}) as (by: Asked['by'], goods: Goods, cost: number, due: number, rang: boolean) => void,
  /** the last order in, for whoever's in to say a word about (`n` counts them) */
  last: { n: 0, van: 'food' as Van, goods: {} as Goods, signed: undefined as Signer | undefined },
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
    if (s === 'sign' || s === 'carry' || performance.now() - ON_ORDER.seenAt > SEEN_MS) return s
    return o.id === at || boxesDown(o) > 0 ? 'door' : s === 'door' ? 'soon' : s
  }
}
/** a stock with what's coming in it (item 2032: and what the owner's bringing from the market): what more to order goes by it, and what there's room for */
export function withOrders(stock: Goods): Record<string, number> {
  const s = ON_ORDER.orders.list.length || ON_ORDER.orders.asked ? withComing(stock, ON_ORDER.orders) : (stock as Record<string, number>), his = bringing()
  return his ? withPicks(s, his) : s
}
/** whether any food's on its way, or about to be ordered (the shop waits for it rather than shutting for want of it) */
export const foodComing = () => ON_ORDER.orders.list.some((o) => o.van === 'food' && toCome(o)) || foodAsked()
/** (item 1977) some handed over to be ordered, and not rung in yet */
const foodAsked = () => Object.keys(ON_ORDER.orders.asked?.goods ?? {}).some((id) => vanOf(id) === 'food')
/** the soonest any food is at the door (absolute minutes; null: none's coming) */
export const foodDue = () => ON_ORDER.orders.list.find((o) => o.van === 'food' && toCome(o))?.due ?? null
/** where what's ordered of it has got to: handed over, still to be rung in; on the road, due when; its time come, and nothing of it down yet; or put down by the front door, to be carried in
 * (null: none's ordered) */
export function foodWhere(now = minutesNow()): { due: number } | 'asked' | 'soon' | 'door' | null {
  const due = foodDue()
  if (due === null) return foodAsked() ? 'asked' : null
  if (ON_ORDER.orders.list.some((o) => o.van === 'food' && o.boxes.some((b) => !b.in && !b.had && b.door !== undefined))) return 'door'
  return due <= now ? 'soon' : { due }
}
/** pressed to open with nothing in to sell, the food for it ordered: what's said of it (null: none's ordered) */
export function foodWait(lang: Lang): string | null {
  const at = foodWhere(), T = deliverySays(lang)
  return at === null ? null : at === 'asked' ? T.waitAsked : at === 'door' ? T.waitDoor : at === 'soon' ? T.waitSoon : T.wait(hhmm(at.due % 1440))
}

const PRICED = new Map([...DISHES.flatMap((d) => goodsOf(d)), ...SEASON_GOODS, ...GARNISH_GOODS].map((g) => [g.id, costOf(g)]))
/** what one of a good's worth, for what each van's load came to */
function worthOf(id: string) {
  const d = drinkIn(id), rice = riceGoodIn(id), r = d || rice ? null : supplyRow(id)
  return d ? unitCost(d) : rice ? sackCost(rice) : r ? r.cost / r.n : PRICED.get(id) ?? 1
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
/** who's there to see to an order, by their own frames: the manager, each he's sat at the counter with nothing to do (roasting/stockRound); how the owner is for it (staff/Boss), and when he last
 * said; and the last frame either was seen at one (while they are, it goes through as they hang up, not by the clock) */
export const TAKING = keep(import.meta.hot, 'TAKING', { manager: '', managerAt: -Infinity, owner: 'off' as OwnerNow, ownerAt: -Infinity, seen: -Infinity })
/** a frame ago, or a few: whoever last said so still is (none drawn at all: nobody's there) */
const lately = (at: number) => performance.now() - at < 1500
const taker = () => takenBy({ open: SHOP.open, first: ON_ORDER.orders.next === 1, manager: lately(TAKING.managerAt), owner: lately(TAKING.ownerAt) ? TAKING.owner : 'off' })
/**
 * What the player buys (and the auto-run, by day), `cost` in all, `fuel` of it charcoal: handed over to the manager to look over and ring in, with none in to the owner's phone, and paid for as
 * it's rung in; the shop open, or nobody to (stockTake's takenBy): ordered and paid for there and then. The orders it was put on, or that it's been handed over
 */
export function askFor(buy: Goods, cost: number, fuel = 0): Order[] | 'asked' {
  const was = ON_ORDER.orders.asked, who = was ? { by: was.by, rings: false } : taker()
  if (!who) {
    ON_ORDER.pay(cost, fuel)
    return orderIn(buy, cost)
  }
  ON_ORDER.orders = handOver(ON_ORDER.orders, buy, cost, fuel, who.by, minutesNow(), who.rings)
  tell()
  return 'asked'
}
/** how far what's handed over has got: the manager counting; the owner's hands full, or him at the market on his phone; whoever has it on the phone */
export type AskedNow = 'counting' | 'waiting' | 'calling' | 'market'
export const askedNow = (a: Asked): AskedNow => (a.call === null ? (a.by === 'manager' ? 'counting' : 'waiting') : a.by === 'owner' && onTheRoad() ? 'market' : 'calling')
/** the manager free, the owner not got to it yet: his */
export function takeOver() {
  const r = takenOver(ON_ORDER.orders)
  if (r === ON_ORDER.orders) return
  ON_ORDER.orders = r
  tell()
}
/** whoever's at it is on the phone */
export function ringUp() {
  const r = ringing(ON_ORDER.orders, minutesNow())
  if (r === ON_ORDER.orders) return
  ON_ORDER.orders = r
  tell()
}
/** and has hung up: ordered, paid for, its vans on their way (`skipped`: the time it was done in passed over) */
export function hangUp(at = minutesNow(), skipped = false): Order[] {
  const a = ON_ORDER.orders.asked, r = rungIn(ON_ORDER.orders, at, { wanted: wantedFrom(at), worth: worthOf })
  if (!a || r.orders === ON_ORDER.orders) return []
  ON_ORDER.orders = r.orders
  ON_ORDER.pay(r.cost, r.fuel)
  spendSound()
  tell()
  if (r.placed.length) ON_ORDER.rung(a.by, a.goods, r.cost, Math.min(...r.placed.map((o) => o.due)), wasRung(a, skipped))
  return r.placed
}
/** what's been handed over and is still to be paid for: held back from what may be spent on stock with `savings` (game/money/economy's stockBudget), as it's drawn, and there and then */
export const owed = () => ON_ORDER.orders.asked?.cost ?? 0
export const useOwed = () => useSyncExternalStore(subscribe, owed)
export const useBudget = (savings: number) => Math.max(0, stockBudget(savings) - useOwed())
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

/** (item 2021) how many bags of rice are on their way, of each or in all */
export const bagsComing = (orders: Orders = ON_ORDER.orders, kind?: RiceId) => {
  let n = 0
  for (const goods of [orders.asked?.goods ?? {}, ...orders.list.flatMap((o) => o.boxes.filter((b) => !b.in && !b.had).map((b) => b.goods))])
    for (const [id, k] of Object.entries(goods)) { const r = riceGoodIn(id); if (r && (!kind || r === kind)) n += k }
  return n
}
/** (item 2021) how the rice is bought in just now, for the orders (economy's RiceBuy): the one that's bought as a rule, and how many bags are sewn up here or on their way */
export const riceBuy = (): RiceBuy => ({ kind: RICE_BIN.usual, sewn: sacksSewn() + bagsComing() })

/** goods come in: the drinks into the back's crates, everything else the app's stock; (item 2021) the bags of rice onto the pile, what they weigh in the same stock */
function into(goods: Goods) {
  const rest: Record<string, number> = {}, back = { ...DRINK_BACK.back }, bags: RiceId[] = []
  let drinks = false
  for (const [id, n] of Object.entries(goods)) {
    const d = drinkIn(id), rice = riceGoodIn(id)
    if (d) { back[d] = (back[d] ?? 0) + n; drinks = true } else if (rice) bags.push(...Array<RiceId>(Math.round(n)).fill(rice)); else rest[id] = n
  }
  if (bags.length) {
    sacksIn(bags, SUPPLIES.has(RICE_STOCK))
    rest[RICE_STOCK] = tidy((rest[RICE_STOCK] ?? 0) + bagsHold(goods))
  }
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
/** (item 1999) an armful put down by the front door, at `at` there; and all of it signed for */
const changedTo = (orders: Orders) => { if (orders === ON_ORDER.orders) return false; ON_ORDER.orders = orders; tell(); return true }
export const downBy = (id: number, ks: readonly number[], at: number) => changedTo(setDown(ON_ORDER.orders, id, ks, at))
export function signBy(id: number, who: Signer) {
  const o = ON_ORDER.orders.list.find((x) => x.id === id)
  if (changedTo(signFor(ON_ORDER.orders, id, who)) && o) ON_ORDER.signed(o.van, o.boxes.length, who)
}
/** an order all in: put down in the log, and for whoever's in to say so */
function allOf(o: Order) {
  const goods = goodsOfOrder(o)
  ON_ORDER.last = { n: ON_ORDER.last.n + 1, van: o.van, goods, signed: o.signed }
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
/** a van that's been and gone with nobody there to see it, or stood far too long: its boxes in (once a second, the app's). (Item 1999) What's by the front door stays there while the shop's
 * drawn anew: a page only just opened, its scene still loading, or the scene made again (a minute's grace). (Item 1977) And what was handed over to be ordered and nobody's seen at, or that's
 * taken as long as it may: put through */
export function lookOver() {
  const now = performance.now(), gone = now - ON_ORDER.seenAt, a = ON_ORDER.orders.asked
  if (a && goesThrough(a, minutesNow(), { seen: now - TAKING.seen < SEEN_MS, open: SHOP.open, nobody: a.by === 'owner' && TAKING.owner === 'off' && now - TAKING.ownerAt < SEEN_MS })) hangUp()
  settled(overdue(ON_ORDER.orders, minutesNow(), gone < SEEN_MS, ON_ORDER.seenAt < 0 ? now < LOAD_MS : gone < AGAIN_MS))
}
/** the van's place not drawn for so long: nobody's seeing to its boxes */
const SEEN_MS = 4000, LOAD_MS = 180_000, AGAIN_MS = 60_000
/** everything ordered brought in at once (dev and the tests) */
export const allIn = () => { hangUp(); settled(skippedTo(ON_ORDER.orders, Infinity)) }

/** what the shop couldn't open its doors without, too little of it left for the first of the evening (a third of what a night takes, one at the least): in the stock at once, whatever's still to
 * be seen of its box (skippedToDay). The food always is; a drink out for five minutes more is only that */
const needed = (id: string) => !drinkIn(id) && ON_ORDER.have(id) < Math.max(1, (supplyRow(id)?.night ?? 3) / 3)
/** (the clock set on by more than this between two of its ticks: time skipped over, every van due in it been, but the last of the afternoon's to be seen) */
const SKIP = 20
let was = minutesNow()
const off = onClock(() => {
  const now = minutesNow(), by = now - was
  was = now
  if (by <= SKIP) {
    // (item 1977: what was handed over never longer about than it may be, whoever's at it and however fast the clock goes)
    if (by > 0 && ON_ORDER.orders.asked && timeUp(ON_ORDER.orders.asked, now, by)) hangUp()
    return
  }
  // (item 1977: what was handed over rung in as it would have been, and its vans been too if there was time for them)
  if (ON_ORDER.orders.asked) hangUp(Math.min(now, throughAt(ON_ORDER.orders.asked)), true)
  settled(skippedToDay(ON_ORDER.orders, now, needed))
})
replaces(import.meta.hot, off)

/** so many more hours of the shop's gone by with `used` of each gone: how fast they go (the menu's, by what's been in stock to go) */
export const goneBy = (used: Readonly<Record<string, number>>, hours: number) => { ON_ORDER.pace = paceAfter(ON_ORDER.pace, used, hours) }

// ---- what it's called
/** a good's name, as the stock's cards have it */
export function goodsName(id: string, lang: Lang) {
  const d = drinkIn(id)
  if (d) { const x = DRINKS.find((q) => q.id === d); return x ? (lang === 'ja' ? x.ja : lang === 'en' ? x.en : x.zh) : d }
  // (item 2021: a rice, and how much a bag of it is)
  const rice = riceGoodIn(id)
  if (rice) return `${riceKindName(rice, lang)} ${RICE_KINDS[rice].kg} kg`
  const it = NAMED.get(id)
  return supplyName(id, lang) ?? (it ? ingredientName(it, lang) : id)
}
const NAMED = new Map(DISHES.flatMap((d) => [...d.bases, ...d.items]).map((it) => [it.id, it]))
/** how many of one, as it's said: the drinks by the case, the rice by the bag */
const manySaid = (id: string, n: number, lang: Lang) => {
  const d = drinkIn(id)
  return d ? `${Math.round(n / (CASE_SIZE[d] ?? 24))}${lang === 'en' ? ' cs' : lang === 'ja' ? 'ケース' : ' 箱'}` : riceGoodIn(id) ? bagsSaid(n, lang) : `${n}`
}
/** (item 2021) so many bags */
export const bagsSaid = (n: number, lang: Lang) => (lang === 'en' ? `${n} bag${n === 1 ? '' : 's'}` : lang === 'ja' ? `${n}袋` : `${n} 袋`)
/** what's in a load, its biggest first: the first `most` of them by name (and how many), and how many kinds more */
export function goodsSaid(goods: Goods, lang: Lang, most = 3) {
  // (item 2021: the bags of rice by what they weigh, not last for being few)
  const size = (id: string, n: number) => { const r = riceGoodIn(id); return r ? n * sackHolds(r) : n }
  const all = Object.entries(goods).sort((a, b) => size(...b) - size(...a))
  const said = all.slice(0, most).map(([id, n]) => `${goodsName(id, lang)} ${manySaid(id, n, lang)}`)
  return said.join(lang === 'en' ? ', ' : '、') + (all.length > most ? (lang === 'en' ? ` ${deliverySays(lang).more(all.length - most)}` : ` ${deliverySays(lang).more(all.length)}`) : '')
}
/** when an order's at the door, said: 「15:00 到」, tomorrow's said so */
export const dueSaid = (due: number, lang: Lang, now = minutesNow()) => deliverySays(lang).at(hhmm(due % 1440), Math.floor(due / 1440) > Math.floor(now / 1440))
/** `n` of a good on their way, and when the first of them comes: a card's tip */
export function comingSaid(orders: Orders, id: string, n: number, lang: Lang) {
  const due = nextOf(orders, id), many = manySaid(id, n, lang)
  // (none of it ordered yet, only handed over to be)
  return due === null && orders.asked ? deliverySays(lang).handedHint(many) : deliverySays(lang).comingTip(many, dueSaid(due ?? minutesNow(), lang))
}
/** (item 2021) `n` bags of a rice, as an order puts them */
export const bagsOf = (kind: RiceId, n: number): Goods => ({ [riceGood(kind)]: n })

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __supply: { ON_ORDER, TAKING, orderIn, askFor, ringUp, hangUp, boxIn, allIn, lookOver } })
