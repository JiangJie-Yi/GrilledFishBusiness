// Whoever's at the rice-ball counter, putting it away or setting it out (item 1972): where they stand at it and how they're turned, their hands on each thing as they take it up and put it
// down, all from game/staff/counterRound's plan as far as it's gone. A cook's walked there from their own place by roasting/careTrip, the owner by guestbar/ownerCare; the counter itself is
// put where the plan has it from here (kitchen/PrepCounter's pose), once they stand where they are this frame, so what's in a hand is in it.
import * as THREE from 'three'
import { careHand, careMan } from '@/game/staff/counterRound'
import { CARE, careGoes, careNext } from './counterStore'

/** their two hands (the world), and how far off they were from where the plan has them as they came to it, let go of over a moment */
export type CareHands = { left: THREE.Vector3; right: THREE.Vector3; off: THREE.Vector3; turn: number; t: number }
export const newCareHands = (): CareHands => ({ left: new THREE.Vector3(), right: new THREE.Vector3(), off: new THREE.Vector3(), turn: 0, t: 0 })
const MAN = [0, 0, 0, 0, 0], HAND = [0, 0, 0], AT = new THREE.Vector3(), DIR = new THREE.Vector3(), INV = new THREE.Matrix4()
/** how long they take to fall in with it (s) */
const FALLS_IN = 0.35

/** a place by the counter (so far along it, so far out from its middle, turned so far to their left of facing it) in `par`'s frame: where that is, into `at`, and which way they're turned */
export function standsBy(par: THREE.Object3D, along: number, out: number, turn: number, at: THREE.Vector3): number {
  const g = CARE.group!
  g.updateWorldMatrix(true, false)
  par.updateWorldMatrix(true, false)
  par.worldToLocal(g.localToWorld(at.set(along, 0, out)))
  DIR.set(Math.sin(Math.PI + turn), 0, Math.cos(Math.PI + turn)).transformDirection(g.matrixWorld).transformDirection(INV.copy(par.matrixWorld).invert())
  return Math.atan2(DIR.x, DIR.z)
}
/** where whoever's to do what there is to stands as they start on it (`par`'s frame), into `at`, and which way they're turned; null while the counter's not there */
export function careStart(par: THREE.Object3D, at: THREE.Vector3): number | null {
  if (!CARE.group) return null
  careMan(careNext(), 0, MAN)
  return standsBy(par, MAN[1], MAN[2], MAN[3], at)
}
/** they're there, stood as they came (`o`, their walker) */
export function careStood(o: THREE.Object3D, par: THREE.Object3D, hands: CareHands) {
  careMan(CARE.plan!, 0, MAN)
  const yaw = standsBy(par, MAN[1], MAN[2], MAN[3], AT), d = o.rotation.y - yaw
  hands.off.copy(o.position).sub(AT)
  hands.turn = Math.atan2(Math.sin(d), Math.cos(d))
  hands.t = 0
}
/** (the owner's figure bends at the hips: guestbar/ownerWalker's StoopShape, no squat, his head up a little as he does) */
const BENT = { bend: 0, squat: 0, back: 0, nod: 0 }
/** `dt` s on with it (their own pace's), their figure stood, turned and bent as it goes and everything put where it is by now; false once it's done (`owner`: his own figure, guestbar/ownerWalker's,
 * a cook's else) */
export function careWorks(who: string, o: THREE.Object3D, par: THREE.Object3D, hands: CareHands, dt: number, owner = false): boolean {
  if (!careGoes(who, dt)) return false
  const p = CARE.plan!, g = CARE.group!, ud = o.userData, t = CARE.t
  careMan(p, t, MAN)
  hands.t += dt
  const still = Math.max(0, 1 - hands.t / FALLS_IN), k = still * still * (3 - 2 * still)
  o.rotation.y = standsBy(par, MAN[1], MAN[2], MAN[3], o.position) + hands.turn * k
  o.position.addScaledVector(hands.off, k)
  o.updateWorldMatrix(true, false)
  careHand(p, t, true, HAND)
  g.localToWorld(hands.left.set(HAND[0], HAND[1], HAND[2]))
  careHand(p, t, false, HAND)
  g.localToWorld(hands.right.set(HAND[0], HAND[1], HAND[2]))
  // (`left`: the figure's own -x hand, their right)
  if (owner) {
    BENT.bend = MAN[4]
    BENT.nod = -MAN[4] * 0.5
    ud.stoop = BENT
    ud.holdL = hands.left
    ud.holdR = hands.right
  } else {
    ud.lean = MAN[4]
    ud.handsAt = hands
    ud.handsKeep = true
  }
  ud.armL = ud.armR = 1
  CARE.pose?.(o)
  // (item 1989: and the fryer's and the soup's pot, each its own to draw)
  for (const pose of CARE.poses) pose()
  return true
}
/** it's done, or they've been taken off it: their hands their own again */
export function careLets(o: THREE.Object3D, hands: CareHands) {
  const ud = o.userData
  if (ud.holdL === hands.left) { ud.holdL = ud.holdR = ud.armL = ud.armR = undefined; ud.stoop = false }
  if (ud.handsAt !== hands) return
  ud.handsAt = ud.armL = ud.armR = undefined
  ud.handsKeep = false
  ud.lean = 0
}
