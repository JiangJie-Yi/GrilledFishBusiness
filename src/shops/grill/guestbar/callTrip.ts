/**
 * (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候。」) One waiting at the bar whose phone goes in their pocket: sorry, they'll just take it; up from their stool, over to the wall by the men's room with it,
 * out of everybody's way, and back to their stool (game/guests/guestCalls: how seldom, whose, and what's said; the phone in their hand is their figure's, scene/people/FolkFigure, by everybody's beats). GuestBar3D
 * walks them there and back as it does to the dispenser
 */
import * as THREE from 'three'
import type { GuestKind } from '@/data/guests'
import { CALL_OFF } from '@/data/phoneCalls'
import { GUEST_CALLS, lineFree, outRate, ringGuest } from '@/game/guests/guestCalls'
import { aisleCornerOf, aisleOf, farOf, toiletsOf, type Counter, type Seat } from '@/shops/grill/bar'
import { turnToward } from '@/shops/grill/staff/commuteWalk'

/** where they stand with it: by the side counter's wall between the water dispenser and the men's room's doorway, `off` along from its middle (clear of those in and out by it, and of one at the water)
 * and `out` from the wall (their head clear of its door slid open behind them, and 0.7 off those walking the aisle). It's the one stretch of wall in the shop nobody's way goes by: along the first counter's
 * they'd be in the servers' way or their head in the shrine's shelf. How far round from the wall they're turned there: along it, from the doorway, the phone's side of them to the room */
export const CALL_SPOT = { off: 0.53, out: 0.44, turn: 1.25 }
/** rung off, the phone in their pocket again before they set off back (s) */
export const CALL_PUT_S = 0.5
/** from their stool back into its aisle, round the corner into the side counter's if it's the first's, along it, and over; none in a shop with no toilets: no such wall */
export function callWay(cs: Counter[], st: Seat): THREE.Vector3[] | null {
  const c = cs[1], door = toiletsOf(cs)?.m.z
  if (!c || door === undefined) return null
  const by = (lay: number) => c.at.clone().addScaledVector(c.along, door - CALL_SPOT.off).addScaledVector(c.lay, lay)
  return [st.stool.clone(), st.aisle.clone(), ...(st.counter === 1 ? [] : [aisleCornerOf(cs, c)]), by(-aisleOf(c)), by(farOf(c) + CALL_SPOT.out)]
}
/** whether this one goes to take a call now, `step` s of the shop's on: waiting for their food, on their own, and nobody else in the shop on one or just off it */
export const callDue = (x: { upFor?: string; toast?: boolean }, g: { state: string; partner?: number } | undefined, kind: GuestKind, step: number) =>
  g?.state === 'waiting' && g.partner === undefined && !x.toast && lineFree() && (x.upFor === 'call' || GUEST_CALLS.ask === -1 || Math.random() < outRate(kind) * step)
/** it's rung: what they say getting up (none: nothing of theirs to say into it at this hour, they stay sat) */
export function callOff(id: number, kind: GuestKind, lang: 'zh' | 'ja' | 'en') {
  const c = ringGuest(id, kind, true)
  return c && CALL_OFF[c.seed % CALL_OFF.length][lang === 'zh' ? 0 : lang === 'ja' ? 1 : 2]
}
/** there, a frame of it: turned from the bar, talking as long as it lasts (`t` counted from when it's over); told to go home meanwhile, they ring off */
export function atTheCall(s: { id: number; t: number; leaving?: boolean; wc?: { path: THREE.Vector3[] } }, g: THREE.Object3D, dt: number) {
  const c = GUEST_CALLS.on.get(s.id)
  if (c) {
    if (!c.there) { c.there = true; c.seen = performance.now() }
    if (s.leaving) c.cut = true
    s.t = 0
  }
  const w = s.wc!.path, to = w[w.length - 1], from = w[w.length - 2]
  g.rotation.y = turnToward(g.rotation.y, Math.atan2(to.x - from.x, to.z - from.z) + CALL_SPOT.turn, dt)
}
