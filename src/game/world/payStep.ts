// (item 1953, the owner's 「我看客人都要身很長的手來結帳，看要不要上台階，如果還太遠就加一個小台階。」) The small wooden step before the till. Those
// paying stood down in the genkan, their heads no higher than the counter's screen, and reached up over it: 1.08 of their own measure from the
// shoulder (0.42 at rest, 0.66 the furthest for their food), a child 1.45. Up on the room's floor before the counter there's 0.23 to stand on, not
// a body's depth, and it's still as high as their chins; so two treads, the lower in the genkan, the upper on over that strip up to the counter's
// foot. Pure.
//
// The way in's own frame and units, as game/world/doorGround's: `x` along the front (the till at its -x end), `z` out to the street, heights over
// the room's floor. The model (blender/paystep.py) is made to these: tests/bdd/pay-step holds the two together.

/** the step: from where to where (its back at the counter's foot, clear of its kick board), each tread's front edge and how high it is, the upper
 * first; what it stands on: the genkan's rug, and at its back the edge of the room's floor (`strip`: from where back, how high) */
export const PAY_STEP = {
  x0: -1.02, z0: -0.793, z1: -0.433,
  treads: [{ x: -0.61, top: 0.2 }, { x: -0.44, top: 0.055 }],
  foot: -0.086, strip: { x: -0.712, y: 0.007 },
} as const
/** the counter over it: its marble's edge on their side, how high its top is (item 2012: what they pull themselves up on and lean over to the tray) */
export const PAY_COUNTER = { x: -0.961, top: 0.69 } as const
/** the middle of it along the counter: the change tray a little to their left (the genkan's corner beyond's for who waits there, and the bench's shoes) */
export const PAY_STEP_Z = (PAY_STEP.z0 + PAY_STEP.z1) / 2
/** where one paying stands up on it: the whole of the flat of their bottom on the upper tread, their face just short of the counter's marble edge
 * (a grown-up's comes 0.21 before their middle) */
export const PAY_AT_X = -0.721
/** a child's face doesn't come as far before them: that much nearer the counter for one drawn `size` of a grown-up (their feet still well on the tread) */
export const payNearer = (size: number) => Math.max(0, 0.21 * (1 - size))
/** which way they're turned as they pay: from square on to the counter round to the tray; and how much further their right shoulder comes round after their hand
 * as it goes out over it, their head staying where it was (radians) */
export const PAY_TURN = 0.35, PAY_TWIST = 0.4
/** how far their hand stays short of the change tray's middle, held at its near edge with what they lay on it out before it, or taken up by its near end: to
 * their right along the counter, and to their side of it */
export const PAY_SHORT = { note: [0.06, 0.085], change: [0.03, 0.055] } as const
/** the furthest their hand goes from their shoulder at the till, in their own measure (scene/people/FolkFigure's ARM_TILL): a child's, just */
export const PAY_ARM_MOST = 0.88
/** the way up it is by its front, square on, and down again the same way: where that starts, on the genkan's floor a body clear of the lower tread */
export const PAY_FOOT_X = -0.2
/** and round its corner for one who's been waiting in the genkan's corner by the till (the takeaways): a body clear of it */
export const PAY_ROUND = { x: -0.23, z: -0.28 } as const
/** how high a point of the step is, over the room's floor: none there, null */
export function payStepTop(x: number, z: number) {
  if (z < PAY_STEP.z0 || z > PAY_STEP.z1 || x < PAY_STEP.x0) return null
  for (const t of PAY_STEP.treads) if (x <= t.x) return t.top
  return null
}

/** how far to either side one up on the step moves over at the most for someone going by (the whole of their bottom kept on its treads); how near its sides one walking by
 * it on the floor does (a body's half width: guests/stepAside's BODY) */
const OVER = 0.06, BESIDE = 0.19
/**
 * How far one whose way has them at (x, z) can step aside that way ((dx, dz), a length of one), for someone going by: up on the step a little to either side, and not on
 * toward the counter nor back off it (one waiting for their bag was put 0.16 on into the counter for the one before them on their way down); on the floor by it, as far
 * as its side (they went up it and down again). No end to it: Infinity
 */
export function payStepRoom(x: number, z: number, dx: number, dz: number) {
  const front = PAY_STEP.treads[1].x
  if (x >= PAY_STEP.x0 && x <= front && z >= PAY_STEP.z0 && z <= PAY_STEP.z1) return Math.abs(dz) < 1e-3 ? 0 : Math.max(0, OVER - (z - PAY_STEP_Z) * Math.sign(dz)) / Math.abs(dz)
  const x0 = PAY_STEP.x0 - BESIDE, x1 = front + BESIDE, z0 = PAY_STEP.z0 - BESIDE, z1 = PAY_STEP.z1 + BESIDE
  // (as near it as that already, their own way: off it as far as they like, no nearer)
  if (x > x0 && x < x1 && z > z0 && z < z1) return (Math.min(front, Math.max(PAY_STEP.x0, x)) - x) * dx + (Math.min(PAY_STEP.z1, Math.max(PAY_STEP.z0, z)) - z) * dz > 0 ? 0 : Infinity
  // (else to where that way first comes that near it, if it does)
  let into = 0, out = Infinity
  if (Math.abs(dx) < 1e-9) { if (x <= x0 || x >= x1) return Infinity }
  else { const a = (x0 - x) / dx, b = (x1 - x) / dx; into = Math.max(into, Math.min(a, b)); out = Math.min(out, Math.max(a, b)) }
  if (Math.abs(dz) < 1e-9) { if (z <= z0 || z >= z1) return Infinity }
  else { const a = (z0 - z) / dz, b = (z1 - z) / dz; into = Math.max(into, Math.min(a, b)); out = Math.min(out, Math.max(a, b)) }
  return into < out ? into : Infinity
}

/** a figure's own frame: how high their right shoulder is off where they stand, how far before their middle and how far off to the side of it
 * (scene/people/FolkFigure's SHOULDER_R) */
const SHOULDER = { up: 0.6, out: 0.08, side: 0.2 } as const
/**
 * How far one stood there (`x`, `z`, `y` high), turned `turn` from square on to the counter toward the street, holds their right hand out from their
 * shoulder to a place (`to`), in their own measure (`size`: how big they're drawn, in these units: a grown-up's 0.8227): 0.42 at rest, 0.66 the
 * furthest they go for their food
 */
export function payReach(at: { x: number; y: number; z: number; turn: number }, to: { x: number; y: number; z: number }, size: number) {
  const c = Math.cos(at.turn), s = Math.sin(at.turn)
  return Math.hypot(at.x - (c * SHOULDER.out + s * SHOULDER.side) * size - to.x, to.y - at.y - SHOULDER.up * size, at.z + (s * SHOULDER.out - c * SHOULDER.side) * size - to.z) / size
}
