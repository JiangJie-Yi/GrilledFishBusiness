// The second cook after rice balls that are made already (item 1972): out of their glass-lidded case on the rice-ball counter by hand (game/staff/caseTake has every hold and way of it),
// the counter his meanwhile. Not all he's come for in there, or somebody at the counter: he shapes them by the cooker, as before. CrewWalk walks him there and back; the case and what he has
// taken out of it are drawn by kitchen/PrepCounter till it's all on his palm, from there on by Roasting as the order it is (inArms, by CHEF_TRIP's hand).
import * as THREE from 'three'
import type { Store } from '@/game/kitchen/chefFlow'
import { caseServes } from '@/game/kitchen/rice'
import { APART, goesWith, newTakeOut, palmOf, takeOut, takeOutPlan, TAKES_AT, type TakeOut } from '@/game/staff/caseTake'
import { COUNTER } from '@/game/staff/counterRound'
import { ONIGIRI_TRAY, PREP_TRAY } from '@/shops/grill/bar'
import { CARE, counterReady, holdsBalls, holdsLid, leavesCounter, takesCounter } from '@/shops/grill/kitchen/counterStore'
import { standsBy } from '@/shops/grill/kitchen/counterWork'
import { ballsFromCase } from '@/shops/grill/kitchen/riceServed'
import type { CHEF_TRIP } from './crew'
import { floorAt } from './kitchen'

/** whether he's off to the case this time; as far as he is with it there */
export const CASE_TRIP = { on: false, plan: null as TakeOut | null, t: 0, got: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __caseTrip: CASE_TRIP })
/** his two hands (`left`: his figure's own -x one, his right), and the middle of what's on them (the world) */
export const CASE_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }
export const CASE_MID = new THREE.Vector3()
const NOW = newTakeOut(), AT = [0, 0, 0]
/** how far he goes before he has them at his waist: clear of the counter by then */
const CLEAR = 0.6

/** where he stands for `want` rice balls and what he faces there (`par`'s frame); null: not from the case, this time */
export function caseSpot(id: string, store: Store, want: number, par: THREE.Object3D): { spot: THREE.Vector3; face: THREE.Vector3 } | null {
  CASE_TRIP.on = false
  if (store !== 'ricetub' || !CARE.group || !caseServes(ONIGIRI_TRAY.n, want) || !counterReady(id) || !takesCounter(id)) return null
  const spot = new THREE.Vector3(), face = new THREE.Vector3()
  standsBy(par, TAKES_AT.x, TAKES_AT.z, 0, spot)
  standsBy(par, TAKES_AT.x, 0, 0, face)
  CASE_TRIP.on = true
  CASE_TRIP.plan = null
  return { spot: spot.setY(floorAt(spot)), face }
}
/** on his way to it: nobody else's meanwhile */
export const caseIsHis = (id: string) => { if (CASE_TRIP.on) takesCounter(id) }

/** `dt` s of his own on with it, stood there; false once he has them all and the glass is down */
export function caseTakes(o: THREE.Object3D, id: string, T: typeof CHEF_TRIP, dt: number): boolean {
  const C = CASE_TRIP, g = CARE.group, ud = o.userData
  // (the counter not his after all: shaped where he is, as any are that aren't to be had out of the case)
  if (!g || !takesCounter(id)) { C.on = false; return true }
  if (!C.plan) { C.plan = takeOutPlan(T.keys.length, ONIGIRI_TRAY.n, PREP_TRAY); C.t = C.got = 0; T.shape = 0; ballsFromCase(T.keys) }
  C.t += dt
  const p = C.plan
  takeOut(p, C.t, NOW)
  g.updateWorldMatrix(true, false)
  g.localToWorld(CASE_HANDS.left.fromArray(NOW.right))
  g.localToWorld(CASE_HANDS.right.fromArray(NOW.left))
  g.localToWorld(CASE_MID.fromArray(palmOf(p, AT)))
  while (C.got < NOW.got) { C.got++; ONIGIRI_TRAY.n = Math.max(0, ONIGIRI_TRAY.n - 1) }
  holdsLid(NOW.lid)
  // (theirs till they're all on his palm; the order's own from the frame after: what Roasting goes by is said here, and it goes first)
  if (T.t < 1) holdsBalls(NOW.balls, C.got)
  T.t = NOW.all ? 1 : 0
  ud.handsAt = CASE_HANDS
  ud.handsKeep = true
  ud.lean = TAKES_AT.lean
  T.hand.copy(CASE_MID)
  return C.t < p.lasts
}
const HIS = new THREE.Vector3()
/** off with them, `gone` along his way: held out over the counter yet, in to his waist once he's clear of it */
export function caseHeld(o: THREE.Object3D, id: string, gone: number) {
  const C = CASE_TRIP
  if (!C.on || !C.plan) return
  if (gone > CLEAR) { C.on = false; C.plan = null; leavesCounter(id); return }
  goesWith(C.plan, gone / CLEAR, AT)
  o.updateWorldMatrix(true, false)
  // (his own measure: +x his left)
  const at = (side: number, out: THREE.Vector3) => o.localToWorld(out.copy(HIS.set(-(AT[0] + side) / COUNTER.his, AT[1] / COUNTER.his, AT[2] / COUNTER.his)))
  at(APART, CASE_HANDS.left)
  at(-APART, CASE_HANDS.right)
  at(0, CASE_MID)
  o.userData.handsAt = CASE_HANDS
  o.userData.handsKeep = true
}
