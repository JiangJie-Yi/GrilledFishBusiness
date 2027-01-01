// The rice-ball counter put away as the shop's closed up, and set out again before it opens (item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」). Put away: the
// rice balls left over taken out of their case onto a cloth on the board, tied up in it and slung at the small of his back, to go home with him; the cold cupboard's door pulled open, the
// toppings' box lifted over into it and pushed in, the half daikon in beside it, the door swung to; the knife into its block, the nori's lid drawn shut; the hand water poured into the pail
// behind him and its bowl stood on its rim; the cloth off its rail, the board wiped and stood up at the back, the counter wiped along to its end, the cloth hung up again. Set out: the same
// back to front, the bowl dipped in the pail for the day's water. Everything in the counter's own frame (blender/prepcare.py's and warmer.py's: x along it to the cook's right, z out to him,
// y up off the kitchen's floor), its own measure; who's at it, turned `turn` to his left of facing it. Each thing's way, each hand's hold and where he stands are rows by the second of it he's
// at, gone through smoothly; pure numbers, nothing made a frame (the plan of one, once as he begins).
// Item 1989, the same words of the owner's: the fryer on the same counter stood open all night, its two baskets down in the tank, the soup's pot with last night's soup in it and its lid
// askew. Both are shut in the same round, the last of it: the ladle out of the pot, its gas off, its lid drawn right over it, what's left in it carried to the pail and poured away, the ladle
// laid on the lid; the baskets off their bar onto the draining rack (hung there their floors are under the tank's lip, where its cover lies), and the steel cover on the oil the last thing of
// all, once that's cooled. Set out, they're the first: the cover stood up behind the rack again, the baskets on their bar, the ladle in the pot.
import { ease } from './binRound'

/** the counter's top; its front edge; how much bigger its measure is than a figure's own (staff's scale on the bar's half) */
export const COUNTER = { top: 0.992, front: 0.52, his: 1.646 } as const
const H = COUNTER.top

/** what's taken in hand at it. (`ball0`..: the case's, from the back; `pad`: the cloth folded in his hand, off its rail) */
export const THINGS = ['lid', 'spread', 'ball0', 'ball1', 'ball2', 'bundle', 'box', 'radish', 'door', 'knife', 'nori', 'bowl', 'board', 'pad'] as const
/** (item 1989) and at the fryer and the soup's pot, each drawn by its own (kitchen/Stove's Fryer, Decor's MisoPot): the two baskets, the oil's cover (its foot's middle), the pot (its ears'
 * middle), its lid (its foot's middle, the pot on its burner), the ladle (its grip) */
export const ELSEWHERE = ['basketL', 'basketR', 'cover', 'pot', 'potLid', 'ladle', 'gasDoor', 'gasTap'] as const
export type Thing = (typeof THINGS)[number] | (typeof ELSEWHERE)[number]
/** a row: when (s), then x, y, z, how it's turned about its x, y, z (its y's first, then its x's, then its z's), how big (0: not there) */
type Row = readonly number[]
const at = (t: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1): Row => [t, x, y, z, rx, ry, rz, s]

/** how far the case's lid goes over, to lie on its roof (rad) */
export const LID_OPENS = -4.391
/** the case's lid's hinge, its lid shut and lying over on the roof; the cold door's hinge, stood open; the board's lean, stood at the back; the pail behind him */
const LID = { x: 0.783, y: H + 0.268, z: 0.16, open: LID_OPENS }, DOOR = { x: 1.4365, z: 0.4635, open: 1.45 }, LEANS = 1.361
export const PAIL = { x: 0.45, z: 1.48, r: 0.27, rim: 0.46, water: 0.28 } as const
/** the rice balls in the case: how far along each one stands, its middle's height, its turn (shops/grill/bar's PREP_TRAY) */
export type TrayPlaces = { x: number; up: number; z: readonly number[]; turn: readonly number[] }
const NO_TRAY: TrayPlaces = { x: 0, up: 0, z: [0, 0, 0], turn: [0, 0, 0] }
/** on the cloth on the board: how high its middle is, how far out each of so many */
const ON_CLOTH = 1.034 + 0.103, LAID: readonly (readonly number[])[] = [[], [0.2], [0.12, 0.28], [0.06, 0.2, 0.34]]
/** tied up, how big: with one in it, two, three */
const TIED = [0, 0.8, 0.9, 1] as const

/** (item 1989) the fryer's own measure in the counter's: its middle, how much bigger (kitchen/Stove's FRYER_AT, blender/fryer.py's frame) */
export const FRY = { x: -0.5231, z: 0.0401, by: 1.1 } as const
const fry = (t: number, x: number, y: number, z: number, rx = 0): Row => at(t, FRY.x + FRY.by * x, H + FRY.by * y, FRY.z + FRY.by * z, rx)
/** the soup's pot on its burner: its ears' middle; how high its lid lies, how far over that's drawn by day (Decor's MISO_AT, MISO_SCALE) */
export const POT = { x: -2.2467, y: 1.41, z: 0.02, lid: 1.494, slid: 0.1764 } as const
/** the ladle in the pot by day, its handle out over the rim toward whoever fills a bowl (kitchen/SideBowls' ladleRest, measured in the room); laid along the counter's front edge while the pot's
 * lid is seen to */
const LADLE_IN = [-1.9505, 1.579, 0.3414, 0, -1.234, 0.2203] as const, LAID_BY = [-1.349, 1.0065, 0.43, 0, 0, -0.531] as const

/** (item 2003, the owner's 「瓦斯開關要牽線移到櫃子下面，且能手動開關。」) the left door of the soup's cupboard, hung on its left; and the gas cock in it (blender/soupburner.py's TapLever: its spindle), its handle
 * down along the pipe, open, or a quarter turn round to his right, shut */
export const GAS_DOOR = { x: -2.882, z: 0.4635, open: 1.45 } as const, GAS_TAP = { x: -2.362, y: 0.44, z: 0.419, shut: Math.PI / 2 } as const

/** where each thing is with the counter set out, and with it put away */
export function restOf(thing: Thing, away: boolean, tray: TrayPlaces): Row {
  switch (thing) {
    case 'lid': return at(0, LID.x, LID.y, LID.z)
    case 'spread': return at(0, 0.47, 1.0275, 0.2, 0, 0, 0, 0)
    case 'ball0': case 'ball1': case 'ball2': { const i = Number(thing[4]); return at(0, tray.x, tray.up, tray.z[i], 0, tray.turn[i]) }
    case 'bundle': return at(0, 0.47, 1.0275, 0.2, 0, 0, 0, 0)
    case 'box': return away ? at(0, 1.065, 0.522, 0.17) : at(0, 0.472, H, -0.195)
    case 'radish': return away ? at(0, 1.355, 0.58, 0.16) : at(0, 1.115, H + 0.0625, 0.215, 0, 0.05)
    case 'door': return at(0, DOOR.x, 0, DOOR.z)
    case 'knife': return away ? at(0, 1.361, 1.235, -0.235, 0, 0, Math.PI / 2) : at(0, 0.54, 1.036, 0.026)
    case 'nori': return at(0, 1.16, H + 0.0552, away ? -0.225 : -0.32)
    case 'bowl': return away ? at(0, 0.13, H + 0.099, 0.15, -Math.PI) : at(0, 0.13, H, 0.15)
    case 'board': return away ? at(0, 0.47, 1.201, -0.283, LEANS) : at(0, 0.47, H + 0.0175, 0.19)
    case 'pad': return at(0, 0.107, 1.1, -0.3, Math.PI / 2, 0, 0, 0)
    case 'basketL': return away ? fry(0, 0.2403, 0.0528, 0.0615) : fry(0, -0.0517, -0.005, -0.0155)
    case 'basketR': return away ? fry(0, 0.3643, 0.0528, 0.0615) : fry(0, 0.0803, -0.005, -0.0155)
    case 'cover': return away ? fry(0, 0.0143, 0.0078, -0.0065) : fry(0, 0.3023, 0.12727, -0.3385, 1.4312)
    case 'pot': return at(0, POT.x, POT.y, POT.z)
    case 'potLid': return at(0, POT.x - (away ? 0 : POT.slid), POT.lid, POT.z)
    case 'gasDoor': return at(0, GAS_DOOR.x, 0, GAS_DOOR.z)
    case 'gasTap': return at(0, GAS_TAP.x, GAS_TAP.y, GAS_TAP.z, 0, 0, away ? GAS_TAP.shut : 0)
    case 'ladle': return away ? at(0, -1.7027, 1.4755, 0.155, 0, 0, -0.632) : at(0, LADLE_IN[0], LADLE_IN[1], LADLE_IN[2], 0, LADLE_IN[4], LADLE_IN[5])
  }
}

/** a hand's hold: from when till when, on what ('' the counter itself), where on it as it's taken hold of, and where by the end (the same if not said) */
type Hold = readonly [from: number, till: number, on: Thing | '', x: number, y: number, z: number, x1?: number, y1?: number, z1?: number]
type Act = {
  name: string; s: number
  /** when, how far along the counter he stands, how far out from its middle, turned, bent over */
  man: readonly Row[]
  moves: Partial<Record<Thing, readonly Row[]>>
  right?: readonly Hold[]; left?: readonly Hold[]
  /** what's heard, and when; the other way round, as what (none: not heard) */
  heard?: readonly (readonly [t: number, sound: CareSound | '', back?: CareSound | ''])[]
}
export type CareSound = 'glass' | 'cloth' | 'tie' | 'fridge' | 'fridgeShut' | 'stow' | 'veg' | 'knife' | 'lid' | 'water' | 'fill' | 'bowl' | 'wipe' | 'board'
  | 'baskets' | 'cover' | 'ladle' | 'gas' | 'potUp' | 'potDown' | 'soup' | 'potLid'

/** his own frame at `him` (his row) to the counter's: so far to his right, so high, so far before him */
const before = (him: Row, right: number, up: number, out: number): [number, number, number] => {
  const s = Math.sin(him[3]), c = Math.cos(him[3])
  return [him[1] + right * c - out * s, up, him[2] - right * s - out * c]
}

/** the hand on the case's lid: by its outside at its foot; round under its edge as it goes over; on it lying on the roof */
const LID_BY = [-0.128, -0.18, 0] as const, LID_ON = [0.004, -0.225, 0] as const
/** (item 1972) the lid by itself, the shop open: over onto its roof before the rice balls that go in, or for those taken out; down again after (s): his hand to it, over with it, off it */
export const CASE_S = { up: 0.8, shut: 0.65 } as const
const CASE_UP = { from: 0.2, till: 0.54 } as const, CASE_SHUT = { from: 0.18, till: 0.5 } as const
/** how far over it is `t` s into that (0 shut .. 1 on the roof); the hand's place on it, into `out` (the counter's frame) */
export function caseLid(t: number, opens: boolean, out: number[]): number {
  const W = opens ? CASE_UP : CASE_SHUT, k = ease((t - W.from) / (W.till - W.from)), far = opens ? k : 1 - k, a = LID.open * far, c = Math.cos(a), s = Math.sin(a)
  const x = LID_BY[0] + (LID_ON[0] - LID_BY[0]) * far, y = LID_BY[1] + (LID_ON[1] - LID_BY[1]) * far
  out[0] = LID.x + x * c - y * s; out[1] = LID.y + x * s + y * c; out[2] = LID.z
  return far
}
/** and how far the hand's on it (0..1): there just before it goes, off it just after */
export const caseGrip = (t: number, opens: boolean) => { const W = opens ? CASE_UP : CASE_SHUT, S = opens ? CASE_S.up : CASE_S.shut; return ease(t / (W.from - 0.03)) * (1 - ease((t - W.till - 0.02) / (S - W.till - 0.02))) }
const BOWL_BY = 0.165

/** the bowl in both hands before him from `a` to `b` of the act, out over the pail between `p` and `q`: rows, close enough together to go round with him */
function carried(man: readonly Row[], a: number, b: number, p: number, q: number, low: number, tip: number): Row[] {
  const rows: Row[] = [], him = [0, 0, 0, 0, 0]
  for (let i = 0; i <= 18; i++) {
    const t = a + ((b - a) * i) / 18
    glide(man, t, him)
    const over = ease((t - p + 0.12) / 0.3) * (1 - ease((t - q + 0.18) / 0.3)), tips = ease((t - p) / 0.28) * (1 - ease((t - q + 0.25) / 0.25))
    const [x, y, z] = before(him, 0, 1.06 + (low - 1.06) * over, 0.6 - 0.06 * over)
    rows.push(at(t, x, y, z, -tip * tips, him[3]))
  }
  return rows
}

/** where he stands out from the cloth's rail, and how far he bends in to it */
const RAIL_AT = 0.92, RAIL_LEAN = 0.15
/** all of it in the order he does it, putting away; `n` rice balls left over. The other way it's gone through back to front, from the board down: only what's for both */
function actsOf(n: number, tray: TrayPlaces, out: boolean): Act[] {
  const acts: Act[] = [], stay = (x: number, z: number, turn = 0, lean = 0): Row[] => [[0, x, z, turn, lean]]
  const rest = (thing: Thing, away: boolean) => restOf(thing, away, tray), from = (thing: Thing, t: number, away = false): Row => [t, ...rest(thing, away).slice(1)]
  if (!out && n > 0) {
    acts.push({
      name: 'open', s: 0.65, man: stay(0.64, 0.97, -0.12, 0.04), moves: { lid: [from('lid', 0.16), at(0.56, LID.x, LID.y, LID.z, 0, 0, LID.open)] },
      right: [[0.14, 0.58, 'lid', ...LID_BY, ...LID_ON]], heard: [[0.56, 'glass']],
    }, {
      name: 'spread', s: 0.55, man: stay(0.62, 0.97), moves: { spread: [at(0.06, 0.5, 1.03, 0.46, 0, 0, 0, 0.12), at(0.42, 0.47, 1.0275, 0.2)] },
      right: [[0.1, 0.44, '', 0.58, 1.08, 0.48, 0.7, 1.08, 0.38]], left: [[0.1, 0.44, '', 0.42, 1.08, 0.48, 0.24, 1.08, 0.38]], heard: [[0.1, 'cloth']],
    })
    const places = LAID[n]
    for (let i = 0; i < n; i++) {
      const j = n - 1 - i, ball = `ball${j}` as Thing, z = tray.z[j], to = places[i], turn = tray.turn[j]
      acts.push({
        name: 'ball', s: 0.72, man: stay(0.62, 0.97, 0, 0.04),
        moves: { [ball]: [at(0.16, tray.x, tray.up, z, 0, turn), at(0.27, tray.x - 0.03, tray.up + 0.012, z, 0, turn), at(0.48, 0.63, 1.16, z + (to - z) * 0.4), at(0.66, 0.47, ON_CLOTH, to)] },
        right: [[0.14, 0.68, ball, -0.135, 0.055, 0]], left: [[0, 0.72, '', 0.25, 1.09, 0.39]], heard: [[0.64, 'cloth']],
      })
    }
    acts.push({
      name: 'shut', s: 0.5, man: stay(0.62, 0.97, -0.08), moves: { lid: [at(0.1, LID.x, LID.y, LID.z, 0, 0, LID.open), from('lid', 0.44)] },
      right: [[0.08, 0.46, 'lid', ...LID_ON, ...LID_BY]], heard: [[0.42, 'glass']],
    })
    const balls: Partial<Record<Thing, Row[]>> = {}
    for (let i = 0; i < n; i++) balls[`ball${n - 1 - i}` as Thing] = [at(0.12, 0.47, ON_CLOTH, places[i]), at(0.5, 0.47, ON_CLOTH - 0.01, 0.2 + (places[i] - 0.2) * 0.45, 0, 0, 0, 0.75), at(0.52, 0.47, ON_CLOTH - 0.01, 0.2, 0, 0, 0, 0)]
    const k = TIED[n]
    acts.push({
      name: 'tie', s: 1.2, man: stay(0.52, 0.97, 0, 0.06),
      moves: { ...balls, spread: [at(0.12, 0.47, 1.0275, 0.2), at(0.5, 0.47, 1.05, 0.2, 0, 0, 0, 0.42), at(0.52, 0.47, 1.05, 0.2, 0, 0, 0, 0)], bundle: [at(0.36, 0.47, 1.0275, 0.2, 0, 0, 0, 0), at(0.38, 0.47, 1.0275, 0.2, 0, 0, 0, 0.55 * k), at(0.62, 0.47, 1.0275, 0.2, 0, 0, 0, 1.06 * k), at(0.8, 0.47, 1.0275, 0.2, 0, 0, 0, k)] },
      right: [[0.1, 0.5, '', 0.7, 1.08, 0.38, 0.53, 1.31, 0.22], [0.62, 0.98, '', 0.51, 1.28, 0.21, 0.66, 1.31, 0.23]],
      left: [[0.1, 0.5, '', 0.24, 1.08, 0.38, 0.41, 1.31, 0.22], [0.62, 0.98, '', 0.43, 1.28, 0.21, 0.28, 1.31, 0.23]], heard: [[0.3, 'cloth'], [0.8, 'tie']],
    }, {
      // (round his right side to the small of his back: from there on it's his, wherever he goes: `back`)
      name: 'sling', s: 1.05, man: stay(0.56, 0.97),
      moves: { bundle: [at(0.14, 0.47, 1.0275, 0.2, 0, 0, 0, k), at(0.4, 0.74, 1.31, 0.26, 0, 0, 0, k), at(0.62, 1.1, 1.27, 0.54, 0, 0, 0, k), at(0.8, 1.23, 0.94, 0.88, 0, 0, 0, k), at(1, 1.12, 0.6, 1.22, 0, 0, 0, k)] },
      right: [[0.12, 0.9, 'bundle', 0, 0.23 * k, 0]], heard: [[0.9, 'cloth']],
    })
  }
  acts.push({
    name: 'door', s: 0.8, man: stay(0.44, 0.98, -0.35), moves: { door: [from('door', 0.2), at(0.55, DOOR.x, 0, DOOR.z, 0, 1), at(0.8, DOOR.x, 0, DOOR.z, 0, DOOR.open)] },
    right: [[0.18, 0.5, 'door', -0.603, 0.622, 0.065]], heard: [[0.22, 'fridge', ''], [0.14, 'stow', 'fridgeShut']],
  }, {
    name: 'box', s: 2.6, man: [[0, 0.47, 0.95, 0, 0], [0.6, 0.47, 0.95, 0, 0], [1.25, 0.42, 1, -0.55, 0], [2.6, 0.42, 1, -0.62, 0.06]],
    moves: { box: [from('box', 0.3), at(0.62, 0.472, H + 0.2, -0.05), at(1.02, 0.74, 1.33, 0.24), at(1.3, 1.08, 1.335, 0.42), at(1.52, 1.105, 1.2, 0.64), at(1.72, 1.105, 0.8, 0.67), at(1.9, 1.1, 0.545, 0.66), at(2.05, 1.09, 0.526, 0.52), from('box', 2.5, true)] },
    // (his right hand over from the door by way of clear air, not through the case; and out of the cupboard by the counter's edge, not through its top, below)
    right: [[0, 0.02, '', 0.6, 1.24, 0.42], [0.28, 1.96, 'box', 0.25, 0.062, 0], [2.1, 2.5, 'box', 0.07, 0.05, 0.19]], left: [[0.28, 1.92, 'box', -0.25, 0.062, 0]], heard: [[2.46, 'stow', 'board']],
  }, {
    name: 'radish', s: 1.4, man: stay(0.58, 0.97, -0.5, 0.05),
    moves: { radish: [from('radish', 0.3), at(0.52, 1.12, 1.18, 0.34), at(0.8, 1.24, 1.02, 0.64), at(1, 1.285, 0.68, 0.6), at(1.15, 1.3, 0.605, 0.42), from('radish', 1.32, true)] },
    right: [[0, 0.02, '', 1.14, 1.05, 0.68], [0.28, 1.34, 'radish', -0.01, 0.1, 0]], heard: [[0.3, 'cloth', 'veg'], [1.28, 'veg', '']],
  }, {
    name: 'swing', s: 0.7, man: stay(0.5, 1, -0.5), moves: { door: [at(0.12, DOOR.x, 0, DOOR.z, 0, DOOR.open), at(0.42, DOOR.x, 0, DOOR.z, 0, 0.62), from('door', 0.64)] },
    right: [[0.1, 0.4, 'door', -0.66, 0.63, 0]], heard: [[0.62, 'fridgeShut', 'fridge']],
  }, {
    name: 'knife', s: 1.4, man: [[0, 0.6, 0.95, 0, 0], [0.32, 0.6, 0.95, 0, 0], [0.88, 1.14, 0.95, -0.05, 0], [1.4, 1.14, 0.95, -0.05, 0]],
    moves: { knife: [from('knife', 0.18), at(0.45, 0.68, 1.32, 0.16, 0, 0, 0.1), at(0.75, 1.04, 1.43, 0.12, 0, 0, 0.25), at(0.98, 1.31, 1.47, -0.15, 0, 0, 1.5), at(1.06, 1.361, 1.46, -0.235, 0, 0, Math.PI / 2), from('knife', 1.28, true)] },
    right: [[0.16, 1.3, 'knife', 0, 0.05, 0]], heard: [[0.2, 'cloth', 'board'], [1.24, 'knife']],
  }, {
    name: 'nori', s: 0.5, man: stay(1.12, 0.95), moves: { nori: [from('nori', 0.14), from('nori', 0.4, true)] }, right: [[0.12, 0.42, 'nori', 0, 0.065, 0.03]], heard: [[0.36, 'lid']],
  })
  {
    // (round to his left with it, the pail behind him; poured out over it, or down into it for the day's)
    const man: Row[] = [[0, 0.24, 0.95, 0, 0], [0.42, 0.24, 0.95, 0, 0], [1.34, 0.2, 0.94, 3.52, 0], [2.1, 0.2, 0.94, 3.52, 0], [3, 0.24, 0.95, 0, 0], [3.9, 0.24, 0.95, 0, 0]]
    acts.push({
      name: 'water', s: 3.9, man,
      moves: { bowl: [from('bowl', 0.18), at(0.4, 0.15, 1.13, 0.3), ...carried(man, 0.52, 2.9, 1.36, 2.08, out ? 0.5 : 0.8, out ? 1.35 : 1.9), at(3.12, 0.14, 1.16, 0.34), at(3.36, 0.13, 1.24, 0.24, -1.3), at(3.62, 0.13, 1.15, 0.15, -Math.PI), from('bowl', 3.78, true)] },
      right: [[0.16, 3.8, 'bowl', BOWL_BY, 0.08, 0]], left: [[0.16, 3.8, 'bowl', -BOWL_BY, 0.08, 0]], heard: [[1.4, 'water', ''], [1.9, 'cloth', 'fill'], [3.76, 'bowl']],
    })
  }
  if (!out) acts.push({
    // (stood to the left of the rail, his right hand straight before him to it, and bent in: across himself it had his sleeve drawn out half as long again)
    name: 'cloth', s: 0.7, man: [[0, -0.06, RAIL_AT, 0, 0], [0.26, -0.06, RAIL_AT, 0, RAIL_LEAN], [0.36, -0.06, RAIL_AT, 0, RAIL_LEAN], [0.7, 0, 0.95, 0, 0.02]],
    moves: { pad: [from('pad', 0.3), at(0.34, 0.107, 1.1, -0.29, Math.PI / 2), at(0.67, 0.26, 1.12, 0.22)] },
    right: [[0.26, 0.7, 'pad', 0, 0.055, 0]], heard: [[0.3, 'cloth']],
  }, {
    name: 'wipeBoard', s: 1.2, man: stay(0.5, 0.95, 0, 0.05),
    moves: { pad: [at(0, 0.28, 1.12, 0.24), at(0.16, 0.33, 1.028, 0.31), at(0.36, 0.62, 1.028, 0.27), at(0.56, 0.33, 1.028, 0.19), at(0.76, 0.62, 1.028, 0.11), at(0.94, 0.36, 1.028, 0.06), at(1.18, 0.21, 0.993, 0.42)] },
    right: [[0, 1.18, 'pad', 0, 0.055, 0]], left: [[0.1, 0.96, '', 0.28, 1.09, 0.41]], heard: [[0.2, 'wipe'], [0.6, 'wipe']],
  })
  acts.push({
    name: 'board', s: 1.1, man: stay(0.47, 0.95, 0, 0.04),
    moves: { board: [from('board', 0.18), at(0.5, 0.47, 1.17, 0.16, 0.4), at(0.84, 0.47, 1.27, -0.18, 1.25), at(1, 0.47, 1.206, -0.274, LEANS), from('board', 1.06, true)] },
    right: [[0.16, 1.05, 'board', 0.255, 0, 0]], left: [[0.16, 1.05, 'board', -0.255, 0, 0]], heard: [[1.04, 'board', 'cloth'], [0.2, 'cloth', 'board']],
  })
  if (!out) acts.push({
    name: 'wipe', s: 2.4, man: [[0, 0.42, 0.95, 0, 0], [0.9, 0.46, 0.95, 0, 0], [1.5, 0.9, 0.95, 0, 0], [1.75, 0.9, 0.95, 0, 0], [2.4, 0.3, 0.95, 0, 0]],
    moves: { pad: [at(0.16, 0.21, 0.993, 0.42), at(0.34, 0.33, 0.993, 0.31), at(0.52, 0.62, 0.993, 0.24), at(0.7, 0.34, 0.993, 0.14), at(0.88, 0.62, 0.993, 0.04), at(1.04, 0.56, 0.993, 0.32), at(1.18, 0.68, 0.993, 0.465), at(1.66, 1.3, 0.993, 0.465), at(1.8, 1.27, 1.06, 0.47), at(2.06, 0.88, 1.32, 0.42), at(2.4, 0.42, 1.14, 0.36)] },
    right: [[0.14, 2.4, 'pad', 0, 0.055, 0]], heard: [[0.36, 'wipe'], [0.8, 'wipe'], [1.3, 'wipe']],
  }, {
    name: 'hang', s: 0.85, man: [[0, -0.04, RAIL_AT, 0, 0], [0.36, -0.06, RAIL_AT, 0, RAIL_LEAN], [0.48, -0.06, RAIL_AT, 0, RAIL_LEAN], [0.85, 0, 0.95, 0, 0]],
    moves: { pad: [at(0, 0.24, 1.14, 0.36), at(0.4, 0.107, 1.1, -0.29, Math.PI / 2), at(0.47, 0.107, 1.1, -0.29, Math.PI / 2), at(0.49, 0.107, 1.1, -0.3, Math.PI / 2, 0, 0, 0)] },
    right: [[0, 0.49, 'pad', 0, 0.055, 0]], heard: [[0.44, 'cloth']],
  })
  return acts
}

/** (item 1989) what there is to see to at the pot and the fryer in the same round: how many bowls are left in the pot to be poured away (0: none), whether its lid's to be drawn over it (off it again)
 * and its ladle laid on that, whether the fryer's to be covered (uncovered); and how long from the round's beginning its oil's too hot for a cover yet (s). (item 2003: and whether the soup's gas is to
 * be shut off (opened) at the cock in the cupboard under it) */
export type Ends = { soup: number; pot: boolean; fryer: boolean; rests: number; tap: boolean }
const NO_ENDS: Ends = { soup: 0, pot: false, fryer: false, rests: 0, tap: false }
/** where on the pot his hands are: an ear each, the one toward him in his right */
const EAR = [0, -0.02, 0.415] as const
/** the pot in both hands: by when, its ears' middle how high and how far before him, how far it's tipped over (rad). Off its burner it's up over the ladle laid by at the counter's edge, no nearer
 * him than his nose lets it be; walked with, under his chin; tipped, farther out (its floor comes round to him); empty, over the plates in the rack behind the counter */
const HELD: readonly Row[] = [
  [0.95, 1.47, 0.93, 0], [1.2, 1.54, 0.91, 0], [2.05, 1.54, 0.9, 0], [2.55, 1.06, 0.87, 0], [3.45, 1.06, 0.87, 0], [3.85, 1.12, 0.94, 0], [4.3, 1.17, 1, 0.8], [5.05, 1.09, 0.95, 1.5],
  [5.3, 1.09, 0.95, 1.5], [5.48, 1.16, 1, 1], [5.65, 1.23, 1, 0.45], [5.9, 1.24, 0.94, 0], [7.3, 1.24, 0.88, 0], [7.8, 1.54, 0.89, 0], [8.6, 1.54, 0.91, 0], [8.95, 1.47, 0.93, 0],
]
/** its flow over the pot's lip: from when, `bowls` of it left in it (little of it, the later it's up to the lip), till when */
const runsFrom = (bowls: number) => 4.19 + 0.62 * (1 - Math.min(1, bowls / 12)), RUNS_OUT = 5.33
/** what's left of the soup poured away: the pot turned a quarter on its claws so that it's his to take by both its ears, lifted off, stepped back with, walked round to the pail behind the counter's
 * middle, tipped out into it, its lid pushed back with his thumbs; and back round the way he was turning, onto its burner */
function pouredAway(bowls: number): Act {
  const X = POT.x, right = Math.PI / 2, round = 2 * Math.PI, s = 9.7
  // (back out of the way of the rice cooker beside it before he turns with it, and the same coming to it)
  const man: Row[] = [
    [0, X, 0.95, 0, 0.05], [0.7, X, 0.95, 0, 0.05], [1.4, -2, 1.44, 0.05, -0.02], [1.8, -2.05, 1.43, -0.5, 0], [2.15, -1.96, 1.33, -0.95, 0], [2.6, -1.6, 1.12, -1.35, 0], [3.05, -1.12, 0.99, -1.55, 0], [3.5, -0.72, 0.94, -1.76, 0],
    [3.9, -0.5, 0.92, -2.104, -0.02], [5.5, -0.5, 0.92, -2.104, -0.02], [6.05, -0.6, 0.93, -3.6, 0], [6.5, -0.87, 0.98, -4.4, 0], [7, -1.27, 1.13, -4.7, 0], [7.45, -1.62, 1.33, -5.1, 0], [7.9, -1.95, 1.43, -5.75, 0],
    [8.35, -2, 1.44, 0.05 - round, -0.02], [9, X, 0.95, -round, 0.05], [s, X, 0.95, -round, 0.05],
  ]
  const off = 0.06, rows: Row[] = [at(0.16, X, POT.y, POT.z), at(0.52, X, POT.y, POT.z, 0, right), at(0.7, X, POT.y, POT.z, 0, right), at(0.84, X, POT.y + off, POT.z, 0, right)], him = [0, 0, 0, 0, 0], held = [0, 0, 0, 0]
  for (let i = 0; i <= 64; i++) {
    const t = 0.95 + (8.05 * i) / 64
    glide(man, t, him); glide(HELD, t, held)
    const [x, y, z] = before(him, 0, held[1], held[2])
    rows.push(at(t, x, y, z, 0, him[3] + right, -held[3]))
  }
  rows.push(at(9.2, X, POT.y, POT.z, 0, -3 * right), at(9.28, X, POT.y, POT.z, 0, -3 * right), at(9.6, X, POT.y, POT.z, 0, -round))
  const shut = POT.x, back = POT.x - POT.slid, lid = (t: number, x: number) => at(t, x, POT.lid, POT.z)
  return {
    name: 'soup', s, man, moves: { pot: rows, potLid: [lid(4.1, shut), lid(4.35, back), lid(5.3, back), lid(5.55, shut)] }, right: [[0.12, 9.62, 'pot', ...EAR]], left: [[0.5, 9.3, 'pot', EAR[0], EAR[1], -EAR[2]]],
    heard: [[0.72, 'potUp'], [runsFrom(bowls) + 0.04, 'soup'], [9.18, 'potDown']],
  }
}

/** the pot's part of it and the fryer's, in the order he does them, putting away; the other way as the counter's own is */
function endsOf(e: Ends): Act[] {
  const acts: Act[] = [], stay = (x: number, z: number, turn = 0, lean = 0): Row[] => [[0, x, z, turn, lean]]
  const day = (thing: Thing, t: number): Row => [t, ...restOf(thing, false, NO_TRAY).slice(1)], night = (thing: Thing, t: number): Row => [t, ...restOf(thing, true, NO_TRAY).slice(1)]
  const laid = (t: number): Row => [t, ...LAID_BY, 1]
  if (e.pot) {
    acts.push({
      name: 'ladleOut', s: 1, man: stay(-1.98, 0.94, 0, 0.05),
      // (up out of the open half of the pot, levelled as it comes, round before the pot's front and down)
      moves: { ladle: [day('ladle', 0.18), at(0.32, -1.685, 1.83, 0.29, 0, -0.52, 0.32), at(0.5, -1.41, 1.87, 0.38, 0, -0.48, -0.1), at(0.68, -1.35, 1.64, 0.47, 0, -0.08, -0.32), laid(0.95)] },
      right: [[0.16, 0.97, 'ladle', -0.03, 0, 0]], heard: [[0.93, 'ladle', ''], [0.2, '', 'ladle']],
    })
    if (e.soup > 0) acts.push({
      // (by its outer ring's cock, the left one of the two (blender/soupburner.py): a quarter turn, the flames gone)
      name: 'gas', s: 0.55, man: stay(-2.16, 0.94, 0, 0.08), moves: {}, left: [[0.14, 0.44, '', -2.303, 1.1, 0.475]], heard: [[0.3, 'gas']],
    })
    acts.push({
      name: 'lidOn', s: 0.6, man: stay(-2.14, 0.94, 0, 0.06), moves: { potLid: [day('potLid', 0.16), night('potLid', 0.48)] }, right: [[0.13, 0.52, 'potLid', 0, 0.105, 0.02]], heard: [[0.44, 'potLid']],
    })
    if (e.soup > 0) acts.push(pouredAway(e.soup))
    acts.push({
      name: 'ladleOn', s: 0.95, man: stay(-1.96, 0.94, 0, 0.05),
      moves: { ladle: [laid(0.16), at(0.4, -1.35, 1.46, 0.46, 0, 0, -0.5), at(0.57, -1.47, 1.7, 0.36, 0, 0, -0.54), at(0.72, -1.69, 1.6, 0.17, 0, 0, -0.62), night('ladle', 0.87)] },
      right: [[0.13, 0.89, 'ladle', -0.03, 0, 0]], heard: [[0.85, 'ladle']],
    })
  }
  if (e.tap) {
    const door = (t: number, open: number) => at(t, GAS_DOOR.x, 0, GAS_DOOR.z, 0, -open), cock = (t: number, turn: number) => at(t, GAS_TAP.x, GAS_TAP.y, GAS_TAP.z, 0, 0, turn), { open } = GAS_DOOR
    // (the door by its handle in his left hand all the way, he a step back along the counter as it comes; down in front of it, bent over, the cock's handle round in his right; the door to again. His
    // left comes to it and leaves it by way of clear air before the counter, not through its top)
    const HANDLE = [0.607, 0.622, 0.065] as const, CLEAR = [-2.1, 0.98, 0.88] as const
    acts.push({
      name: 'gasDoor', s: 0.85, man: [[0, -1.93, 0.98, 0.35, 0], [0.3, -1.93, 0.98, 0.35, 0.02], [0.85, -2.03, 1.01, 0.3, 0.04]], moves: { gasDoor: [door(0.2, 0), door(0.48, 0.85), door(0.78, open)] },
      left: [[0, 0.02, '', ...CLEAR], [0.18, 0.79, 'gasDoor', ...HANDLE]], heard: [[0.2, 'fridge', ''], [0.24, '', 'fridgeShut']],
    }, {
      name: 'gasTap', s: 1.1, man: [[0, -2.2, 1.05, 0.05, 0.1], [0.34, -2.2, 1.06, 0.05, 0.46], [0.74, -2.2, 1.06, 0.05, 0.46], [1.1, -2.2, 1.05, 0.05, 0.1]],
      moves: { gasTap: [cock(0.42, 0), cock(0.66, GAS_TAP.shut)] }, right: [[0.32, 0.76, 'gasTap', 0, -0.075, 0.02]], heard: [[0.52, 'gas']],
    }, {
      name: 'gasShut', s: 0.85, man: [[0, -2.03, 1.01, 0.3, 0.04], [0.55, -1.93, 0.98, 0.35, 0.02], [0.85, -1.93, 0.98, 0.35, 0]], moves: { gasDoor: [door(0.12, open), door(0.4, 0.85), door(0.68, 0)] },
      left: [[0.1, 0.7, 'gasDoor', ...HANDLE], [0.83, 0.85, '', ...CLEAR]], heard: [[0.67, 'fridgeShut', 'fridge']],
    })
  }
  if (e.fryer) {
    /** a basket from `a` (its rest by day) to `b`, along with the other: up off the bar's hooks, forward from under it, over the tray's rim and down on its wires */
    const over = (th: 'basketL' | 'basketR'): Row[] => {
      const a = restOf(th, false, NO_TRAY), b = restOf(th, true, NO_TRAY)
      return [day(th, 0.24), at(0.4, a[1], a[2] + 0.05, a[3]), at(0.62, a[1] + 0.02, a[2] + 0.1, a[3] + 0.015), at(1.16, b[1], b[2] + 0.055, b[3] - 0.035), at(1.36, b[1], b[2] + 0.035, b[3]), night(th, 1.56)]
    }
    acts.push({
      // (his face between their two handles, stood on the rack)
      name: 'baskets', s: 1.8, man: [[0, -0.506, 0.95, 0, 0.02], [0.5, -0.506, 0.95, 0, 0.02], [1.16, -0.19, 0.95, 0, 0], [1.8, -0.19, 0.95, 0, 0]],
      moves: { basketL: over('basketL'), basketR: over('basketR') },
      right: [[0.2, 1.6, 'basketR', 0, 0.165, 0.3135]], left: [[0.2, 1.6, 'basketL', 0, 0.165, 0.3135]], heard: [[0.28, 'baskets'], [1.53, 'baskets']],
    }, {
      // (the cover drawn out from behind the rack by its near edge, his left arm past the baskets stood on that, his right hand keeping them still, and up; taken by its grip in the other hand as it comes over the oil, let down
      // flat by its back edge first, in under the bar)
      name: 'cover', s: 2.2, man: [[0, -0.45, 0.94, 0, 0.08], [0.34, -0.45, 0.94, 0, 0.1], [1.3, -0.5, 0.95, 0, 0.04], [2.2, -0.5, 0.95, 0, 0.03]],
      moves: { cover: [day('cover', 0.34), fry(0.58, 0.29, 0.27, -0.325, 1.47), fry(0.88, 0.2, 0.36, -0.22, 1.3), fry(1.26, 0.05, 0.27, 0.02, 0.45), fry(1.56, 0.0143, 0.085, 0.025, -0.2), fry(1.74, 0.0143, 0.036, -0.0035, -0.2), night('cover', 1.93)] },
      right: [[0, 0.6, 'basketR', 0, 0.165, 0.3135], [1.1, 2.02, 'cover', 0, 0.1, 0]], left: [[0.3, 1.5, 'cover', -0.166, 0.03, -0.06]], heard: [[1.92, 'cover'], [0.36, '', 'cover']],
    })
  }
  return acts
}

// ---- gone through smoothly: a row's numbers on their way from one to the next, no further than either, still where two are the same (Fritsch and Carlson's)
/** the rows at `t` into `out` (from its 1: when's its 0) */
export function glide(rows: readonly Row[], t: number, out: number[]): number[] {
  const n = rows.length
  if (t <= rows[0][0] || n === 1) { for (let c = 1; c < rows[0].length; c++) out[c] = rows[0][c]; return out }
  if (t >= rows[n - 1][0]) { for (let c = 1; c < rows[0].length; c++) out[c] = rows[n - 1][c]; return out }
  let i = 0
  while (i < n - 2 && t >= rows[i + 1][0]) i++
  const a = rows[i], b = rows[i + 1], w = b[0] - a[0], k = (t - a[0]) / w, z = rows[i - 1], d = rows[i + 2], kk = k * k, k3 = kk * k
  for (let c = 1; c < a.length; c++) {
    const s = (b[c] - a[c]) / w, before1 = z ? (a[c] - z[c]) / (a[0] - z[0]) : 0, after = d ? (d[c] - b[c]) / (d[0] - b[0]) : 0
    const m0 = before1 * s > 0 ? (2 * before1 * s) / (before1 + s) : 0, m1 = after * s > 0 ? (2 * after * s) / (after + s) : 0
    out[c] = a[c] * (2 * k3 - 3 * kk + 1) + m0 * w * (k3 - 2 * kk + k) + b[c] * (3 * kk - 2 * k3) + m1 * w * (k3 - kk)
  }
  return out
}

/** one of them laid out in the seconds of whoever's at it */
export type CarePlan = {
  away: boolean; n: number; lasts: number
  acts: readonly (readonly [name: string, from: number, till: number])[]
  man: readonly Row[]; moves: Readonly<Record<Thing, readonly Row[]>>
  hands: readonly [right: readonly Hold[], left: readonly Hold[]]
  /** what's heard, each as he comes to it */
  heard: readonly (readonly [t: number, sound: CareSound])[]
  /** the bundle, from the board to his back; the water, poured out of the bowl (or up into it): from when till when */
  back: readonly [number, number]; pours: readonly [number, number]
  /** (item 1989) the pot and the fryer seen to in it as well; when the pot's gas is turned off, from when till when what's left in it runs out over its lip (never: a day hence) */
  ends: Ends; gas: number; soup: readonly [number, number]
  /** (item 2003) when the cock in the soup's cupboard is turned (never); and whether that's all there is to it, nothing of the counter's own in it: opened again in the open shop */
  cock: number; aside: boolean
  /** from when till when of it he's at the pot, at the fryer (never) */
  pot: readonly [number, number]; fryer: readonly [number, number]
}
/** a step or two along the counter from one of its places to the next (its measure, a second); no shorter than */
const STEP = 1.9, STEP_LEAST = 0.24

/** the counter put away (`away`), with `n` rice balls left in the case, or set out. `tray`: where they stand in it; `ends`: what there is to see to at the pot and the fryer after it (setting out,
 * before it) */
export function carePlan(away: boolean, n: number, tray: TrayPlaces, ends: Ends = NO_ENDS): CarePlan {
  const left = away ? Math.max(0, Math.min(3, Math.floor(n))) : 0, e = away ? ends : { ...ends, soup: 0, rests: 0 }
  return laidOut(away, left, tray, [...actsOf(left, tray, !away), ...endsOf(e)], e)
}
/** the fryer's cover (`fryer`) or the pot's lid and ladle by themselves, with nobody at them: off by a click of the player's in the shut shop, on again; the same ways they go in his hands */
export const endPlan = (fryer: boolean, away: boolean): CarePlan => {
  const e: Ends = { ...NO_ENDS, pot: !fryer, fryer }
  return laidOut(away, 0, NO_TRAY, endsOf(e), e)
}
/** (item 2003) only the gas opened again at the cock in the soup's cupboard, in the open shop: somebody's shut it. Its door standing open already (`ajar`), only to be shut after */
export const tapPlan = (ajar: boolean): CarePlan => {
  const e: Ends = { ...NO_ENDS, tap: true }
  return { ...laidOut(false, 0, NO_TRAY, endsOf(e).filter((a) => !ajar || a.name !== 'gasShut'), e), aside: true }
}
/** those acts one after another, a step or two from each to the next */
function laidOut(away: boolean, n: number, tray: TrayPlaces, list: Act[], ends: Ends): CarePlan {
  const acts: [string, number, number][] = [], man: Row[] = [], moves = {} as Record<Thing, Row[]>, right: Hold[] = [], leftHand: Hold[] = [], heard: [number, CareSound][] = []
  for (const th of [...THINGS, ...ELSEWHERE]) moves[th] = [restOf(th, false, tray)]
  // (nothing tied up, no soup left: never; `spun`: whole turns he's come round by then)
  let t = 0, back: [number, number] = [1e9, 1e9 + 1], pours: [number, number] = [1e9, 1e9 + 1], gas = 1e9, soup: [number, number] = [1e9, 1e9 + 1], pot: [number, number] = [1e9, 1e9 + 1], fryer: [number, number] = [1e9, 1e9 + 1], spun = 0, cock = 1e9
  for (const a of list) {
    const was = man[man.length - 1], first = a.man[0]
    if (was) {
      spun = Math.round((was[3] - first[3]) / (2 * Math.PI)) * 2 * Math.PI
      const d = Math.hypot(first[1] - was[1], first[2] - was[2]), turn = Math.abs(first[3] + spun - was[3])
      if (d > 0.02 || turn > 0.05) { t += Math.max(STEP_LEAST, d / STEP); }
      // (the oil too hot yet for its cover: he stands by it, looking at its thermometer, till it's not)
      if (a.name === 'cover') t = Math.max(t, ends.rests)
    }
    acts.push([a.name, t, t + a.s])
    const stood = (r: Row, at: number): Row => [at, r[1], r[2], r[3] + spun, r[4]]
    for (const r of a.man) man.push(stood(r, r[0] + t))
    if (a.man[a.man.length - 1][0] < a.s) man.push(stood(a.man[a.man.length - 1], a.s + t))
    for (const [th, rows] of Object.entries(a.moves) as [Thing, Row[]][]) for (const r of rows) moves[th].push([r[0] + t, ...r.slice(1)])
    const moved = (h: Hold): Hold => [h[0] + t, h[1] + t, ...h.slice(2)] as unknown as Hold
    for (const h of a.right ?? []) right.push(moved(h))
    for (const h of a.left ?? []) leftHand.push(moved(h))
    for (const [when, s, b] of a.heard ?? []) { const what = away ? s : b ?? s; if (what) heard.push([when + t, what]) }
    if (a.name === 'sling') back = [t + 0.66, t + 1.03]
    if (a.name === 'water') pours = [t + 1.44, t + 1.74]
    if (a.name === 'gas') gas = t + 0.3
    if (a.name === 'soup') soup = [t + runsFrom(ends.soup), t + RUNS_OUT]
    if (a.name === 'ladleOut') pot = [t, t + a.s]
    if (a.name === 'ladleOn') pot[1] = t + a.s
    if (a.name === 'baskets') fryer = [t, t + a.s]
    if (a.name === 'cover') fryer[1] = t + a.s
    if (a.name === 'gasTap') cock = t + 0.54
    t += a.s
  }
  const lasts = t
  // (set out: all of it back to front)
  if (!away) { for (const h of heard) h[0] = lasts - h[0]; if (cock < lasts) cock = lasts - cock }
  heard.sort((a, b) => a[0] - b[0])
  return { away, n, lasts, acts, man, moves, hands: [right, leftHand], heard, back, pours, ends, gas, soup, pot, fryer, cock, aside: false }
}
/** when in the plan it is `t` seconds into it: on from its beginning, or, setting out, back from its end */
export const planTime = (p: CarePlan, t: number) => { const c = Math.max(0, Math.min(p.lasts, t)); return p.away ? c : p.lasts - c }
/** (item 1989) how the pot, or the fryer, is by then: as by day (0), shut for the night (1), or he's at it (between them) */
export function endBy(p: CarePlan, t: number, which: 'pot' | 'fryer') { const u = planTime(p, t), [from, till] = p[which]; return u <= from ? 0 : u >= till ? 1 : 0.5 }
/** which of it he's at (none: a step or two along to the next), and how far through it (0..1) */
export function careAct(p: CarePlan, t: number, out: { name: string; k: number }) {
  const u = planTime(p, t)
  out.name = ''; out.k = 0
  for (const [name, a, b] of p.acts) if (u >= a && u <= b) { out.name = name; out.k = p.away ? (u - a) / (b - a) : (b - u) / (b - a) }
  return out
}

// ---- where his hands are
/** a place on a thing (its pose's row) in the counter's frame, into `out` */
export function onThing(row: readonly number[], x: number, y: number, z: number, out: number[]): number[] {
  const [, px, py, pz, rx, ry, rz] = row, cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz)
  // (its z's turn, then its x's, then its y's: as an Euler 'YXZ' has it)
  const x1 = x * cz - y * sz, y1 = x * sz + y * cz, y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx
  out[0] = px + x1 * cy + z2 * sy; out[1] = py + y2; out[2] = pz - x1 * sy + z2 * cy
  return out
}
const ROW = [0, 0, 0, 0, 0, 0, 0, 1], A = [0, 0, 0], B = [0, 0, 0], HIM = [0, 0, 0, 0, 0]
/** a hold's place at `t` of the plan's */
function holdAt(p: CarePlan, h: Hold, t: number, out: number[]) {
  const k = h[6] === undefined ? 0 : ease((t - h[0]) / (h[1] - h[0])), x = h[3] + ((h[6] ?? h[3]) - h[3]) * k, y = h[4] + ((h[7] ?? h[4]) - h[4]) * k, z = h[5] + ((h[8] ?? h[5]) - h[5]) * k
  if (!h[2]) { out[0] = x; out[1] = y; out[2] = z; return out }
  return onThing(glide(p.moves[h[2]], t, ROW), x, y, z, out)
}
/** a hand with nothing to do for longer than this (s) is at his side meanwhile, so long going there and coming back */
const IDLE = 1.1, GOES = 0.42
/** at his side: so far out, so high, so far before him */
const SIDE = [0.5, 0.56, 0.12] as const
const beside = (him: Row, right: boolean, out: number[]) => { const [x, y, z] = before(him, right ? SIDE[0] : -SIDE[0], SIDE[1], SIDE[2]); out[0] = x; out[1] = y; out[2] = z; return out }
/** a hand from his side, him at `him`, `k` of the way to a place at the counter: up over its edge first, then in over it (the other way coming back), into `out` */
export function fromSide(him: Row, right: boolean, to: readonly number[], k: number, out: number[]): number[] {
  const up = ease(k / 0.6), over = ease((k - 0.3) / 0.7)
  beside(him, right, out)
  out[0] += (to[0] - out[0]) * over; out[1] += (to[1] - out[1]) * up; out[2] += (to[2] - out[2]) * over
  return out
}
/** one of his hands `t` seconds into it (the counter's frame), into `out` */
export function careHand(p: CarePlan, t: number, right: boolean, out: number[]): number[] {
  const u = planTime(p, t), holds = p.hands[right ? 0 : 1]
  let was: Hold | null = null, next: Hold | null = null
  for (const h of holds) { if (u >= h[0] && u <= h[1]) return holdAt(p, h, u, out); if (h[1] < u) was = h; else if (!next && h[0] > u) next = h }
  const a = was ? was[1] : -1e3, b = next ? next[0] : 1e4, gap = b - a
  if (gap <= IDLE && was && next) {
    const k = ease((u - a) / gap)
    holdAt(p, was, a, A); holdAt(p, next, b, B)
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2])
    for (let i = 0; i < 3; i++) out[i] = A[i] + (B[i] - A[i]) * k
    out[1] += Math.min(0.2, d * 0.25) * Math.sin(Math.PI * k)
    return out
  }
  glide(p.man, u, HIM)
  const off = was ? 1 - (u - a) / GOES : 0, on = next ? 1 - (b - u) / GOES : 0, h = off > 0 ? was! : next!, k = Math.max(off, on)
  return k > 0 ? fromSide(HIM, right, holdAt(p, h, off > 0 ? a : b, A), k, out) : beside(HIM, right, out)
}
/** where a thing is `t` seconds into it, into `out` (a row; its 0 left as it is) */
export const careThing = (p: CarePlan, t: number, thing: Thing, out: number[]) => glide(p.moves[thing], planTime(p, t), out)
/** where he stands, how he's turned and bent over (a row: 1 along, 2 out, 3 turned, 4 bent) */
export const careMan = (p: CarePlan, t: number, out: number[]) => glide(p.man, planTime(p, t), out)
/** how far the bundle's onto his back (0..1); the bowl's water (0..1), and how hard it's running out of it */
export const careBack = (p: CarePlan, t: number) => ease((t - p.back[0]) / (p.back[1] - p.back[0]))
export const careWater = (p: CarePlan, t: number) => 1 - ease((planTime(p, t) - p.pours[0]) / (p.pours[1] - p.pours[0]))
export const carePours = (p: CarePlan, t: number) => { const k = (t - p.pours[0]) / (p.pours[1] - p.pours[0] + 0.12); return p.away && k > 0 && k < 1 ? Math.min(1, 6 * k, 3 * (1 - k)) : 0 }
/** (item 1989) how much of the soup's been poured out of the pot by then (0..1) */
const soupOut = (p: CarePlan, t: number) => Math.max(0, Math.min(1, (t - p.soup[0]) / (p.soup[1] - p.soup[0])))
export const careSoupLeft = (p: CarePlan, t: number) => 1 - soupOut(p, t) ** 1.2
/** and how hard it's running (0..1): little of it, the thinner it comes; a last thread at the end */
export function careSoupRuns(p: CarePlan, t: number) {
  const k = soupOut(p, t)
  return k > 0 && k < 1 ? Math.min(1, 5 * k, 0.15 + 2.2 * (1 - k)) * Math.min(1, 0.45 + Math.min(1, p.ends.soup / 12) * 0.7) : 0
}
