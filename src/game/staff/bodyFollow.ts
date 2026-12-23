// A body going with its hands and its feet (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」). About the floor the jobs have the hands' every move
// (a place cleared, papers and settings laid, the cloths, the bins, the till's drawer) and the body stood square behind them all the while; walking, it went
// from standing to full speed and back with nothing of it in the body. Here, what the trunk and the head do with it, from where the hands and the figure are
// and nothing else: the hips round to where a hand's going, the chest after them and the weight over onto that foot, down into it as something's set down and
// up as it's lifted; leant into a walk as they set off and back as they stop, over into a turn with the head round first. No motion of the table's
// (crewMotions): those are for what a job's known to be, this for whatever it is, under them. Pure numbers, one of these a figure, nothing made a frame.
import { sizeOf } from './acting'

type Place = { x: number; y: number; z: number }

/** a number brought to where it's wanted as if it had some weight: off gently, never past it, and no jump in its speed however long the frame */
export type Sprung = { v: number; d: number }
export const newSprung = (): Sprung => ({ v: 0, d: 0 })
/** `dt` s on, that far behind what it goes after (`late`, s) */
export function springTo(s: Sprung, to: number, late: number, dt: number) {
  const w = 2 / late, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = s.v - to, g = (s.d + w * c) * dt
  s.d = (s.d - w * g) * e
  s.v = to + (c + g) * e
  return s.v
}
const within = (x: number, most: number) => Math.max(-most, Math.min(most, x))

/** how it goes with the hands. `ahead`: gone after as if they were this much further on (s), so the hips are off first; how much of the way round to them the
 * hips and the chest go, and how far over onto that foot (of the angle, radians), to nothing further round than `round`; `press`, how much it's down for each of
 * its own units a second a hand goes down, no more than `pressMost`; how late each of them is after a hand (s). A hand quicker than `jump` has gone to
 * something else: not gone after ahead of it */
export const FOLLOW = { ahead: 0.2, hips: 0.16, chest: 0.42, over: 0.13, round: 1.15, press: 0.045, pressMost: 0.045, hipsS: 0.09, chestS: 0.16, overS: 0.2, pressS: 0.09, jump: 6 }
/** how it goes with their feet: leant this far into it for each metre a second got in a second (radians), forward and to the side, over into a turn for each radian
 * a second round at a metre a second, the head round ahead of it for each radian a second; no more than so far; and how late (s). Quicker than `fastest` (m a
 * second) they've been put there, not walked; a frame longer than `long` (s) doesn't tell how fast: as they were */
export const STRIDE = { lean: 0.0075, leanMost: 0.11, over: 0.0055, overMost: 0.07, head: 0.055, headMost: 0.32, fastest: 7, long: 0.12, paceS: 0.14, turnS: 0.12,
  /** how late the lean itself is (s): off from standing to a walk in a frame, squeezed aside by something for one, it's no jump of the body's (the head was thrown 8 to
   * 20 cm in a single frame, in one of every twenty on the floor) */
  leanS: 0.1 }

export type BodyFollow = {
  /** whose, and which of the things their hands go out to this is: each time a little more or less of it (acting's sizeOf) */
  who: number; n: number; size: number
  /** where their hands are, taken as one (the one further out the more), how fast that's going, and whether they were at something */
  x: number; y: number; z: number; vx: number; vy: number; vz: number; at: boolean
  hips: Sprung; chest: Sprung; over: Sprung; press: Sprung; pace: Sprung; side: Sprung; round: Sprung; lean: Sprung; tip: Sprung
  /** what it comes to this frame: the whole of them turned, the waist up turned and over to that side, pressed down, leant forward, the head turned */
  turn: number; twist: number; sway: number; squash: number; nod: number; ht: number
}
export const newFollow = (who: number): BodyFollow => ({
  who, n: 0, size: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, at: false,
  hips: newSprung(), chest: newSprung(), over: newSprung(), press: newSprung(), pace: newSprung(), side: newSprung(), round: newSprung(), lean: newSprung(), tip: newSprung(),
  turn: 0, twist: 0, sway: 0, squash: 0, nod: 0, ht: 0,
})

/**
 * The hands' part of it, `dt` s on: where a job has their two hands in their own upright frame (their front to +z; null: that one's their own), `on` how far out they
 * are to it (0..1; 0: nothing has them), `size` how big it's to be, `feet` how free the rest of them is to go with it (0: sat, or down at the floor: the
 * waist up only)
 */
export function followHands(f: BodyFollow, a: Place | null, b: Place | null, on: number, size: number, feet: number, dt: number) {
  if (dt <= 0) return
  if (on <= 0 || (!a && !b)) { f.at = false; f.vx = f.vy = f.vz = 0; on = 0 } else {
    // (the one further out, the more: a hand on a tray against them and the other out for what's by a place, the body goes with that one)
    const wa = a ? 0.01 + a.x * a.x + a.z * a.z : 0, wb = b ? 0.01 + b.x * b.x + b.z * b.z : 0, w = wa + wb
    const x = ((a ? a.x * wa : 0) + (b ? b.x * wb : 0)) / w, y = ((a ? a.y * wa : 0) + (b ? b.y * wb : 0)) / w, z = ((a ? a.z * wa : 0) + (b ? b.z * wb : 0)) / w
    if (f.at) {
      const u = (x - f.x) / dt, v = (y - f.y) / dt, q = (z - f.z) / dt, k = Math.hypot(u, v, q) > FOLLOW.jump ? 0 : 1, e = Math.min(1, dt * 18)
      f.vx += (u * k - f.vx) * e; f.vy += (v * k - f.vy) * e; f.vz += (q * k - f.vz) * e
    } else f.size = sizeOf(f.who, ++f.n).amp
    f.x = x; f.y = y; f.z = z; f.at = true
  }
  const k = on * size * f.size
  // (round to it, as far as someone goes at the waist with their feet where they are; to something behind them, no further than that)
  const round = on > 0 ? within(Math.atan2(f.x + f.vx * FOLLOW.ahead, Math.max(0.15, f.z + f.vz * FOLLOW.ahead)), FOLLOW.round) * k : 0
  f.turn = springTo(f.hips, round * FOLLOW.hips * feet, FOLLOW.hipsS, dt)
  f.twist = springTo(f.chest, round * FOLLOW.chest, FOLLOW.chestS, dt)
  f.sway = springTo(f.over, round * FOLLOW.over * feet, FOLLOW.overS, dt)
  f.squash = springTo(f.press, on > 0 ? within(-f.vy * FOLLOW.press, FOLLOW.pressMost) * k * feet : 0, FOLLOW.pressS, dt)
}

/** their feet's part of it, `dt` s on, over what followHands has (every frame, after it): how fast they go ahead and to their +x side (m a second) and turn (radians a
 * second, to that side), `room` how much there is for it (0..1; none squeezing by something) */
export function followFeet(f: BodyFollow, ahead: number, aside: number, turning: number, room: number, dt: number) {
  if (dt <= 0) return
  if (dt > STRIDE.long || Math.hypot(ahead, aside) > STRIDE.fastest) { ahead = f.pace.v; aside = f.side.v; turning = f.round.v; f.pace.d = f.side.d = f.round.d = 0 }
  springTo(f.pace, ahead, STRIDE.paceS, dt)
  springTo(f.side, aside, STRIDE.paceS, dt)
  springTo(f.round, turning, STRIDE.turnS, dt)
  f.nod = springTo(f.lean, within(f.pace.d * STRIDE.lean, STRIDE.leanMost) * room, STRIDE.leanS, dt)
  f.sway += springTo(f.tip, within(f.side.d * STRIDE.lean + f.pace.v * f.round.v * STRIDE.over, STRIDE.overMost) * room, STRIDE.leanS, dt)
  f.ht = within(f.round.v * STRIDE.head, STRIDE.headMost)
}

/** nothing of it left on them */
export const followsNone = (f: BodyFollow) => Math.abs(f.turn) + Math.abs(f.twist) + Math.abs(f.sway) + Math.abs(f.squash) + Math.abs(f.nod) + Math.abs(f.ht) < 0.004
