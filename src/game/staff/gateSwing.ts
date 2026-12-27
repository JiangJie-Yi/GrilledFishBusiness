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
  /** a gate that swings out only, come at from the floor along a way through it (the bar's units, along that way, short of where its leaf hangs):
   * stood at this far while it opens (past its leaf's reach from its middle and half a body; item 2026: drawn open by their own hand from there,
   * game/staff/gateShove's DRAW), till it's this much of the way open */
  stand: 0.76, open: 0.95,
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
 * (item 1609) A swing door's leaf (roasting/barGate), the bar's units, and the double-acting hinge it hangs on. It was 0.075 thick and turned
 * about the middle of its edge, flush with the bar's end post: swung square, half its thickness went into the post and the base behind it (8.5
 * to 9.6 cm, the world's, tests/e2e/_leaf1493.mjs outside git); its top (0.44) was over the bar top's underside (0.41), which runs on 0.05 past
 * the post, so it was 6 cm into it shut or open; and its foot (0.05) swept 6 cm through the kitchen's raised floor (0.08) swung in. Hung as in a
 * real shop now (自由丁番): it turns about a barrel on the face it swings toward, at its edge by the post, so no part of it comes behind the post's
 * face either way; `thick` (thinner: swung square it stands that much, and its hinges' leaves, off the post's face into the doorway: 0.075
 * thick it'd have stood 3.7 cm further into it than the old leaf's tip at 1.5, its hinges' leaves 2 mm off the owner's belly drawn in going by
 * it), its `foot` over the kitchen's raised floor and its `top` under the bar top's underside. Its edge `edge` from the hinge's line (it was at
 * 0.005, 1 mm behind the post's face `post`, shut), the barrels' line `axis` along it, off its faces by its hinges' leaves and their screws'
 * heads (`plate`)
 */
export const GATE_LEAF = { thick: 0.03, foot: 0.095, top: 0.40, edge: 0.007, post: 0.006, axis: 0.007, plate: 0.006 } as const
/** (item 2026) how far to the floor's side of its gate's line (the middle of the counter's base: bar's gateOf) a leaf's hung as it's made; and how far from the leaf one is, `to` short of that line, come at
 * from `side` of it (+ the kitchen's), it hung `hung` to the floor's side of it as it's been put since (edit.ts: both have been moved in toward the kitchen past that line; bar's GATE_SHOVE has it): a hand
 * reaches for the leaf, not for the line */
export const LEAF_OUT = 0.07
export const toLeaf = (to: number, side: number, hung: number) => to + (side > 0 ? hung : -hung)

/**
 * The line a leaf turns about at `ang` (rad, its own turn: three.js's about y; `end` its counter's end, a leaf turned `end`'s way swings toward
 * the floor): the barrel on the face it swings toward, [along the counter from the hinge's line, across it (+ the kitchen's side)]
 */
export function leafAxis(ang: number, end: number, thick: number = GATE_LEAF.thick): [number, number] {
  const off = thick / 2 + GATE_LEAF.plate
  return [end * GATE_LEAF.axis, ang * end > 0 ? -off : off]
}

/** where a leaf's own frame stands, turned `ang` about that line (`leafAxis`): its offset from the hinge's line [along, across], that line staying put */
export function leafAt(ang: number, end: number, thick: number = GATE_LEAF.thick): [number, number] {
  const [x, z] = leafAxis(ang, end, thick)
  const c = Math.cos(ang), s = Math.sin(ang)
  return [x - (x * c + z * s), z - (z * c - x * s)]
}

/** a point of a leaf (`u` along it from the hinge's line toward its tip, `v` across it, + the kitchen's side), turned `ang`: where it is, [along, across] */
export function leafPoint(u: number, v: number, ang: number, end: number, thick: number = GATE_LEAF.thick): [number, number] {
  const [x0, z0] = leafAt(ang, end, thick), x = end * u, c = Math.cos(ang), s = Math.sin(ang)
  return [x0 + x * c + v * s, z0 - x * s + v * c]
}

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

/** (item 1609) a leaf no further round either way than `most` (rad): let go still swinging out, it stops there (its hinge goes no further) */
export function capSwing(s: { ang: number; vel: number }, most: number) {
  if (Math.abs(s.ang) <= most) return
  s.ang = Math.sign(s.ang) * most
  if (s.vel * s.ang > 0) s.vel = 0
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
