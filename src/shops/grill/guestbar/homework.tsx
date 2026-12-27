// (item 1961, the owner's 「有的小學生還會帶功課來寫，會坐比較久一些」) What a primary pupil has out at their homework, on the bar before them: the exercise book open (a drawing and its
// characters on the left-hand page, the boxes on the right filled in line by line as they write them, the page turned as it's full), their pencil case beside it, the rubber. A few sets
// of them, lent to whoever's at theirs (guestbar/passing); where each part is goes by scene/people/homeworkPose, as the child's hands do.
import { memo, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PAGE_LINES, pageSeen } from '@/game/guests/homework'
import { BOOK_ON, bookSeen, CASE_ON, GRID, LINE_H, LINE_W, newSeen, PENCIL, PENCIL_ON, RUBBER_ON, WORKS } from '@/scene/people/homeworkPose'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'

/** as many at theirs at once as there are sets (a family or two in) */
const SETS = 3
const W = 1024, H = 512
type Cell = readonly [number, number, number, number]
/** the picture's cells: the printed page, the boxes empty, the boxes written, the cover; the pencil cases' cloth; plain colours */
const CELL = { print: [0, 0, 256, 356], blank: [256, 0, 256, 356], done: [512, 0, 256, 356], cover: [768, 0, 256, 356] } as const
const CLOTHS: readonly Cell[] = [[0, 360, 240, 120], [244, 360, 240, 120], [488, 360, 240, 120]]
const plain = (i: number): Cell => [736 + i * 30, 366, 20, 20]
const CREAM = plain(0), BOARD = plain(1), WHITE = plain(2), SLEEVE = plain(3), ZIP = plain(4), LEAD = plain(5), WOOD = plain(6), PAINT = plain(7), BAND = plain(8)
const PINK: Cell = [736, 400, 20, 20]
type C = CanvasRenderingContext2D
const HAND = '"Klee One", "Yuji Syuku", "BiauKai", "DFKai-SB", "Yu Mincho", serif'
/** the characters on the page, a line of each: what's seen from the bar */
const KANJI = ['火', '魚', '山', '月', '花'] as const

function paint(c: C) {
  c.fillStyle = '#fbf8ee'; c.fillRect(0, 0, W, H)
  const px = 256 / BOOK_ON.w
  const grid = ([x, y, w, h]: Cell, written: boolean) => {
    c.fillStyle = '#fdfbf3'; c.fillRect(x, y, w, h)
    const x0 = x + GRID.side * px, y0 = y + GRID.top * px, cw = LINE_W * px, ch = (LINE_H * px) / GRID.boxes
    for (let i = 0; i < PAGE_LINES; i++) for (let j = 0; j < GRID.boxes; j++) {
      const X = x0 + i * cw, Y = y0 + j * ch
      c.strokeStyle = 'rgba(96,150,110,0.45)'; c.lineWidth = 1; c.setLineDash([3, 3])
      c.beginPath(); c.moveTo(X + cw / 2, Y); c.lineTo(X + cw / 2, Y + ch); c.moveTo(X, Y + ch / 2); c.lineTo(X + cw, Y + ch / 2); c.stroke(); c.setLineDash([])
      c.strokeStyle = '#4f9a68'; c.lineWidth = 2.4; c.strokeRect(X, Y, cw, ch)
      if (!written) continue
      // (each a little different: a child's hand)
      const r = Math.sin(i * 7.3 + j * 3.1)
      c.save(); c.translate(X + cw / 2 + r * 2.4, Y + ch / 2 + 1 - r * 1.6); c.rotate(r * 0.09)
      c.font = `700 ${Math.round(ch * (0.78 + 0.08 * Math.sin(i + j * 5)))}px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillStyle = '#34343c'; c.fillText(KANJI[i], 0, 0); c.restore()
    }
  }
  grid(CELL.blank, false); grid(CELL.done, true)
  {
    // (the printed page: the lesson's picture (a hill, a fire, a fish), its big characters, a line to read)
    const [x, y, w, h] = CELL.print
    c.fillStyle = '#fdfbf3'; c.fillRect(x, y, w, h)
    c.fillStyle = '#f4a83c'; c.fillRect(x + 14, y + 14, w - 28, 34)
    c.fillStyle = '#fffdf4'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + 40 + i * 44, y + 31, 11, 0, Math.PI * 2); c.fill() }
    c.fillStyle = '#cfe9f3'; c.fillRect(x + 14, y + 58, w - 28, 128)
    c.fillStyle = '#ffd964'; c.beginPath(); c.arc(x + 196, y + 92, 18, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#7fb36a'; c.beginPath(); c.moveTo(x + 14, y + 186); c.lineTo(x + 84, y + 92); c.lineTo(x + 128, y + 144); c.lineTo(x + 166, y + 118); c.lineTo(x + 242, y + 186); c.fill()
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x + 70, y + 111); c.lineTo(x + 84, y + 92); c.lineTo(x + 99, y + 110); c.lineTo(x + 86, y + 106); c.fill()
    c.fillStyle = '#3e8fc0'; c.beginPath(); c.moveTo(x + 58, y + 164); c.quadraticCurveTo(x + 96, y + 138, x + 136, y + 164); c.lineTo(x + 156, y + 150); c.lineTo(x + 156, y + 178); c.lineTo(x + 136, y + 166); c.quadraticCurveTo(x + 96, y + 190, x + 58, y + 164); c.fill()
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + 78, y + 162, 4.5, 0, Math.PI * 2); c.fill()
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 54px ${HAND}`
    ;['火', '魚', '山'].forEach((k, i) => { c.fillStyle = '#d9473a'; c.strokeStyle = '#d9473a'; c.lineWidth = 2.5; c.strokeRect(x + 20 + i * 74, y + 200, 66, 66); c.fillText(k, x + 53 + i * 74, y + 235) })
    c.fillStyle = '#8f8a80'; for (let l = 0; l < 4; l++) for (let i = 0; i < 9 - (l === 3 ? 4 : 0); i++) c.fillRect(x + 22 + i * 24, y + 284 + l * 17, 17, 7)
  }
  {
    // (its cover: green, a white label for its name, a star for the good ones)
    const [x, y, w, h] = CELL.cover
    c.fillStyle = '#5fae8a'; c.fillRect(x, y, w, h)
    c.fillStyle = '#4c9775'; for (let i = 0; i < 9; i++) c.fillRect(x, y + i * 42, w, 5)
    c.fillStyle = '#fffdf2'; c.fillRect(x + 46, y + 40, w - 92, 176)
    c.strokeStyle = '#2f6d52'; c.lineWidth = 5; c.strokeRect(x + 46, y + 40, w - 92, 176)
    c.fillStyle = '#2d3b34'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 46px ${HAND}`
    ;['作', '業', '簿'].forEach((k, i) => c.fillText(k, x + w / 2, y + 74 + i * 54))
    c.fillStyle = '#fffdf2'; c.fillRect(x + 46, y + 262, w - 92, 40); c.fillStyle = '#2d3b34'; c.fillRect(x + 58, y + 288, w - 116, 4)
    c.fillStyle = '#ffd95a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 21; c.lineTo(x + w - 34 + r * Math.cos(a), y + 236 + r * Math.sin(a)) } c.fill()
  }
  const [red, blue, yellow] = CLOTHS
  const cloth = ([x, y, w, h]: Cell, ground: string, draw: (i: number, X: number, Y: number) => void) => {
    c.fillStyle = ground; c.fillRect(x, y, w, h)
    for (let i = 0; i < 24; i++) draw(i, x + 15 + (i % 8) * 30, y + 20 + Math.floor(i / 8) * 40)
  }
  cloth(red, '#e8697c', (i, X, Y) => { c.fillStyle = i % 2 ? '#fff3ef' : '#ffd1d6'; c.beginPath(); c.arc(X, Y, 8, 0, Math.PI * 2); c.fill() })
  cloth(blue, '#4b7fc4', (i, X, Y) => { c.fillStyle = i % 2 ? '#f6e27a' : '#e6f1fb'; c.fillRect(X - 7, Y - 7, 14, 14) })
  cloth(yellow, '#f0b93c', (i, X, Y) => { c.fillStyle = i % 2 ? '#fff6da' : '#c96f2c'; c.beginPath(); c.moveTo(X, Y - 9); c.lineTo(X + 9, Y + 8); c.lineTo(X - 9, Y + 8); c.fill() })
  const flat = ([x, y, w, h]: Cell, col: string) => { c.fillStyle = col; c.fillRect(x - 5, y - 5, w + 10, h + 10) }
  ;['#efe6cd', '#3f7f66', '#fbfaf4', '#3f62b8', '#5a4634', '#2c2c33', '#e8c594', '#2f8f6d', '#c9ced6'].forEach((col, i) => flat(plain(i), col))
  flat(PINK, '#e98390')
}

/** faces with their pictures, one buffer each */
class Faces {
  pos: number[] = []
  nrm: number[] = []
  uv: number[] = []
  /** counter-clockwise as seen from the side it faces, the picture's foot left first; `u0`..`u1`, `v0`..`v1` the part of the cell it shows (v up from its foot) */
  quad(p: readonly (readonly [number, number, number])[], [x, y, w, h]: Cell, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
    const [a, b, d] = [p[0], p[1], p[3]]
    const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize()
    const U = [u0, u1, u1, u0], V = [v0, v0, v1, v1]
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...p[i]); this.nrm.push(n.x, n.y, n.z); this.uv.push((x + w * U[i]) / W, 1 - (y + h * (1 - V[i])) / H) }
    return this
  }
  geo() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    return g
  }
}
/** half of the book, from the spine out to `side` (+1 the child's left): its page up, its cover board under it, a little wider; its edges */
function half(side: 1 | -1, page: Cell) {
  const { w, h, t } = BOOK_ON, z = h / 2, e = 0.0028, f = new Faces(), y1 = 0.0014
  const L = side > 0 ? w : 0, R = side > 0 ? 0 : -w, l = side > 0 ? w + e : 0, r = side > 0 ? 0 : -w - e, zz = z + e
  f.quad([[L, t, -z], [R, t, -z], [R, t, z], [L, t, z]], page)
  // (the board: its rim seen from over it, its outside the cover)
  f.quad([[l, y1, -zz], [r, y1, -zz], [r, y1, zz], [l, y1, zz]], BOARD)
  if (side < 0) f.quad([[r, 0, -zz], [l, 0, -zz], [l, 0, zz], [r, 0, zz]], CELL.cover)
  else f.quad([[r, 0, -zz], [l, 0, -zz], [l, 0, zz], [r, 0, zz]], BOARD)
  const out = side > 0 ? L : R, far = side > 0 ? l : r
  const wall = (a: number, b: number, X: number, Z: number, c: Cell) => {
    if (side > 0) f.quad([[X, a, -Z], [X, b, -Z], [X, b, Z], [X, a, Z]].reverse() as [number, number, number][], c)
    else f.quad([[X, a, -Z], [X, b, -Z], [X, b, Z], [X, a, Z]], c)
    const p = side > 0 ? 0 : X, q = side > 0 ? X : 0
    f.quad([[p, a, -Z], [q, a, -Z], [q, b, -Z], [p, b, -Z]].reverse() as [number, number, number][], c)
    f.quad([[p, a, Z], [q, a, Z], [q, b, Z], [p, b, Z]], c)
  }
  wall(y1, t, out, z, CREAM); wall(0, y1, far, zz, BOARD)
  return f.geo()
}
/** a leaf's half (the inner at the spine, or the outer at the inner's end): printed on its face, the boxes on its back */
function leaf(outer: boolean) {
  const { w, h } = BOOK_ON, z = h / 2, a = w / 2, d = 0.0002
  return new Faces().quad([[a, d, -z], [0, d, -z], [0, d, z], [a, d, z]], CELL.print, outer ? 0 : 0.5, outer ? 0.5 : 1)
    .quad([[0, -d, -z], [a, -d, -z], [a, -d, z], [0, -d, z]], CELL.blank, outer ? 0.5 : 0, outer ? 1 : 0.5).geo()
}
/** the pencil case (a cloth pouch, six-sided along, its zip down the top) and the rubber in its paper sleeve; from the case's place */
function kit(cloth: Cell) {
  const f = new Faces(), { w, h, l } = CASE_ON, a = w / 2, z = l / 2, S = Math.sin(CASE_ON.turn), K = Math.cos(CASE_ON.turn)
  const put = (x: number, y: number, q: number): [number, number, number] => [x * K + q * S, y, -x * S + q * K]
  const ring: [number, number][] = [[a * 0.82, 0], [a, h * 0.45], [a * 0.62, h], [-a * 0.62, h], [-a, h * 0.45], [-a * 0.82, 0]]
  for (let i = 0; i < 5; i++) { const [x0, y0] = ring[i], [x1, y1] = ring[i + 1]; f.quad([put(x0, y0, -z), put(x1, y1, -z), put(x1, y1, z), put(x0, y0, z)], cloth, i / 5, (i + 1) / 5) }
  // (its ends: a strip of three)
  for (const e of [-1, 1]) for (const [p, q] of [[0, 1], [1, 2]] as const) {
    const n = [ring[p], ring[q], ring[5 - q], ring[5 - p]].map(([x, y]) => put(x, y, z * e))
    f.quad(e > 0 ? n : [...n].reverse(), cloth, 0, 0.25)
  }
  f.quad([put(a * 0.12, h + 0.0004, -z * 0.92), put(-a * 0.12, h + 0.0004, -z * 0.92), put(-a * 0.12, h + 0.0004, z * 0.92), put(a * 0.12, h + 0.0004, z * 0.92)], ZIP)
  // (the rubber, where it lies from the case)
  const bx = RUBBER_ON.x - CASE_ON.x, bz = RUBBER_ON.z - CASE_ON.z, s = Math.sin(RUBBER_ON.turn), k = Math.cos(RUBBER_ON.turn)
  const at = (x: number, y: number, q: number): [number, number, number] => [bx + x * k + q * s, y, bz - x * s + q * k]
  const box = (x0: number, x1: number, hy: number, hz: number, c: Cell) => {
    f.quad([at(x1, hy, -hz), at(x0, hy, -hz), at(x0, hy, hz), at(x1, hy, hz)], c)
    f.quad([at(x0, 0, -hz), at(x0, hy, -hz), at(x1, hy, -hz), at(x1, 0, -hz)], c).quad([at(x1, 0, hz), at(x1, hy, hz), at(x0, hy, hz), at(x0, 0, hz)], c)
    f.quad([at(x0, 0, hz), at(x0, hy, hz), at(x0, hy, -hz), at(x0, 0, -hz)], c).quad([at(x1, 0, -hz), at(x1, hy, -hz), at(x1, hy, hz), at(x1, 0, hz)], c)
  }
  box(-0.017, -0.004, 0.0095, 0.0075, WHITE); box(-0.004, 0.017, 0.0105, 0.0083, SLEEVE)
  return f.geo()
}
/** the pencil lying on the page: six-sided, its lead, its cut wood, its paint, its band and its rubber, each a length of the plain colours */
function pencil() {
  const f = new Faces(), k = PENCIL_ON.k, r = PENCIL.r * k, z = (PENCIL.l * k) / 2, S = Math.sin(PENCIL_ON.turn), K = Math.cos(PENCIL_ON.turn), y0 = BOOK_ON.t + 0.0004 + r * 0.87
  const ring = (at: number, a: number) => Array.from({ length: 6 }, (_, i): [number, number, number] => { const t = (i / 6) * Math.PI * 2, x = Math.cos(t) * a, y = Math.sin(t) * a; return [PENCIL_ON.x + x * K + at * S, y0 + y, PENCIL_ON.z - x * S + at * K] })
  const run: [number, number, Cell][] = [[0.0006, 0, LEAD], [r * 0.3, 0.007, WOOD], [r, 0.024, PAINT], [r, PENCIL.l - 0.024, BAND], [r, PENCIL.l - 0.014, PINK]]
  run.forEach(([a, at, c], n) => {
    const next = run[n + 1], p = ring(-z + at * k, a), q = ring(next ? -z + next[1] * k : z, next ? next[0] : r)
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; f.quad([p[i], q[i], q[j], p[j]].reverse() as [number, number, number][], c) }
  })
  const e = ring(z, r); f.quad([e[0], e[1], e[2], e[3]], PINK).quad([e[0], e[3], e[4], e[5]], PINK)
  return f.geo()
}
/** the lines written so far: a strip of the written page each, as long as it's got */
function lines() {
  const f = new Faces(), y = BOOK_ON.t + 0.0003, top = BOOK_ON.h / 2 - GRID.top
  for (let i = 0; i < PAGE_LINES; i++) { const x = -(BOOK_ON.w - GRID.side) + i * LINE_W; f.quad([[x + LINE_W, y, top], [x, y, top], [x, y, top], [x + LINE_W, y, top]], CELL.done) }
  const g = f.geo(), N = g.attributes.normal as THREE.BufferAttribute
  // (up, as the page: begun with no height, their corners don't say which way they face, and they'd be drawn black)
  for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0)
  g.computeBoundingSphere(); g.boundingSphere!.set(new THREE.Vector3(-BOOK_ON.w / 2, y, 0), BOOK_ON.h)
  return g
}
/** `seen` lines of the page there (0 to PAGE_LINES), as pictured */
function writeTo(g: THREE.BufferGeometry, seen: number) {
  const P = g.attributes.position as THREE.BufferAttribute, T = g.attributes.uv as THREE.BufferAttribute
  const top = BOOK_ON.h / 2 - GRID.top, [cx, cy, cw, ch] = CELL.done
  for (let i = 0; i < PAGE_LINES; i++) {
    const k = Math.max(0, Math.min(1, seen - i)), z1 = top - k * LINE_H, x0 = -(BOOK_ON.w - GRID.side) + i * LINE_W, x1 = x0 + LINE_W
    // (as Faces.quad has its six corners: the foot's left (their left is +x) and right, the top's right; the foot's left, the top's right and left)
    const X = [x1, x0, x0, x1, x0, x1], Z = [z1, z1, top, z1, top, top]
    for (let n = 0; n < 6; n++) {
      const v = i * 6 + n
      P.setXYZ(v, X[n], BOOK_ON.t + 0.0003, Z[n])
      T.setXY(v, (cx + (cw * (BOOK_ON.w + X[n] < 0 ? 0 : -X[n] / BOOK_ON.w > 1 ? 0 : 1 + X[n] / BOOK_ON.w))) / W, 1 - (cy + (ch * (BOOK_ON.h / 2 - Z[n])) / BOOK_ON.h) / H)
    }
  }
  P.needsUpdate = true; T.needsUpdate = true
}

/** (made once for the page, the first time they're wanted) */
let MADE: { mat: THREE.MeshToonMaterial; left: THREE.BufferGeometry; right: THREE.BufferGeometry; inner: THREE.BufferGeometry; outer: THREE.BufferGeometry; kits: THREE.BufferGeometry[]; pencil: THREE.BufferGeometry } | null = null
function made() {
  if (MADE) return MADE
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  paint(cv.getContext('2d')!)
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  return (MADE = { mat: new THREE.MeshToonMaterial({ map }), left: half(1, CELL.print), right: half(-1, CELL.blank), inner: leaf(false), outer: leaf(true), kits: CLOTHS.map(kit), pencil: pencil() })
}
type Set3 = { root: THREE.Group; book: THREE.Group; left: THREE.Group; right: THREE.Group; inner: THREE.Group; outer: THREE.Group; kit: THREE.Group; kits: THREE.Mesh[]; pencil: THREE.Object3D; ink: THREE.BufferGeometry; seen: number; who: number }
function newSet(): Set3 {
  const m = made(), mesh = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, m.mat); o.raycast = () => {}; o.receiveShadow = true; return o }
  const root = new THREE.Group(), book = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group(), inner = new THREE.Group(), outer = new THREE.Group(), kitG = new THREE.Group()
  const inked = new THREE.Group(), ink = lines(), written = mesh(ink)
  root.name = 'Homework'
  written.userData.inked = inner.userData.inked = true
  // (the right half hinged at the pages' plane, shutting over onto the left)
  right.position.y = BOOK_ON.t + 0.0002
  const r = mesh(m.right), pg = written; r.position.y = pg.position.y = -BOOK_ON.t
  right.add(r, pg)
  inner.position.y = BOOK_ON.t + 0.0008; outer.position.x = BOOK_ON.w / 2
  const a = mesh(m.inner), b = mesh(m.outer); a.userData.inked = b.userData.inked = true
  inner.add(a, outer); outer.add(b)
  const pen = new THREE.Group(); pen.add(mesh(m.pencil)); pen.visible = false
  left.add(mesh(m.left))
  book.add(left, right, inner, pen)
  const kits = m.kits.map((g) => { const o = mesh(g); o.visible = false; kitG.add(o); return o })
  inked.add(book, kitG); root.add(inked)
  inkModel(inked, undefined, { width: 0.0026, weld: true })
  root.visible = false
  return { root, book, left, right, inner, outer, kit: kitG, kits, pencil: pen, ink, seen: -1, who: -1 }
}

const SEEN = newSeen(), UP = new THREE.Vector3(), BASIS = new THREE.Matrix4(), IN = new THREE.Matrix4(), SIZE = new THREE.Vector3()
/** the sets, each at the place of a child who's at theirs: drawn only while they are */
export const HomeworkOnBar = memo(function HomeworkOnBar() {
  const sets = useMemo(() => Array.from({ length: SETS }, newSet), [])
  const top = useRef<THREE.Group>(null)
  useMemo(() => {
    // (a set's shaders made with the rest at load: scene/render/Prewarm)
    const m = made(), g = new THREE.Group()
    g.add(new THREE.Mesh(m.left, m.mat))
    warmLater(g)
  }, [])
  useFrame(() => {
    for (const s of sets) if (s.who >= 0 && !WORKS.has(s.who)) { s.who = -1; s.root.visible = false }
    if (!WORKS.size) return
    for (const id of WORKS.keys()) {
      let mine: Set3 | undefined, spare: Set3 | undefined
      for (const s of sets) { if (s.who === id) mine = s; else if (s.who < 0) spare ??= s }
      if (!mine && spare) {
        mine = spare
        mine.who = id; mine.seen = -1
        for (let i = 0; i < mine.kits.length; i++) mine.kits[i].visible = i === id % mine.kits.length
      }
    }
    for (const s of sets) {
      const w = s.who >= 0 ? WORKS.get(s.who) : undefined
      if (!w || !top.current) continue
      const b = bookSeen(w.h, SEEN)
      s.root.visible = b.on
      if (!b.on) continue
      // (the place's frame: +x their left, y up, +z away from them; in the parent's)
      BASIS.makeBasis(w.along, UP.set(0, w.s, 0), w.lay).setPosition(w.mid)
      IN.copy(top.current.matrixWorld).invert().multiply(BASIS)
      IN.decompose(s.root.position, s.root.quaternion, SIZE)
      // (folded over, its left half under its right; turned over about the middle of that, up off the bar as it goes, the next page on top from half way)
      const a = b.over * Math.PI, lean = a < Math.PI / 2 ? -a : Math.PI - a, half = BOOK_ON.w / 2
      s.book.position.set(b.x - half * (1 - Math.cos(lean)), b.y + half * (Math.sin(lean) + Math.abs(Math.sin(lean))), b.z)
      s.book.rotation.set(-b.tilt, 0, lean)
      s.left.rotation.z = b.one ? Math.PI : 0
      s.right.rotation.z = -b.shut * Math.PI
      const turning = b.leaf > 0 || b.tip > 0
      s.inner.visible = turning
      if (turning) { s.inner.rotation.z = b.leaf * Math.PI; s.outer.rotation.z = b.tip }
      s.pencil.visible = b.pencil && !w.held
      s.kit.visible = b.box > 0.02
      s.kit.position.set(CASE_ON.x + 0.035 * (1 - b.box), -0.16 * (1 - b.box), CASE_ON.z - 0.3 * (1 - b.box))
      const seen = b.over > 0.5 ? 0 : pageSeen(w.h)
      if (Math.abs(seen - s.seen) > 0.012 || (seen === 0 && s.seen !== 0)) { s.seen = seen; writeTo(s.ink, seen) }
    }
  })
  return <group ref={top}>{sets.map((s, i) => <primitive key={i} object={s.root} />)}</group>
})
