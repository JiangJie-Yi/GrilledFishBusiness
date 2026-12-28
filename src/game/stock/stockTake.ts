// (item 1977, its second stage, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」) Between the button and the suppliers: with the shop shut and the manager in, what's to be
// bought is handed over to him. He goes round to where it's kept, looks at how much there is and ticks it off on his board, then rings the suppliers; it's paid for, and their
// vans set off, as he hangs up. With no manager free the owner rings them himself, no round: there and then, as soon as his hands are free, or from the market if he's down there. Asked for
// more meanwhile, it goes on the same list; and never longer than TAKE_MOST from the first press, whatever's being acted, so nobody's kept waiting on it.
//
// Pure: who goes round is roasting/stockRound's (the manager's figure) and staff/Boss's (the owner's); it's kept in deliveries' orders, live in shops/grill/stock/onOrder.
import { storageOf } from '@/data/storage'
import type { PhoneBeat } from '@/game/people/phoneActs'
import { drinkIn, place, STOPS, vanOf, VANS, type Asked, type Goods, type Order, type Orders, type Stop, type Van } from './deliveries'
import { JUG } from './jugStock'
import { CHARCOAL } from './supplies'

/** the order goes through no later than this after it was first asked for (the shop's minutes: a second each) */
export const TAKE_MOST = 15

/** where a good's looked at: the drinks at their fridges, whatever the shop uses up in the stock room, food where it's kept */
export function stopOf(id: string): Stop {
  if (drinkIn(id)) return 'drinks'
  if (id === JUG || id === CHARCOAL || vanOf(id) === 'goods') return 'store'
  return storageOf(id)
}
/** where a list's to be looked at, in the order they're gone round */
export const stopsOf = (goods: Goods): Stop[] => { const at = new Set(Object.entries(goods).filter(([, n]) => n > 0).map(([id]) => stopOf(id))); return STOPS.filter((s) => at.has(s)) }
/** the suppliers a list's to be ordered of */
export const vansOf = (goods: Goods): Van[] => { const by = new Set(Object.entries(goods).filter(([, n]) => n > 0).map(([id]) => vanOf(id))); return VANS.filter((v) => by.has(v)) }
/** what's on it for one of them */
export const partOf = (goods: Goods, van: Van): Record<string, number> => Object.fromEntries(Object.entries(goods).filter(([id, n]) => n > 0 && vanOf(id) === van))

/** how the owner is for it: free to ring it in where he stands; his hands full just now; down at the market, his phone on him; in bed or up in the room */
export type OwnerNow = 'free' | 'busy' | 'market' | 'off'
/**
 * Who it's handed to, and whether they're on the phone from the first (`rings`). With the shop open nobody: whoever's at the counter puts it through that moment, the owner's place is at his
 * fire; nor the shop's first order of all, nor with him asleep or upstairs and no manager in: put through as it's pressed
 */
export function takenBy(s: { open: boolean; first: boolean; /** in, with nothing to do */ manager: boolean; owner: OwnerNow }): { by: Asked['by']; rings: boolean } | null {
  if (s.open || s.first) return null
  if (s.manager) return { by: 'manager', rings: false }
  return s.owner === 'off' ? null : { by: 'owner', rings: s.owner !== 'busy' }
}
/** `buy` handed over at `now` to `by` (`rings`: on the phone from the first): a list of its own, or on the end of the one being seen to, which stays whose it is and goes through no later for it */
export function handOver(orders: Orders, buy: Goods, cost: number, fuel: number, by: Asked['by'], now: number, rings = false): Orders {
  const was = orders.asked, goods: Record<string, number> = { ...was?.goods }
  for (const [id, n] of Object.entries(buy)) if (n > 0) goods[id] = (goods[id] ?? 0) + n
  if (!Object.keys(goods).length) return orders
  return { ...orders, asked: { by: was?.by ?? by, goods, cost: (was?.cost ?? 0) + cost, fuel: (was?.fuel ?? 0) + fuel, at: was?.at ?? now, stops: stopsOf(goods), call: was ? was.call : rings ? now : null } }
}
/** the manager in and free, the owner not got to it yet: his now, to count and ring in */
export const takenOver = (orders: Orders): Orders => (orders.asked?.by === 'owner' && orders.asked.call === null ? { ...orders, asked: { ...orders.asked, by: 'manager' } } : orders)
/** on the phone from `now` on */
export const ringing = (orders: Orders, now: number): Orders => (orders.asked && orders.asked.call === null ? { ...orders, asked: { ...orders.asked, call: now } } : orders)

// ---- the call
/** its beats, everybody's (game/people/phoneActs): the shop's regulars, so short: their number tapped as it comes up, a ring, what's wanted, thanks. One supplier after another, the
 * next one's ring between them */
export function orderCall(suppliers: number): readonly (readonly [PhoneBeat, number])[] {
  const say = suppliers > 2 ? 1.5 : suppliers > 1 ? 1.9 : 2.4
  const talks = Array.from({ length: Math.max(1, suppliers) }, (_, i): (readonly [PhoneBeat, number])[] => [...(i ? [['wait', 0.45] as const] : []), ['talk', say]]).flat()
  return [['out', 0.5], ['lift', 0.35], ['wait', 0.7], ...talks, ['bye', 1], ['lower', 0.35], ['hang', 0.3], ['away', 0.5]]
}
const upTo = (list: readonly (readonly [PhoneBeat, number])[], beat: PhoneBeat, after = false) => {
  let s = 0
  for (const [b, n] of list) { if (b === beat && !after) return s; s += n; if (b === beat) return s }
  return s
}
/** how far into a call to so many it's hung up (the order's through then), and how long it is altogether (s) */
export const hungUpAt = (suppliers: number) => upTo(orderCall(suppliers), 'hang', true)
export const callS = (suppliers: number) => orderCall(suppliers).reduce((n, [, s]) => n + s, 0)
/** which supplier's being told, `at` seconds into a call to so many (-1: none), and how far through it (0 .. 1) */
export function toldOf(suppliers: number, at: number): { n: number; k: number } {
  let from = 0, n = -1
  for (const [b, s] of orderCall(suppliers)) {
    if (b === 'talk') n++
    if (at < from + s) return b === 'talk' ? { n, k: Math.max(0, (at - from) / s) } : { n: -1, k: 0 }
    from += s
  }
  return { n: -1, k: 0 }
}

// ---- when it goes through
/** by the clock, when nobody's seen at it (him down at the market, a page behind another, the time skipped over, a game taken up again): a call begun as long as it lasts; the counting, or his
 * hands full, as long as it may be */
export const throughAt = (a: Asked) => Math.min(a.at + TAKE_MOST, a.call !== null ? a.call + hungUpAt(vansOf(a.goods).length) : a.at + TAKE_MOST)
/** whether it goes through now, `seen`: somebody's drawn at it this moment. Not begun, and the doors open or nobody left to (`nobody`: him gone up to bed): at once; else its time up */
export const goesThrough = (a: Asked, now: number, s: { seen: boolean; open: boolean; nobody: boolean }) =>
  (a.call === null && !s.seen && (s.open || s.nobody)) || now >= (s.seen ? a.at + TAKE_MOST : throughAt(a))
/** as long as it may be, by the clock's next tick if not by this one (`step`, the minutes it goes on at a time: two at x2): put through at this one, so it's never any longer */
export const timeUp = (a: Asked, now: number, step = 1) => now + step > a.at + TAKE_MOST
/** whether it was rung in, as it goes through: somebody on the phone with it, or the time they'd have done it in skipped over (`skipped`). If not it's only been sent over, their hands full to the
 * end of it: nothing's said of a call nobody saw them make */
export const wasRung = (a: Asked, skipped = false) => skipped || a.call !== null
/** hung up at `now`: what was handed over ordered of its suppliers (`how` as deliveries' place has it; as by day, it was asked for with the shop shut), its vans no later for the time it took,
 * and what's to be paid for it; nothing, none was */
export function rungIn(orders: Orders, now: number, how: { wanted?: number; worth?: (id: string) => number } = {}): { orders: Orders; placed: Order[]; cost: number; fuel: number } {
  const a = orders.asked
  if (!a) return { orders, placed: [], cost: 0, fuel: 0 }
  const { asked: _, ...rest } = orders
  const r = place(rest, a.goods, a.cost, now, { ...how, asked: a.at })
  return { ...r, cost: a.cost, fuel: a.fuel }
}

// ---- the manager's round
/** what's left of the time as he sets out for another place: whether there's enough to go there, look and still ring it in before it's up; if not he rings from where he is
 * (`way`, how far on it is, `pace`, how fast he goes, `look`, how long he looks) */
export const timeFor = (left: number, way: number, pace: number, look: number, suppliers: number) => way / pace + look + hungUpAt(suppliers) <= left
