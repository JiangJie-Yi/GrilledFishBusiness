// (item 2034) The wall by the way in as it stands: what's come to hang on it and when (game/play/wallFame's rules), whether the staff's been on a trip (which
// photograph's in the big frame), and what's just been hung, for the card that shows it, one at a time. App tells it of the days, the customers and the post
// (app/domains/wallFame); written with the game's progress at its save points, its own key, and only 重新開始 clears it.
import { useSyncExternalStore } from 'react'
import type { GuestKind } from '@/data/guests'
import type { FameId } from '@/data/wallFame'
import { caughtUp, gained, hung, inHand, readWall, wallText, type Wall, type WallBooks } from '@/game/play/wallFame'
import { SWAYS } from '@/game/play/wallHang'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { SHOP } from '@/game/world/shopState'
import { keptText } from '@/ui/kit/saveStore'

export const WALL_KEY = 'jgs-wall-1'
/** `carry`: those in the owner's hands on their way to the wall; `sway`: the one just hung, swaying on its nail */
type Here = { wall: Wall; trip: boolean; news: readonly FameId[]; carry: readonly FameId[]; sway: FameId | null }
const STORE = keep(import.meta.hot, 'wall-2034b', { here: { wall: {}, trip: false, news: [], carry: [], sway: null } as Here, begun: false, subs: new Set<() => void>(), held: 0 })
keepsInSave(WALL_KEY, () => wallText(STORE.here.wall))
const set = (h: Partial<Here>) => { STORE.here = { ...STORE.here, ...h }; STORE.subs.forEach((f) => f()) }
const subscribe = (f: () => void) => { STORE.subs.add(f); return () => { STORE.subs.delete(f) } }

export const wallNow = (): Wall => STORE.here.wall
export const useWall = () => useSyncExternalStore(subscribe, () => STORE.here.wall)
/** whether there's been a trip: its photograph's in the big frame, or the opening day's still */
export const useWallTrip = () => useSyncExternalStore(subscribe, () => STORE.here.trip)
/** the shop as it's opened on this page: the wall as it was kept, or, never kept (a shop from before item 2034), what would have come by now; a new game's
 * (`books` null) bare */
export function beginWall(books: WallBooks | null) {
  if (STORE.begun) return
  STORE.begun = true
  if (books) STORE.here = { ...STORE.here, wall: readWall(keptText(WALL_KEY)) ?? caughtUp(books), trip: books.trip }
}
export const wentOnTrip = () => { if (!STORE.here.trip) set({ trip: true }) }
/** one come tonight: kept from now, to be hung once the shop's closed */
export const gainPiece = (id: FameId, day: number, by?: GuestKind) => { if (!(id in STORE.here.wall)) set({ wall: gained(STORE.here.wall, id, day, by) }) }
/** one hung (none said: all that are left), its card shown; which */
export function hangPiece(id?: FameId): FameId[] {
  const { wall, news, carry } = STORE.here, now = id ? inHand(wall).filter((x) => x === id) : inHand(wall)
  if (now.length) set({ wall: hung(wall, id), news: [...news, ...now], carry: carry.filter((x) => !now.includes(x)) })
  return now
}

// ---- in the owner's hands, once the shop's shut (shops/grill/guestbar/wallRound)
export const useWallCarry = () => useSyncExternalStore(subscribe, () => STORE.here.carry)
export const useWallSway = () => useSyncExternalStore(subscribe, () => STORE.here.sway)
export const carryPieces = (carry: readonly FameId[]) => { if (carry.length || STORE.here.carry.length) set({ carry }) }
/** one hung by his hand: on the wall, its card shown, and swaying a little */
export function hangByHand(id: FameId) {
  if (!hangPiece(id).length) return
  set({ sway: id })
  window.setTimeout(() => { if (STORE.here.sway === id) set({ sway: null }) }, SWAYS * 1000 + 400)
}
/** how long his going up for the night waits for it at the most (s of the game, shut and everybody gone) */
const HOLDS = 45
/** shut, and something still to be hung: his going up waits for that, asked each frame (`dt` on; 0 while another job of his has him) */
export function wallHolds(dt: number) {
  if (SHOP.open || SHOP.leaving || !inHand(STORE.here.wall).length) { STORE.held = 0; return false }
  STORE.held += dt
  return STORE.held < HOLDS
}

// ---- its card
export const useWallNews = () => useSyncExternalStore(subscribe, () => STORE.here.news[0] ?? null)
export const wallNewsShown = (id: FameId) => set({ news: STORE.here.news.filter((x) => x !== id) })

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __wall: { get: () => STORE.here, set: (wall: Wall) => set({ wall }), trip: (trip: boolean) => set({ trip }), gain: gainPiece, hang: hangPiece, caughtUp } })
