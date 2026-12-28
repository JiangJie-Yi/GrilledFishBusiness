import type { TasteVerdict } from '@/data/bossLines'
import { isSpecial } from '@/data/specialFish'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { dearGood } from '@/game/money/economy'
import { sipNight } from '@/game/service/selfDrink'

/*
 * (item 1360, the owner's 「老闆偶爾也會自己烤魚試吃」) Some afternoons before the shop opens the owner grills himself a fish to try, as a cook
 * does before service: what's come in, and his fire. The shop shut, the player not at the hearth and nothing of theirs on its fire or its
 * board, he free (not abed, at the till, at a drink, the cat), a fish in the stock: a handful of charcoal on if the fire's out, a fish out of
 * the stock (the shop's own use, at what it cost, as a drink of his own is), skewered, salted, over the fire, turned, taken off once it's
 * done, and eaten from his own bowl with his chopsticks: munching, and a word on how it came out. Most afternoons once; a second only after
 * one that came out badly, with time before the doors open still. Now and then his phone has him, and it's left on too long.
 */

/** the afternoons he does (his roll for the night under it) */
export const GRILL_DAYS = 0.6
/** the game's minutes of the day his first's had from (rolled between these), and none begun after GRILL_LAST: one takes the game's hour or
 * so at its own speed (the game's minute a second: fetched and skewered, over the fire 15 to 34 of them as the fish has it, a little past
 * done, eaten). His lunch (item 2025: it was from one to half past three): eaten in time to start on the hearth, from half past twelve, and do the whole of it (./hearthPrep's
 * PREP_FROM), a second after a bad one too, last night's charcoal and this fish's out of it together */
export const GRILL_FROM: readonly [number, number] = [10 * 60 + 30, 11 * 60]
export const GRILL_LAST = 12 * 60
/** a second, so long after a first that came out badly; never more than GRILL_MOST */
export const GRILL_AGAIN = 10
export const GRILL_MOST = 2

/** his night's plan: how many he's had, the game's minute the next may be begun from, his roll for the night, how the last came out */
export type GrillPlan = { night: number; had: number; next: number; roll: number; last: TasteVerdict | null }
const between = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u

/** his plan as it stands at `minutes` (the game's, from the first day's midnight; `u`, `v` random 0..1): a new night (from one closing at
 * 02:30 to the next, selfDrink's sipNight), a new plan, its afternoon's time rolled */
export function grillPlanAt(plan: GrillPlan | undefined, minutes: number, u: number, v: number): GrillPlan {
  const night = sipNight(minutes)
  return plan && plan.night === night ? plan : { night, had: 0, next: night * 1440 + between(GRILL_FROM, v), roll: u, last: null }
}
/** a second only after one that didn't come out well */
const again = (v: TasteVerdict | null) => v === 'meh' || v === 'bad'
/** whether it's time he grilled one: an afternoon he does, his time come and not past the last he'd begin one, none had yet (or one that
 * came out badly) */
export function grillDue(plan: GrillPlan, minutes: number): boolean {
  if (plan.roll >= GRILL_DAYS || minutes < plan.next || minutes - plan.night * 1440 > GRILL_LAST) return false
  return plan.had === 0 || (plan.had < GRILL_MOST && again(plan.last))
}
/** one had (`verdict`: how it came out), counted; a second (if it's to be) a little while off */
export const grillHad = (plan: GrillPlan, minutes: number, verdict: TasteVerdict): GrillPlan =>
  ({ ...plan, had: plan.had + 1, next: minutes + GRILL_AGAIN, last: verdict })

/** which fish: of the fish in the stock (`have`: the stock's counts), the one there's most of (tonight's grill is mostly that), a tie as `u`
 * has it; null with none (item 2024: never one of the dear ones, a kinki's for a customer; item 2032: never the rare one up as the day's special: that's for selling) */
export function grillFish(have: Readonly<Record<string, number>>, u: number): string | null {
  const fish = Object.keys(have).filter((id) => menuKindOf(id) === 'fish' && !dearGood(id) && !isSpecial(id) && (have[id] ?? 0) >= 1).sort()
  if (!fish.length) return null
  const most = Math.max(...fish.map((id) => have[id]))
  const top = fish.filter((id) => have[id] === most)
  return top[Math.min(top.length - 1, Math.floor(u * top.length))]
}

/** how far done he takes it off (of its time over the fire: 1 just done; the grill's 美味 is best a little past it, at 1.3, falls off past
 * that and it's burnt at 2.2): mostly 1.15 to 1.3; now and then (GRILL_SLIP of the time) his phone's had him, and it's 1.8 to 2.4 */
export const GRILL_SLIP = 0.15
export const grillOffAt = (u: number) => (u < GRILL_SLIP ? 1.8 + (u / GRILL_SLIP) * 0.6 : 1.15 + ((u - GRILL_SLIP) / (1 - GRILL_SLIP)) * 0.15)
