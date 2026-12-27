// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What moves in the room upstairs and what comes and goes (doors, curtains, the kettle, each one's own things on their shelf, the
// winter's table and the summer's): each a node of blender/dorm.py's with its origin where it turns or slides from. All of it one draw for each of their materials and one for their lines, however
// many there are: their shapes put together once, a piece's own points written again as it moves, the list of what's drawn as one comes or goes. Nothing's written while nothing changes.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { inkTogether, sheetInkShape } from '@/scene/render/inkHull'

/** one of them as it is just now: how far from where it's made, turned and sized about its own origin; there or not; which of the room's walls it's taken away with */
export type Piece<W extends string = string> = {
  readonly name: string
  /** where its origin is in the room */
  readonly home: THREE.Vector3
  readonly at: THREE.Vector3; readonly turn: THREE.Euler; readonly size: THREE.Vector3
  on: boolean
  readonly wall: W | null
  /** its shapes about its own origin, for a copy of it (lit under the pointer) */
  readonly shapes: readonly { geo: THREE.BufferGeometry; mat: THREE.Material }[]
  /** where it is, as a matrix in the room */
  readonly matrix: THREE.Matrix4
  /** moved by this instead, wherever it stands in the room, there while it's shown */
  readonly like: THREE.Object3D | null
}
/** one draw: the points as made and as they are, which of them (and of the list of triangles) are each piece's */
type Lot = { mesh: THREE.Mesh; pos0: Float32Array; nor0: Float32Array; pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; list: Uint32Array; index: THREE.BufferAttribute
  parts: ({ v0: number; v1: number; i0: number; i1: number } | null)[] }
const M3 = new THREE.Matrix3(), M4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Vector3()
/** each piece's line about its own origin as first made, by its name (or whose it's the same as) and how many points it's round: most of the time the room takes to be put together, and it's put together
 * anew each time it's gone up to. Only read from; never sent to the GPU itself */
const LINES = new Map<string, { points: number; geo: THREE.BufferGeometry | null; ink: THREE.Material | null }>()

/** shapes put together as one, each `null` or what a piece has of it: `keep` the attributes */
function lotOf(shapes: (THREE.BufferGeometry | null)[], keep: readonly string[], mat: THREE.Material): Lot {
  let nv = 0, ni = 0
  for (const g of shapes) if (g) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count }
  const geo = new THREE.BufferGeometry(), size: Record<string, number> = { position: 3, normal: 3, uv: 2, color: 3 }
  const arrays = Object.fromEntries(keep.map((a) => [a, new Float32Array(nv * size[a])])), list = new Uint32Array(ni), parts: Lot['parts'] = []
  let v = 0, i = 0
  for (const g of shapes) {
    if (!g) { parts.push(null); continue }
    const n = g.attributes.position.count, m = g.index ? g.index.count : n
    for (const a of keep) {
      const src = g.attributes[a], w = size[a], to = arrays[a]
      for (let k = 0; k < n; k++) for (let c = 0; c < w; c++) to[(v + k) * w + c] = src ? src.getComponent(k, c) : a === 'color' ? 1 : 0
    }
    for (let k = 0; k < m; k++) list[i + k] = v + (g.index ? g.index.getX(k) : k)
    parts.push({ v0: v, v1: v + n, i0: i, i1: i + m })
    v += n; i += m
  }
  for (const a of keep) geo.setAttribute(a, new THREE.BufferAttribute(arrays[a], size[a]))
  const pos = geo.attributes.position as THREE.BufferAttribute, nor = geo.attributes.normal as THREE.BufferAttribute
  const index = new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), 1)
  for (const b of [pos, nor, index]) b.setUsage(THREE.DynamicDrawUsage)
  geo.setIndex(index)
  geo.setDrawRange(0, 0)
  const mesh = new THREE.Mesh(geo, mat)
  // (drawn whatever's in it: it's all over the room)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return { mesh, pos0: (pos.array as Float32Array).slice(), nor0: (nor.array as Float32Array).slice(), pos, nor, list, index, parts }
}

export class Moving<W extends string = string> {
  readonly root = new THREE.Group()
  readonly pieces = new Map<string, Piece<W>>()
  private readonly all: { p: Piece<W>; key: number[]; shown: boolean }[] = []
  private readonly lots: Lot[] = []
  /** `nodes`: the pieces as the model has them, straight under the room's root (their own place their origin's), their meshes' materials the room's already; `inked`: whether one of their meshes has a line
   * round it, 'sheet' that it's a cloth's own face (the line along its edges; pushed out along its faces it has none there); `wallOf` which wall each is taken away with; `width` the lines'; `likeOf` what
   * somebody else moves it by, if they do; `kinOf` the name it's one of several alike by */
  constructor(nodes: readonly THREE.Object3D[], wallOf: (name: string) => W | null, inked: (m: THREE.Mesh, name: string) => boolean | 'sheet', width: number, likeOf: (name: string) => THREE.Object3D | null = () => null, kinOf = (name: string) => name) {
    const lines: (THREE.BufferGeometry | null)[] = [], mats = new Map<THREE.Material, (THREE.BufferGeometry | null)[]>(), looks = new Map<THREE.Material, { cast: boolean; take: boolean }>()
    let ink: THREE.Material | null = null
    nodes.forEach((o, n) => {
      o.updateMatrixWorld(true)
      const inv = o.matrixWorld.clone().invert(), shapes: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [], own: THREE.Mesh[] = [], sheets: THREE.Mesh[] = []
      o.traverse((q) => {
        const m = q as THREE.Mesh
        if (!m.isMesh) return
        const mat = m.material as THREE.Material, geo = m === o ? m.geometry : m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld))
        shapes.push({ geo, mat })
        const line = inked(m, o.name)
        if (line) (line === 'sheet' ? sheets : own).push(new THREE.Mesh(geo))
        const l = looks.get(mat) ?? looks.set(mat, { cast: false, take: false }).get(mat)!
        l.cast ||= m.castShadow; l.take ||= m.receiveShadow
      })
      const p: Piece<W> = { name: o.name, home: o.position.clone(), at: new THREE.Vector3(), turn: new THREE.Euler(), size: new THREE.Vector3(1, 1, 1), on: true, wall: wallOf(o.name), shapes, matrix: new THREE.Matrix4(), like: likeOf(o.name) }
      this.pieces.set(o.name, p)
      this.all.push({ p, key: [], shown: false })
      for (const { mat } of shapes) if (!mats.has(mat)) mats.set(mat, new Array(n).fill(null))
      for (const [mat, l] of mats) l.push(shapes.find((s) => s.mat === mat)?.geo ?? null)
      const kin = kinOf(o.name)
      let points = 0, line = LINES.get(kin)
      for (const s of shapes) points += s.geo.attributes.position.count
      if (line?.points !== points) {
        for (const m of sheets) m.geometry = sheetInkShape(m.geometry)
        const hulls = [own.length ? inkTogether(own, { width, weld: true }) : null, sheets.length ? inkTogether(sheets, { width }) : null].filter((h) => h !== null)
        line = { points, ink: (hulls[0]?.material as THREE.Material | undefined) ?? null, geo: hulls.length > 1 ? mergeGeometries(hulls.map((h) => (h.geometry.index ? h.geometry.toNonIndexed() : h.geometry))) : hulls[0]?.geometry ?? null }
        LINES.set(kin, line)
      }
      ink ??= line.ink
      lines.push(line.geo)
    })
    for (const [mat, l] of mats) {
      const lot = lotOf(l, (mat as THREE.MeshToonMaterial).vertexColors ? ['position', 'normal', 'uv', 'color'] : ['position', 'normal', 'uv'], mat), look = looks.get(mat)!
      lot.mesh.castShadow = look.cast; lot.mesh.receiveShadow = look.take
      lot.mesh.name = `dorm-moving-${mat.name}`
      this.lots.push(lot)
    }
    if (ink) { const lot = lotOf(lines, ['position', 'normal'], ink); lot.mesh.name = 'dorm-moving-ink'; lot.mesh.userData.inked = true; this.lots.push(lot) }
    for (const l of this.lots) this.root.add(l.mesh)
    this.root.name = 'dorm-moving'
  }
  get(name: string) { return this.pieces.get(name) ?? null }
  /** (each frame) what's changed since the last written: `away` the walls that are */
  draw(away: Readonly<Record<W, boolean>>) {
    let listed = false
    for (let n = 0; n < this.all.length; n++) {
      const a = this.all[n], p = a.p, k = a.key, shown = p.on && !(p.wall !== null && away[p.wall]) && p.like?.visible !== false
      if (shown !== a.shown) { a.shown = shown; listed = true }
      if (!shown) continue
      if (p.like) {
        // (its place in the room: its own, and what it's on)
        p.like.updateMatrix()
        M4.copy(p.like.matrix)
        for (let q = p.like.parent; q && q !== this.root.parent; q = q.parent) M4.premultiply(q.matrix)
        if (k.length && M4.equals(p.matrix)) continue
        k[0] = 0
        p.matrix.copy(M4)
      } else {
        const { at, turn, size } = p
        if (k.length && k[0] === at.x && k[1] === at.y && k[2] === at.z && k[3] === turn.x && k[4] === turn.y && k[5] === turn.z && k[6] === size.x && k[7] === size.y && k[8] === size.z) continue
        k[0] = at.x; k[1] = at.y; k[2] = at.z; k[3] = turn.x; k[4] = turn.y; k[5] = turn.z; k[6] = size.x; k[7] = size.y; k[8] = size.z
        p.matrix.compose(P.copy(p.home).add(at), Q.setFromEuler(turn), size)
      }
      M3.getNormalMatrix(p.matrix)
      for (const l of this.lots) {
        const s = l.parts[n]
        if (!s) continue
        const to = l.pos.array as Float32Array, no = l.nor.array as Float32Array
        for (let i = s.v0; i < s.v1; i++) {
          V.fromArray(l.pos0, i * 3).applyMatrix4(p.matrix).toArray(to, i * 3)
          V.fromArray(l.nor0, i * 3).applyMatrix3(M3).normalize().toArray(no, i * 3)
        }
        for (const b of [l.pos, l.nor]) { b.addUpdateRange(s.v0 * 3, (s.v1 - s.v0) * 3); b.needsUpdate = true }
      }
    }
    if (!listed) return
    for (const l of this.lots) {
      let n = 0
      for (let i = 0; i < this.all.length; i++) { const s = l.parts[i]; if (s && this.all[i].shown) { l.index.array.set(l.list.subarray(s.i0, s.i1), n); n += s.i1 - s.i0 } }
      l.mesh.geometry.setDrawRange(0, n)
      l.mesh.visible = n > 0
      l.index.clearUpdateRanges(); l.index.addUpdateRange(0, n); l.index.needsUpdate = true
    }
  }
  dispose() { for (const l of this.lots) l.mesh.geometry.dispose() }
}
