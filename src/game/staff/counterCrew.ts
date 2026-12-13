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

/**
 * (item 1546, the owner's 「老闆上椅子的時候有點怪」; item 1413) up onto the till's high chair from beside it on its left, and down off it the other way
 * round; `k` 0 stood beside it .. 1 sat (getting down, 1 .. 0), over CHAIR_ON.s (the game's seconds). Stood behind it, as they were, they were in its
 * kumiko back; and its left's the low stool, 6.5 cm off it tucked in: they stand behind the stool's corner, by the chair's back leg (CHAIR_SIDE), spring up
 * to the seat's height, quick off the floor and slowing at the top (`up`, of the way up), turning to the counter once their feet are off the floor (`turn`,
 * of the way round from how they stood: turned on the floor, their front went round into the stool's seat's back edge and their hand into the takeaways'
 * bags), then, up over the stool's corner, forward to the seat's depth (`fwd`, of the way toward the counter: past the chair's back post before they're
 * in front of it; a little past it as they go across, CHAIR_ON.ahead of it at the most, and back onto its middle as they land: their back off its posts)
 * and across onto it (`side`, of the way along), lifted a little over its edge on the way (`lift`, 1 halfway over, times CHAIR_ON.lift of the seat's
 * height) and down onto it. Their squash and stretch is the caller's at `springAt` (the spring) and `seatAt` (down onto it), and getting down at `pushAt`
 * (off it) and `feetAt` (down on their feet)
 */
export const CHAIR_ON = { s: 1.15, up: [0.1, 0.42], fwd: [0.36, 0.6], side: [0.56, 0.92], turn: [0.16, 0.36], lift: 0.08, ahead: 0.12, springAt: 0.02,
  seatAt: 0.9, pushAt: 0.93, feetAt: 0.12 } as const
/** (item 1546) where they stand to get onto the chair, from its seat's mark (guestbar/register's cashier-seat: the till's frame, x along the counter, + the
 * stool's other way; z back from it): behind the low stool's back corner, tucked in, and clear of the chair's back leg; on the floor. `lane`: how far along
 * from there toward the kitchen the way in behind the stool begins, at the kitchen's edge level with it (a server called round to ring up comes in by it:
 * straight from the takeaway stand's side of the kitchen, they went through the takeaways' barrel and the bags on it). Midway between the stool's back
 * edge and the bags on the barrel (a body's about as wide as the way between them); come up to it facing the chair, the boss's glasses were 1.5 cm in its
 * back post at 4 cm nearer */
export const CHAIR_SIDE = { x: -0.51, z: 0.21, lane: -0.34 } as const
/** (item 1546) which way they face once down off the chair (radians about the up axis, as `seatYaw`, the way its seat faces, is): a quarter round from
 * it toward the way out behind the low stool (CHAIR_SIDE.lane's side), the same way round as they turned onto it, turned as they come down (chairOn's
 * `turn`, from this getting down). Turned back to how they'd come in, they landed facing the chair, then walked off backwards turning half round; and a
 * server's facing jumped a quarter round in a frame as they set off */
export const chairOffYaw = (seatYaw: number) => seatYaw - Math.sign(CHAIR_SIDE.lane) * (Math.PI / 2)
export type ChairOn = { up: number; fwd: number; side: number; over: number; lift: number; turn: number }
export function chairOn(k: number, out: ChairOn): ChairOn {
  const x = Math.min(1, Math.max(0, k)), u = Math.min(1, Math.max(0, (x - CHAIR_ON.up[0]) / (CHAIR_ON.up[1] - CHAIR_ON.up[0])))
  // (as a jump is: quick off the floor, slowing at the top; and down off it, slow off the seat and quicker to the floor)
  out.up = 1 - (1 - u) * (1 - u)
  // (and a little past the seat's depth as they go across onto it, back onto its middle as they land: leant on over it, as one scoots onto a high seat)
  out.fwd = ease(CHAIR_ON.fwd[0], CHAIR_ON.fwd[1], x) + CHAIR_ON.ahead * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - CHAIR_ON.side[0]) / (1 - CHAIR_ON.side[0]))))
  out.side = ease(CHAIR_ON.side[0], CHAIR_ON.side[1], x)
  out.over = ease(CHAIR_ON.fwd[0], CHAIR_ON.side[1], x)
  out.lift = Math.sin(Math.PI * out.over)
  // (turned to face as the seat does before they're over it: of the way round from how they stood)
  out.turn = ease(CHAIR_ON.turn[0], CHAIR_ON.turn[1], x)
  return out
}
/** whether last frame's `a` to this frame's `b` passes a moment their squash and stretch is set off: getting on (`b` more) the spring off the floor
 * and down onto the seat; getting off (`b` less) the push off the seat and down on their feet beside it */
const past = (a: number, b: number, at: number) => (a < at) !== (b < at)
export const chairHop = (a: number, b: number) =>
  b > a ? past(a, b, CHAIR_ON.springAt) || past(a, b, CHAIR_ON.seatAt) : b < a && (past(a, b, CHAIR_ON.pushAt) || past(a, b, CHAIR_ON.feetAt))

/**
 * (item 1546; item 1413) the low stool in under the counter's top while nobody's on it: the way to the chair is behind it (the takeaways' barrel 16 cm
 * off it as it stood, and one of them 37 cm across). Squared to the counter (`turn`, its own turn undone, radians) and in toward it (`in`, the till's units):
 * its front legs to 0.8 cm off the counter's low shelf (its rails and its seat go in over the shelf and under the top), 30 to 40 cm behind it then. Pulled out by whoever's to sit on it, and pushed back in by them once they're down off it: their hand
 * out to it (`reach`, the game's seconds), then it (`s`); their hand back as they go on. Never by itself
 */
export const STOOL_TUCK = { in: 0.12, turn: 0.28, reach: 0.22, s: 0.45 } as const
/** how far out it is `t` (s) into their pulling it out (0 in .. 1 out; pushing it in, 1 less it), and when they're done with it */
export const stoolPullK = (t: number) => ease(STOOL_TUCK.reach, STOOL_TUCK.reach + STOOL_TUCK.s, t)
export const STOOL_PULL_S = STOOL_TUCK.reach + STOOL_TUCK.s
/** where it is `k` out (0 in .. 1 out): how far in toward the counter, and how far turned square to it, from where it's sat on */
export function stoolTuck(k: number, out: { inward: number; turn: number }) {
  const left = 1 - Math.min(1, Math.max(0, k))
  out.inward = STOOL_TUCK.in * left
  out.turn = STOOL_TUCK.turn * left
  return out
}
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
