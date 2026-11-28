import * as THREE from 'three'
import { isDummyMap, isFlatNormal } from './materialNormalize'
import { texCap } from './textureCap'
import { onPatch, tileSplit, type Attr } from './tileSplit'

/**
 * A region's still pieces in one material (items 574, 850, the owner's 「574 區域：吧台、料理台、牆面各一區」, docs/BAKING.md 階段 B): the
 * toon pictures its meshes are drawn with packed side by side in one atlas, each at the size it goes to the GPU at (a tiled wood's grain as
 * fine as it was: not one picture stretched over the region, which blurred the shrine's); pictures with normal maps on an atlas of their own,
 * their normals in an atlas laid out the same; its tint drawn into its patch; each mesh's faces cut where its picture's tiles meet and put on its patch
 * (scene/render/tileSplit), and the mesh given the one material. Merged by look (StaticBatch's, the room's WorldBatch), the region's
 * pictures are then one draw a stretch of the room where each was its own. Lit as before (toon, its outline, the shop's lights: nothing
 * baked in, docs/BAKING.md's 光影); only what's drawn as it was made (a picture of its own, opaque, one side, not glowing, its repeat
 * tiling or its UVs inside the picture) is taken; the rest left as it is.
 *
 * `root`: what's searched; `only`: which meshes may be taken (default: those a StaticBatch made, its pieces' still merge). Returns how many
 * meshes were put on an atlas and how many looks they had been, or null when its pictures aren't loaded yet (to be tried again).
 */
export type AtlasStats = { meshes: number; looks: number; atlases: number; skipped: number }

const EPS = 1e-4
const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('atlas') === '0'
/** made by a StaticBatch (its merged meshes, under the group it marks) */
export const batchMade = (m: THREE.Object3D) => !!m.parent?.userData.batchMade

type Img = CanvasImageSource & { width: number; height: number }
const imgOf = (t: THREE.Texture | null | undefined) => (t?.image as Img | undefined) ?? null
const ready = (t: THREE.Texture) => { const i = imgOf(t); return !!i && i.width > 0 && i.height > 0 && (!(i instanceof HTMLImageElement) || i.complete) }
const own = (t: THREE.Texture | null | undefined) => !!t && !isDummyMap(t) && !isFlatNormal(t)
const repeats = (w: number) => w === THREE.RepeatWrapping
/** a number for each picture (its image: copies of a texture tiled another way share it, and one patch serves them all) */
const IDS = new WeakMap<object, number>()
let nextId = 1
const idOf = (o: object | null) => { if (!o) return 0; let n = IDS.get(o); if (!n) { n = nextId++; IDS.set(o, n) } return n }

/** a toon material drawn as it was made: a picture of its own, opaque, one side, not glowing, no other pictures but a normal map (its
 * points' colours, if it reads them, kept: the shop's plaster tinted by its height, item 743) */
function fit(mat: THREE.Material): mat is THREE.MeshToonMaterial {
  const t = mat as THREE.MeshToonMaterial
  if (!t.isMeshToonMaterial || !own(t.map) || t.transparent || t.opacity < 1 || t.alphaTest > 0.002 || t.side !== THREE.FrontSide) return false
  if (t.alphaMap || own(t.emissiveMap) || t.emissive.getHex() !== 0 || t.bumpMap || t.lightMap || t.aoMap || t.displacementMap) return false
  if (t.wireframe || t.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || t.map!.rotation !== 0) return false
  // (uploaded foot down, as the atlas is (a model's own pictures aren't: their UVs run the other way))
  if (!t.map!.flipY || (own(t.normalMap) && !t.normalMap!.flipY)) return false
  // (a normal map of its own laid on as its picture is: the same tiling, the same place)
  const n = t.normalMap
  if (own(n) && (n!.repeat.x !== t.map!.repeat.x || n!.repeat.y !== t.map!.repeat.y || n!.offset.x !== t.map!.offset.x || n!.offset.y !== t.map!.offset.y || n!.rotation !== 0)) return false
  return true
}
/** which patch a material's picture goes on: its picture (its image: the same picture tiled two ways is one patch), its normals', its tint */
const memberOf = (t: THREE.MeshToonMaterial) => `${idOf(imgOf(t.map))}|${own(t.normalMap) ? idOf(imgOf(t.normalMap)) : 0}|${t.color.getHexString()}`
/** everything of a material's look but its picture, its normals and its colour: what the atlas's one material must share (a normal map's
 * strength too, among those that have one: checked as they're gathered) */
// (with a normal map of its own or not apart: an atlas of normals is the whole atlas's size, and flat over every picture without, a
// 2048 square of it ~21 MB on the GPU for the bar's one carved panel)
function restOf(t: THREE.MeshToonMaterial) {
  return [t.gradientMap?.uuid, t.side, t.depthWrite, t.depthTest, t.toneMapped, t.fog, t.polygonOffset, t.polygonOffsetFactor,
    t.polygonOffsetUnits, t.normalMapType, own(t.normalMap) ? 'n' : '-', t.customProgramCacheKey()].join('|')
}

type Patch = { map: THREE.Texture; normal: THREE.Texture | null; tint: THREE.Color; w: number; h: number; x: number; y: number }
/** a picture into its patch with a margin of itself round it as it wraps (scene/render/atlasMerge's drawPatch), at the patch's size */
function draw(g: CanvasRenderingContext2D, p: Patch, img: CanvasImageSource, pad: number) {
  g.save()
  g.beginPath()
  g.rect(p.x - pad, p.y - pad, p.w + 2 * pad, p.h + 2 * pad)
  g.clip()
  // (drawn down a little to its patch (patchSide): as smoothly as the canvas can)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g.drawImage(img, p.x + dx * p.w, p.y + dy * p.h, p.w, p.h)
  g.restore()
}
/** a picture's patch: a side a power of two from 256 up drawn that much less its margins, so with them it fills its power of two (the
 * shrine's 512s at 496, docs/BAKING.md: two 1024s side by side on a 2048, not one a row); a smaller one at its own size */
export const patchSide = (n: number, pad: number) => (n >= 256 && Math.log2(n) % 1 === 0 ? n - 2 * pad : n)
/** patches in shelves, the tallest first, across a sheet a power of two wide (each width from the widest patch's up tried, the smallest
 * sheet kept); the sheet's size */
export function packPatches(sizes: { w: number; h: number }[], pad: number) {
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b].h - sizes[a].h)
  const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(1, n)))
  const shelve = (W: number) => {
    const at: { x: number; y: number }[] = sizes.map(() => ({ x: 0, y: 0 }))
    let x = 0, y = 0, rowH = 0
    for (const i of order) {
      const p = sizes[i]
      if (x + p.w + 2 * pad > W) { x = 0; y += rowH; rowH = 0 }
      at[i] = { x: x + pad, y: y + pad }
      x += p.w + 2 * pad
      rowH = Math.max(rowH, p.h + 2 * pad)
    }
    return { W, H: pow2(y + rowH), at }
  }
  let best: ReturnType<typeof shelve> | null = null
  for (let W = pow2(Math.max(64, ...sizes.map((p) => p.w + 2 * pad))); W <= 8192; W *= 2) {
    const s = shelve(W)
    // (the smaller sheet; as large, the squarer)
    if (!best || s.W * s.H < best.W * best.H || (s.W * s.H === best.W * best.H && Math.abs(s.W - s.H) < Math.abs(best.W - best.H))) best = s
  }
  return best!
}

/** a mesh's faces on its patch: its points' picture coordinates (after its picture's repeat and offset) cut at the tiles and put on it */
function onAtlas(g: THREE.BufferGeometry, map: THREE.Texture, p: Patch, W: number, H: number): THREE.BufferGeometry | null {
  const src = g.index ? g.toNonIndexed() : g
  const uv = src.attributes.uv as THREE.BufferAttribute | undefined
  if (!uv) { if (src !== g) src.dispose(); return null }
  map.updateMatrix()
  const e = map.matrix.elements
  const n = uv.count, t = new Float32Array(n * 2)
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (let i = 0; i < n; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const a = e[0] * u + e[3] * v + e[6], b = e[1] * u + e[4] * v + e[7]
    t[i * 2] = a; t[i * 2 + 1] = b
    u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b)
  }
  // (a picture held at its edges (not tiled) that way: only if its UVs stay inside it)
  if ((!repeats(map.wrapS) && (u0 < -EPS || u1 > 1 + EPS)) || (!repeats(map.wrapT) && (v0 < -EPS || v1 > 1 + EPS))) { if (src !== g) src.dispose(); return null }
  const names = Object.keys(src.attributes).filter((k) => k !== 'uv')
  const attrs: Attr[] = names.map((k) => ({ size: src.attributes[k].itemSize, data: src.attributes[k].array as ArrayLike<number> }))
  const cut = tileSplit(t, attrs)
  const out = new THREE.BufferGeometry()
  names.forEach((k, i) => out.setAttribute(k, new THREE.BufferAttribute(cut.attrs[i], attrs[i].size)))
  const fin = new Float32Array(cut.uv.length)
  for (let i = 0; i < cut.uv.length; i += 2) { const [a, b] = onPatch(cut.uv[i], cut.uv[i + 1], p, W, H); fin[i] = a; fin[i + 1] = b }
  out.setAttribute('uv', new THREE.BufferAttribute(fin, 2))
  out.computeBoundingBox()
  out.computeBoundingSphere()
  if (src !== g) src.dispose()
  return out
}

// (16 px round each patch: far off, a picture's small mips take in its margin, and 8 would be half a texel of it by the fifth mip, the
// next patch's colour then at its tiles' seams)
/** what an atlas did, and its undoing: every mesh given back the shape and material it had, what was made for it let go (as its owner goes,
 * or as React's strict mode puts it in, takes it out and puts it in again: undone and done again, not done twice) */
export type AtlasDone = AtlasStats & { undo: () => void }
/** atlases of the same pictures laid out the same, one material between them (the shop's two walls with the same plaster, boards and frieze:
 * one atlas, not one each); how many regions use each */
const SHARED = new Map<string, { mat: THREE.MeshToonMaterial; W: number; H: number; at: Map<string, { x: number; y: number }>; refs: number }>()
export function regionAtlas(root: THREE.Object3D, only: (m: THREE.Mesh) => boolean = batchMade, pad = 16): AtlasDone | null {
  const kept: { m: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; made: THREE.BufferGeometry }[] = []
  const used: string[] = []
  const undo = () => {
    for (const k of kept) {
      if (k.m.geometry !== k.made) continue
      k.m.geometry = k.geo
      k.m.material = k.mat
      delete k.m.userData.atlased
      k.made.dispose()
    }
    kept.length = 0
    for (const key of used) {
      const s = SHARED.get(key)
      if (!s || --s.refs > 0) continue
      s.mat.map?.dispose(); s.mat.normalMap?.dispose(); s.mat.dispose()
      SHARED.delete(key)
    }
    used.length = 0
  }
  const stats: AtlasDone = { meshes: 0, looks: 0, atlases: 0, skipped: 0, undo }
  if (OFF || typeof document === 'undefined') return stats
  type Group = { meshes: THREE.Mesh[]; members: Map<string, Patch>; first: THREE.MeshToonMaterial; scale: THREE.Vector2 | null }
  const groups = new Map<string, Group>()
  let waiting = false
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || Array.isArray(m.material) || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh) return
    if (m.userData.atlased || !only(m) || !fit(m.material)) return
    const t = m.material
    if (!ready(t.map!) || (own(t.normalMap) && !ready(t.normalMap!))) { waiting = true; return }
    const key = restOf(t)
    const g: Group = groups.get(key) ?? { meshes: [], members: new Map(), first: t, scale: null }
    const nm = own(t.normalMap) ? t.normalMap! : null
    // (the normals' strength one for all of them: the first with a normal map sets it, one with another left out)
    if (nm) {
      if (!g.scale) g.scale = t.normalScale.clone()
      else if (!g.scale.equals(t.normalScale)) { stats.skipped++; return }
    }
    const mk = memberOf(t)
    // (each at the size its picture goes to the GPU at (scene/render/textureCap: a 2048 picture is sent at 1024 on high), not larger: the
    // cook table's and the walls' 2048s laid at their own size made 2048 by 4096 atlases, 32 MB of canvas each, to be sent at a quarter)
    if (!g.members.has(mk)) {
      const i = imgOf(t.map)!, cap = texCap() * Math.min(2, Math.max(1, (t.map!.userData as { capScale?: number }).capScale ?? 1))
      const k = Math.min(1, cap / Math.max(i.width, i.height))
      g.members.set(mk, { map: t.map!, normal: nm, tint: t.color.clone(), w: patchSide(Math.round(i.width * k), pad), h: patchSide(Math.round(i.height * k), pad), x: 0, y: 0 })
    }
    g.meshes.push(m)
    groups.set(key, g)
  })
  if (waiting) return null
  for (const [gk, g] of groups) {
    // (one look already: nothing to gain)
    if (g.members.size < 2) continue
    const members = [...g.members.values()]
    // (any of them reading its points' colours (the plaster's tint by height): all of them do, white where they didn't)
    const tinted = g.meshes.some((m) => (m.material as THREE.MeshToonMaterial).vertexColors)
    const shareKey = `${gk}|${[...g.members.keys()].sort().join(',')}|${pad}|${tinted}|${g.scale ? `${g.scale.x},${g.scale.y}` : '-'}`
    const share = SHARED.get(shareKey)
    let mat: THREE.MeshToonMaterial, W: number, H: number
    if (share) {
      ;({ mat, W, H } = share)
      for (const [k, p] of g.members) { const a = share.at.get(k)!; p.x = a.x; p.y = a.y }
      share.refs++
    } else {
      const packed = packPatches(members, pad)
      W = packed.W
      H = packed.H
      members.forEach((p, i) => { p.x = packed.at[i].x; p.y = packed.at[i].y })
      mat = makeAtlas(g, members, W, H, pad, tinted)
      SHARED.set(shareKey, { mat, W, H, at: new Map([...g.members].map(([k, p]) => [k, { x: p.x, y: p.y }])), refs: 1 })
    }
    used.push(shareKey)
    stats.atlases++
    const looks = new Set<string>()
    for (const m of g.meshes) {
      const t = m.material as THREE.MeshToonMaterial
      const p = g.members.get(memberOf(t))!
      const geo = onAtlas(m.geometry, t.map!, p, W, H)
      if (!geo) { stats.skipped++; continue }
      looks.add(`${t.map!.uuid}|${own(t.normalMap) ? t.normalMap!.uuid : '-'}|${t.color.getHexString()}|${t.vertexColors}`)
      if (tinted && !t.vertexColors) {
        const col = new Float32Array(geo.attributes.position.count * 3).fill(1)
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
      }
      // (a batch's own merged shape let go off the GPU (kept to be given back: drawn again, it's sent again); a shape shared with others left
      // as it is)
      kept.push({ m, geo: m.geometry, mat: m.material, made: geo })
      if (batchMade(m)) m.geometry.dispose()
      m.geometry = geo
      m.material = mat
      m.userData.atlased = true
      stats.meshes++
    }
    stats.looks += looks.size
  }
  return stats
}

/** the atlas's picture (and its normals', where any have them) drawn, and the one material over them */
function makeAtlas(g: { first: THREE.MeshToonMaterial; scale: THREE.Vector2 | null }, members: Patch[], W: number, H: number, pad: number, tinted: boolean) {
  {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const c = canvas.getContext('2d')!
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, W, H)
    for (const p of members) {
      draw(c, p, imgOf(p.map)!, pad)
      // (its colour on it as its material laid it over the picture)
      if (p.tint.getHex() !== 0xffffff) {
        c.save()
        c.globalCompositeOperation = 'multiply'
        c.fillStyle = `#${p.tint.getHexString(THREE.SRGBColorSpace)}`
        c.fillRect(p.x - pad, p.y - pad, p.w + 2 * pad, p.h + 2 * pad)
        c.restore()
      }
    }
    const atlas = new THREE.CanvasTexture(canvas)
    atlas.colorSpace = THREE.SRGBColorSpace
    atlas.anisotropy = Math.max(...members.map((p) => p.map.anisotropy))
    // (each patch kept as large as its picture was let be: a page twice the cap where the pictures were each up to it)
    const largest = Math.max(...members.map((p) => Math.max(p.w, p.h)))
    atlas.userData.capScale = Math.min(2, Math.max(1, Math.max(W, H) / largest))
    let normals: THREE.CanvasTexture | null = null
    if (members.some((p) => p.normal)) {
      const nc = document.createElement('canvas')
      nc.width = W
      nc.height = H
      const ng = nc.getContext('2d')!
      ng.fillStyle = 'rgb(128, 128, 255)'
      ng.fillRect(0, 0, W, H)
      for (const p of members) if (p.normal) draw(ng, p, imgOf(p.normal)!, pad)
      normals = new THREE.CanvasTexture(nc)
      normals.colorSpace = THREE.NoColorSpace
      normals.anisotropy = atlas.anisotropy
      normals.userData.capScale = atlas.userData.capScale
    }
    const mat = g.first.clone()
    mat.name = `RegionAtlas(${members.length})`
    mat.map = atlas
    mat.color.set('#ffffff')
    if (normals) { mat.normalMap = normals; mat.normalScale.copy(g.scale ?? new THREE.Vector2(1, 1)) }
    mat.vertexColors = tinted
    mat.userData.regionAtlas = { W, H, members: members.length }
    return mat
  }
}
