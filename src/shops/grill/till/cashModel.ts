// (item 1978, the owner's 「圖9、10，收銀抽屜與備用金的錢幣質感要提升」「每當切換幣值時它是會變動的(美、台、日幣，面額大小及實際樣式)」) The money as it's
// drawn. Each currency has a file of its own (blender/cash.py): its coins, its notes, ten coins in a row on edge, a pile of notes, a strapped hundred, and the
// trays of the walnut stand's two drawers, all on one picture and one material. What's seen is put together of them here, as many as there are of each kind (a
// drawer of the spare money, a compartment of the register's, what's laid on the change tray, what's in a hand), each into one shape: one draw, made again only
// as what's in it changes. Only the currency shown is fetched, another as it's picked (Cash.tsx's CashModels), the last one's money left as it was till then.
import * as THREE from 'three'
import { CASH, isNote } from '@/data/cash'
import { currencyNow, type Currency } from '@/data/currency'
import type { DrawerCash } from '@/game/money/till'
import { warmLater } from '@/scene/render/Prewarm'
import { reflectStudio } from '@/scene/render/studio'

export const cashUrl = (cur: Currency) => `${import.meta.env.BASE_URL}models/cash${cur}.glb`

/** a shape of the file's, its corners read out once; `near` each corner's twin at the shape's near end (a row's front, a pile's foot), its own number where
 * it has none: less than all of it drawn (`cut`), its picture's cut off there, not squeezed */
interface Piece { readonly n: number; readonly pos: Float32Array; readonly nor: Float32Array; readonly uv: Float32Array; readonly shade: Float32Array; readonly idx: Uint16Array; readonly near: Uint16Array }
/** a place in one of the two trays: the kind that goes in it, whether notes or coins, where (its front end, on its floor) and how long it is */
interface Spot { readonly v: number; readonly note: boolean; readonly at: THREE.Vector3; readonly long: number }
/** one currency's money, read out of its file */
export interface CashSet {
  readonly cur: Currency
  readonly mat: THREE.MeshStandardMaterial
  readonly piece: (name: string) => Piece
  /** a coin's radius and thickness (m) */
  readonly coin: (v: number) => { readonly r: number; readonly t: number }
  /** a note's length and width (m) */
  readonly note: (v: number) => { readonly l: number; readonly w: number }
  /** the places in the left drawer's tray and the right one's */
  readonly spots: readonly [readonly Spot[], readonly Spot[]]
}

function readPiece(m: THREE.Mesh, stretch: 'y' | 'z' | null): Piece {
  const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, n = p.count
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), shade = new Float32Array(n), near = new Uint16Array(n)
  for (let i = 0; i < n; i++) {
    pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3)
    nor.set([q.getX(i), q.getY(i), q.getZ(i)], i * 3)
    uv.set([u.getX(i), u.getY(i)], i * 2)
    shade[i] = c ? c.getX(i) : 1
    near[i] = i
  }
  // (a pile's side: from its foot up; a row of coins: from its front back)
  if (stretch) for (let i = 0; i < n; i++) {
    const far = stretch === 'y' ? pos[i * 3 + 1] > 0.5 && Math.abs(nor[i * 3 + 1]) < 0.5 : pos[i * 3 + 2] < -1e-6
    if (!far) continue
    const [a, b] = stretch === 'y' ? [0, 2] : [0, 1]
    for (let j = 0; j < n; j++) {
      const foot = stretch === 'y' ? pos[j * 3 + 1] < 0.5 : pos[j * 3 + 2] > -1e-6
      if (foot && Math.abs(pos[j * 3 + a] - pos[i * 3 + a]) < 1e-5 && Math.abs(pos[j * 3 + b] - pos[i * 3 + b]) < 1e-5
        && nor[i * 3] * nor[j * 3] + nor[i * 3 + 1] * nor[j * 3 + 1] + nor[i * 3 + 2] * nor[j * 3 + 2] > 0.9) { near[i] = j; break }
    }
  }
  const idx = g.index ? Uint16Array.from(g.index.array as ArrayLike<number>) : Uint16Array.from({ length: n }, (_, i) => i)
  return { n, pos, nor, uv, shade, idx, near }
}

/** (a kind this currency hasn't, asked for in the moment between two of them: nothing drawn for it) */
const NONE: Piece = { n: 0, pos: new Float32Array(), nor: new Float32Array(), uv: new Float32Array(), shade: new Float32Array(), idx: new Uint16Array(), near: new Uint16Array() }
const NO_COIN = { r: 0.01, t: 0.0015 }, NO_NOTE = { l: 0.12, w: 0.06 }
/** a currency's money read out of its file (`scene`), its material made of the file's pictures */
export function readCash(cur: Currency, scene: THREE.Object3D): CashSet {
  const pieces = new Map<string, Piece>(), coins = new Map<number, { r: number; t: number }>(), notes = new Map<number, { l: number; w: number }>()
  const spots: [Spot[], Spot[]] = [[], []]
  let src: THREE.MeshStandardMaterial | null = null
  scene.traverse((o) => {
    const m = o as THREE.Mesh, what = /^(Coin|Tile|Row|Note|SlabInk|Slab|Hundred|Tray)(\w+)$/.exec(o.name)
    const d = o.userData as { v?: number | string; kind?: string; l?: number; r?: number; t?: number; w?: number }
    if (m.isMesh && what) {
      pieces.set(o.name, readPiece(m, what[1] === 'Row' ? 'z' : what[1] === 'Slab' ? 'y' : null))
      src ??= m.material as THREE.MeshStandardMaterial
      if (what[1] === 'Coin') coins.set(Number(what[2]), { r: d.r!, t: d.t! })
      if (what[1] === 'Slab') notes.set(Number(what[2]), { l: d.l!, w: d.w! })
    } else if (/^(Lane|Well)_/.test(o.name) && o.parent) {
      spots[o.parent.name === 'TrayCoins' ? 1 : 0].push({ v: Number(d.v), note: d.kind === 'note', at: o.position.clone(), long: d.l! })
    }
  })
  // (two kinds in one well: the bigger one under)
  for (const s of spots) s.sort((a, b) => b.v - a.v)
  return { cur, mat: moneyMat(src), spots, piece: (n) => pieces.get(n) ?? NONE, coin: (v) => coins.get(v) ?? NO_COIN, note: (v) => notes.get(v) ?? NO_NOTE }
}
/** the money's material: the coins struck metal, the notes paper, as its pictures say which is which; one program for all three currencies */
function moneyMat(src: THREE.MeshStandardMaterial | null) {
  const m = new THREE.MeshStandardMaterial({ map: src?.map ?? null, normalMap: src?.normalMap ?? null, roughnessMap: src?.roughnessMap ?? null, metalnessMap: src?.metalnessMap ?? null,
    // (a good deal rougher than the pictures have it, as coins long in use: at their own polish the silver ones, face up under the lamp, were all glare, their
    // figures lost in it)
    roughness: 1.8, metalness: 1, vertexColors: true, envMapIntensity: 1 })
  m.name = 'Cash'
  // (lit a sixth as much as most under the pointer: what each is has to be read there, and at twice that the silver ones were pink)
  m.userData.glowK = 0.16
  // (the file's bumps count up its picture, and it has no tangents: as three's own loader turns them for such)
  m.normalScale.set(1, -1)
  // (its figures a few pixels high in the drawers: kept as fine as they're drawn, whatever the machine's cap)
  if (m.map) m.map.userData.capScale = 2
  reflectStudio(m)
  return m
}

// ---------------------------------------------------------------- pieces put together
const V = new THREE.Vector3(), N3 = new THREE.Matrix3()
/** pieces put where they go, and made one shape of */
class Stamp {
  private readonly parts: { p: Piece; m: THREE.Matrix4; cut: number; lit: number }[] = []
  add(p: Piece, m: THREE.Matrix4, cut = 1, lit = 1) { this.parts.push({ p, m: m.clone(), cut, lit }) }
  shape(): THREE.BufferGeometry {
    let n = 0, k = 0
    for (const { p } of this.parts) { n += p.n; k += p.idx.length }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Uint8Array(n * 4), idx = n > 65535 ? new Uint32Array(k) : new Uint16Array(k)
    let v0 = 0, i0 = 0
    for (const { p, m, cut, lit } of this.parts) {
      N3.getNormalMatrix(m)
      for (let i = 0; i < p.n; i++) {
        const j = v0 + i, f = p.near[i]
        V.fromArray(p.pos, i * 3).applyMatrix4(m).toArray(pos, j * 3)
        V.fromArray(p.nor, i * 3).applyMatrix3(N3).normalize().toArray(nor, j * 3)
        for (let c = 0; c < 2; c++) uv[j * 2 + c] = p.uv[f * 2 + c] + (p.uv[i * 2 + c] - p.uv[f * 2 + c]) * cut
        const s = Math.round(255 * Math.min(1, p.shade[i] * lit))
        col[j * 4] = col[j * 4 + 1] = col[j * 4 + 2] = s
        col[j * 4 + 3] = 255
      }
      for (let i = 0; i < p.idx.length; i++) idx[i0 + i] = p.idx[i] + v0
      v0 += p.n
      i0 += p.idx.length
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true))
    g.setIndex(new THREE.BufferAttribute(idx, 1))
    g.computeBoundingSphere()
    g.computeBoundingBox()
    return g
  }
}
const M = new THREE.Matrix4(), E = new THREE.Euler(), S3 = new THREE.Vector3(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3()
/** where something lies: at x, y, z, turned by `ry` on itself, then tipped by `rx` toward whoever's at +z, as high as `sy` of it */
const lying = (x: number, y: number, z: number, ry = 0, rx = 0, sy = 1) => M.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0)), S3.set(1, sy, 1))
/** a number from 0 to 1 for the `i`th of a kind's (the same each time: a pile made again hasn't shuffled itself) */
const jog = (v: number, i: number) => { const x = Math.sin(v * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x) }

/** how thick a note lies in a loose pile (used ones, a little puffed up), and by how much the odd ones on its top are up from each other (m) */
const LOOSE = 0.00014, ODD_UP = 0.0005
/**
 * A pile of `n` of a note on the floor y, its middle at x, z, turned by `ry`: the hundreds strapped, if they are (`strap`), on top of the loose ones, their sides
 * showing sheet on sheet, and the last few on top a little askew, no further than there's room for on either side of them (`play`, m). How high it comes to
 */
function pile(s: Stamp, set: CashSet, v: number, n: number, x: number, y: number, z: number, { ry = Math.PI / 2, strap = false, play = 0.004 } = {}) {
  const hundreds = strap ? Math.floor(n / 100) : 0, loose = n - hundreds * 100, odd = Math.min(loose, 3)
  const turn = Math.min(0.045, (play / set.note(v).l) * 2), side = Math.min(0.0015, play * 0.5)
  const slab = set.piece(`Slab${v}`), ink = set.piece(`SlabInk${v}`)
  let left = loose - odd, i = 0
  while (left > 0) {
    // (in two or three hands' worth, each laid down a hair off the last)
    const m = Math.min(left, 34), h = Math.max(0.0005, m * LOOSE)
    lying(x + (jog(v, i) - 0.5) * side, y, z + (jog(v, i + 9) - 0.5) * side, ry + (jog(v, i + 5) - 0.5) * turn * 0.4, 0, h)
    s.add(slab, M, m / 100)
    s.add(ink, M)
    y += h
    left -= m
    i++
  }
  for (let k = 0; k < odd; k++) {
    s.add(set.piece(`Note${v}`), lying(x + (jog(v, k + 20) - 0.5) * side * 2, y, z + (jog(v, k + 30) - 0.5) * side * 2, ry + (jog(v, k + 40) - 0.5) * 2 * turn))
    y += ODD_UP
  }
  // (a strapped hundred lies on what's loose with room round it, more than a little askew)
  for (let k = 0; k < hundreds; k++) {
    s.add(set.piece(`Hundred${v}`), lying(x, y + 0.0004, z, ry + (y > 0.103 ? 0.012 : turn * 0.5) * (k % 2 ? -1 : 1)))
    y += HUNDRED + 0.0004
  }
  return y
}
/** a strapped hundred's height (blender/cash.py's HUNDRED) */
const HUNDRED = 0.0098

/** the coins in a row lean back against each other, and the first two, let slump, further yet, their faces up to whoever's at the drawer (radians) */
const LEAN = 0.3, SLUMP = [0.64, 0.45]
/** a row of `n` coins on edge in its trough, from its front end (x, y its floor, z) back, as long as there's room for (`long`) */
function coinRow(s: Stamp, set: CashSet, v: number, n: number, x: number, y: number, z: number, long: number) {
  const { r, t } = set.coin(v), face = set.piece(`Coin${v}`), row = set.piece(`Row${v}`)
  let at = z - 0.0014
  // (the first few whole, each stood against the next: their tops touch, their feet apart)
  const whole = Math.min(n, SLUMP.length + 1)
  for (let i = 0; i < whole; i++) {
    const a = SLUMP[i] ?? LEAN, b = SLUMP[i + 1] ?? LEAN
    s.add(face, lying(x, y - t * Math.sin(a) + r * Math.cos(a), at - t * Math.cos(a) - r * Math.sin(a), (jog(v, i) - 0.5) * 0.7, Math.PI / 2 - a))
    at -= 2 * r * (Math.sin(a) - Math.sin(b)) + t / Math.cos(b)
  }
  const deep = t / Math.cos(LEAN), left = Math.min(n - whole, Math.floor((at - (z - long) - 2 * r * Math.sin(LEAN) * 0.5) / deep))
  for (let i = 0; i < left; i += 10) {
    const part = Math.min(10, left - i) / 10
    M.set(1, 0, 0, x, 0, Math.cos(LEAN), 0, y, 0, -Math.sin(LEAN), part / Math.cos(LEAN), at - i * deep, 0, 0, 0, 1)
    s.add(row, M, part, 0.94 + 0.1 * jog(v, i))
  }
}

/** where the two drawers' middles are along the walnut stand (its frame: blender/tilldesk.py's) */
export const CASH_X = [-0.114, 0.114] as const
/** one of the walnut stand's two drawers of spare money (0 the notes', 1 the coins'), in its own frame (its middle at x 0): its tray, and what's left of it all
 * in there; a kind with two rows, half in each, and two kinds of note in one well one on the other */
export function spareShape(set: CashSet, k: 0 | 1, held: DrawerCash): THREE.BufferGeometry {
  const s = new Stamp(), spots = set.spots[k], high = new Map<string, number>()
  s.add(set.piece(k ? 'TrayCoins' : 'TrayNotes'), M.identity())
  spots.forEach((p, i) => {
    const same = spots.filter((q) => q.v === p.v), nth = spots.slice(0, i).filter((q) => q.v === p.v).length, all = held[p.v] ?? 0
    const n = Math.floor(all / same.length) + (nth < all % same.length ? 1 : 0)
    if (!n) return
    if (!p.note) { coinRow(s, set, p.v, n, p.at.x, p.at.y, p.at.z, p.long); return }
    const well = p.at.x.toFixed(4), y = high.get(well) ?? p.at.y
    high.set(well, pile(s, set, p.v, n, p.at.x, y, p.at.z - p.long / 2, { strap: true, play: y > p.at.y ? 0.003 : 0.0006 }))
  })
  return s.shape()
}

// ---------------------------------------------------------------- the register's drawer
/** which kind's in each of the register's four compartments for notes, from the left, and in its six coin cups; one that's given out the most in two of them */
export const REG_WELLS: Readonly<Record<Currency, readonly number[]>> = { JPY: [10000, 5000, 1000, 1000], NTD: [1000, 500, 100, 100], USD: [2000, 1000, 500, 100] }
export const REG_CUPS: Readonly<Record<Currency, readonly number[]>> = { JPY: [500, 100, 50, 10, 5, 1], NTD: [50, 10, 10, 5, 1, 1], USD: [25, 25, 10, 5, 1, 1] }
/** how many of a kind lie in the `i`th of the places `kinds` for them, there being `all` of it */
export const shareOf = (kinds: readonly number[], i: number, all: number) => {
  const same = kinds.filter((k) => k === kinds[i]).length, nth = kinds.slice(0, i).filter((k) => k === kinds[i]).length
  return Math.floor(all / same) + (nth < all % same ? 1 : 0)
}
/** the most notes there's room to draw in a compartment (their weight's just over them), and the most coins in a cup */
export const WELL_MOST = 60, CUP_MOST = 24
/** a compartment of notes in the register's drawer, its floor's middle at the origin (whoever's at it at +z), lengthwise */
export function wellShape(set: CashSet, v: number, n: number): THREE.BufferGeometry {
  const s = new Stamp()
  pile(s, set, v, Math.min(n, WELL_MOST), 0, 0, 0, { play: 0.005 })
  return s.shape()
}
/** a coin cup's room inside (m): across, and front to back */
const CUP = { w: 0.0535, d: 0.15 }
/** the coins in one of the register's cups, on its floor, its middle at the origin: in two or three files, each coin leaning on the one behind it as
 * a roll that's slid over does, their faces up; the more of them the closer */
export function cupShape(set: CashSet, v: number, n: number): THREE.BufferGeometry {
  const s = new Stamp(), { r, t } = set.coin(v), files = Math.floor(CUP.w / (2 * r + 0.0006)), each = Math.min(Math.floor(CUP_MOST / files), Math.ceil(n / files)), wide = CUP.w / files
  const room = CUP.d - 2 * r - 0.006, step = Math.min(r * 1.16, each > 1 ? room / (each - 1) : room), tip = Math.asin(Math.min(0.5, t / step)), run = (each - 1) * step
  // (a few of them a little behind the cup's middle, where they're seen over the drawer's front; the more, the nearer it they reach)
  const near = Math.min(room / 2, Math.max(run / 2 - CUP.d * 0.09, run - room / 2))
  const tile = set.piece(`Tile${v}`)
  for (let f = 0; f < files; f++) {
    const m = Math.min(each, Math.floor(n / files) + (f < n % files ? 1 : 0))
    for (let i = m - 1; i >= 0; i--) {
      const x = (f - (files - 1) / 2) * wide + (jog(v + f, i) - 0.5) * (wide - 2 * r) * 0.7, z = near - i * step
      // (the last lies nearly flat, none behind it to lie on)
      const a = i === m - 1 ? tip * 0.35 : tip
      // (a touch darker, down in their cup: in full light the silver ones were white)
      s.add(tile, lying(x, r * Math.sin(a), z, (jog(v + f, i + 50) - 0.5) * 0.9, a), 1, 0.86)
    }
  }
  return s.shape()
}

// ---------------------------------------------------------------- on the change tray and in a hand
/** how far each note laid down on the last is up from it (m): one's 0.1 mm, and lies with a curl to it */
export const NOTE_UP = 0.0009
/** `n` of a note one on another, its long side along x, each a little askew */
export function notesShape(set: CashSet, v: number, n: number): THREE.BufferGeometry {
  const s = new Stamp()
  if (n > 4) pile(s, set, v, n, 0, 0, 0, { ry: 0 })
  else for (let i = 0; i < n; i++) s.add(set.piece(`Note${v}`), lying(0.0014 * i, NOTE_UP * i, 0.001 * i, (i % 2 ? 0.05 : -0.02) * Math.min(1, i)))
  return s.shape()
}
/** `n` of a coin in a little stack */
export function coinsShape(set: CashSet, v: number, n: number): THREE.BufferGeometry {
  const s = new Stamp(), { r, t } = set.coin(v)
  for (let i = 0; i < n; i++) s.add(set.piece(`Coin${v}`), lying((jog(v, i) - 0.5) * r * 0.2, t * i, (jog(v, i + 7) - 0.5) * r * 0.2, jog(v, i + 3) * 1.2 - 0.6))
  return s.shape()
}
/** the biggest note there is of them */
export const noteTop = (set: CashSet) => CASH[set.cur].notes[0]
/** a handful of the small change, a few of each kind heaped, about the hand's middle */
export function handfulShape(set: CashSet): THREE.BufferGeometry {
  const s = new Stamp(), cs = CASH[set.cur].coins
  // (round the middle, the big ones in it, the rest leaning on them)
  const lay = [0, 1, 1, 2, 2, 3, 3, 3, 4, 5, 0, 2, 1].map((i) => cs[Math.min(i, cs.length - 1)])
  lay.forEach((v, i) => {
    const { t } = set.coin(v), a = i * 2.4, q = i < 2 ? 0.004 : 0.008 + 0.0022 * i
    s.add(set.piece(`Coin${v}`), lying(Math.cos(a) * q, t * 0.6 * Math.max(0, 6 - i * 0.45), Math.sin(a) * q * 0.8, a, (i % 3 - 1) * 0.16))
  })
  return s.shape()
}
/** what a big note's changed into in a hand: five of the small note (`v`), and one of the next on them */
export function smallNotesShape(set: CashSet, v: number): THREE.BufferGeometry {
  const s = new Stamp(), next = CASH[set.cur].notes.filter((k) => k > v).pop() ?? v
  for (let i = 0; i < 5; i++) s.add(set.piece(`Note${v}`), lying(0.0012 * (i % 3), NOTE_UP * 0.7 * i, 0.0015 * (i % 2), (i - 2) * 0.03))
  s.add(set.piece(`Note${next}`), lying(0.003, NOTE_UP * 0.7 * 5, 0.002, 0.08))
  return s.shape()
}
/** how far one coin lies along from the last of its kind, on it, and how far each kind's from the next (m) */
const RUN = 0.0105, APART = 0.004
/** coins laid out on a tray by whoever gives them, about the origin: a kind's together, each half over the last, a kind beside the next, in as many rows as they
 * take within `wide`, the big ones first */
function coinsLaid(s: Stamp, set: CashSet, list: readonly number[], wide: number, x0: number, y: number, z0: number, deep: number) {
  const kinds: { v: number; n: number }[] = []
  for (const v of list) { const last = kinds[kinds.length - 1]; if (last?.v === v) last.n++; else kinds.push({ v, n: 1 }) }
  const rows: { v: number; n: number; w: number }[][] = [[]]
  let used = 0
  for (const { v, n } of kinds) {
    const w = 2 * set.coin(v).r + RUN * (n - 1)
    if (used && used + APART + w > wide) { rows.push([]); used = 0 }
    rows[rows.length - 1].push({ v, n, w })
    used += (used ? APART : 0) + w
  }
  rows.forEach((row, j) => {
    let x = x0 - (row.reduce((a, k) => a + k.w, 0) + APART * (row.length - 1)) / 2
    const z = z0 + (j - (rows.length - 1) / 2) * deep
    for (const { v, n, w } of row) {
      const { r, t } = set.coin(v), tip = Math.asin(t / RUN)
      for (let i = 0; i < n; i++) {
        // (each with its left side up on the last one)
        const a = i ? tip : 0
        M.makeRotationFromEuler(E.set(0, (jog(v, i) - 0.5) * 0.8, -a, 'ZYX')).setPosition(x + r + RUN * i, y + r * Math.sin(a), z + (jog(v, i + 4) - 0.5) * 0.002)
        s.add(set.piece(`Coin${v}`), M)
      }
      x += w + APART
    }
  })
}
/** what the change tray has room for: how wide a row of coins, how far one row's from the next; where the notes lie on it, and the coins beside them (its frame: +z the
 * customers' side) */
const TRAY = { wide: 0.18, row: 0.026, notes: 0.031, coins: -0.034 }
/** the change as it's laid on the tray (its frame, its floor at y 0): its notes one on another along it, its coins beside them, or in its middle with no notes; the
 * two apart, so the coins can be on the notes in a hand (none of either: null) */
export function changeShapes(set: CashSet, list: readonly number[]): { notes: THREE.BufferGeometry | null; coins: THREE.BufferGeometry | null } {
  const ns = list.filter((v) => isNote(v, set.cur)), cs = list.filter((v) => !isNote(v, set.cur))
  let notes: THREE.BufferGeometry | null = null, coins: THREE.BufferGeometry | null = null
  if (ns.length) {
    const s = new Stamp()
    ns.forEach((v, i) => s.add(set.piece(`Note${v}`), lying(0.004 * i, NOTE_UP * i, TRAY.notes, i % 2 ? -0.05 : 0.05)))
    notes = s.shape()
  }
  if (cs.length) {
    const s = new Stamp()
    coinsLaid(s, set, cs, TRAY.wide, 0, 0, ns.length ? TRAY.coins : 0, TRAY.row)
    coins = s.shape()
  }
  return { notes, coins }
}
/** what a customer pays with, about the origin: their notes, each a little askew on the last, and any coins on them */
export function tenderShape(set: CashSet, list: readonly number[]): THREE.BufferGeometry | null {
  if (!list.length) return null
  const s = new Stamp(), ns = list.filter((v) => isNote(v, set.cur)), cs = list.filter((v) => !isNote(v, set.cur))
  ns.forEach((v, i) => s.add(set.piece(`Note${v}`), lying(i * 0.005, i * NOTE_UP, i * 0.005, 0.07 * i)))
  if (cs.length) coinsLaid(s, set, cs, 0.1, 0, ns.length ? ns.length * NOTE_UP + 0.0014 : 0, 0, 0.022)
  return s.shape()
}

// ---------------------------------------------------------------- the one shown
const read = new Map<Currency, CashSet>(), told = new Set<() => void>()
let shown: CashSet | null = null
/** the money that's drawn now: the currency picked, once its file's here; none till the first is */
export const cashNow = () => shown
export const onCash = (f: () => void) => { told.add(f); return () => { told.delete(f) } }
/** a mesh given the money it's to show: `of` says which (made again only as that or the currency's changed), `make` puts it together. For what's put in a hand or
 * in a drawer by the frame's own code (Cash.tsx's CashPile, where it's drawn by a component) */
export function dressCash(m: THREE.Mesh, set: CashSet, of: unknown, make: (set: CashSet) => THREE.BufferGeometry) {
  const u = m.userData as { cash?: CashSet; of?: unknown }
  if (u.cash === set && u.of === of) return
  u.cash = set
  u.of = of
  m.geometry.dispose()
  m.geometry = make(set)
  m.material = set.mat
}
/** a currency's file is here (`scene`): its money drawn from now on, if it's still the one picked. The one drawn before: its pictures off the graphics card */
export function showCash(cur: Currency, scene: THREE.Object3D) {
  let set = read.get(cur)
  if (!set) {
    read.set(cur, set = readCash(cur, scene))
    // (its program made with the rest as the shop loads, not at the drawer's first pull)
    const t = new THREE.Mesh(coinsShape(set, CASH[cur].coins[0], 1), set.mat)
    t.receiveShadow = true
    warmLater(t)
  }
  if (cur !== currencyNow() || shown === set) return
  const was = shown
  shown = set
  for (const f of told) f()
  if (was) for (const t of [was.mat.map, was.mat.normalMap, was.mat.roughnessMap]) t?.dispose()
}
