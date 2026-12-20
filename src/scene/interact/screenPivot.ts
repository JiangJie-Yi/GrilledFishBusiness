import * as THREE from 'three'

/**
 * (item 1681, the owner's 「轉模型的時候記得要在畫面正中間的中心點，這樣轉才順。」) The view turned round the point in the middle of what's
 * seen of it. The orbit controls turn round their target, and the target is where the projection's centre is: the stage's middle
 * (Scene's setViewOffset, the room framed beside the menu). With the menu folded away (a shop not open yet, developer mode, its framing
 * held as it was), that's 318 px left of the middle of the screen on a 1600 px window, and the room swung round a point off at its side.
 * The picture is left as it's framed; turned, the camera and its target are carried round the point under the seen middle as well
 * (as deep as the target), so that point stays where it is on the screen and the rest goes round it.
 */

const UP = new THREE.Vector3(0, 1, 0)
const S0 = new THREE.Spherical(), S1 = new THREE.Spherical()
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()
const Q = new THREE.Quaternion(), QY = new THREE.Quaternion()
const LOOK = new THREE.Matrix4(), LOOK_INV = new THREE.Matrix4()
const AT = new THREE.Vector2()

/**
 * How far to carry a camera and its target, turned round the target from `from` to `to` (the camera's offset from the target, before and
 * after: the orbit's turn, up or down over its right, then round the up axis; and (item 1758) brought nearer or further, k = |to| / |from|),
 * so that it's as though they were turned and brought in round `pivot` instead: (I − kR)(pivot − target), into `out`. A slide (the same
 * offset) is carried nowhere.
 */
export function pivotShift(target: THREE.Vector3, pivot: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3, out: THREE.Vector3) {
  S0.setFromVector3(from)
  S1.setFromVector3(to)
  A.setFromSphericalCoords(1, S0.phi, S0.theta)
  B.setFromSphericalCoords(1, S1.phi, S0.theta)
  Q.setFromUnitVectors(A, B)
  QY.setFromAxisAngle(UP, S1.theta - S0.theta)
  Q.premultiply(QY)
  out.subVectors(pivot, target)
  C.copy(out).applyQuaternion(Q).multiplyScalar(S0.radius > 1e-9 ? S1.radius / S0.radius : 1)
  return out.sub(C)
}

/**
 * The point under the canvas's `nx`, `ny` (−1..1, as a projection has them) for a camera at `pos` looking at `target`, through the
 * projection whose inverse is `projInv` (its view offset and all): along that pixel's line, as deep as the target is, into `out`.
 */
export function pointUnder(pos: THREE.Vector3, target: THREE.Vector3, projInv: THREE.Matrix4, nx: number, ny: number, out: THREE.Vector3) {
  LOOK.lookAt(pos, target, UP)
  A.set(nx, ny, 0.5).applyMatrix4(projInv).applyMatrix4(LOOK)
  B.subVectors(target, pos)
  const depth = B.length()
  if (depth < 1e-9) return out.copy(target)
  B.divideScalar(depth)
  const along = A.dot(B)
  if (along < 1e-9) return out.copy(target)
  return out.copy(pos).addScaledVector(A, depth / along)
}

/**
 * (item 1758) A camera at `pos` looking at `target` slid across (not turned, not brought nearer) so that `point` is under the canvas's `nx`,
 * `ny` (as pointUnder has them), and its target set on its line as far on as the point is: pointUnder there then gives the point itself, so
 * a turn round it (pivotShift) and the wheel into it keep it where it is. Into `pos` and `target`.
 */
export function bringUnder(point: THREE.Vector3, pos: THREE.Vector3, target: THREE.Vector3, projInv: THREE.Matrix4, nx: number, ny: number) {
  LOOK.lookAt(pos, target, UP)
  A.set(nx, ny, 0.5).applyMatrix4(projInv).applyMatrix4(LOOK)
  B.subVectors(target, pos)
  if (B.lengthSq() < 1e-18) return
  B.normalize()
  const depth = C.subVectors(point, pos).dot(B), along = A.dot(B)
  if (depth < 1e-9 || along < 1e-9) return
  pos.copy(point).addScaledVector(A, -depth / along)
  target.copy(pos).addScaledVector(B, depth)
}

/**
 * (item 1758) Where `point` is drawn on the canvas (−1..1, as pointUnder has them) for a camera at `pos` looking at `target`, through the
 * projection `proj` (its view offset and all): into `out` (x, y).
 */
export function ndcOf(point: THREE.Vector3, pos: THREE.Vector3, target: THREE.Vector3, proj: THREE.Matrix4, out: THREE.Vector2) {
  LOOK_INV.lookAt(pos, target, UP).transpose()
  C.subVectors(point, pos).applyMatrix4(LOOK_INV).applyMatrix4(proj)
  return out.set(C.x, C.y)
}

/**
 * (item 1758) Whether `point` is still where a framing about it left it for a camera at `pos` looking at `target` through `proj`: as deep as
 * the target (to a thousandth), and under the canvas's `nx`, `ny` (−1..1, to 0.01; any column if `anyColumn`, as while it's slid across to a
 * new one). Turned or brought in round it since (pivotShift), it still is; moved any other way (onto something else, slid by hand), it isn't.
 */
export function heldUnder(point: THREE.Vector3, pos: THREE.Vector3, target: THREE.Vector3, proj: THREE.Matrix4, nx: number, ny: number, anyColumn = false) {
  B.subVectors(target, pos)
  const deep = B.length()
  if (deep < 1e-6) return false
  if (Math.abs(C.subVectors(point, pos).dot(B) / deep - deep) > deep * 1e-3) return false
  ndcOf(point, pos, target, proj, AT)
  return Math.abs(AT.y - ny) < 0.01 && (anyColumn || Math.abs(AT.x - nx) < 0.01)
}

/**
 * The middle of what's seen of the canvas, as the projection has it (−1..1): the stage's (`stageRight`, px from the canvas's left) while the
 * menu (or a panel docked at the right) stands over the rest of it, the whole canvas's otherwise. Read as a turn begins, not every frame.
 */
export function seenMiddle(canvas: HTMLElement, stageRight: number): [number, number] {
  const app = canvas.closest('.app')
  const menu = app?.querySelector<HTMLElement>('.menu')
  const over = !!app?.classList.contains('is-docked') || (!!menu && parseFloat(getComputedStyle(menu).opacity) > 0.05 && menu.getBoundingClientRect().width > 1)
  const w = canvas.clientWidth
  const right = over && stageRight > 0 ? Math.min(w, stageRight) : w
  return [right / w - 1, 0]
}
