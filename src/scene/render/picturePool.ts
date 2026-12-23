import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { WHITE_MAP, isDummyMap, isFlatNormal, normalizeMaterial } from './materialNormalize'

/**
 * (item 1833) Still pieces each with a picture of its own drawn together. The room's merge (WorldBatch) draws the pieces of one look in one
 * call, but a look is its picture too, so whatever has its own (a label, a sign, a screen, a board's grain) stayed a draw by itself: most of
 * the shut room's draws, each some 10 µs of the page's time and as much again of the browser's GPU process. Here a draw is given up to POOL
 * pictures, each point carries which of them is its own (`jgsPic`), and the program reads that one. They're the pieces' own pictures, bound as
 * they are: nothing copied, nothing made smaller, each read with its own filtering, so what's drawn is the same. What else goes by the piece
 * goes by the same number: the colour over the picture, the glow, a lit surface's finish, how the picture's laid. A picture painted again
 * (a screen, a price) shows as it ever did, being the same one.
 */

/** how many pictures one draw is given (a program may read 16 on every machine: these, the lamps' four shadow maps, the toon's steps, and a
 * physically lit one's room and table) */
export const POOL = 8

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = THREE.Material & Record<string, any>
type Program = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }

const PLAIN = THREE.Material.prototype.onBeforeCompile
const own = (t: THREE.Texture | null | undefined): t is THREE.Texture => !!t && !isDummyMap(t) && !isFlatNormal(t)
export const glows = (m: Any) => !!m.emissive && m.emissiveIntensity !== 0 && (m.emissive.r !== 0 || m.emissive.g !== 0 || m.emissive.b !== 0)
/** (materialNormalize's tiny one for all that have none of their own) */
const NO_CUT = 0.002

/** what of three's programs the pool changes; one of them not there as it's known (another three), nothing's pooled */
const VERTEX = ['#include <uv_pars_vertex>', '#include <uv_vertex>'] as const
const FRAGMENT = ['#include <map_pars_fragment>', '#include <map_fragment>'] as const
const KNOWN = (() => {
  const has = (s: string, parts: readonly string[]) => parts.every((p) => s.split(p).length === 2)
  const L = THREE.ShaderLib
  return [L.toon, L.physical, L.basic].every((x) => has(x.vertexShader, VERTEX) && has(x.fragmentShader, FRAGMENT))
    && [L.toon, L.physical].every((x) => has(x.fragmentShader, ['#include <emissivemap_fragment>']))
    && has(L.physical.fragmentShader, ['#include <roughnessmap_fragment>', '#include <metalnessmap_fragment>'])
})()
if (!KNOWN) console.error('[picturePool] three\'s programs aren\'t as they were known: nothing pooled')

/** whether a material can be drawn from a pool as it is now: opaque and whole (or `cut` out by its picture, where that's asked for), nothing
 * read but its picture (and its glow by the same one) */
export function fits(m: Any, cut = false) {
  if (m.transparent || m.opacity < 1 || (m.alphaTest > NO_CUT && !cut) || m.blending !== THREE.NormalBlending || !m.colorWrite || m.stencilWrite || m.wireframe) return false
  if (m.alphaMap || m.alphaHash || m.alphaToCoverage || m.aoMap || m.lightMap || m.bumpMap || m.displacementMap || m.specularMap || own(m.normalMap)) return false
  const t = m.map as THREE.Texture | null
  if (t && (t.channel !== 0 || (t as THREE.VideoTexture).isVideoTexture)) return false
  return !(glows(m) && glowsApart(m))
}
/** whether its glow would be by a picture other than its own */
export const glowsApart = (m: Any) => own(m.emissiveMap) && m.emissiveMap !== m.map

/**
 * What two materials must share to be drawn from one pool (everything but what goes by the piece), or null for one that can't be. Its first
 * part, before the '¦', is what decides the program. (`cut`: one cut out by its picture too, how much of it seen through in what they share;
 * `colours`: whether their points' colours are read, where one without any is given white ones to go with the rest)
 */
export function poolKind(mat: THREE.Material, cut = false, colours = mat.vertexColors): string | null {
  const m = mat as Any
  const kind = m.isMeshToonMaterial ? 'toon' : m.isMeshStandardMaterial ? 'standard' : m.isMeshBasicMaterial ? 'basic' : null
  if (!KNOWN || kind === null || m.onBeforeCompile !== PLAIN || m.userData.keepProgram || m.precision || m.dithering || m.premultipliedAlpha || m.clippingPlanes?.length) return null
  if (!fits(m, cut)) return null
  // (not given what it lacks yet (materialNormalize), it's as it was made: left be)
  if (kind === 'toon' && !m.gradientMap) return null
  if (kind === 'standard' && (own(m.roughnessMap) || own(m.metalnessMap) || m.transmission || m.clearcoat || m.sheen || m.iridescence || m.anisotropy)) return null
  if (kind === 'basic' && m.envMap) return null
  const program = [kind, m.flatShading ? 'flat' : '', colours ? 'colours' : '', m.toneMapped, m.fog, m.alphaTest > 0, m.envMap?.uuid ?? ''].join('|')
  return `${program}¦${[m.side, m.depthWrite, m.depthTest, m.depthFunc, m.polygonOffset ? `${m.polygonOffsetFactor},${m.polygonOffsetUnits}` : '',
    kind === 'toon' ? m.gradientMap.uuid : '', kind === 'standard' ? m.envMapIntensity : '', m.alphaTest > NO_CUT ? m.alphaTest : ''].join('|')}`
}
/** the part of a kind that decides the program */
export const programOf = (kind: string) => kind.slice(0, kind.indexOf('¦'))

/** one of a pool's places: a look, the pieces in it drawn with one picture */
export type Slot = {
  /** its material (the first piece's); `live`: every piece of the look has this very one, so the pool follows it as it changes (its colour, its
   * glow, its picture put in its place); else each piece is watched for its own changing (strayed) */
  mat: THREE.Material
  live: boolean
  /** its picture as it was merged */
  map: THREE.Texture
  /** its pieces the pool's drawing just now (the others taken out of the merge): none, and its picture isn't held on to */
  drawn: number
}
type Pool = { mat: Any; slots: Slot[]; pics: THREE.Texture[]; uv: THREE.Matrix3[]; tint: THREE.Color[]; glow: THREE.Vector4[]; finish: THREE.Vector2[]
  /** each place's picture as it was last laid, and how */
  laidBy: (THREE.Texture | null)[]; laid: Float64Array
  /** which frame it's in its turn (follow), and for how many more each place is brought up every one: its look seen changing */
  turn: number; busy: Uint8Array
  /** (item 1833: poolTurned) each place as that last told of it: its picture and which painting of it, its numbers (TOLD of them) */
  shown: (THREE.Texture | null)[]; painted: Float64Array; told: Float64Array }
// (kept through a hot update of this file, as the merge's own are)
const POOLS = keep(import.meta.hot, 'POOLS', new WeakMap<THREE.Object3D, Pool>())
const fill = <T>(make: () => T) => Array.from({ length: POOL }, make)
/** (item 1833) the pictures written onto on the graphics card itself (WebGLRenderer.copyTextureToTexture: the few rows of the till's clock, till/Ipad),
 * how many times each: their `version` goes by the whole ones sent, and says nothing of it */
const WRITTEN = keep(import.meta.hot, 'WRITTEN', new WeakMap<THREE.Texture, number>())
/** a picture's been written onto there (scene/render/keptRoom, which has the renderer) */
export function wroteOn(t: THREE.Texture) { WRITTEN.set(t, (WRITTEN.get(t) ?? 0) + 1) }
/** which painting of a picture the card has: another number each time any of it's other than it was */
export const paintingOf = (t: THREE.Texture) => t.version + (WRITTEN.get(t) ?? 0)
/** how many numbers a place is told of by: its colour, its glow, its finish; then how its picture's laid, the last LAID of them */
const TOLD = 15, LAID = 6
/** how many pools have been made: each begins its turns (follow) a frame after the one before it, so they aren't all due in one */
let made = 0
const emptyPool = (mat: Any, slots: Slot[]): Pool => ({ mat, slots, pics: fill(() => WHITE_MAP as THREE.Texture), uv: fill(() => new THREE.Matrix3()), tint: fill(() => new THREE.Color(1, 1, 1)),
  glow: fill(() => new THREE.Vector4()), finish: fill(() => new THREE.Vector2(1, 0)), laidBy: fill(() => null), laid: new Float64Array(7 * POOL), turn: made++, busy: new Uint8Array(POOL),
  shown: fill(() => null), painted: new Float64Array(POOL), told: new Float64Array(TOLD * POOL) })

/** a place's picture laid as its own offset, repeat and turn have it (worked out again only as they change) */
function lay(p: Pool, i: number, t: THREE.Texture): boolean {
  if (!t.matrixAutoUpdate) { const was = p.laidBy[i] === null && p.uv[i].equals(t.matrix); p.uv[i].copy(t.matrix); p.laidBy[i] = null; return !was }
  const a = p.laid, o = 7 * i
  if (p.laidBy[i] === t && a[o] === t.offset.x && a[o + 1] === t.offset.y && a[o + 2] === t.repeat.x && a[o + 3] === t.repeat.y && a[o + 4] === t.rotation
    && a[o + 5] === t.center.x && a[o + 6] === t.center.y) return false
  p.laidBy[i] = t
  a[o] = t.offset.x; a[o + 1] = t.offset.y; a[o + 2] = t.repeat.x; a[o + 3] = t.repeat.y; a[o + 4] = t.rotation; a[o + 5] = t.center.x; a[o + 6] = t.center.y
  t.updateMatrix()
  p.uv[i].copy(t.matrix)
  return true
}
/** a place as its material has it now; whether that's other than it was */
function write(p: Pool, i: number): boolean {
  const m = p.slots[i].mat as Any, t = (m.map ?? WHITE_MAP) as THREE.Texture, c = p.tint[i]
  let now = p.pics[i] !== t
  if (!c.equals(m.color)) { c.copy(m.color); now = true }
  if (m.emissive) {
    const k = m.emissiveIntensity, e = m.emissive as THREE.Color, g = p.glow[i], w = m.emissiveMap === t ? 1 : 0
    if (g.x !== e.r * k || g.y !== e.g * k || g.z !== e.b * k || g.w !== w) { g.set(e.r * k, e.g * k, e.b * k, w); now = true }
  }
  if (m.isMeshStandardMaterial) { const f = p.finish[i]; if (f.x !== m.roughness || f.y !== m.metalness) { f.set(m.roughness, m.metalness); now = true } }
  p.pics[i] = t
  return lay(p, i, t) || now
}
/** a place of a look whose pieces have materials of their own: the picture they share, laid as it is now */
const hang = (p: Pool, i: number): boolean => lay(p, i, (p.pics[i] = p.slots[i].map))
/** how strongly a pool's metal reflects: it goes with the room's lamps (studio's setStudioLight), all of a pool's alike; as the first look it
 * draws has it just now */
const shine = (p: Pool): number => { let i = 0; while (i < p.slots.length - 1 && p.slots[i].drawn <= 0) i++; return (p.slots[i].mat as Any).envMapIntensity }
/** a place whose look isn't changing brought up only every so many frames (item 1833: some five hundred places every frame were 0.4 ms of it);
 * one seen to change, every frame for the next so many: a light coming on, a picture running along */
const EVERY = 3
const BUSY = 120
/** each place brought up to its material as it's drawn (a mesh's onBeforeRender); one with none of its pieces drawn just now holds no picture */
function follow(this: THREE.Object3D) {
  const p = POOLS.get(this)
  if (!p) return
  if (p.mat.isMeshStandardMaterial) p.mat.envMapIntensity = shine(p)
  const due = p.turn++ % EVERY === 0
  for (let i = 0; i < p.slots.length; i++) {
    const s = p.slots[i]
    if (s.drawn <= 0) p.pics[i] = WHITE_MAP
    else if (due || p.busy[i] > 0) p.busy[i] = (s.live ? write(p, i) : hang(p, i)) ? BUSY : Math.max(0, p.busy[i] - 1)
    // (its picture put in its place all the same: one let go of isn't drawn, and sent up, again)
    else p.pics[i] = s.live ? (((s.mat as Any).map ?? WHITE_MAP) as THREE.Texture) : s.map
  }
}

/** (item 1833) a colour, a glow, a finish as good as another to the eye: a step or two of the screen's 255 apart at the most (one easing toward its
 * end for ever is there) */
export const asGood = (a: number, b: number) => a === b || Math.abs(a - b) <= Math.max(3e-4, 0.018 * Math.max(Math.abs(a), Math.abs(b)))
/** (item 1833) for scene/render/keptRoom, which doesn't draw a pool it has kept: its pictures (null: not a pool); and its places brought up as
 * if it were drawn, those shown otherwise than as this last told of them given back (its colour, its glow, its picture another or painted again) */
export const poolPictures = (mesh: THREE.Object3D): readonly THREE.Texture[] | null => POOLS.get(mesh)?.pics ?? null
const NONE: Slot[] = [], PLACE = new Float64Array(TOLD)
export function poolTurned(mesh: THREE.Object3D): Slot[] {
  const p = POOLS.get(mesh)
  if (!p) return NONE
  follow.call(mesh)
  let out = NONE
  for (let i = 0; i < p.slots.length; i++) {
    if (p.slots[i].drawn <= 0) continue
    const t = p.pics[i], c = p.tint[i], g = p.glow[i], f = p.finish[i], u = p.uv[i].elements, was = p.told, at = TOLD * i, x = PLACE
    x[0] = c.r; x[1] = c.g; x[2] = c.b; x[3] = g.x; x[4] = g.y; x[5] = g.z; x[6] = g.w; x[7] = f.x; x[8] = f.y
    x[9] = u[0]; x[10] = u[1]; x[11] = u[3]; x[12] = u[4]; x[13] = u[6]; x[14] = u[7]
    const painting = paintingOf(t)
    let same = p.shown[i] === t && p.painted[i] === painting
    for (let j = 0; same && j < TOLD; j++) same = j < TOLD - LAID ? asGood(x[j], was[at + j]) : x[j] === was[at + j]
    if (same) continue
    was.set(x, at); p.shown[i] = t; p.painted[i] = painting
    if (out === NONE) out = []
    out.push(p.slots[i])
  }
  return out
}

/** one of eight read, the seven others not: each by its own branch, told how fast the picture runs over the screen beforehand (read in a branch
 * without being told, the card reads all eight and picks after) */
const pick = (from: number, to: number, pad: string): string => {
  if (to - from === 1) return `${pad}c = textureGrad( jgsPics[ ${from} ], uv, dx, dy );\n`
  const mid = (from + to) / 2
  return `${pad}if ( i < ${mid} ) {\n${pick(from, mid, pad + '\t')}${pad}} else {\n${pick(mid, to, pad + '\t')}${pad}}\n`
}
/** what goes from a piece's points to its dots: which picture, the colour over it, and by its kind the glow and the finish */
export const pooledVaryings = (lit: boolean, finish: boolean) => ['varying float vJgsPic;', 'varying vec3 vJgsTint;', ...(lit ? ['varying vec4 vJgsGlow;'] : []), ...(finish ? ['varying vec2 vJgsFinish;'] : [])].join('\n')
/** three's own program for a kind's dots, its picture read from the pool */
export function pooledFragment(source: string, lit: boolean, finish: boolean) {
  let s = source
    .replace(FRAGMENT[0], `uniform sampler2D jgsPics[ ${POOL} ];
${pooledVaryings(lit, finish)}
vec4 jgsPicture( const in vec2 uv ) {
	vec2 dx = dFdx( uv ), dy = dFdy( uv );
	int i = int( vJgsPic + 0.5 );
	vec4 c = vec4( 1.0 );
${pick(0, POOL, '\t')}	return c;
}`)
    .replace(FRAGMENT[1], `vec4 jgsPictured = jgsPicture( vMapUv );
	diffuseColor *= vec4( vJgsTint, 1.0 ) * jgsPictured;`)
  if (lit) s = s.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vJgsGlow.w > 0.5 ? vJgsGlow.rgb * jgsPictured.rgb : vJgsGlow.rgb;')
  if (finish) s = s.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vJgsFinish.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vJgsFinish.y;')
  return s
}
/** a pool's program: three's own for the kind, its picture read from the pool */
function program(p: Pool, lit: boolean, finish: boolean) {
  return (s: Program) => {
    Object.assign(s.uniforms, { jgsPics: { value: p.pics }, jgsUv: { value: p.uv }, jgsTint: { value: p.tint } }, lit ? { jgsGlow: { value: p.glow } } : {}, finish ? { jgsFinish: { value: p.finish } } : {})
    s.vertexShader = s.vertexShader
      .replace(VERTEX[0], `${VERTEX[0]}
attribute float jgsPic;
uniform mat3 jgsUv[ ${POOL} ];
uniform vec3 jgsTint[ ${POOL} ];
${lit ? `uniform vec4 jgsGlow[ ${POOL} ];` : ''}
${finish ? `uniform vec2 jgsFinish[ ${POOL} ];` : ''}
${pooledVaryings(lit, finish)}`)
      .replace(VERTEX[1], `int jgsAt = int( jgsPic + 0.5 );
	vJgsPic = jgsPic;
	vMapUv = ( jgsUv[ jgsAt ] * vec3( uv, 1.0 ) ).xy;
	vJgsTint = jgsTint[ jgsAt ];
	${lit ? 'vJgsGlow = jgsGlow[ jgsAt ];' : ''}
	${finish ? 'vJgsFinish = jgsFinish[ jgsAt ];' : ''}`)
    s.fragmentShader = pooledFragment(s.fragmentShader, lit, finish)
  }
}
/** a new material of the kind of `like`, drawn the way it is, white, its picture's place held by the white one; and whether it's lit, and has a
 * lit surface's finish */
export function kindLike(like: THREE.Material): { o: Any; lit: boolean; finish: boolean } {
  const m = like as Any
  const lit = !m.isMeshBasicMaterial, finish = !!m.isMeshStandardMaterial
  const o = (m.isMeshToonMaterial ? new THREE.MeshToonMaterial({ gradientMap: m.gradientMap }) : finish ? new THREE.MeshStandardMaterial({ envMap: m.envMap, envMapIntensity: m.envMapIntensity }) : new THREE.MeshBasicMaterial()) as unknown as Any
  for (const k of ['side', 'depthWrite', 'depthTest', 'depthFunc', 'toneMapped', 'fog', 'flatShading', 'vertexColors', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'alphaTest']) if (m[k] !== undefined) (o as Record<string, unknown>)[k] = m[k]
  o.map = WHITE_MAP
  return { o, lit, finish }
}
/** a pool's material: of the kind of `like`, white, its picture's place held by the white one (what a shadow's drawn through) */
function material(like: THREE.Material, slots: Slot[]): Pool {
  const { o, lit, finish } = kindLike(like)
  o.name = 'PicturePool'
  const p = emptyPool(o, slots)
  // (only how a dot's coloured is its own, its points where its shape has them: scene/render/behindRoom may ask whether it's behind the rest)
  o.userData.fixedPoints = true
  o.onBeforeCompile = program(p, lit, finish) as unknown as THREE.Material['onBeforeCompile']
  const key = `jgs-pool-${finish ? 'standard' : lit ? 'toon' : 'basic'}`
  o.customProgramCacheKey = () => key
  return p
}

/** a pool's shape alone, cut out by its pictures where the pool itself is, and nothing else worked out: for the depths of the room
 * (scene/render/behindRoom). A material for each pool, made as it's first asked for; its program one of the plain pools', made as the page loads */
const BARES = new WeakMap<Pool, THREE.Material>()
const bareMaterial = (p: Pool): THREE.Material => {
  const o = new THREE.MeshBasicMaterial({ name: 'PicturePoolBare', map: WHITE_MAP, alphaTest: NO_CUT, colorWrite: false })
  o.onBeforeCompile = program(p, false, false) as unknown as THREE.Material['onBeforeCompile']
  o.customProgramCacheKey = () => 'jgs-pool-basic'
  return o
}
export function bareOf(mesh: THREE.Object3D): THREE.Material | null {
  const p = POOLS.get(mesh)
  if (!p) return null
  let b = BARES.get(p)
  if (!b) BARES.set(p, (b = bareMaterial(p)))
  return b
}
/** a mesh in one, for its program to be made with the rest */
export const bareTemplate = () => new THREE.Mesh(shapeOf(false), bareMaterial(emptyPool(null as never, [])))
/** a shape with all a pool's has, of one point */
function shapeOf(colours: boolean) {
  const g = new THREE.BufferGeometry()
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['jgsPic', 1], ...(colours ? [['color', 3]] : [])] as [string, number][]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n))
  return g
}

/** what decides a program of the pools' made as the page loaded (poolTemplates); one that wasn't is never made later, the shop open */
const READY = keep(import.meta.hot, 'READY', new Set<string>())
/** whether a kind (poolKind's) may be pooled: its program made already */
export const poolReady = (kind: string) => READY.has(programOf(kind))
/** none of them made any more: the 3D view's gone, and its programs with it */
export const forgetPools = () => READY.clear()
/** a mesh for each program the pools of what's in the scene will need, to compile with the rest as the page loads (Prewarm's templates); its
 * materials given what they lack first, as they are when they're compiled */
export function poolTemplates(scene: THREE.Object3D): THREE.Mesh[] {
  const made: THREE.Mesh[] = []
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material
    if (!(o as THREE.Mesh).isMesh || !m || Array.isArray(m)) return
    normalizeMaterial(m)
    const kind = poolKind(m)
    if (kind === null || READY.has(programOf(kind))) return
    READY.add(programOf(kind))
    made.push(new THREE.Mesh(shapeOf((m as Any).vertexColors), material(m, []).mat))
  })
  return made
}

/** `list` dealt out into draws of at most POOL, each of ones near each other (cut across where they reach furthest, and so on), so a close view
 * leaves out the draws whose pieces are all elsewhere */
export function deal<T extends { at: THREE.Vector3 }>(list: T[]): T[][] {
  if (list.length <= POOL) return list.length ? [list] : []
  const box = new THREE.Box3().setFromPoints(list.map((x) => x.at)), size = box.getSize(new THREE.Vector3())
  const axis = size.x >= size.y && size.x >= size.z ? 'x' : size.z >= size.y ? 'z' : 'y'
  const sorted = [...list].sort((a, b) => a.at[axis] - b.at[axis])
  const cut = Math.ceil(Math.ceil(list.length / POOL) / 2) * POOL
  return [...deal(sorted.slice(0, cut)), ...deal(sorted.slice(cut))]
}

/** a merged mesh made a pool's: `looks`, each one's materials (one for every piece of it) in the order of their numbers. Its places are given
 * back, for the merge to count what's drawn of each */
export function poolMesh(geo: THREE.BufferGeometry, looks: THREE.Material[][]): { mesh: THREE.Mesh; slots: Slot[] } {
  const slots = looks.map((mats): Slot => ({ mat: mats[0], live: mats.every((m) => m === mats[0]), map: (mats[0] as Any).map ?? WHITE_MAP, drawn: mats.length }))
  const p = material(looks[0][0], slots)
  slots.forEach((_, i) => write(p, i))
  const mesh = new THREE.Mesh(geo, p.mat)
  mesh.onBeforeRender = follow
  POOLS.set(mesh, p)
  return { mesh, slots }
}
/** a pool's mesh done with (the room's merge undone) */
export function dropPool(mesh: THREE.Object3D) {
  const p = POOLS.get(mesh)
  if (!p) return
  p.mat.dispose()
  BARES.get(p)?.dispose()
  POOLS.delete(mesh)
}
/** whether a piece's material is no longer what the pool draws it as (its place's number `i`): made see-through, another finish; or, one of a
 * look with materials of their own, another colour, glow or picture than the look's */
export function strayed(mat: THREE.Material, mesh: THREE.Object3D, i: number): boolean {
  const p = POOLS.get(mesh)
  if (!p) return true
  const m = mat as Any, o = p.mat
  if (!fits(m) || m.side !== o.side || m.depthWrite !== o.depthWrite || m.depthTest !== o.depthTest || m.vertexColors !== o.vertexColors || m.toneMapped !== o.toneMapped || m.polygonOffset !== o.polygonOffset) return true
  if (m.isMeshToonMaterial && m.gradientMap !== o.gradientMap) return true
  if (m.isMeshStandardMaterial && (m.envMap !== o.envMap || m.envMapIntensity !== shine(p))) return true
  if (p.slots[i].live) return false
  const c = p.tint[i], g = p.glow[i], k = m.emissive ? m.emissiveIntensity : 0
  if ((m.map ?? WHITE_MAP) !== p.slots[i].map || !m.color.equals(c)) return true
  if (m.emissive && (m.emissive.r * k !== g.x || m.emissive.g * k !== g.y || m.emissive.b * k !== g.z)) return true
  return !!m.isMeshStandardMaterial && (m.roughness !== p.finish[i].x || m.metalness !== p.finish[i].y)
}
