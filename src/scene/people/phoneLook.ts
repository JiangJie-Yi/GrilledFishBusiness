import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { APP_H, APP_W, drawApp } from './phoneApps'
import { pageLang } from './phoneDraw'
import { replaces } from '@/scene/kit/hot'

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

/** the screen's picture (item 1541: twice what it was each way): eight apps, each a cell of 256 x 512 px, four across and two down; its
 * screen APP_W x APP_H of it (as long for its width as the screen is), a black margin round it so its smaller copies (far off) don't take
 * in the next app's */
const AW = 1024, CW = 256, CH = 512, SW = APP_W, SH = APP_H, MX = (CW - SW) / 2, MY = (CH - SH) / 2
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
  const u0 = MX / AW, u1 = (MX + SW) / AW, v0 = 1 - (MY + SH) / AW, v1 = 1 - MY / AW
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

// ---- the apps, drawn into one picture (1024 x 1024: four across, two down; phoneApps draws each in its screen's own frame)
let SCREENS: { t: THREE.CanvasTexture; c: CanvasRenderingContext2D; lang: Lang } | null = null
function paintScreens(lang: Lang) {
  if (!SCREENS) return
  const { c, t } = SCREENS
  SCREENS.lang = lang
  c.fillStyle = '#000000'; c.fillRect(0, 0, AW, AW)
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * CW + MX, y = Math.floor(i / 4) * CH + MY
    c.save()
    c.translate(x, y)
    c.beginPath(); c.rect(0, 0, SW, SH); c.clip()
    drawApp(c, i, lang)
    c.restore()
    // (its screen's corners round, black past them as the glass round it)
    c.save()
    c.translate(x, y)
    c.fillStyle = '#000000'; c.beginPath(); c.rect(0, 0, SW, SH); c.roundRect(0, 0, SW, SH, 19); c.fill('evenodd')
    c.restore()
  }
  t.needsUpdate = true
}
/**
 * The apps' picture: made the first time it's asked for and kept for the page, one for every customer. Drawn once, in the page's language;
 * drawn again only if that's switched (the game's settings), never as the game goes on (item 1541: 1024 x 1024, each app 256 x 512, twice
 * across and down what it was, so it holds up close; its smaller copies made for far off, and seen at a slant as sharp as the till's)
 */
export function phoneScreens() {
  if (SCREENS || typeof document === 'undefined') return SCREENS?.t ?? null
  const cv = document.createElement('canvas')
  cv.width = AW; cv.height = AW
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  // (its lettering held whole whatever the textures' cap: scene/render/textureCap)
  t.userData.capScale = 2
  SCREENS = { t, c: cv.getContext('2d')!, lang: pageLang() }
  paintScreens(SCREENS.lang)
  const watch = new MutationObserver(() => { const l = pageLang(); if (SCREENS && l !== SCREENS.lang) paintScreens(l) })
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
  // (a hot update's fresh copy of this file watches for itself: the copy before's watch let go, not one more left going with each edit)
  replaces(import.meta.hot, () => watch.disconnect())
  return t
}
