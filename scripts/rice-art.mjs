// What's printed on the rice's sacks, the rice bin and the takeaways' warm bag (item 1952, the owner's 「把原本的保溫桶改成白米桶…然後原本的保溫桶改成
// 保溫袋(圖4)，也就是外送用的那種，看要挑哪一間品牌去改，米袋模型記得優化一下」), drawn as vectors: the two sacks' brands (ヒバチヒカリ, a rice of the shop's own
// name; おかわり米, a second helping), both the shop's own and nobody's trade mark; the mark burnt into the bin and the figures by its window; the
// bag of とどけ丸, one of the four delivery apps made up for the game (data/platforms), a fishing boat's name and its flags. Transparent, but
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

// ---- the sacks: each face 512 by 800, its long way up the picture
const INDIGO = '#20407a', RED = '#c3301c', GOLD = '#c58f26', INK = '#1c1512', CREAM = '#fbf3df', GREEN = '#3f7a3a'
/** ヒバチヒカリ: a red sun, the name down it in two lines of the brush, ears of rice either side, the shop's hibachi under it */
await save('sack-hibachi', 512, 800, `
  <rect x="34" y="70" width="444" height="660" rx="4" fill="none" stroke="${INDIGO}" stroke-width="9"/>
  <rect x="49" y="85" width="414" height="630" fill="none" stroke="${INDIGO}" stroke-width="2.5"/>
  <rect x="49" y="85" width="414" height="58" fill="${INDIGO}"/>${text('新潟県産　精米', 256, 126, 35, CREAM, { gap: 3 })}
  <circle cx="256" cy="335" r="168" fill="${RED}"/>
  ${ear(98, 640, 330, 62, GOLD, GREEN)}${ear(74, 640, 230, 40, GOLD, GREEN)}${ear(414, 640, 330, -62, GOLD, GREEN)}${ear(438, 640, 230, -40, GOLD, GREEN)}
  ${['ヒバチ', 'ヒカリ'].map((w, k) => [...w].map((c, i) => bold(c, 326 - k * 140, 270 + i * 118, 132, INK, 0.05, {}).replace('<text', `<text`)).join('')).join('')}
  <g transform="translate(256 632)">
    <path d="M-66,-22 Q-80,16 -50,42 L50,42 Q80,16 66,-22 Z" fill="${INDIGO}"/><rect x="-78" y="-34" width="156" height="17" rx="8" fill="${INDIGO}"/>
    <path d="M-62,2 q15.5,-15 31,0 t31,0 t31,0 t31,0" fill="none" stroke="${CREAM}" stroke-width="5"/><rect x="-46" y="42" width="20" height="9" fill="${INDIGO}"/><rect x="26" y="42" width="20" height="9" fill="${INDIGO}"/>
    <path d="M-44,-36 l12,-13 l13,8 l12,-14 l15,13 l12,-9 l13,15 Z" fill="${INK}"/><path d="M-30,-37 l9,-7 l9,7 Z M4,-37 l9,-8 l10,8 Z" fill="${RED}"/>
  </g>
  <rect x="49" y="691" width="414" height="24" fill="${RED}"/>${text('コシヒカリ', 66, 710, 19, CREAM, { anchor: 'start', gap: 2 })}${text('正味 5kg', 446, 710, 19, CREAM, { anchor: 'end', gap: 1 })}`)

/** おかわり米: a red band, the name in the brush, a bowl heaped with rice and pleased about it, a green band at its foot */
const heap = (() => {
  // (the heap's grains: short strokes, each its own way, none on another (a new one only where there's room))
  let s = '', a = 9
  const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647 }, at = []
  for (let i = 0; i < 2600 && at.length < 118; i++) {
    const x = 128 + r() * 256, y = 364 + r() * 108
    if (((x - 256) / 124) ** 2 + ((y - 478) / 110) ** 2 > 1 || at.some(([p, q]) => (p - x) ** 2 + (q - y) ** 2 < 15.5 ** 2)) continue
    at.push([x, y])
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="8.6" ry="4.2" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})" fill="#ffffff" stroke="#cfc4ab" stroke-width="1.8"/>`
  }
  return s
})()
// (all of it in the upper four fifths: the rest goes under the sack's foot as it's stood)
await save('sack-okawari', 512, 800, `
  <rect x="0" y="52" width="512" height="70" fill="${RED}"/><rect x="0" y="129" width="512" height="7" fill="${RED}"/>
  ${text('コシヒカリ', 256, 104, 49, CREAM, { gap: 8 })}
  ${[...'おかわり'].map((c, i) => bold(c, 82 + i * 90, 244 + Math.abs(i - 2) ** 2 * 4, 102, INK, 0.055)).join('')}
  <circle cx="440" cy="212" r="45" fill="${RED}"/>${bold('米', 440, 239, 74, CREAM, 0.05)}
  <g transform="translate(20.5 4) scale(0.92)">
  <path d="M206,306 q-16,-15 0,-30 M256,298 q16,-15 0,-30 M306,306 q-16,-15 0,-30" fill="none" stroke="#9b8f7c" stroke-width="6" stroke-linecap="round" transform="translate(0 22)"/>
  <path d="M120,478 Q132,360 256,356 Q380,360 392,478 Z" fill="#ffffff" stroke="${INK}" stroke-width="6"/>${heap}
  <path d="M96,474 H416 Q412,598 314,622 V640 H198 V622 Q100,598 96,474 Z" fill="${RED}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M100,496 H412" stroke="${CREAM}" stroke-width="7"/>
  <circle cx="212" cy="544" r="9" fill="${INK}"/><circle cx="300" cy="544" r="9" fill="${INK}"/><path d="M232,560 q24,24 48,0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="182" cy="564" rx="15" ry="9" fill="#f0917d"/><ellipse cx="330" cy="564" rx="15" ry="9" fill="#f0917d"/>
  <path d="M452,392 L330,470" stroke="${GOLD}" stroke-width="12" stroke-linecap="round"/><path d="M470,424 L342,482" stroke="${GOLD}" stroke-width="12" stroke-linecap="round"/></g>
  <rect x="0" y="606" width="512" height="56" fill="${GREEN}"/>${text('もう一杯、いけます。', 28, 643, 26, CREAM, { anchor: 'start' })}${text('5kg', 484, 646, 36, CREAM, { anchor: 'end' })}`)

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
