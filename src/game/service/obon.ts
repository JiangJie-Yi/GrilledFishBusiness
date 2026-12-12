/**
 * The floor servers' tray, an oblong lacquered お盆 (item 1420, found measuring item 1392's trays): the round tray it was had its inside 7.7 cm
 * across from its middle, and a meal's rice and soup bowls were put 11 cm either side of it, wholly off it in the air; a 30 cm long plate
 * lay over a tray 16.5 cm across. Now a 尺二 (36 by 26 cm), as an izakaya carries a set meal out on: whatever's on it lies on its floor,
 * inside its rim, nothing over anything else. Where each thing goes, from its middle: `s` across it (to the server's right), `fw` out along it
 * (away from them), the bar's metres. A plate lies with its long side across it, as it's set down before its customer along the counter.
 */
import { PLATE_DIMS, type PlateKind } from './plateSize'

/** the tray as it's drawn, in the staff figure's own frame (scene/people/StaffFigure, drawn at the shop's STAFF_SCALE, 0.82): across it
 * (`w`, across the server carrying it) and out along it (`d`), its corners' radius, how thick its floor and its rim are */
export const OBON_FIG = { w: 0.44, d: 0.32, corner: 0.035, t: 0.006 }
/** its outside and its floor inside the rim, in the bar's metres (OBON_FIG at the staff's scale) */
export const OBON_OUT = { w: 0.362, d: 0.263 }
export const OBON_IN = { w: 0.352, d: 0.253 }
/** how near its rim, and each other, what's on it comes at the closest */
export const OBON_EDGE = 0.004
/** the bowls across their rims (blender/sidebowls.py: the rice's chawan 0.0525 round at the most, the soup's wan 0.0505) */
export const BOWL_ACROSS = { rice: 0.105, soup: 0.101 }
/** the kitchen's dishes as they lie on the tray (blender/stovefood.py at Stove's DISH_SCALE 0.75): the round plate across; the omurice's oval
 * plate, turned on the tray to lie out along it (Stove's DISH_TRAY_TURN), across and out; the egg-drop soup's bowl across */
export const DISH_ACROSS = { plate: 0.138, omurice: [0.1425, 0.2025] as const, bowl: 0.084 }
/** how many customers' bowls or dishes a server takes out at once (staffPoses' TRAY_SETS) */
export const OBON_SETS = 2

export type OnObon = { s: number; fw: number }

/** a plate as it lies on the tray, its long side across it: [across, out] */
export const plateLies = (kind: PlateKind): [number, number] => [PLATE_DIMS[kind].l, PLATE_DIMS[kind].w]

/** a meal's plate going out with its bowls (item 207), and the plates cleared off the bar (a stack): on the far part, its middle this far out
 * (the round plate the deepest, 13 cm: the same spot for every kind, a stack of them together) */
export const PLATE_FW = OBON_IN.d / 2 - PLATE_DIMS.round.w / 2 - OBON_EDGE
/** and a plate going out alone: in the middle */
export const plateSpot = (withBowls: boolean): OnObon => ({ s: 0, fw: withBowls ? PLATE_FW : 0 })

/** a meal's bowls with its plate, and those cleared (nested, rice in rice, soup in soup): on the near part, the rice on the left, the soup on
 * the right (as the customer has them) */
export const BOWL_WITH = { s: 0.07, fw: -(OBON_IN.d / 2 - BOWL_ACROSS.rice / 2 - OBON_EDGE) }
export const bowlWithPlate = (kind: 'rice' | 'soup'): OnObon => ({ s: kind === 'rice' ? -BOWL_WITH.s : BOWL_WITH.s, fw: BOWL_WITH.fw })

/** a kitchen dish ready at the counter going out with a customer's plate (as their bowls do, item 207), which way across it (`across`) and
 * out along it (`out`) it lies (the omurice's oval turned out along the tray, as DISH_TRAY_TURN has it) */
export type DishKind = 'plate' | 'omurice' | 'bowl'
const dishLies = (d: DishKind): [number, number] => (d === 'plate' ? [DISH_ACROSS.plate, DISH_ACROSS.plate] : d === 'bowl' ? [DISH_ACROSS.bowl, DISH_ACROSS.bowl] : [DISH_ACROSS.omurice[0], DISH_ACROSS.omurice[1]])
/** the two side by side across the tray (the plate on the left), or the plate on the far part and the dish before it; null when they
 * won't both go on it (the long plate's 30 cm across and a dish 14 cm out: the long plate's taken out first, the dish on a trip of its
 * own) */
export function withDish(kind: PlateKind, dish: DishKind): { plate: OnObon; dish: OnObon } | null {
  const [pa, po] = plateLies(kind), [da, dout] = dishLies(dish), gap = 0.01
  if (pa + gap + da <= OBON_IN.w - 2 * OBON_EDGE) {
    const all = pa + gap + da
    return { plate: { s: -all / 2 + pa / 2, fw: 0 }, dish: { s: all / 2 - da / 2, fw: 0 } }
  }
  if (po + gap + dout <= OBON_IN.d - 2 * OBON_EDGE) {
    const all = po + gap + dout
    return { plate: { s: 0, fw: all / 2 - po / 2 }, dish: { s: 0, fw: -all / 2 + dout / 2 } }
  }
  return null
}

/** bowls (or a kitchen dish) taken out on their own: one customer's across the middle, the rice on the left and the soup on the right, a
 * dish in the middle; two customers' a half of the tray each (the first's on the left), the rice beyond the soup, a dish in its half's middle */
export const SET_SIDE = 0.06, SET_HALF = OBON_IN.w / 4, SET_FW = 0.065
export function setSpot(kind: 'rice' | 'soup' | 'dish', nth: number, sets: number): OnObon {
  if (sets <= 1) return { s: kind === 'dish' ? 0 : kind === 'rice' ? -SET_SIDE : SET_SIDE, fw: 0 }
  const s = (nth === 0 ? -1 : 1) * SET_HALF
  return { s, fw: kind === 'dish' ? 0 : kind === 'rice' ? SET_FW : -SET_FW }
}

/** how far something `s` across it and `fw` out along it from its middle is from its outside's edge (0 over it) */
export const offObon = (s: number, fw: number) => Math.hypot(Math.max(0, Math.abs(s) - OBON_OUT.w / 2), Math.max(0, Math.abs(fw) - OBON_OUT.d / 2))

/** the pairs cleared (and the washed ones carried back): lying out along it by its short ends' insides, clear of the plates (the long one 30
 * cm across, to 15 cm either side of its middle) and the bowls, the first on the right; a third and fourth on those. `s` the pair's middle
 * line (its two sticks 7.5 mm either side, 6.8 mm thick) */
export const PAIR_SIDE = OBON_IN.w / 2 - 0.002 - 0.0109
export const pairSpot = (k: number) => ({ s: (k % 2 === 0 ? 1 : -1) * PAIR_SIDE, fw: 0, layer: Math.floor(k / 2) })
/** the washed renge carried back to the cabinet: lying across it beyond the bowls, one behind another (each 12.4 cm long, 3.4 cm across its
 * bowl); its middle */
export const homeRengeSpot = (k: number): OnObon => ({ s: 0, fw: 0.03 + 0.0365 * k })

/**
 * (item 1406's tray put down on the counter beside a place as it's cleared) where its middle goes, from the place's middle on the counter's
 * line (`along` it, + the way `side` says; `lay`, + toward the cook), lying square to the counter, its long side along it. Half way between
 * this place's paper and the next one's; in the gap between them, its near edge in a little from the counter's, where that's room enough
 * for it; where it isn't, out before the papers, its far edge just short of theirs (a few centimetres of it out over the counter's edge
 * then, as a tray's put down at a crowded counter). `pitch`: how far the next place along that side is (null: none, the end of the
 * counter); `edge`: where the counter's top begins from the place's middle (lay); the papers: across `paper` (from the place's middle
 * along, its two ends) and their near edge (`paperNear`, lay)
 */
export const PUT_EDGE_IN = 0.015, PUT_CLEAR = 0.005
export function obonDown(side: 1 | -1, pitch: number | null, edge: number, paper: readonly [number, number], paperNear: number) {
  const mine = side > 0 ? paper[1] : -paper[0], theirs = pitch === null ? Infinity : pitch - (side > 0 ? -paper[0] : paper[1])
  const along = pitch === null ? mine + PUT_CLEAR + OBON_OUT.w / 2 : (mine + theirs) / 2
  const fits = theirs - mine >= OBON_OUT.w + 2 * PUT_CLEAR
  const lay = fits ? edge + PUT_EDGE_IN + OBON_OUT.d / 2 : paperNear - PUT_CLEAR - OBON_OUT.d / 2
  return { along: side * along, lay, over: Math.max(0, edge - (lay - OBON_OUT.d / 2)) }
}

/** what a server's taking out to the bar at once: each customer's set of bowls (their rice, their soup), a dish from the stove or the fryer,
 * whether it goes with their food's plate */
export type Load = { rice: boolean; soup: boolean; dish?: string; with?: boolean }
/**
 * (item 1595, the owner's 「我發現有人單點白飯，外場還用托盤端過去」) how a server takes it out: a single bowl and nothing else (one customer's
 * rice, or their soup) in their hands, as a real server does, one hand under its foot and the other steadying it at its side; two things
 * or more (both a customer's bowls, two customers', a dish, the plate they go out with) on the tray.
 */
export function carriedBy(load: readonly Load[]): 'hand' | 'tray' {
  let n = 0
  for (const b of load) {
    if (b.dish || b.with) return 'tray'
    n += (b.rice ? 1 : 0) + (b.soup ? 1 : 0)
  }
  return n === 1 ? 'hand' : 'tray'
}
