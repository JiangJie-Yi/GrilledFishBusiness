// (item 2026) The owner's model where it's drawn with no walker of its own (upstairs in the rooms, on the motion editor's stage): his hand on a door as it's been posed, his arm out to it and his body
// after it, as his own figure (./Boss) and his walker's (guestbar/ownerWalker) have them.
import type * as THREE from 'three'
import { AT_THE_DOOR } from '@/game/staff/shortArm'
import { applyReach, newFigureReach, type FigureReach } from '@/scene/people/bodyReach'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { reachArm } from '@/scene/people/sleeves'
import { drawnCentre } from './Boss'

/** his model, its hands and what its body does after them; which of them is on a door now, and how long (s) his body's still coming back from it */
export type OwnerHands = { m: THREE.Object3D | null; l: THREE.Object3D | null; r: THREE.Object3D | null; reach: FigureReach | null; on: THREE.Object3D | null; left: number }
export const newOwnerHands = (): OwnerHands => ({ m: null, l: null, r: null, reach: null, on: null, left: 0 })
const BACK_S = 0.8
/** (the middle of each hand of each copy of him as it's drawn, found the once: every vertex of him's gone through for it) */
const MIDDLES = new WeakMap<THREE.Object3D, THREE.Vector3>()
function middleOf(m: THREE.Object3D, hand: THREE.Object3D) {
  let v = MIDDLES.get(hand)
  if (!v) MIDDLES.set(hand, (v = drawnCentre(m, hand)))
  return v
}
/** a frame of it, once his model's had its own (`m`: BossModel's, which its `acting` puts back as it stood first thing in each): his hand on what `pin` holds it to; none, his arm's his own again */
export function ownerAtDoor(s: OwnerHands, m: THREE.Object3D, pin: Pin | null | undefined, dt: number) {
  if (s.m !== m) { s.m = m; s.l = m.getObjectByName('BossHandL') ?? null; s.r = m.getObjectByName('BossHandR') ?? null; s.reach = s.on = null; s.left = 0 }
  const on = pin && pin.k > 0 ? (pin.side > 0 ? s.r : s.l) : null
  if (s.on && s.on !== on) reachArm(s.on, 0)
  s.on = on
  if (on) { pin!.palm = middleOf(m, on); pinHand(on, pin!); s.left = BACK_S } else if ((s.left -= dt) <= 0) return
  const r = (s.reach ??= newFigureReach(m, [s.l, s.r], [m.getObjectByName('BossUpperL'), m.getObjectByName('BossUpperR')]))
  r.into = on ? pin!.into ?? null : null
  applyReach(r, dt, AT_THE_DOOR)
}
/** gone from it, the stage cleared: his arm as it was */
export const ownerLetsGo = (s: OwnerHands) => { if (s.on) reachArm(s.on, 0); s.on = null }
