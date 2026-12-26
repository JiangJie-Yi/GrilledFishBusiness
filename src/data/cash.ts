// (item 1978, the owner's 「每當切換幣值時它是會變動的(美、台、日幣，面額大小及實際樣式)」) The money itself, in each of the currencies the player
// can have shown (data/currency): the notes and coins each has, what a sum in the books (NT$) comes to in them, and how they're named. Till then
// every drawer held yen whatever was picked, the books' figures taken for yen as they stood.
//
// A sum of money in the hand is counted in its currency's smallest coin: yen, NT$, and for US dollars the cent.
import { currencyNow, inCurrency, PLACES, RATE, SYMBOL, type Currency } from './currency'
import type { Lang } from './i18n'

/** a currency's notes and its coins, each by what it's worth (in the smallest coin), the biggest first; `all` both */
export interface CashKinds { readonly notes: readonly number[]; readonly coins: readonly number[]; readonly all: readonly number[] }
const kinds = (notes: readonly number[], coins: readonly number[]): CashKinds => ({ notes, coins, all: [...notes, ...coins] })
/** the ones in everyday use: yen without the 2000 note, NT$ without the 2000 and the 200, dollars up to the twenty (the note cash machines give out) */
export const CASH: Readonly<Record<Currency, CashKinds>> = {
  JPY: kinds([10000, 5000, 1000], [500, 100, 50, 10, 5, 1]),
  NTD: kinds([1000, 500, 100], [50, 10, 5, 1]),
  USD: kinds([2000, 1000, 500, 100], [25, 10, 5, 1]),
}
/** how many of the smallest coin one yen, NT$ or dollar is */
export const UNITS: Readonly<Record<Currency, number>> = { JPY: 1, NTD: 1, USD: 100 }

/** whether it's a note (the rest are coins) */
export const isNote = (v: number, cur: Currency = currencyNow()) => v >= CASH[cur].notes[CASH[cur].notes.length - 1]
/** a sum in the books (NT$) as it's handed over in `cur`: to the smallest coin, as it's shown (money) */
export const unitsOf = (ntd: number, cur: Currency = currencyNow()) => Math.round(inCurrency(ntd, cur) * UNITS[cur])
/** what so much of `cur` is worth in the books (NT$, not rounded) */
export const worthOf = (units: number, cur: Currency = currencyNow()) => (units / UNITS[cur]) * RATE[cur]

/** a sum of the money itself, its figure alone: 4,250, 680, 20.61 (the register's displays) */
export const cashFigure = (units: number, cur: Currency = currencyNow()) => (units / UNITS[cur]).toLocaleString('en-US', { minimumFractionDigits: PLACES[cur], maximumFractionDigits: PLACES[cur] })
/** a sum of the money itself as it's written: ¥4,250, NT$680, US$20.61 */
export const cashText = (units: number, cur: Currency = currencyNow()) => SYMBOL[cur] + cashFigure(units, cur)
/** a note's or a coin's own figure, short: 1,000, 500; $20, 25¢ */
export const faceText = (v: number, cur: Currency = currencyNow()) => (cur !== 'USD' ? v.toLocaleString('en-US') : v >= 100 ? `$${v / 100}` : `${v}¢`)

const US_COIN: Readonly<Record<number, string>> = { 25: 'quarters', 10: 'dimes', 5: 'nickels', 1: 'pennies' }
/** what it's called, in the page's language: 1,000 元鈔票, 500円玉, $20 bills */
export function cashName(lang: Lang, v: number, cur: Currency = currencyNow()): string {
  const note = isNote(v, cur), n = (cur === 'USD' && note ? v / 100 : v).toLocaleString('en-US')
  if (lang === 'ja') return cur === 'JPY' ? `${n}円${note ? '札' : '玉'}` : cur === 'NTD' ? `${n}元${note ? '札' : '硬貨'}` : note ? `${n}ドル札` : `${n}セント硬貨`
  if (lang === 'en') return cur === 'USD' ? (note ? `$${n} bills` : US_COIN[v]) : `${SYMBOL[cur]}${n} ${note ? 'notes' : 'coins'}`
  return cur === 'JPY' ? `${n} 日圓${note ? '鈔票' : '硬幣'}` : cur === 'NTD' ? `${n} 元${note ? '鈔票' : '硬幣'}` : note ? `${n} 美元鈔票` : `${n} 美分硬幣`
}

/** a sum in the fewest notes and coins, one by one, the biggest first: what's laid on the tray, at most `most` of them */
export function piecesOf(units: number, cur: Currency = currencyNow(), most = 15): number[] {
  const out: number[] = []
  let left = Math.max(0, Math.round(units))
  for (const k of CASH[cur].all) while (left >= k && out.length < most) { out.push(k); left -= k }
  return out
}
