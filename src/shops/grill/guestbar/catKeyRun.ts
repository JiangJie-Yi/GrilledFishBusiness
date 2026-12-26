// (item 1979, the owner's 「招財貓拉門需用鑰匙開」) The cat's key and the lock it's for as they go: the one run of game/play/catLock, kept through a hot update.
// Moved on a frame at a time by the cats' own doors (genkan's CatStandDoors), which draw the lock, and the key while it's off the ring (guestbar/catKey); the
// owner's key ring (till/TillKeys) hangs it, spreads it out with the others, and has it in the player's hand.
import * as THREE from 'three'
import { newCatRun } from '@/game/play/catLock'
import { keep } from '@/game/system/hotKeep'
import { askView } from '@/shops/grill/rooms/askView'

export const CAT_KEY = keep(import.meta.hot, 'CAT_KEY', {
  run: newCatRun(),
  /** where it hangs on the owner's ring just now (the world's), put in `m`; false or null, no ring in the room */
  ring: null as ((m: THREE.Matrix4) => boolean) | null,
  /** where the player's hand has it (the world's), as the ring's own component last put it */
  hand: new THREE.Matrix4(),
  /** the lock's mouth in the world, as the doors' component last left it, and the way out of it; whether there is one */
  mouth: new THREE.Vector3(), out: new THREE.Vector3(1, 0, 0), there: false,
  /** the lock as it's drawn, for its light; it and the key put where they are this frame (guestbar/catKey), asked by the doors once they've moved */
  obj: null as THREE.Object3D | null,
  pose: null as ((camera: THREE.Camera) => void) | null,
  /** the key in the hand near enough to be taken (the lock lit) */
  near: false,
  /** sent to its lock from where that's not to be seen: since when (ms) it's been held before the eye, the view on its way there (0: it isn't) */
  wait: 0,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __catKey: CAT_KEY })

const V = new THREE.Vector3()
/** where a point of the world is on the page seen by `camera`: 0 .. 1 across and down it; null, behind the camera */
export function onPage(p: THREE.Vector3, camera: THREE.Camera, out: { x: number; y: number }) {
  V.copy(p).applyMatrix4(camera.matrixWorldInverse)
  if (V.z > -0.02) return null
  V.applyMatrix4(camera.projectionMatrix)
  out.x = (V.x + 1) / 2
  out.y = (1 - V.y) / 2
  return out
}
/** the other way: what's at `x`, `y` of the page (0 .. 1), `depth` before the eye, the world's (the shop's middle isn't the page's: Scene's setViewOffset, in
 * the camera's own projection) */
export function offPage(x: number, y: number, depth: number, camera: THREE.Camera, out: THREE.Vector3) {
  const m = camera.projectionMatrix.elements
  return out.set(((2 * x - 1 + m[8]) * depth) / m[0], ((1 - 2 * y + m[9]) * depth) / m[5], -depth).applyMatrix4(camera.matrixWorld)
}
const AT = { x: 0, y: 0 }
/** whether a point's well on the page (not at its very edge), and the lock seen from before it, not from behind the stand */
export const seenOn = (p: THREE.Vector3, camera: THREE.Camera, edge = 0.05) => !!onPage(p, camera, AT) && AT.x > edge && AT.x < 1 - edge && AT.y > edge && AT.y < 1 - edge
export const lockSeen = (camera: THREE.Camera) => CAT_KEY.there && seenOn(CAT_KEY.mouth, camera, 0.08) && V.copy(camera.position).sub(CAT_KEY.mouth).normalize().dot(CAT_KEY.out) > 0.25
  && camera.position.distanceTo(CAT_KEY.mouth) < 9
/** the view on the cats' stand gone to, if its lock isn't seen from here: whether it had to be */
export const showLock = (camera: THREE.Camera) => { if (lockSeen(camera)) return false; askView('cats'); return true }
/** whether the view's still on its way to the lock (asked every frame while the key's held for it): there once it's seen and the camera's at rest, or after `WAIT_MS` whatever it sees */
const WAIT_MS = 3500, WAS = new THREE.Vector3()
export function viewComing(camera: THREE.Camera) {
  const ms = performance.now() - CAT_KEY.wait, still = WAS.distanceToSquared(camera.position) < 1e-5
  WAS.copy(camera.position)
  return ms < WAIT_MS && (ms < 250 || !still || !lockSeen(camera))
}
