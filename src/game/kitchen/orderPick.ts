import { MAIN_PULL, pullOf } from '@/data/appeal'
import { FISH } from '@/data/foodKinds'

/**
 * What a customer picks off the menu (item 203: two picks at random, and with those two sold out (or the fire full) they went out with
 * "nothing to be had", one star, though the menu still had dishes to be had): each of the `n` dishes they want is one at random among those
 * not yet found unavailable to them, tried (`tryOne` orders it, true if it could be had) till one can be had or none is left; one found
 * unavailable isn't tried again for them. The same dish can be had twice.
 * (item 1594) Each drawn by its `pull` (data/appeal: the fish more than an ordinary dish, the potatoes in between); all alike, as before,
 * without one.
 * (item 1858) `less`: passed over, and they'd do with one dish fewer rather than look for another.
 */
export const pickOrders = <T>(menu: readonly T[], n: number, tryOne: (t: T) => boolean | 'less', rand: () => number = Math.random,
  pull: (t: T) => number = () => 1): T[] => {
  const got: T[] = []
  const off = new Set<T>()
  for (let j = 0; j < n; j++) {
    for (;;) {
      const open = menu.filter((t) => !off.has(t))
      if (!open.length) return got
      const t = drawn(open, pull, rand())
      const took = tryOne(t)
      if (took === true) { got.push(t); break }
      off.add(t)
      if (took === 'less') break
    }
  }
  return got
}
/** the one a roll `r` (0..1) lands on, each its `pull`'s share of the way (all alike: the `r`-th of them, as before) */
const drawn = <T>(list: readonly T[], pull: (t: T) => number, r: number): T => {
  let total = 0
  for (const t of list) total += Math.max(0, pull(t))
  if (!(total > 0)) return list[Math.min(list.length - 1, Math.floor(r * list.length))]
  let x = r * total
  for (const t of list) {
    x -= Math.max(0, pull(t))
    if (x < 0) return t
  }
  return list[list.length - 1]
}
/** (item 1594) how much a dish on the menu draws a pick: its food's pull, a set's its fish's (the most of its parts') */
export const entryPull = (e: { parts: readonly { id: string }[] }) => e.parts.reduce((n, p, i) => (i ? Math.max(n, pullOf(p.id)) : pullOf(p.id)), 1)
/**
 * (item 1965, the shop's nights in the red with every stool taken: three in ten of what they ordered at a shop that grills fish was fish, a good many sat two hours over pickles or a hand
 * roll and nothing else, and the bill came to ¥2,600 a head where item 1738 had reckoned on ¥3,000 to ¥4,000) What one sat at the bar has come for, their fish, first: till they've one
 * ordered (`ordered`) each on the menu draws them MAIN_PULL times over; with it ordered, the rest as it comes
 */
export const mainPull = (ordered: readonly string[], parts: readonly { id: string }[]) =>
  parts.some((p) => FISH.includes(p.id)) && !ordered.some((id) => FISH.includes(id)) ? MAIN_PULL : 1

/**
 * How the price puts a customer off (item 210: whatever was asked was paid, a dish at any price ordered as often): at the dish's going price
 * (its parts' own prices, game/economy's fairPrice) or under it, they'll have it; dearer, the likelier they pass it over (one in five more
 * than it's worth, three in ten pass it by; half again, three in four; two thirds over, nobody has it)
 */
export const PRICE_SHY = 1.5
export const takesAt = (price: number, fair: number) => (fair <= 0 ? 1 : Math.max(0, Math.min(1, 1 - PRICE_SHY * (price / fair - 1))))
/**
 * (item 1858) What passing one over for its price does: with a dish ordered already, half of them do without instead of looking for another (`has`: how many they've ordered; `roll` 0..1). They
 * always found another among the forty, so a whole menu dearer than it's worth cost the shop nothing
 */
export const DEAR_LESS = 0.5
export const tooDear = (has: number, roll: number): 'less' | false => (has > 0 && roll < DEAR_LESS ? 'less' : false)
