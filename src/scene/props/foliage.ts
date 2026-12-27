import * as THREE from 'three'

/**
 * Leaves, flowers and grass, one way of drawing them for the whole shop (item 2006, the owner's 「所有的葉子、花、草，都統一做法，看起來一片一片的，
 * 也比較省效能。」, the nandina by the door his example): each leaf a small pointed piece of its own folded along its midrib, a flower its petals
 * one by one, grass a blade at a time. The models' are made by blender/foliage.py, their material called "Foliage"; the grass on the ground by
 * guestbar/grass.ts with `Sprigs` below. All of them take the one material here: their colours are in their points (foot, middle, tip), their
 * veins one small picture, near white, both their sides drawn. No picture cut out by its alpha: nothing to test at every dot, and every plant
 * that stands still goes in one draw with the rest (scene/render/WorldBatch merges by look).
 */

/** the picture's four rows from its top, each along u from a leaf's foot to its tip (blender/foliage.py's ROWS): a broad leaf's midrib and side
 * veins; a narrow one's, running along it; a petal's fine streaks; plain (stalks, berries). `EDGE`: how far inside its row a leaf's edges keep */
export const ROW = { leaf: 0, blade: 1, petal: 2, plain: 3 } as const
export type Row = keyof typeof ROW
const EDGE = 0.1

function veins(): THREE.Texture {
  const W = 256, H = 64
  const c = document.createElement('canvas')
  c.width = W; c.height = H * 4
  const g = c.getContext('2d')!, im = g.createImageData(W, H * 4), px = im.data
  const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  for (let y = 0; y < H * 4; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor(y / H), u = x / W, v = ((y % H) + 0.5) / H, off = Math.abs(v - 0.5) * 2
    let k: number, warm = 0
    if (row === 0) {
      // (one half of it a little darker than the other, its side veins off its midrib toward its tip)
      const rib = step(0.1, 0.02, off), side = step(0.8, 1, Math.cos((u * 9 - off * 1.5) * Math.PI * 2) * 0.5 + 0.5) * step(0.02, 0.12, off) * step(1, 0.6, off)
      k = (v > 0.5 ? 0.87 : 0.93) - 0.09 * step(0.7, 1, off) + 0.1 * rib + 0.05 * side
      warm = rib * 0.06
    } else if (row === 1) {
      const rib = step(0.14, 0.03, off)
      k = (v > 0.5 ? 0.88 : 0.94) + 0.025 * Math.cos(v * Math.PI * 2 * 9) - 0.07 * step(0.75, 1, off) + 0.08 * rib
      warm = rib * 0.04
    } else if (row === 2) k = 0.95 - 0.055 * step(0.35, 1, Math.cos(v * Math.PI * 2 * 7 + Math.sin(u * 5)) * 0.5 + 0.5) * step(1, 0.25, u) + 0.03 * step(0.75, 1, u)
    else k = 0.96
    const i = (y * W + x) * 4, q = Math.min(1, k) * 255
    px[i] = q; px[i + 1] = q; px[i + 2] = q * (1 - warm); px[i + 3] = 255
  }
  g.putImageData(im, 0, 0)
  const t = new THREE.CanvasTexture(c)
  // (its rows counted from its top, as a model's picture is)
  t.flipY = false
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** the one material of every leaf, petal and blade */
export const FOLIAGE = new THREE.MeshToonMaterial({ map: typeof document === 'undefined' ? null : veins(), vertexColors: true, side: THREE.DoubleSide })
FOLIAGE.name = 'Foliage'

/** whether a model's material is its leaves' */
export const isFoliage = (m: THREE.Material | null | undefined) => !!m && m.name.startsWith('Foliage')
/** a model's leaves given the one material (true), their colours three numbers to a point as the rest of the shop's are (the file's have a fourth,
 * a program of their own); any other mesh left as it is (false) */
export function leafed(m: THREE.Mesh): boolean {
  if (m.material !== FOLIAGE && !isFoliage(m.material as THREE.Material)) return false
  const c = m.geometry.attributes.color
  if (c && c.itemSize === 4) {
    const a = new Float32Array(c.count * 3)
    for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i) }
    m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3))
  }
  m.material = FOLIAGE
  return true
}

export type P3 = readonly [number, number, number]
/** blades and leaves put together in code: triangles, each point its place, its place in the picture and its colour; their normals up, lit as the
 * ground they grow from is */
export class Sprigs {
  pos: number[] = []
  uv: number[] = []
  rgb: number[] = []
  /** one triangle: its corners, where each is in its row (along, across), its colour */
  tri(pts: readonly P3[], at: readonly (readonly [number, number])[], cols: readonly THREE.Color[], row: Row = 'blade') {
    for (let i = 0; i < 3; i++) {
      this.pos.push(...pts[i])
      this.uv.push(0.01 + 0.98 * at[i][0], (ROW[row] + EDGE + (1 - 2 * EDGE) * at[i][1]) / 4)
      this.rgb.push(cols[i].r, cols[i].g, cols[i].b)
    }
  }
  /** a blade from its foot at (x, z), `h` up and `out` along `a`, `w` across: straight (one face), or bent over at its middle (`arch`: two) */
  blade(x: number, z: number, a: number, h: number, out: number, w: number, foot: THREE.Color, end: THREE.Color, arch = false, y = 0) {
    const c = Math.cos(a), s = Math.sin(a), sx = -s * w / 2, sz = c * w / 2
    const tip: P3 = [x + c * out, y + h, z + s * out]
    if (!arch) { this.tri([[x + sx, y, z + sz], [x - sx, y, z - sz], tip], [[0, 0.1], [0, 0.9], [1, 0.5]], [foot, foot, end]); return }
    const mx = x + c * out * 0.38, mz = z + s * out * 0.38, my = y + h * 0.72, mid = foot.clone().lerp(end, 0.55)
    const l: P3 = [mx + sx, my, mz + sz], r: P3 = [mx - sx, my, mz - sz]
    this.tri([[x, y, z], r, l], [[0, 0.5], [0.55, 0.9], [0.55, 0.1]], [foot, mid, mid])
    this.tri([l, r, tip], [[0.55, 0.1], [0.55, 0.9], [1, 0.5]], [mid, mid, end])
  }
}
