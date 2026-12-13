// Who at the counter does what (item 1409, the owner's 「櫃台總共可以雇用兩位。」「收銀員還有任務就是接電話外帶及外送平台的訂單。」): one there does it
// all; with two, one's on the register and one on the tablet. Rules kept out of the 3D so they can be tested.
import type { Shift } from './shifts'

/** the most at the counter on a shift, and how many the one-click hiring and the auto-run take on (the second's the player's to take on) */
export const COUNTER_MAX = 2, COUNTER_WANT = 1

// (Item 1549, the owner's 「我看都有個"掌櫃"在處理進貨事宜，也算個職位是老闆的副手，上班時會在在收銀檯副位幫忙。」) The counter's two places are its cashiers'
// and the manager's (掌櫃) together: two a shift in all, as the owner had it (「櫃台總共可以雇用兩位。」). Beside a cashier he's on the stool, its jobs his (the
// cards, the phone, the bags, the tablet); alone at the counter, in the chair, all of it his (a server called round to the register with him sat by it
// would be no shop's way).
/** whether a job's at the counter */
export const atCounter = (role: string) => role === 'cashier' || role === 'manager'
/** the place one new to the counter takes (0 the chair, 1 the stool), those taken (`taken`) and whether a cashier's on the day's list: the manager the
 * stool beside a cashier, else the chair; a cashier the chair, else the stool; null, none free */
export function counterPlaceFor(role: string, taken: ReadonlySet<number>, cashierOn: boolean): number | null {
  for (const p of role === 'manager' && cashierOn ? [1, 0] : [0, 1]) if (p < COUNTER_MAX && !taken.has(p)) return p
  return null
}
/** the counter's places for those on it today from the start (any others among `ms` passed over): the first cashier, the manager, any other cashier, each
 * as counterPlaceFor has it; one with no place left (a second cashier on the manager's shift: the rota won't have it, counterFits) has none */
export function counterPlaces(ms: readonly { id: string; role: string }[]): Map<string, number> {
  const cs = ms.filter((m) => m.role === 'cashier'), out = new Map<string, number>(), taken = new Set<number>()
  for (const m of [...cs.slice(0, 1), ...ms.filter((x) => x.role === 'manager'), ...cs.slice(1)]) {
    const p = counterPlaceFor(m.role, taken, cs.length > 0)
    if (p === null) continue
    out.set(m.id, p)
    taken.add(p)
  }
  return out
}
/** those of them at the counter (ids) in the order they're given their places, the chair's first (chairFirst's `ids`) */
export const counterOrder = (ms: readonly { id: string; role: string }[]) => [...counterPlaces(ms)].sort((a, b) => a[1] - b[1]).map(([id]) => id)
/** how many of those hired (`hands`, with their shifts) work at the counter on shift `k` */
export const counterOn = (hands: readonly { role: string; shift?: Shift }[], k: 'A' | 'B') =>
  hands.filter((h) => atCounter(h.role) && ((h.shift ?? 'A') === k || h.shift === 'both')).length
/** whether one more at the counter fits on `shift` (on each of the two, both), those hired already (`hands`, not them themselves) */
export const counterFits = (hands: readonly { role: string; shift?: Shift }[], shift: Shift) =>
  (shift === 'both' ? (['A', 'B'] as const) : [shift]).every((k) => counterOn(hands, k) < COUNTER_MAX)
/** the shift one new at the counter goes on, those hired already (`hands`) and the one of A, B short of their own job (`short`): the manager on both (the
 * owner's deputy, in every day) where there's room on both, else `short`, else the other; null, there's room on neither */
export function counterShift(role: string, hands: readonly { role: string; shift?: Shift }[], short: 'A' | 'B'): Shift | null {
  const other: Shift = short === 'A' ? 'B' : 'A'
  const tries: Shift[] = role === 'manager' ? ['both', short, other] : [short, other]
  return tries.find((s) => counterFits(hands, s)) ?? null
}
/** (item 1549) how many a shift the rota's made out for of a job (`max` its places a shift), `managers` the managers taken on: the cashiers one fewer
 * beside the manager (he's on both, the one of his job: shifts' arrange), the rest as they were */
export const shiftRoom = (role: string, max: number, managers: number) => (role === 'cashier' ? Math.max(0, max - Math.min(1, managers)) : max)
/** whether one more of a job at the counter can be taken on, those hired (`hands`): there's room for them on a shift (counterShift) */
export const counterRoom = (role: string, hands: readonly { role: string; shift?: Shift }[]) => counterShift(role, hands, 'A') !== null
/** the counter's two places, as they're filled: the chair behind the register, and the low stool along from it behind the tablet */
export type CounterSeat = 'chair' | 'stool'
export const COUNTER_SEATS: readonly CounterSeat[] = ['chair', 'stool']
/** what there's to do at the counter: cash into the register and the change; a card on the reader and its invoice; the phone (a takeaway rung
 * in, a delivery app's order); a takeaway's bag over the till */
export type CounterJob = 'cash' | 'card' | 'phone' | 'bag'
/** whose it is: one in the chair does it all; with someone on the stool (`stool`), by the tablet at the counter's open end, the cards, the phone and the
 * bags are theirs (handed out at that end, game/guests/bagGive: the chair's turned for one with them there, its hands and the bag went through them), the
 * money the chair's */
export const seatFor = (job: CounterJob, stool: boolean): CounterSeat => (stool && job !== 'cash' ? 'stool' : 'chair')
/** whether whose it is is sat there: if not, it waits for someone called round to stand in at the register */
export const manned = (job: CounterJob, chair: boolean, stool: boolean) => (seatFor(job, stool) === 'stool' ? stool : chair)
/** how long a payment takes with so many at the counter (×): with two, one's ringing up while the other does the rest of it */
export const PAY_TWO = 0.8
export const payPace = (crew: number) => (crew >= COUNTER_MAX ? PAY_TWO : 1)

/** getting onto the stool from beside it (`k`, 0 stood by it .. 1 sat; off it the other way round): how far up, then how far over onto it */
export const sideUp = (k: number) => ease(0, 0.62, k)
export const sideOver = (k: number) => ease(0.36, 1, k)
/** the chair's in before the stool's (its way's behind the stool, no wider than one): of the day's times to come in (`at`), those of the counter's
 * (`ids`, as they're given their places) in that order */
export function chairFirst(at: Map<string, number>, ids: readonly string[]) {
  const mine = ids.filter((id) => at.has(id)), times = mine.map((id) => at.get(id)!).sort((a, b) => a - b)
  mine.forEach((id, k) => { at.set(id, times[k]) })
  return at
}

/**
 * The one on the stool with nobody's card to take, at the tablet (the game's seconds): their hand out to it, a few touches of its screen, and back
 * (`spell`: how many, and how long they rest after it; before the doors open, setting the day's menu up on it, hardly a rest between)
 */
export const TABLET = { out: 0.55, touch: 0.6, back: 0.55, least: 3, more: 3, rest: [6, 6], prep: [0.8, 1.4] } as const
export const spellOf = (r: () => number, prep: boolean) => {
  const n = TABLET.least + Math.floor(r() * TABLET.more), [least, more] = prep ? TABLET.prep : TABLET.rest
  return { n, rest: least + r() * more }
}
/** where they are in a spell of `n` touches, `t` into it: how far their hand's out to the tablet (`reach`), which touch it's at (`at`: between two,
 * on its way from the one to the next) and how far down on the glass (`down`); `reach` 0 before and after */
export type TabletNow = { reach: number; at: number; down: number }
const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
export const tabletEnd = (n: number) => TABLET.out + n * TABLET.touch + TABLET.back
export function tabletAt(t: number, n: number, now: TabletNow): TabletNow {
  const x = Math.min(n - 1e-6, Math.max(0, (t - TABLET.out) / TABLET.touch)), i = Math.floor(x), f = x - i, on = t > TABLET.out && t < TABLET.out + n * TABLET.touch
  now.reach = ease(0, TABLET.out, t) * (1 - ease(tabletEnd(n) - TABLET.back, tabletEnd(n), t))
  now.at = Math.min(n - 1, i + ease(0.55, 1, f))
  now.down = on ? ease(0.08, 0.28, f) * (1 - ease(0.4, 0.58, f)) : 0
  return now
}
