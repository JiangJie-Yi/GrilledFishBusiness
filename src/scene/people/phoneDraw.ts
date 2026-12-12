import type { Lang } from '@/data/i18n'

/*
 * (item 1541, the owner's 「老闆及客人的手機也應該跟著優化，跟櫃檯的品質差不多。」: up close a customer's phone was a white screen blurred into
 * stripes) What the phones' screens are drawn with, the customers' apps (phoneApps) and the boss's (shops/grill/staff/bossPhone): a phone's
 * own bar along its top (the time, the camera's hole, the signal, the wifi, the battery) and the line to swipe home by along its foot; words
 * in the page's language in its own font (no emoji: every mark drawn); round faces, hearts, stars, a few icons, a few photos. Each in the
 * screen's own pixels, the top left its origin.
 */
export type C = CanvasRenderingContext2D

/** the page's language, as App sets it on the page (the in-world words follow it, as the signs' do) */
export const pageLang = (): Lang => {
  const l = typeof document === 'undefined' ? '' : document.documentElement.lang
  return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh'
}

// (a phone's own system font for the Latin letters and figures, then the language's own for the rest: Traditional Chinese, Japanese)
const LATIN = '-apple-system, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial'
const FONTS: Record<Lang, string> = {
  zh: `${LATIN}, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`,
  ja: `${LATIN}, "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", "Meiryo", sans-serif`,
  en: `${LATIN}, sans-serif`,
}
let FACE = FONTS.zh
/** the language the words drawn next are in (its font) */
export const inLang = (l: Lang) => { FACE = FONTS[l] }
export const fontOf = (px: number, weight = 400) => `${weight} ${px}px ${FACE}`

type TextOpts = { weight?: number; align?: CanvasTextAlign; base?: CanvasTextBaseline; max?: number }
/** a line of words at (x, y) (its middle by default), set smaller to fit `max` across if it's longer */
export function text(c: C, s: string, x: number, y: number, px: number, col: string, o: TextOpts = {}) {
  const weight = o.weight ?? 400
  c.font = fontOf(px, weight)
  c.textAlign = o.align ?? 'left'
  c.textBaseline = o.base ?? 'middle'
  c.fillStyle = col
  if (o.max) {
    const w = c.measureText(s).width
    if (w > o.max) c.font = fontOf(Math.max(5, (px * o.max) / w), weight)
  }
  c.fillText(s, x, y)
}
/** a line of words cut to fit `max` across, an ellipsis where it's cut */
export function clipText(c: C, s: string, x: number, y: number, px: number, col: string, max: number, weight = 400) {
  c.font = fontOf(px, weight)
  let t = s
  if (c.measureText(t).width > max) {
    while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1)
    t += '…'
  }
  text(c, t, x, y, px, col, { weight })
}
/** words over lines `lh` apart, broken where they'd go past `max` (at spaces in English, anywhere in Chinese and Japanese), at most `lines` */
export function wrapText(c: C, s: string, x: number, y: number, px: number, col: string, max: number, lh: number, lines: number, weight = 400) {
  c.font = fontOf(px, weight)
  const words = /\s/.test(s) ? s.split(/(?<=\s)/) : [...s]
  let row = '', n = 0
  for (let i = 0; i < words.length; i++) {
    const next = row + words[i]
    if (row && c.measureText(next.trimEnd()).width > max) {
      if (n === lines - 1) { clipText(c, row.trimEnd() + words.slice(i).join(''), x, y + n * lh, px, col, max, weight); return n + 1 }
      text(c, row.trimEnd(), x, y + n * lh, px, col, { weight })
      n++
      row = words[i].trimStart()
    } else row = next
  }
  if (row) { text(c, row.trimEnd(), x, y + n * lh, px, col, { weight }); n++ }
  return n
}

// ---- shapes
export const box = (c: C, x: number, y: number, w: number, h: number, r: number, col: string | CanvasGradient) => {
  c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill()
}
export const pill = (c: C, x: number, y: number, w: number, h: number, col: string | CanvasGradient) => box(c, x, y, w, h, h / 2, col)
export const dot = (c: C, x: number, y: number, r: number, col: string | CanvasGradient) => {
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
}
export const ring = (c: C, x: number, y: number, r: number, col: string | CanvasGradient, wd: number) => {
  c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke()
}
export const stroke = (c: C, pts: number[], col: string, wd: number, close = false) => {
  c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  if (close) c.closePath()
  c.stroke()
}
export const fillPoly = (c: C, pts: number[], col: string | CanvasGradient) => {
  c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill()
}
export const vgrad = (c: C, y0: number, y1: number, stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
export const hgrad = (c: C, x0: number, x1: number, stops: string[]) => {
  const g = c.createLinearGradient(x0, 0, x1, 0)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
/** a line across, a hair thick */
export const rule = (c: C, x: number, y: number, w: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, 0.8) }
/** what's drawn by `f` kept to the rectangle (rounded `r`) */
export function within(c: C, x: number, y: number, w: number, h: number, r: number, f: () => void) {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore()
}
/** a little sequence of its own, the same each time (each phone the same every load) */
export const seq = (seed: number) => { let q = seed >>> 0; return () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return (q >>> 8) / 16777216 } }

// ---- a phone's own
/** its bar along the top (22 high): the time on the left, the camera's hole in the middle, the signal, the wifi and the battery on the right */
export function statusBar(c: C, W: number, light: boolean, time: string) {
  const ink = light ? '#ffffff' : '#101114'
  c.font = `600 11px ${LATIN}, sans-serif`
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = ink
  c.fillText(time, 17, 12)
  dot(c, W / 2, 11.5, 5.4, '#040405')
  dot(c, W / 2 - 1.5, 10.2, 1.5, 'rgba(90,110,170,0.55)')
  // (the battery, three quarters full; the wifi's three arcs; the signal's four bars)
  const bx = W - 36
  c.strokeStyle = ink; c.globalAlpha = 0.45; c.lineWidth = 1
  c.beginPath(); c.roundRect(bx + 0.5, 7.5, 20, 9.5, 2.6); c.stroke()
  c.globalAlpha = 1
  box(c, bx + 2.2, 9.2, 12.4, 6.1, 1.4, ink)
  box(c, bx + 21.8, 10.4, 1.6, 3.8, 0.8, ink)
  const wx = W - 50, wy = 16.2
  c.strokeStyle = ink; c.lineWidth = 1.7; c.lineCap = 'round'
  for (const r of [8.2, 5.2]) { c.beginPath(); c.arc(wx, wy, r, -Math.PI / 2 - 0.66, -Math.PI / 2 + 0.66); c.stroke() }
  c.fillStyle = ink; c.beginPath(); c.moveTo(wx, wy); c.arc(wx, wy, 2.6, -Math.PI / 2 - 0.75, -Math.PI / 2 + 0.75); c.closePath(); c.fill()
  for (let i = 0; i < 4; i++) box(c, W - 78 + i * 4.2, 16.5 - (3 + i * 2.2), 2.8, 3 + i * 2.2, 0.8, ink)
}
/** the line to swipe home by, along its foot */
export const homeBar = (c: C, W: number, H: number, light: boolean) => pill(c, W / 2 - 46, H - 9, 92, 4.4, light ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.85)')

/** a person's round picture: their head and shoulders, their hair (`long` down to their shoulders) */
export function avatar(c: C, x: number, y: number, r: number, bg: string, shirt: string, hair: string, long = false, skin = '#f3cba8') {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip()
  c.fillStyle = bg; c.fillRect(x - r, y - r, r * 2, r * 2)
  if (long) box(c, x - r * 0.46, y - r * 0.42, r * 0.92, r * 0.95, r * 0.3, hair)
  c.fillStyle = shirt; c.beginPath(); c.ellipse(x, y + r * 0.98, r * 0.8, r * 0.58, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = skin; c.fillRect(x - r * 0.13, y + r * 0.1, r * 0.26, r * 0.3)
  dot(c, x, y - r * 0.08, r * 0.37, skin)
  c.fillStyle = hair; c.beginPath(); c.ellipse(x, y - r * 0.2, r * 0.41, r * 0.3, 0, Math.PI * 0.98, Math.PI * 2.02); c.fill()
  c.beginPath(); c.ellipse(x - r * 0.08, y - r * 0.26, r * 0.36, r * 0.17, -0.25, 0, Math.PI * 2); c.fill()
  c.restore()
}
/** the people on the customers' phones: their pictures' colours (background, shirt, hair, long hair or not) */
export const PEOPLE: readonly [string, string, string, boolean][] = [
  ['#ffd9c2', '#e06a4e', '#3a2418', true], ['#cfe3f7', '#3f6fb5', '#1e1a17', false], ['#d9efd2', '#4f9a5a', '#5a3a22', false],
  ['#f6e3a8', '#c98a2b', '#2a1d14', true], ['#e7d8f5', '#7a5bb5', '#1a1514', true], ['#fbd0dc', '#d65a7f', '#6b3f22', false],
]
export const person = (c: C, x: number, y: number, r: number, k: number) => {
  const [bg, shirt, hair, long] = PEOPLE[k % PEOPLE.length]
  avatar(c, x, y, r, bg, shirt, hair, long)
}

export function heart(c: C, x: number, y: number, s: number, col: string, fill: boolean, wd = 1.5) {
  c.beginPath()
  c.moveTo(x, y + s * 0.85)
  c.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.85, y - s * 0.95, x, y - s * 0.3)
  c.bezierCurveTo(x + s * 0.85, y - s * 0.95, x + s * 1.25, y + s * 0.05, x, y + s * 0.85)
  c.closePath()
  if (fill) { c.fillStyle = col; c.fill() } else { c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round'; c.stroke() }
}
/** a five-pointed star, `fill` of it coloured (0 to 1, from the left) */
export function star(c: C, x: number, y: number, r: number, col: string, fill = 1, empty = '#d6d6d6') {
  c.beginPath()
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; c.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) }
  c.closePath()
  c.fillStyle = empty; c.fill()
  if (fill > 0) { c.save(); c.clip(); c.fillStyle = col; c.fillRect(x - r, y - r, r * 2 * fill, r * 2); c.restore() }
}
export const stars = (c: C, x: number, y: number, r: number, n: number, col = '#f5b400', gap = 2.2) => {
  for (let i = 0; i < 5; i++) star(c, x + r + i * (r * 2 + gap), y, r, col, Math.max(0, Math.min(1, n - i)))
}

// ---- icons, in strokes `wd` wide, their middle at (x, y), `s` across
export const chevronLeft = (c: C, x: number, y: number, s: number, col: string, wd = 1.8) => stroke(c, [x + s * 0.25, y - s * 0.5, x - s * 0.25, y, x + s * 0.25, y + s * 0.5], col, wd)
export const chevronDown = (c: C, x: number, y: number, s: number, col: string, wd = 1.8) => stroke(c, [x - s * 0.5, y - s * 0.22, x, y + s * 0.25, x + s * 0.5, y - s * 0.22], col, wd)
export function search(c: C, x: number, y: number, s: number, col: string, wd = 1.6) {
  ring(c, x - s * 0.1, y - s * 0.1, s * 0.33, col, wd)
  stroke(c, [x + s * 0.15, y + s * 0.15, x + s * 0.45, y + s * 0.45], col, wd)
}
export const dots = (c: C, x: number, y: number, s: number, col: string, down = false) => {
  for (let i = -1; i <= 1; i++) dot(c, x + (down ? 0 : i * s * 0.35), y + (down ? i * s * 0.35 : 0), s * 0.1, col)
}
export function bubble(c: C, x: number, y: number, s: number, col: string, wd = 1.5) {
  c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round'
  c.beginPath(); c.arc(x, y, s * 0.42, Math.PI * 0.8, Math.PI * 2.62); c.lineTo(x - s * 0.48, y + s * 0.46); c.closePath(); c.stroke()
}
export const plane = (c: C, x: number, y: number, s: number, col: string, wd = 1.5) => {
  stroke(c, [x - s * 0.48, y - s * 0.38, x + s * 0.48, y - s * 0.38, x - s * 0.05, y + s * 0.48, x - s * 0.12, y - s * 0.05], col, wd, true)
  stroke(c, [x - s * 0.12, y - s * 0.05, x + s * 0.48, y - s * 0.38], col, wd)
}
export const bookmark = (c: C, x: number, y: number, s: number, col: string, wd = 1.5, fill = false) => {
  const p = [x - s * 0.32, y - s * 0.46, x + s * 0.32, y - s * 0.46, x + s * 0.32, y + s * 0.46, x, y + s * 0.2, x - s * 0.32, y + s * 0.46]
  if (fill) fillPoly(c, p, col); else stroke(c, p, col, wd, true)
}
export const house = (c: C, x: number, y: number, s: number, col: string, fill = true) => {
  const p = [x - s * 0.45, y - s * 0.02, x, y - s * 0.46, x + s * 0.45, y - s * 0.02, x + s * 0.36, y - s * 0.02, x + s * 0.36, y + s * 0.44, x - s * 0.36, y + s * 0.44, x - s * 0.36, y - s * 0.02]
  if (fill) fillPoly(c, p, col); else stroke(c, p, col, 1.5, true)
}
export function plusBox(c: C, x: number, y: number, s: number, col: string, wd = 1.5) {
  c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.roundRect(x - s * 0.45, y - s * 0.45, s * 0.9, s * 0.9, s * 0.22); c.stroke()
  stroke(c, [x, y - s * 0.22, x, y + s * 0.22], col, wd); stroke(c, [x - s * 0.22, y, x + s * 0.22, y], col, wd)
}
export const playTri = (c: C, x: number, y: number, s: number, col: string) => fillPoly(c, [x - s * 0.32, y - s * 0.42, x + s * 0.42, y, x - s * 0.32, y + s * 0.42], col)
export function bell(c: C, x: number, y: number, s: number, col: string, wd = 1.5) {
  c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(x - s * 0.4, y + s * 0.25); c.quadraticCurveTo(x - s * 0.3, y + s * 0.1, x - s * 0.3, y - s * 0.1)
  c.arc(x, y - s * 0.1, s * 0.3, Math.PI, 0); c.quadraticCurveTo(x + s * 0.3, y + s * 0.1, x + s * 0.4, y + s * 0.25); c.closePath(); c.stroke()
  dot(c, x, y + s * 0.38, s * 0.09, col)
}
export function pin(c: C, x: number, y: number, s: number, col: string, inner = '#ffffff') {
  c.fillStyle = col; c.beginPath(); c.arc(x, y - s * 0.62, s * 0.4, Math.PI * 0.82, Math.PI * 2.18); c.lineTo(x, y); c.closePath(); c.fill()
  dot(c, x, y - s * 0.62, s * 0.15, inner)
}
export function thumbUp(c: C, x: number, y: number, s: number, col: string, wd = 1.4, down = false) {
  c.save(); c.translate(x, y); if (down) c.scale(1, -1)
  stroke(c, [-s * 0.42, -s * 0.05, -s * 0.42, s * 0.42, -s * 0.2, s * 0.42, -s * 0.2, -s * 0.05], col, wd, true)
  stroke(c, [-s * 0.2, -s * 0.05, 0, -s * 0.45, s * 0.1, -s * 0.42, s * 0.04, -s * 0.12, s * 0.38, -s * 0.12, s * 0.42, -s * 0.02, s * 0.3, s * 0.42, -s * 0.2, s * 0.42], col, wd)
  c.restore()
}
export function camera(c: C, x: number, y: number, s: number, col: string, wd = 1.5) {
  c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round'
  c.beginPath(); c.roundRect(x - s * 0.48, y - s * 0.3, s * 0.96, s * 0.66, s * 0.12); c.stroke()
  stroke(c, [x - s * 0.2, y - s * 0.3, x - s * 0.12, y - s * 0.44, x + s * 0.12, y - s * 0.44, x + s * 0.2, y - s * 0.3], col, wd)
  ring(c, x, y + s * 0.03, s * 0.18, col, wd)
}
export function mic(c: C, x: number, y: number, s: number, col: string, wd = 1.4) {
  c.strokeStyle = col; c.lineWidth = wd
  c.beginPath(); c.roundRect(x - s * 0.15, y - s * 0.45, s * 0.3, s * 0.55, s * 0.15); c.stroke()
  c.beginPath(); c.arc(x, y - s * 0.02, s * 0.3, 0.1, Math.PI - 0.1); c.stroke()
  stroke(c, [x, y + s * 0.28, x, y + s * 0.45], col, wd)
}
export function smiley(c: C, x: number, y: number, s: number, col: string, wd = 1.4) {
  ring(c, x, y, s * 0.42, col, wd)
  dot(c, x - s * 0.14, y - s * 0.1, s * 0.06, col); dot(c, x + s * 0.14, y - s * 0.1, s * 0.06, col)
  c.beginPath(); c.arc(x, y + s * 0.02, s * 0.22, 0.35, Math.PI - 0.35); c.stroke()
}
/** a telephone's handset: its handle bowed out to the lower left, its ear and its mouth turned in */
export function phoneIcon(c: C, x: number, y: number, s: number, col: string) {
  const cx = x + s * 0.3, cy = y - s * 0.3, r = s * 0.6
  c.strokeStyle = col; c.lineCap = 'round'
  c.lineWidth = s * 0.2; c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.56, Math.PI * 0.94); c.stroke()
  c.lineWidth = s * 0.27
  for (const a of [Math.PI * 0.52, Math.PI * 0.98]) {
    const ex = cx + r * Math.cos(a), ey = cy + r * Math.sin(a)
    c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + (cx - ex) * 0.3, ey + (cy - ey) * 0.3); c.stroke()
  }
}
export function videoIcon(c: C, x: number, y: number, s: number, col: string, wd = 1.5) {
  c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.roundRect(x - s * 0.48, y - s * 0.3, s * 0.64, s * 0.6, s * 0.1); c.stroke()
  stroke(c, [x + s * 0.18, y - s * 0.08, x + s * 0.48, y - s * 0.26, x + s * 0.48, y + s * 0.26, x + s * 0.18, y + s * 0.08], col, wd, true)
}
export function shareArrow(c: C, x: number, y: number, s: number, col: string, wd = 1.4) {
  stroke(c, [x - s * 0.45, y + s * 0.38, x - s * 0.38, y - s * 0.02, x + s * 0.1, y - s * 0.1], col, wd)
  fillPoly(c, [x + s * 0.05, y - s * 0.38, x + s * 0.48, y - s * 0.1, x + s * 0.05, y + s * 0.18], col)
}
export function downArrow(c: C, x: number, y: number, s: number, col: string, wd = 1.4) {
  stroke(c, [x, y - s * 0.42, x, y + s * 0.12], col, wd)
  stroke(c, [x - s * 0.24, y - s * 0.1, x, y + s * 0.14, x + s * 0.24, y - s * 0.1], col, wd)
  stroke(c, [x - s * 0.38, y + s * 0.42, x + s * 0.38, y + s * 0.42], col, wd)
}
export const menuLines = (c: C, x: number, y: number, s: number, col: string, wd = 1.6) => {
  for (let i = -1; i <= 1; i++) stroke(c, [x - s * 0.42, y + i * s * 0.3, x + s * 0.42, y + i * s * 0.3], col, wd)
}
/** a small fish's shape, its head to the left (a market's list, a map's place) */
export function fishShape(c: C, x: number, y: number, w: number, h: number, col: string, belly: string) {
  const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2)
  g.addColorStop(0, col); g.addColorStop(0.55, col); g.addColorStop(1, belly)
  c.fillStyle = g
  c.beginPath(); c.moveTo(x - w / 2, y)
  c.quadraticCurveTo(x - w * 0.2, y - h * 0.62, x + w * 0.25, y - h * 0.18)
  c.lineTo(x + w / 2, y - h * 0.5); c.lineTo(x + w * 0.4, y); c.lineTo(x + w / 2, y + h * 0.5); c.lineTo(x + w * 0.25, y + h * 0.18)
  c.quadraticCurveTo(x - w * 0.2, y + h * 0.62, x - w / 2, y); c.fill()
  dot(c, x - w * 0.32, y - h * 0.08, Math.max(0.8, h * 0.09), '#141414')
}

// ---- photos (each fills its rectangle; the caller clips)
/** a grilled fish on a long plate, from over the table: the counter's wood, a lemon's wedge, grated radish, chopsticks */
export function fishPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#5d3720', '#7d4c2b', '#4e2d18']); c.fillRect(x, y, w, h)
  for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(30,14,4,${0.06 + (i % 3) * 0.035})`; c.fillRect(x, y + (i + 0.3) * (h / 9), w, Math.max(1, h * 0.012)) }
  const cx = x + w * 0.5, cy = y + h * 0.52, pw = w * 0.78, ph = h * 0.42
  c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.roundRect(cx - pw / 2 + w * 0.02, cy - ph / 2 + h * 0.03, pw, ph, ph * 0.18); c.fill()
  c.fillStyle = '#f3efe6'; c.beginPath(); c.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph * 0.18); c.fill()
  c.strokeStyle = '#ddd5c6'; c.lineWidth = Math.max(1, w * 0.008); c.beginPath(); c.roundRect(cx - pw / 2 + pw * 0.05, cy - ph / 2 + ph * 0.1, pw * 0.9, ph * 0.8, ph * 0.14); c.stroke()
  // (the fish: its body browned, darker along its back, the grill's marks; its head to the left, its tail)
  const fl = pw * 0.36, fh = ph * 0.26
  const body = c.createLinearGradient(0, cy - fh, 0, cy + fh)
  body.addColorStop(0, '#8a4a1c'); body.addColorStop(0.35, '#c97a35'); body.addColorStop(0.7, '#dca15a'); body.addColorStop(1, '#a86a2e')
  c.fillStyle = body
  c.beginPath(); c.moveTo(cx - fl, cy)
  c.quadraticCurveTo(cx - fl * 0.55, cy - fh * 1.2, cx + fl * 0.55, cy - fh * 0.45)
  c.lineTo(cx + fl, cy - fh * 0.95); c.lineTo(cx + fl * 0.86, cy); c.lineTo(cx + fl, cy + fh * 0.95); c.lineTo(cx + fl * 0.55, cy + fh * 0.45)
  c.quadraticCurveTo(cx - fl * 0.55, cy + fh * 1.2, cx - fl, cy); c.fill()
  c.save(); c.clip()
  for (let i = 0; i < 5; i++) stroke(c, [cx - fl * 0.5 + i * fl * 0.22, cy - fh, cx - fl * 0.5 + i * fl * 0.22 + fl * 0.12, cy + fh], 'rgba(55,22,4,0.7)', Math.max(1, w * 0.012))
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(cx - fl * 0.2, cy - fh * 0.42, fl * 0.32, fh * 0.11, -0.05, 0, Math.PI * 2); c.fill()
  c.fillStyle = 'rgba(60,25,6,0.35)'; c.beginPath(); c.ellipse(cx - fl * 0.62, cy, fh * 0.3, fh * 0.7, 0, 0, Math.PI * 2); c.fill()
  c.restore()
  dot(c, cx - fl * 0.74, cy - fh * 0.18, Math.max(1, fh * 0.17), '#f6efe0'); dot(c, cx - fl * 0.74, cy - fh * 0.18, Math.max(0.6, fh * 0.08), '#1c1c1c')
  // (a lemon's wedge and grated radish at its foot; a leaf)
  const lx = cx + pw * 0.3, ly = cy + ph * 0.24
  c.fillStyle = '#f2cf35'; c.beginPath(); c.arc(lx, ly, ph * 0.13, Math.PI, 0); c.fill()
  c.fillStyle = '#fbe98a'; c.beginPath(); c.arc(lx, ly, ph * 0.09, Math.PI, 0); c.fill()
  c.fillStyle = '#f7f4ec'; c.beginPath(); c.ellipse(cx + pw * 0.14, ly - ph * 0.03, ph * 0.12, ph * 0.08, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#3f8f3a'; c.beginPath(); c.ellipse(cx - pw * 0.3, cy + ph * 0.26, ph * 0.16, ph * 0.06, -0.35, 0, Math.PI * 2); c.fill()
  // (chopsticks across the top corner; the light from the left)
  stroke(c, [x + w * 0.62, y + h * 0.05, x + w * 1.02, y + h * 0.2], '#2c1a10', Math.max(1.6, w * 0.022))
  stroke(c, [x + w * 0.58, y + h * 0.1, x + w * 1.02, y + h * 0.26], '#3a2416', Math.max(1.6, w * 0.022))
  const sh = c.createLinearGradient(x, y, x + w, y + h)
  sh.addColorStop(0, 'rgba(255,236,200,0.16)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)')
  c.fillStyle = sh; c.fillRect(x, y, w, h)
}
/** takoyaki in their boat, sauce and mayonnaise over them, bonito flakes and seaweed */
export function takoyakiPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#c9b18c'; c.fillRect(x, y, w, h)
  const cx = x + w / 2, cy = y + h / 2
  c.fillStyle = '#e6d2a6'; c.beginPath(); c.roundRect(cx - w * 0.4, cy - h * 0.32, w * 0.8, h * 0.64, w * 0.06); c.fill()
  const r = w * 0.12
  for (const [a, b] of [[-1, -0.6], [0, -0.6], [1, -0.6], [-1, 0.6], [0, 0.6], [1, 0.6]]) {
    const bx = cx + a * r * 2.05, by = cy + b * r * 1.15
    dot(c, bx, by, r, '#b8682a'); dot(c, bx - r * 0.2, by - r * 0.2, r * 0.75, '#6a3413')
    stroke(c, [bx - r * 0.7, by - r * 0.1, bx - r * 0.2, by + r * 0.2, bx + r * 0.3, by - r * 0.15, bx + r * 0.7, by + r * 0.15], '#f7f2d8', Math.max(0.8, r * 0.14))
  }
  const q = seq(41)
  for (let i = 0; i < 22; i++) { c.fillStyle = i % 3 ? '#e3a66b' : '#2f5a22'; c.fillRect(cx + (q() - 0.5) * w * 0.7, cy + (q() - 0.5) * h * 0.55, 2 + q() * 2, 1 + q() * 1.5) }
}
/** a bowl of ramen from over it */
export function ramenPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#3a2a22'; c.fillRect(x, y, w, h)
  const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * 0.42
  dot(c, cx, cy, r, '#f1ebe0'); dot(c, cx, cy, r * 0.82, '#d9933f')
  for (let i = 0; i < 5; i++) stroke(c, [cx - r * 0.6, cy - r * 0.3 + i * r * 0.15, cx, cy - r * 0.2 + i * r * 0.15, cx + r * 0.5, cy - r * 0.35 + i * r * 0.15], '#f6dc8e', Math.max(1, r * 0.06))
  dot(c, cx + r * 0.35, cy + r * 0.3, r * 0.2, '#f7f3e8'); dot(c, cx + r * 0.35, cy + r * 0.3, r * 0.1, '#f2b233')
  c.fillStyle = '#c97c62'; c.beginPath(); c.ellipse(cx - r * 0.35, cy + r * 0.35, r * 0.26, r * 0.18, 0.3, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#20301c'; c.fillRect(cx + r * 0.1, cy - r * 0.72, r * 0.32, r * 0.42)
  for (let i = 0; i < 6; i++) dot(c, cx - r * 0.1 + i * r * 0.08, cy + r * 0.05 + (i % 2) * r * 0.06, r * 0.05, '#6bb04a')
}
/** a cat curled on a cushion, looking up */
export function catPhoto(c: C, x: number, y: number, w: number, h: number, bg = '#d6cdbf') {
  c.fillStyle = bg; c.fillRect(x, y, w, h)
  const cx = x + w / 2, cy = y + h * 0.58, r = Math.min(w, h) * 0.28
  c.fillStyle = '#c95f4a'; c.beginPath(); c.ellipse(cx, cy + r * 0.85, r * 1.6, r * 0.5, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#f0a54a'; c.beginPath(); c.ellipse(cx + r * 0.2, cy + r * 0.45, r * 1.05, r * 0.62, 0, 0, Math.PI * 2); c.fill()
  dot(c, cx - r * 0.3, cy - r * 0.05, r * 0.72, '#f0a54a')
  fillPoly(c, [cx - r * 0.92, cy - r * 0.25, cx - r * 0.85, cy - r * 0.98, cx - r * 0.42, cy - r * 0.62], '#f0a54a')
  fillPoly(c, [cx + r * 0.32, cy - r * 0.25, cx + r * 0.25, cy - r * 0.98, cx - r * 0.18, cy - r * 0.62], '#f0a54a')
  fillPoly(c, [cx - r * 0.82, cy - r * 0.38, cx - r * 0.78, cy - r * 0.82, cx - r * 0.52, cy - r * 0.6], '#f7c9b4')
  fillPoly(c, [cx + r * 0.22, cy - r * 0.38, cx + r * 0.18, cy - r * 0.82, cx - r * 0.08, cy - r * 0.6], '#f7c9b4')
  for (let i = 0; i < 3; i++) stroke(c, [cx - r * 0.55 + i * r * 0.25, cy - r * 0.68, cx - r * 0.5 + i * r * 0.25, cy - r * 0.48], '#c9772a', Math.max(1, r * 0.07))
  dot(c, cx - r * 0.55, cy - r * 0.08, r * 0.1, '#2b1a0a'); dot(c, cx - r * 0.05, cy - r * 0.08, r * 0.1, '#2b1a0a')
  dot(c, cx - r * 0.3, cy + r * 0.1, r * 0.06, '#d9706a')
  stroke(c, [cx + r * 1.1, cy + r * 0.6, cx + r * 1.35, cy + r * 0.2, cx + r * 1.2, cy - r * 0.15], '#e08f36', Math.max(1.5, r * 0.18))
}
/** the sun going down over the sea */
export function sunsetPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h * 0.62, ['#5b3f8c', '#e0657a', '#ffb36b', '#ffe0a8']); c.fillRect(x, y, w, h * 0.62)
  dot(c, x + w * 0.62, y + h * 0.56, Math.min(w, h) * 0.13, '#fff2c8')
  c.fillStyle = vgrad(c, y + h * 0.6, y + h, ['#3d5f8f', '#1d3354']); c.fillRect(x, y + h * 0.6, w, h * 0.4)
  for (let i = 0; i < 6; i++) pill(c, x + w * 0.62 - (w * 0.08 + i * w * 0.03), y + h * 0.64 + i * h * 0.055, w * 0.16 + i * w * 0.06, Math.max(1, h * 0.018), 'rgba(255,214,150,0.7)')
}
/** the city by night over its river, its windows lit */
export function cityNight(c: C, x: number, y: number, w: number, h: number, seed = 7) {
  c.fillStyle = vgrad(c, y, y + h, ['#101a38', '#2b2f5c', '#6b4a72']); c.fillRect(x, y, w, h)
  const q = seq(seed), base = y + h * 0.74
  for (let bx = x - 2; bx < x + w; bx += w * 0.07 + q() * w * 0.05) {
    const bh = h * (0.18 + q() * 0.42), bw = w * (0.06 + q() * 0.05)
    c.fillStyle = q() < 0.5 ? '#151a30' : '#1c2240'; c.fillRect(bx, base - bh, bw, bh)
    for (let wy = base - bh + 3; wy < base - 2; wy += Math.max(3, h * 0.035)) for (let wx = bx + 1.5; wx < bx + bw - 1.5; wx += Math.max(2.6, w * 0.022)) if (q() > 0.55) { c.fillStyle = q() > 0.3 ? '#ffd27a' : '#bfe0ff'; c.fillRect(wx, wy, Math.max(1, w * 0.01), Math.max(1, h * 0.016)) }
  }
  c.fillStyle = vgrad(c, base, y + h, ['#1a2547', '#0c1226']); c.fillRect(x, base, w, y + h - base)
  for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(255,${190 + (i % 3) * 20},120,${0.25 + (i % 4) * 0.1})`; c.fillRect(x + q() * w, base + 2 + q() * (h * 0.22), w * (0.03 + q() * 0.06), 1) }
}
/** cherry blossom against the sky */
export function blossomPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#8fc8f2', '#d9eefb']); c.fillRect(x, y, w, h)
  stroke(c, [x, y + h * 0.9, x + w * 0.35, y + h * 0.6, x + w * 0.6, y + h * 0.45, x + w, y + h * 0.3], '#5a3b2c', Math.max(2, w * 0.035))
  const q = seq(5)
  for (let i = 0; i < 40; i++) { const t = q(); dot(c, x + t * w + (q() - 0.5) * w * 0.3, y + h * (0.9 - t * 0.6) + (q() - 0.5) * h * 0.35, Math.max(1.5, w * (0.025 + q() * 0.02)), i % 3 ? '#f7b8cc' : '#fde0ea') }
}
/** a shrine's red gate */
export function toriiPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#bfe2f7', '#f2ead8']); c.fillRect(x, y, w, h)
  c.fillStyle = '#5f8f4a'; c.fillRect(x, y + h * 0.78, w, h * 0.22)
  const red = '#d8392b'
  box(c, x + w * 0.12, y + h * 0.2, w * 0.76, h * 0.07, h * 0.02, '#2a1d1a'); box(c, x + w * 0.16, y + h * 0.25, w * 0.68, h * 0.05, 0, red)
  box(c, x + w * 0.2, y + h * 0.36, w * 0.6, h * 0.045, 0, red)
  box(c, x + w * 0.27, y + h * 0.27, w * 0.07, h * 0.56, 0, red); box(c, x + w * 0.66, y + h * 0.27, w * 0.07, h * 0.56, 0, red)
}
/** a mountain with snow on its top over a lake */
export function mountainPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#6fb3ea', '#d8edf8']); c.fillRect(x, y, w, h)
  fillPoly(c, [x - w * 0.1, y + h * 0.72, x + w * 0.45, y + h * 0.22, x + w * 1.1, y + h * 0.72], '#5d6f8f')
  fillPoly(c, [x + w * 0.33, y + h * 0.36, x + w * 0.45, y + h * 0.22, x + w * 0.58, y + h * 0.36, x + w * 0.5, y + h * 0.33, x + w * 0.45, y + h * 0.38, x + w * 0.4, y + h * 0.33], '#ffffff')
  c.fillStyle = '#3f7a4a'; c.fillRect(x, y + h * 0.7, w, h * 0.1)
  c.fillStyle = vgrad(c, y + h * 0.8, y + h, ['#4f8fc0', '#2f5f8a']); c.fillRect(x, y + h * 0.8, w, h * 0.2)
}
/** a mug of beer on the counter */
export function beerPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#5a3520', '#3a2214']); c.fillRect(x, y, w, h)
  const bw = w * 0.36, bh = h * 0.5, bx = x + w * 0.28, by = y + h * 0.3
  box(c, bx, by, bw, bh, w * 0.03, vgrad(c, by, by + bh, ['#f6c043', '#d9891c']))
  for (let i = 0; i < 6; i++) dot(c, bx + bw * (0.2 + (i % 3) * 0.3), by + bh * (0.3 + Math.floor(i / 3) * 0.35), Math.max(0.7, w * 0.012), 'rgba(255,248,220,0.8)')
  box(c, bx - w * 0.02, by - h * 0.1, bw + w * 0.04, h * 0.14, h * 0.07, '#fbf6e8')
  c.strokeStyle = '#e4b04a'; c.lineWidth = Math.max(2, w * 0.05); c.beginPath(); c.roundRect(bx + bw - w * 0.01, by + bh * 0.2, w * 0.13, bh * 0.5, w * 0.06); c.stroke()
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(bx + bw * 0.12, by + bh * 0.08, bw * 0.08, bh * 0.8)
}
/** red paper lanterns down a lane at dusk */
export function lanternPhoto(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#2a1c33', '#4a2a30', '#1c1416']); c.fillRect(x, y, w, h)
  for (let i = 0; i < 3; i++) {
    const lx = x + w * (0.25 + i * 0.27), ly = y + h * (0.38 + i * 0.08), r = w * (0.13 - i * 0.025)
    dot(c, lx, ly, r * 2.2, 'rgba(255,110,60,0.18)')
    box(c, lx - r, ly - r * 1.35, r * 2, r * 2.7, r * 0.9, '#d8382a')
    c.fillStyle = 'rgba(90,15,8,0.45)'
    for (let k = 1; k < 4; k++) c.fillRect(lx - r * 0.95, ly - r * 1.35 + k * r * 0.68, r * 1.9, Math.max(0.8, r * 0.06))
    box(c, lx - r * 0.6, ly - r * 1.5, r * 1.2, r * 0.25, 1, '#1d1412'); box(c, lx - r * 0.6, ly + r * 1.28, r * 1.2, r * 0.25, 1, '#1d1412')
  }
}
