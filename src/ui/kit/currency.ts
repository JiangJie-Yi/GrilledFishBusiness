import { useSyncExternalStore } from 'react'
import { currencyNow, currencyOf, onCurrency, setCurrency, type Currency } from '@/data/currency'

// (item 1738) The currency shown, a setting: kept in the browser the moment it's picked (its own key, never cleared with the game's on a load
// or by 重新開始: what the player prefers, not the game's), read as this module loads (main.tsx imports it first thing), so the first sum drawn
// is already in it. The sums themselves are data/currency's.

/** the setting's key in localStorage */
export const CURRENCY_KEY = 'jgs-currency-1'
/** (item 1978: on the page too, for the coin drawn before a sum (styles/office.css): 元, ¥ or $) */
const mark = () => { if (typeof document !== 'undefined') document.documentElement.dataset.currency = currencyNow() }
try { setCurrency(currencyOf(localStorage.getItem(CURRENCY_KEY))) } catch { /* (storage blocked: NT$) */ }
mark()

/** the currency picked, kept */
export function pickCurrency(c: Currency) {
  setCurrency(c)
  mark()
  try { localStorage.setItem(CURRENCY_KEY, c) } catch { /* (storage blocked: for this visit only) */ }
}
/** the currency shown, drawn again as it changes */
export const useCurrency = () => useSyncExternalStore(onCurrency, currencyNow)
