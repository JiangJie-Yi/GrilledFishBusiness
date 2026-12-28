// What's printed on the things of those living upstairs (item 1960, the owner's 「看看書、看看漫畫或電視、幫忙打掃…新增一台PS5主機…整體很生活化」), drawn as vectors on the one
// sheet blender/dormlife.py lays them out from: the comics and the books (their spines on the shelf, their covers, a spread of each open), the crisps, the
// cup noodles, the towels and the washing, the fish to hug, the mugs, the console and its pads, the vacuum, and the plain colours of the rest. Every
// title, brand and mark on it is the shop's own (炭火番長, のれん探偵, 銭湯ファイター; パリ天; ヨフカシ麺; 烤站 YakiStation), nobody's trade mark.
//
//   node scripts/dorm-life-art.mjs   → shots/dorm-life-art/sheet.png (made again whenever it's wanted, so not kept in git)
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'shots', 'dorm-life-art')
mkdirSync(OUT, { recursive: true })
const CONF = join(tmpdir(), 'dorm-life-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'dorm-life-fc').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
const { default: sharp } = await import('sharp')

const W = 1024, H = 1024
let body = '', defs = '', clipN = 0
const f = (x) => Math.round(x * 10) / 10
const rnd = (() => { let a = 1960; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
/** a part of the sheet, drawn from its own corner and cut at its edges */
const cell = (x, y, w, h, draw) => { const id = `c${clipN++}`; defs += `<clipPath id="${id}"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath>`; body += `<g transform="translate(${x} ${y})"><g clip-path="url(#${id})">${draw(w, h)}</g></g>` }
const rect = (x, y, w, h, fill, o = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${o}/>`
const round = (x, y, w, h, r, fill, o = '') => rect(x, y, w, h, fill, `rx="${r}" ${o}`)
const circ = (x, y, r, fill, o = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${o}/>`
const path = (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`
const line = (d, stroke, w, o = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`
const GOTHIC = 'Yu Gothic', BRUSH = 'Yuji Boku', LATIN = 'Bahnschrift'
const text = (s, x, y, size, fill, { font = GOTHIC, weight = 700, stroke, sw = 0, gap = 0, anchor = 'middle', turn = 0 } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${gap}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"` : ''}${turn ? ` transform="rotate(${turn} ${f(x)} ${f(y)})"` : ''}>${s}</text>`
const down = (s, x, y, size, fill, o = {}) => [...s].map((c, i) => text(c === 'ー' ? '｜' : c, x, y + i * size * (o.step ?? 1.04), size, fill, o)).join('')

const INK = '#1d1a1c', PAPER = '#f6efdf', RED = '#d23a2a', YEL = '#f2b632', BLUE = '#2f63b8', INDIGO = '#22355f', GREEN = '#3c8c54', PINK = '#e58aa2', TEAL = '#2f8f92', ORANGE = '#e8782c', WHITE = '#f7f5ef'

// ---------------------------------------------------------------- the comic and the book, open (the pages, then their covers, as seen from outside)
/** a comic's page: a few frames, speed lines, a face, a shout */
function comicPage(w, h, k) {
  const m = 7
  let s = rect(0, 0, w, h, '#f4f0e6')
  const frame = (x, y, fw, fh, inside) => { const id = `f${clipN++}`; defs += `<clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${f(fw)}" height="${f(fh)}"/></clipPath>`; s += `<g clip-path="url(#${id})">${rect(x, y, fw, fh, '#ffffff')}${inside}</g>${rect(x, y, fw, fh, 'none', `stroke="${INK}" stroke-width="2.4"`)}` }
  const speed = (cx, cy, r0, n, x, y, fw, fh) => { let d = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd() * 0.12, r = r0 * (0.9 + rnd() * 0.5), q = 0.018 + rnd() * 0.03; d += `M${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}L${f(cx + Math.cos(a - q) * 200)},${f(cy + Math.sin(a - q) * 200)}L${f(cx + Math.cos(a + q) * 200)},${f(cy + Math.sin(a + q) * 200)}Z` } return path(d, INK) }
  const face = (cx, cy, r, mad) => circ(cx, cy, r, '#fff', `stroke="${INK}" stroke-width="2.4"`) + path(`M${cx - r},${cy - r * 0.2}Q${cx - r * 1.1},${cy - r * 1.3} ${cx - r * 0.3},${cy - r * 1.15}L${cx - r * 0.1},${cy - r * 1.5}L${cx + r * 0.25},${cy - r * 1.12}L${cx + r * 0.6},${cy - r * 1.4}Q${cx + r * 1.2},${cy - r * 0.9} ${cx + r},${cy - r * 0.15}L${cx + r * 0.5},${cy - r * 0.55}L${cx},${cy - r * 0.35}L${cx - r * 0.5},${cy - r * 0.6}Z`, INK)
    + circ(cx - r * 0.35, cy + r * 0.12, r * 0.13, INK) + circ(cx + r * 0.35, cy + r * 0.12, r * 0.13, INK) + (mad ? line(`M${cx - r * 0.62},${cy - r * 0.2}L${cx - r * 0.15},${cy - r * 0.02}M${cx + r * 0.62},${cy - r * 0.2}L${cx + r * 0.15},${cy - r * 0.02}`, INK, 2.6) : '') + path(`M${cx - r * 0.3},${cy + r * 0.45}Q${cx},${cy + r * (mad ? 1 : 0.8)} ${cx + r * 0.3},${cy + r * 0.45}Z`, INK)
  const shout = (cx, cy, r, word) => { let d = ''; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, q = r * (i % 2 ? 0.72 : 1.08); d += `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * q)},${f(cy + Math.sin(a) * q * 0.8)}` } return path(d + 'Z', '#fff', `stroke="${INK}" stroke-width="2"`) + text(word, cx, cy + r * 0.26, r * 0.7, INK, { weight: 900 }) }
  if (k === 0) {
    frame(m, m, w - 2 * m, h * 0.42, speed(w * 0.42, h * 0.24, 26, 46) + face(w * 0.4, h * 0.27, 21, true) + shout(w * 0.77, h * 0.13, 19, 'ドン'))
    frame(m, h * 0.42 + m * 2, w * 0.44, h * 0.55 - m * 2, rect(0, 0, w, h, '#d9d4c8') + face(w * 0.25, h * 0.72, 16, false))
    frame(w * 0.44 + m * 2, h * 0.42 + m * 2, w * 0.56 - m * 3, h * 0.26, `${shout(w * 0.76, h * 0.56, 20, 'ジュワ')}`)
    frame(w * 0.44 + m * 2, h * 0.7 + m, w * 0.56 - m * 3, h * 0.3 - m * 2, rect(0, 0, w, h, INK) + circ(w * 0.74, h * 0.83, 15, '#fff') + path(`M${w * 0.7},${h * 0.85}q6,-18 10,-4q3,-7 5,3q0,8 -8,8q-7,0 -7,-7z`, INK))
  } else {
    frame(m, m, w * 0.5, h * 0.3, face(w * 0.28, h * 0.18, 15, false))
    frame(w * 0.5 + m * 2, m, w * 0.5 - m * 3, h * 0.3, rect(0, 0, w, h, '#cfc9bb') + shout(w * 0.76, h * 0.16, 17, '！？'))
    frame(m, h * 0.3 + m * 2, w - 2 * m, h * 0.7 - m * 3, speed(w * 0.55, h * 0.66, 34, 54) + face(w * 0.55, h * 0.68, 28, true) + shout(w * 0.23, h * 0.46, 20, '熱ッ'))
  }
  return s
}
const columns = (w, h, seed) => { let s = rect(0, 0, w, h, PAPER) + `<g opacity="0.8">`; for (let x = w - 14; x > 12; x -= 8.6) { let y = 16; const end = h - 16 - (rnd() < 0.22 ? 40 + rnd() * 50 : 0); while (y < end) { const l = Math.min(end - y, 6 + rnd() * 22); s += rect(x - 2.2, y, 4.2, l, '#6d645c'); y += l + 3.4 } } return s + '</g>' + text(String(seed), w / 2, h - 5, 7, '#8a8074', { weight: 400 }) }
cell(0, 0, 256, 176, (w, h) => `${comicPage(128, h, 0)}<g transform="translate(128 0)">${comicPage(128, h, 1)}</g>${rect(122, 0, 12, h, INK, 'opacity="0.12"')}`)
cell(256, 0, 256, 176, (w, h) => `${columns(128, h, 88)}<g transform="translate(128 0)">${columns(128, h, 89)}</g>${rect(250, 0, 12, h, INK, 'opacity="0.1"')}`)
/** 炭火番長: a flame-haired lad with folded arms over the coals (its back, its spine, its front) */
cell(512, 0, 256, 176, (w, h) => {
  const front = `<g transform="translate(134 0)">${rect(0, 0, 122, h, '#f0552b')}${path(`M61,176L0,60L0,20L61,120L122,20L122,60Z`, '#f8a22f')}${path(`M20,176Q14,96 40,80Q34,104 48,108Q44,64 66,44Q64,84 82,92Q90,80 86,66Q108,96 102,176Z`, '#ffd34c')}
    ${path('M26,176Q28,128 61,124Q94,128 96,176Z', INDIGO)}${circ(61, 104, 24, '#f4c9a0', `stroke="${INK}" stroke-width="3"`)}${path('M35,102Q26,58 48,72Q50,48 64,64Q78,46 80,70Q98,62 87,102Q82,84 61,86Q40,84 35,102Z', INK)}
    ${line('M46,103L56,106M76,103L66,106', INK, 4)}${circ(52, 111, 3, INK)}${circ(70, 111, 3, INK)}${path('M53,119Q61,127 69,119Z', INK)}${text('炭火番長', 61, 29, 27, '#fff', { weight: 900, stroke: INK, sw: 6 })}${circ(103, 160, 12, '#fff', `stroke="${INK}" stroke-width="2.4"`)}${text('7', 103, 166, 17, RED, { weight: 900 })}</g>`
  return `${rect(0, 0, 122, h, '#2a2330')}${text('炭と魂と、', 61, 60, 15, '#fff')}${text('焼き加減。', 61, 82, 15, '#fff')}${round(18, 128, 40, 28, 2, '#fff')}${[0, 4, 7, 12, 15, 20, 24, 29, 32].map((x, i) => rect(22 + x, 132, i % 3 ? 2 : 3, 20, INK)).join('')}${rect(122, 0, 12, h, RED)}${front}`
})
/** a paperback in a bookshop's plain wrap, a little noren printed on it */
cell(768, 0, 256, 176, (w, h) => {
  let s = rect(0, 0, w, h, '#c9a678')
  for (let y = 0; y < h; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < w; x += 22) s += path(`M${x},${y + 4}h12v9h-3v-5h-1.5v5h-3v-5h-1.5v5h-3z`, '#b08c5c')
  return s + rect(122, 0, 12, h, '#b08c5c') + round(166, 40, 58, 74, 3, PAPER) + text('夜の', 195, 68, 17, INK, { font: BRUSH, weight: 400 }) + text('のれん', 195, 92, 17, INK, { font: BRUSH, weight: 400 }) + rect(178, 100, 34, 2, RED)
})

// ---------------------------------------------------------------- the shelf's rows: their spines (512 by 128 for 0.76 m by 0.19)
cell(0, 176, 512, 128, (w, h) => {
  let s = rect(0, 0, w, h, '#201a18'), x = 0
  const series = [['炭火番長', 12, ORANGE, '#fff', INK], ['のれん探偵', 9, INDIGO, YEL, '#fff'], ['銭湯ファイター', 11, '#4fb3c8', '#fff', RED]]
  for (const [name, n, bg, fg, mark] of series) for (let i = 0; i < n; i++) {
    const bw = 16, top = 6
    s += rect(x, top, bw - 0.8, h - top, bg) + rect(x, h - 26, bw - 0.8, 12, mark) + text(String(i + 1), x + bw / 2, h - 16.5, 10.5, bg === ORANGE ? '#fff' : bg, { font: LATIN }) + down(name, x + bw / 2 - 0.4, top + 19, name.length > 5 ? 11 : 13.5, fg, { weight: 900 }) + rect(x, top, 1.5, h, '#fff', 'opacity="0.22"')
    x += bw
  }
  return s
})
/** the row of books: each one's left and right edge and its top (px), for the model to stand them each as tall as it's drawn */
const ROW = []
cell(0, 304, 512, 128, (w, h) => {
  let s = rect(0, 0, w, h, '#201a18'), x = 0
  const names = ['夜のれん', '炭の本', '魚をさばく', '台湾の朝', '居酒屋一年生', '味噌と塩', '眠れぬ夜に', '猫と縁側', '旅の一皿', '包丁入門', '星を数える', '出汁の話', '雨の日の店', '字を書く', '山の温泉', '漬物百科', '小さな台所', '港の市場', '灯りの下で', '花の図鑑']
  const cols = [['#8c2f39', '#f6e7c8'], ['#2f4858', '#f6e7c8'], ['#e3d3ae', '#3b2f2a'], ['#5b7f5a', '#fff'], ['#d9a441', '#3b2f2a'], ['#3f3d56', '#e9d8a6'], ['#c26a4a', '#fff'], ['#efe9da', '#7a2f2f'], ['#4b7f94', '#fff'], ['#7d5a86', '#fff']]
  for (let i = 0; x < w; i++) {
    const bw = 19 + Math.floor(rnd() * 15), top = 4 + Math.floor(rnd() * 26), [bg, fg] = cols[(i * 7 + 3) % 10], n = names[i % names.length], size = Math.min(bw - 6, 15, (h - top - 34) / n.length)
    s += rect(x, top, bw - 1, h - top, bg) + down(n, x + bw / 2, top + 10 + size, size, fg, { font: i % 3 === 1 ? BRUSH : GOTHIC, weight: i % 3 === 1 ? 400 : 700 }) + rect(x, h - 14, bw - 1, 2, fg, 'opacity="0.8"') + rect(x, top + 4, bw - 1, 2, fg, 'opacity="0.6"') + rect(x, top, 1.5, h, '#fff', 'opacity="0.2"')
    ROW.push([x, Math.min(w, x + bw - 1), top])
    x += bw
  }
  return s
})
writeFileSync(join(OUT, 'row.json'), JSON.stringify(ROW))

// ---------------------------------------------------------------- something to nibble
/** パリ天: seaweed crisps in a yellow-green bag */
cell(512, 176, 160, 256, (w, h) => {
  let rays = ''
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; rays += `M80,128L${f(80 + Math.cos(a) * 220)},${f(128 + Math.sin(a) * 220)}L${f(80 + Math.cos(a + 0.16) * 220)},${f(128 + Math.sin(a + 0.16) * 220)}Z` }
  const chip = (x, y, r, t) => `<g transform="translate(${x} ${y}) rotate(${t})"><ellipse rx="${r}" ry="${f(r * 0.72)}" fill="#f3cf6b" stroke="${INK}" stroke-width="3"/><path d="M${-r * 0.5},${-r * 0.1}q${r * 0.3},${-r * 0.35} ${r * 0.5},0t${r * 0.45},0" fill="none" stroke="#c98f2c" stroke-width="3"/><circle cx="${f(r * 0.2)}" cy="${f(r * 0.3)}" r="3" fill="#33684a"/><circle cx="${f(-r * 0.4)}" cy="${f(r * 0.25)}" r="2.4" fill="#33684a"/></g>`
  return rect(0, 0, w, h, '#5aa351') + path(rays, '#79bd5f') + rect(0, 0, w, 18, '#d9dcd2') + rect(0, h - 18, w, 18, '#d9dcd2') + Array.from({ length: 20 }, (_, i) => rect(i * 8, 2, 3, 14, '#b3b8ac') + rect(i * 8, h - 16, 3, 14, '#b3b8ac')).join('')
    + path('M14,54Q80,28 146,54L142,112Q80,92 18,112Z', RED, `stroke="${INK}" stroke-width="4"`) + text('パリ天', 80, 96, 41, '#fff', { weight: 900, stroke: INK, sw: 7 }) + chip(54, 156, 31, -18) + chip(110, 170, 30, 22) + chip(80, 196, 29, 4) + round(34, 214, 92, 22, 11, INK) + text('のり塩わさび', 80, 230, 14, '#fff')
})
/** ヨフカシ麺: the night owl's cup noodles (round the cup, 192 by 96) */
cell(672, 176, 192, 96, (w, h) => rect(0, 0, w, h, '#f4ecd9') + rect(0, 0, w, 13, RED) + rect(0, h - 12, w, 12, RED) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => line(`M${i * 16 + 3},${h - 3}v-6h10v6M${i * 16 + 6},${h - 3}v-3h4`, YEL, 1.6)).join('')
  + circ(48, 47, 27, INDIGO) + circ(39, 42, 8.5, '#fff') + circ(57, 42, 8.5, '#fff') + circ(40.5, 43, 4.4, INK) + circ(55.5, 43, 4.4, INK) + path('M44,50h8l-4,8z', YEL) + path('M24,30l8,-9l7,8zM72,30l-8,-9l-7,8z', INDIGO) + text('ヨフカシ麺', 134, 44, 21, RED, { weight: 900, stroke: '#fff', sw: 4 }) + text('夜中のみそ', 134, 66, 13, INK) + rect(96, 72, 76, 2, YEL))
/** the notebook, a day's lines in it (a left and a right page) */
cell(672, 272, 192, 96, (w, h) => { let s = rect(0, 0, w, h, '#fbf7ea'); for (let k = 0; k < 2; k++) for (let y = 14; y < h - 6; y += 9) { s += rect(k * 96 + 6, y, 84, 0.9, '#a9c4d8'); if (k === 0 || y < 52) { let d = '', x = k * 96 + 9; const end = k * 96 + 40 + rnd() * 46; d = `M${x},${y - 2}`; while (x < end) { x += 2 + rnd() * 2; d += `L${f(x)},${f(y - 1 - rnd() * 5)}` } s += line(d, '#3a4a6b', 1.1) } } return s + rect(93, 0, 6, h, INK, 'opacity="0.12"') + path('M160,62c-6,-8 -18,0 -9,9l9,8l9,-8c9,-9 -3,-17 -9,-9z', PINK) })
/** their phone's glass as it charges: dark, a battery filling on it */
cell(864, 176, 80, 160, (w, h) => round(0, 0, w, h, 9, '#15171c') + round(3, 3, 74, 154, 7, '#1d2836') + round(33, 7, 14, 4, 2, '#0c0e12') + round(20, 60, 37, 22, 5, 'none', 'stroke="#e6ecf2" stroke-width="3"') + rect(58, 67, 4, 8, '#e6ecf2')
  + round(24, 64, 22, 14, 2, '#58d48a') + path('M41,62l-9,11h6l-2,9l10,-12h-6l3,-8z', '#f6dc5a') + round(28, 146, 24, 3, 1.5, '#7f8b99'))
/** what's in the snack basket: bars and rice crackers */
cell(944, 176, 80, 160, () => rect(0, 0, 80, 53, '#6b3424') + rect(0, 6, 80, 5, YEL) + text('カリ棒', 27, 37, 15, YEL, { weight: 900 }) + rect(52, 20, 6, 28, '#e7c391') + rect(61, 20, 6, 28, '#e7c391') + rect(52, 20, 6, 16, '#4a2113') + rect(61, 20, 6, 16, '#4a2113')
  + rect(0, 53, 80, 53, '#e9e0cc') + circ(24, 80, 18, '#c98a3c') + rect(17, 68, 14, 24, '#27382c') + down('煎餅', 60, 76, 18, RED, { font: BRUSH, weight: 400 }) + rect(0, 106, 80, 54, PINK) + circ(20, 133, 10, '#fff') + circ(20, 133, 5, RED) + text('いちご', 54, 131, 13, '#fff', { weight: 900 }) + text('グミ', 54, 147, 14, '#fff', { weight: 900 }))
/** the mugs' bands (each 160 by 48): fish bones, a cat's paws, a night sky */
cell(864, 336, 160, 48, (w, h) => rect(0, 0, w, h, WHITE) + [0, 1, 2, 3].map((i) => `<g transform="translate(${i * 40 + 20} 25)">${line('M-12,0H10M-7,-5V5M-2,-6V6M3,-5V5', BLUE, 2.4)}${path('M9,0l7,-6v12z', BLUE)}${circ(-13, 0, 4.4, BLUE)}</g>`).join(''))
cell(864, 384, 160, 48, (w, h) => rect(0, 0, w, h, '#f6d9dc') + [0, 1, 2, 3].map((i) => `<g transform="translate(${i * 40 + 20} ${26 + (i % 2 ? 3 : -2)})">${path('M-7,5q0,-8 7,-8t7,8q0,5 -7,4t-7,-4z', RED)}${circ(-8, -5, 2.8, RED)}${circ(-2.8, -9, 2.8, RED)}${circ(2.8, -9, 2.8, RED)}${circ(8, -5, 2.8, RED)}</g>`).join(''))
cell(672, 368, 192, 64, (w, h) => rect(0, 0, w, h, INDIGO) + circ(40, 26, 13, YEL) + circ(46, 22, 11, INDIGO) + Array.from({ length: 16 }, () => circ(rnd() * w, 6 + rnd() * 50, 1.2 + rnd() * 1.5, '#fff')).join(''))

// ---------------------------------------------------------------- towels and washing (each 128 by 208)
const cloth = (w, h, seed) => { let s = ''; for (let i = 0; i < 5; i++) s += rect((i + 0.3 + seed * 0.2) * w / 5, 0, 5, h, '#000', 'opacity="0.05"'); return s }
cell(0, 432, 128, 208, (w, h) => rect(0, 0, w, h, WHITE) + [0, 1, 2, 3, 4].map((i) => rect(0, 14 + i * 14, w, 7, BLUE)).join('') + [0, 1, 2, 3, 4].map((i) => rect(0, h - 78 + i * 14, w, 7, BLUE)).join('') + cloth(w, h, 0))
cell(128, 432, 128, 208, (w, h) => { let s = rect(0, 0, w, h, '#f7e3e2'); for (let i = 0; i < 8; i++) s += rect(i * 16, 0, 8, h, PINK, 'opacity="0.55"'); for (let j = 0; j < 13; j++) s += rect(0, j * 16, w, 8, PINK, 'opacity="0.55"'); return s + cloth(w, h, 1) })
/** the shop's own tenugui: indigo, white fish and flames */
cell(256, 432, 128, 208, (w, h) => { let s = rect(0, 0, w, h, INDIGO); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const x = 22 + i * 42 + (j % 2 ? 21 : 0), y = 24 + j * 41; s += (i + j) % 2 ? path(`M${x - 14},${y}q12,-11 23,0l7,-6v12l-7,-6q-11,11 -23,0z`, PAPER) + circ(x - 8, y - 1, 1.7, INDIGO) : path(`M${x},${y - 12}q10,9 8,17q-3,7 -8,7t-8,-7q0,-6 4,-8q0,4 3,4q2,-5 1,-13z`, '#e9a24a') } return s + rect(0, 0, w, 6, PAPER) + rect(0, h - 6, w, 6, PAPER) + cloth(w, h, 2) })
cell(384, 432, 128, 208, (w, h) => rect(0, 0, w, h, '#f3e4c3') + rect(0, 24, w, 10, ORANGE) + rect(0, 40, w, 4, ORANGE) + rect(0, h - 34, w, 10, ORANGE) + rect(0, h - 44, w, 4, ORANGE) + cloth(w, h, 3))
/** the fish to hug, one side of it: head at the top, a sleepy smile */
cell(512, 432, 208, 208, (w, h) => {
  let s = rect(0, 0, w, h, '#dfe9ea')
  s += path(`M0,0H${w}V${h}H0Z`, '#dfe9ea') + path(`M104,0H${w}V${h}H104Q118,150 112,104T104,0Z`, '#3d7f9d')
  for (let j = 0; j < 9; j++) s += line(`M118,${64 + j * 17}q14,-9 26,0t26,0t26,0`, '#1f4e68', 6)
  s += path('M0,0H208V44Q104,66 0,44Z', '#f0c14b', 'opacity="0"') + line('M30,30q9,10 18,0', INK, 5) + circ(70, 40, 9, PINK) + line('M4,58q16,12 26,0', INK, 4.5) + line('M96,14Q82,44 98,66', '#1f4e68', 5)
  return s
})
/** the washing: a white tee, an apron, a stripe, socks (each a quarter) */
cell(720, 432, 176, 208, () => rect(0, 0, 88, 104, '#f1efe8') + circ(44, 50, 20, RED) + text('火', 44, 61, 28, '#fff', { font: BRUSH, weight: 400 }) + rect(88, 0, 88, 104, '#3a3f4c') + rect(88, 14, 88, 5, '#c8b48a') + rect(120, 44, 26, 26, 'none', 'stroke="#c8b48a" stroke-width="3"')
  + rect(0, 104, 88, 104, '#e9eef2') + [0, 1, 2, 3, 4, 5].map((i) => rect(0, 108 + i * 17, 88, 8, TEAL)).join('') + rect(88, 104, 88, 104, '#e7b04b') + [0, 1, 2, 3].map((i) => circ(104 + (i % 2) * 42, 130 + (i > 1 ? 44 : 0), 9, '#fff')).join(''))
/** wicker, wood along and across, woven rope (each 128 wide) */
cell(896, 432, 128, 104, (w, h) => { let s = rect(0, 0, w, h, '#b98a50'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) s += (i + j) % 2 ? round(i * 16 + 1, j * 13 + 1.5, 14, 10, 3, '#d9b071') + rect(i * 16 + 3, j * 13 + 3, 10, 2, '#edcc94') : round(i * 16 + 3, j * 13 + 0.5, 10, 12, 3, '#a37440'); return s })
cell(896, 536, 128, 104, (w, h) => { let s = rect(0, 0, w, h, '#b9804a'); for (let j = 0; j < 13; j++) s += line(`M-4,${j * 8 + 4}q30,${f((rnd() - 0.5) * 7)} 66,0t70,${f((rnd() - 0.5) * 5)}`, j % 3 ? '#a56d3a' : '#cc9660', 1.6); return s + `<ellipse cx="86" cy="52" rx="12" ry="5" fill="none" stroke="#9a6232" stroke-width="2"/><ellipse cx="86" cy="52" rx="5" ry="2" fill="#9a6232"/>` })

// ---------------------------------------------------------------- 烤站 YakiStation 5: the console's side, a pad's face
cell(0, 640, 192, 192, (w, h) => { let s = rect(0, 0, w, h, '#f4f4f1'); s += `<g transform="translate(96 78)">${path('M-34,8Q-6,-24 28,-2L42,-14L40,10L43,26L28,14Q-6,36 -34,8Z', '#d8d9d6')}${line('M-22,8H26M-10,0V16M0,-3V19M10,-1V17', '#f4f4f1', 3)}${circ(-24, 4, 3, '#f4f4f1')}</g>`; return s + text('YakiStation', 96, 138, 21, '#b9bbb8', { font: LATIN, weight: 600 }) + text('5', 96, 166, 26, '#b9bbb8', { font: LATIN, weight: 600 }) })
/** a pad's face: its cross, its four buttons (a flame, a fish, a leaf, a drop), its two sticks, the light in the middle */
cell(192, 640, 256, 192, (w, h) => {
  const btn = (x, y, col, mark) => circ(x, y, 14, '#fff', 'stroke="#c4c7c9" stroke-width="2.5"') + `<g transform="translate(${x} ${y})">${mark(col)}</g>`
  return rect(0, 0, w, h, '#f4f4f1') + path('M64,0H192V92Q190,110 176,112H80Q66,110 64,92Z', '#2a2c31') + round(80, 12, 96, 58, 8, '#eceeed') + rect(80, 76, 96, 5, '#58b6ff') + text('烤站', 128, 50, 25, '#c3c6c6', { font: BRUSH, weight: 400 })
    + path('M22,50h14v-14h16v14h14v16h-14v14h-16v-14h-14z', '#2a2c31') + btn(212, 34, '#e0542c', (c) => path('M0,-9q8,7 6,13q-2,5 -6,5t-6,-5q0,-4 3,-6q0,3 2,3q2,-4 1,-10z', c)) + btn(188, 58, '#2f79c4', (c) => path('M-9,0q7,-7 13,0l5,-4v8l-5,-4q-6,7 -13,0z', c)) + btn(236, 58, '#3c9a55', (c) => path('M-7,6q-1,-13 14,-13q0,14 -14,13z', c)) + btn(212, 82, '#d98fb0', (c) => path('M0,-9q7,9 6,12q-1,5 -6,5t-6,-5q-1,-3 6,-12z', c))
    + circ(92, 112, 21, '#1d1f23') + circ(92, 112, 14, '#3a3d43') + circ(164, 112, 21, '#1d1f23') + circ(164, 112, 14, '#3a3d43') + circ(128, 104, 8, '#1d1f23')
})
/** the vacuum: its clear cup with the dust in it, its lights */
cell(448, 640, 128, 96, (w, h) => rect(0, 0, w, h, '#c9d6de') + rect(0, 0, w, 14, '#4a5058') + rect(0, 60, w, 36, '#8d8478') + path('M0,62q16,-14 32,0t32,0t32,0t32,0v10H0z', '#a79c8d') + [10, 42, 74, 106].map((x) => rect(x, 18, 5, 34, '#fff', 'opacity="0.7"')).join(''))
cell(448, 736, 128, 96, (w, h) => rect(0, 0, w, h, '#e9ebe8') + round(18, 18, 40, 22, 11, '#4a5058') + circ(82, 29, 8, '#58d48a') + circ(104, 29, 8, '#f2b632') + text('ソヨ風', 64, 74, 24, '#8f9693', { weight: 900 }))
/** the noodles in the cup, a fishcake on them; rice, seaweed, the salmon in the middle */
cell(576, 640, 96, 96, (w) => circ(48, 48, 48, '#d99a3e') + rect(0, 0, w, 96, '#d99a3e') + Array.from({ length: 13 }, (_, i) => line(`M${4 + i * 7},${18 + (i % 3) * 5}q9,16 0,30t4,28`, i % 2 ? '#f6dc8f' : '#eec765', 5)).join('') + circ(64, 36, 13, '#fff') + line('M64,36m-6,0a6,6 0 1 1 6,6a3,3 0 1 1 0,-5', PINK, 3) + circ(30, 62, 5, GREEN) + circ(40, 70, 5, GREEN) + circ(27, 73, 5, GREEN))
cell(576, 736, 96, 96, (w, h) => { let s = rect(0, 0, w, h, '#fbfaf4'); for (let i = 0; i < 90; i++) s += `<ellipse cx="${f(rnd() * w)}" cy="${f(rnd() * h)}" rx="3.6" ry="1.9" transform="rotate(${f(rnd() * 180)} ${48} ${48})" fill="${rnd() < 0.5 ? '#ffffff' : '#e9e6da'}"/>`; return s })
cell(672, 640, 64, 96, (w, h) => rect(0, 0, w, h, '#23372c') + Array.from({ length: 26 }, () => rect(rnd() * w, rnd() * h, 7, 1.4, '#34523f')).join(''))
cell(672, 736, 64, 96, (w, h) => rect(0, 0, w, h, '#ee8a5c') + [12, 34, 56, 78].map((y) => line(`M0,${y}q16,-9 32,0t32,0`, '#f7b795', 4)).join(''))
/** a magazine left out (its cover), a page of the shop's own menu pinned up */
cell(736, 640, 144, 192, (w, h) => rect(0, 0, w, h, '#f6d64a') + rect(0, 0, w, 46, RED) + text('夜食', 48, 36, 37, '#fff', { weight: 900 }) + text('手帖', 108, 34, 22, '#fff', { weight: 900 }) + circ(76, 116, 50, '#fff', `stroke="${INK}" stroke-width="4"`) + circ(76, 116, 38, '#c4632e') + Array.from({ length: 9 }, (_, i) => line(`M${48 + i * 7},${100 + (i % 3) * 5}q8,13 0,26`, '#f6dc8f', 5)).join('') + circ(92, 102, 12, '#fff') + circ(92, 102, 6, YEL) + text('ひとり鍋・締めの麺', 72, 184, 13, INK))
cell(880, 640, 144, 96, (w, h) => rect(0, 0, w, h, '#eef4f2') + rect(0, 0, w, 20, TEAL) + text('掃除当番', 72, 15, 13, '#fff') + [0, 1, 2, 3, 4, 5, 6].map((i) => text('月火水木金土日'[i], 12 + i * 20, 38, 11, i > 4 ? RED : INK)).join('') + [0, 1, 2].map((j) => [0, 1, 2, 3, 4, 5, 6].map((i) => ((i + j * 2) % 3 === 0 ? circ(12 + i * 20, 54 + j * 16, 5, [RED, BLUE, GREEN][j]) : circ(12 + i * 20, 54 + j * 16, 2, '#b9c6c2'))).join('')).join(''))
cell(880, 736, 144, 96, (w, h) => rect(0, 0, w, h, '#fff') + rect(5, 5, w - 10, 74, '#8fc3dd') + path('M5,79V58Q36,40 60,58T139,50V79Z', '#5f9a5b') + circ(50, 48, 13, '#f4c9a0') + circ(80, 46, 13, '#f1bf94') + circ(107, 50, 12, '#f4c9a0') + path('M37,46q0,-16 13,-16t13,16zM67,44q0,-16 13,-16t13,16zM95,48q0,-15 12,-15t12,15z', '#3a2a22') + line('M46,50q4,4 8,0M76,48q4,4 8,0M103,52q4,4 8,0', INK, 2) + path('M34,79q2,-18 16,-18t16,18zM64,79q2,-20 16,-20t16,20zM92,79q2,-17 15,-17t15,17z', INDIGO))

// (a box half packed: its near side with a strip of tape and what's in it written on; the board itself)
cell(0, 896, 192, 128, (w, h) => `${rect(0, 0, w, h, '#c89a63')}${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => rect(i * 25 + 6, 0, 9, h, '#bd8d56', 'opacity="0.45"')).join('')}${rect(w / 2 - 14, 0, 28, 34, '#dcc08e')}${rect(w / 2 - 14, h - 22, 28, 22, '#dcc08e')}${text('私物', w / 2, 84, 40, '#2b2320', { font: BRUSH, weight: 400 })}${line(`M${w / 2 - 42},94q42,7 84,-2`, '#2b2320', 3)}`)
cell(192, 896, 128, 128, (w, h) => `${rect(0, 0, w, h, '#cfa26c')}${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => rect(i * 13 + 2, 0, 4, h, '#bf9058', 'opacity="0.5"')).join('')}`)

// ---------------------------------------------------------------- plain colours, 32 a side, sixteen a row (blender/dormlife.py names them in this order)
const PLAIN = ['#f4f4f1', '#25262b', '#6f7580', '#c9cdd0', RED, ORANGE, YEL, GREEN, TEAL, BLUE, INDIGO, PINK, PAPER, '#8a5a30', '#5f3a1f', '#d8a368',
  '#e8d9b8', '#3a2a22', '#f6dc8f', '#4a5058', '#58b6ff', '#58d48a', '#b9804a', '#a56d3a', '#f1efe8', '#cfc6b2', '#7d5a86', '#efe7d2', '#d8d9d6', '#141519', '#c8553d', '#a9ae5c']
PLAIN.forEach((c, i) => { body += rect((i % 16) * 32, 832 + Math.floor(i / 16) * 32, 32, 32, c) })
// (item 2031: the kettle's, the can's, the water out of them, a pudding's, the rubbish bag's: a third row, beside the first two)
const MORE = ['#c39a4c', '#4f86a0', '#54301e', '#c4e6f0', '#7a3d18', '#f3d98a', '#e6ebee', '#c6d0d6', '#c9823a', '#8f5522']
MORE.forEach((c, i) => { body += rect(512 + i * 32, 832, 32, 32, c) })

await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${rect(0, 0, W, H, '#8a5a30')}${body}</svg>`)).png().toFile(join(OUT, 'sheet.png'))
console.log(join(OUT, 'sheet.png'))
