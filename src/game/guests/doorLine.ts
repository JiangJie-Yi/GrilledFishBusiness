// (item 2022, the owner's 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」) The line outside the front door. The next one to come in had been kept unseen out in the street till whoever was at the door
// was in; now they're seen: walked up behind them, stood there a body's length back, and up a place as the line goes in. Only where they're drawn: when each comes in at the door is as it was (their
// own walk's begun as before, and takes them on from their place in the line as it gets that far). Out there they're on the road's edge: a supplier's truck can't get by (game/stock/vanHorn).
// Pure (BDD `door-line`); walked by GuestBar3D, the first of the evening made by Roasting.
import { OPEN_AT } from '@/game/world/hours'

/** how far one stands behind the other, and with their umbrellas up; no more than so many of them out there (the next would be off the ground's edge) */
export const LINE = { gap: 0.6, wet: 0.75, most: 2 } as const

/** how far along their way in the `k`th in line stands (1: right behind whoever's at the door, stopped `stop` along it); null: no room for them out there yet */
export const placeInLine = (k: number, stop: number, wet: boolean) => (k >= 1 && k <= LINE.most ? Math.max(0, stop - k * (wet ? LINE.wet : LINE.gap)) : null)
/** whether one come before them's still in it: their own walk (`t` of it) not begun, or not come as far as their place in it yet (`line`). (Let out of it as their walk began, the next one walked up
 * into them) */
export const stillInLine = (t: number, line: number | undefined) => t === 0 || line !== undefined
/** whether they wait for one of the staff in the doorway, on their way in or out (or the truck going by) before they set out: nowhere to be seen yet (`drawn` how far along they were), or stood in line.
 * Once off up to the door they go on, and take turns there. (Seen in line they set out as whoever's before them was in, up to the door in the face of one coming out of it with his arms full) */
export const waitsForStaff = (drawn: number | undefined, line: number | undefined) => !drawn || line !== undefined
/** how far up to it they've come this frame, `step` walked (undefined: not to be seen yet): up to their place, never back from where they stand */
export function lineUp(at: number | undefined, place: number | null, step: number): number | undefined {
  if (place === null) return at
  return at === undefined ? Math.min(place, step) : Math.max(at, Math.min(place, at + step))
}
/** the first few of the evening, stood waiting for it to open: how many on a dry day at the least and the most, on a wet one, and how far apart they come (s); only as the day's opened, not hours
 * later by hand. They'd have come in its first hour or so anyway: together, and a line at the door as it opens (the last van of the getting ready about to go off, often as not) */
export const OPENS_WITH = { dry: [3, 4], wet: 1, gap: 1.2, within: 12, by: 20 } as const
export function opensWith(day: number, minute: number, wet: boolean): number {
  if (minute < OPEN_AT || minute > OPEN_AT + OPENS_WITH.by) return 0
  return wet ? OPENS_WITH.wet : OPENS_WITH.dry[day % 3 ? 1 : 0]
}
/** ... and nobody the more for it by the end of the evening: all but the first of them came early, and for as many after them it's twice as long till the next (`left` of them still to come, `early`
 * of those still to be made up for) */
export type Openers = { left: number; early: number }
export const openersOf = (n: number): Openers => ({ left: n, early: Math.max(0, n - 1) })
export const gapAfter = (o: Openers) => (o.early > 0 ? 2 : 1)
/** so many of them come in */
export function cameIn(o: Openers, n: number) { if (o.left > 0) o.left = Math.max(0, o.left - n); else o.early = Math.max(0, o.early - n) }
/**
 * (Item 2045) Everyone on their way in at it from the street, whichever they are (to a stool, to the bench, for their bag), in the order they came, till they're in: one line for them all. Only those for a
 * stool had stood in one: those for the bench and for their bag walked up through them, and stood at the door in whoever was there. `off`: their own walk begun; `line`: stood in it all the same, till that's
 * come as far, or not to be seen yet (stillInLine); `d`: how far along they're drawn; `n`: who came first
 */
export type Comers = { n: number; by: Map<number, { n: number; off: boolean; line: boolean; d: number; heard: number }> }
export const comers = (): Comers => ({ n: 0, by: new Map() })
/** seconds not heard of: gone some other way (the shop shut, given up) */
const GONE = 1.5
/** this one's still on their way to it, this frame (`now`, s): their own walk `t` of it, their place in line, where they're drawn */
export function comes(c: Comers, id: number, t: number, line: number | undefined, d: number, now: number) {
  const me = c.by.get(id), off = t > 0, still = stillInLine(t, line)
  if (me) { me.off = off; me.line = still; me.d = d; me.heard = now } else c.by.set(id, { n: ++c.n, off, line: still, d, heard: now })
}
/** in at it */
export const inNow = (c: Comers, id: number) => { c.by.delete(id) }
/** whether one in line (or just come) still waits for somebody: one already on their way up to it, or one come before them who isn't in yet (`first`: not for these: they've waited beside the door till there
 * was room for them in there, and go in before the line) */
export function waitsInLine(c: Comers, id: number, now: number, first = false): boolean {
  const mine = c.by.get(id)?.n ?? Infinity
  let waits = false
  for (const [k, o] of c.by) {
    if (k === id) continue
    if (now - o.heard > GONE) c.by.delete(k)
    else if (o.off || (!first && o.n < mine)) waits = true
  }
  return waits
}
/** ... and their place in it meanwhile (`stop`, `wet`: placeInLine's): a body's length behind whoever's before them as they walk up it, too. null: no room for them yet (two come at the same moment walked
 * up in one another) */
export function placeBehind(c: Comers, id: number, stop: number, wet: boolean): number | null {
  const mine = c.by.get(id)?.n ?? Infinity
  let k = 1, far = Infinity
  for (const [i, o] of c.by) if (i !== id && (o.off || o.n < mine)) { if (o.line) k++; far = Math.min(far, o.d) }
  const place = placeInLine(k, stop, wet), by = far - (wet ? LINE.wet : LINE.gap)
  return place === null || by <= 0 ? null : Math.min(place, by)
}
/** where they're drawn along it: in their place, till their own walk (`own`) has come that far */
export const drawnAlong = (own: number, line: number | undefined) => (line === undefined ? own : Math.max(own, line))
