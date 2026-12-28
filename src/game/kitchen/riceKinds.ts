// (item 2021) What the shop's rice weighs, costs and is worth to each dish. The stock keeps its rice as it always has, in portions, sixty to a 5 kg bag; a portion's 83⅓ g, so every weight
// that's shown is that one number's, and what's bought is what's used and what's left. What's in the bin, the cooker and the case is so much of each rice (`RiceMix`): one bag poured in on
// what was left of another is some of both. Pure rules; the seven of them are data/rice's.
import { BITES, RICE_GRAMS, RICE_IDS, RICE_KINDS, RICE_LIKES, RICE_PLAIN, RICE_PLAIN_COST, isRice, type RiceDish, type RiceId } from '@/data/rice'

/** the stock's id for the raw rice (the rice ball's, from when that was all it made) */
export const RICE_STOCK = 'Onigiri'
/** portions of the stock's to a kilo: sixty to a 5 kg bag */
export const PORTIONS_KG = 12
export const gramsOf = (portions: number) => (portions * 1000) / PORTIONS_KG
/** a sum of portions kept to a hundredth: every dish's is a whole number of them (5 g is six), so nothing's lost adding and taking away */
export const tidy = (portions: number) => Math.round(portions * 100) / 100
export const portionsOf = (grams: number) => tidy((grams * PORTIONS_KG) / 1000)

/** whether a dish has the shop's rice in it, and how many portions one takes (none: 0) */
export const hasRice = (dish: string): dish is RiceDish => Object.hasOwn(RICE_GRAMS, dish)
export const riceIn = (dish: string) => (hasRice(dish) ? portionsOf(RICE_GRAMS[dish]) : 0)
/** the least any of them takes: less than this left in the cooker, there's nothing more to be had out of it */
export const RICE_LEAST = Math.min(...Object.keys(RICE_GRAMS).map(riceIn))

/** a weight as it's shown: a kilo and over to a tenth of one, under it in grams */
export const weightSaid = (grams: number) => {
  const g = Math.max(0, Math.round(grams))
  return g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${g} g`
}
/** the same of so many portions */
export const riceSaid = (portions: number) => weightSaid(gramsOf(portions))

// ---- a bag of each
/** what's in one, in portions: 24, 60, 120 */
export const sackHolds = (id: RiceId) => RICE_KINDS[id].kg * PORTIONS_KG
/** what one costs the shop (NT$): the plain one what it always did, the others by their prices in the shops */
export const sackCost = (id: RiceId) => Math.round((RICE_PLAIN_COST * RICE_KINDS[id].yen) / RICE_KINDS[RICE_PLAIN].yen)
/** a gram of it, a hundred of them, a portion of the stock's (NT$) */
export const gramCostOf = (id: RiceId) => sackCost(id) / (RICE_KINDS[id].kg * 1000)
export const hundredCost = (id: RiceId) => gramCostOf(id) * 100
export const portionCost = (id: RiceId) => sackCost(id) / sackHolds(id)

/** a bag's id in an order, and back again (null: it isn't rice) */
export const riceGood = (id: RiceId) => `rice:${id}`
export const riceGoodIn = (good: string): RiceId | null => { const id = good.startsWith('rice:') ? good.slice(5) : ''; return isRice(id) ? id : null }
/** what an order's bags come to in the stock's portions */
export const bagsHold = (goods: Readonly<Record<string, number>>) =>
  Object.entries(goods).reduce((n, [good, k]) => { const id = riceGoodIn(good); return n + (id ? k * sackHolds(id) : 0) }, 0)

// ---- some of one, some of another
/** how much of it is each rice, together 1; none given, all the plain one */
export type RiceMix = Partial<Record<RiceId, number>>
/** under this much of it, it's not in it any more */
const TRACE = 0.01
/** shares made to come to 1, the traces out of them (nothing in it at all: undefined, the plain one) */
function shares(m: RiceMix): RiceMix | undefined {
  const all = RICE_IDS.reduce((n, id) => n + Math.max(0, m[id] ?? 0), 0)
  if (!(all > 0)) return undefined
  const kept = RICE_IDS.filter((id) => (m[id] ?? 0) / all >= TRACE), sum = kept.reduce((n, id) => n + m[id]!, 0)
  return Object.fromEntries(kept.map((id) => [id, m[id]! / sum]))
}
const shareOf = (m: RiceMix | undefined, id: RiceId) => (m ? m[id] ?? 0 : id === RICE_PLAIN ? 1 : 0)
export const pure = (id: RiceId): RiceMix => ({ [id]: 1 })
/** nothing but the plain one */
export const isPlain = (m: RiceMix | undefined) => shareOf(m, RICE_PLAIN) > 0 && RICE_IDS.every((id) => id === RICE_PLAIN || !shareOf(m, id))
/** `b` portions of one poured in on `a` of another */
export function blend(ma: RiceMix | undefined, a: number, mb: RiceMix | undefined, b: number): RiceMix | undefined {
  const na = Math.max(0, a), nb = Math.max(0, b)
  if (!(na + nb > 0)) return ma
  return shares(Object.fromEntries(RICE_IDS.map((id) => [id, shareOf(ma, id) * na + shareOf(mb, id) * nb])))
}
/** what it's called: whichever there's most of */
export const mainRice = (m: RiceMix | undefined): RiceId => RICE_IDS.reduce((best, id) => (shareOf(m, id) > shareOf(m, best) + 1e-9 ? id : best), RICE_PLAIN)
/** how much of it that is (0..1) */
export const mainShare = (m: RiceMix | undefined) => shareOf(m, mainRice(m))
/** shares as they were kept with a game: what isn't a rice left out; nothing that is, the plain one */
export function readMix(v: unknown): RiceMix | undefined {
  if (!v || typeof v !== 'object') return undefined
  const m: RiceMix = {}
  for (const [id, n] of Object.entries(v)) if (isRice(id) && typeof n === 'number' && Number.isFinite(n) && n > 0) m[id] = n
  const s = shares(m)
  return isPlain(s) ? undefined : s
}

/** a gram of it (NT$) */
export const mixCost = (m: RiceMix | undefined) => RICE_IDS.reduce((n, id) => n + shareOf(m, id) * gramCostOf(id), 0)
/** the rice in one of a dish: what it costs of this mix; and how much more than of the plain one, which is what the dishes' costs have always gone by */
export const riceCostIn = (dish: string, m: RiceMix | undefined) => (hasRice(dish) ? RICE_GRAMS[dish] * mixCost(m) : 0)
export const riceExtra = (dish: string, m: RiceMix | undefined) => (isPlain(m) ? 0 : riceCostIn(dish, m) - riceCostIn(dish, undefined))

// ---- how it eats
/** the most a rice does for a dish's score, and the least */
export const SUITS_MOST = 6, SUITS_LEAST = -2
/** what a rice does for a dish's score (of a hundred) that the shop's plain one doesn't: nothing for that one, whatever it's in */
export function suits(dish: RiceDish, id: RiceId): number {
  const has = RICE_KINDS[id].bite, plain = RICE_KINDS[RICE_PLAIN].bite, likes = RICE_LIKES[dish]
  const n = BITES.reduce((s, k) => s + (likes[k] ?? 0) * (has[k] - plain[k]), 0)
  return Math.max(SUITS_LEAST, Math.min(SUITS_MOST, n))
}
/** the same of a mix, by how much of it is each (what has no rice in it: nothing) */
export const mixSuits = (dish: string, m: RiceMix | undefined) => (hasRice(dish) && m ? RICE_IDS.reduce((n, id) => n + (shareOf(m, id) ? shareOf(m, id) * suits(dish, id) : 0), 0) : 0)

/** whether one who's just had a dish has something to say of its rice: it's one of what that rice is best for, and most of what's in it is that rice. `roll`, 0..1: so many in a hundred say
 * so (one a fair part of the night has, more of a rice that does more for it), and half of those ask what it is */
const PRAISE_SHARE = 0.6
export const praiseOdds = (dish: string, m: RiceMix | undefined) => {
  const id = mainRice(m)
  if (!hasRice(dish) || mainShare(m) < PRAISE_SHARE || !RICE_KINDS[id].best.includes(dish)) return 0
  return 0.08 + 0.03 * Math.max(0, suits(dish, id))
}
export function praiseOf(dish: string, m: RiceMix | undefined, roll: number): { id: RiceId; asks: boolean } | null {
  const odds = praiseOdds(dish, m)
  return roll < odds ? { id: mainRice(m), asks: roll < odds / 2 } : null
}
