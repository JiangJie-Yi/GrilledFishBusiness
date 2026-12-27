/**
 * (item 1995, the owner's 「然後老闆會現烤一隻給牠。(會真從冷凍庫拿) 需符合實際」) The cat's fish, grilled for it: he hears it at the door, goes to the freezer and takes a small whole fish out of it (one
 * serving off the stock: the shop's own use), a clean rod through it, over his fire with nothing on it, off as it's just done, off the rod onto the cat's plate, and only then out to it. It
 * waits for him, calling. (Item 1204 had him take a raw sardine off his table, there from nowhere and off nobody's stock.) Pure: which fish, when he may, when it's let go of.
 */

/** the fish it's given: small ones that come whole, one to a serving, so the one gone from the stock is the one on its plate (the sardines are five to a serving) */
export const CAT_FISH = ['Aji', 'Saury', 'ExtraFish', 'Mackerel'] as const
/** which of them, of what's in the freezer (`have`: servings): the one there's most of, the dearer ones (further down the list) only where there are more; none of them in, null */
export function catFishOf(have: (id: string) => number): string | null {
  let best: string | null = null, most = 0
  for (const id of CAT_FISH) { const n = have(id); if (n >= 1 && n > most) { best = id; most = n } }
  return best
}
/** off the fire just done (of its time over it: 1), not browned on as a customer's is: no char for a cat */
export const CAT_OFF_AT = 1.08

/**
 * How far he is with it: nothing asked; to be fetched (he's heard it); off to the freezer; the fish in his hand, back at his fire with it; over the fire; on the cat's plate, ready to go out
 */
export type MealStep = 'no' | 'ask' | 'fetch' | 'got' | 'grill' | 'ready'
/** what the kitchen has for it: his fire lit or charcoal to light it with, a clean rod, nothing of anyone's on the fire or the board; and which fish */
export type MealKit = { fire: boolean; rod: boolean; clear: boolean; fish: string | null }
/** he's heard it call and is free: off for a fish; none in the freezer, a word to it and no more ('none': once a visit); something else in the way of it just now, not yet */
export const mealAsk = (k: MealKit, told: boolean): 'go' | 'none' | 'wait' => (!k.fish ? (told ? 'wait' : 'none') : k.fire && k.rod && k.clear ? 'go' : 'wait')
/** the longest he's at it (his pace's seconds): past it, it's let go of and the cat with it */
export const MEAL_MOST = 200
/** let go of: the cat gone, the shop opened, or it's taken too long. Not once it's over the fire with only the cat gone: he eats that one himself */
export const mealOff = (step: MealStep, w: { calls: boolean; open: boolean; forS: number }) =>
  step !== 'no' && (w.open || w.forS > MEAL_MOST || (!w.calls && step !== 'grill'))
/** (what's on the fire is the owner's own now: it was for a cat that's gone) */
export const mealHis = (step: MealStep, calls: boolean) => step === 'grill' && !calls
