// What's in the shop, a piece of it, or a figure, made over as plain 3D models any other 3D program reads (.glb): item 1799, the owner's
// 「幫我追加一項功能，在開發者模式下可以 export」「export 3D 模型」. Nothing in the scene is touched: every shape is copied out as it's drawn
// just now (posed, set out, bitten), its picture and colour with it, in metres.
//
// What's left out: what isn't the thing itself (its ink line, light laid on it, steam, a shadow on the floor, the editor's own handles), and
// the copies the game draws in its place (a StaticBatch's merged meshes, the room's (WorldBatch), a homeCopy: the originals, still under them,
// are what was made). What's drawn by a shader of its own can't be written as it is: a figure's many pictures (rigidSkin's `paint`) are each a
// surface of its own here, the face laid on the skin in its picture; a view through a window is its sky.
import * as THREE from 'three'
import { GUEST_ROWS } from '@/scene/people/faceSheet'
import { isInk } from './inkHull'
import { isDummyMap, isFlatNormal } from './materialNormalize'

/** what's wanted of a picture: its colours (opaque), its colours with what's clear in it, or its numbers (a normal map) */
export type PictureUse = 'colour' | 'cut' | 'data'
/** the pictures as a file can hold them (exportPictures.ts in the page; stood in for in the tests) */
export type Pictures = {
  /** the picture, as `use` wants it, its v from its first row up (as glTF has it); null: it couldn't be read */
  map: (t: THREE.Texture, use: PictureUse) => THREE.Texture | null
  /** a stretch of it (u0, v0, u1, v1) laid over one colour: a face on its skin */
  over: (t: THREE.Texture, at: [number, number, number, number], colour: THREE.Color) => THREE.Texture | null
  /** its clearness as greys, `k` times as light: the hair's strands, painted by its colour */
  greys: (t: THREE.Texture, k: number) => THREE.Texture | null
}
/** one thing in the file: its name there, what it is in the scene, and the ones in it that are things of their own (left to them) */
export type ExportPart = { name: string; roots: Iterable<THREE.Object3D>; apart?: (o: THREE.Object3D) => boolean }
export type ExportMade = { scene: THREE.Group; meshes: number; tris: number; lost: number }
type Uniforms = Record<string, { value: unknown }>
export type ExportWith = {
  pictures: Pictures
  /** the scene's frame to the file's (which way it's turned) */
  frame: THREE.Matrix4
  /** stood on the file's middle, its foot at 0 (a piece); or where it is (the whole shop) */
  stand: boolean
  /** a material's own uniforms as it's drawn (the renderer's), for one whose shader's been added to */
  uniforms?: (m: THREE.Material) => Uniforms | undefined
  /** called between things: the page let go on */
  breathe?: (done: number, of: number) => Promise<void> | void
}

const list = <T,>(x: T | T[]) => (Array.isArray(x) ? x : [x])
/** what a mesh is made of, whatever it's drawn with just now (faded out of the camera's way: OccluderFade; the editor's clay: ShadeView) */
const materialsOf = (m: THREE.Mesh): THREE.Material[] => list((m.userData.fadeOrig ?? m.userData.shadeWas ?? m.material) as THREE.Material | THREE.Material[])
const NOT_ITSELF = ['batchMade', 'worldBatch', 'editHandle', 'wireDepth', 'shadeOver', 'proxy', 'blob']

/** whether a surface is something of the thing's own: drawn, not light laid over it, nor its ink line, nor a shader's effect */
export function isSurface(m: THREE.Material) {
  if (!m.visible || !m.colorWrite || m.opacity <= 0.02 || isInk(m)) return false
  if (m.blending === THREE.AdditiveBlending || m.blending === THREE.MultiplyBlending || m.blending === THREE.SubtractiveBlending) return false
  // (a shader's: only what's drawn solid, as a window's view or a screen is)
  return !(m as THREE.ShaderMaterial).isShaderMaterial || (!m.transparent && m.depthWrite)
}

/** the meshes of `root` as they were made and as they're shown now (see the head of the file) */
export function shownMeshes(root: THREE.Object3D, apart?: (o: THREE.Object3D) => boolean): THREE.Mesh[] {
  const out: THREE.Mesh[] = []
  // (`merged`: in a batch's originals, all hidden by one group: a group hidden inside it is drawn all the same, a mesh hidden isn't)
  const walk = (o: THREE.Object3D, merged: boolean) => {
    const m = o as THREE.Mesh
    if (!o.visible && !o.userData.drawnElsewhere && !(merged && !m.isMesh)) return
    if (NOT_ITSELF.some((k) => o.userData[k]) || o.name === 'edit-gizmo' || o.name === 'home-copy' || o.name === 'blob-shadows') return
    if (o !== root && apart?.(o)) return
    if (m.isMesh && m.geometry?.attributes.position && !o.name.endsWith('_outline') && materialsOf(m).some(isSurface)) out.push(m)
    const made = o.children.find((c) => c.userData.batchMade)
    for (const c of o.children) {
      const batch = !!made && c.userData.drawnElsewhere
      // (a batch with parts that come and go shows them in its merged meshes alone)
      if (batch && hasParts(c)) for (const x of made!.children) out.push(x as THREE.Mesh)
      else walk(c, merged || batch)
    }
  }
  walk(root, false)
  return out
}
function hasParts(o: THREE.Object3D): boolean {
  return typeof o.userData.batchPart === 'string' || o.children.some(hasParts)
}

// ---- shapes
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), IM = new THREE.Matrix4(), BM = new THREE.Matrix4(), SM = new THREE.Matrix4()
const NM = new THREE.Matrix3(), COL = new THREE.Color(), TINT = new THREE.Color()
type Shape = { position: number[]; normal: number[]; uv: number[]; color: number[]; index: number[] }
type Draw = { uv: ((u: number, v: number) => [number, number]) | null; colour: ((c: THREE.Color) => void) | null }

/** the corners of the triangles drawn of a mesh (its index, as far as it's drawn), those with the material `k`, three by three */
function cornersOf(m: THREE.Mesh, k: number): number[] {
  const g = m.geometry, idx = g.index, all = idx ? idx.count : g.attributes.position.count
  const from = Math.max(0, g.drawRange.start), to = Math.min(all, g.drawRange.start + g.drawRange.count)
  const spans = Array.isArray(m.material) ? g.groups.filter((s) => s.materialIndex === k).map((s) => [s.start, s.start + s.count]) : [[0, all]]
  const out: number[] = []
  for (const [a, b] of spans) {
    const end = Math.min(b, to)
    for (let i = Math.max(a, from); i + 2 < end; i += 3) for (let j = 0; j < 3; j++) out.push(idx ? idx.getX(i + j) : i + j)
  }
  return out
}

/** the shape under those corners, as it stands in the file (`to`: the mesh's scene to the file): bent by its bones, set out as often as it's
 * set out (its colours there laid on its own), a mirrored one's faces wound back round; the triangles drawn in to nothing left out */
function shapeOf(m: THREE.Mesh, corners: number[], to: THREE.Matrix4, draw: Draw): Shape {
  const g = m.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = draw.uv ? g.attributes.uv : undefined
  const col = draw.colour ? g.attributes.color : undefined, sk = m as THREE.SkinnedMesh, im = m as THREE.InstancedMesh
  const out: Shape = { position: [], normal: [], uv: [], color: [], index: [] }
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bent = sk.isSkinnedMesh && !!si && !!sw
  if (bent) for (const b of sk.skeleton.bones) b.updateWorldMatrix(true, false)
  const many = im.isInstancedMesh ? im.count : 1
  for (let n = 0; n < many; n++) {
    IM.multiplyMatrices(to, m.matrixWorld)
    if (im.isInstancedMesh) { im.getMatrixAt(n, BM); IM.multiply(BM) }
    const flip = !bent && IM.determinant() < 0
    if (!bent) NM.getNormalMatrix(IM)
    const at = new Map<number, number>()
    const put = (i: number) => {
      const had = at.get(i)
      if (had !== undefined) return had
      const k = out.position.length / 3
      at.set(i, k)
      A.fromBufferAttribute(pos, i)
      if (nor) N.fromBufferAttribute(nor, i)
      if (bent) {
        SM.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
        for (let j = 0; j < 4; j++) {
          const w = sw.getComponent(i, j), bi = si.getComponent(i, j), bone = sk.skeleton.bones[bi]
          if (!w || !bone) continue
          BM.multiplyMatrices(bone.matrixWorld, sk.skeleton.boneInverses[bi])
          for (let e = 0; e < 16; e++) SM.elements[e] += BM.elements[e] * w
        }
        IM.multiplyMatrices(to, SM.multiply(sk.bindMatrix))
        NM.getNormalMatrix(IM)
      }
      A.applyMatrix4(IM)
      out.position.push(A.x, A.y, A.z)
      if (nor) { N.applyMatrix3(NM).normalize(); out.normal.push(N.x || 0, N.y || 0, N.z || 0) }
      if (uv) out.uv.push(...draw.uv!(uv.getX(i), uv.getY(i)))
      if (draw.colour) {
        if (col) COL.setRGB(col.getX(i), col.getY(i), col.getZ(i))
        else COL.setRGB(1, 1, 1)
        draw.colour(COL)
        if (im.isInstancedMesh && im.instanceColor) { im.getColorAt(n, TINT); COL.multiply(TINT) }
        out.color.push(COL.r, COL.g, COL.b)
      }
      return k
    }
    for (let i = 0; i < corners.length; i += 3) {
      const a = put(corners[i]), b = put(corners[flip ? i + 2 : i + 1]), c = put(corners[flip ? i + 1 : i + 2])
      A.fromArray(out.position, a * 3); B.fromArray(out.position, b * 3).sub(A); C.fromArray(out.position, c * 3).sub(A)
      if (B.cross(C).lengthSq() > 1e-18) out.index.push(a, b, c)
    }
  }
  return out
}

function geometryOf(s: Shape, flat: boolean): THREE.BufferGeometry | null {
  if (!s.index.length) return null
  let g = new THREE.BufferGeometry()
  // (only the points still used: a part drawn in to nothing left its own behind)
  const at = new Map<number, number>(), keep: number[] = []
  const index = s.index.map((i) => { let k = at.get(i); if (k === undefined) { k = keep.length; at.set(i, k); keep.push(i) } return k })
  const pick = (src: number[], n: number) => { const a = new Float32Array(keep.length * n); keep.forEach((i, k) => { for (let j = 0; j < n; j++) a[k * n + j] = src[i * n + j] }); return new THREE.BufferAttribute(a, n) }
  g.setAttribute('position', pick(s.position, 3))
  if (s.normal.length) g.setAttribute('normal', pick(s.normal, 3))
  if (s.uv.length) g.setAttribute('uv', pick(s.uv, 2))
  if (s.color.length) g.setAttribute('color', pick(s.color, 3))
  g.setIndex(index)
  if (flat) { g = g.toNonIndexed(); g.deleteAttribute('normal') }
  if (!g.attributes.normal) g.computeVertexNormals()
  // (a normal of no length (a point drawn in to nothing once): up, or the file isn't a sound one)
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) if (n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 < 0.5) n.setXYZ(i, 0, 1, 0)
  return g
}

// ---- surfaces
type Any = THREE.Material & { color?: THREE.Color; map?: THREE.Texture | null; normalMap?: THREE.Texture | null; normalScale?: THREE.Vector2; emissive?: THREE.Color
  emissiveIntensity?: number; emissiveMap?: THREE.Texture | null; roughness?: number; metalness?: number; roughnessMap?: THREE.Texture | null; metalnessMap?: THREE.Texture | null
  flatShading?: boolean }
const own = (t: THREE.Texture | null | undefined): THREE.Texture | null => (t && !isDummyMap(t) && !isFlatNormal(t) ? t : null)
/** its picture's own place on it (its offset, its repeat, its turn) laid into the points, so no program need know of it */
function placeOf(t: THREE.Texture | null): (u: number, v: number) => [number, number] {
  if (!t) return (u, v) => [u, v]
  if (t.matrixAutoUpdate) t.updateMatrix()
  const e = t.matrix.elements
  return (u, v) => [e[0] * u + e[3] * v + e[6], e[1] * u + e[4] * v + e[7]]
}

type Surface = { mat: THREE.Material; draw: Draw; flat: boolean; corners: number[] }
type Made = Map<string, THREE.Material>

/** what a mesh's surfaces are in the file: its corners by the material they're drawn with there */
function surfacesOf(m: THREE.Mesh, w: ExportWith, made: Made, lose: () => void): Surface[] {
  const out: Surface[] = []
  materialsOf(m).forEach((src, k) => {
    if (!isSurface(src)) return
    const corners = cornersOf(m, k)
    if (!corners.length) return
    if (m.geometry.attributes.paint) out.push(...figureSurfaces(m, src as Any, corners, w, made, lose))
    else out.push({ ...plain(m, src as Any, w, made, lose), corners })
  })
  return out
}

const maps = (w: ExportWith, lose: () => void) => (t: THREE.Texture | null, use: PictureUse) => {
  if (!t) return null
  const got = w.pictures.map(t, use)
  if (!got) lose()
  return got
}
/** `make` once for each `key`, shared by everything of it in the file */
function once(made: Made, key: string, make: () => THREE.Material) {
  let m = made.get(key)
  if (!m) made.set(key, (m = make()))
  return m
}

function plain(m: THREE.Mesh, src: Any, w: ExportWith, made: Made, lose: () => void): Omit<Surface, 'corners'> {
  const read = maps(w, lose)
  const shader = (src as unknown as THREE.ShaderMaterial).isShaderMaterial
  // (a window's view, a screen: the first of its pictures (the sky, what's on), lit by itself)
  const seen = shader ? (Object.values((src as unknown as THREE.ShaderMaterial).uniforms).find((u) => (u.value as THREE.Texture | null)?.isTexture)?.value as THREE.Texture | undefined) ?? null : own(src.map)
  const coloured = src.vertexColors || !!(m as THREE.InstancedMesh).instanceColor
  const mat = once(made, `${src.uuid}|${coloured}`, () => {
    const cut = src.alphaTest > 0.01, clear = src.transparent, map = read(seen, cut || clear ? 'cut' : 'colour')
    const common = { name: src.name, map, side: src.side === THREE.BackSide ? THREE.DoubleSide : src.side, vertexColors: coloured, transparent: clear, opacity: clear ? src.opacity : 1, alphaTest: cut ? src.alphaTest : 0 }
    if (shader || src.type === 'MeshBasicMaterial') return new THREE.MeshBasicMaterial({ ...common, color: src.color ?? (map ? '#ffffff' : '#20242c') })
    const out = new THREE.MeshStandardMaterial({ ...common, color: src.color ?? '#ffffff', roughness: src.roughness ?? 1, metalness: src.metalness ?? 0 })
    const bump = read(own(src.normalMap), 'data')
    if (bump) { out.normalMap = bump; if (src.normalScale) out.normalScale.copy(src.normalScale) }
    out.roughnessMap = read(own(src.roughnessMap), 'data')
    out.metalnessMap = src.metalnessMap === src.roughnessMap ? out.roughnessMap : read(own(src.metalnessMap), 'data')
    if (src.emissive && src.emissive.getHex() !== 0 && (src.emissiveIntensity ?? 1) > 0) {
      out.emissive.copy(src.emissive)
      out.emissiveIntensity = src.emissiveIntensity ?? 1
      out.emissiveMap = read(own(src.emissiveMap), 'colour')
    }
    return out
  })
  const place = seen ?? own(src.normalMap) ?? own(src.emissiveMap) ?? own(src.roughnessMap)
  // (its colours at its points kept only where they're drawn: a file's are always taken)
  return { mat, draw: { uv: place ? placeOf(place) : null, colour: coloured ? (c) => { if (!src.vertexColors) c.setRGB(1, 1, 1) } : null }, flat: !!src.flatShading }
}

/** (scene/people/rigidSkin's `paint`) a figure drawn in one mesh from many pictures: its corners told apart by which they're painted from, each
 * a surface of its own. x: 2, a face (its picture over the skin); z: a customer's pictures (FolkFigure's folkMaterial): 1 the clothes, 2 the
 * face's strip, 3 the knit, 4 a phone's screen, 5 its case, 6 and 7 print, 8 the hair, 9 a cap, 10 a pompadour (the hair's; the light on its
 * roll, worked out as it's drawn, isn't in any picture, and isn't in the file); 0 its colour alone */
function figureSurfaces(m: THREE.Mesh, src: Any, corners: number[], w: ExportWith, made: Made, lose: () => void): Surface[] {
  const g = m.geometry, paint = g.attributes.paint, uv = g.attributes.uv, col = g.attributes.color, read = maps(w, lose)
  const u = w.uniforms?.(src), folk = !!u?.faceMap
  const kinds = new Map<string, number[]>()
  for (let i = 0; i < corners.length; i += 3) {
    const v = corners[i], x = paint.getX(v), z = Math.round(paint.getZ(v))
    const kind = folk ? ['plain', 'cloth', 'face', 'knit', 'screen', 'case', 'print', 'cover', 'hair', 'cap', 'hair'][z] ?? 'plain' : x > 1.5 ? 'face' : 'cloth'
    const l = kinds.get(kind) ?? []
    l.push(corners[i], corners[i + 1], corners[i + 2])
    kinds.set(kind, l)
  }
  const tint = src.color ?? new THREE.Color(1, 1, 1)
  const pic = (n: string) => (u?.[n]?.value as THREE.Texture | null | undefined) ?? null
  const vec = (n: string) => (u?.[n]?.value as THREE.Vector2 | undefined) ?? new THREE.Vector2()
  const toon = (name: string, map: THREE.Texture | null, normalMap: THREE.Texture | null = null) => {
    const t = new THREE.MeshStandardMaterial({ name: `${src.name || 'Figure'} ${name}`.trim(), map, normalMap, vertexColors: true, roughness: 1, metalness: 0 })
    if (normalMap && src.normalScale) t.normalScale.copy(src.normalScale)
    return t
  }
  const flatUv = (a: number, b: number): [number, number] => [a, b]
  return [...kinds].map(([kind, tris]): Surface => {
    const key = `${src.uuid}|${kind}`
    const coloured = (c: THREE.Color) => { c.multiply(tint) }
    const drawn = (mat: THREE.Material, uvBy: Draw['uv'] = flatUv, colour: Draw['colour'] = coloured): Surface => ({ mat, corners: tris, flat: false, draw: { uv: uvBy, colour } })
    if (kind === 'face') {
      // (their face over their own skin, in a picture of its own: the stretch of the sheet it's on now)
      const t = folk ? pic('faceMap') : own(src.map)
      const off = folk ? vec('faceOffset') : null, place = placeOf(folk ? null : t)
      const at = (a: number, b: number): [number, number] => (off ? [a + off.x, b / GUEST_ROWS + off.y] : place(a, b))
      let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity
      const skin = new THREE.Color(0, 0, 0), c = new THREE.Color()
      for (const i of tris) {
        const [a, b] = at(uv.getX(i), uv.getY(i))
        u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b)
        skin.add(col ? c.setRGB(col.getX(i), col.getY(i), col.getZ(i)) : c.setRGB(1, 1, 1))
      }
      skin.multiplyScalar(1 / tris.length).multiply(tint)
      const du = Math.max(1e-6, u1 - u0), dv = Math.max(1e-6, v1 - v0)
      const map = t ? w.pictures.over(t, [u0, v0, u1, v1], skin) : null
      if (t && !map) lose()
      const mat = new THREE.MeshStandardMaterial({ name: `${src.name || 'Figure'} face`, map, color: map ? '#ffffff' : skin, roughness: 1, metalness: 0 })
      return drawn(mat, (a, b) => { const [p, q] = at(a, b); return [(p - u0) / du, (q - v0) / dv] }, null)
    }
    if (kind === 'cloth') return drawn(once(made, key, () => toon('', read(own(src.map), 'colour'), read(own(src.normalMap), 'data'))), placeOf(own(src.map)))
    if (kind === 'knit') { const r = vec('knitRepeat'); return drawn(once(made, key, () => toon('knit', read(pic('knitMap'), 'colour'))), (a, b) => [a * r.x, b * r.y]) }
    if (kind === 'screen') { const o = vec('screenOffset'); return drawn(once(made, key, () => new THREE.MeshBasicMaterial({ name: 'Phone screen', map: read(pic('screenMap'), 'colour'), vertexColors: true })), (a, b) => [a + o.x, b + o.y]) }
    if (kind === 'print' || kind === 'cover') { const o = kind === 'cover' ? vec('coverOffset') : new THREE.Vector2(); return drawn(once(made, key, () => toon(kind, read(pic('printMap'), 'colour'))), (a, b) => [a + o.x, b + o.y]) }
    if (kind === 'hair' || kind === 'cap') {
      const t = pic(kind === 'hair' ? 'hairMap' : 'capMap')
      return drawn(once(made, key, () => toon(kind, t && w.pictures.greys(t, kind === 'hair' ? 1.15 : 1), read(t, 'data'))))
    }
    const shell = kind === 'case' ? (u?.caseTint?.value as THREE.Color | undefined) : undefined
    return drawn(once(made, `${src.uuid}|plain`, () => toon('colour', null)), null, (c) => { c.multiply(tint); if (shell) c.multiply(shell) })
  })
}

/** those things made over as plain models: a node each, its own middle at its foot, its surfaces under it */
export async function buildExport(parts: ExportPart[], w: ExportWith): Promise<ExportMade> {
  const scene = new THREE.Group()
  const made: Made = new Map()
  const all = new THREE.Box3()
  const out: ExportMade = { scene, meshes: 0, tris: 0, lost: 0 }
  const nodes: { node: THREE.Group; box: THREE.Box3 }[] = []
  let k = 0
  for (const p of parts) {
    await w.breathe?.(k++, parts.length)
    const node = new THREE.Group()
    node.name = p.name
    const seen = new Set<THREE.Mesh>()
    for (const r of p.roots) for (const m of shownMeshes(r, p.apart)) {
      if (seen.has(m)) continue
      seen.add(m)
      m.updateWorldMatrix(true, false)
      for (const s of surfacesOf(m, w, made, () => { out.lost++ })) {
        const g = geometryOf(shapeOf(m, s.corners, w.frame, s.draw), s.flat)
        if (!g) continue
        const mesh = new THREE.Mesh(g, s.mat)
        mesh.name = m.name || s.mat.name || p.name
        node.add(mesh)
        out.meshes++
        out.tris += (g.index ? g.index.count : g.attributes.position.count) / 3
      }
    }
    if (!node.children.length) continue
    const box = new THREE.Box3()
    for (const c of node.children) { const g = (c as THREE.Mesh).geometry; g.computeBoundingBox(); box.union(g.boundingBox!) }
    all.union(box)
    nodes.push({ node, box })
    scene.add(node)
  }
  const foot = (b: THREE.Box3) => b.getCenter(new THREE.Vector3()).setY(b.min.y)
  const middle = w.stand && nodes.length ? foot(all) : new THREE.Vector3()
  for (const { node, box } of nodes) {
    const at = foot(box)
    for (const c of node.children) (c as THREE.Mesh).geometry.translate(-at.x, -at.y, -at.z)
    node.position.copy(at).sub(middle)
  }
  return out
}

/** what the file's called: the thing's own name, less what a file's name can't have in it */
export function glbName(name: string) {
  const clean = name.replace(/[\\/:*?"<>|]/g, '').replace(/\p{Cc}/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[. ]+$/, '')
  return `${clean || 'model'}.glb`
}
