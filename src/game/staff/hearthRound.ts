// (item 2025, the owner's 「照他的擺法調整……最重要的是前置作業」「老闆的烤法……感覺變得很優雅」) The owner at the hearth of an afternoon, getting it ready: at any moment of it (game/kitchen/hearthPrep's
// plan) where he stands and which way he's turned, how far he's bent, where each of his hands is, and every tool he uses, there in his hands or where it lives. Worked out from the tool back,
// never the other way about: the block's where it has to press (game/kitchen/hearthWork), its pole goes from there past his right side, and his hands are on the pole. So a tool's never out of
// his hands nor his hands off it, and what he does the bed shows.
//
// Everything's in the fire's frame (game/kitchen/hearthBox): x along the table, y up from its top, z across it (+ the owner's side); he works from the third cook's bay, at +x. Pure numbers;
// shops/grill/guestbar/hearthTrip puts them on his figure, shops/grill/roasting/hearthTools on the tools.
import { hearthAt, LUMPS, newHearthNow, pickOf, POUR, TIP, WORK, type HearthPart, type HearthPlan, type HearthSpot, type HearthStep, type Lying } from '@/game/kitchen/hearthPrep'
import { AT_BED, combing, eachOf, headAt, LUMP_AT, LUMP_OFF, LUMP_ON, lumpAt, lumpUp, ON_BLADE, PAIL, PIPE_IN, PIPE_LIFT, PIPE_R, PIPE_UP, SCOOPED, SHAKEN, shakeAt, SIFT_AT, SWUNG, wipedTo } from '@/game/kitchen/hearthWork'
import { PIPE, SALT } from '@/game/kitchen/hearthBox'
import { add3, clamp, cross, ease, keyed, mix, mix3, slerp, span, squared, turn3, turned, unit, type Key, type Q4, type V3 } from './keyed'

// ---- where each thing lives (the model's own numbers: blender/hearthtools.py; tests/bdd/hearth-round reads them back out of it)
/** the tools' stand at the table's end by the bay's mouth: its foot's middle; the top of its deck; the poles' places along it, how long each pole is */
export const RACK = { x: 2.69, y: -0.78, z: -1.36, deck: 0.072, slot: 0.285 } as const
export const POLES = { shovel: { x: -0.19, long: 1.8 }, block: { x: -0.03, long: 2.2 }, rake: { x: 0.11, long: 2.2 }, wiper: { x: 0.2, long: 2.45 } } as const
export type PoleId = keyof typeof POLES
/** the shovel's blade, from its pole's end to its tip */
const BLADE = 0.43
/** the tray on the table by the bay, the pail beside it (hearthWork's PAIL), the sieve's place on the table's side in the bay, the pipe's length and the irons' (from the tips to the hand) */
export const TRAY = { x: 1.38, z: 0.5 } as const
export const SIEVE_HOME = { x: 2.08, y: -0.36, z: -0.945 } as const
const PIPE_FOOT = SALT.y + PIPE.up - PIPE.long, IRON_L = 0.46
/** a sack of salt: how long, how thick, lying on the deck one on the other */
export const SACK = { long: 0.52, thick: 0.16, wide: 0.33 } as const

const UP: Readonly<V3> = [0, 1, 0], DOWN: Readonly<V3> = [0, -1, 0], E: Readonly<V3> = [1, 0, 0], N: Readonly<V3> = [0, 0, -1], NONE: Readonly<Q4> = [0, 0, 0, 1]
/** what there is of his to take up: a tool's `p` its own origin (blender/hearthtools.py's), `q` how it's turned */
export type Put = { p: V3; q: Q4 }
export type ThingId = PoleId | 'mallet' | 'cloth' | 'shears' | 'sieve' | 'pipe' | 'irons'
const deckY = RACK.y + RACK.deck, slotOf = (id: PoleId): V3 => [RACK.x + POLES[id].x, deckY + POLES[id].long, RACK.z + RACK.slot]
/** (each head stands edge on, its working side up out of the way) */
const HEAD_HOME = turned(DOWN, [0, 0, 1])
const IRONS_UP: Readonly<V3> = unit([-0.05, 0.961, 0.276]), IRONS_SIDE: Readonly<V3> = [0.9988, 0.048, 0.0138]
export const HOMES: Readonly<Record<ThingId, Put>> = {
  shovel: { p: slotOf('shovel'), q: HEAD_HOME }, block: { p: slotOf('block'), q: HEAD_HOME }, rake: { p: slotOf('rake'), q: HEAD_HOME }, wiper: { p: slotOf('wiper'), q: HEAD_HOME },
  mallet: { p: [TRAY.x + 0.08, 0.056, TRAY.z - 0.045], q: turned([-1, 0, 0], [0, 0, 1]) },
  cloth: { p: [TRAY.x - 0.1, 0.028, TRAY.z + 0.045], q: [...NONE] as Q4 },
  shears: { p: [TRAY.x - 0.025, 0.026, TRAY.z + 0.05], q: turned(E, [0, 0, 1]) },
  sieve: { p: [SIEVE_HOME.x, SIEVE_HOME.y, SIEVE_HOME.z], q: turned([0, 0, 1], E) },
  pipe: { p: [0, PIPE_FOOT, 0], q: [...NONE] as Q4 },
  irons: { p: [1.66, 0, -1.05], q: turned(IRONS_UP, IRONS_SIDE) },
}
/** a sack's place on the deck, the `i`th from the bottom: lying, its front up, its top away from the owner's side */
export const sackHome = (i: number): Put => ({ p: [RACK.x, deckY + SACK.thick * (0.5 + i), RACK.z + 0.175], q: turned(N, E) })
/** the charcoal as it lies on the bed; and where each of it ends up, stood in the pail */
const IN_PAIL = [[-0.05, 0.05, 0.3, 0.2], [0.05, -0.04, -0.3, 0.25], [0.02, 0.07, 0.1, -0.35], [-0.03, -0.06, 0.35, -0.1], [0.07, 0.03, -0.2, -0.2], [-0.07, 0, 0.25, 0.05], [0.01, -0.01, -0.05, 0.1], [0.04, 0.06, -0.25, -0.15]] as const
export const PICKS = IN_PAIL.length
export const stubLies = (l: Lying): Put => ({ p: [...l.p], q: turned(l.way, Math.abs(l.way[1]) > 0.9 ? E : UP) })
export const stubBinned = (i: number, l: Lying): Put => { const [x, z, a, b] = IN_PAIL[i]; return { p: [PAIL.x + x, 0.045 + 0.47 * l.long, PAIL.z + z], q: turned(unit([a, 1, b]), E) } }
export const lumpLies = (i: number): Put => ({ p: [LUMP_AT[i][0], SALT.y + 0.05, LUMP_AT[i][1]], q: turned(unit([0.2 - 0.5 * i, 1, 0.1]), E) })
export const lumpBinned = (i: number): Put => ({ p: [PAIL.x + (i ? 0.045 : -0.05), i ? 0.215 : 0.19, PAIL.z + (i ? 0.03 : -0.035)], q: turned(unit([0.4 - 0.9 * i, 1, 0.3]), E) })

// ---- how he's got it
export type HearthPose = {
  step: HearthStep | null
  /** where he stands (x, z), which way he's turned (radians, about y: 0 the owner's side), bent at the waist, let down at the knees, his head bowed; and turned from there to what he's at */
  x: number; z: number; yaw: number; bend: number; squat: number; nod: number; look: number
  /** his own right hand and his left, where each palm is; null: hanging */
  right: V3 | null; left: V3 | null
  /** every tool: where it is, and in his hands or not; the pole a head's on, whichever's out (its own up its length, from the head) */
  things: Record<ThingId, Put & { out: boolean }>
  pole: Put
  /** the irons' tips so far apart (m, each from the middle) */
  open: number
  /** last night's charcoal (the plan's `lies`), whether it's been taken up; and the lumps: where each is; not seen yet (under the salt), its size 0 */
  stubs: (Put & { moved: boolean })[]; lumps: (Put & { size: number })[]
  /** the sack he has: which, where, sewn or cut open or folded flat, and how full */
  sack: Put & { i: number; shape: 'full' | 'open' | 'flat'; fill: number; out: boolean }
  /** salt in the sieve and what won't go through it (0..1); salt falling: out of the sieve, or the sack's mouth, from there down, so much of it (0..1) */
  sifting: number; dross: number
  fall: { of: 'sieve' | 'sack' | null; at: V3; k: number }
  /** how far along the guard he's wiped (0..1; -1: he isn't), the pipe's soot (1..0) */
  wiped: number; soot: number
  /** just now: the mallet's hit, a stub or a lump's dropped in the pail, the scissors have shut (counted, so each is heard once) */
  hits: number; drops: number; snips: number
}
const put = (): Put => ({ p: [0, 0, 0], q: [0, 0, 0, 1] })
export const newHearthPose = (): HearthPose => ({
  step: null, x: AT_BED.x, z: AT_BED.z, yaw: 1.5 * Math.PI, bend: 0, squat: 0, nod: 0, look: 0, right: null, left: null,
  things: Object.fromEntries(Object.keys(HOMES).map((k) => [k, { ...put(), out: false }])) as HearthPose['things'],
  pole: put(), open: 0, stubs: IN_PAIL.map(() => ({ ...put(), moved: false })), lumps: LUMP_AT.map(() => ({ ...put(), size: 0 })),
  sack: { ...put(), i: 0, shape: 'full', fill: 1, out: false }, sifting: 0, dross: 0, fall: { of: null, at: [0, 0, 0], k: 0 }, wiped: -1, soot: 1, hits: 0, drops: 0, snips: 0,
})
const lay = (to: Put, from: Put) => { for (let i = 0; i < 3; i++) to.p[i] = from.p[i]; for (let i = 0; i < 4; i++) to.q[i] = from.q[i] }
const move = (to: Put, p: Readonly<V3>, q: Readonly<Q4>) => { to.p[0] = p[0]; to.p[1] = p[1]; to.p[2] = p[2]; to.q[0] = q[0]; to.q[1] = q[1]; to.q[2] = q[2]; to.q[3] = q[3] }

// ---- where he stands
const RAD = Math.PI / 180
/** which way something at (x, z) is from (sx, sz): the owner's side 0 or 360, on round by the fire (270) and the customers' (180) to the bay's mouth (90) */
const toward = (x: number, z: number, sx: number, sz: number) => { const a = Math.atan2(x - sx, z - sz); return a < Math.PI / 2 ? a + 2 * Math.PI : a }
/** the corner of the bay nearest the customers' end: from there what's down that side of him isn't over the charcoal crate */
const CORNER = { x: 1.565, z: -0.1 }
/** before the tray and the pail, up to the table there; back from the pail, for what's held out over it; as far as there's room for him in the bay */
const AT_PIPE: readonly [number, number] = [1.7, -0.11], BACK: readonly [number, number] = [1.64, -0.54], BAY = { x: [1.565, 2.03], z: [-0.56, -0.1] } as const
/** before a pole's place at the stand; round at its open side, past the poles (nothing of theirs by his head as he bends to a sack); the way round their corner */
const beforePole = (id: PoleId): [number, number] => [RACK.x + POLES[id].x + 0.08, RACK.z + RACK.slot + 0.68]
const BY_SACKS: readonly [number, number] = [3.4, -1.6], ROUND: readonly [number, number] = [3.46, -0.5], BAG_YAW = toward(RACK.x, RACK.z - 0.085, BY_SACKS[0], BY_SACKS[1])
/** on at an even pace, eased only as he sets off and stops */
const step = (k: number, r = 0.22) => { const x = clamp(k); return x < r ? (x * x) / (2 * r * (1 - r)) : x > 1 - r ? 1 - ((1 - x) * (1 - x)) / (2 * r * (1 - r)) : (x - r / 2) / (1 - r) }
/** along from one place to another, by a third (none: straight), and which way that goes there */
function onWay(o: HearthPose, a: readonly [number, number], b: readonly [number, number], via: readonly [number, number] | null, k: number): number {
  const s = step(k)
  if (!via) { o.x = mix(a[0], b[0], s); o.z = mix(a[1], b[1], s); return toward(b[0], b[1], a[0], a[1]) }
  const l0 = Math.hypot(via[0] - a[0], via[1] - a[1]), l1 = Math.hypot(b[0] - via[0], b[1] - via[1]), c = l0 / (l0 + l1)
  // (round the corner, not to it)
  const p = clamp(s / c), q = clamp((s - c) / (1 - c)), w = 0.22, near = clamp(1 - Math.abs(s - c) / w)
  const x = s < c ? mix(a[0], via[0], p) : mix(via[0], b[0], q), z = s < c ? mix(a[1], via[1], p) : mix(via[1], b[1], q)
  o.x = x + (mix(a[0], b[0], c) - via[0]) * 0.28 * near * near; o.z = z + (mix(a[1], b[1], c) - via[1]) * 0.28 * near * near
  const y0 = toward(via[0], via[1], a[0], a[1]), y1 = toward(b[0], b[1], via[0], via[1])
  return mix(y0, y1, ease((s - c + 0.12) / 0.24))
}
/** where he is as a step ends: where its tool lives */
const endsAt = (p: HearthPart): HearthSpot => (p.id === 'pour' ? 'sacks' : WORK[p.id as keyof typeof WORK].at)
const spotAt = (s: HearthSpot, id: PoleId): readonly [number, number] => (s === 'bay' ? [AT_BED.x, AT_BED.z] : s === 'sacks' ? BY_SACKS : beforePole(id))
const POLE_OF: Partial<Record<HearthStep, PoleId>> = { dig: 'shovel', press: 'block', comb: 'rake', guard: 'wiper' }

// ---- at the bed with a pole
/** the poles pass him on his right: carried upright so far off him, and at work so far off his head's middle; his left hand so far before the middle of his grip, his right so far behind it; he's
 * turned so far to his right of what he's at, so that it goes across before him; and steps back from what's nearer him than that */
const ASIDE = 0.6, CLEAR = 0.55, FORE = 0.4, AFT = 0.12, ASKEW = 46 * RAD, NEAREST = 1.3
/** how far his head's gone forward over his feet, bent so far (measured on his figure) */
const headOver = (bend: number) => 0.94 * Math.sin(bend) - 0.27 * bend
/** he looks at (x, z), as far round as his neck goes */
const LOOKS = 0.8
const looksAt = (o: HearthPose, x: number, z: number, k = 1) => { o.look = clamp(toward(x, z, o.x, o.z) - o.yaw, -LOOKS, LOOKS) * k }
/** the spare charcoal stacked behind him on his right (decor/Decor's Crate): a pole's end goes over it */
const CRATE = { x: [1.36, 2.1], z: [-2, -1.12], top: 0.42 } as const
/** how far down a pole from its head his grip is in the stand, and as he carries it upright; how high a pole's middle is over the frame's edge */
const GRIP_S = 1.3, OVER_RIM = 0.25
/** where nothing of a pole he's working with may come: the stand behind him, its posts and what's stood in it, from its near side to its far, and its front */
const STAND = { x: [2.42, 2.95], z: -1 } as const
type Stance = { x: number; z: number; yaw: number; bend: number; c: V3; d: V3; s: number }
const ST: Stance = { x: 0, z: 0, yaw: 0, bend: 0, c: [0, 0, 0], d: [0, 1, 0], s: 1 }
/** the less of two, or the more, one going over into the other */
const soft = (a: number, b: number, way: 1 | -1, r = 0.05) => (a + b + way * Math.sqrt((a - b) * (a - b) + r * r)) / 2
/** how he stands and holds it, its working end at (x, y, z), so `long` from there to its butt; `side`: that goes past the stand on the table's side (1), or before it (0) */
function stance(x: number, y: number, z: number, long: number, side: number, o = ST): Stance {
  // (a step into the corner for what's down the customers' side of him)
  const w = span(-0.8, -1.5, z) * span(-0.5, 0.3, x)
  o.x = mix(AT_BED.x, CORNER.x, w); o.z = mix(AT_BED.z, CORNER.z, w)
  let ex = x - o.x, ez = z - o.z, far = Math.hypot(ex, ez)
  // (back from what's too near him, as far as the bay goes)
  const off = far - NEAREST, back = (Math.sqrt(off * off + 0.05) - off) / 2 / far
  o.x = clamp(o.x - ex * back, BAY.x[0], BAY.x[1]); o.z = clamp(o.z - ez * back, BAY.z[0], BAY.z[1])
  ex = x - o.x; ez = z - o.z; far = Math.hypot(ex, ez)
  o.bend = 0.05 + 0.22 * span(1.4, 2.9, far)
  // which way it goes from there, round from along the table toward the customers: past him on his right, so far off that it's clear of his head
  const over = headOver(o.bend)
  let by = CLEAR
  for (let i = 0; i < 3; i++) by = CLEAR + over * Math.sin(ASKEW + Math.asin(Math.min(0.95, by / far)))
  const own = Math.atan2(ez, -ex) + Math.asin(Math.min(0.95, by / far))
  // (its butt not in among what's in the stand)
  const before = z > STAND.z ? Math.atan2(z - STAND.z, Math.min(STAND.x[1] - x, long)) : -Math.atan2(STAND.z - z, STAND.x[0] - x), past = Math.min(0.98 * (x + 0.05), Math.acos(clamp((STAND.x[0] - 0.08 - x) / long, -1, 1)))
  const a = own + (mix(soft(own, before, -1), soft(own, past, 1), clamp(side)) - own) * span(-0.2, 0.28, x), ca = Math.cos(a), sa = Math.sin(a)
  // (and he goes along with it where it'd come nearer him than that, or too far off to reach, as far as there's room for him)
  const nearer = by - (o.x - x) * sa - (o.z - z) * ca, off_ = Math.abs(a) > 1.1 ? 0 : nearer > 0 ? nearer : Math.min(0, nearer + 0.2)
  o.z = clamp(o.z + off_ / Math.max(0.5, ca), BAY.z[0], BAY.z[1])
  ex = x - o.x; ez = z - o.z; far = Math.hypot(ex, ez)
  const c = Math.cos(ASKEW), s = Math.sin(ASKEW)
  o.yaw = toward(o.x + ex * c - ez * s, o.z + ez * c + ex * s, o.x, o.z)
  // (its middle beside him: or as far out along it as he has pole for)
  const m = clamp((o.x - x) * ca - (o.z - z) * sa, 0.95, long - AFT - 0.1)
  o.c[0] = x + ca * m; o.c[2] = z - sa * m
  // (low, under his face: just over the frame)
  o.c[1] = mix(0.44, 0.37, span(0.85, 1.9, m))
  let least = o.c[1]
  // (and over the frame on his side)
  if (x < SALT.u[1] - 0.05 && ca > 0.1) least = Math.max(least, y + ((OVER_RIM - y) * m * ca) / (SALT.u[1] - x))
  // (its end up over the crate, as much of it as is over there)
  for (let i = 0; i <= 14; i++) {
    const s = m * 0.6 + ((long - m * 0.6) * i) / 14, px = x + ca * s, pz = z - sa * s, in_ = Math.min(px - CRATE.x[0], CRATE.x[1] - px, CRATE.z[1] - pz) + 0.21
    if (in_ > 0) least = Math.max(least, mix(o.c[1], y + ((CRATE.top - y) * m) / s, ease(in_ / 0.2)))
  }
  o.c[1] = Math.min(0.9, least)
  const e = [o.c[0] - x, o.c[1] - y, o.c[2] - z]
  o.s = Math.hypot(e[0], e[1], e[2])
  for (let i = 0; i < 3; i++) o.d[i] = e[i] / o.s
  return o
}
const H = [0, 0, 0, 0, 0]
/** from one place by him to another, round him, not through him (each told from where he is), a little further off him on the way */
function round(o: HearthPose, ax: number, ay: number, az: number, bx: number, by: number, bz: number, k: number, out = 0.08): V3 {
  const a = Math.atan2(ax, az), b = Math.atan2(bx, bz), at = a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, r = mix(Math.hypot(ax, az), Math.hypot(bx, bz), k) + out * Math.sin(Math.PI * k)
  return [o.x + Math.sin(at) * r, mix(ay, by, k), o.z + Math.cos(at) * r]
}
/** a pole's step: taken from its place, over to the bed upright, down onto it, along its way, and back */
function poling(p: HearthPart, id: PoleId, u: number, from: HearthSpot, o: HearthPose) {
  const own = WORK[p.id as keyof typeof WORK].take, w0 = p.take - own, v = u - w0, ends = p.to - p.from - p.put, back = u - ends, L = POLES[id].long, blade = id === 'shovel' ? BLADE : 0
  // (the shovel's still on its way back from the pail)
  const late = id === 'shovel' ? 0.75 : 0
  headAt(p, clamp(u, p.take, ends + (late && SWUNG)), H)
  // (how far over from upright to lying along his side, 0..1, evenly: down first with its end behind him over the bay's floor, and only then round to where it's to work, over what's on the bed)
  const r = u < p.take ? clamp((v - own + 1.4) / 1.4) : 1 - clamp((back - late) / 1.4)
  const st = stance(H[0], H[2] + 0.17 * (1 - ease((r - 0.75) / 0.25)), H[1], L + blade, H[4]), at = beforePole(id)
  if (u < w0) {
    const way = onWay(o, spotAt(from, id), at, from === 'sacks' ? ROUND : null, u / w0), turn = Math.sin(Math.PI * clamp(u / w0)) ** 2
    o.yaw = mix(mix(from === 'bay' ? 1.5 * Math.PI : BAG_YAW, Math.PI, ease(u / w0)), from === 'bay' ? (way < Math.PI ? way : way - 2 * Math.PI) : way, (from === 'bay' ? 0.45 : 0.65) * turn)
    o.bend = o.nod = 0
    return
  }
  const fetching = u < p.take
  const down = ease(r)
  const go = fetching ? step((v - 0.42) / (own - 0.42 - 0.42)) : 1 - step((back - 0.32 - late) / (p.put - 0.56 - 0.32 - late))
  const out = fetching ? span(0.2, 0.8, v) : 1 - span(p.put - 0.64, p.put - 0.18, back)
  o.x = mix(at[0], st.x, go); o.z = mix(at[1], st.z, go)
  // (away from the table behind him while it's upright there)
  o.z = mix(Math.max(o.z, -0.33), o.z, Math.max(down, span(2.1, 2.5, o.x)))
  o.yaw = mix(Math.PI, st.yaw, ease(go))
  o.bend = mix(0.04, st.bend, down); o.nod = mix(0.05, 0.2, down)
  looksAt(o, H[0], H[1], ease((r - 0.45) / 0.5))
  const home = HOMES[id], s0 = GRIP_S - (2.2 - L), lift = Math.sin(Math.PI * clamp(out)) * 0.04 + 0.08 * out
  // (out toward him first and then across: the table's corner's there; and no nearer it than that all along the bay)
  const cy = home.p[1] - s0
  const c: V3 = [mix(home.p[0], o.x - 0.04, out * out), cy + lift, mix(home.p[2], Math.max(o.z - ASIDE, -0.93), 1 - (1 - out) * (1 - out))]
  // (its end's clear of the floor again before it's drawn in over the table, or let out over it)
  const outward = ease((r - 0.4) / 0.6), S = mix(s0, st.s - blade, outward), C = round(o, c[0] - o.x, c[1], c[2] - o.z, st.c[0] - st.x, st.c[1], st.c[2] - st.z, outward)
  C[1] = mix(c[1], st.c[1], ease(r / 0.62)) + 0.12 * Math.sin(Math.PI * r)
  // (over from upright to where it lies along his side)
  const a = mix(-Math.PI / 2, Math.asin(st.d[1]), ease(r / 0.6)), ca = Math.cos(a), h = mix(0.14, Math.atan2(st.d[2], st.d[0]), ease((r - 0.5) / 0.5))
  const d: V3 = [Math.cos(h) * ca, Math.sin(a), Math.sin(h) * ca]
  const J = add3(C, d, -S)
  let q: Q4
  if (id === 'shovel') {
    const lev = unit(cross(d, UP)), up = cross(lev, d), r = H[3] * down
    q = turned(d, [lev[0] * Math.cos(r) + up[0] * Math.sin(r), lev[1] * Math.cos(r) + up[1] * Math.sin(r), lev[2] * Math.cos(r) + up[2] * Math.sin(r)])
    if (down < 1) q = slerp(HEAD_HOME, q, ease(down * 1.4))
  } else {
    const way = H[3], side: V3 = id === 'block' ? [-Math.sin(way), 0, Math.cos(way)] : id === 'rake' ? [Math.cos(way), 0, Math.sin(way)] : [1, 0, 0]
    q = slerp(HEAD_HOME, turned(UP, side), down)
  }
  const t = o.things[id]
  t.out = true
  move(t, J, q)
  move(o.pole, J, turned(d, id === 'shovel' ? turn3(q, E) : Math.abs(d[1]) > 0.9 ? E : UP))
  if (v > 0 && (fetching || back < p.put - 0.14)) { o.right = add3(C, d, AFT); o.left = add3(C, d, -mix(FORE, 0.2, span(0.75, 1.2, Math.hypot(C[0] - o.x, C[2] - o.z)))) }
}

// ---- in the bay: the irons, the pipe, the sieve
/** which way over the ground they go from what they've hold of, at (x, z), to his hand: toward him where that's far off, the nearer it is the further round to his right (his hand never in
 * before his face) */
function runTo(x: number, z: number, sx: number, sz: number): [number, number] {
  const l = Math.hypot(sx - x, sz - z) || 1, fx = (sx - x) / l, fz = (sz - z) / l, a = 0.22 + 1.5 * span(1.35, 0.45, l), c = Math.cos(a), s = Math.sin(a)
  return [fx * c + fz * s, fz * c - fx * s]
}
/** their run up to the hand, that so high */
function ironsUp(y: number, run: readonly [number, number], hand: number): V3 {
  const up = clamp((hand - y) / IRON_L, 0.2, 0.97), c = Math.sqrt(1 - up * up)
  return [run[0] * c, up, run[1] * c]
}
const B3: V3 = [0, 0, 0]
/** the irons so: their tips at `p`, going from there `run`'s way; `w`: how far they've come from how they stand in their place to how he works with them; `radial`: they open along that (over a
 * pipe's lip), else across it */
function irons(o: HearthPose, p: Readonly<V3>, run: readonly [number, number], w: number, hand: number, radial: boolean, open: number) {
  const u = ironsUp(p[1], run, hand), [bx, bz] = run
  // (from how they stand there: their run and the way they open each on its own; out by their place, that's near enough how they open there)
  const side: V3 = radial ? [bx, 0, bz] : [bz, 0, -bx], up = w >= 1 ? u : unit(mix3(IRONS_UP, u, w)), q = turned(up, w >= 1 ? side : unit(mix3(IRONS_SIDE, side, w)))
  o.things.irons.out = true
  move(o.things.irons, p, q)
  o.open = open
  const U = turn3(q, UP)
  o.right = add3(p, U, IRON_L)
}
const IRONS_HAND = add3(HOMES.irons.p, IRONS_UP, IRON_L)
const K3 = (keys: readonly Key[], t: number): V3 => { keyed(keys, t, B3); return [B3[0], B3[1], B3[2]] }
/** turned toward what his hands are at, not all the way */
const faces = (o: HearthPose, x: number, z: number, most = 0.86) => { o.yaw = 1.5 * Math.PI + (toward(x, z, o.x, o.z) - 1.5 * Math.PI) * most; looksAt(o, x, z, most) }
/** reaching far out with the irons: his right shoulder first, the rest of him turned away behind it, his eyes still on what he's at */
const reaches = (o: HearthPose, x: number, z: number, k: number) => { o.yaw += 0.5 * k * span(0.95, 1.45, Math.hypot(x - o.x, z - o.z)); looksAt(o, x, z, k) }

const OVER_PAIL: V3 = [PAIL.x - 0.03, 0.4, PAIL.z - 0.03]
/** the irons' tips by their place, on the way out to the bed or back: over the table's corner, round him */
const BY_REST: V3 = [1.22, 0.32, -0.86]
const PICKED = new WeakMap<HearthPart, Key[]>()
function pickKeys(p: HearthPart, lies: readonly Lying[]): Key[] {
  const e = eachOf(p), k: Key[] = [[0, HOMES.irons.p, 1], [0.4, HOMES.irons.p, 1], [0.95, BY_REST]]
  for (let i = 0; i < p.strokes; i++) {
    const [x, y, z] = lies[i].p, t = p.take + i * e, on = y + 0.01
    k.push([t, [x, on + 0.15, z]], [t + 0.11 * e, [x, on, z], 1], [t + 0.17 * e, [x, on, z], 1], [t + 0.27 * e, [x + 0.12, 0.37, z + 0.04]])
    k.push([t + 0.56 * e, OVER_PAIL], [t + 0.62 * e, [PAIL.x - 0.02, 0.3, PAIL.z - 0.02], 1], [t + 0.7 * e, [PAIL.x - 0.08, 0.38, PAIL.z - 0.1]])
  }
  const T = p.to - p.from
  k.push([T - p.put + 0.2, [1, 0.42, 0.02]], [T - p.put + 0.82, BY_REST], [T - p.put + 1.3, HOMES.irons.p, 1])
  return k
}
/** last night's charcoal, a piece at a time */
function picking(p: HearthPart, u: number, lies: readonly Lying[], o: HearthPose) {
  let keys = PICKED.get(p)
  if (!keys) PICKED.set(p, (keys = pickKeys(p, lies)))
  const T = p.to - p.from, e = eachOf(p), at = K3(keys, u), w = clamp((u - p.take) / e, 0, p.strokes - 1e-6), i = Math.floor(w), k = w - i, back = u - (T - p.put)
  const home = Math.min(span(0.4, 0.95, u), 1 - span(0.7, 1.28, back))
  const shut = u < p.take || back > 0 ? 0 : k < 0.12 ? 1 : k < 0.17 ? 1 - ease((k - 0.12) / 0.05) : k < 0.625 ? 0 : k < 0.66 ? ease((k - 0.625) / 0.035) : 1
  const busy = span(0, 0.55, u) * (1 - span(T - 0.65, T, u))
  faces(o, at[0], at[2], 0.82 * busy)
  reaches(o, at[0], at[2], busy)
  o.bend = 0.06 + 0.12 * span(0.9, 1.35, Math.hypot(at[0] - o.x, at[2] - o.z)); o.nod = 0.14
  const run = runTo(at[0], at[2], o.x, o.z)
  if (u < 0.4) o.right = [...IRONS_HAND]
  else if (back < 1.3) irons(o, at, run, home, Math.max(0.47, at[1] + 0.13), false, (lies[i].r + 0.022 * shut) * home)
  else if (back < 1.4) o.right = [...IRONS_HAND]
  if (u < p.take || back > 0) return
  // (what's between the tips; let go of, it falls the hand's breadth into the pail)
  lies.forEach((l, j) => {
    if (pickOf(j, p.strokes) !== i || k < 0.17) return
    const drop = ease((k - 0.63) / 0.07), from = stubLies(l), bin = stubBinned(j, l), side = j < p.strokes ? 0 : -0.055
    o.stubs[j].moved = true
    const q0 = slerp(from.q, turned([run[0], 0, run[1]], UP), span(0.17, 0.3, k)), dip = slerp(q0, turned(unit([run[0] * 0.5, -1, run[1] * 0.5]), E), span(0.36, 0.6, k))
    const on = mix3(from.p, [at[0] - run[1] * side, at[1] - 0.008, at[2] + run[0] * side], span(0.17, 0.27, k))
    move(o.stubs[j], mix3(on, bin.p, drop), slerp(dip, bin.q, drop))
  })
}

// the pipe. Cleaned, it's held in his left hand, its foot in over the pail and its top leant away from him: its middle, its up; the side of it his right hand's at, to his right and toward him;
// and how far round it's been turned in his hand
const PIPE_MID: V3 = [1.742, 0.45, 0.6], PIPE_A = unit([-0.1, 0.8, 0.59]), PIPE_N = squared([-0.71, 0, -0.71], PIPE_A), TURNED = 2.6
const heldAt = (by: number): Put => ({ p: add3(PIPE_MID, PIPE_A, -PIPE.long / 2), q: turned(PIPE_A, [Math.cos(by), 0, Math.sin(by)]) })
const PIPE_HELD = heldAt(0), PIPE_DONE = heldAt(TURNED), LEFT_PIPE = add3(add3(PIPE_MID, PIPE_A, -0.05), squared([1, 0, -0.25], PIPE_A), PIPE_R + 0.02)
/** its lip where the irons have it: on the side they come from, just under its top (its foot at `c`, he at (x, z)) */
const LIP = 0.018
const lipOf = (c: Readonly<V3>, x: number, z: number): V3 => { const d = runTo(c[0], c[2], x, z); return [c[0] + d[0] * PIPE_R, c[1] + PIPE.long - LIP, c[2] + d[1] * PIPE_R] }
/** its foot as it stands in the bed, and where the irons hold it out for his other hand to take, by the pail */
const STOOD: V3 = [0, PIPE_FOOT, 0], PASS: V3 = [1.32, 0.27, 0.38], BED_LIP = lipOf(STOOD, AT_BED.x, AT_BED.z), PASS_LIP = lipOf(PASS, AT_PIPE[0], AT_PIPE[1])
/** the irons laid by for a moment, on the table's edge between the bay and the tray, his hand's end of them to his right */
const LAID: V3 = [1.7, 0.009, 0.36], LAID_Q = turned(unit([-1, 0.012, 0]), [0, 0, 1]), LAID_HAND = add3(LAID, turn3(LAID_Q, UP), IRON_L)
const [U0, U1] = PIPE_UP, [I0, I1] = PIPE_IN
/** and when it's at the pail in the irons, let go of by them, those laid by */
const G0 = 3.3, G1 = 3.46, G2 = 4.05
/** (s into the putting back) taken up again and at it, and holding it: away with it */
const T0 = 1.45, T1 = 1.6
/** the irons' tips on their way to it, and from it; its foot, in them */
const TO_BED: Key[] = [[0, HOMES.irons.p, 1], [0.4, HOMES.irons.p, 1], [0.95, BY_REST], [1.64, add3(BED_LIP, [0.02, 0.1, 0])], [U0 - 0.08, BED_LIP, 1]]
const DRAWN: Key[] = [[U0, STOOD, 1], [U1, [0.03, PIPE_FOOT + PIPE_LIFT, 0.02]], [G0, PASS, 1]]
const LAY_BY: Key[] = [[G1, PASS_LIP, 1], [G1 + 0.12, add3(PASS_LIP, [-0.03, 0.05, -0.01])], [G1 + 0.4, add3(LAID, [-0.03, 0.24, 0.02])], [G2, LAID, 1]]
const TAKE_UP: Key[] = [[0.72, LAID, 1], [0.96, add3(LAID, [-0.03, 0.24, 0.02])], [1.32, add3(PASS_LIP, [-0.03, 0.06, -0.01])], [T0, PASS_LIP, 1]]
const STAND_IN: Key[] = [[T1, PASS, 1], [I0, [0.02, PIPE_FOOT + PIPE_LIFT, 0.02]], [I1, STOOD, 1]]
const AWAY: Key[] = [[I1 + 0.08, BED_LIP, 1], [I1 + 0.44, [0.7, 0.42, -0.4]], [I1 + 0.8, BY_REST], [I1 + 1.22, HOMES.irons.p, 1]]
/** the mallet by it, its head just touching: its handle's up, its grip; the cloth on it */
const TAP_UP = unit(add3(cross(PIPE_N, PIPE_A), PIPE_A, 0.87)), TAP_GRIP = add3(add3(add3(PIPE_MID, PIPE_A, 0.06), PIPE_N, PIPE_R + 0.052), TAP_UP, -0.205), CLOTH_Q = turned(PIPE_N, PIPE_A)
const clothAt = (slide: number) => add3(add3(PIPE_MID, PIPE_A, slide), PIPE_N, PIPE_R + 0.012)
/** how the strokes are shared: knocked, the mallet changed for the cloth, wiped */
const shares = (n: number) => { const knock = Math.max(1, Math.round(n / 3)); return [knock, knock + 1] }
/** knocked from so far in, about so often */
const KNOCK_FROM = 0.64, KNOCK_S = 0.34
/** where his left hand has it by its side, stood up and held out so */
const pipeSide = (pipe: Put): V3 => { const m = turn3(pipe.q, [0, 0.17, 0]); return [pipe.p[0] + m[0] + 0.096, pipe.p[1] + m[1], pipe.p[2] + m[2] + 0.042] }
function tubing(p: HearthPart, u: number, from: HearthSpot, o: HearthPose) {
  const w0 = p.take - WORK.tube.take, v = u - w0, T = p.to - p.from, back = u - (T - p.put), e = eachOf(p), [knocks, wipes] = shares(p.strokes)
  if (u < w0) { onWay(o, spotAt(from, 'shovel'), [AT_BED.x, AT_BED.z], null, u / w0); o.yaw = mix(Math.PI, 1.5 * Math.PI, ease(u / w0)); return }
  const { pipe, irons: ir, mallet, cloth } = o.things
  // (over to the pail with it, and back to the bed's side)
  const there = u < p.take ? span(U1 - 0.1, G0 + 0.05, v) : 1 - span(T1 + 0.08, I0 + 0.05, back)
  o.x = mix(AT_BED.x, AT_PIPE[0], there); o.z = mix(AT_BED.z, AT_PIPE[1], there)
  o.nod = 0.14
  /** the irons with their tips at `at` (having the pipe by its lip, or by themselves), and him turned to that, as far as he isn't yet to the pail */
  const work = (at: V3, c: Readonly<V3> | null, w: number, open: number, most: number, to: number) => {
    const run = c ? runTo(c[0], c[2], o.x, o.z) : runTo(at[0], at[2], o.x, o.z)
    irons(o, at, run, w, Math.max(0.44, at[1] + 0.1), true, open)
    faces(o, at[0], at[2], 0.88 * most)
    reaches(o, at[0], at[2], most)
    const yaw = o.yaw, look = o.look
    faces(o, PIPE_MID[0], PIPE_MID[2], 1)
    o.yaw = mix(yaw, o.yaw, to); o.look = mix(look, o.look, to)
    o.bend = 0.06 + 0.1 * span(0.95, 1.45, Math.hypot(at[0] - o.x, at[2] - o.z))
  }
  if (u < p.take) {
    const to = span(U1, G1, v)
    if (v < U0) {
      if (v < 0.4) { o.right = [...IRONS_HAND]; faces(o, HOMES.irons.p[0], HOMES.irons.p[2], 0.88 * span(0, 0.55, v)) } else work(K3(TO_BED, v), null, span(0.4, 0.95, v), v < U0 - 0.08 ? 0.04 * span(0.8, 1.5, v) : mix(0.04, 0.012, ease((v - U0 + 0.08) / 0.08)), span(0, 0.55, v), 0)
      return
    }
    // (drawn up out of the salt, and swung over to the pail; his left hand has it by the side there, and the irons are laid by)
    const c = K3(DRAWN, v), k = span(G1 - 0.02, G1 + 0.56, v)
    pipe.out = true
    move(pipe, c, NONE)
    if (k > 0) move(pipe, mix3(PASS, PIPE_HELD.p, k), slerp(NONE, PIPE_HELD.q, k))
    if (v > G0 - 0.36) o.left = mix3(pipeSide(v < G0 ? { p: PASS, q: [...NONE] as Q4 } : pipe), LEFT_PIPE, k)
    if (v < G1) work(lipOf(c, o.x, o.z), c, 1, 0.012, 1, to)
    else if (v < G2) {
      const at = K3(LAY_BY, v), laid = span(G1 + 0.04, G1 + 0.44, v)
      work(at, PASS, 1, 0.035 * (1 - laid), 1, to)
      const q = slerp(ir.q, LAID_Q, laid)
      move(ir, at, q); o.right = add3(at, turn3(q, UP), IRON_L)
    } else { faces(o, PIPE_MID[0], PIPE_MID[2], 1); o.bend = 0.06; ir.out = true; move(ir, LAID, LAID_Q); o.right = [...LAID_HAND] }
    return
  }
  if (back < 0.72) { ir.out = true; move(ir, LAID, LAID_Q) }
  if (back < 0) {
    faces(o, PIPE_MID[0], PIPE_MID[2], 1)
    o.bend = 0.06
    pipe.out = true
    lay(pipe, PIPE_HELD)
    o.left = [...LEFT_PIPE]
    const t = u - p.take, tc = knocks * e, s = t - tc, home = HOMES.mallet, ch = HOMES.cloth, n = Math.max(1, Math.round((tc - KNOCK_FROM) / KNOCK_S)), nth = (Math.min(t, tc) - KNOCK_FROM) / ((tc - KNOCK_FROM) / n)
    o.hits = Math.max(0, Math.floor(nth + 1e-6))
    // the mallet out of the tray, the pipe knocked with it from the wrist, and that put back
    if (s < 0.36) {
      if (t < 0.2) { o.right = mix3(LAID_HAND, home.p, ease(t / 0.2)); return }
      const up = span(0.2, 0.62, t) * (1 - span(0, 0.36, s)), a = nth > 0 && s < 0 ? 0.6 * Math.sin(Math.PI * (nth - Math.floor(nth))) ** 0.8 : 0
      const y = unit(add3(mix3([0, 0, 0], TAP_UP, Math.cos(a)), PIPE_N, Math.sin(a))), x = add3(mix3([0, 0, 0], PIPE_N, -Math.cos(a)), TAP_UP, Math.sin(a))
      mallet.out = true
      move(mallet, mix3(home.p, TAP_GRIP, up), slerp(home.q, turned(y, x), up))
      mallet.p[1] += 0.05 * Math.sin(Math.PI * up)
      o.right = add3(mallet.p, [0, 0.02, 0])
      o.soot = 1 - 0.35 * clamp(nth / n)
      return
    }
    // the cloth: up and down it, and round it as his other hand turns it
    const k = span(0.56, 0.94, s), w = t / e, on = w > wipes, wiping = clamp((w - wipes) / Math.max(1, p.strokes - wipes)), at = clothAt(on ? 0.1 * Math.sin(2 * Math.PI * (w - wipes)) : 0)
    if (on) lay(pipe, heldAt(TURNED * ease(wiping)))
    o.soot = 0.65 * (1 - wiping)
    if (s < 0.54) { o.right = mix3(add3(home.p, [0, 0.02, 0]), ch.p, ease((s - 0.36) / 0.18)); return }
    cloth.out = true
    move(cloth, mix3(ch.p, at, k), slerp(ch.q, CLOTH_Q, k))
    o.right = add3(cloth.p, PIPE_N, 0.03 * k)
    return
  }
  // the cloth back in the tray; the pipe stood up in his hand and held out, the irons to it; swung over the bed again, and let down where it was
  o.soot = 0
  o.hits = 0
  const upright = span(0.42, 1.14, back), to = 1 - span(T1, I0 + 0.05, back)
  faces(o, PIPE_MID[0], PIPE_MID[2], 1)
  o.bend = 0.06
  pipe.out = back < I1 + 0.04
  if (back < T1) move(pipe, mix3(PIPE_DONE.p, PASS, upright), slerp(PIPE_DONE.q, NONE, upright)); else move(pipe, K3(STAND_IN, back), NONE)
  if (back < T1 - 0.02) o.left = mix3(LEFT_PIPE, pipeSide({ p: PASS, q: [...NONE] as Q4 }), upright)
  if (back < 0.36) {
    const k = span(0, 0.35, back), ch = HOMES.cloth
    cloth.out = true
    move(cloth, mix3(clothAt(0), ch.p, k), slerp(CLOTH_Q, ch.q, k))
    o.right = add3(cloth.p, PIPE_N, 0.03 * (1 - k))
  } else if (back < 0.72) o.right = mix3(add3(HOMES.cloth.p, [0, 0.01, 0]), LAID_HAND, span(0.36, 0.7, back))
  else if (back < T1) {
    const at = K3(TAKE_UP, back), up = span(0.86, 1.34, back)
    work(at, PASS, 1, back < T0 ? 0.035 * up : mix(0.035, 0.012, (back - T0) / (T1 - T0)), 1, to)
    if (up < 1) { const q = slerp(LAID_Q, ir.q, up); move(ir, at, q); o.right = add3(at, turn3(q, UP), IRON_L) }
  } else if (back < I1 + 0.08) { const c = K3(STAND_IN, back); work(lipOf(c, o.x, o.z), c, 1, back < I1 ? 0.012 : mix(0.012, 0.035, (back - I1) / 0.08), 1, to) }
  else if (back < I1 + 1.22) work(K3(AWAY, back), null, 1 - span(I1 + 0.7, I1 + 1.2, back), 0.035 * (1 - span(I1 + 0.3, I1 + 0.7, back)), 1, 0)
  else { if (back < I1 + 1.3) o.right = [...IRONS_HAND]; faces(o, HOMES.irons.p[0], HOMES.irons.p[2], 0.88 * (1 - span(I1 + 1.22, p.put, back))) }
}

// the sieve: both hands to its rim
const SIEVE_Y = 0.36, SIEVE_OFF = 0.72, SIEVE_STEP: readonly [number, number] = [1.76, -0.3]
/** level before him, whichever way he's turned: its own x to his right */
const level = (yaw: number, tip = 0, roll = 0): Q4 => {
  const f: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], r: V3 = [-f[2], 0, f[0]]
  // (`tip`: its far edge down; `roll`: its left edge down)
  const up = unit([f[0] * Math.sin(tip) - r[0] * Math.sin(roll), Math.cos(tip) * Math.cos(roll), f[2] * Math.sin(tip) - r[2] * Math.sin(roll)])
  return turned(up, r)
}
const sieveHands = (o: HearthPose) => {
  const s = o.things.sieve
  o.right = add3(s.p, turn3(s.q, [0.275, 0.03, 0.05])); o.left = add3(s.p, turn3(s.q, [-0.275, 0.03, 0.05]))
}
function sifting(p: HearthPart, u: number, from: HearthSpot, o: HearthPose) {
  const own = WORK.sieve.take, w0 = p.take - own, v = u - w0, T = p.to - p.from, back = u - (T - p.put), e = eachOf(p), sieve = o.things.sieve, home = HOMES.sieve
  if (u < w0) { onWay(o, spotAt(from, 'shovel'), [AT_BED.x, AT_BED.z], null, u / w0); o.yaw = mix(Math.PI, 1.5 * Math.PI, ease(u / w0)); return }
  const turnTo = toward(home.p[0], home.p[2] - 0.1, SIEVE_STEP[0], SIEVE_STEP[1]), spot = (i: number) => SIFT_AT[Math.min(p.strokes - 1, Math.max(0, i)) % SIFT_AT.length]
  const before = (x: number, z: number) => toward(x, z, AT_BED.x, AT_BED.z), [fx, fz] = spot(0), first = before(fx, fz)
  if (u < p.take) {
    const go = span(0, 0.6, v), come = span(0.84, own - 0.04, v)
    o.x = mix(mix(AT_BED.x, SIEVE_STEP[0], go), AT_BED.x, come); o.z = mix(mix(AT_BED.z, SIEVE_STEP[1], go), AT_BED.z, come)
    const yaw1 = 1.5 * Math.PI + 0.7 * (first - 1.5 * Math.PI)
    o.yaw = mix(mix(1.5 * Math.PI, turnTo, go), yaw1, come)
    o.bend = 0.24 * go * (1 - come); o.squat = 0.2 * go * (1 - come); o.nod = 0.18
    if (v < 0.36) return
    sieve.out = v > 0.74
    if (sieve.out) {
      const lift = span(0.74, 0.94, v), k = span(0.84, own - 0.1, v), hold: V3 = [o.x + Math.sin(o.yaw) * SIEVE_OFF, mix(-0.2, SIEVE_Y, k), o.z + Math.cos(o.yaw) * SIEVE_OFF]
      const off: V3 = [home.p[0], home.p[1] + 0.05 * lift, home.p[2] + 0.1 * lift]
      move(sieve, mix3(off, hold, span(0.84, 1.3, v)), slerp(home.q, level(o.yaw), span(0.84, 1.4, v)))
    }
    sieveHands(o)
    return
  }
  sieve.out = true
  if (back < 0) {
    const w = (u - p.take) / e, i = Math.min(p.strokes - 1, Math.floor(w)), k = w - i, [x, z] = spot(i), [px, pz] = spot(i - 1), go = ease(k / SCOOPED[0])
    const yaw = 1.5 * Math.PI + 0.7 * (mix(i ? before(px, pz) : first, before(x, z), go) - 1.5 * Math.PI)
    o.yaw = yaw
    // (down into it and up under a load of it, away from him; shaken round over the place)
    const dig = Math.sin(Math.PI * clamp((k - SCOOPED[0] * 0.8) / (SCOOPED[1] - SCOOPED[0] * 0.8))), sh = clamp((k - SHAKEN[0]) / (SHAKEN[1] - SHAKEN[0])), [sx, sz] = sh > 0 && sh < 1 ? shakeAt(sh) : [0, 0]
    const f: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], reach = 0.1 * Math.sin(2 * Math.PI * clamp((k - SCOOPED[0] * 0.8) / (SCOOPED[1] - SCOOPED[0] * 0.8)))
    const y0 = 1.5 * Math.PI + 0.7 * (first - 1.5 * Math.PI), fromP: V3 = i ? [px, SIEVE_Y, pz] : [AT_BED.x + Math.sin(y0) * SIEVE_OFF, SIEVE_Y, AT_BED.z + Math.cos(y0) * SIEVE_OFF]
    const at = mix3(fromP, [x, SIEVE_Y, z], go)
    move(sieve, [at[0] - f[0] * reach + sx, at[1] - 0.13 * dig, at[2] - f[2] * reach + sz], level(yaw, 0.5 * dig, 0))
    o.sifting = k < 0.2 ? 0 : k < SCOOPED[1] ? ease((k - 0.2) / (SCOOPED[1] - 0.2)) : 1 - sh
    o.dross = clamp((i + (k < 0.2 ? 0 : k < 0.5 ? (k - 0.2) / 0.3 : 1)) / p.strokes)
    if (sh > 0 && sh < 1) { o.fall.of = 'sieve'; o.fall.at = [...sieve.p]; o.fall.k = Math.sin(Math.PI * sh) ** 0.4 }
    o.bend = 0.06 + 0.12 * dig; o.nod = 0.16
    sieveHands(o)
    return
  }
  // what won't go through it knocked off into the pail, and it's hung up
  const [lx, lz] = spot(p.strokes - 1), yaw0 = 1.5 * Math.PI + 0.7 * (before(lx, lz) - 1.5 * Math.PI), over = span(0, 0.82, back), away = span(1.35, 2.45, back)
  const yaw1 = toward(PAIL.x, PAIL.z, BACK[0], BACK[1]) - 0.06, tilt = 0.95 * span(0.62, 0.9, back) * (1 - span(1.28, 1.48, back)), knock = back > 0.9 && back < 1.3 ? Math.abs(Math.sin(((back - 0.9) / 0.2) * Math.PI)) : 0
  // (on round to its peg by the bay's mouth, and on round from there to the bed)
  const go = span(1.35, 2.25, back), come = span(2.77, 3.35, back), peg = turnTo + 2 * Math.PI
  o.yaw = mix(mix(yaw0, yaw1, over), peg, away)
  o.x = mix(mix(mix(AT_BED.x, BACK[0], over), SIEVE_STEP[0], go), AT_BED.x, come); o.z = mix(mix(mix(AT_BED.z, BACK[1], over), SIEVE_STEP[1], go), AT_BED.z, come)
  if (come > 0) o.yaw = mix(peg, 3.5 * Math.PI, come)
  o.bend = 0.08 + 0.16 * away * (1 - come); o.squat = 0.2 * away * (1 - come); o.nod = 0.2 * (1 - come)
  const pail: V3 = [PAIL.x - 0.03, 0.5 + 0.03 * knock, PAIL.z - 0.24]
  // (held before him as he turns with it)
  const held: V3 = [o.x + Math.sin(o.yaw) * SIEVE_OFF, mix(0.42, -0.28, span(1.8, 2.43, back)), o.z + Math.cos(o.yaw) * SIEVE_OFF]
  const mid = mix3(round(o, lx - o.x, SIEVE_Y, lz - o.z, pail[0] - o.x, pail[1], pail[2] - o.z, over), held, span(1.32, 1.65, back)), hung = span(2.39, 2.69, back)
  sieve.out = back < 2.69
  if (sieve.out) move(sieve, mix3(mid, home.p, hung), slerp(level(o.yaw, tilt, 0), home.q, span(1.65, 2.43, back)))
  o.dross = 1 - ease((back - 0.88) / 0.4)
  if (back < 2.77) sieveHands(o)
}

// ---- a sack of salt
/** where he has it lying on the frame, its foot toward him and its mouth out over the bed, and where he stands to it; its mouth as it's tipped, and how far down that is from lying flat */
const SACK_ON: V3 = [1.25, 0.302, AT_BED.z + 0.02], SACK_LIES = turned([-1, 0, 0], N), BY_SACK: readonly [number, number] = [1.8, AT_BED.z]
const MOUTH: V3 = [0.6, 0.43, AT_BED.z + 0.02], TIPPED = 0.44
/** the scissors at it, by so many snips along: the rings' end of them, in his right hand */
const SNIP = turned(unit([-0.35, -0.06, 0.93]), UP), snipAt = (n: number): V3 => [SACK_ON[0] - SACK.long + 0.09, 0.33, SACK_ON[2] - 0.32 + 0.1 * n]
/** (which of them he takes: from the top of the pile down) */
const pileOf = (plan: HearthPlan) => Math.max(plan.bags, plan.pile ?? 0)
export function sackOf(plan: HearthPlan, part: HearthPart) { let left = pileOf(plan); for (const p of plan.parts) { if (p.id !== 'pour') continue; left--; if (p === part) return left } return 0 }
/** how the `i`th sack of the pile from the bottom is, `t` s into it: whole in its place, his to carry (the pose's `sack` has how), or folded up empty */
export function pileNow(plan: HearthPlan, t: number, i: number): 'whole' | 'his' | 'empty' {
  for (const p of plan.parts) if (p.id === 'pour' && sackOf(plan, p) === i) return t < p.from ? 'whole' : t < p.to ? 'his' : 'empty'
  return 'whole'
}
function pouring(plan: HearthPlan, p: HearthPart, u: number, from: HearthSpot, o: HearthPose) {
  const own = POUR.take, w0 = p.take - own, v = u - w0, T = p.to - p.from, back = u - (T - p.put), sack = o.sack, i = sackOf(plan, p), home = sackHome(i), bed = BY_SACK
  sack.i = i; sack.shape = 'full'; sack.fill = 1
  lay(sack, home)
  if (u < w0) { const way = onWay(o, spotAt(from, 'shovel'), BY_SACKS, ROUND, u / w0), s = step(u / w0); o.yaw = mix(mix(from === 'bay' ? 1.5 * Math.PI : Math.PI, way, ease(s / 0.6)), BAG_YAW, ease((s - 0.66) / 0.34)); return }
  const T0 = 0.3
  // (in both arms, across him, its front up)
  const arms = (): Put => { const f: V3 = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], r: V3 = [-f[2], 0, f[0]]; const y = unit([r[0], 0.06, r[2]]); return { p: [o.x + f[0] * 0.43 - y[0] * SACK.long * 0.5, 0.02, o.z + f[2] * 0.43 - y[2] * SACK.long * 0.5], q: turned(y, unit([-f[0], 0.12, -f[2]])) } }
  const hugs = () => { o.right = add3(sack.p, turn3(sack.q, [0.03, 0.4, -0.07])); o.left = add3(sack.p, turn3(sack.q, [0.03, 0.12, -0.07])) }
  if (u < p.take) {
    const lift = span(T0, 0.85, v), walk = clamp((v - 0.7) / (own - 0.3 - 0.7)), stood = span(own - 0.8, own - 0.04, v)
    const way = onWay(o, BY_SACKS, bed, ROUND, walk), s = step(walk)
    o.yaw = mix(mix(BAG_YAW, way, ease(s / 0.25)), 1.5 * Math.PI, ease((s - 0.7) / 0.3))
    o.bend = 0.34 * Math.min(span(0, 0.28, v), 1 - lift) + 0.06; o.squat = 0.6 * Math.min(span(0, 0.28, v), 1 - lift); o.nod = 0.16
    if (v < T0) { sack.out = false; hugs(); return }
    sack.out = true
    const a = arms(), h = mix3(home.p, a.p, lift)
    h[1] += 0.06 * Math.sin(Math.PI * lift)
    move(sack, mix3(h, SACK_ON, stood), slerp(slerp(home.q, a.q, lift), SACK_LIES, stood))
    sack.p[1] += 0.17 * Math.sin(Math.PI * stood)
    hugs()
    // (laid down: a hand to either side of it)
    if (stood > 0) { const [r, l] = sides(sack, 0.26); o.right = mix3(o.right!, r, stood); o.left = mix3(o.left!, l, stood) }
    return
  }
  o.x = bed[0]; o.z = bed[1]; o.yaw = 1.5 * Math.PI; o.bend = 0.06; o.nod = 0.14
  sack.out = true
  if (back < 0) {
    const t = u - p.take, shears = o.things.shears, sh = HOMES.shears.p, t1 = TIP[0] * POUR.each, t2 = TIP[1] * POUR.each
    move(sack, SACK_ON, SACK_LIES)
    const [r0, l0] = sides(sack, 0.26)
    o.left = mix3(l0, add3(sack.p, turn3(sack.q, [-SACK.wide * 0.36, 0.38, 0.09])), span(0, 0.4, t) * (1 - span(t1 - 0.5, t1 - 0.08, t)))
    // the scissors off the tray, three snips along its mouth, and back
    const S0 = 0.66, C0 = 1.62, C1 = 1.8, C2 = 1.98, S1 = 2.72, had = t > S0 && t < S1
    const by = K3([[S0, sh, 1], [0.98, [1.3, 0.36, 0.28]], [1.3, [1.06, 0.46, -0.3]], [C0, snipAt(0), 1], [C1, snipAt(1), 1], [C2, snipAt(2), 1], [2.2, [1.04, 0.46, -0.25]], [2.44, [1.3, 0.36, 0.28]], [S1, sh, 1]], t)
    const toTray = span(0.05, S0, t) * (1 - span(0.9, 1.4, t)) + span(2.06, 2.5, t) * (1 - span(S1, t1 + 0.15, t))
    o.yaw += 0.8 * toTray; o.look = 0.2 * toTray
    if (t < S1 + 0.02) {
      if (had) { shears.out = true; const k = span(S0 + 0.04, 1.4, t) * (1 - span(2.06, S1 - 0.05, t)); move(shears, by, slerp(HOMES.shears.q, SNIP, k)) }
      o.right = t < S0 ? mix3(r0, sh, ease(t / (S0 - 0.02))) : add3(by, [0, 0.02, 0])
      o.snips = t < C0 + 0.02 ? 0 : t < C1 + 0.02 ? 1 : t < C2 + 0.02 ? 2 : 3
    } else o.right = mix3(sh, r0, span(S1 + 0.02, t1 + 0.06, t))
    sack.shape = t > C2 ? 'open' : 'full'
    // its foot lifted: tipped over the bed, shaken, and let down empty
    const over = span(t1, t1 + 0.55, t) * (1 - span(t2 - 0.06, t2 + 0.4, t))
    if (over > 0 || t > t1) {
      const shake = t > t2 - 0.55 && t < t2 ? 0.03 * Math.sin((t - t2) * 38) : 0, a = TIPPED * over, u3: V3 = [-Math.cos(a), -Math.sin(a), 0]
      const foot = mix3(SACK_ON, add3([MOUTH[0], MOUTH[1] + shake, MOUTH[2]], u3, -SACK.long), over)
      move(sack, foot, turned(u3, N))
      const [r, l] = sides(sack, 0.22)
      o.right = mix3(o.right!, r, span(t1, t1 + 0.14, t)); o.left = mix3(o.left!, l, span(t1, t1 + 0.14, t))
      sack.fill = 1 - 0.86 * clamp((t - t1 - 0.1) / (t2 - t1 - 0.2))
      const k = clamp((t - t1) / (t2 - t1))
      if (k > 0 && k < 1) { o.fall.of = 'sack'; o.fall.at = add3(foot, u3, SACK.long - 0.02); o.fall.k = Math.min(1, k * 7, (1 - k) * 5) }
      o.bend = 0.06 + 0.05 * over
    }
    // (folded up in his hands)
    const fold = span(t2 + 0.42, POUR.each - 0.02, t)
    if (fold > 0) folded(sack, fold, o)
    return
  }
  // back to the pile with it
  const walk = clamp((back - 0.1) / (p.put - 0.8)), way = onWay(o, bed, BY_SACKS, ROUND, walk), s = step(walk), laid = span(p.put - 0.95, p.put - 0.3, back)
  o.yaw = mix(mix(1.5 * Math.PI, way < Math.PI * 1.2 ? way : way - 2 * Math.PI, span(0, 0.95, back)), BAG_YAW, ease((s - 0.6) / 0.4))
  const f: V3 = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], k = span(0, 0.95, back), far = mix(BY_SACK[0] - FOLD_AT[0], 0.46, k), hold: V3 = [o.x + f[0] * far, mix(FOLD_AT[1], 0.1, k), o.z + f[2] * far]
  const place = foldHome(i)
  sack.shape = 'flat'
  const q = slerp(FOLD_Q, turned(UP, [-f[2], 0, f[0]]), k)
  move(sack, mix3(hold, place.p, laid), slerp(q, place.q, laid))
  o.bend = 0.08 + 0.3 * laid * (1 - span(p.put - 0.2, p.put, back)); o.squat = 0.4 * laid * (1 - span(p.put - 0.2, p.put, back)); o.nod = 0.14
  sack.out = back < p.put - 0.2
  if (sack.out) foldHands(o)
}
/** a hand to either side of it, so far up */
const sides = (s: Put, up: number): [V3, V3] => [add3(s.p, turn3(s.q, [SACK.wide * 0.5 + 0.015, up, 0.02])), add3(s.p, turn3(s.q, [-SACK.wide * 0.5 - 0.015, up, 0.02]))]
const FOLD_Q = turned(UP, N), FOLD_AT: V3 = [1.24, 0.36, AT_BED.z]
const foldHands = (o: HearthPose) => { o.right = add3(o.sack.p, turn3(o.sack.q, [0.15, -0.01, 0.02])); o.left = add3(o.sack.p, turn3(o.sack.q, [-0.15, -0.01, 0.02])) }
function folded(s: HearthPose['sack'], k: number, o: HearthPose) {
  const [r, l] = sides(s, 0.22)
  if (k > 0.35) { s.shape = 'flat'; move(s, FOLD_AT, FOLD_Q); foldHands(o); o.right = mix3(r, o.right!, ease((k - 0.35) / 0.65)); o.left = mix3(l, o.left!, ease((k - 0.35) / 0.65)) } else { s.fill = 0.14; o.right = r; o.left = l }
}
/** the empty one of the `i`th from the bottom, folded: stood on its edge between the full ones there still are and the poles' feet, leant on those; the last, flat on the bare deck */
const FOLD_LEAN = 0.19
export const foldHome = (i: number): Put => (i > 0
  ? { p: [RACK.x, deckY + 0.115 * Math.cos(FOLD_LEAN) + 0.001, RACK.z + 0.232], q: turned([0, Math.sin(FOLD_LEAN), -Math.cos(FOLD_LEAN)], E) } : { p: [RACK.x, deckY + 0.002, RACK.z - 0.1], q: turned(UP, E) })

// ---- all of it
const NOW = newHearthNow()
/** how it all stands `t` s into the plan */
export function hearthPose(plan: HearthPlan, t: number, o: HearthPose = newHearthPose()): HearthPose {
  hearthAt(plan, t, NOW)
  const i = Math.min(NOW.i, plan.parts.length - 1), p = plan.parts[i], over = NOW.id === null
  for (const id of Object.keys(HOMES) as ThingId[]) { lay(o.things[id], HOMES[id]); o.things[id].out = false }
  o.right = o.left = null
  o.x = AT_BED.x; o.z = AT_BED.z; o.yaw = 1.5 * Math.PI; o.bend = o.squat = o.nod = o.look = 0
  o.open = 0; o.sifting = 0; o.dross = 0; o.wiped = -1; o.fall.of = null; o.fall.k = 0; o.hits = o.drops = o.snips = 0; o.sack.out = false
  o.step = NOW.id
  if (!p) return o
  const u = over ? p.to - p.from : t - p.from
  // what's been and gone before: the stubs and the lumps in the pail, the pipe clean
  const has = (id: HearthStep) => plan.parts.findIndex((x) => x.id === id), picked = has('stubs'), dug = has('dig'), cleaned = has('tube')
  const w0 = i === picked && !over ? (u - p.take) / eachOf(p) : -1
  plan.lies.forEach((l, j) => {
    const s = o.stubs[j], n = pickOf(j, picked >= 0 ? plan.parts[picked].strokes : 1)
    s.moved = picked >= 0 && (i > picked || over || w0 > n + 0.7)
    lay(s, s.moved ? stubBinned(j, l) : stubLies(l))
  })
  if (w0 >= 0) o.drops = Math.max(0, Math.floor(w0 + 0.31))
  o.lumps.forEach((l, j) => {
    const done = dug >= 0 && (i > dug || over)
    lay(l, done ? lumpBinned(j) : lumpLies(j))
    l.size = done ? 1 : 0
    if (i !== dug || over) return
    // (thrown up as the shovel comes by; on its blade, tipped off it into the pail)
    const k = lumpAt(p, u, j)
    l.size = lumpUp(p, u, j)
    l.p[1] += 0.03 * (l.size - 1)
    if (k > LUMP_OFF + 0.1) lay(l, lumpBinned(j))
  })
  o.soot = cleaned >= 0 && (i > cleaned || over) ? 0 : 1
  if (over) { const at = endsAt(p); const s = spotAt(at, POLE_OF[p.id] ?? 'shovel'); o.x = s[0]; o.z = s[1]; o.yaw = at === 'bay' ? 1.5 * Math.PI : at === 'stand' ? Math.PI : BAG_YAW; return o }
  const from = i > 0 ? endsAt(plan.parts[i - 1]) : endsAt(p), id = POLE_OF[p.id]
  if (id) {
    poling(p, id, u, i > 0 && POLE_OF[plan.parts[i - 1].id] ? 'stand' : from, o)
    if (i > 0 && POLE_OF[plan.parts[i - 1].id]) sidle(o, beforePole(POLE_OF[plan.parts[i - 1].id]!), beforePole(id), u)
    if (id === 'shovel') {
      const w = lumpAt(p, u, 0)
      o.drops = Math.min(LUMPS, Math.max(0, Math.floor(w + 1 - LUMP_OFF - 0.06)))
      o.lumps.forEach((l, j) => {
        const k = w - j
        if (k < LUMP_ON || k > LUMP_OFF + 0.1) return
        const s = o.things.shovel, on = add3(s.p, turn3(s.q, [0, -BLADE + ON_BLADE, 0.055])), bin = lumpBinned(j), drop = ease((k - LUMP_OFF) / 0.09)
        move(l, mix3(mix3(l.p, on, ease((k - LUMP_ON) / 0.06)), bin.p, drop), slerp(l.q, bin.q, drop))
      })
    } else if (id === 'wiper') o.wiped = u < p.take ? 0 : u > p.to - p.from - p.put ? 1 : wipedTo(o.things.wiper.p[0])
  } else if (p.id === 'stubs') picking(p, u, plan.lies, o)
  else if (p.id === 'tube') tubing(p, u, from, o)
  else if (p.id === 'sieve') sifting(p, u, from, o)
  else if (p.id === 'pour') pouring(plan, p, u, from, o)
  return o
}
/** along from before one pole's place to before the next one's, as he lets go of the one and reaches for the other */
function sidle(o: HearthPose, was: readonly [number, number], at: readonly [number, number], u: number) {
  const k = 1 - span(0, 0.4, u)
  o.x += (was[0] - at[0]) * k; o.z += (was[1] - at[1]) * k
}
/** where he's to come to, to begin it, and which way he's turned there; where it leaves him */
export const hearthStart = (plan: HearthPlan) => { const o = hearthPose(plan, 0); return { x: o.x, z: o.z, yaw: o.yaw } }
/** which of the rake's rings he's on (for the sound of it) */
export const ringOf = (p: HearthPart, u: number) => combing(p, u).n
