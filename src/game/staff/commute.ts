// The staff's day's end and start (the owner's: nobody gone at once where they stood, nobody marching off in step): who lives upstairs
// and who goes home, each one's own moment to set off and pace, a pause at the door to nod back in, and a word or two on the way. Pure
// rules; the walks themselves are the shop's (Roasting's crew, GuestBar3D's servers and stock keeper).

import { LODGERS } from '@/game/world/shopState'

/** where someone goes when the shop shuts, and comes from when it opens: upstairs by the staff door (the owner, and those of the staff who
 * live in: each one's own matter since item 361, game/lodging, App keeping LODGERS), or out of the front door and home */
export type CommuteType = 'dorm' | 'home'
export const commuteOf = (role: string, id?: string): CommuteType => (role === 'owner' || (id !== undefined && LODGERS.has(id)) ? 'dorm' : 'home')

/** a number 0..1 of its own for a name and a salt, the same every time */
export function unit(id: string, salt = '') {
  let h = 2166136261
  for (const ch of id + '|' + salt) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return (h % 100000) / 100000
}
/** a number 0..1 from two whole numbers, the same each time: an integer hash whose every bit turns on every bit of both (item 623: `unit`'s
 * string hash, given "weather8", "weather9" and on, came out alike for days one after another: a week's clouds, twelve days clear running,
 * rain on a tenth of the days for its 17%: the Tester window's 2,000 days) */
export function unit2(a: number, b: number) {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** (item 1117, the owner's 「有一些Bug，再還未營業前員工就應該得陸續先進店裡來忙一些前置作業。」: all of them walked in in the first few
 * seconds after the shop opened, none before) when each of the day's staff comes in, the shop not open yet (the game's minutes): one after
 * another through ARRIVE_FROM..ARRIVE_TO, in an order of the day's own, each in a slot of the window of their own and a little either way
 * in it (a quarter of a slot), so no two come in together; time for their getting ready before the doors open at 16:30. (Item 1237) those
 * in `first` before the rest, each lot in the day's own order: the floor's servers, the bar to wipe all along and a paper to lay at every
 * place before the doors open (half an hour's work for two); come in last, as they could, the doors opened on a bar half laid. (Item 1965) and those in `next` right after
 * them, the cook with the counter to set out and the soup to make, these two lots in by FIRST_BY however few are down for the early shift: one server and one cook, the cook came in at the very
 * minute the doors opened, and the first customers' orders waited an hour and more for them to be ready. (Item 1999) Those in `ahead` before everyone: the stock keeper, what the vans have
 * brought that afternoon stood by the front door to be carried in (one of the servers' lot, he was the sixth in, at seven past four, and the last of it was in at six to five).
 * (Item 1965 again) That cook (`next`) before all of them, in by COOK_BY, the rest from FLOOR_FROM as they were: third in, at his place between four and twenty past, he'd the counter's twenty-four minutes
 * of work, the soup's eight and the plates' ten before him, was at it still with the doors open, and went for the first customers' food at a quarter past five.
 * (Item 1977, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」) And `till`, on a manager's day: the counter's, in between those two, one after another in that order: someone
 * there by day to be handed the stock's order, and to sign for what comes (last in, as often as not, she sat down as the doors opened). Nobody else any later for them */
export const ARRIVE_FROM = 15 * 60 + 25
export const COOK_BY = 15 * 60 + 35
export const FLOOR_FROM = 15 * 60 + 40
export const ARRIVE_TO = 16 * 60 + 25
export const FIRST_BY = 16 * 60 + 5
export function arrivalsOf(ids: readonly string[], day: number, first?: ReadonlySet<string>, next?: ReadonlySet<string>, ahead?: ReadonlySet<string>, till: readonly string[] = []): Map<string, number> {
  const lead = (id: string) => (next?.has(id) ? -2 : ahead?.has(id) ? -1 : first?.has(id) ? 0 : 2), counter = till.filter((id) => ids.includes(id) && lead(id) === 2)
  const order = ids.filter((id) => !counter.includes(id)).sort((a, b) => lead(a) - lead(b) || unit(a, `arrive${day}`) - unit(b, `arrive${day}`) || (a < b ? -1 : 1))
  // (the kitchen's own, `c` of them, in a window of their own before the floor's)
  const c = order.filter((id) => lead(id) === -2).length, cook = (COOK_BY - ARRIVE_FROM) / Math.max(1, c)
  const even = (ARRIVE_TO - FLOOR_FROM) / Math.max(1, ids.length), n = next ? order.filter((id) => lead(id) < 2).length : 0
  // (the slots of the floor's early ones no longer than has them all in by FIRST_BY, the rest's over what's left of it)
  const early = n > 0 ? Math.min(even, (FIRST_BY - FLOOR_FROM) / n) : even, late = order.length > n ? (ARRIVE_TO - FLOOR_FROM - early * (n - c)) / (order.length - n) : early
  // (the counter's between the cook's window and the floor's, no more either way in it than keeps them clear of whoever's before and behind them)
  const between = (FLOOR_FROM - COOK_BY) / Math.max(2, counter.length)
  return new Map([...order.map((id, k): [string, number] => {
    const slot = k < c ? cook : k < n ? early : late, from = k < c ? ARRIVE_FROM + cook * k : FLOOR_FROM + (k < n ? early * (k - c) : early * (n - c) + late * (k - n))
    return [id, from + slot * 0.5 + (unit(id, `arriveJ${day}`) - 0.5) * slot * 0.5]
  }), ...counter.map((id, k): [string, number] => [id, COOK_BY + between * (k + 0.5) + (unit(id, `arriveJ${day}`) - 0.5) * 0.4])])
}
/** seconds each one finishes up for before they set off (a wipe of the counter, the last bowl to the sink, a stretch): 0.5 to 4 */
export const delayOf = (id: string, day = 0) => 0.5 + 3.5 * unit(id, `delay${day}`)
/** each one's own pace, 0.9 to 1.1 of everyone's */
export const paceOf = (id: string) => 0.9 + 0.2 * unit(id, 'pace')
/** the pause at the door, turned back to the room with a nod; then out of it, fading */
export const NOD_S = 0.6
/** (no quicker than this, however short the doorway: at 0.5 s, at ×2, they were gone in a quarter of a second) */
export const FADE_S = 1.1

/** how near one behind another comes: a body's width between their middles and a little (the world's metres), all but stopped there; how much
 * further back they start to slow (item 1393: 0.35 and 0.7 it was, and a body's 0.72 across: the next one home walked half into whoever was
 * stood at the door with their nod) */
const FOLLOW = { stop: 0.8, slow: 0.6, least: 0.05 }
/**
 * How fast to go for someone ahead on the way: `gap` how far they are, `ahead` how much they're in front (the cosine between the way
 * one's going and the way to them). Close in front: wait for them; a little further: fall back to keep a sociable distance; beside or
 * behind: as you were.
 */
export function yieldTo(gap: number, ahead: number) {
  if (ahead < 0.5) return 1
  return Math.min(1, Math.max(FOLLOW.least, (gap - FOLLOW.stop) / FOLLOW.slow))
}

/** the line for the `k`th of those speaking that day: the day's own place in the pool, and on from it, so no two say the same thing */
export const lineOf = <T>(pool: readonly T[], k: number, day = 0) => pool[(Math.floor(unit('lines', `${day}`) * pool.length) + k) % pool.length]

/** who speaks as the day ends or begins: one or two of those going (or coming), never more; the first, and a second now and then */
export function talkersOf(ids: readonly string[], day = 0) {
  const by = [...ids].sort((a, b) => unit(a, `talk${day}`) - unit(b, `talk${day}`))
  return by.slice(0, by.length > 1 && unit(by.join(), `two${day}`) < 0.5 ? 2 : 1)
}
