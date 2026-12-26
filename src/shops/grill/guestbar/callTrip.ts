/**
 * (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候。」) One waiting at the bar whose phone goes in their pocket: sorry, they'll just take it; up from their stool, over by the round window with it,
 * out of everybody's way, and back to their stool (game/guests/guestCalls: how seldom, whose, and what's said; the phone in their hand is their figure's, scene/people/FolkFigure, by everybody's beats). GuestBar3D
 * walks them there and back as it does to the dispenser
 */
import * as THREE from 'three'
import type { GuestKind } from '@/data/guests'
import { CALL_OFF } from '@/data/phoneCalls'
import { GUEST_CALLS, lineFree, outRate, ringGuest } from '@/game/guests/guestCalls'
import { aisleCornerOf, aisleOf, roomEnd, type Counter, type Seat } from '@/shops/grill/bar'
import { turnToward } from '@/shops/grill/staff/commuteWalk'

/** where they stand with it (along the first counter from its end by the door, out from its middle: between its aisle's walkers and the wall), and how far round from the wall they're turned there */
export const CALL_SPOT = { along: -4.4, lay: -1.4, turn: 0.55 }
/** rung off, the phone in their pocket again before they set off back (s) */
export const CALL_PUT_S = 0.5
const spot = (c: Counter, along: number, lay: number) => c.at.clone().addScaledVector(c.along, roomEnd(c) + along).addScaledVector(c.lay, lay)
/** from their stool back into its aisle, round the corner into the first counter's if it's another's, along it, and over */
export function callWay(cs: Counter[], st: Seat): THREE.Vector3[] {
  const c0 = cs[0]
  return [st.stool.clone(), st.aisle.clone(), ...(st.counter === 0 ? [] : [aisleCornerOf(cs, cs[st.counter])]), spot(c0, CALL_SPOT.along, -aisleOf(c0)), spot(c0, CALL_SPOT.along, CALL_SPOT.lay)]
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
