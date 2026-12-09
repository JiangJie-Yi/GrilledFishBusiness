import * as THREE from 'three'

/** (item 1381) a hinged lid's lip in its own frame: the middle of its edge furthest from its hinge (its origin), along its top, where a hand
 * takes it to lift it or push it down. Its meshes' boxes in its own frame, whichever way it's turned now; turned about its x, so its far edge
 * is along its z. Each mesh's box taken into the lid's frame in one step (its own frame to the lid's): through the world and back, a lid
 * turned in the world (the sink's bins, 36 degrees) had its box grown twice over, its lip put 0.12 beyond its edge */
export function lipOf(lid: THREE.Object3D): THREE.Vector3 {
  lid.updateWorldMatrix(true, true)
  const inv = new THREE.Matrix4().copy(lid.matrixWorld).invert(), rel = new THREE.Matrix4(), box = new THREE.Box3(), one = new THREE.Box3()
  lid.traverse((q) => {
    const m = q as THREE.Mesh
    if (!m.isMesh || !m.geometry) return
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    box.union(one.copy(m.geometry.boundingBox!).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)))
  })
  if (box.isEmpty()) return new THREE.Vector3()
  const far = Math.abs(box.max.z) > Math.abs(box.min.z) ? box.max.z : box.min.z
  return new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, far)
}

const SHUT = new THREE.Euler(), TURN = new THREE.Quaternion()
/** (item 1381) a hinged lid's middle as it lies shut (`lip` its lip in its own frame, from lipOf), in the world: through its hinge's parent,
 * its own turn about x (its lift) left out; where what's put in through it goes in */
export function shutMid(lid: THREE.Object3D, lip: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 | null {
  const par = lid.parent
  if (!par) return null
  par.updateWorldMatrix(true, false)
  SHUT.set(0, lid.rotation.y, lid.rotation.z, lid.rotation.order)
  out.set(lip.x, 0, lip.z * 0.5).multiply(lid.scale).applyQuaternion(TURN.setFromEuler(SHUT)).add(lid.position)
  return par.localToWorld(out)
}
