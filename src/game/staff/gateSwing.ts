/**
 * (item 1508) The bar's swing doors as someone comes through them, and the owner squeezing through the narrow way inside the one by the drinks'
 * fridges. Pure: roasting/barGate swings the leaves, GuestBar3D walks the staff up to them, guestbar/ownerWalker draws him.
 *
 * The gate by the fridges (bar's BAR_GATES[1]) has the plate rack's end 9 cm inside its leaf's line and the root sacks across from it: swung in
 * toward the kitchen as someone came in from the floor (it swung away from whoever came up to it), its leaf went through the rack's end and lay
 * along the sacks, the way in no wider than the owner, the leaf 6.5 cm into him (tests/e2e/_sidegate1508.mjs outside git, 12-12). And let go
 * as soon as he was half a metre past its middle, it sprang back shut through where he still was: 5.2 cm into his back on his way out to the
 * fridges. As in a real shop: a stop on its kitchen's side (it swings out to the floor only, bar's Gate `out`), held open by whoever's still
 * in its way back, and one coming in from the floor stands off its swing as it's pulled open toward them.
 */

export const GATE_SWING = {
  /** half a body (the bar's units): this far past a leaf's reach from its hinge, or across its line on the other side, one's still in its way
   * as it swings back shut */
  body: 0.25,
  /** a gate that swings out only, come at from the floor along a way through it (the bar's units, along that way, short of its line): called
   * for (pulled open toward them) from this far, and stood at this far while it opens (past its leaf's reach from its middle and half a body),
   * till it's this much of the way open */
  call: 1.3, stand: 0.8, open: 0.95,
  /** how much of its speed a leaf keeps bouncing off the stop on its kitchen's side */
  bounce: 0.3,
} as const

/**
 * Whether a place is in the way of a leaf swinging back shut: `u` along its line from its hinge toward its tip as it hangs shut, `v` across it
 * toward the side it's open to (the bar's units); `open` how far round it is (rad, either way), `leaf` how long it is. On that side of its line
 * (or no more than half a body over it on the other), not behind its hinge, and within its length and half a body of the hinge
 */
export function inLeafWay(u: number, v: number, open: number, leaf: number, body: number = GATE_SWING.body) {
  if (Math.abs(open) < 0.05) return false
  return v > -body && u > -body && u * u + v * v < (leaf + body) * (leaf + body)
}

/**
 * Where a leaf's to go (rad, its own turn): `side` which side of its line the one it opens for is on (+1 the kitchen's), `end` its counter's
 * end (+1 or -1: a leaf turned `end`'s way swings toward the floor), `open` how far it opens, `out` set: it swings out toward the floor only,
 * this far, whoever it's for
 */
export const leafTo = (side: number, end: number, open: number, out?: number) => (out !== undefined ? end * out : side > 0 ? end * open : -end * open)

/**
 * A let-go leaf sprung back shut over `dt` (s; in `n` steps): `k`, `c` its hinge's spring (a stiffness and damping); `stop` the side it's kept
 * to (the sign of its angle there; 0: it swings past shut both ways, back and forth). Bounced off its stop it keeps GATE_SWING.bounce of its
 * speed. True if it came to shut this time (its tap)
 */
export function springShut(s: { ang: number; vel: number }, dt: number, k: number, c: number, stop = 0, n = 4) {
  let tap = false
  for (let i = 0; i < n; i++) {
    const h = dt / n, before = s.ang
    s.vel += (-k * s.ang - c * s.vel) * h
    s.ang += s.vel * h
    if (stop && s.ang * stop < 0) { s.ang = 0; s.vel = -s.vel * GATE_SWING.bounce; tap = true }
    else if (before !== 0 && Math.sign(before) !== Math.sign(s.ang)) tap = true
  }
  return tap
}

/**
 * (item 1508) The narrow way in through the gate by the fridges, as the owner goes through it: from out on the floor's side alongside its leaf
 * swung open (`from`, the bar's units from the doorway's middle, the kitchen's side over 0), through the doorway and between the plate rack and
 * the root sacks and their crate, to past the crate's end (`to`); eased in and out over `ease`; no further than `half` off its middle line
 */
export const SQUEEZE = { from: -0.45, to: 1, ease: 0.15, half: 0.3 } as const
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how far he's drawn in for it (0 to 1) at `s` along the way in and `t` across it */
export function squeezeAt(s: number, t: number) {
  if (Math.abs(t) > SQUEEZE.half) return 0
  return smooth((s - SQUEEZE.from) / SQUEEZE.ease) * smooth((SQUEEZE.to - s) / SQUEEZE.ease)
}
