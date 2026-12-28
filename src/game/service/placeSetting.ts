/**
 * What stands at a customer's place on the counter, and how much room each takes (item 1689, the owner's 「注意不穿模型」: a customer's can
 * stood on the long plate's edge, another against the soy dish; the can 1.1 cm off the long plate's end and, with a bowl of miso soup set,
 * 2.8 cm into it). From the place's middle on the counter's line: `along` + toward the customer's left as they sit, `lay` + toward the cook
 * (bar.ts's PLACE). Each thing's room measured off its model: the plates plateSize's PLATE_DIMS and their ink round them (PLATE_INK), their
 * corners rounded; the soup bowl 0.112 across (stoveFood.glb's SoupBowl), the soy dish 0.0904 (barSetting.glb's BarSoyDishBody), a can 0.0732
 * (its lid, dining/bottles), the widest drink stood at a place 0.09 (as the sake's spot keeps clear of it), its cup 0.064, a bowl of rice
 * 0.105, a tokkuri 0.08 and its cup 0.06; the dishes from the stove in a row in front (guestbar/service's DISH_*: a round plate 0.138 across,
 * the omurice's oval 0.2025 by 0.1425).
 * (item 1831: laid out again round the bigger plates, the wide platter 0.41 by 0.245 the biggest: the soup and the soy dish out past its rounded
 * far corners, the drink past its end, the dishes' row and the sake further out)
 */
import { PLATE_DIMS, PLATE_ROUND, type PlateKind } from './plateSize'

/** how far apart any two things at a place stand at the least (m) */
export const SETTING_GAP = 0.01
/** each round thing's half width (m) */
export const SETTING_R = { soup: 0.056, soy: 0.0452, drink: 0.045, cup: 0.032, rice: 0.0525, sake: 0.04, sakeCup: 0.03 } as const
/** how far a plate's ink outline is out from its edge (m; guestbar/plates) */
export const PLATE_INK = 0.002
/**
 * Where each stands (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」: what's taken up again and again before the customer, a short arm away, and what's only dipped in or had once behind it): the soy
 * dish at the plate's end on the customer's left (`sauce`: its offset along is sauceSide's, one side or the other), the soup bowl by its other end, its near corner (both hands go round it); the drink before the soup, level with their
 * chopsticks' rest, a sake's or beer's cup beside it, in toward the middle (`cup`: from the drink, toward the outside along); a tokkuri of sake where the drink is on the other side, before the
 * soy dish, its cup beside it, further out. (Until then the soy and the soup were behind the plate's corners at lay 0.19, the drink at its end at 0.07: a customer was half over their plate for
 * every sip.) Before item 1689 the soup stood at lay 0.13 and the drink at (-0.2, 0.08), 6.5 cm
 * apart (their rounds 9.3), and the cup 7 cm in front of the drink, in the dishes' row.
 */
export const SETTING = {
  plate: 0.0375,
  chop: -0.135,
  /** along (on its own side: sauceSide), lay */
  sauce: [0.2625, -0.01] as const,
  /** along (on the other side), lay */
  soup: [0.275, -0.075] as const,
  /** along (on the soup's side), lay */
  drink: [0.262, -0.187] as const,
  /** from the drink: further out along, lay */
  cup: [-0.085, 0] as const,
  /** (item 1947) where a bottle's held before its customer as they open it, over the bar this side of their chopsticks: along (on the soup's side), lay */
  open: [0.04, -0.23] as const,
  /** along (on the soy's side), lay; and its cup from it */
  sake: [0.262, -0.187] as const,
  sakeCup: [0.08, 0] as const,
}
/** the dishes from the stove: the first this far out either side of the place's middle, their row this far in (guestbar/service; item 2012: behind the soup, their chopsticks or their spoon as long again as
 * their arm; it was before it at -0.06, the soup behind out of their hands' way) */
export const DISH_ROW = { along: 0.286, lay: 0.063, halfRound: 0.069, halfOval: (0.27 * 0.75) / 2, halfOvalWide: (0.19 * 0.75) / 2 } as const

/** where the drink and its cup stand (along, lay), the soy dish `soySide` (+1: on the customer's left, as at most places; -1 by a gate) */
export function drinkSpots(soySide: number) {
  const s = soySide < 0 ? 1 : -1
  const drink = [s * SETTING.drink[0], SETTING.drink[1]] as const
  const cup = [drink[0] + s * SETTING.cup[0], drink[1] + SETTING.cup[1]] as const
  return { drink, cup }
}
/** where the soup bowl stands (along, lay), the soy dish's side given (sauceSide's offset, or its sign) */
export const soupSpot = (soySide: number) => [(soySide < 0 ? 1 : -1) * SETTING.soup[0], SETTING.soup[1]] as const
/** where a tokkuri of sake and its cup stand (along, lay): where the drink does, on the soy's side; or, that taken, before the dishes'
 * row on either side */
export function sakeSpots(soySide: number) {
  const s = soySide < 0 ? -1 : 1, { sake, sakeCup } = SETTING
  const at = (a: number, l: number, ca: number, cl: number) => ({ sake: [a, l] as const, cup: [a + ca, l + cl] as const })
  return [at(s * sake[0], sake[1], s * sakeCup[0], sakeCup[1]), at(s * 0.26, -0.185, -s * 0.085, 0), at(-s * 0.26, -0.185, s * 0.085, 0)]
}
/**
 * Where a bowl of rice is set (along, lay), the first that's clear: in front of the plate, on the customer's left (the soy's side, as rice is
 * laid), nearer them the deeper their plate is (`kind`), or on their right. (Item 2012: past the end of their chopsticks where it's level with them)
 */
const RICE_AT: Record<PlateKind, readonly [number, number]> = { mame: [0.13, -0.05], round: [0.15, -0.06], long: [0.16, -0.105], wide: [0.16, -0.155] }
export function riceSpots(kind: PlateKind, soySide: number): (readonly [number, number])[] {
  const s = soySide < 0 ? -1 : 1, [a, l] = RICE_AT[kind]
  return [[s * a, l], [-s * a, l], [s * a, l - 0.02], [0, l - 0.03], [s * 0.2, l - 0.02], [-s * 0.2, l - 0.02]]
}

/**
 * (item 1965) the little waste basket two places share (blender/tablebasket.py, its ink with it): how wide it is `h` up from the counter: narrow at its foot, out to its mouth, its
 * rim's binding the widest. A soup bowl or a soy dish beside it comes in under its mouth
 */
export const basketR = (h: number) => (h >= 0.0915 ? 0.0756 : 0.0605 + 0.0105 * Math.max(0, h / 0.0915))
/** how high each thing at a place stands beside it (m): the soup bowl's rim, the soy dish's, a stove dish's (no higher than this); the drink and the cups higher than the basket */
export const SETTING_H = { soup: 0.0523, soy: 0.0188, dish: 0.05 } as const

type Round = { at: readonly [number, number]; r: number }
/** `round`: its corners' radius */
type Rect = { at: readonly [number, number]; half: readonly [number, number]; round?: number }
/** how far apart a round thing and another round or a rectangle lying along the counter are at their nearest (negative: into each other) */
export function gapBetween(a: Round, b: Round | Rect): number {
  if ('r' in b) return Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) - a.r - b.r
  // (a rectangle's, its corners rounded, by how far the round's middle is from it: below 0 within it)
  const c = b.round ?? 0, qa = Math.abs(a.at[0] - b.at[0]) - (b.half[0] - c), ql = Math.abs(a.at[1] - b.at[1]) - (b.half[1] - c)
  return Math.hypot(Math.max(qa, 0), Math.max(ql, 0)) + Math.min(Math.max(qa, ql), 0) - c - a.r
}
/** a place's chopsticks across their rest as they lie before its plate, the rest's outer end with them (along the counter; edit.ts's BASES, barTableware): a little to the drink's side of its middle */
export const chopsShape = (soySide: number): Rect => ({ at: [(soySide < 0 ? 1 : -1) * 0.0125, SETTING.chop], half: [0.11, 0.012] })
/** a plate as it lies at a place (along the counter), its ink round it */
export const plateShape = (kind: PlateKind): Rect => ({ at: [0, SETTING.plate], half: [PLATE_DIMS[kind].l / 2 + PLATE_INK, PLATE_DIMS[kind].w / 2 + PLATE_INK], round: PLATE_ROUND[kind] + PLATE_INK })
/** the first dish from the stove `side` of the place (+1 the customer's left) as it stands: a round plate, or the omurice's oval */
export const dishShape = (side: number, oval = false): Rect => {
  const { along, lay, halfRound, halfOval, halfOvalWide } = DISH_ROW
  return oval ? { at: [side * (along - halfRound + halfOval), lay], half: [halfOval, halfOvalWide], round: halfOvalWide } : { at: [side * along, lay], half: [halfRound, halfRound], round: halfRound }
}
/**
 * The rest of a place's things the drink and its cup have to keep clear of, `soySide` as drinkSpots': the plate (each kind), the soy dish, the
 * soup bowl, and the first dish from the stove, on the drink's side (a round plate, or the omurice's longer oval; one a customer: kitchen/
 * station's sideAllowed).
 */
export function placeThings(soySide: number): { name: string; shape: Round | Rect }[] {
  const s = soySide < 0 ? -1 : 1
  return [
    ...(['long', 'round', 'mame', 'wide'] as const).map((k) => ({ name: `${k} plate`, shape: plateShape(k) })),
    { name: 'soy dish', shape: { at: [s * SETTING.sauce[0], SETTING.sauce[1]], r: SETTING_R.soy } },
    { name: 'soup bowl', shape: { at: soupSpot(soySide), r: SETTING_R.soup } },
    { name: 'dish (round)', shape: dishShape(-s) },
    { name: 'dish (omurice)', shape: dishShape(-s, true) },
  ]
}

/** (item 1961) a pupil's exercise book folded over on itself, as it lies beside the plate they've eaten off: a page's half width and height, its middle this far out and in */
export const BOOK_BESIDE = { along: 0.21, lay: -0.132, half: [0.064, 0.089] } as const
/**
 * Which side of their plate there's room for it with the meal's things still there (+1 the customer's left, -1 their right; 0 neither): on the right, the hand that writes, if it's
 * free. The rice was on the soy's side, a dish from the stove on the other (item 2012: and what they drink there before it); past the ends of the widest plate there's no room at all
 */
export function roomBeside(kind: PlateKind, soySide: number, rice: boolean, dish: boolean, drink = false): 1 | -1 | 0 {
  const plate = plateShape(kind), { along, lay, half } = BOOK_BESIDE
  if (Math.abs(along - plate.at[0]) < half[0] + plate.half[0] && Math.abs(lay - plate.at[1]) < half[1] + plate.half[1]) return 0
  const s = soySide < 0 ? -1 : 1, free = (side: 1 | -1) => (side === s ? !rice : !dish && !drink)
  return free(-1) ? -1 : free(1) ? 1 : 0
}

/**
 * An offset from a plate's middle, as it lies on the counter (the bar's frame), put into the plate's own (item 1689): what's left with a
 * dirty plate (its customer's empty, their tissue) is drawn inside the plate's group, which is turned (yaw about up, three's rotation.y) to
 * lie along their counter; given in the counter's frame it was turned with it, 36° at the first counter's places and 126° at the side
 * counter's, the can 13 and 36 cm from where it stood (by the soy dish at the side counter).
 */
export function toPlateFrame(x: number, z: number, yaw: number): [number, number] {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return [x * c - z * s, x * s + z * c]
}
/** the other way: an offset in a plate's own frame, as it lies turned `yaw` (three's rotation.y) */
export function fromPlateFrame(x: number, z: number, yaw: number): [number, number] {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return [x * c + z * s, -x * s + z * c]
}
