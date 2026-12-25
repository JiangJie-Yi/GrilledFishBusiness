// What the menu board out before the door says (item 1498, the owner's 「門口外可以放一個菜單」: a roofed A-frame chalkboard, the menu as it
// stands chalked on it), and how it's laid out in its one or two columns. Pure rules: shops/grill/guestbar/menuBoard draws them.
import { sectionName, sectionOf, type Section } from '@/data/kitchenDishes'
import { tagSplit } from './menuTags'

/** a dish as the board reads it (the shop's menu as it stands: bar's SHOP_MENU) */
export type BoardDish = { name: string; ja?: string; en?: string; note?: string; price: number; id?: string }
/** a line of it: a dish and its price (`note`: what goes on it, in English, in smaller words after its name), or a section's name over its dishes */
export type BoardRow = { name: string; price: number; head?: boolean; note?: string }
export type BoardLang = 'zh' | 'ja' | 'en'

/** a dish's name in the page's language (item 1938, the owner's 「菜單沒英語系」: in English it was the shop's Japanese one); with none of its own in it, as it's called in the shop */
export const boardName = (d: BoardDish, lang: BoardLang) => (lang === 'ja' ? d.ja : lang === 'en' ? d.en : d.name) || d.name
/** its lines, the wall's tags' too: the menu's dishes in its order, each once, in the page's language, each section's name before its dishes where the menu has more than one section */
export function boardRows(dishes: readonly BoardDish[], lang: BoardLang): BoardRow[] {
  const rows: BoardRow[] = []
  const heads = new Set(dishes.map((d) => sectionOf(d.id ?? ''))).size > 1
  let last: Section | null = null
  for (const d of dishes) {
    const name = boardName(d, lang), note = lang === 'en' && d.en ? d.note : undefined
    if (rows.some((r) => !r.head && r.name === name && r.note === (note || undefined))) continue
    const s = sectionOf(d.id ?? '')
    if (heads && s !== last) rows.push({ name: sectionName(s, lang), price: 0, head: true })
    last = s
    rows.push(note ? { name, price: d.price, note } : { name, price: d.price })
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

/** a line's widths written in full (px): its name's, and its price's (none for a section's name) */
export type RowWide = { name: number; price: number; head?: boolean }
/** a dish's line's room besides its name and its price: its margins and the least of the dots led between them (px) */
export const LEAD_ROOM = 26
/** a section's name's room past it (px: the start of its wavy line) */
export const HEAD_ROOM = 12

/** how big a line's name is written in a column `wide` across, of its full size: 1 where it fits, else cut down to fit (never wrapped) */
export function rowScale(r: RowWide, wide: number): number {
  const room = wide - (r.head ? HEAD_ROOM : r.price + LEAD_ROOM)
  return r.name <= room ? 1 : Math.max(0, room) / r.name
}

/** the two columns' widths out of `wide` (the gap between them taken out): the smallest name on the board as big as it can be, the column
 * with the longer names the wider for it (as wide as each other, the Japanese board's grilled dishes' long names were cut down to 8 px with
 * half the other column empty); of those, the nearest to an even split */
export function boardWidths(first: readonly RowWide[], second: readonly RowWide[], wide: number): [number, number] {
  const least = (rows: readonly RowWide[], w: number) => rows.reduce((m, r) => Math.min(m, rowScale(r, w)), 1)
  let best = Math.round(wide / 2), most = -1
  for (let a = Math.round(wide / 4); a <= Math.round((wide * 3) / 4); a++) {
    const s = Math.min(least(first, a), least(second, wide - a))
    if (s > most + 1e-9 || (s > most - 1e-9 && Math.abs(a - wide / 2) < Math.abs(best - wide / 2))) { best = a; most = s }
  }
  return [best, wide - best]
}
