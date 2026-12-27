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
  /** how far their middle is from the leaf (gateSwing's `toLeaf`) as it's touched: a short arm out before them and a little bent, to go out after it as it goes; what's in both their arms; a belly like his */
  hand: 0.32, hip: 0.38, belly: 0.33,
  /** and never nearer them than this while it's in their hand (what's in their arms, a belly, stays up against it): it goes on before them as they walk, their middle about this far along it, opening so far (rad) */
  lead: 0.26, mid: 0.4, full: 1.4,
  /** their hand starts out to it from here; from here they ease off, to this share of their pace, till it's this much of the way open */
  out: 0.62, slow: 0.58, pace: 0.45, clear: 0.75,
  /** how quick it swings on let go of (1/s: a thing with some weight to it, shoved) */
  rate: 18,
  /** one that's open further than this as they come up wants no hand on it, further than that not a finger */
  off: 0.5, gone: 0.8,
  /** a body in its line this near it has it out of its way, however it came there */
  within: 0.26,
  /** where on it their hand is: along it from its hinge, no nearer that than this and as near its tip as this, this far to the tip's side of their middle; how high up it (its top's at 0.40); how far out
   * from its face the middle of a hand is */
  from: 0.18, tip: 0.07, beside: 0.12, up: 0.35, palm: 0.045,
} as const
const soft = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how much of its way it's gone before one `to` short of it, `lead` of them ahead of their middle */
const walkedOn = (to: number, lead: number) => Math.asin(Math.min(0.99, Math.max(0, lead - to) / SHOVE.mid)) / SHOVE.full

/** how much of their pace one coming up to it lets go of (0..1), `to` short of the leaf, it `k` of its way open */
export const easesOff = (to: number, k: number) => (to <= 0.05 ? 0 : (1 - SHOVE.pace) * soft((SHOVE.slow - to) / (SHOVE.slow - SHOVE.hand)) * (1 - soft((k - 0.2) / (SHOVE.clear - 0.2))))
/** which of their hands, and where on it: its place along the leaf from the hinge, one `at` along it (their middle) */
export const shovedAt = (at: number, leaf: number) => Math.min(leaf - SHOVE.tip, Math.max(SHOVE.from, at + SHOVE.beside))

/** (item 2012's measure of a short arm, a figure's own) its shoulder, so far out to the side of them and up; the wrist this much over the middle of the hand; as long as it goes, a third further straight on */
export const ARM = { side: 0.21, up: 0.475, wrist: 0.062, most: 0.312, ahead: 0.75 } as const
/** one of their shoulders by a leaf, in the leaf's own frame: how far along it from its hinge (`u`), how high, how far across it (`v`); which way they face there (level, one long); how many of its units one
 * of theirs is */
export type Shoulder = { u: number; y: number; v: number; fu: number; fv: number; unit: number }
export const newShoulder = (): Shoulder => ({ u: 0, y: 0, v: 0, fu: 0, fv: 1, unit: 1 })
/** how long an arm has that one's hand at `u`, `y`, `v` */
export function armFor(s: Readonly<Shoulder>, u: number, y: number, v: number) {
  const du = (u - s.u) / s.unit, dv = (v - s.v) / s.unit, on = du * s.fu + dv * s.fv
  return Math.hypot(du * s.fv - dv * s.fu, (y - s.y) / s.unit + ARM.wrist, on > 0 ? ARM.ahead * on : on)
}
/** a hand on a leaf: which (1: the one at their +x), how far along it from its hinge; how long an arm that takes, and how far short of it a short one leaves it; and where it is then (`u`, `y`, `v`) */
export type HandOn = { side: 1 | -1; along: number; arm: number; gone: number; u: number; y: number; v: number }
export const newHandOn = (): HandOn => ({ side: 1, along: 0, arm: 0, gone: 0, u: 0, y: 0, v: 0 })
/** (the other hand's only taken for it if it's this much the nearer) */
const OTHER = 0.04
/**
 * Their hand on it, `y` up it and `v` across (`nudge` further along it), as they're stood and turned this frame (`sh`: their shoulders, the one at their +x first): it's the nearer one's, right before its
 * shoulder ('pick'), that one's as they come up to it still ('reach'); on it ('on') it stays where it is on it as long as an arm goes there, then slides along it toward them. Never further off than a
 * short arm: someone held up as they'd touched it, or come at it on the slant and still turning, had an arm twice as long out to it for a frame or three.
 */
export function handOnLeaf(h: HandOn, sh: readonly Readonly<Shoulder>[], leaf: number, y: number, v: number, nudge: number, how: 'pick' | 'reach' | 'on'): HandOn {
  const before = (s: Readonly<Shoulder>) => Math.min(leaf - SHOVE.tip, Math.max(SHOVE.from, s.u))
  if (how === 'pick') {
    const own = armFor(sh[h.side > 0 ? 0 : 1], before(sh[h.side > 0 ? 0 : 1]) + nudge, y, v), other = armFor(sh[h.side > 0 ? 1 : 0], before(sh[h.side > 0 ? 1 : 0]) + nudge, y, v)
    if (other < own - OTHER) h.side = h.side > 0 ? -1 : 1
  }
  const s = sh[h.side > 0 ? 0 : 1], near = before(s)
  if (how !== 'on') h.along = near
  else if (armFor(s, h.along + nudge, y, v) > ARM.most) {
    let far = h.along, by = near
    if (armFor(s, near + nudge, y, v) < ARM.most) for (let i = 0; i < 12; i++) { const m = (far + by) / 2; if (armFor(s, m + nudge, y, v) > ARM.most) far = m; else by = m }
    h.along = by
  }
  h.arm = armFor(s, h.along + nudge, y, v)
  const k = h.arm > ARM.most ? ARM.most / h.arm : 1, low = s.y - ARM.wrist * s.unit
  h.u = s.u + (h.along + nudge - s.u) * k; h.y = low + (y - low) * k; h.v = s.v + (v - s.v) * k
  h.gone = Math.hypot(h.along + nudge - h.u, y - h.y, v - h.v)
  return h
}
/** (a hand further short of it than this is off it) */
export const OFF_IT = 0.02
/** how quick a hand's out to it, or off it, at the most (its way a second); up to it with it not on it yet, they come this much nearer for it at the most (the bar's units); till it's so far out it's whichever
 * hand's the nearer, and, drawing it, so far the spot right before that shoulder */
export const HANDS_ON = { quick: 8, nearer: 0.06, picks: 0.15, reaches: 0.5 } as const
/** how that's picked, their hand `k` of its way out (0..1), whether it's `on` it (handOnLeaf's); `known`: which hand it is known already */
export const howOn = (k: number, on: boolean, known = false) => (k < HANDS_ON.picks && !known ? 'pick' : on ? 'on' : 'reach')
/** let go of for good, as the motion lets go of it: it swings on by itself */
export function letsGo(s: Shoving, m: Motion) { if (s.went) s.t = Math.max(s.t, gripsOf(m).off) }
/** how much of a hand's kept on one they go in by, by how long an arm that is: none once it's further than one goes */
export const keepsBy = (arm: number) => 1 - soft((arm - ARM.most + 0.04) / 0.05)

/** one shoving it: how far into their motion (0..1), whether they're at it yet, how far out on it their hand is (0..1), and how much of its way that has it (-1: not in their hand); how far off it they were
 * the frame before */
export type Shoving = { t: number; went: boolean; grip: number; pushed: number; was: number }
export const newShoving = (): Shoving => ({ t: 0, went: false, grip: 0, pushed: -1, was: Infinity })
const GRIP = { grip: 0, drawn: 0 }
/** a frame of it: `m` their motion, them `to` short of the leaf, `by` what's at it first, it `k` of its way open already, `dt` (s). Their hand comes out as they come up, to be on it as they're at it; from there
 * it's the motion's own time (a long frame's: from when in it they were). One that's open already they walk through */
export function shoves(s: Shoving, m: Motion, to: number, by: ShovedBy, k: number, dt: number): Shoving {
  const g = gripsOf(m)
  if (s.went) s.t = Math.min(1, s.t + dt / m.s)
  else if (to <= SHOVE[by]) { s.went = true; s.t = k > SHOVE.off ? 1 : Math.min(g.off, g.on + (s.was < SHOVE.out + 1 ? (SHOVE[by] - to) / Math.max(1e-6, s.was - to) : 0) * dt / m.s) }
  else s.t = g.on * Math.min(1, Math.max(0, (SHOVE.out - to) / (SHOVE.out - SHOVE[by])))
  s.was = to
  gripAt(m, s.t, GRIP)
  s.grip = by === 'hand' ? GRIP.grip * (1 - soft((k - SHOVE.off) / (SHOVE.gone - SHOVE.off))) : 0
  s.pushed = s.went && s.t < g.off ? Math.max(GRIP.drawn, walkedOn(to, by === 'hand' ? SHOVE.lead : SHOVE[by])) : -1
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

/** one drawing it open toward them from the floor's side (s): up to it by `up`, hold of it from `on` to `lets`; how near where the leaf hangs they step for it, how far they're back from there by the time
 * they let go; how much of its way it's come by then */
export const DRAW = { up: 0.24, on: 0.28, lets: 0.62, off: 0.81, near: 0.28, back: 0.66, drawn: 0.53 } as const
/** (up to it from where they stand no quicker than so (the bar's units a second); and turned to it first: this near square to it (rad), and hardly reaching for it at all turned that much further off) */
const UP_V = 2.2, SQUARE = 0.35, SIDEWAYS = 0.6
/** how quick they are to have hold of it, by how far they've to go to where it's drawn from (`over`, the bar's units) and how far off square to it they're turned still (rad): 1, in DRAW.on */
export const readyFor = (over: number, turn: number) => Math.min(1, (DRAW.up * UP_V) / Math.max(1e-6, over)) * (1 - 0.9 * soft((Math.abs(turn) - SQUARE) / SIDEWAYS))
/** where they are (`short` of where it hangs), how far out to it their hand is (`hand`), and how much of its way it's drawn (`drawn`: -1, not in their hand) */
export type Drawing = { short: number; hand: number; drawn: number }
export const newDrawing = (): Drawing => ({ short: 0, hand: 0, drawn: -1 })
/** `t` into it, from where they stood (`from` short of where it hangs), into `out` */
export function drawsOpen(t: number, from: number, out: Drawing) {
  const k = Math.min(1, Math.max(0, (t - DRAW.on) / (DRAW.lets - DRAW.on))), near = Math.min(from, DRAW.near)
  // (back as it comes: clear of its way round all along; and on back to where one stands off it)
  out.short = t < DRAW.on ? from + (near - from) * soft(t / DRAW.up) : t < DRAW.lets ? near + (DRAW.back - near) * soft(k) * (0.55 + 0.45 * k) : DRAW.back + (GATE_SWING.stand - DRAW.back) * soft((t - DRAW.lets) / (DRAW.off - DRAW.lets))
  out.hand = soft((t - 0.06) / (DRAW.up - 0.06)) * (1 - soft((t - DRAW.lets) / (DRAW.off - DRAW.lets)))
  // (slow off, and quicker)
  out.drawn = t < DRAW.on || t >= DRAW.lets ? -1 : DRAW.drawn * Math.pow(k, 1.25)
  return out
}
/** going in by it stood open: a hand on its edge as they pass (0..1), so it doesn't come back at them (`to` from where it hangs) */
export const keepsOn = (to: number, k: number) => (k < 0.5 ? 0 : soft((0.79 - to) / 0.14) * soft((to - 0.23) / 0.16))
