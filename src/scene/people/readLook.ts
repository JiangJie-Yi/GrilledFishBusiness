import * as THREE from 'three'
import { whenDrawn } from '@/scene/render/flatGate'

/*
 * (item 1332, the owner's 「每個客人都拿手機有點固定，比方說學生或拿書或單字本看」) What a customer reads while they wait, as they carry it
 * (game/guests/pastime's readingOf), held in the left hand (the figure's handR, +x) and turned with the right:
 * - a paperback (文庫本) open in a shallow V, its pages to the reader, its cover (a bookstore's kraft paper, a novel's own with its band, an
 *   illustrated one, a travel guide) out; written down the page, so its pages go from the left to the right: the page turned over the
 *   spine, its outer half lagging behind as paper does; shut as it's put away (its right half closed onto its left);
 * - a ring of word cards (単語帳): a stack of cards with a metal ring through their corner, the front card flipped up over the ring and
 *   down behind the stack;
 * - a newspaper, folded in four, opened out to two quarters, a quarter turned over the fold as a page is;
 * - (item 1961) the shop's own menu, an indigo cloth folder: one of those in the pile on the till (item 1964), its picture and its size.
 * In the figure's units (its hands a cartoon's, HAND_BIG: the things a size up on the real ones, as the phone is), each its own frame: x
 * across (+x the reader's left), y up the page, the pages to -z (toward the reader), its back to +z. A few flat faces each (36 triangles the
 * book, 76 the cards with their ring, 36 the newspaper), the print painted into one picture (printAtlas), no fan of triangles (MODELING.md).
 */

/** a paperback: a page's width and height, a half's thickness (its pages and its cover), how far each half's turned up from flat (the V),
 * how far a leaf turning lies off the page under it */
export const BOOK = { w: 0.13, h: 0.19, t: 0.011, v: 0.2, gap: 0.0016 } as const
/** a ring of word cards: a card's width and height, the stack's thickness; the ring's hole in from the card's corner (across, down), the
 * ring's round and its wire; how far the card being flipped lies off the stack */
export const CARDS = { w: 0.066, h: 0.13, t: 0.02, holeX: 0.015, holeY: 0.014, ring: 0.0148, wire: 0.0021, gap: 0.0012 } as const
/** a newspaper folded in four and opened to two quarters: a quarter's width and height, its sheets' thickness, the V, the leaf's gap */
export const PAPER = { w: 0.17, h: 0.24, t: 0.003, v: 0.1, gap: 0.001 } as const
/** (item 1961) the shop's menu: a page's width and height (A5, a grown-up's), a half's thickness, the V, the leaf's gap */
export const MENU = { w: 0.176, h: 0.25, t: 0.005, v: 0.15, gap: 0.0012 } as const

/** a folding thing's hinge for its turning leaf (in its own frame): the leaf's mid-plane `gap` off the left half's page, at the spine */
export function leafHinge(f: { v: number; gap: number }, out: THREE.Vector3) {
  return out.set(-f.gap * Math.sin(f.v), 0, -f.gap * Math.cos(f.v))
}
/** a ring of word cards' ring: its middle (above the holes, between the front card's and the back card's), and the front card's hole */
export function cardRing(out: THREE.Vector3) {
  const c = CARDS, z = c.t / 2 + c.gap
  return out.set(c.w / 2 - c.holeX, c.h / 2 - c.holeY + Math.sqrt(c.ring * c.ring - z * z), 0)
}
export function cardHole(out: THREE.Vector3) {
  const c = CARDS
  return out.set(c.w / 2 - c.holeX, c.h / 2 - c.holeY, -(c.t / 2 + c.gap))
}

// ---- the picture: 1024 x 512 (what they carry on its left half, the menu's pages on its right), its cells (x, y, w, h in px, y down the canvas; its UVs flipped as a
// canvas's are)
const N = 512, WIDE = 1024
type Cell = readonly [number, number, number, number]
/** a book's cover spread, the front cover on the left (seen from behind the reader: the right half's), the back on the right; four of them,
 * the first here and the others COVER_STEP along */
const COVER: Cell = [0, 0, 192, 136]
const COVER_AT: readonly (readonly [number, number])[] = [[0, 0], [192, 0], [0, 136], [192, 136]]
const PAGE: Cell = [384, 0, 96, 136]
const CARD: Cell = [384, 136, 64, 128]
const NEWS = { inA: [0, 272, 128, 180], inB: [128, 272, 128, 180], front: [256, 272, 128, 180], back: [384, 272, 128, 180] } as const
/** the menu's covers and pages (each squeezed into a square), what they're printed with (px of its picture, scripts/menu-art.mjs) and plain till that's here */
const MENU_PRINT = 'barmenu.webp', PRINTED = { front: [0, 0, '#1b2c4a'], back: [361, 512, '#1b2c4a'], left: [361, 0, '#f1e8d3'], right: [0, 512, '#f1e8d3'], w: 361, h: 512 } as const
const MENU_CELL = { front: [512, 0, 256, 256], back: [768, 0, 256, 256], right: [512, 256, 256, 256], left: [768, 256, 256, 256] } as const
/** where cover `n`'s spread is from the first's, in UVs (the customers' material's `coverOffset`) */
export function coverOffset(n: number, out: THREE.Vector2) {
  const [x, y] = COVER_AT[Math.max(0, Math.min(COVER_AT.length - 1, n))]
  return out.set(x / WIDE, -y / N)
}
type UV = readonly [number, number]
/** a cell's corners' UVs: its foot's left and right, its top's right and left (as a face seen from in front, the left first) */
function corners(c: Cell, u0 = 0, u1 = 1): [UV, UV, UV, UV] {
  const [x, y, w, h] = c
  const l = (x + w * u0) / WIDE, r = (x + w * u1) / WIDE, b = 1 - (y + h) / N, t = 1 - y / N
  return [[l, b], [r, b], [r, t], [l, t]]
}

// ---- shapes
type P3 = readonly [number, number, number]
const ZERO: UV = [0, 0]
class Faces {
  pos: number[] = []
  nrm: number[] = []
  uv: number[] = []
  /** a flat face, its corners counter-clockwise seen from the side it faces (the foot's left first), with their UVs */
  quad(a: P3, b: P3, c: P3, d: P3, uv: readonly [UV, UV, UV, UV] = [ZERO, ZERO, ZERO, ZERO]) {
    this.tri(a, b, c, uv[0], uv[1], uv[2])
    this.tri(a, c, d, uv[0], uv[2], uv[3])
    return this
  }
  tri(a: P3, b: P3, c: P3, ua: UV = ZERO, ub: UV = ZERO, uc: UV = ZERO) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz) || 1
    nx /= l; ny /= l; nz /= l
    for (const [p, t] of [[a, ua], [b, ub], [c, uc]] as const) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(nx, ny, nz); this.uv.push(t[0], t[1]) }
    return this
  }
  geo(m?: THREE.Matrix4) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    if (m) g.applyMatrix4(m)
    return g
  }
}

/** a piece of a thing: the part that moves it, its shape in the thing's own frame, its colour, inked or not, how it's painted (the
 * customers' material's paint: 5 their own colour, 6 the print, 7 the cover's print, slid to theirs) */
export type ReadPiece = { part: ReadPart; geo: THREE.BufferGeometry; colour: string; inked?: boolean; pic?: number }
export type ReadPart = 'book' | 'bookR' | 'bookLeaf' | 'bookTip' | 'cards' | 'cardLeaf' | 'paper' | 'paperR' | 'paperLeaf' | 'paperTip' | 'menu' | 'menuR' | 'menuLeaf' | 'menuTip'

/**
 * A thing that opens in two halves (a book, a folded newspaper): its left half (`base`, x from the spine out to +w) and its right (`right`,
 * to -w), each a block `t` thick behind its page, turned up `v` from flat about the spine; the right closes onto the left about it. Its
 * turning leaf a page in two halves (`leaf` at the spine, `tip` its outer half, hinged at its middle), lying on the left half's page. The
 * pages' faces painted from `page` (`pageR` the right's), the backs from `back` (a cover spread: each half its own half of it, `backPic`
 * how), the edges their colour.
 */
function folding(f: { w: number; h: number; t: number; v: number; gap: number }, parts: { base: ReadPart; right: ReadPart; leaf: ReadPart; tip: ReadPart },
  look: { page: Cell; pageR: Cell; leafBack: Cell; back: Cell; backR: Cell; backPic: number; spread: boolean; edge: string; inked: boolean }): ReadPiece[] {
  const { w, h, t, v } = f, H = h / 2
  const out: ReadPiece[] = []
  const left = new THREE.Matrix4().makeRotationY(v), right = new THREE.Matrix4().makeRotationY(-v)
  // (the back's halves: a spread's (the front cover on its left, seen from behind) or each its own cell)
  const backL = look.spread ? corners(look.back, 0.5, 1) : corners(look.back), backR = look.spread ? corners(look.backR, 0, 0.5) : corners(look.backR)
  // ---- the left half: its page (seen from the reader, its outer edge on the left), its back, its top, foot, outer edge, its inner end
  out.push({ part: parts.base, colour: '#ffffff', pic: 6, inked: look.inked, geo: new Faces().quad([w, -H, 0], [0, -H, 0], [0, H, 0], [w, H, 0], corners(look.page)).geo(left) })
  out.push({ part: parts.base, colour: '#ffffff', pic: look.backPic, inked: look.inked, geo: new Faces().quad([0, -H, t], [w, -H, t], [w, H, t], [0, H, t], backL).geo(left) })
  out.push({ part: parts.base, colour: look.edge, inked: look.inked, geo: new Faces()
    .quad([0, H, 0], [0, H, t], [w, H, t], [w, H, 0]).quad([0, -H, 0], [w, -H, 0], [w, -H, t], [0, -H, t])
    .quad([w, -H, 0], [w, H, 0], [w, H, t], [w, -H, t]).quad([0, -H, 0], [0, -H, t], [0, H, t], [0, H, 0]).geo(left) })
  // ---- the right half, mirrored
  out.push({ part: parts.right, colour: '#ffffff', pic: 6, inked: look.inked, geo: new Faces().quad([0, -H, 0], [-w, -H, 0], [-w, H, 0], [0, H, 0], corners(look.pageR)).geo(right) })
  out.push({ part: parts.right, colour: '#ffffff', pic: look.backPic, inked: look.inked, geo: new Faces().quad([-w, -H, t], [0, -H, t], [0, H, t], [-w, H, t], backR).geo(right) })
  out.push({ part: parts.right, colour: look.edge, inked: look.inked, geo: new Faces()
    .quad([0, H, 0], [-w, H, 0], [-w, H, t], [0, H, t]).quad([0, -H, 0], [0, -H, t], [-w, -H, t], [-w, -H, 0])
    .quad([-w, -H, 0], [-w, -H, t], [-w, H, t], [-w, H, 0]).quad([0, -H, 0], [0, H, 0], [0, H, t], [0, -H, t]).geo(right) })
  // ---- the spine: across between the halves' backs, and its top and foot (the notch the V leaves between the blocks)
  const s = t * Math.sin(v), c = t * Math.cos(v)
  const mid = corners(look.back, look.spread ? 0.49 : 0.02, look.spread ? 0.51 : 0.04)
  out.push({ part: parts.base, colour: '#ffffff', pic: look.backPic, geo: new Faces()
    .quad([-s, -H, c], [s, -H, c], [s, H, c], [-s, H, c], mid)
    .tri([0, H, 0], [-s, H, c], [s, H, c], mid[3], mid[3], mid[2]).tri([0, -H, 0], [s, -H, c], [-s, -H, c], mid[0], mid[1], mid[0]).geo() })
  // ---- the leaf: a page in two halves, its two faces back to back (each 0.35 mm off its middle), along the left half from the hinge
  const hinge = leafHinge(f, new THREE.Vector3()), at = new THREE.Matrix4().makeTranslation(hinge.x, hinge.y, hinge.z).multiply(left)
  const d = 0.00035, half = w / 2
  // (its face as the left page it lies on (the cell's left the outer edge: the spine's half its right half), its back as a right page once
  // it's over (the cell's left at the spine))
  for (const [part, x0, x1, f0, f1, b0, b1] of [[parts.leaf, 0, half, 0.5, 1, 0, 0.5], [parts.tip, half, w, 0, 0.5, 0.5, 1]] as const) {
    out.push({ part, colour: '#ffffff', pic: 6, geo: new Faces()
      .quad([x1, -H, -d], [x0, -H, -d], [x0, H, -d], [x1, H, -d], corners(look.page, f0, f1))
      .quad([x0, -H, d], [x1, -H, d], [x1, H, d], [x0, H, d], corners(look.leafBack, b0, b1)).geo(at) })
  }
  return out
}

/** where a folding thing's leaf's outer half hinges (from the leaf's own hinge, in its frame at rest) */
export function tipHinge(f: { w: number; v: number }, out: THREE.Vector3) {
  return out.set((f.w / 2) * Math.cos(f.v), 0, -(f.w / 2) * Math.sin(f.v))
}

/** the ring of word cards: the stack (its sides, its face a card's word, its back its cover in their colour), the ring through their corner,
 * the front card (its word, its back their colour), hinged at its hole */
function cards(): ReadPiece[] {
  const { w, h, t, wire } = CARDS, W = w / 2, H = h / 2, T = t / 2
  const out: ReadPiece[] = []
  out.push({ part: 'cards', colour: '#ffffff', pic: 6, inked: true, geo: new Faces().quad([W, -H, -T], [-W, -H, -T], [-W, H, -T], [W, H, -T], corners(CARD)).geo() })
  out.push({ part: 'cards', colour: '#ffffff', pic: 5, inked: true, geo: new Faces().quad([-W, -H, T], [W, -H, T], [W, H, T], [-W, H, T]).geo() })
  out.push({ part: 'cards', colour: '#f6f1e4', inked: true, geo: new Faces()
    .quad([-W, H, -T], [-W, H, T], [W, H, T], [W, H, -T]).quad([-W, -H, -T], [W, -H, -T], [W, -H, T], [-W, -H, T])
    .quad([W, -H, -T], [W, H, -T], [W, H, T], [W, -H, T]).quad([-W, -H, -T], [-W, -H, T], [-W, H, T], [-W, H, -T]).geo() })
  // (the ring: a wire round, in the plane across the stack's thickness (about x), through the holes; three-sided, ten round: 60 triangles)
  const ring = new THREE.TorusGeometry(CARDS.ring, wire, 3, 10)
  const rc = cardRing(new THREE.Vector3())
  ring.applyMatrix4(new THREE.Matrix4().makeTranslation(rc.x, rc.y, rc.z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)))
  out.push({ part: 'cards', colour: '#c3c7cf', geo: ring })
  // (the front card, from its hole: down the card, the word to the reader; its back their colour)
  const hole = cardHole(new THREE.Vector3())
  const x0 = -W - hole.x, x1 = W - hole.x, y0 = -H - hole.y, y1 = H - hole.y, d = 0.0003
  const m = new THREE.Matrix4().makeTranslation(hole.x, hole.y, hole.z)
  out.push({ part: 'cardLeaf', colour: '#ffffff', pic: 6, geo: new Faces().quad([x1, y0, -d], [x0, y0, -d], [x0, y1, -d], [x1, y1, -d], corners(CARD)).geo(m) })
  out.push({ part: 'cardLeaf', colour: '#ffffff', pic: 5, geo: new Faces().quad([x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d]).geo(m) })
  return out
}

/** every piece of every thing, in each thing's own frame (scene/FolkFigure: every customer's figure has all of them, each shown only while
 * it's theirs and in their hands) */
export function readPieces(): ReadPiece[] {
  return [
    ...folding(BOOK, { base: 'book', right: 'bookR', leaf: 'bookLeaf', tip: 'bookTip' },
      { page: PAGE, pageR: PAGE, leafBack: PAGE, back: COVER, backR: COVER, backPic: 7, spread: true, edge: '#efe5cd', inked: true }),
    ...cards(),
    ...folding(PAPER, { base: 'paper', right: 'paperR', leaf: 'paperLeaf', tip: 'paperTip' },
      { page: NEWS.inA, pageR: NEWS.inB, leafBack: NEWS.inB, back: NEWS.back, backR: NEWS.front, backPic: 6, spread: false, edge: '#e4dfd3', inked: true }),
    ...folding(MENU, { base: 'menu', right: 'menuR', leaf: 'menuLeaf', tip: 'menuTip' },
      { page: MENU_CELL.left, pageR: MENU_CELL.right, leafBack: MENU_CELL.right, back: MENU_CELL.back, backR: MENU_CELL.front, backPic: 6, spread: false, edge: '#e9dcc0', inked: true }),
  ]
}

// ---- the print, drawn once into one picture
type C = CanvasRenderingContext2D
/** a little sequence of its own, the same each time (so the print's the same every load) */
const seq = (seed: number) => { let q = seed; return () => ((q = (q * 9301 + 49297) % 233280) / 233280) }
/** down the page (縦書き): columns of characters from the right to the left, each a run of small strokes with now and then a shorter column
 * (a paragraph's end) */
function verticalText(c: C, x: number, y: number, w: number, h: number, col: string, step: number, size: number, rnd: () => number) {
  c.fillStyle = col
  for (let cx = x + w - step / 2; cx > x + step / 2; cx -= step) {
    const run = rnd() < 0.18 ? h * (0.2 + 0.6 * rnd()) : h
    for (let cy = y; cy < y + run - size; cy += size * 1.25) {
      if (rnd() < 0.07) continue
      const k = 0.55 + 0.45 * rnd()
      c.fillRect(cx - (size * k) / 2, cy, size * k, size * 0.8)
    }
  }
}
/** across the page: lines of small strokes, now and then a short one */
function acrossText(c: C, x: number, y: number, w: number, h: number, col: string, step: number, size: number, rnd: () => number) {
  c.fillStyle = col
  for (let ly = y; ly < y + h - size; ly += step) {
    const run = rnd() < 0.15 ? w * (0.3 + 0.5 * rnd()) : w
    for (let lx = x; lx < x + run - size; lx += size * 1.2) if (rnd() > 0.06) c.fillRect(lx, ly, size * (0.6 + 0.4 * rnd()), size * 0.75)
  }
}
function drawPage(c: C, [x, y, w, h]: Cell) {
  c.fillStyle = '#f4ecd8'; c.fillRect(x, y, w, h)
  // (its running head at the top, the text down it, the page's number at its foot)
  c.fillStyle = '#9a8f7e'; c.fillRect(x + w - 14, y + 6, 4, 10)
  verticalText(c, x + 8, y + 22, w - 16, h - 36, '#3d3833', 6, 2.6, seq(11))
  c.fillStyle = '#7e746a'; c.fillRect(x + w / 2 - 3, y + h - 9, 6, 3)
}
/** a cover spread: `front` the front cover's painting (on the left), the back's (on the right) */
function drawSpread(c: C, [x, y, w, h]: Cell, front: (x: number, y: number, w: number, h: number) => void, back: (x: number, y: number, w: number, h: number) => void) {
  c.save(); c.beginPath(); c.rect(x, y, w / 2, h); c.clip(); front(x, y, w / 2, h); c.restore()
  c.save(); c.beginPath(); c.rect(x + w / 2, y, w / 2, h); c.clip(); back(x + w / 2, y, w / 2, h); c.restore()
}
function drawCovers(c: C) {
  const [, , w, h] = COVER
  // (0: a bookstore's cover, kraft paper with its little mark printed over it)
  const kraft = (x: number, y: number, cw: number, ch: number) => {
    c.fillStyle = '#c9a678'; c.fillRect(x, y, cw, ch)
    const r = seq(3)
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < 0.5 ? 'rgba(120,86,50,0.10)' : 'rgba(255,240,210,0.10)'; c.fillRect(x + r() * cw, y + r() * ch, 1 + r() * 3, 1) }
    c.strokeStyle = '#8a6440'; c.lineWidth = 1.4
    for (let gy = y + 12; gy < y + ch; gy += 22) for (let gx = x + 10 + ((gy / 22) % 2) * 11; gx < x + cw; gx += 22) { c.beginPath(); c.arc(gx, gy, 4, 0, Math.PI * 2); c.stroke() }
  }
  drawSpread(c, [COVER_AT[0][0], COVER_AT[0][1], w, h], (x, y, cw, ch) => { kraft(x, y, cw, ch); c.fillStyle = '#8a6440'; c.fillRect(x + cw / 2 - 14, y + ch - 30, 28, 10) }, kraft)
  // (1: a novel's own cover: a soft painting, its title down its right side, the band round its foot)
  drawSpread(c, [COVER_AT[1][0], COVER_AT[1][1], w, h], (x, y, cw, ch) => {
    c.fillStyle = '#eee6d6'; c.fillRect(x, y, cw, ch)
    const g = c.createLinearGradient(x, y + 20, x, y + 90); g.addColorStop(0, '#7fa6c4'); g.addColorStop(1, '#c9d9c0')
    c.fillStyle = g; c.fillRect(x + 10, y + 18, cw - 20, 70)
    c.fillStyle = '#e7c86a'; c.beginPath(); c.arc(x + 30, y + 40, 9, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#4f6e5a'; c.beginPath(); c.moveTo(x + 10, y + 88); c.lineTo(x + 40, y + 58); c.lineTo(x + 62, y + 76); c.lineTo(x + cw - 10, y + 52); c.lineTo(x + cw - 10, y + 88); c.fill()
    c.fillStyle = '#1e1a18'; for (let i = 0; i < 4; i++) c.fillRect(x + cw - 18, y + 22 + i * 14, 9, 10)
    c.fillStyle = '#c8362f'; c.fillRect(x, y + ch - 32, cw, 32)
    c.fillStyle = '#fff4e0'; c.fillRect(x + 8, y + ch - 25, cw - 30, 6); c.fillRect(x + 8, y + ch - 15, cw - 44, 5)
  }, (x, y, cw, ch) => {
    c.fillStyle = '#eee6d6'; c.fillRect(x, y, cw, ch)
    acrossText(c, x + 10, y + 22, cw - 20, 50, '#6d655c', 6, 2.6, seq(5))
    c.fillStyle = '#c8362f'; c.fillRect(x, y + ch - 32, cw, 32)
    c.fillStyle = '#ffffff'; c.fillRect(x + cw - 30, y + ch - 28, 22, 16)
    c.fillStyle = '#222'; for (let i = 0; i < 9; i++) c.fillRect(x + cw - 28 + i * 2.2, y + ch - 26, 1.1, 10)
  })
  // (2: an illustrated one: a bright sky, a big round face with its eyes, the title in a coloured block)
  drawSpread(c, [COVER_AT[2][0], COVER_AT[2][1], w, h], (x, y, cw, ch) => {
    const g = c.createLinearGradient(x, y, x, y + ch); g.addColorStop(0, '#9fd8f7'); g.addColorStop(1, '#fbd3e4')
    c.fillStyle = g; c.fillRect(x, y, cw, ch)
    c.fillStyle = '#f6d0b0'; c.beginPath(); c.arc(x + cw / 2, y + 78, 26, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#5a3a2e'; c.beginPath(); c.arc(x + cw / 2, y + 70, 28, Math.PI, Math.PI * 2); c.fill()
    c.fillStyle = '#2b2b4a'; c.beginPath(); c.arc(x + cw / 2 - 9, y + 80, 4, 0, Math.PI * 2); c.arc(x + cw / 2 + 9, y + 80, 4, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ff6f91'; c.fillRect(x + 8, y + 10, cw - 16, 22)
    c.fillStyle = '#ffffff'; c.fillRect(x + 14, y + 17, cw - 28, 8)
    c.fillStyle = '#ffe36e'; c.fillRect(x + 8, y + ch - 20, cw - 16, 12)
  }, (x, y, cw, ch) => {
    const g = c.createLinearGradient(x, y, x, y + ch); g.addColorStop(0, '#9fd8f7'); g.addColorStop(1, '#fbd3e4')
    c.fillStyle = g; c.fillRect(x, y, cw, ch)
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + 10, y + 26, cw - 20, 56)
    acrossText(c, x + 14, y + 32, cw - 28, 44, '#6a6a80', 6, 2.4, seq(7))
  })
  // (3: a travel guide: a yellow band, a photograph of a red gate and a mountain, the title big)
  drawSpread(c, [COVER_AT[3][0], COVER_AT[3][1], w, h], (x, y, cw, ch) => {
    c.fillStyle = '#ffffff'; c.fillRect(x, y, cw, ch)
    c.fillStyle = '#f2c230'; c.fillRect(x, y, cw, 30)
    c.fillStyle = '#1d2a44'; c.fillRect(x + 8, y + 8, cw - 30, 14)
    const g = c.createLinearGradient(x, y + 34, x, y + 110); g.addColorStop(0, '#8ec9ef'); g.addColorStop(1, '#eaf4fb')
    c.fillStyle = g; c.fillRect(x + 6, y + 34, cw - 12, 76)
    c.fillStyle = '#6f87a3'; c.beginPath(); c.moveTo(x + 6, y + 110); c.lineTo(x + cw / 2, y + 52); c.lineTo(x + cw - 6, y + 110); c.fill()
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x + cw / 2 - 10, y + 62); c.lineTo(x + cw / 2, y + 52); c.lineTo(x + cw / 2 + 10, y + 62); c.fill()
    c.fillStyle = '#d6372a'; c.fillRect(x + 16, y + 74, cw - 32, 5); c.fillRect(x + 20, y + 83, cw - 40, 3); c.fillRect(x + 22, y + 78, 4, 32); c.fillRect(x + cw - 26, y + 78, 4, 32)
    c.fillStyle = '#1d2a44'; c.fillRect(x + 8, y + 116, cw - 16, 10)
  }, (x, y, cw, ch) => {
    c.fillStyle = '#ffffff'; c.fillRect(x, y, cw, ch)
    c.fillStyle = '#f2c230'; c.fillRect(x, y, cw, 30)
    acrossText(c, x + 10, y + 40, cw - 20, 60, '#5c6470', 6, 2.4, seq(9))
    c.fillStyle = '#222'; for (let i = 0; i < 9; i++) c.fillRect(x + cw - 28 + i * 2.2, y + ch - 24, 1.1, 12)
  })
}
/** a word card: lined, a word written on it in pen (a handwritten scrawl: no letters to read), its hole up in the corner */
function drawCard(c: C, [x, y, w, h]: Cell) {
  c.fillStyle = '#fbfaf6'; c.fillRect(x, y, w, h)
  c.fillStyle = '#cfe0ef'; for (let ly = y + 30; ly < y + h - 8; ly += 13) c.fillRect(x + 4, ly, w - 8, 1)
  c.strokeStyle = '#1f3f8f'; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round'
  const r = seq(13)
  c.beginPath(); c.moveTo(x + 8, y + 70)
  for (let px = x + 8; px < x + w - 10; px += 5) c.quadraticCurveTo(px + 2.5, y + 70 - 12 * r(), px + 5, y + 70 - 2 * r())
  c.stroke()
  c.strokeStyle = '#c23a3a'; c.lineWidth = 1.6
  c.beginPath(); c.moveTo(x + 10, y + 94); for (let px = x + 10; px < x + w - 22; px += 5) c.quadraticCurveTo(px + 2.5, y + 94 - 7 * r(), px + 5, y + 94 - r()); c.stroke()
  // (the hole the ring goes through, up in the reader's left corner: on the cell's left as it's seen)
  c.fillStyle = '#d9d4c7'; c.beginPath(); c.arc(x + w * (CARDS.holeX / CARDS.w), y + h * (CARDS.holeY / CARDS.h), 3.5, 0, Math.PI * 2); c.fill()
}
/** a newspaper's quarter pages: two inside (columns down the page, headlines across their tops), the front (the paper's name, a big
 * headline down its side, a photograph), the back (the television's listings) */
function drawNews(c: C) {
  const paper = (cell: readonly number[]) => { c.fillStyle = '#ece8de'; c.fillRect(cell[0], cell[1], cell[2], cell[3]) }
  {
    const [x, y, w] = NEWS.inA
    paper(NEWS.inA)
    c.fillStyle = '#26221f'; c.fillRect(x + 8, y + 8, w - 16, 12)
    c.fillStyle = '#ece8de'; c.fillRect(x + 12, y + 12, w - 50, 4)
    verticalText(c, x + 6, y + 28, w - 12, 64, '#4a4540', 5, 2.2, seq(21))
    c.fillStyle = '#8b8780'; c.fillRect(x + 8, y + 98, 52, 38)
    verticalText(c, x + 64, y + 98, w - 70, 76, '#4a4540', 5, 2.2, seq(22))
    verticalText(c, x + 6, y + 142, 56, 32, '#4a4540', 5, 2.2, seq(23))
  }
  {
    const [x, y, w] = NEWS.inB
    paper(NEWS.inB)
    c.fillStyle = '#26221f'; c.fillRect(x + w - 26, y + 8, 18, 70)
    verticalText(c, x + 6, y + 8, w - 36, 80, '#4a4540', 5, 2.2, seq(24))
    c.fillStyle = '#d8d2c4'; c.fillRect(x + 6, y + 96, w - 12, 1)
    acrossText(c, x + 8, y + 104, w - 16, 70, '#4a4540', 6, 2.2, seq(25))
  }
  {
    // (the front: its name in the top corner, the headline big down the right in red and black, a photograph)
    const [x, y, w, h] = NEWS.front
    paper(NEWS.front)
    c.fillStyle = '#b8282c'; c.fillRect(x + w - 34, y + 6, 28, 30)
    c.fillStyle = '#ece8de'; c.fillRect(x + w - 28, y + 12, 16, 18)
    c.fillStyle = '#d02b2f'; for (let i = 0; i < 3; i++) c.fillRect(x + w - 30, y + 42 + i * 24, 22, 20)
    c.fillStyle = '#1b1816'; for (let i = 0; i < 3; i++) c.fillRect(x + w - 56, y + 46 + i * 24, 20, 18)
    const g = c.createLinearGradient(x, y + 10, x, y + 96); g.addColorStop(0, '#6f7b88'); g.addColorStop(1, '#2f3338')
    c.fillStyle = g; c.fillRect(x + 8, y + 10, w - 70, 86)
    c.fillStyle = '#c9ccd0'; c.beginPath(); c.arc(x + 34, y + 50, 12, 0, Math.PI * 2); c.fill(); c.fillRect(x + 24, y + 60, 20, 30)
    verticalText(c, x + 6, y + 104, w - 12, h - 112, '#4a4540', 5, 2.2, seq(26))
  }
  {
    // (the back: the television's listings, a grid of the day's programmes)
    const [x, y, w, h] = NEWS.back
    paper(NEWS.back)
    c.fillStyle = '#26221f'; c.fillRect(x + 6, y + 6, w - 12, 10)
    c.strokeStyle = '#6c6760'; c.lineWidth = 1
    for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(x + 6 + i * ((w - 12) / 5), y + 20); c.lineTo(x + 6 + i * ((w - 12) / 5), y + h - 8); c.stroke() }
    for (let i = 0; i < 5; i++) acrossText(c, x + 8 + i * ((w - 12) / 5), y + 24, (w - 12) / 5 - 4, h - 36, '#4a4540', 5, 2, seq(30 + i))
  }
}
let ATLAS: THREE.CanvasTexture | null = null
/** the things' print, all in one picture (made the first time it's asked for, kept for the page) */
export function printAtlas() {
  if (ATLAS || typeof document === 'undefined') return ATLAS
  const cv = document.createElement('canvas')
  cv.width = WIDE; cv.height = N
  const c = cv.getContext('2d')!
  c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, N, N)
  drawCovers(c)
  drawPage(c, PAGE)
  drawCard(c, CARD)
  drawNews(c)
  const sides = ['front', 'back', 'left', 'right'] as const, cell = (k: (typeof sides)[number]): Cell => MENU_CELL[k]
  for (const k of sides) { c.fillStyle = PRINTED[k][2]; c.fillRect(...cell(k)) }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  whenDrawn(() => new THREE.ImageLoader().load(import.meta.env.BASE_URL + 'textures/' + MENU_PRINT, (img) => {
    c.imageSmoothingQuality = 'high'
    for (const k of sides) c.drawImage(img, PRINTED[k][0], PRINTED[k][1], PRINTED.w, PRINTED.h, ...cell(k))
    t.needsUpdate = true
  }))
  ATLAS = t
  return t
}
