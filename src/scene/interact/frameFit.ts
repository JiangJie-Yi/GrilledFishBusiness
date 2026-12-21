import * as THREE from 'three'

/**
 * Fitting a whole into a view (item 1492, the owner's 「自由視角的攝影機在往後移一些」「要看到全部」): where a camera looking a given way has
 * to stand to have every one of a set of points inside its frame, with room left round them, in the frame's middle, whatever its shape.
 */

/** the room left round what's fitted: shares of the frame's half width (either side) and of its half height above and below it; `lean`, how
 * far left of the frame's middle the middle of what's fitted sits, as a share of its half width (0 or none, in the middle) */
export type FitRoom = { side: number; top: number; bottom: number; lean?: number }

const RIGHT = new THREE.Vector3(), UP = new THREE.Vector3(), WORLD_UP = new THREE.Vector3(0, 1, 0)

/**
 * Where a camera looking along `fwd` (a unit vector, not straight up or down; upright, its right level, as the orbit controls keep it), with
 * a lens of `fovY` degrees and a frame `aspect` times as wide as it's high, stands to have each of `points` inside its frame less `room`, as
 * near as that lets it: up to the room on one pair of sides (across or up and down, whichever the points fill first), in the middle between
 * the other two. Written into `eye`; into `target`, the point it looks at: on its line, as far on as the points' middle. Gives how far apart
 * the two are. `share`: how much of the lens's height the frame is (the stage the view's centred on, inside a taller canvas: its height over
 * the canvas's; 1, the whole of it). `shift`: how far the frame's middle is to the right of where the camera looks, in the frame's half
 * heights (item 1515: the whole window, the menu folded away, while the camera still looks through the stage's middle at its left; 0, the
 * same). `about` (item 1758): a point to have in the frame's middle up and down instead (the shop's own middle, data/views' SHOP_MIDDLE), the
 * points all inside the frame less the room, as near as that lets it, and (item 1809) as much of the frame past the outermost of them on the
 * one side as on the other (`room.lean` not used); the target is on its line as far on as the point is.
 */
export function fitAll(points: readonly THREE.Vector3[], fwd: THREE.Vector3, fovY: number, aspect: number, room: FitRoom, share: number,
  eye: THREE.Vector3, target: THREE.Vector3, shift = 0, about?: THREE.Vector3) {
  RIGHT.crossVectors(fwd, WORLD_UP).normalize()
  UP.crossVectors(RIGHT, fwd).normalize()
  const ky = Math.tan(THREE.MathUtils.degToRad(fovY) / 2) * share
  const half = ky * aspect * (1 - room.side), mid = ky * shift
  const right = half + mid, left = half - mid, above = ky * (1 - room.top), below = ky * (1 - room.bottom)
  if (about) return fitAbout(points, fwd, about, mid, right, left, above, below, eye, target)
  // (a point x across, y up and z on, along the camera's own axes from the world's middle, is inside the frame of a camera at X, Y, Z when
  // -left * (z - Z) <= x - X <= right * (z - Z), y - Y <= above * (z - Z) and Y - y <= below * (z - Z): each a bound on where it stands)
  let r = -Infinity, l = -Infinity, t = -Infinity, b = -Infinity, near = Infinity, far = -Infinity
  const xs: number[] = [], ys: number[] = [], zs: number[] = []
  for (const p of points) {
    const x = p.dot(RIGHT), y = p.dot(UP), z = p.dot(fwd)
    xs.push(x); ys.push(y); zs.push(z)
    r = Math.max(r, x - right * z)
    l = Math.max(l, -x - left * z)
    t = Math.max(t, y - above * z)
    b = Math.max(b, -y - below * z)
    near = Math.min(near, z)
    far = Math.max(far, z)
  }
  // (as far on as it can stand with them all inside both across and up and down: the further back of the two; then across, and up, in the
  // middle of what's left as it's seen: as much of the frame past the outermost on the one side as on the other (item 1515: it was the
  // middle of where it could stand, which, the shop's near corner nearer, set it a little off the frame's middle))
  const z = Math.min(-(r + l) / (right + left), -(t + b) / (above + below))
  const x = middle(xs, zs, z, right, left, r + right * z, -l - left * z, (room.lean ?? 0) * (right + left))
  const y = middle(ys, zs, z, above, below, t + above * z, -b - below * z)
  eye.set(0, 0, 0).addScaledVector(RIGHT, x).addScaledVector(UP, y).addScaledVector(fwd, z)
  target.copy(eye).addScaledVector(fwd, (near + far) / 2 - z)
  return eye.distanceTo(target)
}

/** (item 1758) fitAll about a point held at the frame's middle up and down: the camera at X, Y, Z along its own axes, the point at cx, cy, cz,
 * has it there when cy = Y; each of the points inside the frame up and down is then a bound on Z alone, and both sides of the frame across
 * another (as in fitAll), the camera as far on as the nearest of them lets it. Across (item 1809, the owner's 「模型可以置中些」): as much left past
 * the outermost either side. The point was held dead in the middle across as well, and the shop's near corner is at the right: 466 px of the
 * window left empty at the left of it and 309 at the right at 1920x911 */
function fitAbout(points: readonly THREE.Vector3[], fwd: THREE.Vector3, about: THREE.Vector3, mid: number, right: number, left: number,
  above: number, below: number, eye: THREE.Vector3, target: THREE.Vector3) {
  const cy = about.dot(UP), cz = about.dot(fwd)
  const xs: number[] = [], zs: number[] = []
  let Z = Infinity, r = -Infinity, l = -Infinity
  for (const p of points) {
    const x = p.dot(RIGHT), y = p.dot(UP), z = p.dot(fwd)
    xs.push(x); zs.push(z)
    r = Math.max(r, x - right * z)
    l = Math.max(l, -x - left * z)
    // (y - Y <= above (z - Z), Y - y <= below (z - Z), Y as above)
    Z = Math.min(Z, z - (y - cy) / above, z - (cy - y) / below)
  }
  Z = Math.min(Z, -(r + l) / (right + left))
  // (no points: a metre back of it, it in the middle)
  const none = !Number.isFinite(Z)
  if (none) Z = cz - 1
  const X = none ? about.dot(RIGHT) - mid : middle(xs, zs, Z, right, left, r + right * Z, -l - left * Z)
  eye.set(0, 0, 0).addScaledVector(RIGHT, X).addScaledVector(UP, cy).addScaledVector(fwd, Z)
  target.copy(eye).addScaledVector(fwd, cz - Z)
  return eye.distanceTo(target)
}

/**
 * (item 1809) How far right of the middle of what's seen (`mid`, a tangent off where the camera looks) the point `about` is drawn (a tangent;
 * minus, left of it) by a camera looking along `fwd`, `deep` from it, that has the points' outermost as far from that middle either side.
 */
export function leanOf(points: readonly THREE.Vector3[], about: THREE.Vector3, fwd: THREE.Vector3, deep: number, mid = 0) {
  RIGHT.crossVectors(fwd, WORLD_UP).normalize()
  const x = about.dot(RIGHT), z = about.dot(fwd) - deep
  const xs: number[] = [], zs: number[] = []
  // (only what's well before it: a corner beside it or behind is off the page anyway)
  for (const p of points) { const on = p.dot(fwd); if (on - z > 1) { xs.push(p.dot(RIGHT)); zs.push(on) } }
  if (!xs.length || !(deep > 0)) return 0
  return (x - middle(xs, zs, z, 1 + mid, 1 - mid, x - 2 * deep, x + 2 * deep)) / deep - mid
}

/** where between `lo` and `hi` (the camera's place along one of its axes, from where the points' outermost that way touches the frame's edge
 * to where the outermost the other way does) the frame left past them is the same either side, as it's seen: the points `cs` along that
 * axis and `zs` on, the camera `z` on, the frame reaching `ahead` and `back` of where it looks (as tangents); or (`more`, as a tangent)
 * that much more of it ahead of them than back */
function middle(cs: readonly number[], zs: readonly number[], z: number, ahead: number, back: number, lo: number, hi: number, more = 0) {
  if (!(hi - lo > 1e-9)) return lo
  // (what's left past the outermost ahead, less what's left past the outermost back: it grows as the camera moves ahead)
  const gap = (at: number) => {
    let most = -Infinity, least = Infinity
    for (let i = 0; i < cs.length; i++) {
      const u = (cs[i] - at) / (zs[i] - z)
      most = Math.max(most, u)
      least = Math.min(least, u)
    }
    return ahead - most - (least + back)
  }
  for (let k = 0; k < 48; k++) {
    const m = (lo + hi) / 2
    if (gap(m) < more) lo = m
    else hi = m
  }
  return (lo + hi) / 2
}
