/**
 * (Item 1975, the owner's 「基本工時為8H」: eight hours' work, the getting ready and the closing up in them, and a break in the middle) The break of a shift, as Japan's labour law has
 * it: at least 45 minutes in a day's work of over six hours, an hour in one of over eight (労働基準法第 34 条; 厚生労働省「休憩時間は法律で決まっていますか。」,
 * https://www.mhlw.go.jp/bunya/roudoukijun/faq_kijyunhou_13.html). They go out for something to eat, not paid from setting off till they're back at their place, and come in again: once
 * the busiest of the night's over, one at a time of those who stand in for each other (the kitchen's two, the floor's two), no more than two of the shop out at once. Alone at the board
 * or on the floor there's nobody to leave it to: a bite where they are, and it's paid. In the middle of a rush they go a little later, not never. Pure rules, and who's out now;
 * those the shop wants in are its run's (app/domains/shopSim).
 */
import type { Role } from '@/data/staff'
import { keep } from '@/game/system/hotKeep'
import { WALK_IN, type Span } from './shifts'

/** how long a break hours of that length are due: none up to six hours, 45 minutes over them, an hour over eight */
export const breakFor = ([from, to]: Span) => (to - from > 8 * 60 ? 60 : to - from > 6 * 60 ? 45 : 0)
/** whose place who can stand in for: the kitchen's two each other's, the floor's two; the stock room and the till do without for the while (the floor rings up) */
type Side = 'kitchen' | 'floor' | 'stock' | 'till'
const SIDE: Readonly<Record<Role, Side>> = { chef: 'kitchen', sous: 'kitchen', server: 'floor', stock: 'stock', cashier: 'till', manager: 'till' }
const NEEDS_COVER: ReadonlySet<Side> = new Set<Side>(['kitchen', 'floor'])
/** not before the busiest of the night's over (22:00, rotaView's PEAK); two hours at least of their work first, and an hour of it after; no more than so many out at once; so
 * long between one of a side in again and the next off */
export const BREAKS_FROM = 22 * 60, WORKED_FIRST = 2 * 60, BACK_BEFORE = 60, AWAY_MOST = 2, BREAK_APART = 5

type On = { id: string; role: Role }
const over = (a: Span, b: Span) => a[0] < b[1] && b[0] < a[1]
/** when each of those in for a night has theirs (`hours`, who's in from when to when: rotaPlan's seatHours): the ones whose place has to be stood in for first, the first in the
 * first out. Not in it: too short a shift, or nobody to leave their place to */
export function breakPlan(on: readonly On[], hours: ReadonlyMap<string, Span>): Map<string, Span> {
  const out = new Map<string, Span>()
  const due = on.flatMap((h, k) => { const s = hours.get(h.id), len = s ? breakFor(s) : 0; return s && len ? [{ ...h, k, s, len, side: SIDE[h.role] }] : [] })
    .sort((a, b) => Number(NEEDS_COVER.has(b.side)) - Number(NEEDS_COVER.has(a.side)) || a.s[0] - b.s[0] || a.k - b.k)
  for (const h of due) for (let t = Math.max(BREAKS_FROM, h.s[0] + WORKED_FIRST); t + h.len <= h.s[1] - BACK_BEFORE; t += 5) {
    const mine: Span = [t, t + h.len], others = on.filter((o) => o.id !== h.id && hours.has(o.id)), side = others.filter((o) => SIDE[o.role] === h.side)
    if (side.some((o) => { const b = out.get(o.id); return !!b && over([mine[0] - BREAK_APART, mine[1] + BREAK_APART], b) })) continue
    if ([...out.values()].filter((b) => over(mine, b)).length >= AWAY_MOST) continue
    if (NEEDS_COVER.has(h.side) && !side.some((o) => { const s = hours.get(o.id)!; return s[0] <= mine[0] && s[1] >= mine[1] })) continue
    out.set(h.id, mine)
    break
  }
  return out
}

/** one out on theirs: when it was due, how long it is, when they set off from their place (the game's minutes; none yet: finishing what they're at) and when they were out of the door;
 * `said`, that they've said they're off (the shop's) */
export type OnBreak = { due: number; len: number; left?: number; out?: number; said?: boolean }
/** who's out on their break just now, and who's had theirs (or worked through it) this business day */
export type BreakBook = { day: number; out: Map<string, OnBreak>; had: Set<string> }
export const BREAKS = keep<BreakBook>(import.meta.hot, 'BREAKS', { day: -1, out: new Map(), had: new Set() })
/** whether one of the staff's out on their break just now, or finishing what they're at to go, their shift not done */
export const onBreak = (id: string) => BREAKS.out.has(id)
/** whether one of them has set off on it: not paid from then */
export const resting = (id: string) => BREAKS.out.get(id)?.left !== undefined
/** whether one coming in at the door on business day `day` is back from theirs, not in for the day */
export const backFromBreak = (id: string, day: number) => BREAKS.day === day && BREAKS.had.has(id) && !BREAKS.out.has(id)
/** how long one told to go has to get away from what they're at in, or they work on through it */
export const BREAK_HELD = 40
/** out of the door so long at the least, however long their way there was; how much waiting on the staff (rushPace's shopBusy, 0..1) is the middle of a rush, and how long one due waits
 * for the end of it: measured over a whole night, it's that busy from the opening till closing time but for the odd ten minutes, and only two of the seven had a break at all */
export const OUT_LEAST = 8, TOO_BUSY = 0.85, BUSY_HELD = 20
/** where one of them is: in at their place, on their way out, out of the door; or on their way in, or not in yet */
export type Seen = 'in' | 'going' | 'out' | 'else'
/**
 * A look at them at `now` (the game's minutes from day 0) of business day `day`: `on` who's down for the night, `hours` from when to when, `plan` breakPlan's for them, `at` where each
 * is, `busy` how much is waiting on them all. Off for it: those due, in the shop, someone in to stand in for them till they're back, not two out already, and not in the middle of a
 * rush, for a while; not with their own shift all but done (worked through, and paid). Back: called in as long before it's over as the way in is (WALK_IN), so they're at their place
 * again as it ends; or they couldn't get away. True if anyone's off or back
 */
export function breaksNow(book: BreakBook, on: readonly On[], hours: ReadonlyMap<string, Span>, plan: ReadonlyMap<string, Span>, now: number, day: number, at: (id: string) => Seen,
  busy = 0): boolean {
  let changed = false
  if (book.day !== day) { book.day = day; changed = book.out.size > 0; book.out.clear(); book.had.clear() }
  for (const [id, b] of book.out) {
    const seen = at(id)
    if (seen === 'going' || seen === 'out') b.left ??= now
    if (seen === 'out') b.out ??= now
    const over = b.left === undefined ? seen === 'in' && now >= b.due + BREAK_HELD : b.out !== undefined && now >= Math.max(b.left + b.len - WALK_IN, b.out + OUT_LEAST)
    if (over || !on.some((h) => h.id === id)) { book.out.delete(id); changed = true }
  }
  for (const [id, [from, to]] of plan) {
    const due = day * 1440 + from, len = to - from, who = on.find((h) => h.id === id), done = (h: string) => day * 1440 + (hours.get(h)?.[1] ?? 0)
    if (book.had.has(id) || !who || now < due) continue
    if (now + len > done(id) - BACK_BEFORE) { book.had.add(id); continue }
    if (busy > TOO_BUSY && now < due + BUSY_HELD) continue
    const side = SIDE[who.role], others = on.filter((o) => o.id !== id && SIDE[o.role] === side)
    if (at(id) !== 'in' || book.out.size >= AWAY_MOST || others.some((o) => book.out.has(o.id))) continue
    if (NEEDS_COVER.has(side) && !others.some((o) => at(o.id) === 'in' && now + len <= done(o.id))) continue
    book.had.add(id); book.out.set(id, { due: now, len }); changed = true
  }
  return changed
}
