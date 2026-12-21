// (item 1814, the owner's 「我點補滿後，冷藏櫃瞬間補滿? 應該需要由後場來補，對吧!」) The drinks' panel's 補 and 全部補滿 only ask for it: what's asked for at
// each fridge kept here till it's done, the stock keeper seeing to it before anything else of his, trip after trip from the back, what he
// carries what was asked for (game/stock/stocker's `asked`, guestbar/stockerLoad); with no stock keeper in the shop, put in one at a time.
// Pure rules, tested (tests/bdd/drink-ask); the asks themselves are bar.ts's DRINK_ASK.
import { emptyFillable, type Back, type Places } from './drinkStock'

/** what's asked for at one fridge: nothing, every drink of its, or only these */
export type DrinkAsk = null | 'all' | readonly string[]

/** `ask` with `id` asked for as well (none given: everything) */
export const askFor = (ask: DrinkAsk, id?: string): DrinkAsk => (id === undefined || ask === 'all' ? 'all' : ask?.includes(id) ? ask : [...(ask ?? []), id])
/** `ask` with `id` no longer asked for (none given: nothing is); one of everything asked for can't be told apart from the rest: as it was */
export const askNotFor = (ask: DrinkAsk, id?: string): DrinkAsk => {
  if (id === undefined || !ask) return null
  if (ask === 'all') return ask
  const rest = ask.filter((x) => x !== id)
  return rest.length ? rest : null
}
/** whether `id` is asked for */
export const askCovers = (ask: DrinkAsk, id: string) => ask === 'all' || !!ask?.includes(id)
/** a fridge's places' drinks (`home`) as a trip for `ask` goes by them: those not asked for left out (a place nothing's meant for) */
export const askedHome = <T extends string>(home: (T | null)[][], ask: DrinkAsk): T[][] =>
  (!ask || ask === 'all' ? home : home.map((row) => row.map((id) => (id && ask.includes(id) ? id : null)))) as T[][]
/** how many of what's asked for are still to be put in (its places' room, as far as the back goes): 0, it's done, or there's no more of it */
export const askLeft = <T extends string>(p: Places<T>, home: T[][], back: Back, ask: DrinkAsk) => (ask ? emptyFillable(p, askedHome(home, ask), back) : 0)

/** with nobody from the back to do it: a drink at a time, this long between (s), quicker the more there are, so it's all in within HAND_MOST_S;
 * never quicker than HAND_LEAST_S, more than one at a time then */
export const HAND_S = 0.35, HAND_LEAST_S = 0.12, HAND_MOST_S = 14
export function handPace(left: number): { every: number; at: number } {
  const every = Math.max(HAND_LEAST_S, Math.min(HAND_S, HAND_MOST_S / Math.max(1, left)))
  return { every, at: Math.max(1, Math.ceil((left * every) / HAND_MOST_S - 1e-6)) }
}
