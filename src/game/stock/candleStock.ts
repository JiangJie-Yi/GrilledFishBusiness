// The stone lantern's candles and matches (item 1652, the owner's 「火柴盒與蠟燭也是耗材之一」): kept in stock as the other consumables are
// (game/stock/supplies), bought by the pack in the stock's supplies tab, ordered by the stock keeper once they're low (game/money/economy's
// restockOrder). A burnt-down candle changed for a new one takes a candle, every lighting (the owner's at dusk or the player's by hand) a
// match (game/world/stoneCandle's lightPlan). The matches are counted one by one: those left in the box kept in the lantern (BOX_MATCHES in a
// full one) and the unopened boxes' (BOX_MATCHES each); the lantern's box used up, the next one's opened from the spares.
import type { Lang } from '@/data/i18n'
import { yen } from '@/data/osaka'

/** spare candles, one by one (a new one is put in the lantern as the one in it burns down) */
export const CANDLE = 'supply:candle'
/** matches, one by one: the lantern's open box and the unopened ones */
export const MATCH = 'supply:match'
export const LANTERN_SUPPLIES = [CANDLE, MATCH] as const
export type LanternSupply = (typeof LANTERN_SUPPLIES)[number]
export const isLanternSupply = (id: string): id is LanternSupply => id === CANDLE || id === MATCH
/** matches in a full box (a small household box's) */
export const BOX_MATCHES = 30
/** a pack of candles (a big 和ろうそく a night: NT$40 each) and of matches (three boxes, NT$20 a box) */
// (item 1738: what it costs in Osaka, in yen, in the books' NT$): six candles about ¥1,200, three boxes of matches ¥300
export const CANDLE_PACK = { candles: 6, cost: yen(1200) }
export const MATCH_PACK = { boxes: 3, cost: yen(300) }
/** a new shop's: six spare candles (the one in the lantern besides, new), the lantern's box full and one more unopened */
export const CANDLE_START = 6
export const MATCH_START = 2 * BOX_MATCHES
/** the stock keeper orders a pack of candles once the spares are fewer than this, and of matches once there's no unopened box left */
export const CANDLE_LOW = 2

/** of `n` matches all told, how many are left in the lantern's box (the rest in unopened boxes) */
export const inBox = (n: number) => (n <= 0 ? 0 : ((Math.floor(n) - 1) % BOX_MATCHES) + 1)
/** of `n` matches all told, how many unopened boxes there are besides the lantern's */
export const boxesLeft = (n: number) => (n <= 0 ? 0 : Math.floor((Math.floor(n) - 1) / BOX_MATCHES))
/** (item 1820) of `n` spare candles, how many stand loose in the open pack in the stock room, and how many packs are still shut beside it (the
 * loose ones used up, the next pack's opened) */
export const looseCandles = (n: number) => (n <= 0 ? 0 : ((Math.floor(n) - 1) % CANDLE_PACK.candles) + 1)
export const shutPacks = (n: number) => (n <= 0 ? 0 : Math.floor((Math.floor(n) - 1) / CANDLE_PACK.candles))
/** packs of candles bought in: how many candles, what they cost */
export const candleOrder = (packs: number) => ({ n: packs * CANDLE_PACK.candles, cost: packs * CANDLE_PACK.cost })
/** packs of matches bought in: how many matches (whole boxes), what they cost */
export const matchOrder = (packs: number) => ({ n: packs * MATCH_PACK.boxes * BOX_MATCHES, cost: packs * MATCH_PACK.cost })
/** a pack of what's low, as the stock keeper orders it: candles under CANDLE_LOW spares, matches with no unopened box left */
export function lanternOrder(stock: Readonly<Record<string, number>>) {
  const out: { id: LanternSupply; n: number; cost: number }[] = []
  if ((stock[CANDLE] ?? 0) < CANDLE_LOW) out.push({ id: CANDLE, ...candleOrder(1) })
  if (boxesLeft(stock[MATCH] ?? 0) < 1) out.push({ id: MATCH, ...matchOrder(1) })
  return out
}

const NAMES: Record<LanternSupply, [string, string, string]> = {
  [CANDLE]: ['蠟燭', 'ろうそく', 'Candles'],
  [MATCH]: ['火柴', 'マッチ', 'Matches'],
}
export const lanternSupplyName = (id: LanternSupply, lang: Lang) => NAMES[id][lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]
