// (item 2032) The big-catch flag (大漁旗) the market's fish lady sends the owner once he's brought home all eight of the rare fish: on its bamboo at the ice box's back corner, over the box and its
// lid. The sun coming up out of the sea in its rays and 大漁 across it, as the boats fly them coming in full; dyed through, so its back's the same picture the other way about. 84 triangles.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { signTexture } from '@/scene/props/signFont'
import { inkTogether } from '@/scene/render/inkHull'

/** its cloth (the world's metres), how high its top is over the floor, how far over it hangs from the pole's own end */
const CLOTH = { w: 0.44, h: 0.28 }, TOP = 1.52, POLE = 1.56
const PX: [number, number] = [384, 244], FACE = '900 128px "Noto Serif TC", "LXGW WenKai TC", serif'

function paint(g: CanvasRenderingContext2D, w: number, h: number) {
  g.setTransform(1, 0, 0, 1, 0, 0)
  const sea = h * 0.7, cx = w * 0.5
  g.fillStyle = '#f3b52f'
  g.fillRect(0, 0, w, h)
  // (its rays, one in two)
  g.fillStyle = '#d9402a'
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i * 2 + 0.5) * (Math.PI / 18), b = a + Math.PI / 18
    g.beginPath(); g.moveTo(cx, sea); g.lineTo(cx + Math.cos(a) * w, sea + Math.sin(a) * w); g.lineTo(cx + Math.cos(b) * w, sea + Math.sin(b) * w); g.closePath(); g.fill()
  }
  g.beginPath(); g.arc(cx, sea, h * 0.34, Math.PI, Math.PI * 2)
  g.fillStyle = '#b8141c'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff6e2'; g.stroke()
  // (the sea: three rows of waves, one before the other)
  for (let row = 0; row < 3; row++) {
    const y = sea + row * h * 0.105, r = w / 13
    g.fillStyle = ['#2f63a8', '#1f4a8a', '#163566'][row]
    g.beginPath(); g.moveTo(0, h)
    for (let x = row % 2 ? -r : 0; x < w + r; x += r * 2) g.arc(x + r, y + r * 0.5, r, Math.PI * 1.08, Math.PI * 1.92)
    g.lineTo(w, h); g.closePath(); g.fill()
    g.lineWidth = 5; g.strokeStyle = '#fff6e2'
    for (let x = row % 2 ? -r : 0; x < w + r; x += r * 2) { g.beginPath(); g.arc(x + r, y + r * 0.5, r, Math.PI * 1.08, Math.PI * 1.92); g.stroke() }
  }
  g.font = FACE
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  for (const [c, x] of [['大', w * 0.29], ['漁', w * 0.71]] as const) {
    g.lineWidth = 20; g.strokeStyle = '#1b2440'; g.strokeText(c, x, h * 0.45)
    g.fillStyle = '#fffaf0'; g.fillText(c, x, h * 0.45)
  }
  g.lineWidth = 12; g.strokeStyle = '#1b2440'; g.strokeRect(6, 6, w - 12, h - 12)
}

/** the flag: its group (its pole's foot at the origin, its cloth out along -x), how it stirs at `t` seconds, and what's to be let go of with it */
export function makeFlag() {
  const tex = signTexture(PX[0], PX[1], paint), g = (tex?.image as HTMLCanvasElement | undefined)?.getContext?.('2d')
  if (tex) tex.anisotropy = 4
  // (once its letters are in: drawn first in whatever stood in for them)
  if (tex && g) void document.fonts?.load(FACE, '大漁').then(() => { paint(g, PX[0], PX[1]); tex.needsUpdate = true }).catch(() => {})
  const front = new THREE.PlaneGeometry(CLOTH.w, CLOTH.h, 6, 3).translate(-CLOTH.w / 2, 0, 0), at = front.attributes.position as THREE.BufferAttribute
  // (a slack fold down it, deeper the further it is from its pole, its far end hung a little)
  for (let i = 0; i < at.count; i++) { const k = -at.getX(i) / CLOTH.w; at.setZ(i, 0.024 * k * Math.sin(k * 7.2 + at.getY(i) * 3)); at.setY(i, at.getY(i) - 0.022 * k * k) }
  front.computeVertexNormals()
  const back = front.clone(), idx = back.index!
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 2)); idx.setX(i + 2, a) }
  back.computeVertexNormals()
  const both = mergeGeometries([front, back])!
  front.dispose(); back.dispose()
  const stick = new THREE.CylinderGeometry(0.0095, 0.012, POLE, 6, 1).translate(0, POLE / 2, 0)
  const dyed = new THREE.MeshToonMaterial({ map: tex }), bamboo = new THREE.MeshToonMaterial({ color: '#b99a58' })
  const root = new THREE.Group(), cloth = new THREE.Mesh(both, dyed), pole = new THREE.Mesh(stick, bamboo), line = inkTogether([pole], { width: 0.0035 })
  cloth.position.y = TOP - CLOTH.h / 2
  cloth.castShadow = pole.castShadow = true
  root.name = 'big-catch-flag'
  root.add(pole, cloth)
  if (line) root.add(line)
  return { g: root, stir: (t: number) => { cloth.rotation.y = 0.05 * Math.sin(t * 1.1) + 0.03 * Math.sin(t * 2.3) }, mine: [both, stick, dyed, bamboo, tex, line?.geometry] }
}
