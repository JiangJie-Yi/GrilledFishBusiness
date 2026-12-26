// What's printed on the rice-ball counter's covered things (item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」),
// drawn as vectors: the little noren on the rice balls' case, the letters burnt into the toppings' box (what's under each), the gold on the nori's lid,
// the enamel plate on the cold cupboard's door and its thermometer, the tape on its tubs, the arabesque (唐草) of the wrapping cloth the leftover
// rice balls go home in. Transparent, but for the ink: blender/prepcare.py lays them on the wood, the cloth and the enamel.
//
//   node scripts/care-art.mjs   → shots/care-art/*.png (made again whenever they're wanted, so not kept in git)
//
// The letters are Windows' own (Yu Gothic) and the brush font in blender/fonts (Yuji Boku, OFL), as scripts/rice-art.mjs's are.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'shots', 'care-art')
mkdirSync(OUT, { recursive: true })
const CONF = join(tmpdir(), 'care-art-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'rice-art-cache').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
const { default: sharp } = await import('sharp')

const BRUSH = 'Yuji Boku', GOTHIC = 'Yu Gothic', f = (x) => Math.round(x * 10) / 10
const text = (s, x, y, size, fill, { font = GOTHIC, weight = 700, stroke, sw = 0, gap = 0, anchor = 'middle', more = '' } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${gap}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"` : ''} ${more}>${s}</text>`
/** brush letters made bolder: their own outline in the same ink */
const bold = (s, x, y, size, fill, k = 0.03, o = {}) => text(s, x, y, size, fill, { font: BRUSH, weight: 400, stroke: fill, sw: size * k, ...o })
const save = async (name, w, h, body, defs = '') => {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`)).png().toFile(join(OUT, `${name}.png`))
  console.log(name, w, h)
}
const CREAM = '#fbf3df', INK = '#1c1512', RED = '#c3301c', GOLD = '#d8a83c'

// (the case's noren: a letter to each of its four strips)
await save('noren', 512, 224, [...'おにぎり'].map((c, i) => bold(c, 66 + i * 126.6, 156, 118, CREAM, 0.06)).join(''))
// (the toppings' box: what's in its front row, burnt into its face under each)
await save('marks-front', 640, 80, ['梅', '鮭', '昆布'].map((c, i) => bold(c, 107 + i * 213, 62, 58, '#000', 0.05)).join(''))
// (the nori's lid: its name in gold in a fine frame)
await save('nori', 320, 300, `<rect x="16" y="16" width="288" height="268" fill="none" stroke="${GOLD}" stroke-width="4"/><rect x="25" y="25" width="270" height="250" fill="none" stroke="${GOLD}" stroke-width="1.5"/>
  ${bold('海', 160, 142, 104, GOLD, 0.04)}${bold('苔', 160, 252, 104, GOLD, 0.04)}`)
// (the cold cupboard's plate: white enamel in a blue rim, 冷蔵 on it, a thermometer's dial beside it, its needle in the cold)
const dial = (x, y, r) => {
  const at = (t, k) => [x + Math.cos(Math.PI * (0.8 + 1.4 * t)) * r * k, y + Math.sin(Math.PI * (0.8 + 1.4 * t)) * r * k]
  const arc = (a, b, k) => { const [x0, y0] = at(a, k), [x1, y1] = at(b, k); return `M${f(x0)},${f(y0)}A${f(r * k)},${f(r * k)} 0 0 1 ${f(x1)},${f(y1)}` }
  let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf6" stroke="#c49a45" stroke-width="${f(r * 0.13)}"/><path d="${arc(0.22, 0.45, 0.72)}" fill="none" stroke="#3b86c8" stroke-width="${f(r * 0.16)}"/><path d="${arc(0.45, 0.95, 0.72)}" fill="none" stroke="#d8523a" stroke-width="${f(r * 0.16)}" opacity="0.75"/>`
  for (let i = 0; i <= 8; i++) { const [a, b] = at(i / 8, 0.9), [c, d] = at(i / 8, i % 2 ? 0.82 : 0.76); s += `<path d="M${f(a)},${f(b)}L${f(c)},${f(d)}" stroke="${INK}" stroke-width="${f(r * 0.05)}"/>` }
  const [nx, ny] = at(0.34, 0.68), [bx, by] = at(0.34, -0.2)
  return `${s}<path d="M${f(bx)},${f(by)}L${f(nx)},${f(ny)}" stroke="${RED}" stroke-width="${f(r * 0.09)}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${f(r * 0.12)}" fill="${INK}"/>`
}
await save('cold', 400, 160, `<rect x="6" y="6" width="388" height="148" rx="16" fill="#f7f5ee" stroke="#2a5486" stroke-width="9"/>${bold('冷蔵', 128, 112, 88, '#1f3f6e', 0.04, { gap: 4 })}${dial(312, 80, 56)}
  ${[[24, 24], [376, 24], [24, 136], [376, 136]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#c49a45" stroke="#7c5b1f" stroke-width="2"/>`).join('')}`)
// (the cap on the beaten egg by the stove, as the seasonings' below)
await save('egg', 256, 256, bold('玉', 74, 166, 104, '#000', 0.05) + bold('子', 182, 166, 104, '#000', 0.05))
// (the tape on the cold tubs, written on in a hurry: what it is, how much or what for)
const tapes = [['めんつゆ', '1 L'], ['煮玉子', '八個'], ['きゅうり', '塩もみ'], ['出汁', '昆布と鰹'], ['味噌だれ', '魚用'], ['しそ', '二十枚']]
await save('tapes', 512, 384, tapes.map(([a, b], i) => `<g transform="translate(${(i % 2) * 256} ${Math.floor(i / 2) * 128})"><rect x="0" y="0" width="256" height="128" fill="#efe3bf"/><path d="M0,14H256M0,116H256" stroke="#dccfa4" stroke-width="3"/>${bold(a, 128, 66, a.length > 3 ? 50 : 58, INK, 0.03)}${text(b, 128, 108, 34, '#3a4a86', { gap: 2 })}</g>`).join(''))
// (the wrapping cloth's arabesque, one repeat: curls either way off a winding stem, a leaf at each fork)
const curl = (x, y, s, a, m) => {
  let d = ''
  for (let i = 0; i <= 26; i++) { const t = i / 26, r = s * (1 - 0.86 * t), k = a + m * (t * 1.85 * Math.PI); d += `${i ? 'L' : 'M'}${f(x + Math.cos(k) * r)},${f(y + Math.sin(k) * r)}` }
  return `<path d="${d}" fill="none" stroke="${CREAM}" stroke-width="${f(s * 0.3)}" stroke-linecap="round" stroke-linejoin="round"/>`
}
let vine = ''
for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) vine += `<g transform="translate(${ox} ${oy})">${curl(66, 62, 44, 0.4, 1)}${curl(194, 66, 44, 2.6, -1)}${curl(130, 150, 40, 1.2, 1)}${curl(34, 178, 40, 5.4, -1)}${curl(222, 190, 42, 3.6, 1)}
  <path d="M110,80 q22,26 50,2 M88,118 q-22,18 -34,38 M172,118 q22,20 36,38 M98,196 q34,30 82,16 M128,18 q4,-22 -6,-40" fill="none" stroke="${CREAM}" stroke-width="10" stroke-linecap="round"/></g>`
await save('karakusa', 256, 256, `<rect width="256" height="256" fill="#1f6a41"/>${vine}`)
// (the seasonings' lids by the fire, blender/ledgelids.py: what's under each burnt into it, a letter either side of the notch its brush or spoon stands in)
const lids = ['塩', '醤油', '牛乳', '花生', '味噌', '山葵', '七味', '柚子', '檸檬']
await save('lids', 768, 768, lids.map((s, i) => {
  const x = (i % 3) * 256 + 128, y = Math.floor(i / 3) * 256 + 128
  // (the salt's by itself, under its notch: nothing stands in it, and its side by the fan's holder is cut away)
  return s.length < 2 ? bold(s, x + 14, y + 72, 112, '#000', 0.05) : [...s].map((c, k) => bold(c, x + (k ? 62 : -62), y + 50, 88, '#000', 0.05)).join('')
}).join(''))
