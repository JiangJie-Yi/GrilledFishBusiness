// (item 1879) The chest under the beckoning cats: what's in it (game/play/treasures' rules), and whether its panel's open. App tells it the
// books as they change (app/domains/treasures); written with the game's progress at its save points, its own key.
import { useSyncExternalStore } from 'react'
import type { TreasureId } from '@/data/treasures'
import { gather, readTreasures, type Got, type TreasureBooks } from '@/game/play/treasures'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'

export const TREASURES_KEY = 'jgs-treasures-1'
const NONE: TreasureBooks = { days: [], guests: 0, stars: null, reviews: 0, tasted: 0, trip: false, house: false }
type Box = { open: boolean; got: Got; books: TreasureBooks }
const STORE = keep(import.meta.hot, 'treasures', { box: { open: false, got: readTreasures(keptText(TREASURES_KEY)) ?? {}, books: NONE } as Box, told: false, subs: new Set<() => void>() })
keepsInSave(TREASURES_KEY, () => JSON.stringify(STORE.box.got))
const put = (b: Partial<Box>) => { STORE.box = { ...STORE.box, ...b }; STORE.subs.forEach((f) => f()) }

export const openTreasureBox = () => put({ open: true })
export const shutTreasureBox = () => put({ open: false })
const subscribe = (f: () => void) => { STORE.subs.add(f); return () => { STORE.subs.delete(f) } }
export const useTreasureBox = () => useSyncExternalStore(subscribe, () => STORE.box)
export const useTreasureOpen = () => useSyncExternalStore(subscribe, () => STORE.box.open)
/** the books as they are now: what they've earned put in the chest, dated `day` (the first telling after the page's loaded not dated: they
 * may be from long before); those newly in, to be told of */
export function tellTreasures(books: Omit<TreasureBooks, 'house'>, day: number): TreasureId[] {
  const all = { ...books, house: 'ooiri' in STORE.box.got }
  const { got, fresh } = gather(STORE.box.got, all, STORE.told ? day : null)
  const first = !STORE.told
  STORE.told = true
  put({ books: all, got })
  return first ? [] : fresh
}
/** the bar full (App's, as its card's queued): the envelope that goes with it; whether it's the first */
export function fullHouseTreasure(day: number): boolean {
  if ('ooiri' in STORE.box.got) return false
  put({ got: { ...STORE.box.got, ooiri: day }, books: { ...STORE.box.books, house: true } })
  return true
}
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __treasures: { get: () => STORE.box, set: (got: Got) => put({ got }), open: openTreasureBox } })
