import { memo, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inkTogether } from '@/scene/render/inkHull'
import { CORK_NOTES, noteSize, paintWallSigns, SIGNS_GROW, SIGNS_PIVOT, SIGNS_PX, WALL_LEDGE, WALL_PIECES, WALL_SIGNS, type WallPiece } from '@/shops/grill/decor/wallPhotos'
import { NOTE_PX, NOTES, NOTES_PX, VISITORS_PX, whenWallPic } from '@/shops/grill/decor/wallPics'
import { signTexture } from '@/scene/props/signFont'
import { FAME_BY, type FameId } from '@/data/wallFame'
import { isUp, type Wall } from '@/game/play/wallFame'
import { swayAt } from '@/game/play/wallHang'
import { tick } from '@/scene/kit/speed'
import { useWall, useWallCarry, useWallSway } from '@/ui/kit/wallFameStore'
import { nameOver, ROOM_K } from '@/shops/grill/bar'
import { useEditSel } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { WALL_HANDS, type HeldPiece } from '@/shops/grill/guestbar/wallHands'
import { cordFaces, facesGeometry, framedFaces } from './framedPicture'
import { WallGlass, WallMarks, WallShade } from './wallShade'

/**
 * The corner by the way in where the visitors have left their mark (item 295, the owner's, 2026-11-17: 「靠近玄關的門處牆壁會有些美食家的簽名及
 * 留言板+照片」): on the plaster over the shoe cupboard, past the shrine's shelf, short of the doorway. Every piece its own, movable on its own
 * in the editor and all one group (item 402, the owner's 「物件要拆細、拆散 然後再group」; edit.ts's grp-signwall). Laid out to a design (item
 * 409, the owner's 「玄關門口的塗鴉簽名牆太亂了，還是拿掉，至於簽名板可以留 但要用有設計感的方式編排」「簽名板太像了」: item 406 had taped
 * everything up at its own slant and item 405 scribbled the plaster all over round it, the plaster's writing now gone): a display ledge across
 * the middle (WALL_LEDGE), the four Japanese boards standing on it leaning back on the wall, the photographs over them in line, the Western
 * three in a column by the door, the cork board with its notes pinned on it under the ledge (wallPhotos' WALL_PIECES, CORK_NOTES). `end` the
 * wall's end by the way in: each placed back from it (the switches 1.2 to 1.4 back; the exit sign 0.42 to 0.82 back, from 1.8 up; the
 * shrine's shelf ends 1.27 back, from 1.46 up; the doorway's front starts 0.26 back). Their pictures one canvas, one material (seen through
 * where a paper's cut); the still ones merged into one draw by the room's merge (userData.worldMerge), one taken out as it's moved.
 */
let SIGNS_ZH = true
const SIGNS_TEX = signTexture(WALL_SIGNS.size[0] * SIGNS_PX, WALL_SIGNS.size[1] * SIGNS_PX, (g) => paintWallSigns(g, SIGNS_ZH))
// (fine handwriting: kept at up to twice the machine's cap (scene/textureCap))
if (SIGNS_TEX) SIGNS_TEX.userData.capScale = 2
/** (item 1880) the canvas painted again: the photographs' and the signed boards' file in, the page's language another */
function repaintSigns() {
  if (!SIGNS_TEX) return
  paintWallSigns((SIGNS_TEX.image as HTMLCanvasElement).getContext('2d')!, SIGNS_ZH)
  SIGNS_TEX.needsUpdate = true
}
whenWallPic('pieces', repaintSigns)
const SIGNS_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: SIGNS_TEX, alphaTest: 0.5 })
/** (item 1925) what's come to hang round them (wallPhotos' `sheet`), drawn straight from its file (never painted on again, no words in it that go with the
 * page's language): nothing of it seen till that's in (an empty picture is see-through, and what's see-through is cut) */
const VISITORS_TEX = new THREE.Texture()
VISITORS_TEX.colorSpace = THREE.SRGBColorSpace
whenWallPic('visitors', (img) => { VISITORS_TEX.image = img; VISITORS_TEX.needsUpdate = true })
const VISITORS_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: VISITORS_TEX, alphaTest: 0.5 })
/** (item 1925's second step) the cork board's notes, straight from their file too: the one in the page's language, the other never asked for unless the page
 * turns to it (they were painted on the canvas above, all sixteen in one typeface) */
const NOTES_TEX = new THREE.Texture()
NOTES_TEX.colorSpace = THREE.SRGBColorSpace
const NOTES_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: NOTES_TEX, alphaTest: 0.5 })
const noteFile = () => (SIGNS_ZH ? 'notes' : 'notesJa')
function notesIn() {
  const file = noteFile()
  whenWallPic(file, (img) => { if (file === noteFile() && NOTES_TEX.image !== img) { NOTES_TEX.image = img; NOTES_TEX.needsUpdate = true } })
}
/** each sheet's size in its places' millimetres (the notes': their own pixels) */
const SHEETS = { signs: WALL_SIGNS.size, visitors: [VISITORS_PX[0] / 2, VISITORS_PX[1] / 2], notes: NOTES_PX }
type Sheet = keyof typeof SHEETS
const signUV = ([x, y, w, h]: readonly number[], sheet: Sheet = 'signs') => { const [W, H] = SHEETS[sheet]; return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H] }
/** a board off the wall about its middle: its back at the wall's face, its front `t` out into the room (-x), its picture's size (a millimetre
 * a unit) along the wall (z: its left toward the wall's far end) and up; its face its picture, its edges their swatch */
function plaqueGeometry(rect: number[], edge: number[], t: number, size?: [number, number], sheet?: Sheet, curl = 0) {
  const w = (size?.[0] ?? rect[2]) / 1000, h = (size?.[1] ?? rect[3]) / 1000
  const [u0, v0, u1, v1] = signUV(rect, sheet), [e0, f0, e1, f1] = signUV(edge, sheet)
  const xb = 0, xf = -t, za = -w / 2, zb = w / 2, ya = -h / 2, yb = h / 2
  const E = [[e0, f0], [e1, f0], [e1, f1], [e0, f1]]
  if (curl) {
    // (item 1925: a thin paper held at its top, its foot come off the wall in a curve, five rows down it; lit as if it hung flat: the light's few steps
    // broke across it in a hard line)
    const n = 5, X = (k: number) => (curl / 1000) * (k / n) ** 2, Y = (k: number) => yb - (h * k) / n, row = Array.from({ length: n }, (_, k) => k)
    const g = facesGeometry([
      ...row.map((k) => ({ p: [[xf - X(k + 1), Y(k + 1), za], [xf - X(k + 1), Y(k + 1), zb], [xf - X(k), Y(k), zb], [xf - X(k), Y(k), za]], uv: [[u0, v1 - ((v1 - v0) * (k + 1)) / n], [u1, v1 - ((v1 - v0) * (k + 1)) / n], [u1, v1 - ((v1 - v0) * k) / n], [u0, v1 - ((v1 - v0) * k) / n]] })),
      ...row.map((k) => ({ p: [[-X(k + 1), Y(k + 1), za], [xf - X(k + 1), Y(k + 1), za], [xf - X(k), Y(k), za], [-X(k), Y(k), za]], uv: E })),
      ...row.map((k) => ({ p: [[xf - X(k + 1), Y(k + 1), zb], [-X(k + 1), Y(k + 1), zb], [-X(k), Y(k), zb], [xf - X(k), Y(k), zb]], uv: E })),
    ])
    const N = g.getAttribute('normal')
    for (let i = 0; i < n * 4; i++) N.setXYZ(i, -1, 0, 0)
    return g
  }
  return facesGeometry([
    { p: [[xf, ya, za], [xf, ya, zb], [xf, yb, zb], [xf, yb, za]], uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] },
    { p: [[xb, ya, za], [xf, ya, za], [xf, yb, za], [xb, yb, za]], uv: E },
    { p: [[xf, ya, zb], [xb, ya, zb], [xb, yb, zb], [xf, yb, zb]], uv: E },
    { p: [[xf, yb, za], [xf, yb, zb], [xb, yb, zb], [xb, yb, za]], uv: E },
    { p: [[xb, ya, za], [xb, ya, zb], [xf, ya, zb], [xf, ya, za]], uv: E },
  ])
}
/** (item 1880) a framed photograph (framedPicture's framedFaces), its sides the wood's swatch */
function frameGeometry(p: WallPiece) {
  const [rail] = p.frame!, [e0, f0, e1, f1] = signUV(p.edge), E = [[e0, f0], [e1, f0], [e1, f1], [e0, f1]]
  const f = framedFaces(p.rect[2] / 1000, p.rect[3] / 1000, p.t, rail / 1000, signUV(p.rect))
  return facesGeometry([...f.face, ...f.sides.map((q) => ({ p: q.p, uv: E }))])
}
/** a paper about its middle, flat on what it's pinned to (its picture as cut: see-through round it); the yellow note's corner (its picture's
 * (48, 25)-(32, 41) fold, from its middle in millimetres) turned up off the board, its tip 6 mm out */
function paperGeometry(rect: readonly number[], curl = false) {
  const wide = rect[2] / NOTE_PX, tall = rect[3] / NOTE_PX, w = wide / 1000, h = tall / 1000
  const [u0, v0, u1, v1] = signUV(rect, 'notes')
  // (a point on the paper from its middle in its picture's millimetres (y down) to its place and its picture's)
  const P = (mx: number, my: number, out = 0) => [-out, -my / 1000, mx / 1000]
  const U = (mx: number, my: number) => [u0 + (mx / 1000 / w + 0.5) * (u1 - u0), v1 - (my / 1000 / h + 0.5) * (v1 - v0)]
  const hw = wide / 2, hh = tall / 2
  if (!curl) return facesGeometry([{ p: [P(-hw, hh), P(hw, hh), P(hw, -hh), P(-hw, -hh)], uv: [U(-hw, hh), U(hw, hh), U(hw, -hh), U(-hw, -hh)] }])
  // (the note with its lower right corner cut along the fold, and the flap folded back over it, its tip lifted)
  const outline = [[-hw, -hh], [hw, -hh], [hw, 25], [32, hh], [-hw, hh]]
  const tris: { p: number[][]; uv: number[][] }[] = []
  // (its outline in a ladder of triangles from its first corner, its own picture laid on each)
  for (let i = 1; i < outline.length - 1; i++) {
    const q = [outline[0], outline[i + 1], outline[i]]
    tris.push({ p: q.map(([x, y]) => P(x, y)), uv: q.map(([x, y]) => U(x, y)) })
  }
  tris.push({ p: [P(48, 25), P(36, 27, 0.006), P(32, 41)], uv: [U(48, 25), U(36, 27), U(32, 41)] })
  return facesGeometry([], tris)
}
/** a pushpin's head: an octagon 11 mm across standing 6 mm out, its top the shine of its colour (WALL_SIGNS.pins[k]), its sides its rim;
 * its top closed across in a ladder (no fan into a middle) */
const PIN_GEOS: THREE.BufferGeometry[] = [], BRASS = 4
function pinGeometry(k: number) {
  if (PIN_GEOS[k]) return PIN_GEOS[k]
  // (item 1880: k 4 a brass one, a drawing pin's or a nail's: smaller)
  const [x, y, w, h] = WALL_SIGNS.pins[k] ?? WALL_SIGNS.brass, [W, H] = WALL_SIGNS.size
  const R = k === BRASS ? 0.0036 : 0.0056, out = k === BRASS ? 0.0046 : 0.006
  const ring = (xx: number) => Array.from({ length: 8 }, (_, i) => [xx, Math.sin((i * Math.PI) / 4) * R, Math.cos((i * Math.PI) / 4) * R])
  const top = ring(-out), foot = ring(0)
  const tuv = Array.from({ length: 8 }, (_, i) => [(x + w / 2 + Math.cos((i * Math.PI) / 4) * w * 0.48) / W, 1 - (y + h / 2 - Math.sin((i * Math.PI) / 4) * h * 0.48) / H])
  const rim = [(x + w * 0.94) / W, 1 - (y + h / 2) / H]
  const quads = Array.from({ length: 8 }, (_, i) => { const j = (i + 1) % 8; return { p: [foot[i], foot[j], top[j], top[i]], uv: [rim, rim, rim, rim] } })
  const L = [[0, 1, 7], [1, 2, 6], [1, 6, 7], [2, 3, 5], [2, 5, 6], [3, 4, 5]]
  PIN_GEOS[k] = facesGeometry(quads, L.map((t) => ({ p: t.map((i) => top[i]), uv: t.map((i) => tuv[i]) })))
  return PIN_GEOS[k]
}
/** a strip of washi tape `len` long, 18 mm wide, its picture one of the tapes */
function tapeGeometry(k: number, len: number) {
  const [u0, v0, u1, v1] = signUV(WALL_SIGNS.tapes[k]), w = 0.018
  return facesGeometry([{ p: [[0, -w / 2, -len / 2], [0, -w / 2, len / 2], [0, w / 2, len / 2], [0, w / 2, -len / 2]], uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] }])
}
/** a round board (丸色紙, item 409) about its middle: its back at the wall's face, its front `t` out; its face its picture's square's circle
 * (24 round, closed across in a ladder: no fan into a middle), its rim its swatch */
function roundGeometry(rect: number[], edge: number[], t: number, sheet?: Sheet) {
  const R = rect[2] / 2000, n = 24
  const [u0, v0, u1, v1] = signUV(rect, sheet), [e0, f0, e1, f1] = signUV(edge, sheet)
  // (round it from the picture's right (z +, toward the door), up first: z = R cos a, y = R sin a)
  const ring = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)])
  const at = (k: number, x: number) => [x, ring[k][1] * R, ring[k][0] * R]
  const uv = (k: number) => [u0 + (ring[k][0] * 0.5 + 0.5) * (u1 - u0), v0 + (ring[k][1] * 0.5 + 0.5) * (v1 - v0)]
  const E = [[e0, f0], [e1, f0], [e1, f1], [e0, f1]]
  const quads: { p: number[][]; uv: number[][] }[] = []
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; quads.push({ p: [at(k, -t), at(k, 0), at(j, 0), at(j, -t)], uv: E }) }
  const tris: { p: number[][]; uv: number[][] }[] = []
  const tri = (a: number, b: number, c: number) => tris.push({ p: [at(a, -t), at(b, -t), at(c, -t)], uv: [uv(a), uv(b), uv(c)] })
  tri(0, 1, n - 1)
  let lo = 1, hi = n - 1
  while (hi - lo > 2) { tri(lo, lo + 1, hi - 1); tri(lo, hi - 1, hi); lo++; hi-- }
  if (hi - lo === 2) tri(lo, lo + 1, hi)
  return facesGeometry(quads, tris)
}
/** the display ledge (item 409) `len` long about its middle: its section an L run along the wall (the shelf, its lip standing up along its
 * front), its back against the wall (no face there), its ends closed; the frames' dark wood */
function ledgeGeometry(len: number) {
  const { deep: D, thick: T, lip: L, lipUp: H } = WALL_LEDGE
  const [e0, f0, e1, f1] = signUV(WALL_SIGNS.wood)
  const E = [[e0, f0], [e1, f0], [e1, f1], [e0, f1]]
  const za = -len / 2, zb = len / 2
  // (round its section from the wall's foot: under it, its front, the lip's top, the lip's back, the shelf's top)
  const S = [[0, -T], [-D, -T], [-D, H], [-D + L, H], [-D + L, 0], [0, 0]]
  const quads: { p: number[][]; uv: number[][] }[] = []
  for (let i = 0; i < S.length - 1; i++) {
    const [x0, y0] = S[i], [x1, y1] = S[i + 1]
    quads.push({ p: [[x0, y0, zb], [x1, y1, zb], [x1, y1, za], [x0, y0, za]], uv: E })
  }
  // (its ends: the shelf's and the lip's)
  for (const [z, sd] of [[zb, 1], [za, -1]] as const) {
    for (const [x0, y0, x1, y1] of [[-D, -T, 0, 0], [-D, 0, -D + L, H]]) {
      const q = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]
      quads.push({ p: sd > 0 ? q : [q[0], q[3], q[2], q[1]], uv: E })
    }
  }
  return facesGeometry(quads)
}
/**
 * How far back from the wall's end a piece stands, in the signs' own units (DiningRoom draws them all ROOM_K the size from that end): its
 * `back`, or, a piece whose place is the wall's own (`wall`: the cork board under the shrine's shelf, the shelf where it was on the wall),
 * its `back` in the wall's units (item 1112: drawn in toward the door with the rest by item 1096, the cork board went over the two light
 * switches by the way in, out from under the shelf)
 */
const alongOf = (p: WallPiece) => (p.wall ? p.back / ROOM_K : p.back)
/** where a board standing on the ledge goes (item 409): its foot's front against the ledge's lip, its top's back 1.5 mm off the wall, so it
 * leans back the room between over its height; its back's middle then, and how far it leans */
function leanOn(p: WallPiece) {
  const h = p.rect[3] / 1000, { up, deep, lip } = WALL_LEDGE
  const th = Math.asin(Math.min(0.5, (deep - lip - 0.002 - p.t) / h)), s = Math.sin(th), c = Math.cos(th)
  return { x: -0.0015 - (h / 2) * s, y: up + 0.0005 + (h / 2) * c, th }
}
const DEG2 = Math.PI / 180
/** what the pointer says over the ledge and the cork board, and with nothing on them yet (item 2034) */
const LEDGE_SAYS = ['【簽名牆】', '名人簽的、客人送的，一件一件掛上來'] as const, LEDGE_BARE = '還沒有人簽，名人來過會留下一張', CORK_BARE = '還沒有人留言，吃得開心的客人會留一張'
/** (item 2034) a piece's own line with the day it came under it */
const dated = (hint: string, day: number | null | undefined) => (typeof day === 'number' ? `${hint}｜第 ${day} 天` : hint)
/** a mesh of the wall's: its own geometry, the wall's picture, in the room's merge while it stands still */
function signMesh(geo: THREE.BufferGeometry, mat: THREE.Material = SIGNS_MAT, ink = false) {
  const m = new THREE.Mesh(geo, mat)
  m.receiveShadow = true
  m.userData.worldMerge = true
  const g = new THREE.Group()
  g.add(m)
  if (ink) { const k = inkTogether([m], { width: 0.0012, weld: true }); if (k) g.add(k) }
  return g
}
/** (item 2034) a piece on its way to the wall in the owner's hands: drawn where those have it (guestbar/wallRound), not where it's to hang; hung, back at its place */
function InHand({ id, obj, size }: { id: FameId; obj: THREE.Object3D; size: readonly [number, number] }) {
  const [w, h] = size
  useLayoutEffect(() => {
    // (not seen till he has it up)
    obj.visible = false
    const held: HeldPiece = {
      size: [w, h],
      rest: (m) => {
        const p = obj.parent
        m.compose(obj.position, obj.quaternion, obj.scale)
        if (p) { p.updateWorldMatrix(true, false); m.premultiply(p.matrixWorld) }
        return m
      },
      put: (m) => {
        const p = obj.parent
        obj.visible = !!m
        if (!m || !p) return
        p.updateWorldMatrix(true, false)
        obj.matrixAutoUpdate = false
        obj.matrix.copy(p.matrixWorld).invert().multiply(m)
        obj.matrixWorldNeedsUpdate = true
      },
    }
    WALL_HANDS.set(id, held)
    return () => {
      if (WALL_HANDS.get(id) === held) WALL_HANDS.delete(id)
      obj.visible = true
      obj.matrixAutoUpdate = true
      obj.updateMatrix()
      obj.matrixWorldNeedsUpdate = true
    }
  }, [id, obj, w, h])
  return null
}
const SWUNG = new THREE.Matrix4()
/** (item 2034) just hung, it sways a little and comes to rest: about its nail, its top's middle (`up` over its own); one stood on the ledge rocks back against the wall on its foot */
function Swaying({ obj, up, lean }: { obj: THREE.Object3D; up: number; lean: boolean }) {
  const t = useRef(0)
  useFrame((_, delta) => {
    t.current += tick(delta)
    const a = swayAt(t.current)
    obj.matrixAutoUpdate = false
    obj.matrix.compose(obj.position, obj.quaternion, obj.scale).multiply(SWUNG.makeTranslation(0, lean ? -up : up, 0))
      .multiply(lean ? SWUNG.makeRotationZ(Math.abs(a) * 0.8) : SWUNG.makeRotationX(a)).multiply(SWUNG.makeTranslation(0, lean ? up : -up, 0))
    obj.matrixWorldNeedsUpdate = true
  })
  useLayoutEffect(() => () => { obj.matrixAutoUpdate = true; obj.updateMatrix(); obj.matrixWorldNeedsUpdate = true }, [obj])
  return null
}
/** how a piece is just now (item 2034): in the owner's hands, just hung by him and swaying, or on the wall as ever */
type HungAs = 'held' | 'sways' | undefined
/** one piece on the wall: its board (and its ink), its tape; `day`, the day it came (item 2034); `says`, another line than its own; `as`, on its way there or just hung */
const WallPieceView = memo(function WallPieceView({ p, end, day, says, as }: { p: WallPiece; end: number; day?: number | null; says?: string; as?: HungAs }) {
  const obj = useMemo(() => {
    const g = new THREE.Group()
    g.add(signMesh(p.round ? roundGeometry(p.rect, p.edge, p.t, p.sheet) : p.frame ? frameGeometry(p) : plaqueGeometry(p.rect, p.edge, p.t, p.size, p.sheet, p.curl), p.sheet ? VISITORS_MAT : SIGNS_MAT, true))
    // (its tape: over its two top corners, at a slant across each, or one strip across its top's middle)
    const w = p.rect[2] / 1000, h = p.rect[3] / 1000, x = -p.t - 0.0004
    if (p.hold === 'tape') {
      for (const sd of [-1, 1]) {
        const t = signMesh(tapeGeometry(p.tape ?? 0, 0.05))
        t.position.set(x, h / 2 - 0.004, sd * (w / 2 - 0.008))
        t.rotation.x = sd * 38 * DEG2
        g.add(t)
      }
    } else if (p.hold === 'tape1') {
      const t = signMesh(tapeGeometry(p.tape ?? 0, 0.045))
      t.position.set(x, h / 2, 0)
      t.rotation.x = 4 * DEG2
      g.add(t)
    } else if (p.hold === 'pins') {
      // (item 1880: the card held by a brass pin in each top corner)
      for (const sd of [-1, 1]) { const n = signMesh(pinGeometry(BRASS)); n.position.set(-p.t, h / 2 - 0.007, sd * (w / 2 - 0.007)); g.add(n) }
    } else if (p.hold === 'pin') {
      // (item 1925: one pushpin through its top)
      const n = signMesh(pinGeometry(p.tape ?? 0)); n.position.set(-p.t, h / 2 - 0.009, 0); g.add(n)
    } else if (p.hold === 'nail' || p.hold === 'cord') {
      // (its nail over its middle, its ring's two legs or its cord down from it to its top edge)
      const [half, up, thick] = p.hold === 'nail' ? [0.012, 0.0105, 0.0016] : [w * 0.3, 0.034, 0.0026], [c0, d0, c1, d1] = signUV(p.hold === 'nail' ? WALL_SIGNS.brass : WALL_SIGNS.cord)
      const cord = signMesh(facesGeometry(cordFaces(half, up, thick, 0.0025, [[c0, d0], [c1, d0], [c1, d1], [c0, d1]])))
      cord.position.y = h / 2
      const n = signMesh(pinGeometry(BRASS))
      n.position.set(0.001, h / 2 + up, 0)
      g.add(cord, n)
    }
    return g
  }, [p])
  useEffect(() => () => obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !PIN_GEOS.includes(m.geometry)) m.geometry.dispose() }), [obj])
  // (standing on the ledge, leaning back on the wall (item 409); or flat on the wall at its slant)
  const at = p.lean ? leanOn(p) : null
  // (item 1880: its shade on the wall: a frame's and a board's deeper than a card's; one leant on the ledge, up the wall behind it; the glass over a photograph)
  const w = (p.size?.[0] ?? p.rect[2]) / 1000, h = (p.size?.[1] ?? p.rect[3]) / 1000, thin = p.t < 0.004 && !at
  // (item 1925: how far off the wall its back is; a sticker on the plaster itself)
  const off = p.stuck ? 0.0014 : 0.004 + p.layer * 0.003, [title, hint] = p.tip ?? LEDGE_SAYS
  return (
    <Movable id={p.id} label={p.label}>
      {as === 'held' && <InHand id={p.id as FameId} obj={obj} size={[w, h]} />}
      {as === 'sways' && <Swaying obj={obj} up={h / 2} lean={!!at} />}
      {as !== 'held' && <group position={at ? [-0.0012, WALL_LEDGE.up + h / 2 + 0.004, end - alongOf(p)] : [-0.001, p.up, end - alongOf(p)]} rotation-x={at ? 0 : p.tilt * DEG2}>
        {/* (item 1925: a little round mat's as close under it as a card's, in from its corners so the disc covers them) */}
        {!p.stuck && <WallShade w={p.round ? w * (thin ? 0.72 : 0.86) : w} h={p.round ? h * (thin ? 0.72 : 0.86) : h} soft={p.round ? thin ? 0.014 : 0.034 : thin ? 0.006 : at ? 0.016 : 0.012} drop={p.curl ? 0.006 : thin ? 0.0025 : 0.006} side={at ? 0.004 : 0.002} faint={thin || !!at} />}
        {p.frame && <WallGlass x={-0.003 - p.layer * 0.003 - p.t * 0.6} w={w - 0.002 * p.frame[0]} h={h - 0.002 * p.frame[0]} />}
        {/* (item 1925: a laminated page's own shine) */}
        {p.gloss && <WallGlass x={0.001 - off - p.t - 0.0008} w={w - 0.004} h={h - 0.004} />}
      </group>}
      <primitive object={obj} position={at ? [at.x, at.y, end - alongOf(p)] : [-off, p.up, end - alongOf(p)]}
        rotation={at ? [0, 0, -at.th] : [p.tilt * DEG2, 0, 0]} {...nameOver(title, dated(says ?? hint, day))} />
    </Movable>
  )
})
/** the display ledge (item 409), a hair off the wall; `bare`: nothing's hung by it yet */
const LedgeView = memo(function LedgeView({ end, bare }: { end: number; bare: boolean }) {
  const L = WALL_LEDGE
  const obj = useMemo(() => {
    const g = new THREE.Group()
    g.add(signMesh(ledgeGeometry(L.back1 - L.back0), SIGNS_MAT, true))
    return g
  }, [L])
  useEffect(() => () => obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose() }), [obj])
  return (
    <Movable id={L.id} label={L.label}>
      <group position={[-0.0012, L.up - L.thick / 2, end - (L.back0 + L.back1) / 2]}><WallShade w={L.back1 - L.back0} h={L.thick + 0.012} soft={0.016} drop={0.014} side={0.002} faint /></group>
      <primitive object={obj} position={[-0.0008, L.up, end - (L.back0 + L.back1) / 2]} {...nameOver(LEDGE_SAYS[0], bare ? LEDGE_BARE : LEDGE_SAYS[1])} />
    </Movable>
  )
})
/** the cork board (the piece whose place is the wall's own) */
const CORK = WALL_PIECES.find((p) => p.id === 'sign-cork')!
/** one note pinned on the cork board: the paper a couple of millimetres off the cork (item 1880: its shade between the two), its pins through it */
const CorkNoteView = memo(function CorkNoteView({ n, end, day, says, as }: { n: (typeof CORK_NOTES)[number]; end: number; day?: number | null; says?: string; as?: HungAs }) {
  const cork = CORK, [w, h] = noteSize(n)
  const at: [number, number, number] = [-0.004 - cork.t - 0.002 - (n.layer ?? 0) * 0.0012, cork.up + n.dy, end - alongOf(cork) + n.dz]
  const obj = useMemo(() => {
    const g = new THREE.Group()
    g.add(signMesh(paperGeometry(NOTES[n.pic], !!n.curl), NOTES_MAT))
    for (const [dz, dy, c] of n.pins) {
      const pin = signMesh(pinGeometry(c))
      pin.position.set(-0.0004, dy, dz)
      g.add(pin)
    }
    return g
  }, [n])
  useEffect(() => () => obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !PIN_GEOS.includes(m.geometry)) m.geometry.dispose() }), [obj])
  return (
    <Movable id={n.id} label={n.label}>
      <primitive object={obj} position={at} rotation-x={n.rot} {...nameOver(n.tip[0], dated(says ?? n.tip[1], day))} />
      {as === 'held' && <InHand id={n.id as FameId} obj={obj} size={[w / 1000, h / 1000]} />}
      {as === 'sways' && <Swaying obj={obj} up={h / 2000} lean={false} />}
      {/* (item 1880: its shade on the cork; each pin's on it, a little below it) */}
      {as !== 'held' && <group position={at} rotation-x={n.rot}>
        <WallShade x={0.0012} w={w / 1000 - 0.004} h={h / 1000 - 0.004} soft={0.0045} drop={0.0028} faint />
        {n.pins.map(([dz, dy], i) => <group key={i} position={[-0.0008, dy, dz]}><WallShade w={0.009} h={0.009} soft={0.0042} drop={0.0036} side={0.0022} faint /></group>)}
      </group>}
    </Movable>
  )
})
/** a part of the wall drawn SIGNS_GROW times as big about `at` (item 1175; a point on the wall's face, so nothing grows into it); the editor's
 * moves of its pieces and their groups still go as far as they're told (Movable takes them through the frame it's in) */
function Grown({ at, children }: { at: [number, number, number]; children: ReactNode }) {
  return (
    <group position={at} scale={SIGNS_GROW}>
      <group position={[-at[0], -at[1], -at[2]]}>{children}</group>
    </group>
  )
}
const SIGNED = WALL_PIECES.filter((p) => !p.wall), dayOf = (wall: Wall, id: string) => wall[id as FameId]?.day
export function WallSigns({ end }: { end: number }) {
  // (item 2034, the owner's 「門口名人簽名是漸進式獲得」: only what's been hung by now, the boards themselves always; in developer mode all of it, to be
  // picked and moved. One come later is in the room's merge a while after it's up, its shade and its glass in the wall's as it's there: both by its being put up)
  const wall = useWall(), all = useEditSel((s) => s.on)
  // (and those in the owner's hands on their way to it, the shop shut; the one he's just hung)
  const carry = useWallCarry(), sway = useWallSway()
  const there = (id: string) => all || isUp(wall, id) || carry.includes(id as FameId), as = (id: string): HungAs => (isUp(wall, id) ? (sway === id ? 'sways' : undefined) : carry.includes(id as FameId) ? 'held' : undefined)
  const bare = (on: 'sign' | 'cork') => !Object.entries(wall).some(([id, k]) => k?.up && FAME_BY[id as FameId]?.on === on)
  // (their words in the page's language: the opening's print painted again, the notes' other sheet put on, as that changes)
  const lang = useRef('')
  useFrame(() => {
    const l = document.documentElement.lang
    if (l === lang.current || !SIGNS_TEX) return
    lang.current = l
    SIGNS_ZH = l !== 'ja' && l !== 'en'
    repaintSigns()
    notesIn()
  })
  return (
    <group name="wall-signs" userData={{ end }}>
      {/* (item 1175, the owner's 「留言版與簽名版，放大 1.15 然後 Reset」: the signed board grown about its end by the way in, the middle of its
          height; the cork board with its notes about its own middle) */}
      <Grown at={[0, SIGNS_PIVOT.up, end - SIGNS_PIVOT.back]}>
        <LedgeView end={end} bare={bare('sign')} />
        {SIGNED.filter((p) => there(p.id)).map((p) => <WallPieceView key={p.id} p={p} end={end} day={dayOf(wall, p.id)} as={as(p.id)} />)}
      </Grown>
      <Grown at={[0, CORK.up, end - alongOf(CORK)]}>
        <WallPieceView p={CORK} end={end} says={bare('cork') ? CORK_BARE : undefined} />
        {CORK_NOTES.filter((n) => there(n.id)).map((n) => <CorkNoteView key={n.id} n={n} end={end} day={dayOf(wall, n.id)} says={n.id === 'cork-title' && bare('cork') ? CORK_BARE : undefined} as={as(n.id)} />)}
      </Grown>
      <WallMarks />
    </group>
  )
}
