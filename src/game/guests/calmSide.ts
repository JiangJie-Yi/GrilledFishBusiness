/**
 * (item 1582, the owner's 「送小菜跟飲料的價格是怎算的? 應該對照現有菜色與冷凍櫃飲品」) The dish given on the house to a grown-up kept waiting
 * (game/calm's 送小菜): it was a plate of edamame at a flat NT$30, and there's no edamame on the menu. Now one of tonight's own: a single dish
 * off the menu (not a set of them nor a set meal, not a soup or a drink), with the stock for a portion of it, the one that costs the shop
 * least to make (a grilled vegetable, a rice ball), as a real shop sends out what costs it little and what it has plenty of: of two as
 * cheap, the one with more portions left, then the one first on the menu. Its cost is booked as an order of it is costed (economy's
 * entryCost: its food at costOf, and what's put on it), and a portion of it comes out of stock as an order's does (its seasonings' doses,
 * a rice ball's nori); none on the menu in stock, there's none to give.
 * (Item 1673, the owner's 「菜單新增毛豆之類的小菜，給客人道歉時可用，就不用主菜了」: a small plate off the menu first (edamame, chilled
 * tofu, pickles: game/kitchen/sideDish), the cheapest of them to make; only with none of them on the menu in stock, one of its own dishes
 * as before.)
 * (Item 2023, the owner's 「如果送小菜會真的有人料理有人端去送。」: it's made and carried out now, so only what's made off the fire can be given
 * (madeSide), and rather one they've not ordered themselves; what's promised others and not begun on yet is counted out of the stock (lessOwed). With none of those to be had, a soup
 * (soupSide): the miso soup's ladled from the pot and carried out the same.)
 */
import { DISHES } from '@/data/menu'
import { findItem, partEn, type Entry } from '@/data/recipes'
import { KITCHEN_IDS, sectionOf } from '@/data/kitchenDishes'
import { canServe, entryCost, needOf, portionsLeft, takeNeed, type Stock } from '@/game/money/economy'
import { RICE_STOCK, tidy, type RiceMix } from '@/game/kitchen/riceKinds'
import { isSide } from '@/game/kitchen/sideDish'

export type CalmSide = {
  /** the menu's entry given */
  entry: Entry
  /** what it costs the shop to make (economy's entryCost, as an order of it's costed) */
  cost: number
  /** what it sells for on tonight's menu */
  price: number
  /** its name as the menu has it, in each language */
  names: { zh: string; ja: string; en: string }
  /** the change to the stock as a portion's made (what it takes, less; what's cut, cut from a whole one as an order's is) */
  take: Stock
}

/** whether a menu entry could go out as a small dish on the house: a single dish (not a set of them, nor a set meal), not a soup or a drink
 * (the miso soup, the egg-drop soup, the sake) */
export function sideFit(e: Entry) {
  if (e.parts.length !== 1) return false
  const id = e.parts[0].id, d = DISHES.find((x) => x.id === e.shop)
  if (!d || d.bases.some((b) => b.id === id)) return false
  const sec = sectionOf(id)
  return sec !== 'soup' && sec !== 'drink'
}

/** the dish given to calm a grown-up kept waiting, off tonight's `menu` as `stock` stands; null: none of the menu's in stock to give. (Item 2021) `rice`: what's in the pot. (Item 2023) `fit`: which of
 * them could be */
export function calmSideOf(menu: readonly Entry[], stock: Stock, rice?: RiceMix, fit = sideFit): CalmSide | null {
  let best: Entry | null = null, bestCost = Infinity, bestLeft = 0, bestSide = false
  for (const e of menu) {
    if (!fit(e) || !canServe(e, stock)) continue
    const cost = entryCost(e, {}, rice), left = portionsLeft(e, stock), side = isSide(e)
    // (item 1673: a small plate before any other dish, whatever it costs)
    if (bestSide && !side) continue
    if ((side && !bestSide) || cost < bestCost || (cost === bestCost && left > bestLeft)) { best = e; bestCost = cost; bestLeft = left; bestSide = side }
  }
  const e = best
  if (!e) return null
  const after = takeNeed(stock, needOf(e))
  if (!after) return null
  const take: Stock = {}
  for (const [k, q] of Object.entries(after)) if (q !== (stock[k] ?? 0)) take[k] = k === RICE_STOCK ? tidy(q - (stock[k] ?? 0)) : q - (stock[k] ?? 0)
  const p = e.parts[0], d = DISHES.find((x) => x.id === e.shop)!
  const en = partEn(findItem(d, p.id)?.en, p.dabs, d.roast ? 'grill' : 'plain', p.id) ?? p.name
  return { entry: e, cost: bestCost, price: e.price, names: { zh: e.name, ja: e.ja, en }, take }
}

/** (item 2023) what's made for it on the spot and carried out to them: a dish of the board's, the stove's or the fryer's (a grilled one would wait its turn on the
 * fire with what everybody's ordered) */
export const madeSide = (e: Entry) => sideFit(e) && KITCHEN_IDS.has(e.parts[0].id)

/** (item 2023) and with none of those to give, a soup off the menu: the egg-drop soup, made at the stove, or the miso soup, a bowl out of the pot */
const MISO = 'MisoSoup'
export const soupSide = (e: Entry) => e.parts.length === 1 && sectionOf(e.parts[0].id) === 'soup'

/** which can be given of so much of a menu (calmSideOf, as the stock stands) */
type SideOf = (menu: readonly Entry[], fit?: (e: Entry) => boolean) => CalmSide | null
/** (item 2023) the one of `menu` made for them and carried out; one they've ordered themselves (`not`) only with nothing else to give; else a soup, the miso soup with the pot `hot`, never a second bowl
 * to one who's ordered theirs */
export function treatSide(menu: readonly Entry[], not: readonly string[], of: SideOf, hot = false): CalmSide | null {
  const made = menu.filter(madeSide), id = (e: Entry) => e.parts[0].id
  return (not.length ? of(made.filter((e) => !not.includes(id(e)))) : null) ?? of(made)
    ?? of(menu.filter((e) => soupSide(e) && !not.includes(id(e)) && (hot || id(e) !== MISO)), soupSide)
}
/** (item 2023) and why there's none, for the button to say: nothing on the menu that could be given (stocking up wouldn't help), the miso soup not hot yet, or all there is of them out of stock */
export type NoSide = 'menu' | 'pot' | 'stock'
export function whyNoSide(menu: readonly Entry[], of: SideOf, hot: boolean, not: readonly string[] = []): NoSide {
  const could = menu.filter((e) => madeSide(e) || (soupSide(e) && !not.includes(e.parts[0].id)))
  return !could.length ? 'menu' : !hot && of(could.filter((e) => e.parts[0].id === MISO), soupSide) ? 'pot' : 'stock'
}

/** (item 2023) the stock less a portion of each dish promised already and not begun on yet: its food's taken only as the cook takes it up */
export function lessOwed(stock: Stock, menu: readonly Entry[], owed: readonly string[]): Stock {
  let left = stock
  for (const id of owed) {
    const e = menu.find((x) => x.parts.length === 1 && x.parts[0].id === id)
    left = (e && takeNeed(left, needOf(e))) ?? left
  }
  return left
}
