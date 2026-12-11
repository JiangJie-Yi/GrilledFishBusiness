// What the menu board out before the door says (item 1498, the owner's 「門口外可以放一個菜單」: a roofed A-frame chalkboard, the menu as it
// stands chalked on it), and how it's laid out in its one or two columns. Pure rules: shops/grill/guestbar/menuBoard draws them.
import { sectionName, sectionOf, type Section } from '@/data/kitchenDishes'
import { tagSplit } from './menuTags'

/** a dish as the board reads it (the shop's menu as it stands: bar's SHOP_MENU) */
export type BoardDish = { name: string; ja?: string; price: number; id?: string }
/** a line of it: a dish and its price, or a section's name over its dishes */
export type BoardRow = { name: string; price: number; head?: boolean }
export type BoardLang = 'zh' | 'ja' | 'en'

/** its lines: the menu's dishes in its order, each name once (the shop's Japanese names in Japanese and in English, as the wall's tags have
 * them), each section's name, in the page's language, before its dishes where the menu has more than one section */
export function boardRows(dishes: readonly BoardDish[], lang: BoardLang): BoardRow[] {
  const ja = lang !== 'zh'
  const rows: BoardRow[] = []
  const heads = new Set(dishes.map((d) => sectionOf(d.id ?? ''))).size > 1
  let last: Section | null = null
  for (const d of dishes) {
    const name = ja ? d.ja || d.name : d.name
    if (rows.some((r) => !r.head && r.name === name)) continue
    const s = sectionOf(d.id ?? '')
    if (heads && s !== last) rows.push({ name: sectionName(s, lang), price: 0, head: true })
    last = s
    rows.push({ name, price: d.price })
  }
  return rows
}

/** how many of its lines go in its first column (the rest in the second): all of them while one column holds them (`most` lines at the
 * least height a line may have), else as the wall's tags' two rows are shared (menuTags' tagSplit: near half, at a section's name within 3
 * of it), and never a section's name left at the foot of the first column, away from its dishes */
export function boardSplit(rows: readonly BoardRow[], most: number): number {
  let split = tagSplit(rows.map((r) => !!r.head), Math.max(most, Math.ceil(rows.length / 2)))
  while (split > 0 && split < rows.length && rows[split - 1].head) split--
  return split
}
