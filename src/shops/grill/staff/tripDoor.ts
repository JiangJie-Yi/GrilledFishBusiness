// The staff at a door on their way in to work or home (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」): the one to the stair, or the shop's front door, stopped before it, slid
// open by their own hand, gone through, and shut after them (staff/doorRun). They're held on their walk (staff/commuteWalk's `most`) till it's open, and till it's shut.
import * as THREE from 'three'
import { NOD_S } from '@/game/staff/commute'
import type { DoorId } from '@/game/world/doorHands'
import type { Pin } from '@/scene/people/pinnedHand'
import { turnToward, type Trip, type TripPose } from './commuteWalk'
import { doneAtDoor, doorHands, doorOnWay, doorPlace, doorYaw, leaveDoor, newPin, type DoorWalk } from './doorRun'

const STAIR: readonly DoorId[] = ['stair'], FRONT: readonly DoorId[] = ['front']
export type TripDoor = { at: DoorWalk | null; pin: Pin }

/** before their step (commuteWalk's tripStep): where they are at it, and so how far on they may go */
export function tripDoor(o: THREE.Object3D, tr: Trip, dt: number): DoorWalk | null {
  const h = (tr.hand ??= { at: null, pin: newPin() })
  tr.most = undefined; tr.atDoor = tr.lined = false
  if (!o.parent || !o.visible || tr.done || tr.t <= tr.wait) { leaveDoor(h.at); return (h.at = null) }
  // (their nod back to the room first, by the front door where they stop before it: their hand out to it only after)
  const nods = tr.dir === 'out' && tr.stair === undefined && tr.nod < NOD_S
  h.at = doorOnWay(h.at, tr.stair !== undefined ? STAIR : FRONT, o, tr.way, tr.d, dt, undefined, nods ? 0.4 : 0)
  if (!h.at) return null
  tr.most = tr.d + h.at.hold / h.at.per
  tr.atDoor = !doneAtDoor(h.at)
  tr.lined = tr.dir === 'in' && h.at.pass.step === 'come' && h.at.sees.ahead > 0
  return h.at
}
/** after it: stood where they're to be for it (`p`, where their step has them, moved there), and which way they face (`was`: a frame's turn on from it) */
export function tripFaces(o: THREE.Object3D, tr: Trip, pose: TripPose, p: THREE.Vector3, was: number, dt: number): number {
  const w = tr.hand?.at ?? null
  if (o.parent) doorPlace(w, o.parent, p)
  // (nodding to the room first, turned to that)
  const to = (w && o.parent && pose.nod <= 0 ? doorYaw(w, o.parent) : null) ?? pose.yaw
  return to === null ? was : turnToward(was, to, dt)
}
/** and last of all, stood there: their hand on it, their body in it; home, or in at their place, away from it */
export function tripHands(o: THREE.Object3D, tr: Trip) {
  const h = tr.hand
  if (!h) return
  doorHands(o, tr.done ? null : h.at, h.pin)
  if (tr.done) { leaveDoor(h.at); h.at = null }
}
