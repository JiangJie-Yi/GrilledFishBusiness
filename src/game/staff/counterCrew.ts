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
/** (item 1982, the owner's 「這個可以Remove」 of the places marked 已滿 beside the cashiers) how many open places a job shows on the staff strip, `left` how many short of its own
 * most (hireCap): at the counter only as many as can really be taken on, those hired there `hands`: the cashiers' its places free on the two shifts, the manager's his one while
 * there's room for him; any other job's all of them */
export function openPlaces(role: string, left: number, hands: readonly { role: string; shift?: Shift }[]): number {
  const free = role === 'cashier' ? (['A', 'B'] as const).reduce((n, k) => n + Math.max(0, COUNTER_MAX - counterOn(hands, k)), 0) : counterRoom(role, hands) ? left : 0
  return Math.max(0, atCounter(role) ? Math.min(left, free) : left)
}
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
/** (item 1902) the counter changing over, the one in the chair off home and their relief off the stool into it: last seen at it `at`, since `from` (ms). Done with the
 * payment they were at they take no more (held there by the next to pay, and the next, she went home four hours late one night, six another); the next to pay
 * waits the moment it takes, nobody else called round to the till for it, unless it's taking too long (their relief on the phone) */
export const CHANGE_MS = 2500, CHANGE_MOST_MS = 25000
export const changing = (c: { at: number; from: number }, now: number) => now - c.at < CHANGE_MS && now - c.from < CHANGE_MOST_MS
export function changeSeen(c: { at: number; from: number }, now: number) { if (now - c.at >= CHANGE_MS) c.from = now; c.at = now }
/** (item 1975) whether whoever's in the chair, off now, goes: what they're at (`busy`: a payment, a bag, the shop's phone) seen through first; getting up off it already (`up`), on
 * out, whoever steps up to pay next: somebody's called round to the register for them, as ever with nobody sat there. (Sat back down for each of them, a line at the till had the
 * manager over an hour getting away to her break, all of it taken off her pay) */
export const chairGoes = (up: boolean, busy: boolean) => up || !busy
/** how long a payment takes with so many at the counter (×): with two, one's ringing up while the other does the rest of it */
export const PAY_TWO = 0.8
export const payPace = (crew: number) => (crew >= COUNTER_MAX ? PAY_TWO : 1)

/** getting onto the stool from beside it (`k`, 0 stood by it .. 1 sat; off it the other way round): how far up, then how far over onto it */
export const sideUp = (k: number) => ease(0, 0.62, k)
export const sideOver = (k: number) => ease(0.36, 1, k)

/**
 * (item 1859, the owner's 「老闆上椅子時，是直接飛上去的…我希望他能夠拉開椅子然後在坐上椅子」) onto the till's chair, whoever sits on it, and off it the other way round;
 * `k` 0 stood beside it, it in under the counter's top .. 1 sat at the counter, over CHAIR_ON.s (the game's seconds), a beat at a time: turned to it, a hand
 * out to its back (`reach`, `hold`); it pulled out from under the counter and round to them (`pull`: its legs over the boards); the hand off it, round
 * to the counter as they step up on its rail (`rail`, RAIL_UP of the way up) and over onto its seat (`over`, a hair over it), and down on it (`land`), it
 * still under them; then drawn in to the counter with them on it, in two goes (`scoot`). They'd sprung up beside it to its seat's height and gone across
 * through the air. Beside it on its left, behind the low stool's corner (CHAIR_SIDE), there's no room before it to sit down from, a round body as wide as
 * the way in; turned to them as it's pulled out, its open side's to them, its back post out of the way they go (item 1546's gone round by the front of it).
 * Their squash and stretch is the caller's at `railAt` (off the floor) and `seatAt` (down onto it), and getting down at `pushAt` (off it) and `feetAt`
 */
export const CHAIR_ON = { s: 2.7, turn: [0, 0.09], reach: [0.05, 0.12], pull: [0.12, 0.33], off: [0.33, 0.4], face: [0.36, 0.56], rail: [0.4, 0.47], over: [0.5, 0.64], land: [0.64, 0.7],
  scoot: [[0.77, 0.86], [0.89, 0.98]], railAt: 0.405, seatAt: 0.69, pushAt: 0.7, feetAt: 0.41 } as const
/** how far up (of the way to its seat) its side rail has them, and how far along by then; how far over its seat they come across it (of its height) */
export const RAIL_UP = 0.42, RAIL_ALONG = 0.1, OVER_SEAT = 0.1
/** the chair itself (the till's units): in under the counter's top with nobody on it (`in`: its front legs to a centimetre off the counter's low shelf), and
 * out to be sat on, turned to whoever's beside it (`turn`, radians), a little back of its place (`back`) and off it (`aside`): its corners clear of the low stool
 * and the takeaways' table */
export const CHAIR_TUCK = { in: 0.13, back: 0.03, turn: 0.46, aside: 0.02 } as const
export type ChairAt = { inward: number; aside: number; turn: number }
/** where it is at `p` (0 in under the counter .. 1 pulled out .. 2 drawn in with someone on it), from where it's sat on at the counter */
export function chairAt(p: number, out: ChairAt): ChairAt {
  const o = Math.min(1, Math.max(0, p)), at = Math.min(1, Math.max(0, p - 1))
  out.inward = CHAIR_TUCK.in * (1 - o) - CHAIR_TUCK.back * o * (1 - at)
  out.turn = CHAIR_TUCK.turn * ease(0.25, 1, o) * (1 - at)
  out.aside = CHAIR_TUCK.aside * ease(0.25, 1, o) * (1 - at)
  return out
}
/** (item 1546) where they stand to get onto the chair, from its seat's mark (guestbar/register's cashier-seat: the till's frame, x along the counter, + the
 * stool's other way; z back from it): behind the low stool's back corner, tucked in, and clear of the chair's back leg; on the floor. `lane`: how far along
 * from there toward the kitchen the way in behind the stool begins, at the kitchen's edge level with it (a server called round to ring up comes in by it:
 * straight from the takeaway stand's side of the kitchen, they went through the takeaways' barrel and the bags on it). Midway between the stool's back
 * edge and the bags on the barrel (a body's about as wide as the way between them); come up to it facing the chair, the boss's glasses were 1.5 cm in its
 * back post at 4 cm nearer */
export const CHAIR_SIDE = { x: -0.51, z: 0.21, lane: -0.34 } as const
/** (item 1546) which way they face once down off the chair (radians about the up axis, as `seatYaw`, the way its seat faces, is): a quarter round from
 * it toward the way out behind the low stool (CHAIR_SIDE.lane's side), turned to once the chair's pushed back in (chairOn's `aim`, from this getting down).
 * Turned back to how they'd come in, they walked off backwards turning half round; and a server's facing jumped a quarter round in a frame as they set off */
/** (item 1859) how far round from the way its seat faces they turn to take hold of its back, stood beside it */
export const CHAIR_AIM = 1.45
export const chairOffYaw = (seatYaw: number) => seatYaw - Math.sign(CHAIR_SIDE.lane) * (Math.PI / 2)
/** `along` how far from where they stood to its seat; `up` to its height; `chair` where the chair is (chairAt); `aim` turned to it, `face` round to the counter; `hold`
 * a hand on its back; `sat` how far they hold themselves as sat (scene/people/StaffFigure) */
export type ChairOn = { along: number; up: number; chair: number; aim: number; face: number; hold: number; sat: number }
export const newChairOn = (): ChairOn => ({ along: 0, up: 0, chair: 0, aim: 0, face: 0, hold: 0, sat: 0 })
export function chairOn(k: number, out: ChairOn): ChairOn {
  const x = Math.min(1, Math.max(0, k)), C = CHAIR_ON, on = (r: readonly [number, number]) => ease(r[0], r[1], x)
  out.aim = on(C.turn)
  out.hold = on(C.reach) * (1 - on(C.off))
  // (its legs catch on the boards and give: a quick start, then a slow pull)
  const pull = Math.min(1, Math.max(0, (x - C.pull[0]) / (C.pull[1] - C.pull[0])))
  out.chair = 1 - (1 - pull) * (1 - pull) * (1 + 0.35 * pull) + 0.55 * on(C.scoot[0]) + 0.45 * on(C.scoot[1])
  out.face = on(C.face)
  const rail = on(C.rail), over = on(C.over)
  out.along = RAIL_ALONG * rail + (1 - RAIL_ALONG) * over
  // (up on its rail, a moment there, up over its seat's edge as they go across, and down on it)
  const up = Math.min(1, Math.max(0, (x - C.over[0]) / 0.07))
  out.up = RAIL_UP * rail + (1 + OVER_SEAT - RAIL_UP) * up * (2 - up) - OVER_SEAT * on(C.land)
  out.sat = ease(C.over[0] + 0.05, C.land[1], x)
  return out
}
/** whether last frame's `a` to this frame's `b` passes a moment their squash and stretch is set off: getting on (`b` more) the step up off the floor and
 * down onto the seat; getting off (`b` less) the push off the seat and down on their feet beside it */
const past = (a: number, b: number, at: number) => (a < at) !== (b < at)
export const chairHop = (a: number, b: number) =>
  b > a ? past(a, b, CHAIR_ON.railAt) || past(a, b, CHAIR_ON.seatAt) : b < a && (past(a, b, CHAIR_ON.pushAt) || past(a, b, CHAIR_ON.feetAt))
type P3 = { x: number; y: number; z: number }
export type ChairBody = ChairOn & { x: number; y: number; z: number; yaw: number }
export const newChairBody = (): ChairBody => ({ ...newChairOn(), x: 0, y: 0, z: 0, yaw: 0 })
const CHAIR_NOW: ChairAt = { inward: 0, aside: 0, turn: 0 }
const round = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
/** (item 1859) one `k` of the way onto the chair from `stand` beside it to its `seat` at the counter (facing `seatYaw`; both in their own frame, y up), turned
 * `from` as they began: where they are and how they're turned, riding it as it's drawn in */
export function chairBody(k: number, stand: P3, seat: P3, seatYaw: number, from: number, out: ChairBody): ChairBody {
  chairOn(k, out)
  const c = chairAt(out.chair, CHAIR_NOW), dx = seat.x - stand.x, dz = seat.z - stand.z
  // (its frame's units in theirs: by how far apart the two are)
  const u = Math.hypot(dx, dz) / Math.hypot(CHAIR_SIDE.x, CHAIR_SIDE.z), fx = Math.sin(seatYaw), fz = Math.cos(seatYaw)
  out.x = stand.x + (dx + (-fz * c.aside + fx * c.inward) * u * out.sat) * out.along
  out.z = stand.z + (dz + (fx * c.aside + fz * c.inward) * u * out.sat) * out.along
  out.y = stand.y + (seat.y - stand.y) * out.up
  out.yaw = round(round(from, seatYaw - CHAIR_AIM, out.aim), seatYaw + c.turn, out.face)
  return out
}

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
