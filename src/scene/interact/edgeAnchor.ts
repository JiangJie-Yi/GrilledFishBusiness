// (item 1797) Where on the page the owner's words hang (drei's Html's `calculatePosition`): over his head while it's on the screen, as
// drei's own puts it; off it (out past an edge, or behind the camera), on the screen's edge his way (game/world/speechEdge's toEdge), so his
// bubble is there to be brought in to the edge (StaffWords' spreadBubbles) and slides along it with him from frame to frame. drei hid his
// words behind the camera (display none): `stayShown` as its onOcclude keeps them shown (StaffWords' Word hides anyone else's off the screen)
import * as THREE from 'three'
import { hangOver, toEdge } from '@/game/world/speechEdge'
import { VIEW_NOW } from '@/scene/kit/viewNow'

const AT = new THREE.Vector3(), CAM = new THREE.Vector3()
const EDGE = { x: 0, y: 0 }
/** how far a place must move for drei to move its page bit there (its Html's `eps`, left at its own) */
const EPS = 0.001
/**
 * each Html's two places, and the one drei has (it keeps the last place it moved to, to see whether it's moved since: given back the same
 * one each time, changed, it never would have). A new place is written into the one drei hasn't, and handed it; one no further than EPS
 * hands it back its own, unwritten. Nothing's made each frame
 */
const PAIRS = new WeakMap<THREE.Object3D, { a: number[]; b: number[]; held: number[] | null }>()

/** a point in the world as the camera sees it: in the camera's own frame (x right, y up, in front at z under 0), into `out` */
export function inCamera(p: THREE.Vector3, camera: THREE.Camera, out: THREE.Vector3) {
  return out.copy(p).applyMatrix4(camera.matrixWorldInverse)
}

/** whether a point in the world (`p`) is off the screen the camera draws (out past its edges, or behind it) */
export function offScreen(p: THREE.Vector3, camera: THREE.Camera) {
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera && inCamera(p, camera, CAM).z > -1e-4) return true
  AT.copy(p).project(camera)
  return AT.x < -1 || AT.x > 1 || AT.y < -1 || AT.y > 1
}

export function edgeAnchor(el: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }): number[] {
  let pair = PAIRS.get(el)
  if (!pair) { pair = { a: [0, 0], b: [0, 0], held: null }; PAIRS.set(el, pair) }
  const w = size.width, h = size.height
  AT.setFromMatrixPosition(el.matrixWorld)
  const behind = !!(camera as THREE.PerspectiveCamera).isPerspectiveCamera && inCamera(AT, camera, CAM).z > -1e-4
  if (behind) toEdge(CAM.x, -CAM.y, w, h, true, EDGE)
  else {
    AT.project(camera)
    toEdge((AT.x * w) / 2, (-AT.y * h) / 2, w, h, false, EDGE)
  }
  const x = EDGE.x + w / 2, y = EDGE.y + h / 2, held = pair.held
  if (held && Math.abs(held[0] - x) <= EPS && Math.abs(held[1] - y) <= EPS) return held
  const out = held === pair.a ? pair.b : pair.a
  out[0] = x
  out[1] = y
  pair.held = out
  return out
}

const HUNG = new THREE.Vector3()
/** (item 1950) how high in `figure`'s own frame the words of the one it is hang just now: `usual`, but in the owner's view from behind him lower, right over
 * their head, the nearer the camera (game/world/speechEdge's HANG) */
export const hangNow = (figure: THREE.Object3D, usual: number, camera: THREE.Camera) =>
  VIEW_NOW.id === 'boss' ? hangOver(figure.localToWorld(HUNG.set(0, 1, 0)).distanceTo(camera.position), HUNG.setFromMatrixColumn(figure.matrixWorld, 1).length(), usual) : usual

/** drei's Html's onOcclude: shown whether or not it's behind the camera (drei'd hide it) */
export const stayShown = () => {}
