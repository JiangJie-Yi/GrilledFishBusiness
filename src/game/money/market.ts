// (item 1737, the owner's 「需呈現當日價格，並且當我購買時需跳出扣錢的回饋感」) The day's market: what the shop pays for its food moves from day to
// day, as a fish market's does. Each good's usual cost (economy's costOf, what the menu's prices and the cost shares are set by) times a
// factor of the business day and the good: the same all day (a business day, game/world/weather's businessDay: noon to noon, so a night's
// buying doesn't change price at midnight), drifting over a few days rather than jumping (knots every MARKET_KNOT days, eased between). The
// fish and seafood swing most (the catch, the weather at sea), meat and vegetables a little, and what's dry, made or kept (the rice, the miso,
// the sake, the seasonings, the garnish, the supplies) not at all. Pure: nothing saved, the day the clock's.
import { costOf } from './economy'
import { YEN, yen } from '@/data/osaka'
import { businessDay } from '@/game/world/weather'
import type { Clock } from '@/game/world/clock'

/** what's caught: dearest some days, cheap others (0.8 to 1.25 of its usual) */
export const SEA_GOODS: ReadonlySet<string> = new Set(['ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Salmon', 'Hokke', 'Buri',
  'Gindara', 'Nodoguro', 'ShrimpSkewer', 'Scallop', 'Squid', 'IseEbi', 'Kinki'])
/** meat and what's grown: a few in a hundred either way */
export const FARM_GOODS: ReadonlySet<string> = new Set(['Yakitori', 'PorkBelly', 'GrilledCorn', 'GrilledShiitake', 'Shishito', 'KingOyster',
  'Asparagus', 'Okra', 'Potato', 'SweetPotato', 'Onion', 'Negi', 'Carrot', 'Gobo', 'Daikon', 'Tomato', 'Cucumber', 'Eggplant', 'Piman', 'Paprika'])
/** how far each kind goes from its usual cost, low and high (even either way as a ratio: 0.8 is as far under as 1.25 is over) */
export const SWING = { sea: [0.8, 1.25], farm: [0.92, 1 / 0.92] } as const
/** days between the market's turns: between two, the price eases from one to the next (smoothstep), never a jump from one day to the next;
 * each good's own every MARKET_KNOT days, the sea's catch as a whole (what every fish shares: a stormy week) slower, every SEA_KNOT */
export const MARKET_KNOT = 4
export const SEA_KNOT = 7
/** a price this far (a share) from usual is said: 漲 over, 跌 under */
export const SAID_AT = 0.03

/** whether a good's price moves with the market at all */
export const floats = (id: string) => SEA_GOODS.has(id) || FARM_GOODS.has(id)

/** a number from 0 to 1 for a good and a knot, always the same for the two */
function unit(id: string, salt: number, k: number) {
  let h = 2166136261 ^ salt
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (k * 374761393), 668265263)
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
/** the knots eased between: 0 to 1 over the days */
function drift(id: string, salt: number, day: number, every = MARKET_KNOT) {
  const at = day / every, k = Math.floor(at), t = at - k, s = t * t * (3 - 2 * t)
  return unit(id, salt, k) * (1 - s) + unit(id, salt, k + 1) * s
}

/** what a good costs today against its usual: 1 for what doesn't float. The sea's goods go partly together (a stormy week's catch dear for
 * every fish), partly each its own way */
export function dayFactor(id: string, day: number) {
  const sea = SEA_GOODS.has(id)
  if (!sea && !FARM_GOODS.has(id)) return 1
  const [lo, hi] = sea ? SWING.sea : SWING.farm
  const u = sea ? 0.4 * drift('sea', 7, day, SEA_KNOT) + 0.6 * drift(id, 11, day) : drift(id, 13, day)
  // (in the ratio's own terms, even either way: as far over at the top as under at the bottom)
  return Math.exp(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * u)
}

/** what one of a good costs to buy in today (business day `day`): its usual cost (costOf) by the day's factor, whole dollars, never nought
 * for what costs something */
export function dayPrice(x: { id?: string; price: number; cost?: number; madeOf?: Record<string, number> }, day: number) {
  const c = costOf(x)
  if (!x.id || c <= 0 || !floats(x.id)) return c
  // (item 1738: to the yen, as the market prices it)
  return Math.max(yen(1), yen(Math.round((c * dayFactor(x.id, day)) / YEN)))
}

/** the market's day for a moment of the clock: its business day */
export const marketDay = (c: Clock) => businessDay(c.day, c.minute)

/** the price list for a day, as the orders (economy's restockOrder, topUpOrder…) take it */
export const pricesOn = (day: number) => (x: { id?: string; price: number; cost?: number; madeOf?: Record<string, number> }) => dayPrice(x, day)

/** how today's price stands against usual: up, down or about the same (within SAID_AT), and by how much (a share, + dearer) */
export function dayTrend(today: number, usual: number): { trend: 'up' | 'down' | 'same'; by: number } {
  const by = usual > 0 ? today / usual - 1 : 0
  return { trend: by > SAID_AT ? 'up' : by < -SAID_AT ? 'down' : 'same', by }
}
