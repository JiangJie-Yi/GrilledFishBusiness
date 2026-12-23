// A small shape put together face by face, as what a cook has in hand is made (item 1829: cooksKnife, cookingSticks, boardFood): each face flat, its colour on its
// corners, not indexed (position, normal, uv, color), as the parts of a figure's own mesh are (rigidSkin).
import * as THREE from 'three'

/** a corner; its own colour, if not the face's */
export type Corner = readonly [x: number, y: number, z: number, colour?: THREE.Color]

export function flatShape() {
  const pos: number[] = [], nor: number[] = [], col: number[] = []
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3()
  /** a flat face, its corners in order round it as seen from outside: a triangle, or more of them in rungs across it, none from its middle */
  const face = (colour: THREE.Color, ...p: readonly Corner[]) => {
    const tri = (i: number, j: number, k: number) => {
      a.set(p[i][0], p[i][1], p[i][2]); b.set(p[j][0], p[j][1], p[j][2]); c.set(p[k][0], p[k][1], p[k][2])
      n.subVectors(b, a).cross(e.subVectors(c, a)).normalize()
      for (const q of [p[i], p[j], p[k]]) { const t = q[3] ?? colour; pos.push(q[0], q[1], q[2]); nor.push(n.x, n.y, n.z); col.push(t.r, t.g, t.b) }
    }
    for (let i = 0, j = p.length - 1; j - i > 1;) { tri(i, i + 1, j); if (j - i > 2) tri(i + 1, j - 1, j); i++; j-- }
  }
  /** round after round of as many corners, each in order as seen from the last one's side (`colours` its sides', from its first corner on, over again), its two ends closed */
  const loft = (colours: readonly THREE.Color[], rounds: readonly (readonly Corner[])[], ends: readonly [first?: THREE.Color, last?: THREE.Color] = []) => {
    for (let i = 0; i + 1 < rounds.length; i++) {
      const p = rounds[i], q = rounds[i + 1]
      for (let k = 0; k < p.length; k++) { const l = (k + 1) % p.length; face(colours[k % colours.length], p[k], p[l], q[l], q[k]) }
    }
    if (ends[0]) face(ends[0], ...[...rounds[0]].reverse())
    if (ends[1]) face(ends[1], ...rounds[rounds.length - 1])
  }
  const geo = () => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    return g
  }
  return { face, loft, geo }
}
