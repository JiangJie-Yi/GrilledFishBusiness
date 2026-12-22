/**
 * Takeaways and deliveries (the owner's): now and then someone comes to the till for a takeaway, or a delivery rider for an order placed
 * with them; in the last half hour before closing (game/hours' lastCall) they're all that's taken, and they come several times as often
 * (that half hour's thirty of the shop's seconds: two or three of them in it). Their food
 * is cooked like anyone's, packed into a box at the plating place instead of plated, carried out to them at the till by a server, and off
 * they go with it.
 */
import type { SetPlace } from './takeoutPack'

/** about how many of the shop's seconds between one takeaway order and the next (scaled by the day's crowd, give or take) */
export const TAKEOUT_GAP = 45
/** how many may be waiting at the till at once */
export const TAKEOUT_MAX = 2
/** how many of them are delivery riders */
export const RIDER_SHARE = 0.5
/** how much shorter the gap is in the last half hour */
export const LAST_CALL_GAP = 0.25
/** the gap before the next one: a quarter in the last half hour */
export const takeoutGap = (lastCall: boolean, crowd = 1) => TAKEOUT_GAP * crowd * (lastCall ? LAST_CALL_GAP : 1)
/** the game's minutes a takeaway takes once its last piece is off the fire to be packed into its box (whether one's taken with closing near: lastOrders) */
export const PACK_MIN = 6
/**
 * Whether a takeaway packed goes out of the kitchen now: into its customer's own hands with them stood waiting in the genkan (`waiting`), or, with someone at the
 * counter to keep it (`counter`), onto the stand by the till for them, whoever they are and wherever they've got to (item 1403: those on the phone not come yet;
 * item 1837: one stood out before the door too, the corner by the till another's who's waiting for theirs. Theirs was packed and lay in the kitchen all that
 * while, and they weren't let in to the till, as nothing was on the stand for them: 52 minutes, and at closing for good)
 */
export const boxGoes = (o: Pick<TakeoutOrder, 'ready' | 'taken'>, waiting: boolean, counter: boolean) => o.ready && !o.taken && (waiting || counter)
/** how many dishes an order's for: a takeaway one or two, a delivery up to three */
export const takeoutSize = (rider: boolean, r: number) => 1 + Math.floor(r * (rider ? 3 : 2))
/** (item 1403) how an order to take away comes: someone walks in for it, rings for it, or it's placed through a delivery app (game/guests/phoneOrders) */
export type OrderBy = 'walk' | 'call' | 'app'
/** one order: who for (their number), a rider or not, how many dishes, how many packed so far; then taken out of the kitchen by a server,
 * handed to them at the till, and their going out of the door */
/** (`tier`: which of the boxes stacked at the plating place is its, from the bottom: each order its own box, a second one waiting set on the
 * first's lid) */
/** (`opened`: its box set out, from the moment the first of its food is on its way into it: before, that food lay on the bare table till it was
 * counted in (`packed`, a moment later)) */
export type TakeoutOrder = { id: number; rider: boolean; items: number; packed: number; ready: boolean; taken: boolean; handed: boolean; gone: boolean
  tier?: number; opened?: boolean
  /** (item 1004) the game's minute it was all packed (first seen ready) */
  readyMin?: number
  /** (item 1403) taken on the shop's phone: how it came, the minute it was told for, how soon or late whoever fetches it is (0 to 1), and whether
   * they've come (phoneOrders' hasCome); none of them, they walked in for it */
  by?: OrderBy; told?: number; r?: number; came?: boolean
  /** (item 1780) its dish from the stove, the fryer or the board, packed in a pulp clamshell of its own (game/guests/takeoutPack's packOf):
   * which; whether it's been asked of the kitchen; whether the clamshell's shut over it; the tier it stands on in the serving counter's stack
   * of them (from the bottom) */
  pulp?: string; pulpAsked?: boolean; pulpIn?: boolean; ptier?: number
  /** (item 1783) what's grilled of it laid in the compartment bento, a cell for each kind (takeoutPack's setFits: its rice ball and its fish
   * or meat among it, all of it fitting), not the cedar box; where each of it lies there, planned as it was ordered (setPlan) */
  set?: boolean; plan?: SetPlace[]
  /** (item 1837, game/guests/lastOrders) the game's minute it was taken, how many it was reckoned to be packed in at the kitchen's usual pace, and
   * the minute it's to be packed by at that night's; `over`: no order at all, only someone come in to ask for one too late, told so and off again;
   * `sorry`: not done in time after closing, given up by the shop: its customer told so before they go */
  from?: number; reckoned?: number; due?: number; over?: boolean; sorry?: boolean }

/** how many takeaways the warming tub on the takeaway table is keeping warm (the owner's, 2026-11-11: it holds the takeaways, not rice): those
 * packed and ready that haven't been handed over yet, as many as it holds */
export const WARM_TUB_HOLDS = 6
export const keptWarm = (orders: readonly TakeoutOrder[]) => Math.min(WARM_TUB_HOLDS, orders.filter((o) => o.ready && !o.handed).length)
