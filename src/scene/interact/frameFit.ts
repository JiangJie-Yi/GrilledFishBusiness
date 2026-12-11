import * as THREE from 'three'

/**
 * Fitting a whole into a view (item 1492, the owner's 「自由視角的攝影機在往後移一些」「要看到全部」): where a camera looking a given way has
 * to stand to have every one of a set of points inside its frame, with room left round them, in the frame's middle, whatever its shape.
 */

/** the room left round what's fitted: shares of the frame's half width (either side) and of its half height above and below it */
export type FitRoom = { side: number; top: number; bottom: number }

const RIGHT = new THREE.Vector3(), UP = new THREE.Vector3(), WORLD_UP = new THREE.Vector3(0, 1, 0)

/**
 * Where a camera looking along `fwd` (a unit vector, not straight up or down; upright, its right level, as the orbit controls keep it), with
 * a lens of `fovY` degrees and a frame `aspect` times as wide as it's high, stands to have each of `points` inside its frame less `room`, as
 * near as that lets it: up to the room on one pair of sides (across or up and down, whichever the points fill first), in the middle between
 * the other two. Written into `eye`; into `target`, the point it looks at: on its line, as far on as the points' middle. Gives how far apart
 * the two are. `share`: how much of the lens's height the frame is (the stage the view's centred on, inside a taller canvas: its height over
 * the canvas's; 1, the whole of it).
 */
export function fitAll(points: readonly THREE.Vector3[], fwd: THREE.Vector3, fovY: number, aspect: number, room: FitRoom, share: number,
  eye: THREE.Vector3, target: THREE.Vector3) {
  RIGHT.crossVectors(fwd, WORLD_UP).normalize()
  UP.crossVectors(RIGHT, fwd).normalize()
  const ky = Math.tan(THREE.MathUtils.degToRad(fovY) / 2) * share
  const side = ky * aspect * (1 - room.side), above = ky * (1 - room.top), below = ky * (1 - room.bottom)
  // (a point x across, y up and z on, along the camera's own axes from the world's middle, is inside the frame of a camera at X, Y, Z when
  // |x - X| <= side * (z - Z), y - Y <= above * (z - Z) and Y - y <= below * (z - Z): each a bound on where the camera stands)
  let r = -Infinity, l = -Infinity, t = -Infinity, b = -Infinity, near = Infinity, far = -Infinity
  for (const p of points) {
    const x = p.dot(RIGHT), y = p.dot(UP), z = p.dot(fwd)
    r = Math.max(r, x - side * z)
    l = Math.max(l, -x - side * z)
    t = Math.max(t, y - above * z)
    b = Math.max(b, -y - below * z)
    near = Math.min(near, z)
    far = Math.max(far, z)
  }
  // (as far on as it can stand with them all inside both across and up and down: the further back of the two; then across, and up, in the
  // middle of what's left)
  const z = Math.min(-(r + l) / (2 * side), -(t + b) / (above + below))
  const x = (r - l) / 2, y = (t - b + (above - below) * z) / 2
  eye.set(0, 0, 0).addScaledVector(RIGHT, x).addScaledVector(UP, y).addScaledVector(fwd, z)
  target.copy(eye).addScaledVector(fwd, (near + far) / 2 - z)
  return eye.distanceTo(target)
}
