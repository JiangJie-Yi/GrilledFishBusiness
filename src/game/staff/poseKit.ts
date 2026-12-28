// (item 1960) What the poses of those upstairs are written with (game/staff/dormPoses, what they do with their time there; game/staff/heartPoses, what they're seen at by how it stands between
// two of them): what a pose is, and the few words it's put together from. In a figure's own frame (it stands 0.97 tall on y 0, its front to +z, its round belly 0.26 out, its face 0.27);
// `l` the hand to its -x (their right hand, the one they write and eat with), `r` the one to its +x.
import type { CrewEmote } from './crewMood'
import { stillActing, type Acting } from './acting'
import type { HoldId, PoseId } from './dormActs'
import type { Pt } from './dormPlaces'

/** where a thing is and how it's turned (yaw, then pitch, then roll: euler YXZ); `on` how much of it's kept to where they stand, not carried with their body as it
 * leans (a hand on the table, a mug stood on it) */
export type Lie = { x: number; y: number; z: number; rx: number; ry: number; rz: number; on: number }
/** a hand's: and how much of it's this pose's (0 left to swing as they walk), how far its sleeve's drawn out to it */
export type HandLie = Lie & { k: number; arm: number }
export type HomeFace = 'idle' | 'blink' | 'happy' | 'focused' | 'proud' | 'drink' | 'half' | 'lookL' | 'lookR' | 'tired' | 'shy' | 'mad' | 'surprised' | 'sad' | 'laugh' | 'panic'
export type HomePose = {
  a: Acting; l: HandLie; r: HandLie
  /** what they hold, and the other thing that goes with it (a pen, the chopsticks, the towel being hung) */
  p: Lie; q: Lie
  /** how far on it is, by what it is: a book's leaf turned over, a rice ball eaten, a cloth folded (0 a heap .. 1 held out .. 2 halved .. 3 quartered) */
  v: number; w: number
  face: HomeFace | null
  /** what shows over their head by it (scene/people/crewEmote's marks), how strongly (0..1) */
  mark: CrewEmote; level: number
}
const lie = (): Lie => ({ x: 0, y: 0.4, z: 0.36, rx: 0, ry: 0, rz: 0, on: 0 })
const hand = (sd: number): HandLie => ({ ...lie(), x: 0.31 * sd, y: 0.26, z: 0.05, k: 0, arm: 0 })
export const newPose = (): HomePose => ({ a: stillActing(), l: hand(-1), r: hand(1), p: lie(), q: lie(), v: 0, w: 0, face: null, mark: 'none', level: 0 })
const LIE = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'on'] as const
const HAND = [...LIE, 'k', 'arm'] as const
/** `out` put to `k` of the way from one pose to another (what's asked of the face: the one gone to) */
export function blendPose(from: HomePose, to: HomePose, k: number, out: HomePose): HomePose {
  for (const c in to.a) { const q = c as keyof Acting; out.a[q] = from.a[q] + (to.a[q] - from.a[q]) * k }
  for (const c of HAND) { out.l[c] = from.l[c] + (to.l[c] - from.l[c]) * k; out.r[c] = from.r[c] + (to.r[c] - from.r[c]) * k }
  for (const c of LIE) { out.p[c] = from.p[c] + (to.p[c] - from.p[c]) * k; out.q[c] = from.q[c] + (to.q[c] - from.q[c]) * k }
  out.v = to.v; out.w = to.w; out.face = to.face; out.mark = to.mark; out.level = to.level
  return out
}
export const copyPose = (from: HomePose, out: HomePose) => blendPose(from, from, 0, out)

/** what a pose is made from */
export type PoseIn = {
  /** `walk`: on their way (item 2015: `sidle`, along under the balcony's pole with the washing over their arm); `down`: getting down to it or up from it */
  pose: PoseId | 'walk' | 'sidle' | 'down'
  /** how long at this stretch of it, and how long it is in all (s) */
  t: number; s: number
  hold: HoldId | null
  /** their own number, and this time's (0..1) */
  seed: number; r: number
  /** the cushion they're on: at the table or (3) before the washing */
  seat: number
  /** the pair's own clock (s; -1 not begun: waiting for the other), and which of them */
  pt: number; side: 0 | 1 | 2
  /** (what they're seen at by how it stands between them: game/staff/heartScenes) where each of them is stood (the room's frame), and which way of it it is */
  places?: readonly (Pt & { yaw: number })[] | null; way?: string | null
  /** what they came for is behind them (what they had is eaten: only its stick or its wrapper left) */
  after?: boolean
  /** which of the washing it is (game/staff/dormWash) */
  piece?: number
  /** (item 2031) where the room's thing they're at is, in their own frame (dormChores' `to`) */
  hand?: { x: number; y: number; z: number } | null
  /** (item 2031) and what they're about to take there: both hands go out for some of them */
  takes?: HoldId | null
  /** saying something out loud just now (a word over their head) */
  says: boolean; hears: boolean
  /** at the game (dormGame): how hard they're steering (-1..1), how tense it is (0..1), and how it's gone (1 won, -1 lost, 0 on), for how long (s) */
  steer: number; tense: number; end: -1 | 0 | 1; ended: number
}

export const { sin, cos, PI, min, max, floor, abs } = Math
export const clamp = (k: number) => max(0, min(1, k))
/** eased from 0 to 1 over a..b; there and back, up over a..b and down over c..d */
export const seg = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k) }
export const bump = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) - seg(t, c, d)
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** a number of its own for the n-th time of something (0..1) */
export const odd = (seed: number, n: number) => { const x = sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - floor(x) }

/** the pose being written, put back to nothing first (`write`) */
export let O: HomePose
export function write(out: HomePose): HomePose {
  O = out
  for (const c in O.a) O.a[c as keyof Acting] = 0
  O.l.k = O.r.k = O.l.arm = O.r.arm = O.l.on = O.r.on = O.p.on = O.q.on = 0
  O.v = 0; O.w = 0; O.face = null; O.mark = 'none'; O.level = 0
  return O
}
export const put = (o: Lie, x: number, y: number, z: number, rx = 0, on = 0, ry = 0, rz = 0) => { o.x = x; o.y = y; o.z = z; o.rx = rx; o.ry = ry; o.rz = rz; o.on = on }
export const at = (h: HandLie, x: number, y: number, z: number, rx = -0.5, arm = 0, on = 0) => { put(h, x, y, z, rx, on); h.k = 1; h.arm = arm }
/** both hands, the same either side */
export const both = (x: number, y: number, z: number, rx = -0.5, arm = 0, on = 0) => { at(O.l, -x, y, z, rx, arm, on); at(O.r, x, y, z, rx, arm, on) }
/** a hand on from where it's been put toward a place */
export const to = (h: HandLie, k: number, x: number, y: number, z: number, rx = h.rx) => { h.x = mix(h.x, x, k); h.y = mix(h.y, y, k); h.z = mix(h.z, z, k); h.rx = mix(h.rx, rx, k) }

/** how far a hand's sleeve is drawn out to it by how far it is from its shoulder (`side` 1 the +x one; scene/people/sleeves' SLEEVE_ARM): none of it about where it hangs, all as it's an arm's length off */
export const armOut = (h: Lie, side: 1 | -1) => seg(Math.hypot(h.x - side * 0.21, h.y - 0.475, h.z), 0.32, 0.46)

/** the table's top and its edge before one sat at it; the mug's place on it (their right), the shelf's top before one stood at it, the
 * towels' bar before one at the rack: all in their own frame */
export const TOP = 0.298, EDGE = 0.279, MUG_AT = [-0.122, TOP, 0.365] as const
/** a laugh going through them at `t` (0..`s`): the shoulders shaking, the head back */
export function laugh(t: number, s: number, big = 1) {
  const k = bump(t, 0, 0.18, s - 0.35, s) * big
  O.a.squash += k * 0.035 * (0.5 + 0.5 * sin(t * 26))
  O.a.nod -= k * 0.05; O.a.hn -= k * 0.16
  O.a.hs += k * 0.06 * sin(t * 9)
  if (k > 0.3) O.face = 'laugh'
}
/** the hands at rest before them: on the table's edge, or in their lap where there's none */
export const rest = (seat: number) => { if (seat < 3) both(0.13, 0.368, 0.318, -0.35, 0, 1); else both(0.11, 0.31, 0.29, -0.4) }

