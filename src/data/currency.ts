// (item 1738, the owner's 「貨幣單位可以選，有NTD、JPD、USD」) The money shown, in the currency the player picks: the books are kept in NT$ as
// ever (every sum in the game, the saves, the prices: data/osaka's rate takes the yen in), and only what's shown is turned into yen or US
// dollars, at fixed rates, by one function (money). The pick is a setting (ui/kit/currency keeps it in localStorage), held here so the words in
// data (the lines, the tips) can say their sums in it too.
import { YEN } from './osaka'

export type Currency = 'NTD' | 'JPY' | 'USD'
export const CURRENCIES: readonly Currency[] = ['NTD', 'JPY', 'USD']
/** NT$ to one of each (the books' rates: the yen data/osaka's, about the year's (2026: USD/TWD 31.9 on the year's daily mean, 32.98 on
 * 12-08, the central bank's); one US dollar 33) */
export const RATE: Record<Currency, number> = { NTD: 1, JPY: YEN, USD: 33 }
/** what's written before the figure */
export const SYMBOL: Record<Currency, string> = { NTD: 'NT$', JPY: '¥', USD: 'US$' }
/** the places after the point: none for NT$ and yen, two for US dollars */
export const PLACES: Record<Currency, number> = { NTD: 0, JPY: 0, USD: 2 }

let current: Currency = 'NTD'
const subs = new Set<() => void>()
/** the currency shown now */
export const currencyNow = () => current
/** the currency shown from now on (the setting's: ui/kit/currency) */
export function setCurrency(c: Currency) {
  if (c === current || !CURRENCIES.includes(c)) return
  current = c
  for (const f of subs) f()
}
/** told whenever the currency shown changes */
export const onCurrency = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** a currency's name as kept (anything else, NT$) */
export const currencyOf = (s: string | null | undefined): Currency => (CURRENCIES.includes(s as Currency) ? (s as Currency) : 'NTD')

/** a sum in the books (NT$) as so much of another currency (not rounded) */
export const inCurrency = (ntd: number, cur: Currency = current) => ntd / RATE[cur]
/** a sum as it's handed over: a number, or one already written out with its thousands' commas (the lines' own `n.toLocaleString()`) */
const sumOf = (x: number | string) => (typeof x === 'number' ? x : Number(x.replace(/,/g, '')))
/** a sum's figure alone, no symbol: grouped by thousands, to its currency's places ("1,234", "12.34"); minus before it */
export function moneyFigure(x: number | string, cur: Currency = current) {
  const ntd = sumOf(x)
  if (!Number.isFinite(ntd)) return String(x)
  const v = inCurrency(ntd, cur), p = PLACES[cur]
  const r = Math.round(v * 10 ** p) / 10 ** p
  const n = Object.is(r, -0) ? 0 : r
  return n.toLocaleString('en-US', { minimumFractionDigits: p, maximumFractionDigits: p })
}
/** a sum in the books (NT$) as it's shown: its symbol and figure (NT$1,234 / ¥5,876 / US$37.39), a minus before the symbol */
export function money(ntd: number | string, cur: Currency = current) {
  const f = moneyFigure(ntd, cur)
  return f.startsWith('-') ? `-${SYMBOL[cur]}${f.slice(1)}` : `${SYMBOL[cur]}${f}`
}
/** the places after the point for the small sums (a day's water and power, a kWh's rate): a tenth of a NT$, whole yen, cents */
export const FINE_PLACES: Record<Currency, number> = { NTD: 1, JPY: 0, USD: 2 }
/** a small sum's figure alone, no symbol, to FINE_PLACES */
export function fineFigure(ntd: number, cur: Currency = current) {
  const v = inCurrency(ntd, cur), p = FINE_PLACES[cur], r = Math.round(v * 10 ** p) / 10 ** p
  return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', { minimumFractionDigits: p, maximumFractionDigits: p })
}
/** a small sum as it's shown, to FINE_PLACES (NT$3.4 / ¥16 / US$0.10) */
export function moneyFine(ntd: number, cur: Currency = current) {
  const f = fineFigure(ntd, cur)
  return f.startsWith('-') ? `-${SYMBOL[cur]}${f.slice(1)}` : `${SYMBOL[cur]}${f}`
}
