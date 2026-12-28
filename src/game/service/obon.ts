/**
 * The floor servers' tray, an oblong lacquered お盆 (item 1420, found measuring item 1392's trays): the round tray it was had its inside 7.7 cm
 * across from its middle, and a meal's rice and soup bowls were put 11 cm either side of it, wholly off it in the air; a 30 cm long plate
 * lay over a tray 16.5 cm across. Now a 尺二 (38 by 28 cm), as an izakaya carries a set meal out on: whatever's on it stands on its floor,
 * inside its rim, nothing over anything else. Where each thing goes, from its middle: `s` across it (to the server's right), `fw` out along it
 * (away from them), the bar's metres. A plate lies with its long side across it, as it's set down before its customer along the counter.
 *
 * (Item 1831: the plates made to the food, the long one 39 cm and the platter 41 by 24.5: longer than any tray that can be put down between two
 * places (38 cm between their papers). So their feet stand on its floor and their ends hang over its low rim, clear of it, as a big plate's
 * are carried; what goes with each kind of plate, and where, by its shape: the bowls before a long one, beside a round one, and none with
 * the platter, which takes the whole tray.)
 */
import { PLATE_DIMS, PLATE_FOOT, ROUND_FOOT, type PlateKind } from './plateSize'

/** the tray as it's drawn, in the staff figure's own frame (scene/people/StaffFigure, drawn at the shop's STAFF_SCALE, 0.82): across it
 * (`w`, across the server carrying it) and out along it (`d`), how tall it is at its rim (`h`: 8 mm over its floor, under the ends of the
 * plates that hang over it), its corners' radius, how thick its floor and its rim are */
export const OBON_FIG = { w: 0.458, d: 0.34, h: 0.0155, corner: 0.035, t: 0.006 }
/** its outside and its floor inside the rim, and its rim over that floor, in the bar's metres (OBON_FIG at the staff's scale) */
export const OBON_OUT = { w: 0.377, d: 0.28 }
export const OBON_IN = { w: 0.367, d: 0.27 }
export const OBON_RIM = 0.0078
/** how near its rim, and each other, what's on it comes at the closest; and a foot stood on its floor under a plate's end hung over the rim */
export const OBON_EDGE = 0.004, FOOT_EDGE = 0.002
/** the bowls across their rims (blender/sidebowls.py: the rice's chawan 0.0525 round at the most, the soup's wan 0.0505) */
export const BOWL_ACROSS = { rice: 0.105, soup: 0.101 }
/** the kitchen's dishes as they lie on the tray (blender/stovefood.py at Stove's DISH_SCALE 0.75): the round plate across; the omurice's oval
 * plate, turned on the tray to lie out along it (Stove's DISH_TRAY_TURN), across and out; the egg-drop soup's bowl across */
export const DISH_ACROSS = { plate: 0.138, omurice: [0.1425, 0.2025] as const, bowl: 0.084 }
/** how many customers' bowls or dishes a server takes out at once (staffPoses' TRAY_SETS) */
export const OBON_SETS = 2

export type OnObon = { s: number; fw: number }
const MIDDLE: OnObon = { s: 0, fw: 0 }

/** a plate as it lies on the tray, its long side across it: [across, out] */
export const plateLies = (kind: PlateKind): [number, number] => [PLATE_DIMS[kind].l, PLATE_DIMS[kind].w]

/** how far in from its edge the foot a plate stands on is */
export const footIn = (kind: PlateKind) => (kind === 'long' || kind === 'wide' ? PLATE_FOOT.in : ROUND_FOOT)
/**
 * (item 1965: of thirty plates a night half were taken up with another customer's stood ready beside it, and it had a trip of its own) two customers' plates out on the one tray: the small
 * one beside a round one or another small; two round ones corner to corner; a long one beyond another, or beyond a small one: their feet on its floor, their edges over its low rim a finger's
 * breadth at the most, the far one as far out as it stands (their belly's behind the near one). Null when they won't both go on it: the platter and any, the long and the round
 */
export function pairSpots(a: PlateKind, b: PlateKind): [OnObon, OnObon] | null {
  if (a === 'wide' || b === 'wide') return null
  if (a === 'round' && b === 'round') return [{ s: -0.1, fw: 0.036 }, { s: 0.1, fw: -0.036 }]
  const gap = 0.004, [aw, ad] = plateLies(a), [bw, bd] = plateLies(b), all = aw + gap + bw
  if (all <= OBON_IN.w) return [{ s: (aw - all) / 2, fw: 0 }, { s: (all - bw) / 2, fw: 0 }]
  // (the long one the far one)
  if (b === 'long' && a !== 'long') { const p = pairSpots(b, a); return p && [p[1], p[0]] }
  const edge = OBON_IN.d / 2 - FOOT_EDGE, far = edge - (ad / 2 - footIn(a)), near = far - (ad + bd) / 2 - gap
  return near - (bd / 2 - footIn(b)) >= -edge ? [{ s: 0, fw: far }, { s: 0, fw: near }] : null
}

/** the bowls beside each other on the near part, the rice on the left, the soup on the right (as the customer has them) */
const NEAR_FW = -(OBON_IN.d / 2 - BOWL_ACROSS.rice / 2 - OBON_EDGE), NEAR_S = 0.07
/** or one beyond the other on the right, a round plate on their left: too deep to have them before it */
const SIDE_S = OBON_IN.w / 2 - BOWL_ACROSS.rice / 2 - OBON_EDGE, SIDE_FW = 0.062
const LEFT_S = -(OBON_IN.w / 2 - PLATE_DIMS.round.l / 2 - OBON_EDGE)
/** a plate on the far part, its edge just in from the rim there */
const farFw = (kind: PlateKind) => OBON_IN.d / 2 - PLATE_DIMS[kind].w / 2 - OBON_EDGE

/** whether a customer's bowls go out on the tray with their plate (item 207): not with the platter, which fills it: they follow on their own */
export const bowlsGoWith = (kind: PlateKind) => kind !== 'wide'
/** a plate going out: alone in the middle; with its customer's bowls on the far part, a round one on the left */
export const plateSpot = (kind: PlateKind, withBowls: boolean): OnObon => (!withBowls || !bowlsGoWith(kind) ? MIDDLE : kind === 'round' ? { s: LEFT_S, fw: 0 } : { s: 0, fw: farFw(kind) })
/** and those bowls */
export const bowlWithPlate = (bowl: 'rice' | 'soup', kind: PlateKind): OnObon => (kind === 'round' ? { s: SIDE_S, fw: bowl === 'rice' ? SIDE_FW : -SIDE_FW } : homeBowlSpot(bowl))
/** the washed bowls carried back to the cabinet, nested: on the near part */
export const homeBowlSpot = (bowl: 'rice' | 'soup'): OnObon => ({ s: bowl === 'rice' ? -NEAR_S : NEAR_S, fw: NEAR_FW })

/** a kitchen dish ready at the counter going out with a customer's plate (as their bowls do, item 207), which way across it (`across`) and
 * out along it (`out`) it lies (the omurice's oval turned out along the tray, as DISH_TRAY_TURN has it) */
export type DishKind = 'plate' | 'omurice' | 'bowl'
const dishLies = (d: DishKind): [number, number] => (d === 'plate' ? [DISH_ACROSS.plate, DISH_ACROSS.plate] : d === 'bowl' ? [DISH_ACROSS.bowl, DISH_ACROSS.bowl] : [DISH_ACROSS.omurice[0], DISH_ACROSS.omurice[1]])
/** the two side by side across the tray (the plate on the left), or the plate on the far part and the dish before it; null when they
 * won't both go on it (the long plate and a dish 14 cm out, the platter and any: the plate's taken out first, the dish on a trip of its
 * own) */
export function withDish(kind: PlateKind, dish: DishKind): { plate: OnObon; dish: OnObon } | null {
  const [pa, po] = plateLies(kind), [da, dout] = dishLies(dish), gap = 0.006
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

/**
 * What a round of clearing takes up, on the one tray: the plates in a stack, the biggest at the bottom (as they're stacked to be carried),
 * and the bowls nested, rice in rice and soup in soup. The stack to one side of the tray and the bowls by each other, so the bottles and
 * cups have what's left of its floor (clearedTray's looseOn): before a stack of long ones (with a round one on them they're pushed out over
 * the far rim, their feet inside it); on the right of round ones; and on the platter itself, at its right end or along its front, what's
 * stacked on it kept off them (`onPlate`: they stand on its floor, not on the tray's). `first` the bottom one's middle, `rest` the others'
 */
export type ClearLay = { first: OnObon; rest: OnObon; rice: OnObon; soup: OnObon; onPlate: boolean }
const BULK: readonly PlateKind[] = ['wide', 'long', 'round', 'mame']
/** on the platter: the bowls at its right end, or along its front; how far in from its edge its floor's flat */
const ON_PLATE_S = 0.135, ON_PLATE_FW = 0.055, BESIDE_S = -0.085, BEHIND_FW = 0.047, FRONT_FW = -0.0825
/** the bowls before a stack, side by side at the tray's left end */
const LEFT_BOWLS = { rice: { s: -(OBON_IN.w / 2 - BOWL_ACROSS.rice / 2 - OBON_EDGE), fw: NEAR_FW }, soup: { s: -(OBON_IN.w / 2 - BOWL_ACROSS.rice - BOWL_ACROSS.soup / 2 - 2 * OBON_EDGE), fw: NEAR_FW } }
export function clearLay(kinds: readonly PlateKind[], bowls: boolean): ClearLay | null {
  const n = (k: PlateKind) => kinds.filter((x) => x === k).length
  if (!kinds.length) return { first: MIDDLE, rest: MIDDLE, rice: homeBowlSpot('rice'), soup: homeBowlSpot('soup'), onPlate: false }
  if (n('wide')) {
    if (!bowls) return { first: MIDDLE, rest: n('wide') > 1 ? MIDDLE : n('long') ? { s: 0, fw: BEHIND_FW } : { s: BESIDE_S, fw: 0 }, ...LEFT_BOWLS, onPlate: true }
    if (n('wide') > 1 || (n('long') && n('round'))) return null
    if (n('long')) return { first: MIDDLE, rest: { s: 0, fw: BEHIND_FW }, rice: { s: -NEAR_S, fw: FRONT_FW }, soup: { s: NEAR_S, fw: FRONT_FW }, onPlate: true }
    return { first: MIDDLE, rest: { s: BESIDE_S, fw: 0 }, rice: { s: ON_PLATE_S, fw: ON_PLATE_FW }, soup: { s: ON_PLATE_S, fw: -ON_PLATE_FW }, onPlate: true }
  }
  if (n('long')) {
    const at = { s: 0, fw: n('round') ? OBON_IN.d / 2 - (PLATE_DIMS.long.w / 2 - PLATE_FOOT.in) - FOOT_EDGE : farFw('long') }
    return { first: at, rest: at, ...LEFT_BOWLS, onPlate: false }
  }
  if (n('round')) return { first: { s: LEFT_S, fw: 0 }, rest: { s: LEFT_S, fw: 0 }, rice: bowlWithPlate('rice', 'round'), soup: bowlWithPlate('soup', 'round'), onPlate: false }
  const at = { s: 0, fw: farFw('mame') }
  return { first: at, rest: at, ...LEFT_BOWLS, onPlate: false }
}
/** how many places a server clears in one round (as before item 1831: the one they set off for and two on the way) */
export const CLEAR_MOST = 3
/** of the places to be cleared (`runs`, the most wanted first), those a server takes in one round: as many as go on the tray together, in the
 * order they go on it, the biggest plate at the bottom (`kindOf`: which plate's there, none for a place with only its bowls: last) */
export function clearLoad<T>(runs: readonly T[], kindOf: (r: T) => PlateKind | undefined, bowlsOf: (r: T) => boolean): T[] {
  const kinds = (of: readonly T[]) => of.map(kindOf).filter((k): k is PlateKind => !!k), bulk = (r: T) => { const k = kindOf(r); return k ? BULK.indexOf(k) : BULK.length }
  const take: T[] = []
  for (const r of runs) {
    if (take.length >= CLEAR_MOST) break
    const next = [...take, r]
    if (!take.length || clearLay(kinds(next), next.some(bowlsOf))) take.push(r)
  }
  return take.sort((a, b) => bulk(a) - bulk(b))
}
/** (item 1842) whether one more place's plate (`kind`; none, only its bowls) and bowls go on a tray already begun on, the plates `kinds` stacked on it (and `bowls`): none bigger than the last of
 * those, the biggest at the bottom, and nothing on the tray moved over for them */
export function roomFor(kinds: readonly PlateKind[], bowls: boolean, kind: PlateKind | undefined, withBowls: boolean): boolean {
  if (kind && kinds.length && BULK.indexOf(kind) < BULK.indexOf(kinds[kinds.length - 1])) return false
  const was = clearLay(kinds, bowls), next = clearLay(kind ? [...kinds, kind] : kinds, bowls || withBowls)
  if (!was || !next) return false
  const same = (a: OnObon, b: OnObon) => a.s === b.s && a.fw === b.fw
  return (!kinds.length || (same(was.first, next.first) && (kinds.length < 2 || same(was.rest, next.rest)))) && (!bowls || (same(was.rice, next.rice) && same(was.soup, next.soup)))
}

/** (item 1831) how far the tray is from a table's top on the level (0 once any of it's over it): its middle `a` along the table and `l` across it,
 * turned `turn` from lying across it, the table's top from `along[0]` to `along[1]` and from `lay[0]` to `lay[1]` (its box round, so a corner of
 * it's never nearer than that) */
export function obonOffTable(a: number, l: number, turn: number, along: readonly [number, number], lay: readonly [number, number]): number {
  const c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn)), ha = (OBON_OUT.w * c + OBON_OUT.d * s) / 2, hl = (OBON_OUT.w * s + OBON_OUT.d * c) / 2
  return Math.hypot(Math.max(0, along[0] - a - ha, a - ha - along[1]), Math.max(0, lay[0] - l - hl, l - hl - lay[1]))
}
/** how far something `s` across it and `fw` out along it from its middle is from its outside's edge (0 over it) */
export const offObon = (s: number, fw: number) => Math.hypot(Math.max(0, Math.abs(s) - OBON_OUT.w / 2), Math.max(0, Math.abs(fw) - OBON_OUT.d / 2))

/** the washed pairs carried back, and those cleared from places with no plate: lying out along it by its short ends' insides, clear of the
 * bowls, the first on the right; a third and fourth on those. `s` the pair's middle line (its two sticks 7.5 mm either side, 6.8 mm thick).
 * (Item 1831: a place's pair cleared with its plate goes on the plate, as it's put down when they've done: clearedTray's PAIR_ON; by the short
 * ends they'd be under the long plates') */
export const PAIR_SIDE = OBON_IN.w / 2 - 0.002 - 0.0109
export const pairSpot = (k: number) => ({ s: (k % 2 === 0 ? 1 : -1) * PAIR_SIDE, fw: 0, layer: Math.floor(k / 2) })
/** the washed renge carried back to the cabinet: lying across it beyond the bowls, one behind another (each 12.4 cm long, 3.4 cm across its
 * bowl); its middle */
export const homeRengeSpot = (k: number): OnObon => ({ s: 0, fw: 0.03 + 0.0365 * k })

/**
 * (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」) Their tray as a place is cleared or laid: on a board drawn out of the counter's edge beside them, in the gap between this place's stool and the next.
 * Until then it went down on the counter itself, between two places' papers; the sauces' tray and what's drunk have stood there since they were put a short arm from whoever's sat at them, and came up
 * through it. `BOARD`: how far off the counter's edge the tray is (the ends of the longest plate on it clear of the edge), how far under its top; and the board, along the counter, out from it and how
 * thick. The tray's turned to them there, its long side across the way they stand: as wide as the gap has room for, between whoever's clearing (their body 0.22 round) and whoever's sat next
 */
export const BOARD = { gap: 0.026, down: 0.02, w: 0.21, d: 0.3, t: 0.012, in: 0.03 } as const
/** where the tray's middle is on it, from the place's middle: `along` the counter (+ the way `side` says), `lay` (- toward them). `pitch`: how far the next place along that side is (null: none); `edge`:
 * where the counter's top begins from the place's middle (lay) */
export function obonBeside(side: 1 | -1, pitch: number | null, edge: number, usual: number) {
  return { along: (side * (pitch ?? usual)) / 2, lay: edge - BOARD.gap - OBON_OUT.w / 2 }
}
/** the board's middle (lay), `out` of the way out (0: in under the counter's top, 1: all of it) */
export const boardAt = (edge: number, out: number) => edge + BOARD.in + BOARD.d / 2 - BOARD.d * out
/** which side of a place it goes: where nobody's sat next to it, between two places sooner than past the end one, not where another's is already; `first` of two as good */
export function besideWhich(first: 1 | -1, ends: (side: 1 | -1) => boolean, sat: (side: 1 | -1) => boolean, taken: (side: 1 | -1) => boolean): 1 | -1 {
  const bad = (s: 1 | -1) => (taken(s) ? 4 : 0) + (ends(s) ? 2 : 0) + (sat(s) ? 1 : 0), other = -first as 1 | -1
  return bad(other) < bad(first) ? other : first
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
