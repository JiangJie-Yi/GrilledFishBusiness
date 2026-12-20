// (item 1792) The water dispenser's paper cups (game/service/paperCups): the spare sleeves kept in the stock room, one fed into the tube on the
// wall as it runs low (guestbar/stocker). Kept in stock as the other consumables are (game/stock/supplies), bought by the case in the stock's
// supplies tab, ordered by the stock keeper once they're low (game/money/economy's restockOrder).
import type { Lang } from '@/data/i18n'
import { yen } from '@/data/osaka'
import { SLEEVE } from '@/game/service/paperCups'

/** spare sleeves of paper cups (SLEEVE in each), one by one */
export const CUPS = 'supply:papercups'
export const isCupSupply = (id: string) => id === CUPS
/** (item 1738: what it costs in Osaka, in yen, in the books' NT$) a case of forty sleeves (a thousand 9 oz paper cups for water, a
 * wholesaler's 業務用 case, about ¥2.6 a cup) */
export const CUP_CASE = { sleeves: 40, cost: yen(2600) }
/** a new shop's spare sleeves (the one in the tube besides): two hundred cups, a few nights' */
export const CUPS_START = 8
/** the stock keeper orders a case once there are fewer spare sleeves than this (a busy night's two or three) */
export const CUPS_LOW = 3
/** cups in a sleeve (the tube's own count) */
export const CUPS_A_SLEEVE = SLEEVE

/** cases of cups bought in: how many sleeves, what they cost */
export const cupOrder = (cases: number) => ({ n: cases * CUP_CASE.sleeves, cost: cases * CUP_CASE.cost })
/** what the stock keeper orders of them: a case once the spare sleeves are fewer than CUPS_LOW, else nothing */
export const cupRestock = (stock: Readonly<Record<string, number>>) => ((stock[CUPS] ?? 0) < CUPS_LOW ? [{ id: CUPS, ...cupOrder(1) }] : [])

const NAME: [string, string, string] = ['紙杯', '紙コップ', 'Paper cups']
export const cupName = (lang: Lang) => NAME[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]
