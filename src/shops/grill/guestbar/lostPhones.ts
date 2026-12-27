/**
 * (item 1966) A phone a customer's gone without, in the drawer at their place (guestbar/seatTrays): found by whoever's cleared the place, the drawer pulled out for it, or by the player at a
 * click; kept at the till; back with whoever's it is the next evening. Said aloud as it goes (data/drawerLines), and in the log with it.
 */
import * as THREE from 'three'
import { PHONE_BACK, PHONE_FOUND, PHONE_FOUND_OWNER } from '@/data/drawerLines'
import { phoneFound, phonesDue, type LostPhone } from '@/game/guests/seatDrawer'
import { keep } from '@/game/system/hotKeep'
import { SHOP, STAFF_SAY } from '@/game/world/shopState'
import { SEAT_TRAYS } from './seatTrays'

export const LOST = keep(import.meta.hot, 'LOST_PHONES', { list: [] as LostPhone[] })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __lost: LOST })
/** `id` gone from place `seat` without theirs */
export function phoneLeft(id: number, seat: number) {
  if (LOST.list.some((p) => p.at === 'drawer' && p.seat === seat)) return
  LOST.list.push({ id, seat, at: 'drawer', day: -1 })
}
/** one in the drawer at `seat`, not found yet */
export const phoneLostAt = (seat: number) => LOST.list.find((p) => p.seat === seat && p.at === 'drawer')
/** out of the drawer and off to the till: `by`, the one of the staff who's found it, said by them (in their hand till it's in their pocket: guestbar/barMenus' phonePose) */
export function phoneFoundBy(seat: number, by: string) {
  const p = phoneLostAt(seat)
  if (!p || !phoneFound(p, SHOP.day)) return
  SEAT_TRAYS.phones.delete(seat)
  SEAT_TRAYS.inHand = { id: p.id, seat, m: new THREE.Matrix4(), shown: false }
  STAFF_SAY.say(by, PHONE_FOUND)
}
export function playerFinds(seat: number) {
  const p = phoneLostAt(seat)
  if (!p || !phoneFound(p, SHOP.day)) return
  SEAT_TRAYS.phones.delete(seat)
  STAFF_SAY.say('owner', PHONE_FOUND_OWNER)
}
/** the evening's first hours: those kept since the day before come for, `by` says so */
export function phonesFetched(by: string) {
  const due = phonesDue(LOST.list, SHOP.day)
  if (!due.length) return
  for (const p of due) p.at = 'back'
  LOST.list = LOST.list.filter((p) => p.at !== 'back')
  STAFF_SAY.say(by, PHONE_BACK)
}
