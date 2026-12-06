import * as THREE from 'three'

/*
 * (item 1251, the owner's 「手機要像一點」, item 625's and 649's phone again: a dark box with a pale blue card on it, its screen one flat
 * colour) A customer's phone as a phone: a smartphone's shape (its sides twice as long as it's wide, thin, its corners round), the front a
 * black glass face with a narrow edge round its screen, the screen an app as it would be (a feed of photos, a chat with its keyboard up, a
 * game, a map, a video, music, the news, their photos), lit of itself; the back and sides its case, in one of a dozen colours, the cameras
 * up in its corner. In the figure's units (its hands a cartoon's, HAND_BIG: a real phone's size against its head, as big as the hands go).
 */

/** its size: across, along, through (the figure's units); its corners' round and their steps; the black edge round the screen, at its sides
 * and at its top and foot */
export const PHONE = { w: 0.08, h: 0.165, d: 0.009, r: 0.011, seg: 3, edgeX: 0.0032, edgeY: 0.0056 }

/** a rounded rectangle's levels from its foot to its top: for each, half its width there and its height (its corners' arcs `seg` steps
 * each), and the way out of its right side there */
function levels(w: number, h: number, r: number, seg: number) {
  const out: { hw: number; y: number; nx: number; ny: number }[] = []
  for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + (i / seg) * (Math.PI / 2)
    out.push({ hw: w / 2 - r + r * Math.cos(a), y: -h / 2 + r + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) })
  }
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * (Math.PI / 2)
    out.push({ hw: w / 2 - r + r * Math.cos(a), y: h / 2 - r + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) })
  }
  return out
}

/** a shape from its triangles' corners (positions, normals, UVs), each corner its own (not indexed, as the figure's pieces are) */
function shape(pos: number[], nrm: number[], uv?: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? new Array((pos.length / 3) * 2).fill(0), 2))
  return g
}

/**
 * The rounded slab's face at `z` (out: -1 its front, the screen's side; 1 its back): ladder-filled, a strip across it from each level to the
 * next (no fan of thin triangles from one point, MODELING.md's rule 2)
 */
function cap(lv: ReturnType<typeof levels>, z: number, out: 1 | -1) {
  const pos: number[] = [], nrm: number[] = []
  const put = (x: number, y: number) => { pos.push(x, y, z); nrm.push(0, 0, out) }
  for (let i = 0; i + 1 < lv.length; i++) {
    const a = lv[i], b = lv[i + 1]
    const L0 = [-a.hw, a.y], R0 = [a.hw, a.y], R1 = [b.hw, b.y], L1 = [-b.hw, b.y]
    // (wound so its face is the way out)
    const tri = out > 0 ? [L0, R0, R1, L0, R1, L1] : [L0, R1, R0, L0, L1, R1]
    for (const [x, y] of tri) put(x, y)
  }
  return shape(pos, nrm)
}

/** its sides: round its outline from the front's face to the back's, smooth round its corners (each corner's normal the way out of its arc) */
function sides(lv: ReturnType<typeof levels>, d: number) {
  // (round it the way the back's face is wound: up the right side, down the left)
  const ring = [...lv.map((l) => ({ x: l.hw, y: l.y, nx: l.nx, ny: l.ny })), ...[...lv].reverse().map((l) => ({ x: -l.hw, y: l.y, nx: -l.nx, ny: l.ny }))]
  const pos: number[] = [], nrm: number[] = []
  const put = (p: { x: number; y: number; nx: number; ny: number }, z: number) => { pos.push(p.x, p.y, z); nrm.push(p.nx, p.ny, 0) }
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    if (Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9) continue
    put(a, -d / 2); put(b, -d / 2); put(b, d / 2)
    put(a, -d / 2); put(b, d / 2); put(a, d / 2)
  }
  return shape(pos, nrm)
}

/** a flat octagon facing +z at `z`, its middle (x, y), ladder-filled (three strips) */
function octagon(x: number, y: number, z: number, r: number) {
  const ys = [Math.sin(-Math.PI * 3 / 8), Math.sin(-Math.PI / 8), Math.sin(Math.PI / 8), Math.sin(Math.PI * 3 / 8)].map((s) => s * r)
  const hw = [Math.cos(-Math.PI * 3 / 8), Math.cos(-Math.PI / 8), Math.cos(Math.PI / 8), Math.cos(Math.PI * 3 / 8)].map((c) => c * r)
  const pos: number[] = [], nrm: number[] = []
  for (let i = 0; i < 3; i++) {
    const L0 = [x - hw[i], y + ys[i]], R0 = [x + hw[i], y + ys[i]], R1 = [x + hw[i + 1], y + ys[i + 1]], L1 = [x - hw[i + 1], y + ys[i + 1]]
    for (const [px, py] of [L0, R0, R1, L0, R1, L1]) { pos.push(px, py, z); nrm.push(0, 0, 1) }
  }
  return shape(pos, nrm)
}

/** the screen's picture: eight apps, each a cell of 128 x 256 px, four across and two down; its screen 122 x 252 of it, a black margin round
 * it so its smaller copies (far off) don't take in the next app's */
const CW = 128, CH = 256, MX = 3, MY = 2, SW = CW - 2 * MX, SH = CH - 2 * MY
export const PHONE_APPS = { feed: 0, chat: 1, game: 2, map: 3, video: 4, music: 5, news: 6, photos: 7 } as const
/** app `a`'s place in the picture: what's added to the screen's own UVs (the first app's cell) */
export function appOffset(a: number, out: THREE.Vector2) {
  return out.set((a % 4) * 0.25, a < 4 ? 0 : -0.5)
}
/** the app they're in through a spell at their phone (`spell` counted up through their stay): the feed most often, the rest by turns */
export function phoneApp(id: number, spell: number) {
  const pick = [0, 0, 2, 3, 0, 4, 5, 6, 7, 1, 4, 0]
  let h = Math.imul(id ^ Math.imul(spell + 7, 0x9e3779b1), 0x45d9f3b)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return pick[((h ^ (h >>> 16)) >>> 0) % pick.length]
}
/** the cases they come in */
export const PHONE_CASES = ['#1d1e22', '#e9e5dd', '#26344f', '#b53b3b', '#efb7c6', '#a6d6c4', '#d6c29a', '#8a7ec0', '#6a8dab', '#3f5f49', '#f1d26a', '#5a5f66']

/**
 * The phone's pieces, its middle at its own origin (across, along, out of its back; its screen on the -z face): its case (the back and its
 * sides, coloured as each customer's own: `pic` 5, white under their tint), the black glass face, the screen (`pic` 4: the apps' picture,
 * lit of itself), the cameras' plate and two lenses up in the back's corner. 86 triangles in all.
 */
export function phonePieces(): { geo: THREE.BufferGeometry; colour: string; flat?: boolean; inked?: boolean; pic?: number }[] {
  const { w, h, d, r, seg, edgeX, edgeY } = PHONE
  const lv = levels(w, h, r, seg)
  const back = cap(lv, d / 2, 1), side = sides(lv, d)
  // (the case: its back and its sides as one piece)
  const caseGeo = new THREE.BufferGeometry()
  for (const k of ['position', 'normal', 'uv'] as const) {
    const a = back.attributes[k].array as Float32Array, b = side.attributes[k].array as Float32Array
    const all = new Float32Array(a.length + b.length)
    all.set(a); all.set(b, a.length)
    caseGeo.setAttribute(k, new THREE.BufferAttribute(all, k === 'uv' ? 2 : 3))
  }
  back.dispose(); side.dispose()
  // (the screen, half a millimetre proud of the glass (no two faces in one plane); its UVs over the first app's cell, its right edge (seen
  // from in front) at -x)
  const sx = w / 2 - edgeX, sy = h / 2 - edgeY, sz = -d / 2 - 0.0005
  const u0 = MX / 512, u1 = (MX + SW) / 512, v0 = 1 - (MY + SH) / 512, v1 = 1 - MY / 512
  const screen = shape(
    [sx, -sy, sz, -sx, -sy, sz, -sx, sy, sz, sx, -sy, sz, -sx, sy, sz, sx, sy, sz],
    [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1],
    [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1])
  // (the cameras: up in the back's corner, on the left seen from behind (-x))
  const pw = 0.021, ph = 0.024, pt = 0.0012, px = -(w / 2 - 0.0045 - pw / 2), py = h / 2 - 0.0045 - ph / 2
  const plate = new THREE.BoxGeometry(pw, ph, pt).toNonIndexed()
  plate.translate(px, py, d / 2 + pt / 2)
  const lensZ = d / 2 + pt + 0.0004
  return [
    { geo: caseGeo, colour: '#ffffff', inked: true, pic: 5 },
    { geo: cap(lv, -d / 2, -1), colour: '#0f1013', inked: true },
    { geo: screen, colour: '#ffffff', flat: true, pic: 4 },
    { geo: plate, colour: '#2a2c31' },
    { geo: octagon(px, py + ph * 0.22, lensZ, 0.0043), colour: '#0a0b0e' },
    { geo: octagon(px, py - ph * 0.22, lensZ, 0.0043), colour: '#0a0b0e' },
  ]
}

// ---- the apps, drawn once into one picture (512 x 512: four across, two down), each in its screen's own frame (0..122 across, 0..252 down)
type C = CanvasRenderingContext2D
const bar = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill() }
const box = (c: C, x: number, y: number, w: number, h: number, r: number, col: string | CanvasGradient) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
const dot = (c: C, x: number, y: number, r: number, col: string | CanvasGradient) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }
const line = (c: C, pts: number[], col: string, wd: number) => {
  c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke()
}
const vgrad = (c: C, y0: number, y1: number, stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
/** the clock, the punch-hole camera, the signal and the battery along its top */
function status(c: C, light: boolean) {
  const ink = light ? '#ffffff' : '#141414'
  c.fillStyle = ink
  c.font = 'bold 8.5px sans-serif'
  c.textBaseline = 'alphabetic'
  c.fillText('18:42', 9, 11)
  dot(c, SW / 2, 7, 3.3, '#000000')
  for (let i = 0; i < 4; i++) box(c, 86 + i * 2.6, 10 - (2 + i * 1.5), 1.7, 2 + i * 1.5, 0.4, ink)
  c.strokeStyle = ink; c.lineWidth = 0.9
  c.beginPath(); c.roundRect(99.5, 4.5, 13, 6.5, 1.6); c.stroke()
  box(c, 101, 6, 8, 3.5, 0.8, ink)
  box(c, 113, 6.4, 1.2, 2.8, 0.5, ink)
}
/** the line to swipe home by, along its foot */
const home = (c: C, light: boolean) => bar(c, SW / 2 - 20, SH - 6, 40, 2.6, light ? 'rgba(255,255,255,0.88)' : 'rgba(0,0,0,0.82)')
/** a person's round picture: a head and shoulders in a circle */
function face(c: C, x: number, y: number, r: number, bg: string, fg: string) {
  dot(c, x, y, r, bg)
  c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip()
  dot(c, x, y - r * 0.18, r * 0.36, fg)
  c.fillStyle = fg; c.beginPath(); c.ellipse(x, y + r * 0.78, r * 0.68, r * 0.5, 0, 0, Math.PI * 2); c.fill()
  c.restore()
}
function heart(c: C, x: number, y: number, s: number, col: string, fill: boolean) {
  c.beginPath()
  c.moveTo(x, y + s * 0.9)
  c.bezierCurveTo(x - s * 1.3, y + s * 0.1, x - s * 0.8, y - s * 0.9, x, y - s * 0.25)
  c.bezierCurveTo(x + s * 0.8, y - s * 0.9, x + s * 1.3, y + s * 0.1, x, y + s * 0.9)
  if (fill) { c.fillStyle = col; c.fill() } else { c.strokeStyle = col; c.lineWidth = 1.2; c.stroke() }
}
/** a grilled fish on a white plate, as a photo of it from over the table */
function fishPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  c.fillStyle = vgrad(c, y, y + h, ['#6b4024', '#8f5a32', '#5a341c']); c.fillRect(x, y, w, h)
  for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(40,20,8,${0.08 + (i % 3) * 0.04})`; c.fillRect(x, y + i * (h / 7) + 3, w, 1.2) }
  const cx = x + w / 2, cy = y + h * 0.55
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx + 3, cy + 4, w * 0.4, h * 0.3, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(cx, cy, w * 0.4, h * 0.3, 0, 0, Math.PI * 2); c.fill()
  c.strokeStyle = '#d8d2c6'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy, w * 0.33, h * 0.23, 0, 0, Math.PI * 2); c.stroke()
  // (the fish: its body, its head to the left, its tail; the grill's marks across it)
  const fl = w * 0.27
  const body = c.createLinearGradient(0, cy - 8, 0, cy + 8)
  body.addColorStop(0, '#d08a42'); body.addColorStop(0.5, '#b8692c'); body.addColorStop(1, '#7c3f17')
  c.fillStyle = body
  c.beginPath(); c.moveTo(cx - fl, cy)
  c.quadraticCurveTo(cx - fl * 0.6, cy - 9, cx + fl * 0.55, cy - 4)
  c.lineTo(cx + fl, cy - 7); c.lineTo(cx + fl * 0.9, cy); c.lineTo(cx + fl, cy + 7); c.lineTo(cx + fl * 0.55, cy + 4)
  c.quadraticCurveTo(cx - fl * 0.6, cy + 9, cx - fl, cy); c.fill()
  for (let i = 0; i < 4; i++) line(c, [cx - fl * 0.45 + i * 9, cy - 6, cx - fl * 0.45 + i * 9 + 4, cy + 6], 'rgba(60,25,5,0.75)', 1.3)
  dot(c, cx - fl * 0.78, cy - 1.5, 1.3, '#f6efe0'); dot(c, cx - fl * 0.78, cy - 1.5, 0.6, '#222')
  // (a wedge of lemon and a leaf)
  c.fillStyle = '#f5d43c'; c.beginPath(); c.arc(cx + w * 0.22, cy + h * 0.15, 6, Math.PI, 0); c.fill()
  c.fillStyle = '#fbe98a'; c.beginPath(); c.arc(cx + w * 0.22, cy + h * 0.15, 4.2, Math.PI, 0); c.fill()
  c.fillStyle = '#4f9a3c'; c.beginPath(); c.ellipse(cx - w * 0.22, cy + h * 0.14, 6, 2.6, -0.4, 0, Math.PI * 2); c.fill()
  // (the light from the left, soft)
  const sh = c.createLinearGradient(x, y, x + w, y + h)
  sh.addColorStop(0, 'rgba(255,240,210,0.16)'); sh.addColorStop(1, 'rgba(0,0,0,0.2)')
  c.fillStyle = sh; c.fillRect(x, y, w, h)
  c.restore()
}

function drawFeed(c: C) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, SW, SH)
  status(c, false)
  c.fillStyle = '#111111'; c.font = 'italic bold 13px Georgia, serif'; c.fillText('Moments', 8, 30)
  heart(c, 95, 25, 4.2, '#111111', false)
  line(c, [104, 21, 115, 25, 104, 29, 106, 25, 115, 25], '#111111', 1.1)
  // (the stories along the top: rings round faces)
  const ring = c.createLinearGradient(0, 36, 0, 60)
  ring.addColorStop(0, '#f9a23b'); ring.addColorStop(0.5, '#e7336d'); ring.addColorStop(1, '#a43bc0')
  const tones = [['#f4d4c0', '#c98a6a'], ['#cfe3f3', '#6e93b5'], ['#d8ebcb', '#6c9a58'], ['#f3e3ad', '#b89a3c']]
  tones.forEach(([bg, fg], i) => {
    const x = 17 + i * 29.5
    c.strokeStyle = ring; c.lineWidth = 1.8; c.beginPath(); c.arc(x, 48, 11.2, 0, Math.PI * 2); c.stroke()
    face(c, x, 48, 9.2, bg, fg)
    bar(c, x - 8, 62, 16, 2.4, '#9a9a9a')
  })
  c.fillStyle = '#ececec'; c.fillRect(0, 69, SW, 0.8)
  // (a post: who, the photo, its hearts and words)
  face(c, 12, 79, 6, '#f2c3a2', '#b6704a')
  bar(c, 22, 75.5, 34, 3.2, '#222222'); bar(c, 22, 81, 22, 2.4, '#9a9a9a')
  for (let i = 0; i < 3; i++) dot(c, 106 + i * 4, 79, 0.9, '#333333')
  fishPhoto(c, 0, 88, SW, 98)
  heart(c, 12, 196, 4.6, '#ed4956', true)
  c.strokeStyle = '#222222'; c.lineWidth = 1.2; c.beginPath(); c.arc(28, 196, 4.4, 0.6, Math.PI * 2 + 0.2); c.stroke()
  line(c, [38, 192, 48, 196, 38, 200, 40, 196, 48, 196], '#222222', 1.1)
  line(c, [110, 191.5, 110, 200.5, 113.5, 197.5, 117, 200.5, 117, 191.5, 110, 191.5], '#222222', 1.1)
  bar(c, 8, 206, 42, 3, '#222222')
  bar(c, 8, 213, 104, 2.6, '#3a3a3a'); bar(c, 8, 219, 76, 2.6, '#3a3a3a'); bar(c, 8, 226, 26, 2.2, '#a8a8a8')
  c.fillStyle = '#ececec'; c.fillRect(0, 233, SW, 0.8)
  // (along the foot: home, search, post, clips, me)
  c.fillStyle = '#111111'; c.beginPath(); c.moveTo(7, 241); c.lineTo(12, 236.5); c.lineTo(17, 241); c.lineTo(17, 245); c.lineTo(7, 245); c.fill()
  c.strokeStyle = '#111111'; c.lineWidth = 1.2; c.beginPath(); c.arc(35, 240, 3.4, 0, Math.PI * 2); c.stroke(); line(c, [37.5, 242.5, 40, 245], '#111111', 1.2)
  c.beginPath(); c.roundRect(56, 236, 10, 9, 2.5); c.stroke(); line(c, [61, 238.5, 61, 242.5], '#111111', 1.1); line(c, [59, 240.5, 63, 240.5], '#111111', 1.1)
  c.beginPath(); c.roundRect(81, 236, 10, 9, 2.5); c.stroke()
  c.fillStyle = '#111111'; c.beginPath(); c.moveTo(85, 238.5); c.lineTo(88, 240.5); c.lineTo(85, 242.5); c.fill()
  face(c, 110, 240.5, 4.6, '#f2c3a2', '#b6704a')
}

function drawChat(c: C) {
  c.fillStyle = '#e4e9f0'; c.fillRect(0, 0, SW, SH)
  c.fillStyle = '#f7f7f9'; c.fillRect(0, 0, SW, 36)
  status(c, false)
  line(c, [9, 20, 5, 24.5, 9, 29], '#2f7cf6', 1.5)
  face(c, 22, 25, 7, '#f7b6c8', '#c46a86')
  bar(c, 33, 20.5, 36, 3.4, '#1f1f1f'); dot(c, 34.5, 28.3, 1.4, '#36c46b'); bar(c, 38, 27, 22, 2.5, '#8d8d8d')
  c.strokeStyle = '#2f7cf6'; c.lineWidth = 1.2
  c.beginPath(); c.roundRect(96, 21.5, 8, 7, 1.6); c.stroke()
  c.fillStyle = '#2f7cf6'; c.beginPath(); c.moveTo(104, 25); c.lineTo(108, 22.5); c.lineTo(108, 27.5); c.fill()
  c.beginPath(); c.arc(114.5, 25, 2.8, 0, Math.PI * 2); c.stroke()
  c.fillStyle = '#d6dbe2'; c.fillRect(0, 36, SW, 0.8)
  bar(c, 47, 41, 28, 6, '#cfd6df'); bar(c, 51, 43, 20, 2, '#8a94a0')
  // (their messages to the left, white; theirs from this one to the right, blue)
  box(c, 7, 51, 72, 21, 8, '#ffffff')
  bar(c, 13, 56.5, 58, 2.6, '#4a4a4a'); bar(c, 13, 63, 42, 2.6, '#4a4a4a')
  bar(c, 81, 67, 10, 2, '#8a94a0')
  box(c, 50, 77, 65, 14, 7, '#3b82f6')
  bar(c, 56, 82.5, 52, 2.6, '#ffffff')
  bar(c, 38, 86, 10, 2, '#8a94a0')
  // (a sticker: a cat's face)
  box(c, 7, 96, 42, 38, 9, '#ffffff')
  dot(c, 28, 116, 12, '#f5a742')
  c.fillStyle = '#f5a742'
  c.beginPath(); c.moveTo(18, 109); c.lineTo(19.5, 99.5); c.lineTo(25, 106); c.fill()
  c.beginPath(); c.moveTo(38, 109); c.lineTo(36.5, 99.5); c.lineTo(31, 106); c.fill()
  dot(c, 23.5, 115, 1.6, '#2b1a0a'); dot(c, 32.5, 115, 1.6, '#2b1a0a')
  c.strokeStyle = '#2b1a0a'; c.lineWidth = 1; c.beginPath(); c.arc(26, 119.5, 2, 0.1, Math.PI - 0.1); c.arc(30, 119.5, 2, 0.1, Math.PI - 0.1); c.stroke()
  dot(c, 20, 120, 1.8, 'rgba(240,110,110,0.55)'); dot(c, 36, 120, 1.8, 'rgba(240,110,110,0.55)')
  box(c, 62, 138, 53, 14, 7, '#3b82f6')
  bar(c, 68, 143.5, 40, 2.6, '#ffffff')
  // (what's being written, the keyboard under it)
  c.fillStyle = '#f7f7f9'; c.fillRect(0, 156, SW, 20)
  line(c, [6, 166, 12, 166], '#2f7cf6', 1.4); line(c, [9, 163, 9, 169], '#2f7cf6', 1.4)
  box(c, 16, 159.5, 88, 13, 6.5, '#ffffff')
  bar(c, 22, 164.8, 30, 2.6, '#222222'); box(c, 54, 162, 1.1, 8, 0.5, '#2f7cf6')
  dot(c, 112, 166, 6, '#2f7cf6')
  line(c, [112, 169, 112, 163.5], '#ffffff', 1.3); line(c, [109.5, 165.8, 112, 163.2, 114.5, 165.8], '#ffffff', 1.3)
  c.fillStyle = '#d1d4da'; c.fillRect(0, 176, SW, SH - 176)
  c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
  const row = (keys: string, x0: number, y: number, kw: number) => {
    ;[...keys].forEach((k, i) => {
      const x = x0 + i * (kw + 1.5)
      box(c, x, y + 0.8, kw, 15, 2.4, '#9ea3ab'); box(c, x, y, kw, 15, 2.4, '#fdfdfe')
      c.fillStyle = '#1f1f1f'; c.fillText(k, x + kw / 2, y + 7.8)
    })
  }
  row('QWERTYUIOP', 2, 180, 10.4)
  row('ASDFGHJKL', 7.9, 198, 10.4)
  box(c, 2, 216, 14, 15, 2.4, '#adb3bd'); row('ZXCVBNM', 19.8, 216, 10.4); box(c, 106, 216, 14, 15, 2.4, '#adb3bd')
  box(c, 2, 234, 24, 13, 2.4, '#adb3bd'); box(c, 28, 234, 14, 13, 2.4, '#adb3bd'); box(c, 44, 234, 48, 13, 2.4, '#fdfdfe'); box(c, 94, 234, 26, 13, 2.4, '#2f7cf6')
  c.fillStyle = '#1f1f1f'; c.fillText('123', 14, 240.8); c.fillStyle = '#ffffff'; c.fillText('send', 107, 240.8)
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'
}

function drawGame(c: C) {
  c.fillStyle = vgrad(c, 0, SH, ['#40237a', '#2a1652', '#170c31']); c.fillRect(0, 0, SW, SH)
  status(c, true)
  box(c, 6, 18, 15, 15, 4, 'rgba(255,255,255,0.16)'); box(c, 10.5, 21.5, 2, 8, 1, '#ffffff'); box(c, 14.5, 21.5, 2, 8, 1, '#ffffff')
  box(c, 26, 19.5, 62, 13, 6.5, 'rgba(0,0,0,0.35)')
  c.fillStyle = '#ffd24a'; c.beginPath()
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 2.3 : 5.2; c.lineTo(34 + rr * Math.cos(a), 26 + rr * Math.sin(a)) }
  c.fill()
  bar(c, 42, 24.5, 38, 3.4, '#ffffff')
  dot(c, 106, 26, 9.5, '#ff5f8a'); c.fillStyle = '#ffffff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('23', 106, 26.5)
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  bar(c, 8, 40, 106, 4, 'rgba(255,255,255,0.15)'); bar(c, 8, 40, 70, 4, '#7cf27c')
  box(c, 4, 50, 114, 152, 9, 'rgba(0,0,0,0.38)')
  // (the board: gems in five colours and shapes, one picked, a match sparkling)
  let s = 12345
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216 }
  const cols = ['#ff4d5e', '#ffd23f', '#3ddc84', '#3fa9ff', '#b06cff'], hi = ['#ffb3ba', '#fff0a8', '#b6f5d0', '#b8e0ff', '#e2c6ff']
  for (let rI = 0; rI < 8; rI++) for (let cI = 0; cI < 6; cI++) {
    const k = Math.floor(rnd() * 5), x = 7 + cI * 18 + 9, y = 53 + rI * 18 + 9
    c.fillStyle = cols[k]; c.beginPath()
    if (k === 0) c.arc(x, y, 6.6, 0, Math.PI * 2)
    else if (k === 1) { c.moveTo(x, y - 7.2); c.lineTo(x + 6.8, y); c.lineTo(x, y + 7.2); c.lineTo(x - 6.8, y) }
    else if (k === 2) c.roundRect(x - 6, y - 6, 12, 12, 3)
    else if (k === 3) for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; c.lineTo(x + 6.8 * Math.cos(a), y + 6.8 * Math.sin(a)) }
    else { c.moveTo(x, y - 7); c.lineTo(x + 7, y + 5.6); c.lineTo(x - 7, y + 5.6) }
    c.fill()
    c.fillStyle = hi[k]; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x - 2, y - 2.6, 2.6, 1.6, -0.5, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1
    if (rI === 4 && cI === 2) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x - 8.6, y - 8.6, 17.2, 17.2, 4); c.stroke() }
  }
  for (const [x, y, r] of [[70, 96, 3], [78, 90, 2], [64, 88, 1.6]]) {
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, y - r * 2); c.lineTo(x + r * 0.5, y - r * 0.5); c.lineTo(x + r * 2, y); c.lineTo(x + r * 0.5, y + r * 0.5)
    c.lineTo(x, y + r * 2); c.lineTo(x - r * 0.5, y + r * 0.5); c.lineTo(x - r * 2, y); c.lineTo(x - r * 0.5, y - r * 0.5); c.fill()
  }
  // (the boosters under it)
  for (const [i, col] of [[0, '#c98b4a'], [1, '#ff7ad9'], [2, '#7fd1ff']] as const) {
    const x = 31 + i * 30
    dot(c, x, 222, 10.5, 'rgba(255,255,255,0.14)'); dot(c, x, 222, 6, col)
    dot(c, x - 2, 219.5, 2, 'rgba(255,255,255,0.7)')
  }
  home(c, true)
}

function drawMap(c: C) {
  c.fillStyle = '#ece7de'; c.fillRect(0, 0, SW, SH)
  // (the blocks between the streets, a park, the river, the streets and the avenue)
  for (const [x, y, w, h] of [[4, 40, 22, 26], [36, 40, 50, 26], [98, 40, 24, 26], [4, 76, 22, 50], [98, 76, 24, 50], [4, 136, 22, 50], [96, 136, 26, 50], [4, 196, 22, 50], [36, 196, 52, 50], [98, 196, 24, 50]]) box(c, x, y, w, h, 2, '#f7f4ee')
  box(c, 36, 136, 52, 50, 4, '#c6e3b1')
  for (const [x, y] of [[46, 148], [60, 160], [74, 146], [52, 174], [78, 172], [66, 150]]) dot(c, x, y, 3, '#9fcd86')
  c.strokeStyle = '#a9d3f3'; c.lineWidth = 11; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-4, 92); c.bezierCurveTo(30, 80, 70, 120, 126, 104); c.stroke()
  const road = (pts: number[], w: number, col: string, edge: string) => { line(c, pts, edge, w + 1.6); line(c, pts, col, w) }
  for (const y of [71, 131, 191]) road([-4, y, 126, y], 6, '#ffffff', '#d9d3c7')
  for (const x of [31, 93]) road([x, 36, x, 256], 6, '#ffffff', '#d9d3c7')
  road([-4, 236, 126, 52], 6.5, '#ffe9a6', '#e3c36b')
  for (const [x, y, w] of [[42, 54, 26], [8, 98, 14], [100, 160, 16], [44, 210, 30]]) bar(c, x, y, w, 2.4, '#b5ada0')
  // (the way to go, where they are, where they're going)
  line(c, [40, 191, 93, 191, 93, 131, 72, 102], '#ffffff', 6)
  line(c, [40, 191, 93, 191, 93, 131, 72, 102], '#2f7cf6', 4)
  dot(c, 40, 191, 9, 'rgba(47,124,246,0.22)'); dot(c, 40, 191, 4.8, '#ffffff'); dot(c, 40, 191, 3.4, '#2f7cf6')
  c.fillStyle = '#ea4335'; c.beginPath(); c.arc(72, 90, 6.5, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(72, 102); c.fill()
  dot(c, 72, 90, 2.4, '#ffffff')
  status(c, false)
  box(c, 6, 17.5, 110, 18, 9, 'rgba(0,0,0,0.12)'); box(c, 6, 16, 110, 18, 9, '#ffffff')
  c.strokeStyle = '#666666'; c.lineWidth = 1.2; c.beginPath(); c.arc(15, 24.5, 3.2, 0, Math.PI * 2); c.stroke(); line(c, [17.4, 27, 19.6, 29.2], '#666666', 1.2)
  bar(c, 24, 23.5, 52, 3, '#9a9a9a'); face(c, 107, 25, 5.5, '#f2c3a2', '#b6704a')
  // (the place's card at the foot)
  box(c, 0, 205, SW, 60, 11, 'rgba(0,0,0,0.12)'); box(c, 0, 207, SW, 60, 11, '#ffffff')
  bar(c, 51, 210.5, 20, 2.4, '#dadada')
  bar(c, 8, 216, 62, 4.2, '#202124')
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i < 4 ? '#f5b400' : '#e3e3e3'; c.beginPath()
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 1.2 : 2.7; c.lineTo(11 + i * 7 + rr * Math.cos(a), 226 + rr * Math.sin(a)) }
    c.fill()
  }
  bar(c, 46, 224.8, 24, 2.6, '#188038')
  box(c, 8, 233, 52, 11, 5.5, '#1a73e8'); bar(c, 18, 237.2, 32, 2.6, '#ffffff')
  c.strokeStyle = '#1a73e8'; c.lineWidth = 1; c.beginPath(); c.roundRect(66, 233.5, 48, 10, 5); c.stroke(); bar(c, 76, 237.2, 28, 2.6, '#1a73e8')
  home(c, false)
}

function drawVideo(c: C) {
  c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, SW, SH)
  status(c, true)
  // (the video: a sunset over the sea)
  c.save(); c.beginPath(); c.rect(0, 15, SW, 69); c.clip()
  c.fillStyle = vgrad(c, 15, 66, ['#6d4b9a', '#ff8a5c', '#ffd27a', '#ffe9b8']); c.fillRect(0, 15, SW, 52)
  dot(c, 82, 56, 9, '#fff2c0')
  c.fillStyle = '#4b3a5e'; c.beginPath(); c.moveTo(0, 66); c.lineTo(18, 52); c.lineTo(34, 60); c.lineTo(52, 47); c.lineTo(70, 66); c.fill()
  c.fillStyle = vgrad(c, 66, 84, ['#2f6f9a', '#173f5c']); c.fillRect(0, 66, SW, 18)
  for (let i = 0; i < 5; i++) bar(c, 76 - i * 1.5, 69 + i * 3, 12 + i * 3, 1.3, 'rgba(255,214,130,0.75)')
  c.restore()
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, 83, SW, 1.6); c.fillStyle = '#ff0000'; c.fillRect(0, 83, 76, 1.6); dot(c, 76, 83.8, 2.5, '#ff0000')
  bar(c, 6, 91, 104, 4, '#f1f1f1'); bar(c, 6, 98, 70, 4, '#f1f1f1'); bar(c, 6, 106, 54, 2.6, '#aaaaaa')
  face(c, 12, 118, 6, '#7ad0ff', '#2e7fb0'); bar(c, 22, 114.5, 36, 3, '#f1f1f1'); bar(c, 22, 120, 20, 2.2, '#aaaaaa')
  box(c, 84, 112.5, 32, 11, 5.5, '#f1f1f1'); bar(c, 90, 116.8, 20, 2.6, '#0f0f0f')
  for (let i = 0; i < 4; i++) { box(c, 6 + i * 29, 130, 26, 11, 5.5, '#272727'); bar(c, 11 + i * 29, 134.3, 16, 2.4, '#dddddd') }
  // (what's next: three rows, each a picture and its words)
  const thumbs: ((x: number, y: number) => void)[] = [
    (x, y) => { c.fillStyle = '#1b2340'; c.fillRect(x, y, 50, 28); for (let i = 0; i < 6; i++) { c.fillStyle = '#2c3658'; c.fillRect(x + 2 + i * 8, y + 10 - (i % 3) * 3, 7, 18 + (i % 3) * 3); for (let k = 0; k < 4; k++) dot(c, x + 4.5 + i * 8, y + 14 + k * 3.5, 0.8, '#ffd27a') } },
    (x, y) => { c.fillStyle = vgrad(c, y, y + 28, ['#9fd5ff', '#4f9a54']); c.fillRect(x, y, 50, 28); for (let i = 0; i < 5; i++) { c.fillStyle = '#2f6b3a'; c.beginPath(); c.moveTo(x + 5 + i * 10, y + 10); c.lineTo(x + 10 + i * 10, y + 26); c.lineTo(x + i * 10, y + 26); c.fill() } },
    (x, y) => { c.fillStyle = '#e8873a'; c.fillRect(x, y, 50, 28); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + 25, y + 16, 15, 9, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#e9c27a'; c.beginPath(); c.ellipse(x + 25, y + 14, 11, 5, 0, 0, Math.PI * 2); c.fill() },
  ]
  thumbs.forEach((t, i) => {
    const y = 148 + i * 31
    t(6, y)
    bar(c, 60, y + 3, 54, 3, '#f1f1f1'); bar(c, 60, y + 9, 40, 3, '#f1f1f1'); bar(c, 60, y + 16, 30, 2.4, '#aaaaaa')
  })
  c.fillStyle = '#272727'; c.fillRect(0, 241, SW, 0.8)
  home(c, true)
}

function drawMusic(c: C) {
  c.fillStyle = vgrad(c, 0, SH, ['#22737c', '#12343b', '#0b0f12']); c.fillRect(0, 0, SW, SH)
  status(c, true)
  line(c, [7, 21, 11, 25, 15, 21], '#ffffff', 1.4)
  bar(c, 44, 21.5, 34, 3, 'rgba(255,255,255,0.7)')
  for (let i = 0; i < 3; i++) dot(c, 108 + i * 4, 23, 0.9, '#ffffff')
  // (the album's picture)
  const art = c.createLinearGradient(11, 36, 111, 136)
  art.addColorStop(0, '#ff8a65'); art.addColorStop(0.5, '#f4511e'); art.addColorStop(1, '#8e24aa')
  box(c, 11, 36, 100, 100, 6, art)
  c.save(); c.beginPath(); c.roundRect(11, 36, 100, 100, 6); c.clip()
  dot(c, 61, 86, 34, 'rgba(255,255,255,0.18)'); dot(c, 61, 86, 20, 'rgba(255,255,255,0.22)'); dot(c, 61, 86, 6, 'rgba(255,255,255,0.6)')
  for (let i = 0; i < 4; i++) line(c, [11, 118 + i * 5, 40, 112 + i * 5, 70, 122 + i * 5, 111, 110 + i * 5], 'rgba(255,255,255,0.25)', 1.2)
  c.restore()
  bar(c, 11, 147, 72, 5, '#ffffff'); bar(c, 11, 156, 44, 3.4, 'rgba(255,255,255,0.65)')
  heart(c, 105, 152, 4.4, '#ffffff', false)
  bar(c, 11, 169, 100, 2.2, 'rgba(255,255,255,0.25)'); bar(c, 11, 169, 40, 2.2, '#ffffff'); dot(c, 51, 170.1, 3.3, '#ffffff')
  bar(c, 11, 176, 11, 2, 'rgba(255,255,255,0.6)'); bar(c, 100, 176, 11, 2, 'rgba(255,255,255,0.6)')
  // (back, play, on)
  c.fillStyle = '#ffffff'
  c.beginPath(); c.moveTo(34, 196); c.lineTo(42, 191); c.lineTo(42, 201); c.fill(); box(c, 31.5, 191, 2, 10, 0.8, '#ffffff')
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(88, 196); c.lineTo(80, 191); c.lineTo(80, 201); c.fill(); box(c, 88.5, 191, 2, 10, 0.8, '#ffffff')
  dot(c, 61, 196, 12.5, '#ffffff'); box(c, 56.5, 190, 3, 12, 1, '#12343b'); box(c, 62.5, 190, 3, 12, 1, '#12343b')
  line(c, [9, 194, 13, 194, 17, 199, 21, 199], 'rgba(255,255,255,0.75)', 1.1); line(c, [9, 199, 13, 199, 17, 194, 21, 194], 'rgba(255,255,255,0.75)', 1.1)
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.1; c.beginPath(); c.roundRect(101, 192, 12, 8, 3); c.stroke()
  bar(c, 24, 220, 74, 2.2, 'rgba(255,255,255,0.25)'); bar(c, 24, 220, 46, 2.2, '#ffffff')
  dot(c, 15, 221, 2.4, 'rgba(255,255,255,0.7)'); dot(c, 107, 221, 3, 'rgba(255,255,255,0.7)')
  box(c, 10, 233, 9, 7, 1.5, 'rgba(255,255,255,0.6)'); for (let i = 0; i < 3; i++) bar(c, 103, 233 + i * 2.6, 10, 1.4, 'rgba(255,255,255,0.6)')
  home(c, true)
}

function drawNews(c: C) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, SW, SH)
  status(c, false)
  c.fillStyle = '#c8102e'; c.fillRect(0, 15, SW, 19)
  c.fillStyle = '#ffffff'; c.font = 'bold 11px sans-serif'; c.fillText('NEWS', 8, 28.5)
  bar(c, 44, 23, 26, 2.4, 'rgba(255,255,255,0.7)')
  for (let i = 0; i < 3; i++) bar(c, 105, 20 + i * 3.6, 11, 1.6, '#ffffff')
  for (const [x, w, on] of [[8, 16, 0], [30, 20, 1], [56, 18, 0], [80, 22, 0], [108, 10, 0]]) {
    bar(c, x, 39.5, w, 2.6, on ? '#c8102e' : '#8a8a8a')
    if (on) c.fillRect(x, 45, w, 1.6)
  }
  c.fillStyle = '#e6e6e6'; c.fillRect(0, 47, SW, 0.8)
  // (the leading picture: the city at dusk)
  c.save(); c.beginPath(); c.rect(0, 50, SW, 72); c.clip()
  c.fillStyle = vgrad(c, 50, 122, ['#2a426f', '#6f6a9a', '#f0905d']); c.fillRect(0, 50, SW, 72)
  let s = 77
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216 }
  for (let x = -2; x < SW; x += 9 + Math.floor(rnd() * 5)) {
    const h = 22 + rnd() * 40, w = 8 + rnd() * 6
    c.fillStyle = '#1b2137'; c.fillRect(x, 122 - h, w, h)
    for (let wy = 122 - h + 4; wy < 120; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3) if (rnd() > 0.45) { c.fillStyle = '#ffd27a'; c.fillRect(wx, wy, 1.2, 1.4) }
  }
  c.restore()
  bar(c, 8, 127, 106, 4.4, '#111111'); bar(c, 8, 135, 98, 4.4, '#111111'); bar(c, 8, 143, 60, 4.4, '#111111')
  bar(c, 8, 152, 40, 2.4, '#9a9a9a'); bar(c, 52, 152, 16, 2.4, '#c8102e')
  ;[106, 104, 100, 106, 92, 70].forEach((w, i) => bar(c, 8, 160 + i * 6, w, 2.4, '#5a5a5a'))
  c.fillStyle = '#e6e6e6'; c.fillRect(0, 199, SW, 0.8)
  c.fillStyle = vgrad(c, 205, 231, ['#a7d8f5', '#7cbf6a', '#4c8f45']); c.beginPath(); c.roundRect(8, 205, 36, 26, 3); c.fill()
  bar(c, 50, 207, 64, 3.4, '#111111'); bar(c, 50, 213, 56, 3.4, '#111111'); bar(c, 50, 221, 30, 2.4, '#9a9a9a')
  home(c, false)
}

function drawPhotos(c: C) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, SW, SH)
  status(c, false)
  c.fillStyle = '#111111'; c.font = 'bold 12px sans-serif'; c.fillText('Photos', 8, 30)
  box(c, 86, 20, 30, 12, 6, '#eeeeee'); bar(c, 92, 24.8, 18, 2.4, '#1a73e8')
  bar(c, 8, 37, 42, 2.6, '#8a8a8a')
  // (a grid of them: sea, food, the cat, blossom, the hills, the city by night, a beer, the beach, the woods, a bowl of noodles, flowers, a
  // face, a shrine's gate, snow, a lantern)
  const S = (SW - 4) / 3
  const scenes: ((x: number, y: number) => void)[] = [
    (x, y) => { c.fillStyle = vgrad(c, y, y + S, ['#5b3f8c', '#ff8a5c', '#2a5f86']); c.fillRect(x, y, S, S); dot(c, x + S * 0.6, y + S * 0.55, 6, '#ffe7a8') },
    (x, y) => fishPhoto(c, x, y, S, S),
    (x, y) => { c.fillStyle = '#c9c4bd'; c.fillRect(x, y, S, S); dot(c, x + S / 2, y + S * 0.58, 12, '#f5a742'); c.fillStyle = '#f5a742'; c.beginPath(); c.moveTo(x + S / 2 - 11, y + S * 0.5); c.lineTo(x + S / 2 - 8, y + S * 0.18); c.lineTo(x + S / 2 - 2, y + S * 0.34); c.fill(); c.beginPath(); c.moveTo(x + S / 2 + 11, y + S * 0.5); c.lineTo(x + S / 2 + 8, y + S * 0.18); c.lineTo(x + S / 2 + 2, y + S * 0.34); c.fill(); dot(c, x + S / 2 - 4, y + S * 0.56, 1.4, '#222'); dot(c, x + S / 2 + 4, y + S * 0.56, 1.4, '#222') },
    (x, y) => { c.fillStyle = '#9fd0f5'; c.fillRect(x, y, S, S); let q = 5; for (let i = 0; i < 26; i++) { q = (q * 37 + 11) % 97; dot(c, x + (q % 39), y + ((q * 7) % 39), 2.4, i % 3 ? '#f7b8cc' : '#fbd6e2') } },
    (x, y) => { c.fillStyle = vgrad(c, y, y + S, ['#7fc0f0', '#dff0fb']); c.fillRect(x, y, S, S); c.fillStyle = '#58708c'; c.beginPath(); c.moveTo(x, y + S); c.lineTo(x + S * 0.5, y + S * 0.3); c.lineTo(x + S, y + S); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x + S * 0.38, y + S * 0.44); c.lineTo(x + S * 0.5, y + S * 0.3); c.lineTo(x + S * 0.62, y + S * 0.44); c.fill() },
    (x, y) => { c.fillStyle = '#141a30'; c.fillRect(x, y, S, S); for (let i = 0; i < 4; i++) { c.fillStyle = '#26304f'; c.fillRect(x + 2 + i * 9.5, y + 12 + (i % 2) * 6, 8, S); for (let k = 0; k < 6; k++) dot(c, x + 6 + i * 9.5, y + 16 + (i % 2) * 6 + k * 4, 0.8, '#ffd27a') } },
    (x, y) => { c.fillStyle = '#4a2c18'; c.fillRect(x, y, S, S); box(c, x + 11, y + 12, 16, 22, 2, '#e9a73a'); box(c, x + 10, y + 8, 18, 7, 3.5, '#fbf4e2'); c.strokeStyle = '#e9a73a'; c.lineWidth = 2.2; c.beginPath(); c.roundRect(x + 26, y + 16, 6, 12, 3); c.stroke() },
    (x, y) => { c.fillStyle = '#8fd0f3'; c.fillRect(x, y, S, S * 0.45); c.fillStyle = '#2b8fc4'; c.fillRect(x, y + S * 0.45, S, S * 0.2); c.fillStyle = '#f1dcae'; c.fillRect(x, y + S * 0.65, S, S * 0.35) },
    (x, y) => { c.fillStyle = '#cfe8c3'; c.fillRect(x, y, S, S); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#2f6b3a' : '#3f8a4a'; c.beginPath(); c.moveTo(x + 6 + i * 9, y + 6); c.lineTo(x + 12 + i * 9, y + S); c.lineTo(x + i * 9, y + S); c.fill() } },
    (x, y) => { c.fillStyle = '#3a2a22'; c.fillRect(x, y, S, S); dot(c, x + S / 2, y + S / 2, 15, '#f3ede2'); dot(c, x + S / 2, y + S / 2, 11, '#d99a4a'); for (let i = 0; i < 4; i++) line(c, [x + S / 2 - 8, y + S / 2 - 4 + i * 2.6, x + S / 2 + 8, y + S / 2 - 3 + i * 2.6], '#f6dfa0', 1.1) },
    (x, y) => { c.fillStyle = '#6fae55'; c.fillRect(x, y, S, S); for (const [a, b] of [[10, 12], [26, 9], [18, 26], [31, 28], [8, 31]]) { dot(c, x + a, y + b, 4, '#ffd23f'); dot(c, x + a, y + b, 1.6, '#c77a12') } },
    (x, y) => { c.fillStyle = '#d7e6f2'; c.fillRect(x, y, S, S); face(c, x + S / 2, y + S / 2 + 6, S * 0.5, '#d7e6f2', '#f0c39f'); c.fillStyle = '#3a2a22'; c.beginPath(); c.arc(x + S / 2, y + S * 0.4, 9.5, Math.PI, 0); c.fill() },
    (x, y) => { c.fillStyle = vgrad(c, y, y + S, ['#d9eefc', '#f6efe2']); c.fillRect(x, y, S, S); c.fillStyle = '#d6372a'; c.fillRect(x + 7, y + 9, S - 14, 4); c.fillRect(x + 9, y + 16, S - 18, 2.6); c.fillRect(x + 11, y + 13, 3, S - 15); c.fillRect(x + S - 14, y + 13, 3, S - 15) },
    (x, y) => { c.fillStyle = vgrad(c, y, y + S, ['#cfdbe8', '#ffffff']); c.fillRect(x, y, S, S); let q = 3; for (let i = 0; i < 18; i++) { q = (q * 29 + 7) % 89; dot(c, x + (q % 39), y + ((q * 5) % 39), 1.2, '#ffffff') } c.fillStyle = '#ffffff'; c.fillRect(x, y + S * 0.7, S, S * 0.3) },
    (x, y) => { c.fillStyle = '#1d1410'; c.fillRect(x, y, S, S); dot(c, x + S / 2, y + S / 2, 13, 'rgba(255,120,60,0.25)'); box(c, x + S / 2 - 8, y + S / 2 - 11, 16, 22, 7, '#d8382a'); bar(c, x + S / 2 - 6, y + S / 2 - 1, 12, 2, '#1d1410') },
  ]
  scenes.forEach((f, i) => {
    const x = (i % 3) * (S + 2), y = 44 + Math.floor(i / 3) * (S + 2)
    c.save(); c.beginPath(); c.rect(x, y, S, S); c.clip(); f(x, y); c.restore()
  })
  c.fillStyle = 'rgba(255,255,255,0.96)'; c.fillRect(0, 231, SW, SH - 231); c.fillStyle = '#e3e3e3'; c.fillRect(0, 231, SW, 0.8)
  for (let i = 0; i < 4; i++) box(c, 12 + i * 29, 235, 12, 8, 2, i === 0 ? '#1a73e8' : '#9a9a9a')
  home(c, false)
}

const DRAW = [drawFeed, drawChat, drawGame, drawMap, drawVideo, drawMusic, drawNews, drawPhotos]
let SCREENS: THREE.CanvasTexture | null = null
/** the apps' picture (made the first time it's asked for, kept for the page) */
export function phoneScreens() {
  if (SCREENS || typeof document === 'undefined') return SCREENS
  const cv = document.createElement('canvas')
  cv.width = 512; cv.height = 512
  const c = cv.getContext('2d')!
  c.fillStyle = '#000000'; c.fillRect(0, 0, 512, 512)
  DRAW.forEach((draw, i) => {
    c.save()
    c.translate((i % 4) * CW + MX, Math.floor(i / 4) * CH + MY)
    c.beginPath(); c.rect(0, 0, SW, SH); c.clip()
    draw(c)
    c.restore()
    // (its screen's corners round, black past them as the glass round it)
    c.save()
    c.translate((i % 4) * CW + MX, Math.floor(i / 4) * CH + MY)
    c.fillStyle = '#000000'; c.beginPath(); c.rect(0, 0, SW, SH); c.roundRect(0, 0, SW, SH, 9); c.fill('evenodd')
    c.restore()
  })
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  SCREENS = t
  return t
}
