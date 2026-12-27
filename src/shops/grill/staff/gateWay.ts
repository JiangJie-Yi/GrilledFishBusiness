// What whoever's on a way of theirs through one of the bar's gates does at it (item 2026): roasting/barGate has the two leaves, and a hand on one; here's who's coming up to which, how much of their pace
// they let go of for it as it's shoved open ahead of them, and, from the floor by the one that swings out only (the sink's), where they stand off its swing, and the step up to it and back again along with
// it as they draw it open. The servers' ways (GuestBar3D's gateHold) and the owner's own (staff/Boss, by the keys too; guestbar's fanRound, lanternRound).
import type * as THREE from 'three'
import { DRAW, drawsOpen, easesOff, newDrawing } from '@/game/staff/gateShove'
import { GATE_SWING, toLeaf } from '@/game/staff/gateSwing'
import { BAR_GATES, GATE_PULL, GATE_SHOVE } from '@/shops/grill/bar'

/** how much of their pace they let go of (0..1); whether they're stood where they are on their way; and how far on from there they're stepped just then (the bar's units; less than 0: back) */
export type AtGate = { ease: number; hold: boolean; step: number }
const AT: AtGate = { ease: 0, hold: false, step: 0 }, DRAWN = newDrawing()
/** how near GATE_SWING.stand short of its line counts as there to stand (the bar's units); one found open's kept so from this near it; how long (ms) one's word of being at it holds; how quick they're back
 * on their way off a step of theirs (the bar's units a second) */
const STOOD = 0.04, KEPT = 0.95, SAID = 250, BACK_V = 1.4

/** a frame (`dt` s of the game) of `who` (their figure) `to` short of gate `gi`'s line (the bar's units; less than 0: past it), come at from its `side` (+ the kitchen's). Nothing made: the same one given back */
export function atGate(gi: number, who: THREE.Object3D | null | undefined, to: number, side: number, dt: number): AtGate {
  AT.ease = AT.step = 0; AT.hold = false
  if (!who) return AT
  const now = performance.now(), c = GATE_SHOVE.comes[gi], dr = GATE_SHOVE.draws[gi]
  if (to <= -0.3) { if (c.who === who) { c.who = null; c.at = -1e9 } }
  else if (c.who === who || now - c.at > SAID || to < c.to) { c.who = who; c.to = to; c.side = side; c.at = now }
  if (side >= 0 || BAR_GATES[gi]?.out === undefined) AT.ease = easesOff(toLeaf(to, side), GATE_SHOVE.k[gi])
  // (item 1508: coming in from the floor through a gate that swings out only (the one by the drinks' fridges): they stand off its swing till it's out of their way; item 2026: drawn open toward them by their
  // own hand, a step up to it for that and back again with it; one found open's kept so by them)
  else if (to > 0) {
    const open = GATE_PULL.out[gi] >= GATE_SWING.open, near = !open && to <= GATE_SWING.stand + STOOD, theirs = dr.who === who && now - dr.at < SAID
    if (theirs || (near && GATE_PULL.out[gi] < 0.5 && now - dr.at > SAID)) {
      if (!theirs) { dr.who = who; dr.t = 0; dr.from = to }
      dr.t += dt; dr.at = now
      AT.step = to - (dr.t < DRAW.off ? drawsOpen(dr.t, dr.from, DRAWN).short : Math.max(to, GATE_SWING.stand))
      if (open && dr.t >= DRAW.off) { dr.who = null; dr.at = -1e9 }
    }
    if (GATE_PULL.out[gi] >= 0.5 ? to < KEPT : dr.who === who && dr.t >= DRAW.lets) GATE_PULL.call[gi] = now
    AT.hold = near && to > 0.3
    if (!AT.hold) AT.step = 0
  }
  return AT
}
/** what's left after `dt` (s) of a step of theirs at one, back onto their way as they go on */
export const stepsBack = (was: number, dt: number) => (was === 0 ? 0 : Math.sign(was) * Math.max(0, Math.abs(was) - dt * BACK_V))
