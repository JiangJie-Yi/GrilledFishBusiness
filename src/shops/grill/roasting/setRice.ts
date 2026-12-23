// (item 1888's round, the owner's compartment bento hardly ever seen) Plain rice for a set bento with no rice ball ordered: what a 折詰 has there, rice
// pressed into little barrels with black sesame, a pickled plum in its middle. Cut out of the cedar box's own (blender/stovefood.py's BentoSides: the same
// rice, the same material, no model and no picture more), three barrels by two of its six by two, drawn out to the bento's rice cell wall to wall, its
// corner by the tray's rounded one drawn in with it.
import * as THREE from 'three'

/** the piece of BentoSides' rice taken (its frame: the cedar box's), between its own rows of points: from the third barrel to the fifth, the plum's at
 * its middle row; how low its points lie at the least (its floor and the leaf under the rest are lower) */
const FROM = { x0: -0.2158, x1: -0.0736, z0: -0.219, z1: -0.073, y0: 0.03 }
/** the bento's rice cell as it's open at the rice's height (blender/setbento.py: the tray's wall slants, its ridges 6 mm out at their foot), a hair in
 * from each; the round of the tray's corner there (its back left) */
const TO = { x0: -0.2752, x1: -0.1384, z0: -0.1655, z1: 0.0082, r: 0.041 }
const EPS = 0.002

/** `sides` the cedar box's BentoSides (indexed or not); its rice for the bento's cell, a shape of its own (one for every bento) */
export function setRiceOf(sides: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = sides.index ? sides.toNonIndexed() : sides, pos = src.getAttribute('position'), keep: number[] = []
  for (let i = 0; i < pos.count; i += 3) {
    let all = true
    for (let k = 0; k < 3; k++) {
      const x = pos.getX(i + k), y = pos.getY(i + k), z = pos.getZ(i + k)
      all &&= x > FROM.x0 - EPS && x < FROM.x1 + EPS && z > FROM.z0 - EPS && z < FROM.z1 + EPS && y > FROM.y0
    }
    if (all) keep.push(i, i + 1, i + 2)
  }
  const g = new THREE.BufferGeometry()
  for (const [name, a] of Object.entries(src.attributes)) {
    const n = a.itemSize, arr = new (a.array.constructor as new (n: number) => THREE.TypedArray)(keep.length * n), out = new THREE.BufferAttribute(arr, n, a.normalized)
    keep.forEach((from, to) => { for (let c = 0; c < n; c++) out.setComponent(to, c, a.getComponent(from, c)) })
    g.setAttribute(name, out)
  }
  const at = g.getAttribute('position'), sx = (TO.x1 - TO.x0) / (FROM.x1 - FROM.x0), sz = (TO.z1 - TO.z0) / (FROM.z1 - FROM.z0)
  for (let i = 0; i < at.count; i++) {
    let x = TO.x0 + (at.getX(i) - FROM.x0) * sx, z = TO.z0 + (at.getZ(i) - FROM.z0) * sz
    // (in by the corner's round)
    const dx = TO.x0 + TO.r - x, dz = TO.z0 + TO.r - z, d = Math.hypot(dx, dz)
    if (dx > 0 && dz > 0 && d > TO.r) { x = TO.x0 + TO.r - (dx / d) * TO.r; z = TO.z0 + TO.r - (dz / d) * TO.r }
    at.setX(i, x)
    at.setZ(i, z)
  }
  at.needsUpdate = true
  g.computeBoundingBox()
  g.computeBoundingSphere()
  g.name = 'set-rice'
  return g
}
