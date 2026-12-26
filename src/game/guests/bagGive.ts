// A takeaway's bag handed over the counter (item 1409; items 1131 and 1134 before it). Whoever at the counter has the bags turns round in their seat to the
// table behind them, takes theirs up by its handles, comes round with it by the counter's open side, waits for its customer to be stood at the till, and
// holds it out at the counter's open end, past the partition, by the bell; the customer's hand takes the handles there and brings it down to their side.
// (It went straight out over the till: through the register and the chair's back, and the hands on it down through the counter's front after it, then
// home through the register's display: 6 cm into it, 4 into the front (2026-12-10).) Its times and its ways, kept out of the 3D so they can be tested:
// GuestBar3D moves it, the till's frame (x along the counter, y over its top, z to whoever's sat at it), the bag's place its foot's.
import type { CounterSeat } from '@/game/staff/counterCrew'
import type { Out3 } from '@/game/staff/binRound'
import { LID, LID_S, lidGrip, lidOpens, lidShuts, type LidJob } from './warmBag'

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
/**
 * (item 1952: they stand in the warm bag now, its lid shut) with its lid to open first: the working hand goes out to the lid's edge over so long (`reach`: from as their hands go out), has it
 * over (LID_S.open), and goes down from there onto the paper bag's handles (`onto`). To shut after: from when the paper bag's lifted, it's out over the side at `held` and waits there by its
 * handles in their other hand (on them from `joins`) while the working one goes back to the lid (`off`), is on it at `lid`, brings it over (LID_S.shut) and is on the handles again at `on`;
 * they come on round with it from `goes` till `round`
 */
export const WARM_S = { reach: 0.32, onto: 0.32, joins: 0.42, off: 0.42, held: 0.6, lid: 0.72, goes: 1.2, on: 1.82, round: 2.02 } as const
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
  // (item 1952: over the warm bag's side and its lid lying back behind it: 5 to 7 cm higher to there than off the bare table)
  chair: [[-0.5, -0.01, 0.97], [-0.44, 0, 0.76], [-0.25, 0.03, 0.53]],
  stool: [[-0.66, -0.03, 1.13], [-0.83, 0, 0.8], [-0.72, 0.04, 0.47]],
}
const OUT: Record<CounterSeat, readonly Pt[]> = {
  chair: [[-0.25, 0.03, 0.53], [-0.5, 0.035, 0.42], [-0.76, 0.05, 0.38], [-0.83, 0.07, 0.25], [-0.82, 0.085, 0.05], OPEN_END],
  stool: [[-0.72, 0.04, 0.47], [-0.82, 0.06, 0.33], [-0.82, 0.085, 0.12], OPEN_END],
}
/** how far straight up first (item 1952: out of the warm bag, over its side; 0.13 off the table) */
const LIFT = 0.36

export const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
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
  /** (item 1952) how far open they have the warm bag's lid (radians) */
  lid: number
}
export const newBagPose = (): BagPose => ({ at: [0, 0, 0], yaw: 0, up: false, hands: false, right: [0, 0, 0], left: [0, 0, 0], turn: 0, lean: 0, pass: 0, lid: 0 })
/** leant out as far as the bag is from their seat */
const LEAN = { near: 0.45, far: 1.1, most: 0.34 } as const
/** their hands before them as they turn round to it, so far out from their seat, to their right and their left, and over where the one rests (as they were
 * idle, the owner's swept through the marble's edge, 1.2 cm in it; the working one further to the right, down past the warming tub's rim, 0.4 in it); the
 * other on the bag's side toward them, so far from its middle and over its foot */
const BEFORE = { out: 0.3, right: 0.08, left: 0.13, up: 0.03 } as const, AT_SIDE = { out: 0.095, up: 0.07 } as const
/** that one to its side as it comes up off the table (down to the table after it, it went through the chair's back's corner), and back to where it rests as
 * it's held out (s) */
const JOIN_S = 0.55, LEAVE_S = 0.35, SIDE_OVER = 0.05
/** (item 1952) straight up between the warm bag's sides for so long, and only then turned */
const OUT_S = 0.24
const toward = (a: number, b: number, k: number) => a + (b - a) * k
/** (item 1952) the warm bag it stands in: the middle of its foot, which way its front's turned (as `yaw`), and what of its lid's theirs to do */
export type WarmAt = LidJob & { at: Pt; turn: number }
/** one to be given: where it stood in the warm bag and how it was turned there, and the way round from there to before them: straight up out of it
 * first, then on */
export type BagFrom = { way: readonly Pt[]; stood: number; warm: WarmAt }
export const bagFrom = (seat: CounterSeat, slot: Pt, stood: number, warm: WarmAt): BagFrom => ({ way: [slot, [slot[0], slot[1] + LIFT, slot[2]], ...ROUND[seat]], stood, warm })
/** how long after they're round it's lifted, and how long they take to come round with it */
const liftS = (w: WarmAt) => (w.opens ? WARM_S.reach + LID_S.open + WARM_S.onto - BAG_S.hand : 0) + BAG_S.grip, roundS = (w: WarmAt) => (w.shuts ? WARM_S.round : BAG_S.round)
const GRIP_AT: Out3 = [0, 0, 0]
/** a hand already on the move as it sets off */
const onWay = (k: number) => 0.5 * (k + ease(k))
/** how far along its way round it is (0 to 1), `t` s after it's lifted: out over the side, held there while the lid's shut, and on */
function along(from: BagFrom, t: number) {
  if (!from.warm.shuts) return ease(t / BAG_S.round)
  let all = 0, side = 0
  for (let i = 1; i < from.way.length; i++) { all += len(from.way[i - 1], from.way[i]); if (i === 2) side = all }
  const h = side / all
  return h * ease(t / WARM_S.held) + (1 - h) * ease((t - WARM_S.goes) / (WARM_S.round - WARM_S.goes))
}
/** a hand at its lid's edge on the side by the counter (its right), the lid so far open: in the till's frame */
function lidHand(w: WarmAt, lid: number, out: Out3): Out3 {
  lidGrip(lid, 1, out)
  const c = Math.cos(w.turn), s = Math.sin(w.turn), x = out[0], z = out[2]
  out[0] = w.at[0] + x * c + z * s; out[1] += w.at[1]; out[2] = w.at[2] - x * s + z * c
  return out
}
/** the bag's and the giver's, so far into it */
export function bagPose(me: Giver, from: BagFrom, c: Readonly<BagClock>, now: BagPose): BagPose {
  const w = from.warm, slot = from.way[0], full = turnTo(me, slot[0], slot[2]), turned = turnS(full), t = c.t - turned - liftS(w), on = c.t - turned + BAG_S.hand
  if (c.g < 0) alongWay(from.way, along(from, t), now.at)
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
  // (item 1952: to the warm bag's lid first, over with it and let go, and down from there onto the handles)
  now.lid = w.opens || w.shuts ? LID.back : 0
  if (w.opens) {
    now.lid = lidOpens(on - WARM_S.reach)
    if (on < WARM_S.reach) {
      lidHand(w, 0, GRIP_AT)
      // (out past the chair's back first, then across to it)
      const k = ease(on / WARM_S.reach)
      now.right[0] = toward(bx + co * BEFORE.right, GRIP_AT[0], k * k); now.right[1] = toward(by, GRIP_AT[1], k * k) + 0.05 * Math.sin(Math.PI * k); now.right[2] = toward(bz - s * BEFORE.right, GRIP_AT[2], k * (2 - k))
    } else if (on < WARM_S.reach + LID_S.open) { lidHand(w, now.lid, GRIP_AT); for (let i = 0; i < 3; i++) now.right[i] = GRIP_AT[i] }
    else {
      lidHand(w, LID.lets, GRIP_AT)
      const k = ease((on - WARM_S.reach - LID_S.open) / WARM_S.onto)
      now.right[0] = toward(GRIP_AT[0], now.at[0], k); now.right[1] = toward(GRIP_AT[1], now.at[1] + BAG_GRIP, k * k); now.right[2] = toward(GRIP_AT[2], now.at[2], k)
    }
  }
  const j = ease(t / JOIN_S), off = AT_SIDE.out / Math.max(1e-6, out), r = ease(c.g / LEAVE_S)
  now.left[0] = toward(toward(bx - co * BEFORE.left, now.at[0] + (me.x - now.at[0]) * off, j), me.rest[0], r)
  now.left[1] = toward(toward(by, now.at[1] + AT_SIDE.up, j * j) + SIDE_OVER * Math.sin(Math.PI * j), me.rest[1], r)
  now.left[2] = toward(toward(bz + s * BEFORE.left, now.at[2] + (me.z - now.at[2]) * off, j), me.rest[2], r)
  // (item 1952: and with it out over the side, the lid brought over and shut with the working hand, the paper bag by its handles in the other the while)
  if (w.shuts && t > 0) {
    now.lid = lidShuts(t - WARM_S.lid)
    if (c.g < 0) {
      const h = ease(t / WARM_S.joins), d = ease((t - WARM_S.on + 0.06) / (WARM_S.round - WARM_S.on + 0.06))
      now.left[0] = toward(toward(bx - co * BEFORE.left, now.at[0], h), now.at[0] + (me.x - now.at[0]) * off, d)
      now.left[1] = toward(toward(by, now.at[1] + BAG_GRIP - 0.012, h * h), now.at[1] + AT_SIDE.up, d)
      now.left[2] = toward(toward(bz + s * BEFORE.left, now.at[2], h), now.at[2] + (me.z - now.at[2]) * off, d)
    }
    const lets = WARM_S.lid + LID_S.shut
    if (t > WARM_S.off && t < WARM_S.on) {
      lidHand(w, t < WARM_S.lid ? LID.back : t < lets ? now.lid : LID.drops, GRIP_AT)
      const k = t < WARM_S.lid ? ease((t - WARM_S.off) / (WARM_S.lid - WARM_S.off)) : t < lets ? 1 : 1 - onWay((t - lets) / (WARM_S.on - lets))
      // (round them at arm's length, not across their head)
      const gx = GRIP_AT[0] - me.x, gz = GRIP_AT[2] - me.z, hx = now.right[0] - me.x, hz = now.right[2] - me.z, ha = Math.atan2(hx, hz)
      let da = Math.atan2(gx, gz) - ha
      da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI
      const an = ha + da * k, ra = toward(Math.hypot(hx, hz), Math.hypot(gx, gz), k * (2 - k))
      now.right[0] = me.x + Math.sin(an) * ra; now.right[1] = toward(now.right[1], GRIP_AT[1], k); now.right[2] = me.z + Math.cos(an) * ra
    }
  }
  // (its front to whoever has it, from how it stood; out to the customer, its broad sides to the sides, as it'll hang in their hand)
  const toMe = Math.atan2(me.x - now.at[0], me.z - now.at[2]), near = (a: number, b: number) => a + Math.round((b - a) / (2 * Math.PI)) * 2 * Math.PI
  if (c.g < 0) { const s = near(from.stood, toMe); now.yaw = s + (toMe - s) * ease((t - OUT_S) / (BAG_S.round * 0.5)) }
  else {
    const h = OUT[me.seat][0], held = Math.atan2(me.x - h[0], me.z - h[2])
    now.yaw = held + (Math.PI / 2 - held) * ease(c.g / (BAG_S.out * 0.6))
  }
  return now
}
/** before them with it, round from the table: ready to hold it out */
export const bagReady = (me: Giver, from: BagFrom, c: Readonly<BagClock>) => c.t >= turnS(turnTo(me, from.way[0][0], from.way[0][2])) + liftS(from.warm) + roundS(from.warm)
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
