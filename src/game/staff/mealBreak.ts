/**
 * (Item 1975, the owner's 「基本工時為8H」: eight hours' work, the getting ready and the closing up in them, and a break in the middle) The break of a shift, as Japan's labour law has
 * it: at least 45 minutes in a day's work of over six hours, an hour in one of over eight (労働基準法第 34 条; 厚生労働省「休憩時間は法律で決まっていますか。」,
 * https://www.mhlw.go.jp/bunya/roudoukijun/faq_kijyunhou_13.html). They go out for something to eat, not paid from setting off till they're back at their place, and come in again: once
 * the busiest of the night's over, one at a time of the whole shop, with somebody in to stand in for them at the board or on the floor. Nobody to leave their place to, or no time left
 * with none of the others out: a bite where they are, and it's paid. Pure rules, and who's out now; those the shop wants in are its run's (app/domains/shopSim).
 */
import type { Role } from '@/data/staff'
import { keep } from '@/game/system/hotKeep'
import { CLOSE_AT } from '@/game/world/hours'
import { WALK_IN, type Span } from './shifts'

/** how long a break hours of that length are due: none up to six hours, 45 minutes over them, an hour over eight */
export const breakFor = ([from, to]: Span) => (to - from > 8 * 60 ? 60 : to - from > 6 * 60 ? 45 : 0)
/** whose place who can stand in for: the kitchen's two each other's, the floor's two; the stock room and the till do without for the while (the floor rings up), (item 2029) and the odd jobs
 * without a part-timer, as on a night with none. (He's nobody's to stand in for: he carries the food out with a server away, but there'd be none on the floor to seat them and ring them up) */
type Side = 'kitchen' | 'floor' | 'stock' | 'till' | 'odd'
const SIDE: Readonly<Record<Role, Side>> = { chef: 'kitchen', sous: 'kitchen', server: 'floor', part: 'odd', stock: 'stock', cashier: 'till', manager: 'till' }
const NEEDS_COVER: ReadonlySet<Side> = new Set<Side>(['kitchen', 'floor'])
/** not before the busiest of the night's over (22:00, rotaView's PEAK), but for the stock keeper, whom no customer waits for: from nine, back before the first of the others' (there's the
 * one way in and out: him coming in as a cook would go kept the cook 20 minutes); two hours at least of their work first, and an hour of it after; no more than so many out at once,
 * however late it's got */
export const BREAKS_FROM = 22 * 60, STOCK_FROM = 21 * 60, WORKED_FIRST = 2 * 60, BACK_BEFORE = 60, AWAY_MOST = 2
/** (item 2008: ten hours, not twelve, and there was no hour left for the manager's) but those who shut the shop work on an hour and more after the doors do, till the last customer's out: a
 * quarter of an hour before closing's soon enough for them. The manager's is in the last hour then, nobody more sat down in it, as it was in the last two of the twelve */
export const BACK_CLOSING = 15
const backBy = (s: Span) => s[1] - (s[1] >= CLOSE_AT + 1440 ? BACK_CLOSING : BACK_BEFORE)

type On = { id: string; role: Role }
const over = (a: Span, b: Span) => a[0] < b[1] && b[0] < a[1]
/** a place on the floor changing hands: the next one walks in once the one going home is out of the door, so there's nobody at it for about that long from the hour; and one back from
 * theirs is at their place again so much later than it says, what they were at finished first and the way in shared: whoever stands in for them is still in for that */
const FLOOR_SWAP = 45, BACK_LATE = 10
/** every time theirs could begin, five minutes apart: two hours of their work done and an hour of it left after, and, of a side somebody has to stand in for, one of its others in for all
 * of it. None: too short a shift, or nobody to leave their place to */
function startsOf(h: On, on: readonly On[], hours: ReadonlyMap<string, Span>): number[] {
  const s = hours.get(h.id), len = s ? breakFor(s) : 0, side = SIDE[h.role], out: number[] = []
  const cover = on.flatMap((o) => { const c = o.id !== h.id && SIDE[o.role] === side ? hours.get(o.id) : undefined; return c ? [c] : [] })
  const from = Math.max(side === 'stock' || side === 'odd' ? STOCK_FROM : BREAKS_FROM, (s?.[0] ?? 0) + WORKED_FIRST)
  if (s && len) for (let t = from; t + len <= backBy(s); t += 5) if (!NEEDS_COVER.has(side) || cover.some((c) => c[0] <= t && c[1] >= t + len + BACK_LATE)) out.push(t)
  return out
}
/**
 * When each of those in for a night has theirs (`hours`, who's in from when to when: rotaPlan's seatHours): whoever has the least time left to go in first, then who's on the latest, then
 * the kitchen's, each the first time that's nobody else's, and not as a place on the floor changes hands. A cook, a server, a cook: whoever stands in for the next one's been back a good
 * while, however late the one between them is. Not in it: none to have, or no time for it.
 *
 * (One at a time of all of them, not of each job. With one of the floor's out it's the cooks who clear the places between their own jobs, and with a cook out there's nobody to: a cook and
 * a server off together, twice over, and from half past ten till one there was one on the floor, four or five waiting for a seat and as many places dirty. The third server's put after the
 * third cook, whose night's the longer, and there was no time left for his with the two of them in the way of the shift's change at half past twelve: he'd gone at 23:30, the second cook
 * was back at 00:21 to go home at half past, and nobody sat down for an hour)
 *
 * (Item 2029) A part-timer's as the stock keeper's, from nine; with no time left that's nobody else's, at the same time as a cook's (the kitchen's two and the stock keeper's fill the night up
 * till his last hour), never a server's or the other part-timer's: somebody's there to clear the places
 */
export function breakPlan(on: readonly On[], hours: ReadonlyMap<string, Span>): Map<string, Span> {
  const out = new Map<string, Span>(), cooks: Span[] = []
  const taken = on.flatMap((o): Span[] => { const s = hours.get(o.id); return SIDE[o.role] === 'floor' && s && s[0] > BREAKS_FROM ? [[s[0], s[0] + FLOOR_SWAP]] : [] })
  const due = on.flatMap((h, k) => { const s = hours.get(h.id), from = startsOf(h, on, hours); return s && from.length ? [{ id: h.id, k, from, last: from[from.length - 1], end: s[1], len: breakFor(s), side: SIDE[h.role] }] : [] })
    .sort((a, b) => a.last - b.last || b.end - a.end || Number(b.side === 'kitchen') - Number(a.side === 'kitchen') || a.k - b.k)
  for (const h of due) {
    const clear = (x: number, but?: readonly Span[]) => !taken.some((b) => !but?.includes(b) && over([x, x + h.len], b))
    const t = h.from.find((x) => clear(x)) ?? (h.side === 'odd' ? h.from.find((x) => clear(x, cooks)) : undefined)
    if (t === undefined) continue
    const its: Span = [t, t + h.len]
    taken.push(its)
    if (h.side === 'kitchen') cooks.push(its)
    out.set(h.id, its)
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
/** who's out on their break just now, and who's had theirs (or worked through it) this business day; when theirs is over, of those not back at their place yet */
export type BreakBook = { day: number; out: Map<string, OnBreak>; had: Set<string>; ends?: Map<string, number> }
export const BREAKS = keep<BreakBook>(import.meta.hot, 'BREAKS', { day: -1, out: new Map(), had: new Set() })
/** whether one of the staff's out on their break just now, or finishing what they're at to go, their shift not done */
export const onBreak = (id: string) => BREAKS.out.has(id)
/** whether one of them has set off on it: not paid from then */
export const resting = (id: string) => BREAKS.out.get(id)?.left !== undefined
/** since when one who's off on theirs is paid again by `now`: it's the 45 minutes, or the hour, that isn't, and no more than that. Kept past it by the others in the one way in, or a crowd
 * at the door (a manager's hour was 114 minutes with nothing paid for them), that's the shop's to pay; for so long after at the most. None: not over yet, back at their place, or sent home */
export function paidAgain(id: string, now: number, book: BreakBook = BREAKS) {
  const over = book.ends?.get(id)
  return over !== undefined && now > over && now < over + LATE_PAID ? over : undefined
}
const LATE_PAID = 60
/** whether one coming in at the door on business day `day` is back from theirs, not in for the day */
export const backFromBreak = (id: string, day: number) => BREAKS.day === day && BREAKS.had.has(id) && !BREAKS.out.has(id)
/** how long one told to go has to get away from what they're at in, or they work on through it */
export const BREAK_HELD = 40
/** a cook's told so long before their time, the one before them on the way in at the latest: an order fetched and skewered, or what's on the stove, first (a quarter of an hour and more, a
 * server's few minutes). Told on the hour, the third cook was away at six past midnight, and in again at six past one, the second's shift over since half past twelve */
export const WIND_UP = 15
/** out of the door so long at the least, however long their way there was */
export const OUT_LEAST = 8
/** past the last time theirs could begin: they wait so long yet for whoever's out to be back at their place, and go till so long after it, not later. (Looked at every minute or so of the
 * game's, three at its quickest. Busy or not: it's as busy from the opening till closing time but for the odd ten minutes; put off for that, two of seven had a break at all, and with
 * twenty minutes' wait at the most each ran into the next one's) */
export const LAST_WAIT = 6, LAST_GO = 12
/** where one of them is: in at their place, on their way out, out of the door, in through it on their way to their place; or not in yet, outside it still too */
export type Seen = 'in' | 'going' | 'out' | 'coming' | 'else'
/**
 * A look at them at `now` (the game's minutes from day 0) of business day `day`: `on` who's down for the night, `hours` from when to when, `plan` breakPlan's for them, `at` where each
 * is. Off for it: those due, in the shop, someone in to stand in for them till they're back, not two out already; and, for as long as they could still go after, once everyone else is at
 * their place, back from theirs or in for their shift (for a cook, who's a while yet at it, in through the door will do: a cook with nothing in hand told while the stock keeper was still
 * outside it was off at once, and she stood out there twenty minutes till he'd gone by); not with their own shift all but done (worked through, and
 * paid). Back: called in as long before it's over as the way in is (WALK_IN), so they're at their place again as it ends; or they couldn't get away, in good time for whoever stands in for
 * them to go home. True if anyone's off or back
 */
export function breaksNow(book: BreakBook, on: readonly On[], hours: ReadonlyMap<string, Span>, plan: ReadonlyMap<string, Span>, now: number, day: number, at: (id: string) => Seen): boolean {
  let changed = false
  if (book.day !== day) { book.day = day; changed = book.out.size > 0; book.out.clear(); book.had.clear(); book.ends?.clear() }
  const from0 = day * 1440, done = (id: string) => from0 + (hours.get(id)?.[1] ?? 0)
  /** whether their place is seen to till `till`: another of the kitchen's, or of the floor's, in, whose shift isn't done by then */
  const covered = (who: On, till: number) => !NEEDS_COVER.has(SIDE[who.role]) || on.some((o) => o.id !== who.id && SIDE[o.role] === SIDE[who.role] && at(o.id) === 'in' && till <= done(o.id))
  for (const [id, b] of book.out) {
    const seen = at(id), who = on.find((h) => h.id === id)
    if (seen === 'going' || seen === 'out') b.left ??= now
    if (seen === 'out') b.out ??= now
    if (b.left !== undefined) (book.ends ??= new Map()).set(id, b.left + b.len)
    const over = b.left === undefined ? seen === 'in' && (now >= b.due + BREAK_HELD || (!!who && !covered(who, now + b.len))) : b.out !== undefined && now >= Math.max(b.left + b.len - WALK_IN, b.out + OUT_LEAST)
    if (over || !who) { book.out.delete(id); changed = true }
  }
  for (const id of [...(book.ends?.keys() ?? [])]) if (!book.out.has(id) && (at(id) === 'in' || !on.some((h) => h.id === id))) book.ends!.delete(id)
  const away = (o: On) => book.out.has(o.id) || (book.had.has(o.id) && at(o.id) !== 'in' && now < done(o.id))
  // (or their hours begun and not in yet: whoever they take the place of is still on his way home)
  const missed = (o: On) => away(o) || (hours.has(o.id) && now >= from0 + hours.get(o.id)![0] && now < done(o.id) && at(o.id) !== 'in')
  for (const [id, [from, to]] of plan) {
    const who = on.find((h) => h.id === id), wind = who && SIDE[who.role] === 'kitchen' ? WIND_UP : 0, len = to - from
    if (book.had.has(id) || !who || now < from0 + from - wind) continue
    if (now + len > from0 + backBy(hours.get(id) ?? [0, 0]) + LAST_GO) { book.had.add(id); continue }
    const others = on.filter((o) => o.id !== id)
    if (at(id) !== 'in' || book.out.size >= AWAY_MOST || others.some((o) => SIDE[o.role] === SIDE[who.role] && away(o)) || !covered(who, now + wind + len)) continue
    const last = from0 + (startsOf(who, on, hours).at(-1) ?? from) - wind
    // (item 2029: a part-timer with one of the cooks out, as his time may be planned)
    if (now < last + LAST_WAIT && others.some((o) => missed(o) && !(wind && at(o.id) === 'coming') && !(SIDE[who.role] === 'odd' && SIDE[o.role] === 'kitchen'))) continue
    book.had.add(id); book.out.set(id, { due: now, len }); changed = true
  }
  return changed
}
