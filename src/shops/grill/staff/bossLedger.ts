// (item 1238's order book; item 1898, the owner's 「老闆手上用的是甚麼?」: it was a slab with a picture of lines on its face, read as a grater) The boss's
// account book, gone over with the shop shut: open at the middle, its pages rising from the gutter and falling to their edges, a stack of them either
// side; an indigo cloth cover a little larger, a paper label on its front with 帳 on it, a red ribbon out at its foot. And his pen, its gold nib down. One
// picture and one shape each, and their ink. In its own frame: x across the pages, y up them, +z out of them to whoever reads it.
// (item 1949, the owner's 「筆記本的字有點敷衍。」: its words were zigzags) What's on its pages is written out in his hand: the shop's own nights out of its books
// (game/money/ledgerPage), in the page's language and the currency the money's shown in; afresh as any of that changes, in a quiet moment (keepBook).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { colourVertices } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { replaces } from '@/scene/kit/hot'
import { DISHES } from '@/data/menu'
import { currencyNow, moneyFigure, SYMBOL } from '@/data/currency'
import { nameIn, tl, type Lang } from '@/data/i18n'
import { findItem, MENU_MIN, menuEn, partName, type Seasoning } from '@/data/recipes'
import { ledgerOf, RECEIPT_OF, SET_UP, setUpSums, type Ledger, type LedgerPage } from '@/game/money/ledgerPage'
import { BOOK_DAYS } from '@/game/money/moneyWord'
import { CROWD } from '@/game/world/shopState'
import { SHOP_STOCK } from '@/shops/grill/bar'
import { penOver, type PenAt } from '@/game/staff/ledgerPen'

/** half its pages' width and height; its cover's; how far its two halves are off flat; its cover's thickness */
const PW = 0.112, PH = 0.082, CW = 0.119, CH = 0.088, OPEN = 0.17, THICK = 0.004
export const PEN_LEN = 0.15
/** the pages' face from the gutter to their edge: x, z */
const PAGE: readonly (readonly [number, number])[] = [[0, 0.004], [0.012, 0.0145], [0.036, 0.0205], [0.074, 0.0225], [PW, 0.0245]]
/** where the cover's inside is under it */
const inside = (x: number) => Math.abs(x) * OPEN
/** the picture: the two pages, the front cover, plain cloth, the edges of the stack, the ribbon (pixels) */
const W = 1024, H = 1024
const SPREAD = [0, 0, 1024, 750] as const, FRONT = [6, 762, 172, 254] as const, CLOTH = [190, 762, 250, 180] as const, EDGE = [452, 758, 48, 260] as const, RED = [512, 762, 48, 120] as const

// ---- his hand (item 1949)
/** the brush-pen face the shop's own notes are written in (the menu's tags, the chalk board), in the page already; the machine's own school hands where it isn't */
const FACE = '"LXGW WenKai TC"', HAND = `${FACE}, "Klee One", "UD Digi Kyokasho N-R", "Yu Kyokasho", "Kaiti TC", "BiauKai", "DFKai-SB", serif`
const PRINT = '"Noto Sans TC", "Noto Sans JP", "Microsoft JhengHei", "Yu Gothic", sans-serif', SEAL = '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif', STAMP = `"Noto Serif TC", "PMingLiU", "Songti TC", ${SEAL}`
const PAPER = '#f6eeda', INK = '#27335c', RED_INK = '#c4332a'
/** a page's lines: the first's rule, how far apart, how big he writes; where its columns stand from its outer edge (its date, the red rule, what it is, how
 * many (their right), the red rule, the sum (its right)), how wide it is; how far in from the picture's edge each page's writing starts */
const LINE = { top: 92, step: 50, size: 34, head: 42, n: 13 } as const
const COL = { date: 2, ruleA: 76, what: 88, n: 324, ruleB: 336, sum: 454, w: 458 } as const
const PAGE_X = [20, 546] as const
/** where he writes on a page's `k`th line */
const lineAt = (k: number) => LINE.top + (k + 1) * LINE.step - 11
/** a run of numbers of its own: the same every time from the same `seed` */
const runOf = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

type Pen = { ink?: string; /** how hard he presses, 0 to 1 */ press?: number; /** `x` is its right end */ end?: boolean; /** no wider than this: written smaller */ fit?: number; tilt?: number }
/** everything he writes, in ink, on a sheet of its own (`g`) laid over the page's paper after */
function writer(g: CanvasRenderingContext2D, rnd: () => number) {
  const off = (by: number) => (rnd() - 0.5) * 2 * by
  /** a line drawn by hand through `pts`, `fat` px across at its middle, lighter as the pen's put down and lifted */
  const line = (pts: readonly (readonly [number, number])[], fat: number, ink: string = INK) => {
    g.strokeStyle = ink; g.lineCap = 'round'
    const n = pts.length - 1
    for (let k = 0; k < n; k++) {
      const [ax, ay] = pts[k], [bx, by] = pts[k + 1], steps = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 9))
      for (let j = 0; j < steps; j++) {
        const u = j / steps, v = (j + 1) / steps, whole = (k + (j + 0.5) / steps) / n
        g.lineWidth = fat * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, whole * 1.15))) * (0.92 + 0.16 * rnd())
        g.beginPath(); g.moveTo(ax + (bx - ax) * u, ay + (by - ay) * u); g.lineTo(ax + (bx - ax) * v, ay + (by - ay) * v); g.stroke()
      }
    }
  }
  /** `s` written from `x` (or up to it), on the line at `y`: each character by itself, a little off the line, a little turned, some pressed harder; where it
   * begins and ends */
  const write = (s: string, x: number, y: number, size: number, p: Pen = {}) => {
    const { ink = INK, press = 0.35, end = false, fit = Infinity } = p
    g.font = `400 ${size}px ${HAND}`
    const wide = g.measureText(s).width, k = wide > fit ? Math.max(0.62, fit / wide) : 1
    if (k < 1) g.font = `400 ${size * k}px ${HAND}`
    const chars = [...s], wides = chars.map((c) => g.measureText(c).width), all = wides.reduce((n, w) => n + w, 0)
    // (still too wide at its smallest: closer together)
    const close = all > fit ? fit / all : 1, tilt = (p.tilt ?? 0) + off(0.012), x0 = end ? x - all * close : x, em = size * k
    g.fillStyle = ink; g.strokeStyle = ink; g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; g.textAlign = 'center'
    let at = x0, bears = press + 0.14 + off(0.12)
    for (let i = 0; i < chars.length; i++) {
      const w = wides[i] * close, c = chars[i]
      // (harder and lighter as he goes along, from one character to the next a little: the nib full as it's put down, running lighter after)
      bears += (press - bears) * 0.22 + off(0.13)
      if (c.trim()) {
        const plain = /[\d.,:×/−＋-]/.test(c), hard = Math.max(0, Math.min(1, bears))
        g.save()
        g.translate(at + w / 2 + off(em * 0.012), y + (at - x0) * tilt + off(em * (plain ? 0.022 : 0.034)))
        g.rotate(off(plain ? 0.035 : 0.05)); g.scale(1 + off(0.035), 1 + off(plain ? 0.03 : 0.05))
        g.globalAlpha = 0.82 + 0.18 * hard
        g.fillText(c, 0, 0)
        g.lineWidth = em * (0.01 + 0.04 * hard)
        g.strokeText(c, 0, 0)
        g.restore()
      }
      at += w * (1 + off(0.02))
    }
    return { x0, x1: at }
  }
  /** a ring round it, by hand: a little more than once round, not closing where it began */
  const ring = (x0: number, x1: number, y: number, h: number) => {
    const cx = (x0 + x1) / 2, cy = y - h * 0.36, a = (x1 - x0) / 2 + 9, b = h * 0.62, from = -2.5 + off(0.3), pts: [number, number][] = []
    for (let k = 0; k <= 26; k++) { const u = k / 26, t = from + u * Math.PI * 2.16, r = 0.95 + 0.09 * u; pts.push([cx + Math.cos(t) * a * r, cy + Math.sin(t) * b * r + off(0.7)]) }
    line(pts, 2.5, RED_INK)
  }
  return { off, line, write, ring }
}
type Writer = ReturnType<typeof writer>

/** a small fish on its skewer over the smoke, drawn in the corner while he thought */
function doodle(p: Writer, x: number, y: number, s: number) {
  const at = (u: number, v: number): [number, number] => [x + u * s + p.off(0.5), y + v * s + p.off(0.5)], arc = (n: number, f: (t: number) => [number, number]) => Array.from({ length: n + 1 }, (_, k) => f(k / n))
  for (const e of [-1, 1]) p.line(arc(12, (t) => at(-0.5 + t * 0.94, e * 0.2 * Math.sin(Math.PI * t) ** 0.8)), 2.2)
  p.line([at(0.43, 0), at(0.66, -0.18), at(0.6, 0), at(0.67, 0.18), at(0.43, 0)], 2)
  p.line(arc(6, (t) => at(-0.27 + 0.05 * Math.sin(Math.PI * t), -0.13 + t * 0.26)), 1.8)
  for (const [u, v] of [[-0.1, -0.04], [0.06, 0.03], [0.21, -0.03]] as const) p.line(arc(5, (t) => at(u + 0.05 * Math.sin(Math.PI * t), v - 0.06 + t * 0.12)), 1.4)
  p.line(arc(8, (t) => at(-0.37 + Math.cos(t * 6.6) * 0.022, -0.035 + Math.sin(t * 6.6) * 0.022)), 2.2)
  p.line([at(-0.86, 0.1), at(-0.52, 0.02)], 2); p.line([at(0.66, -0.02), at(0.92, -0.08)], 2)
  for (const u of [-0.22, 0.04, 0.28]) p.line(arc(9, (t) => at(u + 0.045 * Math.sin(t * 7), -0.34 - t * 0.26)), 1.5)
}

/** a word for tomorrow, at the right page's foot, one a night by turns: [zh, ja, en] */
const MEMO: readonly (readonly [string, string, string])[] = [
  ['明天買：檸檬、蔥', '明日：レモン、ねぎ', 'Tomorrow: lemons, leeks'],
  ['鐵網記得刷', '網をこすっておく', 'Scrub the grill net'],
  ['備長炭再叫兩箱', '備長炭をもう二箱', 'Two more boxes of charcoal'],
  ['香魚：問有沒有大尾的', '鮎：大きめがあるか聞く', 'Ask for bigger sweetfish'],
  ['酒杯破了一個，補', 'グラス一つ割れた、補充', 'One cup broken: replace'],
]

/** the page's paper, and what's printed on it */
function paper(g: CanvasRenderingContext2D, rnd: () => number) {
  const w = SPREAD[2], h = SPREAD[3] + 5
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h)
  for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '150, 116, 70' : '255, 252, 240'}, ${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 16, 0.7 + rnd()) }
  // (darker into the gutter, a breath of it at the edges)
  const shade = g.createLinearGradient(0, 0, w, 0)
  for (const [at, a] of [[0, 0.12], [0.05, 0], [0.43, 0.04], [0.5, 0.42], [0.57, 0.04], [0.95, 0], [1, 0.12]]) shade.addColorStop(at, `rgba(120, 84, 44, ${a})`)
  g.fillStyle = shade; g.fillRect(0, 0, w, h)
  for (const x of PAGE_X) {
    g.fillStyle = '#6f86ae'; g.fillRect(x, LINE.top - 12, COL.w, 2.4); g.fillRect(x, LINE.top - 6, COL.w, 1.6)
    for (let k = 1; k <= LINE.n; k++) { g.fillStyle = '#b4c0d4'; g.fillRect(x, LINE.top + k * LINE.step, COL.w, 1.5) }
    g.fillStyle = '#d9776b'; for (const r of [COL.ruleA, COL.ruleB]) g.fillRect(x + r, LINE.top - 6, 1.8, LINE.n * LINE.step + 6)
  }
}
/** one page's lines, and its total ruled over and twice under */
function writePage(p: Writer, rnd: () => number, page: LedgerPage, x: number) {
  p.write(page.head, x + 88, LINE.top - 24, LINE.head, { press: 0.75, fit: COL.w - 96 })
  page.lines.forEach((l, k) => {
    const y = lineAt(k), ink = l.red ? RED_INK : INK, size = LINE.size, todo = l.done !== undefined, wide = COL.sum - COL.ruleB - 8
    if (l.date) p.write(l.date, x + COL.date, y, size * 0.9, { fit: COL.ruleA - COL.date - 6 })
    const wrote = p.write(l.what, x + COL.what, y, size, { ink: l.ring ? INK : ink, press: 0.3 + rnd() * 0.25, fit: todo ? COL.w - COL.what : (l.n ? COL.n - 60 : COL.n) - COL.what })
    if (todo) {
      // (a box to it, ticked in the red pen once it's done)
      const bx = x + 28
      p.line([[bx, y - 24], [bx + 25, y - 25], [bx + 26, y], [bx + 1, y + 1], [bx, y - 24]], 2)
      if (l.done) p.line([[bx + 4, y - 15], [bx + 12, y - 3], [bx + 34, y - 34]], 4.4, RED_INK)
    }
    if (l.ring) p.ring(wrote.x0, wrote.x1, y, size)
    if (l.n) p.write(l.n, x + COL.n, y, size * 0.92, { ink: l.ring ? INK : ink, end: true, fit: 70 })
    if (l.sum && l.was) {
      // (put down wrong: two red strokes through it, the right one over it, small)
      const bad = p.write(l.was, x + COL.sum, y + 3, size * 0.86, { end: true, fit: wide })
      for (const d of [-3, 3]) p.line([[bad.x0 - 5, y - 7 + d + p.off(1.5)], [bad.x1 + 4, y - 9 + d + p.off(1.5)]], 2, RED_INK)
      p.write(l.sum, x + COL.sum, y - 25, size * 0.7, { end: true, press: 0.6, fit: wide })
    } else if (l.sum) p.write(l.sum, x + COL.sum, y, size, { ink, end: true, press: 0.4, fit: wide })
  })
  if (page.note) p.write(page.note, x + COL.what, lineAt(page.lines.length + 2), 30, { press: 0.15, fit: COL.w - COL.what - 10, tilt: -0.02 })
  if (!page.total) return
  const y = lineAt(page.lines.length) + 3, { what, sum, red } = page.total
  p.line([[x + COL.what - 4, y - LINE.step + 14], [x + COL.sum + 4, y - LINE.step + 12]], 2.6)
  p.write(what, x + COL.what, y, LINE.size * 1.1, { press: 0.85, fit: 150 })
  const s = p.write(sum, x + COL.sum, y, LINE.size * 1.18, { ink: red ? RED_INK : INK, end: true, press: 0.95, fit: 190 })
  for (const d of [9, 15]) p.line([[s.x0 - 10, y + d + p.off(0.8)], [x + COL.sum + 6, y + d - 1.5 + p.off(0.8)]], 2.4, RED_INK)
}
/** a seal stamped at (`x`, `y`): settled; round with its one character, a box round a word in letters; its red patchy */
function seal(g: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, word: string, lang: Lang) {
  const one = word.length === 1
  g.save(); g.translate(x, y); g.rotate(-0.14); g.globalAlpha = 0.86
  g.strokeStyle = RED_INK; g.lineJoin = 'round'
  if (one) { g.lineWidth = 4.6; g.beginPath(); g.arc(0, 0, 29, 0, Math.PI * 2); g.stroke() } else { g.lineWidth = 3.8; g.strokeRect(-34, -17, 68, 34) }
  g.fillStyle = RED_INK; g.font = one ? `700 36px ${lang === 'zh' ? STAMP : SEAL}` : `700 23px ${PRINT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 0, 2, 58)
  g.globalAlpha = 0.5; g.fillStyle = PAPER
  for (let k = 0; k < 26; k++) g.fillRect((rnd() - 0.5) * 60, (rnd() - 0.5) * 60, 1 + rnd() * 3.2, 0.8 + rnd() * 1.4)
  g.restore()
}
/** the charcoal man's receipt, printed, taped in a little crooked at the left page's foot */
function receipt(g: CanvasRenderingContext2D, lang: Lang) {
  const [zh, ja, en, boxes] = SET_UP[RECEIPT_OF], paid = setUpSums(moneyFigure)[RECEIPT_OF]
  g.save(); g.translate(PAGE_X[0] + 330, LINE.top + 11.72 * LINE.step); g.rotate(-0.05)
  g.fillStyle = 'rgba(80, 58, 30, 0.26)'; g.fillRect(-103, -47, 212, 108); g.fillStyle = '#fdfcf6'; g.fillRect(-106, -51, 212, 108)
  g.fillStyle = '#3c4150'; g.textBaseline = 'alphabetic'
  const row = (a: string, b: string, y: number, font: string) => { g.font = font; g.textAlign = 'left'; g.fillText(a, -92, y, 110); g.textAlign = 'right'; g.fillText(b, 92, y, 80) }
  g.textAlign = 'center'; g.font = `700 19px ${PRINT}`; g.fillText(tl(lang, '收　據', '領 収 書', 'RECEIPT'), 0, -21)
  row(`${tl(lang, zh, ja, en)} ×${boxes}`, paid, 8, `400 17px ${PRINT}`)
  g.fillRect(-92, 18, 184, 1.4)
  row(tl(lang, '合計', '合計', 'Total'), SYMBOL[currencyNow()] + paid, 42, `700 19px ${PRINT}`)
  g.fillStyle = 'rgba(232, 200, 120, 0.82)'; g.fillRect(-38, -64, 72, 25); g.fillStyle = 'rgba(255, 246, 214, 0.35)'; g.fillRect(-38, -64, 72, 6)
  g.restore()
}
/** the two pages written out afresh in `g`, a part of it at each step (a page's a few hundredths of a second of the page's time) */
function* writePages(g: CanvasRenderingContext2D, led: Ledger, lang: Lang, day: number) {
  const w = SPREAD[2], h = SPREAD[3], rnd = runOf(7 + day * 131), sheet = document.createElement('canvas')
  sheet.width = w; sheet.height = h
  const s = sheet.getContext('2d')!, p = writer(s, rnd)
  writePage(p, rnd, led.left, PAGE_X[0])
  yield
  writePage(p, rnd, led.right, PAGE_X[1])
  yield
  const foot = LINE.top + 12 * LINE.step + 28, [zh, ja, en] = MEMO[day % MEMO.length], roomy = led.right.lines.length + (led.right.total ? 1 : 0) < 9
  p.write(tl(lang, zh, ja, en), PAGE_X[1] + 6, foot, 30, { press: 0.2, fit: 310, tilt: -0.012 })
  if (roomy) doodle(p, PAGE_X[1] + 300, lineAt(9), 118)
  else doodle(p, PAGE_X[1] + 388, foot - 16, 74)
  // (the ink as it went on: thinner here and there as the nib ran dry)
  s.globalCompositeOperation = 'destination-out'
  for (let k = 0; k < 150; k++) {
    const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 46, f = s.createRadialGradient(x, y, 0, x, y, r)
    f.addColorStop(0, `rgba(0, 0, 0, ${0.05 + rnd() * 0.2})`); f.addColorStop(1, 'rgba(0, 0, 0, 0)')
    s.fillStyle = f; s.fillRect(x - r, y - r, r * 2, r * 2)
  }
  yield
  paper(g, rnd)
  // (laid on the paper a thread of it at a time, each a hair to a side: the edges of what's written not quite even, as ink takes to paper)
  const a = rnd() * 6, b = rnd() * 6
  g.save(); g.globalCompositeOperation = 'multiply'
  for (let y = 0; y < h; y += 3) g.drawImage(sheet, 0, y, w, 3, 0.7 * Math.sin(y * 0.23 + a) + 0.4 * Math.sin(y * 0.61 + b), y, w, 3)
  g.restore()
  sheet.width = sheet.height = 0
  for (const [k, page] of [led.left, led.right].entries()) if (page.stamp && page.total) seal(g, rnd, PAGE_X[k] + 40, lineAt(page.lines.length) - 8, page.stamp, lang)
  receipt(g, lang)
}

/** the picture's canvas: its cloth, its label, its stack's edges and its ribbon; its pages blank till they're written */
const SHEET = typeof document === 'undefined' ? null : (() => {
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!, box = (r: readonly number[], fill: string) => { g.fillStyle = fill; g.fillRect(r[0], r[1], r[2], r[3]) }
  box([0, 0, W, H], '#2c3a63')
  paper(g, runOf(7))
  // the cloth: its weave; the front's label, a double rule round it
  for (const r of [FRONT, CLOTH]) { g.fillStyle = 'rgba(255, 255, 255, 0.05)'; for (let y = 0; y < r[3]; y += 4) g.fillRect(r[0], r[1] + y, r[2], 1.4); g.fillStyle = 'rgba(0, 0, 0, 0.08)'; for (let x = 0; x < r[2]; x += 4) g.fillRect(r[0] + x, r[1], 1.4, r[3]) }
  g.fillStyle = '#f4ecd8'; g.fillRect(FRONT[0] + 51, FRONT[1] + 31, 70, 147)
  g.strokeStyle = '#8c2f28'; g.lineWidth = 2.8; g.strokeRect(FRONT[0] + 56, FRONT[1] + 36, 60, 137)
  g.fillStyle = '#1d1a18'; g.font = `700 54px ${SEAL}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('帳', FRONT[0] + 86, FRONT[1] + 76); g.fillText('簿', FRONT[0] + 86, FRONT[1] + 135)
  // the stack's edges: leaf on leaf
  box(EDGE, '#efe4c9'); g.fillStyle = 'rgba(120, 92, 52, 0.45)'; for (let x = 1; x < EDGE[2]; x += 5) g.fillRect(EDGE[0] + x, EDGE[1], 1.7, EDGE[3])
  box(RED, '#c23b2e')
  return c
})()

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

const BOOK_TEX = SHEET && (() => {
  const t = new THREE.CanvasTexture(SHEET)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  // (small lettering: twice the size a weaker machine's pictures are held at, textureCap)
  t.userData.capScale = 2
  return t
})()
const BOOK_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: BOOK_TEX })

/** a dish's name by its key on the menu (data/recipes' recipeKey), whether it's on it still or not; as a book's kept, what it is alone where all of its name's
 * too long for the line (`LONG` characters) */
const LONG = 7
const dishIn = (lang: Lang) => (key: string) => {
  const d = DISHES[0], [one, ...more] = key.split('&'), [id, dabs] = one.split('|'), on = (dabs ? dabs.split('+') : []) as Seasoning[], it = findItem(d, id)
  if (!it) return null
  const full = lang === 'en' ? menuEn(nameIn('en', it), on, id).en : partName(it, d.roast?.names[id] ?? it.name, id, on, lang, d.roast ? 'grill' : 'plain')
  return (full.length > (lang === 'en' ? LONG * 2 : LONG) ? nameIn(lang, it) : full) + (more.length ? tl(lang, '等', 'ほか', '+') : '')
}
/** how long his hand's letters are waited for before it's written in another (ms): written again in his as they come */
const LETTERS_MS = 5000
/** how many kinds of food are in for the fridges to be full enough to open on */
const IN_STOCK = 12
/** what the pages were last written from, seen at a glance; what's in them; whether his hand's letters were there for it, and when to ask for them again (ms) */
const WROTE = { days: null as unknown, lang: '', cur: '', menu: -1, crew: false, stock: null as unknown, key: '', hand: false, ask: 0, busy: false, n: 0, ms: 0,
  /** what's on the right page, for his pen to go down: how many lines, and whether there's a total under them */ rows: 8, summed: true }
type Idle = (f: () => void, o: { timeout: number }) => unknown
const whenIdle: Idle = typeof window !== 'undefined' && 'requestIdleCallback' in window ? (f, o) => window.requestIdleCallback(f, o) : (f) => setTimeout(f, 30)
/**
 * (item 1949) The book kept up: its pages written out afresh, in a quiet moment, as there's another night in the shop's books, the money's shown in another
 * currency or the page's in another language, or, before the first night, one more thing's been seen to. Asked every frame he's drawn (nothing to it when
 * none of that's changed), so it's done well before he next takes it up
 */
export function keepBook(lang: Lang) {
  const w = WROTE, days = BOOK_DAYS.days, cur = currencyNow(), now = performance.now()
  if (w.busy || !SHEET || !BOOK_TEX) return
  const same = w.days === days && w.lang === lang && w.cur === cur && (days.length > 0 || (w.menu === CROWD.menu && w.crew === CROWD.crewFull && w.stock === SHOP_STOCK.count))
  if (same && (w.hand || now < w.ask)) return
  Object.assign(w, { days, lang, cur, menu: CROWD.menu, crew: CROWD.crewFull, stock: SHOP_STOCK.count, ask: now + 5000 })
  const ready = { menu: CROWD.menu >= (MENU_MIN[DISHES[0].id] ?? 1), crew: CROWD.crewFull, stock: Object.values(SHOP_STOCK.count).filter((n) => n > 0).length >= IN_STOCK }
  const led = ledgerOf({ days, lang, figure: moneyFigure, dish: dishIn(lang), ready })
  if (led.key === w.key && w.hand) return
  w.busy = true
  const last = days.reduce((n, d) => Math.max(n, d.day), 1), words = led.key + MEMO.flat().join('') + '０123456789'
  const letters = Promise.resolve(document.fonts?.load(`400 ${LINE.size}px ${FACE}`, words)).then((f) => !!f?.length, () => false)
  void Promise.race([letters, new Promise<boolean>((r) => { setTimeout(() => r(false), LETTERS_MS) })]).then((hand) => {
    // (written already, and his hand's letters no nearer than they were)
    if (led.key === w.key && hand === w.hand) { w.busy = false; return }
    const steps = writePages(SHEET.getContext('2d')!, led, lang, last)
    w.ms = 0
    const go = () => {
      const t = performance.now(), done = steps.next().done
      w.ms = Math.max(w.ms, performance.now() - t)
      if (!done) { whenIdle(go, { timeout: 1500 }); return }
      BOOK_TEX.needsUpdate = true
      Object.assign(w, { key: led.key, hand, busy: false, n: w.n + 1, rows: led.right.lines.length, summed: !!led.right.total })
    }
    whenIdle(go, { timeout: 1500 })
  })
}
const PEN: PenAt = { row: 0, across: 0, up: 1 }, NIB = { x: 0, y: 0, z: 0 }, NIB_UP = 0.022
/** (item 1949) where his pen's nib is `t` s into going over the book (game/staff/ledgerPen), in the book's own frame: down the lines on its right page, under
 * their total, on the first blank line after */
export function nibAt(t: number) {
  const { row, across, up } = penOver(t, WROTE.rows, WROTE.summed, PEN)
  NIB.x = ((PAGE_X[1] + COL.what + across * (COL.sum - COL.what)) / SPREAD[2]) * 2 * PW - PW
  NIB.y = PH - ((lineAt(row) + 3) / SPREAD[3]) * 2 * PH
  // (the page's face there, from one of its places to the next; lifted no more than NIB_UP off it)
  let k = 1
  while (k < PAGE.length - 1 && PAGE[k][0] < NIB.x) k++
  const [xa, za] = PAGE[k - 1], [xb, zb] = PAGE[k]
  NIB.z = za + (zb - za) * Math.min(1, Math.max(0, (NIB.x - xa) / (xb - xa))) + 0.0006 + up * NIB_UP
  return NIB
}
replaces(import.meta.hot, () => { WROTE.busy = true })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ledger: { sheet: SHEET, wrote: WROTE, pen: PEN, nib: NIB } })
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
