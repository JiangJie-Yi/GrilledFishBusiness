// The shop's money, drawn (item 1978, the owner's 「錢幣質感要提升」「每當切換幣值時它是會變動的(美、台、日幣，面額大小及實際樣式)」): for each of the
// three currencies one picture 1024 square with its notes (fronts, backs), its coins, their edges, the paper round a bundle and the numbers
// on the trays, its bumps (a normal map) and what's metal and how smooth. The colours, the sizes and the values go by the real money of each;
// everything on them is the shop's own: its people and cats engraved (blender/cash_portraits.py's renders cut into lines), its fish, flame and
// lantern, 「居酒屋火鉢」 and 「遊戲券」 where a real one has its bank, numbers of its own. Play money for the game, at a glance.
//
//   node scripts/cash-art.mjs            → shots/cash-art/{JPY,NTD,USD}-{map,normal,mr}.webp and {…}.json (where each thing is on its picture;
//                                          made again whenever they're wanted, so not kept in git), and public/textures/cash-{…}.webp (its
//                                          notes and coins small, for the till's panel: ui/panels/TillPanel)
//   node scripts/cash-art.mjs --show <dir>   the same, and each note and coin large, to look at
//
// Then blender/cash.py puts them on the notes', coins' and trays' models. The letters are the machine's own fonts (Windows') and the brush
// font in blender/fonts; run where they're missing, the letters come out in others.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIR = join(ROOT, 'blender', 'cash'), PAGES = join(ROOT, 'shots', 'cash-art')
const args = process.argv.slice(2)
const SHOW = args.includes('--show') ? args[args.indexOf('--show') + 1] : null
mkdirSync(PAGES, { recursive: true })
if (SHOW) mkdirSync(SHOW, { recursive: true })
// (the brush font from the project's own folder: fontconfig told of it before the renderer's loaded, so in a run of its own: set in this
// one, the renderer's library wouldn't see it)
const CONF = join(tmpdir(), 'cash-art-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'cash-art-fonts').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...args], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
const { default: sharp } = await import('sharp')
const { CASH_ART, NOTES_MM, COINS_MM } = await import('./cash-art-data.mjs')

/** the notes are drawn at 12 px to the millimetre and set on the picture at 3 */
const MM = 12, ON = 3
const BRUSH = 'Yuji Boku', KAI = 'DFKai-SB', SONG = 'Noto Serif TC', ROMAN = 'Times New Roman', PALA = 'Palatino Linotype'

// ---- small helpers
const seeded = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const crc = (s) => { let c = -1; for (const ch of s) { c ^= ch.codePointAt(0); for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1 } return (c ^ -1) >>> 0 }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const f1 = (x) => Math.round(x * 10) / 10
const pathOf = (pts, shut = false) => `M${pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join('L')}${shut ? 'Z' : ''}`
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

// ---- the money's fine lines
/** lines across a note, one under another, each a wave a little off the last (the ground a note's printed on) */
function waves(W, H, { step = 9, amp = 5, len = 150, amp2 = 3, len2 = 47, drift = 0.22, x0 = 0, y0 = 0 }) {
  let d = ''
  for (let i = 0, y = y0 - amp * 2; y < H + amp * 2; i++, y += step) {
    const pts = []
    for (let x = x0; x <= W; x += 14) pts.push([x, y + amp * Math.sin((x / len) * Math.PI * 2 + i * drift) + amp2 * Math.sin((x / len2) * Math.PI * 2 - i * drift * 1.7)])
    d += pathOf(pts)
  }
  return d
}
/** a rosette: one looping line turned round `n` times (the engine-turned flowers behind a note's figures) */
function rosette(cx, cy, r, wob, petals, n, { sx = 1, sy = 1, from = 0 } = {}) {
  let d = ''
  for (let k = 0; k < n; k++) {
    const a0 = from + (k / n) * ((Math.PI * 2) / petals), pts = []
    for (let i = 0; i < 240; i++) {
      const a = (i / 240) * Math.PI * 2, q = r + wob * Math.cos(petals * (a + a0))
      pts.push([cx + Math.cos(a) * q * sx, cy + Math.sin(a) * q * sy])
    }
    d += pathOf(pts, true)
  }
  return d
}
/** a flower of rosettes, one inside another, the outer looser */
const flower = (cx, cy, r, petals, o = {}) => [
  rosette(cx, cy, r * 0.86, r * 0.14, petals, 5, o), rosette(cx, cy, r * 0.6, r * 0.16, petals + 4, 6, o), rosette(cx, cy, r * 0.32, r * 0.14, Math.max(5, petals - 4), 6, o),
].join('')
/** a plaited band from one side to another: `n` waves of one length, each a little on from the last, swelling and thinning along it */
function plait(x0, x1, y, h, n, turns, { swell = 0 } = {}) {
  let d = ''
  for (let k = 0; k < n; k++) {
    const pts = []
    for (let i = 0; i <= 160; i++) {
      const u = i / 160, e = swell ? 0.45 + 0.55 * Math.abs(Math.sin(u * Math.PI * swell)) : 1
      pts.push([x0 + (x1 - x0) * u, y + (h / 2) * e * Math.sin(u * Math.PI * 2 * turns + (k / n) * Math.PI * 2)])
    }
    d += pathOf(pts)
  }
  return d
}
/** the blue-sea waves (青海波), scale upon scale */
function seigaiha(x0, y0, x1, y1, r, rings = 3) {
  let d = ''
  for (let j = 0, y = y0; y < y1 + r; j++, y += r / 2) for (let x = x0 - (j % 2 ? r : 0); x < x1 + r; x += r * 2) {
    for (let k = 0; k < rings; k++) { const q = r * (1 - k / rings); d += `M${f1(x - q)},${f1(y)}A${f1(q)},${f1(q)} 0 0 1 ${f1(x + q)},${f1(y)}` }
  }
  return d
}

// ---- the shop's own pictures (each in a box of its own; `fill` the solid of it, `cut` what's cut into it)
/** a sea bream, facing left: 208 by 116 */
const BREAM = {
  w: 208, h: 116,
  body: 'M8,62C18,40 46,20 84,20C120,20 148,42 168,54L168,66C148,78 120,98 84,98C46,98 20,82 8,62Z',
  tail: 'M163,53C176,47 188,30 203,18C194,44 194,76 203,102C188,90 176,73 163,67Z',
  back: 'M54,27C60,10 74,2 92,4C116,6 134,24 148,42C130,30 110,21 84,20C73,20 63,23 54,27Z',
  under: 'M104,96C110,110 122,114 132,106C136,98 140,86 146,78C134,87 120,94 104,96Z',
  belly: 'M58,95C58,108 68,116 82,115C80,107 78,102 78,98Z',
  arm: 'M64,64C78,56 98,62 108,78C94,84 74,80 64,64Z',
  gill: 'M50,28C62,44 62,76 48,90M42,34C50,48 50,72 40,84',
  mouth: 'M8,62C16,62 22,65 26,70', brow: 'M20,42C28,34 38,30 46,30',
  eye: [33, 50, 6.2],
  rays: [62, 74, 86, 98, 110, 122, 134].map((x, i) => `M${x},${[23, 21, 20, 21, 24, 28, 33][i]}L${x + 8},${[11, 6, 5, 7, 12, 19, 28][i]}`).join('')
    + [0, 1, 2, 3, 4].map((i) => `M170,${56 + i * 2}L${197 - Math.abs(i - 2) * -2},${26 + i * 17}`).join('')
    + 'M110,97L116,108M120,94L127,107M130,88L135,100M66,99L70,111M74,99L78,112M72,66L98,78M70,70L90,80',
}
/** its scales, right of its gill: rows of half rounds */
const scales = () => { let d = ''; for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const x = 66 + i * 9, y = 26 + j * 9 + (i % 2) * 4.5; const e = Math.hypot((x - 92) / 74, (y - 59) / 36); if (e < 0.97) d += `M${x},${y - 4.4}C${x + 6},${y - 3} ${x + 6},${y + 3} ${x},${y + 4.4}` } return d }
/** the bream as an engraver would have it */
const breamInk = (x, y, w, ink, { paper = null, line = 1.5, flip = false } = {}) => {
  const k = w / BREAM.w, b = BREAM
  return `<g transform="translate(${x},${y}) scale(${k})${flip ? ` translate(${b.w},0) scale(-1,1)` : ''}" stroke="${ink}" stroke-width="${line / k}" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="${b.tail}${b.back}${b.under}${b.belly}" fill="${paper ?? 'none'}"/><path d="${b.body}" fill="${paper ?? 'none'}"/>
    <path d="${b.rays}" stroke-width="${(line * 0.7) / k}"/><path d="${scales()}" stroke-width="${(line * 0.72) / k}"/><path d="${b.gill}${b.mouth}${b.brow}"/>
    <path d="${b.arm}" fill="${paper ?? 'none'}"/><path d="M72,66L98,78M70,70L90,80" stroke-width="${(line * 0.7) / k}"/>
    <circle cx="${b.eye[0]}" cy="${b.eye[1]}" r="${b.eye[2]}"/><circle cx="${b.eye[0]}" cy="${b.eye[1]}" r="2.8" fill="${ink}"/></g>`
}
/** the bream solid (for a coin's or a seal's): its shape, and what's cut into it */
const breamSolid = (x, y, w, on, cut, { flip = false } = {}) => {
  const k = w / BREAM.w, b = BREAM
  return `<g transform="translate(${x},${y}) scale(${k})${flip ? ` translate(${b.w},0) scale(-1,1)` : ''}"><path d="${b.tail}${b.back}${b.under}${b.belly}${b.body}" fill="${on}"/>
    <g stroke="${cut}" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="${scales()}" stroke-width="1.7"/><path d="${b.gill}${b.mouth}"/><path d="${b.rays}" stroke-width="1.8"/></g>
    <path d="${b.arm}" fill="${on}" stroke="${cut}" stroke-width="2.4"/><circle cx="${b.eye[0]}" cy="${b.eye[1]}" r="6" fill="${cut}"/><circle cx="${b.eye[0]}" cy="${b.eye[1]}" r="2.6" fill="${on}"/></g>`
}
/** a flame in a box 100 square; the curl within it */
const FLAME = 'M50,2C56,20 78,30 82,56C86,80 70,98 50,98C30,98 14,82 18,58C20,46 28,40 30,28C38,34 42,42 42,50C52,40 54,20 50,2Z'
const FLAME_IN = 'M52,46C56,58 68,62 66,76C64,88 58,92 50,92C40,92 33,85 35,74C36,67 41,64 43,58C47,61 48,64 48,68C52,62 54,54 52,46Z'
const at = (x, y, k, s) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${k})">${s}</g>`
/** an ear of rice, bowed to the right (or the left): a stem and its grains, in a box about 60 by 100 */
const riceEar = (flip) => { let s = ''; for (let i = 0; i < 9; i++) { const u = i / 8, x = 10 + 34 * u * u, y = 78 - 66 * u; for (const o of [-1, 1]) s += `<ellipse cx="${f1(x + o * 6)}" cy="${f1(y)}" rx="3.6" ry="7" transform="rotate(${f1(o * 26 + 40 * u)} ${f1(x + o * 6)} ${f1(y)})"/>` } return `<g transform="${flip ? 'translate(60,0) scale(-1,1)' : ''}"><path d="M8,100C10,70 20,34 46,10" fill="none" stroke="currentColor" stroke-width="3"/>${s}</g>` }
/** a cherry blossom, its middle at 0,0, 100 across */
const sakura = () => { let s = ''; for (let i = 0; i < 5; i++) s += `<path transform="rotate(${i * 72})" d="M0,-6C-20,-14 -24,-38 -8,-48L0,-40L8,-48C24,-38 20,-14 0,-6Z"/>`; return s }
/** a red-paper lantern's shape: 60 by 84 */
const LANTERN = 'M18,6H42V14C56,18 60,30 60,42C60,54 56,66 42,70V78H18V70C4,66 0,54 0,42C0,30 4,18 18,14Z'

// ---- the engravings: a picture's tone cut into lines (Blender's renders; the lines run with how the surface turns, thicker the darker)
const raw = async (file, height) => { const r = await sharp(file).resize({ height, kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: r.data, w: r.info.width, h: r.info.height } }
function blurred(a, w, h, r, times = 2) {
  let s = a
  for (let k = 0; k < times; k++) {
    const t = new Float32Array(w * h), u = new Float32Array(w * h)
    for (let y = 0; y < h; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += s[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[y * w + x] = acc / (2 * r + 1); acc += s[y * w + Math.min(w - 1, x + r + 1)] - s[y * w + Math.max(0, x - r)] } }
    for (let x = 0; x < w; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { u[y * w + x] = acc / (2 * r + 1); acc += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x] } }
    s = u
  }
  return s
}
const engraved = new Map()
/** `name`'s engraving, `height` px high in `ink`: a PNG with its lines (and `under`, the paper's light behind it), as a data address */
async function engraving(name, height, ink, { pitch = 9.6, gamma = 1, lift = 0, under = null, flip = false } = {}) {
  const key = JSON.stringify([name, height, ink, pitch, gamma, lift, under, flip])
  if (engraved.has(key)) return engraved.get(key)
  const T = await raw(join(DIR, `${name}-tone.webp`), height), N = await raw(join(DIR, `${name}-normal.webp`), height)
  const { w, h } = T, n = w * h, lum = new Float32Array(n), al = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    lum[i] = (0.3 * T.d[i * 4] + 0.59 * T.d[i * 4 + 1] + 0.11 * T.d[i * 4 + 2]) / 255
    al[i] = T.d[i * 4 + 3] / 255
    nx[i] = (N.d[i * 4] / 255 - 0.5) * 2
    ny[i] = (N.d[i * 4 + 1] / 255 - 0.5) * 2
  }
  const sx = blurred(nx, w, h, 6), sy = blurred(ny, w, h, 6)
  const line = (phase, wide) => { const f = phase - Math.floor(phase), d = Math.abs(f - 0.5) * 2; return 1 - ss(wide - 0.13, wide + 0.13, d) }
  const [r, g, b] = hex(ink), u = under ? hex(under) : null, px = Buffer.alloc(n * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = (y * w + (flip ? w - 1 - x : x)) * 4
    if (al[i] < 0.02) continue
    const lit = 0.62 + 0.3 * sy[i] - 0.34 * sx[i]
    let t = lum[i] * (0.52 + 0.58 * Math.min(1.1, Math.max(0, lit)))
    t = Math.min(1, Math.max(0, (t - 0.05) / 0.86) ** gamma + lift)
    const dark = 1 - t
    const a = dark > 0.06 ? line((y + 30 * sy[i] + 5 * Math.sin(x * 0.012)) / pitch, dark * 1.16) : 0
    const c = dark > 0.42 ? line((y * 0.55 + x * 0.83 + 18 * sx[i]) / pitch, (dark - 0.42) * 1.5) : 0
    const j = Math.min(n - 1, i + 2), k = Math.min(n - 1, i + 2 * w)
    const e = 1.2 * (Math.abs(al[i] - al[j]) + Math.abs(al[i] - al[k])) + Math.abs(nx[i] - nx[j]) + Math.abs(ny[i] - ny[k]) + 0.9 * (Math.abs(lum[i] - lum[j]) + Math.abs(lum[i] - lum[k]))
    const k1 = Math.max(a, c, ss(0.2, 0.5, e)), cover = al[i]
    if (u) { px[o] = u[0] + (r - u[0]) * k1; px[o + 1] = u[1] + (g - u[1]) * k1; px[o + 2] = u[2] + (b - u[2]) * k1; px[o + 3] = Math.round(255 * cover) } else { px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = Math.round(255 * k1 * cover) }
  }
  const png = await sharp(px, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer()
  const out = { url: `data:image/png;base64,${png.toString('base64')}`, w, h }
  engraved.set(key, out)
  return out
}

const LIB = { MM, BRUSH, KAI, SONG, ROMAN, PALA, seeded, crc, ss, f1, pathOf, esc, waves, rosette, flower, plait, seigaiha, BREAM, breamInk, breamSolid, scales, FLAME, FLAME_IN, at, riceEar, sakura, LANTERN, engraving }

// ---- the bumps and the metal
const grey = async (svg, w, h) => { const r = await sharp(Buffer.from(svg)).resize(w, h, { kernel: 'lanczos3', fit: 'fill' }).flatten({ background: '#000000' }).removeAlpha().raw().toBuffer(); const a = new Float32Array(w * h); for (let i = 0; i < w * h; i++) a[i] = (0.3 * r[i * 3] + 0.59 * r[i * 3 + 1] + 0.11 * r[i * 3 + 2]) / 255; return a }
const rgb = async (svg, w, h) => (await sharp(Buffer.from(svg)).resize(w, h, { kernel: 'lanczos3', fit: 'fill' }).flatten({ background: '#808080' }).removeAlpha().raw().toBuffer())

const SIZE = 1024
/** a page's free places (the widest free rectangles, overlapping): `take(w, h)` the one it fits closest in, its corner */
function packer() {
  let free = [[0, 0, SIZE, SIZE]]
  const cut = (x, y, w, h) => {
    const next = []
    for (const [a, b, c, d] of free) {
      if (x >= a + c || x + w <= a || y >= b + d || y + h <= b) { next.push([a, b, c, d]); continue }
      if (x > a) next.push([a, b, x - a, d])
      if (x + w < a + c) next.push([x + w, b, a + c - x - w, d])
      if (y > b) next.push([a, b, c, y - b])
      if (y + h < b + d) next.push([a, y + h, c, b + d - y - h])
    }
    free = next.filter((p, i) => !next.some((q, j) => i !== j && p[0] >= q[0] && p[1] >= q[1] && p[0] + p[2] <= q[0] + q[2] && p[1] + p[3] <= q[1] + q[3] && (i > j || p.some((v, k) => v !== q[k]))))
  }
  return {
    take(w, h) {
      let best = null, by = Infinity
      for (const [a, b, c, d] of free) if (c >= w && d >= h) { const k = Math.min(c - w, d - h) * 1000 + b + a / 1000; if (k < by) { by = k; best = [a, b] } }
      if (!best) throw new Error(`no room on the page for ${w} by ${h}; left: ${free.map((r) => r.join(' ')).join(' | ')}`)
      cut(best[0], best[1], w, h)
      return best
    },
    /** the biggest place left, whole */
    rest() { const r = free.reduce((a, b) => (b[2] * b[3] > a[2] * a[3] ? b : a)); cut(...r); return r },
  }
}
/**
 * The till's panel's and the safe's own little pictures (a sheet K times these sizes; item 2013: twice as big, the safe's looked at large): a currency's notes down its left side, 216 by 104 to each, its coins down its
 * right, 64 square to each from x 220, each as big beside the others as it is. The coins struck: their bumps lit from the upper left, a gleam across
 * their metal, what's outside them and in their holes clear.
 */
async function sheet(cur, map, nrm, uv) {
  const K = 2, W = 288 * K, H = 416 * K, laid = [], page = { raw: { width: SIZE, height: SIZE, channels: 3 } }
  for (const [i, [v, l, w]] of NOTES_MM[cur].entries()) {
    const [x, y, pw, ph] = uv[`note${v}`], sw = Math.round(l * 1.35 * K), sh = Math.round(w * 1.35 * K)
    const input = await sharp(map, page).extract({ left: x, top: y, width: pw, height: ph }).resize(sw, sh, { fit: 'fill', kernel: 'lanczos3' }).sharpen({ sigma: 0.6 }).png().toBuffer()
    laid.push({ input, left: (216 * K - sw) >> 1, top: i * 104 * K + ((104 * K - sh) >> 1) })
  }
  const L = [-0.45, 0.62, 0.64], half = Math.hypot(L[0], L[1], L[2] + 1)
  for (const [i, [v, mm, hole]] of COINS_MM[cur].entries()) {
    const [x, y, w, h] = uv[`coin${v}`], px = Buffer.alloc(w * h * 4), clear = hole ? hole / mm / 2 : 0
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
      const s = ((y + j) * SIZE + x + k) * 3, t = (j * w + k) * 4, n = [0, 1, 2].map((c) => nrm[s + c] / 127.5 - 1)
      const lit = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / L[2], gloss = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * (L[2] + 1)) / half) ** 24
      const a = (k + 0.5) / w - 0.5, b = (j + 0.5) / h - 0.5, r = Math.hypot(a, b), gleam = 0.9 + 0.28 * Math.max(0, 1 - Math.abs((a + b) * 2.6 + 0.22) * 1.6)
      for (let c = 0; c < 3; c++) px[t + c] = Math.min(255, (map[s + c] * (0.45 + 0.55 * lit) + 70 * gloss) * gleam)
      px[t + 3] = 255 * Math.min(1, Math.max(0, (0.492 - r) * w)) * Math.min(1, Math.max(0, clear ? (r - clear) * w : 1))
    }
    const d = Math.round(mm * 2.25 * K)
    laid.push({ input: await sharp(px, { raw: { width: w, height: h, channels: 4 } }).resize(d, d, { kernel: 'lanczos3' }).png().toBuffer(), left: 220 * K + ((64 * K - d) >> 1), top: i * 64 * K + ((64 * K - d) >> 1) })
  }
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(laid).webp({ quality: 88, effort: 6, smartSubsample: true })
    .toFile(join(ROOT, 'public', 'textures', `cash-${cur}.webp`))
}

for (const cur of ['JPY', 'NTD', 'USD']) {
  const spec = CASH_ART[cur]
  const map = Buffer.alloc(SIZE * SIZE * 3, 128), height = new Float32Array(SIZE * SIZE), mr = Buffer.alloc(SIZE * SIZE * 3)
  for (let i = 0; i < SIZE * SIZE; i++) { mr[i * 3 + 1] = 225; mr[i * 3 + 2] = 0 }
  const uv = {}
  /** a picture (`w` by `h` px of three bytes) set on the page at x, y, with its bumps and its metal, its edges run on `pad` px round it */
  const put = (name, x, y, w, h, { col, bump, mask, pad = 2, note = null }) => {
    for (let j = -pad; j < h + pad; j++) for (let i = -pad; i < w + pad; i++) {
      const X = x + i, Y = y + j
      if (X < 0 || Y < 0 || X >= SIZE || Y >= SIZE) continue
      const s = Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i)), t = Y * SIZE + X
      for (let c = 0; c < 3; c++) map[t * 3 + c] = col[s * 3 + c]
      height[t] = bump ? bump[s] : 0
      const [m, r] = mask ? mask(s) : [0, 0.88]
      mr[t * 3 + 1] = Math.round(255 * Math.min(1, Math.max(0, r)))
      mr[t * 3 + 2] = Math.round(255 * Math.min(1, Math.max(0, m)))
    }
    uv[name] = [x, y, w, h, ...(note ?? [])]
  }
  await spec.paint({ ...LIB, cur, put, room: packer(), grey, rgb, sharp, ON, SHOW, blurred, saveBig: async (name, svg, width = 1400) => { if (SHOW) await sharp(Buffer.from(svg)).resize({ width }).png().toFile(join(SHOW, `${cur}-${name}.png`)) } })
  // (the bumps as a normal map, y up, as three has it)
  const nrm = Buffer.alloc(SIZE * SIZE * 3)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const g = (a, b) => height[Math.min(SIZE - 1, Math.max(0, b)) * SIZE + Math.min(SIZE - 1, Math.max(0, a))]
    const dx = (g(x + 1, y) - g(x - 1, y)) / 2, dy = (g(x, y + 1) - g(x, y - 1)) / 2
    const l = Math.hypot(dx, dy, 1), i = (y * SIZE + x) * 3
    nrm[i] = Math.round(127.5 + (127.5 * -dx) / l); nrm[i + 1] = Math.round(127.5 + (127.5 * dy) / l); nrm[i + 2] = Math.round(127.5 + 127.5 / l)
  }
  // (as WebP, as the models carry their pictures: the bumps want less care than the colours, and what's metal half the size)
  const save = (b, what, size, quality) => sharp(b, { raw: { width: SIZE, height: SIZE, channels: 3 } }).resize(size, size, { kernel: 'cubic' }).webp({ quality, effort: 6, smartSubsample: true }).toFile(join(PAGES, `${cur}-${what}.webp`))
  await save(map, 'map', SIZE, 91); await save(nrm, 'normal', SIZE, 84); await save(mr, 'mr', SIZE / 2, 88)
  writeFileSync(join(PAGES, `${cur}.json`), JSON.stringify(uv, null, 1) + '\n')
  await sheet(cur, map, nrm, uv)
  console.log(cur, Object.keys(uv).length, 'pieces on its page')
}
if (!existsSync(join(DIR, 'boss-tone.webp'))) console.warn('no portraits: run blender/cash_portraits.py first')
