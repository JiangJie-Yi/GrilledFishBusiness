// The long chopsticks a cook works a pan with (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」: the third cook stood at the stove with
// one hand on the pan and the other held still over it): part of the figure's own mesh (StaffFigure's heldPieces), no draw of its own, scaled to
// nothing when they're not in hand. In the figure's own units: where they're held at the origin, their tips along +z; 24 triangles.
import * as THREE from 'three'

/** from where they're held to their tips */
export const STICKS_LONG = 0.2
const BAMBOO = new THREE.Color('#e3bf86'), DARK = new THREE.Color('#b98148')
/** one stick's end by the hand and its tip: how far off the middle between the two, half as thick as it is there */
const BUTT = [-0.055, 0.012, 0.0052] as const, TIP = [STICKS_LONG, 0.0035, 0.0027] as const

/** them, their colours on their points, each face flat (not indexed: position, normal, uv, color), as the knife is (cooksKnife) */
export function cookingSticks(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = []
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3()
  type P = readonly [x: number, y: number, z: number, colour: THREE.Color]
  /** a flat face of four corners, in order round it as seen from outside */
  const quad = (...p: P[]) => {
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
      a.set(p[i][0], p[i][1], p[i][2]); b.set(p[j][0], p[j][1], p[j][2]); c.set(p[k][0], p[k][1], p[k][2])
      n.subVectors(b, a).cross(e.subVectors(c, a)).normalize()
      for (const q of [p[i], p[j], p[k]]) { pos.push(q[0], q[1], q[2]); nor.push(n.x, n.y, n.z); col.push(q[3].r, q[3].g, q[3].b) }
    }
  }
  for (const side of [-1, 1]) {
    const at = (end: typeof BUTT | typeof TIP, k: number, colour: THREE.Color): P => {
      const w = (Math.PI / 2) * k + Math.PI / 4, r = end[2] * Math.SQRT2
      return [side * end[1] + r * Math.cos(w), r * Math.sin(w), end[0], colour]
    }
    for (let k = 0; k < 4; k++) quad(at(BUTT, k, DARK), at(BUTT, k + 1, DARK), at(TIP, k + 1, BAMBOO), at(TIP, k, BAMBOO))
    quad(at(BUTT, 3, DARK), at(BUTT, 2, DARK), at(BUTT, 1, DARK), at(BUTT, 0, DARK))
    quad(at(TIP, 0, BAMBOO), at(TIP, 1, BAMBOO), at(TIP, 2, BAMBOO), at(TIP, 3, BAMBOO))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}
