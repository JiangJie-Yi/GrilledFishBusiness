/**
 * (Item 1786, the owner's 「放門口旁，偶爾小貓會進去玩耍」) The cardboard box on the gravel beside the way in's steps (guestbar/catBox draws
 * it and swings it; blender/cardboardbox.py makes it), and a stray kitten now and then at play in it (guestbar/strayCat walks it through
 * it): one on its way along the front comes off it to the box, sniffs at its front, paces along it, squares up to it from its corner,
 * crouches and wiggles its rump twice, and hops in over its front; settles down in it and plays a while (lain low with only its ears over
 * the rim, sat up peeking out over the front this way and that, patting the front flap from inside, rolling about on its back so the box
 * rocks, its tail up out over the rim and flicking), from twenty seconds to two minutes; sits up and looks out, hops out, stretches and
 * goes on its way.
 *
 * Not every one, nor at every time: about one in three passing it, none for a while after one has (BOX_REST), none come to be fed (it has
 * the door on its mind), none in the rain unless the box stands under the eave, none while the shop's shutting (the staff going out past
 * it), none with someone close to it. In it, someone coming close has it duck down in it (not off: it feels safe in a box); rain coming on
 * has it out and away to cover (unless it's under the eave); the owner free to come out to it (the shop shut and him done) has it out and
 * to the door to be fed. While it's in it no one comes to stroke it.
 *
 * All of it here in the box's own frame (the street's units): x along its length, z out from its front (toward the street), y up from its
 * foot; the box as its model has it.
 */
import { LEAP_G } from './catPlay'

/** the box as blender/cardboardbox.py makes it (the street's units): its outer length, depth and height, its board, how far its front flap
 * (hung down over its front, 20 degrees out from it) reaches out before it */
export const BOX = { L: 0.39, D: 0.31, H: 0.19, T: 0.006, flapOut: 0.053 } as const
/** its inside, the walls' inner faces either way from its middle */
export const BOX_IN = { x: BOX.L / 2 - BOX.T, z: BOX.D / 2 - BOX.T } as const

// ---- whether one goes to it

/** of the cats passing it, how many go to it; after one has, how long before another does (the game's minutes); how near anyone (the
 * street's units, from the box's middle) keeps one from going to it (a takeaway customer waiting before it, 0.49 off; not the customers
 * going up and down the steps, 0.6 off), and in it has it duck down (those too) */
export const BOX_SHARE = 0.35, BOX_REST = 120, BOX_CLEAR = 0.55, BOX_DUCK = 0.68
/** the eave over the door (the street's frame: along the front from x0 to x1, out to the drip line z): what's under it stays dry */
export type Eave = { x: readonly [number, number]; z: number }
/** whether the box stands out of the rain: its middle under the eave */
export const boxSheltered = (x: number, z: number, eave: Eave | null) => !!eave && x >= eave.x[0] && x <= eave.x[1] && z <= eave.z
/** what's going on as a cat comes by: come to be fed (`beg`), raining for a cat (strayCats' catWet) and the box out of it or not, the shop
 * shutting (the staff on their way out, last orders' customers leaving), a plate left out for it, the owner on his way out to stroke it,
 * how long since one was last in the box (the game's minutes), someone near it */
export type BoxWhen = { beg: boolean; wet: boolean; sheltered: boolean; shutting: boolean; plate: boolean; petting: boolean; since: number; near: boolean }
/** whether a cat may go to the box now (as it plans its visit, and again as it comes to it) */
export const boxOk = (o: BoxWhen) =>
  !o.beg && !(o.wet && !o.sheltered) && !o.shutting && !o.plate && !o.petting && o.since >= BOX_REST && !o.near
/** whether this one goes to it (`draw` 0..1 its own), as it plans its visit */
export const boxGoes = (o: BoxWhen, draw: number) => boxOk(o) && draw < BOX_SHARE

// ---- its play in it

/** how long it plays in it (s of the game's pace): twenty seconds to two minutes, the shorter the likelier */
export const BOX_STAY = [20, 120] as const
export const boxStay = (r: number) => BOX_STAY[0] + (BOX_STAY[1] - BOX_STAY[0]) * Math.pow(r, 1.4)
/** what it's doing in it: settling down (turning about and lying down), lain low (its ears over the rim), sat up peeking out over the front,
 * patting the front flap from inside, rolling on its back (the box rocking), its tail up out over the rim and flicking, sat up looking out
 * (last, before it hops out) */
export type BoxBeat = 'settle' | 'hide' | 'peek' | 'paw' | 'roll' | 'tail' | 'look'
/** each one's length (s, least and most) */
export const BEAT_S: Record<BoxBeat, readonly [number, number]> = { settle: [1.8, 1.8], hide: [5, 10], peek: [3, 5], paw: [2.4, 3.6], roll: [3.4, 5],
  tail: [3.5, 6], look: [2.4, 2.4] }
const MIDDLE: BoxBeat[] = ['hide', 'peek', 'paw', 'roll', 'tail']
export type BoxPlan = { beat: BoxBeat; secs: number }[]
/** its play laid out for `stay` (s): settled first, sat up looking out last, between them a round of the rest, never the same twice running,
 * their lengths made up to the whole of it */
export function planBoxBeats(rnd: () => number, stay: number): BoxPlan {
  const plan: BoxPlan = [{ beat: 'settle', secs: BEAT_S.settle[0] }]
  const last = BEAT_S.look[0]
  let left = stay - plan[0].secs - last
  while (left > 0) {
    const was = plan[plan.length - 1].beat
    const can = MIDDLE.filter((b) => b !== was)
    const beat = can[Math.min(can.length - 1, Math.floor(rnd() * can.length))]
    const [lo, hi] = BEAT_S[beat]
    let secs = lo + rnd() * (hi - lo)
    // (the last of them made up to what's left (none left too short for another after it); too short for this one, given to the one before)
    if (left - secs < BEAT_S.paw[0]) secs = left
    if (secs < lo / 2) { plan[plan.length - 1].secs += left; break }
    plan.push({ beat, secs })
    left -= secs
  }
  plan.push({ beat: 'look', secs: last })
  return plan
}
/** `t` s into its play: which of it (its place in the plan), how far through it (0..1), how long since it began */
export function boxBeatAt(plan: BoxPlan, t: number) {
  let t0 = 0
  for (let i = 0; i < plan.length; i++) {
    const s = plan[i].secs
    if (t < t0 + s || i === plan.length - 1) return { i, beat: plan[i].beat, k: Math.min(1, Math.max(0, (t - t0) / s)), at: t - t0 }
    t0 += s
  }
  return { i: 0, beat: plan[0].beat, k: 0, at: t }
}

/** in it, what it does about what's going on: plays on; ducks down in it (someone near it, or a clap of thunder: it doesn't run, a box is
 * safe); hops out (its time's up, or rain on it); hops out to be fed (the owner come free to come out to it since it got in: the shop shut
 * and him done) */
export type BoxNow = { t: number; stay: number; wet: boolean; sheltered: boolean; near: boolean; fright: boolean; free: boolean; freeBefore: boolean }
export function boxLeave(o: BoxNow): 'play' | 'duck' | 'out' | 'beg' {
  if (o.wet && !o.sheltered) return 'out'
  if (o.free && !o.freeBefore) return 'beg'
  if (o.near || o.fright) return 'duck'
  return o.t >= o.stay ? 'out' : 'play'
}

// ---- where it goes

export type BoxPt = { x: number; z: number }
/** where it goes about the box (its root, the middle of its feet; the box's frame): sniffing at its front flap (its nose at the flap's
 * foot); along its front to its corner; squared up to hop in from there, over the front slantwise (0.35 from its nose to its tail's root,
 * the inside 0.378 by 0.298 deep: straight in it wouldn't fit), landed with its nose and its tail's root clear of the walls; lain along it
 * (`lie`: its root that far from the middle toward its tail's end: boxLie); sat facing out (its root in the middle: its forepaws 5 cm
 * short of the front, its tail tucked round it 13 cm behind it, 2 cm short of the back); gathered to hop out the way it came in, and
 * landed out there */
export const BOX_SPOT = {
  sniff: { x: -0.1, z: 0.4 }, pace: { x: 0.31, z: 0.43 }, from: { x: 0.26, z: 0.39 }, land: { x: -0.005, z: 0.012 }, lie: { x: 0.015, z: 0 },
  sit: { x: -0.01, z: 0 }, gather: { x: -0.04, z: -0.0125 }, out: { x: 0.25, z: 0.4 },
} as const
/** lain along the box facing +x (`k` 1) or -x (-1): where its root is */
export const boxLie = (k: 1 | -1): BoxPt => ({ x: -k * BOX_SPOT.lie.x, z: BOX_SPOT.lie.z })
/** how far ahead of its root its nose reaches, and behind it its tail's root (the street's units; the cat as strayCat draws it, standing) */
export const CAT_REACH = { nose: 0.19, tail: 0.16 } as const
/** its way from where it leaves the front's line (`lane`, the box's frame) to where it hops in: to its front, along it, round to its corner */
export const boxWayIn = (lane: BoxPt): BoxPt[] => [lane, BOX_SPOT.sniff, BOX_SPOT.pace, BOX_SPOT.from]
/** its way back onto the front's line from where it lands hopping out */
export const boxWayOut = (lane: BoxPt): BoxPt[] => [BOX_SPOT.out, lane]
/** its heading (yaw: atan2 along x over along z, 0 facing out of the box's front) from `a` to `b` */
export const headingOf = (a: BoxPt, b: BoxPt) => Math.atan2(b.x - a.x, b.z - a.z)
/** how long each of its stops about the box lasts (s): sniffing at the front, crouched to hop, its rump wiggled (twice), landed in it, gathered
 * to hop out, landed out of it, its stretch */
export const BOX_S = { sniff: 1.6, crouch: 0.45, wiggle: 1.0, land: 0.4, gather: 0.5, land2: 0.35, stretch: 1.5 } as const
/** what it's at, off its way to the box and back: walking to its front, sniffing there, round to its corner, crouched, its rump wiggled, the
 * hop in, landed, at play, gathered, the hop out, landed, its stretch, back onto its way */
export type BoxStage = 'to' | 'sniff' | 'pace' | 'crouch' | 'wiggle' | 'leap' | 'land' | 'play' | 'gather' | 'leapOut' | 'land2' | 'stretch' | 'back'
/** whether it's in the box or in the air over its rim at a stage (its height from the box's floor, as the box is rocked; its pitch and roll
 * the box's and its own); else on the street */
export const inBox = (s: BoxStage) => s === 'leap' || s === 'land' || s === 'play' || s === 'gather' || s === 'leapOut'

// ---- off its way along the front to it, and back onto it

/** where it turns off its way along the front to the box: its way's nearest point to the sniffing spot (on the front's line), `lead` short of
 * it (it goes in at a slant); none if its way comes no nearer the spot than `reach`, if that's too near its way's ends (`room` more than it
 * takes to fade in or out) or within `clear` of a stop of its own */
export const BOX_TURN = { lead: 0.15, reach: 0.6, room: 0.3, clear: 0.6 } as const
const lengthsOf = (pts: readonly BoxPt[]) => {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
  return cum
}
/** its way's nearest point to `p` from `s0` on (how far along it): along its straights on the front's line (`laneZ`) only, if given */
function nearestOn(pts: readonly BoxPt[], cum: number[], p: BoxPt, s0: number, laneZ?: number) {
  let best: number | null = null, far = Infinity
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] < s0) continue
    const a = pts[i - 1], b = pts[i]
    if (laneZ !== undefined && (Math.abs(a.z - laneZ) > 0.02 || Math.abs(b.z - laneZ) > 0.02)) continue
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz)
    if (len < 1e-9) continue
    const lo = Math.max(0, (s0 - cum[i - 1]) / len)
    const k = Math.min(1, Math.max(lo, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (len * len)))
    const d = Math.hypot(a.x + k * dx - p.x, a.z + k * dz - p.z)
    if (d < far - 1e-9) { far = d; best = cum[i - 1] + k * len }
  }
  return { s: best, far }
}
export function boxTurnOff(pts: readonly BoxPt[], spot: BoxPt, laneZ: number, stops: readonly number[], fade: number): number | null {
  const cum = lengthsOf(pts), total = cum[cum.length - 1]
  const { s, far } = nearestOn(pts, cum, spot, 0, laneZ)
  if (s === null || far > BOX_TURN.reach) return null
  const at = s - BOX_TURN.lead
  if (at < fade + BOX_TURN.room || s > total - fade - BOX_TURN.room) return null
  if (stops.some((x) => Math.abs(x - s) < BOX_TURN.clear)) return null
  return at
}
/** where it comes back onto its way from `p` (out of the box), having left it `s0` along: its way's nearest point to `p` from there on,
 * REJOIN_ON further (its walk on along it), short of its end */
export const REJOIN_ON = 0.1
export function boxRejoin(pts: readonly BoxPt[], s0: number, p: BoxPt): number {
  const cum = lengthsOf(pts), total = cum[cum.length - 1]
  const { s } = nearestOn(pts, cum, p, s0)
  return Math.min(total, (s ?? s0) + REJOIN_ON)
}

// ---- its hops in and out

/** how high over the rim its lowest point goes at the top of a hop (the street's units) */
export const HOP_CLEAR = 0.05
/** a hop from `a` (its lowest point at `y0` over the box's foot) to `b` (at `y1`), up over the rim: how quick it's off (v0, up), how long
 * it's in the air (T) */
export type BoxHop = { a: BoxPt; b: BoxPt; y0: number; y1: number; v0: number; T: number }
export function boxHop(a: BoxPt, b: BoxPt, y0: number, y1: number): BoxHop {
  const apex = BOX.H + HOP_CLEAR
  const tu = Math.sqrt((2 * (apex - y0)) / LEAP_G), td = Math.sqrt((2 * (apex - y1)) / LEAP_G)
  return { a, b, y0, y1, v0: LEAP_G * tu, T: tu + td }
}
/** how far its front goes up as it springs and down as it comes down (radians): level as it leaves and as it lands (in the box there's no
 * room for it pitched: its nose or its tail's root would be in a wall) */
export const HOP_PITCH = 0.5
/** `t` s into a hop: where its root is (along the way at an even pace, as a body thrown), its lowest point's height, its pitch (+ its front
 * up: up as it springs, level over the rim, down as it comes onto its forepaws, level as it lands), how far through it (0..1) */
export function boxHopAt(h: BoxHop, t: number) {
  const tt = Math.min(h.T, Math.max(0, t)), u = tt / h.T
  return { x: h.a.x + (h.b.x - h.a.x) * u, z: h.a.z + (h.b.z - h.a.z) * u, y: h.y0 + h.v0 * tt - (LEAP_G * tt * tt) / 2, th: HOP_PITCH * Math.sin(2 * Math.PI * u), u }
}

// ---- the box's swing

/** a spring (its value `a` from rest, its speed `v`): how fast it swings (rad/s) and how soon it settles (its damping, of critical) */
export type Spring = { a: number; v: number }
export function springStep(s: Spring, dt: number, w: number, zeta: number) {
  // (stepped in small enough steps to keep it steady however long the frame)
  const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n
  for (let i = 0; i < n; i++) {
    s.v += (-w * w * s.a - 2 * zeta * w * s.v) * h
    s.a += s.v * h
  }
  return s
}
/** the box's own: rocked on a bottom edge (radians, each way: about its length and about its depth), squashed down (of its height), and each
 * flap swung about its rest (radians, + further open): how fast and how soon still; the most any of it goes */
export const SWAY = { rock: { w: 13, zeta: 0.32, most: 0.14 }, squash: { w: 26, zeta: 0.4, most: 0.12 }, flap: { w: 9, zeta: 0.22, most: 0.6 } } as const
/** what the cat does to it: landed in it (squashed, a little rocked toward where it came from, its flaps shaken), a paw at the front flap
 * (swung out), turned over rolling in it (rocked that way), hopping over the front (the front flap pushed out), a poke (the player's) */
export const KICK = { land: { squash: 1.6, rock: 0.5, flaps: 1.4 }, paw: { flap: 3.2 }, roll: { rock: 0.9 }, hop: { flap: 3.6 }, poke: { rock: 0.7, flaps: 0.8 } } as const
/** a spring's value kept within its most */
export const within = (a: number, most: number) => Math.max(-most, Math.min(most, a))
/** the box rocked (about its x by `a`: + its top out toward its front, on its front's bottom edge; about its z by `b`: + its +x end up, on its
 * -x end's) as a cat in it is tipped with it, turned `psi` in it (its heading in the box's frame): its pitch (+ its front up) and its roll
 * (about its length, + its left side up) */
export function rockTilt(a: number, b: number, psi: number) {
  const c = Math.cos(psi), s = Math.sin(psi)
  return { th: -a * c + b * s, tz: a * s + b * c }
}
