// (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情」, 「三角關係」, 「處不來，爭執」) How those upstairs hold themselves at what they're seen at by how it stands between them (game/staff/heartScenes has
// where they stand and for how long): each by the clock they share, so what one does the other answers to there and then. A place on the other (a cheek, a hand) is theirs put into one's own
// frame, so a hand that's to touch touches. Written with poseKit's words; pure numbers, as dormPoses.
import type { Pt } from './dormPlaces'
import { sceneLong, type Place, type SceneAct } from './heartScenes'
import { O, PI, abs, armOut, at, both, bump, cos, floor, laugh, max, min, mix, put, seg, sin, to, type HandLie, type HomePose, type PoseIn } from './poseKit'

/** a figure's own measure in the room's metres (DormRoom's FIG_SCALE) */
const FIG = 0.823
const HERE: Place = { x: 0, z: 0, yaw: 0 }
/** the one it is, the one they're with; which side of them the other is (1 their +x, -1 their -x), the hand on that side and the other; the hand to the room's front, the other, and which side that is */
let ME = HERE, YOU = HERE, SG: 1 | -1 = 1, NEAR: HandLie, FAR: HandLie, S: 1 | -1 = 1
const wrap = (a: number) => Math.atan2(sin(a), cos(a))
/** how far round to somebody it is from the way one stands */
const lookTo = (p: Pt) => wrap(Math.atan2(p.x - ME.x, p.z - ME.z) - ME.yaw)
const P = { x: 0, y: 0, z: 0 }
/** a place in somebody's own frame, in one's own */
function theirs(who: Place, x: number, y: number, z: number) {
  const c = cos(who.yaw), s = sin(who.yaw), wx = (who.x - ME.x) / FIG + x * c + z * s, wz = (who.z - ME.z) / FIG + z * c - x * s
  P.x = wx * cos(ME.yaw) - wz * sin(ME.yaw); P.z = wx * sin(ME.yaw) + wz * cos(ME.yaw); P.y = y
  return P
}
const gap = () => Math.hypot(YOU.x - ME.x, YOU.z - ME.z) / FIG
/** a hand gone `k` of the way to a place, its sleeve drawn out with it (all the way as it's far out: a hand with no arm to it looks cut off), kept there as they lean */
const reach = (h: HandLie, k: number, p: { x: number; y: number; z: number }, arm = 0.6, rx = -0.9) => { to(h, k, p.x, p.y, p.z, rx); h.arm = mix(h.arm, max(arm, armOut(h, h === O.r ? 1 : -1)), k); h.on = k }
/** arms folded */
const folded = (k = 1) => { O.l.k = max(O.l.k, k); O.r.k = max(O.r.k, k); to(O.l, k, 0.055, 0.405, 0.3, -0.2); to(O.r, k, -0.055, 0.365, 0.32, -0.2); O.l.arm = mix(O.l.arm, 0.3, k); O.r.arm = mix(O.r.arm, 0.3, k); O.l.on = O.r.on = 0 }
/** a hand on the hip */
const hip = (h: HandLie, side: number, k = 1) => { to(h, k, side * 0.275, 0.3, 0.07, 0.2) }
const mark = (m: typeof O.mark, level = 1) => { O.mark = m; O.level = level }
/** a heart over the head from `a` for a couple of seconds */
const heart = (t: number, ...from: number[]) => { for (const a of from) if (t >= a && t < a + 2.6) mark('heart') }

/** as they are at that moment of it */
export function heartPose(q: PoseIn) {
  const pl = q.places, act = q.pose as SceneAct
  if (!pl) return
  ME = pl[q.side] ?? HERE
  YOU = pl.length > 2 ? (q.side === 2 ? pl[0] : pl[2]) : pl[1 - q.side]
  SG = lookTo(YOU) >= 0 ? 1 : -1
  // (the hand to the room's front: of one turned to their own left (+x), the one to their -x; else the other)
  // (item 2014: by the way the whole of it's turned, not the room's)
  S = wrap(ME.yaw - (ME.base ?? 0)) > 1e-6 ? -1 : 1; NEAR = S < 0 ? O.l : O.r; FAR = S < 0 ? O.r : O.l
  if (q.pt < 0) {
    // (there first: hands before them, a look about for the other)
    both(0.1, 0.33, 0.29, -0.5)
    O.a.ht = 0.3 * sin(q.t * 0.7 + q.seed * 9); O.a.sway = 0.02 * sin(q.t * 1.1)
    if (act === 'row' || act === 'huff') { folded(); O.face = 'mad' }
    return
  }
  switch (act) {
    case 'flirt': flirt(q); break
    case 'near': near(q); break
    case 'sweet': sweet(q); break
    case 'row': row(q); break
    case 'huff': huff(q); break
    case 'amends': amends(q); break
    case 'vie': vie(q); break
    case 'showdown': showdown(q); break
    case 'mediate': mediate(q); break
  }
}
/** which of the two it falls to first, this once */
const leads = (q: PoseIn) => q.side === (q.r < 0.5 ? 0 : 1)

/** teasing: a poke at the other's cheek, and another; small fists drummed back; a huff turned away from, and looked round at; the both of them laughing. Then the other way about */
const FLIRT_S = 9
function flirt(q: PoseIn) {
  const n = floor(q.pt / FLIRT_S), u = q.pt - n * FLIRT_S, look = lookTo(YOU), teases = (n + (leads(q) ? 0 : 1)) % 2 === 0
  both(0.12, 0.33, 0.285, -0.5)
  O.a.ht = look * 0.9; O.a.sway = 0.018 * sin(q.pt * 1.3 + q.side * 2)
  if (teases) {
    const wind = bump(u, 0.45, 0.8, 0.86, 1), poke = bump(u, 0.88, 1.02, 1.16, 1.32) + bump(u, 1.45, 1.58, 1.74, 2.05)
    // (drawn back first, a look at them sideways; out to their cheek)
    NEAR.z -= 0.1 * wind; NEAR.y += 0.06 * wind; O.a.nod = -0.045 * wind + 0.05 * poke; O.a.bend = 0.1 * poke; O.a.squash = 0.03 * wind
    reach(NEAR, poke, theirs(YOU, -S * 0.2, 0.7, 0.26), 0.6, -1.2)
    O.face = u < 2 ? 'proud' : 'happy'
    if (u > 1.9 && u < 3.3) laugh(u - 1.9, 1.4, 0.8)
    // (what comes back: hands up before them, leaning off, laughing still)
    const guard = bump(u, 3.1, 3.4, 5, 5.5)
    if (guard > 0) { to(O.l, guard, -0.15, 0.5, 0.33, 0.1); to(O.r, guard, 0.15, 0.5, 0.33, 0.1); O.a.nod -= 0.07 * guard; O.a.hs -= SG * 0.08 * guard; if (u < 5.1) laugh(u - 3.2, 1.9, 0.6) }
    // (round to see the face turned away from them)
    const peep = bump(u, 5.6, 6.2, 6.9, 7.3)
    O.a.bend += 0.2 * peep; O.a.sway += SG * 0.06 * peep; O.a.hs += SG * 0.2 * peep; hip(FAR, -S, peep)
    if (peep > 0.4) O.face = 'lookR'
    if (peep > 0.4 && SG < 0) O.face = 'lookL'
  } else {
    const start = bump(u, 1, 1.06, 1.2, 1.5) + bump(u, 1.56, 1.62, 1.8, 2.2)
    O.a.nod = -0.075 * start; O.a.hs = -SG * 0.16 * start; O.a.up = 0.01 * start; O.a.squash = -0.03 * start
    O.face = start > 0.25 ? 'surprised' : u < 1 ? 'idle' : 'shy'
    // (a hand to the cheek that was poked)
    const cheek = bump(u, 2, 2.35, 2.8, 3.1)
    to(NEAR, cheek, S * 0.21, 0.63, 0.24, 0.3); NEAR.arm = 0.3 * cheek
    // (small fists on their chest, by turns, not hard)
    const drum = bump(u, 3.1, 3.4, 4.9, 5.2)
    if (drum > 0) {
      const v = sin(u * 13), l = theirs(YOU, 0.1, 0.44, 0.3 + 0.12 * max(0, -v)); reach(O.l, drum, l, 0.45, -0.6)
      const r = theirs(YOU, -0.1, 0.46, 0.3 + 0.12 * max(0, v)); reach(O.r, drum, r, 0.45, -0.6)
      O.a.bend = 0.08 * drum; O.a.squash += 0.012 * drum * abs(v); O.face = 'mad'
    }
    // (hmph: turned away, arms folded, chin up; one look back to see whether they're being looked at)
    const hmph = bump(u, 5.2, 5.6, 7, 7.5), back = bump(u, 6.1, 6.25, 6.75, 6.9)
    O.a.turn = -SG * 0.95 * hmph; O.a.ht = mix(O.a.ht, SG * 0.45 * back - SG * 0.1, hmph); O.a.hn = -0.08 * hmph * (1 - back); folded(hmph)
    if (hmph > 0.4) O.face = back > 0.4 ? (SG > 0 ? 'lookR' : 'lookL') : 'mad'
    if ((u > 1.9 && u < 5.2) || (hmph > 0.4 && back < 0.3)) mark('shy')
  }
  if (u > 7.2) { laugh(u - 7.2, 1.5, 0.8); O.a.ht = look * 0.9 }
  heart(u, 7.4)
}

/** something between them: sat side by side, a look stolen at the other while they look elsewhere, the other's; then both at once, and both away, red; a hand across the mat a little at a time, till
 * the fingers meet, and neither takes theirs away */
function near(q: PoseIn) {
  const t = q.pt, first = leads(q), inner = SG > 0 ? O.r : O.l, half = gap() / 2
  both(0.1, 0.3, 0.29, -0.4)
  const stolen = first ? bump(t, 1.5, 2, 3.5, 3.9) : bump(t, 4.5, 5, 6.4, 6.8), met = bump(t, 7.5, 7.95, 8.35, 8.55), away = bump(t, 8.45, 8.75, 11, 12.3)
  O.a.ht = SG * (0.5 * stolen + 0.62 * met - 0.5 * away) + (1 - max(stolen, met, away, seg(t, 12.6, 13.4))) * 0.16 * sin(t * 0.55 + q.side * 2.4)
  O.a.hn = 0.15 * away - 0.05 * bump(t, first ? 4.6 : 1.6, first ? 5 : 2, first ? 6.2 : 3.4, first ? 6.6 : 3.8)
  O.a.up = 0.012 * bump(t, 8.3, 8.38, 8.42, 8.6); O.a.squash = -0.03 * bump(t, 8.3, 8.4, 8.5, 8.8) + 0.02 * away
  // (fingers turned over one another in their lap)
  O.l.x += 0.018 * sin(t * 2.3) * (0.4 + away); O.r.x += 0.018 * sin(t * 2.3 + 1) * (0.4 + away)
  if (stolen > 0.4) O.face = SG > 0 ? 'lookR' : 'lookL'
  if (met > 0.5) O.face = 'surprised'
  if (away > 0.25) { O.face = 'shy'; mark('shy') }
  // (the hand let down by their side; the one across a hop at a time; over the other's)
  const down = seg(t, 12.2, 13), hops = first ? 0.3 * seg(t, 13.3, 13.7) + 0.32 * seg(t, 14.3, 14.7) + 0.38 * seg(t, 15.4, 15.9) : 0, over = seg(t, 17, 17.8)
  const x = first ? mix(0.27, half - 0.02, hops) : half - 0.055, lift = first ? 0.025 * (bump(t, 13.3, 13.5, 13.5, 13.7) + bump(t, 14.3, 14.5, 14.5, 14.7) + bump(t, 15.4, 15.65, 15.65, 15.9)) : 0
  to(inner, down, SG * (x + (first ? 0.07 * over : 0)), 0.093 + lift + (first ? 0.055 * over : 0), 0.2, -1.2); inner.on = down; inner.arm = 0.35 * down
  const touched = seg(t, 15.8, 16.2)
  O.a.hn += 0.15 * touched; O.a.ht += touched * SG * (0.12 + 0.3 * bump(t, first ? 18 : 19.4, first ? 18.6 : 20, 21.4, 22.2)); O.a.sway = SG * 0.025 * seg(t, 17.5, 19)
  if (first && t > 13 && t < 15.8) O.face = SG > 0 ? 'lookR' : 'lookL'
  if (t > 15.8) O.face = t < 16.3 && !first ? 'surprised' : t < 18.4 ? 'shy' : 'happy'
  if (t > 16.1 && t < 17.6) mark('shy')
  heart(t, first ? 17.9 : 19.6)
}

function sweet(q: PoseIn) {
  const L = sceneLong('sweet', q.way), t = q.pt
  switch (q.way) {
    case 'lean': lean(q, t, L); break
    case 'feed': feed(q, t); break
    case 'dryer': dryer(q, t); break
    case 'hug': hug(q, t, L); break
    case 'brow': brow(q, t, L); break
    default: hands(q, t, L)
  }
}
/** hand in hand, swung between them; a look at the other, and one back */
function hands(q: PoseIn, t: number, L: number) {
  const inner = SG > 0 ? O.r : O.l, outer = SG > 0 ? O.l : O.r, half = gap() / 2, on = seg(t, 0.8, 1.6) * (1 - seg(t, L - 1, L - 0.3)), w = t * 2.1
  both(0.27, 0.28, 0.08, -0.1)
  // (out for the other's first, a little shy of it)
  // (the one's over the back of the other's)
  const over = leads(q)
  to(inner, on, SG * (half - (over ? 0.03 : -0.012)), (over ? 0.24 : 0.285) + 0.02 * cos(2 * w), (over ? 0.115 : 0.145) + 0.085 * sin(w) * seg(t, 2, 3.4), -0.5); inner.on = on; inner.arm = 0.35 * on
  outer.z += 0.02 * sin(w)
  const mine = leads(q) ? bump(t, 2.6, 3.2, 6, 6.6) + bump(t, 11, 11.6, 14.4, 15) : bump(t, 4.2, 4.8, 7.6, 8.2) + bump(t, 11.6, 12.2, 15, 15.6)
  O.a.sway = 0.035 * sin(w) * on; O.a.ht = SG * 0.6 * mine + 0.08 * sin(t * 0.7); O.a.hs = SG * 0.1 * mine; O.a.up = 0.006 * abs(sin(w)) * on
  O.face = t < 1.6 ? 'shy' : mine > 0.4 ? 'happy' : 'proud'
  if (t > 12.4 && t < 14.2) laugh(t - 12.4, 1.8, 0.6)
  if (t < 2) mark('shy')
  heart(t, leads(q) ? 5 : 7, 13.4)
}
/** the one's head let down against the other's, sat side by side, hands together between them */
function lean(q: PoseIn, t: number, L: number) {
  const inner = SG > 0 ? O.r : O.l, half = gap() / 2, k = seg(t, 1.4, 3.2) * (1 - seg(t, L - 1.6, L - 0.5)), first = leads(q), hold = seg(t, 4.4, 5.4) * (1 - seg(t, L - 1.2, L - 0.4))
  both(0.1, 0.3, 0.29, -0.4)
  O.a.squash = 0.008 * sin(t * 1.5)
  to(inner, hold, SG * (half - (first ? 0.03 : -0.015)), 0.17 + (first ? 0 : 0.055), 0.21, -1); inner.on = hold; inner.arm = 0.35 * hold
  if (first) {
    O.a.sway = SG * 0.195 * k; O.a.hs = SG * 0.2 * k; O.a.hn = 0.07 * k; O.a.ht = SG * 0.3 * bump(t, 0.2, 0.6, 1, 1.5)
    O.face = k < 0.5 ? 'half' : (t % 8) < 5.5 ? 'blink' : 'happy'
  } else {
    // (a start as it comes; let be; and in a while their own head to it)
    O.a.up = 0.006 * bump(t, 2.8, 2.9, 3, 3.3); O.a.ht = SG * (0.32 * bump(t, 3.3, 3.8, 5.4, 6.2)); O.a.hs = SG * 0.07 * seg(t, 10, 12) * k; O.a.sway = -SG * 0.02 * k
    O.face = t > 2.8 && t < 3.4 ? 'surprised' : t < 7 && t > 3.4 ? 'shy' : t < 2.8 ? 'idle' : (t % 7) < 2 ? 'blink' : 'happy'
    if (t > 3.4 && t < 6) mark('shy')
  }
  heart(t, first ? 6.5 : 9, first ? 17 : 14)
}
/** a sweet on its stick held out to the other's mouth, bitten, munched with a hand to the cheek; then the other's turn; each one's last ball their own. `v` how much of one's own is eaten */
const FEED_S = 5.6
function feed(q: PoseIn, t: number) {
  const n = floor(t / FEED_S), u = t - n * FEED_S, first = leads(q), gives = (n + (first ? 0 : 1)) % 2 === 0, look = lookTo(YOU)
  // (their own, in the hand to the front; as many bitten off as have been held out)
  O.v = min(3, floor((n + (first ? 1 : 0)) / 2) + (gives && u > 2.1 ? 1 : 0)) / 3
  both(0.12, 0.32, 0.285, -0.5)
  at(NEAR, S * 0.13, 0.4, 0.335, -0.7)
  O.a.ht = look * 0.9
  let k = 0
  if (gives) {
    k = bump(u, 0.5, 1.35, 2.4, 3)
    O.a.bend = 0.06 * k; O.a.hs = SG * 0.05 * k; O.a.squash = 0.02 * bump(u, 0.2, 0.5, 0.6, 0.9)
    O.face = u > 1 && u < 2.2 ? 'focused' : 'happy'
    if (u > 3.1 && u < 4.6) laugh(u - 3.1, 1.5, 0.4)
  } else {
    const lean_ = bump(u, 1.2, 1.75, 2.15, 2.7), chew = u > 2.2 && u < 4.7, c = bump(u, 2.6, 3, 4.3, 4.8)
    O.a.bend = 0.09 * lean_; O.a.nod = 0.03 * lean_; O.a.hn = -0.05 * lean_
    O.face = u > 1.45 && u < 2.15 ? 'drink' : u > 2.15 && u < 2.5 ? 'surprised' : 'happy'
    if (u < 1.4) O.face = 'shy'
    if (chew) { O.a.squash = 0.013 * max(0, sin(u * 15)); O.a.hs = 0.07 * sin(u * 3) }
    to(FAR, c, -S * 0.2, 0.62, 0.25, 0.3); FAR.arm = 0.3 * c
    if (u < 1.6) mark('shy')
    if (u > 2.9) mark('heart')
  }
  // (the stick: upright in the hand; held out, its end to the mouth)
  const m = theirs(YOU, 0, 0.655, 0.31), d = Math.hypot(m.x, m.z), dx = m.x / d, dz = m.z / d
  P.x -= dx * 0.17; P.z -= dz * 0.17; P.y -= 0.115
  reach(NEAR, k, P, 0.62, -0.9)
  put(O.p, NEAR.x, NEAR.y + 0.02, NEAR.z + 0.03 * (1 - k), mix(0.12, 0.98, k), k, Math.atan2(dx, dz) * k, S * 0.12 * (1 - k))
  // (the last of their own, both at once)
  const own = bump(t, 20.7, 21.2, 21.6, 22.1)
  if (t > 20.6) {
    to(NEAR, own, S * 0.055, 0.5, 0.375, -0.3)
    const p = O.p; p.x = mix(p.x, S * 0.055, own); p.y = mix(p.y, 0.51, own); p.z = mix(p.z, 0.395, own); p.rx = mix(p.rx, -0.5, own); p.rz = mix(p.rz, S * 0.32, own)
    if (t > 21.45) { O.v = 1; O.a.squash = 0.013 * max(0, sin(t * 15)) }
    if (own > 0.5) O.face = 'drink'; else if (t > 21.8) { O.face = 'happy'; mark('heart') }
  }
}
/** the one's hair dried for them after their bath: sat before the other, eyes shut under it, their head going with the hand */
function dryer(q: PoseIn, t: number) {
  if (q.side === 0) {
    both(0.1, 0.3, 0.29, -0.4)
    const r = seg(t, 1.2, 2) * (1 - seg(t, 24.4, 25)), turn = bump(t, 14, 14.5, 16.4, 17)
    O.a.hs = r * (0.055 * sin(t * 5.2) + 0.05 * sin(t * 1.3)) * (1 - turn); O.a.hn = 0.1 * r * (1 - turn); O.a.sway = 0.012 * sin(t * 1.3) * r
    O.a.ht = 0.5 * turn; O.a.twist = 0.2 * turn
    O.face = turn > 0.4 ? 'happy' : r < 0.3 ? 'idle' : (t % 9) < 7 ? 'blink' : 'happy'
    heart(t, 9, 17)
    return
  }
  const k = seg(t, 0.4, 1.4) * (1 - seg(t, 24.8, 25.7)), w = 0.5 + 0.5 * sin(t * 1.15), h = theirs(YOU, 0, 0.8, 0), hx = h.x, hz = h.z
  both(0.13, 0.4, 0.31, -0.6)
  // (held up over one side of their head and then further round it, its mouth to it; the other hand going through their hair)
  const gx = hx + 0.26 + 0.05 * w, gy = 0.86 + 0.07 * w, gz = hz - 0.33 + 0.06 * w
  to(O.r, k, gx, gy - 0.05, gz - 0.02, -0.5); O.r.arm = 0.55 * k; O.r.on = k
  const ax = hx - gx, ay = 0.84 - gy, az = hz - gz
  put(O.p, O.r.x, O.r.y + 0.05, O.r.z + 0.02, -Math.atan2(ay, Math.hypot(ax, az)) * k, k, Math.atan2(ax, az) * k)
  const c = theirs(YOU, -0.12 + 0.07 * sin(t * 5.2), 1.05, -0.1 + 0.05 * cos(t * 5.2)); reach(O.l, k, c, 0.5, -1.1)
  O.a.bend = 0.05 * k; O.a.ht = 0.06 * sin(t * 1.15); O.a.hn = 0.1 * k; O.a.hs = 0.05 * sin(t * 0.8)
  O.face = (t % 10) < 6.5 ? 'proud' : 'happy'
  if (t > 15 && t < 16.4) laugh(t - 15, 1.4, 0.4)
  heart(t, 11.5, 20)
}
/** an arm round either side of the other from behind, a chin by their shoulder; a start, and their own hands on those */
function hug(q: PoseIn, t: number, L: number) {
  const k = seg(t, 1.5, 2.3) * (1 - seg(t, L - 1.5, L - 0.5)), w = t * 1.7
  if (q.side === 0) {
    both(0.11, 0.33, 0.29, -0.5)
    const mine = seg(t, 5, 6) * (1 - seg(t, L - 1.7, L - 1.1)), start = bump(t, 1.95, 2.05, 2.3, 2.8)
    to(O.l, mine, -0.225, 0.4, 0.2, -0.2); to(O.r, mine, 0.225, 0.4, 0.2, -0.2)
    O.a.up = 0.012 * start; O.a.squash = -0.03 * start; O.a.sway = 0.04 * sin(w) * k; O.a.ht = 0.4 * bump(t, 2.9, 3.4, 4.6, 5.2) + 0.14 * bump(t, 8, 8.6, 12, 12.6); O.a.hs = -0.05 * k; O.a.hn = 0.05 * mine
    O.face = start > 0.2 ? 'surprised' : t < 1.9 ? 'idle' : t < 5.4 ? 'shy' : (t % 6) < 3 ? 'blink' : 'happy'
    if (t > 2.6 && t < 5.2) mark('shy')
    heart(t, 8)
    return
  }
  // (on tiptoe up to them, a finger's look round; then round them)
  const creep = bump(t, 0.2, 0.7, 1.1, 1.5)
  both(0.18, 0.42, 0.3, -0.3)
  O.a.up = 0.012 * creep + 0.01 * k; O.a.nod = 0.03 * k; O.a.sway = 0.15 * k + 0.04 * sin(w) * k; O.a.hs = -0.1 * k; O.a.ht = -0.12 * k
  reach(O.l, k, theirs(YOU, -0.265, 0.37, 0.13), 0.6, -0.9); reach(O.r, k, theirs(YOU, 0.265, 0.37, 0.13), 0.6, -0.9)
  O.face = t < 1.9 ? 'proud' : (t % 7) < 4 ? 'blink' : 'happy'
  heart(t, 4.6, 11)
}
/** brow to brow, eyes shut, hands together between them */
function brow(q: PoseIn, t: number, L: number) {
  const k = seg(t, 1, 2.2) * (1 - seg(t, L - 1.4, L - 0.4)), on = seg(t, 0.4, 1.2) * (1 - seg(t, L - 0.9, L - 0.2)), half = gap() / 2, w = t * 1.4 + (q.side ? PI : 0)
  both(0.1, 0.33, 0.28, -0.5)
  to(O.l, on, -0.085, 0.36, half - 0.012 * (q.side ? 1 : -1), -0.9); to(O.r, on, 0.085, 0.36, half - 0.012 * (q.side ? 1 : -1), -0.9); O.l.on = O.r.on = on
  O.a.nod = 0.032 * k; O.a.hn = 0.13 * k; O.a.sway = 0.025 * sin(w) * k; O.a.hs = -0.025 * sin(w) * k
  const open = bump(t, 7.6, 7.9, 9.4, 9.8)
  O.face = k < 0.4 ? 'shy' : open > 0.4 ? 'happy' : 'blink'
  if (t < 2) mark('shy')
  heart(t, q.side ? 3 : 5.4, q.side ? 9.4 : 11)
}

/** words between them: by turns, leaning in with a finger at the other, the other with their arms folded, looking off, tapping a foot; over each other as the turn passes; then their backs half turned, a
 * look round to see, caught, and away again */
const ROW_S = 4
function row(q: PoseIn) {
  const t = q.pt, u = t % ROW_S, n = floor(t / ROW_S), look = lookTo(YOU), off = seg(t, 16, 16.7), mine = (n + (leads(q) ? 0 : 1)) % 2 === 0
  const says = off > 0 ? 0 : mine ? bump(u, 0, 0.3, 3.7, 4) : seg(u, 3.3, 3.7), jab = abs(sin(t * 6.2))
  folded()
  O.a.ht = mix(-look * 0.5, look * 0.95, says); O.a.nod = mix(-0.045, 0.06, says); O.a.bend = (0.09 + 0.03 * jab) * says; O.a.up = 0.005 * abs(sin(t * 11)) * (1 - says) * (off ? 0 : 1)
  O.a.hs = 0.05 * sin(t * 3.1) * says; O.a.squash = 0.02 * jab * says
  // (a finger at them, the other hand on the hip)
  const p = theirs(YOU, 0, 0.55, 0.42 - 0.05 * jab)
  to(FAR, says, -S * 0.275, 0.3, 0.07, 0.2); FAR.arm = mix(FAR.arm, 0.1, says)
  reach(NEAR, says, p, 0.55, -1.3)
  O.face = 'mad'
  if (says > 0.4 || (off > 0.5 && t < 18)) mark('anger', 0.62)
  if (off > 0) {
    const peep = q.side === 0 ? bump(t, 18.8, 19.1, 19.7, 19.9) + bump(t, 21.2, 21.5, 21.9, 22) : bump(t, 20, 20.3, 20.9, 21.1) + bump(t, 21.3, 21.5, 21.9, 22)
    O.a.turn = -SG * 1.45 * off; O.a.ht = mix(O.a.ht, SG * (0.75 * peep - 0.12), off); O.a.hn = -0.07 * off * (1 - peep); O.a.nod *= 1 - off
    O.a.squash += 0.03 * bump(t, 17, 17.5, 18, 18.6)
    if (peep > 0.4) O.face = SG > 0 ? 'lookR' : 'lookL'
  }
}
/** not speaking: their backs half turned, arms folded; a look round at the other, never at the same moment but the once */
function huff(q: PoseIn) {
  const t = q.pt, peep = (leads(q) ? bump(t, 3.4, 3.8, 4.6, 4.8) : bump(t, 6.2, 6.6, 7.4, 7.6)) + bump(t, 9.8, 10.2, 10.6, 10.72), sigh = bump(t, 12, 12.7, 13.1, 14)
  folded()
  O.a.hn = -0.07 * (1 - peep) + 0.14 * sigh; O.a.ht = SG * (0.8 * peep) - SG * 0.1 * (1 - peep); O.a.squash = -0.02 * bump(t, 11.4, 12, 12.2, 12.6) + 0.045 * sigh; O.a.up = 0.004 * abs(sin(t * 10)) * (peep > 0.1 || sigh > 0.1 ? 0 : 1)
  O.a.turn = -SG * 0.18 * bump(t, 10.6, 10.8, 13.4, 14.4)
  O.face = peep > 0.4 ? (SG > 0 ? 'lookR' : 'lookL') : sigh > 0.4 ? 'sad' : 'mad'
  if (t < 2.4 || (t > 10.7 && t < 12)) mark('anger', 0.5)
  if (sigh > 0.4) mark('gloom', 0.8)
}
/** made up: fidgeting, then a bow from the both of them at the same moment, and their heads together; a hand to it, a laugh; a nod each, and shaken on */
function amends(q: PoseIn) {
  const t = q.pt, look = lookTo(YOU), first = leads(q), half = gap() / 2
  both(0.09, 0.33, 0.29, -0.5)
  O.l.x += 0.015 * sin(t * 5) * (t < 2 ? 1 : 0); O.a.ht = look * (t < 2 ? 0.45 + 0.4 * sin(t * 2.4 + q.side) : 0.95)
  const bow = bump(t, 2.1, 2.72, 2.74, 2.95), ow = bump(t, 2.72, 2.86, 3.7, 4.2)
  O.a.bend = 0.19 * bow - 0.05 * ow; O.a.nod = 0.055 * bow - 0.07 * ow; O.a.hn = 0.16 * bow; O.a.squash = -0.03 * bump(t, 2.72, 2.8, 2.9, 3.1)
  to(NEAR, ow, S * 0.09, 0.86, 0.3, 0.4); NEAR.arm = armOut(NEAR, NEAR === O.r ? 1 : -1) * ow
  O.face = t < 2.7 ? 'sad' : t < 3.5 ? 'surprised' : 'shy'
  if (t > 2.72 && t < 3.6) mark('alarm')
  if (t > 3.9 && t < 5.8) laugh(t - 3.9, 1.9, 0.9)
  const nod = first ? bump(t, 6, 6.5, 6.8, 7.3) : bump(t, 7, 7.5, 7.8, 8.3), shake = bump(t, 8.3, 8.9, 11, 11.6)
  O.a.hn += 0.3 * nod; O.a.bend += 0.05 * nod
  const m = theirs(YOU, 0, 0, 0), d = Math.hypot(m.x, m.z); P.x = (m.x / d) * (half - 0.02); P.z = (m.z / d) * (half - 0.02); P.y = 0.37 + 0.035 * sin((t - 8.9) * 9) * bump(t, 8.9, 9, 10.2, 10.5)
  if (shake > 0) reach(NEAR, shake, P, 0.4, -0.7)
  if (t > 5.8) O.face = 'happy'
  if (t > 9.2) mark('sparkle')
}

/** (a while of its own, 8 s a time) looking across at two of them, not best pleased: `look` how far round from the way they're turned */
export function crossLook(o: HomePose, t: number, look: number) {
  const u = t % 8, k = bump(u, 0.2, 0.6, 2.7, 3.1)
  if (k <= 0) return
  o.a.ht = mix(o.a.ht, within(wrap(look), 0.8), k); o.a.hn = mix(o.a.hn, 0, k)
  if (k > 0.5) { o.face = 'mad'; o.mark = 'anger'; o.level = 0.5 }
}
/** two after the same one: each with something held out to them, by turns the further out, and a look at the other over it; the one in the middle not knowing which way to turn */
const VIE_S = 3.4
function vie(q: PoseIn) {
  const t = q.pt, n = floor(t / VIE_S), u = t - n * VIE_S, push = bump(u, 0.3, 0.7, 2.4, 3)
  if (q.side === 2) {
    const to_ = (n % 2 === 0 ? -1 : 1), was = -to_
    both(0.17, 0.47, 0.31, 0.15); O.l.y += 0.02 * sin(t * 9); O.r.y += 0.02 * sin(t * 9 + 1.6)
    O.a.ht = 0.62 * mix(was, to_, seg(u, 0.2, 0.7)); O.a.nod = -0.03 - 0.03 * push; O.a.sway = -0.05 * to_ * push; O.a.hs = 0.05 * sin(t * 2.6)
    O.face = 'panic'; mark('sweat', 0.7)
    return
  }
  const mine = n % 2 === q.side, look = lookTo(YOU), other = q.places![1 - q.side], k = seg(t, 0, 0.6) * (0.55 + (mine ? 0.45 : 0.1) * push)
  both(0.12, 0.32, 0.285, -0.5)
  hip(FAR, -S)
  // (held out to before their chest)
  const p = theirs(YOU, q.side === 0 ? -0.1 : 0.1, 0.5, 0.42)
  reach(NEAR, k, p, 0.55, -0.9)
  const d = Math.hypot(p.x, p.z)
  put(O.p, NEAR.x + 0.02 * (p.x / d), NEAR.y + 0.04, NEAR.z + 0.03, q.hold === 'towel' ? 0.25 : 0.2, NEAR.on, Math.atan2(p.x, p.z) * k)
  const glare = mine ? bump(u, 2.6, 2.9, 3.2, 3.4) : bump(u, 0.8, 1.1, 2.4, 2.8)
  O.a.ht = within(mix(look * 0.9, lookTo(other) * 0.95, glare), 0.8); O.a.bend = 0.1 * push * (mine ? 1 : 0); O.a.nod = 0.03 * k; O.a.up = 0.008 * abs(sin(t * 5)) * (mine ? push : 0)
  O.face = glare > 0.4 ? 'mad' : mine ? 'happy' : 'shy'
  if (glare > 0.4) mark('anger', 0.5)
}
const within = (v: number, m: number) => max(-m, min(m, v))
/** asked to their face: the two of them, hands on hips, then each with her say, a hand to her own heart; the one in the middle with nothing to say, and a deep bow in the end */
function showdown(q: PoseIn) {
  const t = q.pt, bow = bump(t, 15.4, 16.2, 18.6, 19.6)
  if (q.side === 2) {
    const l = bump(t, 0.3, 0.7, 1.2, 1.6) + bump(t, 3, 3.5, 6.6, 7.1), r = bump(t, 1.4, 1.8, 2.4, 2.9) + bump(t, 7, 7.5, 10.6, 11.1), down = seg(t, 11, 11.8) * (1 - seg(t, 21, 22))
    both(0.12, 0.33, 0.29, -0.5)
    O.a.ht = 0.6 * (r - l); O.a.hn = 0.08 + 0.12 * down; O.a.squash = 0.03 * down
    // (a scratch at the cheek)
    const c = bump(t, 11.6, 12, 14.4, 14.9); to(O.r, c, 0.2, 0.64 + 0.015 * sin(t * 14), 0.25, 0.3); O.r.arm = 0.3 * c
    both_(bow, 0.2, 0.26, 0.2); O.a.bend = 0.42 * bow; O.a.nod = 0.06 * bow; O.a.hn += 0.16 * bow
    O.face = t < 3 ? 'panic' : bow > 0.3 ? 'blink' : 'sad'
    if (t < 3 || (t > 11 && t < 15.2)) mark('sweat', 0.65)
    return
  }
  const look = lookTo(YOU), say = q.side === 0 ? bump(t, 3.2, 3.7, 6.5, 7) : bump(t, 7.2, 7.7, 10.5, 11), hips = 1 - seg(t, 2.6, 3.4), wait = seg(t, 11, 11.8), after = seg(t, 16.4, 17.4), away = bump(t, 20.2, 20.7, 23, 24)
  both(0.07, 0.42, 0.29, -0.2)
  hip(O.l, -1, hips); hip(O.r, 1, hips)
  O.a.ht = look * 0.92; O.a.nod = 0.05 * hips + 0.04 * say; O.a.bend = 0.07 * hips + 0.05 * say
  if (say > 0) { to(FAR, say, -S * 0.03, 0.43, 0.29, -0.1); reach(NEAR, say, theirs(YOU, q.side === 0 ? -0.2 : 0.2, 0.46, 0.5), 0.45, 0.1); O.a.hs = 0.06 * sin(t * 2.2) * say }
  O.a.hn = 0.05 * wait + 0.12 * after; O.a.squash = 0.035 * after
  // (a look at the other over it, and away)
  const o = q.places![1 - q.side], other = bump(t, 19, 19.4, 20, 20.4); O.a.ht = within(mix(O.a.ht, lookTo(o), other), 0.8); O.a.turn = -SG * 0.5 * away
  O.face = hips > 0.5 ? 'mad' : after > 0.4 ? 'sad' : say > 0.4 ? 'sad' : wait > 0.4 ? 'focused' : 'idle'
  if (hips > 0.5) mark('anger', 0.5)
  if (after > 0.4 && t < 20) mark('gloom', 0.8)
}
/** both hands `k` of the way to a place, the same either side */
const both_ = (k: number, x: number, y: number, z: number) => { to(O.l, k, -x, y, z, -0.6); to(O.r, k, x, y, z, -0.6) }

/** the owner between two at odds: hands up to quiet them, an ear to the one and then the other, the two of them waved in to each other; a bow, a nod from him (`end` 1: it's gone well; -1: they've
 * nodded, and that's all) */
export const MEDIATE_AT = { hear: 3, other: 8, call: 13, turned: 15 } as const
function mediate(q: PoseIn) {
  const t = q.pt, M = MEDIATE_AT, call = bump(t, M.call, M.call + 0.5, 16, 16.6), well = q.end >= 0
  if (q.side === 2) {
    const calm = bump(t, 0, 0.4, 2.6, 3.2), l = bump(t, M.hear, M.hear + 0.5, 7.4, 8), r = bump(t, M.other, M.other + 0.5, 12.4, 13)
    both(0.12, 0.33, 0.29, -0.5)
    both_(calm, 0.25, 0.42 + 0.03 * sin(t * 7), 0.27)
    const chin = max(l, r) * 0.9; to(O.r, chin, 0.05, 0.55, 0.31, 0.2); O.r.arm = 0.3 * chin
    O.a.ht = 0.62 * (r - l) + 0.35 * sin(t * 2.6) * calm; O.a.hn = 0.09 * (abs(sin(t * 2.1)) > 0.8 ? 1 : 0.3) * max(l, r); O.a.hs = 0.05 * (r - l)
    // (come on, the two of you: both hands brought in together)
    const c = 0.5 + 0.5 * cos((t - M.call) * 5); both_(call, 0.09 + 0.17 * c, 0.44, 0.33); O.a.bend = 0.08 * call
    const ok = seg(t, 18.6, 19.2); if (ok > 0) { both_(ok, 0.045, 0.42, 0.32); O.a.hn += (well ? 0.16 : 0.05) * bump((t - 19) % 1.4, 0, 0.3, 0.35, 0.8) * ok }
    O.face = t < 3 ? 'panic' : t > 18.4 ? (well ? 'happy' : 'sad') : 'focused'
    if (t < 2.6) mark('sweat', 0.55)
    if (well && t > 19) mark('sparkle')
    return
  }
  const turned = seg(t, M.turned - 0.8, M.turned), mine = q.side === 0 ? bump(t, M.hear, M.hear + 0.4, 7.4, 7.8) : bump(t, M.other, M.other + 0.4, 12.4, 12.8), sg = q.side === 0 ? 1 : -1
  folded()
  // (turned away; round to him as they're heard, a hand going with it; round to each other in the end)
  O.a.turn = sg * (0.55 * mine + (well ? 1.25 : 0.75) * turned); O.a.ht = sg * (0.6 * mine + 0.15 * turned) - sg * 0.15 * (1 - max(mine, turned)); O.a.hn = -0.05 * (1 - max(mine, turned)); O.a.up = 0.004 * abs(sin(t * 10)) * (1 - max(mine, turned))
  const g = 0.5 + 0.5 * sin(t * 5.3)
  to(NEAR, mine, S * 0.2, 0.4 + 0.08 * g, 0.34, -0.7); to(FAR, mine, -S * 0.17, 0.36, 0.31, -0.5)
  both_(turned, 0.09, 0.33, 0.29)
  const bow = q.side === 0 ? bump(t, 16.2, 16.8, 17.2, 17.8) : bump(t, 16.7, 17.3, 17.7, 18.3)
  O.a.hn += (well ? 0.28 : 0.13) * bow; O.a.bend = (well ? 0.12 : 0.03) * bow
  O.face = turned > 0.5 ? (well ? (t > 18.2 ? 'happy' : 'shy') : t > 18.2 ? 'mad' : 'sad') : 'mad'
  if (!well && t > 18.4) { O.a.turn = sg * mix(0.75, 0.1, seg(t, 18.4, 19)); O.a.ht = -sg * 0.2 }
  if (mine > 0.4 || t < 2.4) mark('anger', 0.5)
  if (well && t > 19.4) mark('sparkle')
}
