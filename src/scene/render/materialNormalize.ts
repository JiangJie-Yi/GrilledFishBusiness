// Fewer shader programs (the owner's: on a Mac with 8 GB the GPU process crashed: Metal keeps 64 compiled pipelines, the scene needed 130+,
// and as they were thrown out and rebuilt the floor, the bar and the lanterns went black before it gave up). three compiles one program for
// every different set of features a material uses: a toon material with a map and one without are two, one with a gradient map and one with
// three's own steps are two, Physical and Standard are two. So before a material is first drawn (or compiled ahead), it's given the
// features it lacks in a form that changes nothing on screen, and the many kinds fall together into a few:
//   - no map, emissive map, roughness / metalness map: a 1x1 white one (multiplies by 1)
//   - no normal map: a 1x1 flat one (the normal it already had)
//   - a toon material without a gradient map: three's own steps as one (0.7 below, 1 above: the same light)
//   - alphaTest 0: a tiny one (only a pixel that's all but invisible is dropped)
//   - Physical: drawn as Standard (clearcoat, sheen, iridescence off: a slight gloss lost on a few pieces)
// Left alone: shader materials, points, sprites, lines; materials that change their own shader (onBeforeCompile: they're programs of their
// own anyway, and their code may read the maps; `userData.normalize` lets one in that doesn't mind); and any with `userData.keepProgram`.
// And one-sided and two-sided fall together (`oneProgramForSides`): which faces are drawn is the GL's cull state, not the program; the
// two-sided program only turns the normal of a face seen from behind, which is what a back-sided one's own program does to all of its.
// Two-sided transparent ones are drawn in one pass (three draws, and compiles, the back and the front apart).
// And a shadow's depth material is given the white map and the tiny alphaTest too (`shadowDepth`).
import * as THREE from 'three'
import { capMaterial } from './textureCap'
import { unroot } from './worldMerge'
import { stir } from './hiddenMatrices'
import { castersIn, castersOnly, shadowsInFrame } from './shadowCasters'

// (item 767: the stand-ins' picture placing (offset, repeat, turn) never changes, its matrix kept as made, the one that changes nothing: three
// otherwise works each picture's matrix out again (sines and cosines) every time a material's uniforms are sent, for the white four or five
// times a material, some 660 a frame)
const white = (() => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  t.matrixAutoUpdate = false
  t.needsUpdate = true
  return t
})()
// (item 1833: halves told as halves (0x3800 a half, 0x3c00 one, in half floats): a byte has none, 128 of 255 a hair over it, and every surface was
// lit as if leaning 0.3 degrees along its picture's own lay: nothing to see on a wall, some levels more or less on a ring's gold facets, each
// facet its own way)
const flatNormal = (() => {
  const t = new THREE.DataTexture(new Uint16Array([0x3800, 0x3800, 0x3c00, 0x3c00]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType)
  t.matrixAutoUpdate = false
  t.needsUpdate = true
  return t
})()
/** three's toon lighting without a gradient map: 0.7 up to 0.7 of the way, then 1 */
const toonSteps = (() => {
  const g = new Uint8Array(10 * 4)
  for (let i = 0; i < 10; i++) { const v = i < 7 ? 179 : 255; g.set([v, v, v, 255], i * 4) }
  const t = new THREE.DataTexture(g, 10, 1)
  t.magFilter = t.minFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
})()

/** whether a texture is the white one given here to a material without a picture (not a picture of its own) */
export const isDummyMap = (t: THREE.Texture | null | undefined) => t === white
/** (item 1833) the white one, for a place in a pool with no picture just now (scene/render/picturePool) */
export const WHITE_MAP: THREE.Texture = white
/** whether a normal map is the flat one given here to a material without one */
export const isFlatNormal = (t: THREE.Texture | null | undefined) => t === flatNormal

const done = new WeakSet<THREE.Material>()
const plainCompile = THREE.Material.prototype.onBeforeCompile


type Any = THREE.Material & Record<string, any>
export function normalizeMaterial(mat: THREE.Material) {
  if (done.has(mat)) return
  done.add(mat)
  // (its pictures within what the machine affords: scene/textureCap)
  capMaterial(mat)
  const m = mat as Any
  if (!(m.isMeshToonMaterial || m.isMeshStandardMaterial || m.isMeshBasicMaterial)) return
  // (one that changes its own shader is left alone, unless it says its code doesn't mind (`userData.normalize`: the food's charring))
  if (m.userData?.keepProgram || (m.onBeforeCompile !== plainCompile && !m.userData?.normalize)) return
  const lit = !m.isMeshBasicMaterial
  if (!m.map) m.map = white
  if (lit && !m.emissiveMap) m.emissiveMap = white
  if (lit && !m.normalMap) m.normalMap = flatNormal
  if (m.isMeshToonMaterial && !m.gradientMap) m.gradientMap = toonSteps
  if (m.isMeshStandardMaterial) {
    if (!m.roughnessMap) m.roughnessMap = white
    if (!m.metalnessMap) m.metalnessMap = white
  }
  if (m.isMeshPhysicalMaterial && !m.transmission) {
    m.clearcoat = 0
    m.sheen = 0
    m.iridescence = 0
    m.anisotropy = 0
    if (!m.dispersion) m.defines = { STANDARD: '' }
  }
  if (m.alphaTest === 0) m.alphaTest = 0.002
  m.needsUpdate = true
}

/**
 * Whether a material drawn with `side` is drawn with the two-sided program. It's the same picture: the two-sided program turns the normal of a
 * face the GL sees from behind (gl_FrontFacing false). A front-sided one is drawn with the back faces culled, so every face it draws is seen
 * from the front (three turns the GL's front face for a mirrored object); a back-sided one is drawn with the front faces culled (not, as three
 * does, with the GL's front face turned round, which would make its faces seen from the front and leave their normals unturned), so every face
 * it draws is seen from behind and turned, as its own program would. Built-in materials only: a shader of one's own might read the side its
 * own way.
 */
function oneProgramForSides(m: Any, side: THREE.Side) {
  if (side === THREE.DoubleSide || m.userData?.keepProgram) return false
  return sidesKind(m)
}
/** (the kinds oneProgramForSides takes: built-in, not a shader of one's own) */
const sidesKind = (m: Any) => !m.isShaderMaterial && !!(m.isMeshToonMaterial || m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshDepthMaterial || m.isMeshDistanceMaterial)

/**
 * A shadow's depth material given the white map and the tiny alphaTest too: three draws the shadow of a material without a picture with a
 * depth material of its own (and one with a picture with a copy of it), each a program; it's handed the source material's map and alphaTest
 * just before each draw, so it's given the missing map here every time, after. Its alphaTest is held over nothing for good (item 374): set
 * back to 0 by three before each draw of a caster whose own is 0 (the customers' figures, whose materials change their own shaders and aren't
 * normalised) and up to 0.002 here after, it crossed 0 twice a draw, and each crossing moved the material's version, so three worked the
 * draw's program out afresh, its parameters a new object each time: some 440 draws a second while the shop's open. 0.002 or 0 draw the same.
 */
const heldAlpha = new WeakSet<THREE.Material>()
/** (the shadows' depth materials for the figures bent by bones and for the meshes drawn as instances, each kind its own: see
 * normalizeRenderer) */
const OWN_DEPTH = [new THREE.MeshDepthMaterial(), new THREE.MeshDepthMaterial()], OWN_DISTANCE = [new THREE.MeshDistanceMaterial(), new THREE.MeshDistanceMaterial()]
/** (item 767: one getter and setter for every material held so, not a pair made anew for each: an accessor of its own with other functions
 * than the last one of its shape had puts the object in V8's dictionary mode, both depth materials were) */
const HELD_ALPHA: PropertyDescriptor = {
  configurable: true,
  get(this: Any) { return this._alphaTest },
  set(this: Any, v: number) { this._alphaTest = v > 0 ? v : 0.002 },
}
function holdAlphaTest(m: Any) {
  if (heldAlpha.has(m)) return
  heldAlpha.add(m)
  const was = m.alphaTest as number
  Object.defineProperty(m, 'alphaTest', HELD_ALPHA)
  if (!(was > 0)) { m._alphaTest = 0.002; m.needsUpdate = true }
}
function shadowDepth(m: Any) {
  if (!(m.isMeshDepthMaterial || m.isMeshDistanceMaterial) || m.onBeforeCompile !== plainCompile) return
  if (!m.map) m.map = white
  holdAlphaTest(m)
}

/** (item 804) whether a material drawn would leave nothing in the picture: see-through at nought, blended plainly or added (its colour weighed
 * by its opacity either way), writing no depth; or writing neither colour, depth nor stencil. Not a hand-written shader's (it may not read
 * its opacity), nor one blended any other way (multiplied, it darkens whatever its opacity) */
function drawsNothing(m: THREE.Material) {
  if (DRAW_ALL) return false
  if (!m.colorWrite && !m.depthWrite && !m.stencilWrite) return true
  return m.transparent && m.opacity <= 0 && !m.depthWrite && !m.stencilWrite && (m.blending === THREE.NormalBlending || m.blending === THREE.AdditiveBlending)
    && !(m as THREE.ShaderMaterial).isShaderMaterial
}
/** the materials drawsNothing has let be drawn once (the first time each is met) */
const MET = new WeakSet<THREE.Material>()
/** (item 804) the instanced meshes drawn once with no copy (the first time each is met so) */
const EMPTY_MET = new WeakSet<THREE.Object3D>()
/** (item 1167) whether an object's put away by being scaled down to nothing, along any of its axes, as it's placed in the world (to under a
 * thousandth: the way here is a ten-thousandth of its size, the owner's tasting bowl and chopsticks not in his hands at 0.00017 in the
 * world; nothing shown in the shop stands under 0.002 (tests/e2e/_tiny1167.mjs)): its points all within a hair of one place, nothing in the
 * picture. Its world matrix's columns read as they are, no vector made */
export function scaledAway(o: THREE.Object3D) {
  const e = o.matrixWorld.elements
  return e[0] * e[0] + e[1] * e[1] + e[2] * e[2] < 1e-6 || e[4] * e[4] + e[5] * e[5] + e[6] * e[6] < 1e-6 || e[8] * e[8] + e[9] * e[9] + e[10] * e[10] < 1e-6
}
/** (item 1167) the objects drawn once scaled to nothing (the first time each is met so) */
const GONE_MET = new WeakSet<THREE.Object3D>()
/** (item 1167, in development: how many draws scaledAway has spared, all told: `__scaledAway.n`; `__scaledAway.off = true` draws them all, to
 * set the two counts side by side) */
const GONE = { n: 0, off: false }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __scaledAway: GONE })
/** (item 589) the white colours for each copy given here, each instanced mesh's own */
const WHITE_COPIES = new WeakMap<THREE.InstancedMesh, THREE.InstancedBufferAttribute>()
/** (and those of them three has sent to the GPU: each tells as it's sent, `onUpload`) */
const WHITE_ON_GPU = new WeakSet<THREE.BufferAttribute>()
/**
 * (item 589) an instanced mesh with no colour of its own for each copy given a white one, before it's compiled or first drawn: three makes a
 * program with instance colours and one without for the same material (the dust puffs' toon and the shop's tufts', their shadows' depth: some
 * 3 of the 82 programs, against the 64 a Mac's Metal keeps); white times its colour is its colour. Made again larger if its copies' list has
 * grown; one with colours of its own, or a material that keeps its own program, left as it is
 */
/** (whether a material keeps its own program: asked of each one, no list made for it (asked for every draw of one left without its white, a
 * hand-written shader's: a list and a closure each time, some 1 MB of garbage a second open with a crowd, tests/e2e/alloc.mjs)) */
const keepsOwn = (m: THREE.Material | undefined) => !!m && (!!(m as Any).userData?.keepProgram || !!(m as Any).isShaderMaterial)
function ownColour(o: THREE.Object3D) {
  const im = o as THREE.InstancedMesh
  if (!im.isInstancedMesh || DRAW_ALL) return
  const given = WHITE_COPIES.get(im)
  if (im.instanceColor && im.instanceColor !== given) return
  if (given && im.instanceColor === given && given.count >= im.instanceMatrix.count) return
  const mat = im.material
  if (Array.isArray(mat)) { for (let i = 0; i < mat.length; i++) if (keepsOwn(mat[i])) return } else if (keepsOwn(mat)) return
  const a = new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3).fill(1), 3)
  a.onUpload(() => WHITE_ON_GPU.add(a))
  im.instanceColor = a
  WHITE_COPIES.set(im, a)
}
/**
 * (item 589) whether an instanced mesh is to be left out of this draw: its white given only as it's drawn (met between the looks at the scene
 * below), not on the GPU yet. Three sends an instance's colours as it lists what to draw, before it draws, so drawn now its copies' colour
 * would be read from nothing, black; and black for good: three keeps the attributes it set up for a geometry and a program as they were
 * (WebGLBindingStates, three 0.186.1), and one not sent then is left unconnected after it's sent (the Origin window's reading). Left out a
 * frame or two instead, till three's sent it
 */
function whiteNotSent(o: THREE.Object3D) {
  const ic = (o as THREE.InstancedMesh).instanceColor
  return !!ic && WHITE_COPIES.get(o as THREE.InstancedMesh) === ic && !WHITE_ON_GPU.has(ic)
}
/** (in development: how many draws whiteNotSent has held back, all told: `__whiteHeld.n`, nought as it should be; and whose, the last few by
 * name and what they're under: `__whiteHeld.who`) */
const WHITE_HELD = { n: 0, who: [] as string[] }
const heldName = (o: THREE.Object3D) => { const n: string[] = []; for (let q: THREE.Object3D | null = o; q && n.length < 4; q = q.parent) n.push(q.name || q.type); return n.join(' < ') }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __whiteHeld: WHITE_HELD })
/** `?nothing=0` in the address: everything drawn, as before (to set the two side by side) */
const DRAW_ALL = typeof location !== 'undefined' && new URLSearchParams(location.search).get('nothing') === '0'
/**
 * (item 589) and given as it's put into a scene (an object's 'added', what's added and all under it, once what it's put under is in one):
 * one made again whole mid-business (the plate rack's stacks and their ink as a plate's taken or put, the till's coin piles, a spill's
 * pieces: the Tester window's reading) had its white given only as it was first drawn, between the looks at the scene, and was held back a
 * frame or two, a flicker each time. Put in, it has its white before three next lists what to draw, on the GPU for its first draw. By the
 * event, not three's add: React Three Fiber puts one in before another by splicing the children itself and telling it 'added' (the plates'
 * ink, held back as a plate was put on the low rack, the first try). (Three's own kept under a key of the browser's, so a hot update of this
 * file wraps three's, not the last wrapper)
 */
/** (what's put into a scene, and all under it: its white for each copy (ownColour, item 589), and noted if it casts (castersIn, item 767)) */
const putIn = (o: THREE.Object3D) => { ownColour(o); castersIn(o) }
{
  const P = THREE.Object3D.prototype
  const kept = P as unknown as Record<symbol, THREE.Object3D['dispatchEvent'] | undefined>
  const OWN = Symbol.for('jgs-three-dispatchEvent')
  const dispatch = (kept[OWN] ??= P.dispatchEvent)
  const inScene = (o: THREE.Object3D | null) => { for (let q = o; q; q = q.parent) if ((q as THREE.Scene).isScene) return true; return false }
  P.dispatchEvent = function (this: THREE.Object3D, event: { type: string }) {
    dispatch.call(this, event as Parameters<THREE.Object3D['dispatchEvent']>[0])
    // (and, item 767, what casts noted for the shadows' maps: scene/render/shadowCasters)
    if (event.type === 'added' && inScene(this)) this.traverse(putIn)
    // (item 767: put under a root of the room's merge (a group all merged away below, hidden while drawn), it's a root no more: worldMerge;
    // and what it's under gone into whole by the matrix pass the next frame, still or not: hiddenMatrices' stir)
    if (event.type === 'added') { unroot(this); stir(this) }
  } as THREE.Object3D['dispatchEvent']
}
/**
 * (item 804) The instanced meshes drawn whatever the view: each one's copies' sphere (its shape's sphere set by each copy's matrix, all of
 * them together), kept, and made again as its copies change (its matrices' version: set as they're sent, needsUpdate), its count or its shape
 * does; out of the camera's view by a hand's width more (MARGIN: what its shader may bend), it isn't drawn
 */
/** (each one's: its matrices (the attribute itself: one put in its place may have the same version) and their version, its count and shape as
 * its sphere was last made from them, and the sphere. Made again every frame for those whose copies change every frame (the door's rain, the
 * dust, the shadows under those walking): 0.03 ms a frame all told, the rain falling, against some 15 to 25 draws a frame they spare in a close
 * view (left drawn while they changed, to save it, the first try)) */
type Copies = { attr: THREE.InstancedBufferAttribute | null; ver: number; count: number; geo: THREE.BufferGeometry | null; s: THREE.Sphere }
const SPHERES = new WeakMap<THREE.InstancedMesh, Copies>()
/** the never-culled instanced meshes drawn once (the first time each is met, drawn whatever the view: its program made as the page loads) */
const CULL_MET = new WeakSet<THREE.Object3D>()
const MARGIN = 0.25
const CULL_M = new THREE.Matrix4(), CULL_VP = new THREE.Matrix4(), CULL_S = new THREE.Sphere(), CULL_W = new THREE.Sphere()
/** each camera's view, worked out once a render */
const VIEWS = new WeakMap<THREE.Camera, { at: number; f: THREE.Frustum }>()
/** its copies' sphere, made again if they've changed since */
function copiesSphere(im: THREE.InstancedMesh) {
  const attr = im.instanceMatrix, ver = attr.version, g = im.geometry
  let c = SPHERES.get(im)
  if (c && c.attr === attr && c.ver === ver && c.count === im.count && c.geo === g) return c.s
  if (!g.boundingSphere) g.computeBoundingSphere()
  if (!c) SPHERES.set(im, (c = { attr, ver, count: im.count, geo: g, s: new THREE.Sphere() }))
  c.attr = attr; c.ver = ver; c.count = im.count; c.geo = g
  c.s.makeEmpty()
  for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, CULL_M); c.s.union(CULL_S.copy(g.boundingSphere!).applyMatrix4(CULL_M)) }
  return c.s
}
function outOfView(im: THREE.InstancedMesh, camera: THREE.Camera, frame: number) {
  let v = VIEWS.get(camera)
  if (!v) VIEWS.set(camera, (v = { at: -1, f: new THREE.Frustum() }))
  if (v.at !== frame) { v.at = frame; v.f.setFromProjectionMatrix(CULL_VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)) }
  const s = copiesSphere(im)
  if (s.isEmpty()) return false
  CULL_W.copy(s).applyMatrix4(im.matrixWorld)
  CULL_W.radius += MARGIN
  return !v.f.intersectsSphere(CULL_W)
}
/** (in development: how many draws outOfView has spared, all told: `__culled.n`, and its own time, `__culled.ms`; `__culled.off = true` draws
 * them all, to set the two pictures side by side) */
const CULLED = { n: 0, ms: 0, off: false }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __culled: CULLED })
/** (in development: how many draws drawsNothing has spared, all told: `__nothingDrawn.n`) */
const NOTHING = { n: 0 }
/** (item 767) each material drawn: what each draw of it asks, worked out the first time (PLAN_DEPTH: a shadow's depth material; PLAN_SIDES: one
 * of oneProgramForSides' kinds); kept beside it, not on it (a property put on a material gives it a shape of its own, and three reads its
 * materials everywhere) */
const PLANS = new WeakMap<THREE.Material, number>()
const PLAN_DEPTH = 1, PLAN_SIDES = 2
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __nothingDrawn: NOTHING })

/**
 * (item 767) A uniform that's a single matrix or a vector of three (a 4x4, a 3x3, a colour) given its last value as numbers of its own (a
 * Float64Array) and a setter of its own that reads them. three keeps each uniform's last value in a plain list (`cache`), compared and copied
 * by two functions every kind of uniform shares (arraysEqual, copyArray): handed lists of every kind, V8 reads and writes each number there as
 * an object made for it. Every draw sends two 4x4s and a 3x3 so, the matrices' setter some 850 ns and 140 bytes of garbage a call
 * (tests/e2e/_mm767.mjs), some 13 MB of garbage a second open with a crowd (tests/e2e/_alloc767.mjs); the lists made Float64Arrays alone were
 * slower still, read through the same shared functions. The same compares and uploads here, by setters only ever handed a Float64Array.
 * And a list of matrices or vectors (the lights' shadow matrices, sent each time a program's switched to) flattened without asking first whether
 * a matrix is a number (three's flatten: `first <= 0 || first > 0`, a matrix made a string and the string a number, twice a call: 1.1% of a
 * busy frame's time). A uniform of any other kind, or with a setter three didn't give it, left as it is. `?uniforms=0`: three's for all, as before
 */
type Uni = {
  id?: string; addr: WebGLUniformLocation; type: number; size?: number; cache: number[] | Float64Array; seq?: Uni[]
  /** (a list of the lamps' shadow matrices: the render it was last sent in, and the list: setLampList) */
  sent?: number; list?: unknown
  setValue: (this: Uni, gl: WebGL2RenderingContext, v: any, textures?: unknown) => void
}
const OWN_UNIFORMS = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('uniforms') === '0')
const M4_UP = new Float32Array(16), M3_UP = new Float32Array(9)
/** (a plain list or a typed array set against the numbers kept, kept if they differ; whether they did: three's arraysEqual then copyArray, a
 * list of another length never the same) */
function keepList(c: Float64Array, v: ArrayLike<number>) {
  const n = c.length
  let same = v.length === n
  for (let i = 0; same && i < n; i++) same = c[i] === v[i]
  if (same) return false
  for (let i = 0, l = Math.min(n, v.length); i < l; i++) c[i] = v[i]
  return true
}
function setM4(this: Uni, gl: WebGL2RenderingContext, v: { elements?: ArrayLike<number> }) {
  const c = this.cache as Float64Array, e = v.elements
  if (e === undefined) { if (keepList(c, v as unknown as ArrayLike<number>)) gl.uniformMatrix4fv(this.addr, false, v as unknown as Float32List); return }
  let i = 0
  while (i < 16 && c[i] === e[i]) i++
  if (i === 16) return
  for (; i < 16; i++) c[i] = e[i]
  for (let j = 0; j < 16; j++) M4_UP[j] = c[j]
  gl.uniformMatrix4fv(this.addr, false, M4_UP)
}
function setM3(this: Uni, gl: WebGL2RenderingContext, v: { elements?: ArrayLike<number> }) {
  const c = this.cache as Float64Array, e = v.elements
  if (e === undefined) { if (keepList(c, v as unknown as ArrayLike<number>)) gl.uniformMatrix3fv(this.addr, false, v as unknown as Float32List); return }
  let i = 0
  while (i < 9 && c[i] === e[i]) i++
  if (i === 9) return
  for (; i < 9; i++) c[i] = e[i]
  for (let j = 0; j < 9; j++) M3_UP[j] = c[j]
  gl.uniformMatrix3fv(this.addr, false, M3_UP)
}
/** (a vector's three numbers sent in a Float32Array, not as three of the call's own (uniform3f), and read from a Vector3 or a Colour each in a
 * way of its own, known by its flag: a vector, a colour and a list asked first for their `x` all at one place (three's way), the answer could
 * be a number or nothing, and V8 made each number read so an object of its own, some 1.7 MB of garbage a second open with a crowd; anything
 * else asked as three asks. The GL is given the same floats either way) */
const V3_UP = new Float32Array(3)
type V3 = { isVector3?: boolean; isColor?: boolean; x?: number; y: number; z: number; r?: number; g: number; b: number }
function setV3(this: Uni, gl: WebGL2RenderingContext, v: V3) {
  const c = this.cache as Float64Array
  if (v.isVector3 === true) {
    const x = v.x!, y = v.y, z = v.z
    if (c[0] !== x || c[1] !== y || c[2] !== z) { c[0] = V3_UP[0] = x; c[1] = V3_UP[1] = y; c[2] = V3_UP[2] = z; gl.uniform3fv(this.addr, V3_UP) }
  } else if (v.isColor === true) {
    const r = v.r!, g = v.g, b = v.b
    if (c[0] !== r || c[1] !== g || c[2] !== b) { c[0] = V3_UP[0] = r; c[1] = V3_UP[1] = g; c[2] = V3_UP[2] = b; gl.uniform3fv(this.addr, V3_UP) }
  } else setV3Else(this, gl, c, v)
}
/** (anything else a vec3 uniform's given, asked as three asks: an `x`, an `r`, or a list) */
function setV3Else(u: Uni, gl: WebGL2RenderingContext, c: Float64Array, v: V3) {
  if (v.x !== undefined) {
    const x = v.x, y = v.y, z = v.z
    if (c[0] !== x || c[1] !== y || c[2] !== z) { c[0] = V3_UP[0] = x; c[1] = V3_UP[1] = y; c[2] = V3_UP[2] = z; gl.uniform3fv(u.addr, V3_UP) }
  } else if (v.r !== undefined) {
    const r = v.r, g = v.g, b = v.b
    if (c[0] !== r || c[1] !== g || c[2] !== b) { c[0] = V3_UP[0] = r; c[1] = V3_UP[1] = g; c[2] = V3_UP[2] = b; gl.uniform3fv(u.addr, V3_UP) }
  } else if (keepList(c, v as unknown as ArrayLike<number>)) gl.uniform3fv(u.addr, v as unknown as Float32List)
}
/** (each kind of single uniform given its own: how many numbers it keeps, and its setter) */
const OWN_ONE: Partial<Record<number, readonly [number, Uni['setValue']]>> = { 0x8b5c: [16, setM4], 0x8b5b: [9, setM3], 0x8b51: [3, setV3] }
/** (the numbers in each of a list's matrices or vectors, by the list's kind) */
const LIST_SIZE: Partial<Record<number, number>> = { 0x8b50: 2, 0x8b51: 3, 0x8b52: 4, 0x8b5a: 4, 0x8b5b: 9, 0x8b5c: 16 }
/** (the setters three gave each kind, kept as each is first met: a uniform with another left alone, and a list that isn't of matrices or
 * vectors handed back to three's) */
const THREE_ONE = new Map<number, Uni['setValue']>(), THREE_LIST = new Map<number, Uni['setValue']>()
/** (in development: three's setters by kind, `__threeSetters.one` and `.list`, to draw a frame with them again and set the two side by side) */
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __threeSetters: { one: THREE_ONE, list: THREE_LIST } })
/** (a list's numbers all together, one Float32Array for each count of them, as three's) */
const FLAT = new Map<number, Float32Array>()
type Flat = { toArray(a: Float32Array, at: number): unknown } & Partial<Record<'isMatrix4' | 'isMatrix3' | 'isMatrix2' | 'isVector4' | 'isVector3' | 'isVector2' | 'isColor', boolean>>
function setList(this: Uni, gl: WebGL2RenderingContext, v: ArrayLike<Flat>) {
  const first = v[0]
  if (!first || !(first.isMatrix4 || first.isMatrix3 || first.isVector3 || first.isColor || first.isVector2 || first.isVector4 || first.isMatrix2)) {
    THREE_LIST.get(this.type)!.call(this, gl, v)
    return
  }
  const size = LIST_SIZE[this.type]!, blocks = this.size!, n = blocks * size
  let r = FLAT.get(n)
  if (r === undefined) FLAT.set(n, (r = new Float32Array(n)))
  for (let i = 0; i < blocks; i++) v[i].toArray(r, i * size)
  switch (this.type) {
    case 0x8b5c: gl.uniformMatrix4fv(this.addr, false, r); break
    case 0x8b5b: gl.uniformMatrix3fv(this.addr, false, r); break
    case 0x8b5a: gl.uniformMatrix2fv(this.addr, false, r); break
    case 0x8b52: gl.uniform4fv(this.addr, r); break
    case 0x8b51: gl.uniform3fv(this.addr, r); break
    case 0x8b50: gl.uniform2fv(this.addr, r); break
  }
}
/**
 * (item 1833) The lamps' shadow matrices sent to each program once a render. three marks a lamp's other uniforms as changed only for the first
 * material a program draws in a render (markUniformsLightsNeedsUpdate) and leaves these lists out, so they were flattened and sent again for
 * every material drawn, some 400 times a busy frame, the same each time (0.7 ms of it here). They change only as the shadows' maps are drawn,
 * before the picture's first draw. A render inside another (a mirror's) counts as one of its own, and so does the rest of the outer one after
 * it (RENDERS, raised as a render starts and as it ends)
 */
const RENDERS = { n: 0 }
const LAMP_LISTS = new Set(['directionalShadowMatrix', 'spotLightMatrix', 'pointShadowMatrix', 'sunShadowMatrix'])
function setLampList(this: Uni, gl: WebGL2RenderingContext, v: ArrayLike<Flat>) {
  if (this.sent === RENDERS.n && this.list === v) return
  this.sent = RENDERS.n
  this.list = v
  setList.call(this, gl, v)
}
/** a program's uniforms (three's WebGLUniforms' `seq`, and the members of any structure in it) given their own setters, the numbers already
 * kept carried over */
export function ownSetters(seq: Uni[]) {
  for (let i = 0; i < seq.length; i++) {
    const u = seq[i]
    if (u.seq) { ownSetters(u.seq); continue }
    if (u.size === undefined) {
      const own = OWN_ONE[u.type]
      if (!own || u.setValue === own[1] || !Array.isArray(u.cache)) continue
      if (!THREE_ONE.has(u.type)) THREE_ONE.set(u.type, u.setValue)
      if (THREE_ONE.get(u.type) !== u.setValue) continue
      const was = u.cache, c = new Float64Array(own[0]).fill(NaN)
      for (let j = 0; j < c.length && j < was.length; j++) if (typeof was[j] === 'number') c[j] = was[j]
      u.cache = c
      u.setValue = own[1]
    } else if (LIST_SIZE[u.type] !== undefined && u.setValue !== setList && u.setValue !== setLampList) {
      if (!THREE_LIST.has(u.type)) THREE_LIST.set(u.type, u.setValue)
      if (THREE_LIST.get(u.type) !== u.setValue) continue
      if (LAMP_LISTS.has(u.id ?? '')) { u.sent = -1; u.list = null; u.setValue = setLampList } else u.setValue = setList
    }
  }
}
type Prog = { getUniforms: () => { seq: Uni[] } }
/** (the programs met: each one's `getUniforms`, three's own way to its uniforms, wrapped till it's first called, as three makes them or with
 * them made already) */
const OWNED = new WeakSet<Prog>()
function ownProgram(p: Prog) {
  if (OWNED.has(p)) return
  OWNED.add(p)
  const made = p.getUniforms
  p.getUniforms = () => { p.getUniforms = made; const u = made.call(p); ownSetters(u.seq); return u }
}

/** every material the renderer draws or compiles, normalised the first time it's met */
export function normalizeRenderer(r: THREE.WebGLRenderer) {
  const draw = r.renderBufferDirect.bind(r)
  // (the material being drawn with the two-sided program, and the side it's really drawn with: the cull state is set from it)
  let held: Any | null = null
  let heldSide: THREE.Side = THREE.FrontSide
  const setMaterial = r.state.setMaterial.bind(r.state)
  // (item 767: its arguments as three's has them, not a list made of them for every draw)
  r.state.setMaterial = (material, frontFaceCW, clipping) => {
    // (any other back to culling back faces, after a back-sided one; not a two-sided one: setCullFace turns culling on)
    if (material !== held) { setMaterial(material, frontFaceCW, clipping); if (material.side !== THREE.DoubleSide) r.state.setCullFace(THREE.CullFaceBack); return }
    // (culled as a front-sided one, the GL's front face as for it; then a back-sided one's front faces culled instead of its back)
    material.side = THREE.FrontSide
    setMaterial(material, frontFaceCW, clipping)
    r.state.setCullFace(heldSide === THREE.BackSide ? THREE.CullFaceFront : THREE.CullFaceBack)
    material.side = THREE.DoubleSide
  }
  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    // (item 767: what's only an instanced mesh's asked behind one look at its kind)
    const inst = (object as THREE.InstancedMesh).isInstancedMesh === true
    // (item 589) an instanced mesh with no colour for each copy given its white, and left out till three has sent it (whiteNotSent): before
    // the two first-met marks below, so a draw held back isn't taken for the first one (the Origin window's: an empty instanced mesh met
    // first here was marked met, held back, and never drawn again while empty: its program made only as its first copy came, mid-business)
    if (inst) {
      ownColour(object)
      if (whiteNotSent(object)) {
        if (import.meta.env.DEV) { WHITE_HELD.n++; if (WHITE_HELD.who.length < 20) WHITE_HELD.who.push(`${heldName(object)}${scene ? '' : ' (shadow)'}`) }
        return
      }
    }
    // (item 804) one that would leave nothing in the picture not drawn at all, before its program's set and its uniforms sent: see-through
    // at nought (an effect between its showings, a glow, a ripple, a spark; a pointer's unseen box) with plain or additive blending and no
    // depth written, or one writing neither colour, depth nor stencil. Every frame they were drawn as the rest, some tens of a busy frame's
    // draws for nothing (tests/e2e/_loose.mjs)
    // (each drawn once all the same, the first time it's met: its program set up and its pictures sent to the GPU as the page loads, as before,
    // not the moment the effect first shows, mid-business)
    if (scene && drawsNothing(material)) {
      if (MET.has(material)) { if (import.meta.env.DEV) NOTHING.n++; return }
      MET.add(material)
    }
    // (item 804) and an instanced mesh with no copy to draw (the bar's unused slots, an empty shoe rack's or bench's pairs, the umbrella
    // stand's, the dust puffs between their showings: 35 of a shut frame's draws, 16 of a busy one's, their programs set and uniforms sent
    // for nothing). Each drawn once all the same, the first time it's met empty: its instanced program made as the page loads, not as its
    // first copy comes mid-business
    if (inst && scene && !DRAW_ALL && (object as THREE.InstancedMesh).count === 0) {
      if (EMPTY_MET.has(object)) { if (import.meta.env.DEV) NOTHING.n++; return }
      EMPTY_MET.add(object)
    }
    // (item 1167) and one scaled down to nothing, the way much here is put away (what the owner's figure isn't holding, a dozen small parts
    // out of use): its points all within a hair of one place, nothing in the picture, but its program set and its uniforms sent as for the
    // rest: some sixteen of a busy overview's draws (tests/e2e/_tiny1167.mjs). Drawn once all the same, the first time it's met so (its
    // program made as the page loads)
    if (scene && !DRAW_ALL && !GONE.off && scaledAway(object)) {
      if (GONE_MET.has(object)) { if (import.meta.env.DEV) { NOTHING.n++; GONE.n++ } return }
      GONE_MET.add(object)
    }
    // (item 804) and an instanced mesh drawn whatever the view (frustumCulled off: its copies move as they're set, and three's own sphere for
    // them is made once) left out when all its copies are out of the camera's view (outOfView). In a close view some 40 to 50 of a frame's
    // draws were such things out of the picture: the coal bed's, the seats' bowls, the shoes, the skewers (tests/e2e/_offscreen804.mjs).
    // Each drawn once all the same, the first time it's met
    // (one whose shader moves its points further than MARGIN marked `userData.cullFree` and drawn whatever the view, as before (the Origin
    // window's: a key for its effects to come))
    if (inst && scene && !DRAW_ALL && object.frustumCulled === false && !object.userData.cullFree) {
      if (!CULL_MET.has(object)) CULL_MET.add(object)
      else if (!CULLED.off) {
        const t0 = import.meta.env.DEV ? performance.now() : 0
        const out = outOfView(object as THREE.InstancedMesh, camera, r.info.render.frame)
        if (import.meta.env.DEV) CULLED.ms += performance.now() - t0
        if (out) { if (import.meta.env.DEV) CULLED.n++; return }
      }
    }
    // (a figure bent by bones, or a mesh drawn as instances, casting its shadow: from the next shadow on, with a depth material of its own,
    // one for each kind; drawn with three's own shared one, that switched program between them and everything else it drew (item 374: some
    // 77 draws a second worked out afresh))
    const kind = (object as THREE.SkinnedMesh).isSkinnedMesh ? 0 : inst ? 1 : -1
    if (kind >= 0) {
      const o = object as THREE.Object3D & { customDepthMaterial?: THREE.Material; customDistanceMaterial?: THREE.Material }
      if ((material as Any).isMeshDepthMaterial && !o.customDepthMaterial) o.customDepthMaterial = OWN_DEPTH[kind]
      else if ((material as Any).isMeshDistanceMaterial && !o.customDistanceMaterial) o.customDistanceMaterial = OWN_DISTANCE[kind]
    }
    // (item 767: what a material asks of each draw worked out the first time it's drawn and kept (PLANS): normalised, a shadow's depth material
    // (given its stand-ins every draw), one of oneProgramForSides' kinds; its side and keepProgram looked at every draw as before)
    let plan = PLANS.get(material)
    if (plan === undefined) {
      normalizeMaterial(material)
      const m = material as Any
      plan = (m.isMeshDepthMaterial || m.isMeshDistanceMaterial ? PLAN_DEPTH : 0) | (sidesKind(m) ? PLAN_SIDES : 0)
      PLANS.set(material, plan)
    }
    if (plan & PLAN_DEPTH) shadowDepth(material as Any)
    const side = material.side
    const swap = (plan & PLAN_SIDES) !== 0 && side !== THREE.DoubleSide && !(material as Any).userData?.keepProgram
    if (swap) { held = material as Any; heldSide = side; material.side = THREE.DoubleSide }
    try { draw(camera, scene, geometry, material, object, group) } finally { if (swap) { material.side = side; held = null } }
    // (in development, `__progSeen = new Set()` gathers the programs actually drawn with, to set against all that are held)
    if (import.meta.env.DEV) { const seen = (window as { __progSeen?: Set<number> }).__progSeen; if (seen) { const pr = r.properties.get(material) as { currentProgram?: { id: number } }; if (pr.currentProgram) seen.add(pr.currentProgram.id) } }
  }
  // (a transparent two-sided material drawn in one pass, as ShadowPacer has them all now and then: three otherwise draws, and compiles, its
  // back and its front apart, with a back-sided program of its own besides)
  const single = (m: THREE.Material) => { if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true }
  // (each of a mesh's materials taken as they are, one or a list: a list made of every one, every 20 frames for the whole scene, was some
  // 16 MB of garbage every 30 s (item 374))
  const one = (m: THREE.Material) => { normalizeMaterial(m); single(m) }
  // (a skinned or instanced mesh given its kind's own shadow materials as soon as it's met, not after its first shadow (item 589): drawn the
  // first time with three's shared one, each kind made a shadow program besides its own, kept for good)
  const ownShadow = (c: THREE.Object3D) => {
    const kind = (c as THREE.SkinnedMesh).isSkinnedMesh ? 0 : (c as THREE.InstancedMesh).isInstancedMesh ? 1 : -1
    if (kind < 0) return
    const o = c as THREE.Object3D & { customDepthMaterial?: THREE.Material; customDistanceMaterial?: THREE.Material }
    o.customDepthMaterial ??= OWN_DEPTH[kind]
    o.customDistanceMaterial ??= OWN_DISTANCE[kind]
  }
  const each = (c: THREE.Object3D) => { const m = (c as THREE.Mesh).material; if (!m) return; ownShadow(c); ownColour(c); if (Array.isArray(m)) m.forEach(one); else one(m) }
  const visit = (o: THREE.Object3D) => o.traverse(each)
  // (and the scene gone through before it's drawn, now and then: the shadows are drawn first, and the depth material three makes for a
  // shadow follows the material's features as they are then: one met first there was made a shadow program of its own, kept for good)
  const render = r.render.bind(r)
  let frame = 0
  // (and a scene drawn for the first time gone through before it's drawn, whatever the frame (item 589): one drawn once into a picture, the
  // studio's little room (three's RoomEnvironment, scene/render/studio) for the metal to reflect, had its boxes, instances with no colours of
  // their own, given their white only as they were drawn, not yet on the GPU: drawn black into one side of it, the brass and the fridges'
  // frames reflected a darker room)
  const seenScenes = new WeakSet<THREE.Object3D>()
  // (item 767: each program met given its uniforms' own setters (ownProgram), looked for as the list of them changes, and with the scene's
  // look every 20 frames: one let go and another made in a frame leave its length as it was)
  let programs = -1
  const ownPrograms = () => {
    const ps = r.info.programs as unknown as Prog[] | null
    if (!ps) return
    programs = ps.length
    if (OWN_UNIFORMS) for (let i = 0; i < ps.length; i++) ownProgram(ps[i])
  }
  r.render = (scene, camera) => {
    if (frame++ % 20 === 0 || !seenScenes.has(scene)) { seenScenes.add(scene); visit(scene); ownPrograms() }
    else if (r.info.programs && r.info.programs.length !== programs) ownPrograms()
    RENDERS.n++
    try { render(scene, camera) } finally { RENDERS.n++ }
  }
  // (compiled ahead with the program it'll be drawn with: two-sided, in one pass: a transparent two-sided material is otherwise compiled for
  // its back and its front apart; compileAsync goes through compile)
  const compile = r.compile.bind(r)
  r.compile = (o, camera, target) => {
    visit(o)
    const was: [Any, THREE.Side, boolean][] = []
    o.traverse((c) => { for (const m of ([] as Any[]).concat((c as THREE.Mesh).material ?? [])) if (oneProgramForSides(m, m.side)) { was.push([m, m.side, m.forceSinglePass]); m.side = THREE.DoubleSide; m.forceSinglePass = true } })
    try { return compile(o, camera, target) } finally { for (const [m, side, single] of was) { m.side = side; m.forceSinglePass = single } }
  }
  // (item 767: the shadows' maps drawn from the list of what casts, scene/render/shadowCasters)
  castersOnly(r)
  // (item 1838: and under the view's own frame number: everyone drawn as they stand this frame, every frame)
  shadowsInFrame(r)
}
