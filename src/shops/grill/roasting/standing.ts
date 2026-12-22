// Where a piece stands at the fire (items 1090, 1825): worked out once, as it's first found (Roasting's scan), and kept on its node
// (userData.stand), apart from where the model has it (userData.home, Dish's own).
//
// Item 1825: the two were one, and it was measured as the piece was drawn just then. A menu's first portions are found put away, drawn at
// next to nothing, so a skewer's point came out at its food's middle, and that was set 2 cm into the salt: the food stood to its middle in the
// hearth, its rod's point half a metre and more under it.
import * as THREE from 'three'
import { surfaceY } from '@/game/kitchen/coalPile'
import { FOOT_SINK, PIT_LIFT, ringFootR, TUBER_R, TUBER_SINK } from './hearth'
import { STAND_UP } from './tools'

/** its place and its turn at the fire, in the dish's frame (crew's toRingPlace takes them on round the ring) */
export type Stand = { p: THREE.Vector3; q: THREE.Quaternion }

const V = new THREE.Vector3(), LOW = new THREE.Vector3(), BOX = new THREE.Box3()
/** the lowest point of a skewer's rod, or of a potato under its middle, and the height of the top of what was measured, in its parent's frame */
function lowestOf(node: THREE.Object3D, parent: THREE.Object3D, tuber: boolean) {
  node.updateWorldMatrix(true, true)
  LOW.set(0, Infinity, 0)
  BOX.makeEmpty()
  node.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m.name.endsWith('_outline') || (!tuber && !(m.material as THREE.Material)?.name?.startsWith('BambooSkewer'))) return
    const pos = m.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) { V.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); BOX.expandByPoint(V); if (V.y < LOW.y) LOW.copy(V) }
  })
  if (LOW.y === Infinity) return null
  const foot = parent.worldToLocal(tuber ? BOX.getCenter(new THREE.Vector3()).setY(LOW.y) : LOW.clone())
  return { foot, tall: parent.worldToLocal(BOX.max.clone()).y - foot.y }
}

/**
 * A skewer, or a potato for the ash, moved from where the model has it (or a further portion, swung round the fire from there) to where it
 * stands: measured at its own size, whatever it's drawn at. Its foot's kept too (userData.foot), for when it's put on another of the ring's
 * places
 */
export function standAtFire(node: THREE.Object3D, kind: 'skewer' | 'tuber') {
  const parent = node.parent, tuber = kind === 'tuber', drawn = node.scale.clone()
  if (!parent) return
  const own = (node.userData.home as { s?: THREE.Vector3 } | undefined)?.s
  if (own) node.scale.copy(own)
  // (a skewer stood more upright in the ash (the owner's, 2026-11-13: in a rush the fire "blew up": seen from above, as he looks at it, every
  // skewer's top leant in over the coals (the model's: its foot 0.76 out, its top 0.42), so the food of all of them heaped up over the middle;
  // now its top 0.64 out, the food round the fire, each in its own place): turned about its foot, the lowest point of its rod, about the
  // level line square to its bearing)
  const as = tuber ? null : lowestOf(node, parent, false)
  if (as) {
    const phi = Math.atan2(node.position.z, node.position.x)
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)), STAND_UP)
    node.position.sub(as.foot).applyQuaternion(turn).add(as.foot)
    node.quaternion.premultiply(turn)
  }
  // (item 1090: the hearth six tenths as wide, its ring of skewers drawn in with it: a skewer moved, as it stands, till its foot is on the
  // ring (hearth's ringFootR, square to the frame) and FOOT_SINK into the salt; a potato in the ash moved in to TUBER_R, its lower four
  // tenths in the salt)
  const now = lowestOf(node, parent, tuber)
  if (now) {
    const { foot, tall } = now, r = Math.hypot(foot.x, foot.z) || 1, want = tuber ? TUBER_R : ringFootR(foot.x, foot.z)
    const to = new THREE.Vector3(foot.x * want / r, 0, foot.z * want / r)
    to.y = surfaceY(to.x, to.z, PIT_LIFT) - (tuber ? TUBER_SINK * tall : FOOT_SINK)
    node.position.add(to).sub(foot)
    node.userData.foot = to
  }
  node.scale.copy(drawn)
}
