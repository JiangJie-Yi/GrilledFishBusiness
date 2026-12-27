// The kitchen's stations off the fire (items 461, 469): what each made-to-order dish takes there, and whether it can be made from what's in
// stock (its own food, and its eggs, its frying oil, its nori: supplies' GARNISH). Pure: GuestBar3D's cooks and the stations' looks go by it.
import { KITCHEN_IDS, kitchenDish, type Station } from '@/data/kitchenDishes'
import { GARNISH } from '@/game/stock/supplies'
import { boxFor } from '@/game/guests/takeoutPack'
import { takeNeed, type Stock } from '@/game/money/economy'

/** which station a dish is made at (null: not one of the stations': grilled, or a side) */
export const stationOf = (id: string): Station | null => kitchenDish(id)?.station ?? null

/** how long a dish takes its cook (the game's seconds): a skilled one (skill 0..100) a fifth quicker than a new one, a middling one as
 * written */
export function cookSeconds(id: string, skill = 50) {
  const d = kitchenDish(id)
  if (!d) return 0
  const k = Math.min(1, Math.max(0, skill / 100))
  return d.cookS * (1.1 - 0.2 * k)
}

/** how many of one dish its station makes at once (item 461's evening, the flow's check: one at a time, those sat waiting for theirs kept
 * their places, the bench filled 4.3 deep): the fryer's basket three portions, the board two hand rolls, the little pot two bowls of soup;
 * a pan one */
export function kitchenBatch(id: string) {
  const w = kitchenDish(id)?.ware
  return w === 'basket' ? 3 : w === 'board' || w === 'pot' ? 2 : 1
}
/** how long `n` of a dish made together take: the first its whole time, each more a sixth of it again */
export const batchSeconds = (id: string, n: number, skill = 50) => cookSeconds(id, skill) * (1 + 0.15 * Math.max(0, n - 1))

/**
 * (item 1006, the Tester window's 874: the third cook stood at a station through every dish, one at a time, half his evening, and the
 * dishes waited 62 to 88 minutes to be begun) whether a dish is left to cook by itself once it's in, as a real kitchen leaves it: the fryer's
 * basket let down on its timer, the soup's little pot set on to come to the simmer. The pans' (the tamagoyaki rolled up layer on layer, the
 * omurice wrapped) and the board's hand rolls are his hands' all through.
 */
export const leftToCook = (id: string) => {
  const w = kitchenDish(id)?.ware
  return w === 'basket' || w === 'pot'
}
/** (item 1006) how long getting it in takes him (the basket let down, the pot set on), and seeing to it at its end (lifted out and drained,
 * the egg stirred in), the game's seconds: he's away from it between */
export const LOAD_S = 1.5, FINISH_S = 1.5
/** (item 1971, the owner's 「油炸台模型看起來太陽春簡陋，請重新做過。」) ... the fryer's basket longer: up out of the oil, shaken, hung on its bar to drip, and only then turned out
 * onto the rack */
export const BASKET_FINISH_S = 2.9
/** how long seeing to a dish at its end takes, by what it's made in */
export const finishS = (id: string) => (kitchenDish(id)?.ware === 'basket' ? BASKET_FINISH_S : FINISH_S)
/** (item 1842) how far on a dish nobody's waiting for any more goes at once, `t` s into its `of`: to where it's seen to at its end, taken out as it is and put by. (item
 * 1829) One that's left to cook, not till it's in: what he'd cut for it went out of his hands the frame its customer left, and came up cooked out of the basket it had
 * never gone into */
export const putBy = (id: string, t: number, of: number) => (leftToCook(id) && t < LOAD_S ? t : Math.max(t, of - finishS(id)))

/**
 * Whether a customer may order a menu entry of `parts`, given what they've `ordered` already (item 461's evening, the flow's check): one dish
 * from the stove, the fryer or the board a customer at most, a side to what's grilled, as at a grilled-fish shop (half the menu, everyone
 * ordered one or two, and the one cook who makes them kept them waiting hours). To take away (item 1780, the owner's 「做為不同種類便當的樣式，
 * 比方說玉子燒、小菜類..」) the one dish goes in a pulp clamshell of its own (game/guests/takeoutPack); never the egg-drop soup, with no cup
 * for it (before, none was sold to take away: the box was packed only with what's grilled, and an order with one was never ready)
 */
export function sideAllowed(ordered: readonly string[], parts: readonly string[], seated: boolean) {
  const mine = parts.filter((id) => KITCHEN_IDS.has(id))
  if (!mine.length) return true
  if (ordered.some((id) => KITCHEN_IDS.has(id))) return false
  return seated || (mine.length === 1 && boxFor(mine[0]) === 'pulp')
}

/** what a dish uses beside its own food, a portion */
export const extrasOf = (id: string): Stock => GARNISH[id] ?? {}

/** whether one of a dish can be made now: its own food (item 1362: or what it's made of, a cut thing cut from a whole one as it's wanted) and
 * everything it uses beside it in stock */
export const canCook = (id: string, stock: Stock) => takeNeed(stock, { ...(kitchenDish(id)?.madeOf ?? { [id]: 1 }), ...extrasOf(id) }) !== null

/** (item 1362) how long `n` portions of a dish take getting ready at the board before its station (the game's seconds): what's peeled, cut
 * and dipped together, each more a little longer; none for one that isn't */
export const prepSeconds = (id: string, n = 1) => {
  const p = kitchenDish(id)?.prepS ?? 0
  return p > 0 ? p * (0.6 + 0.4 * Math.max(1, n)) : 0
}

/**
 * The steps a dish goes through at its station (for how it looks there and what's heard): the egg beaten or what's fried put in (`start`),
 * cooking (`cook`: the pan sizzling, the oil bubbling), and turned out onto its plate (`plate`) at the end; `t` the seconds since it began,
 * `of` its whole time
 */
export function stepOf(t: number, of: number): 'start' | 'cook' | 'plate' | 'done' {
  if (t >= of) return 'done'
  if (t < Math.min(4, of * 0.15)) return 'start'
  if (t > of - Math.min(4, of * 0.12)) return 'plate'
  return 'cook'
}
