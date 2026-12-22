// A knife for a cook's hand (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」: the second cook cut the vegetables on the board with nothing in
// his hand): part of the figure's own mesh (StaffFigure's heldPieces), no draw of its own, scaled to nothing when it's not in hand. As those on the
// rack under the hearth (blender/knives.py): a gyuto on a pale ho-wood handle with a dark horn ferrule, drawn for a cartoon's big round hands.
// In the figure's own units: the middle of its grip at the origin, its point along +z, its edge down; 70 triangles.
import * as THREE from 'three'

/** how far its blade's tipped down as it cuts (radians): its belly on the board, its heel clear of it, the knuckles over the top */
export const KNIFE_PITCH = 0.19
const STEEL = new THREE.Color('#b4bdc4'), EDGE = new THREE.Color('#eef3f5'), WOOD = new THREE.Color('#dcc296'), HORN = new THREE.Color('#2a2623')
/** along the blade from its heel to its point: how far out, its spine, the line its edge is ground from, its edge, half as thick as it is at the spine */
const BLADE = [
  [0.078, 0.008, -0.022, -0.036, 0.0034],
  [0.135, 0.008, -0.022, -0.036, 0.0032],
  [0.19, 0.006, -0.02, -0.034, 0.0028],
  [0.235, -0.002, -0.015, -0.025, 0.002],
] as const
const POINT = [0, -0.013, 0.268] as const
/** the handle's six sides: how wide; where its butt is, its ferrule, and where that ends */
const GRIP_R = 0.0135, GRIP = [-0.092, 0.058, 0.078] as const

/** it, its colours on its points, each face flat (not indexed: position, normal, uv, color) */
export function cooksKnife(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = []
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3()
  type P = readonly [number, number, number]
  /** a flat face, its corners in order round it as seen from outside: a triangle, or more of them in rungs across it, none from its middle */
  const face = (colour: THREE.Color, ...p: P[]) => {
    const tri = (i: number, j: number, k: number) => {
      a.set(...p[i]); b.set(...p[j]); c.set(...p[k])
      n.subVectors(b, a).cross(e.subVectors(c, a)).normalize()
      for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(colour.r, colour.g, colour.b) }
    }
    for (let i = 0, j = p.length - 1; j - i > 1;) { tri(i, i + 1, j); if (j - i > 2) tri(i + 1, j - 1, j); i++; j-- }
  }
  // (its two cheeks and what's ground off them to the edge, on either side; its spine along the top)
  for (let i = 0; i < BLADE.length; i++) {
    const [z, up, line, edge, t] = BLADE[i], g = 0.75 * t, next = BLADE[i + 1]
    if (next) {
      const [z1, up1, line1, edge1, t1] = next, g1 = 0.75 * t1
      face(STEEL, [t, up, z], [g, line, z], [g1, line1, z1], [t1, up1, z1])
      face(EDGE, [g, line, z], [0, edge, z], [0, edge1, z1], [g1, line1, z1])
      face(STEEL, [-t, up, z], [-t1, up1, z1], [-g1, line1, z1], [-g, line, z])
      face(EDGE, [-g, line, z], [-g1, line1, z1], [0, edge1, z1], [0, edge, z])
      face(STEEL, [-t, up, z], [t, up, z], [t1, up1, z1], [-t1, up1, z1])
    } else {
      face(STEEL, [t, up, z], [g, line, z], POINT)
      face(EDGE, [g, line, z], [0, edge, z], POINT)
      face(STEEL, [-t, up, z], POINT, [-g, line, z])
      face(EDGE, [-g, line, z], POINT, [0, edge, z])
      face(STEEL, [-t, up, z], [t, up, z], POINT)
    }
  }
  const [z0, up0, line0, edge0, t0] = BLADE[0]
  face(STEEL, [-t0, up0, z0], [-0.75 * t0, line0, z0], [0, edge0, z0], [0.75 * t0, line0, z0], [t0, up0, z0])
  const at = (k: number, z: number): P => [GRIP_R * Math.cos((k * Math.PI) / 3), GRIP_R * Math.sin((k * Math.PI) / 3) - 0.006, z]
  for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) face(i ? HORN : WOOD, at(k, GRIP[i]), at(k + 1, GRIP[i]), at(k + 1, GRIP[i + 1]), at(k, GRIP[i + 1]))
  face(WOOD, ...[5, 4, 3, 2, 1, 0].map((k) => at(k, GRIP[0])))
  face(HORN, ...[0, 1, 2, 3, 4, 5].map((k) => at(k, GRIP[2])))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}
