// (item 1977) Where a supplier's van and its driver are just now (guestbar/delivery says so each frame), for those outside that component who go by it: whoever's coming
// in or going out while it's crossing before the door, the floor's staff and the stock keeper at the stock room, the cats out on the street. No React.
import type { Vector3 } from 'three'
import type { Van } from '@/game/stock/deliveries'
import type { Asked } from '@/game/stock/doorStack'
import { keep } from '@/game/system/hotKeep'

export const VAN_NOW = keep(import.meta.hot, 'VAN_NOW', {
  /** what it stands on of the road, in the room floor's frame ([x0, z0, x1, z1]; null: none's about) */
  on: null as [number, number, number, number] | null,
  /** the last frame (performance.now()) it was on the way people cross to the door by, or about to be; its driver in the stock room's lane, or waiting to go in */
  crossAt: -1e9, laneAt: -1e9, wantsAt: -1e9,
  /** (item 1999) ... and its driver on his way out from the till by the front door, over the ground before its steps */
  outAt: -1e9,
  /** (item 1999) one of them with something in his arms waiting for his turn at the front door, or stood in its mouth: nobody else sets out for it (one at it already goes on in) */
  turnAt: -1e9,
  /** (item 1999) whose it is, in that lane: the driver's, or the id of one of the shop's own carrying in what he left by the door (guestbar/porter) */
  laneBy: '',
  /** (item 1999) where the stacks by the front door stand (the room floor's x, z), for whoever goes by them */
  stacks: [] as [x: number, z: number][],
  /** boxes stood before the back door, not put away yet */
  boxes: 0,
  /** the last box is down and he hasn't had it signed for yet: whoever's in for it says so after him (GuestBar3D) */
  toSign: false,
  /** (item 1999) he's putting it down by the front door just now, to be signed for in a moment */
  bringing: false,
})
/** (item 1999) the driver's board held out to be signed: whose order's, who's asked, whether they're there; how far through it is (s; -1: not begun) and whether it's done; since when they've
 * been asked (ms); where the pen's tip is as they sign (the world's), and how far their hand has come to it (0..1) */
export type Ask = { id: number; who: Asked; here: boolean; t: number; done: boolean; at: number; tip: Vector3; k: number; /** (item 2002) which of them it is, as they're known among the crew */ by?: string }
export const SIGNING = keep(import.meta.hot, 'VAN_SIGNING', { ask: null as Ask | null })
/** each beat of it (s): the board held out and looked down, their hand to it, their name put, their hand back, and it's done */
export const SIGNS = { out: 0.55, reach: 0.3, write: 1.05, back: 0.3, done: 2.4 } as const
/** (item 2002) the driver on foot, for those about him (staff/CourierGreet): whose order's he's here with and how he's known, where he is and which way he faces (the world's), his arms full, in
 * past the door, carrying it all the way in himself, stood outside; when he last called hello and goodbye (performance.now()) */
export const COURIER = keep(import.meta.hot, 'COURIER_NOW', { on: false, id: 0, who: '', van: 'food' as Van, x: 0, y: 0, z: 0, yaw: 0, carrying: false, inside: false, allIn: false, waits: false, helloAt: -1e9, byeAt: -1e9 })
/** whether whoever's at the till is asked just now (their hands at it: guestbar/register) */
export const tillAsked = () => !!SIGNING.ask && SIGNING.ask.who === 'manager' && SIGNING.ask.here && !SIGNING.ask.done
/** whether one at the front door, going `out` or coming in, lets somebody through it first (GuestBar3D's, as its customers ask it; `waited`: how long so far, s) */
export const DOOR_ASK: { waits: (out: boolean, waited: number) => boolean; comes: () => boolean } = { waits: () => false, comes: () => false }
/** (item 1999) one of the shop's own, or a driver, about to go `out` by it or in with a stack, a customer on their way up to it from the street: they're let in first, he waits where he's stood, clear of
 * the doorway (gone on into it, he stood in it before one stopped outside and they walked in through him). It's his turn after that one: the next of them don't set out while he's waiting */
export function customersFirst(out: boolean, waited: number) {
  if (!DOOR_ASK.waits(out, waited) && !DOOR_ASK.comes()) return false
  VAN_NOW.turnAt = performance.now()
  return true
}
/** (these let go of by themselves: asked of a delivery no longer there, a moment later nobody's kept waiting) */
const FRESH_MS = 300
export const vanCrossing = () => performance.now() - VAN_NOW.crossAt < FRESH_MS
/** (item 1999) it's one of theirs next */
export const turnTaken = () => performance.now() - VAN_NOW.turnAt < FRESH_MS
/** (item 1999) he's coming out: whoever's stood at the stacks with one to carry in lets him by first (they met on the way between, 0.08 apart) */
export const driverOut = () => performance.now() - VAN_NOW.outAt < FRESH_MS
export const vanInLane = () => performance.now() - VAN_NOW.laneAt < FRESH_MS
/** (item 1999) and another than `id` is it */
export const laneOthers = (id: string) => vanInLane() && VAN_NOW.laneBy !== id
/** he's at the doorway with his arms full: the lane kept for him next */
export const vanWantsLane = () => performance.now() - VAN_NOW.wantsAt < FRESH_MS
/** the way out by the back door's free of his boxes and of him */
export const backDoorClear = () => !VAN_NOW.boxes && !vanInLane()

/** the drivers' ids, one to a firm: none of the shop's staff (not greeted as one come in to work, nothing of the crew's asked of them) */
export const courierId = (van: string) => `courier-${van}`
export const isCourier = (id: string) => id.startsWith('courier-')

/** places along the truck's near side and round it, and the stacks by the front door, as people stood there, for the cats: they mind them as they mind anyone out there (`put`: x, z of
 * the floor's) */
export function alongVan(put: (x: number, z: number) => void) {
  for (const [x, z] of VAN_NOW.stacks) put(x, z)
  const r = VAN_NOW.on
  if (!r) return
  const z = (r[1] + r[3]) / 2
  for (let x = r[0]; x <= r[2] + 1e-3; x += 0.5) put(x, z)
}
