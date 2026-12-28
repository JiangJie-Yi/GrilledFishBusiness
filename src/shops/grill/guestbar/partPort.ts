// (Items 1999, 2029, the owner's 「工讀生多半是打雜(打掃、洗碗、搬貨)」) A part-timer carrying in what a van's put down by the front door: along with the stock keeper; with none in, by themselves, before the owner
// has to (game/stock/doorStack's whoCarries; they're never asked for a name). Out of the kitchen by the bar's gate on the floor's own loop (GuestBar3D), stood there while somebody's on his way
// by with his arms full; from a few steps in from the door it's guestbar/porter's trip, theirs as it's the stock keeper's and the owner's; back on the floor's loop from where that leaves
// them. One of them at a time. No React.
import * as THREE from 'three'
import type { PartSees } from '@/game/staff/partTime'
import { keep } from '@/game/system/hotKeep'
import { GROUND_FADE } from '@/game/world/groundEdge'
import { crewPartGoes } from '@/shops/grill/staff/crewTalk'
import { doorHands } from '@/shops/grill/staff/doorRun'
import { DOOR, handsNow, IN_BY } from './doorBoxes'
import { standStaff } from './doorStand'
import { groundShowOf } from './onGround'
import { ownerAhead } from './ownerThrough'
import { carriedBy, comesOutBy, endPort, GATE, langNow, newPort, portStep, portWanted, roomOut, type PortTrip } from './porter'

export const PART_PORT = keep(import.meta.hot, 'PART_PORT', {
  /** whose it is, on their way out to it or at it; null, nobody's */
  id: null as string | null,
  trip: null as PortTrip | null,
  /** how long they've stood by the bar's gate (s); wanted back on the floor once what's in their arms is in; and their hours up, or the shop being left: no other of it for them */
  stood: 0, call: false, off: false,
  /** which stack they last had a word as they took it up */
  said: '',
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __partPort: PART_PORT })
/** (s) the longest they stand by the bar's gate for those on their way by; how far round the place to stand at a frame may leave them (the floor's units: x2 at a slow frame rate) */
const GATE_WAIT = 12, STANDS = 0.12
const P = new THREE.Vector3()

/** each frame, from the floor's loop: whether one of them's in; with their hands free; whether one of the floor's figures is on their way to it, or at it */
export function partHands(inNow: boolean, free: boolean, at: boolean) {
  const B = PART_PORT
  if (!at && B.id !== null) { if (B.trip) endPort(B.trip); B.id = B.trip = null }
  DOOR.part.in = at ? !B.off : inNow
  DOOR.part.free = at ? !B.call : free
  DOOR.partAt = performance.now()
}
/** what there is of it for `id`, as partTime's PartSees has it (`inside`: they're in by the stock room, not in the kitchen) */
export function boxesDue(id: string | undefined, inside = false): PartSees['boxes'] {
  if (!id || (PART_PORT.id !== null && PART_PORT.id !== id) || !portWanted('part', inside)) return null
  const s = handsNow().stock
  return s.in && !s.rest ? 'help' : 'theirs'
}
/** theirs from now on, and where the floor's way out to it ends (the frame of their figure `o`, its floor at `y`) */
export function boxesTo(id: string, o: THREE.Object3D, y: number): THREE.Vector3 {
  Object.assign(PART_PORT, { id, stood: 0, call: false, off: false })
  const f = DOOR.scene!.frame
  f.updateWorldMatrix(true, false)
  return o.parent!.worldToLocal(f.localToWorld(new THREE.Vector3(IN_BY.x, 0, IN_BY.z))).setY(y)
}
/** on that way, `left` of it to go: whether they stand where they are, by the bar's gate, one of the others on his way by just past it */
export function boxWaits(left: number, dt: number): boolean {
  if (left > GATE.from) return false
  const now = performance.now()
  if (left < GATE.short - STANDS) { comesOutBy('part', now); return false }
  if ((!ownerAhead() && roomOut(now, 'part')) || PART_PORT.stood > GATE_WAIT || left > GATE.short + STANDS) return false
  PART_PORT.stood += dt
  return true
}
type Walker = { pos: THREE.Vector3; yaw: number; look?: number; path: THREE.Vector3[]; len: number; t: number }
/** at the end of it, or out of the stock room into the aisle before it (`lane`): the porter's from there. Not with no way to it (its scene gone) */
export function boxBegin(w: Walker, o: THREE.Object3D, id: string, lane = false): boolean {
  const sc = DOOR.scene, way = sc?.way()
  if (!sc || !way) return false
  sc.frame.updateWorldMatrix(true, false)
  const at = sc.frame.worldToLocal(o.parent!.localToWorld(P.copy(w.pos))).setY(0)
  Object.assign(PART_PORT, { id, call: false, off: false, trip: newPort('part', id, at, (w.look ?? w.yaw) - sc.frame.rotation.y, lane ? way.lane - 1 : IN_BY.i, null) })
  w.path = [w.pos.clone()]; w.len = 0; w.t = 0
  return true
}
/** `dt` seconds of it, their figure `o` put where they are (its floor at `y`): null, still at it; done, where it's left them: by the front `door`, or in the aisle before the stock room's `lane` */
export function boxStep(w: Walker, o: THREE.Object3D, y: number, dt: number): 'door' | 'lane' | null {
  const B = PART_PORT, T = B.trip, sc = DOOR.scene, u = o.userData
  // (nothing else of the floor's in their hands or on them meanwhile)
  u.trayDown = true; u.holding = false; u.standby = false; u.lean = u.reachR = u.squeeze = undefined; u.tuckL = u.tuckR = u.narrow = 0
  if (T && sc && portStep(T, o, dt, performance.now())) {
    o.visible = true
    o.parent!.worldToLocal(sc.frame.localToWorld(w.pos.copy(T.at))).setY(y)
    w.yaw = w.look = T.yaw + sc.frame.rotation.y
    o.position.copy(w.pos)
    o.rotation.y = w.yaw
    T.lift = standStaff(sc.counters, o, w.yaw, dt, sc.under)
    o.position.y += T.lift
    u.walking = T.walking; u.stoop = T.stoop; u.nod = T.nod
    u.handsAt = T.hands ?? undefined; u.handsDown = !T.hands
    u.fade = groundShowOf(o, GROUND_FADE.edge)
    carriedBy(T, o)
    // (item 2026: the front door by their own hand, or what's in their arms against it)
    doorHands(o, T.front, T.pin)
    if (T.phase === 'take' && T.t > 0.2 && T.load && B.said !== T.load.key) { B.said = T.load.key; crewPartGoes(langNow(), T.id, 'lift') }
    return null
  }
  if (T) endPort(T, o)
  B.id = B.trip = null
  u.handsAt = u.stoop = u.walking = u.handsDown = undefined; u.nod = 0; u.fade = 1
  return T && T.i > IN_BY.i + 0.5 ? 'lane' : 'door'
}
