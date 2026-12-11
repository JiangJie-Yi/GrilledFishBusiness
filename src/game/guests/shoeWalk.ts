/**
 * (item 1496) A customer's way over to their cubby in the genkan's shoe cupboard from the step, and back to it, walked: turned round to the way
 * first, their feet going as they go, stopped before their cubby, and turned to its door only then.
 *
 * Till now (items 1106, 1463) they were drawn over to it and back in a set share of their time at the step, stood still (their figure's feet
 * didn't go: nothing on their way moved on), turned to its door's handle as they went, so most went over sideways or backwards (in, their
 * cubby's behind them as they come up to the step), and came to it with their walk's lean still on them as they bowed to it. Now each leg is
 * worked out from how far it is and how fast they walk: a turn on the spot toward where they're going, set off as it's most of the way round (the
 * first step finishes it), up to their pace and down from it (never quicker than they walk, nor than the quickest of the old drawing over), and
 * the turn at the end of it begun only as their last step lands. Their time at their cubby's door is as it was; the whole of it longer by what
 * the walking takes.
 *
 * Pure: the shop gives how far it is, how fast they walk, how far round they turn at each end of each leg (radians, either way) and how long
 * they're at the door; this says when each turn and each walk starts and stops, how far along the leg they are, and how fast they're going.
 */

/** how long one takes to get up to their pace from a standstill, and to stop from it (s): two quick steps */
export const WALK_RAMP = 0.18
/** a turn on the spot: TURN_MIN and a radian in 1 / TURN_RATE of a second (half round in just over half a second, a quarter in under a third) */
const TURN_MIN = 0.08, TURN_RATE = 8
/** how far round their first turn of a leg they are as they set off: the first step finishes it (0.6 at first: they set off turned a third of
 * the way still, leant toward the cupboard as they left it, their heads and hands in its cubbies) */
const TURN_LEAD = 0.8
/** how long before they stop the turn at the end of a leg begins: as their last step lands */
const TURN_INTO = 0.12

/** one leg, over or back, its times from its start (s) */
export type ShoeLeg = {
  /** the first turn, toward where they're going: done (from 0) */
  turned: number
  /** set off, and stopped */
  go: number; stop: number
  /** the last turn, at the end of it: begun, done */
  last0: number; last1: number
  /** the whole leg: stopped and turned */
  end: number
  /** how far, the quickest they go, how quickly they get up to it (and down from it) */
  dist: number; peak: number; acc: number
}
/** over to the cubby, at its door, and back to the step: how long each, and in all (s) */
export type ShoeWalk = { over: ShoeLeg; door: number; back: ShoeLeg; total: number }

const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** how long a turn of `a` radians on the spot takes one as brisk as `brisk` (their pace over the usual): those slow on their feet turn slower */
export const turnTime = (a: number, brisk = 1) =>
  (Math.abs(a) < 0.02 ? 0 : (TURN_MIN + Math.abs(a) / TURN_RATE) / Math.min(1.15, Math.max(0.75, Math.sqrt(brisk))))

/** a leg `dist` long, walked at `pace` but never quicker than `most`, turning `first` radians before it and `last` at its end */
export function shoeLeg(dist: number, pace: number, most: number, first: number, last: number, brisk = 1): ShoeLeg {
  const peak = Math.max(0.05, Math.min(pace, most)), acc = peak / WALK_RAMP
  // (far enough to get up to their pace: up to it, on at it, down from it; too near for that, up and straight back down)
  const walk = dist <= 1e-4 ? 0 : dist >= peak * WALK_RAMP ? dist / peak + WALK_RAMP : 2 * Math.sqrt(dist / acc)
  const turned = turnTime(first, brisk), go = turned * TURN_LEAD, stop = go + walk
  const last0 = Math.max(go, stop - Math.min(TURN_INTO, walk / 2)), last1 = last0 + turnTime(last, brisk)
  return { turned, go, stop, last0, last1, end: Math.max(turned, stop, last1), dist, peak, acc }
}

/** the whole of it: over (from their way's heading, `turnGo` round to their cubby, `turnAt` round to its door at the end), `door` seconds at it,
 * and back (`turnBack` round to the step, `turnOn` round to their way on at it) */
export function shoeWalk(dist: number, pace: number, most: number, door: number, turnGo: number, turnAt: number, turnBack: number, turnOn: number, brisk = 1): ShoeWalk {
  const over = shoeLeg(dist, pace, most, turnGo, turnAt, brisk), back = shoeLeg(dist, pace, most, turnBack, turnOn, brisk)
  return { over, door, back, total: over.end + door + back.end }
}

/** how far along their leg they are, 0 to 1, `t` seconds into it */
export function legAlong(l: ShoeLeg, t: number): number {
  if (l.dist <= 1e-4) return t >= l.stop ? 1 : 0
  const w = l.stop - l.go, u = Math.min(w, Math.max(0, t - l.go)), r = Math.min(WALK_RAMP, w / 2), top = l.acc * r
  const s = u < r ? 0.5 * l.acc * u * u : u > w - r ? l.dist - 0.5 * l.acc * (w - u) * (w - u) : 0.5 * l.acc * r * r + top * (u - r)
  return Math.min(1, Math.max(0, s / l.dist))
}

/** how fast they're walking `t` seconds into their leg */
export function legSpeed(l: ShoeLeg, t: number): number {
  const w = l.stop - l.go, u = t - l.go
  if (u <= 0 || u >= w) return 0
  return l.acc * Math.min(u, Math.min(WALK_RAMP, w / 2), w - u)
}

/** the turn from facing `a` to facing `b` (radians, three's turn about up), the short way round; near half round, the way `spin` says (the way it
 * first went: a frame's wobble mustn't swing them round the other way) */
export const turnOf = (a: number, b: number, spin = 0) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return d * spin < -2 ? d + 2 * Math.PI * spin : d }
/** which way round a turn goes */
export const spinOf = (d: number) => (d < 0 ? -1 : 1)
/** a turn of `d` from facing `from`, near half round (either way about as far), the way round that keeps their face off the cupboard (`cab`, the
 * way to it): turned toward it, they set off leant toward it, their head in the flowers on its top */
export function offCab(from: number, d: number, cab: number) {
  if (Math.abs(d) < 2.4) return d
  const other = d - 2 * Math.PI * Math.sign(d)
  return Math.cos(from + other / 2 - cab) < Math.cos(from + d / 2 - cab) ? other : d
}

/** how far round their first turn of the leg they are `t` seconds into it (0 to 1) */
export const legFirst = (l: ShoeLeg, t: number) => (l.turned > 0 ? ease(t / l.turned) : 1)
/** and their last */
export const legLast = (l: ShoeLeg, t: number) => (l.last1 > l.last0 ? ease((t - l.last0) / (l.last1 - l.last0)) : t >= l.last0 ? 1 : 0)

/** (item 1495) one trip over to a cubby and back from the step, as it was worked out: how far, and how far round each of its four turns (radians,
 * either way: round to the cubby, to its door, back to the step, to their way on) */
export type ShoeWay = { len: number; turns: [number, number, number, number] }
/** the last of them to each cubby, going out (key twice the cubby) and coming in (one more): one's own told by it before they're at the step */
export type ShoeWays = Map<number, ShoeWay>
/** kept as one's worked out, the last to it either way */
export const keepShoeWay = (ways: ShoeWays, cell: number, entering: boolean, way: ShoeWay) => void ways.set(cell * 2 + (entering ? 1 : 0), way)
/** the trip to a cubby to go by for one going out: the last going out, else coming in (the way there the same, the turns a little different);
 * nobody's been to it yet, none */
export const shoeWayOut = (ways: ShoeWays, cell: number): ShoeWay | undefined => ways.get(cell * 2) ?? ways.get(cell * 2 + 1)
/** how long it'd take one walking at `pace` (shoeWalk's total): `slid` the quickest they'd go a unit of the way there (shoeWalk's `most` over
 * how far), `door` and `brisk` as shoeWalk's */
export const shoeWayS = (w: ShoeWay, pace: number, slid: number, door: number, brisk = 1) =>
  shoeWalk(w.len, pace, slid * w.len, door, w.turns[0], w.turns[1], w.turns[2], w.turns[3], brisk).total
