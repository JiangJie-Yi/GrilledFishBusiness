/**
 * What a customer leaves on their plate (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): most eat what's set before them, but not
 * everyone finishes every dish. Who leaves some, and how much, decided as they start a dish (Roasting stops their bites there; what's left lies
 * on the plate till it's cleared, and is scraped into the food bin by the sink: game/service/bins):
 * - full: each kind has its appetite (a grown man's three dishes; a child half of it, a builder more); a dish past it is left in part, the
 *   more the further past;
 * - drunk: from the third drink with alcohol in it on, a little more likely, and they leave a bite or two (chatting, not eating);
 * - hurry: the shop's closing and hurrying them along (SHOP.hurry): they get up with half of it left;
 * - cross: put out (a long wait for the first dish, a dirty toilet, a pest seen: the shop's gripes): they leave more;
 * - taste: a dish that isn't good (under three stars) left half eaten; a bad one most of it;
 * - sick: what wasn't fit to eat turns their stomach: put down at once.
 * A cook off his shift leaves next to nothing (he knows what goes into it); the delinquents waste more than most. Never all of it: what's
 * set before them is begun (a bite), so a quarter, a half or three quarters is left: the bites the piece is eaten in (Roasting's four).
 */
import type { GuestKind } from '@/data/guests'

/** the bites a piece is eaten in (Roasting's BITES_PER_PIECE): what's left is so many quarters of it */
export const LEFT_STEPS = 4
/** why a dish wasn't finished (null: it was) */
export type LeftWhy = 'full' | 'drunk' | 'hurry' | 'cross' | 'taste' | 'sick' | null
/** how much each kind eats, a grown man's 1: the children and the old less, the young and those who work with their hands more */
export const APPETITE: Record<GuestKind, number> = {
  salaryman: 1, schoolgirl: 0.7, grandma: 0.6, uncle: 1.1, kid: 0.5, officeLady: 0.75, collegeStudent: 1.2, grandpa: 0.75, yukataLady: 0.7,
  schoolboy: 1.3, delinquent: 1, bosozoku: 1, foreignTourist: 0.9, civilServant: 0.9, maidCoser: 0.7, gyaru: 0.65, housewife: 0.8,
  taxiDriver: 1, nurse: 0.85, constructionWorker: 1.4, marketWorker: 1.25, bandman: 1, offShiftChef: 1.1, ama: 0.6,
  // (item 1946: the wrestler eats for two and more)
  kidGirl: 0.5, shrineMaiden: 0.75, policeOfficer: 1.1, postman: 1.1, fireCorps: 1.3, monk: 0.85, cabinCrew: 0.8, florist: 0.8, ballPlayer: 1.4, wrestler: 2.3,
}
/** the dishes a grown man's appetite (1) eats with room to spare */
export const FULL_AT = 3
/** (item 2027) whether `n` dishes are all eaten up by one of a kind: past their appetite, some of it's left (pullsOf's full) */
export const eatsUp = (kind: GuestKind, n: number) => n <= (APPETITE[kind] ?? 1) * FULL_AT
/** however it goes, now and then someone just doesn't finish one */
export const BASE_LEAVE = 0.03
/** each kind's way with food, against the rest: a cook off his shift wastes none, nor much a Taiwanese grandma (惜福: what's on the plate is
 * eaten), nor the monk or the wrestler (item 1946); the delinquents and the bosozoku more */
export const WASTEFUL: Partial<Record<GuestKind, number>> = { offShiftChef: 0.3, ama: 0.4, monk: 0.2, wrestler: 0.3, delinquent: 1.3, bosozoku: 1.3 }
/** a drink with alcohol in it: the ones the fridges keep (beer in bottles and cans, the dark beer, the highball, chuhai, shochu, the
 * grape soju, sake, umeshu) and the shop's own sake poured from its tokkuri */
export const STRONG_DRINKS: ReadonlySet<string> = new Set(['beer', 'beerCan', 'darkBeer', 'highball', 'chuhai', 'shochu', 'grapeSoju', 'sake', 'umeshu', 'Sake'])
export const isStrong = (drink: string) => STRONG_DRINKS.has(drink)

export type Diner = {
  kind: GuestKind
  /** which of their dishes this is (0 the first) */
  nth: number
  /** how many drinks with alcohol in them they've had */
  drinks: number
  /** the shop's hurrying them out (closing) */
  hurry: boolean
  /** how many things have put them out (a long wait, the toilet, a pest...) */
  gripes: number
  /** how good the dish is (0..100, as they taste it) */
  taste: number
  /** it's turned their stomach */
  sick: boolean
}

/** one reason's say: how likely it makes leaving some, and how many quarters it leaves (from, to) */
type Pull = { why: Exclude<LeftWhy, null>; p: number; lo: number; hi: number }

/** each reason's pull on a dish (the reasons that don't apply left out) */
export function pullsOf(d: Diner): Pull[] {
  const out: Pull[] = []
  const cap = (APPETITE[d.kind] ?? 1) * FULL_AT, over = d.nth + 1 - cap
  if (over > 0) out.push({ why: 'full', p: Math.min(0.85, 0.55 * over), lo: over < 0.5 ? 1 : 2, hi: over < 1 ? 2 : 3 })
  if (d.drinks >= 3) out.push({ why: 'drunk', p: Math.min(0.3, 0.08 * (d.drinks - 2)), lo: 1, hi: 2 })
  if (d.hurry) out.push({ why: 'hurry', p: 0.3, lo: 2, hi: 2 })
  if (d.gripes > 0) out.push({ why: 'cross', p: Math.min(0.45, 0.2 * d.gripes), lo: 1, hi: d.gripes > 1 ? 3 : 2 })
  if (d.taste < 25) out.push({ why: 'taste', p: 0.5, lo: 2, hi: 3 })
  else if (d.taste < 45) out.push({ why: 'taste', p: 0.25, lo: 1, hi: 2 })
  if (d.sick) out.push({ why: 'sick', p: 1, lo: 2, hi: 3 })
  return out
}

/** how likely they are to leave some of this dish (0..0.95; 1 sick) */
export function leaveChance(d: Diner): number {
  const p = BASE_LEAVE + pullsOf(d).reduce((a, x) => a + x.p, 0)
  return d.sick ? 1 : Math.min(0.95, p * (WASTEFUL[d.kind] ?? 1))
}

/**
 * How much of this dish they leave (of 1: 0, 0.25, 0.5 or 0.75) and why, `roll` a draw in 0..1 (Math.random() in the game, fixed in the
 * tests): left if it falls under their leaveChance; how much from where it fell in that band, between the strongest reason's least and most
 */
export function leftOf(d: Diner, roll: number): { left: number; why: LeftWhy } {
  const chance = leaveChance(d)
  if (!(roll < chance)) return { left: 0, why: null }
  const pulls = pullsOf(d)
  const top = pulls.reduce<Pull | null>((a, x) => (!a || x.p > a.p ? x : a), null)
  const lo = top?.lo ?? 1, hi = top?.hi ?? 1
  const k = Math.min(0.999, Math.max(0, roll / Math.max(1e-6, chance)))
  const q = Math.min(LEFT_STEPS - 1, Math.max(1, lo + Math.floor(k * (hi - lo + 1))))
  return { left: q / LEFT_STEPS, why: top?.why ?? 'full' }
}

/** what's left of a dish in quarters (the food bin's measure: game/service/bins' `scrap`), at least one if any's left */
export const quartersOf = (left: number) => (left > 0.01 ? Math.max(1, Math.round(left * LEFT_STEPS)) : 0)
/** how often a customer says why as they put down what they won't finish (the sick don't: they've their own to say) */
export const SAY_LEFT = 0.6
/** whether they say it: `roll` a draw in 0..1 */
export const saysLeft = (why: LeftWhy, roll: number): why is Exclude<LeftWhy, 'sick' | null> => why !== null && why !== 'sick' && roll < SAY_LEFT
