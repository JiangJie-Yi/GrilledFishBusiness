// (item 1977) Where a supplier's van and its driver are just now (guestbar/delivery says so each frame), for those outside that component who go by it: whoever's coming
// in or going out while it's crossing before the door, the floor's staff and the stock keeper at the stock room, the cats out on the street. No React.
import { keep } from '@/game/system/hotKeep'

export const VAN_NOW = keep(import.meta.hot, 'VAN_NOW', {
  /** what it stands on of the road, in the room floor's frame ([x0, z0, x1, z1]; null: none's about) */
  on: null as [number, number, number, number] | null,
  /** the last frame (performance.now()) it was on the way people cross to the door by, or about to be; its driver in the stock room's lane, or waiting to go in */
  crossAt: -1e9, laneAt: -1e9, wantsAt: -1e9,
  /** boxes stood before the back door, not put away yet */
  boxes: 0,
  /** the last box is down and he hasn't had it signed for yet: whoever's in for it says so after him (GuestBar3D) */
  toSign: false,
})
/** whether one at the front door, going `out` or coming in, lets somebody through it first (GuestBar3D's, as its customers ask it; `waited`: how long so far, s) */
export const DOOR_ASK: { waits: (out: boolean, waited: number) => boolean } = { waits: () => false }
/** (these let go of by themselves: asked of a delivery no longer there, a moment later nobody's kept waiting) */
const FRESH_MS = 300
export const vanCrossing = () => performance.now() - VAN_NOW.crossAt < FRESH_MS
export const vanInLane = () => performance.now() - VAN_NOW.laneAt < FRESH_MS
/** he's at the doorway with his arms full: the lane kept for him next */
export const vanWantsLane = () => performance.now() - VAN_NOW.wantsAt < FRESH_MS
/** the way out by the back door's free of his boxes and of him */
export const backDoorClear = () => !VAN_NOW.boxes && !vanInLane()

/** the drivers' ids, one to a firm: none of the shop's staff (not greeted as one come in to work, nothing of the crew's asked of them) */
export const courierId = (van: string) => `courier-${van}`
export const isCourier = (id: string) => id.startsWith('courier-')

/** places along the truck's near side and round it as people stood there, for the cats: they mind it as they mind anyone out there (`put`: x, z of the floor's) */
export function alongVan(put: (x: number, z: number) => void) {
  const r = VAN_NOW.on
  if (!r) return
  const z = (r[1] + r[3]) / 2
  for (let x = r[0]; x <= r[2] + 1e-3; x += 0.5) put(x, z)
}
