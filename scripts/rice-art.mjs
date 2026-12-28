// What's printed on the rice's sacks, the rice bin and the takeaways' warm bag (item 1952, the owner's 「把原本的保溫桶改成白米桶…然後原本的保溫桶改成
// 保溫袋(圖4)，也就是外送用的那種，看要挑哪一間品牌去改，米袋模型記得優化一下」), drawn as vectors: the faces of the seven rices' sacks (item 2021), by the names of their varieties; the mark burnt into the bin
// and the figures by its window; the bag of とどけ丸, one of the four delivery apps made up for the game (data/platforms), a fishing boat's name and its flags. Transparent, but
// for the ink: blender/ricesacks.py, ricebin.py and warmbag.py lay them on the cloth and the wood.
//
//   node scripts/rice-art.mjs   → shots/rice-art/*.png (made again whenever they're wanted, so not kept in git)
//
// The letters are Windows' own (Yu Gothic) and the brush font in blender/fonts (Yuji Boku, OFL); run where they're missing, they come out in others.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'shots', 'rice-art')
mkdirSync(OUT, { recursive: true })
// (the brush font from the project's own folder: fontconfig told of it before the renderer's loaded, so in a run of its own)
const CONF = join(tmpdir(), 'rice-art-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'rice-art-fc').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
const { default: sharp } = await import('sharp')

const BRUSH = 'Yuji Boku', GOTHIC = 'Yu Gothic'
const f = (x) => Math.round(x * 10) / 10
const text = (s, x, y, size, fill, { font = GOTHIC, weight = 700, stroke, sw = 0, gap = 0, anchor = 'middle' } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${gap}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"` : ''}>${s}</text>`
/** written downwards, a character to a line (the long mark turned upright) */
const down = (s, x, y, size, fill, o = {}) => [...s].map((c, i) => text(c === 'ー' ? '｜' : c, x, y + i * size * (o.step ?? 1.02), size, fill, o)).join('')
/** brush letters made bolder: their own outline in the same ink */
const bold = (s, x, y, size, fill, k = 0.03, o = {}) => text(s, x, y, size, fill, { font: BRUSH, weight: 400, stroke: fill, sw: size * k, ...o })

/** an ear of rice hanging over: from its foot (x, y) up `h`, leaning `lean` to the side at its head, its grains down the bent head */
function ear(x, y, h, lean, ink, leaf) {
  const at = (t) => { const k = Math.max(0, t - 0.55) / 0.45; return [x + lean * (t * t * 0.55 + k * k * 0.75), y - h * (t - k * k * 0.34)] }
  let d = '', g = ''
  for (let i = 0; i <= 24; i++) { const [px, py] = at(i / 24); d += `${i ? 'L' : 'M'}${f(px)},${f(py)}` }
  for (let i = 0; i < 15; i++) {
    const t = 0.52 + (i / 15) * 0.48, [px, py] = at(t), [qx, qy] = at(Math.min(1, t + 0.02)), a = Math.atan2(qy - py, qx - px), s = i % 2 ? 1 : -1, r = h * 0.03
    const gx = px + Math.cos(a + s * 1.0) * r * 1.15, gy = py + Math.sin(a + s * 1.0) * r * 1.15
    g += `<ellipse cx="${f(gx)}" cy="${f(gy)}" rx="${f(r * 1.35)}" ry="${f(r * 0.62)}" transform="rotate(${f(((a + s * 0.42) * 180) / Math.PI)} ${f(gx)} ${f(gy)})" fill="${ink}"/>`
  }
  const [ax, ay] = at(0.12), [bx, by] = at(0.3)
  const blade = (px, py, dx, dy) => `<path d="M${f(px)},${f(py)}Q${f(px + dx * 0.35)},${f(py + dy * 0.95)} ${f(px + dx)},${f(py + dy)}Q${f(px + dx * 0.45)},${f(py + dy * 0.72)} ${f(px + (dx > 0 ? 7 : -7))},${f(py + 9)}Z" fill="${leaf}"/>`
  return `${blade(ax, ay, -lean * 0.75, -h * 0.34)}${blade(bx, by, lean * 0.95, -h * 0.2)}<path d="${d}" fill="none" stroke="${leaf}" stroke-width="${f(h * 0.016)}" stroke-linecap="round"/>${g}`
}
/** the blue-sea waves (青海波), `r` each scale's, over a box */
function seigaiha(x, y, w, h, r, line, ground, sw = 2.4) {
  let s = ''
  for (let j = 0, cy = y + r; cy < y + h + r * 1.5; j++, cy += r * 0.5) for (let cx = x + (j % 2 ? r : 0); cx < x + w + r; cx += r * 2) for (const k of [1, 0.7, 0.4]) s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * k)}" fill="${ground}" stroke="${line}" stroke-width="${sw}"/>`
  return s
}
const save = async (name, w, h, body, defs = '') => {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`)).png().toFile(join(OUT, `${name}.png`))
  console.log(name, w, h)
}

// ---- the sacks (item 2021, the owner's 「也用不同的包裝袋」): each face 512 by 1024, its mouth at the top. The seven rices of data/rice, each its own: the name in two columns down the middle (where
// it's seen both lying and stood open, its neck rolled down over what's above it), where it's from and what it weighs down either side; over that a mark of its own; bands across its two
// ends. The names are the varieties' own, and nobody's trade mark; the marks are drawn for the shop.
const RED = '#c3301c', GOLD = '#c58f26', INK = '#1c1512', CREAM = '#fbf3df', GREEN = '#3f7a3a'
/** the name's two columns, read from the right, `size` a letter; brush or block */
const name2 = (a, b, ink, { size = 142, brush = true, top = 520, k = 0.05, weight = 900 } = {}) => [a, b].map((w, i) => [...w].map((c, j) => {
  const x = 256 + (i ? -1 : 1) * size * 0.56, y = top + j * size
  return brush ? bold(c, x, y, size * 0.96, ink, k) : text(c, x, y - size * 0.03, size * 0.94, ink, { weight, stroke: ink, sw: size * 0.03 })
}).join('')).join('')
/** down either side: where it's from on the right; its weight, and the day it was milled, on the left */
const sides = (from, kg, ink, { size = 40, seal = RED, paper = CREAM } = {}) => {
  const n = [...from].length, step = Math.min(1.08, 400 / (n * size))
  return `${down(from, 466, 438, size, ink, { step })}${text(`${kg}`, 46, 470, 62, ink, { weight: 900 })}${text('kg', 46, 508, 34, ink, { weight: 900 })}
  <rect x="22" y="640" width="48" height="168" rx="5" fill="${seal}"/>${down('精米', 46, 678, 36, paper, { step: 1.0 })}${text('20', 46, 754, 31, paper)}${text('日', 46, 792, 32, paper)}`
}
/** a band right across, and a line by it */
const band = (y, h, ink, line = 0) => `<rect x="0" y="${y}" width="512" height="${h}" fill="${ink}"/>${line ? `<rect x="0" y="${y + h + line}" width="512" height="${line}" fill="${ink}"/>` : ''}`
/** 日之光: jute, black letters, a red sun coming up over its fields */
await save('sack-hino', 512, 1024, `${band(74, 46, '#c8402c', 8)}${band(908, 40, '#c8402c')}
  <path d="M96,384 a160,160 0 0 1 320,0 Z" fill="#c8402c"/>${[-75, -50, -25, 0, 25, 50, 75].map((a) => `<path d="M-7,-176 L7,-176 L4,-206 L-4,-206 Z" fill="#c8402c" transform="translate(256 384) rotate(${a})"/>`).join('')}
  <path d="M60,384 H452" stroke="${INK}" stroke-width="9"/>${name2('ひの', 'ひかり', INK, { k: 0.07 })}${sides('大阪府産', 5, INK, { seal: INK })}`)
/** 絹光米: white, printed: a deep blue field with the sheen of silk across it */
await save('sack-kinunose', 512, 1024, `<rect x="0" y="0" width="512" height="392" fill="#2f6ea5"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${-240 + i * 56},392 C${-150 + i * 56},280 ${-60 + i * 56},250 ${30 + i * 56},0" fill="none" stroke="#fff" stroke-opacity="${0.2 + 0.24 * (i % 3)}" stroke-width="${4 + (i % 4) * 5}"/>`).join('')}
  <circle cx="256" cy="282" r="82" fill="#fff"/>${bold('能勢', 256, 308, 74, '#22507d', 0.05)}<rect x="0" y="392" width="512" height="10" fill="#22507d"/>
  ${name2('キヌ', 'ヒカリ', '#22507d', { brush: false })}${sides('大阪府産', 5, '#22507d', { seal: '#2f6ea5', paper: '#fff' })}${band(868, 156, '#2f6ea5')}`)
/** 絹娘: pink paper, tied across with a red and white cord in a bow */
await save('sack-kinumusume', 512, 1024, `${band(60, 26, '#c25b78', 9)}${band(906, 42, '#c25b78', 8)}
  ${[[-9, '#fff'], [0, '#b3324f'], [9, '#fff'], [18, '#b3324f']].map(([d, c]) => `<path d="M0,${296 + d} H512" stroke="${c}" stroke-width="7"/>`).join('')}
  ${[[1, 0], [-1, 0], [0.62, 26], [-0.62, 26]].map(([s, r], i) => `<g transform="translate(256 300) rotate(${s > 0 ? -r : r})">${[0, 11].map((q) => `<path d="M0,0 C${s * (70 + q)},${-96 - q} ${s * (176 + q)},${-60 - q} ${s * (150 + q)},${2} C${s * (128 + q)},${52 + q * 0.6} ${s * 58},${40 + q} 0,0 Z" fill="none" stroke="${(i + (q ? 1 : 0)) % 2 ? '#fff' : '#b3324f'}" stroke-width="9"/>`).join('')}</g>`).join('')}
  <circle cx="256" cy="300" r="21" fill="#b3324f" stroke="#fff" stroke-width="6"/><path d="M246,318 q-30,40 -64,62 M266,318 q30,40 64,62" fill="none" stroke="#b3324f" stroke-width="9" stroke-linecap="round"/>
  ${name2('きぬ', 'むすめ', '#8c2743')}${sides('大阪府産', 5, '#8c2743', { seal: '#b3324f', paper: '#fff' })}`)
/** 龍之瞳, its variety's own name on the bag: black, in gold: one great grain of it in the light */
await save('sack-inochi', 512, 1024, `${band(66, 14, '#d9b45a', 7)}${band(104, 30, '#b0302a')}${band(900, 14, '#d9b45a', 7)}
  <circle cx="256" cy="274" r="112" fill="none" stroke="#d9b45a" stroke-width="7"/><circle cx="256" cy="274" r="98" fill="none" stroke="#d9b45a" stroke-width="2.5"/>
  <g transform="translate(256 274) rotate(-32)"><path d="M-84,4 C-80,-34 -34,-46 16,-43 C62,-40 86,-22 84,2 C82,28 44,42 -6,43 C-52,44 -86,34 -84,4 Z" fill="#fff6dc" stroke="#d9b45a" stroke-width="6"/><path d="M-50,-14 C-24,-30 24,-31 54,-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M-62,14 C-20,30 34,28 66,12" fill="none" stroke="#e0c98c" stroke-width="6" stroke-linecap="round"/></g>
  ${name2('いのち', 'の壱', '#e3c06a', { k: 0.06 })}${sides('大阪・河内長野', 2, '#e3c06a', { size: 36, seal: '#b0302a' })}`)
/** 水鏡: the colour of the lake, its rings going out over it, the moon in them */
await save('sack-mizukagami', 512, 1024, `${band(70, 34, '#2b8f95', 8)}
  <circle cx="256" cy="212" r="54" fill="#fffdf0"/><path d="M92,268 H420" stroke="#11575d" stroke-width="5"/>
  ${[[0, 60, 9], [26, 118, 7], [56, 176, 6], [90, 236, 5]].map(([d, r, w]) => `<ellipse cx="256" cy="${300 + d * 0.62}" rx="${r}" ry="${f(r * 0.2)}" fill="none" stroke="#2b8f95" stroke-width="${w}"/>`).join('')}<ellipse cx="256" cy="298" rx="42" ry="7" fill="#fffdf0"/>
  ${name2('みず', 'かがみ', '#11575d', { k: 0.045 })}${sides('滋賀県産', 5, '#11575d', { seal: '#2b8f95', paper: '#fff' })}
  ${[0, 1, 2].map((i) => `<path d="M${-40 - i * 24},${892 + i * 26} ${Array.from({ length: 10 }, () => 'q16,-20 32,0 t32,0').join(' ')}" fill="none" stroke="#2b8f95" stroke-width="${11 - i * 2.5}"/>`).join('')}`)
/** 越光: gold, the ears bowed over with it, the morning mist of 丹波篠山 between its hills */
await save('sack-koshi', 512, 1024, `${band(66, 54, '#2f5d3a', 8)}${band(900, 48, '#2f5d3a')}
  <path d="M0,392 V318 Q70,232 150,292 Q226,196 306,276 Q392,214 512,322 V392 Z" fill="#2f5d3a"/><path d="M-10,338 q60,-18 128,2 t132,-4 t128,6 t140,-8 V360 q-70,16 -132,2 t-130,4 t-126,-4 t-140,6 Z" fill="${CREAM}" fill-opacity="0.92"/>
  ${ear(150, 398, 268, 96, '#fff0bd', '#fff0bd')}${ear(362, 398, 268, -96, '#fff0bd', '#fff0bd')}
  ${name2('コシ', 'ヒカリ', INK, { k: 0.075 })}${sides('兵庫・丹波篠山', 5, INK, { size: 36, seal: '#a3241a' })}`)
/** 絹光（京都・滋賀）: ten kilos in plain brown paper, what it is in big figures on a purple ground */
await save('sack-kinukyo', 512, 1024, `<rect x="0" y="150" width="512" height="226" fill="#5a4a9c"/>${text('10', 176, 334, 208, '#fff', { weight: 900, stroke: '#fff', sw: 6, gap: -6 })}${text('kg', 372, 330, 122, '#fff', { weight: 900 })}
  ${band(78, 20, '#5a4a9c', 9)}${band(890, 20, '#5a4a9c', 9)}${band(932, 20, '#5a4a9c')}
  ${name2('きぬ', 'ひかり', '#2c2015', { brush: false })}${sides('京都・滋賀産', 10, '#2c2015', { size: 38, seal: '#5a4a9c', paper: '#fff' })}`)

// ---- the bin: 米 burnt into its front in a ring, the shop's name under it; the figures up the brass by its window (升, 1 to 4)
await save('bin-mark', 256, 320, `<circle cx="128" cy="128" r="112" fill="none" stroke="#000" stroke-width="13"/>${bold('米', 128, 184, 158, '#000', 0.05)}${text('火鉢', 128, 298, 46, '#000', { font: BRUSH, weight: 400, stroke: '#000', sw: 1.6, gap: 10 })}`)
await save('masu-mark', 128, 96, `${bold('五合', 64, 66, 52, '#000', 0.05)}`)

// ---- the warm bag's: とどけ丸
const RED2 = '#d8391b', DEEP = '#8f1d10', NAVY = '#1d2f55', SEA = '#2c5c93', FOAM = '#fdf6e6'
/** a ring with 丸 in it */
const maru = (x, y, r, ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.17)}"/>${bold('丸', x, y + r * 0.46, r * 1.3, ink, 0.05)}`
/** the sea along the foot of a face: two rows of rolling waves, their crests curled over and white */
function sea(w, y, h, size) {
  const row = (y0, s, fill, off) => {
    let d = `M${f(-s + off)},${f(y0 + h * 2)}L${f(-s + off)},${f(y0)}`, foam = ''
    for (let x = -s + off; x < w + s; x += s) {
      d += `C${f(x + s * 0.32)},${f(y0)} ${f(x + s * 0.42)},${f(y0 - s * 0.5)} ${f(x + s * 0.78)},${f(y0 - s * 0.46)}C${f(x + s * 1.02)},${f(y0 - s * 0.42)} ${f(x + s * 0.98)},${f(y0 - s * 0.12)} ${f(x + s * 0.8)},${f(y0 - s * 0.16)}C${f(x + s * 0.74)},${f(y0 - s * 0.02)} ${f(x + s * 0.88)},${f(y0)} ${f(x + s)},${f(y0)}`
      foam += `<path d="M${f(x + s * 0.34)},${f(y0 - s * 0.16)}C${f(x + s * 0.46)},${f(y0 - s * 0.5)} ${f(x + s * 0.72)},${f(y0 - s * 0.5)} ${f(x + s * 0.84)},${f(y0 - s * 0.4)}C${f(x + s * 1.0)},${f(y0 - s * 0.24)} ${f(x + s * 0.92)},${f(y0 - s * 0.1)} ${f(x + s * 0.8)},${f(y0 - s * 0.16)}" fill="none" stroke="${FOAM}" stroke-width="${f(s * 0.085)}" stroke-linecap="round"/>`
    }
    return `<path d="${d}L${f(w + s)},${f(y0 + h * 2)}Z" fill="${fill}"/>${foam}`
  }
  return row(y, size, SEA, 0) + row(y + size * 0.42, size, NAVY, -size * 0.5)
}
/** a fishing boat under way with its catch: high in the bow, its wheelhouse aft, the great-catch flags on its lines */
const boat = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
  <path d="M20,-52 L20,-128 M-88,-18 L20,-128 L126,-56" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>
  ${[[-68, -38, '#e9b83a', -46], [-40, -66, FOAM, -46], [-12, -95, '#e9b83a', -46], [44, -112, FOAM, 34], [74, -92, '#e9b83a', 34], [102, -73, FOAM, 34]].map(([a, b, c, t]) => `<path d="M0,0 h22 v25 l-11,-7 l-11,7 Z" transform="translate(${a} ${b}) rotate(${t * 0.12})" fill="${c}" stroke="${NAVY}" stroke-width="3"/>`).join('')}
  <path d="M-22,-52 H42 V0 H-22 Z" fill="${FOAM}" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/><rect x="-10" y="-41" width="17" height="17" fill="${SEA}" stroke="${NAVY}" stroke-width="4"/><rect x="15" y="-41" width="17" height="17" fill="${SEA}" stroke="${NAVY}" stroke-width="4"/>
  <path d="M-30,-55 H50" stroke="${NAVY}" stroke-width="9" stroke-linecap="round"/>
  <path d="M-104,-10 H92 Q128,-14 146,-44 L152,-40 Q148,22 104,46 H-78 Q-98,30 -104,-10 Z" fill="${FOAM}" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M-101,8 H138 Q128,34 104,46 H-78 Q-94,32 -101,8 Z" fill="${NAVY}"/>${maru(-58, 14, 0.1, 'none')}
  <circle cx="112" cy="-4" r="6" fill="${NAVY}"/><path d="M96,-22 q12,-9 24,-3" fill="none" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/></g>`
// (the lid's top, seen from above all the time: the name across it, the boat over its waves, and at its front right a clear pocket for the slips of what's in
// it; the picture's foot is the lid's front)
await save('bag-lid', 968, 728, `${sea(968, 584, 200, 124)}${boat(318, 548, 1.42)}
  ${bold('とどけ丸', 484, 262, 204, FOAM, 0.055, { gap: 4 })}
  <rect x="566" y="420" width="348" height="222" rx="10" fill="${DEEP}" fill-opacity="0.55" stroke="${FOAM}" stroke-width="6"/><rect x="566" y="420" width="348" height="20" rx="8" fill="${FOAM}" fill-opacity="0.75"/>`)
// (the flap down its front: the name again, smaller, with the ring)
await save('bag-flap', 968, 498, `${maru(166, 236, 88, FOAM)}${bold('とどけ丸', 590, 294, 158, FOAM, 0.055)}${text('あつあつを、まっすぐ。', 484, 420, 50, FOAM, { gap: 4 })}`)
await save('bag-front', 968, 400, sea(968, 252, 200, 124))
await save('bag-side', 712, 676, `${sea(712, 528, 200, 124)}${maru(356, 250, 118, FOAM)}`)
await save('bag-back', 968, 690, `${sea(968, 542, 200, 124)}${maru(484, 262, 92, FOAM)}`)
// (an order's slip for the pocket on the flap: what's on it only lines at that size, the shop's name and a red seal)
await save('bag-slip', 160, 224, `<rect width="160" height="224" fill="#fffdf5"/><rect x="0" y="0" width="160" height="30" fill="${RED2}"/>${text('お持ち帰り', 80, 23, 22, FOAM)}
  ${[56, 80, 104, 128, 152].map((y, i) => `<path d="M14,${y} H${[118, 96, 128, 84, 108][i]}" stroke="#4a4038" stroke-width="6"/><path d="M132,${y} H148" stroke="#4a4038" stroke-width="6"/>`).join('')}<path d="M14,174 H148" stroke="#4a4038" stroke-width="2.5"/>
  <circle cx="122" cy="196" r="17" fill="none" stroke="${RED}" stroke-width="4"/>${text('鉢', 122, 204, 21, RED)}${text('火鉢', 46, 205, 24, '#2a211b', { font: BRUSH, weight: 400 })}`)
