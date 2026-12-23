// (item 1851, the owner's 「貓咪翻肚給人摸的時候動作太過僵硬，走路姿勢也可以再Optimization一下，都可以再更生動自然些。」) What makes the stray cats
// (guestbar/strayCat) move like cats: a joint in the middle of their back (their model has one part from hips to shoulders: its skin shared
// between the two halves here, as it's loaded; no more faces, bones' picture or program than before), each coat's own way of going, how the back,
// the shoulder blades and the hips go through a round of steps, rolling over on their side and onto their back, held out to be rubbed, up again,
// a stretch before they go on. Poses only: numbers in, a pose out (strayCat's gait and posed put the legs under it).
import * as THREE from 'three'
import type { CatCoat } from '@/game/world/strayCats'
import type { RollBeat } from '@/game/world/catPlay'
import type { Pose } from './strayCat'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => { const c = clamp01(v); return c * c * (3 - 2 * c) }
const mix = (a: number, b: number, w: number) => a + (b - a) * w

// ---- its back

/** where its back's joint is (its model's units: halfway from its hips to its shoulders, up near its backbone), and over how much of its length
 * either side of it its skin goes over from its hips' half to its shoulders' */
export const SPINE = { y: 0.232, z: 0.012, half: 0.085 }
/**
 * Its skin's shares of its body (`body`, its part's number) given out between its hips' half (that part still) and its shoulders' (`chest`, a
 * new one), by how far along it each vertex is. A vertex with four parts already lets go of its least (its shares made up to one again). Copies:
 * its model's own are left as they were loaded.
 */
export function splitSpine(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, si: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  sw: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, body: number, chest: number) {
  const n = pos.count, I = new Uint8Array(4 * n), W = new Float32Array(4 * n)
  for (let i = 0; i < n; i++) {
    let wb = 0
    for (let q = 0; q < 4; q++) {
      const b = si.getComponent(i, q), w = sw.getComponent(i, q)
      if (b === body) wb += w
      I[4 * i + q] = b; W[4 * i + q] = b === body ? 0 : w
    }
    if (wb <= 0) continue
    const f = ease((pos.getZ(i) - (SPINE.z - SPINE.half)) / (2 * SPINE.half))
    for (const [b, w] of [[chest, wb * f], [body, wb * (1 - f)]]) {
      if (w <= 0) continue
      let at = 0
      for (let q = 1; q < 4; q++) if (W[4 * i + q] < W[4 * i + at]) at = q
      if (W[4 * i + at] < w) { I[4 * i + at] = b; W[4 * i + at] = w }
    }
    let sum = 0
    for (let q = 0; q < 4; q++) sum += W[4 * i + q]
    for (let q = 0; q < 4; q++) { W[4 * i + q] /= sum; if (W[4 * i + q] === 0) I[4 * i + q] = 0 }
  }
  return { skinIndex: new THREE.BufferAttribute(I, 4), skinWeight: new THREE.BufferAttribute(W, 4) }
}

// ---- each coat's own way of going

/** a coat's way of going: its walk's pace and how long its round of steps is (of WALK, of STRIDE), how much its back and shoulders go with it
 * (`sway`, of BACK's), how high it lifts its paws (of the walk's), its head carried lower (+) or higher, its tail walking (its root's lift, its
 * middle's and its tip's, over the walk's own; how wide it swings), and which it does before it goes on from where it sat (a stretch, `stretch`) */
export type Manner = { pace: number; stride: number; sway: number; step: number; head: number; tail: readonly [number, number, number]; swing: number; stretch: boolean }
export const MANNER: Record<CatCoat, Manner> = {
  // (the ginger tom: big, slow and long in the step, his shoulders rolling, his tail out behind him)
  chatora: { pace: 0.92, stride: 1.1, sway: 1.25, step: 0.9, head: 0.03, tail: [0.12, 0.05, 0], swing: 1.15, stretch: true },
  // (the tabby: wary, low and smooth, its head and its tail down, quick on its feet)
  kijitora: { pace: 1.1, stride: 1.06, sway: 1.05, step: 0.8, head: 0.1, tail: [-0.08, -0.05, 0.1], swing: 0.7, stretch: false },
  // (the tortoiseshell: neat short steps, her head up, her tail carried up with its tip over)
  mike: { pace: 0.96, stride: 0.9, sway: 0.85, step: 1.1, head: -0.08, tail: [0.75, 0.12, -0.35], swing: 0.8, stretch: true },
  // (the tuxedo: a spring in its step, its tail straight up)
  hachiware: { pace: 1.05, stride: 0.97, sway: 1, step: 1.3, head: -0.05, tail: [1.4, 0.15, -0.8], swing: 0.55, stretch: false },
}

/** its back through a round of steps (radians either way): its hips' roll (up over the hind leg it's on) and turn (each hip forward with its
 * leg), its shoulders' the same with its forelegs, a quarter round after; how far a shoulder blade rides up over the foreleg it's on (the model's
 * units); its weight over to the side it's on (the same). A trot: less of each; running, its back bent and stretched instead (`flex`) */
export const BACK = {
  walk: { hipRoll: 0.05, hipTurn: 0.06, shRoll: 0.055, shTurn: 0.075, blade: 0.0075, over: 0.005, flex: 0 },
  trot: { hipRoll: 0.03, hipTurn: 0.03, shRoll: 0.03, shTurn: 0.03, blade: 0.005, over: 0.002, flex: 0 },
  gallop: { hipRoll: 0.012, hipTurn: 0, shRoll: 0, shTurn: 0, blade: 0, over: 0, flex: 0.2 },
  creep: { hipRoll: 0.045, hipTurn: 0.05, shRoll: 0.06, shTurn: 0.06, blade: 0.011, over: 0.004, flex: 0 },
} as const
/** how far of a turn its shoulders and its head go ahead of its hips, walking round or turning where it stands (radians for each radian still to
 * turn), and the most of it */
export const LEAD = { back: 0.3, head: 0.35, most: 0.32 }

/** the back's part of a pose walking (strayCat's gait, before its legs are put under it): `ph` through its round (its left hind paw down at 0, its
 * left forepaw at a quarter, its right ones half a round after), `turn` still to turn (+ to its left) */
export function backWalk(p: Pose, B: (typeof BACK)[keyof typeof BACK], ph: number, m: Manner, turn: number) {
  const w = 2 * Math.PI, k = m.sway
  // (its middle over a stance 0.64 of a round long is 0.32 on from its paw's putting down: its hip's highest, its blade's a little later)
  p.bz = k * B.hipRoll * Math.sin(w * (ph - 0.07))
  p.by = -k * B.hipTurn * Math.cos(w * ph)
  const roll = k * B.shRoll * Math.sin(w * (ph - 0.32)), yaw = -k * B.shTurn * Math.cos(w * (ph - 0.25))
  const lead = Math.max(-LEAD.most, Math.min(LEAD.most, turn * LEAD.back))
  p.sz = roll - p.bz
  p.sy = yaw - p.by + lead
  p.sx = B.flex * Math.cos(w * (ph - 0.03))
  p.shl = k * B.blade * Math.cos(w * (ph - 0.6)); p.shr = -p.shl
  // (its shoulders kept over its line as its hips turn under them; over to the side it's on)
  p.px = k * B.over * Math.sin(w * (ph - 0.2)) - 0.148 * Math.sin(p.by)
  // (its head kept level and ahead as its shoulders go under it, looking round the way it's going)
  p.hz = -roll
  p.hy = -yaw + Math.max(-LEAD.most, Math.min(LEAD.most, turn * LEAD.head))
}

// ---- over on its back

/** (radians) how far over on its back it lies from its feet: not square on its back, its chest a little further round than its hips */
export const BACK_OVER = 0.88 * Math.PI

/** a way of lying: its hips' and its back's turns, its head's, its tail's, its legs' (left, then right: each its joints down, + back), each leg out
 * to its side (`z`: + away from the other), how loose its paws hang (`loose`: not laid flat to the ground) */
type Lying = { bx: number; sx: number; sy: number; sz: number; nx: number; hx: number; hy: number; hz: number; t: readonly number[]
  fl: readonly number[]; fr: readonly number[]; bl: readonly number[]; br: readonly number[]; z: readonly number[]; loose: number }
/** sinking down (its elbows and its hocks under it); on its side, propped on its elbow, its head still up; laid out on its side; on its back
 * (its back bowed round to one side, its forepaws folded on its chest, one hind leg out and one drawn up, its head laid to one side, looking up at
 * who's there); sat back up on its chest, its hind legs still to one side */
export const LAIN: Record<'stand' | 'loaf' | 'lean' | 'side' | 'back' | 'chest', Lying> = {
  stand: { bx: 0, sx: 0, sy: 0, sz: 0, nx: 0, hx: -0.08, hy: 0, hz: 0, t: [0.3, 0, -0.1, 0, -0.2, 0], fl: [0, 0, 0], fr: [0, 0, 0], bl: [0, 0, 0, 0], br: [0, 0, 0, 0], z: [0, 0, 0, 0], loose: 0 },
  loaf: { bx: 0.05, sx: 0.02, sy: 0.1, sz: 0.08, nx: 0.1, hx: 0.05, hy: 0.35, hz: 0.1, t: [-0.05, -0.05, 0, -0.1, 0.1, 0], fl: [1.0, -2.3, 0], fr: [1.0, -2.3, 0], bl: [-0.95, 1.85, -1.25, 0], br: [-0.95, 1.85, -1.25, 0], z: [0, 0, 0, 0], loose: 0 },
  lean: { bx: 0, sx: 0.05, sy: 0.22, sz: 0.3, nx: 0, hx: 0.1, hy: 0.3, hz: 0.25, t: [0, -0.1, 0.05, -0.12, 0.1, -0.1], fl: [0.25, -1.3, 0.3], fr: [0.55, -1.8, 0.4], bl: [-0.75, 1.3, -0.8, 0.2], br: [-0.6, 1.2, -0.8, 0.2], z: [0.05, -0.35, 0.1, -0.35], loose: 0.7 },
  side: { bx: 0, sx: 0.05, sy: 0.12, sz: 0.12, nx: 0.05, hx: 0.15, hy: 0.1, hz: 0.1, t: [-0.25, 0, 0, 0.1, 0, 0.2], fl: [-0.1, -0.5, 0.5], fr: [0.25, -0.9, 0.6], bl: [-0.35, 0.75, -0.4, 0.3], br: [-0.1, 0.5, -0.4, 0.3], z: [0.05, -0.25, 0.1, -0.25], loose: 1 },
  back: { bx: 0, sx: 0.06, sy: 0.3, sz: 0.14, nx: 0.12, hx: 0.12, hy: 0.35, hz: 0.35, t: [0.04, 0.1, 0, 0.25, -0.02, 0.3], fl: [0.3, -1.25, 1.25], fr: [0.55, -1.7, 1.35], bl: [-0.5, 1.3, -0.75, 0.7], br: [0.1, 0.8, -0.55, 0.7], z: [0.2, 0.25, 0.85, 0.75], loose: 1 },
  chest: { bx: 0.02, sx: 0, sy: 0.2, sz: 0.1, nx: 0, hx: 0, hy: 0.15, hz: 0, t: [0.05, -0.1, 0, -0.1, 0.1, -0.05], fl: [0.6, -1.9, 0], fr: [0.6, -1.9, 0], bl: [-0.8, 1.6, -1.1, 0], br: [-0.8, 1.6, -1.1, 0], z: [0, 0, 0, 0], loose: 0.2 },
}
/** its pose from lying `a` to lying `b`, its front `f` of the way and its hindquarters `h` (one after the other: its shoulders lead, its hips
 * come after); `side` +1 as LAIN has it, -1 the other way round (its left and right changed over) */
export function lieTo(p: Pose, a: Lying, b: Lying, f: number, h: number, side: 1 | -1) {
  const F = (x: number, y: number) => mix(x, y, f), H = (x: number, y: number) => mix(x, y, h)
  p.bx = H(a.bx, b.bx); p.bz = 0; p.by = 0
  p.sx = F(a.sx, b.sx); p.sy = side * F(a.sy, b.sy); p.sz = side * F(a.sz, b.sz)
  p.nx = F(a.nx, b.nx); p.hx = F(a.hx, b.hx); p.hy = side * F(a.hy, b.hy); p.hz = side * F(a.hz, b.hz)
  p.t1x = H(a.t[0], b.t[0]); p.t1y = side * H(a.t[1], b.t[1]); p.t2x = H(a.t[2], b.t[2]); p.t2y = side * H(a.t[3], b.t[3]); p.t3x = H(a.t[4], b.t[4]); p.t3y = side * H(a.t[5], b.t[5])
  const [la, lb, ra, rb] = side > 0 ? [a.fl, b.fl, a.fr, b.fr] : [a.fr, b.fr, a.fl, b.fl]
  p.fl1 = F(la[0], lb[0]); p.fl2 = F(la[1], lb[1]); p.fl3 = F(la[2], lb[2])
  p.fr1 = F(ra[0], rb[0]); p.fr2 = F(ra[1], rb[1]); p.fr3 = F(ra[2], rb[2])
  const [ka, kb, ja, jb] = side > 0 ? [a.bl, b.bl, a.br, b.br] : [a.br, b.br, a.bl, b.bl]
  p.bl1 = H(ka[0], kb[0]); p.bl2 = H(ka[1], kb[1]); p.bl3 = H(ka[2], kb[2]); p.bl4 = H(ka[3], kb[3])
  p.br1 = H(ja[0], jb[0]); p.br2 = H(ja[1], jb[1]); p.br3 = H(ja[2], jb[2]); p.br4 = H(ja[3], jb[3])
  const z = (i: number, k: number) => mix(a.z[i], b.z[i], k), l = side > 0 ? 0 : 1
  p.flz = z(l, f); p.frz = -z(1 - l, f); p.blz = z(2 + l, h); p.brz = -z(3 - l, h)
  p.loose = mix(a.loose, b.loose, Math.max(f, h))
}

/** what's being done to it on its back: how much it's being rubbed (0..1), and how long it has been (s) */
export type Rubbed = { k: number; t: number }
/** its beats on its back, rubbed: it treads the air with its forepaws, then takes the hand between them and kicks at it softly with its hind ones
 * (HUG's s into the rub, in and out), and lets go, stretched out */
export const HUG = { from: 1.0, to: 2.35, ease: 0.3 }
export const hugAt = (r: Rubbed) => r.k * ease((r.t - HUG.from) / HUG.ease) * (1 - ease((r.t - HUG.to) / HUG.ease))

/**
 * (its pose rolling over; the whole of it turned over about its length is its root's: overTurn) sinking down, looking round to the side it'll go
 * to; onto its shoulder, its hips after it; over, its shoulders first, its legs swung up and folded; on its back, breathing, its tail's tip beating
 * slowly, turning its head, its paws treading; back onto its side, up on its elbows, up on its feet (its shake strayCat's). `t` its clock (s), `side`
 * the way it lies, `r` the hand on its belly
 */
export function overPose(p: Pose, beat: RollBeat, k: number, t: number, side: 1 | -1, r: Rubbed) {
  const L = LAIN
  p.br = 0; p.toe = 0; p.lift = 0; p.puff = 0; p.gk = 0; p.fsp = 0; p.bsp = 0; p.shl = 0; p.shr = 0; p.px = 0
  if (beat === 'down') lieTo(p, L.stand, L.loaf, ease(k * 1.25), ease(k * 1.25 - 0.25), side)
  else if (beat === 'flop') {
    if (k < 0.45) lieTo(p, L.loaf, L.lean, ease(k / 0.4), ease((k - 0.05) / 0.4), side)
    else lieTo(p, L.lean, L.side, ease((k - 0.4) / 0.5), ease((k - 0.45) / 0.55), side)
  } else if (beat === 'over') lieTo(p, L.side, L.back, ease(k * 1.3), ease(k * 1.3 - 0.3), side)
  else if (beat === 'wriggle') {
    lieTo(p, L.back, L.back, 1, 1, side)
    const hug = hugAt(r), idle = 1 - hug
    // (a slow squirm along its back: its shoulders one way as its hips go the other, more of it under the hand)
    const sq = Math.sin(t * 2.1) + 0.35 * Math.sin(t * 3.7 + 1), a = 0.35 + 0.65 * r.k
    p.sy += 0.14 * a * sq; p.sz += 0.12 * a * Math.sin(t * 2.1 + 1.2); p.hy -= 0.16 * a * sq; p.hz += 0.1 * Math.sin(t * 1.3)
    // (its breath, its belly up and down; purring under the hand)
    p.br = 0.5 + 0.5 * Math.sin(t * (3 + 1.2 * r.k))
    // (treading: one paw out, its toes spread, as the other's drawn in; slower and smaller when it's only lying there)
    const tr = (0.35 + 0.65 * r.k) * idle, u = Math.sin(t * 4.4), v = -u
    p.fl1 -= 0.35 * tr * Math.max(0, u); p.fl2 += 0.75 * tr * Math.max(0, u); p.fl3 -= 0.7 * tr * Math.max(0, u)
    p.fr1 -= 0.35 * tr * Math.max(0, v); p.fr2 += 0.75 * tr * Math.max(0, v); p.fr3 -= 0.7 * tr * Math.max(0, v)
    p.toe = 0.35 + 0.65 * Math.max(tr * Math.abs(u), hug)
    // (its hand taken between its forepaws, its chin tucked down to it, its hind paws up and pushing at it in turn)
    if (hug > 0) {
      const K = (x: number, y: number) => mix(x, y, hug), q = 0.25 * Math.sin(t * 13)
      p.fl1 = K(p.fl1, -0.15); p.fr1 = K(p.fr1, -0.15); p.fl2 = K(p.fl2, -0.95); p.fr2 = K(p.fr2, -0.95); p.fl3 = K(p.fl3, 0.75); p.fr3 = K(p.fr3, 0.75)
      p.flz = K(p.flz, -0.05); p.frz = K(p.frz, 0.05)
      p.bl1 = K(p.bl1, -0.85 + q); p.br1 = K(p.br1, -0.85 - q); p.bl2 = K(p.bl2, 1.05 - q); p.br2 = K(p.br2, 1.05 + q)
      p.blz = K(p.blz, 0.3); p.brz = K(p.brz, -0.3)
      p.nx = K(p.nx, 0.3); p.hx = K(p.hx, 0.3); p.sx = K(p.sx, 0.16)
    }
    // (a hind leg let go out now and then as it's rubbed)
    const kick = Math.max(0, Math.sin(t * 1.7 + 0.6)) * (0.3 + 0.5 * r.k) * idle
    if (side > 0) { p.br1 += 0.35 * kick; p.br2 -= 0.3 * kick } else { p.bl1 += 0.35 * kick; p.bl2 -= 0.3 * kick }
    // (its tail's tip beating slowly, its root still)
    p.t2y += 0.12 * Math.sin(t * 2.3 - 0.6); p.t3y += 0.45 * Math.sin(t * 2.3 - 1.3)
  } else if (beat === 'back') lieTo(p, L.back, L.side, ease(k * 1.3), ease(k * 1.3 - 0.3), side)
  else if (beat === 'up') {
    if (k < 0.5) lieTo(p, L.side, L.chest, ease(k / 0.42), ease((k - 0.08) / 0.42), side)
    else lieTo(p, L.chest, L.stand, ease((k - 0.5) / 0.4), ease((k - 0.6) / 0.4), side)
  } else lieTo(p, L.stand, L.stand, 1, 1, side)
}
/** how far over (radians) it is about its length at its roll's beat (`k` through it; `tw` s on its back, `wl` long): over onto its side with a
 * little give as it lands on it, on round once its shoulders have gone, rocked a little on its back */
export function overTurn(beat: RollBeat, k: number, tw: number, wl: number, r: Rubbed) {
  const q = Math.PI / 2
  if (beat === 'down') return 0.06 * ease(k)
  if (beat === 'flop') { const u = clamp01((k - 0.06) / 0.7), w = clamp01((k - 0.76) / 0.24); return 0.06 + (q - 0.06) * u * u * (1.6 - 0.6 * u) + 0.07 * Math.sin(Math.PI * w) * (1 - w) }
  if (beat === 'over') return q + (BACK_OVER - q) * ease((k - 0.12) / 0.88)
  if (beat === 'wriggle') return BACK_OVER + (0.05 + 0.09 * r.k) * Math.sin(tw * 2.1 + 0.4) * clamp01(Math.min(tw / 0.5, (wl - tw) / 0.5))
  if (beat === 'back') return BACK_OVER + (q - BACK_OVER) * ease(k / 0.9)
  if (beat === 'up') return q * (1 - ease(k / 0.5))
  return 0
}
/** its eyes narrowed as it lies there and is rubbed (0 open .. 1 shut): slow blinks, nearly shut under the hand */
export const squint = (beat: RollBeat, t: number, r: Rubbed) =>
  beat !== 'wriggle' ? 0 : Math.max(0.35 + 0.45 * r.k, Math.pow(Math.max(0, Math.sin(t * 1.1)), 12))

// ---- a stretch, up from where it sat

/** how long its stretch before it goes on is (s) */
export const STRETCH_S = 2.4
/** stretching as it gets up (`k` 0..1): its forepaws out, its chest down between them, its rump and its tail up, its toes spread, its head up and
 * back; then forward over its forelegs, one hind leg stretched out behind it */
export function stretchPose(p: Pose, k: number, t: number) {
  const a = ease(k / 0.24) * (1 - ease((k - 0.5) / 0.18)), b = ease((k - 0.56) / 0.16) * (1 - ease((k - 0.84) / 0.16)), tr = 0.012 * Math.sin(t * 24) * a
  p.bx = 0.26 * a; p.sx = 0.23 * a - 0.04 * b
  p.fl1 = -1.87 * a + 0.12 * b + tr; p.fr1 = p.fl1
  p.fl2 = 0.1 * a - 0.05 * b; p.fr2 = p.fl2
  p.bl1 = -0.2 * a + 0.5 * b; p.br1 = -0.2 * a + 0.16 * b
  p.bl2 = 0.12 * a - 0.3 * b; p.br2 = 0.12 * a + 0.05 * b
  p.bl3 = -0.2 * a + 0.45 * b; p.br3 = -0.2 * a
  p.nx = -0.1 * a; p.hx = -0.55 * a - 0.12 * b
  p.t1x = 1.0 * a + 0.35 * b + 0.35; p.t2x = 0.12 * a - 0.1; p.t3x = -0.45 * a - 0.15; p.t3y = 0.2 * Math.sin(t * 5)
  p.toe = a
}
