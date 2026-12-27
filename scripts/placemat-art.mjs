// The papers laid at the bar's places (item 1957, the owner's 「(3)墊紙也是圖案可以再更豐富、生動」; two of them before, a fish and a crest on much empty paper):
// four colour woodblocks, all the shop's own, a different one to each customer:
//   0  炭火  sweetfish on their skewers round the charcoal, its flames, the shop's name in brush
//   1  浪に鯛  a sea bream leaping over a breaking wave
//   2  祭  the summer festival: fireworks, lanterns on their strings, everyone dancing along the bottom
//   3  四季  a corner to each season, a stream going round by all four
// The plate stands on the middle, the soy dish on the top left and the soup on the top right: what's to be seen is down the two sides and along the
// bottom, the middle quiet. Drawn as vectors, as such a print's cut: a block of ink lines, a block to each colour laid on a hair off, the colour graded
// where the block was wiped (ぼかし), the wood's grain in it; then the paper: its fibres, the folds it came in, its edges.
//
//   node scripts/placemat-art.mjs [--show <dir>]   → public/textures/placemats.webp (two by two, 0 and 1 over 2 and 3), and each large in <dir> to look at
//
// The letters are Windows' own and the brush font in blender/fonts (Yuji Boku, OFL); run where they're missing, they come out in others.
// (item 1964: what draws them is the menus' too, scripts/menu-art.mjs)
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2)
const SHOW = args.includes('--show') ? args[args.indexOf('--show') + 1] : null
// (the brush font from the project's own folder: fontconfig told of it before the renderer's loaded, so in a run of its own)
const CONF = join(tmpdir(), 'placemat-art-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'placemat-art-fc').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [process.argv[1], ...args], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
export const { default: sharp } = await import('sharp')
const MAIN = resolve(process.argv[1]) === fileURLToPath(import.meta.url)

/** a print's own size (0.57 by 0.34 m of paper, a pixel as long one way as the other); what it's drawn at to look at; its cell on the sheet (squeezed into it: stretched back on the paper) */
const W = 1024, H = 611, CELL = [1024, 512]
export const INK = '#1f1813', RED = '#c0392b', DEEP = '#8f2420', INDIGO = '#1d3a66', PRUSSIAN = '#2c5c8c', SKY = '#8fb6c4', PALE = '#d5e2dd', GOLD = '#d8a23a', OCHRE = '#c98936', MOSS = '#6d7f46', PINK = '#eab4ae', PAPER = '#f1e8d3'
export const BRUSH = 'Yuji Boku', KAI = 'DFKai-SB'

// ---- the pen
export const TAU = Math.PI * 2, f = (x) => Math.round(x * 10) / 10
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => { const c = clamp(k); return c * c * (3 - 2 * c) }
export const seeded = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/** through the points, smoothly (Catmull-Rom), `n` to each stretch */
export function curve(pts, n = 10, closed = false) {
  const out = [], m = pts.length, at = (i) => (closed ? pts[(i + m) % m] : pts[clamp(i, 0, m - 1)])
  for (let i = 0; i < (closed ? m : m - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)))
  }
  if (!closed) out.push(pts[m - 1])
  return out
}
const path = (pts, close = true) => 'M' + pts.map(([x, y]) => `${f(x)},${f(y)}`).join('L') + (close ? 'Z' : '')
export const fill = (pts, colour, more = '') => `<path d="${path(pts)}" fill="${colour}" ${more}/>`
/** a brush's stroke along them, `w(t)` wide, 0..1 along it */
export function stroke(pts, w, colour, { n = 10, raw = false, more = '' } = {}) {
  const c = raw ? pts : curve(pts, n), L = [], R = []
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = w(i / (c.length - 1)) / 2
    const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d
    L.push([c[i][0] + nx * h, c[i][1] + ny * h]); R.unshift([c[i][0] - nx * h, c[i][1] - ny * h])
  }
  return fill([...L, ...R], colour, more)
}
/** a line's width: in quickly, out slowly, never quite nothing */
export const pen = (w, a = 0.12, b = 0.4) => (t) => w * (0.16 + 0.84 * Math.pow(clamp(t / a), 0.6) * Math.pow(clamp((1 - t) / b), 0.7))
export const even = (w) => () => w
/** round a closed shape in ink, thicker on its lower right as a cutter leaves it */
export function rim(pts, w, colour = INK) {
  const L = [], R = [], m = pts.length
  for (let i = 0; i <= m; i++) {
    const a = pts[(i - 1 + m) % m], b = pts[(i + 1) % m], p = pts[i % m], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d
    const h = (w * (0.62 + 0.38 * Math.sin(Math.atan2(ny, nx) + 0.6))) / 2 + 0.25
    L.push([p[0] + nx * h, p[1] + ny * h]); R.unshift([p[0] - nx * h, p[1] - ny * h])
  }
  return fill([...L, ...R], colour)
}
export const circle = (x, y, r, colour, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${colour}" ${more}/>`
export const text = (s, x, y, size, colour, { font = BRUSH, weight = 400, gap = 0, anchor = 'middle', more = '' } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${gap}" fill="${colour}" ${more}>${s}</text>`
/** written downwards, a character to a line */
export const down = (s, x, y, size, colour, o = {}) => [...s].map((c, i) => text(c, x, y + i * size * (o.step ?? 1.04), size, colour, o)).join('')
/** colours running one into the next down (or along) something: a block wiped (ぼかし) */
let defs = '', ids = 0
/** what's been defined since (its gradients, its cuts), and from here on none of it: a picture's drawn between the two */
export const drawn = (draw) => { defs = ''; ids = 0; const art = draw(); return { art, defs } }
export const graded = (stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, units = 'objectBoundingBox') => {
  const id = `g${ids++}`
  defs += `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="${units}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
  return `url(#${id})`
}
export const round = (stops, cx = 0.5, cy = 0.5, r = 0.5) => {
  const id = `g${ids++}`
  defs += `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
  return `url(#${id})`
}
export const within = (pts, inner) => { const id = `c${ids++}`; defs += `<clipPath id="${id}"><path d="${path(pts)}"/></clipPath>`; return `<g clip-path="url(#${id})">${inner}</g>` }
export const moved = (x, y, a, s, inner) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f((a * 180) / Math.PI)}) scale(${s})">${inner}</g>`
/** a band of mist (すやり霞): long bars with round ends, one over another, their colour gone at one side */
export function mist(x, y, bars, colour, line = null) {
  let s = ''
  for (const [dx, dy, w, h] of bars) {
    const r = h / 2, X = x + dx, Y = y + dy
    s += `<rect x="${f(X)}" y="${f(Y)}" width="${w}" height="${h}" rx="${r}" fill="${colour}"/>`
    if (line) s += `<rect x="${f(X)}" y="${f(Y)}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${line}" stroke-width="1.3"/>`
  }
  return s
}
/** the shop's seal: its 火 out of a square of red, a corner worn */
export const seal = (x, y, s, ch = '火', c = RED) => fill([[x + 1, y], [x + s, y + 1], [x + s - 1, y + s], [x + 2, y + s - 1], [x, y + s * 0.7], [x + 1.5, y + s * 0.6], [x, y + s * 0.5]], c) + text(ch, x + s / 2, y + s * 0.83, s * 0.86, PAPER)
/** its slip of red with a title in it, as a print has in its corner */
export const slip = (s, x, y, size, c = RED) => {
  const h = [...s].length * size * 1.08 + size * 0.5, w = size * 1.5
  return fill([[x, y], [x + w, y + 0.8], [x + w - 0.6, y + h], [x + 0.6, y + h - 0.8]], c) + `<rect x="${f(x + 3.5)}" y="${f(y + 3.5)}" width="${f(w - 7)}" height="${f(h - 7)}" fill="none" stroke="${PAPER}" stroke-width="1.1" opacity="0.8"/>` + down(s, x + w / 2, y + size * 1.12, size, PAPER, { step: 1.08 })
}

// ---- the fish
/** its outline along its back's line `spine` (points, its snout first), its back `up(t)` and belly `lo(t)` from it */
function along(spine, up, lo, n = 44) {
  const c = curve(spine, 24), T = [], B = [], M = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = t * (c.length - 1), k = Math.min(c.length - 2, Math.floor(q)), p = [lerp(c[k][0], c[k + 1][0], q - k), lerp(c[k][1], c[k + 1][1], q - k)]
    const a = c[Math.max(0, k - 2)], b = c[Math.min(c.length - 1, k + 3)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d
    M.push([p[0], p[1], nx, ny]); T.push([p[0] + nx * up(t), p[1] + ny * up(t)]); B.push([p[0] - nx * lo(t), p[1] - ny * lo(t)])
  }
  /** a point of it: `t` along, `v` from its belly (-1) to its back (1) */
  const at = (t, v) => { const [x, y, nx, ny] = M[clamp(Math.round(t * n), 0, n)], h = v >= 0 ? up(t) * v : lo(t) * v; return [x + nx * h, y + ny * h] }
  return { T, B, M, at, out: [...T, ...[...B].reverse()] }
}
/** widths read off a table, smoothly between */
const table = (rows, k = 1) => (t) => { let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++; const [a, va] = rows[i], [b, vb] = rows[i + 1], u = clamp((t - a) / (b - a)); return k * lerp(va, vb, u * u * (3 - 2 * u) * 0.5 + u * 0.5) }

/** a sweetfish (鮎) salted and grilled, on its skewer: slim, its back olive and charred in bars, its belly pale, its fins white with salt */
export function ayu(x, y, a, s, bend, rnd) {
  const L = 210, sp = [0, 0.25, 0.5, 0.75, 1].map((t) => [t * L, Math.sin(t * Math.PI * 1.7 + 0.35) * bend * (0.4 + 0.6 * t)])
  const F = along(sp, table([[0, 1.5], [0.05, 9], [0.16, 17], [0.34, 22], [0.55, 20], [0.78, 13], [0.93, 7.5], [1, 7]]), table([[0, 1.5], [0.06, 9], [0.18, 17], [0.38, 23], [0.58, 20], [0.8, 12], [0.93, 7], [1, 7]]))
  const [tx, ty, nx, ny] = F.M[F.M.length - 1], dx = -ny, dy = nx
  const T = (u, v) => [tx + dx * u + nx * v, ty + dy * u + ny * v]
  const tail = [T(-5, 7), T(9, 8), T(24, 18), T(46, 32), T(38, 13), T(31, 1), T(39, -12), T(47, -30), T(25, -17), T(9, -8), T(-5, -7)]
  let g = ''
  // (the skewer, through its mouth and out by its tail)
  g += stroke([[-64, 4], [L * 0.5, 0], [L + 78, 2]], even(5.4), INK, { n: 4 }) + stroke([[-64, 4], [L * 0.5, 0], [L + 78, 2]], even(3.4), '#c9a467', { n: 4 })
  // (its fins: the back's, low and long, the small one behind it, the belly's)
  /** one of them, from `t0` to `t1` along its back (or its belly, `d` -1), swept back to a point at `t2`, `hi` out, its rays in it */
  const fin = (d, t0, t1, t2, hi) => {
    const c = [...curve([F.at(t0, 0.85 * d), F.at(lerp(t0, t2, 0.45), (0.95 + hi * 0.75) * d), F.at(t2, (0.95 + hi) * d)], 6), ...curve([F.at(t2, (0.95 + hi) * d), F.at(lerp(t2, t1, 0.4), (0.95 + hi * 0.45) * d), F.at(t1, 0.85 * d)], 6)]
    let r = ''
    for (let i = 1; i < 6; i++) { const k = i / 6; r += stroke([F.at(lerp(t0, t1, k), 0.85 * d), F.at(lerp(t0, t2, 0.2 + k * 0.8), (0.95 + hi * (0.55 + 0.45 * k)) * d)], pen(1.2, 0.05, 0.6), INK, { n: 2, more: 'opacity="0.6"' }) }
    return fill(c, '#cbbd92') + within(c, r) + rim(c, 1.8)
  }
  g += fin(1, 0.4, 0.55, 0.6, 0.85) + fin(1, 0.76, 0.8, 0.85, 0.7) + fin(-1, 0.6, 0.76, 0.8, 0.8) + fin(-1, 0.36, 0.43, 0.5, 0.75)
  const tc = curve(tail, 5, true)
  g += fill(tc, '#d8cdae') + rim(tc, 1.9)
  for (const v of [-22, -14, -6, 6, 14, 22]) g += stroke([T(6, v * 0.35), T(34 - Math.abs(v) * -0.2, v * 1.05)], pen(1.4), INK, { n: 3, more: 'opacity="0.6"' })
  const body = F.out
  g += fill(body, graded([[0, '#6f6a3c'], [0.3, '#a3935a'], [0.6, '#dfcfa2'], [1, '#f2e8cd']]))
  let inside = ''
  // (charred where it's bent over the fire, in bars; its line; its scales a hint; the yellow mark behind its gills)
  for (const t of [0.3, 0.42, 0.55, 0.67, 0.8]) { const w = 9 + rnd() * 5; inside += stroke([F.at(t - 0.015, 1.05), F.at(t + 0.01, 0.35), F.at(t + 0.02, -0.25)], (k) => w * (1 - k * 0.75), '#3a2415', { n: 5, more: 'opacity="0.78"' }) }
  for (let k = 0; k < 26; k++) { const t = 0.24 + rnd() * 0.66, v = -0.6 + rnd() * 1.4, [px, py] = F.at(t, v); inside += circle(px, py, 0.9 + rnd() * 1.1, '#fffaf0', 'opacity="0.95"') }
  inside += stroke([0.24, 0.45, 0.7, 0.96].map((t) => F.at(t, 0.06)), pen(1.6), INK, { more: 'opacity="0.6"' })
  inside += `<ellipse cx="${f(F.at(0.235, 0.05)[0])}" cy="${f(F.at(0.235, 0.05)[1])}" rx="5" ry="8" fill="${GOLD}" opacity="0.9"/>`
  g += within(body, inside) + rim(body, 2.6)
  g += stroke([F.at(0.19, 0.95), F.at(0.215, 0.35), F.at(0.21, -0.35), F.at(0.17, -0.9)], pen(2.2, 0.2, 0.3), INK)
  g += stroke([F.at(0, 0), F.at(0.07, -0.25)], pen(2), INK)
  const [ex, ey] = F.at(0.095, 0.3)
  g += circle(ex, ey, 4.6, '#f7efd9') + circle(ex, ey, 4.6, 'none', `stroke="${INK}" stroke-width="1.5"`) + circle(ex + 0.4, ey, 2.4, INK)
  // (salt caked on its tail)
  for (let k = 0; k < 24; k++) { const [px, py] = T(18 + rnd() * 24, (rnd() - 0.5) * 48); g += circle(px, py, 0.9 + rnd() * 1.3, '#fffdf6') }
  return moved(x, y, a, s, g)
}

/** a sea bream (鯛), leaping: its back red, its belly pale, blue spots along it, its back fin's spines up */
export function bream(x, y, a, s) {
  const sp = [[0, 0], [70, -26], [150, -34], [228, -14], [286, 30]]
  const F = along(sp, table([[0, 2], [0.05, 20], [0.12, 42], [0.22, 60], [0.36, 68], [0.52, 58], [0.7, 38], [0.87, 19], [1, 14]]), table([[0, 2], [0.06, 14], [0.15, 30], [0.28, 43], [0.45, 47], [0.6, 38], [0.76, 24], [0.9, 15], [1, 13]]), 60)
  const [tx, ty, nx, ny] = F.M[F.M.length - 1], dx = -ny, dy = nx, T = (u, v) => [tx + dx * u + nx * v, ty + dy * u + ny * v]
  let g = ''
  const fin = (pts, c, n = 6, w = 2.2) => { const q = curve(pts, n, true); return fill(q, c) + rim(q, w) }
  // (its tail, two sweeping points; the back's fin, spines first and then soft; the belly's two)
  g += fin([T(-8, 14), T(12, 17), T(40, 44), T(78, 82), T(66, 38), T(48, 4), T(62, -30), T(72, -72), T(38, -40), T(12, -16), T(-8, -13)], graded([[0, '#d9695a'], [1, '#a92c26']], 0, 0, 1, 0))
  for (const v of [-52, -38, -24, -10, 10, 24, 40, 56]) g += stroke([T(6, v * 0.2), T(46 + Math.abs(v) * 0.24, v)], pen(1.8), DEEP, { n: 3 })
  const spines = Array.from({ length: 11 }, (_, i) => 0.2 + i * 0.052), top = spines.map((t, i) => { const h = 1 + (0.6 - Math.abs(i - 3.5) * 0.045); return F.at(t + 0.018, h) })
  const web = [F.at(0.17, 0.96)]
  top.forEach((p, i) => { web.push(p); const t = spines[i] + 0.045; web.push(F.at(t, 1 + (0.6 - Math.abs(i - 3.5) * 0.045) * 0.6)) })
  web.push(F.at(0.86, 1.3), F.at(0.88, 0.95), F.at(0.6, 0.8), F.at(0.3, 0.8))
  g += fill(web, '#cf5145') + rim(web, 2.1)
  spines.forEach((t, i) => { g += stroke([F.at(t, 0.9), top[i]], pen(2.4, 0.05, 0.6), DEEP, { n: 2 }) })
  g += fin([F.at(0.6, -0.9), F.at(0.66, -2.1), F.at(0.73, -2.3), F.at(0.82, -1.9), F.at(0.84, -0.9)], '#cf5145') + fin([F.at(0.3, -0.9), F.at(0.35, -1.75), F.at(0.45, -2.05), F.at(0.44, -0.95)], '#cf5145')
  const body = F.out
  g += fill(body, graded([[0, '#a8281f'], [0.3, '#cc4335'], [0.58, '#e58d78'], [0.8, '#f6dbc4'], [1, '#fbefdc']]))
  let inside = ''
  // (its scales in rows, each a small arc; the blue spots of a live one)
  for (let r = -5; r <= 6; r++) for (let i = 0; i < 26; i++) {
    const t = 0.27 + i * 0.0275 + (r & 1 ? 0.0138 : 0), v = r / 6.6
    if (t > 0.95) continue
    const p = F.at(t, v), q = F.at(Math.min(1, t + 0.02), v), dxx = q[0] - p[0], dyy = q[1] - p[1], l = Math.hypot(dxx, dyy) || 1, e = [dxx / l, dyy / l], R = 6.2 * (1 - 0.45 * t)
    const arc = [-1.2, -0.6, 0, 0.6, 1.2].map((k) => [p[0] + e[0] * Math.cos(k) * R - e[1] * Math.sin(k) * R, p[1] + e[1] * Math.cos(k) * R + e[0] * Math.sin(k) * R])
    inside += `<path d="${path(arc, false)}" fill="none" stroke="${v > -0.2 ? DEEP : '#c77462'}" stroke-width="1.25" opacity="${v > -0.2 ? 0.75 : 0.5}"/>`
  }
  for (const [t, v] of [[0.3, 0.72], [0.38, 0.55], [0.44, 0.8], [0.5, 0.45], [0.57, 0.7], [0.64, 0.5], [0.71, 0.68], [0.33, 0.36], [0.78, 0.42]]) inside += circle(...F.at(t, v), 2.7, '#9fd3e0')
  inside += stroke([0.25, 0.45, 0.7, 0.97].map((t) => F.at(t, 0.28)), pen(2), DEEP)
  g += within(body, inside) + rim(body, 3.2)
  // (its cheek; its gill's edge; its mouth, a little open; its eye, gold round it)
  g += stroke([F.at(0.215, 0.92), F.at(0.265, 0.4), F.at(0.262, -0.3), F.at(0.2, -0.88)], pen(4, 0.15, 0.3), INK) + stroke([F.at(0.18, 0.5), F.at(0.205, 0.1), F.at(0.18, -0.42)], pen(2.1, 0.2, 0.3), DEEP)
  g += stroke([F.at(0.0, 0.1), F.at(0.045, -0.35), F.at(0.085, -0.3)], pen(3, 0.2, 0.4), INK)
  const [ex, ey] = F.at(0.125, 0.52)
  g += circle(ex, ey, 11, GOLD) + circle(ex, ey, 11, 'none', `stroke="${INK}" stroke-width="2.4"`) + circle(ex - 0.6, ey + 0.4, 6, INK) + circle(ex - 2.6, ey - 2.4, 1.9, '#fff')
  g += fin([F.at(0.27, -0.12), F.at(0.36, 0.02), F.at(0.46, -0.32), F.at(0.44, -0.55), F.at(0.35, -0.42)], '#dd7565', 6, 1.9)
  return moved(x, y, a, s, g)
}

// ---- 0: 炭火
/** a tongue of flame from its foot (x, y): `h` high, `w` wide, its tip blown `lean` to the side, in three colours one inside the other */
export function flame(x, y, w, h, lean, k = 0) {
  const form = (s) => { const W2 = (w / 2) * s, HH = h * (0.35 + 0.65 * s), l = lean * s, by = y + 2
    return curve([[x - W2 * 0.7, by], [x - W2 * 1.05, y - HH * 0.22], [x - W2 * 0.62, y - HH * 0.5], [x - W2 * 0.12 + l * 0.35, y - HH * 0.74], [x + l, y - HH], [x + W2 * 0.42 + l * 0.42, y - HH * 0.66], [x + W2 * 0.95, y - HH * 0.38], [x + W2 * 1.02, y - HH * 0.14], [x + W2 * 0.7, by]], 7, true) }
  return fill(form(1), k ? '#cf4a2a' : RED) + rim(form(1), 2.2, '#5e1712') + fill(form(0.68), '#ea7f33') + fill(form(0.4), '#f6c65a')
}
/** a skewer lying from (x, y) to the right, what's on it in a row, charred from the fire */
export function skewer(x, y, a, on, rnd) {
  let g = '', u = 34
  const put = (pts, c, more = '') => { const q = curve(pts, 6, true); g += fill(q, c) + within(q, more) + rim(q, 2.1) }
  const len = on.reduce((t, k) => t + { chicken: 44, scallion: 22, shiitake: 48, pepper: 36 }[k], 0) + 34
  g += stroke([[-26, 0], [len + 34, 0]], even(5.2), INK, { n: 2 }) + stroke([[-26, 0], [len + 34, 0]], even(3.1), '#c9a467', { n: 2 })
  for (const k of on) {
    if (k === 'chicken') {
      put([[u, -13], [u + 12, -20], [u + 30, -18], [u + 42, -11], [u + 43, 8], [u + 33, 18], [u + 13, 19], [u + 1, 11]], graded([[0, '#c98443'], [0.55, '#e0a35c'], [1, '#b06a32']]),
        stroke([[u + 5, 12], [u + 16, -14]], pen(6), '#5a2f16', { n: 3, more: 'opacity="0.75"' }) + stroke([[u + 23, 16], [u + 35, -14]], pen(5.5), '#5a2f16', { n: 3, more: 'opacity="0.75"' }) + stroke([[u + 8, -13], [u + 26, -13]], pen(3), '#f6d49a', { n: 3, more: 'opacity="0.8"' }))
      u += 44
    } else if (k === 'scallion') {
      put([[u, -17], [u + 10, -18.5], [u + 20, -17], [u + 21, 0], [u + 20, 17], [u + 10, 18.5], [u, 17], [u - 1, 0]], graded([[0, '#7f9a4a'], [0.3, '#d3dca8'], [1, '#f4f1dc']]),
        stroke([[u + 6, -16], [u + 6, 16]], pen(1.8), '#8a9a5c', { n: 2 }) + stroke([[u + 14, -16], [u + 14, 16]], pen(1.8), '#8a9a5c', { n: 2 }) + stroke([[u + 1, 9], [u + 19, 5]], pen(4), '#6a4320', { n: 2, more: 'opacity="0.7"' }))
      u += 22
    } else if (k === 'shiitake') {
      put([[u + 1, 6], [u + 5, -12], [u + 23, -23], [u + 41, -12], [u + 46, 6], [u + 34, 12], [u + 12, 12]], graded([[0, '#7a4a2a'], [1, '#4f2d18']]),
        [0, 1, 2, 3].map((i) => stroke([[u + 23, -8], [u + 23 + Math.cos(i * 1.05 + 3.14) * 15, -8 + Math.sin(i * 1.05 + 3.14) * 11]], pen(4.4, 0.05, 0.7), '#ecd5ab', { n: 2 })).join(''))
      put([[u + 16, 10], [u + 31, 10], [u + 30, 21], [u + 17, 21]], '#e8d3ab')
      u += 48
    } else {
      put([[u, 4], [u + 5, -12], [u + 19, -14], [u + 33, -7], [u + 36, 4], [u + 27, 13], [u + 8, 13]], graded([[0, '#8fae4f'], [1, '#4d6b2e']]), stroke([[u + 7, -7], [u + 24, -8]], pen(3), '#d5e29b', { n: 2 }) + stroke([[u + 12, 12], [u + 22, -8]], pen(5), '#3a2415', { n: 2, more: 'opacity="0.55"' }))
      u += 36
    }
  }
  for (let k = 0; k < 16; k++) g += circle(30 + rnd() * (len - 26), -12 + rnd() * 22, 0.9 + rnd() * 1.1, '#fffaf0')
  return moved(x, y, a, 0.86, g)
}
export function charcoal(x, y, rnd) {
  let g = ''
  // (sticks of it stood and laid on each other: bark cracked with the glow, their cut ends' rings)
  for (const [dx, dy, L, r, a] of [[-104, 6, 96, 17, 0.1], [-24, 12, 110, 18, -0.05], [66, 8, 92, 17, 0.12], [-66, -18, 104, 17, -0.16], [30, -20, 98, 17, 0.2], [-16, -42, 86, 15, -0.04]]) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + dx + u * c - v * s, y + dy + u * s + v * c]
    const body = curve([at(-L / 2, -r), at(0, -r - 1.5), at(L / 2, -r), at(L / 2 + 4, 0), at(L / 2, r), at(0, r + 1.5), at(-L / 2, r), at(-L / 2 - 3, 0)], 6, true)
    let cracks = ''
    for (let k = 0; k < 9; k++) { const u = -L / 2 + rnd() * L, v = (rnd() - 0.5) * r * 1.7, l = 12 + rnd() * 22; cracks += stroke([at(u, v), at(u + l * 0.5, v + (rnd() - 0.5) * 8), at(u + l, v + (rnd() - 0.5) * 6)], pen(2.6 + rnd() * 2), rnd() < 0.5 ? '#f08a3a' : '#e2532a', { n: 4 }) }
    g += fill(body, '#2a2320') + within(body, cracks) + rim(body, 2)
    const end = Array.from({ length: 14 }, (_, i) => at(L / 2 + Math.cos((i / 14) * TAU) * r * 0.42, Math.sin((i / 14) * TAU) * r * 0.96))
    g += fill(end, '#4a3b34') + rim(end, 1.7) + `<ellipse cx="${f(at(L / 2, 0)[0])}" cy="${f(at(L / 2, 0)[1])}" rx="${f(r * 0.2)}" ry="${f(r * 0.5)}" fill="#e2532a" transform="rotate(${f((a * 180) / Math.PI)} ${f(at(L / 2, 0)[0])} ${f(at(L / 2, 0)[1])})"/>`
  }
  return g
}
function fire() {
  const rnd = seeded(1957)
  let g = ''
  // (a great pale sun behind the fire, its foot gone into the paper; mist across the top)
  g += circle(196, 330, 196, graded([[0, '#e8a184', 0.95], [0.7, '#efc4a6', 0.5], [1, '#f1e8d3', 0]]))
  g += mist(300, 40, [[40, 0, 420, 24], [-60, 30, 470, 24], [120, 60, 380, 22], [420, 82, 200, 18]], graded([[0, '#e3b79a', 0.2], [0.5, '#dfae90', 0.75], [1, '#e3b79a', 0.15]], 0, 0, 1, 0))
  // (sparks blown off along the bottom and up over it all, big ones by the fire)
  for (let k = 0; k < 86; k++) { const u = Math.pow(rnd(), 1.5), x = 250 + u * 640, y = 588 - rnd() * (120 * (1 - u) + 34) - (rnd() < 0.2 ? rnd() * 260 : 0), r = (1.4 + rnd() * 3.2) * (1 - u * 0.5); g += circle(x, y, r, ['#e2532a', '#ea7f33', GOLD, RED][k % 4], 'opacity="0.9"') }
  // (the flames behind, the fish stood about them, the flames before, the charcoal)
  for (const [x, w, h, l, k] of [[70, 74, 214, -26, 1], [150, 92, 300, 18, 0], [236, 90, 262, 34, 1], [318, 72, 186, 40, 0]]) g += flame(x, 548, w, h, l, k)
  g += ayu(34, 332, 1.02, 0.98, 13, rnd) + ayu(154, 258, 1.42, 1.06, -13, rnd) + ayu(330, 280, 1.98, 1, 13, rnd)
  for (const [x, w, h, l, k] of [[34, 56, 104, -14, 0], [108, 62, 128, 10, 1], [196, 70, 118, -12, 0], [284, 64, 132, 20, 1], [356, 50, 84, 22, 0]]) g += flame(x, 566, w, h, l, k)
  g += charcoal(196, 566, rnd)
  // (its smoke, curling away to the right along the bottom of the mist)
  for (const [y0, w, o] of [[0, 13, 0.3], [22, 8, 0.22]]) g += stroke([[262, 262 + y0], [318, 206 + y0], [300, 156 + y0], [362, 124 + y0], [440, 142 + y0], [470, 108 + y0], [560, 96 + y0], [660, 120 + y0]], pen(w, 0.3, 0.7), '#8b776a', { more: `opacity="${o}"` })
  // (down the right the shop's name on a slab of vermilion, as brushed on; what it is beside it)
  const rx = 846, slab = []
  for (let y = 150; y <= 566; y += 16) slab.push([rx - 62 + (rnd() - 0.5) * 5, y])
  for (let x = rx - 50; x <= rx + 52; x += 12) slab.push([x, 572 + (rnd() - 0.5) * 9])
  for (let y = 560; y >= 146; y -= 16) slab.push([rx + 64 + (rnd() - 0.5) * 5, y])
  for (let x = rx + 52; x >= rx - 50; x -= 12) slab.push([x, 140 + (rnd() - 0.5) * 7])
  let dry = ''
  for (let k = 0; k < 34; k++) { const x = rx - 62 + rnd() * 126, y = 140 + rnd() * 120; dry += stroke([[x, y + 160 + rnd() * 120], [x + (rnd() - 0.5) * 8, 580]], (t) => (0.6 + 2.2 * rnd()) * t, '#e9b49a', { n: 6, more: 'opacity="0.42"' }) }
  g += fill(slab, RED) + within(slab, dry) + text('火', rx, 318, 150, PAPER) + text('鉢', rx, 494, 150, PAPER)
  g += down('炭火燒', rx + 104, 210, 38, INK, { step: 1.2 }) + down('一串一炭心', rx + 104, 372, 24, '#5a4a3e', { step: 1.18 }) + seal(rx + 86, 536, 36)
  // (along the bottom between, what's come off the grill: chicken and scallion, shiitake, green peppers, a skewer each)
  g += skewer(424, 548, -0.045, ['chicken', 'scallion', 'chicken', 'scallion', 'chicken'], rnd) + skewer(556, 577, 0.03, ['shiitake', 'pepper', 'shiitake', 'pepper'], rnd)
  return g
}

// ---- 1: 浪に鯛
function wave() {
  const rnd = seeded(20)
  let g = ''
  // (the sky: Prussian blue wiped down from the top edge; the sun low behind the fish; a mountain far off with its snow; three plovers)
  g += `<rect width="${W}" height="150" fill="${graded([[0, PRUSSIAN, 0.95], [0.35, '#6f9db5', 0.6], [1, '#d5e2dd', 0]])}"/>`
  g += circle(806, 262, 128, graded([[0, '#cf4433'], [0.62, '#df8468', 0.92], [1, '#eec3a4', 0.3]]))
  const peak = [[430, 300], [474, 262], [512, 222], [536, 208], [560, 210], [584, 230], [622, 264], [690, 300]]
  g += fill([...curve(peak, 6), [690, 306], [430, 306]], graded([[0, '#7f9fb0'], [1, '#d9e0d3', 0.25]])) + fill([[536, 208], [560, 210], [584, 230], [600, 246], [584, 243], [574, 254], [560, 240], [548, 256], [534, 241], [520, 250], [500, 236], [512, 222]], '#fbf6ea') + `<path d="${path(curve(peak, 6), false)}" fill="none" stroke="${INDIGO}" stroke-width="1.7"/>`
  for (const [x, y, s] of [[430, 134, 1], [476, 116, 0.8], [640, 152, 0.85]]) g += stroke([[x - 20 * s, y - 7 * s], [x - 9 * s, y - 13 * s], [x, y]], pen(3.4 * s, 0.5, 0.2), INDIGO) + stroke([[x, y], [x + 10 * s, y - 12 * s], [x + 22 * s, y - 5 * s]], pen(3.4 * s, 0.15, 0.6), INDIGO)
  // (the sea behind: long swells)
  const swell = (y, amp, ph, c, line) => { const p = []; for (let x = -10; x <= W + 10; x += 16) p.push([x, y + Math.sin(x / 74 + ph) * amp + Math.sin(x / 31 + ph * 2) * amp * 0.3]); return fill([...p, [W + 10, H + 10], [-10, H + 10]], c) + `<path d="${path(p, false)}" fill="none" stroke="${line}" stroke-width="1.8"/>` }
  g += swell(436, 9, 0.6, graded([[0, '#a9c8cb'], [1, '#dfe8dc']]), PRUSSIAN)
  // (the great wave: up out of the left, over and down; stripes up its hollow as the water's drawn up it)
  const back = [[720, 640], [480, 650], [270, 640], [110, 600], [20, 520], [-24, 400], [-8, 280], [58, 186], [150, 134], [244, 130], [318, 164], [352, 222]]
  const face = [[760, 566], [600, 560], [470, 540], [372, 500], [304, 446], [266, 384], [256, 318], [270, 262], [300, 232], [334, 226], [350, 232]]
  const B = curve(back, 12), C = curve(face, 12), on = (c, t) => { const q = clamp(t) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(q)); return [lerp(c[k][0], c[k + 1][0], q - k), lerp(c[k][1], c[k + 1][1], q - k)] }
  const body = [...B, ...[...C].reverse()], mixAt = (t, u) => { const a = on(C, t), b = on(B, t); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)] }
  g += fill([[-10, 640], ...B.filter(([x]) => x < 60).reverse(), ...body], INDIGO)
  g += fill(body, graded([[0, '#28527f'], [0.6, INDIGO], [1, '#16294b']]))
  let lines = ''
  for (const [u, w, t0, t1, c] of [[0.08, 15, 0.04, 0.97, '#a9cdd4'], [0.2, 9, 0.16, 0.94, '#5e93ad'], [0.31, 14, 0.02, 0.96, '#d7e6df'], [0.43, 8, 0.2, 0.9, '#5e93ad'], [0.53, 13, 0.06, 0.93, '#a9cdd4'], [0.65, 8, 0.24, 0.9, '#4b7d9e'], [0.76, 12, 0.1, 0.92, '#87b3c2'], [0.88, 7, 0.3, 0.88, '#4b7d9e']])
    lines += stroke(Array.from({ length: 40 }, (_, i) => mixAt(lerp(t0, t1, i / 39), u + 0.025 * Math.sin(i * 0.4))), (t) => w * Math.pow(Math.sin(Math.PI * clamp(t * 0.97 + 0.015)), 0.7), c, { raw: true })
  g += within(body, lines) + rim(body, 3)
  // (its foam: a mass along the crest, breaking into claws, each hooked over the way it's going; the spray thrown off them)
  const claw = (x, y, a, s, c = '#fdfaf0') => {
    const P = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * s, y + (u * Math.sin(a) + v * Math.cos(a)) * s]
    const q = curve([P(-2, -9), P(12, -11), P(25, -6), P(32, 5), P(28, 15), P(25, 8), P(18, 3), P(20, 13), P(13, 18), P(12, 9), P(4, 7), P(-3, 9)], 5, true)
    return fill(q, c) + rim(q, 1.9, INDIGO)
  }
  const lump = (x, y, r) => { const p = Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * TAU, k = r * (0.88 + 0.2 * Math.sin(i * 2.4 + x)); return [x + Math.cos(a) * k, y + Math.sin(a) * k] }), q = curve(p, 3, true); return [q, r] }
  let foam = '', edge = ''
  for (let i = 0; i <= 26; i++) {
    const t = 0.5 + (i / 26) * 0.5, p = on(B, t), r = 13 + 9 * Math.sin((i / 26) * Math.PI) + rnd() * 5, [q] = lump(p[0], p[1], r)
    edge += rim(q, 2.2, INDIGO); foam += fill(q, '#fdfaf0')
  }
  g += edge
  for (let i = 0; i <= 22; i++) { const t = 0.55 + (i / 22) * 0.45, p = on(B, t), q = on(B, Math.min(1, t + 0.02)), a = Math.atan2(q[1] - p[1], q[0] - p[0]); g += claw(p[0] - Math.sin(a) * -10, p[1] - Math.cos(a) * 12, a - 0.5 + rnd() * 0.5, 0.95 + rnd() * 0.5) }
  g += foam
  // (and down inside the lip, smaller)
  for (let i = 0; i <= 11; i++) { const t = 0.99 - i * 0.026, p = on(C, t), q = on(C, t - 0.02), a = Math.atan2(q[1] - p[1], q[0] - p[0]); g += claw(p[0], p[1], a - 0.7, 0.92 - i * 0.03) }
  for (let k = 0; k < 74; k++) { const a = -2.3 + rnd() * 2.7, d = 24 + rnd() * 112, x = 300 + Math.cos(a) * d * 1.35, y = 176 + Math.sin(a) * d * 0.9 + rnd() * 30, r = 1.6 + rnd() * rnd() * 6; if (y > 8 && x < 560) g += circle(x, y, r, '#fdfaf0', `stroke="${PRUSSIAN}" stroke-width="1.2"`) }
  // (the bream out of the water, what it's thrown up)
  const crown = [[-92, 40, -40], [-66, 78, -44], [-38, 104, -30], [-10, 122, -8], [20, 116, 16], [48, 96, 34], [74, 66, 44], [96, 34, 40]]
  for (const back of [true, false]) for (const [n, [dx, h, l]] of crown.entries()) {
    if (back === (n % 2 === 0)) continue
    const k = back ? 0.82 : 1, x = 806 + dx, y = 500, tip = [x + l, y - h * k], wd = 11 * k
    const q = [...curve([[x - wd, y], [x - wd * 0.45 + l * 0.22, y - h * k * 0.5], [x + l * 0.78 - 3, y - h * k * 0.9], tip], 6), ...curve([tip, [x + l * 0.84 + 3, y - h * k * 0.82], [x + wd * 0.5 + l * 0.36, y - h * k * 0.42], [x + wd, y]], 6)]
    g += fill(q, back ? '#cfe1df' : '#fdfaf0') + rim(q, 1.9, INDIGO)
    if (!back) g += stroke([[x + 1, y - 8], [x + l * 0.38, y - h * 0.48], [x + l * 0.8, y - h * 0.8]], pen(2.6), SKY, { n: 5 })
    g += circle(tip[0] + l * 0.12, tip[1] - 9, 3.2 * k, '#fdfaf0', `stroke="${INDIGO}" stroke-width="1.3"`)
  }
  g += bream(664, 330, -0.36, 0.98)
  for (let k = 0; k < 40; k++) { const a = -2.7 + rnd() * 2.3, d = 36 + rnd() * 120; g += circle(822 + Math.cos(a) * d * 1.25, 470 + Math.sin(a) * d, 1.5 + rnd() * rnd() * 5, '#fdfaf0', `stroke="${PRUSSIAN}" stroke-width="1.2"`) }
  // (the near swells across the bottom, their crests of foam)
  g += swell(508, 13, 2.2, graded([[0, '#4f86a6'], [1, '#274f7c']]), INDIGO)
  // (their crests curling over, each a little breaker with its cap of foam)
  for (const [x, s] of [[508, 0.9], [604, 1.15], [716, 1], [902, 1.1], [990, 0.85]]) {
    const y = 516 + Math.sin(x / 74 + 2.2) * 13, B2 = [[-62, 8], [-34, -4], [-10, -24], [12, -30], [26, -22], [30, -8], [22, -14], [14, -13], [10, -2], [22, 8]].map(([u, v]) => [x + u * s, y + v * s]), q = curve(B2, 6, true)
    g += fill(q, '#3d7499') + rim(q, 2, INDIGO)
    const cap = curve([[-14, -21], [2, -33], [20, -33], [33, -20], [33, -3], [26, -13], [20, -8], [15, -15], [7, -12], [2, -19], [-6, -14]].map(([u, v]) => [x + u * s, y + v * s]), 5, true)
    g += fill(cap, '#fdfaf0') + rim(cap, 1.8, INDIGO) + stroke([[-48, 5], [-24, -4], [-4, -16]].map(([u, v]) => [x + u * s, y + v * s]), pen(3.2), '#a9cdd4', { n: 5 })
    for (let k = 0; k < 4; k++) g += circle(x + (30 + rnd() * 18) * s, y - (16 + rnd() * 24) * s, 1.4 + rnd() * 2.2, '#fdfaf0', `stroke="${PRUSSIAN}" stroke-width="1.1"`)
  }
  g += swell(556, 11, 4.1, graded([[0, '#2f618f'], [1, INDIGO]]), '#16294b')
  for (let r = 0; r < 3; r++) { const p = []; for (let x = -10; x <= W + 10; x += 18) p.push([x, 574 + r * 14 + Math.sin(x / 74 + 4.1) * 9 + Math.sin(x / 27 + r) * 2]); g += `<path d="${path(p, false)}" fill="none" stroke="#a9cdd4" stroke-width="${2.6 - r * 0.6}" stroke-dasharray="${90 + r * 30} ${26 + r * 14} ${46} ${18}" opacity="0.85"/>` }
  g += slip('浪に鯛', 964, 20, 26) + down('火鉢', 942, 44, 23, INDIGO, { step: 1.15 }) + seal(929, 78, 26)
  return g
}

// ---- 2: 祭
/** a paper lantern hung at (x, y): `h` high, its ribs, its caps, what's written on it, and its glow */
function lantern(x, y, w, h, c, ch, sway = 0) {
  const bow = (v) => (w / 2) * Math.pow(Math.cos(v * 1.18), 0.55), side = Array.from({ length: 15 }, (_, i) => -1 + (2 * i) / 14)
  const body = [...side.map((v) => [bow(v), (v * h) / 2]), ...side.map((v) => [-bow(-v), (-v * h) / 2])]
  let g = `<circle cx="0" cy="0" r="${f(h * 0.95)}" fill="${GLOW}"/>` + fill(body, c)
  let ribs = ''
  for (let i = 1; i < 9; i++) { const v = -1 + (2 * i) / 9; ribs += `<ellipse cx="0" cy="${f((v * h) / 2)}" rx="${f(bow(v))}" ry="${f(h * 0.035)}" fill="none" stroke="${c === RED ? DEEP : '#c9b48c'}" stroke-width="1.5"/>` }
  g += within(body, ribs + `<ellipse cx="${f(-w * 0.18)}" cy="0" rx="${f(w * 0.16)}" ry="${f(h * 0.42)}" fill="#fff6d8" opacity="0.3"/>`) + rim(body, 2.2)
  for (const s of [-1, 1]) g += `<rect x="${f(-w * 0.27)}" y="${f(s * h * 0.5 - (s < 0 ? h * 0.1 : 0))}" width="${f(w * 0.54)}" height="${f(h * 0.1)}" rx="2" fill="${INK}"/>`
  g += text(ch, 0, h * 0.2, h * 0.54, c === RED ? '#fdf3dc' : INK)
  return moved(x, y + h * 0.6, sway, 1, g)
}
let GLOW = ''
/** a firework open in the sky: rings of petals, each a stroke thickening outwards with a star at its end */
function burst(x, y, R, colours, rnd, n = 26) {
  let g = ''
  colours.forEach((c, r) => {
    const a0 = rnd() * 0.3, rr = R * (1 - r * 0.32), m = Math.round(n * (1 - r * 0.22))
    for (let i = 0; i < m; i++) { const a = a0 + (i / m) * TAU, dx = Math.cos(a), dy = Math.sin(a), k = rr * (0.92 + rnd() * 0.14), sag = 10 * (rr / 100)
      g += stroke([[x + dx * k * 0.34, y + dy * k * 0.34], [x + dx * k * 0.7, y + dy * k * 0.7 + sag * 0.25], [x + dx * k, y + dy * k + sag]], (t) => 0.8 + 3.2 * t * (R / 90), c, { n: 4 }) + circle(x + dx * k * 1.07, y + dy * k * 1.07 + sag * 1.15, 2.7 * (R / 90), c) }
  })
  return g + circle(x, y, R * 0.07, '#fff6d8')
}
/** one of the dancers, `h` tall from (x, y) at their feet: a happi coat or a yukata, a band round their head, their arms up to one side with a fan or a cloth */
function dancer(x, y, h, o) {
  const s = h / 100, L = o.flip ? -1 : 1, coat = o.coat, skin = '#f2c9a2'
  let g = ''
  const limb = (pts, w, c) => stroke(pts, even(w + 2.6), INK, { n: 6 }) + stroke(pts, even(w), c, { n: 6 })
  const foot = (fx, fy) => `<ellipse cx="${fx}" cy="${fy}" rx="6.4" ry="3" fill="${INK}"/>`
  // (one knee up)
  if (!o.robe) g += limb([[-5, -34], [-8, -18], [-6, -3]], 7.4, skin) + limb([[6, -34], [15, -26], [12, -11]], 7.4, skin) + foot(-4, -1.5) + foot(14, -9)
  else { const r = curve([[-13, -46], [-17, -8], [-12, -2], [12, -2], [16, -8], [12, -46]], 5, true); g += foot(-6, -1) + foot(7, -1) + fill(r, coat) + rim(r, 2) }
  // (the arm behind)
  g += limb([[9, -60], [22, -70], [o.up ? 24 : 32, o.up ? -88 : -66]], 6, skin)
  const body = curve([[-14, -64], [-17, -46], [-18, -31], [0, -28], [18, -31], [16, -47], [13, -64], [0, -68]], 6, true)
  g += fill(body, coat) + within(body, (o.stripes ? [-12, -4, 4, 12].map((u) => `<rect x="${u - 1.2}" y="-70" width="2.4" height="44" fill="${PAPER}" opacity="0.55"/>`).join('') : '') + `<path d="M-19,-34 L19,-34" stroke="${PAPER}" stroke-width="3.4"/>` + (o.crest ? circle(0, -51, 6.4, PAPER) + circle(0, -51, 3.4, coat) : `<path d="M-4,-68 L0,-52 L4,-68" fill="none" stroke="${PAPER}" stroke-width="3"/>`)) + rim(body, 2.1)
  g += `<path d="M-17,-43 L17,-43" stroke="${o.sash}" stroke-width="5"/>`
  // (the arm before, its sleeve, what's in the hand)
  const hand = [o.up ? -20 : -34, o.up ? -94 : -76]
  if (o.fan) { const [hx, hy] = hand; g += stroke([[hx, hy], [hx - 5, hy - 14]], even(2.6), '#8a5a30', { n: 2 }) + circle(hx - 9, hy - 25, 12.5, PAPER) + circle(hx - 9, hy - 25, 12.5, 'none', `stroke="${INK}" stroke-width="2"`) + circle(hx - 9, hy - 25, 6, o.fan) }
  else { const [hx, hy] = hand; const c = curve([[hx - 2, hy], [hx - 13, hy - 11], [hx - 26, hy - 6], [hx - 36, hy - 15], [hx - 34, hy - 6], [hx - 24, hy + 3], [hx - 11, hy - 1]], 5, true); g += fill(c, '#fdfaf0') + rim(c, 1.7) }
  g += limb([[-10, -61], [-22, -68], hand], 6.2, skin)
  const sleeve = curve([[-7, -66], [-22, -75], [-27, -66], [-14, -52]], 5, true)
  g += fill(sleeve, coat) + rim(sleeve, 1.9)
  // (the head: round, a little to the side; the hair; the band and its knot; eyes shut with it)
  const hd = `<g transform="rotate(${o.tilt ?? -8} 0 -80)">` + circle(0, -82, 15.5, skin) + circle(0, -82, 15.5, 'none', `stroke="${INK}" stroke-width="2.1"`)
    + (o.bun ? fill(curve([[-15.5, -84], [-13, -96], [0, -99.5], [13, -96], [15.5, -84], [9, -91], [-6, -91.5]], 5, true), INK) + circle(6, -101, 6, INK) + circle(-9, -97, 3.6, o.band)
      : fill(curve([[-16, -83], [-12, -96], [2, -99], [13, -95], [16, -83], [10, -90], [-8, -90]], 5, true), INK) + `<path d="M-15.6,-88 Q0,-93.5 15.6,-88" fill="none" stroke="${o.band}" stroke-width="4.4"/>` + fill([[14, -90], [23, -96], [20, -88], [24, -82]], o.band))
    + `<path d="M-9,-80.5 q2.6,-3 5.2,0 M3,-80.5 q2.6,-3 5.2,0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M-3.6,-74.5 q3.4,4.4 6.8,0 z" fill="${RED}"/>` + circle(-10.4, -76, 2.6, '#e88f7a', 'opacity="0.75"') + circle(9.6, -76, 2.6, '#e88f7a', 'opacity="0.75"') + '</g>'
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100 * L) / 100} ${f(s * 100) / 100})">${g}${hd}</g>`
}
function festival() {
  const rnd = seeded(77)
  let g = ''
  GLOW = round([[0, '#ffd27a', 0.55], [0.5, '#f7b45a', 0.2], [1, '#f7b45a', 0]])
  // (the night, wiped down from the top edge into the paper; its stars)
  g += `<rect width="${W}" height="330" fill="${graded([[0, '#12203f'], [0.42, INDIGO, 0.96], [0.72, '#5f7f9f', 0.5], [1, PAPER, 0]])}"/>`
  for (let k = 0; k < 44; k++) g += circle(rnd() * W, rnd() * 130, 0.8 + rnd() * 1.2, '#f6ead0', 'opacity="0.8"')
  g += burst(152, 146, 116, [GOLD, '#e2694a', '#fdf3dc'], rnd, 28) + burst(872, 122, 100, ['#e2694a', '#fdf3dc', GOLD], rnd, 26) + burst(520, 70, 58, ['#a9cdd4', GOLD], rnd, 18) + burst(676, 142, 40, [PINK, '#fdf3dc'], rnd, 16) + burst(356, 128, 44, ['#fdf3dc', PINK], rnd, 16)
  // (a string of lanterns from side to side)
  const hang = (x0, y0, x1, y1, sag, n, w, h, words) => {
    const at = (t) => [lerp(x0, x1, t), lerp(y0, y1, t) + sag * 4 * t * (1 - t)]
    let s = `<path d="${path(Array.from({ length: 30 }, (_, i) => at(i / 29)), false)}" fill="none" stroke="${INK}" stroke-width="2.4"/>`
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); s += lantern(p[0], p[1], w, h, i % 2 ? '#fbf0d4' : RED, words[i % words.length], (rnd() - 0.5) * 0.14) }
    return s
  }
  g += hang(-46, 196, 1070, 196, 66, 11, 56, 68, ['祭', '火', '鉢'])
  // (everyone round in their ring along the bottom, big before, small behind)
  const coats = [INDIGO, RED, MOSS, '#e8dcc0', PRUSSIAN, OCHRE], bands = [PAPER, RED, PAPER, INDIGO, GOLD, PAPER]
  const row = (y, h, x0, step, n, off) => Array.from({ length: n }, (_, i) => { const k = i + off, pale = coats[k % 6] === '#e8dcc0'
    return dancer(x0 + i * step + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 5, h * (0.94 + rnd() * 0.1), { coat: coats[k % 6], sash: pale ? RED : k % 2 ? INDIGO : GOLD, band: bands[k % 6], up: k % 3 === 0, fan: k % 2 ? [RED, PRUSSIAN, GOLD][k % 3] : null, crest: k % 4 === 0, stripes: k % 5 === 2, robe: k % 3 === 2, bun: k % 3 === 2, tilt: -10 + rnd() * 16 }) }).join('')
  g += `<g opacity="0.96">${row(522, 82, 40, 74, 14, 2)}</g>`
  g += fill([...curve([[-10, 584], [200, 574], [512, 580], [820, 572], [1034, 584]], 8), [1034, 640], [-10, 640]], graded([[0, '#d9b98a'], [1, '#c79f6c']])) + row(598, 112, 30, 97, 11, 0)
  g += slip('夏祭', 964, 330, 27) + seal(970, 410, 28)
  return g
}

// ---- 3: 四季
/** a flower of five petals, seen square on: cherry (notched), plum or camellia (round) */
function blossom(x, y, r, a, c, { notch = true, eye = GOLD, line = '#a85a55', petals = 5 } = {}) {
  let g = ''
  for (let i = 0; i < petals; i++) {
    const b = a + (i / petals) * TAU, P = (u, v) => [x + (u * Math.cos(b) - v * Math.sin(b)) * r, y + (u * Math.sin(b) + v * Math.cos(b)) * r]
    const q = curve(notch ? [P(0.08, 0), P(0.4, -0.36), P(0.82, -0.4), P(1.04, -0.13), P(0.88, 0), P(1.04, 0.13), P(0.82, 0.4), P(0.4, 0.36)] : [P(0.06, 0), P(0.35, -0.46), P(0.8, -0.48), P(1.04, 0), P(0.8, 0.48), P(0.35, 0.46)], 5, true)
    g += fill(q, c) + rim(q, Math.max(1.1, r * 0.055), line)
  }
  for (let i = 0; i < petals * 2; i++) { const b = a + ((i + 0.5) / (petals * 2)) * TAU; g += stroke([[x, y], [x + Math.cos(b) * r * 0.4, y + Math.sin(b) * r * 0.4]], even(1), line, { n: 2 }) + circle(x + Math.cos(b) * r * 0.43, y + Math.sin(b) * r * 0.43, r * 0.055 + 0.4, eye) }
  return g + circle(x, y, r * 0.12, eye)
}
/** a maple's leaf: seven points, the middle ones longest */
function maple(x, y, r, a, c) {
  const pts = [], tips = [[-2.35, 0.5], [-1.55, 0.78], [-0.78, 0.95], [0, 1.06], [0.78, 0.95], [1.55, 0.78], [2.35, 0.5]]
  const P = (b, l) => [x + Math.cos(a + b) * r * l, y + Math.sin(a + b) * r * l]
  pts.push(P(Math.PI, 0.1))
  tips.forEach(([b, l], i) => { pts.push(P(b - 0.17, l * 0.5), P(b - 0.09, l * 0.74), P(b, l), P(b + 0.09, l * 0.74), P(b + 0.17, l * 0.5)); if (i < 6) pts.push(P(b + 0.39, 0.27)) })
  let g = fill(pts, c) + rim(pts, Math.max(1.1, r * 0.045), '#5e1712')
  for (const [b, l] of tips) g += stroke([[x, y], P(b, l * 0.86)], pen(1.5, 0.05, 0.8), '#5e1712', { n: 2 })
  return g + stroke([P(Math.PI, 0.05), P(Math.PI + 0.12, 0.7)], pen(3), '#5e1712', { n: 3 })
}
function seasons() {
  const rnd = seeded(41)
  let g = ''
  // (the stream round by all four: 観世水, its lines gathered and parted, pale)
  for (const [dy, w, c] of [[0, 15, '#a9cdd4'], [22, 6, '#6fa0b6'], [38, 11, '#c3dad8'], [56, 5, '#6fa0b6']])
    g += stroke([[-20, 470 + dy], [110, 436 + dy * 0.8], [230, 476 + dy * 1.1], [352, 540 + dy * 0.7], [512, 548 + dy * 0.7], [676, 536 + dy * 0.7], [796, 470 + dy * 1.1], [910, 436 + dy * 0.8], [1044, 470 + dy]], (t) => w * (0.7 + 0.3 * Math.sin(t * 17 + dy)), c, { n: 14, more: 'opacity="0.8"' })
  for (const [x, y, r] of [[300, 556, 30], [724, 556, 32], [512, 590, 26]]) for (let k = 0; k < 3; k++) g += `<ellipse cx="${x}" cy="${y}" rx="${r * (1.7 - k * 0.5)}" ry="${r * (0.52 - k * 0.15)}" fill="none" stroke="#6fa0b6" stroke-width="${2.4 - k * 0.5}" opacity="0.85"/>`
  // (gold leaf scattered: squares, few)
  for (let k = 0; k < 46; k++) { const x = 170 + rnd() * 690, y = 20 + rnd() * 110 + (k % 4 === 0 ? 400 : 0), s = 2.5 + rnd() * 6; g += `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s * (0.6 + rnd() * 0.5))}" fill="${GOLD}" opacity="${f(0.45 + rnd() * 0.4)}" transform="rotate(${f(rnd() * 90)} ${f(x)} ${f(y)})"/>` }

  // (spring, top left: an old cherry's branch down the side, its flowers; a bush warbler on it)
  const bough = (pts, w) => stroke(pts, (t) => w * (1 - t * 0.78), INK, { n: 12 }) + stroke(pts, (t) => Math.max(0, w * (1 - t * 0.78) - 5), '#6b4a34', { n: 12 })
  g += bough([[-16, 34], [70, 70], [120, 146], [122, 236], [160, 318], [212, 356]], 26) + bough([[62, 64], [160, 60], [250, 92], [330, 80]], 15) + bough([[122, 190], [70, 244], [58, 312], [24, 360]], 12) + bough([[118, 150], [190, 176], [232, 226]], 10)
  const petal = '#f3c4c0', deep = '#e79a98'
  for (const [x, y, r, k] of [[56, 60, 27, 0], [110, 108, 25, 1], [92, 158, 22, 0], [142, 206, 27, 0], [104, 256, 23, 1], [148, 290, 24, 0], [190, 340, 25, 1], [222, 368, 18, 0], [60, 300, 21, 0], [30, 348, 19, 1], [72, 232, 17, 0], [180, 62, 24, 1], [238, 92, 22, 0], [296, 82, 20, 1], [338, 88, 14, 0], [206, 184, 22, 0], [238, 232, 18, 1], [20, 24, 22, 1]]) g += blossom(x, y, r, rnd() * 2, k ? deep : petal, { eye: GOLD, line: '#a4524f' })
  for (const [x, y] of [[262, 62], [318, 56], [254, 250], [246, 392], [12, 384], [150, 36]]) g += stroke([[x - 6, y - 14], [x, y]], even(2), '#6b4a34', { n: 2 }) + `<ellipse cx="${x}" cy="${y + 4}" rx="6" ry="8" fill="${deep}" stroke="#a4524f" stroke-width="1.5"/>`
  for (const [x, y, a] of [[290, 190, 0.4], [318, 300, 1.2], [262, 330, 2], [360, 150, 0.9], [226, 440, 0.2], [402, 226, 2.4]]) { const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)], q = curve([P(-11, 0), P(-3, -7), P(8, -5), P(6, 0), P(8, 5), P(-3, 7)], 4, true); g += fill(q, petal) + rim(q, 1.3, '#a4524f') }
  // (summer, top right: morning glories up a bamboo, a wind bell hung by them)
  for (const [x, w] of [[1002, 15], [958, 11]]) g += stroke([[x, -10], [x - 3, 150], [x + 2, 310], [x, 420]], even(w), INK, { n: 8 }) + stroke([[x, -10], [x - 3, 150], [x + 2, 310], [x, 420]], even(w - 4), '#9bab5c', { n: 8 }) + [60, 160, 262, 356].map((y) => `<path d="M${x - w / 2 - 2},${y} h${w + 4}" stroke="${INK}" stroke-width="2.2"/>`).join('')
  g += stroke([[980, 420], [1016, 356], [952, 300], [1010, 236], [946, 176], [1006, 116], [930, 70], [860, 62], [800, 84]], (t) => 4.6 - 2.4 * t, '#4c6235', { n: 14 }) + stroke([[948, 176], [900, 190], [874, 224], [846, 218]], pen(3.4), '#4c6235') + stroke([[846, 218], [836, 208], [846, 200], [854, 210]], pen(2.4), '#4c6235')
  const leaf = (x, y, r, a, c = MOSS) => { const P = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * r, y + (u * Math.sin(a) + v * Math.cos(a)) * r], q = curve([P(-0.1, 0), P(-0.34, -0.42), P(-0.1, -0.78), P(0.3, -0.5), P(1.05, 0), P(0.3, 0.5), P(-0.1, 0.78), P(-0.34, 0.42)], 5, true); return fill(q, c) + rim(q, 1.6, '#2f3d20') + [-0.5, 0, 0.5].map((v) => stroke([P(-0.05, 0), P(v ? 0.24 : 0.9, v * 1.05)], pen(1.6, 0.05, 0.7), '#2f3d20', { n: 2 })).join('') }
  for (const [x, y, r, a, c] of [[1010, 330, 30, 0.6, 0], [936, 316, 28, 2.6, 1], [1002, 208, 29, 0.2, 1], [922, 158, 27, 2.9, 0], [990, 92, 28, -0.5, 0], [900, 84, 25, 1.9, 1], [838, 88, 21, 2.4, 0], [968, 404, 27, 1.6, 0]]) g += leaf(x, y, r, a, c ? '#84965a' : MOSS)
  const glory = (x, y, r, c, d) => { const p = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; return [x + Math.cos(a) * r * (1 + 0.045 * Math.cos(a * 5)), y + Math.sin(a) * r * (0.94 + 0.045 * Math.cos(a * 5))] }); let s = fill(p, c); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; s += fill([[x + Math.cos(a - 0.5) * r * 0.16, y + Math.sin(a - 0.5) * r * 0.16], [x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.88], [x + Math.cos(a + 0.5) * r * 0.16, y + Math.sin(a + 0.5) * r * 0.16]], '#fbf4e6') } return s + circle(x, y, r * 0.24, '#fdf6df') + circle(x, y, r * 0.09, GOLD) + rim(p, 2, d) }
  g += glory(972, 262, 35, '#4a6fae', INDIGO) + glory(1012, 158, 30, '#b9587f', '#64213f') + glory(944, 112, 31, '#4a6fae', INDIGO) + glory(938, 362, 28, '#b9587f', '#64213f') + glory(866, 70, 24, '#5d82bd', INDIGO)
  g += `<path d="M812,-4 V70" stroke="${INK}" stroke-width="2"/>`
  { const q = curve([[782, 108], [784, 84], [798, 70], [812, 66], [826, 70], [840, 84], [842, 108]], 6); g += fill([...q], '#cfe4e6', 'opacity="0.9"') + within(q, `<path d="M780,98 h64" stroke="${RED}" stroke-width="7"/>` + circle(800, 84, 5, '#7fb0c0') + circle(823, 86, 5, '#7fb0c0')) + rim(q, 2.2, INDIGO) + `<path d="M812,92 V142" stroke="${INK}" stroke-width="1.5"/>` + fill([[800, 142], [825, 139], [828, 196], [803, 199]], '#fbf0d4') + rim([[800, 142], [825, 139], [828, 196], [803, 199]], 1.8) + down('涼風', 814, 164, 18, PRUSSIAN, { step: 1.1 }) }
  // (autumn, bottom right: the moon, pampas grass before it, maples come down)
  g += circle(884, 498, 66, graded([[0, '#f2c65f'], [1, '#f8e6b4', 0.75]])) + circle(884, 498, 66, 'none', `stroke="${OCHRE}" stroke-width="2"`)
  for (const [x, lx, h] of [[838, -52, 150], [866, -14, 186], [900, 30, 174], [930, 66, 150]]) {
    g += stroke([[x, 624], [x + lx * 0.25, 624 - h * 0.5], [x + lx * 0.7, 624 - h * 0.9]], pen(3.4, 0.05, 0.9), '#7d6a3a')
    for (let i = 0; i < 15; i++) { const k = i / 14, bx = x + lx * (0.5 + 0.45 * k), by = 624 - h * (0.74 + 0.3 * k * (1 - k * 0.2)), d = Math.sign(lx || 1); g += stroke([[bx, by], [bx + d * (10 + 16 * (1 - k)), by - 3 + 6 * k], [bx + d * (20 + 24 * (1 - k)), by + 16 + 6 * k]], pen(3.6, 0.2, 0.7), ['#c9a765', '#f1e0b4', '#ddc389'][i % 3], { n: 4 }) }
  }
  for (const [x, y, r, a, c] of [[972, 520, 44, 2.4, '#c8402c'], [1006, 584, 38, 1.1, '#dd7a32'], [936, 586, 36, -0.6, '#b32d26'], [776, 584, 34, 0.5, '#dd7a32'], [828, 566, 26, 2.2, '#c8402c'], [710, 598, 25, -0.9, '#c8402c'], [650, 566, 19, 0.6, '#d8a23a']]) g += maple(x, y, r, a, c)
  // (winter, bottom left: a camellia under the snow, the red berries)
  const tea = (x, y, r, a) => { const P = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * r, y + (u * Math.sin(a) + v * Math.cos(a)) * r], q = curve([P(-1, 0), P(-0.3, -0.42), P(0.5, -0.36), P(1.05, 0), P(0.5, 0.36), P(-0.3, 0.42)], 6, true); return fill(q, '#3d5a3a') + rim(q, 1.8, '#1d2c1c') + stroke([P(-0.95, 0), P(0.9, 0)], pen(2), '#8fae7c', { n: 2 }) }
  g += stroke([[-10, 520], [60, 540], [140, 536], [226, 566]], (t) => 11 - 6 * t, INK, { n: 10 }) + stroke([[30, 640], [54, 590], [96, 560]], (t) => 9 - 4 * t, INK)
  for (const [x, y, r, a] of [[24, 572, 36, 2.2], [70, 498, 35, -2], [136, 580, 38, 0.6], [168, 520, 34, -0.7], [104, 602, 33, 2.4], [214, 590, 30, 0.4], [16, 500, 28, -2.6]]) g += tea(x, y, r, a)
  g += blossom(84, 552, 40, 0.3, '#c83a33', { notch: false, line: '#6b1714', petals: 6 }) + blossom(190, 562, 31, 1, '#c83a33', { notch: false, line: '#6b1714', petals: 6 }) + blossom(20, 606, 27, 0.6, '#d9594a', { notch: false, line: '#6b1714', petals: 6 })
  for (const [x, y] of [[262, 566], [276, 578], [258, 584], [272, 594], [288, 590], [246, 574]]) g += circle(x, y, 6.6, RED, `stroke="#6b1714" stroke-width="1.6"`) + circle(x - 2, y - 2, 1.7, '#fff')
  g += stroke([[222, 566], [250, 566], [274, 580]], pen(3), INK)
  // (snow lain on them)
  const snow = (pts) => { const q = curve(pts, 6, true); return fill(q, '#fdfcf6') + rim(q, 1.8, '#7d93a0') }
  g += snow([[38, 520], [54, 506], [82, 504], [112, 512], [124, 526], [100, 524], [84, 530], [62, 524]]) + snow([[158, 540], [176, 526], [204, 530], [220, 544], [198, 542], [182, 548]]) + snow([[-8, 588], [10, 576], [34, 580], [42, 592], [18, 590]])
  for (let k = 0; k < 30; k++) g += circle(rnd() * 330, 400 + rnd() * 200, 1.7 + rnd() * 3.4, '#fdfcf6', 'stroke="#9fb3bd" stroke-width="0.9"')
  // (a word to each corner)
  g += slip('四季', 486, 26, 25)
  return g
}

// ---- the paper, and the print on it
/** the picture's pixels: the blocks a hair off the line (the colours were laid one by one), the wood's grain in the colour, the fibres of the paper, the folds it came in, its edges */
function onPaper(px, w, h, seed) {
  const rnd = seeded(seed), base = [241, 232, 211]
  // (the grain: long, along; the paper's fibres: short, any way; both as one map of how much light)
  const light = new Float32Array(w * h).fill(1), ink = new Float32Array(w * h)
  const rows = new Float32Array(h)
  for (let y = 0; y < h; y++) rows[y] = 0.5 + 0.5 * Math.sin(y * 0.9 + Math.sin(y * 0.13) * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wob = y + 5 * Math.sin(x / 190 + y / 70) + 2 * Math.sin(x / 61), k = ((wob % h) + h) % h, i = Math.floor(k), t = k - i
    ink[y * w + x] = (rows[i] * (1 - t) + rows[(i + 1) % h] * t) * 0.6 + rnd() * 0.4
  }
  const line = (x, y, a, l, wd, v) => { for (let s = 0; s < l; s++) { a += (rnd() - 0.5) * 0.12; x += Math.cos(a); y += Math.sin(a); for (let d = 0; d < wd; d++) { const X = Math.round(x - Math.sin(a) * d), Y = Math.round(y + Math.cos(a) * d); if (X >= 0 && Y >= 0 && X < w && Y < h) light[Y * w + X] += v } } }
  const s = w / 1024
  for (let k = 0; k < 900; k++) line(rnd() * w, rnd() * h, rnd() * TAU, (10 + rnd() * rnd() * 70) * s, k % 9 === 0 ? Math.ceil(1.8 * s) : Math.ceil(s * 0.6), k % 5 < 3 ? -0.02 - rnd() * 0.035 : 0.018 + rnd() * 0.022)
  // (clouds in the pulp)
  const lumps = Array.from({ length: 40 }, () => [rnd() * w, rnd() * h, (40 + rnd() * 110) * s, (rnd() - 0.55) * 0.05])
  const soft = new Float32Array(w * h)
  for (const [cx, cy, r, v] of lumps) for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(h, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(w, cx + r); x++) { const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (d < 1) soft[y * w + x] += v * (1 - d) * (1 - d) }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = px[i + 3] / 255, j = y * w + x
    // (folded in four, as it comes: a line across each way through the middle, light on one side, dark on the other, the print worn a little along it)
    const fx = (x + 0.5 - w / 2) / s + 0.8 * Math.sin(y / 37), fy = (y + 0.5 - h / 2) / s + 0.8 * Math.sin(x / 53)
    const crease = (d) => (d > 0 ? -0.075 : 0.055) * Math.exp(-Math.abs(d) / 2.4) - 0.03 * Math.exp(-Math.abs(d + 5) / 9)
    const worn = 0.5 * Math.max(Math.exp(-(fx * fx) / 1.3), Math.exp(-(fy * fy) / 1.3)) * (0.5 + 0.5 * Math.sin(x * 0.7 + y * 0.9))
    // (its edges: a shade darker where they lift, as handled)
    const ed = Math.min(x, w - 1 - x, y, h - 1 - y) / s, rimmed = -0.09 * Math.exp(-ed / 5)
    const L = light[j] + soft[j] + crease(fx) + crease(fy) + rimmed
    // (the colour's thinner with the grain, the paper through it)
    const cover = a * (1 - worn) * (0.86 + 0.14 * ink[j])
    for (let c = 0; c < 3; c++) px[i + c] = clamp((base[c] * (1 - cover) + px[i + c] * cover) * L, 0, 255)
    px[i + 3] = 255
  }
  return px
}
const PRINTS = [['fire', fire], ['wave', wave], ['festival', festival], ['seasons', seasons]]
const SS = 2, cells = []
if (SHOW && MAIN) mkdirSync(SHOW, { recursive: true })
for (const [i, [name, draw]] of MAIN ? PRINTS.entries() : []) {
  const { art, defs } = drawn(draw), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SS}" height="${H * SS}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${art}</svg>`
  const { data, info } = await sharp(Buffer.from(svg), { limitInputPixels: false, unlimited: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  // (straight alpha out of it: the renderer's is not multiplied)
  const px = onPaper(data, info.width, info.height, 9000 + i), raw = { width: info.width, height: info.height, channels: 4 }
  if (SHOW) await sharp(px, { raw }).resize(1100).png().toFile(join(SHOW, `mat-${i}-${name}.png`))
  cells.push({ input: await sharp(px, { raw }).resize(CELL[0], CELL[1], { kernel: 'lanczos3', fit: 'fill' }).removeAlpha().png().toBuffer(), left: (i % 2) * CELL[0], top: (i >> 1) * CELL[1] })
}
const out = join(ROOT, 'public', 'textures', 'placemats.webp')
if (MAIN) {
  const { size } = await sharp({ create: { width: CELL[0] * 2, height: CELL[1] * 2, channels: 3, background: PAPER } }).composite(cells).webp({ quality: 86, effort: 6, smartSubsample: true }).toFile(out)
  console.log('placemats.webp', CELL[0] * 2, 'x', CELL[1] * 2, Math.round(size / 1024), 'KB')
}
