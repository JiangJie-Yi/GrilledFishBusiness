// (item 2031, the owner's 「二樓需大改造」) What gives light in the room upstairs beside its lamp, of a night: a lantern at the head of each bed, the owner's desk lamp, the winter's stove, the
// embers in the long brazier, the washing machine's light. Each a shell of its own that shines (blender/dorm.py's Glow*) and a soft pool of its light on what's by it (a wall, the desk's top, the
// mats), added over what's there. One draw for all of them, their brightness in one small picture: a tile to each, painted again as one's lit, turned down or put out (no colours of their points' own:
// the television's glow's program, none made for this).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** a pool of light: its middle in the room, its size, which way it faces (z the front, y up, x the right), how bright against its shell */
export type Pool = { x: number; y: number; z: number; w: number; h: number; to: 'z' | 'y' | 'x'; k: number }
export type Glow = { name: string; color: string; pools: readonly Pool[] }
const TILE = 32

export class Glows {
  readonly mesh: THREE.Mesh
  private readonly level: number[]
  private readonly to: number[]
  private readonly tints: THREE.Color[]
  private readonly names: string[]
  private readonly px: Uint8Array
  private readonly tex: THREE.DataTexture
  private readonly soft: Float32Array
  private readonly cols: number
  private readonly rows: number
  private readonly poolK: number[] = []
  /** `shells`: each one's own shape as it lies in the room */
  constructor(list: readonly Glow[], shells: ReadonlyMap<string, THREE.BufferGeometry[]>) {
    // (a shell takes its tile's one corner, all as bright as it is; a pool the rest of it, falling away from its middle: two tiles to each)
    const n = list.length
    this.cols = 4; this.rows = Math.ceil((n * 2) / 4)
    this.names = list.map((g) => g.name); this.level = list.map(() => -1); this.to = list.map(() => 0); this.tints = list.map((g) => new THREE.Color(g.color))
    this.px = new Uint8Array(this.cols * this.rows * TILE * TILE * 4)
    this.soft = new Float32Array(TILE * TILE)
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const d = Math.min(1, Math.hypot((x + 0.5) / TILE - 0.5, (y + 0.5) / TILE - 0.5) * 2.08), k = 1 - d
      this.soft[y * TILE + x] = k * k * (0.55 + 0.45 * k)
    }
    this.tex = new THREE.DataTexture(this.px, this.cols * TILE, this.rows * TILE)
    this.tex.colorSpace = THREE.SRGBColorSpace
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter
    const at = (tile: number, u: number, v: number, uv: Float32Array, i: number) => {
      // (half a dot in from the tile's edge: nothing of the one beside it)
      const c = tile % this.cols, r = Math.floor(tile / this.cols), e = 0.6 / TILE
      uv[i * 2] = (c + e + (1 - 2 * e) * u) / this.cols; uv[i * 2 + 1] = (r + e + (1 - 2 * e) * v) / this.rows
    }
    const parts: THREE.BufferGeometry[] = []
    list.forEach((g, k) => {
      for (const s of shells.get(g.name) ?? []) {
        const c = new THREE.BufferGeometry(), src = s.index ? s.toNonIndexed() : s, m = src.attributes.position.count, uv = new Float32Array(m * 2)
        for (let i = 0; i < m; i++) at(k * 2, 0.5, 0.5, uv, i)
        c.setAttribute('position', src.attributes.position.clone()); c.setAttribute('normal', src.attributes.normal.clone()); c.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
        parts.push(c)
      }
      for (const p of g.pools) {
        const c = new THREE.PlaneGeometry(p.w, p.h).toNonIndexed(), uv = c.attributes.uv.array as Float32Array
        for (let i = 0; i < c.attributes.uv.count; i++) at(k * 2 + 1, uv[i * 2], uv[i * 2 + 1], uv, i)
        if (p.to === 'y') c.rotateX(-Math.PI / 2)
        else if (p.to === 'x') c.rotateY(Math.PI / 2)
        parts.push(c.translate(p.x, p.y, p.z))
      }
      this.poolK.push(g.pools[0]?.k ?? 0)
    })
    const geo = mergeGeometries(parts)!
    for (const p of parts) p.dispose()
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    this.mesh.name = 'dorm-glows'
    this.mesh.raycast = () => {}
    this.mesh.renderOrder = 2
    this.mesh.visible = false
  }
  /** how bright it's to be (0 out .. 1), eased to; its light another colour, if it's said */
  set(name: string, k: number, color?: THREE.Color) {
    const i = this.names.indexOf(name)
    if (i < 0) return
    this.to[i] = k
    if (color && !this.tints[i].equals(color)) { this.tints[i].copy(color); this.level[i] = Math.max(0, this.level[i]) - 1e-3 }
  }
  now(name: string) { const i = this.names.indexOf(name); return i < 0 ? 0 : Math.max(0, this.level[i]) }
  /** (each frame) eased toward what they're to be, their tiles painted again where that's changed them */
  draw(dt: number) {
    let any = false, wrote = false
    for (let i = 0; i < this.names.length; i++) {
      const was = this.level[i], to = this.to[i], k = was < 0 || Math.abs(to - was) < 0.004 ? to : was + (to - was) * Math.min(1, dt * 6)
      any ||= k > 0.004
      if (k === was) continue
      this.level[i] = k
      this.paint(i, k); wrote = true
    }
    if (wrote) this.tex.needsUpdate = true
    if (this.mesh.visible !== any) this.mesh.visible = any
  }
  private paint(i: number, k: number) {
    const c = this.tints[i], w = this.cols * TILE, hex = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2))
    for (const pool of [0, 1]) {
      const tile = i * 2 + pool, x0 = (tile % this.cols) * TILE, y0 = Math.floor(tile / this.cols) * TILE
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
        const s = pool ? this.soft[y * TILE + x] * this.poolK[i] * k : k, o = ((y0 + y) * w + x0 + x) * 4
        this.px[o] = hex(c.r * s); this.px[o + 1] = hex(c.g * s); this.px[o + 2] = hex(c.b * s); this.px[o + 3] = 255
      }
    }
  }
  dispose() { this.mesh.geometry.dispose(); this.tex.dispose(); (this.mesh.material as THREE.Material).dispose() }
}
