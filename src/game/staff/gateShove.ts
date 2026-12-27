/**
 * (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」: every door there is by whoever goes through it) The bar's swing doors by the ones going through them (roasting/barGate has the
 * leaves, game/staff/gateSwing how they swing; GuestBar3D walks the servers up to them): they'd swung open by themselves half a body before anyone came to one, and the one that swings out only stood open
 * by the time one coming in from the floor was up to it. Now a leaf goes once it's touched: a hand on it as they come up to it, easing off for it, and it goes with that hand, and swings on by itself let
 * go of (crewMotions' `pushDoor`: its `grip` and its `door`, as the sliding doors' are: game/world/doorHands); their arms full it's a hip, the owner's belly; and from the floor's side, where it comes
 * toward them, drawn open by its top edge, a step up to it and back again along with it. Pure: the bar's units, the game's seconds.
 */
import { gripAt, gripsOf } from '@/game/world/doorHands'
import type { Motion } from './acting'
import { GATE_SWING } from './gateSwing'

/** what of them's at it first: a hand, a hip (their arms full), the owner's belly */
export type ShovedBy = 'hand' | 'hip' | 'belly'
export const SHOVE = {
  /** how far short of its line their middle is as it's touched: a short arm out before them, a hip, a belly like his */
  hand: 0.42, hip: 0.34, belly: 0.46,
  /** their hand starts out to it from here; from here they ease off, to this share of their pace, till it's this much of the way open */
  out: 0.84, slow: 0.68, pace: 0.5, clear: 0.75,
  /** how quick it swings on let go of (1/s: a thing with some weight to it, shoved) */
  rate: 16,
  /** one that's open further than this as they come up wants no hand on it, further than that not a finger */
  off: 0.5, gone: 0.8,
  /** a body in its line this near it has it out of its way, however it came there */
  within: 0.26,
  /** where on it their hand is: along it from its hinge, no nearer that than this and as near its tip as this, this far to the tip's side of their middle; how high up it (its top's at 0.40); how far out
   * from its face the middle of a hand is */
  from: 0.18, tip: 0.07, beside: 0.12, up: 0.33, palm: 0.045,
} as const
const soft = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** how much of their pace one coming up to it lets go of (0..1), `to` short of its line, it `k` of its way open */
export const easesOff = (to: number, k: number) => (to <= 0.05 ? 0 : (1 - SHOVE.pace) * soft((SHOVE.slow - to) / (SHOVE.slow - SHOVE.hand)) * (1 - soft((k - 0.2) / (SHOVE.clear - 0.2))))
/** which of their hands, and where on it: its place along the leaf from the hinge, one `at` along it (their middle) */
export const shovedAt = (at: number, leaf: number) => Math.min(leaf - SHOVE.tip, Math.max(SHOVE.from, at + SHOVE.beside))

/** one shoving it: how far into their motion (0..1), whether they're at it yet, how far out on it their hand is (0..1), and how much of its way that has it (-1: not in their hand) */
export type Shoving = { t: number; went: boolean; grip: number; pushed: number }
export const newShoving = (): Shoving => ({ t: 0, went: false, grip: 0, pushed: -1 })
const GRIP = { grip: 0, drawn: 0 }
/** a frame of it: `m` their motion, them `to` short of its line, `by` what's at it first, it `k` of its way open already, `dt` (s). Their hand comes out as they come up, to be on it as they're at it; from there
 * it's the motion's own time. One that's open already they walk through */
export function shoves(s: Shoving, m: Motion, to: number, by: ShovedBy, k: number, dt: number): Shoving {
  const g = gripsOf(m)
  if (s.went) s.t = Math.min(1, s.t + dt / m.s)
  else if (to <= SHOVE[by]) { s.went = true; s.t = k > SHOVE.off ? 1 : g.on }
  else s.t = g.on * Math.min(1, Math.max(0, (SHOVE.out - to) / (SHOVE.out - SHOVE[by])))
  gripAt(m, s.t, GRIP)
  s.grip = by === 'hand' ? GRIP.grip * (1 - soft((k - SHOVE.off) / (SHOVE.gone - SHOVE.off))) : 0
  s.pushed = s.went && s.t < g.off ? GRIP.drawn : -1
  return s
}

/** one of the staff by it the frame before: how far off its line (+ the kitchen's side), how far along it; how far they've come at it on end, how long since they last did (s) */
export type Nearing = { s: number; a: number; run: number; still: number }
export const newNearing = (s: number, a: number): Nearing => ({ s, a, run: 0, still: 0 })
/** this far at it on end's coming up to it to go through; more along it than this many times that's going by; stood this long isn't coming (s); further than this in a frame's not walked; it's no matter to
 * anyone further off than this */
export const NEARING = { come: 0.1, slant: 1.7, still: 0.3, hop: 0.4, seen: 1.8 } as const
/** a frame on (`dt` s), `s` off its line and `a` along it now: whether they're coming up to it to go through. Not one going along past it, nor one shifting from foot to foot before it */
export function comesUp(n: Nearing, s: number, a: number, dt: number) {
  const on = (n.s - s) * (n.s < 0 ? -1 : 1), by = Math.abs(a - n.a), hop = NEARING.hop + 4 * dt
  if (Math.abs(on) > hop || by > hop) { n.run = 0; n.still = 0 }
  else if (on > 1e-4 && by < NEARING.slant * on) { n.run += on; n.still = 0 }
  else if (on < -1e-4 || (n.still += dt) > NEARING.still) n.run = 0
  n.s = s; n.a = a
  return n.run > NEARING.come
}

/** a leaf shoved toward `to` (rad) for `dt` (s) at `rate` (1/s): off from however it's moving, up to it and no further */
export function shoved(g: { ang: number; vel: number }, to: number, dt: number, rate: number = SHOVE.rate) {
  const x = g.ang - to, b = g.vel + rate * x, e = Math.exp(-rate * dt)
  g.ang = to + (x + b * dt) * e
  g.vel = (g.vel - rate * b * dt) * e
}
/** a frame of a leaf that's being opened toward `full` (rad): where the hand on it has it (`pushed` of its way; one further open than that stays there), or, let go of, on by itself */
export function goesOpen(g: { ang: number; vel: number }, full: number, pushed: number, dt: number, rate: number = SHOVE.rate) {
  const way = full < 0 ? -1 : 1
  if (pushed < 0 || g.ang * way < -0.02) { shoved(g, full, dt, rate); return }
  const was = g.ang
  g.ang = way * Math.max(was * way, Math.abs(full) * pushed)
  g.vel = dt > 0 ? (g.ang - was) / dt : 0
}

/** one drawing it open toward them from the floor's side (s): up to it by `up`, hold of it from `on` to `lets`; how near its line they step for it, how far they're back by the time they let go; how much
 * of its way it's come by then */
export const DRAW = { up: 0.24, on: 0.28, lets: 0.66, off: 0.84, near: 0.36, back: 0.7, drawn: 0.56 } as const
/** where they are (`short` of its line), how far out to it their hand is (`hand`), and how much of its way it's drawn (`drawn`: -1, not in their hand) */
export type Drawing = { short: number; hand: number; drawn: number }
export const newDrawing = (): Drawing => ({ short: 0, hand: 0, drawn: -1 })
/** `t` into it, from where they stood (`from` short of its line), into `out` */
export function drawsOpen(t: number, from: number, out: Drawing) {
  const k = Math.min(1, Math.max(0, (t - DRAW.on) / (DRAW.lets - DRAW.on))), near = Math.min(from, DRAW.near)
  // (back as it comes: clear of its way round all along; and on back to where one stands off it)
  out.short = t < DRAW.on ? from + (near - from) * soft(t / DRAW.up) : t < DRAW.lets ? near + (DRAW.back - near) * soft(k) : DRAW.back + (GATE_SWING.stand - DRAW.back) * soft((t - DRAW.lets) / (DRAW.off - DRAW.lets))
  out.hand = soft((t - 0.06) / (DRAW.up - 0.06)) * (1 - soft((t - DRAW.lets) / (DRAW.off - DRAW.lets)))
  // (slow off, and quicker)
  out.drawn = t < DRAW.on || t >= DRAW.lets ? -1 : DRAW.drawn * Math.pow(k, 1.5)
  return out
}
/** going in by it stood open: a hand on its edge as they pass (0..1), so it doesn't come back at them */
export const keepsOn = (to: number, k: number) => (k < 0.5 ? 0 : soft((0.86 - to) / 0.14) * soft((to - 0.3) / 0.16))
