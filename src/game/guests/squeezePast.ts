// (item 1555, the owner's 「因地方狹窄彼此過去時會有擠壓身形讓彼此過的感覺」) Two going by each other where it's tight squeeze past: each turns side on to
// the other's way (toward them, the two face to face, if either way's as near), leans a little off them (toward the wall), the hands in before them
// (a tray held up to the shoulder), and comes back once they're by. Whoever's stood turns only as far as side on to the one going by (already side
// on, not at all: the rest of it only).
// (item 1691, the owner's 「我覺得這樣做狹窄空間的穿越很怪，動作請做細緻些。」 on a server seen from behind drawn into a narrow capsule: 1493 and
// 1555 had squeezed them by sizing the figure, narrower and taller. Never so now: their size is their own, and it's all in how they hold
// themselves. A look at the other and a breath in first; turned side on, the chest up and the belly in (the upper body a little back about the
// waist), up on their toes, their steps small; the head turned to the other, now and then a nod to them; back after, the head last)
//
// When, and how much: from how near their middles will be as they go by (across the way they're going by each other, at its nearest), how much room
// there is across there (wall to wall, for their middles: where it's narrow it's seen coming sooner; less than they're apart, there's a counter between
// them and they aren't passing at all), how
// fast they're going by each other (stood, or walking along together, it isn't passing), and how many more are about (the floor's grid, floorGrid's
// crowdNear: in a crowd it's felt further off). How it plays (squeezeStep): a small turn the other way first, a breath in (the anticipation); the turn
// in, eased out of the still and a touch past before it settles (overshoot); held as long as it's wanted; and back, past straight a little before it
// settles (follow through). Never from one frame to the next.
//
// Pure: who's going by whom each frame and putting it on them is the shop's (shops/grill/guestbar/passSqueeze), drawing it the figures'
// (scene/people/passPose). The bar's measure (half the world's), seconds.

import { BODY } from './stepAside'

export const SQUEEZE = {
  /** their middles nearer than this across as they go by, it's felt (a body and a hand's breadth: their shoulders would brush), from nothing here */
  comfort: BODY + 0.12,
  /** and nearer than this, all of it (as near as two side on go by) */
  snug: BODY - 0.04,
  /** going by each other slower than this (a second), it's not passing (stood, or walking along together, or shuffling up in a queue: seen in the
   * shop at x2, two stood side by side in the genkan's queue turned side on and back as one shuffled on); all of it from `quick` (a customer walks
   * 1.32 a second, a server 2.1: walking by anyone, all of it) */
  slow: 0.35, quick: 0.8,
  /** how soon before they're abreast it's begun (s): the turn well under way by then; where the room across is under `narrow`, `early` sooner */
  lead: 0.5, narrow: 0.9, early: 0.25,
  /** further apart across than the room there is across where they meet, by more than this: something stands between them (a counter), not passing */
  between: 0.05,
  /** kept on past abreast till they're this far by along the way they're going by each other (their bodies clear of each other) */
  after: BODY * 0.7,
  /** each more one about where they meet (the cells round it) has it felt this much further off, up to so many (more, and in a crowded queue two
   * stood half a metre apart counted as passing) */
  crowd: 0.02, crowdMost: 2,
  /** one of the two stood: the other this far across from their way at least (one walking up behind someone to stop there isn't going by) */
  besideStood: 0.1,
  /** how much it has to come to before it's begun (0..1), and how little before it's let go */
  on: 0.15, off: 0.06,
  /** not begun yet and abreast sooner than this (s): too late to begin (one stepping off from beside the other, or stopping by them, is by them
   * already: turned now, they'd twitch round as the other's gone; begun earlier, it's kept on past abreast as `after` has it) */
  late: 0.1,
}

/** how it plays (s): the small turn the other way first (of the turn), its time; the turn in, its overshoot; back out; the hold's ease (a second) */
export const PLAY = { antic: 0.16, anticS: 0.15, inS: 0.36, over: 0.6, outS: 0.45, holdRate: 6 }

/** how far they turn side on at the most (radians): walking (more and their feet go across their way), stood; how far they lean off the other */
export const TURN_MOST = 0.85, TURN_STOOD = 1.05, LEAN = 0.07
/** (item 1691) the head: turned to the other as far as `most` (radians, from the way the body faces), in quicker than the body (`in`, a second: it
 * leads, the look before the turn) and back slower (`out`: the body round first, the head after it); the breath in as it begins, `breath` s long;
 * a nod (`nod` s), on every other squeeze one has (`every`), once they're `nodAt` of the way turned in to the other, if the other's in sight
 * (within `seen` past where the head turns to) */
export const LOOK = { most: 0.75, in: 9, out: 3.2, breath: 0.42, nod: 0.5, nodAt: 0.7, every: 2, seen: 0.35 }
/** a stood one, already this near side on (radians): no turn */
const SIDE_ON = 0.12
/** either way to side on this near as far (radians): toward the other */
const TIE = 0.3

/**
 * Two going by each other, from one of them (`px`, `pz` where the other is from them, `vx`, `vz` how the other's going from them, a second): how far
 * they've yet to go till they're abreast along it (under 0: by, that far), how far apart across it they are (then too), and how fast they're going
 * by each other. Into `out`, nothing new.
 */
export function meetOf(px: number, pz: number, vx: number, vz: number, out: { along: number; across: number; rel: number }) {
  const rel = Math.hypot(vx, vz)
  out.rel = rel
  if (rel < 1e-6) { out.along = Infinity; out.across = Math.hypot(px, pz); return out }
  const ux = vx / rel, uz = vz / rel
  out.along = -(px * ux + pz * uz)
  out.across = Math.abs(px * uz - pz * ux)
  return out
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (v: number) => { const c = clamp01(v); return c * c * (3 - 2 * c) }

/**
 * How much two going by each other squeeze (0..1): `along`, `across`, `rel` from meetOf; `room` the room across for their middles where they meet
 * (Infinity: open floor; less than they're apart, something's between them); `others` how many more are about there; `stood` one of them stood;
 * `begun` whether this one's squeezing already (not yet, and they're abreast sooner than SQUEEZE.late: none).
 */
export function squeezeWant(along: number, across: number, rel: number, room: number, others: number, stood = false, begun = true): number {
  if (!(rel > SQUEEZE.slow) || !Number.isFinite(along)) return 0
  const S = SQUEEZE
  if (across > room + S.between) return 0
  if (!begun && along < rel * S.late) return 0
  const narrow = room < S.narrow
  if (along > rel * (S.lead + (narrow ? S.early : 0)) || along < -S.after) return 0
  if (stood && across < S.besideStood && along > 0) return 0
  const extra = S.crowd * Math.min(S.crowdMost, Math.max(0, others))
  const w = (S.comfort + extra - across) / (S.comfort + extra - S.snug)
  return smooth(w) * smooth((rel - S.slow) / (S.quick - S.slow))
}

/** (item 1827) how close anyone is to someone (0..1; `d` their middles apart), for what that one's acting out: their head thrown back or over to a
 * side goes no further than leaves the other's alone (scene/people/moodPose's act). None of it from `from` (the stools are 0.98 apart), all of it by
 * `all`: two heads, 0.27 each, and as far as one goes thrown back, 0.15 */
export const CLOSE = { from: 0.95, all: 0.6 }
export const closeOf = (d: number) => smooth((CLOSE.from - d) / (CLOSE.from - CLOSE.all))
/** how close anyone is behind someone's head, at either side of it and before it, whichever way it's turned (0..1 each, the closest there) */
export type Crowd = { behind: number; beside: number; before: number }
/** one more of those by it: `d` off, `round` from the way it faces (radians) */
export function crowdHead(out: Crowd, d: number, round: number) {
  const k = closeOf(d), c = Math.cos(round) * k, s = Math.abs(Math.sin(round)) * k
  if (-c > out.behind) out.behind = -c
  if (c > out.before) out.before = c
  if (s > out.beside) out.beside = s
}

/** (item 2021) with a sack in their arms, half a step before them: how near ahead, and how far off their line (the bar's frame), somebody's in the way of it: coming at them (at `comes` a
 * second or more), or going on before them; and how long they stand for it at the most (s) */
export const SACK_WAITS = { meets: 1.15, meetsAside: 0.3, follows: 0.55, followsAside: 0.2, comes: 0.12, most: 2.5 } as const
/** whether whoever's `ahead` of them, `aside` off their line, coming at them so fast (under 0: going away), is to be let by first */
export const sackWaits = (ahead: number, aside: number, comes: number) => ahead > 0 && (comes > SACK_WAITS.comes
  ? ahead < SACK_WAITS.meets && aside < SACK_WAITS.meetsAside : ahead < SACK_WAITS.follows && aside < SACK_WAITS.followsAside)

/**
 * Which way, and how far, one turns side on to the other going by (radians, + to their left), as it begins: `fx`, `fz` the way they face, `ux`, `uz`
 * the way the other's going by them (a length of one), `ox`, `oz` where the other is from them, `stood` whether they're stood. Side on is square to
 * the way the other goes by: of its two, the nearer; either as near (they face along it), the one toward the other. No more than TURN_MOST (stood:
 * TURN_STOOD); stood and already side on, none. `away` (item 2021: a sack of rice in their arms): the one with their back to the other, what they
 * hold on the far side of them; turned to them, it went through whoever they passed.
 */
export function sideOnTurn(fx: number, fz: number, ux: number, uz: number, ox: number, oz: number, stood: boolean, away = false): number {
  // (the two square to it: the other's way turned a quarter to its left, and to its right; a turn + to the left (x to z))
  const a1 = angleTo(fx, fz, uz, -ux), a2 = angleTo(fx, fz, -uz, ux)
  let a: number
  if (away) a = (uz * ox - ux * oz) >= 0 ? a2 : a1
  else if (Math.abs(Math.abs(a1) - Math.abs(a2)) < TIE) {
    // (either: the one facing the other)
    a = (uz * ox - ux * oz) >= 0 ? a1 : a2
  } else a = Math.abs(a1) < Math.abs(a2) ? a1 : a2
  if (stood && Math.abs(a) < SIDE_ON) return 0
  const most = stood ? TURN_STOOD : TURN_MOST
  return a > most ? most : a < -most ? -most : a
}
/**
 * (item 2021) How far of `turn` one may go round with a sack in their arms by something stood next to them (the rice bin), at `bx` to their left and `bz` ahead of them: no nearer it than `apart`,
 * the sack's middle `out` before them. Turned away from whoever went by in the corner by it, they put the sack 15 to 40 cm into the bin. Already that near straight ahead: none of it
 */
export function turnClear(turn: number, bx: number, bz: number, out: number, apart: number): number {
  const far = Math.hypot(bx, bz)
  if (far >= out + apart || far < 1e-6 || out < 1e-6) return turn
  const at = Math.atan2(bx, bz), c = (out * out + far * far - apart * apart) / (2 * out * far), near = Math.acos(Math.max(-1, Math.min(1, c)))
  if (Math.abs(at) <= near) return 0
  return at > 0 ? Math.min(turn, at - near) : Math.max(turn, at + near)
}
/** the turn (radians, + to the left: from facing +z toward +x, as a figure's yaw) from facing (fx, fz) to facing (tx, tz): also the way to the
 * other from where they face (passSqueeze's look) */
export function angleTo(fx: number, fz: number, tx: number, tz: number) {
  return Math.atan2(fz * tx - fx * tz, fx * tx + fz * tz)
}

/** which side of them the other is (+1: on their left, their +x; facing (fx, fz)); dead ahead or behind, `ties` */
export function sideOf(fx: number, fz: number, ox: number, oz: number, ties = 1) {
  const left = fz * ox - fx * oz
  return Math.abs(left) < 0.01 ? ties : left > 0 ? 1 : -1
}

/** one squeezing past (or not), from frame to frame: how far into it (`k`), where in its playing (`phase` 0 none, 1 the turn the other way first, 2 in,
 * 3 held, 4 back), how long in that (`t`), from where (`from`), to how much (`amt`); the turn and the side kept from as it began. Item 1691: the way
 * to the other from the way they face (`look`, radians, kept up by whoever finds who's going by: as it was last, once they're by), how far the head's
 * turned to them (`lk` 0..1), how long since it began (`age`, s), how many they've squeezed past (`n`), whether they nod this one (`nod`) and when
 * the nod began (`nodAt`, of `age`; under 0 not yet) */
export type Squeezing = { k: number; phase: 0 | 1 | 2 | 3 | 4; t: number; from: number; amt: number; turn: number; side: number
  look: number; lk: number; age: number; n: number; nod: boolean; nodAt: number }
export const newSqueezing = (): Squeezing => ({ k: 0, phase: 0, t: 0, from: 0, amt: 0, turn: 0, side: 1, look: 0, lk: 0, age: 0, n: 0, nod: false, nodAt: -1 })

/** the turn in (0..1 over its time): out of the still gently, a tenth past at three quarters of the way, and settling back into it still
 * (PLAY.over); and back out, 1 less it: a tenth past straight, still at the end */
export const turnIn = (u: number) => {
  const c = clamp01(u), s = c * c * (3 - 2 * c), w = Math.sin(Math.PI * c)
  return s + PLAY.over * w * w * s
}

/**
 * A frame of one's squeezing past: `want` the most any of those going by them wants of it (0..1) now, with the `turn` (radians) and the `side` (+1:
 * the other on their left) for that one, taken as it begins (kept till it's done); `dt` (s). `now` (item 2021: a sack of rice in their arms): round at once, no breath in first the other way
 */
export function squeezeStep(s: Squeezing, want: number, turn: number, side: number, dt: number, now = false) {
  if (!(dt > 0)) return s
  const P = PLAY, S = SQUEEZE
  s.t += dt
  s.age += dt
  switch (s.phase) {
    case 0:
      s.k = 0
      if (want >= S.on) {
        s.phase = now ? 2 : 1; s.t = 0; s.amt = want; s.turn = turn; s.side = side; s.from = 0
        // (item 1691: a new one: the breath from now; a nod on every other, the first of them too)
        s.age = 0; s.n++; s.nod = s.n % LOOK.every === 1 % LOOK.every; s.nodAt = -1
      }
      break
    case 1: {
      // (a small turn the other way first, eased in and out: a breath in)
      s.amt = Math.max(s.amt, want)
      const u = clamp01(s.t / P.anticS)
      s.k = -P.antic * s.amt * (1 - Math.cos(Math.PI * u)) / 2
      if (want < S.off) { s.phase = 4; s.t = 0; s.from = s.k }
      else if (u >= 1) { s.phase = 2; s.t = 0; s.from = s.k }
      break
    }
    case 2: {
      s.amt = Math.max(s.amt, want)
      const u = clamp01(s.t / P.inS)
      s.k = s.from + (s.amt - s.from) * turnIn(u)
      if (want < S.off && u > 0.5) { s.phase = 4; s.t = 0; s.from = s.k }
      else if (u >= 1) { s.phase = 3; s.t = 0 }
      break
    }
    case 3:
      s.k += (want - s.k) * (1 - Math.exp(-P.holdRate * dt))
      if (want < S.off) { s.phase = 4; s.t = 0; s.from = s.k }
      break
    case 4: {
      // (back, past straight a little, and settling)
      const u = clamp01(s.t / P.outS)
      s.k = s.from * (1 - turnIn(u))
      if (want >= S.on) { s.phase = 2; s.t = 0; s.from = s.k; s.amt = want }
      else if (u >= 1) { s.phase = 0; s.t = 0; s.k = 0 }
      break
    }
  }
  // (item 1691: the nod once they're well turned in to the other (most are by before the turn in's done: seen in the shop, the hold seldom came),
  // if they're in sight: played through whatever comes after)
  if (s.nod && s.nodAt < 0 && (s.phase === 2 || s.phase === 3) && s.k > LOOK.nodAt && Math.abs(lookOf(s)) < LOOK.most + LOOK.seen) s.nodAt = s.age
  // (item 1691: the head to them, eased in quickly as it begins (before the turn's under way) and back slowly after (the body round first))
  const lookOn = s.phase >= 1 && s.phase <= 3
  s.lk += ((lookOn ? 1 : 0) - s.lk) * (1 - Math.exp(-(lookOn ? LOOK.in : LOOK.out) * dt))
  if (!lookOn && s.lk < 0.002) s.lk = 0
  return s
}
/** the way to the other from the way their body's turned now (radians, + to the left) */
const lookOf = (s: Squeezing) => { const d = s.look - s.turn * s.k; return Math.atan2(Math.sin(d), Math.cos(d)) }
/** a bump up and back down over `u` 0..1 (none outside it): still at both ends */
const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : (1 - Math.cos(2 * Math.PI * u)) / 2)

/** what a figure's put in squeezing past (scene/people/passPose's): turned (radians, + to their left), leant (radians about their way, + their top
 * to their right: off one on their left), the hands in (0..1), a tray up (0..1). Item 1691, in place of being drawn in (sized): held in (`hold`
 * 0..1: the chest up and the belly in, on their toes, their steps small), the breath in as it begins (0..1, up and back), the head turned to the
 * other (`look`, radians from the way the body's turned), a nod (0..1, down and back up) */
export type PassOut = { k: number; turn: number; lean: number; hold: number; breath: number; tuck: number; up: number; look: number; nod: number }
export function passOut(s: Squeezing, out: PassOut) {
  const k = s.k, on = k > 0 ? k : 0
  out.k = k
  out.turn = s.turn * k
  out.lean = s.side * LEAN * on
  out.hold = smooth(on / 0.8)
  out.breath = s.phase === 0 ? 0 : bump(s.age / LOOK.breath)
  out.tuck = smooth((k - 0.25) / 0.35)
  out.up = smooth((k - 0.1) / 0.6)
  const l = lookOf(s)
  out.look = (l > LOOK.most ? LOOK.most : l < -LOOK.most ? -LOOK.most : l) * s.lk
  out.nod = s.nodAt < 0 ? 0 : bump((s.age - s.nodAt) / LOOK.nod)
  return out
}
