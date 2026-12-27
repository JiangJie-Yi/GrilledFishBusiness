// (item 1960, the owner's 「看看書、看看漫畫或電視、幫忙打掃…整體很生活化」) How those upstairs hold themselves at each thing they do there (dormActs): their body, their
// head, their hands and what's in them, a moment at a time. In a figure's own frame (it stands 0.97 tall on y 0, its front to +z, its round belly
// 0.26 out, its face 0.27); `l` the hand to its -x (their right hand, the one they write and eat with), `r` the one to its +x. Pure numbers; the room
// (shops/grill/rooms/dorm) puts them on the figures.
import { stillActing, type Acting } from './acting'
import type { HoldId, PoseId } from './dormActs'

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
}
const lie = (): Lie => ({ x: 0, y: 0.4, z: 0.36, rx: 0, ry: 0, rz: 0, on: 0 })
const hand = (sd: number): HandLie => ({ ...lie(), x: 0.31 * sd, y: 0.26, z: 0.05, k: 0, arm: 0 })
export const newPose = (): HomePose => ({ a: stillActing(), l: hand(-1), r: hand(1), p: lie(), q: lie(), v: 0, w: 0, face: null })
const LIE = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'on'] as const
const HAND = [...LIE, 'k', 'arm'] as const
/** `out` put to `k` of the way from one pose to another (what's asked of the face: the one gone to) */
export function blendPose(from: HomePose, to: HomePose, k: number, out: HomePose): HomePose {
  for (const c in to.a) { const q = c as keyof Acting; out.a[q] = from.a[q] + (to.a[q] - from.a[q]) * k }
  for (const c of HAND) { out.l[c] = from.l[c] + (to.l[c] - from.l[c]) * k; out.r[c] = from.r[c] + (to.r[c] - from.r[c]) * k }
  for (const c of LIE) { out.p[c] = from.p[c] + (to.p[c] - from.p[c]) * k; out.q[c] = from.q[c] + (to.q[c] - from.q[c]) * k }
  out.v = to.v; out.w = to.w; out.face = to.face
  return out
}
export const copyPose = (from: HomePose, out: HomePose) => blendPose(from, from, 0, out)

/** what a pose is made from */
export type PoseIn = {
  /** `walk`: on their way; `down`: getting down to it or up from it */
  pose: PoseId | 'walk' | 'down'
  /** how long at this stretch of it, and how long it is in all (s) */
  t: number; s: number
  hold: HoldId | null
  /** their own number, and this time's (0..1) */
  seed: number; r: number
  /** the cushion they're on: at the table or (3) before the washing */
  seat: number
  /** the pair's own clock (s; -1 not begun: waiting for the other), and which of them */
  pt: number; side: 0 | 1
  /** what they came for is behind them (what they had is eaten: only its stick or its wrapper left) */
  after?: boolean
  /** saying something out loud just now (a word over their head) */
  says: boolean; hears: boolean
  /** at the game (dormGame): how hard they're steering (-1..1), how tense it is (0..1), and how it's gone (1 won, -1 lost, 0 on), for how long (s) */
  steer: number; tense: number; end: -1 | 0 | 1; ended: number
}

const { sin, cos, PI, min, max, floor, abs } = Math
const clamp = (k: number) => max(0, min(1, k))
/** eased from 0 to 1 over a..b; there and back, up over a..b and down over c..d */
const seg = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k) }
const bump = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) - seg(t, c, d)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** a number of its own for the n-th time of something (0..1) */
const odd = (seed: number, n: number) => { const x = sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - floor(x) }

let O: HomePose
const put = (o: Lie, x: number, y: number, z: number, rx = 0, on = 0, ry = 0, rz = 0) => { o.x = x; o.y = y; o.z = z; o.rx = rx; o.ry = ry; o.rz = rz; o.on = on }
const at = (h: HandLie, x: number, y: number, z: number, rx = -0.5, arm = 0, on = 0) => { put(h, x, y, z, rx, on); h.k = 1; h.arm = arm }
/** both hands, the same either side */
const both = (x: number, y: number, z: number, rx = -0.5, arm = 0, on = 0) => { at(O.l, -x, y, z, rx, arm, on); at(O.r, x, y, z, rx, arm, on) }
/** a hand on from where it's been put toward a place */
const to = (h: HandLie, k: number, x: number, y: number, z: number, rx = h.rx) => { h.x = mix(h.x, x, k); h.y = mix(h.y, y, k); h.z = mix(h.z, z, k); h.rx = mix(h.rx, rx, k) }

/** the table's top and its edge before one sat at it; the mug's place on it (their right), the shelf's top before one stood at it, the
 * towels' bar before one at the rack: all in their own frame */
export const TOP = 0.298, EDGE = 0.279, MUG_AT = [-0.122, TOP, 0.365] as const
const SHELF_Y = 0.5, SHELF_Z = 0.47, BAR_Y = 0.662, BAR_Z = 0.46
/** the basket and the pile before whoever's folding */
const HEAP = [0.36, 0.2, 0.5] as const, PILED = [-0.012, 0.03, 0.535] as const
/** lying: how far over they're tipped (radians, off standing), and how high that lifts their feet's middle (their belly's or their back's round on the floor);
 * on their front the head's bent back this much */
export const BELLY = { tip: 1.22, lift: 0.171, head: -0.42 } as const
export const BACK = { tip: -1.48, lift: 0.237 } as const
/** a point before one lying on their front, `d` along the floor from their feet and `h` off it, in their own frame */
const ahead = (h: number, d: number): [number, number] => { const u = h - BELLY.lift, c = cos(BELLY.tip), s = sin(BELLY.tip); return [u * c + d * s, -u * s + d * c] }

/** a laugh going through them at `t` (0..`s`): the shoulders shaking, the head back */
function laugh(t: number, s: number, big = 1) {
  const k = bump(t, 0, 0.18, s - 0.35, s) * big
  O.a.squash += k * 0.035 * (0.5 + 0.5 * sin(t * 26))
  O.a.nod -= k * 0.05; O.a.hn -= k * 0.16
  O.a.hs += k * 0.06 * sin(t * 9)
  if (k > 0.3) O.face = 'laugh'
}
/** how they carry what's in their hands as they walk */
function carry(hold: HoldId | null, t: number, after = false) {
  const b = sin(t * 9) * 0.008
  switch (hold) {
    case null: return
    // (upright, its head just off the mat)
    case 'vacuum': at(O.r, 0.17, 0.605 + b, 0.27, -0.4, 0.45); put(O.p, 0.17, VAC.up + 0.02 + b, 0.29, 0.02); break
    case 'fish': both(0.15, 0.4 + b, 0.36, -0.5, 0.3); put(O.p, 0, 0.36 + b, 0.33, 0, 0, 0, 0.5); break
    case 'bundle': case 'wash': both(0.13, 0.34 + b, 0.33, -1); put(O.p, 0, 0.4 + b, 0.36); O.v = 0; break
    case 'noodle': both(0.07, 0.4 + b, 0.35, -0.6); put(O.p, 0, 0.42 + b, 0.38); put(O.q, 0, 0.5, 0.38, 0.35, 0, 0, 0.5); O.w = 0; break
    case 'mug': both(0.055, 0.4 + b, 0.35, -0.6); put(O.p, 0, 0.38 + b, 0.38); break
    case 'cloth': at(O.l, -0.16, 0.36 + b, 0.29, -0.6); put(O.p, -0.16, 0.34 + b, 0.34, 0.3); break
    case 'phone': at(O.l, -0.12, 0.42 + b, 0.33, -0.7); put(O.p, -0.12, 0.47 + b, 0.34, -1, 0, PI); break
    case 'onigiri': at(O.l, -0.12, 0.4 + b, 0.32, -0.7); put(O.p, -0.12, 0.45 + b, 0.35); O.v = after ? 0.9 : 0; break
    // (a book, a pad, a bag of crisps: held to them in the one hand)
    default: at(O.l, -0.15, 0.36 + b, 0.31, -0.7); put(O.p, -0.13, 0.41 + b, 0.345, 0.25, 0, PI, 0.15); O.v = 0
  }
}
/** the hands at rest before them: on the table's edge, or in their lap where there's none */
const rest = (seat: number) => { if (seat < 3) both(0.13, 0.368, 0.318, -0.35, 0, 1); else both(0.11, 0.31, 0.29, -0.4) }

/** out to the shelf's top and back with something, or with it and back without */
function shelf(t: number, hold: HoldId | null, back: boolean) {
  const k = back ? bump(t, 0.12, 0.55, 0.68, 1.15) : bump(t, 0.2, 0.68, 0.84, 1.45), big = hold === 'fish' || hold === 'noodle' || hold === 'pad'
  if (hold && (back || t > 0.7)) carry(hold, 0)
  O.a.bend = 0.3 * k; O.a.hn = 0.18 * k; O.a.squash = 0.05 * bump(t, 0, 0.18, 0.22, 0.45)
  const l = O.l, free = !l.k
  if (free) { put(l, -0.3, 0.28, 0.08, -0.3); l.k = 1 }
  to(l, k, -0.05, SHELF_Y + 0.05, SHELF_Z, -1); l.arm = mix(l.arm, 0.7, k)
  if (free && t > 1.2) l.k = 1 - seg(t, 1.2, 1.5)
  if (big) { if (!O.r.k) { put(O.r, 0.3, 0.28, 0.08, -0.3); O.r.k = 1 } to(O.r, k, 0.09, SHELF_Y + 0.05, SHELF_Z, -1); O.r.arm = mix(O.r.arm, 0.7, k) }
  // (what's in the hand comes and goes with it)
  if (hold) { const p = O.p; p.x = mix(p.x, big ? 0.02 : -0.05, k); p.y = mix(p.y, SHELF_Y + 0.07, k); p.z = mix(p.z, SHELF_Z + 0.03, k); p.rx = mix(p.rx, hold === 'phone' ? -PI / 2 : 0, k) }
}

/** `out` as they are at that moment of it */
export function homePose(q: PoseIn, out: HomePose): HomePose {
  O = out
  for (const c in O.a) O.a[c as keyof Acting] = 0
  O.l.k = O.r.k = O.l.arm = O.r.arm = O.l.on = O.r.on = O.p.on = O.q.on = 0
  O.v = 0; O.w = 0; O.face = null
  const { t, seed } = q, w = t + seed * 40
  switch (q.pose) {
    case 'walk': carry(q.hold, t, q.after); break
    // (on their way down onto the cushion or up off it, the thing held to them)
    case 'down': carry(q.hold, 0, q.after); if (!q.hold) both(0.2, 0.3, 0.24, -0.4); break
    case 'take': shelf(t, t > 0.7 ? q.hold : null, false); break
    case 'put': shelf(t, q.hold, true); break
    case 'toss': toss(t, q.hold); break
    case 'grab': case 'dock': atDock(t, q.pose === 'dock'); break
    case 'scoop': scoop(t); break
    case 'pour': pour(t); break
    case 'idle': rest(q.seat); O.a.ht = 0.3 * sin(w * 0.45) * sin(w * 0.17); O.a.hs = 0.05 * sin(w * 0.6); break
    // (waiting for the other to come and sit: a look about for them, a finger tapping)
    case 'wait': rest(q.seat); O.a.ht = 0.22 * sin(w * 0.8); O.l.y += 0.018 * max(0, sin(w * 9)) * (sin(w * 1.1) > 0 ? 1 : 0); O.a.up = 0.004 * abs(sin(w * 3)); break
    case 'book': book(q, false); break
    case 'manga': case 'mangaBack': lyingManga(q, q.pose === 'manga'); break
    case 'nap': nap(w); break
    case 'phone': phone(q, w); break
    case 'diary': diary(q); break
    case 'tea': tea(q); break
    case 'tv': tv(q, w); break
    case 'wipe': wipe(q); break
    case 'stretch': stretch(t); break
    case 'lay': case 'roll': futon(t / q.s, q.pose === 'roll'); break
    case 'vacuum': vacuum(t); break
    case 'fold': fold(t, q); break
    case 'towels': towels(t); break
    case 'handheld': O.a.sway = 0.05 * sin(w * 0.9) * sin(w * 0.37); O.a.ht = O.a.sway * 0.8; break
    case 'chat': chat(q); break
    case 'supper': supper(q); break
    case 'game': case 'won': case 'beaten': game(q, w); break
  }
  return O
}

/** a thing thrown into the wastebasket: a swing back, a flick, gone in over its rim */
function toss(t: number, hold: HoldId | null) {
  const back = bump(t, 0.05, 0.28, 0.32, 0.44), on = bump(t, 0.32, 0.46, 0.85, 1.25)
  at(O.l, -0.14, 0.4 + 0.08 * back, 0.32 - 0.1 * back + 0.14 * on, -0.6 - 0.6 * on, 0.5 * on)
  O.a.bend = 0.12 * on - 0.05 * back; O.a.hn = 0.14 * on
  if (!hold) { O.l.k = 1 - seg(t, 0.95, 1.3); return }
  const f = clamp((t - 0.43) / 0.17)
  put(O.p, mix(O.l.x, 0, f), mix(O.l.y + 0.05, 0.27, f) + 0.12 * sin(f * PI), mix(O.l.z + 0.03, 0.51, f), f * 2.4, f)
  O.v = 0.9
}
/** the stick vacuum taken off its dock (or put back on it): its handle upright before them */
function atDock(t: number, back: boolean) {
  const k = back ? seg(t, 0, 0.55) : 1 - seg(t, 0.65, 1.2), reach = back ? bump(t, 0, 0.5, 0.75, 1.15) : bump(t, 0.1, 0.5, 0.65, 1.2)
  at(O.r, mix(0.14, 0.02, k), mix(0.5, VAC.up - 0.03, k), mix(0.3, 0.36, k), -0.6, max(0.45 * k, 0.6 * reach))
  O.a.bend = 0.12 * reach; O.a.hn = 0.15 * reach
  put(O.p, mix(0.14, 0.02, k), mix(0.53, VAC.up, k), mix(0.32, 0.37, k), mix(vacTip(0.53), 0, k), 1)
  if (back && t > 0.75) O.r.k = 1 - seg(t, 0.8, 1.2)
}
/** down to the washing's basket and up with an armful */
function scoop(t: number) {
  const k = bump(t, 0.1, 0.75, 1, 1.7)
  if (t > 0.9) carry('bundle', 0); else both(0.2, 0.32, 0.25, -0.5)
  O.a.bend = 0.5 * k; O.a.twist = 0.42 * k; O.a.hn = 0.2 * k; O.a.squash = 0.06 * bump(t, 0, 0.25, 0.3, 0.7)
  to(O.l, k, HEAP[0] - 0.13, HEAP[1] + 0.05, HEAP[2] - 0.02, -1.1); to(O.r, k, HEAP[0] + 0.05, HEAP[1] + 0.05, HEAP[2], -1.1)
  O.l.on = O.r.on = k; O.l.arm = O.r.arm = 0.8 * k
  if (t > 0.9) { O.p.x = mix(O.p.x, HEAP[0] - 0.04, k); O.p.y = mix(O.p.y, HEAP[1] + 0.03, k); O.p.z = mix(O.p.z, HEAP[2], k); O.p.on = k }
}
/** their mug taken up off the table, warm between their hands, blown on */
function pour(t: number) {
  const reach = bump(t, 0.05, 0.6, 0.75, 1.35), up = seg(t, 0.75, 1.5)
  both(0.055, 0.43, 0.36, -0.6)
  O.r.x = mix(0.13, 0.055, up); O.r.y = mix(0.368, 0.43, up); O.r.z = mix(0.318, 0.36, up)
  to(O.l, 1 - up, MUG_AT[0] - 0.02, MUG_AT[1] + 0.075, MUG_AT[2] - 0.02); O.l.on = 1 - up; O.r.on = 1 - up
  put(O.p, mix(MUG_AT[0], 0, up), mix(MUG_AT[1], 0.42, up), mix(MUG_AT[2], 0.375, up), 0, 1 - up)
  O.a.bend = 0.05 * reach + 0.06 * bump(t, 1.6, 2, 3, 3.4); O.a.hn = 0.16 * reach + 0.2 * bump(t, 1.5, 2, 3, 3.4)
  if (t > 1.9 && t < 3.1) { O.face = 'shy'; O.a.hs = 0.03 * sin(t * 8) }
}
/** a book between their hands, a leaf turned over every so often (its bound edge to their right, as ours are: the leaf goes over from their left) */
function leafAt(t: number, seed: number) { const T = 6 + 2.5 * odd(seed, 3), u = (t + seed * 5) % T, n = floor((t + seed * 5) / T); return { u, T, n, turn: seg(u, T - 1, T - 0.2) } }
function book(q: PoseIn, _low: boolean) {
  const { t, seed } = q, L = leafAt(t, seed), w = t + seed * 40
  O.a.hn = 0.3 + 0.02 * sin(w * 0.7); O.a.bend = 0.03; O.a.ht = 0.05 * sin(w * 1.5); O.a.sway = 0.025 * sin(w * 0.42)
  put(O.p, 0, 0.485, 0.42, -1.05, 0, PI); both(0.158, 0.462, 0.4, -0.7)
  O.v = L.turn
  // (their right hand over to its far corner, and back with the leaf)
  const k = bump(L.u, L.T - 1.75, L.T - 1.05, L.T - 0.95, L.T - 0.2)
  if (k > 0) { O.l.x = mix(O.l.x, 0.1, k); O.l.y += 0.05 * sin(k * PI); O.l.z -= 0.05 * sin(k * PI) }
  O.face = 'focused'
  // (something in it: a smile, eyebrows up, a nod to themselves)
  const m = odd(seed, L.n), i = bump(L.u, 1.6, 1.9, 3.4, 3.8)
  if (i > 0.2 && m < 0.3) O.face = 'happy'
  else if (i > 0.2 && m < 0.45) { O.face = 'surprised'; O.a.bend += 0.05 * i }
  else if (m > 0.8) { O.a.hs = 0.12 * i; O.a.hn -= 0.03 * i }
}
/** a comic on the mat before them, up on their elbows; or on their back, held up over their face: a laugh every so often */
function lyingManga(q: PoseIn, front: boolean) {
  const { t, seed } = q, w = t + seed * 40, L = leafAt(t * 1.25, seed)
  if (front) {
    // (propped up: a cheek in the hand to the room's open front, their face turned that way, the comic down on the mat before them, held open with the other hand. Held up in both, their
    // arms were two long planks out past their head)
    const [py, pz] = ahead(0.04, 1.06), [hy, hz] = ahead(0.065, 1.04)
    put(O.p, 0.13, py, pz, BELLY.tip - 1.3, 0, PI)
    at(O.l, -0.01, hy, hz, -1.5, 1)
    O.a.hn = BELLY.head; O.a.ht = 0.48
    at(O.r, 0.262, 0.66, 0.06, 0.5, 0.7)
  } else {
    // (over their chest, tipped to their eyes, their chin drawn in to it: held out over the face, the sleeves were drawn out as long as the body)
    put(O.p, 0, 0.635 + 0.006 * sin(w), 0.485, -0.66, 0, PI)
    both(0.152, 0.59, 0.455, -1, 1)
    O.a.hn = 0.17
  }
  O.v = L.turn
  const over = bump(L.u, L.T - 1.75, L.T - 1.05, L.T - 0.95, L.T - 0.2)
  O.l.x += (front ? 0.2 : 0.22) * over; O.l.z -= front ? 0.03 * sin(over * PI) : 0.05 * sin(over * PI)
  O.a.sway = 0.035 * sin(w * 0.8) ; O.a.hs = 0.05 * sin(w * 0.5)
  O.face = 'focused'
  // (what's funny in it: more often than not, a page or two apart)
  const T = 7.5 + 3 * odd(seed, 9), u = (t + seed * 11) % T
  if (u > 3 && u < 4.7) { laugh(u - 3, 1.7, 0.9); O.a.sway += 0.05 * sin(u * 17) * bump(u, 3, 3.2, 4.3, 4.7) }
  else if (u > 5.6 && u < 6.6 && odd(seed, floor((t + seed * 11) / T)) > 0.5) { O.face = 'surprised'; O.a.squash = -0.03 * bump(u, 5.6, 5.75, 6.2, 6.6) }
}
/** a nap on the mat, their arms round the fish */
function nap(w: number) {
  const b = sin(w * 1.25)
  put(O.p, 0, 0.35, 0.322 + 0.012 * b, 0, 0, 0, 0.06)
  both(0.13, 0.42, 0.4 + 0.012 * b, -1.1, 0.8)
  O.a.squash = 0.018 * b; O.a.hs = 0.14; O.a.ht = 0.16; O.a.hn = 0.05
  O.face = 'blink'
}
/** their phone: a flick up it, a smile at something, both thumbs at an answer */
function phone(q: PoseIn, w: number) {
  const T = 9 + 3 * odd(q.seed, 4), u = (q.t + q.seed * 7) % T, typing = bump(u, T - 3.4, T - 3, T - 0.5, T)
  O.a.hn = 0.28; O.a.hs = 0.07 * sin(w * 0.35); O.a.bend = 0.04; O.a.sway = 0.02 * sin(w * 0.5)
  put(O.p, 0.02, 0.515, 0.375, -1, 0, PI)
  at(O.r, 0.075, 0.465, 0.375, -0.7); at(O.l, -0.085, 0.45, 0.375, -0.7)
  // (a thumb up the glass and off it)
  const f = (q.t * 0.72) % 1, flick = f < 0.35 ? seg(f, 0, 0.35) : 0
  O.l.x = mix(-0.085, -0.035, 1 - typing); O.l.y = mix(0.47, 0.455 + 0.07 * flick, 1 - typing); O.l.z = mix(0.37, 0.4 + 0.02 * (1 - flick), 1 - typing)
  O.l.y += 0.012 * typing * max(0, sin(q.t * 17)); O.r.y += 0.012 * typing * max(0, sin(q.t * 15 + 1.5))
  O.face = typing > 0.4 ? 'happy' : u > 3 && u < 4.4 ? (odd(q.seed, floor((q.t + q.seed * 7) / T)) < 0.5 ? 'surprised' : 'happy') : 'focused'
}
/** the day put down in their notebook, line by line, the pen to their chin as they think */
function diary(q: PoseIn) {
  const { t, seed } = q, T = 9.5, u = (t + seed * 6) % T, think = bump(u, 6.6, 7.2, 8.8, 9.4), line = (u / 2.1) % 1, n = floor((t + seed * 6) / 2.1) % 5
  O.a.bend = 0.09 * (1 - think); O.a.hn = mix(0.34, -0.06, think); O.a.ht = mix(0.04, 0.2, think); O.a.hs = 0.06 * think
  put(O.p, -0.02, TOP + 0.008, 0.42, -PI / 2, 1, PI)
  at(O.r, 0.13, 0.36, 0.385, -0.6, 0, 1)
  at(O.l, mix(0.055, -0.1, line) - 0.03, 0.372 + 0.006 * sin(t * 21), mix(0.47, 0.4, n / 4) + 0.004 * sin(t * 17), -0.7, 0, 1)
  to(O.l, think, -0.09, 0.53, 0.31, -0.2); O.l.on = 1 - think
  put(O.q, O.l.x + 0.012, O.l.y + 0.012, O.l.z + 0.028, mix(0.55, -0.4, think), O.l.on, 0, 0.45)
  O.face = think > 0.4 ? (odd(seed, floor((t + seed * 6) / T)) < 0.5 ? 'happy' : 'idle') : 'focused'
}
/** tea: held warm, up for a sip, a breath out after; put back on the table at the last */
function tea(q: PoseIn) {
  const T = 6.4, u = q.t % T, sip = bump(u, 1.2, 1.9, 2.9, 3.5), ahh = bump(u, 3.4, 3.8, 4.8, 5.4), off = seg(q.t, q.s - 1.5, q.s - 0.75), gone = seg(q.t, q.s - 0.6, q.s)
  both(0.057, 0.43 + 0.2 * sip, 0.36 + 0.02 * sip, -0.6)
  put(O.p, 0, 0.42 + 0.205 * sip, 0.375 + 0.02 * sip, -0.62 * sip)
  O.a.hn = 0.1 - 0.24 * sip; O.a.bend = -0.03 * sip; O.a.squash = 0.03 * ahh; O.a.up = -0.004 * ahh
  O.a.ht = 0.16 * sin(q.t * 0.5 + q.seed * 9) * (1 - sip)
  if (sip > 0.6) O.face = 'drink'; else if (ahh > 0.2) O.face = 'happy'
  if (off > 0) {
    put(O.p, mix(O.p.x, MUG_AT[0], off), mix(O.p.y, MUG_AT[1], off), mix(O.p.z, MUG_AT[2], off), O.p.rx * (1 - off), off)
    to(O.l, off, MUG_AT[0] - 0.02, MUG_AT[1] + 0.075, MUG_AT[2] - 0.02); to(O.r, off, 0.13, 0.368, 0.318); O.l.on = O.r.on = off
    to(O.l, gone, -0.13, 0.368, 0.318)
  }
}
/** before the television: at ease, a crisp out of the bag now and then, laughing at it, gasping at it, leaning in to it */
function tv(q: PoseIn, w: number) {
  const T = 6.8 + 2 * odd(q.seed, 2), n = floor((q.t + q.seed * 9) / T), u = (q.t + q.seed * 9) % T, m = odd(q.seed, n + 20), chips = q.hold === 'chips'
  both(0.12, 0.365, 0.31, -0.4)
  O.a.nod = -0.02; O.a.ht = 0.05 * sin(w * 0.5); O.a.hn = -0.03; O.a.sway = 0.018 * sin(w * 0.7)
  if (chips) {
    // (into the bag, up to the mouth, munched)
    const C = 3.1, c = q.t % C, up = bump(c, 0.75, 1.25, 1.55, 2.1), dip = bump(c, 0.15, 0.5, 0.55, 0.85)
    put(O.p, 0.07, 0.4, 0.375, -0.18); at(O.r, 0.12, 0.38, 0.35, -0.7)
    at(O.l, mix(-0.09, 0.05, dip), mix(0.4, 0.5, dip), mix(0.33, 0.37, dip), -0.9)
    to(O.l, up, -0.02, 0.61, 0.32, -0.4)
    O.a.squash += 0.012 * max(0, sin(c * 15)) * (c > 1.5 ? 1 : 0)
    if (c > 1.4 && c < 2.6) O.face = 'happy'
  }
  if (u > 2.4 && u < 4.4) {
    const v = u - 2.4
    if (m < 0.42) laugh(v, 1.9)
    else if (m < 0.62) {
      // (a gasp, back from it, a hand up)
      const k = bump(v, 0, 0.14, 1, 1.6)
      O.a.nod -= 0.1 * k; O.a.squash -= 0.04 * k; O.a.up += 0.008 * bump(v, 0, 0.12, 0.2, 0.4); to(O.r, chips ? 0 : k, 0.09, 0.56, 0.33)
      if (k > 0.3) O.face = 'surprised'
    } else if (m < 0.82) { const k = bump(v, 0, 0.5, 1.4, 2); O.a.bend += 0.16 * k; O.a.hn -= 0.06 * k; if (k > 0.4) O.face = 'focused' }
    else if (!chips) { const k = bump(v, 0, 0.2, 1.3, 1.6), c = abs(sin(v * 11)); to(O.l, k, -0.03 - 0.07 * c, 0.46, 0.36); to(O.r, k, 0.03 + 0.07 * c, 0.46, 0.36); if (k > 0.4) O.face = 'happy' }
  }
}
/** the table wiped down before their own place, round and round, a stubborn spot at it, a look at the shine */
function wipe(q: PoseIn) {
  const t = q.t, end = seg(t, q.s - 1.5, q.s - 1), rub = floor(t / 2.6) % 3, w = t * (rub === 2 ? 11 : 6.5), wide = rub === 2 ? 0.035 : 0.1
  const cx = [-0.04, 0.05, -0.1][rub], x = cx + wide * sin(w), z = 0.4 + 0.045 * cos(w) * (rub === 2 ? 0.5 : 1)
  put(O.p, x, TOP + 0.012, z, 0, 1, 0.25 * sin(w))
  at(O.l, x - 0.005, TOP + 0.068, z - 0.01, -1.1, 0.35, 1); at(O.r, 0.14, 0.366, 0.32, -0.4, 0, 1)
  O.a.bend = 0.13 + 0.03 * cos(w); O.a.twist = 0.08 * sin(w); O.a.hn = 0.24; O.a.sway = 0.03 * sin(w)
  O.face = 'focused'
  if (end > 0) {
    to(O.l, end, -0.13, 0.42, 0.33, -0.6); O.l.on = 1 - end; O.l.arm *= 1 - end
    put(O.p, mix(O.p.x, -0.13, end), mix(O.p.y, 0.42, end), mix(O.p.z, 0.38, end), 0.3 * end, 1 - end)
    O.a.bend = mix(O.a.bend, 0.02, end); O.a.hn = mix(O.a.hn, 0.12, end); O.a.hs = 0.1 * end; O.a.sway *= 1 - end
    O.face = 'proud'
  }
}
/** a futon spread out before them from its foot (`k` 0..1 of the while it takes): down to it, pushed out along the mats, the last crease smoothed; or gathered up again, back toward them */
function futon(k: number, back: boolean) {
  const down = bump(k, 0, 0.28, 0.8, 1), along = back ? 1 - seg(k, 0.2, 0.75) : seg(k, 0.2, 0.75), rub = bump(k, 0.6, 0.68, 0.8, 0.9)
  both(0.2, 0.3, 0.24, -0.4)
  for (const h of [O.l, O.r]) { const s = h === O.l ? -1 : 1; to(h, down, s * (0.2 + 0.05 * rub * sin(k * 60)), 0.21, 0.4 + 0.14 * along, -1); h.arm = 0.85 * down }
  O.a.bend = 0.52 * down; O.a.hn = 0.1 * down; O.a.squash = 0.07 * bump(k, 0, 0.12, 0.16, 0.35)
  O.l.k = O.r.k = min(1, seg(k, 0, 0.1) + 0) * (1 - seg(k, 0.92, 1))
}
/** a good stretch: up on their toes, a bend either side, a twist, down to their toes, a few hops, and out with a breath */
function stretch(t: number) {
  const up = bump(t, 0.3, 1.2, 6, 6.6), top = bump(t, 1.2, 1.7, 2.7, 3.1), tw = bump(t, 6.3, 6.8, 8.6, 9), down = bump(t, 9, 9.9, 11, 11.7), hop = bump(t, 11.7, 11.9, 13.2, 13.4)
  const side = bump(t, 3.1, 3.7, 4.2, 4.6) - bump(t, 4.5, 5.1, 5.6, 6)
  both(0.31, 0.28, 0.06, 0)
  O.a.squash = 0.06 * bump(t, 0, 0.25, 0.3, 0.7) - 0.05 * top; O.a.up = 0.02 * top
  for (const h of [O.l, O.r]) {
    const s = h === O.l ? -1 : 1
    // (up and out either side of the head: straight up, they were behind it, only their tips showing like a pair of ears)
    to(h, up, s * (0.43 - 0.03 * top) + side * 0.07, 0.99 + 0.06 * top - 0.05 * s * side, 0.03, 0); h.arm = max(up, tw * 0.7, down * 0.7)
    to(h, tw, s * 0.3, 0.5, 0.16, -0.4)
    to(h, down, s * 0.12, 0.2, 0.42, -0.9)
    h.y += 0.05 * hop * abs(sin(t * 7))
  }
  O.a.sway = side * 0.2; O.a.hs = side * 0.16
  O.a.twist = tw * 0.55 * sin((t - 6.6) * 3.4); O.a.ht = O.a.twist * 0.5
  O.a.bend = 0.52 * down + 0.05 * down * sin(t * 6); O.a.hn = 0.12 * down - 0.1 * top
  O.a.up += hop * 0.035 * abs(sin(t * 7)); O.a.squash += hop * 0.04 * (0.5 - abs(sin(t * 7)))
  const end = bump(t, 13.4, 13.9, 14.4, 15); O.a.squash += 0.04 * end
  O.face = top > 0.4 || down > 0.6 ? 'blink' : end > 0.1 || hop > 0.4 ? 'happy' : up > 0.4 ? 'idle' : null
}
/** the stick vacuum from its grip down to its head's joint, and how high that rides over the mat (blender/dormlife.py): how far it's tipped with the grip `y` up */
export const VAC = { len: 0.58, joint: 0.032, up: 0.612 } as const
const vacTip = (y: number) => -Math.acos(max(-1, min(1, (y - VAC.joint) / VAC.len)))
/** the vacuum along the mat: pushed out and drawn back, their weight going with it */
function vacuum(t: number) {
  const s = sin(t * 4.4), k = seg(t, 0, 0.4)
  at(O.r, 0.13, 0.5 + 0.01 * s, 0.33 + 0.05 * s, -0.7, 0.4); at(O.l, 0.0, 0.42 + 0.01 * s, 0.4 + 0.06 * s, -0.9, 0.55)
  put(O.p, 0.13, 0.53 + 0.01 * s, 0.35 + 0.05 * s, vacTip(0.53 + 0.01 * s), 1)
  O.a.nod = 0.03 + 0.035 * s; O.a.bend = 0.1 * k; O.a.twist = -0.06 * s; O.a.hn = 0.16; O.a.sway = 0.02 * sin(t * 2.2)
  O.face = 'focused'
}
/** the washing: a piece out of the basket, shaken out, halved, halved again, onto the pile with a pat */
export const FOLD_BEATS = { out: 0.9, held: 1.6, shaken: 2.4, half: 3.1, quarter: 3.8, down: 4.5, pat: 5.1, s: 5.6 } as const
function fold(t: number, q: PoseIn) {
  const T = FOLD_BEATS.s, u = t % T, n = floor(t / T), high = PILED[1] + 0.03 * (n + 1)
  const reach = bump(u, 0.1, 0.75, 0.95, 1.55), spread = seg(u, 1.55, 1.95), snap = bump(u, 1.9, 2.02, 2.06, 2.2) + bump(u, 2.2, 2.32, 2.36, 2.5), half = seg(u, 2.5, 3.05), quarter = seg(u, 3.15, 3.75)
  const lay = seg(u, 3.85, 4.4), pat = bump(u, 4.45, 4.55, 5.05, 5.4), gone = u > 4.5
  // (the two hands with the cloth between them: out wide, the one over to the other, laid flat and halved)
  both(mix(0.1, 0.17, spread), 0.5 + 0.06 * snap, 0.38, -0.6, 0.2)
  O.l.x = mix(O.l.x, 0.1, half); O.l.x = mix(O.l.x, -0.05, quarter); O.r.x = mix(O.r.x, 0.13, half); O.r.x = mix(O.r.x, 0.07, quarter)
  O.l.y -= 0.08 * quarter; O.r.y -= 0.08 * quarter
  put(O.p, mix(0, 0.05, half) * (1 - quarter), mix(0.46, 0.42, quarter) + 0.06 * snap, 0.4, mix(0, -1.35, quarter))
  O.v = u < 1.55 ? 0 : spread + half + quarter
  O.a.nod = -0.04 * snap; O.a.hn = 0.18
  if (lay > 0) {
    to(O.l, lay, PILED[0] - 0.09, high + 0.05, PILED[2] - 0.03, -1.1); to(O.r, lay, PILED[0] + 0.09, high + 0.05, PILED[2] - 0.03, -1.1); O.l.on = O.r.on = lay
    put(O.p, mix(O.p.x, PILED[0], lay), mix(O.p.y, high, lay), mix(O.p.z, PILED[2], lay), mix(O.p.rx, -PI / 2, lay), lay)
    const back = seg(u, 5.05, 5.6), b = lay * (1 - back)
    O.a.bend = 0.42 * b; O.a.hn = 0.18 + 0.1 * b; O.l.arm = O.r.arm = b
    O.l.y += 0.045 * pat * abs(sin((u - 4.45) * 10)); O.r.y += 0.045 * pat * abs(sin((u - 4.45) * 10 + 1.2))
    to(O.l, back, -0.1, 0.42, 0.36, -0.6); to(O.r, back, 0.1, 0.42, 0.36, -0.6); O.l.on = O.r.on = b
  }
  if (reach > 0) {
    // (over to the basket at their side with the one hand, in it, and out with a piece)
    to(O.r, reach, HEAP[0] - 0.03, HEAP[1] + 0.09, HEAP[2] - 0.04, -1.1); O.r.on = reach; O.r.arm = max(O.r.arm, 0.9 * reach)
    O.a.bend = max(O.a.bend, 0.34 * reach); O.a.twist = 0.42 * reach; O.a.ht = 0.2 * reach
    if (u > 0.85) { O.p.x = mix(O.p.x, O.r.x, reach); O.p.y = mix(O.p.y, O.r.y - 0.03, reach); O.p.z = mix(O.p.z, O.r.z + 0.03, reach); O.p.on = reach }
  }
  O.w = gone || u < 0.85 ? 1 : 0
  O.face = pat > 0.3 ? 'happy' : q.seed < 0.3 ? 'happy' : 'focused'
}
/** the towels hung out: one off the armful, a shake, up over the bar, smoothed down with both hands */
export const HANG = { taken: 0.8, over: 2.5, s: 4.6 } as const
export const hungAt = (n: number) => -0.19 + 0.127 * n
function towels(t: number) {
  const T = HANG.s, u = t % T, n = min(3, floor(t / T)), x = hungAt(n), left = 1 - (n + (u > HANG.taken ? 1 : 0)) / 4
  const up = bump(u, 1.7, 2.35, 3.7, 4.2), snap = bump(u, 0.95, 1.07, 1.11, 1.25) + bump(u, 1.25, 1.37, 1.41, 1.55), take = bump(u, 0.15, 0.6, 0.75, 1), rub = bump(u, 2.6, 2.8, 3.5, 3.8)
  // (what's left of the armful over their left arm)
  put(O.p, 0.235, 0.35, 0.215, 0); O.v = 0; O.w = max(0, left)
  both(0.075, 0.5 + 0.07 * snap, 0.36, -0.7, 0.2)
  if (O.w > 0.01) O.r.x = mix(0.075, 0.15, 1 - seg(u, 0.75, 1))
  to(O.l, take, 0.1, 0.42, 0.33)
  to(O.l, up, x - 0.055, BAR_Y + 0.07, BAR_Z - 0.03, -0.8); to(O.r, up, x + 0.055, BAR_Y + 0.07, BAR_Z - 0.03, -0.8)
  O.l.arm = O.r.arm = 0.85 * up; O.l.on = O.r.on = up
  if (rub > 0) { const s = 0.5 - 0.5 * cos((u - 2.6) * 7); O.l.y -= 0.17 * rub * s; O.r.y -= 0.17 * rub * s; O.l.z -= 0.02 * rub; O.r.z -= 0.02 * rub }
  put(O.q, mix(0, x, up), mix(0.46 + 0.07 * snap, BAR_Y, up), mix(0.38, BAR_Z, up), 0, up)
  O.a.up = 0.006 * up; O.a.hn = 0.12 - 0.16 * up; O.a.nod = -0.03 * snap + 0.03 * up; O.a.ht = x * 0.8 * up
  O.face = rub > 0.4 ? 'happy' : null
}
/** having a chat: whose turn it is by the clock the two share, a hand going with what they say; the other nodding, leaning in, the both of them laughing */
export function chatTurn(pt: number, seed: number) {
  const T = 3.4, n = floor(pt / T), u = pt - n * T, m = odd(seed, n)
  return { who: (m < 0.62 ? n % 2 : (n + 1) % 2) as 0 | 1, n, u, s: T, funny: odd(seed, n + 50) < 0.34 }
}
function chat(q: PoseIn) {
  rest(q.seat)
  if (q.pt < 0) { O.a.ht = 0.15 * sin(q.t * 1.2 + q.seed * 9); return }
  const c = chatTurn(q.pt, q.r), mine = q.says || (!q.hears && c.who === q.side), v = q.pt * 5.2 + q.seed * 9
  if (mine) {
    // (their hands go with it: one, then the other, now and then the two)
    const k = bump(c.u, 0.15, 0.5, c.s - 0.8, c.s - 0.3), g = odd(q.seed, c.n + 7), l = g < 0.7 ? k : 0, r = g > 0.4 ? k : 0
    to(O.l, l, -0.2 + 0.03 * cos(v), 0.47 + 0.035 * sin(v * 1.3), 0.32 + 0.03 * sin(v), -0.5); O.l.on = 1 - l
    to(O.r, r, 0.2 + 0.03 * cos(v + 1), 0.46 + 0.035 * sin(v * 1.2 + 2), 0.32 + 0.03 * sin(v + 2), -0.5); O.r.on = 1 - r
    O.a.nod = 0.03 * k * max(0, sin(v * 0.9)); O.a.hs = 0.07 * sin(v * 0.45); O.a.hn = -0.03 + 0.04 * sin(v * 0.9); O.a.sway = 0.025 * sin(v * 0.4)
    if (!q.says) O.face = c.funny && c.u > c.s * 0.55 ? 'happy' : null
  } else {
    const nod = bump(c.u, 0.9, 1.05, 1.1, 1.3) + bump(c.u, 1.35, 1.5, 1.55, 1.8) + bump(c.u, 2.7, 2.85, 2.9, 3.1)
    O.a.hn = 0.13 * nod; O.a.bend = 0.05; O.a.hs = 0.08 * sin(q.pt * 0.6 + 1)
    if (q.seed > 0.5 && c.n % 3 === 1) { to(O.r, 1, 0.09, 0.52, 0.31, -0.1); O.r.on = 0 }
    O.face = nod > 0.3 ? 'happy' : null
  }
  if (c.funny && c.u > c.s - 1.5) laugh(c.u - (c.s - 1.5), 1.5, mine ? 0.7 : 1)
}
/** a late bite: noodles out of the cup with chopsticks, or a rice ball in both hands, between a word and the next */
function supper(q: PoseIn) {
  const t = q.pt < 0 ? 0 : q.pt + q.seed * 3
  if (q.hold === 'onigiri') {
    const C = 3.8, u = t % C, n = floor(t / C), bite = q.pt < 0 ? 0 : bump(u, 0.6, 1.1, 1.35, 1.9), chew = u > 1.4 && u < 3.2 && q.pt >= 0
    both(0.062, 0.46 + 0.125 * bite, 0.355 + 0.01 * bite, -0.5)
    put(O.p, 0, 0.485 + 0.125 * bite, 0.375 + 0.01 * bite, -0.15 * bite)
    O.v = q.pt < 0 ? 0 : clamp((n + (u > 1.25 ? 1 : 0)) / 7)
    O.a.bend = 0.05 * bite; O.a.hn = 0.05 + 0.06 * bite
    if (chew) { O.a.squash = 0.014 * max(0, sin(u * 15)); O.a.hs = 0.05 * sin(u * 3); O.face = 'happy' } else if (bite > 0.6) O.face = 'blink'
  } else {
    const C = 4, u = t % C, n = floor(t / C), soup = n % 3 === 2, up = q.pt < 0 || soup ? 0 : bump(u, 0.7, 1.25, 2.2, 2.7), dip = soup ? 0 : bump(u, 0.05, 0.35, 0.5, 0.8), drink = soup && q.pt >= 0 ? bump(u, 0.4, 1, 2.1, 2.8) : 0
    put(O.p, 0.04, 0.44 + 0.18 * drink, 0.375, -0.55 * drink); at(O.r, 0.1, 0.45 + 0.18 * drink, 0.355, -0.7)
    at(O.l, -0.07, 0.55 - 0.03 * dip, 0.36, -0.5); to(O.l, up, -0.07, 0.66, 0.35, -0.3); to(O.l, drink, -0.06, 0.63, 0.35, -0.6)
    put(O.q, O.l.x + 0.05, O.l.y + 0.01, O.l.z + 0.02, mix(0.35, -0.1, up), 0, 0, mix(0.75, 1.15, up))
    // (the noodles between the cup and the mouth while they're slurped up)
    O.w = up > 0.25 ? up : 0
    O.a.bend = 0.07 * up; O.a.hn = 0.12 + 0.05 * up - 0.26 * drink
    if (up > 0.7) { O.face = 'drink'; O.a.squash = 0.012 * sin(u * 30) } else if (drink > 0.6) O.face = 'drink'; else if (u > 2.6) O.face = 'happy'
  }
}
/** at the game: the pad in both hands, thumbs going, their whole body steering with it; hands up as they win, down over their knees as they don't */
function game(q: PoseIn, w: number) {
  const jab = (f: number, o: number) => 0.012 * max(0, sin(q.t * f + o))
  put(O.p, 0, 0.42, 0.385, -0.75, 0, PI); both(0.088, 0.425, 0.365, -0.7)
  O.l.y += jab(13, q.seed * 9); O.r.y += jab(11, q.seed * 7 + 1.7)
  O.a.bend = 0.05 + 0.12 * q.tense; O.a.hn = -0.02; O.a.sway = 0.17 * q.steer; O.a.hs = 0.1 * q.steer; O.a.twist = 0.12 * q.steer
  O.a.up = 0.006 * q.tense * abs(sin(w * 6)); O.p.rz = -0.35 * q.steer
  O.l.y += 0.05 * q.steer; O.r.y -= 0.05 * q.steer; O.p.y += 0.02 * q.tense
  O.face = q.tense > 0.75 ? 'panic' : 'focused'
  if (q.end) {
    const e = q.ended, k = seg(e, 0, 0.28) - seg(e, 2.6, 3.1)
    if (q.end > 0) {
      // (up with both arms, the pad still in the one, a bounce)
      to(O.l, k, -0.42, 0.97 + 0.03 * sin(e * 14), 0.1, 0); to(O.r, k, 0.42, 0.99 + 0.03 * sin(e * 14 + 0.6), 0.1, 0); O.l.arm = O.r.arm = k
      put(O.p, mix(0, 0.43, k), mix(0.42, 1.06, k) + 0.03 * k * sin(e * 14 + 0.6), mix(0.385, 0.13, k), -0.75 * (1 - k), 0, PI)
      O.a.bend = mix(O.a.bend, -0.05, k); O.a.up = k * 0.035 * abs(sin(e * 7.5)); O.a.sway = k * 0.08 * sin(e * 7.5); O.a.hn = -0.12 * k
      if (k > 0.3) O.face = 'laugh'
    } else {
      // (over their knees with it, a long breath, a shake of the head)
      O.a.bend = mix(O.a.bend, 0.34, k); O.a.hn = 0.24 * k; O.a.squash = 0.06 * k; O.a.ht = k * 0.22 * sin(e * 6) * (e > 0.7 ? 1 : 0)
      to(O.l, k, -0.12, 0.36, 0.33); to(O.r, k, 0.12, 0.36, 0.33); put(O.p, 0, mix(0.42, 0.36, k), 0.375, -0.75, 0, PI)
      if (k > 0.3) O.face = 'sad'
    }
  }
}
