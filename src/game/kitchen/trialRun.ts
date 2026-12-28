// (item 2028, the owner's 「這個有BUG，假設是我手動key字，他不會有反應。」, and by item 2023's 「會真的有人料理有人端去送」) A dish the second cook tries out when he's asked to, the shop shut: he fetches what it's
// made of, cuts it and puts it on its rod, has it over the fire and seasons it, plates it, and the owner tastes it; how it came out is said only then. One at a time, in the order they were asked
// for. Before, he said it was made and how it tasted half a second after he was asked, and nobody had stirred.
import type { Dish } from '@/data/menu'
import { KITCHEN_IDS } from '@/data/kitchenDishes'
import type { Seasoning } from '@/data/recipes'
import type { Stage } from '@/game/types'
import { bestStage } from './taste'
import { storeOf } from './chefFlow'

/** what he's at with it, in their order: waiting its turn, fetching what it's made of, cutting it and pushing the rod through, onto the fire, over it, onto its plate, off to the owner with it,
 * who tastes it */
export type TrialStep = 'wait' | 'fetch' | 'cut' | 'fire' | 'cook' | 'plate' | 'serve' | 'taste'
/** why it waits: he isn't in (off home, upstairs, his day off), customers in, someone else at the fire (it's got ready meanwhile), the owner who's to grill it or taste it off at something else */
export type TrialHold = 'in' | 'shut' | 'hearth' | 'owner'

/** whether the first of them can be begun, or why not. `taster`: the owner's away and it goes straight to him (made off the fire: one for the fire's got ready meanwhile) */
export const beginHold = (now: { open: boolean; here: boolean; taster?: boolean }): TrialHold | null => (now.open ? 'shut' : !now.here ? 'in' : now.taster ? 'owner' : null)
/** got ready, and only waited with: no time of it goes by */
export const waitsReady = (hold: TrialHold | null) => hold === 'hearth' || hold === 'owner'

/** how it's made: over the hearth's fire, seen to from its store to the owner's mouth; or off it (fried, boiled, rolled in the pan, a rice ball shaped, a potato left in the ash), by the time it takes */
export const routeOf = (d: Dish, id: string): 'fire' | 'station' =>
  (d.roast && id in d.roast.times && !KITCHEN_IDS.has(id) && !d.roast.basketItems?.includes(id) && storeOf(id) !== 'ricetub' ? 'fire' : 'station')
/** off the fire: made at its station by whoever makes the customers' (the stove, the fryer, the board), begun on within so long (s of the shop's); nobody to (none of them in, the counter not set out
 * yet), or it's not made at one (the potatoes in the ash, a rice ball), by the clock: how long each part of it takes (s) */
export const TAKEN_UP_S = 14, SOON_MOST_S = 60
/** whether it's still to be waited for: nobody seen to be coming to it, or somebody in who's only at something else (`soon`) */
export const stationWaits = (t: number, soon: boolean) => t < (soon ? SOON_MOST_S : TAKEN_UP_S)
export const STATION_S: readonly (readonly [TrialStep, number])[] = [['fetch', 5], ['cut', 5], ['cook', 11], ['plate', 3], ['serve', 3], ['taste', 3]]
/** and so what he's at `t` seconds into it; null, done */
export function stationStep(t: number): TrialStep | null {
  let to = 0
  for (const [step, s] of STATION_S) { to += s; if (t < to) return step }
  return null
}

/** its seasonings, each when it does best, in the order they go on: as it goes over the fire, half way, as it's nearly done, just before it's off */
const ON_AT: Record<Stage, number> = { before: 0, early: 0.3, late: 0.75, after: 1 }
export const dabsInTurn = (dabs: readonly Seasoning[]): { k: Seasoning; at: number; off: boolean }[] =>
  dabs.map((k) => ({ k, at: ON_AT[bestStage(k)], off: bestStage(k) === 'after' })).sort((a, b) => a.at - b.at)
/** when it comes off, of its roasting time: just done, and no sooner than all of it's on */
export const TRIAL_OFF_AT = 1.1

/** what he's at with it there, by the third cook's own round (GuestBar3D's platerRun): `t` s into making it, of `of` */
export const stationAt = (phase: string, t: number, of: number): TrialStep =>
  (phase === 'toPrep' || phase === 'prepCut' ? 'cut' : phase === 'toTaste' ? 'serve' : phase === 'tasted' ? 'taste' : phase === 'cookStation' && t > of - DISH_S ? 'plate' : 'cook')
const DISH_S = 2

/** how it came out: what it ought to be, better or worse by how good he is and by luck (0..1) */
export const tryScore = (ought: number, skill: number, luck: number) => Math.round(Math.max(5, Math.min(98, ought + (skill - 0.7) * 15 + (luck - 0.5) * (1 - skill) * 30)))

/** the clock put on (to the next day's opening): so many of the game's minutes at once aren't lived through, and about so long a dish takes him from the first to the last of it */
export const SKIP_MIN = 25, DISH_MIN = 40
/** how many of those asked for he's made meanwhile, `minutes` gone at once, with him in: none unless it was put on */
export const madeMeanwhile = (minutes: number, asked: number, here: boolean) => (!here || minutes < SKIP_MIN ? 0 : Math.min(asked, Math.max(1, Math.floor(minutes / DISH_MIN))))
/** never left at it: so long (s of the shop's) after he's begun he's done, whatever kept him */
export const TRIAL_MOST = 150
