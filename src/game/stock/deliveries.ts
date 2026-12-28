// (item 1977, the owner's 「目前採買是東西一買，食材會瞬間跳出」) What's been bought and hasn't come in yet. Paid for as it's ordered, it's put down with one of three
// suppliers by what it is, comes in its van an hour or so later (longer while the shop's open: they're out on their rounds), and each box is stock only once it's
// been carried into the stock room. One van at the door at a time: there's one place to stand. (item 1999: its driver brings them as far as the front door and has them
// signed for: doorStack; the shop's own carry them in from there)
//
// Pure: the orders are a plain list, every time in the shop's minutes from its first day's midnight (day * 1440 + minute). What's kept of them, and who carries
// the boxes in, are shops/grill/stock/onOrder's and guestbar/delivery's.
import { storageOf } from '@/data/storage'
import { bagsHold, RICE_STOCK, riceGoodIn, sackHolds, tidy } from '@/game/kitchen/riceKinds'
import { CASE_SIZE } from './drinkStock'
import { JUG } from './jugStock'
import { CHARCOAL, GARNISH_PAR, isSeasonId } from './supplies'

/** so many of each good, by its id in the stock; a drink for the back's crates as `drink:<its id>`; (item 2021) bags of a rice as `rice:<which>` (riceKinds' riceGood): each its own weight of
 * the stock's one rice */
export type Goods = Readonly<Record<string, number>>
/** the three that deliver: the market's (food, seasonings), the liquor shop's (drinks, sake, water), the supplier of everything the shop uses up */
export type Van = 'food' | 'drinks' | 'goods'
export const VANS: readonly Van[] = ['food', 'drinks', 'goods']
/** what a box is, to look at: a foam box with ice in it, a carton, a crate of bottles, a carton of charcoal, a bottle of water in its box */
export type BoxKind = 'foam' | 'carton' | 'crate' | 'coal' | 'jug'
/** (`in`: in the stock room, its goods in the stock; item 1999, `door`: put down by the front door, at this place there (doorStack), till then; `had`: its goods in the stock already, the
 * afternoon it came in skipped over (doorStack's skippedToDay): the box itself still to be carried in) */
export type Box = { kind: BoxKind; goods: Record<string, number>; in?: true; door?: number; had?: true }
/** (item 1999) who's signed for an order: the manager at the till, the owner, the stock keeper; nobody there to, its driver, who's taken it in himself */
export type Signer = 'manager' | 'owner' | 'stock' | 'driver'
const SIGNERS: readonly Signer[] = ['manager', 'owner', 'stock', 'driver']
/** one van's load: what it cost (paid already), when it was ordered and when it's to be at the door */
export type Order = { id: number; van: Van; boxes: Box[]; paid: number; at: number; due: number; signed?: Signer }
/** (its second stage, the owner's 「掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」) where a good's looked at before it's ordered: the freezer, the fridge under the cook table, what's kept at room
 * temperature, the drinks fridges, the stock room */
export type Stop = 'frozen' | 'chilled' | 'ambient' | 'drinks' | 'store'
/** what's been handed over to be ordered and isn't yet (./stockTake has its times): the manager's to go round and count before he rings it in, or the owner's to ring in at once. Its
 * cost's owed, not paid, till the call's hung up; `fuel`, how much of that's charcoal; `at`, when it was first asked for; `call`, on the phone since then (null: still counting) */
export type Asked = { by: 'manager' | 'owner'; goods: Record<string, number>; cost: number; fuel: number; at: number; stops: Stop[]; call: number | null }
export type Orders = { next: number; list: Order[]; asked?: Asked }
export const noOrders = (): Orders => ({ next: 1, list: [] })

/** a drink's id in an order, and back again (null: it isn't one) */
export const drinkGoods = (id: string) => `drink:${id}`
export const drinkIn = (id: string) => (id.startsWith('drink:') ? id.slice(6) : null)

/** who brings it */
export function vanOf(id: string): Van {
  if (drinkIn(id) || id === 'Sake' || id === JUG) return 'drinks'
  return isSeasonId(id) || id in GARNISH_PAR || !(id === CHARCOAL || id.startsWith('supply:')) ? 'food' : 'goods'
}

// ---- when it comes
/** how long it is before an order's at the door: before the shop opens, and once it's open (the vans are out on their rounds by then); how much sooner or later
 * than that (by the order, so two of an evening aren't the same); a shop's first of all, whose van's just round the corner */
export const DAY_LEAD = 60, NIGHT_LEAD = 80, LEAD_SPREAD = 10, FIRST_LEAD = 8
/** the van's loaded and sets off this long before: anything more ordered of the same supplier before then goes along with it */
export const LOADS = 25
/** the door's one place to stand: the next van's no nearer than this after the one before it */
export const APART = 18
/** how long one's unloading, and so when an order's in at the latest by its time alone (nobody there to see it carried in) */
export const UNLOADS = 20
/** (item 1999) places for a stack of boxes by the front door: so many columns, two armfuls high (doorStack) */
export const DOOR_COLUMNS = 3, DOOR_PLACES = 6
/** one still at the door this long after it was due: put in, whatever's in its way */
export const LATE_MOST = 240

const spread = (id: number) => (((id * 7) % 5) / 2 - 1) * LEAD_SPREAD
/** when order `id`, put down at `now`, comes: `open`, the shop open or not; `first`, the shop's first of all; `wanted`, no sooner than this (tomorrow's, ordered
 * at closing time) */
export function dueAt(id: number, now: number, how: { open?: boolean; first?: boolean; wanted?: number } = {}) {
  const soonest = now + (how.first ? FIRST_LEAD : Math.round((how.open ? NIGHT_LEAD : DAY_LEAD) + spread(id)))
  return Math.max(soonest, how.wanted ?? 0)
}

// ---- what it comes in
/** the most boxes a van has for one shop, and what one holds (portions of food, bottles, packs) */
export const BOXES_MOST = 6
const HOLDS: Record<BoxKind, number> = { foam: 45, carton: 60, crate: 24, coal: 60, jug: 1 }
export function boxKindOf(id: string): BoxKind {
  if (id === JUG) return 'jug'
  if (id === CHARCOAL) return 'coal'
  const van = vanOf(id)
  if (van === 'drinks') return 'crate'
  return van === 'food' && storageOf(id) !== 'ambient' ? 'foam' : 'carton'
}
/** the cold in first, so it's the least time out */
const KINDS: readonly BoxKind[] = ['foam', 'crate', 'jug', 'carton', 'coal']
/** a van's load in its boxes: each kind of thing in its own, as many as they take (never more than BOXES_MOST), the lines shared out evenly between them, none
 * split over two */
export function packed(goods: Goods): Box[] {
  const lines = Object.entries(goods).filter(([, n]) => n > 0)
  const by = KINDS.map((kind) => ({ kind, lines: lines.filter(([id]) => boxKindOf(id) === kind) })).filter((g) => g.lines.length)
  // (what a line takes up: a case of drinks is one case however many are in it; a bag of rice, its weight)
  const room = (id: string, n: number) => { const d = drinkIn(id), r = riceGoodIn(id); return d ? (n / (CASE_SIZE[d] ?? 24)) * HOLDS.crate : r ? n * sackHolds(r) : n }
  const want = by.map((g) => Math.min(g.lines.length, Math.max(1, Math.ceil(g.lines.reduce((t, [id, n]) => t + room(id, n), 0) / HOLDS[g.kind]))))
  let over = want.reduce((t, n) => t + n, 0) - BOXES_MOST
  while (over-- > 0) { const i = want.indexOf(Math.max(...want)); if (want[i] <= 1) break; want[i]-- }
  return by.flatMap((g, i) => {
    const boxes: Box[] = Array.from({ length: want[i] }, () => ({ kind: g.kind, goods: {} })), full = boxes.map(() => 0)
    for (const [id, n] of [...g.lines].sort((a, b) => room(...b) - room(...a) || (a[0] < b[0] ? -1 : 1))) {
      const k = full.indexOf(Math.min(...full))
      boxes[k].goods[id] = n
      full[k] += room(id, n)
    }
    return boxes
  })
}
/** all that's in an order's boxes, or in those not carried in yet: what's still to come into the stock of them, or (`seen`) what's in them to look at */
export function goodsOfOrder(o: Order, left = false, seen = false): Record<string, number> {
  const all: Record<string, number> = {}
  for (const b of o.boxes) if (!left || (!b.in && (seen || !b.had))) for (const [id, n] of Object.entries(b.goods)) all[id] = (all[id] ?? 0) + n
  return all
}
export const boxesLeft = (o: Order) => o.boxes.reduce((n, b) => n + (b.in ? 0 : 1), 0)

/** the parts of a sum by their weights, in whole NT$, coming to the sum itself */
export function shared(sum: number, weights: readonly number[]) {
  const all = weights.reduce((a, b) => a + b, 0)
  const out = weights.map((w) => Math.round(all > 0 ? (sum * w) / all : sum / weights.length))
  out[out.length - 1] += sum - out.reduce((a, b) => a + b, 0)
  return out
}

/**
 * Bought at `now` for `paid`: put down with whoever brings it, one order to a van; along with what's already ordered of the same supplier if it hasn't been
 * loaded yet (and isn't tomorrow's, unless this is too), else a van of its own, no nearer than APART to any other. `worth`: what one of a good's worth, to say
 * what each van's load cost; `asked`: when it was asked for, if somebody counted the stock before ringing it in: it comes no later for that.
 */
export function place(orders: Orders, buy: Goods, paid: number, now: number, how: { open?: boolean; first?: boolean; wanted?: number; asked?: number; worth?: (id: string) => number } = {}): { orders: Orders; placed: Order[] } {
  const by = VANS.map((van) => ({ van, goods: Object.fromEntries(Object.entries(buy).filter(([id, n]) => n > 0 && vanOf(id) === van)) })).filter((l) => Object.keys(l.goods).length)
  if (!by.length) return { orders, placed: [] }
  const worth = how.worth ?? (() => 1), costs = shared(paid, by.map((l) => Object.entries(l.goods).reduce((t, [id, n]) => t + worth(id) * n, 0)))
  let { next } = orders
  const list = [...orders.list], placed: Order[] = []
  by.forEach(({ van, goods }, i) => {
    const soon = dueAt(next, how.asked ?? now, how)
    const k = list.findIndex((o) => o.van === van && o.due - now > LOADS && o.due <= soon + LOADS && o.due >= (how.wanted ?? 0))
    if (k >= 0) {
      const all = goodsOfOrder(list[k])
      for (const [id, n] of Object.entries(goods)) all[id] = (all[id] ?? 0) + n
      list[k] = { ...list[k], boxes: packed(all), paid: list[k].paid + costs[i] }
      placed.push(list[k])
      return
    }
    const o: Order = { id: next++, van, boxes: packed(goods), paid: costs[i], at: now, due: clearOf(list, soon) }
    list.push(o)
    placed.push(o)
  })
  return { orders: { ...orders, next, list: list.sort((a, b) => a.due - b.due || a.id - b.id) }, placed }
}
/** the first minute from `due` on with no other van within APART of it */
function clearOf(list: readonly Order[], due: number) {
  let at = due
  for (const o of [...list].sort((a, b) => a.due - b.due)) if (Math.abs(o.due - at) < APART) at = o.due + APART
  return at
}

// ---- on its way, and in
/** what's ordered and not in yet, all together, what's handed over to be ordered with it: what ordering more of it, and what there's room for, goes by (drinks by their own ids, `drink:...`;
 * item 2021: a rice's bags by theirs, and what they weigh with the stock's own rice) */
export function coming(orders: Orders): Record<string, number> {
  const all: Record<string, number> = { ...orders.asked?.goods }
  for (const o of orders.list) for (const b of o.boxes) if (!b.in && !b.had) for (const [id, n] of Object.entries(b.goods)) all[id] = (all[id] ?? 0) + n
  const rice = bagsHold(all)
  if (rice) all[RICE_STOCK] = tidy((all[RICE_STOCK] ?? 0) + rice)
  return all
}
/** the stock as it'll be with what's coming in it */
export function withComing(stock: Goods, orders: Orders): Record<string, number> {
  const all: Record<string, number> = { ...stock }
  for (const [id, n] of Object.entries(coming(orders))) all[id] = (all[id] ?? 0) + n
  return all
}
/** when the next of a good comes (null: none's ordered); the rice, whichever it is */
export const nextOf = (orders: Orders, id: string) =>
  orders.list.find((o) => o.boxes.some((b) => !b.in && !b.had && ((b.goods[id] ?? 0) > 0 || (id === RICE_STOCK && bagsHold(b.goods) > 0))))?.due ?? null
/** (item 1999) whether anything of an order's still to come into the stock */
export const toCome = (o: Order) => o.boxes.some((b) => !b.in && !b.had)

/** where an order's got to at `now`: put down; its van on the road; at the shop, being put down by its door; (item 1999) all there, to be signed for; signed for, being carried in */
export type Stage = 'ordered' | 'road' | 'door' | 'sign' | 'carry'
export function stageOf(o: Order, now: number): Stage {
  if (o.signed) return 'carry'
  const down = o.boxes.filter((b) => b.in || b.door !== undefined).length
  return down === o.boxes.length ? 'sign' : now >= o.due || down ? 'door' : o.due - now <= LOADS ? 'road' : 'ordered'
}
/** (item 1999) how many of its boxes are down by the door, or in from there */
export const boxesDown = (o: Order) => o.boxes.reduce((n, b) => n + (b.in || b.door !== undefined ? 1 : 0), 0)

/** box `k` of an order carried in: what's in it, for the stock; the order done with once it's the last */
export function carryIn(orders: Orders, id: number, k: number): { orders: Orders; goods: Record<string, number> } {
  const o = orders.list.find((x) => x.id === id), b = o?.boxes[k]
  if (!o || !b || b.in) return { orders, goods: {} }
  const boxes = o.boxes.map((x, i): Box => (i === k ? { kind: x.kind, goods: x.goods, in: true } : x))
  const list = boxes.every((x) => x.in) ? orders.list.filter((x) => x !== o) : orders.list.map((x) => (x === o ? { ...o, boxes } : x))
  return { orders: { ...orders, list }, goods: b.had ? {} : { ...b.goods } }
}
/** those whose time's gone by, all their boxes in at once: with nobody to see it (`seen` false: the time skipped over, the page shut or behind another) a van's
 * unloading after it was due; else only one that's stood at the door far too long. (Item 1999) `stood`: whether what's by the door already is still to be seen there: not while
 * the page is only loading again, or drawn afresh */
export function overdue(orders: Orders, now: number, seen: boolean, stood = seen): { orders: Orders; goods: Record<string, number>; vans: Van[] } {
  const late = orders.list.filter((o) => now >= o.due + (seen || (stood && o.boxes.some((b) => !b.in && b.door !== undefined)) ? LATE_MOST : UNLOADS))
  if (!late.length) return { orders, goods: {}, vans: [] }
  const goods: Record<string, number> = {}
  for (const o of late) for (const [id, n] of Object.entries(goodsOfOrder(o, true))) goods[id] = (goods[id] ?? 0) + n
  return { orders: { ...orders, list: orders.list.filter((o) => !late.includes(o)) }, goods, vans: late.map((o) => o.van) }
}
/** the clock set on from `was` to `now` (a skip to the evening, the next day): every van due in between has been, its boxes in */
export function skippedTo(orders: Orders, now: number): { orders: Orders; goods: Record<string, number>; vans: Van[] } {
  const been = orders.list.filter((o) => o.due <= now)
  const goods: Record<string, number> = {}
  for (const o of been) for (const [id, n] of Object.entries(goodsOfOrder(o, true))) goods[id] = (goods[id] ?? 0) + n
  return { orders: been.length ? { ...orders, list: orders.list.filter((o) => o.due > now) } : orders, goods, vans: been.map((o) => o.van) }
}

// ---- what's kept of them between visits
export const ordersText = (orders: Orders) => JSON.stringify({ v: 1, next: orders.next, list: orders.list, asked: orders.asked })
/** as they were kept; anything that isn't an order left out, an unreadable text no orders at all */
export function readOrders(text: string | null): Orders {
  const none = noOrders()
  let d: { next?: unknown; list?: unknown; asked?: unknown } | null
  try { d = JSON.parse(text ?? 'null') } catch { return none }
  if (!d || typeof d !== 'object' || !Array.isArray(d.list)) return none
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
  // (item 1999: a place by the door one stack's only: an order's own two boxes there, never another's)
  const list: Order[] = [], stood = new Map<number, number>()
  for (const raw of d.list as Partial<Order>[]) {
    if (!raw || !num(raw.id) || !num(raw.due) || !VANS.includes(raw.van as Van) || !Array.isArray(raw.boxes)) continue
    const boxes: Box[] = []
    for (const b of raw.boxes as Partial<Box>[]) {
      const goods = Object.fromEntries(Object.entries(b?.goods ?? {}).filter(([, n]) => num(n) && n > 0))
      if (Object.keys(goods).length) {
        const by = b.door, there = !b.in && num(by) && Number.isInteger(by) && by >= 0 && by < DOOR_PLACES && (stood.get(by) ?? raw.id) === raw.id
        if (there) stood.set(by, raw.id)
        boxes.push({ kind: KINDS.includes(b.kind as BoxKind) ? b.kind! : 'carton', goods, ...(b.in ? { in: true as const } : {}), ...(there ? { door: by } : {}), ...(b.had && !b.in ? { had: true as const } : {}) })
      }
    }
    // (signed for only with all of it there)
    const signed = SIGNERS.includes(raw.signed as Signer) && boxes.every((b) => b.in || b.door !== undefined) ? { signed: raw.signed } : {}
    if (boxes.some((b) => !b.in)) list.push({ id: raw.id, van: raw.van!, boxes, paid: num(raw.paid) ? raw.paid : 0, at: num(raw.at) ? raw.at : raw.due, due: raw.due, ...signed })
  }
  const asked = readAsked(d.asked)
  return { next: Math.max(num(d.next) ? d.next : 1, ...list.map((o) => o.id + 1)), list: list.sort((a, b) => a.due - b.due || a.id - b.id), ...(asked ? { asked } : {}) }
}
/** what was handed over and not rung in yet (a game kept before there was any: none) */
function readAsked(raw: unknown): Asked | null {
  const a = raw as Partial<Asked> | null | undefined, num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
  if (!a || typeof a !== 'object' || !num(a.at)) return null
  const goods = Object.fromEntries(Object.entries(a.goods ?? {}).filter(([, n]) => num(n) && n > 0))
  if (!Object.keys(goods).length) return null
  const cost = num(a.cost) ? Math.max(0, a.cost) : 0
  return { by: a.by === 'manager' ? 'manager' : 'owner', goods, cost, fuel: num(a.fuel) ? Math.min(cost, Math.max(0, a.fuel)) : 0, at: a.at,
    stops: (Array.isArray(a.stops) ? a.stops : []).filter((s): s is Stop => STOPS.includes(s)), call: num(a.call) ? a.call : null }
}
/** in the order they're gone round: the kitchen's, then the floor's */
export const STOPS: readonly Stop[] = ['frozen', 'chilled', 'ambient', 'drinks', 'store']
