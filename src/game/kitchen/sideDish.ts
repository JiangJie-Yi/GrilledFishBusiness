/**
 * The small plates on the menu (item 1673, the owner's 「菜單新增毛豆之類的小菜，給客人道歉時可用，就不用主菜了……標價要注意不要有小菜價格
 * 大於主菜」): edamame, chilled tofu, pickles (data/kitchenDishes' SIDE_IDS, the menu's 小菜 section). No small plate is ever dearer than the
 * cheapest main dish on the same menu: as a real izakaya prices its otsumami under everything that's a dish of its own. The mains are what
 * isn't a small plate, a basic (white rice, miso soup), a soup or a drink; a set counts as one at its own price. With no main on the menu,
 * nothing to keep them under.
 */
import { SIDE_IDS, sectionOf } from '@/data/kitchenDishes'
import { YEN, yen } from '@/data/osaka'
import { MENU_BASICS } from '@/game/kitchen/menuMix'

export type Priced = { price: number; parts: readonly { id: string }[] }

/** whether an entry is a small plate (a single one: its first part's) */
export const isSide = (e: Priced) => e.parts.length === 1 && SIDE_IDS.has(e.parts[0].id)
/** whether an entry is a main dish: not a small plate, not a basic, a soup or a drink */
export function isMain(e: Priced) {
  const id = e.parts[0]?.id ?? ''
  if (isSide(e) || MENU_BASICS.has(id)) return false
  const sec = sectionOf(id)
  return sec !== 'soup' && sec !== 'drink'
}
/** the most a small plate may be on this menu: the cheapest main's price (Infinity: no main on it) */
export const sideCap = (menu: readonly Priced[]) => menu.reduce((n, e) => (isMain(e) ? Math.min(n, e.price) : n), Infinity)
/** the menu with every small plate dearer than its cheapest main brought down to it (on the menu's ¥10 grid, down: item 1738, it was NT$5);
 * the same array when none is */
export function capSides<E extends Priced>(menu: E[]): E[] {
  const cap = sideCap(menu)
  if (!Number.isFinite(cap)) return menu
  const most = Math.max(yen(10), yen(Math.floor(cap / YEN / 10 + 1e-6) * 10))
  if (!menu.some((e) => isSide(e) && e.price > most)) return menu
  return menu.map((e) => (isSide(e) && e.price > most ? { ...e, price: most } : e))
}
