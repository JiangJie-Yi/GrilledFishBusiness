// (item 2032) The rare fish's box of ice as it is just now (kitchen/IceBox draws it), for his errand to it (guestbar/boxRun): where it stands, whether the fish is off the ice in his
// hands, how far up its lid is.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'

/** its own measures (the world's, blender/icebox.py's): its stand's top, its tub's rim over that, its ice's top in it */
export const BOX = { stand: 0.2, rim: 0.37, ice: 0.29 }
/** how far out from its middle one stands at it, before its front (its own frame's +z) */
const BEFORE = 0.86
export const ICE_BOX = keep(import.meta.hot, 'ICE_BOX', { at: null as THREE.Object3D | null, taken: false, open: 0 })
/** (the world) the middle of what lies on its ice; null with no box in the room */
export function onIce(out: THREE.Vector3) {
  const b = ICE_BOX.at
  if (!b) return null
  b.updateWorldMatrix(true, false)
  return b.localToWorld(out.set(0, BOX.stand + BOX.ice + 0.06, 0.03))
}
/** (the world) where one stands to it, on its floor */
export function beforeBox(out: THREE.Vector3) {
  const b = ICE_BOX.at
  if (!b) return null
  b.updateWorldMatrix(true, false)
  return b.localToWorld(out.set(0, 0, BEFORE))
}
