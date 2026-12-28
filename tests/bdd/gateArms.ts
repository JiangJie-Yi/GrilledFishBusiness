// (item 2026) one of the staff by a swing door of the bar's, for its tests: their two shoulders in the leaf's own frame as roasting/barGate has them, and the frame it gives a hand of theirs on it
import { ARM, HANDS_ON, OFF_IT, SHOVE, goesOpen, handOnLeaf, howOn, letsGo, newHandOn, newShoulder, newShoving, shoves } from '@/game/staff/gateShove'
import { GATE_LEAF, leafAt } from '@/game/staff/gateSwing'
import type { Motion } from '@/game/staff/acting'

/** a figure's own measure in the bar's units (guestbar/fixedSizes' STAFF_SCALE); half as wide as one of them drawn in */
export const UNIT = 0.8227
const TWO = [newShoulder(), newShoulder()]
/** one stood at `a` along the gate's line from its hinge and `c` across it (+ the kitchen's side; the leaf's own plane), turned `yaw` (0: facing the kitchen), the leaf turned `ang` */
export function shouldersAt(a: number, c: number, yaw: number, ang: number) {
  const [x0, z0] = leafAt(ang, 1), co = Math.cos(ang), si = Math.sin(ang)
  for (let i = 0; i < 2; i++) {
    const s = TWO[i], w = (i ? -1 : 1) * ARM.side * UNIT, x = a + w * Math.cos(yaw) - x0, z = c - w * Math.sin(yaw) - z0
    s.u = x * co - z * si; s.v = x * si + z * co; s.y = ARM.up * UNIT; s.unit = UNIT
    s.fu = Math.sin(yaw) * co - Math.cos(yaw) * si; s.fv = Math.sin(yaw) * si + Math.cos(yaw) * co
  }
  return TWO
}
/** a frame of one of them shoving it (`to` short of the leaf, stood at `a`, turned `yaw`, on the kitchen's side of it), as roasting/barGate goes about it */
export function newShove(leaf: number, full: number, m: Motion) {
  const s = newShoving(), h = newHandOn(), g = { ang: 0, vel: 0 }, pin = { k: 0 }
  const hand = (to: number, a: number, yaw: number, how: 'pick' | 'reach' | 'on') => handOnLeaf(h, shouldersAt(a, to, yaw, g.ang), leaf, SHOVE.up, GATE_LEAF.thick / 2 + SHOVE.palm, 0, how)
  return { s, h, g, pin, hand, frame(to: number, a: number, yaw: number, dt: number) {
    if (pin.k > 0 && !s.went && to < SHOVE.hand + HANDS_ON.nearer) hand(to, a, yaw, howOn(pin.k, false))
    shoves(s, m, !s.went ? to + Math.min(HANDS_ON.nearer, h.gone) : to, 'hand', g.ang / full, dt)
    if (s.went) goesOpen(g, full, s.pushed, dt)
    if (s.grip > 0 || pin.k > 0) hand(to, a, yaw, howOn(pin.k, s.went))
    pin.k = Math.max(pin.k - dt * HANDS_ON.quick, Math.min(pin.k + dt * HANDS_ON.quick, s.grip))
    if (pin.k <= 0.001) h.gone = 0
    else if (h.gone > OFF_IT) letsGo(s, m)
  } }
}
