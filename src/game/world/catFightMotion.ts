/**
 * (item 1532, the owner's 「貓咪打架有點生硬」, a shot of the two squaring up on the street out front: one stood stiff as a post, the other low
 * before it backing off with its tail up) How the two fighting cats move from pose to pose (guestbar/catFight), pure. Before, each pose was
 * eased to at a rate (every part set going at its quickest the moment its pose changed, all together, none past its mark), held stock-still
 * but for its tail's tip, both tails lashing in step on the fight's one clock; the two slid along the ground to inch in, to swat and up into
 * the scuffle, backed off sliding with their tails up, and the scuffle's blows were a steady beat. Now:
 * - each part on a spring of its own (springStep, PART_SPRING): its speed carried on from frame to frame, never set going or stopped all at
 *   once; the body first and firm, the head after it a touch past its mark, the tail last and loosest, its tip over and back like a whip;
 *   the fur up past its mark as it bristles, settling;
 * - a held pose alive, each cat to its own beat (its seed): its weight shifting (sway), its head's small quick looks about the other (glance:
 *   held, then a quick turn), its tail lashing in a wave from its root to its tip, in bursts, quicker and wider as it winds up (lash);
 * - through the stare its place kept, a forepaw now and then slowly lifted, held up and put down again (pawLift);
 * - a swat wound up (its weight back, its paw cocked high), struck quick (its front thrown in after it) and followed through (its paw on down
 *   past where it struck): SWAT_KEYS; the other flinching as it lands, not before;
 * - the scuffle opened with a pounce (pounceAt): gathered low, off the ground over the gap (no paw on the ground, so none slides), down up on
 *   its hind legs; its blows each cat's own and uneven (blowAt), quick out and slower back;
 * - after it the winner's head shaken (headShake) before it goes; the one that backs down low, its tail down, its eyes off the other.
 */

/** a spring's state: where it is, how fast it's going (/s) */
export type Spring = { x: number; v: number }
/** a part's spring: its stiffness (/s), its damping (1: never past its mark; less: over it and back) */
export type SpringSet = readonly [number, number]

/** a spring `dt` s on from (`x`, `v`) toward `to` (worked out exactly, so it's steady at any frame's length), into `out` */
export function springStep(out: Spring, x: number, v: number, to: number, w: number, z: number, dt: number): Spring {
  if (!(dt > 0)) { out.x = x; out.v = v; return out }
  const x0 = x - to
  if (z >= 1) {
    const e = Math.exp(-w * dt), c = v + w * x0, d = x0 + c * dt
    out.x = to + d * e
    out.v = (c - w * d) * e
    return out
  }
  const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), cs = Math.cos(wd * dt), sn = Math.sin(wd * dt), b = (v + z * w * x0) / wd
  const d = x0 * cs + b * sn
  out.x = to + e * d
  out.v = e * (-z * w * d + wd * (b * cs - x0 * sn))
  return out
}

/** each part's spring (the cat's pose's keys, strayCat's Pose): the body first and firm; its head quick, a touch past its mark; its neck; its
 * tail's three each a little slower and looser than the one before (its tip lashing over and back); its fur bristling past its mark */
export const PART_SPRING: Readonly<Record<string, SpringSet>> = {
  bx: [13, 1], bz: [11, 0.85], lift: [14, 1], gk: [10, 1],
  hx: [16, 0.65], hy: [18, 0.62], nx: [15, 0.9],
  t1x: [11, 0.6], t1y: [11, 0.55], t2x: [9.5, 0.5], t2y: [9.5, 0.45], t3x: [8, 0.42], t3y: [8, 0.38],
  puff: [8, 0.45],
}
/** its legs' (quick, never past their mark: a paw's put where it's put), a striking forepaw's (quicker still: the blow lands as it's thrown) */
export const LEG_SPRING: SpringSet = [26, 1]
export const STRIKE_SPRING: SpringSet = [70, 0.85]

const smooth = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c) }
/** 0..1 from a cat's seed and a whole number: the same each time */
export function hash01(seed: number, n: number) {
  let h = (Math.floor(seed * 1e6) ^ Math.imul(n | 0, 0x9e3779b1)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** a value along keyframes ([k, value], k rising) at `k`, eased in and out between each two */
export function keyed(k: number, ks: readonly (readonly [number, number])[]) {
  if (k <= ks[0][0]) return ks[0][1]
  for (let i = 1; i < ks.length; i++) {
    if (k <= ks[i][0]) { const a = ks[i - 1], b = ks[i]; return a[1] + (b[1] - a[1]) * smooth((k - a[0]) / (b[0] - a[0])) }
  }
  return ks[ks.length - 1][1]
}

/** its weight shifting from foot to foot, -1..1: two slow swings of its own */
export function sway(seed: number, t: number) {
  const a = 0.9 + 0.35 * hash01(seed, 1), b = 2.1 + 0.6 * hash01(seed, 2)
  return 0.65 * Math.sin(t * a + 6.283 * hash01(seed, 3)) + 0.35 * Math.sin(t * b + 6.283 * hash01(seed, 4))
}
/** its head's small looks about what it's watching (-1..1, its turn `y` and its pitch `x`): held a while (about `every` s, its own a little
 * more or less), then a quick turn to the next (its spring takes it there: as a cat's head goes, in small sharp shifts) */
export function glance(seed: number, t: number, every = 0.9, out = { y: 0, x: 0 }) {
  const per = every * (0.8 + 0.4 * hash01(seed, 5))
  const n = Math.floor(t / per + hash01(seed, 6))
  out.y = hash01(seed, 100 + n) * 2 - 1
  out.x = hash01(seed, 200 + n) * 2 - 1
  return out
}
/** its tail lashing side to side (its three parts' turns, radians, into `out`): a wave from its root to its tip (each part a little after the
 * one before and further out), not one even swing (a second, quicker one of its own over it), wider as it winds up (`k` 0..1), in bursts
 * (a while lashing, a while all but still: more of the time lashing as it winds up), to its own beat; `t` its own clock (the fight runs it
 * quicker as it winds up: never back) */
export function lash(seed: number, t: number, k: number, out: [number, number, number] = [0, 0, 0]) {
  const r = 0.72 + 0.6 * hash01(seed, 7)
  const th = 3.4 * r * t + 6.283 * hash01(seed, 8), th2 = 3.9 * r * (1 + 0.9 * hash01(seed, 10)) * t + 6.283 * hash01(seed, 11)
  const swell = 0.5 + 0.5 * Math.sin(t * (0.6 + 0.5 * hash01(seed, 12)) + 6.283 * hash01(seed, 9))
  const a = ((0.16 + 0.2 * k) / 1.2) * (0.25 + 0.75 * smooth((swell - (0.55 - 0.4 * k)) / 0.3))
  for (let j = 0; j < 3; j++) out[j] = LASH_W[j] * a * (Math.sin(th - 0.7 * j) + 0.35 * Math.sin(th2 - 0.7 * j))
  return out
}
const LASH_W = [0.35, 0.7, 1.6]

/** a forepaw lifted through the stare: slowly up, held up a while, slowly down (s) */
export const PAW_LIFT = { up: 0.45, hold: [0.4, 0.9] as const, down: 0.35 }
/** how far a forepaw's lifted `t` s into the stare (0..1): first a second or so in, then again a while after if there's time (each cat at its
 * own times, done 0.6 s before the stare's end; a short stare, none) */
export function pawLift(seed: number, stare: number, t: number) {
  let at = 1 + 0.6 * hash01(seed, 11)
  for (let i = 0; i < 2; i++) {
    const hold = PAW_LIFT.hold[0] + (PAW_LIFT.hold[1] - PAW_LIFT.hold[0]) * hash01(seed, 13 + i)
    const len = PAW_LIFT.up + hold + PAW_LIFT.down
    if (at + len > stare - 0.6) break
    const u = t - at
    if (u >= 0 && u <= len) return u < PAW_LIFT.up ? smooth(u / PAW_LIFT.up) : u < PAW_LIFT.up + hold ? 1 : 1 - smooth((u - PAW_LIFT.up - hold) / PAW_LIFT.down)
    at += len + 0.5 + 1.2 * hash01(seed, 12 + i)
  }
  return 0
}

/** a swat through its length (k 0..1, game/world/catFight's SWAT_S): its striking forepaw's upper and lower parts (+ back: cocked high and
 * back by 0.32, held, lashed out by 0.46, on down past it, home), its front's pitch (+ down: back onto its hind legs as it winds up, thrown
 * in after the blow, up off the ground again a moment as it turns back side-on), its head's (+ down: drawn back winding up), its neck
 * stretched out with the blow; how far it squares up to the other (0..1 of the way from side-on: as it winds up, side-on again after); the
 * other's flinch (0..1: from the moment the blow lands, 0.42, quick in, slow out) */
export const SWAT_KEYS = {
  paw1: [[0.04, 0], [0.32, -1.95], [0.38, -2.0], [0.46, -1.15], [0.58, -0.45], [0.9, 0]],
  paw2: [[0.04, 0], [0.32, 0.95], [0.38, 1.0], [0.46, -0.05], [0.58, 0.35], [0.9, 0]],
  lean: [[0.04, 0], [0.32, -0.12], [0.38, -0.13], [0.46, 0.1], [0.6, 0.03], [0.74, -0.08], [0.92, 0]],
  head: [[0.04, 0], [0.32, -0.16], [0.38, -0.18], [0.46, 0.08], [0.7, 0], [0.92, 0]],
  reach: [[0.38, 0], [0.46, 0.1], [0.62, 0.03], [0.85, 0]],
  square: [[0.04, 0], [0.3, 1], [0.7, 1], [0.95, 0]],
  flinch: [[0.42, 0], [0.5, 1], [0.62, 0.8], [0.88, 0]],
} as const
/** when a swat's blow lands (of its length) */
export const SWAT_HIT = 0.44

/** the scuffle's pounce: gathered low (s), off the ground over the gap (s), how high at most (the street's units), how much of the gap the one
 * pouncing takes (the other comes up to meet it the rest, with a hop of its own) */
export const POUNCE = { gather: 0.14, leap: 0.22, high: 0.035, share: 0.8, hop: 0.012 }
/** where the pounce is `u` s into the scuffle: how far it's gathered low (0..1), how much of its way it's come (0..1), how high it is (the
 * street's units, the one pouncing: `big`, else the other's hop), how far it's reared up (0..1, up on its hind legs as it comes down) */
export function pounceAt(u: number, big: boolean, out = { gather: 0, fwd: 0, up: 0, rear: 0 }) {
  const g = POUNCE.gather, l = POUNCE.leap
  out.gather = u < g ? smooth(u / g) : 1 - smooth((u - g) / 0.08)
  const k = Math.min(1, Math.max(0, (u - g) / l))
  out.fwd = smooth(k)
  out.up = (big ? POUNCE.high : POUNCE.hop) * 4 * k * (1 - k)
  out.rear = big ? smooth((u - g - 0.3 * l) / (0.9 * l)) : smooth(u / (g + 0.5 * l))
  return out
}
/** how long the pounce is, gathered and off the ground (s) */
export const POUNCE_S = POUNCE.gather + POUNCE.leap

/** the scuffle's blows, each cat's own: how long one is (s, a little more or less), how much of it's the paw going out (the rest coming back),
 * the gaps between (s) */
export const BLOW = { len: 0.2, out: 0.3, gap: [0.05, 0.16] as const }
/** the blow under way `t` s into the cat's blows (after its pounce): which (-1 none: between two), its paw (0 its left, 1 its right: mostly
 * paw about, now and then the same again), how far through it (0..1) */
export function blowAt(seed: number, t: number, out = { i: -1, paw: 0, k: 0 }) {
  let at = 0.05 * hash01(seed, 20), paw = hash01(seed, 21) < 0.5 ? 0 : 1
  for (let i = 0; i < 64; i++) {
    const len = BLOW.len * (0.8 + 0.4 * hash01(seed, 300 + i))
    if (t < at) break
    if (t < at + len) { out.i = i; out.paw = paw; out.k = (t - at) / len; return out }
    at += len + BLOW.gap[0] + (BLOW.gap[1] - BLOW.gap[0]) * hash01(seed, 400 + i)
    if (hash01(seed, 500 + i) < 0.8) paw = 1 - paw
  }
  out.i = -1; out.k = 0
  return out
}
/** a blow's paw out and back (k 0..1 through it: 0..1 how far out): out quick, back slower */
export const blowReach = (k: number) => (k < BLOW.out ? smooth(k / BLOW.out) : 1 - smooth((k - BLOW.out) / (1 - BLOW.out)))

/** a shake of its head (`u` s into it): quick turns side to side, dying away (radians, its turn) */
export const SHAKE_S = 0.55
export const headShake = (u: number) => (u < 0 || u > SHAKE_S ? 0 : 0.6 * Math.sin(u * 2 * Math.PI * 4.5) * (1 - u / SHAKE_S))

/** how long after the other the one there first (waiting low) gets up to square up to it (s): it sees the other rise first */
export const riseAfter = (seed: number) => 0.15 + 0.3 * hash01(seed, 30)

/** (item 1532) turning on the spot, its forepaws (0 its left, 1 its right): each stays where it was set down (`at`: its heading then; the
 * body's turn since is its leg's, `dev`) till it's picked up (never both at once, never the one `held`: striking) and set down again under
 * its shoulder over `s` (up first, across, then down). The one on the inside of the turn is drawn in under it as the body turns: stepped
 * once it's in by `inward`, and never drawn in past `inMax` (its other forepaw's there: past it, it's dragged round); the one on the
 * outside let go out to `outward` before it's stepped, `max` at most (dragged past it). The turn over (slower than `still` rad/s), one left
 * off its shoulder by `settle` stepped back under it */
export const PAW_STEP = { inward: 0.04, inMax: 0.1, outward: 0.2, max: 0.32, s: 0.12, settle: 0.04, still: 0.15 }
/** (item 1532) its heading's spring: as it goes; bolting; turned side-on to the other and back (slow enough for its forepaws' steps to keep
 * up: a 0.7 turn about 1 s, five steps); squaring up to strike (quick: it's square as it strikes); stood (waiting, glaring, backing down) */
export const YAW_SPRING = { go: [7, 1], flee: [14, 1], fight: [6, 0.9], strike: [10, 0.8], stand: [6, 0.9] } as const satisfies Record<string, SpringSet>
/** (item 1532) turning round on the spot to go, how far its heading's led on ahead of it at a time (rad, on YAW_SPRING.stand): about 1 rad/s,
 * round in 3.4 s, slow enough for its forepaws' steps (quicker, its inside forepaw was drawn in under the other) */
export const ROUND_LEAD = 0.3
/** how far a forepaw's drawn in under it (+) or out to its side (-) by the body's turn `d` since it was set down (`j` 0 its left) */
const inward = (j: number, d: number) => (j === 0 ? d : -d)
export type PawSteps = { on: boolean; at: [number, number]; sw: number; swT: number; from: number; yaw: number }
/** each forepaw's turn from under its shoulder (the body's from where it stands), and how far up it is in its step (0..1) */
export type PawStepOut = { dev: [number, number]; lift: [number, number] }
export const newSteps = (): PawSteps => ({ on: false, at: [0, 0], sw: -1, swT: 0, from: 0, yaw: 0 })
export const newPawOut = (): PawStepOut => ({ dev: [0, 0], lift: [0, 0] })
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** a frame of its forepaws' steps as it turns on the spot (its heading `yaw` now); `out` its paws as they were the frame before, and now */
export function stepPaws(s: PawSteps, yaw: number, dt: number, held: number, out: PawStepOut): PawStepOut {
  const S = PAW_STEP
  // (come to a stand: each where it is now)
  if (!s.on) { s.on = true; s.sw = -1; s.yaw = yaw; s.at[0] = yaw - out.dev[0]; s.at[1] = yaw - out.dev[1] }
  const turning = dt > 0 ? Math.abs(wrapA(yaw - s.yaw)) / dt : 0
  s.yaw = yaw
  out.lift[0] = out.lift[1] = 0
  for (let j = 0; j < 2; j++) {
    // (the one striking: under its shoulder, its strike its own)
    if (j === held) { s.at[j] = yaw; out.dev[j] = 0; if (s.sw === j) s.sw = -1; continue }
    if (j === s.sw) continue
    // (dragged round past as far as it goes: in under it no further than inMax, out to its side max)
    const d = wrapA(yaw - s.at[j]), lim = inward(j, d) > 0 ? S.inMax : S.max
    if (d > lim) s.at[j] = yaw - lim
    else if (d < -lim) s.at[j] = yaw + lim
    out.dev[j] = Math.max(-lim, Math.min(lim, d))
  }
  if (s.sw >= 0) {
    const j = s.sw
    s.swT = Math.min(1, s.swT + dt / S.s)
    out.dev[j] = s.from * (1 - smooth((s.swT - 0.1) / 0.8))
    out.lift[j] = Math.sin(Math.PI * s.swT)
    if (s.swT >= 1) { s.sw = -1; s.at[j] = yaw; out.dev[j] = 0; out.lift[j] = 0 }
  }
  if (s.sw < 0) {
    // (the one that most wants stepping: drawn in past `inward`, or out past `outward`; the turn over, the further off its shoulder)
    const calm = turning < S.still
    let j = -1, most = 1
    for (let k = 0; k < 2; k++) {
      if (k === held) continue
      const w = inward(k, out.dev[k]), u = calm ? Math.abs(w) / S.settle : w > 0 ? w / S.inward : -w / S.outward
      if (u > most) { most = u; j = k }
    }
    if (j >= 0) { s.sw = j; s.swT = 0; s.from = out.dev[j] }
  }
  return out
}
/** off the spot (walking, up on its hind legs): its forepaws back under its shoulders over a moment, none up */
export function restPaws(s: PawSteps, dt: number, out: PawStepOut): PawStepOut {
  s.on = false
  const k = Math.exp(-12 * dt)
  out.dev[0] = Math.abs(out.dev[0]) < 1e-4 ? 0 : out.dev[0] * k; out.dev[1] = Math.abs(out.dev[1]) < 1e-4 ? 0 : out.dev[1] * k
  out.lift[0] = out.lift[1] = 0
  return out
}
