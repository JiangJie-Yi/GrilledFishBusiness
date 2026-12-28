// (item 1960, the owner's 「看看書、看看漫畫或電視、幫忙打掃…整體很生活化」) How those upstairs hold themselves at each thing they do there (dormActs): their body, their
// head, their hands and what's in them, a moment at a time. In a figure's own frame (it stands 0.97 tall on y 0, its front to +z, its round belly
// 0.26 out, its face 0.27); `l` the hand to its -x (their right hand, the one they write and eat with), `r` the one to its +x. Pure numbers; the room
// (shops/grill/rooms/dorm) puts them on the figures.
import { AIR, BRING, DROP_AT, type HoldId } from './dormActs'
import { CLOTHES } from './dormPlaces'
import { heartPose } from './heartPoses'
import { carryRoom, roomPose } from './roomPoses'
import { MUG_AT, O, PI, TOP, abs, armOut, at, both, bump, clamp, cos, floor, laugh, max, min, mix, odd, put, rest, seg, sin, to, write, type HomePose, type PoseIn } from './poseKit'
export { EDGE, MUG_AT, TOP, blendPose, copyPose, newPose, type HandLie, type HomeFace, type HomePose, type Lie, type PoseIn } from './poseKit'

const SHELF_Y = 0.5, SHELF_Z = 0.47, BAR_Y = 0.662, BAR_Z = 0.46
/** the basket and the pile before whoever's folding */
const HEAP = [0.36, 0.2, 0.5] as const, PILED = [-0.012, 0.03, 0.535] as const
/** lying: how far over they're tipped (radians, off standing), and how high that lifts their feet's middle (their belly's or their back's round on the floor);
 * on their front the head's bent back this much */
export const BELLY = { tip: 1.22, lift: 0.171, head: -0.42 } as const
export const BACK = { tip: -1.48, lift: 0.237 } as const
/** a point before one lying on their front, `d` along the floor from their feet and `h` off it, in their own frame */
const ahead = (h: number, d: number): [number, number] => { const u = h - BELLY.lift, c = cos(BELLY.tip), s = sin(BELLY.tip); return [u * c + d * s, -u * s + d * c] }

/** how they carry what's in their hands as they walk */
export function carry(hold: HoldId | null, t: number, after = false) {
  const b = sin(t * 9) * 0.008
  if (hold && carryRoom(hold, b)) return
  switch (hold) {
    case null: return
    // (upright, its head just off the mat)
    case 'vacuum': at(O.r, 0.17, 0.605 + b, 0.27, -0.4, 0.45); put(O.p, 0.17, VAC.up + 0.02 + b, 0.29, 0.02); break
    case 'fish': both(0.15, 0.4 + b, 0.36, -0.5, 0.3); put(O.p, 0, 0.36 + b, 0.33, 0, 0, 0, 0.5); break
    case 'bundle': case 'wash': both(0.13, 0.34 + b, 0.33, -1); put(O.p, 0, 0.4 + b, 0.36); O.v = 0; break
    case 'noodle': both(0.07, 0.4 + b, 0.35, -0.6); put(O.p, 0, 0.42 + b, 0.38); put(O.q, 0, 0.5, 0.38, 0.35, 0, 0, 0.5); O.w = 0; break
    case 'mug': both(0.055, 0.4 + b, 0.35, -0.6); put(O.p, 0, 0.38 + b, 0.38); break
    case 'cloth': at(O.l, -0.16, 0.36 + b, 0.29, -0.6); put(O.p, -0.16, 0.34 + b, 0.34, 0.3); break
    case 'onigiri': at(O.l, -0.12, 0.4 + b, 0.32, -0.7); put(O.p, -0.12, 0.45 + b, 0.35); O.v = after ? 0.9 : 0; break
    // (upright by its stick, the dumplings clear of the hand; a towel laid across both hands; the dryer by its grip, its mouth down)
    case 'dango': at(O.r, 0.16, 0.4 + b, 0.32, -0.6); put(O.p, 0.16, 0.42 + b, 0.35, 0.12); O.v = after ? 1 : 0; break
    case 'towel': both(0.08, 0.36 + b, 0.34, -1); put(O.p, 0, 0.385 + b, 0.37); break
    case 'dryer': at(O.r, 0.18, 0.4 + b, 0.31, -0.6); put(O.p, 0.18, 0.46 + b, 0.35, 0.7); break
    // (a book, a pad, a bag of crisps: held to them in the one hand)
    default: at(O.l, -0.15, 0.36 + b, 0.31, -0.7); put(O.p, -0.13, 0.41 + b, 0.345, 0.25, 0, PI, 0.15); O.v = 0
  }
}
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
  if (hold) { const p = O.p; p.x = mix(p.x, big ? 0.02 : -0.05, k); p.y = mix(p.y, SHELF_Y + 0.07, k); p.z = mix(p.z, SHELF_Z + 0.03, k); p.rx = mix(p.rx, 0, k) }
}

/** `out` as they are at that moment of it */
export function homePose(q: PoseIn, out: HomePose): HomePose {
  write(out)
  const { t, seed } = q, w = t + seed * 40
  switch (q.pose) {
    case 'walk': carry(q.hold, t, q.after); break
    case 'sidle': overArm(); both(0.13, 0.4, 0.32, -0.7); break
    // (on their way down onto the cushion or up off it, the thing held to them)
    case 'down': carry(q.hold, 0, q.after); if (!q.hold) both(0.2, 0.3, 0.24, -0.4); break
    case 'take': shelf(t, t > 0.7 ? q.hold : null, false); break
    case 'put': shelf(t, q.hold, true); break
    case 'toss': toss(t, q.hold); break
    case 'grab': case 'dock': atDock(t, q.pose === 'dock'); break
    case 'scoop': scoop(t); break
    case 'drop': drop(t); break
    case 'pour': pour(t); break
    case 'idle': rest(q.seat); O.a.ht = 0.3 * sin(w * 0.45) * sin(w * 0.17); O.a.hs = 0.05 * sin(w * 0.6); break
    // (waiting for the other to come and sit: a look about for them, a finger tapping)
    case 'wait': rest(q.seat); O.a.ht = 0.22 * sin(w * 0.8); O.l.y += 0.018 * max(0, sin(w * 9)) * (sin(w * 1.1) > 0 ? 1 : 0); O.a.up = 0.004 * abs(sin(w * 3)); break
    case 'book': book(q, false); break
    case 'manga': case 'mangaBack': lyingManga(q, q.pose === 'manga'); break
    case 'nap': nap(w); break
    // (their phone: their hands, their head and their face its own (scene/people/crewPhone); here how they sit or lie at it)
    case 'phone': rest(q.seat); O.a.sway = 0.02 * sin(w * 0.5); O.a.hs = 0.05 * sin(w * 0.35); break
    case 'phoneBack': O.a.sway = 0.03 * sin(w * 0.7); O.a.squash = 0.012 * sin(w * 1.6); break
    case 'diary': diary(q); break
    case 'tea': tea(q); break
    case 'tv': tv(q, w); break
    case 'wipe': wipe(q); break
    case 'stretch': stretch(t); break
    case 'lay': case 'roll': futon(t / q.s, q.pose === 'roll'); break
    case 'vacuum': vacuum(t); break
    case 'fold': fold(t, q); break
    case 'towels': towels(t); break
    case 'air': hangOut(t, q.piece ?? 0); break
    case 'bringIn': takeIn(t, q.piece ?? 0); break
    case 'breeze': breeze(t, w, seed); break
    case 'handheld': O.a.sway = 0.05 * sin(w * 0.9) * sin(w * 0.37); O.a.ht = O.a.sway * 0.8; break
    case 'chat': chat(q); break
    case 'supper': supper(q); break
    case 'game': case 'won': case 'beaten': game(q, w); break
    // (item 2031: at the room's own things)
    default: if (!roomPose(q)) heartPose(q)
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
  O.v = hold === 'dango' ? 1 : 0.9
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
/** (item 2015) an armful of the washing down into its basket */
function drop(t: number) {
  const k = bump(t, 0.05, 0.52, 0.66, 1.15)
  if (t < DROP_AT) carry('bundle', 0); else both(0.2, 0.32, 0.25, -0.5)
  O.a.nod = 0.2 * k; O.a.bend = 0.7 * k; O.a.twist = 0.42 * k; O.a.hn = 0.05 * k; O.a.squash = 0.06 * bump(t, 0, 0.2, 0.25, 0.6) + 0.1 * k
  to(O.l, k, HEAP[0] - 0.13, HEAP[1] + 0.05, HEAP[2] - 0.02, -1.1); to(O.r, k, HEAP[0] + 0.05, HEAP[1] + 0.05, HEAP[2], -1.1)
  O.l.on = O.r.on = k; O.l.arm = O.r.arm = 0.8 * k
  if (t < DROP_AT) { O.p.x = mix(O.p.x, HEAP[0] - 0.04, k); O.p.y = mix(O.p.y, HEAP[1] + 0.03, k); O.p.z = mix(O.p.z, HEAP[2], k); O.p.on = k } else O.face = 'happy'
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
/** (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」; item 2012, his 「手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」) the balcony's pole before one stood under it
 * (blender/dorm.py's LINE_Y, dormPlaces' lineAt): higher than a hand goes (`over`), so what's hung on it is tossed up the last of the way and comes down off it into their hands (item 2040, the owner's 「跳躍的部份先取消」: it had been a little hop up to it); how high that is (their own height's 0.97), how far off the pole is
 * with a thing on a hanger (its shoulders across the pole, one of them toward them) and with a towel pegged along it */
export const POLE = { y: 0.905, hanger: 0.474, towel: 0.377, over: 0.27, toes: 0.05 } as const
const TALL = 0.97
/** the two snaps a piece is given to shake it out, `t` into hanging it (heard: rooms/dorm/Airing) */
export const SNAPS = [0.72, 1] as const
/** how far up on their toes they are (0..1) `t` into it */
const toesAt = (t: number, h: readonly [number, number]) => { const f = clamp((t - h[0]) / (h[1] - h[0])); return 4 * f * (1 - f) }
/** what's left of the washing over their left arm */
const overArm = () => { put(O.p, 0.235, 0.35, 0.215) }
/** up on their toes to the pole; how much further up than their hands a thing's to go then, to be on it */
function toPole(t: number, h: readonly [number, number]) {
  O.a.up = (POLE.toes / TALL) * toesAt(t, h)
  return POLE.over - O.a.up * TALL
}
/** the washing hung out: a piece off the armful, shaken out, up to the pole with it and over; down again, and a tug at it straight */
function hangOut(t: number, n: number) {
  const towel = n >= CLOTHES, far = towel ? POLE.towel : POLE.hanger, high = POLE.y - POLE.over
  const take = bump(t, 0.02, AIR.taken - 0.02, AIR.taken + 0.04, AIR.out), snap = bump(t, SNAPS[0] - 0.1, SNAPS[0], SNAPS[0] + 0.04, SNAPS[0] + 0.18) + bump(t, SNAPS[1] - 0.1, SNAPS[1], SNAPS[1] + 0.04, SNAPS[1] + 0.18), rise = seg(t, AIR.hop[0] - 0.2, AIR.at - 0.03), let_ = seg(t, AIR.at, AIR.at + 0.2), tug = bump(t, 2.28, 2.42, 2.62, 2.85)
  overArm()
  const on = toPole(t, AIR.hop)
  // (held up before them by its two top corners; turned edge on as it goes up onto its hanger's hook, a towel left square to them)
  const x = towel ? 0.105 : mix(0.13, 0.05, rise), y = mix(0.545 + 0.05 * snap, high - (towel ? 0.01 : 0.055), rise), z = mix(0.36, far - (towel ? 0.03 : 0.1), rise)
  both(x, y, z, -0.8)
  O.a.bend = (towel ? 0.13 : 0.24) * rise * (1 - let_)
  // (out of the crook of their other arm first)
  to(O.l, take, 0, 0.42, 0.31, -1); O.a.twist = 0.12 * take
  if (t < AIR.taken) { const k = 1 - seg(t, 0, AIR.taken); to(O.l, k, -0.13, 0.4, 0.32, -0.7); to(O.r, k, 0.13, 0.4, 0.32, -0.7) }
  // (let go of it, down past it as they come down; then its hem pulled straight)
  if (let_ > 0) for (const h of [O.l, O.r]) { const s = h === O.l ? -1 : 1; to(h, let_, s * 0.17, 0.42, 0.33, -0.7); to(h, tug, s * (towel ? 0.09 : 0.05), 0.5 - 0.04 * abs(sin((t - 2.3) * 9)), 0.355, -0.9) }
  if (t < AIR.at) {
    const out = seg(t, AIR.taken, AIR.out)
    put(O.q, mix(0.05, 0, out), mix(0.42, mix(0.55, high, rise) + 0.05 * snap, out), mix(0.31, mix(0.375, far, rise), out), 0.12 * snap, 0, towel ? 0 : -(PI / 2) * rise)
    O.q.y += on * seg(t, AIR.at - 0.17, AIR.at)
    O.v = t < AIR.taken ? 0 : t < AIR.out ? 0.5 : 1
  }
  O.a.nod = -0.04 * snap; O.a.hn = 0.08 - 0.2 * bump(t, 1.35, 1.7, 2, 2.3); O.a.ht = 0.12 * take
  O.l.arm = armOut(O.l, -1); O.r.arm = armOut(O.r, 1)
  O.face = tug > 0.4 ? 'happy' : t > AIR.hop[0] && t < AIR.at ? 'focused' : null
}
/** taken in: up to it, off the pole, in against them with the rest */
function takeIn(t: number, n: number) {
  const towel = n >= CLOTHES, far = towel ? POLE.towel : POLE.hanger, high = POLE.y - POLE.over
  const rise = seg(t, 0.05, BRING.at - 0.05), down = seg(t, BRING.at + 0.03, BRING.in), in_ = seg(t, BRING.in - 0.12, 1.2)
  overArm()
  const on = toPole(t, BRING.hop)
  O.a.bend = (towel ? 0.13 : 0.24) * rise * (1 - down); O.a.twist = 0.1 * in_
  both(0.13, 0.4, 0.32, -0.7)
  for (const h of [O.l, O.r]) {
    const s = h === O.l ? -1 : 1
    to(h, rise, s * (towel ? 0.105 : 0.045), high - (towel ? 0.01 : 0.055), far - (towel ? 0.03 : 0.1), -0.8)
    to(h, down, s * 0.1, 0.5, 0.36); to(h, in_, s < 0 ? -0.01 : 0.15, 0.41, 0.31)
  }
  if (t >= BRING.at && t < 1.24) {
    put(O.q, mix(0, 0.08, in_), mix(mix(high, 0.5, down), 0.41, in_), mix(mix(far, 0.38, down), 0.3, in_), 0, 0, towel ? 0 : -(PI / 2) * (1 - down))
    O.q.y += on * (1 - seg(t, BRING.at, BRING.at + 0.17))
    O.v = t < BRING.in ? 1 : 0.5
  }
  O.a.hn = 0.05 - 0.18 * bump(t, 0.1, 0.45, 0.7, 1)
  O.l.arm = armOut(O.l, -1); O.r.arm = armOut(O.r, 1)
  O.face = t > 0.3 && t < BRING.at ? 'focused' : null
}
/** (item 2015) out at the balcony's rail, their hands on it: the street looked up and down, the sky, a long breath of it with their eyes shut; up on their toes to see over, now and then */
function breeze(t: number, w: number, seed: number) {
  const T = 7.5, u = (t + seed * 6) % T, n = floor((t + seed * 6) / T), m = odd(seed, n + 3)
  both(0.13, 0.615, 0.375, -0.5, 0, 1)
  O.a.nod = 0.07; O.a.bend = 0.07; O.a.sway = 0.03 * sin(w * 0.6); O.a.ht = 0.3 * sin(w * 0.42) * sin(w * 0.19 + 1); O.a.hs = 0.05 * sin(w * 0.5); O.a.hn = 0.03
  O.face = 'idle'
  if (m < 0.45) {
    // (a breath in, up with it; and out)
    const k = bump(u, 2, 3, 3.5, 4.6)
    O.a.squash = -0.04 * k; O.a.nod -= 0.09 * k; O.a.hn -= 0.16 * k; O.a.ht *= 1 - k
    if (k > 0.25) O.face = 'blink'; else if (u > 4.3 && u < 5.8) O.face = 'happy'
  } else if (m < 0.75) { const k = bump(u, 1.6, 2.2, 4.6, 5.2); O.a.up = 0.03 * k; O.a.nod += 0.09 * k; O.a.hn += 0.08 * k; O.a.ht = mix(O.a.ht, (odd(seed, n) < 0.5 ? 0.5 : -0.5) * k, k); if (k > 0.5) O.face = 'happy' }
  else { const k = bump(u, 1.5, 2.4, 5, 5.8); O.a.hn -= 0.24 * k; O.a.nod -= 0.04 * k; if (k > 0.4) O.face = 'happy' }
  O.l.arm = armOut(O.l, -1); O.r.arm = armOut(O.r, 1)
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
export function supper(q: PoseIn) {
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
