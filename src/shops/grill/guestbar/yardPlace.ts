// (item 1976) The yard behind the shop as it's laid out (game/world/yard's plan, worked out by guestbar/floors' RoomFloor from the building's own
// lines), for those outside that component who go by it: the stock keeper's round to the bins, the rain on them, the cats, the street lamp's
// light; and the room floor's frame (x across the front, z toward the street) taken into the counters' own and back. No React.
import * as THREE from 'three'
import type { Rect } from '@/game/world/groundLayout'
import { BACK_DOOR, type YardPlan } from '@/game/world/yard'
import { farOf, roomOf, type Counter } from '@/shops/grill/bar'

/** the yard's plan and the whole ground's square once they're laid (null before), in the room floor's frame; (item 1977) before the shop, where a delivery's truck
 * stands and the owner's scooter (yard's `parking`), and from where on it's the road */
export const YARD_PLACE: { plan: YardPlan | null; ground: Rect | null; park: { truck: Rect; scooter: Rect; road: number } | null } = { plan: null, ground: null, park: null }

/** the back door's leaf: how far it's slid (0 shut .. 1 open), what it's wanted at (a click, the stock keeper done with it) and, while he has his hand on
 * it, where that has it (null: let go of, it runs on by itself to where it's wanted); `run`: his hand's just set it going, for so long (s; 0 not: its sound, taken
 * by the leaf); `quiet`: its next slide not heard from it (his hand's has been); `busy`: he's out in the yard by it or at it, it's his till he's shut it */
export const BACK_LEAF: { k: number; want: 0 | 1; hand: number | null; run: number; quiet: boolean; busy: boolean } =
  { k: 0, want: 0, hand: null, run: 0, quiet: false, busy: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __yard: { place: YARD_PLACE, leaf: BACK_LEAF } })

/** how the room floor's frame is turned in the counters' */
export const floorYaw = (c: Counter) => Math.atan2(c.along.x, c.along.z)
/** a place on the room floor's frame in the counters' */
export function floorToBar(c: Counter, x: number, z: number, y = 0, out = new THREE.Vector3()) {
  const a = floorYaw(c), co = Math.cos(a), si = Math.sin(a)
  return out.set(c.at.x + co * x + si * z, c.at.y + y, c.at.z - si * x + co * z)
}
/** a place in the counters' frame on the room floor's: [x, z] */
export function barToFloor(c: Counter, p: { x: number; z: number }): [number, number] {
  const a = floorYaw(c), co = Math.cos(a), si = Math.sin(a), dx = p.x - c.at.x, dz = p.z - c.at.z
  return [co * dx - si * dz, si * dx + co * dz]
}
/** the back door's middle along the side counter's wall (bar's storeOf's measure), from the stock room's near end as the yard's plan has it */
export function backDoorAlong(cs: Counter[]): number | null {
  if (cs.length < 2) return null
  const c1 = cs[1], x = -roomOf(cs).lay[1] + BACK_DOOR.along
  const foot = c1.at.clone().addScaledVector(c1.lay, farOf(c1) - 1.15)
  const [x0] = barToFloor(cs[0], foot), [x1] = barToFloor(cs[0], foot.clone().add(c1.along))
  return Math.abs(x1 - x0) < 1e-6 ? null : (x - x0) / (x1 - x0)
}
