/**
 * (item 1604) おかわり: a customer whose rice is gone while there's still food before them, or on its way, asks for another bowl, as at a
 * real shop: rice is had with the food, and with the food not done and the rice gone, another's asked for. Most don't; the more food that's
 * still to come, the likelier. Once a visit at most; none for a takeout, none once last orders are past (the kitchen's closing its rice),
 * none with no bowl of rice had to begin with. Charged as a bowl of rice (data/sides' RICE_SIDE).
 */

/** a customer as the question's asked: their first bowl had (`hadRice`), how much of it's left (`riceLeft`, 0..1: the place's bowl as
 * SideBowls' leftOf has it), how much of their food's still to eat (`foodLeft`, 0..1: of what they ordered off the fire and the stove, not
 * the rice, the soup or a drink, what's not eaten yet, the piece in hand counted by what's left of it), how much of it's before them now
 * (`before`: on their plate, not eaten yet, in pieces: the rice is had with what's there, not with what's still on the fire), whether
 * they've had the question put already this visit (`asked`), a takeout, last orders past */
export type RiceAgain = { hadRice: boolean; riceLeft: number; foodLeft: number; before: number; asked: boolean; takeout: boolean; lastOrders: boolean }

/** the bowl's down to its last grains: SideBowls' leftOf leaves 0.12 in it at the end */
export const OKAWARI_LEFT = 0.15
/** with less than this of their food left they'll finish without (a last bite or two) */
export const OKAWARI_FOOD_MIN = 0.2
/** and with less than this before them (half a piece) there's nothing to have the rice with now: the rice gone before the fish has come,
 * they wait for it, and ask once it's before them */
export const OKAWARI_BEFORE_MIN = 0.5
/** the chance at the least food (OKAWARI_FOOD_MIN) and the most (all of it still to come) */
export const OKAWARI_CHANCE_MIN = 0.12
export const OKAWARI_CHANCE_MAX = 0.45

/** whether it's the moment they'd think of another bowl: their rice gone, food before them and more of it to eat, not asked before */
export const thinksOfOkawari = (s: RiceAgain) =>
  s.hadRice && !s.asked && !s.takeout && !s.lastOrders && s.riceLeft <= OKAWARI_LEFT && s.foodLeft >= OKAWARI_FOOD_MIN && s.before >= OKAWARI_BEFORE_MIN

/** how likely they are to ask (0..1), by how much of their food's still to eat */
export function okawariChance(foodLeft: number) {
  const k = Math.min(1, Math.max(0, (foodLeft - OKAWARI_FOOD_MIN) / (1 - OKAWARI_FOOD_MIN)))
  return OKAWARI_CHANCE_MIN + (OKAWARI_CHANCE_MAX - OKAWARI_CHANCE_MIN) * k
}

/** the question put once (when thinksOfOkawari first holds, `roll` a draw 0..1 made then): whether they ask for another bowl */
export const asksOkawari = (s: RiceAgain, roll: number) => thinksOfOkawari(s) && roll < okawariChance(s.foodLeft)

/** how much of a customer's food is still to eat (0..1): `ordered`, how many of their dishes off the fire and the stove (not the rice, the
 * soup, a drink); `eaten`, how many of those they've finished; `inHand`, how far into the one before them they are (0..1, 0 with none) */
export function foodLeftOf(ordered: number, eaten: number, inHand = 0) {
  if (ordered <= 0) return 0
  return Math.min(1, Math.max(0, (ordered - eaten - Math.min(1, Math.max(0, inHand))) / ordered))
}
