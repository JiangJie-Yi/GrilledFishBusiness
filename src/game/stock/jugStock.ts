// (item 1777) The water dispenser's bottles (game/service/waterJug): the spare full ones kept in the stock room, one put on as the one on it
// runs dry (guestbar/stocker), the empty taken back by the water company as it brings the next. Kept in stock as the other consumables are
// (game/stock/supplies), bought by the pack in the stock's supplies tab, ordered by the stock keeper once they're low (game/money/economy's
// restockOrder).
import type { Lang } from '@/data/i18n'
import { yen } from '@/data/osaka'

/** spare full bottles, one by one */
export const JUG = 'supply:waterjug'
export const isJugSupply = (id: string) => id === JUG
/** (item 1738: what it costs in Osaka, in yen, in the books' NT$) a pack of two 20 L bottles of water delivered for a dispenser, about
 * ¥1,900 a bottle (a water company's 業務用 bottles; the empties are its own, taken back) */
export const JUG_PACK = { jugs: 2, cost: yen(3800) }
/** a new shop's spares (the one on the dispenser besides, full) */
export const JUG_START = 2
/** the stock keeper orders a pack once there are fewer spares than this */
export const JUG_LOW = 2

/** packs of bottles bought in: how many bottles, what they cost */
export const jugOrder = (packs: number) => ({ n: packs * JUG_PACK.jugs, cost: packs * JUG_PACK.cost })
/** what the stock keeper orders of them: a pack once the spares are fewer than JUG_LOW, else nothing */
export const jugRestock = (stock: Readonly<Record<string, number>>) => ((stock[JUG] ?? 0) < JUG_LOW ? [{ id: JUG, ...jugOrder(1) }] : [])

const NAME: [string, string, string] = ['桶裝水', 'ウォーターボトル', 'Water jugs']
export const jugName = (lang: Lang) => NAME[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]
