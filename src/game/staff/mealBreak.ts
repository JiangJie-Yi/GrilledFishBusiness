/**
 * (Item 1975, the owner's 「基本工時為8H」: eight hours' work, the getting ready and the closing up in them, and a break in the middle) The break of a shift, as Japan's labour law has
 * it: at least 45 minutes in a day's work of over six hours, an hour in one of over eight (労働基準法第 34 条; 厚生労働省「休憩時間は法律で決まっていますか。」,
 * https://www.mhlw.go.jp/bunya/roudoukijun/faq_kijyunhou_13.html). They go out for something to eat, not paid from setting off till they're back at their place, and come in again: once
 * the busiest of the night's over, one at a time of those who stand in for each other (the kitchen's two, the floor's two), no more than two of the shop out at once, and the kitchen's
 * and the till's while the floor has all of its own as far as there's the time for it. Alone at the board or on the floor there's nobody to leave it to: a bite where they are, and it's
 * paid. In the middle of a rush they go a little later, not never. Pure rules, and who's out now; those the shop wants in are its run's (app/domains/shopSim).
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
/** how many minutes two stretches have together */
const both = (a: Span, b: Span) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]))
/**
 * The sides better not a hand short at once: with one of the floor's out, the kitchen's clear the places between their own jobs, and whoever's at the till rings everyone up; the stock
 * room's one is missed by neither. (Measured over a whole night: a cook and one of the floor's off together, twice over, and from half past ten till one there was one on the floor, with
 * four or five waiting for a seat and as many places still to be cleared)
 */
const minds = (a: Side, b: Side) => a !== b && (a === 'floor' || b === 'floor') && a !== 'stock' && b !== 'stock'
/** a place on the floor changing hands: the next one walks in once the one going home is out of the door, so there's nobody at it for about that long from the hour; and one back from
 * theirs is at their place again so much later than it says, what they were at finished first and the way in shared: whoever stands in for them is still in for that */
const FLOOR_SWAP = 45, BACK_LATE = 10
/** every time theirs could begin, five minutes apart: two hours of their work done and an hour of it left after, and, of a side somebody has to stand in for, one of its others in for all
 * of it. None: too short a shift, or nobody to leave their place to */
function startsOf(h: On, on: readonly On[], hours: ReadonlyMap<string, Span>): number[] {
  const s = hours.get(h.id), len = s ? breakFor(s) : 0, side = SIDE[h.role], out: number[] = []
  const cover = on.flatMap((o) => { const c = o.id !== h.id && SIDE[o.role] === side ? hours.get(o.id) : undefined; return c ? [c] : [] })
  if (s && len) for (let t = Math.max(BREAKS_FROM, s[0] + WORKED_FIRST); t + len <= s[1] - BACK_BEFORE; t += 5) if (!NEEDS_COVER.has(side) || cover.some((c) => c[0] <= t && c[1] >= t + len + BACK_LATE)) out.push(t)
  return out
}
/** when each of those in for a night has theirs (`hours`, who's in from when to when: rotaPlan's seatHours): whoever has the least time left to go in first, each at the earliest that
 * leaves the floor and those who help it short together the least. Not in it: none to have, or no time for it */
export function breakPlan(on: readonly On[], hours: ReadonlyMap<string, Span>): Map<string, Span> {
  const out = new Map<string, Span>()
  const swaps = on.flatMap((o): Span[] => { const s = hours.get(o.id); return SIDE[o.role] === 'floor' && s && s[0] > BREAKS_FROM ? [[s[0], s[0] + FLOOR_SWAP]] : [] })
  const due = on.flatMap((h, k) => { const from = startsOf(h, on, hours); return from.length ? [{ ...h, k, from, last: from[from.length - 1], len: breakFor(hours.get(h.id)!), side: SIDE[h.role] }] : [] })
    .sort((a, b) => a.last - b.last || Number(b.side === 'floor') - Number(a.side === 'floor') || Number(NEEDS_COVER.has(b.side)) - Number(NEEDS_COVER.has(a.side)) || a.k - b.k)
  for (const h of due) {
    const others = due.flatMap((o) => { const b = out.get(o.id); return b ? [{ side: o.side, b }] : [] })
    let best: Span | null = null, least = Infinity
    for (const t of h.from) {
      const mine: Span = [t, t + h.len]
      if (others.some((o) => o.side === h.side && over([t - BREAK_APART, t + h.len + BREAK_APART], o.b)) || others.filter((o) => over(mine, o.b)).length >= AWAY_MOST) continue
      const short = others.reduce((n, o) => n + (minds(o.side, h.side) ? both(mine, o.b) : 0), 0) + (minds('floor', h.side) ? swaps.reduce((n, s) => n + both(mine, s), 0) : 0)
      if (short < least) { least = short; best = mine }
    }
    if (best) out.set(h.id, best)
  }
  return out
}

/** how long one whose hours are up stays on at the most for another of the kitchen's or the floor's to be in at their place */
export const STAY_MOST = 20
/** whether one whose hours are just up stays on (`now`, the business night's minutes): the others of the kitchen's, or of the floor's, whose own aren't are all still on their way in,
 * back from a break a few minutes late or in for their shift, and there'd be nobody at the board, or on the floor. None left to come, they go */
export function staysTill(h: On, on: readonly On[], hours: ReadonlyMap<string, Span>, now: number, at: (id: string) => Seen): boolean {
  const side = SIDE[h.role], s = hours.get(h.id)
  if (!s || !NEEDS_COVER.has(side) || now < s[1] || now >= s[1] + STAY_MOST || at(h.id) !== 'in') return false
  const next = on.filter((o) => { const t = o.id !== h.id && SIDE[o.role] === side ? hours.get(o.id) : undefined; return !!t && t[0] <= now && now < t[1] })
  return next.length > 0 && !next.some((o) => at(o.id) === 'in')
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
/** out of the door so long at the least, however long their way there was; how much waiting on the staff (rushPace's shopBusy, 0..1) is the middle of a rush, and how long one due, with
 * time enough to go later, waits for the end of it: measured over a whole night, it's that busy from the opening till closing time but for the odd ten minutes, and only two of the seven
 * had a break at all */
export const OUT_LEAST = 8, TOO_BUSY = 0.85, BUSY_HELD = 20
/** this long before the last they could go in they go, waiting for nobody back any more: a look at them every minute or so of the game's, three at its quickest */
export const LAST_LOOK = 6
/** where one of them is: in at their place, on their way out, out of the door; or on their way in, or not in yet */
export type Seen = 'in' | 'going' | 'out' | 'else'
/**
 * A look at them at `now` (the game's minutes from day 0) of business day `day`: `on` who's down for the night, `hours` from when to when, `plan` breakPlan's for them, `at` where each
 * is, `busy` how much is waiting on them all. Off for it: those due, in the shop, someone in to stand in for them till they're back, not two out already; and, for as long as they
 * could still go after, once everyone before them is back at their place, the floor and those who help it all at theirs, and it's not the middle of a rush; not with their own shift all
 * but done (worked through, and paid). Back: called in as long before it's over as the way in is (WALK_IN), so they're at their place again as it ends; or they couldn't get away. True
 * if anyone's off or back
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
  const from0 = day * 1440, done = (id: string) => from0 + (hours.get(id)?.[1] ?? 0)
  const away = (o: On) => book.out.has(o.id) || (book.had.has(o.id) && at(o.id) !== 'in' && now < done(o.id))
  // (or their hours begun and not in yet: whoever they take the place of is still on his way home)
  const missed = (o: On) => away(o) || (hours.has(o.id) && now >= from0 + hours.get(o.id)![0] && now < done(o.id) && at(o.id) !== 'in')
  for (const [id, [from, to]] of plan) {
    const due = from0 + from, len = to - from, who = on.find((h) => h.id === id)
    if (book.had.has(id) || !who || now < due) continue
    if (now + len > done(id) - BACK_BEFORE) { book.had.add(id); continue }
    const side = SIDE[who.role], others = on.filter((o) => o.id !== id), mine = others.filter((o) => SIDE[o.role] === side)
    if (at(id) !== 'in' || book.out.size >= AWAY_MOST || mine.some(away)) continue
    if (NEEDS_COVER.has(side) && !mine.some((o) => at(o.id) === 'in' && now + len <= done(o.id))) continue
    const last = from0 + (startsOf(who, on, hours).at(-1) ?? from) - LAST_LOOK
    if (now < last && (others.filter(away).length >= AWAY_MOST || others.some((o) => minds(SIDE[o.role], side) && missed(o)) || (busy > TOO_BUSY && side !== 'stock' && now < Math.min(due + BUSY_HELD, last - len)))) continue
    book.had.add(id); book.out.set(id, { due: now, len }); changed = true
  }
  return changed
}
