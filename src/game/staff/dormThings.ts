// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) The things of the room upstairs, by rule (BDD `dorm-things`): what's out by the season, whose things are on whose shelf, and what each
// does as it's clicked or used. Pure: rooms/dorm/things keeps what they're like just now and draws them.
import type { Role } from '@/data/staff'
import type { NatureId } from '@/data/natures'
import { isCold, isHot } from '@/game/guests/dress'
import { dateAt } from '@/game/world/clock'

// ---------------------------------------------------------------- by the season
/** the cold months the low table's a kotatsu and the stove's out, the hot ones the fan; between them neither (the coats' and the heat's months, game/guests/dress) */
export type RoomSeason = 'cold' | 'hot' | 'mild'
export const roomSeason = (day: number, minute = 720): RoomSeason => { const m = dateAt({ day, minute }).getMonth() + 1; return isCold(m) ? 'cold' : isHot(m) ? 'hot' : 'mild' }

// ---------------------------------------------------------------- each one's own shelf at the head of their bed
/** what may stand on one (blender/dorm.py's Nk*), by where: at the back of the middle shelf, by them, on the mat under it to the left and the right, on its top to the left and the right; the
 * pennant on the wall */
export const NOOKS = {
  row: ['Books', 'BooksB'], by: ['Player', 'Facepack', 'Bells'], footL: ['Knives'], footR: ['Bag', 'Ball', 'Shirts'], topL: ['Goal', 'Postcard', 'Cat', 'Cup'], topR: ['Sake', 'Handheld', 'Bear'], wall: ['Pennant'],
} as const
export type Nook = (typeof NOOKS)[keyof typeof NOOKS][number]
/** by what they're like; by what they do down in the shop; and a woman's own */
const BY_NATURE: Readonly<Record<NatureId, readonly Nook[]>> = {
  cool: ['Books', 'Player', 'Postcard'], bold: ['Bells', 'Ball', 'Cup', 'Pennant'], sunny: ['Ball', 'Postcard', 'Player'], gentle: ['BooksB', 'Cat', 'Shirts'],
  shy: ['Books', 'Handheld', 'Cat'], hasty: ['BooksB', 'Bag', 'Goal'], dreamy: ['BooksB', 'Player', 'Postcard', 'Bear'], sharp: ['Books', 'Goal', 'Bag'],
}
const BY_ROLE: Partial<Record<Role, readonly Nook[]>> = { chef: ['Knives', 'Sake'], sous: ['Knives', 'Goal'], stock: ['Bells'], server: ['Bag'] }
const slotOf = (n: Nook) => (Object.keys(NOOKS) as (keyof typeof NOOKS)[]).find((s) => (NOOKS[s] as readonly string[]).includes(n))!
/** what one living in has on theirs: never two in the one place, always something to read and something on its top, the same however often it's asked */
export function shelfOf(who: { id: string; role: Role; female?: boolean; nature?: NatureId }): Nook[] {
  const out = new Map<keyof typeof NOOKS, Nook>(), put = (n: Nook) => { const s = slotOf(n); if (!out.has(s)) out.set(s, n) }
  let h = 7
  for (const c of who.id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  for (const n of who.nature ? BY_NATURE[who.nature] : []) put(n)
  for (const n of BY_ROLE[who.role] ?? []) put(n)
  if (who.female) { put('Facepack'); put('Bear') }
  put(h % 2 ? 'Books' : 'BooksB')
  put((['Goal', 'Postcard', 'Cat', 'Cup'] as const)[h % 4])
  put(h % 3 ? 'Shirts' : 'Bag')
  return [...out.values()]
}
