// The head chef's round with each order in the open shop (the owner's: nothing just appears on the board or the fire): off to where the
// food is kept, takes it out, back to the big board with it in hand, preps it there (salted, scored, its skewer pushed through), and only
// then onto the fire; while it grills the chef fans the salted ones, and fetches the next order meanwhile. Pure rules; Roasting walks it.
import { storageOf } from '@/data/storage'
import { SACKS, VEG_IN, VEG_STOCK } from '@/data/larder'
import { PULL_LEAST } from '@/data/menu'

/** where the chef goes for a food: the freezer for fish and seafood, the fridge under the cook table for what's chilled, the rice tub on
 * the table for the rice balls' rice, the sacks on the kitchen floor for what keeps at room temperature (the potatoes) */
export type Store = 'freezer' | 'cubby' | 'ricetub' | 'sacks'
export const storeOf = (id: string): Store => {
  if (id === 'Onigiri') return 'ricetub'
  const s = storageOf(id)
  return s === 'frozen' ? 'freezer' : s === 'ambient' ? 'sacks' : 'cubby'
}
/** (item 1379) the model's kind of vegetable a food is (data/larder's VEG_STOCK: the corn's Corn), or null if none is */
export const vegKindOf = (id: string): string | null => Object.keys(VEG_STOCK).find((k) => VEG_STOCK[k] === id) ?? null
/** (item 1379) which of the room-temperature corner's things a food is in: its own sack (data/larder's SACKS: 'sack0' the potatoes', 'sack1'
 * the sweet potatoes', 'sack2' the onions'), or the crate or basket its kind's in (VEG_IN); null for what isn't kept there. Anything else
 * kept at room temperature that the corner doesn't show, the basket's (as it was for all of them) */
export function binOf(id: string): string | null {
  if (storeOf(id) !== 'sacks') return null
  const sack = (SACKS as readonly string[]).indexOf(id)
  if (sack >= 0) return `sack${sack}`
  const kind = vegKindOf(id)
  return (kind && VEG_IN[kind]) || 'VegBasket'
}
/** (item 1379) where a trip goes for a food: its store, and in the room-temperature corner the one sack, crate or basket it's in (one trip
 * goes to one of them, its hands into it: he'd taken the tomatoes and the potatoes in one go from one sack's mouth) */
export const placeOf = (id: string) => binOf(id) ?? storeOf(id)

/** a trip's parts, in order: walking there, taking it out (a lid or a door opened and shut), walking back with it, preparing it on the board */
export type ChefPhase = 'idle' | 'toStore' | 'taking' | 'toBoard' | 'prepping'
/** seconds: taking it out of where it's kept; preparing it on the board */
export const TAKE_S = 0.7
export const PREP_S = 1.6
/** (item 1965) the clock of the owner's next look round at his fire and his board (every `pace` s) as his hands come free: a breath off it at the most. What he'd in them put down just after
 * the last, he stood for the best part of a second with nothing, two hundred times a night, the next thing lying before him */
export const LOOK_S = 0.12
export const looksSoon = (clock: number, pace: number) => Math.max(clock, pace - LOOK_S)

/** (item 1825) the last of preparing a skewered one: its rod pushed through it, this long on the real clock however fast the shop runs (the
 * rod growing in through it, roasting/rod's; the cook's hands shoving it in) */
export const PUSH_S = 0.6
/** whether it's time for the rod: `t` seconds of the cook's own (his pace, the shop's speed in them) into what takes him `prep` */
export const rodDue = (t: number, prep: number) => t >= prep - PUSH_S
/** whether he's done with it: his time's up, and the rod in (`pushing`: how long since he last set to pushing one, s). At double speed his
 * time was up, and he off for the next, before the rod went in, by itself, with nobody at the board */
export const prepDone = (t: number, prep: number, pushing: number) => t >= prep && pushing >= PUSH_S
/**
 * How much of the time between two frames (ms) goes by for those at work by the fire, as they're watched for (item 1825). Not the whole of a page's
 * held up for (the machine busy, its tab in the background): they'd not been seen for as long, and in the first frame after it they were taken for
 * gone, what the second cook was off for out on the board by itself and a rod through it with nobody there
 */
export const seenStep = (gap: number) => Math.min(100, Math.max(0, gap))
/** whether one last seen at `at` is there still, `now` by the same clock: within the last second of it (or `within`) */
export const stillSeen = (now: number, at: number, within = 1000) => now - at < within
/** how large what isn't to be seen is drawn, of its own size: as good as nothing (Dish draws nothing that small) */
export const UNSEEN = 0.0001
/**
 * Whether a piece of food's to be seen (item 1825): not one still to be fetched, till the second cook's hand has come up out of where it's kept with
 * it (`inHand`); nor one with no room for it out yet (`noRoom`: the board full, no place free on the net), nor one eaten. For how large it's drawn, the
 * last thing worked out for it in its frame: it was hidden as its place was, then given its size again at the end, and what had just been ordered
 * stood raw at the fire with no rod through it till he'd gone for it (the owner's 「鐵籤和食材的模型很容易分離」 again)
 */
export const inSight = (p: { eaten: boolean; fetching?: boolean }, inHand: boolean, noRoom: boolean) => !p.eaten && !noRoom && (!p.fetching || inHand)

/** how many the chef brings at once: the first order waiting, and the next ones after it kept in the same place (one trip, not three) */
export const CARRY_MAX = 3
/** the chef's walking pace, a metre and a half a second (the crew's own) */
export const CHEF_PACE = 1.6

/** an order waiting to be fetched: its own key, its food, and when it was ordered (first come, first fetched) */
export type Waiting = { key: string; id: string; at: number }
/**
 * The next trip, if any: to wherever the first order waiting (by when it was ordered) is kept, bringing that one and the next few waiting
 * that are kept in the same place (placeOf: in the room-temperature corner the same sack, crate or basket), in the order they came, up to
 * CARRY_MAX.
 */
export function nextTrip(queue: readonly Waiting[], room = CARRY_MAX): { store: Store; keys: string[] } | null {
  // (none while the board's full (fireSlots' BOARD_SLOTS): he waits by it with what he's brought; no more than it has room for)
  if (!queue.length || room <= 0) return null
  const byTime = [...queue].sort((a, b) => a.at - b.at)
  const store = storeOf(byTime[0].id), place = placeOf(byTime[0].id)
  return { store, keys: byTime.filter((w) => placeOf(w.id) === place).slice(0, Math.min(CARRY_MAX, room)).map((w) => w.key) }
}

/** the step after this one once it's finished (the walks end on arriving; taking it out and the prep by their own times) */
export const afterPhase = (p: ChefPhase): ChefPhase =>
  p === 'toStore' ? 'taking' : p === 'taking' ? 'toBoard' : p === 'toBoard' ? 'prepping' : 'idle'

/** how far through the grilling the chef comes to tend it */
export const TEND_AT = 0.5
/** the glazes, brushed on: what's grilled with one of these is brushed, not fanned */
const GLAZES = new Set(['soy', 'miso', 'milk'])
/** how the chef tends a piece half way through: a glaze brushed on (when it's to have one), else the coals under it fanned */
export const tendOf = (plan: readonly string[]): 'brush' | 'fan' => (plan.some((k) => GLAZES.has(k)) ? 'brush' : 'fan')

/**
 * (item 841) where a cook takes a piece off the fire, of its roasting time, by how able they are now (`e`: their skill, gifts, the day's
 * tiredness, their bond and the shop's air: 1 a good hand, more with a gift): the better the hand, the nearer done to the moment (an unsure
 * one leaves it on to be sure, up to 1.25), but never short of done (PULL_LEAST): a skilled chef with a gift came to more than 1 and took it
 * off half cooked (0.94), set before a customer who wouldn't eat it
 */
export const pullAtOf = (e: number) => Math.max(PULL_LEAST, 1.25 - e * 0.25)
