// A takeaway's bag handed over the counter (item 1409; items 1131 and 1134 before it). Whoever at the counter has the bags turns round in their seat to the
// table behind them, takes theirs up by its handles, comes round with it by the counter's open side, waits for its customer to be stood at the till, and
// holds it out at the counter's open end, past the partition, by the bell; the customer's hand takes the handles there and brings it down to their side.
// (It went straight out over the till: through the register and the chair's back, and the hands on it down through the counter's front after it, then
// home through the register's display: 6 cm into it, 4 into the front (2026-12-10).) Its times and its ways, kept out of the 3D so they can be tested:
// GuestBar3D moves it, the till's frame (x along the counter, y over its top, z to whoever's sat at it), the bag's place its foot's.
import type { CounterSeat } from '@/game/staff/counterCrew'

export type Pt = readonly [number, number, number]
/** (item 1134) how far down the bag hangs from a fist round its handles (blender/takeout.py: their tops 0.06 over its 0.15, the fold 0.012 proud, less the
 * fist's grip): the bag's own units */
export const BAG_GRIP = 0.205
/**
 * How long each part takes (the game's seconds): round to the table, for TURN_FULL of turning (longer for more); the bag up off it and round with it to
 * before them; then, its customer there, out to the open end, from the one hand to the other, and the hand home. `hand`: their hands go out to it so long
 * before they're wholly round (sooner, the turn swung them on past it, into the warming tub beside it); `grip`: on it a beat before it's lifted
 */
export const BAG_S = { turn: 0.8, hand: 0.24, grip: 0.14, round: 1.05, out: 0.85, pass: 0.3, home: 0.6 } as const
const TURN_FULL = 2.5
/** how long the customer's hand takes out to it and, with it, back to their side (s) */
export const TAKE_S = { out: 0.5, back: 0.95 } as const
/** their hand and the giver's so far apart on the handles: the bag goes over from under the one to under the other */
export const HAND_GAP = 0.115
/** where it's handed over: past the partition's end and the walnut stand's, over the marble, clear of the bell under it */
const OPEN_END: Pt = [-0.82, 0.085, -0.12]
/**
 * From over the table round to before them (after it's lifted), and from there out to the open end: the chair's round the chair's back and over the low
 * stool (nobody on it: with someone there the bags are theirs), then along the marble before the walnut stand and round its end; the stool's round by the
 * kitchen's side, off the other's seat
 */
const ROUND: Record<CounterSeat, readonly Pt[]> = {
  chair: [[-0.47, -0.08, 1.02], [-0.42, 0, 0.76], [-0.25, 0.03, 0.53]],
  stool: [[-0.66, -0.1, 1.13], [-0.83, 0, 0.8], [-0.72, 0.04, 0.47]],
}
const OUT: Record<CounterSeat, readonly Pt[]> = {
  chair: [[-0.25, 0.03, 0.53], [-0.5, 0.035, 0.42], [-0.76, 0.05, 0.38], [-0.83, 0.07, 0.25], [-0.82, 0.085, 0.05], OPEN_END],
  stool: [[-0.72, 0.04, 0.47], [-0.82, 0.06, 0.33], [-0.82, 0.085, 0.12], OPEN_END],
}
/** how far straight up off the table first */
const LIFT = 0.13

export const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** (item 1780's close-up, 12-22) a server setting a takeaway's bag down on the takeaway stand (GuestBar3D's 'standPut') takes this long: the
 * bag going from their hands into the place it'll have there the while (it was held in front of them throughout, then on the stand 56 cm off
 * at a jump) */
export const STAND_PUT_S = 0.45
/** how far from their hands into its place on the stand the bag is `t` seconds into its setting down: 0 to 1, eased */
export const standPutK = (t: number) => ease(t / STAND_PUT_S)
/** how far up over the straight way there it is then: lifted a little over the stand's edge, down again into its place */
export const standPutLift = (t: number) => 0.04 * Math.sin(Math.PI * Math.min(1, Math.max(0, t / STAND_PUT_S)))
const len = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** a way's corners rounded off over so much each side of them, as a hand goes round one */
const ROUND_OFF = 0.08
type P3 = [number, number, number]
function pointAt(way: readonly Pt[], s: number, out: P3) {
  let left = s
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], l = len(a, b)
    if (left <= l || i === way.length - 1) { const k = l ? Math.min(1, left / l) : 1; for (let c = 0; c < 3; c++) out[c] = a[c] + (b[c] - a[c]) * k; return out }
    left -= l
  }
  return out
}
const P: P3 = [0, 0, 0]
/** `k` (0 to 1) of the way along it, by its length, its corners rounded off; its ends themselves */
export function alongWay(way: readonly Pt[], k: number, out: P3): P3 {
  let total = 0
  for (let i = 1; i < way.length; i++) total += len(way[i - 1], way[i])
  const s = Math.min(1, Math.max(0, k)) * total, w = Math.min(ROUND_OFF, s, total - s)
  let x = 0, y = 0, z = 0
  for (let j = -2; j <= 2; j++) { pointAt(way, s + (w * j) / 2, P); x += P[0]; y += P[1]; z += P[2] }
  out[0] = x / 5; out[1] = y / 5; out[2] = z / 5
  return out
}

/** who's giving it: where they sit and which way their seat faces (the angle of it from +z round to +x, as a figure's rotation.y), and where their other hand
 * rests at the counter */
export type Giver = { seat: CounterSeat; x: number; z: number; faces: number; rest: Pt }
/** how far round from how they sit to face a place: round by their left (the counter's open side) as far as it takes, never by the other's seat */
export function turnTo(me: Giver, x: number, z: number) {
  let a = Math.atan2(x - me.x, z - me.z) - me.faces
  a -= Math.floor(a / (2 * Math.PI)) * 2 * Math.PI
  return a > (5 * Math.PI) / 3 ? a - 2 * Math.PI : a
}
/** how long they take to turn round to it */
export const turnS = (full: number) => BAG_S.turn * Math.max(1, full / TURN_FULL)

/** how long into it each part is (s; below 0: not begun): since they began (`t`), since it's held out (`g`), since both have hold of it (`p`), since it's
 * the customer's (`h`) */
export type BagClock = { t: number; g: number; p: number; h: number }
export const newBagClock = (): BagClock => ({ t: 0, g: -1, p: -1, h: -1 })
export type BagPose = {
  /** the bag (its foot) while it's theirs to give, then where it was let go; its turn (its broad sides' own, as rotation.y) */
  at: P3; yaw: number
  /** up off the table: in their hands */
  up: boolean
  /** their hands at it or on their way there or home (not once it's done with), and where: `right` the working one (a figure's +x), on its handles (`at` goes
   * home with it), `left` the other */
  hands: boolean; right: P3; left: P3
  /** how far they've turned in their seat from how they sit, and how far they lean after it */
  turn: number; lean: number
  /** how far it's gone from their hand to the customer's */
  pass: number
}
export const newBagPose = (): BagPose => ({ at: [0, 0, 0], yaw: 0, up: false, hands: false, right: [0, 0, 0], left: [0, 0, 0], turn: 0, lean: 0, pass: 0 })
/** leant out as far as the bag is from their seat */
const LEAN = { near: 0.45, far: 1.1, most: 0.34 } as const
/** their hands before them as they turn round to it, so far out from their seat, to their right and their left, and over where the one rests (as they were
 * idle, the owner's swept through the marble's edge, 1.2 cm in it; the working one further to the right, down past the warming tub's rim, 0.4 in it); the
 * other on the bag's side toward them, so far from its middle and over its foot */
const BEFORE = { out: 0.3, right: 0.08, left: 0.13, up: 0.03 } as const, AT_SIDE = { out: 0.095, up: 0.07 } as const
/** that one to its side as it comes up off the table (down to the table after it, it went through the chair's back's corner), and back to where it rests as
 * it's held out (s) */
const JOIN_S = 0.55, LEAVE_S = 0.35
const toward = (a: number, b: number, k: number) => a + (b - a) * k
/** one to be given: where it stood on the table and how it was turned there, and the way round from there to before them: straight up off the table
 * first, then on */
export type BagFrom = { way: readonly Pt[]; stood: number }
export const bagFrom = (seat: CounterSeat, slot: Pt, stood: number): BagFrom => ({ way: [slot, [slot[0], slot[1] + LIFT, slot[2]], ...ROUND[seat]], stood })
/** the bag's and the giver's, so far into it */
export function bagPose(me: Giver, from: BagFrom, c: Readonly<BagClock>, now: BagPose): BagPose {
  const slot = from.way[0], full = turnTo(me, slot[0], slot[2]), turned = turnS(full), t = c.t - turned - BAG_S.grip, on = c.t - turned + BAG_S.hand
  if (c.g < 0) alongWay(from.way, ease(t / BAG_S.round), now.at)
  else alongWay(OUT[me.seat], c.h < 0 ? ease(c.g / BAG_S.out) : 1 - ease(c.h / BAG_S.home), now.at)
  now.up = t > 0
  now.hands = c.h < BAG_S.home
  now.pass = c.h >= 0 ? 1 : ease(c.p / BAG_S.pass)
  const facing = turnTo(me, now.at[0], now.at[2])
  now.turn = c.t < turned ? full * ease(c.t / turned) : c.h < 0 ? facing : turnTo(me, OPEN_END[0], OPEN_END[2]) * (1 - ease(c.h / BAG_S.home))
  const out = Math.hypot(now.at[0] - me.x, now.at[2] - me.z)
  now.lean = LEAN.most * ease((out - LEAN.near) / (LEAN.far - LEAN.near)) * ease(on / (BAG_S.hand + BAG_S.grip))
  const a = me.faces + now.turn, s = Math.sin(a), co = Math.cos(a), bx = me.x + s * BEFORE.out, by = me.rest[1] + BEFORE.up, bz = me.z + co * BEFORE.out
  // (out first, then down to it: over the chair's back's corner on the way)
  const o = ease(on / (BAG_S.hand + BAG_S.grip))
  now.right[0] = toward(bx + co * BEFORE.right, now.at[0], o)
  now.right[1] = toward(by, now.at[1] + BAG_GRIP, o * o)
  now.right[2] = toward(bz - s * BEFORE.right, now.at[2], o)
  const j = ease(t / JOIN_S), off = AT_SIDE.out / Math.max(1e-6, out), r = ease(c.g / LEAVE_S)
  now.left[0] = toward(toward(bx - co * BEFORE.left, now.at[0] + (me.x - now.at[0]) * off, j), me.rest[0], r)
  now.left[1] = toward(toward(by, now.at[1] + AT_SIDE.up, j), me.rest[1], r)
  now.left[2] = toward(toward(bz + s * BEFORE.left, now.at[2] + (me.z - now.at[2]) * off, j), me.rest[2], r)
  // (its front to whoever has it, from how it stood; out to the customer, its broad sides to the sides, as it'll hang in their hand)
  const toMe = Math.atan2(me.x - now.at[0], me.z - now.at[2]), near = (a: number, b: number) => a + Math.round((b - a) / (2 * Math.PI)) * 2 * Math.PI
  if (c.g < 0) { const s = near(from.stood, toMe); now.yaw = s + (toMe - s) * ease(t / (BAG_S.round * 0.5)) }
  else {
    const h = OUT[me.seat][0], held = Math.atan2(me.x - h[0], me.z - h[2])
    now.yaw = held + (Math.PI / 2 - held) * ease(c.g / (BAG_S.out * 0.6))
  }
  return now
}
/** before them with it, round from the table: ready to hold it out */
export const bagReady = (me: Giver, from: BagFrom, c: Readonly<BagClock>) => c.t >= turnS(turnTo(me, from.way[0][0], from.way[0][2])) + BAG_S.grip + BAG_S.round
/** where the customer's hand goes to take it, over the bag's handles: HAND_GAP on from the giver's */
export const TAKE_AT: Pt = [OPEN_END[0], OPEN_END[1] + BAG_GRIP, OPEN_END[2] - HAND_GAP]
/**
 * Their hand with it at their side, in their own measure (`size`: that in the till's frame), the bag hung from it (its half width 0.053 and half length
 * 0.077): before their right hip, clear of their robe (0.26 round; 5 cm in it, hung at their side: the front door opens no wider than
 * would let it by there); as high as keeps its foot CARRY_UP over theirs, whatever their size (item 1431: over the room's floor by the till, 0.1 up;
 * hung as high by all, it was 0.04 in it, a child's 0.06)
 */
const CARRY_UP = 0.115
export const carriedAt = (size: number): Pt => [-0.26, (BAG_GRIP + CARRY_UP) / size - 0.02, 0.3]
/** and back with it to there (`rest`), their hand's way: back off the counter at its height and out past their head's side (`x`, their own place), down
 * beside it, then in (straight in to their side and then down, it came down through their cheek; before their face there's no room, the counter's front
 * 11 cm from it) */
const HEAD_SIDE = 0.4, LANE_Z = -0.56
export function takeWay(rest: Pt, x: number, size: number): readonly Pt[] {
  const side = x - HEAD_SIDE * size - 0.053 - 0.02
  return [TAKE_AT, [side, TAKE_AT[1], LANE_Z], [side, rest[1] + 0.08, rest[2] + 0.03], rest]
}
/** the customer's hand out: so that it's there as the bag is */
export const reaches = (c: Readonly<BagClock>) => c.g >= BAG_S.out - TAKE_S.out && c.h < 0
/** a step on in it: held out once it's before them and its customer's at the till (`there`), over to them once it's out and their hand's at it (`taking`),
 * theirs once it's over; true the once, as it's theirs. `c.h` past BAG_S.home: done with */
export function bagStep(c: BagClock, dt: number, ready: boolean, there: boolean, taking: boolean) {
  c.t += dt
  if (c.h >= 0) { c.h += dt; return false }
  if (c.p >= 0) { c.p += dt; if (c.p >= BAG_S.pass) { c.h = 0; return true } return false }
  if (c.g >= 0) { c.g = Math.min(BAG_S.out, c.g + dt); if (c.g >= BAG_S.out && taking) c.p = 0; return false }
  if (ready && there) c.g = 0
  return false
}
