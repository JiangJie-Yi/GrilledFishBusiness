// (item 2034, the owner's 「門口名人簽名是漸進式獲得」) What's written for the wall by the way in, on its way (guestbar/signGift: where it is): the paper, its picture coming out of the pen line by
// line as they write (its own ground till then), the pen lying on it or in their hand. Nothing's drawn while there's none.
import { memo, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { LINES, newPen, penAt, printed } from '@/game/guests/signing'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { pieceShown, WALL_PIECES } from '@/shops/grill/decor/wallPhotos'
import { whenWallPic } from '@/shops/grill/decor/wallPics'
import { facesGeometry } from '@/shops/grill/dining/framedPicture'
import { useCarriedFrame } from './carried'
import { PEN_LEANS, penTip, SIGNING, signAt, signNow, type Signing } from './signGift'

/** its picture's longer side as it's drawn here (pixels) */
const PX = 288
type Side = { p: number[][]; uv: number[][] }
/** a flat thing lying about its middle, its picture up, its top toward +z and its right toward -x: a board, or a round one; its edges and its back the colour of its foot's edge */
function paperGeometry(w: number, h: number, t: number, round: boolean) {
  const n = round ? 24 : 4, at = Array.from({ length: n }, (_, i): [number, number] => {
    if (!round) return ([[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]] as [number, number][])[i]
    const a = (i / n) * Math.PI * 2
    return [(-Math.cos(a) * w) / 2, (Math.sin(a) * h) / 2]
  })
  // (round it as seen from over it, against the clock)
  if (round) at.reverse()
  const top = (i: number) => [at[i][0], t, at[i][1]], foot = (i: number) => [at[i][0], 0, at[i][1]], uv = (i: number) => [0.5 - at[i][0] / w, 0.5 + at[i][1] / h], E = [0.5, 0.02]
  const sides: Side[] = at.map((_, i) => { const j = (i + 1) % n; return { p: [foot(i), foot(j), top(j), top(i)], uv: [E, E, E, E] } }), tris: Side[] = []
  const tri = (a: number, b: number, c: number) => { tris.push({ p: [top(a), top(b), top(c)], uv: [uv(a), uv(b), uv(c)] }, { p: [foot(c), foot(b), foot(a)], uv: [E, E, E] }) }
  tri(0, 1, n - 1)
  let lo = 1, hi = n - 1
  while (hi - lo > 2) { tri(lo, lo + 1, hi - 1); tri(lo, hi - 1, hi); lo++; hi-- }
  if (hi - lo === 2) tri(lo, lo + 1, hi)
  return facesGeometry(sides, tris)
}
/** a felt pen standing on its tip: six sides, its nib drawn in, its end closed across */
function penGeometry() {
  const ring = (y: number, r: number) => Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * r, y, -Math.sin((i * Math.PI) / 3) * r]), rings = [ring(0, 0.0012), ring(0.01, 0.0044), ring(0.012, 0.0056), ring(0.088, 0.0056)], O = [0, 0]
  const quads: Side[] = []
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; quads.push({ p: [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], uv: [O, O, O, O] }) }
  const e = rings[3]
  quads.push({ p: [e[0], e[1], e[2], e[3]], uv: [O, O, O, O] }, { p: [e[0], e[3], e[4], e[5]], uv: [O, O, O, O] })
  return facesGeometry(quads)
}
const PEN_GEO = penGeometry(), PEN_MAT = new THREE.MeshToonMaterial({ color: '#2b2a2e' })
const paperMat = (map: THREE.Texture) => new THREE.MeshToonMaterial({ color: '#ffffff', map, alphaTest: 0.5 })

/** the paper's own colour, as it's before anything's on it: a light one of its picture's (two in three of it darker) */
function groundOf(img: CanvasImageSource, [x, y, w, h]: readonly number[]) {
  const c = document.createElement('canvas'), n = 14
  c.width = c.height = n
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, x, y, w, h, 0, 0, n, n)
  const d = g.getImageData(0, 0, n, n).data, px: [number, string][] = []
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 220) px.push([d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`])
  px.sort((a, b) => a[0] - b[0])
  return px[Math.floor(px.length * 0.66)]?.[1] ?? '#f6f0e2'
}
type Paper = { of: Signing; mesh: THREE.Mesh; canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; img: CanvasImageSource | null; at: readonly number[]; bare: HTMLCanvasElement | null; shown: number }
function makePaper(s: Signing): Paper {
  const zh = document.documentElement.lang !== 'ja' && document.documentElement.lang !== 'en', of = pieceShown(s.piece, zh), at = of?.at ?? [0, 0, 1, 1], k = PX / Math.max(at[2], at[3])
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(8, Math.round(at[2] * k)); canvas.height = Math.max(8, Math.round(at[3] * k))
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const board = (WALL_PIECES.find((p) => p.id === s.piece)?.t ?? 0) > 0.002, mesh = new THREE.Mesh(paperGeometry(s.w, s.h, board ? 0.0034 : 0.0008, !!of?.round), paperMat(tex))
  mesh.name = 'signed-paper'
  mesh.receiveShadow = true
  mesh.raycast = NO_RAY
  if (board) inkModel(mesh, () => false, { width: 0.0011 })
  const paper: Paper = { of: s, mesh, canvas, tex, img: null, at, bare: null, shown: -1 }
  if (of) whenWallPic(of.file, (img) => { paper.img = img; paper.shown = -1 })
  return paper
}
const LINE = newPen()
/** its picture as far as it's written: its ground, and the lines the pen's been along */
function writeOn(p: Paper, write: number) {
  if (!p.img) return
  const { how } = p.of.plan, whole = how === 'give' || how === 'photo' || write >= 1 || (how === 'press' && printed(write))
  // (no more often than there's something more of it to see)
  const step = whole ? 2 : how === 'press' ? 0 : Math.floor(write * 90) / 90
  if (step === p.shown) return
  p.shown = step
  const g = p.canvas.getContext('2d')!, { width: W, height: H } = p.canvas, [x, y, w, h] = p.at
  g.clearRect(0, 0, W, H)
  if (!whole) {
    if (!p.bare) {
      p.bare = document.createElement('canvas')
      p.bare.width = W; p.bare.height = H
      const b = p.bare.getContext('2d')!
      b.fillStyle = groundOf(p.img, p.at)
      b.fillRect(0, 0, W, H)
      b.globalCompositeOperation = 'destination-in'
      b.drawImage(p.img, x, y, w, h, 0, 0, W, H)
    }
    g.drawImage(p.bare, 0, 0)
    if (step > 0) {
      penAt(how, step, LINE)
      const { n, upright } = LINES[how], done = LINE.line, to = LINE.along + 0.02
      g.save()
      g.beginPath()
      if (upright) { g.rect(W * (1 - done / n), 0, (W * done) / n, H); g.rect(W * (1 - (done + 1) / n), 0, W / n, H * to) } else { g.rect(0, 0, W, (H * done) / n); g.rect(0, (H * done) / n, W * to, H / n) }
      g.clip()
      g.drawImage(p.img, x, y, w, h, 0, 0, W, H)
      g.restore()
    }
  } else g.drawImage(p.img, x, y, w, h, 0, 0, W, H)
  p.tex.needsUpdate = true
}
const drop = (p: Paper | null) => { if (!p) return; p.mesh.removeFromParent(); p.mesh.geometry.dispose(); p.mesh.traverse((o) => { if (o !== p.mesh) (o as THREE.Mesh).geometry?.dispose() }); (p.mesh.material as THREE.Material).dispose(); p.tex.dispose() }

const M = new THREE.Matrix4(), W = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), TIP = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
/** the pen up in their hand, and lying along the paper by its right edge */
const HELD_Q = new THREE.Quaternion().setFromUnitVectors(Y, PEN_LEANS), LAID_Q = new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(0.12, 0.06, -1).normalize())
export const SignHeld = memo(function SignHeld() {
  const root = useRef<THREE.Group>(null), pen = useRef<THREE.Mesh>(null), paper = useRef<Paper | null>(null)
  useEffect(() => {
    // (none's written till the first of them is: its programs made with the shop's)
    const c = document.createElement('canvas'); c.width = c.height = 4
    warmLater(new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), paperMat(new THREE.CanvasTexture(c))))
    return () => { drop(paper.current); paper.current = null }
  }, [])
  useCarriedFrame(() => {
    const r = root.current, s = SIGNING.now
    if (!r) return
    if (!s) { if (paper.current) { drop(paper.current); paper.current = null; r.visible = false } return }
    if (paper.current?.of !== s) { drop(paper.current); paper.current = makePaper(s); r.add(paper.current.mesh) }
    const p = paper.current!, on = signAt(s, SIGNING.clock, M)
    r.visible = on
    if (!on || !s.seat || !r.parent) return
    r.parent.updateWorldMatrix(true, false)
    s.seat.frame.updateWorldMatrix(true, false)
    W.copy(r.parent.matrixWorld).invert().multiply(s.seat.frame.matrixWorld).multiply(M).decompose(V, Q, SC)
    r.position.copy(V); r.quaternion.copy(Q); r.scale.copy(SC)
    const b = signNow(s, SIGNING.clock)
    writeOn(p, b.write)
    // (a pen lies on it, till they take it up, and is laid back on it)
    const q = pen.current
    if (!q) return
    q.visible = s.plan.how !== 'give' && s.plan.how !== 'press'
    penTip(s, b.write, TIP)
    q.position.set(-s.w * 0.36, 0.0095, s.h * 0.24).lerp(TIP, b.pen)
    q.position.y += 0.02 * Math.sin(Math.PI * b.pen)
    q.quaternion.copy(LAID_Q).slerp(HELD_Q, b.pen)
  })
  return <group ref={root} name="sign-held" visible={false}><mesh ref={pen} geometry={PEN_GEO} material={PEN_MAT} raycast={NO_RAY} /></group>
})
