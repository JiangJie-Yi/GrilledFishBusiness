import * as THREE from 'three'
import { PART } from '@/game/system/frameCost'
import { hookRender } from '@/scene/kit/sceneHook'
import { keep } from '@/game/system/hotKeep'
import { CELLS } from './cellRuns'
import { partIs } from './frameWatch'
import { isHullProgram, isInk } from './inkHull'
import { WHITE_MAP, normalizeMaterial, scaledAway } from './materialNormalize'
import { POOL, fits, kindLike, poolKind, pooledFragment, pooledVaryings, programOf } from './picturePool'

/**
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」) What's drawn by itself, noted as it's about to be and drawn together. The room's
 * merge (WorldBatch) has what stands still for good. Left to be drawn one by one is what moves now and then or is taken away (the stools, the
 * lids and doors and the still copies of what they're part of, what's on the counters), what's marked not to be merged and what's come in
 * since: open, the overview had 348 such solid pieces of some ten kinds, for each of them its program set, its colours, pictures and matrices
 * sent and its points hooked up apart, some 13 µs of the page's time and 11 of the browser's GPU process each.
 *
 * Nothing's merged here. three goes through the scene as ever, leaves out what's out of view and sorts what's left; a piece that's about to be
 * drawn is noted instead, and all those of a kind go out in one call, just before the first see-through thing is drawn. Its points were put in
 * one long list with the others' beforehand, each with its piece's number; where the piece is and how it looks (its matrices as three has just
 * worked them out, its colour, glow, finish, which picture and how it's laid) are a row of a small table the program reads by that number,
 * written again only as they change. Up to POOL pictures a call, bound as they are (picturePool's way). So a piece that's moved, hidden,
 * coloured or lit is drawn so in that same frame, and what no longer is as it was noted (its shape changed, a material of another kind, made
 * see-through) is drawn by itself in that same frame, as before. The shadows, the mirrors and the door's camera draw each by itself as ever.
 * `?together=0`: off, to set the two side by side
 */
const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('together') === '0'

/** how long a piece has been drawn by itself, its shape unchanged, before it's taken in (twice as long each time its shape changes again within
 * CHANGES_MS of that, to WAIT_MS at most); one not drawn for GAP_MS starts afresh (ms) */
const SETTLE_MS = 5000, CHANGES_MS = 60000, WAIT_MS = 120000, GAP_MS = 1000
/** how often some are taken in, and how many pieces and points at most a time; how long after the room's merge is first seen it starts */
const TAKE_MS = 120, TAKE_N = 24, TAKE_POINTS = 12000, START_MS = 3000
/** how often what's gone from the scene is let go of; a picture not drawn with for STALE_MS gives up its place to another, for KEEP_MS altogether */
const TIDY_MS = 5000, STALE_MS = 5000, KEEP_MS = 60000
/** the most points one piece may have (a big one gains no more by it than a small one), and all of them, and their triangles' corners */
const MOST = 12000, POINTS = 320000, CORNERS = 440000
/** the numbers of a point: where it is, which way it faces, its place on the picture, its colour, its piece's number */
const POINT = 12
/** the table: a row for each piece, TEXELS across */
const ROWS = 1024, TEXELS = 12, ROW = 4 * TEXELS

type Args = Parameters<THREE.WebGLRenderer['renderBufferDirect']>
type Geometry = Args[2]
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = THREE.Material & Record<string, any>
type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined | null

/** a piece: something drawn by itself, as it was when its shape was last noted */
type Piece = {
  /** never one to go with others: what it is, or something of its own done as it's drawn */
  never: boolean
  geometry: Geometry | null; index: Attribute; pos: Attribute; nor: Attribute; uv: Attribute; col: Attribute
  version: number; from: number; many: number
  /** whether that shape can go in with the others */
  fit: boolean
  /** since when it's been drawn so, how long it's to have been, when it was last met; no room for it: not to be tried before `retry` */
  since: number; settle: number; met: number; retry: number; takenAt: number
  o: THREE.Mesh | null
  /** its row (-1: not taken in), its points and its triangles' corners in the long lists, whether its points carry its own colours */
  row: number; at: number; points: number; first: number; corners: number; coloured: boolean
  /** as its row has it: where it stood, for which view, turned inside out, scaled away to nothing; its look, and that as it was */
  world: Float64Array; view: number; mirrored: boolean; gone: boolean
  look: Look | null; stamp: number; place: Place | null
  drawn: number
}
/** a material as it's drawn here: the kind it goes with (null: none), what that was worked out by, and its numbers for a row */
type Look = {
  mat: Any; ink: boolean; kind: string | null; judged: number; at: number; stamp: number; turned: boolean
  side: number; offset: boolean; factor: number; units: number; cut: number
  flat: unknown; fog: unknown; toned: unknown; steps: unknown; env: unknown; envK: unknown; rough: unknown; metal: unknown; coloured: boolean
  map: THREE.Texture; laid: Float64Array; nums: Float64Array
  /** its picture's place in each of the kind's four groups */
  places: (Place | null)[]
}
/** pieces drawn in as few calls as their pictures allow: of a kind, shadowed alike, turned inside out or not */
type Group = { kind: string; by: Map<THREE.Texture, Place>; batches: Batch[]; looked: number }
/** one call: its material, its pictures, and what's noted for it this frame */
type Batch = { group: Group; mat: THREE.Material; mesh: THREE.Mesh; pics: THREE.Texture[]; places: (Place | null)[]; counts: Int32Array; offsets: Int32Array; n: number; corners: number }
/** a picture's place in a call */
type Place = { batch: Batch; i: number; pic: THREE.Texture; turn: number; seen: number; live: boolean }

const INK = 'ink¦'
/** drawn in whatever order, the picture's the same: the nearest seen, as its depth has it */
const byDepth = (m: Any) => m.depthTest && m.depthWrite && m.depthFunc === THREE.LessEqualDepth
/** an ink line's hull (inkHull's own program), drawn as they all are */
const inkFits = (m: Any) => !m.transparent && m.side === THREE.BackSide && byDepth(m) && m.blending === THREE.NormalBlending
  && m.colorWrite && !m.stencilWrite && !m.wireframe && !m.polygonOffset && !(m.alphaTest > 0)
const kindOf = (m: Any): string | null => (m.isShaderMaterial === true ? (isHullProgram(m) && inkFits(m) ? INK : null) : byDepth(m) ? poolKind(m, true, true) : null)
/** the kinds whose program was made as the page loaded (togetherTemplates); one that wasn't is never made later, the shop open */
const READY = keep(import.meta.hot, 'READY', new Set<string>())
/** none of them made any more: the 3D view's gone, and its programs with it */
export const forgetTogether = () => READY.clear()

/** a point's own part of the program: its piece's row read, three's matrices taken from it (row by row, as they're read when they're uniforms: the
 * same instructions, so the same depth to the last bit, and what's laid over a piece in its very place still shows) */
const HEAD = `uniform highp sampler2D jgsPlaces;
attribute float jgsPiece;
mat4 jgsModelView;
mat4 jgsModel;
mat3 jgsNormal;
#define modelViewMatrix jgsModelView
#define modelMatrix jgsModel
#define normalMatrix jgsNormal
vec4 jgsAt( const in int i ) { return texelFetch( jgsPlaces, ivec2( i, int( jgsPiece + 0.5 ) ), 0 ); }
mat4 jgsRows( const in vec4 a, const in vec4 b, const in vec4 c ) { return mat4( a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0 ); }`
const MAIN = 'void main() {'
const table = new THREE.ExternalTexture() as THREE.Texture & { sourceTexture: WebGLTexture | null }
const PLACES: THREE.IUniform = { value: table }

type Program = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }
/** three's own program for a kind, a piece's matrices, look and picture read from its row */
export function togetherProgram(s: Program, pics: THREE.Texture[], lit: boolean, finish: boolean) {
  Object.assign(s.uniforms, { jgsPics: { value: pics }, jgsPlaces: PLACES })
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\n${HEAD}\n${pooledVaryings(lit, finish)}`)
    .replace(MAIN, `${MAIN}
	jgsModelView = jgsRows( jgsAt( 0 ), jgsAt( 1 ), jgsAt( 2 ) );
	jgsModel = jgsRows( jgsAt( 3 ), jgsAt( 4 ), jgsAt( 5 ) );
	vec4 jgsN0 = jgsAt( 6 ), jgsN1 = jgsAt( 7 ), jgsN2 = jgsAt( 8 ), jgsL0 = jgsAt( 9 ), jgsL1 = jgsAt( 10 ), jgsL2 = jgsAt( 11 );
	jgsNormal = mat3( jgsN0.x, jgsN1.x, jgsN2.x, jgsN0.y, jgsN1.y, jgsN2.y, jgsN0.z, jgsN1.z, jgsN2.z );`)
    .replace('#include <uv_vertex>', `float jgsByPic = step( 7.5, jgsN0.w );
	vJgsPic = jgsN0.w - 8.0 * jgsByPic;
	vec3 jgsOn = vec3( uv, 1.0 );
	vMapUv = vec2( dot( vec3( jgsL0.w, jgsL2.xz ), jgsOn ), dot( vec3( jgsL1.w, jgsL2.yw ), jgsOn ) );
	vJgsTint = jgsL0.rgb;
	${lit ? 'vJgsGlow = vec4( jgsL1.rgb, jgsByPic );' : ''}
	${finish ? 'vJgsFinish = vec2( jgsN1.w, jgsN2.w );' : ''}`)
  s.fragmentShader = pooledFragment(s.fragmentShader, lit, finish)
}
/** an ink line's (inkHull's, each piece's own width and colour from its row) */
const inkMaterial = () => {
  const m = new THREE.ShaderMaterial({
    name: 'DrawTogetherInk',
    uniforms: { jgsPlaces: PLACES },
    vertexShader: /* glsl */ `
      ${HEAD}
      varying vec3 vInk;
      void main() {
        jgsModelView = jgsRows( jgsAt( 0 ), jgsAt( 1 ), jgsAt( 2 ) );
        vec4 ink = jgsAt( 9 );
        vInk = ink.rgb;
        vec3 transformed = vec3(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed + normalize(normal) * ink.a, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vInk;
      void main() { gl_FragColor = vec4(vInk, 1.0); }`,
    side: THREE.BackSide,
  })
  return m
}
/** a material of a kind (`like`: one of that kind), drawn with these pictures */
function materialOf(like: Any, pics: THREE.Texture[]): THREE.Material {
  if (like.isShaderMaterial === true) return inkMaterial()
  const { o, lit, finish } = kindLike(like)
  o.vertexColors = true
  o.name = 'DrawTogether'
  o.onBeforeCompile = ((s: Program) => togetherProgram(s, pics, lit, finish)) as unknown as THREE.Material['onBeforeCompile']
  const key = `jgs-together-${finish ? 'standard' : lit ? 'toon' : 'basic'}`
  o.customProgramCacheKey = () => key
  return o
}
/** a mesh in each kind there is in the scene, for their programs to be made with the rest as the page loads (scene/render/Prewarm) */
export function togetherTemplates(scene: THREE.Object3D): THREE.Mesh[] {
  const made: THREE.Mesh[] = []
  if (OFF) return made
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as Any | Any[]
    if (!(o as THREE.Mesh).isMesh || !m || Array.isArray(m)) return
    normalizeMaterial(m)
    const kind = kindOf(m)
    if (kind === null || READY.has(programOf(kind))) return
    READY.add(programOf(kind))
    const g = new THREE.BufferGeometry()
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['jgsPiece', 1]] as [string, number][]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n))
    made.push(new THREE.Mesh(g, materialOf(m, Array.from({ length: POOL }, () => WHITE_MAP))))
  })
  return made
}

/** one long run handed out by the length, and lengths given back: the first gap that's long enough (-1: none) */
export function space(size: number) {
  /** each gap's start and length, in order */
  const gaps = [0, size]
  return {
    take(n: number): number {
      for (let i = 0; i < gaps.length; i += 2) if (gaps[i + 1] >= n) {
        const at = gaps[i]
        gaps[i] += n; gaps[i + 1] -= n
        if (gaps[i + 1] === 0) gaps.splice(i, 2)
        return at
      }
      return -1
    },
    give(at: number, n: number) {
      let i = 0
      while (i < gaps.length && gaps[i] < at) i += 2
      gaps.splice(i, 0, at, n)
      if (i + 2 < gaps.length && at + n === gaps[i + 2]) { gaps[i + 1] += gaps[i + 3]; gaps.splice(i + 2, 2) }
      if (i > 0 && gaps[i - 2] + gaps[i - 1] === at) { gaps[i - 1] += gaps[i + 1]; gaps.splice(i, 2) }
    },
    gaps,
  }
}

/** how many pieces went out together in the last frame and in how many calls; how many are taken in, and their points; `flush`: what's noted so
 * far drawn now, before the rest of the picture (scene/render/keptRoom draws a part of it by itself) */
export const TOGETHER = { pieces: 0, calls: 0, taken: 0, points: 0, off: false, flush: null as ((camera: THREE.Camera, scene: THREE.Scene) => void) | null }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __together: TOGETHER })

const versionOf = (a: Attribute) => (a ? ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data.version : (a as THREE.BufferAttribute).version) : 0)
const versionsOf = (p: Piece) => versionOf(p.pos) + versionOf(p.nor) + versionOf(p.uv) + versionOf(p.col) + versionOf(p.index)
/** whether a shape's points can be read and are few enough */
function shapeFits(g: Geometry) {
  const a = g.attributes, n = a.position?.count ?? 0, corners = (g.index ?? a.position)?.count ?? 0
  if (!n || n > MOST || corners > 4 * MOST || !a.normal || g.morphAttributes.position || (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) return false
  for (const x of [a.position, a.normal, a.uv, a.color, g.index]) if (x && ((x as unknown as THREE.GLBufferAttribute).isGLBufferAttribute || !((x as THREE.InterleavedBufferAttribute).data?.array ?? (x as THREE.BufferAttribute).array)?.length)) return false
  return a.position.itemSize === 3 && a.normal.itemSize === 3 && a.normal.count >= n && (!a.uv || a.uv.count >= n) && (!a.color || (a.color.itemSize === 3 && a.color.count >= n))
}
const noted = (p: Piece, g: Geometry) => {
  const a = g.attributes
  p.geometry = g; p.index = g.index; p.pos = a.position; p.nor = a.normal; p.uv = a.uv; p.col = a.color
  p.version = versionsOf(p); p.from = g.drawRange.start; p.many = g.drawRange.count
  p.fit = shapeFits(g)
}
const shapeStands = (p: Piece, g: Geometry) => {
  if (p.geometry !== g || g.index !== p.index || g.drawRange.start !== p.from || g.drawRange.count !== p.many) return false
  const a = g.attributes
  return a.position === p.pos && a.normal === p.nor && a.uv === p.uv && a.color === p.col && versionsOf(p) === p.version
}
const NO_DRAW = THREE.Object3D.prototype.onBeforeRender, NO_AFTER = THREE.Object3D.prototype.onAfterRender, NO_MAT = THREE.Material.prototype.onBeforeRender
/** something that's never to go with others, whatever its shape and look */
const byItself = (o: THREE.Object3D) => {
  const m = o as THREE.SkinnedMesh
  return m.isMesh !== true || m.isSkinnedMesh === true || (o as THREE.InstancedMesh).isInstancedMesh === true || (o as THREE.BatchedMesh).isBatchedMesh === true || Array.isArray(m.material)
    || o.userData.worldBatch === true || CELLS.has(o) || o.onBeforeRender !== NO_DRAW || o.onAfterRender !== NO_AFTER
}
/** the draw order three gives what's under a group: the nearest one's above it */
const orderAbove = (o: THREE.Object3D) => { let q = o.parent; while (q !== null && (q as THREE.Group).isGroup !== true) q = q.parent; return q === null ? 0 : q.renderOrder }
const inScene = (o: THREE.Object3D | null, scene: THREE.Object3D) => { let q = o; while (q !== null && q !== scene) q = q.parent; return q === scene }

const lookOf = (mat: Any): Look => ({ mat, ink: mat.isShaderMaterial === true, kind: null, judged: -Infinity, at: -1, stamp: 0, turned: false,
  side: 0, offset: false, factor: 0, units: 0, cut: 0,
  flat: null, fog: null, toned: null, steps: null, env: null, envK: null, rough: null, metal: null, coloured: false,
  map: WHITE_MAP, laid: new Float64Array(7), nums: new Float64Array(15), places: [null, null, null, null] })
/** a look's kind worked out, and what it goes by kept */
function judge(l: Look, now: number) {
  const m = l.mat
  l.judged = now
  l.kind = m.onBeforeRender === NO_MAT ? kindOf(m) : null
  if (l.kind !== null && !READY.has(programOf(l.kind))) l.kind = null
  l.side = m.side; l.offset = m.polygonOffset; l.factor = m.polygonOffsetFactor; l.units = m.polygonOffsetUnits
  l.cut = m.alphaTest; l.flat = m.flatShading; l.fog = m.fog; l.toned = m.toneMapped; l.steps = m.gradientMap; l.env = m.envMap; l.envK = m.envMapIntensity; l.rough = m.roughnessMap; l.metal = m.metalnessMap
  l.coloured = m.vertexColors === true
  l.places.fill(null)
}
/** whether a material is still of the kind it was found to be (asked of each once a frame: no list made, no words put together) */
const kindStands = (l: Look) => {
  const m = l.mat
  if (l.ink) return inkFits(m)
  return fits(m, true) && byDepth(m) && m.side === l.side && m.polygonOffset === l.offset
    && (!l.offset || (m.polygonOffsetFactor === l.factor && m.polygonOffsetUnits === l.units)) && m.alphaTest === l.cut && m.flatShading === l.flat && m.fog === l.fog && m.toneMapped === l.toned
    && m.gradientMap === l.steps && m.envMap === l.env && m.envMapIntensity === l.envK && m.roughnessMap === l.rough && m.metalnessMap === l.metal && m.vertexColors === l.coloured
}
const num = (l: Look, i: number, v: number) => { if (l.nums[i] !== v) { l.nums[i] = v; l.turned = true } }
/** a look's numbers as its material has them now; `stamp` raised if any's changed */
function numbers(l: Look) {
  const m = l.mat
  l.turned = false
  if (l.ink) {
    const c = m.uniforms.uColor.value as THREE.Color
    num(l, 0, c.r); num(l, 1, c.g); num(l, 2, c.b); num(l, 3, m.uniforms.uWidth.value)
  } else {
    const c = m.color as THREE.Color, t = (m.map ?? WHITE_MAP) as THREE.Texture
    l.map = t
    num(l, 0, c.r); num(l, 1, c.g); num(l, 2, c.b)
    if (m.emissive) { const k = m.emissiveIntensity as number, e = m.emissive as THREE.Color; num(l, 3, e.r * k); num(l, 4, e.g * k); num(l, 5, e.b * k); num(l, 6, m.emissiveMap === t ? 1 : 0) }
    if (m.isMeshStandardMaterial) { num(l, 7, m.roughness); num(l, 8, m.metalness) }
    // (how the picture's laid worked out again only as it's put otherwise, as three does before each draw)
    if (t.matrixAutoUpdate) {
      const a = l.laid
      if (a[0] !== t.offset.x || a[1] !== t.offset.y || a[2] !== t.repeat.x || a[3] !== t.repeat.y || a[4] !== t.rotation || a[5] !== t.center.x || a[6] !== t.center.y) {
        a[0] = t.offset.x; a[1] = t.offset.y; a[2] = t.repeat.x; a[3] = t.repeat.y; a[4] = t.rotation; a[5] = t.center.x; a[6] = t.center.y
        t.updateMatrix()
      }
    }
    const e = t.matrix.elements
    num(l, 9, e[0]); num(l, 10, e[1]); num(l, 11, e[3]); num(l, 12, e[4]); num(l, 13, e[6]); num(l, 14, e[7])
  }
  if (l.turned) l.stamp++
}

type Multi = { multiDrawElementsWEBGL(mode: number, counts: Int32Array, countsOffset: number, type: number, offsets: Int32Array, offsetsOffset: number, n: number): void }
type GlProgram = { id: number; program: WebGLProgram; getAttributes(): Record<string, { location: number }> }
const KEY = Symbol.for('jgs-draw-together')
const NOWHERE = new Float64Array(0)
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1)

/** installed once, as the renderer's made */
export function drawTogether(r: THREE.WebGLRenderer) {
  const own = r as unknown as Record<symbol, boolean>
  if (OFF || own[KEY]) return
  own[KEY] = true
  const gl = r.getContext() as WebGL2RenderingContext
  const multi = gl.getExtension('WEBGL_multi_draw') as Multi | null
  const draw = r.renderBufferDirect.bind(r), render = r.render.bind(r), drawArrays = gl.drawArrays.bind(gl)

  /** the camera the picture's being drawn with (null: not in it), its first draw still to come, and whether its solid things are all drawn */
  let eye: THREE.Camera | null = null, fresh = false, closed = true
  let main: THREE.Object3D | null = null, unhook = () => {}
  /** this frame's number (a browser's clock may stand still from one to the next), its time, and when to start (the room's merge made), take in the next, let go of what's gone */
  let turn = 0, now = 0, startAt = Infinity, takeAt = 0, tidyAt = 0
  /** the view the rows' matrices are for, and its number */
  const view = new Float64Array(16)
  let viewed = 0
  let pieces = new WeakMap<THREE.Object3D, Piece>()
  const looks = new WeakMap<THREE.Material, Look>()
  const groups = new Map<string, (Group | null)[]>()
  /** those taken in; those to be, as this frame met them */
  const taken: Piece[] = [], due: { p: Piece; o: THREE.Mesh; l: Look }[] = []
  /** the calls with anything noted for them; the one being drawn */
  const used: Batch[] = []
  let going: Batch | null = null
  /** the kinds found not to draw so on this machine */
  const bad = new Set<string>()

  // ── the long lists of points and corners, and the table ──
  let vbo: WebGLBuffer | null = null, ibo: WebGLBuffer | null = null
  const vaos = new Map<number, WebGLVertexArrayObject>()
  let points = space(POINTS), corners = space(CORNERS)
  const rows = new Float32Array(ROWS * ROW), freeRows: number[] = []
  /** the rows changed since the table was last sent: from, to */
  let low = ROWS, high = -1
  const scratch = new Float32Array(MOST * POINT)
  /** (as the page loads, behind the loading veil: at the end of the first picture after the kinds' programs were asked for) */
  function make() {
    const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
    vbo = gl.createBuffer(); ibo = gl.createBuffer()
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, POINTS * POINT * 4, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, CORNERS * 4, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null)
    gl.bindVertexArray(was)
    const t = gl.createTexture()
    r.state.bindTexture(gl.TEXTURE_2D, t as never)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, TEXELS, ROWS)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    table.sourceTexture = t
    for (let i = ROWS - 1; i >= 0; i--) freeRows.push(i)
  }
  function sendRows() {
    if (high < low) return
    const s = r.state as unknown as { bindTexture(type: number, t: WebGLTexture | null): void; pixelStorei(name: number, v: number | boolean): void }
    s.bindTexture(gl.TEXTURE_2D, table.sourceTexture)
    s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, low, TEXELS, high - low + 1, gl.RGBA, gl.FLOAT, rows, low * ROW)
    low = ROWS; high = -1
  }
  const touched = (row: number) => { if (row < low) low = row; if (row > high) high = row }

  // ── one call's points hooked up to its program, and drawn ──
  const PARTS = [['position', 3, 0], ['normal', 3, 12], ['uv', 2, 24], ['color', 3, 32], ['jgsPiece', 1, 44]] as const
  function pointsFor(b: Batch): WebGLVertexArrayObject | null {
    const p = (r.properties.get(b.mat) as { currentProgram?: GlProgram }).currentProgram
    if (!p) return null
    const had = vaos.get(p.id)
    if (had) return had
    // (a program this machine couldn't make draws nothing: its kind drawn piece by piece from then on)
    if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) return null
    const v = gl.createVertexArray(), at = p.getAttributes()
    if (!v) return null
    gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    for (const [name, n, from] of PARTS) {
      const l = at[name]?.location ?? -1
      if (l < 0) continue
      gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, POINT * 4, from)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    vaos.set(p.id, v)
    return v
  }
  // (three's own draw of the stand-in shape below, its program, uniforms and pictures all set: the pieces' runs of the long lists drawn in its
  // place; any other draw as it was)
  gl.drawArrays = (mode: number, first: number, count: number) => {
    const b = going
    if (b === null) return drawArrays(mode, first, count)
    const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
    const v = pointsFor(b)
    if (v !== null) {
      going = null
      gl.bindVertexArray(v)
      if (multi) multi.multiDrawElementsWEBGL(mode, b.counts, 0, gl.UNSIGNED_INT, b.offsets, 0, b.n)
      else for (let i = 0; i < b.n; i++) gl.drawElements(mode, b.counts[i], gl.UNSIGNED_INT, b.offsets[i])
    }
    gl.bindVertexArray(was)
  }
  /** what three's given to draw for a call: a shape with the attributes the program reads, none of them ever sent */
  const stand = new THREE.BufferGeometry()
  for (const [k, n] of PARTS) stand.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n))
  ;(stand.attributes.position as { count: number }).count = 0x7fffffff

  /** all that's noted drawn, call by call */
  function flush(camera: THREE.Camera, scene: Args[1]) {
    if (used.length === 0) return
    // (item 1913: what these take told as theirs, not as that of whatever's to be drawn next)
    const was = partIs(PART.things)
    sendRows()
    try {
      for (const b of used) {
        partIs(isInk(b.mat) ? PART.thingInk : PART.things)
        for (let i = 0; i < POOL; i++) { const q = b.places[i]; b.pics[i] = q !== null && q.turn === turn ? q.pic : WHITE_MAP }
        stand.drawRange.count = b.corners
        going = b
        draw(camera, scene, stand, b.mat, b.mesh, null as never)
        // (not drawn after all: its pieces each by itself, now and from the next frame on)
        if (going !== null) {
          going = null
          bad.add(b.group.kind)
          console.error('[drawTogether] not drawn together after all:', b.group.kind)
          for (const p of taken) if (p.drawn === now && !p.gone && p.place?.batch === b) draw(camera, scene, p.geometry!, p.look!.mat, p.o!, null as never)
          continue
        }
        TOGETHER.pieces += b.n
        TOGETHER.calls++
      }
    } finally { going = null; for (const b of used) b.n = b.corners = 0; used.length = 0; partIs(was) }
  }
  TOGETHER.flush = flush
  /** the picture's solid things all drawn: what's noted goes out, nothing more's noted in it */
  const close = (camera: THREE.Camera, scene: Args[1]) => { closed = true; flush(camera, scene) }

  // ── pictures' places ──
  /** the first place with no picture in it, or none lately (`stale`) */
  const freePlace = (g: Group, stale: boolean): [Batch, number] | null => {
    for (const b of g.batches) { const i = b.places.findIndex((q) => (stale ? q !== null && now - q.seen > STALE_MS : q === null)); if (i >= 0) return [b, i] }
    return null
  }
  const newBatch = (g: Group, l: Look, v: number): [Batch, number] => {
    const pics = Array.from({ length: POOL }, () => WHITE_MAP), mat = materialOf(l.mat, pics), mesh = new THREE.Mesh(stand, mat)
    mesh.receiveShadow = (v & 1) !== 0
    if (v & 2) mesh.matrixWorld.copy(MIRROR)
    const b: Batch = { group: g, mat, mesh, pics, places: Array.from({ length: POOL }, () => null), counts: new Int32Array(32), offsets: new Int32Array(32), n: 0, corners: 0 }
    g.batches.push(b)
    return [b, 0]
  }
  /** the place of a look's picture among its kind's (`v`: which of the four groups) */
  function placeFor(l: Look, v: number): Place {
    const had = l.places[v]
    if (had !== null && had.live && had.pic === l.map) return had
    let set = groups.get(l.kind!)
    if (!set) groups.set(l.kind!, (set = [null, null, null, null]))
    const g = (set[v] ??= { kind: l.kind!, by: new Map(), batches: [], looked: now })
    let q = g.by.get(l.map)
    if (q === undefined) {
      const [b, i] = freePlace(g, false) ?? freePlace(g, true) ?? newBatch(g, l, v), old = b.places[i]
      if (old) { old.live = false; g.by.delete(old.pic) }
      b.places[i] = q = { batch: b, i, pic: l.map, turn, seen: now, live: true }
      g.by.set(l.map, q)
    }
    return (l.places[v] = q)
  }
  /** a group drawn in more calls than its pictures in view need (those out of view between them): dealt out afresh as they next come */
  function tighten() {
    for (const set of groups.values()) for (const g of set) {
      if (g === null || g.batches.length < 2 || now - g.looked < 3000) continue
      g.looked = now
      let shown = 0, calls = 0
      for (const b of g.batches) { let n = 0; for (const q of b.places) if (q !== null && q.turn === turn) n++; shown += n; if (n) calls++ }
      if (calls <= Math.ceil(shown / POOL)) continue
      for (const b of g.batches) b.places.forEach((q, i) => { if (q) q.live = false; b.places[i] = null })
      g.by.clear()
    }
  }

  // ── a piece's row ──
  function writePlace(p: Piece, o: THREE.Object3D) {
    const e = o.matrixWorld.elements, w = p.world
    let moved = false
    for (let i = 0; i < 16; i++) if (w[i] !== e[i]) { w[i] = e[i]; moved = true }
    if (moved) { p.mirrored = o.matrixWorld.determinantAffine() < 0; p.gone = scaledAway(o) }
    p.view = viewed
    const d = rows, k = p.row * ROW, m = o.modelViewMatrix.elements, n = o.normalMatrix.elements
    for (let i = 0; i < 3; i++) {
      d[k + 4 * i] = m[i]; d[k + 4 * i + 1] = m[4 + i]; d[k + 4 * i + 2] = m[8 + i]; d[k + 4 * i + 3] = m[12 + i]
      d[k + 12 + 4 * i] = e[i]; d[k + 12 + 4 * i + 1] = e[4 + i]; d[k + 12 + 4 * i + 2] = e[8 + i]; d[k + 12 + 4 * i + 3] = e[12 + i]
      d[k + 24 + 4 * i] = n[i]; d[k + 24 + 4 * i + 1] = n[3 + i]; d[k + 24 + 4 * i + 2] = n[6 + i]
    }
    touched(p.row)
  }
  function writeLook(p: Piece, l: Look, q: Place) {
    p.look = l; p.stamp = l.stamp; p.place = q
    const d = rows, k = p.row * ROW, n = l.nums
    if (l.ink) { d[k + 36] = n[0]; d[k + 37] = n[1]; d[k + 38] = n[2]; d[k + 39] = n[3] } else {
      d[k + 27] = q.i + 8 * n[6]; d[k + 31] = n[7]; d[k + 35] = n[8]
      d[k + 36] = n[0]; d[k + 37] = n[1]; d[k + 38] = n[2]; d[k + 39] = n[9]
      d[k + 40] = n[3]; d[k + 41] = n[4]; d[k + 42] = n[5]; d[k + 43] = n[10]
      d[k + 44] = n[11]; d[k + 45] = n[12]; d[k + 46] = n[13]; d[k + 47] = n[14]
    }
    touched(p.row)
  }
  const worldStands = (p: Piece, o: THREE.Object3D) => { const e = o.matrixWorld.elements, w = p.world; for (let i = 0; i < 16; i++) if (w[i] !== e[i]) return false; return true }

  /** a material's look, gone over once a frame; null if it's not of a kind drawn together */
  function seenLook(mat: THREE.Material): Look | null {
    let l = looks.get(mat)
    if (l === undefined) looks.set(mat, (l = lookOf(mat as Any)))
    if (l.at === turn) return l.kind === null ? null : l
    l.at = turn
    if (l.kind !== null && !kindStands(l)) { l.kind = null; l.judged = -Infinity }
    if (l.kind === null) { if (now - l.judged < 1000) return null; judge(l, now) }
    if (l.kind === null || (bad.size !== 0 && bad.has(l.kind))) { l.kind = null; return null }
    numbers(l)
    return l
  }

  // ── taking a piece in, and letting it go ──
  const letGo = (p: Piece) => {
    if (p.row < 0) return
    points.give(p.at, p.points); corners.give(p.first, p.corners); freeRows.push(p.row)
    TOGETHER.taken--; TOGETHER.points -= p.points
    p.row = -1; p.look = null; p.place = null; p.o = null; p.view = -1
    const i = taken.indexOf(p)
    if (i >= 0) { taken[i] = taken[taken.length - 1]; taken.pop() }
  }
  const tryRoom = (n: number, c: number): [number, number] | null => {
    if (!freeRows.length) return null
    const at = points.take(n), first = corners.take(c)
    if (at >= 0 && first >= 0) return [at, first]
    if (at >= 0) points.give(at, n)
    if (first >= 0) corners.give(first, c)
    return null
  }
  /** room for so many, those longest not drawn let go of till there is */
  const roomFor = (n: number, c: number) => {
    let room = tryRoom(n, c)
    if (room !== null) return room
    for (const p of taken.filter((x) => now - x.drawn > 10000).sort((a, b) => a.drawn - b.drawn)) { letGo(p); if ((room = tryRoom(n, c)) !== null) return room }
    return null
  }
  const plain = (a: Attribute): Float32Array | null => (a && !(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && (a as THREE.BufferAttribute).array instanceof Float32Array ? ((a as THREE.BufferAttribute).array as Float32Array) : null)
  /** an attribute's numbers put in with the points', `n` of each from the `from`th point on; none there: `none` */
  const fill = (a: Attribute, from: number, count: number, size: number, off: number, none: number) => {
    const s = scratch, x = plain(a)
    if (x !== null) { for (let i = 0, j = from * size, k = off; i < count; i++, k += POINT) for (let c = 0; c < size; c++) s[k + c] = x[j++] } else if (a) for (let i = 0; i < count; i++) for (let c = 0; c < size; c++) s[i * POINT + off + c] = a.getComponent(from + i, c)
    else for (let i = 0; i < count; i++) for (let c = 0; c < size; c++) s[i * POINT + off + c] = none
  }
  function take(p: Piece, o: THREE.Mesh, l: Look) {
    const g = p.geometry!, idx = g.index, total = idx ? idx.count : g.attributes.position.count
    const from = Math.max(0, p.from), n = Math.min(total, p.from + p.many) - from
    // (its numbers may have been let go of since it was noted)
    if (!(n > 0) || !shapeFits(g) || byItself(o) || (l.coloured && !p.col)) { p.retry = now + 20000; return 0 }
    // (without corners of its own, only the points it draws)
    const start = idx ? 0 : from, count = idx ? g.attributes.position.count : n
    const at = roomFor(count, n)
    if (at === null) { p.retry = now + 20000; return 0 }
    p.row = freeRows.pop()!; p.at = at[0]; p.points = count; p.first = at[1]; p.corners = n; p.o = o; p.coloured = l.coloured
    fill(p.pos, start, count, 3, 0, 0); fill(p.nor, start, count, 3, 3, 0); fill(l.ink ? null : p.uv, start, count, 2, 6, 0); fill(l.coloured ? p.col : null, start, count, 3, 8, 1)
    for (let i = 0; i < count; i++) scratch[i * POINT + 11] = p.row
    const order = new Uint32Array(n)
    if (idx) for (let i = 0; i < n; i++) order[i] = p.at + idx.getX(from + i)
    else for (let i = 0; i < n; i++) order[i] = p.at + i
    // (by a place of their own to be bound to, not the points' or the corners', which are three's to say)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, vbo)
    gl.bufferSubData(gl.COPY_WRITE_BUFFER, p.at * POINT * 4, scratch, 0, count * POINT)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, ibo)
    gl.bufferSubData(gl.COPY_WRITE_BUFFER, p.first * 4, order)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
    p.view = -1; p.look = null; p.place = null; p.drawn = p.takenAt = now; p.world = new Float64Array(16).fill(NaN)
    taken.push(p)
    TOGETHER.taken++; TOGETHER.points += count
    return count
  }
  function takeDue() {
    if (due.length === 0) return
    takeAt = now + TAKE_MS
    let sum = 0
    for (const { p, o, l } of due) { sum += take(p, o, l); if (sum >= TAKE_POINTS) break }
    due.length = 0
  }
  /** what's gone from the scene let go of, and the pictures long not drawn with */
  function tidy() {
    tidyAt = now + TIDY_MS
    for (let i = taken.length - 1; i >= 0; i--) if (!inScene(taken[i].o, main!)) letGo(taken[i])
    for (const set of groups.values()) for (const g of set) if (g !== null) for (const b of g.batches) b.places.forEach((q, i) => {
      if (q === null || now - q.seen < KEEP_MS) return
      q.live = false; g.by.delete(q.pic); b.places[i] = null
      b.pics[i] = WHITE_MAP
    })
  }

  // ── each thing as it's about to be drawn ──
  function meet(o: THREE.Object3D, geometry: Geometry): Piece {
    const p: Piece = { never: byItself(o), geometry: null, index: null, pos: null, nor: null, uv: null, col: null, version: 0, from: 0, many: 0, fit: false,
      since: now, settle: SETTLE_MS, met: now, retry: 0, takenAt: -Infinity, o: null, row: -1, at: 0, points: 0, first: 0, corners: 0, coloured: false, world: NOWHERE, view: -1, mirrored: false, gone: false,
      look: null, stamp: 0, place: null, drawn: 0 }
    if (!p.never) noted(p, geometry)
    pieces.set(o, p)
    return p
  }
  /** a piece noted for its call instead of drawn; false if it's to be drawn by itself */
  function gather(p: Piece, geometry: Geometry, material: THREE.Material, o: THREE.Object3D): boolean {
    if (p.never || o.onBeforeRender !== NO_DRAW) return false
    if (!shapeStands(p, geometry)) {
      if (p.row >= 0) { p.settle = now - p.takenAt < CHANGES_MS ? Math.min(WAIT_MS, 2 * p.settle) : SETTLE_MS; letGo(p) }
      noted(p, geometry); p.since = p.met = now
      return false
    }
    if (p.row < 0) {
      if (now - p.met > GAP_MS) p.since = now
      p.met = now
      if (!p.fit || now - p.since < p.settle || now < startAt || now < takeAt || now < p.retry || due.length >= TAKE_N) return false
      const l = seenLook(material)
      if (l !== null) due.push({ p, o: o as THREE.Mesh, l })
      return false
    }
    const l = seenLook(material)
    if (l === null || l.coloured !== p.coloured) return false
    if (p.view !== viewed || !worldStands(p, o)) writePlace(p, o)
    p.drawn = now
    if (p.gone) return true
    const q = placeFor(l, (o.receiveShadow ? 1 : 0) + (p.mirrored ? 2 : 0))
    if (p.look !== l || p.stamp !== l.stamp || p.place !== q) writeLook(p, l, q)
    q.turn = turn; q.seen = now
    const b = q.batch
    if (b.n === 0) used.push(b)
    if (b.n === b.counts.length) { const c = new Int32Array(2 * b.n), f = new Int32Array(2 * b.n); c.set(b.counts); f.set(b.offsets); b.counts = c; b.offsets = f }
    b.counts[b.n] = p.corners; b.offsets[b.n] = p.first * 4
    b.n++; b.corners += p.corners
    return true
  }
  /** a picture's first draw: the view as this picture has it */
  function begin(camera: THREE.Camera) {
    fresh = false
    turn++
    now = performance.now()
    TOGETHER.pieces = TOGETHER.calls = 0
    const v = camera.matrixWorldInverse.elements
    let same = true
    for (let i = 0; i < 16; i++) if (view[i] !== v[i]) { view[i] = v[i]; same = false }
    if (!same) viewed++
  }

  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (closed || camera !== eye || scene === null) return draw(camera, scene, geometry, material, object, group)
    if (fresh) begin(camera)
    if (material.transparent) { close(camera, scene); return draw(camera, scene, geometry, material, object, group) }
    const p = pieces.get(object) ?? meet(object, geometry)
    // (what's drawn in an order of its own, before the rest or after: after it, the rest first)
    const order = orderAbove(object)
    if (order !== 0 || object.renderOrder !== 0) { if (order > 0 || (order === 0 && object.renderOrder > 0)) close(camera, scene) } else if (group === null && gather(p, geometry, material, object)) return
    if (startAt === Infinity && object.userData.worldBatch === true) startAt = now + START_MS
    draw(camera, scene, geometry, material, object, group)
  }
  r.render = (scene, camera) => {
    if (eye !== null || TOGETHER.off || r.getRenderTarget() !== null || !(scene as THREE.Scene).isScene) return render(scene, camera)
    // (before anyone else's own word at the end of a picture: behindRoom draws over its depths there)
    if (scene !== main) { unhook(); main = scene; pieces = new WeakMap(); for (const p of [...taken]) letGo(p); unhook = hookRender(scene, 'onAfterRender', (_, s, c) => { if (c !== eye) return; close(c, s as THREE.Scene); if (vbo === null && READY.size !== 0) make(); takeDue(); tighten(); if (now > tidyAt) tidy() }, true) }
    eye = camera; fresh = true; closed = false
    try { render(scene, camera) } finally { eye = null; closed = true; due.length = 0; for (const b of used) b.n = b.corners = 0; used.length = 0 }
  }
}
