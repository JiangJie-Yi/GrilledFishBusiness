// (item 1977) The badge on a driver's cap: his firm's mark (data/vanMarks), sewn on the cream patch at its front that blender/crewhair.py's peak left blank. The three firms' are side by side in
// one picture, in the drivers' one atlas, so they're still one figure, one material and one program: each driver's patch is slid along the picture to his own.
import * as THREE from 'three'
import { VAN_MARK } from '@/data/vanMarks'
import { VANS } from '@/game/stock/deliveries'

/** each one's part of the picture (px), in VANS' order (a driver's `mark` is which), as wide for its height as the patch is; the line sewn round it, how far in */
const W = 96, H = 56, SEAM = 5
const CREAM = '#f4ecd8'

let picture: HTMLCanvasElement | null = null
function painted(): HTMLCanvasElement {
  if (picture) return picture
  const c = document.createElement('canvas')
  c.width = W * VANS.length
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = CREAM
  g.fillRect(0, 0, c.width, H)
  VANS.forEach((firm, i) => {
    const m = VAN_MARK[firm], k = Math.min((W - 4 * SEAM - 6) / m.size[0], (H - 4 * SEAM + 2) / m.size[1])
    g.save()
    g.translate((i + 0.5) * W, H / 2)
    g.strokeStyle = g.fillStyle = m.ink
    g.lineWidth = 2.5
    g.beginPath()
    g.roundRect(SEAM - W / 2, SEAM - H / 2, W - 2 * SEAM, H - 2 * SEAM, 13)
    g.stroke()
    g.scale(k, k)
    g.translate(-m.at[0], -m.at[1])
    g.fill(new Path2D(m.d), m.rule)
    g.restore()
  })
  return (picture = c)
}

/** the blank patch (`inv`: the world's to the figure's frame) given the picture, the first firm's part of it laid over it as it's seen from before him */
export function badgeOn(patch: THREE.Object3D | undefined, inv: THREE.Matrix4) {
  const m = patch as THREE.Mesh | undefined
  if (!m?.isMesh) return
  const geo = m.geometry.clone(), pos = geo.attributes.position, to = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), v = new THREE.Vector3(), box = new THREE.Box3()
  for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(to))
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(to)
    uv[i * 2] = (v.x - box.min.x) / (box.max.x - box.min.x) / VANS.length
    uv[i * 2 + 1] = (box.max.y - v.y) / (box.max.y - box.min.y)
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  m.geometry = geo
  m.material = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(painted()) })
}

/** where the patch's points are in the figure's one mesh, and how far along its atlas from one firm's part to the next */
export type Badge = { start: number; count: number; step: number }
export function badgeAt(geo: THREE.BufferGeometry, start: number): Badge {
  const uv = geo.attributes.uv
  let lo = Infinity, hi = -Infinity
  for (let i = 0; i < uv.count; i++) { lo = Math.min(lo, uv.getX(i)); hi = Math.max(hi, uv.getX(i)) }
  return { start, count: uv.count, step: hi - lo }
}
/** a driver's own figure (its UVs its own: faceSheet's ownShape) given his firm's */
export function wearBadge(root: THREE.Object3D, mark: number) {
  if (!mark) return
  root.traverse((o) => {
    const at = o.userData.badge as Badge | undefined
    if (!at) return
    const uv = (o as THREE.Mesh).geometry.attributes.uv as THREE.BufferAttribute
    for (let i = at.start; i < at.start + at.count; i++) uv.setX(i, uv.getX(i) + at.step * mark)
    uv.needsUpdate = true
  })
}
