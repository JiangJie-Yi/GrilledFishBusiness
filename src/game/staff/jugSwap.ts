// (item 1777) The stock keeper changing the water dispenser's bottle (game/service/waterJug, guestbar/stocker): come up to it with a full one
// hugged before him, he sets it down on the floor at his right, takes the empty one by its sides and lifts it straight up off the seat (its
// neck up out of the well), turns it stood up (its foot down toward him, its neck away and up) and sets it down at his left; bent to the
// full one, he heaves it up to his chest, up again and over (its neck out away from him and down) above the seat, and lowers it onto it,
// his hands on it a moment as it glugs (the tank filling from it); then the empty taken up in his arms and away with him to the stock room.
// Beat by beat, and where the bottles and his hands are, in his own frame (x across him, y up from his feet, z out before him). The bottles
// are turned about his x only, through their middles: held by their sides, the line between his hands. Pure rules: guestbar/stocker draws
// them.

import { beatAt, ease, type Beats, type Out3, type V3 } from './binRound'

export type SwapBeat = 'set' | 'reach' | 'lift' | 'turn' | 'stoop' | 'heave' | 'flip' | 'seat' | 'glug' | 'pick'
/** his beats at the dispenser, each one's start and end (s) */
export const SWAP_BEATS: Beats<SwapBeat> = [
  ['set', 0, 0.9], ['reach', 0.9, 1.3], ['lift', 1.3, 1.9], ['turn', 1.9, 3.0], ['stoop', 3.0, 3.5], ['heave', 3.5, 4.4],
  ['flip', 4.4, 5.6], ['seat', 5.6, 6.2], ['glug', 6.2, 7.1], ['pick', 7.1, 7.9],
]
/** (s) the full one taken up off the stock room's floor before he sets off with it; the empty one set down there as he's back */
export const TAKE_S = 0.9, STOW_S = 0.8

/**
 * The places (his frame): the full one's middle hugged as he carries it (and the empty one's, carried back), lifted to his chest before it's
 * turned over; the floor spots at his right and his left the full one and the empty are set down on (their middles: up off the floor by half
 * their height); how far up from where it sits the bottle's lifted for its neck to clear the well; how far out from its side his hands hold
 * it; how far he bends (game's lean) to the floor, and leans back heaving it up. `__jugTune` in the console in development.
 */
export const SWAP = {
  carry: [0, 0.36, 0.415] as [number, number, number],
  chest: [0, 0.47, 0.43] as [number, number, number],
  right: [0.36, 0, 0.42] as [number, number, number],
  left: [-0.36, 0, 0.42] as [number, number, number],
  clear: 0.09,
  grip: 0.012,
  stoop: 0.35,
  heave: -0.08,
  /** how far toward him (his -z) the empty's drawn as it's turned stood up, clear of the dispenser's top; how much higher the full one goes
   * over the top of its swing */
  pull: 0.1,
  over: 0.05,
}

/** a bottle's place: its middle (his frame), its turn about his x (0 stood up, π upside down), drawn or not */
export type BottlePose = { at: Out3; turn: number; shown: boolean }
/** what's drawn at a moment of his swap: the full one and the empty one (each his own, in his arms or set down), his hands (null: down, his
 * own), how far he leans; whether the empty's off its seat (the dispenser's own one hidden) and the full one's on it (the dispenser's own
 * shown again, full, and his hidden) */
export type SwapPose = { full: BottlePose; empty: BottlePose; hands: { left: Out3; right: Out3 } | null; lean: number; off: boolean; on: boolean }
export const swapPose = (): SwapPose => ({
  full: { at: [0, 0, 0], turn: 0, shown: false }, empty: { at: [0, 0, 0], turn: 0, shown: false }, hands: null, lean: 0, off: false, on: false,
})
const HANDS = { left: [0, 0, 0] as Out3, right: [0, 0, 0] as Out3 }
/** (scratch: the floor spots at his right and left, above the seat; the floor before him at home) */
const A: Out3 = [0, 0, 0], B: Out3 = [0, 0, 0], ABOVE: Out3 = [0, 0, 0], LOW: Out3 = [0, 0, 0]

const mix = (out: Out3, a: V3, b: V3, k: number): Out3 => {
  out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k
  return out
}
const put = (out: Out3, x: number, y: number, z: number): Out3 => { out[0] = x; out[1] = y; out[2] = z; return out }
/** his hands at a bottle's two sides, its middle `at` (its width `r` from its axis, out by SWAP.grip): on the line it's turned about */
function sides(out: { left: Out3; right: Out3 }, at: V3, r: number) {
  const w = r + SWAP.grip
  put(out.left, at[0] - w, at[1], at[2])
  put(out.right, at[0] + w, at[1], at[2])
  return out
}

/**
 * Where everything is `t` seconds into his swap (SWAP_BEATS), into `out` (nothing new made): `seat`, the dispenser's bottle's middle on its
 * seat in his frame; `h`, `r` a bottle's height and width from its axis, in his frame.
 */
export function swapAt(out: SwapPose, t: number, seat: V3, h: number, r: number): SwapPose {
  const b = beatAt(SWAP_BEATS, t), k = ease(b.k)
  const half = h / 2
  const right = put(A, SWAP.right[0], half, SWAP.right[2]), left = put(B, SWAP.left[0], half, SWAP.left[2])
  const above = put(ABOVE, seat[0], seat[1] + SWAP.clear, seat[2])
  const f = out.full, e = out.empty
  out.off = b.name !== 'set' && b.name !== 'reach'
  out.on = b.name === 'glug' || b.name === 'pick'
  f.shown = !out.on
  e.shown = out.off
  out.hands = HANDS
  switch (b.name) {
    case 'set':
      mix(f.at, SWAP.carry, right, k); f.turn = 0
      sides(HANDS, f.at, r)
      out.lean = SWAP.stoop * k
      break
    case 'reach': {
      mix(f.at, right, right, 0); f.turn = 0
      // (his hands from the full one's sides up to the empty one's)
      const lo = sides(HANDS, right, r)
      const lx = lo.left[0], ly = lo.left[1], lz = lo.left[2], rx = lo.right[0], ry = lo.right[1], rz = lo.right[2]
      sides(HANDS, seat, r)
      put(HANDS.left, lx + (HANDS.left[0] - lx) * k, ly + (HANDS.left[1] - ly) * k, lz + (HANDS.left[2] - lz) * k)
      put(HANDS.right, rx + (HANDS.right[0] - rx) * k, ry + (HANDS.right[1] - ry) * k, rz + (HANDS.right[2] - rz) * k)
      out.lean = SWAP.stoop + (SWAP.heave - SWAP.stoop) * k
      break
    }
    case 'lift':
      mix(f.at, right, right, 0); f.turn = 0
      mix(e.at, seat, above, k); e.turn = Math.PI
      sides(HANDS, e.at, r)
      out.lean = SWAP.heave
      break
    case 'turn':
      mix(f.at, right, right, 0); f.turn = 0
      mix(e.at, above, left, k)
      e.at[2] -= SWAP.pull * Math.sin(Math.PI * b.k)
      e.turn = Math.PI * (1 - k)
      sides(HANDS, e.at, r)
      out.lean = SWAP.heave + (SWAP.stoop - SWAP.heave) * k
      break
    case 'stoop': {
      mix(f.at, right, right, 0); f.turn = 0
      mix(e.at, left, left, 0); e.turn = 0
      // (his hands from the empty one's sides, set down at his left, across to the full one's at his right)
      const lo = sides(HANDS, left, r)
      const lx = lo.left[0], rx = lo.right[0]
      sides(HANDS, right, r)
      HANDS.left[0] = lx + (HANDS.left[0] - lx) * k
      HANDS.right[0] = rx + (HANDS.right[0] - rx) * k
      out.lean = SWAP.stoop
      break
    }
    case 'heave':
      mix(f.at, right, SWAP.chest, k); f.turn = 0
      mix(e.at, left, left, 0); e.turn = 0
      sides(HANDS, f.at, r)
      out.lean = SWAP.stoop + (SWAP.heave - SWAP.stoop) * k
      break
    case 'flip':
      mix(f.at, SWAP.chest, above, k)
      f.at[1] += SWAP.over * Math.sin(Math.PI * b.k)
      f.turn = Math.PI * k
      mix(e.at, left, left, 0); e.turn = 0
      sides(HANDS, f.at, r)
      out.lean = SWAP.heave
      break
    case 'seat':
      mix(f.at, above, seat, k); f.turn = Math.PI
      mix(e.at, left, left, 0); e.turn = 0
      sides(HANDS, f.at, r)
      out.lean = SWAP.heave * (1 - k)
      break
    case 'glug':
      mix(e.at, left, left, 0); e.turn = 0
      // (his hands on it a moment as it settles, then let go)
      if (b.k < 0.55) sides(HANDS, seat, r)
      else out.hands = null
      out.lean = 0
      break
    case 'pick':
      // (bent to the empty one at his left, then up with it in his arms)
      if (b.k < 0.5) { mix(e.at, left, left, 0); out.lean = SWAP.stoop * ease(b.k * 2) }
      else { mix(e.at, left, SWAP.carry, ease((b.k - 0.5) * 2)); out.lean = SWAP.stoop * (1 - ease((b.k - 0.5) * 2)) }
      e.turn = 0
      sides(HANDS, e.at, r)
      break
  }
  return out
}
/** (his frame) the full one taken up off the floor before him at home (`k` 0..1 of TAKE_S), or the empty one set down there (STOW_S, k
 * 0..1): its middle, and how far he bends */
export function floorToArms(out: Out3, k: number, h: number, up: boolean): number {
  const lo = put(LOW, SWAP.carry[0], h / 2, SWAP.carry[2] + 0.02)
  const e = ease(up ? k : 1 - k)
  mix(out, lo, SWAP.carry, e)
  return SWAP.stoop * Math.sin(Math.PI * Math.min(1, Math.max(0, k)))
}

/**
 * (item 1810) The full one taken off the stock room's rack (game/stock/jugRack), where it lies with its neck to him: he steps up to it and
 * takes it by its sides, draws it straight out as he steps back, stands it up before him, brings it in to him and lets it down into his
 * arms. The empty one put back on it the same way, the other way round. When each part's done (s): stepped up to it, his hands on it (it's in
 * them from then), drawn out, stood up; and how long he stands to it for first, come back with the empty in his arms.
 */
export const RACK_STEP = 0.6, RACK_HELD = 0.95, RACK_DRAWN = 1.6, RACK_STOOD = 2.25, RACK_S = 2.95, RACK_TURN = 0.25
/**
 * (item 1820) Hugged before him a bottle reaches 0.46 out from his middle (the room's units), and the rack's beside the doorway, 0.72 wide with the
 * fridges' side and the step at their foot the one side of it and its post the other: turned round as he walked out, it went 10 cm into one or the
 * other; come in by the lane's middle with the empty, 5 cm into the beer crates and 7 into the necks on the rack. So with a full one in his arms he
 * steps over (RACK_OVER s) to where it's clear of all of that right round him, and his head of the post (`RACK_ROUND`: along from the doorway's
 * middle, in from the wall's face), turning about to the doorway the way he's come from the wall, by the lane's mouth (from RACK_ABOUT[0] s on; off at
 * RACK_ABOUT[1]), then out by the doorway's middle; and with the empty he comes in the same way straight to the rack, faced to it from the doorway on.
 */
export const RACK_ROUND = { along: -0.06, in: 0.376 }, RACK_OVER = 0.35, RACK_ABOUT = [0.1, 0.62] as const
/** (s) and the empty let go of, he stands till his hands are back at his sides (StaffFigure's REACH_S): off at once, they went 5 cm into the beer
 * crates beside it and the necks on it, still out before him */
export const RACK_LET = 0.3
/** how long putting the empty back takes; how far into taking one off he is `s` into it (from RACK_S down to 0: the taking the other way round); and
 * whether he's off back to his place by then */
export const RACK_BACK_S = RACK_TURN + RACK_S + RACK_LET
export const rackBackAt = (s: number) => {
  const t = RACK_S - Math.max(0, s - RACK_TURN)
  return t >= RACK_STEP ? t : Math.max(0, Math.min(RACK_STEP - 1e-6, t + RACK_LET))
}
export const rackLeft = (s: number) => s > RACK_BACK_S - RACK_STEP
/** (s) let down from here (a little before it's quite up); brought in to him from here till here */
const RACK_LOWER = 2.05, RACK_IN = 1.9, RACK_HUG = 2.8
/** (his frame) how far toward its neck he takes hold of a bottle (by its shoulder: further in, his hands would be in the ones beside it), let along
 * to its middle as it comes out; how he leans to it, and back with it */
const RACK = { hold: 0.12, back: -0.06 }
/** (his frame) how far to his other side he stands as he's drawn out one that lies by the doorway's post (the rack's own -x), the share of it he comes up
 * to it with, and till when he goes over the rest (s): straight back from it he was 7 cm into the post, his head as far. It comes straight out as it lay,
 * and before him as it's brought in */
export const RACK_BY_POST = 0.17
const RACK_ASIDE = { first: 0.25, till: 1.45 }
/** (his frame) how far before him its middle is as he takes hold of it (`near`; item 1820: bent to the low tier at 0.563, his face was 9 cm in the
 * neck of the one over it, further yet when he's tired); and as it's stood up (its neck, swung up, clear of his face); how far out from where it lay it's
 * drawn; how much it's lifted off its rails, and lifted more as it's first tipped up (by so much of its standing up); how far he bends to it
 * from taking hold of it till it comes up into his arms. Item 1820's rack on the floor: the low tier, bent right down to as to a bottle on
 * the floor (SWAP.stoop) and drawn well out from under the one over it before it's tipped up; the upper one, at his chest (held off his face,
 * its foot lifted over its rails' ends as it tips, under the shelf on top) */
const RACK_LOW = { near: 0.726, clear: 0.5, pull: 0.358, lift: 0.008, heave: 0.072, by: 0.35, bend: SWAP.stoop }
const RACK_HIGH = { near: 0.6, clear: 0.58, pull: 0.2525, lift: 0.022, heave: 0.06, by: 0.35, bend: 0.16 }
/** a place this high and over is the upper tier's (the two are 0.18 and 0.49 up, his frame) */
const UPPER = 0.4
/** what's his at a moment of it: the bottle, his hands, his lean; and how far out from where the bottle lay he stands, how far to his left of its
 * line (his -x; his frame's units) */
export type RackPose = { bottle: BottlePose; hands: { left: Out3; right: Out3 } | null; lean: number; stand: number; aside: number }
export const rackPose = (): RackPose => ({ bottle: { at: [0, 0, 0], turn: 0, shown: false }, hands: null, lean: 0, stand: 0, aside: 0 })
const part = (t: number, a: number, b: number) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))))
/** `t` seconds into taking it (put back: from RACK_S down to 0); `y` how high it lies, `r` its width from its axis, `side` how far aside of it he goes
 * (RACK_BY_POST, or none), his frame */
export function rackAt(out: RackPose, t: number, y: number, r: number, side = 0): RackPose {
  const g = part(t, RACK_STEP, RACK_HELD), d = part(t, RACK_HELD, RACK_DRAWN), up = part(t, RACK_DRAWN, RACK_STOOD), lo = part(t, RACK_LOWER, RACK_S)
  const q = y < UPPER ? RACK_LOW : RACK_HIGH, inn = (q.clear - SWAP.carry[2]) * part(t, RACK_IN, RACK_HUG)
  const b = out.bottle, high = y + q.lift * d + q.heave * ease(up / q.by), z = q.near + (q.clear - q.near) * d - inn
  b.shown = t >= RACK_HELD
  out.aside = side * (RACK_ASIDE.first + (1 - RACK_ASIDE.first) * part(t, RACK_HELD, RACK_ASIDE.till))
  put(b.at, out.aside * (1 - part(t, RACK_IN, RACK_HUG)), high + (SWAP.carry[1] - high) * lo, z)
  b.turn = (-Math.PI / 2) * (1 - up)
  // (stood still from when it's drawn out)
  out.stand = z + q.pull * d + inn
  const a = RACK.hold * (1 - d)
  out.hands = t < RACK_STEP ? null : sides(HANDS, put(A, b.at[0], b.at[1] + a * Math.cos(b.turn), z + a * Math.sin(b.turn)), r)
  // (bent to it, let up as it comes into his arms; leant back a little with the weight of it, less the further down he's bent)
  out.lean = (q.bend * g + RACK.back * d * (1 - q.bend / SWAP.stoop)) * (1 - lo)
  return out
}

/** when in his swap the empty's lifted off and when the full one's on (s): the dispenser's own bottle hidden between them */
export const SWAP_OFF = SWAP_BEATS[2][1]
export const SWAP_ON = SWAP_BEATS[8][1]
export const SWAP_S = SWAP_BEATS[SWAP_BEATS.length - 1][2]
