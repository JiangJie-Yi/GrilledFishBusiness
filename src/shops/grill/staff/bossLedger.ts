// (item 1238's order book; item 1898, the owner's 「老闆手上用的是甚麼?」: it was a slab with a picture of lines on its face, read as a grater) The boss's
// account book, gone over with the shop shut: open at the middle, its pages rising from the gutter and falling to their edges, a stack of them either
// side; an indigo cloth cover a little larger, a paper label on its front with 帳 on it, a red ribbon out at its foot. On its left page the day's
// buying, on its right the night's takings, a slip pasted in, the total underlined, 済 stamped by it. And his pen, its gold nib down. One picture and
// one shape each, and their ink. In its own frame: x across the pages, y up them, +z out of them to whoever reads it.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { colourVertices } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'

/** half its pages' width and height; its cover's; how far its two halves are off flat; its cover's thickness */
const PW = 0.112, PH = 0.082, CW = 0.119, CH = 0.088, OPEN = 0.17, THICK = 0.004
/** how far out of the pages' middle their face is where the pen writes (x about 0.05) */
export const LEDGER_FACE = 0.021
export const PEN_LEN = 0.15
/** the pages' face from the gutter to their edge: x, z */
const PAGE: readonly (readonly [number, number])[] = [[0, 0.004], [0.012, 0.0145], [0.036, 0.0205], [0.074, 0.0225], [PW, 0.0245]]
/** where the cover's inside is under it */
const inside = (x: number) => Math.abs(x) * OPEN
/** the picture: the two pages, the front cover, plain cloth, the edges of the stack, the ribbon (pixels) */
const W = 512, H = 256
const SPREAD = [0, 0, 350, 256] as const, FRONT = [356, 0, 122, 180] as const, CLOTH = [356, 186, 122, 66] as const, EDGE = [484, 0, 24, 180] as const, RED = [484, 190, 24, 60] as const

function paint() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  // (the same page every time: a little run of numbers of its own)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const box = (r: readonly number[], fill: string) => { g.fillStyle = fill; g.fillRect(r[0], r[1], r[2], r[3]) }
  box([0, 0, W, H], '#2c3a63')
  box(SPREAD, '#f6eeda')
  // (darker into the gutter, a breath of it at the edges)
  const shade = g.createLinearGradient(0, 0, SPREAD[2], 0)
  for (const [at, a] of [[0, 0.1], [0.06, 0], [0.42, 0.04], [0.5, 0.42], [0.58, 0.04], [0.94, 0], [1, 0.1]]) shade.addColorStop(at, `rgba(120, 84, 44, ${a})`)
  g.fillStyle = shade; g.fillRect(...SPREAD)
  // a word in his hand: up and down as it goes along
  const word = (x: number, y: number, w: number, h: number, ink = '#2a2f45', fat = 1.5) => {
    g.strokeStyle = ink; g.lineWidth = fat; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath()
    for (let k = 0, n = Math.max(3, Math.round(w / 3.4)); k <= n; k++) { const px = x + (w * k) / n, py = y - (k % 2 ? h * (0.55 + 0.45 * rnd()) : h * 0.16 * rnd()); if (k && rnd() > 0.16) g.lineTo(px, py); else g.moveTo(px, py) }
    g.stroke()
  }
  for (const side of [0, 1]) {
    const x0 = side ? 188 : 12, x1 = side ? 338 : 162
    // (its heading, ruled under twice; the red rule down by the dates and by the sums)
    word(x0 + 34, 27, side ? 56 : 48, 12, '#1f2438', 2.4)
    g.fillStyle = '#6f86ae'; g.fillRect(x0, 34, x1 - x0, 1.4); g.fillRect(x0, 37, x1 - x0, 1)
    g.fillStyle = '#d0574a'; g.fillRect(x0 + 26, 34, 1.4, 210); g.fillRect(x1 - 44, 34, 1.4, 210)
    for (let k = 0; k < 13; k++) {
      const y = 53 + k * 15
      g.fillStyle = '#b9c4d6'; g.fillRect(x0, y + 2, x1 - x0, 1)
      if (k > (side ? 8 : 11)) continue
      if (k % 3 === 0) word(x0 + 5, y, 15, 7)
      word(x0 + 33, y, 26 + rnd() * 38, 8)
      const w = 14 + rnd() * 20
      word(x1 - 5 - w, y, w, 7.5, k === 4 ? '#c23b2e' : '#2a2f45')
    }
  }
  // (the total: underlined twice, ringed in red, stamped as paid)
  word(286, 203, 48, 11, '#1f2438', 2.3)
  g.fillStyle = '#c23b2e'; g.fillRect(282, 208, 56, 1.8); g.fillRect(282, 212, 56, 1.2)
  g.strokeStyle = '#c23b2e'; g.lineWidth = 2.6; g.beginPath(); g.arc(214, 214, 15, 0, Math.PI * 2); g.stroke()
  g.fillStyle = '#c23b2e'; g.font = '700 19px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('済', 214, 215)
  // (a slip pasted in on the left page, a little crooked, taped)
  g.save(); g.translate(112, 196); g.rotate(-0.07)
  g.fillStyle = 'rgba(80, 58, 30, 0.28)'; g.fillRect(-25, -31, 56, 68); g.fillStyle = '#ffffff'; g.fillRect(-28, -34, 56, 68)
  for (let k = 0; k < 5; k++) word(-22, -20 + k * 10, 14 + rnd() * 12, 4.5, '#5a5f6b', 1.1), word(8, -20 + k * 10, 14, 4.5, '#5a5f6b', 1.1)
  g.fillStyle = 'rgba(232, 200, 120, 0.85)'; g.fillRect(-12, -40, 24, 10); g.restore()
  // the cloth: its weave; the front's label, a double rule round it
  for (const r of [FRONT, CLOTH]) { g.fillStyle = 'rgba(255, 255, 255, 0.05)'; for (let y = 0; y < r[3]; y += 3) g.fillRect(r[0], r[1] + y, r[2], 1); g.fillStyle = 'rgba(0, 0, 0, 0.08)'; for (let x = 0; x < r[2]; x += 3) g.fillRect(r[0] + x, r[1], 1, r[3]) }
  g.fillStyle = '#f4ecd8'; g.fillRect(FRONT[0] + 36, FRONT[1] + 22, 50, 104)
  g.strokeStyle = '#8c2f28'; g.lineWidth = 2; g.strokeRect(FRONT[0] + 40, FRONT[1] + 26, 42, 96)
  g.fillStyle = '#1d1a18'; g.font = '700 38px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif'; g.fillText('帳', FRONT[0] + 61, FRONT[1] + 53); g.fillText('簿', FRONT[0] + 61, FRONT[1] + 95)
  // the stack's edges: leaf on leaf
  box(EDGE, '#efe4c9'); g.fillStyle = 'rgba(120, 92, 52, 0.45)'; for (let x = 1; x < EDGE[2]; x += 4) g.fillRect(EDGE[0] + x, 0, 1.3, EDGE[3])
  box(RED, '#c23b2e')
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

type V3 = [number, number, number]
/** (u, v) of a place in one of the picture's parts, `a` across it and `b` up it (0..1) */
const uvOf = (r: readonly number[], a: number, b: number): [number, number] => [(r[0] + 0.5 + a * (r[2] - 1)) / W, 1 - (r[1] + 0.5 + (1 - b) * (r[3] - 1)) / H]

function shape() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = []
  const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3()
  /** a four-sided face, wound to look `out`; its corners' own ways out, if it's round */
  const quad = (p: V3[], t: [number, number][], out: V3, own?: V3[]) => {
    N.crossVectors(A.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]), B.set(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2])).normalize()
    const turned = N.x * out[0] + N.y * out[1] + N.z * out[2] < 0
    if (turned) N.negate()
    for (const k of turned ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); uv.push(...t[k]); nor.push(...(own ? own[k] : [N.x, N.y, N.z] as V3)) }
  }
  // the way out of the pages' face at each of its places (round from one to the next)
  const way = PAGE.map((_, k) => { const a = PAGE[Math.max(0, k - 1)], b = PAGE[Math.min(PAGE.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
  for (const s of [-1, 1]) {
    for (let k = 0; k + 1 < PAGE.length; k++) {
      const [xa, za] = PAGE[k], [xb, zb] = PAGE[k + 1], u = (x: number, up: number) => uvOf(SPREAD, (s * x + PW) / (2 * PW), up)
      const na: V3 = [s * way[k][0], 0, way[k][1]], nb: V3 = [s * way[k + 1][0], 0, way[k + 1][1]]
      quad([[s * xa, -PH, za], [s * xb, -PH, zb], [s * xb, PH, zb], [s * xa, PH, za]], [u(xa, 0), u(xb, 0), u(xb, 1), u(xa, 1)], [0, 0, 1], [na, nb, nb, na])
      // (the stack's top and foot, its leaves' edges along them)
      for (const e of [-1, 1]) quad([[s * xa, e * PH, inside(xa)], [s * xb, e * PH, inside(xb)], [s * xb, e * PH, zb], [s * xa, e * PH, za]],
        [uvOf(EDGE, 0, xa / PW), uvOf(EDGE, 0, xb / PW), uvOf(EDGE, 1, xb / PW), uvOf(EDGE, 1, xa / PW)], [0, e, 0])
    }
    const ze = PAGE[PAGE.length - 1][1]
    quad([[s * PW, -PH, inside(PW)], [s * PW, PH, inside(PW)], [s * PW, PH, ze], [s * PW, -PH, ze]], [uvOf(EDGE, 0, 0), uvOf(EDGE, 0, 1), uvOf(EDGE, 1, 1), uvOf(EDGE, 1, 0)], [s, 0, 0])
    // the cover's half: its outside (the front's under the left page, its label upright as it's shut), its inside round the pages, its edges
    const c = (x: number, y: number, back: number): V3 => [s * x, y, inside(x) - back * THICK]
    const o = (a: number, b: number) => uvOf(s < 0 ? FRONT : CLOTH, a, b), q = [uvOf(CLOTH, 0, 0), uvOf(CLOTH, 1, 0), uvOf(CLOTH, 1, 1), uvOf(CLOTH, 0, 1)]
    quad([c(0, -CH, 1), c(CW, -CH, 1), c(CW, CH, 1), c(0, CH, 1)], [o(0, 0), o(1, 0), o(1, 1), o(0, 1)], [0, 0, -1])
    quad([c(0, -CH, 0), c(CW, -CH, 0), c(CW, CH, 0), c(0, CH, 0)], q, [0, 0, 1])
    quad([c(CW, -CH, 1), c(CW, CH, 1), c(CW, CH, 0), c(CW, -CH, 0)], q, [s, 0, 0])
    for (const e of [-1, 1]) quad([c(0, e * CH, 1), c(CW, e * CH, 1), c(CW, e * CH, 0), c(0, e * CH, 0)], q, [0, e, 0])
  }
  // the ribbon, out of the gutter and down past its foot
  const r = [uvOf(RED, 0, 0), uvOf(RED, 1, 0), uvOf(RED, 1, 1), uvOf(RED, 0, 1)]
  for (const f of [-1, 1]) quad([[0.001, -CH - 0.034, 0.002 + f * 0.0006], [0.009, -CH - 0.028, 0.002 + f * 0.0006], [0.009, -PH, 0.008 + f * 0.0006], [0.001, -PH, 0.008 + f * 0.0006]], r, [0, 0, f])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}

const BOOK_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: paint() })
const PEN_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true })
/** the book and the pen, each with its ink (one of each: he has the one) */
export const LEDGER = (() => {
  const book = new THREE.Mesh(shape(), BOOK_MAT)
  const part = (r0: number, r1: number, l: number, y: number, c: string) => { const g = new THREE.CylinderGeometry(r0, r1, l, 6).translate(0, y, 0); colourVertices(g, new THREE.Color(c)); return g }
  const half = PEN_LEN / 2
  const pen = new THREE.Mesh(mergeGeometries([part(0.0058, 0.0062, PEN_LEN - 0.024, 0.012, '#23283a'), part(0.0066, 0.0066, 0.005, half - 0.05, '#d8a93c'), part(0.0056, 0.0012, 0.024, -half + 0.012, '#e0b548')])!, PEN_MAT)
  for (const m of [book, pen]) { m.raycast = NO_RAY; inkModel(m, () => false, { width: 0.003, weld: true }) }
  if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(book.clone(), pen.clone()); warmLater(g) }
  return { book, pen }
})()
