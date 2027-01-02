// What whoever's on a way of theirs through one of the bar's gates does at it (item 2026): roasting/barGate has the two leaves, and a hand on one; here's who's coming up to which, how much of their pace
// they let go of for it as it's shoved open ahead of them, and, from the floor by the one that swings out only (the sink's), where they stand off its swing: turned to it, square before its doorway's
// middle, a step up to it and back again along with it as they draw it open. The servers' ways (GuestBar3D's gateHold) and the owner's own (staff/Boss, by the keys too; guestbar's fanRound, lanternRound).
import type * as THREE from 'three'
import { DRAW, drawsOpen, easesOff, newDrawing, readyFor } from '@/game/staff/gateShove'
import { GATE_SWING, toLeaf } from '@/game/staff/gateSwing'
import type { GateLine } from '@/game/staff/gateTurn'
import { BAR_GATES, GATE_PULL, GATE_SHOVE } from '@/shops/grill/bar'

/** how much of their pace they let go of (0..1); whether they're stood there; and where, if they are: so far straight off its line (the bar's units), with so much of however far to one side of its doorway's
 * middle their way had them (1: all of it, 0: square before it) */
export type AtGate = { ease: number; hold: boolean; short: number; aside: number }
/** where their way has one by its line (the bar's units): straight off it on the floor's side, along it from its doorway's middle; and how far round from square to it they're turned (rad) */
export type ByLine = { off: number; along: number; turn: number }
/** how far off their way one's stood by it, or still is after (its line's own frame and measure) */
export type OffWay = { x: number; z: number }
const AT: AtGate = { ease: 0, hold: false, short: 0, aside: 1 }, DRAWN = newDrawing(), BY: ByLine = { off: 0, along: 0, turn: 0 }
/** how near GATE_SWING.stand short of its leaf counts as there to stand (the bar's units); one found open's kept so from this near it; how long (ms) one's word of being at it holds; how quick they're back
 * on their way off a step of theirs (the bar's units a second) */
const STOOD = 0.04, KEPT = 0.95, SAID = 250, BACK_V = 1.4

/** which way one drawing it open faces (a yaw in its line's frame): straight at it from the floor */
export const facesGate = (L: GateLine) => Math.atan2(L.lx, L.lz)
/** one at `p` turned `yaw`, by its line `L`, in the line's frame and measure (`per` of that to one of the bar's units). Nothing made: the same one given back */
export function byLine(p: { x: number; z: number }, yaw: number, L: GateLine, per: number): ByLine {
  const x = p.x - L.x, z = p.z - L.z, t = yaw - facesGate(L)
  BY.off = -(x * L.lx + z * L.lz) / per; BY.along = (x * L.ax + z * L.az) / per; BY.turn = Math.atan2(Math.sin(t), Math.cos(t))
  return BY
}

/** a frame (`dt` s of the game) of `who` (their figure) `to` short of gate `gi`'s line along their way (the bar's units; less than 0: past it), come at from its `side` (+ the kitchen's); `by`, from the floor:
 * where that is by its line. Nothing made: the same one given back */
export function atGate(gi: number, who: THREE.Object3D | null | undefined, to: number, side: number, dt: number, by?: Readonly<ByLine>): AtGate {
  AT.ease = 0; AT.hold = false; AT.short = by?.off ?? to; AT.aside = 1
  if (!who) return AT
  const now = performance.now(), c = GATE_SHOVE.comes[gi], dr = GATE_SHOVE.draws[gi], hung = GATE_SHOVE.hung[gi], stand = GATE_SWING.stand + hung
  if (to <= -0.3) { if (c.who === who) { c.who = null; c.at = -1e9 } }
  else if (c.who === who || now - c.at > SAID || to < c.to) { c.who = who; c.to = to; c.side = side; c.at = now }
  if (side >= 0 || BAR_GATES[gi]?.out === undefined) AT.ease = easesOff(toLeaf(to, side, hung), GATE_SHOVE.k[gi])
  // (item 1508: coming in from the floor through a gate that swings out only (the one by the drinks' fridges): they stand off its swing till it's out of their way; item 2026: drawn open toward them by their
  // own hand, a step up to it for that and back again with it; one found open's kept so by them)
  else if (to > 0) {
    // (item 2046: theirs to draw once they've begun on it, whatever a longer or a shorter frame's step would have them at: a tenth of a second and then half that, they were near enough, then not, back on
    // their way for a frame or two with the drawing going on without them, and then half a metre on at its leaf)
    const open = GATE_PULL.out[gi] >= GATE_SWING.open, theirs = dr.who === who && now - dr.at < SAID, near = !open && (theirs || to <= stand + STOOD)
    if (theirs || (near && GATE_PULL.out[gi] < 0.5 && now - dr.at > SAID)) {
      if (!theirs) { dr.who = who; dr.t = 0; dr.from = AT.short - hung; dr.over = Math.hypot(dr.from - DRAW.near, by?.along ?? 0) }
      // (up to it and turned to it before it's in their hand)
      dr.t += dt * (dr.t < DRAW.on ? readyFor(dr.over, by?.turn ?? 0) : 1); dr.at = now
      if (dr.t < DRAW.off) { AT.short = drawsOpen(dr.t, dr.from, DRAWN).short + hung; AT.aside = Math.max(0, 1 - dr.t / DRAW.up) } else { AT.short = Math.max(AT.short, stand); AT.aside = 0 }
      if (open && dr.t >= DRAW.off) { dr.who = null; dr.at = -1e9 }
    }
    if (GATE_PULL.out[gi] >= 0.5 ? to < KEPT : dr.who === who && dr.t >= DRAW.lets) GATE_PULL.call[gi] = now
    AT.hold = near && to > 0.3
  }
  return AT
}
/** one stood by it as that has them: `p`, where their way has them, moved there (in the frame and measure of its line `L`, `per` of that to one of the bar's units); `o`, how far off their way that is */
export function standsAt(o: OffWay, p: { x: number; z: number }, L: GateLine, per: number, at: Readonly<Pick<AtGate, 'short' | 'aside'>>) {
  const along = ((p.x - L.x) * L.ax + (p.z - L.z) * L.az) * at.aside, off = at.short * per
  const x = L.x + L.ax * along - L.lx * off, z = L.z + L.az * along - L.lz * off
  o.x = x - p.x; o.z = z - p.z; p.x = x; p.z = z
}
/** and on along their way from there: `p`, where that has them, moved however far off it they still are after `dt` more (s) */
export function backOnWay(o: OffWay, p: { x: number; z: number }, per: number, dt: number) {
  const far = Math.hypot(o.x, o.z)
  if (far === 0) return
  const k = Math.max(0, far - dt * BACK_V * per) / far
  o.x *= k; o.z *= k; p.x += o.x; p.z += o.z
}
