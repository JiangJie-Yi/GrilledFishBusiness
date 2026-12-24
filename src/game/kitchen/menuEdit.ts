/**
 * The menu changed by hand (item 1917, the owner's 「營業期間，上架與下架及改價位是不允的，然後我直接改價位沒改成功，或許要加個確認鍵會比較好。」): a dish put on it, taken off it or priced with the
 * shop shut only; a price typed is put on it once it's confirmed, not key by key. (Key by key, the 「4」 on the way to 「4000」 was the cheapest main on the menu and every small plate was
 * taken down under it (sideDish's capSides), and an emptied box put its old price straight back.)
 */
import { capSides, isSide, type Priced } from './sideDish'

/** the menu as it's changed; with the shop open, as it was */
export const menuChanged = <E>(menu: E[], open: boolean, change: (menu: E[]) => E[]): E[] => (open ? menu : change(menu))

/** what a price typed would come to: what the dish would be put at, and what's to be said of it first: `cap`, a small plate, held at the cheapest main; `sides`, a main under `n` small
 * plates, brought down with it; `loss`, less than it costs to make; null, nothing */
export type PriceAsk = { price: number; say: 'cap' | 'sides' | 'loss' | null; n: number }
/** (`typed` in the books' NT$, null: no price at all; `cost`, what one costs to make) null: nothing to confirm */
export function priceAsk<E extends Priced & { key: string }>(menu: readonly E[], key: string, typed: number | null, cost: number): PriceAsk | null {
  const at = menu.findIndex((e) => e.key === key)
  if (at < 0 || typed === null || !(typed > 0) || !Number.isFinite(typed) || Math.abs(typed - menu[at].price) < 0.005) return null
  const next = menu.map((e, i) => (i === at ? { ...e, price: typed } : e)), after = capSides(next), price = after[at].price
  const n = after.filter((e, i) => i !== at && e.price !== next[i].price).length
  return { price, say: price < typed ? 'cap' : n ? 'sides' : price < cost ? 'loss' : null, n }
}

/** (a game saved before this) small plates left at next to nothing as a main's price was typed: under half their usual price, back to it (never over the cheapest main) */
export const mendSides = <E extends Priced>(menu: E[], usual: (e: E) => number): E[] => {
  const low = (e: E) => isSide(e) && e.price < usual(e) / 2
  return menu.some(low) ? capSides(menu.map((e) => (low(e) ? { ...e, price: usual(e) } : e))) : menu
}
