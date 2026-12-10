// (item 1452) The owner's hands through the bar's two gates and past what stands by them. Hanging at his sides they reach 0.66 from his middle
// (0.7 as he rocks), the doorways are 0.86 and 1.12 wide and their leaves swung open take a quarter of that: each time he went out of the kitchen
// or in, his hands went through the leaf, its post and the bar's end, the till counter's, the dish cupboard and the vegetable sacks by them. The
// customers and the crew draw theirs in by the shop's map of the floor (items 676, 687, 689); the kitchen's raised floor is all taken on that
// map, so his go by the gates' own lines, and by what's beside them. Pure, and nothing made as he walks (staff/ownerHands has it in the scene).
//
// Places on the floor are the world's; a hand's is his figure's own measure: x to his right hand's side, y up, z before him.

/** one of the bar's doorways, as he walks through it */
export type GateLane = {
  /** its middle; the way out to the room through it, and across it away from its leaf's hinge (each a unit long) */
  x: number; z: number; outX: number; outZ: number; offX: number; offZ: number
  /** where along it its leaf hangs (out from its middle: less than 0, on the kitchen's side of it), how far it reaches from there, swung open */
  leaf: number; reach: number
  /** across it, the middle of what the open leaf leaves clear */
  gap: number
  /** whether something stands as near its line as his hand hangs, every BESIDE.step from its middle back into the kitchen: on the hinge's side of
   * it, on the other side (feelBeside) */
  beside: readonly [Uint8Array, Uint8Array]
}
/** how far back into the kitchen a doorway's sides are felt for things, how often, and how far out from its line his hands hang */
export const BESIDE = { back: 5.4, step: 0.06, reach: 0.68 } as const
/** the bar's swing doors (roasting/barGate's GATE_OPEN, and half of its leaf's thickness): how far round they open, how thick they are there */
const LEAF = { open: 1.4, half: 0.079 } as const

/** a doorway from its middle, its way out and its way across (GateLane's), where its leaf hangs and how long it is; nothing beside it yet */
export function gateLane(x: number, z: number, outX: number, outZ: number, offX: number, offZ: number, leaf: number, long: number): GateLane {
  const n = Math.ceil(BESIDE.back / BESIDE.step) + 1
  return { x, z, outX, outZ, offX, offZ, leaf, reach: long, gap: (long * Math.cos(LEAF.open) + LEAF.half) / 2, beside: [new Uint8Array(n), new Uint8Array(n)] }
}
/** what's beside a doorway's line felt for again: `taken` says whether there's something at a place (the world's), and is asked `less` nearer the
 * line than his hands hang (the room it keeps round each thing itself) */
export function feelBeside(lane: GateLane, taken: (x: number, z: number) => boolean, less = 0) {
  for (let side = 0; side < 2; side++) {
    const off = (side ? 1 : -1) * (BESIDE.reach - less), by = lane.beside[side]
    for (let i = 0; i < by.length; i++) {
      const t = -i * BESIDE.step
      by[i] = taken(lane.x + lane.outX * t + lane.offX * off, lane.z + lane.outZ * t + lane.offZ * off) ? 1 : 0
    }
  }
}

/** his hands going in and out: one of these for each figure of his */
export type GateHands = {
  /** how far in each is, 0 as it hangs to 1 before his belly, even in time (eased where it's drawn: gateHandAt) */
  r: number; l: number
  /** how long each is kept in yet */
  keepR: number; keepL: number
  /** how far round his belly the two are from straight before him (rad), off the leaf or whatever he's turned toward: under 0 to his left */
  over: number
  /** where he was, and how fast he was going */
  x: number; z: number; vx: number; vz: number
}
export const gateHands = (): GateHands => ({ r: 0, l: 0, keepR: 0, keepL: 0, over: 0, x: NaN, z: NaN, vx: 0, vz: 0 })

/**
 * When: wanted in from so long before he'd be there (`look`, seconds: they take their time coming in) and so far (`ahead`: they swing ahead of him,
 * and go on further forward round his belly), kept in `keep` seconds after (the crew's, item 687: less, and a hand flickered in and out along an
 * edge), in over `inS` and down again over `outS`; over `lateS`, already there as it's wanted (round the warmer's corner onto the line). Only on a
 * doorway's line, no further off it than `lane`, and going along it, his side to its side by `along` at least (1 straight along it): turned to
 * face what's beside it, before him is where that stands (item 689's: drawn in there, the crew's went into the cupboard they faced). `door`: so
 * far past the leaf's reach is still the doorway
 */
const WHEN = { look: 0.44, ahead: 0.34, keep: 0.3, inS: 0.4, lateS: 0.25, outS: 0.42, lane: 0.35, along: 0.35, door: 0.1 } as const
/**
 * Which way round his belly, as he holds them there: in the doorway, to the middle of what its open leaf leaves clear (`before`: how far before his
 * middle they are, the world's), from wherever he's walking across it; coming onto its line at a slant, turned toward something beside it, the way
 * he's going to turn (so far round, turned square to it: they were against the dish cupboard's drawers, straight before him there). No further
 * than `most`, and no quicker than a share of the way a second, `rate`
 */
const OVER = { before: 0.53, turned: 0.55, most: 0.5, rate: 9 } as const
/** further than this in a frame he's been put there, not walked; slower than this (a second) he's stood */
const LEAP = 0.6, STOOD = 0.15
const RIGHT = 1, LEFT = 2, DOOR = 4

/**
 * What's about a place on a lane: something beside it on his right or his left (his right hand's side to the lane's far side from the hinge, `side`
 * over 0, or to the hinge's), and whether it's in the doorway itself, as far either way as its leaf swings
 */
function about(lane: GateLane, x: number, z: number, side: number) {
  const dx = x - lane.x, dz = z - lane.z
  if (Math.abs(dx * lane.offX + dz * lane.offZ) > WHEN.lane) return 0
  const out = dx * lane.outX + dz * lane.outZ, i = Math.round(-out / BESIDE.step), door = Math.abs(out - lane.leaf) < lane.reach + WHEN.door ? DOOR : 0
  if (i < 0 || i >= lane.beside[0].length) return door
  return door | (lane.beside[side > 0 ? 1 : 0][i] ? RIGHT : 0) | (lane.beside[side > 0 ? 0 : 1][i] ? LEFT : 0)
}

const towards = (v: number, keep: number, late: number, dt: number) => Math.min(1, Math.max(0, v + (keep > 0 ? dt / (late ? WHEN.lateS : WHEN.inS) : -dt / WHEN.outS)))
/**
 * A frame of it: he's at (x, z), his right hand's side toward (rx, rz) (a unit long), his hands `free` or with something in them (then neither's
 * wanted in: they're where that has them)
 */
export function stepGateHands(h: GateHands, lanes: readonly GateLane[], x: number, z: number, rx: number, rz: number, free: boolean, dt: number) {
  if (dt <= 0) return
  const dx = x - h.x, dz = z - h.z, walked = dx * dx + dz * dz < LEAP * LEAP
  h.vx = walked ? dx / dt : 0; h.vz = walked ? dz / dt : 0
  h.x = x; h.z = z
  // (where he'll be by the time they're in; stood still, where he is)
  const pace = Math.hypot(h.vx, h.vz), on = pace > STOOD ? WHEN.look + WHEN.ahead / pace : 0
  let want = 0, here = 0, over = 0
  if (free) for (let i = 0; i < lanes.length; i++) {
    const lane = lanes[i], side = rx * lane.offX + rz * lane.offZ
    if (Math.abs(side) < WHEN.along) continue
    // (and half way there: at a slant, he's across the line in less than that)
    let w = about(lane, x, z, side)
    here |= w
    if (on) w |= about(lane, x + h.vx * on / 2, z + h.vz * on / 2, side) | about(lane, x + h.vx * on, z + h.vz * on, side)
    if (!w) continue
    want |= w
    // (`to`: how far he's turned to the side away from the hinge, under 0 to the hinge's; nothing beside it there, it's no matter)
    const to = rx * lane.offZ - rz * lane.offX, turn = w & (to * side > 0 ? RIGHT : LEFT) ? to : 0
    const door = w & DOOR ? (lane.gap - ((x - lane.x) * lane.offX + (z - lane.z) * lane.offZ)) / OVER.before : 0
    over = Math.min(OVER.most, Math.max(-OVER.most, door * (1 - Math.abs(turn)) - turn * OVER.turned)) * Math.sign(side)
  }
  // (let down from where they were, and neither of them in, it doesn't show)
  if (want) h.over = h.r + h.l > 0 ? h.over + (over - h.over) * Math.min(1, dt * OVER.rate) : over
  // (the doorway wants both)
  h.keepR = want & (RIGHT | DOOR) ? WHEN.keep : free ? h.keepR - dt : 0
  h.keepL = want & (LEFT | DOOR) ? WHEN.keep : free ? h.keepL - dt : 0
  h.r = towards(h.r, h.keepR, here & (RIGHT | DOOR), dt)
  h.l = towards(h.l, h.keepL, here & (LEFT | DOOR), dt)
}

/** the middle of each mitten as it hangs (tests/e2e/_outline1452.mjs outside git: his outline, every 2 cm up him) */
const HANG = { r: { x: 0.3074, y: 0.2602, z: 0.0538 }, l: { x: -0.3035, y: 0.2585, z: 0.0538 } } as const
/**
 * and drawn in, before his belly: so far up him, his belly's round there and 7 mm (`by`) and a mitten's own half depth that way (`wide` across him,
 * `deep` before him) out from his middle; each so far round from straight before him (`apart`, rad), or the two side by side, 3 mm between them
 * (`close`), as they're over to one side
 */
const IN = { up: 0.37, by: 0.2545, wide: 0.064, deep: 0.047, apart: 0.36, close: 0.23 } as const
/** on its way in a hand's carried up first (in 1 / `up` of the way) and round the side of his belly, `out` clear of the straight way round: no
 * deeper in him anywhere on it than where it hangs */
const WAY = { up: 2.2, out: 0.04 } as const
const ease = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t) }
/** how much of his walk's swing is left in a hand so far in: gone by the time it's up */
export const swingLeft = (k: number) => 1 - ease(k * WAY.up)
/** where his right hand or his left is now, from where it hangs, into `out` */
export function gateHandAt(h: GateHands, right: boolean, out: { x: number; y: number; z: number }) {
  const hang = right ? HANG.r : HANG.l, k = right ? h.r : h.l, e = ease(k)
  // (round him, from straight before him to his right: where it hangs, where it's going; and how far out)
  const a0 = Math.atan2(hang.x, hang.z), a1 = h.over + (right ? 1 : -1) * Math.max(IN.close, IN.apart - Math.abs(h.over))
  const r0 = Math.hypot(hang.x, hang.z), r1 = IN.by + Math.hypot(IN.wide * Math.sin(a1), IN.deep * Math.cos(a1))
  const a = a0 + (a1 - a0) * e, r = r0 + (r1 - r0) * e + WAY.out * Math.sin(Math.PI * e)
  out.x = Math.sin(a) * r - hang.x
  out.y = (IN.up - hang.y) * ease(k * WAY.up)
  out.z = Math.cos(a) * r - hang.z
  return out
}
