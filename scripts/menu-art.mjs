// The shop's menu (item 1964, the owner's 「元寶往左移，然後增加一疊menu，總共12份」): an A5 folder bound in indigo cloth, twelve of them in the pile by the till, one lying open before a
// customer choosing. Its cover: お品書き on a slip of washi pasted on the cloth, a sweetfish on its skewer over the fire before a red sun, a gold line round it all. Inside, what the shop
// does, each with its picture: off the charcoal on the left, from the sea, the bowls and what to drink on the right (no prices: they're the player's to set). Drawn with the placemats'
// pen (scripts/placemat-art.mjs), so the two on the bar are one hand's; its pages dark, soot and indigo, lettered in cream: on cream paper with the fire on it, laid open on a placemat of
// the same, the one couldn't be told from the other.
//
//   node scripts/menu-art.mjs [--show <dir>]   → public/textures/barmenu.webp, 1024 square: the cover, the left page | the right page, the back | the cloth, the pages' edges
//
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ayu, bream, charcoal, circle, clamp, curve, down, drawn, even, fill, flame, graded, INK, moved, pen, rim, seal, seeded, sharp, skewer, stroke, text, within,
} from './placemat-art.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2)
const SHOW = args.includes('--show') ? args[args.indexOf('--show') + 1] : null
/** a page as it's drawn (A5), its cell on the sheet */
const W = 512, H = 726, CELL = [361, 512], SS = 2
const RED = '#b3261e', GOLD = '#d3a044', PALE = '#f1e8d3', CLOTH = '#1b2c4a', DEEP = '#121d34'
const rect = (x, y, w, h, c, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`
const line = (x, y, w, h, c, k, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="${k}" ${more}/>`

/** waves of the blue sea (青海波) in rows from `y` down, their lines `c` */
function waves(y, r, c, o) {
  let g = ''
  for (let j = 0, Y = y; Y < H + r; j++, Y += r * 0.5) for (let x = (j % 2) * r; x < W + r * 2; x += r * 2) for (const k of [1, 0.7, 0.4]) g += `<path d="M${x - r * k},${Y} A${r * k},${r * k} 0 0 1 ${x + r * k},${Y}" fill="none" stroke="${c}" stroke-width="${k === 1 ? 2.2 : 1.5}" opacity="${o}"/>`
  return g
}
function cover() {
  const rnd = seeded(1964)
  let g = rect(0, 0, W, H, graded([[0, '#22375b'], [0.55, CLOTH], [1, DEEP]])) + waves(520, 40, '#4a6a9c', 0.42)
  // (the sun behind, the fish on its skewer across it, the fire under)
  g += circle(262, 566, 132, graded([[0, '#cf3b2b'], [1, '#a3241c']]))
  for (const [x, w, h, l, k] of [[92, 58, 120, -10, 1], [168, 74, 168, 12, 0], [256, 82, 150, -8, 1], [340, 72, 176, 14, 0], [420, 58, 118, 10, 1]]) g += flame(x, 700, w, h, l, k)
  g += ayu(104, 636, -0.27, 1.22, 15, rnd)
  for (const [x, w, h, l, k] of [[126, 46, 66, 8, 0], [216, 52, 74, -8, 1], [304, 50, 70, 8, 0], [384, 46, 62, -6, 1]]) g += flame(x, 712, w, h, l, k)
  for (let k = 0; k < 34; k++) g += circle(60 + rnd() * 392, 470 + rnd() * 190, 1.2 + rnd() * 2.6, ['#f6c65a', '#ea7f33', GOLD][k % 3], 'opacity="0.95"')
  // (the gold line round it, its corners turned in)
  const a = 20, b = 34
  g += `<path d="M${a + b},${a} H${W - a - b} V${a + 12} H${W - a - 12} V${a + b} H${W - a} V${H - a - b} H${W - a - 12} V${H - a - 12} H${W - a - b} V${H - a} H${a + b} V${H - a - 12} H${a + 12} V${H - a - b} H${a} V${a + b} H${a + 12} V${a + 12} H${a + b} Z" fill="none" stroke="${GOLD}" stroke-width="3.4"/>`
  // (the slip, its long edges torn along the fibre, a shade under it)
  const x0 = 172, x1 = 340, y0 = 58, y1 = 436, L = [], R = []
  for (let y = y0; y <= y1; y += 9) { L.push([x0 + (rnd() - 0.5) * 3.4, y]); R.push([x1 + (rnd() - 0.5) * 3.4, y]) }
  const slip = [...L, ...R.reverse()]
  g += `<g transform="translate(5 7)" opacity="0.38">${fill(slip, '#050a14')}</g>` + fill(slip, graded([[0, '#f8f0dc'], [1, '#ecdfc2']])) + line(x0 + 11, y0 + 11, x1 - x0 - 22, y1 - y0 - 22, RED, 2.2)
  g += down('お品書き', 256, 144, 84, INK, { step: 0.98 }) + seal(284, 386, 34, '火', RED)
  g += text('MENU', 260, 472, 25, '#f0c876', { font: 'Georgia', weight: 700, gap: 8 })
  return g
}
function back() {
  return rect(0, 0, W, H, graded([[0, '#1f3355'], [1, DEEP]])) + waves(560, 40, '#4a6a9c', 0.3) + line(22, 22, W - 44, H - 44, GOLD, 2, 'opacity="0.7"') + down('火鉢', 256, 330, 74, GOLD) + seal(236, 440, 42, '火', RED)
}

/** a page's head: its title in brush on a slab of vermilion across it, gold under */
const head = (s, size = 58) => fill([[34, 40], [478, 36], [480, 122], [36, 126]], RED) + text(s, 257, 101, size, PALE, { gap: 6 }) + rect(34, 136, 446, 3, GOLD) + rect(34, 143, 446, 1.4, GOLD)
/** a page's paper, from its head to its foot, a gold line in from its edge */
const page = (...tones) => rect(0, 0, W, H, graded(tones)) + line(13, 13, W - 26, H - 26, GOLD, 2.4, 'opacity="0.85"')
/** what it's called, right of its picture, a red dot at the page's edge */
const name = (s, sub, x, y, size = 40) => text(s, x, y, size, PALE, { anchor: 'start' }) + text(sub.replace('&', '&amp;'), x + 2, y + 27, 19, '#dcb682', { anchor: 'start', font: 'Georgia' }) + circle(484, y - 11, 6, '#e2532a')
/** a bowl from the side, what's in it heaped over its rim */
function bowl(x, y, w, h, body, rimmed, heap, inner = '') {
  const b = curve([[x - w / 2, y], [x - w * 0.42, y + h * 0.55], [x - w * 0.2, y + h], [x + w * 0.2, y + h], [x + w * 0.42, y + h * 0.55], [x + w / 2, y]], 8)
  return heap + fill(b, body) + within(b, inner) + rim([...b], 3.2) + fill([[x - w * 0.18, y + h - 1], [x + w * 0.18, y + h - 1], [x + w * 0.2, y + h + 10], [x - w * 0.2, y + h + 10]], body) + stroke([[x - w * 0.2, y + h + 10], [x + w * 0.2, y + h + 10]], even(3.2), INK, { n: 2 }) + stroke([[x - w / 2, y], [x + w / 2, y]], even(6), rimmed, { n: 2 })
}
const steam = (x, y, s) => [0, 1, 2].map((i) => stroke([[x + (i - 1) * 24 * s, y], [x + (i - 1) * 24 * s + 9 * s, y - 16 * s], [x + (i - 1) * 24 * s - 7 * s, y - 34 * s], [x + (i - 1) * 24 * s + 5 * s, y - 54 * s]], pen(5 * s, 0.3, 0.6), '#b7a68d', { more: 'opacity="0.7"' })).join('')

function left() {
  const rnd = seeded(31)
  let g = page([0, '#3c211b'], [0.55, '#2c1613'], [1, '#1f0e0c'])
  // (a warm glow up from the foot of the page, the coals along it)
  g += rect(14, 500, W - 28, 212, graded([[0, '#e2622f', 0], [1, '#e2622f', 0.75]])) + head('炭火燒')
  g += ayu(40, 232, -0.1, 0.92, 12, rnd) + name('鹽燒香魚', 'Salt-grilled ayu', 300, 236, 40)
  g += skewer(56, 336, -0.03, ['chicken', 'scallion', 'chicken', 'scallion', 'chicken'], rnd) + name('鶏葱串燒', 'Chicken & leek', 300, 340, 40)
  g += skewer(56, 448, 0.02, ['shiitake', 'pepper', 'shiitake', 'pepper'], rnd) + name('香菇青椒', 'Shiitake & pepper', 300, 446, 40)
  for (const [x, w, h, l, k] of [[70, 58, 112, -8, 1], [150, 74, 152, 12, 0], [250, 84, 138, -8, 1], [346, 74, 158, 12, 0], [436, 60, 108, 8, 1]]) g += flame(x, 686, w, h, l, k)
  g += moved(256, 682, 0, 1.18, charcoal(0, 0, rnd))
  for (let k = 0; k < 24; k++) g += circle(40 + rnd() * 432, 500 + rnd() * 120, 1.3 + rnd() * 2.4, ['#e2532a', '#ea7f33', GOLD][k % 3], 'opacity="0.9"')
  return g
}
function right() {
  let g = page([0, '#26416d'], [0.6, '#1d3154'], [1, '#14223d']) + waves(610, 34, '#7ea0d2', 0.5) + head('海味・飯・酒', 50)
  g += bream(46, 214, 0.06, 0.62) + name('炭火鮮魚', 'Fish of the day', 300, 236, 40)
  // (a bowl of rice heaped, a lacquer one of miso soup)
  const heap = (x, y, r) => { const p = curve([[x - r, y + 4], [x - r * 0.8, y - r * 0.42], [x - r * 0.3, y - r * 0.72], [x + r * 0.3, y - r * 0.7], [x + r * 0.8, y - r * 0.4], [x + r, y + 4]], 7); return fill(p, '#fffdf6') + rim(p, 2.8) + [[-0.4, -0.3], [-0.05, -0.48], [0.35, -0.34], [0.1, -0.14], [-0.3, -0.06], [0.55, -0.1]].map(([u, v]) => stroke([[x + u * r - 5, y + v * r], [x + u * r + 5, y + v * r - 3]], even(2.6), '#d9cfb8', { n: 2 })).join('') }
  const stripes = Array.from({ length: 9 }, (_, i) => stroke([[56 + i * 12.5, 352], [66 + i * 10, 420]], even(3), '#2f5f96', { n: 2 })).join('')
  g += steam(108, 312, 0.7) + bowl(108, 356, 116, 52, '#f6f3ea', '#2f5f96', heap(108, 354, 50), stripes)
  const soup = fill(curve([[186, 366], [204, 354], [240, 350], [276, 354], [294, 366]], 6), '#c98a45') + [[212, 358], [246, 354], [270, 360]].map(([x, y]) => fill([[x - 8, y - 6], [x + 8, y - 6], [x + 8, y + 6], [x - 8, y + 6]], '#fbf4e2')).join('') + circle(230, 361, 4, '#6f9a3f') + circle(260, 352, 4, '#6f9a3f')
  g += steam(240, 318, 0.7) + bowl(240, 366, 108, 44, '#7c1d17', '#2a1512', soup)
  g += name('白飯味噌湯', 'Rice, miso soup', 300, 384, 33)
  // (a mug of beer, a flask of sake and its cup)
  const mug = [[62, 482], [142, 482], [138, 588], [66, 588]]
  g += stroke([[140, 502], [166, 506], [168, 552], [138, 562]], even(11), INK, { n: 8 }) + stroke([[140, 502], [166, 506], [168, 552], [138, 562]], even(6), '#e9f1ee', { n: 8 })
  g += fill(mug, graded([[0, '#f8d873'], [1, '#e2a02c']])) + [82, 102, 122].map((x) => stroke([[x, 496], [x - 1, 578]], even(3.4), '#fff3c4', { n: 2, more: 'opacity="0.75"' })).join('') + rim(mug, 3.2)
  const foam = curve([[56, 488], [58, 470], [76, 464], [88, 454], [106, 462], [124, 454], [140, 466], [150, 474], [146, 490], [126, 486], [116, 498], [100, 488], [80, 494]], 6, true)
  g += fill(foam, '#fffdf4') + rim(foam, 2.8)
  const flask = curve([[208, 474], [232, 474], [230, 496], [246, 522], [250, 562], [240, 590], [200, 590], [190, 562], [194, 522], [210, 496]], 7, true)
  g += fill(flask, '#eef0ea') + within(flask, stroke([[186, 540], [256, 540]], even(10), '#2f5f96', { n: 2 }) + stroke([[186, 556], [256, 556]], even(3), '#2f5f96', { n: 2 })) + rim(flask, 3)
  g += bowl(276, 566, 44, 20, '#eef0ea', '#2f5f96', '')
  g += name('生麥酒清酒', 'Draft beer, sake', 300, 540, 33)
  return g
}

/** woven cloth, or a menu's paper, over what's drawn: threads across and along, a shade to each; or fibres, a little darker to the edges */
function ground(px, w, h, seed, cloth) {
  const rnd = seeded(seed), warp = Float32Array.from({ length: w }, () => rnd()), weft = Float32Array.from({ length: h }, () => rnd()), base = [243, 235, 217], s = w / W
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = px[i + 3] / 255, ed = Math.min(x, w - 1 - x, y, h - 1 - y) / s
    const over = (Math.floor(x / 2) + Math.floor(y / 2)) % 2, thread = cloth ? (over ? warp[Math.floor(x / 2) % w] : weft[Math.floor(y / 2) % h]) * 0.11 - 0.055 + (over ? 0.03 : -0.02) : (rnd() - 0.5) * 0.02
    const L = 1 + thread - (cloth ? 0.16 : 0.1) * Math.exp(-ed / 9)
    for (let c = 0; c < 3; c++) px[i + c] = clamp((base[c] * (1 - a) + px[i + c] * a) * L, 0, 255)
    px[i + 3] = 255
  }
  return px
}
const cells = []
if (SHOW) mkdirSync(SHOW, { recursive: true })
for (const [i, [what, draw, at, cloth]] of [['cover', cover, [0, 0], true], ['left', left, [361, 0], false], ['right', right, [0, 512], false], ['back', back, [361, 512], true]].entries()) {
  const { art, defs } = drawn(draw), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SS}" height="${H * SS}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${art}</svg>`
  const { data, info } = await sharp(Buffer.from(svg), { limitInputPixels: false, unlimited: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const px = ground(data, info.width, info.height, 640 + i, cloth), raw = { width: info.width, height: info.height, channels: 4 }
  if (SHOW) await sharp(px, { raw }).resize(W).png().toFile(join(SHOW, `menu-${what}.png`))
  cells.push({ input: await sharp(px, { raw }).resize(CELL[0], CELL[1], { kernel: 'lanczos3', fit: 'fill' }).removeAlpha().png().toBuffer(), left: at[0], top: at[1] })
}
// (the cloth plain, for the spine and the boards' edges; the pages' edges, a line between every few of them)
{
  const w = 302, h = 512, a = ground(Buffer.from(Array.from({ length: w * h }, () => [0x1b, 0x2c, 0x4a, 255]).flat()), w, h, 700, true), b = Buffer.alloc(w * h * 4), rnd = seeded(9)
  for (let y = 0; y < h; y++) { const k = y % 7 === 0 ? 0.72 : y % 7 === 1 ? 0.86 : 0.95 + rnd() * 0.07; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; b[i] = 236 * k; b[i + 1] = 226 * k; b[i + 2] = 203 * k; b[i + 3] = 255 } }
  const raw = { width: w, height: h, channels: 4 }
  cells.push({ input: await sharp(a, { raw }).removeAlpha().png().toBuffer(), left: 722, top: 0 }, { input: await sharp(b, { raw }).removeAlpha().png().toBuffer(), left: 722, top: 512 })
}
const { size } = await sharp({ create: { width: 1024, height: 1024, channels: 3, background: CLOTH } }).composite(cells).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(join(ROOT, 'public', 'textures', 'barmenu.webp'))
console.log('barmenu.webp 1024 x 1024', Math.round(size / 1024), 'KB')
