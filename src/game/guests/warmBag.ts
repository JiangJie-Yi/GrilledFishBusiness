// The takeaways' warm bag on the round table behind the cashier (item 1952, the owner's 「然後原本的保溫桶改成保溫袋(圖4)，也就是外送用的那種」): its lid with a hand on it and let go, the flap
// down its front, and a server putting a takeaway's paper bag in it: the lid opened with the one hand, the paper bag in the other; up over its side with both and down into its place; the lid
// brought back over and shut, a pat on it. All in the warm bag's own frame: the middle of its foot, its front +z, its lid hinged along the top of its back (blender/warmbag.py; the bar's
// units); turns in radians, 0 shut. Whoever at the counter takes one out of it: bagGive. Kept out of the 3D so it can be tested.
import { beatAt, ease, endOf, startOf, type Beats, type Out3, type V3 } from '@/game/staff/binRound'

const RAD = Math.PI / 180
/** its box: how wide, deep and high it is, its front's low wall, how thick its walls and its floor are; its hinge's height and how far back it is; how long its lid is, and the flap */
export const WARM = { w: 0.4, d: 0.3, h: 0.285, front: 0.165, wall: 0.013, floor: 0.013, hinge: 0.2865, back: -0.15, lid: 0.3045, flap: 0.178 } as const
/** where the paper bags stand in it (x, z), broad side to its front: one at the front, two at the back, the last of them the cashier's side. They're filled from the last */
export const WARM_SLOTS: readonly (readonly [number, number])[] = [[0, 0.07], [-0.09, -0.055], [0.09, -0.055]]
/** where a server stands to put one in it (x, z), square to its left side: clear, with the paper bag held before them, of the pocket on that side and of its lid lying open behind it */
export const WARM_SIDE = [-0.595, -0.22] as const

/** its lid thrown right back; how far over the hand that opens it lets go of it, and how far from shut the one that shuts it does */
export const LID = { back: 228 * RAD, lets: 125 * RAD, drops: 58 * RAD } as const
/** how long a hand takes it (s), and how long it goes on by itself: down behind it, and shut; how long it bounces */
export const LID_S = { open: 0.42, flops: 0.22, shut: 0.4, falls: 0.1, bounce: 0.21 } as const
/** a hand's pull: slow off, then with a swing; it's let go at LEAVES of its even pace */
const swing = (k: number) => k * k * (1.6 - 0.6 * k)
const LEAVES = 1.4
const goesOn = (a: number, b: number, v: number, s: number, u: number) => a + v * u + (b - a - v * s) * (u / s) ** 2
const bounce = (u: number, much: number) => (u < 0.13 ? much * Math.sin((Math.PI * u) / 0.13) : u < LID_S.bounce ? 0.3 * much * Math.sin((Math.PI * (u - 0.13)) / (LID_S.bounce - 0.13)) : 0)
/** how far open its lid is, `t` s after a hand began to lift it: up and over, let go, down on its back */
export function lidOpens(t: number): number {
  if (t <= 0) return 0
  if (t < LID_S.open) return LID.lets * swing(t / LID_S.open)
  const u = t - LID_S.open
  return u < LID_S.flops ? goesOn(LID.lets, LID.back, (LEAVES * LID.lets) / LID_S.open, LID_S.flops, u) : LID.back - bounce(u - LID_S.flops, 9 * RAD)
}
/** and `t` s after one began to bring it back: over the top, let go, shut */
export function lidShuts(t: number): number {
  if (t <= 0) return LID.back
  if (t < LID_S.shut) return LID.back + (LID.drops - LID.back) * swing(t / LID_S.shut)
  const u = t - LID_S.shut
  return u < LID_S.falls ? goesOn(LID.drops, 0, (LEAVES * (LID.drops - LID.back)) / LID_S.shut, LID_S.falls, u) : bounce(u - LID_S.falls, 5 * RAD)
}
/** how its flap hangs from the lid's edge with the lid so far open (0 straight down its front, + folded in under the lid): lifted off its hooks it hangs, and flung over the edge as the lid
 * goes over the top it hangs out behind */
export function flapHangs(lid: number): number {
  const up = Math.min(lid, 80 * RAD) * 0.85
  return up + (-118 * RAD - up) * ease((lid - 95 * RAD) / (95 * RAD))
}

/** where a hand has the lid by its edge at one side (`side` -1 its left, +1 its right), toward the front corner */
const GRIP = { out: 0.25, side: 0.214, up: 0.004 }
export function lidGrip(lid: number, side: number, out: Out3): Out3 {
  const c = Math.cos(lid), s = Math.sin(lid)
  out[0] = side * GRIP.side; out[1] = WARM.hinge + GRIP.out * s + GRIP.up * c; out[2] = WARM.back + GRIP.out * c - GRIP.up * s
  return out
}

export type PutBeat = 'reach' | 'open' | 'over' | 'down' | 'back' | 'shut' | 'pat' | 'off'
/** what of the lid's theirs to do: `opens`, it's shut as they come; `shuts`, they shut it after (left open for the cashier when its customer's stood waiting, or by whoever clicked it) */
export type LidJob = { opens: boolean; shuts: boolean }
const run = (parts: readonly (readonly [PutBeat, number])[]): Beats<PutBeat> => { let t = 0; return parts.map(([n, s]) => [n, t, (t += s)] as const) }
const PUTS = [0, 1, 2, 3].map((i) => run([
  ...(i & 1 ? [['reach', 0.3], ['open', 0.5]] as const : []), ['over', 0.5], ['down', 0.36],
  ...(i & 2 ? [['back', 0.34], ['shut', LID_S.shut], ['pat', 0.56]] as const : [['off', 0.3]] as const),
]))
export const putBeats = (job: LidJob): Beats<PutBeat> => PUTS[(job.opens ? 1 : 0) + (job.shuts ? 2 : 0)]
/** how long they're at it (s) */
export const putLasts = (job: LidJob) => endOf(putBeats(job))

export type BagPut = {
  beat: PutBeat
  /** how far open its lid is */
  lid: number
  /** the paper bag's foot; how far it's turned and sized from as it's carried (0) to as it stands in there (1) */
  at: Out3; set: number
  /** their own right hand and their left; how far they bend to it (radians) */
  right: Out3; left: Out3; lean: number
}
export const newBagPut = (): BagPut => ({ beat: 'over', lid: 0, at: [0, 0, 0], set: 0, right: [0, 0, 0], left: [0, 0, 0], lean: 0 })
/** the paper bag before them as the lid's opened, drawn in to them a little; its foot that high over the table to go over the warm bag's side */
const HELD = { in: 0.012, right: 0.015 }, UP = 0.33
/** a hand at its side, low down, as it goes over; before them when it's done */
const UNDER = { out: 0, right: 0.09, up: 0.045 }, REST = { out: 0.24, side: 0.13, up: 0.03 }
/** a pat on the lid's top, a palm over it */
const PAT: V3 = [-0.1, WARM.hinge + 0.018 + 0.045, 0.01]
const A: Out3 = [0, 0, 0], B: Out3 = [0, 0, 0], C: Out3 = [0, 0, 0]
const mix = (out: Out3, a: V3, b: V3, k: number, hump = 0): Out3 => {
  const e = ease(k)
  out[0] = a[0] + (b[0] - a[0]) * e; out[1] = a[1] + (b[1] - a[1]) * e + hump * Math.sin(Math.PI * e); out[2] = a[2] + (b[2] - a[2]) * e
  return out
}
const set3 = (out: Out3, x: number, y: number, z: number): Out3 => { out[0] = x; out[1] = y; out[2] = z; return out }
/**
 * All of it `t` s into it: from the paper bag `held` before them as they came (its foot), they stood at `me`, into its place `slot` (x, z); `grip` how far over its foot it's held by its
 * handles. Before 'over', it's kept in their left hand; from 'down's end, it's stood in there
 */
export function bagPutAt(t: number, job: LidJob, held: V3, me: V3, slot: readonly [number, number], grip: number, now: BagPut): BagPut {
  const beats = putBeats(job), { name, k } = beatAt(beats, t)
  now.beat = name
  const over = startOf(beats, 'over'), down = startOf(beats, 'down'), done = endOf(beats)
  // (the way they face, and their right)
  let fx = held[0] - me[0], fz = held[2] - me[2]
  const l = Math.hypot(fx, fz) || 1
  fx /= l; fz /= l
  const rx = -fz, rz = fx
  // the lid
  now.lid = name === 'reach' ? 0 : name === 'open' || (job.opens && t < down) ? lidOpens(t - startOf(beats, 'open'))
    : name === 'shut' || name === 'pat' ? lidShuts(t - startOf(beats, 'shut')) : LID.back
  // the paper bag: drawn in, then straight up and over, straight down into its place
  const near = ease(t / (job.opens ? 0.3 : 0.14)), u = (t - over) / (down - over), lift = 1 - (1 - Math.min(1, Math.max(0, u / 0.62))) ** 2, go = ease((u - 0.28) / 0.72)
  const hx = held[0] - fx * HELD.in * near + rx * HELD.right * near, hz = held[2] - fz * HELD.in * near + rz * HELD.right * near
  const d = t < down ? 0 : name === 'down' ? ease(k) : 1
  set3(now.at, hx + (slot[0] - hx) * go, held[1] + (UP - held[1]) * lift + (WARM.floor - UP) * d, hz + (slot[1] - hz) * go)
  now.set = ease((u - 0.15) / 0.8)
  // their left: on its handles till it's stood there; then up out of it, and at the lid's edge by them
  const L = now.left, R = now.right
  set3(A, now.at[0], now.at[1] + grip, now.at[2])
  if (name === 'back') mix(L, A, lidGrip(LID.back, -1, B), k, 0.2)
  else if (name === 'shut') lidGrip(now.lid, -1, L)
  else if (name === 'pat') {
    // (after it as it falls, on to its top, a press, and off)
    lidGrip(LID.drops, -1, B)
    const p = k < 0.3 ? ease(k / 0.3) : 1, press = 0.014 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.27) / 0.25)))
    mix(L, B, PAT, p, 0.02)
    L[1] -= press
    if (k > 0.5) mix(L, set3(C, L[0], L[1], L[2]), home(B, me, fx, fz, -1), (k - 0.5) / 0.5, 0.12)
  } else if (name === 'off') mix(L, A, home(B, me, fx, fz, -1), k, 0.2)
  else set3(L, A[0], A[1], A[2])
  // their right: to the lid's edge, up and over with it; under the paper bag as it goes over; before them
  set3(C, now.at[0] + fx * UNDER.out + rx * UNDER.right, now.at[1] + UNDER.up, now.at[2] + fz * UNDER.out + rz * UNDER.right)
  const o = startOf(beats, 'open')
  if (name === 'reach') mix(R, C, lidGrip(0, -1, B), k, 0.05)
  else if (job.opens && t < o + LID_S.open) lidGrip(now.lid, -1, R)
  else if (job.opens && t < over + 0.24) mix(R, lidGrip(LID.lets, -1, B), C, (t - o - LID_S.open) / (over + 0.24 - o - LID_S.open), -0.03)
  else if (t < down) set3(R, C[0], C[1], C[2])
  else { home(B, me, fx, fz, 1); set3(A, slot[0] + fx * UNDER.out + rx * UNDER.right, UP + UNDER.up, slot[1] + fz * UNDER.out + rz * UNDER.right); mix(R, A, B, (t - down) / 0.5, 0.24) }
  // how far they bend: a little to the lid, back with it as it comes over and as the paper bag's lifted past their chin, right in with it
  const at = (from: number, to: number) => ease((t - from) / (to - from))
  const into = (job.opens ? 0.06 * at(0, 0.28) - 0.06 * at(o + 0.1, o + 0.4) : 0) - 0.08 * at(over - 0.12, over + 0.08) + 0.36 * at(over + 0.14, down + 0.1)
  now.lean = into * (1 - at(down + 0.3, Math.min(done, down + 0.66))) + (job.shuts ? 0.06 * (at(done - 0.42, done - 0.22) - at(done - 0.2, done)) : 0)
  return now
}
/** a hand before them, at rest (`side` 1 their right) */
function home(out: Out3, me: V3, fx: number, fz: number, side: number): Out3 {
  return set3(out, me[0] + fx * REST.out - fz * REST.side * side, REST.up, me[2] + fz * REST.out + fx * REST.side * side)
}
