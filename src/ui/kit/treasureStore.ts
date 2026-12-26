// (items 1879, 1979) The treasure chest under the beckoning cats: what's in it and where each lies (game/play/treasures' rules), whether its panel's open, and
// what's just come into it, for the card that shows it (ui/hud/TreasureFound), one at a time. App tells it the books as they change and who's given
// what (app/domains/treasures); written with the game's progress at its save points, its own key.
import { useSyncExternalStore } from 'react'
import type { GuestKind } from '@/data/guests'
import type { TreasureId } from '@/data/treasures'
import { chestText, gather, laid, luckOf, put, readChest, tidied, type Chest, type Got, type Spot, type TreasureBooks } from '@/game/play/treasures'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'

export const TREASURES_KEY = 'jgs-treasures-1'
const NONE: TreasureBooks = { days: [], guests: 0, stars: null, reviews: 0, tasted: 0, trip: false, house: false }
type Box = Chest & { open: boolean; books: TreasureBooks; news: readonly TreasureId[] }
const STORE = keep(import.meta.hot, 'treasures-1979', { box: { open: false, ...readChest(keptText(TREASURES_KEY)), books: NONE, news: [] } as Box, told: false, subs: new Set<() => void>() })
keepsInSave(TREASURES_KEY, () => chestText(STORE.box))
const set = (b: Partial<Box>) => { STORE.box = { ...STORE.box, ...b }; STORE.subs.forEach((f) => f()) }

export const openTreasureBox = () => set({ open: true })
export const shutTreasureBox = () => set({ open: false })
const subscribe = (f: () => void) => { STORE.subs.add(f); return () => { STORE.subs.delete(f) } }
export const useTreasureBox = () => useSyncExternalStore(subscribe, () => STORE.box)
export const useTreasureOpen = () => useSyncExternalStore(subscribe, () => STORE.box.open)
/** what's in it now, for those that aren't drawn */
export const treasuresGot = (): Got => STORE.box.got
/** how many more customers the lucky ones bring (1.01 a hundredth more) */
export const treasureLuck = () => luckOf(STORE.box.got)
/** the first day a tourist from abroad ate here (null, none yet): their postcard comes some days after */
export const touristDay = () => STORE.box.tourist
export const touristIn = (day: number) => { if (STORE.box.tourist === null) set({ tourist: day }) }

// ---- what's come into it
/** the one to show now (null: none) */
export const useTreasureNews = () => useSyncExternalStore(subscribe, () => STORE.box.news[0] ?? null)
/** its card shown */
export const showTreasure = (id: TreasureId) => { if (!STORE.box.news.includes(id)) set({ news: [...STORE.box.news, id] }) }
/** its card gone: the next one's up */
export const treasureShown = (id: TreasureId) => set({ news: STORE.box.news.filter((x) => x !== id) })
/** one come in: there and kept at once, whatever becomes of its parcel */
export const gainTreasure = (id: TreasureId, day: number, by?: GuestKind) => set({ got: put(STORE.box.got, id, day, by) })
/** the books as they are now: what they've earned put in the chest, dated `day` (the first telling after the page's loaded not dated: they
 * may be from long before); those newly in, to be told of */
export function tellTreasures(books: Omit<TreasureBooks, 'house'>, day: number): TreasureId[] {
  const all = { ...books, house: 'ooiri' in STORE.box.got }
  const { got, fresh } = gather(STORE.box.got, all, STORE.told ? day : null)
  const first = !STORE.told
  STORE.told = true
  set({ books: all, got })
  return first ? [] : fresh
}
/** the bar full (App's, as its card's queued): the envelope that goes with it; whether it's the first */
export function fullHouseTreasure(day: number): boolean {
  if ('ooiri' in STORE.box.got) return false
  set({ got: put(STORE.box.got, 'ooiri', day), books: { ...STORE.box.books, house: true } })
  return true
}

// ---- laying them out
/** one laid down somewhere else: whether it went there (game/play/treasures' laid) */
export function layTreasure(id: TreasureId, at: Spot): boolean {
  const got = laid(STORE.box.got, id, at)
  if (got) set({ got })
  return got !== null
}
export const tidyTreasures = () => set({ got: tidied(STORE.box.got) })
/** looked at: no longer new */
export function treasureSeen(id: TreasureId) {
  const k = STORE.box.got[id]
  if (!k?.fresh) return
  const { fresh: _, ...rest } = k
  set({ got: { ...STORE.box.got, [id]: rest } })
}
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __treasures: { get: () => STORE.box, set: (got: Got) => set({ got }), open: openTreasureBox, gain: gainTreasure, show: showTreasure } })
