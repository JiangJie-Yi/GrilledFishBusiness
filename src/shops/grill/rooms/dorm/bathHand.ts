// (item 2026, the owner's 「前門就開了，很不合邏輯，請製作開門的動作」: every door there is, this one too) The bathroom's door upstairs, slid open and shut by the hand of whoever's going through
// it: when's game/staff/dormBath's beats, how the table of motions' own (slideOpen, slideShut, as they've been set in the motion editor), and its leaf's where their hand has it.
import * as THREE from 'three'
import { actAt, stillActing, type Acting } from '@/game/staff/acting'
import type { Said } from '@/game/staff/crewActs'
import { atBathDoor, bathDoor, type BathNow } from '@/game/staff/dormBath'
import { DOORS, gripAt } from '@/game/world/doorHands'
import { motionOf } from '@/scene/people/crewMotionStore'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'

/** its pull with it shut (the room's metres): on its leading stile, at the height of a hand of theirs up here (0.88 off the bath's floor as the model has it: over their heads), how far their palm's off
 * the door's middle; how far the leaf slides */
const PULL = { x: 1.7, y: 0.6, z: -1.4, palm: 0.058, slide: 0.7 }
/** the model's pull (its chrome plate and the dark of its hollow, the only ones of their materials on it; `of`, another door's) brought down to there (`y`), wherever the model has it */
export function lowerPull(door: THREE.Object3D | null, y = PULL.y, of = /DormChrome|DormDark/) {
  door?.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !of.test((m.material as THREE.Material).name)) return
    m.geometry.computeBoundingBox()
    const b = m.geometry.boundingBox!
    m.position.y = y - door.position.y - (b.min.y + b.max.y) / 2
  })
}
/** how far open it is as one is at this beat (0..1), by the motions as they are now */
export const bathLeaf = (b: BathNow) => bathDoor(b, motionOf('slideOpen'), motionOf('slideShut'))

/** one of them at it: what their body does, their hand on its pull */
export type BathHand = { said: Said; pin: Pin; phase: string }
export const newBathHand = (): BathHand => ({ said: { id: 'slideOpen', t: 0 }, pin: { side: 1, at: new THREE.Vector3(), k: 0, palm: null }, phase: '' })
const G = { grip: 0, drawn: 0 }
/** at this beat, `o` stood at `at` in the room and turned `yaw`: whether they're at the door (`h` then as it is with them) */
export function bathHand(h: BathHand, b: BathNow, o: THREE.Object3D, yaw: number): boolean {
  const now = atBathDoor(b)
  if (!now) { h.phase = ''; return false }
  const open = now.does === 'open', m = motionOf(open ? 'slideOpen' : 'slideShut'), at = o.position
  if (h.phase !== b.phase) {
    // (whichever's on its side of them as they take hold of it does it: 1, the one to their +x)
    h.phase = b.phase
    h.pin.side = (PULL.x - (open ? 0 : PULL.slide) - at.x) * Math.cos(yaw) - (PULL.z - at.z) * Math.sin(yaw) > 0 ? 1 : -1
  }
  h.said.id = open ? 'slideOpen' : 'slideShut'; h.said.t = now.t; h.said.side = h.pin.side > 0 ? -1 : 1; h.said.amp = DOORS.dormBath.weight
  h.pin.k = gripAt(m, now.t, G).grip
  h.pin.at.set(PULL.x - bathLeaf(b) * PULL.slide, PULL.y, PULL.z + Math.sign(at.z - PULL.z) * PULL.palm)
  if (m.touch) { h.pin.at.x += m.touch[0] * (open ? -1 : 1) * 0.82; h.pin.at.y += m.touch[1] * 0.82; h.pin.at.z += Math.sign(at.z - PULL.z) * m.touch[2] * 0.82 }
  o.parent?.localToWorld(h.pin.at)
  return true
}
/** (the owner's model up here is told all of him as one, and his hand's put there after it) */
export const bathActing = (h: BathHand, out: Acting | null): Acting => actAt(motionOf(h.said.id), h.said.t, out ?? stillActing(), h.said.amp, 0, 0, h.said.side)
export function pinOwner(h: BathHand, o: THREE.Object3D, middleOf: (o: THREE.Object3D, hand: THREE.Object3D) => THREE.Vector3) {
  const hand = o.getObjectByName(h.pin.side > 0 ? 'BossHandR' : 'BossHandL')
  if (!hand || h.pin.k <= 0) return
  h.pin.palm = middleOf(o, hand)
  pinHand(hand, h.pin)
}
