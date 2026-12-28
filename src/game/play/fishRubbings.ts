// (item 2032) The owner's book of fish rubbings (魚拓): one page to each of the eight rare fish (data/specialFish). He takes a print of the first of a kind he brings home, and of any bigger
// than the one in the book; under it its weight, the day, and how it was eaten. A page he's no print for has only its outline and its season. With all eight, the lady of the
// market's fish stall gives him her family's big-catch flag (大漁旗) to hang in the shop. Pure.
import { isSpecial, SPECIAL_IDS, type SpecialId } from '@/data/specialFish'
import type { Catch } from '@/game/stock/marketTrip'

/** how one was eaten: by himself, with the crew as a treat, by the customers as the day's special, or by the crew after closing */
export type Eaten = 'self' | 'treat' | 'special' | 'crew'
/** a page: the biggest of its kind (kg), the day it was brought home, how that one was eaten (not yet: null), and how many he's had */
export type Page = { kg: number; day: number; how: Eaten | null; times: number }
export type RubbingBook = Readonly<Partial<Record<SpecialId, Page>>>
/** one brought home: a print of it, the first of its kind or the biggest; `new`: a page that had none */
export function rubbed(book: RubbingBook, fish: Catch, day: number): { book: RubbingBook; print: 'new' | 'bigger' | null } {
  if (!isSpecial(fish.id)) return { book, print: null }
  const had = book[fish.id]
  if (!had) return { book: { ...book, [fish.id]: { kg: fish.kg, day, how: null, times: 1 } }, print: 'new' }
  const bigger = fish.kg > had.kg
  return { book: { ...book, [fish.id]: bigger ? { kg: fish.kg, day, how: null, times: had.times + 1 } : { ...had, times: had.times + 1 } }, print: bigger ? 'bigger' : null }
}
/** how the one in the book was eaten, written in as it is (one brought home later leaves it be) */
export function eatenSo(book: RubbingBook, id: string, day: number, how: Eaten): RubbingBook {
  const p = isSpecial(id) ? book[id] : undefined
  return p && p.day === day && p.how !== how ? { ...book, [id]: { ...p, how } } : book
}
export const pagesOf = (book: RubbingBook) => SPECIAL_IDS.filter((id) => book[id]).length
export const isFull = (book: RubbingBook) => pagesOf(book) === SPECIAL_IDS.length
/** as it was kept: only pages that are pages */
export function readBook(x: unknown): RubbingBook {
  const out: Partial<Record<SpecialId, Page>> = {}
  for (const id of SPECIAL_IDS) {
    const p = (x as Record<string, Partial<Page>> | null | undefined)?.[id]
    if (!p || typeof p.kg !== 'number' || !Number.isFinite(p.kg) || p.kg <= 0) continue
    out[id] = { kg: p.kg, day: Number(p.day) || 0, how: p.how === 'self' || p.how === 'treat' || p.how === 'special' || p.how === 'crew' ? p.how : null, times: Math.max(1, Number(p.times) || 1) }
  }
  return out
}
