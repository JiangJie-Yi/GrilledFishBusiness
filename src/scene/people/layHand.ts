import * as THREE from 'three'

/** (item 1893) how far a hand laid flat on something's tipped down along its fingers (radians) */
export const LAY_TIP = 0.4
const X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0)
/**
 * (item 1893, the owner's 「老闆在摸貓的時候，手怪怪的」) the owner's mitten lying flat on what's under it (a cat he strokes): its palm (its own +z) down,
 * its fingers (its own -y) the way his arm comes to it (`d`: flat, one long, the world's), tipped down `tip`; or `up`, its palm up, under a plate. The
 * world's turn, into `out`; nothing made
 */
export function layTurn(d: THREE.Vector3, out: THREE.Quaternion, tip = LAY_TIP, up = false) {
  const c = Math.cos(tip), t = Math.sin(tip)
  // (its own y back up his arm; its palm down (or up), square to that; its own x y × z)
  const y = Y.copy(d).multiplyScalar(-c).addScaledVector(UP, t), n = N.copy(d).multiplyScalar(-t).addScaledVector(UP, -c)
  if (up) n.negate()
  return out.setFromRotationMatrix(M.makeBasis(X.crossVectors(y, n), y, n))
}
