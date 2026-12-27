// (item 2032, the owner's 「門口的機車，老闆騎車出門與回來」) The owner's scooter before the shop, as far as it's worked out without a picture: how it stands beside the menu board, how
// he takes it out to the road and brings it in again without touching the board, a delivery's truck or anyone crossing before the door, how its wheels go over the bed's curb, and how
// long each thing he does with it takes. Drawn in guestbar/scooter, ridden in guestbar/marketRide.
//
// The room floor's frame (x along the front, +x toward the door; z out to the street) and its units. Where the scooter is, is the ground under its rear axle; `yaw` as three turns a model
// that faces +z: the way it goes is (sin yaw, cos yaw), its left (cos yaw, -sin yaw). In its own frame: `along` it from that axle, `left` of its middle, `up` off the ground.
//
// It stands nose to the shop's far end (-x), so its stand's on the street's side, and so's he: he never goes between it and the wall. Out: wheeled round about him till it looks down the
// road to the right, got on, and off to that end. In: from that end again along the shop's side of the road, leant in to the kerb so the front wheel's up on the gravel at its place, and,
// got off, its tail swung round after it by hand in two heaves, as anyone parks one here.
import type { Rect } from '@/game/world/groundLayout'
import type { Crate, TripPhase } from './marketTrip'
import { smooth } from './vanRun'

/** the model's own measures (blender/scooter.py): its wheels, from axle to axle, how far it reaches before its rear axle and behind it (`low`: up to a cat's height only, 0.3), half as wide as
 * it is over its grips */
export const BIKE = { r: 0.145, base: 0.6, nose: 0.745, tail: 0.348, low: 0.174, half: 0.203 } as const
/** what it takes up, looked at from above: along it from where to where, and how far either side (its wheels and frame, its shield and pegs, its bars, the box behind the seat) */
export const OUTLINE: readonly (readonly [from: number, to: number, half: number])[] = [[-0.195, 0.745, 0.04], [0.2, 0.46, 0.133], [0.355, 0.425, 0.203], [-0.348, -0.133, 0.167]]
/** how far it's leant on its stand, to its left (radians); how far off the middle of its place it stands: its wheels in toward the wall (leant out to the street, none of it reaches
 * as far as the bed's curb, and those who walk by out there go by it), and on a little from the menu board, room to swing its tail round by it */
export const LEANT = 0.15, STANDS = { in: 0.13, on: 0.06 } as const
/** what it takes up stood there, his helmet over its box: along it from its rear axle, and to its left (the wall's side less than nothing) */
export const STOOD = { along: [-0.348, 0.745], left: [-0.112, 0.345] } as const

export type Pose = { x: number; z: number; yaw: number }
export const newPose = (p?: Readonly<Pose>): Pose => ({ x: p?.x ?? 0, z: p?.z ?? 0, yaw: p?.yaw ?? 0 })
/** a place in its own frame, on the floor: [x, z] */
export function onBike(p: Readonly<Pose>, along: number, left: number): [number, number] {
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw)
  return [p.x + s * along + c * left, p.z + c * along - s * left]
}
/** a stretch of its way: so long, turning so much to its left a unit (radians; 0 straight on) */
export type Arc = { len: number; k: number }
export const lengthOf = (way: readonly Arc[]) => way.reduce((n, a) => n + a.len, 0)
/** where it is `s` along a way that starts at `from` (past its end: at it); how much the way turns there */
export function follow(from: Readonly<Pose>, way: readonly Arc[], s: number, out: Pose): number {
  let { x, z, yaw } = from, left = Math.max(0, s), k = 0
  for (const a of way) {
    const d = Math.min(left, a.len)
    k = a.k
    if (Math.abs(k) < 1e-6) { x += Math.sin(yaw) * d; z += Math.cos(yaw) * d } else {
      const to = yaw + k * d
      x += (Math.cos(yaw) - Math.cos(to)) / k; z += (Math.sin(to) - Math.sin(yaw)) / k
      yaw = to
    }
    left -= d
    if (left <= 1e-9) break
  }
  out.x = x; out.z = z; out.yaw = yaw
  return k
}

/** wheeled out: turned about him this tightly, this far round; then the line it takes along the road (from the curb's street side), and past the ground's end this far before it's gone from sight;
 * in again nearer the shop, turned in to the kerb on this wide a curve, this far round, its front wheel then at its place on the gravel */
export const TURN = { out: 0.36, round: 0.75 * Math.PI, road: 0.92, off: 0.5, in: 1.4, slant: (48 * Math.PI) / 180 } as const
/** short of the crossing before the door by this much for those on it, `half` of it either side of the door's middle (as game/stock/vanRun's KEEPS) */
export const CROSS = { half: 0.58, short: 0.12 } as const
/** in its two heaves its tail goes round about its front wheel; how high it's lifted in one */
export const HEAVES = 2, HEAVED = 0.075

/** every way it goes, once the shop's front is laid: on its stand; wheeled round from there (`push`), and off from the end of that (`ride`: `hold` how far it goes to stand short of the crossing,
 * `past` where its tail's off it, `gone` where none of it's over the ground any more); in from the road's end (`home`, the same, and `coast` where he shuts it off), and round after that
 * about `pivot`, where its front wheel stands */
export type Ways = {
  stand: Readonly<Pose>; push: Arc[]
  off: Pose; ride: Arc[]; hold: number; past: number; gone: number
  from: Pose; home: Arc[]; homeHold: number; homePast: number; coast: number; pivot: readonly [number, number]; slewed: Pose
}
/** on its stand in `bay`, its place (game/world/yard's parking); and that place as the way in has it (its own frame, game/world/doorGround's), where it's mounted: [x, z] */
export const standIn = (bay: Rect): Pose => ({ x: (bay[0] + bay[2]) / 2 + (BIKE.nose - BIKE.tail) / 2 - STANDS.on, z: (bay[1] + bay[3]) / 2 - STANDS.in, yaw: -Math.PI / 2 })
export const STAND_AT = [-2.3565, 0.8792] as const
/** `stand` where it stands, `curb` the bed's curb's street side, `ends` the ground's two ends along the front, `door` the way in's middle */
export function waysOf(stand: Pose, curb: number, ends: readonly [number, number], door: number): Ways {
  const push: Arc[] = [{ len: TURN.out * TURN.round, k: 1 / TURN.out }]
  const off = newPose()
  follow(stand, push, Infinity, off)
  // (on round to the road's line, as wide a curve as that takes)
  const left = Math.PI / 2 - off.yaw, wide = (curb + TURN.road - off.z) / (1 - Math.cos(left))
  const lane = off.x + wide * Math.sin(left), end = ends[1] + BIKE.tail + TURN.off
  const ride: Arc[] = [{ len: wide * left, k: 1 / wide }, { len: Math.max(0, end - lane), k: 0 }]
  // (how far along that its nose, or its tail, is at `x`: on the curve by halves)
  const sAt = (x: number, reach: number) => {
    let lo = 0, hi = lengthOf(ride)
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2, p = newPose()
      follow(off, ride, mid, p)
      if (onBike(p, reach, 0)[0] < x) lo = mid; else hi = mid
    }
    return (lo + hi) / 2
  }
  const c0 = door - CROSS.half, c1 = door + CROSS.half
  // (home: its front wheel at its place, the way there turned back from it)
  const pivot = onBike(stand, BIKE.base, 0), slewed: Pose = { x: 0, z: 0, yaw: -Math.PI / 2 - TURN.slant }
  slewed.x = pivot[0] - Math.sin(slewed.yaw) * BIKE.base; slewed.z = pivot[1] - Math.cos(slewed.yaw) * BIKE.base
  const bend = { x: slewed.x + TURN.in * Math.sin(TURN.slant), z: slewed.z + TURN.in * (1 - Math.cos(TURN.slant)) }
  const from: Pose = { x: end - BIKE.tail + BIKE.nose, z: bend.z, yaw: -Math.PI / 2 }
  const home: Arc[] = [{ len: from.x - bend.x, k: 0 }, { len: TURN.in * TURN.slant, k: -1 / TURN.in }]
  return {
    stand, push, off, ride, hold: sAt(c0 - CROSS.short, BIKE.nose), past: sAt(c1, -BIKE.tail), gone: lengthOf(ride),
    from, home, homeHold: Math.max(0, from.x - BIKE.nose - (c1 + CROSS.short)), homePast: from.x - (c0 - BIKE.tail), coast: from.x - (c0 - 0.15), pivot, slewed,
  }
}
/** its tail swung round, `k` of the way (0 as it came in .. 1 at its place): where it is; how high its rear wheel's lifted */
export function heave(w: Ways, k: number, out: Pose): number {
  const n = Math.min(HEAVES - 1e-9, Math.max(0, k) * HEAVES), i = Math.floor(n), f = n - i
  // (each: a moment's gathering, up and round, set down)
  const g = Math.min(1, Math.max(0, (f - 0.22) / 0.6)), at = (i + smooth(g)) / HEAVES
  out.yaw = w.slewed.yaw + (w.stand.yaw - w.slewed.yaw) * at
  out.x = w.pivot[0] - Math.sin(out.yaw) * BIKE.base; out.z = w.pivot[1] - Math.cos(out.yaw) * BIKE.base
  return HEAVED * Math.sin(Math.PI * g)
}

// ---- how it goes
/** ridden along the road, wheeled by hand, in the bend at the kerb; how it picks up speed, brakes, and rolls to a stop with its engine off (the floor's units a second, a second) */
export const RIDE = { road: 2.5, hand: 0.62, bend: 1.35, up: 1.35, brake: 2.4, roll: 0.75 } as const
/** how far along its way, how fast, and how hard it's picking up speed (+) or slowing (-) just now */
export type Roll = { s: number; v: number; a: number }
/** a frame of going on to `to` along its way, no faster than `top`: up to speed and down again to stand right there (`brake`: how hard it slows); true once it does */
export function rollTo(r: Roll, to: number, top: number, dt: number, up: number = RIDE.up, brake: number = RIDE.brake): boolean {
  // (the same however long the frame: in steps of a sixtieth)
  for (let left = Math.min(dt, 0.5); left > 1e-6; left -= 1 / 60) {
    const h = Math.min(left, 1 / 60), far = to - r.s
    if (far < 2e-3) { r.s = Math.max(r.s, to); r.v = 0; r.a = 0; return true }
    const most = Math.min(top, Math.sqrt(2 * brake * 0.8 * far)), v = r.v < most ? Math.min(most, r.v + up * h) : Math.max(most, r.v - brake * 1.5 * h)
    r.a = (v - r.v) / h
    r.v = Math.max(v, 0.03)
    r.s += Math.min(far, r.v * h)
  }
  return false
}
/** how far it leans into a turn (radians, to its left +): the harder the faster and tighter it goes, as one leans on it, more than the laws of it ask at this size */
export const leanOf = (v: number, k: number) => Math.max(-0.3, Math.min(0.3, Math.atan((v * v * k) / 9)))
/** how far its bars are turned (radians, to its left +) for a way that turns so much; no further than they go */
export const steerOf = (k: number) => Math.max(-0.8, Math.min(0.8, Math.atan(BIKE.base * k)))
/** its nose up as it pulls away, down as it brakes (radians, + up) */
export const nodOf = (a: number) => Math.max(-0.05, Math.min(0.075, a * (a > 0 ? 0.034 : 0.02)))

/** how high a wheel stands: over ground as high as `top` says at each place, on a curb's edge before it's right over it (`sin`, `cos`: the way it goes) */
export function wheelUp(top: (x: number, z: number) => number, x: number, z: number, sin: number, cos: number): number {
  let up = -Infinity
  for (let i = -16; i <= 16; i++) {
    const d = (i / 16) * BIKE.r * 0.96
    up = Math.max(up, top(x + sin * d, z + cos * d) + Math.sqrt(BIKE.r * BIKE.r - d * d) - BIKE.r)
  }
  return up
}

// ---- him with it (its own frame)
/** where he stands to wheel it, and to its box; to that with his helmet over it, or on his head to be thrown there, his face clear of it (walked up to it as far as `from`, a half step short of
 * there); sat on it (his round bottom in the seat: so high his own ground is) */
export const BESIDE = { along: 0.06, left: 0.42 } as const
export const AT_BOX = { along: -0.185, left: 0.515 } as const
export const AT_HELMET = { along: -0.2, left: 0.55, from: 0.68 } as const
export const SAT = { along: 0.1, up: 0.3 } as const
/** where his hands are on it: its near grip (and either grip as he rides: `left` mirrored) and the seat's near edge, to wheel it; the near rim of the helmet over its box; its box's lid by its fore
 * corner on his side, to throw it up, and by that side further back, to pull it over again; its lock */
export const HOLDS = {
  grip: { along: 0.39, left: 0.155, up: 0.607 }, seat: { along: 0.02, left: 0.075, up: 0.372 }, rim: { along: -0.225, left: 0.2, up: 0.59 }, lid: { along: -0.15, left: 0.165, up: 0.605 },
  shut: { along: -0.262, left: 0.17, up: 0.605 }, key: { along: 0.395, left: -0.036, up: 0.61 },
} as const

// ---- what he does, one thing after another
/** every step of it in its order, and which part of the trip it's in (game/stock/marketTrip): its key off the ring by the till, out to it, his helmet on, wheeled to the road, got on, started, a
 * look either way, off; at the market; heard coming, ridden in, got off, its tail swung round, stood; its box opened, the fish lifted out and the box shut, his helmet off onto that, in with it,
 * the key hung back, on to the ice box; a rare one tipped onto the ice, the empty box put down out of the way (with nothing rare in it, that at once), and back to his place */
const STEPS = [
  ['till', 'leaving'], ['key', 'leaving'], ['out', 'leaving'], ['helmet', 'leaving'], ['upright', 'leaving'], ['push', 'leaving'], ['mount', 'leaving'], ['start', 'leaving'], ['look', 'leaving'], ['ride', 'leaving'],
  ['away', 'away'],
  ['heard', 'coming'], ['come', 'coming'], ['off', 'coming'], ['heave', 'coming'], ['stand', 'coming'],
  ['lid', 'unloading'], ['lift', 'unloading'], ['shut', 'unloading'], ['doff', 'unloading'], ['in', 'unloading'], ['hang', 'unloading'], ['carry', 'unloading'], ['tip', 'unloading'],
  ['aside', 'home'], ['down', 'home'], ['back', 'home'],
] as const satisfies readonly (readonly [string, TripPhase])[]
export type RideStep = (typeof STEPS)[number][0]
const placeOf = (s: RideStep) => STEPS.findIndex(([x]) => x === s)
export const partOf = (s: RideStep): TripPhase => STEPS[placeOf(s)][1]
/** whether he can be at a step with the trip in that part of it: at the ice box it's done with as the fish's put in, whatever's still in his hands then */
export const fits = (s: RideStep, p: TripPhase) => partOf(s) === p || (placeOf(s) >= placeOf('tip') && (p === 'unloading' || p === 'home'))
/** nothing bought there (nothing he liked, or the shop short of money): the box behind the seat left shut, his hands free. His helmet off, in with him, the key hung back, and to his place */
export const emptyHanded = (c: Crate | null) => !!c && !c.special && !Object.values(c.goods).some((n) => n > 0)
const WITH_FISH: ReadonlySet<RideStep> = new Set(['lid', 'lift', 'shut', 'carry', 'tip', 'aside', 'down'])
/** the step after it (`bare`: he comes home with nothing); null: done */
export const nextOf = (s: RideStep, bare = false): RideStep | null => STEPS.slice(placeOf(s) + 1).find(([x]) => !(bare && WITH_FISH.has(x)))?.[0] ?? null
/** where he's taken up on it again in a part of the trip come to without him (the time skipped over, the page loaded again): from the start of it; null: he's at home */
export const landsOn = (p: TripPhase, bare = false): RideStep | null => (p === 'home' ? null : STEPS.find(([s, x]) => x === p && !(bare && WITH_FISH.has(s)))![0])
/** how long each takes (s; walking, wheeling and riding as far as they go). It's kicked twice to start it: the first never does. Its engine `catches` so far into that */
export const TAKES = {
  key: 0.85, helmet: 1.6, upright: 0.9, mount: 0.78, start: 1.95, look: 1.05, heard: 0.9, off: 1.05, heave: 1.25, stand: 0.95, lid: 0.86, lift: 1.0, shut: 0.6, doff: 1.1, hang: 0.8, tip: 1.55, down: 1.5,
} as const
/** the market's empty box, on the shop's floor since `put` (minutes from day 0): out with the night's rubbish, once the shop's been through a night since (at four, nobody in it) */
const RUBBISH = 4 * 60
export const boxGone = (put: number, now: number) => Math.floor((now - RUBBISH) / 1440) !== Math.floor((put - RUBBISH) / 1440)
export const KICKS = [0.5, 0.96] as const, CATCHES = KICKS[1] + 0.2
/** he waits for whoever's in his way so long (s; `van`: for a van on the move; `folk`: for whoever's walking by as he's about to wheel it out), then comes on by, slowly (`by`: so fast), short of anyone nearer than `near` to it still (a driver at his boxes before
 * the door, one of the shop's signing for them: item 1999); and by them all after `most` */
export const WAITS = { cross: 9, most: 30, van: 14, folk: 5, by: 0.6, near: 0.3 } as const
/** kept waiting `waited` s at `s` of its way to `end`, that clear as far as `wide` for those about, as far as `tight` for whoever's right in it: how far on it may go, and whether slowly */
export const onAfter = (waited: number, s: number, end: number, wide: number, tight: () => number): [to: number, slow: boolean] =>
  wide >= end ? [end, false] : waited <= WAITS.cross ? [Math.max(s, wide), false] : [waited > WAITS.most ? end : Math.min(end, Math.max(s, tight())), true]

/** his helmet, tossed off the box up over and onto his head, with a hop (his short arms don't go up over his head), and with a nod off it again, right over and onto the box, his arms full of fish:
 * when he has hold of it, lets it go, it lands and its strap's done up; off his head, down on the box, still there (s into each: `undone`, its strap, into `stand`); how high its middle goes over
 * where it's let go and where it lands, the higher of the two */
export const LEAP = { from: 0.38, to: 0.66, high: 0.06 } as const
export const TOSS = { hold: 0.32, go: 0.48, land: 0.9, strap: 1.3, over: 0.27 } as const
export const DOFF = { undone: 0.74, go: 0.42, land: 0.8, still: 0.92, over: 0.2 } as const
/** his headcloth on again as he walks back to his fire, both hands free at last: down onto his head, tied (s into `back`) */
export const TIES = { from: 0.3, on: 0.62, tied: 0.95 } as const
/** thrown from `from` high to `to` high, `k` of the way through the air: how high it is (its fall as anything's; `over` the higher of the two at the top of it) */
export function thrown(from: number, to: number, over: number, k: number): number {
  const top = Math.max(from, to) + over, a = Math.sqrt(top - from), b = Math.sqrt(top - to), at = (a + b) * Math.min(1, Math.max(0, k)) - a
  return top - at * at
}

/** a small see-saw that dies away: `t` s after a jolt (the engine catching, the stand taking its weight), `hz` a second, gone in about `s` */
export const jolt = (t: number, hz: number, s: number) => (t < 0 || t > s * 3 ? 0 : Math.exp((-3 * t) / s) * Math.sin(2 * Math.PI * hz * t))
