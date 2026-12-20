/**
 * What stands at a customer's place on the counter, and how much room each takes (item 1689, the owner's 「注意不穿模型」: a customer's can
 * stood on the long plate's edge, another against the soy dish; the can 1.1 cm off the long plate's end and, with a bowl of miso soup set,
 * 2.8 cm into it). From the place's middle on the counter's line: `along` + toward the customer's left as they sit, `lay` + toward the cook
 * (bar.ts's PLACE). Each thing's room measured off its model: the long plate 0.30 by 0.115 (longPlate.glb; its ink outline 1.2% longer), the
 * soup bowl 0.112 across (stoveFood.glb's SoupBowl), the soy dish 0.0904 (barSetting.glb's BarSoyDishBody), a can 0.0732 (its lid,
 * dining/bottles), the widest drink stood at a place 0.09 (as the sake's spot keeps clear of it), its cup 0.064; the dishes from the stove in
 * a row in front (guestbar/service's DISH_*: a round plate 0.138 across, the omurice's oval 0.2025 by 0.1425).
 */
import { PLATE_DIMS } from './plateSize'

/** how far apart any two things at a place stand at the least (m) */
export const SETTING_GAP = 0.01
/** each round thing's half width (m) */
export const SETTING_R = { soup: 0.056, soy: 0.0452, drink: 0.045, cup: 0.032 } as const
/**
 * Where each stands: the soy dish behind on the customer's left (`soy`: its offset along is sauceSide's, ±0.21); the soup bowl behind on the
 * other side, out past the plate's end and back toward the lip (its face at lay 0.25), clear of the drink; the drink beside the long plate's
 * end on the soup's side, in front of the soup and behind the dishes' row; a sake's or beer's cup beside it, further out (`cup`: from the
 * drink, toward the outside along). Before item 1689 the soup stood at lay 0.13 and the drink at (-0.2, 0.08), 6.5 cm apart (their rounds
 * 9.3), and the cup 7 cm in front of the drink, in the dishes' row.
 */
export const SETTING = {
  plate: 0.04,
  chop: -0.135,
  sauce: [0.21, 0.13] as const,
  /** along: this many times the soy's offset, on the other side; lay */
  soup: [-1.15, 0.18] as const,
  /** along (on the soup's side: its sign the soup's), lay */
  drink: [0.215, 0.07] as const,
  /** from the drink: further out along, lay */
  cup: [0.08, -0.01] as const,
}
/** the dishes from the stove: the first this far out either side of the place's middle, their row this far in front (guestbar/service) */
export const DISH_ROW = { along: 0.24, lay: -0.06, halfRound: 0.069, halfOval: (0.27 * 0.75) / 2, halfOvalWide: (0.19 * 0.75) / 2 } as const

/** where the drink and its cup stand (along, lay), the soy dish `soySide` (+1: on the customer's left, as at most places; -1 by a gate) */
export function drinkSpots(soySide: number) {
  const s = soySide < 0 ? 1 : -1
  const drink = [s * SETTING.drink[0], SETTING.drink[1]] as const
  const cup = [drink[0] + s * SETTING.cup[0], drink[1] + SETTING.cup[1]] as const
  return { drink, cup }
}
/** where the soup bowl stands (along, lay), the soy dish's offset along given (sauceSide's ±0.21) */
export const soupSpot = (soyAlong: number) => [SETTING.soup[0] * soyAlong, SETTING.soup[1]] as const

type Round = { at: readonly [number, number]; r: number }
type Rect = { at: readonly [number, number]; half: readonly [number, number] }
/** how far apart a round thing and another round or a rectangle lying along the counter are at their nearest (negative: into each other) */
export function gapBetween(a: Round, b: Round | Rect): number {
  if ('r' in b) return Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) - a.r - b.r
  const da = Math.max(0, Math.abs(a.at[0] - b.at[0]) - b.half[0]), dl = Math.max(0, Math.abs(a.at[1] - b.at[1]) - b.half[1])
  if (da === 0 && dl === 0) return -a.r - Math.min(b.half[0] - Math.abs(a.at[0] - b.at[0]), b.half[1] - Math.abs(a.at[1] - b.at[1]))
  return Math.hypot(da, dl) - a.r
}
/**
 * The rest of a place's things the drink and its cup have to keep clear of, `soySide` as drinkSpots': the long plate (the biggest, its ink
 * outline round it), the soy dish, the soup bowl, and the first dish from the stove on the drink's side (a round plate, or the omurice's
 * longer oval) and the next on the soy's side.
 */
export function placeThings(soySide: number): { name: string; shape: Round | Rect }[] {
  const soyAlong = (soySide < 0 ? -1 : 1) * SETTING.sauce[0], out = soySide < 0 ? 1 : -1
  const L = PLATE_DIMS.long, ink = 1.012
  const firstRound = DISH_ROW.along, firstOval = DISH_ROW.along - DISH_ROW.halfRound + DISH_ROW.halfOval
  return [
    { name: 'long plate', shape: { at: [0, SETTING.plate], half: [(L.l * ink) / 2, (L.w * 1.03) / 2] } },
    { name: 'soy dish', shape: { at: [soyAlong, SETTING.sauce[1]], r: SETTING_R.soy } },
    { name: 'soup bowl', shape: { at: soupSpot(soyAlong), r: SETTING_R.soup } },
    { name: 'dish (round)', shape: { at: [out * firstRound, DISH_ROW.lay], half: [DISH_ROW.halfRound, DISH_ROW.halfRound] } },
    { name: 'dish (omurice)', shape: { at: [out * firstOval, DISH_ROW.lay], half: [DISH_ROW.halfOval, DISH_ROW.halfOvalWide] } },
    { name: 'dish on the soy side', shape: { at: [-out * firstRound, DISH_ROW.lay], half: [DISH_ROW.halfRound, DISH_ROW.halfRound] } },
  ]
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
