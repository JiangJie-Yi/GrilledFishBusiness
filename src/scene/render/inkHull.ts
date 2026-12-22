import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { NO_RAY } from '@/scene/interact/pickable'

/** the shop's ink: a dark line round every object, drawn as its back faces pushed out a little along their normals */
const HULL = new THREE.ShaderMaterial({
  uniforms: { uWidth: { value: 0.012 }, uColor: { value: new THREE.Color('#3b2a20') } },
  // (a shape that bends by a morph target (the shop's own beckoning cat's arm, item 163) bends its line with it: three's own morph chunks,
  // nothing where there's none)
  vertexShader: /* glsl */ `
    #include <morphtarget_pars_vertex>
    uniform float uWidth;
    void main() {
      vec3 transformed = vec3(position);
      #include <morphtarget_vertex>
      gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed + normalize(normal) * uWidth, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    void main() { gl_FragColor = vec4(uColor, 1.0); }`,
  side: THREE.BackSide,
})

/** (item 1833) whether a material's one of these by its program (a copy of one, its own width or colour): drawn together with the rest of them
 * (scene/render/drawTogether) */
export const isHullProgram = (m: THREE.Material) => (m as THREE.ShaderMaterial).vertexShader === HULL.vertexShader && (m as THREE.ShaderMaterial).fragmentShader === HULL.fragmentShader
/** the hull's material for a line of the given width (in the model's own units), kept once each */
const HULLS = new Map<number, THREE.ShaderMaterial>([[0.012, HULL]])
const HULL_MATS = new Set<THREE.Material>([HULL])
/** an ink line's material: one of the hulls made here, or any back-faced flat colour or shader drawn round a model as one (the inked
 * pieces made by hand, as Decor's) */
export const isInk = (m: THREE.Material) => HULL_MATS.has(m) || (m.side === THREE.BackSide && (m.type === 'MeshBasicMaterial' || m.type === 'ShaderMaterial'))
const hullOf = (width: number) => {
  let h = HULLS.get(width)
  if (!h) {
    h = HULL.clone()
    h.uniforms.uWidth = { value: width }
    h.uniforms.uColor = HULL.uniforms.uColor
    HULLS.set(width, h)
    HULL_MATS.add(h)
  }
  return h
}
/** each shape welded once, its copies' lines sharing it (item 800: as the shop loaded, 8,580 weldings in development of 1,529 shapes, every
 * copy of a model (a bottle, a crate, a stool) welding the shape it shares again; most of the half second the welding took) */
const WELDED = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>()
/** the geometry's shape with its normals averaged where faces meet, so pushed out it stays closed round hard corners (no cracks, no spikes) */
function welded(g: THREE.BufferGeometry) {
  const had = WELDED.get(g)
  if (had) return had
  const p = new THREE.BufferGeometry()
  p.setAttribute('position', g.attributes.position)
  // (its morph targets kept, welded with it: the line bends as the shape does)
  if (g.morphAttributes.position) { p.morphAttributes.position = g.morphAttributes.position; p.morphTargetsRelative = g.morphTargetsRelative }
  if (g.index) p.setIndex(g.index)
  const w = mergeVertices(p, 1e-5)
  w.morphTargetsRelative = g.morphTargetsRelative
  w.computeVertexNormals()
  WELDED.set(g, w)
  return w
}

/**
 * One ink line round several meshes that move together (a figure's body, whatever its materials; each at rest in the same frame): their
 * shapes put together and drawn as a single hull, one draw where each had its own. Null if there's nothing to ink.
 */
export function inkTogether(meshes: THREE.Mesh[], { width = 0.012, weld = false } = {}): THREE.Mesh | null {
  // (just where each is and, unwelded, which way it faces: the materials' own attributes needn't match)
  const shapes = meshes.map((m) => {
    const p = new THREE.BufferGeometry()
    p.setAttribute('position', m.geometry.attributes.position)
    if (!weld) p.setAttribute('normal', m.geometry.attributes.normal)
    if (m.geometry.index) p.setIndex(m.geometry.index)
    return m.geometry.index ? p.toNonIndexed() : p
  })
  if (!shapes.length) return null
  const all = shapes.length === 1 ? shapes[0] : mergeGeometries(shapes)
  if (!all) return null
  const geo = weld ? welded(all) : all
  const hull = new THREE.Mesh(geo, hullOf(width))
  hull.raycast = NO_RAY
  hull.userData.inked = true
  for (const m of meshes) m.userData.inked = true
  return hull
}

/**
 * (item 1810, the owner's 「只要是可以互動的物件，均有邊線。」) The same line round a thing that's seen through (clear plastic, glass): a hull by
 * itself would show dark all through it. One shape, drawn last over the thing (see-through things' own order, after its walls): its own
 * faces that face the eye first, for their depth only, nothing drawn of them (they come with no normal), then its hull's, the ones behind
 * those not drawn then: what's left is the line round it, and round each part of it that stands before another. The shape shut all round (an
 * open one shows its hull's inside through its opening).
 */
export function clearInkShape(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  const w = welded(shape), p = w.attributes.position, m = w.attributes.normal, idx = w.index!, n = p.count
  const pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), list: number[] = []
  for (let i = 0; i < n; i++) for (const k of [i, n + i]) pos.set([p.getX(i), p.getY(i), p.getZ(i)], k * 3)
  for (let i = 0; i < n; i++) nor.set([m.getX(i), m.getY(i), m.getZ(i)], (n + i) * 3)
  // (its own faces turned round: drawn from inside out as the hull's are, they're the ones toward the eye)
  for (let k = 0; k < idx.count; k += 3) list.push(idx.getX(k), idx.getX(k + 2), idx.getX(k + 1))
  for (let k = 0; k < idx.count; k++) list.push(n + idx.getX(k))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setIndex(list)
  return g
}
const CLEAR_INKS = new Map<number, THREE.ShaderMaterial>()
/** its material, for a line of the given width (in the shape's own units), kept once each (one program for them all) */
export function clearInk(width = 0.012): THREE.ShaderMaterial {
  const had = CLEAR_INKS.get(width)
  if (had) return had
  const m = new THREE.ShaderMaterial({
    uniforms: { uWidth: { value: width }, uColor: HULL.uniforms.uColor },
    vertexShader: /* glsl */ `
      uniform float uWidth;
      varying float vLine;
      void main() {
        vLine = step(0.25, dot(normal, normal));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uWidth, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vLine;
      void main() { gl_FragColor = vec4(uColor, vLine); }`,
    side: THREE.BackSide,
    transparent: true,
  })
  m.name = 'ClearInk'
  CLEAR_INKS.set(width, m)
  HULL_MATS.add(m)
  return m
}

/**
 * give every mesh under root (a loaded model, not skinned, not instanced) its ink outline, once; `skip` leaves out the transparent ones
 * (glass). `width` is the line's width in the model's own units; `weld` draws it round the shape with its normals averaged (for hard-edged
 * models).
 */
export function inkModel(root: THREE.Object3D, skip: (m: THREE.Mesh) => boolean = () => false, { width = 0.012, weld = false } = {}) {
  const hullMat = hullOf(width)
  const meshes: THREE.Mesh[] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    // (not an instanced one (item 704, the owner's 「這啥?」): its line a plain mesh, it was drawn once at its shape's own place, never where
    // its copies are: the umbrella stand's furled canopies' line an open canopy's, and their rods', at the stand's foot, half under the step,
    // put in the room's merged ink; seen in the wireframe view as a disc on the floor)
    if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !HULL_MATS.has(m.material as THREE.Material)
      && !m.userData.inked && !skip(m)) meshes.push(m)
  })
  for (const m of meshes) {
    m.userData.inked = true
    const hull = new THREE.Mesh(weld ? welded(m.geometry) : m.geometry, hullMat)
    // (a shape that bends: its line takes the same weights, the very same list, so it bends as one with it)
    if (m.morphTargetInfluences) { hull.morphTargetInfluences = m.morphTargetInfluences; hull.morphTargetDictionary = m.morphTargetDictionary }
    // (item 1523) the shared no-op, not one made here: one made here kept this call's own (its `skip`, and so whatever the caller's
    // function held as it made that: BarPiece's place settings, kept by their module for every place, held so the very first render's
    // piece, and through it that whole render, thrown away by React as the models came in: 11 MiB of buffers drawn by nothing)
    hull.raycast = NO_RAY
    hull.userData.inked = true
    m.add(hull)
  }
}
