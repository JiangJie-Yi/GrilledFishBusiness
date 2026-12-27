/**
 * The bar seen to as the shop shuts (item 1349, the owner's, 2026-12-09: 「下班時，筷子得洗、得收，垃圾桶也得清」, circled over a pair of
 * chopsticks left on their rest and over the little waste basket on the bar with a crumpled tissue in it). Once the papers are taken up
 * (item 1237's round), a floor server goes along the bar again with their tray: each place's pair off its rest onto it, each two places'
 * basket emptied onto it; at the sink the tray's tipped, the tissues tossed into the rubbish bin beside it and the pairs into the soaking
 * pot, washed there by hand and carried off to the cabinet's drawers; laid again with the new papers in the getting ready. The bar bare
 * overnight: no pair on a place whose paper's off. And the rubbish bin's bag (the night's food waste, the customers' tissues) taken out by the
 * stock keeper as he goes home, once the floor's tissues are in it: out of the front door, into the dumpster, home from there (the bins are
 * seen to overnight, as they were: emptied and bagged anew, game/service/bins).
 *
 * (Item 1392, the owner's, 2026-12-09: 「碟子跟筷架都沒收，直接蓋下去?」, over a new paper laid in the getting ready over a place's soy dish and
 * its chopstick rest, both left on the bar overnight.) Each place's rest and soy dish go with its pair: taken up onto the tray after it, the
 * rest and then the dish, washed by hand with the pairs at the sink and put away with them; set again with the pairs once the new papers are
 * down (game/service/barSet).
 *
 * The baskets fill through the day: of the few tissues a customer takes from their drawer once they're done (game/stock/tissues), one's left
 * crumpled by their plate (the owner's), the rest crumpled together and dropped in the basket they share with the next place as they get up.
 */
import { cabinetAtStart, type Wares } from './ware'
import type { BinKind, Bins } from './bins'

/** (item 1965) the gap between two places next to each other that a place's shared things stand in (the soy and the seven spice, the waste basket), of a counter's `seats`: the one
 * on its customer's left, the last place's the one before it. One in each gap since each counter's places are five: at every second gap (the shop's first way, four to a counter)
 * the fifth had one of its own, two gaps side by side with one and the one before them with none, where the owner asks for them spread evenly (「座位要平均」) */
export const shareOf = (seats: number, n: number) => Math.max(0, Math.min(n, seats - 2))
/** how many there are along a counter of `seats` places: one in each gap (a place all alone has its own) */
export const sharesOf = (seats: number) => Math.max(1, seats - 1)
/** the basket a place shares with the next (barTableware's, one in each gap between two places: shareOf): known by the first of its two places;
 * `seatsPer`, each counter's places in turn (the places numbered on from one counter to the next); -1 none */
export function basketOf(seatsPer: readonly number[], seat: number) {
  let base = 0
  for (const n of seatsPer) {
    if (seat >= base && seat < base + n) return base + shareOf(n, seat - base)
    base += n
  }
  return -1
}
/** as many tissues as a basket holds (pressed in, no more) */
export const BASKET_HOLD = 6
/** as many as are drawn in it (the rest under them) */
export const BASKET_SHOWN = 3
/** the balls a customer done drops in their basket: of the `sheets` they took, one's left by their plate; the rest (two or more) crumpled
 * together into one */
export const ballsFor = (sheets: number) => (sheets >= 3 ? 1 : 0)
/** a basket with `n` in it, `add` more dropped in */
export const basketAdd = (n: number, add = 1) => Math.min(BASKET_HOLD, Math.max(0, n) + Math.max(0, add))
/** the tissues in each ball (what it puts in the rubbish bin, emptied into it: bins' toss 'tissue') */
export const BALL_SHEETS = 2

/** a place's pair is taken up on the round if it's on its rest: not off it already (left bare, or taken up by another), not in a hand */
export const pairToTake = (seat: number, off: ReadonlySet<number>, up: ReadonlySet<number>) => !off.has(seat) && !up.has(seat)

/** at a place on the round (seconds from their coming up to it): the right hand out to its pair on its rest (taken up at PAIR_GRAB) and the
 * pair lifted onto the tray, PAIR_S; then the basket's: the hand out to its mouth and in, the tissues up out of it (BALLS_UP into it) and set
 * on the tray, BASKET_S */
export const PAIR_S = 0.9, PAIR_GRAB = 0.35, BASKET_S = 1.0, BALLS_UP = 0.5
/** (item 1392) then its rest, and then its soy dish: the right hand out to it (taken up REST_GRAB, DISH_GRAB into its beat) and over onto the
 * tray with it, REST_S, DISH_S (the dish's a little longer: lifted level, set down on the others) */
export const REST_S = 0.7, REST_GRAB = 0.28, DISH_S = 0.8, DISH_GRAB = 0.3
/** when each begins at a place and when they're done there: the pair first (if it's on its rest), its rest (if it's on the place), its dish
 * (the same), then the basket (if there's anything in it); nothing to do there, done at once */
export function chopsPlace(pair: boolean, basket: boolean, rest = false, dish = false) {
  const pairEnd = pair ? PAIR_S : 0
  const restEnd = pairEnd + (rest ? REST_S : 0)
  const dishEnd = restEnd + (dish ? DISH_S : 0)
  return { pair: 0, pairEnd, rest: pairEnd, restEnd, dish: restEnd, dishEnd, basket: dishEnd, end: dishEnd + (basket ? BASKET_S : 0) }
}
/** (item 1392) a place's rest or dish is taken up on the round if it's on its place (not off it already: taken up, or never set again) */
export const onPlace = (seat: number, off: ReadonlySet<number>) => !off.has(seat)

/** how long the pairs taken up are washed by hand at the sink (seconds at the server's pace): a little longer for each; (item 1392) and for
 * each rest and dish washed with them */
export const CHOPS_WASH_S = 2.4
export const CHOPS_WASH_EACH = 0.15
export const SETTING_WASH_EACH = 0.2
export const chopsWashS = (pairs: number, pieces = 0) =>
  (pairs + pieces > 0 ? CHOPS_WASH_S + CHOPS_WASH_EACH * Math.max(0, pairs) + SETTING_WASH_EACH * Math.max(0, pieces) : 0)

/** the cabinets overnight: everything washed and put away, but for a pair still laid at each place that isn't bare */
export const cabinetOvernight = (seats: number, bare: number): Wares => cabinetAtStart(Math.max(0, seats - bare))

/** the rubbish bin with at least this much in it has its bag taken out as the shop shuts (less, it's left to the night's emptying) */
export const CLOSE_MIN = 0.1
/** (the stock keeper, as the shop shuts) the bag he takes out with him as he goes home: the rubbish bin's, with the night's food waste and the
 * customers' tissues in it, if there's more than a little; the recycling's bottles and cans keep (its bag goes out once it's full, as by day,
 * and what's left in it is put out overnight): one trip out, not two (both, there and back again for each, held the night's shutting 2.5
 * minutes, tests/e2e/_close1349.mjs); none. (Item 1553) the food bin's first, if there's more than a little in it: what's left of the
 * night's plates isn't left in the kitchen overnight (it smells, and draws the pests); the rubbish keeps (sticks, tissues, bones) */
export const binAtClose = (b: Readonly<Bins>): BinKind | null => ((b.food ?? 0) >= CLOSE_MIN ? 'food' : b.rubbish >= CLOSE_MIN ? 'rubbish' : null)

/** (item 1793) the night's shutting waits for the floor's close-up as the shop's left (GuestBar3D: the papers, the pairs and the baskets,
 * the cloths, what the last customers left, the cups, the stools, the aisle swept and mopped) this long at most, in the game's minutes from
 * when the leaving began; those still at it then finish what they're at once it's shut and go home (GuestBar3D's nightShut), and what's left
 * on the bar is put away overnight as on any night cut short (its papers off, its pairs washed: GuestBar3D's reset as the shop shuts; the
 * stools and the sweep in the getting ready). It was the wall's 150 s (item 1349's CH_HOLD_MS), five of the shop's hours at ×2: with the
 * stools (item 1693), the aisle swept and mopped by one (item 1710) and the cups (item 1717) the close-up took 3 to 4 of the shop's hours, two
 * of the floor at it, the day's sheet at 08:26 and 09:26 (12-21's probe, the leaving from 05:20; the owner had seen it at 08:08 once, the
 * cut-offs in autoPilot by the game's clock since). 90: the bar's own close-up (what the last customers left, the pairs, the papers) took 84
 * minutes on the one night and 110 on the other (the cups' round ahead of the papers), so the day's sheet comes within an hour and a half of
 * the last customers going, the bar bare by then most nights; not 45 (it left all eight papers on the bar on the second night) */
export const CLOSE_UP_HOLD_MIN = 90
/** (item 1793) whether the night's shutting still waits for those at the close-up: `left`, some of it to do; `from`, the game's minute the
 * leaving began (below 0: not leaving); `now`, the game's minute now */
export const closeUpHolds = (left: boolean, from: number, now: number) => left && from >= 0 && now - from < CLOSE_UP_HOLD_MIN
/** (item 1793) the stock keeper as the shop's left: how long he waits at most for the bar's tissues to be in the rubbish bin before taking
 * its bag out, and how long the night's shutting waits for him at it, in the game's minutes from when the leaving began (the wall's 120 s
 * and 200 s before, four and nearly seven of the shop's hours at ×2); no longer than the floor's close-up is waited for */
export const CLOSE_BIN_WAIT_MIN = 60, CLOSE_BIN_HOLD_MIN = 90
