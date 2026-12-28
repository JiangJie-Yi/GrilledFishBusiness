// What's printed, painted and written on the things of the room upstairs (item 2031, the owner's 「二樓需大改造」), drawn as vectors on one sheet blender/dorm.py lays
// them out from: the painting on the closet's sliding doors, the shop's old noren (a curtain between the beds and the tea room now), the low screen pasted with the
// old menu's slips, the fridge's door, the washing machine's front, the owner's ledger, his abacus and his radio, the clock, the pictures on the walls. Every
// name and mark on it is the shop's own (火鉢, ミズマル, ヨフカシ麺), nobody's trade mark.
//
//   node scripts/dorm-room-art.mjs   → shots/dorm-room-art/sheet.png, cells.json (made again whenever they're wanted, so not kept in git)
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'shots', 'dorm-room-art')
mkdirSync(OUT, { recursive: true })
const CONF = join(tmpdir(), 'dorm-room-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'dorm-room-fc').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
const { default: sharp } = await import('sharp')

const S = 1024
let body = '', defs = '', n = 0
const CELLS = {}
const f = (x) => Math.round(x * 10) / 10
const rnd = (() => { let a = 2031; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
const cell = (name, x, y, w, h, draw) => { const id = `c${n++}`; CELLS[name] = [x, y, w, h]; defs += `<clipPath id="${id}"><rect width="${w}" height="${h}"/></clipPath>`; body += `<g transform="translate(${x} ${y})"><g clip-path="url(#${id})">${draw(w, h)}</g></g>` }
const rect = (x, y, w, h, fill, o = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${o}/>`
const circ = (x, y, r, fill, o = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${o}/>`
const path = (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`
const line = (d, stroke, w, o = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`
const GOTHIC = 'Yu Gothic', BRUSH = 'Yuji Boku', LATIN = 'Bahnschrift', MINCHO = 'Yu Mincho'
const text = (s, x, y, size, fill, { font = GOTHIC, weight = 700, anchor = 'middle', gap = 0, turn = 0, o = '' } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${gap}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${f(x)} ${f(y)})"` : ''} ${o}>${s}</text>`
const down = (s, x, y, size, fill, o = {}) => [...s].map((c, i) => text(c === 'ー' ? '｜' : c, x, y + i * size * (o.step ?? 1.02), size, fill, o)).join('')
const specks = (w, h, k, tone, a) => { let s = ''; for (let i = 0; i < k; i++) s += circ(rnd() * w, rnd() * h, 0.4 + rnd() * 1.1, tone, `opacity="${f(a * (0.4 + rnd() * 0.6) * 10) / 10}"`); return s }
const INK = '#26211f'

// ---- the closet's sliding doors: one picture across the two: hills in the mist, a pine's branch, the moon, geese going over
cell('fusuma', 0, 0, 440, 400, (w, h) => {
  let s = rect(0, 0, w, h, '#efe3c4') + specks(w, h, 260, '#c9ae74', 0.5)
  s += circ(322, 92, 31, '#fbf3da') + circ(322, 92, 31, 'none', 'stroke="#d9c48e" stroke-width="1.4"')
  const hill = (y, a, c, o) => { let d = `M0,${h}L0,${y}`; for (let x = 0; x <= w; x += 22) d += `L${x},${f(y - a * (0.5 + 0.5 * Math.sin(x * 0.0146 + y)) - a * 0.35 * Math.sin(x * 0.047 + y * 2))}`; return path(`${d}L${w},${h}Z`, c, `opacity="${o}"`) }
  s += hill(248, 74, '#8d9c98', 0.55) + hill(292, 52, '#6d8180', 0.6) + hill(340, 34, '#4f6465', 0.65)
  const mist = (x, y, l, t) => `<rect x="${x}" y="${y}" width="${l}" height="${t}" rx="${t / 2}" fill="#e6cf92" opacity="0.92"/>`
  s += mist(-30, 232, 250, 20) + mist(96, 247, 230, 15) + mist(262, 284, 240, 21) + mist(196, 300, 180, 13) + mist(-20, 330, 170, 17) + mist(330, 354, 160, 15)
  s += line('M-6,30C44,34 74,52 112,50C138,49 152,64 176,66M62,45C76,66 92,74 114,82M112,50C124,38 142,34 158,36', '#4b3627', 6) + line('M-6,30C44,34 74,52 112,50', '#6b4c36', 2.4)
  for (const [x, y, r] of [[34, 22, 30], [84, 34, 28], [120, 78, 24], [160, 30, 25], [184, 62, 26], [66, 60, 19]]) for (let i = 0; i < 17; i++) { const a = Math.PI * (1.02 + i / 17 * 0.96); s += line(`M${x},${y + 6}L${f(x + Math.cos(a) * r)},${f(y + 6 + Math.sin(a) * r * 0.62)}`, i % 3 ? '#3f5c48' : '#5d7c5e', 2.1) }
  for (const [x, y, k] of [[236, 120, 1], [254, 108, 0.9], [271, 98, 0.8], [252, 128, 0.85], [268, 136, 0.75]]) s += line(`M${x - 9 * k},${y - 4 * k}Q${x - 3 * k},${y - 5 * k} ${x},${y}Q${x + 4 * k},${y - 6 * k} ${x + 10 * k},${y - 5 * k}`, '#3a3a3a', 2)
  return s + rect(0, 0, w, h, 'none', 'stroke="#d8c69a" stroke-width="4"') + rect(218.5, 0, 3, h, '#d8c69a')
})
// ---- the shop's first noren, faded, mended: a panel of it
cell('noren', 440, 0, 276, 400, (w, h) => {
  let s = rect(0, 0, w, h, '#39507e')
  for (let i = 0; i < 9; i++) s += rect(0, i * 46 + rnd() * 12, w, 20 + rnd() * 20, i % 2 ? '#415a8a' : '#334873', 'opacity="0.5"')
  for (let x = 0; x < w; x += 3) s += rect(x, 0, 1, h, '#ffffff', 'opacity="0.045"')
  s += circ(w / 2, 166, 74, 'none', 'stroke="#eee6d2" stroke-width="7" opacity="0.94"') + text('火', w / 2, 165, 66, '#eee6d2', { font: BRUSH }) + text('鉢', w / 2, 220, 60, '#eee6d2', { font: BRUSH })
  // (its patches, sewn on in white thread)
  const patch = (x, y, pw, ph, c, t) => { let q = rect(x, y, pw, ph, c, `transform="rotate(${t} ${x + pw / 2} ${y + ph / 2})"`); for (let j = 1; j < ph / 9; j++) q += line(`M${x + 4},${y + j * 9}h${pw - 8}`, '#e9e2d0', 1.3, `stroke-dasharray="4 4" transform="rotate(${t} ${x + pw / 2} ${y + ph / 2})"`); return q }
  s += patch(22, 288, 62, 52, '#2c3f68', -4) + patch(196, 322, 54, 44, '#4b668f', 5)
  return s + rect(0, h - 26, w, 4, '#eee6d2', 'opacity="0.85"') + rect(0, h - 16, w, 2, '#eee6d2', 'opacity="0.6"')
})
// ---- the low screen, pasted with the old menu's slips: what it was on the day the shop opened
const slip = (x, y, w, h, s, price, t, red) => `<g transform="rotate(${t} ${x + w / 2} ${y + h / 2})">${rect(x + 1.5, y + 2, w, h, '#000', 'opacity="0.16"')}${rect(x, y, w, h, red ? '#f3dcc6' : '#f6ecd2')}${rect(x, y, w, h, 'none', 'stroke="#cdb98d" stroke-width="1"')}${down(s, x + w / 2, y + 23, Math.min(24, (h - price.length * 12.5 - 14) / Math.max(1, s.length) / 1.04), red ? '#a8281c' : INK, { font: BRUSH, step: 1.02 })}${down(price, x + w / 2, y + h - price.length * 12.5 - 1, 13, '#8a2f22', { font: BRUSH, step: 0.98 })}</g>`
cell('slipsA', 716, 0, 150, 258, (w, h) => rect(0, 0, w, h, '#b58a55') + rect(0, 0, w, h, '#c79c63', 'opacity="0.5"') + slip(8, 10, 40, 132, '焼き鳥', '八拾円', -2) + slip(54, 6, 40, 126, '秋刀魚', '百円', 1.5) + slip(101, 14, 40, 124, '冷奴', '五拾円', -1, true) + slip(12, 152, 40, 98, '熱燗', '百円', 2, true) + slip(58, 142, 40, 106, 'おでん', '六拾円', -1.5) + slip(102, 148, 40, 102, '枝豆', '四拾円', 2))
cell('slipsB', 866, 0, 150, 258, (w, h) => rect(0, 0, w, h, '#b58a55') + rect(0, 0, w, h, '#c79c63', 'opacity="0.5"') + slip(9, 8, 40, 128, '手羽先', '九拾円', 1.5, true) + slip(56, 12, 40, 124, '塩辛', '五拾円', -1.5) + slip(102, 6, 40, 130, '鯛の塩焼', '参百円', 1) + slip(9, 146, 40, 104, '茄子', '五拾円', -2) + slip(56, 146, 86, 100, '', '', 0) + text('火の', 99, 188, 30, '#a8281c', { font: BRUSH }) + text('用心', 99, 224, 30, '#a8281c', { font: BRUSH }))
// ---- the calendar's picture and its month
cell('calendar', 716, 262, 150, 180, (w, h) => {
  let s = rect(0, 0, w, h, '#f7f2e6') + rect(0, 0, w, 9, '#b8322a') + rect(8, 14, w - 16, 74, '#8fb4d3') + path('M8,88L8,70L44,44L58,54L84,24L112,56L124,48L142,66L142,88Z', '#52708d') + path('M84,24L74,36L80,40L86,36L92,42L96,38Z', '#f7f7f4') + circ(120, 28, 7, '#f0c26a')
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) s += rect(9 + c * 19, 96 + r * 13.4, 17.4, 11.8, '#fffdf7', 'stroke="#cbbfa6" stroke-width="0.8"') + (r * 7 + c > 1 && r * 7 + c < 33 ? rect(12 + c * 19, 99 + r * 13.4, 5, 4, c === 0 ? '#c0392b' : c === 6 ? '#2f63b8' : '#5b554c') : '')
  return s
})
// ---- a print of the first big fish he served (gyotaku)
cell('gyotaku', 870, 262, 146, 120, (w, h) => {
  let s = rect(0, 0, w, h, '#f3ecda') + path('M22,60C38,32 78,28 104,52C112,46 122,38 130,34C126,48 126,70 132,86C122,82 112,74 104,68C80,92 40,90 22,60Z', '#2b2a2c', 'opacity="0.88"') + path('M56,36C66,20 86,20 94,42Z', '#2b2a2c', 'opacity="0.8"') + path('M58,82C64,94 78,96 82,84Z', '#2b2a2c', 'opacity="0.75"')
  for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) s += line(`M${46 + x * 7 - y * 0.6},${44 + y * 8}q4,4 0,8`, '#f3ecda', 1, 'opacity="0.6"')
  return s + circ(36, 55, 4.6, '#f3ecda') + circ(36, 55, 2, '#2b2a2c') + down('真鯛', 136, 18, 11, INK, { font: BRUSH }) + down('二尺', 12, 82, 10, INK, { font: BRUSH }) + rect(132, 100, 9, 9, '#b8322a')
})
// ---- the washing machine's front, the fridge's
cell('washer', 0, 404, 210, 260, (w, h) => {
  let s = rect(0, 0, w, h, '#f0f2f1') + rect(0, 0, w, 50, '#dfe5e6') + rect(0, 49, w, 2, '#b9c2c4')
  s += circ(34, 25, 15, '#f7f8f7', 'stroke="#9fabae" stroke-width="2"') + line('M34,25L34,13', '#3a5a66', 3) + rect(62, 14, 62, 22, '#1f2c30', 'rx="3"') + text('0:45', 93, 31, 17, '#8ff0d0', { font: LATIN, weight: 600 })
  s += [138, 158, 178].map((x, i) => circ(x, 25, 7, ['#7fb8c9', '#e8b04a', '#d9695a'][i])).join('') + text('ミズマル', 46, h - 12, 13, '#7b8a8e')
  return s + circ(w / 2, 152, 86, '#cfd8da') + circ(w / 2, 152, 86, 'none', 'stroke="#aab6b9" stroke-width="2"') + circ(w / 2, 152, 62, '#46575d')
})
cell('fridge', 212, 404, 150, 260, (w, h) => {
  let s = rect(0, 0, w, h, '#cfe3d8') + rect(0, 0, 8, h, '#e4f0e8', 'opacity="0.8"') + rect(w - 8, 0, 8, h, '#a9c4b6', 'opacity="0.7"') + rect(0, 78, w, 4, '#7f9b8d') + text('ミズマル', 118, 16, 11, '#6d8b7d')
  s += rect(30, 98, 62, 52, '#fff3a8', 'transform="rotate(-4 60 124)"') + text('布丁', 60, 118, 15, '#b8322a', { turn: -4 }) + text('我的!', 61, 138, 15, INK, { turn: -4 }) + circ(60, 99, 4.4, '#d23a2a')
  s += rect(84, 164, 46, 58, '#ffffff', 'transform="rotate(5 107 193)"') + line('M91,178h32M90,188h32M89,198h26M88,208h20', '#7a8a96', 2, 'transform="rotate(5 107 193)"') + circ(108, 165, 4.4, '#2f63b8')
  return s + path('M26,176q14,-12 28,0q-14,12 -28,0z', '#e8782c') + path('M52,176l9,-7v14z', '#e8782c') + rect(20, 214, 40, 28, '#f7f5ef', 'stroke="#c9d2cc" stroke-width="1.4"') + path('M22,240l12,-14l8,8l8,-12l8,18z', '#7fae8e')
})
// ---- the owner's: his radio, his abacus, his ledger (shut, and open)
cell('radio', 364, 404, 160, 98, (w, h) => {
  let s = rect(0, 0, w, h, '#7a4a2a') + rect(0, 0, w, h, 'none', 'stroke="#5c351d" stroke-width="6"') + rect(10, 12, 84, 74, '#d9c39a')
  for (let i = 0; i < 12; i++) s += rect(14 + i * 6.7, 14, 2.6, 70, '#a98a5c')
  s += rect(100, 12, 50, 34, '#f8e7bd') + rect(100, 12, 50, 34, 'none', 'stroke="#c9a458" stroke-width="2"')
  for (let i = 0; i < 9; i++) s += rect(104 + i * 5.2, 20, 1.2, i % 2 ? 6 : 10, '#6b4a2c')
  // (its needle a piece of its own: it moves along as another station's tuned to)
  return s + text('FM', 110, 42, 9, '#6b4a2c', { font: LATIN }) + circ(113, 66, 10, '#3a2a20') + circ(138, 66, 10, '#3a2a20') + circ(113, 66, 6, '#b99a5e') + circ(138, 66, 6, '#b99a5e')
})
cell('abacus', 526, 404, 186, 72, (w, h) => {
  let s = rect(0, 0, w, h, '#5a3620') + rect(6, 6, w - 12, h - 12, '#e9d8b0') + rect(6, 24, w - 12, 4, '#5a3620')
  for (let c = 0; c < 13; c++) { const x = 15 + c * 13; s += rect(x - 0.7, 6, 1.4, h - 12, '#b79a64'); const up = (c * 7) % 3 === 0; s += path(`M${x - 5.6},${up ? 18 : 12}l5.6,-3.8l5.6,3.8l-5.6,3.8z`, '#8a4a24'); const k = (c * 5) % 5; for (let j = 0; j < 4; j++) { const y = j < k ? 33 + j * 7.4 : 40 + j * 7.4; s += path(`M${x - 5.6},${f(y)}l5.6,-3.6l5.6,3.6l-5.6,3.6z`, '#9a5529') } }
  return s
})
cell('ledgerOpen', 0, 668, 190, 132, (w, h) => {
  let s = rect(0, 0, w, h, '#f5ecd6') + rect(w / 2 - 5, 0, 10, h, '#d9caa6', 'opacity="0.8"') + rect(w / 2 - 0.6, 0, 1.2, h, '#a8946a')
  for (let i = 0; i < 9; i++) for (const o of [8, w / 2 + 8]) s += rect(o + i * 9, 10, 0.8, h - 20, '#d98b7a')
  for (let i = 0; i < 8; i++) for (const o of [10, w / 2 + 10]) { let y = 16; while (y < h - 30) { const l = 5 + rnd() * 9; s += rect(o + i * 9 + 1.4, y, 3.4, l, '#3b3a44', 'opacity="0.82"'); y += l + 3 } if (i % 3 === 2) s += rect(o + i * 9 + 1.4, h - 26, 3.4, 13, '#b8322a') }
  return s
})
cell('ledgerShut', 192, 668, 94, 132, (w, h) => rect(0, 0, w, h, '#2b3a63') + specks(w, h, 60, '#5b6d9c', 0.6) + rect(w / 2 - 15, 10, 30, 92, '#f3ead3') + down('大福帳', w / 2, 36, 27, INK, { font: BRUSH }) + rect(w - 8, 0, 2, h, '#e7dcc0', 'opacity="0.7"'))
cell('clock', 288, 668, 132, 132, (w, h) => {
  let s = rect(0, 0, w, h, '#f7f2e4') + circ(66, 66, 62, '#fbf8ee')
  for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, l = i % 5 ? 3 : 8; s += line(`M${f(66 + Math.sin(a) * 60)},${f(66 - Math.cos(a) * 60)}L${f(66 + Math.sin(a) * (60 - l))},${f(66 - Math.cos(a) * (60 - l))}`, INK, i % 5 ? 1 : 2.4) }
  for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; s += text(String(i), 66 + Math.sin(a) * 42, 66 - Math.cos(a) * 42 + 6.5, 18, INK, { font: LATIN, weight: 600 }) }
  return s + text('火鉢', 66, 92, 11, '#8a2f22', { font: BRUSH })
})
// ---- the pictures on the walls: the day the shop opened (sepia); a trip, all of them
cell('photoOpen', 422, 668, 150, 110, (w, h) => {
  let s = rect(0, 0, w, h, '#cdb189') + rect(12, 20, 126, 74, '#8d6b48') + rect(12, 20, 126, 12, '#6b4c30') + rect(24, 40, 44, 54, '#4a3422') + rect(78, 44, 50, 26, '#e2cfa4')
  for (let i = 0; i < 4; i++) s += rect(24 + i * 11, 34, 10, 22, '#efe3c4')
  const man = (x, y, k, c) => circ(x, y, 8 * k, '#e2c59a') + path(`M${x - 11 * k},${y + 34 * k}V${y + 15 * k}Q${x},${y + 4 * k} ${x + 11 * k},${y + 15 * k}V${y + 34 * k}Z`, c)
  return s + man(58, 58, 1.15, '#efe6d2') + rect(48, 50, 20, 3.4, '#f7f1e2') + man(92, 66, 0.9, '#5b4632') + man(114, 64, 0.95, '#7b6146') + text('開店の日', 104, 104, 9, '#4a3422', { font: MINCHO }) + rect(0, 0, w, h, 'none', 'stroke="#f4ead2" stroke-width="8"')
})
cell('photoTrip', 574, 668, 110, 110, (w, h) => {
  let s = rect(0, 0, w, h, '#a9cfe0') + path('M0,70L26,46L44,60L70,30L110,66V110H0Z', '#6f9b7b') + rect(0, 82, w, 28, '#d8c391')
  ;[['#d2604a', 22, 66], ['#3f6aa8', 42, 62], ['#e7e2d2', 62, 60], ['#e0a13c', 80, 66], ['#4f8a68', 96, 70]].forEach(([c, x, y]) => { s += circ(x, y, 8, '#f0cfa6') + path(`M${x - 8},${y - 2}a8,8 0 0 1 16,0z`, '#3a2a20') + path(`M${x - 10},${y + 34}V${y + 15}Q${x},${y + 5} ${x + 10},${y + 15}V${y + 34}Z`, c) })
  return s + rect(0, 0, w, h, 'none', 'stroke="#fbf8ef" stroke-width="9"')
})
// ---- the kitchen's: a case of cup noodles, the rice's sack, the soy sauce's and the tea tin's labels
cell('noodles', 686, 668, 120, 80, (w, h) => rect(0, 0, w, h, '#c98f56') + rect(0, 0, w, 16, '#b87e47') + rect(10, 22, 100, 48, '#e8782c') + text('ヨフカシ麺', 60, 44, 17, '#fff6e2') + text('しょうゆ味 12個', 60, 62, 10.5, '#5a2a12'))
cell('rice', 808, 668, 90, 120, (w, h) => rect(0, 0, w, h, '#e9ddc0') + rect(0, 0, w, 14, '#c9b88f') + circ(45, 58, 27, '#b8322a') + text('米', 45, 71, 36, '#f6efdf', { font: BRUSH }) + text('五キロ', 45, 106, 14, INK, { font: MINCHO }))
cell('soy', 900, 668, 56, 80, (w, h) => rect(0, 0, w, h, '#f3ead3') + rect(0, 0, w, 10, '#b8322a') + rect(0, h - 10, w, 10, '#b8322a') + down('醤油', 28, 38, 24, INK, { font: BRUSH }))
cell('tea', 960, 668, 56, 80, (w, h) => rect(0, 0, w, h, '#2f5a44') + rect(8, 12, 40, 56, '#f0e6c6') + down('番茶', 28, 36, 23, '#2f5a44', { font: BRUSH }))
// ---- a row of books, their spines (what each of those living in has at the head of the bed)
cell('spines', 0, 804, 512, 96, (w, h) => {
  const names = ['魚の図鑑', '炭火', '出汁の本', '包丁入門', '接客の心', '居酒屋記', '焼き鳥', '町の銭湯', '旅の手帖', '数字に強い', '猫と暮す', '酒の話', '野菜の力', '港の朝', '火の番', '小さな宿', '夜の海', '味の記憶', '笑う門', '道具の本']
  const cs = ['#a8372c', '#e8dcc0', '#2f4f7a', '#d9a441', '#3f6b52', '#efe7d4', '#7a4a2a', '#8fb0b8', '#c86a3a', '#4b4a5e', '#e2b8b0', '#f2efe6']
  let s = rect(0, 0, w, h, '#1f1712'), x = 0
  for (let i = 0; x < w - 8; i++) {
    const bw = Math.min(w - x, 18 + Math.floor(rnd() * 11)), c = cs[(i * 5) % cs.length], pale = /^#[c-f]/.test(c)
    s += rect(x, 0, bw - 1.2, h, c) + rect(x, 7, bw - 1.2, 2, pale ? '#8a5a3a' : '#f0e2bc', 'opacity="0.8"') + rect(x, h - 11, bw - 1.2, 2, pale ? '#8a5a3a' : '#f0e2bc', 'opacity="0.8"') + rect(x, 0, 1.6, h, '#ffffff', 'opacity="0.25"')
    s += down(names[i % names.length], x + bw / 2 - 0.6, 29, bw > 24 ? 14 : 12.5, pale ? '#3a2a20' : '#f6efdf', { font: MINCHO })
    x += bw
  }
  return s
})
// ---- what's written on a scroll; the marks on the post, how tall whoever lived here was, year by year
cell('scroll', 900, 752, 76, 216, (w, h) => rect(0, 0, w, h, '#7d8f7a') + rect(8, 26, w - 16, h - 52, '#f4eddb') + down('一期一会', w / 2, 66, 40, INK, { font: BRUSH, step: 1.0 }) + rect(w / 2 + 12, h - 44, 11, 11, '#b8322a'))
cell('heights', 980, 752, 40, 216, (w, h) => {
  let s = rect(0, 0, w, h, '#b98a5a')
  for (let i = 0; i < 6; i++) s += line(`M${4 + i * 6.6},0C${7 + i * 6.6},70 ${1 + i * 6.6},140 ${5 + i * 6.6},216`, '#8f6540', 1.2, 'opacity="0.6"')
  ;[['五才', 178], ['七才', 146], ['九才', 116], ['十二', 82], ['十五', 48], ['二十', 30]].forEach(([t, y]) => { s += line(`M4,${y}h17`, '#3a2415', 2) + text(t, 30, y + 4, 9.5, '#3a2415', { font: MINCHO }) })
  return s
})
// ---- what else those living in have about them: a cassette player, a hand-held game, a team's pennant, a trophy's plate, a postcard, a face-pack's box, a dumbbell's plate, a cat's picture
cell('player', 514, 804, 96, 60, (w, h) => rect(0, 0, w, h, '#c8d2d8') + rect(6, 8, 52, 34, '#2b3138') + circ(21, 25, 7, '#e9eef0') + circ(43, 25, 7, '#e9eef0') + circ(21, 25, 2.6, '#2b3138') + circ(43, 25, 2.6, '#2b3138') + rect(64, 8, 26, 34, '#a5b2ba') + [0, 1, 2, 3].map((i) => rect(67, 12 + i * 7, 20, 3, '#5c6a73')).join('') + [0, 1, 2, 3].map((i) => rect(8 + i * 13, 47, 10, 7, i ? '#7d8b93' : '#d23a2a')).join(''))
cell('handheld', 612, 804, 96, 48, (w, h) => rect(0, 0, w, h, '#e0523f') + rect(24, 6, 48, 36, '#1d2b2a') + path('M26,40V30L36,22L46,30L58,18L70,32V40Z', '#4fae7a') + circ(60, 13, 4, '#f7e07a') + rect(8, 20, 10, 3, '#3a2220') + rect(11.5, 16.5, 3, 10, '#3a2220') + circ(82, 18, 3.4, '#f4d06a') + circ(88, 26, 3.4, '#8fc7e8'))
cell('pennant', 710, 804, 120, 60, (w, h) => rect(0, 0, w, h, '#f2ead6') + path('M0,4L118,30L0,56Z', '#2f5fa8') + path('M0,4L10,6V54L0,56Z', '#f2b632') + text('海鷹', 40, 38, 22, '#ffffff', { font: MINCHO }))
cell('postcard', 832, 804, 64, 46, (w, h) => rect(0, 0, w, h, '#fbf7ea') + rect(4, 4, 56, 38, '#f0b99a') + path('M4,42V30Q18,22 32,30T60,28V42Z', '#3f7fa0') + circ(44, 16, 6, '#f7efd0'))
cell('catpic', 832, 852, 64, 64, (w, h) => rect(0, 0, w, h, '#e9d9b8') + path('M16,60V34Q16,18 32,18T48,34V60Z', '#3a3532') + path('M18,26L16,10L28,19Z', '#3a3532') + path('M46,26L48,10L36,19Z', '#3a3532') + circ(26, 31, 3, '#f2c94c') + circ(38, 31, 3, '#f2c94c') + path('M28,60q4,-14 8,0z', '#f6f1e6'))
cell('facepack', 514, 866, 72, 60, (w, h) => rect(0, 0, w, h, '#f6d3da') + rect(0, 0, w, 14, '#e58aa2') + circ(36, 36, 13, '#fff') + circ(31, 34, 1.8, INK) + circ(41, 34, 1.8, INK) + text('もちはだ', 36, 57, 9, '#a8465e'))
cell('sutra', 588, 866, 60, 60, (w, h) => rect(0, 0, w, h, '#efe2c0') + down('目標', 18, 24, 17, '#a8281c', { font: BRUSH }) + down('店を持つ', 42, 17, 12.5, INK, { font: BRUSH }))
// ---- the packets in the basket on the table, the soap by the washer, the curry on the kitchen's shelf, the pudding's lid
const packet = (w, h, c, d, t, k = 13) => rect(0, 0, w, h, c) + rect(0, 0, w, 7, d) + rect(0, h - 7, w, 7, d) + [0, 1, 2, 3, 4, 5, 6].map((i) => rect(4 + i * 8, 1.5, 3, 4, '#ffffff', 'opacity="0.35"')).join('') + `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.42}" ry="${h * 0.26}" fill="#fff6e0"/>` + text(t, w / 2, h / 2 + k * 0.36, k, d)
cell('snackA', 364, 504, 60, 72, (w, h) => packet(w, h, '#e9a53c', '#b4481f', 'せんべい', 11.5))
cell('snackB', 428, 504, 60, 72, (w, h) => packet(w, h, '#5fa35a', '#2f5f38', 'のり塩', 14))
cell('snackC', 492, 504, 60, 72, (w, h) => packet(w, h, '#d9584a', '#8a2620', 'えび丸', 14))
cell('soap', 556, 504, 72, 88, (w, h) => rect(0, 0, w, h, '#3f86b8') + circ(20, 26, 11, '#dff1f7') + circ(38, 18, 7, '#dff1f7') + circ(52, 30, 9, '#dff1f7') + rect(6, 44, w - 12, 30, '#fbfdfb') + text('あわわ', 36, 66, 19, '#d8483a'))
cell('curry', 632, 504, 60, 72, (w, h) => rect(0, 0, w, h, '#f0c23c') + rect(0, 48, w, 24, '#8a4a20') + `<ellipse cx="30" cy="40" rx="22" ry="11" fill="#fbf7ee"/><path d="M12,40Q30,56 48,38Q40,30 30,37T12,40Z" fill="#9a5a24"/>` + text('カレー', 30, 65, 14, '#fff3d2') + text('甘口', 30, 19, 13, '#a8281c'))
cell('pudding', 632, 580, 60, 60, (w, h) => rect(0, 0, w, h, '#f6e3a4') + circ(30, 30, 27, '#fbf1cc') + path('M14,38L18,22H42L46,38Z', '#f0c24a') + path('M18,22H42L43,27H17Z', '#7a3d18') + circ(30, 16, 3.4, '#c8382c'))
// ---- the wrap round a cup of noodles, two sorts (the front of it in the middle; its other side the ends); the bath's panel on the wall
const wrap = (w, h, c, d, a, b) => rect(0, 0, w, h, c) + rect(0, 0, w, 9, '#fbf4e2') + rect(0, 11, w, 2, d) + rect(0, h - 12, w, 12, d) + [0, 64, 128].map((x) => `<ellipse cx="${x}" cy="38" rx="23" ry="17" fill="#fbf4e2"/>` + text(a, x, 41, 15, d, { font: BRUSH }) + text(b, x, 52, 7.5, d)).join('')
cell('cupA', 716, 446, 128, 72, (w, h) => wrap(w, h, '#e8782c', '#a8281c', 'ヨフカシ', 'しょうゆ'))
cell('cupB', 848, 446, 128, 72, (w, h) => wrap(w, h, '#3f8a62', '#1f5a3e', 'おあげ', 'うどん'))
cell('remote', 716, 522, 64, 80, (w, h) => rect(0, 0, w, h, '#f4f4f0') + rect(0, 0, w, h, 'none', 'stroke="#c9cdc9" stroke-width="3"') + rect(9, 11, 46, 28, '#1f2b2c', 'rx="2"') + text('42℃', 32, 31, 14, '#54706a', { font: LATIN, weight: 600 }) + rect(8, 46, 22, 14, '#e8782c', 'rx="4"') + rect(34, 46, 22, 14, '#cfd6d4', 'rx="4"') + text('湯はり', 19, 71, 8, '#5c6660') + text('追焚', 45, 71, 8, '#5c6660'))
// ---- the winter table's quilt (its kotatsu), a third of the way round it: one deep red, a woven check a shade or two lighter on it, a tuft of thread at every other crossing; its outer edge bound in a plain
// tape (the cell's top: it's laid from the table's edge out). Nothing dark on it: from across the room it's a quilt
cell('kotatsu', 0, 930, 440, 92, (w, h) => {
  const N = 9, d = w / N, y0 = 9, e = (h - y0) / 3
  let s = rect(0, 0, w, h, '#93322c')
  for (let i = 0; i < N; i++) s += rect(i * d, 0, d / 2, h, '#c46a52', 'opacity="0.34"')
  for (let j = 0; j < 3; j++) s += rect(0, y0 + j * e, w, e / 2, '#c46a52', 'opacity="0.34"')
  for (let i = 0; i < N; i++) s += rect((i + 0.75) * d - 0.8, 0, 1.6, h, '#dba57e', 'opacity="0.42"')
  for (let j = 0; j < 3; j++) s += rect(0, y0 + (j + 0.75) * e - 0.6, w, 1.2, '#dba57e', 'opacity="0.42"')
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) s += path(`M${f((i + 0.25) * d - 3)} ${f(y0 + (j + 0.25) * e)}h6M${f((i + 0.25) * d)} ${f(y0 + (j + 0.25) * e - 2)}v4`, 'none', 'stroke="#efd2a8" stroke-width="1.5" stroke-linecap="round" opacity="0.8"')
  return s + rect(0, 0, w, y0 - 1.5, '#d5a87c') + rect(0, y0 - 1.5, w, 1.5, '#6f231f', 'opacity="0.55"')
})
cell('duty', 650, 866, 60, 60, (w, h) => rect(0, 0, w, h, '#f3ead3') + rect(0, 0, w, 12, '#3f6b52') + [0, 1, 2, 3].map((i) => rect(6, 18 + i * 10, 48, 1.4, '#b9ab8a')).join(''))

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><defs>${defs}</defs><rect width="${S}" height="${S}" fill="#d9cdb4"/>${body}</svg>`
await sharp(Buffer.from(svg)).png().toFile(join(OUT, 'sheet.png'))
writeFileSync(join(OUT, 'cells.json'), JSON.stringify(CELLS))
console.log('dorm-room-art', Object.keys(CELLS).length, 'cells')
