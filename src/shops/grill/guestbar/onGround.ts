// (item 1585, the owner's 「嚴禁角色在區域外還顯示」) The earth round the shop as it's laid, for those walking on it to be kept to it: nobody
// drawn off it, whoever's crossing its edge faded to nothing there (game/world/groundEdge). guestbar/ground puts its square here as it lays
// it (the floor's frame: x = -lay, z = along) with the group it's laid in; a walker asks how far in from its edge it stands, or how much of
// it may show there. Nothing made as they ask, every frame.

import * as THREE from 'three'
import { groundShow, inFromEdge } from '@/game/world/groundEdge'
import type { Rect } from '@/game/world/groundLayout'
import { BLOB_GROUND } from '@/scene/effects/blobGround'

/** the earth's square in the floor's frame, its corners' rounding, and the group it's laid in (that frame, its matrix the world's); none till
 * it's laid (nobody kept to it then) */
export const GROUND_AREA: { sq: Rect | null; round: number; frame: THREE.Object3D | null } = { sq: null, round: 0, frame: null }
const AT = new THREE.Vector3(), INV = new THREE.Matrix4()

/** how far in from the earth's edge a point is (`x`, `y`, `z` in `space`'s frame: a walker's parent's), the floor's units; less than 0 off it,
 * Infinity with no ground laid */
export function inwardAt(space: THREE.Object3D | null | undefined, x: number, y: number, z: number): number {
  const { sq, frame } = GROUND_AREA
  if (!sq || !frame?.parent || !space) return Infinity
  AT.set(x, y, z).applyMatrix4(space.matrixWorld).applyMatrix4(INV.copy(frame.matrixWorld).invert())
  return inFromEdge(sq, GROUND_AREA.round, AT.x, AT.z)
}
/** (item 1627) how far in from the earth's edge a point in the world is (the floor's units; less than 0 off it, Infinity with no ground laid):
 * the soft shadows under everyone (scene/effects/BlobShadow) drawn only on it */
export function inwardWorld(x: number, y: number, z: number): number {
  const { sq, frame } = GROUND_AREA
  if (!sq || !frame?.parent) return Infinity
  AT.set(x, y, z).applyMatrix4(INV.copy(frame.matrixWorld).invert())
  return inFromEdge(sq, GROUND_AREA.round, AT.x, AT.z)
}
BLOB_GROUND.inward = inwardWorld
/** how far in from the earth's edge `o` stands (its place in its parent's frame, as it's to be drawn) */
export const inwardOf = (o: THREE.Object3D) => inwardAt(o.parent, o.position.x, o.position.y, o.position.z)
/** how much of `o` may show where it stands, fading over `span` in from the edge (game/world/groundEdge's GROUND_FADE): all of it with no
 * ground laid, or nobody there */
export const groundShowOf = (o: THREE.Object3D | null | undefined, span: number) => (o ? groundShow(inwardOf(o), span) : 1)
