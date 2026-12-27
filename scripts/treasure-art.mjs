// The treasure chest's things, drawn (item 1979, the owner's 「這邊要叫藏寶箱…請參考Diablo的道具格式…老闆可能會隨機獲得或是有客人、好友贈與的一些小道具」):
// what's written, printed and painted on each, for blender/treasures.py to put on its model and render; and the renders put together on one
// picture, each as many squares wide and high as it takes in the chest.
//
//   node scripts/treasure-art.mjs decals [name …]   → shots/treasure-art/*.png (made again whenever they're wanted: not kept in git)
//   (then blender/treasures.py → blender/treasures/<id>.webp, <id>-line.webp)
//   node scripts/treasure-art.mjs safe     → public/textures/safe-box.webp (item 2013: the safe upstairs seen into, blender/treasures.py's `safe`)
//   node scripts/treasure-art.mjs pack     → public/textures/treasures.webp and treasure-chest.webp, src/ui/art/treasureSheet.ts (where each is on it)
//
// The letters are the machine's own fonts (Windows') and the brush font in blender/fonts; run where they're missing, they come out in others.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'shots', 'treasure-art'), SHOTS = join(ROOT, 'blender', 'treasures')
const MODE = process.argv[2] ?? 'decals'
mkdirSync(OUT, { recursive: true })
// (the brush font from the project's own folder: fontconfig told of it before the renderer's loaded, so in a run of its own, as cash-art.mjs)
const CONF = join(tmpdir(), 'cash-art-fonts.conf')
writeFileSync(CONF, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><dir>${join(ROOT, 'blender', 'fonts').replace(/\\/g, '/')}</dir><cachedir>${join(tmpdir(), 'cash-art-fonts').replace(/\\/g, '/')}</cachedir></fontconfig>`)
if (process.env.FONTCONFIG_FILE !== CONF) process.exit(spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: CONF } }).status ?? 1)
const { default: sharp } = await import('sharp')

const BRUSH = 'Yuji Boku', KAI = 'DFKai-SB', SONG = 'Noto Serif TC', ROMAN = 'Times New Roman'
const INK = '#20150f'
/** a square of the chest on the renders, and on the page (px): the page 8 squares by 8, one spare */
const FROM = 256, TO = 128, SIDE = 8
const f1 = (x) => Math.round(x * 10) / 10
/** letters down a line, their middles at `x` */
const down = (text, x, y, size, fill, font = BRUSH, gap = 1.04, extra = '') => [...text].map((c, i) => `<text x="${x}" y="${f1(y + i * size * gap)}" font-size="${size}" font-family="${font}" fill="${fill}" text-anchor="middle" ${extra}>${c}</text>`).join('')
const across = (text, x, y, size, fill, font = BRUSH, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" font-family="${font}" fill="${fill}" text-anchor="middle" ${extra}>${text}</text>`
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`
const save = async (name, text, blur = 0) => { let s = sharp(Buffer.from(text)); if (blur) s = s.blur(blur); await s.png().toFile(join(OUT, `${name}.png`)); console.log(name) }

const poly = (n, r, cx, cy, from = -90) => Array.from({ length: n }, (_, i) => { const a = ((from + (i * 360) / n) * Math.PI) / 180; return `${f1(cx + r * Math.cos(a))},${f1(cy + r * Math.sin(a))}` }).join(' ')
const star = (cx, cy, r, k = 0.42) => `<polygon points="${Array.from({ length: 10 }, (_, i) => { const a = ((-90 + i * 36) * Math.PI) / 180, q = i % 2 ? r * k : r; return `${f1(cx + q * Math.cos(a))},${f1(cy + q * Math.sin(a))}` }).join(' ')}"/>`
/** the patterns woven or printed on cloth and paper: hemp leaf (麻の葉), seven treasures (七宝), waves (青海波) */
const asanoha = (id, s, stroke, w) => {
  const h = (s * Math.sqrt(3)) / 2, t = []
  const tri = (ax, ay, bx, by, cx, cy) => { const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3; t.push(`M${f1(ax)},${f1(ay)}L${f1(bx)},${f1(by)}L${f1(cx)},${f1(cy)}ZM${f1(ax)},${f1(ay)}L${f1(mx)},${f1(my)}L${f1(bx)},${f1(by)}M${f1(mx)},${f1(my)}L${f1(cx)},${f1(cy)}`) }
  for (let r = -1; r < 3; r++) for (let c = -1; c < 3; c++) { const x = c * s + (r % 2 ? s / 2 : 0), y = r * h; tri(x, y, x + s, y, x + s / 2, y + h); tri(x + s, y, x + s * 1.5, y + h, x + s / 2, y + h) }
  return `<pattern id="${id}" width="${s}" height="${f1(h * 2)}" patternUnits="userSpaceOnUse"><path d="${t.join('')}" fill="none" stroke="${stroke}" stroke-width="${w}"/></pattern>`
}
const shippo = (id, r, stroke, w) => `<pattern id="${id}" width="${r * 2}" height="${r * 2}" patternUnits="userSpaceOnUse"><g fill="none" stroke="${stroke}" stroke-width="${w}"><circle cx="${r}" cy="${r}" r="${r}"/><circle cx="0" cy="0" r="${r}"/><circle cx="${r * 2}" cy="0" r="${r}"/><circle cx="0" cy="${r * 2}" r="${r}"/><circle cx="${r * 2}" cy="${r * 2}" r="${r}"/></g><circle cx="${r}" cy="${r}" r="${w * 1.6}" fill="${stroke}"/></pattern>`
const seigaiha = (id, r, bg, stroke, w) => {
  const one = (x, y) => [1, 0.72, 0.44].map((k) => `<circle cx="${x}" cy="${y}" r="${f1(r * k)}" fill="${bg}" stroke="${stroke}" stroke-width="${w}"/>`).join('')
  return `<pattern id="${id}" width="${r * 2}" height="${r}" patternUnits="userSpaceOnUse">${one(r, r)}${one(0, r * 1.5)}${one(r * 2, r * 1.5)}${one(r, r * 2)}</pattern>`
}
/** a sakura or a chrysanthemum of `n` petals */
const petals = (cx, cy, r, n, fill, mid = '#e8b53c', w = 0) => `<g transform="translate(${cx} ${cy})">${Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-r * 0.58}" rx="${f1((r * 1.9) / n + r * 0.1)}" ry="${f1(r * 0.44)}" fill="${fill}" ${w ? `stroke="#7a1f1a" stroke-width="${w}"` : ''} transform="rotate(${(360 / n) * i})"/>`).join('')}<circle r="${f1(r * 0.2)}" fill="${mid}"/></g>`

const DECALS = {
  // ---- what's in the room itself (blender/treasurekey.py): the key of the cats' cupboard and its lock, a cat's face cut in brass on each; the parcels' cloths
  async catkey() {
    // (a face about its middle, 1 a millimetre of the key's: cut in, its near edge catching the light)
    const cut = (d, w) => `<path d="${d}" transform="translate(.28 .32)" stroke="#fbe7ac" stroke-width="${w * 0.8}"/><path d="${d}" stroke="#4c2e0f" stroke-width="${w}"/>`
    const whisk = [[7.6, -0.6, 12.2, -1.9], [7.8, 1.2, 12.4, 1.1], [7.4, 2.9, 11.6, 4]]
    const face = (mouth) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${cut('M-8,-1.2C-7,-4.2 -3.6,-4.2 -2.7,-1.2', 1)}${cut('M8,-1.2C7,-4.2 3.6,-4.2 2.7,-1.2', 1)}
      ${whisk.map(([a, b, c, d]) => cut(`M${a},${b}L${c},${d}M${-a},${b}L${-c},${d}`, 0.55)).join('')}${cut('M-7.4,-9.6L-9.8,-12.2L-10.8,-8M7.4,-9.6L9.8,-12.2L10.8,-8', 0.6)}${mouth}</g><path d="M-1.3,0.7Q0,0 1.3,0.7L0,2.1Z" fill="#4c2e0f"/>`
    const brass = `<radialGradient id="b" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="#f2d484"/><stop offset=".55" stop-color="#d9ae4f"/><stop offset="1" stop-color="#a87626"/></radialGradient>`
    await save('catkey', svg(512, 512, `<rect width="512" height="512" fill="#cf9f43"/>
      <rect width="256" height="256" fill="url(#b)"/><g transform="translate(128 134) scale(8.4)">${face('')}<circle cy="6.1" r="4.9" fill="none" stroke="#6a4416" stroke-width=".7"/></g>
      <rect x="256" width="256" height="256" fill="url(#b)"/><g transform="translate(384 134) scale(8.4)">${face(cut('M-2.7,3.6Q-1.3,5.4 0,3.4Q1.3,5.4 2.7,3.6', 0.8))}</g>
      <g transform="translate(64 320)"><circle r="62" fill="#e4bd5f"/><circle r="50" fill="none" stroke="#8a5c1f" stroke-width="5"/><path d="M0,-17A17,17 0 0 1 9,14L12,45L-12,45L-9,14A17,17 0 0 1 0,-17Z" fill="#140b05"/><path d="M-11,47L11,47" stroke="#fbe7ac" stroke-width="3"/></g>
      <rect x="128" y="256" width="64" height="64" fill="#d9ae4f"/><rect x="192" y="256" width="64" height="64" fill="#1a0f07"/>
      <rect x="256" y="256" width="64" height="64" fill="#c23320"/>${Array.from({ length: 10 }, (_, i) => `<path d="M256,${250 + i * 9}L320,${268 + i * 9}" stroke="${i % 2 ? '#e8674c' : '#8f1f12'}" stroke-width="4"/>`).join('')}
      <rect x="320" y="256" width="64" height="64" fill="#eec45a"/><path d="M320,290L384,290" stroke="#6a4416" stroke-width="6"/><circle cx="336" cy="298" r="5" fill="#3a2208"/><circle cx="368" cy="298" r="5" fill="#3a2208"/>
      <rect x="128" y="320" width="128" height="128" fill="#b98631"/>`, brass))
  },
  async furoshiki() {
    // (four cloths, each laid flat on a quarter of it: old green with its vines (唐草), wine red hemp leaves, navy waves, a child's orange with cat's paws)
    const curl = (x, y, r, a, m = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${m} 1)"><path d="M0,${r * 1.5}C${-r * 0.2},${r * 0.4} ${-r},${r * 0.3} ${-r},${-r * 0.2}A${r},${r} 0 1 1 ${r * 0.72},${r * 0.5}A${r * 0.68},${r * 0.68} 0 1 1 ${-r * 0.5},${-r * 0.25}A${r * 0.42},${r * 0.42} 0 1 1 ${r * 0.22},${r * 0.16}"/></g>`
    const vines = `<pattern id="k" width="128" height="128" patternUnits="userSpaceOnUse"><g fill="none" stroke="#eef1dc" stroke-width="7" stroke-linecap="round">${curl(34, 32, 19, 18)}${curl(96, 40, 17, 200, -1)}${curl(38, 98, 17, 150, -1)}${curl(100, 102, 19, -30)}<path d="M60,14Q66,30 64,46M-4,62Q14,64 26,58M70,72Q64,84 66,98M112,68Q124,66 132,62"/></g></pattern>`
    const paw = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})" fill="#fff6e2"><ellipse cy="7" rx="12" ry="10"/><circle cx="-13" cy="-7" r="5.4"/><circle cx="-4.6" cy="-13" r="5.8"/><circle cx="5" cy="-13" r="5.8"/><circle cx="13.4" cy="-7" r="5.4"/></g>`
    const cloth = (x, y, base, over, edge) => `<g transform="translate(${x} ${y})"><rect width="256" height="256" fill="${base}"/><rect width="256" height="256" fill="url(#${over})"/><rect x="5" y="5" width="246" height="246" fill="none" stroke="${edge}" stroke-width="5"/></g>`
    await save('furoshiki', svg(512, 512, cloth(0, 0, '#2f6e47', 'k', '#eef1dc') + cloth(256, 0, '#8e2b46', 'h', '#f3ddd0') + cloth(0, 256, '#26406f', 'w', '#e6edf3') + cloth(256, 256, '#e58a2b', 'p', '#fff6e2'),
      vines + asanoha('h', 74, '#f3ddd0', 4) + seigaiha('w', 40, '#26406f', '#dfe8f0', 5) + `<pattern id="p" width="86" height="86" patternUnits="userSpaceOnUse">${paw(22, 24, -14)}${paw(63, 66, 16)}</pattern>`))
  },
  // ---- the shop's own twelve
  async koban() {
    // (its relief: chisel strokes across, the stamps, a rim: grey 128 the plate)
    const lines = Array.from({ length: 46 }, (_, i) => { const y = 40 + i * 19.5, k = Math.sin(i * 2.3) * 3; return `<path d="M20,${f1(y + k)}C150,${f1(y - 5 + k)} 330,${f1(y + 6 - k)} 492,${f1(y + k)}" stroke="#5c5c5c" stroke-width="6" fill="none"/>` }).join('')
    const crest = (cy, up) => `<g transform="translate(256 ${cy}) ${up ? '' : 'rotate(180)'}"><path d="M-92,46A92,92 0 0 1 92,46L52,46A52,52 0 0 0 -52,46Z" fill="#808080"/><path d="M-78,40A78,78 0 0 1 78,40" stroke="#f0f0f0" stroke-width="10" fill="none"/><path d="M0,34L0,-22M-30,34C-34,10 -22,-4 -8,-8M30,34C34,10 22,-4 8,-8" stroke="#f0f0f0" stroke-width="9" fill="none" stroke-linecap="round"/><circle cy="-26" r="9" fill="#f0f0f0"/></g>`
    await save('koban_h', svg(512, 960, `<rect width="512" height="960" fill="#808080"/>${lines}
      <rect x="176" y="236" width="160" height="330" rx="26" fill="#808080"/><rect x="176" y="236" width="160" height="330" rx="26" fill="none" stroke="#e8e8e8" stroke-width="9"/>${down('壹兩', 256, 370, 142, '#f4f4f4', BRUSH, 1.02)}
      <circle cx="256" cy="690" r="62" fill="#808080"/><circle cx="256" cy="690" r="58" fill="none" stroke="#e8e8e8" stroke-width="8"/>${across('火', 256, 726, 98, '#f4f4f4')}${crest(148, true)}${crest(838, false)}`), 1.2)
  },
  async omamori() {
    const W = 640, H = 960
    await save('omamori', svg(W, H, `<rect width="${W}" height="${H}" fill="#b5161d"/><rect width="${W}" height="${H}" fill="url(#a)"/>
      <rect y="0" width="${W}" height="${H}" fill="url(#sheen)"/>
      <path d="M0,742H${W}V${H}H0Z" fill="#8e0f17"/><rect y="742" width="${W}" height="${H - 742}" fill="url(#s)"/><path d="M0,738H${W}" stroke="#e9c15e" stroke-width="10"/><path d="M0,756H${W}" stroke="#e9c15e" stroke-width="3"/>
      ${petals(120, 640, 58, 5, '#f7dcd6', '#e9b23c')}${petals(528, 690, 44, 5, '#f3c9c4', '#e9b23c')}${petals(104, 250, 40, 5, '#f3c9c4', '#e9b23c')}
      <rect x="212" y="236" width="216" height="430" fill="#fbf4df"/><rect x="212" y="236" width="216" height="430" fill="none" stroke="#d9a83c" stroke-width="12"/><rect x="228" y="252" width="184" height="398" fill="none" stroke="#d9a83c" stroke-width="3"/>
      ${down('御守', 320, 422, 172, '#1d130d', BRUSH, 1.08)}`,
    asanoha('a', 84, '#d7a23a', 3.4) + seigaiha('s', 42, '#a3131b', '#e2b04a', 3.4) + '<linearGradient id="sheen" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".4" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>'))
  },
  async ooiri() {
    const W = 560, H = 1040
    await save('ooiri', svg(W, H, `<rect width="${W}" height="${H}" fill="#c71f1c"/><rect width="${W}" height="${H}" fill="url(#s)" opacity=".5"/>
      <rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="#f0cf86" stroke-width="7"/><rect x="42" y="42" width="${W - 84}" height="${H - 84}" fill="none" stroke="#f0cf86" stroke-width="2.4"/>
      ${across('大', 280, 520, 330, '#fff8e6')}${across('入', 280, 820, 330, '#fff8e6')}${across('火鉢居酒屋', 280, 950, 52, '#f0cf86', KAI)}`, seigaiha('s', 48, '#c71f1c', '#a81513', 5)))
  },
  async daruma() {
    // (his front, painted: the white face, the crane his brows and the tortoise his beard, the gold)
    const W = 1000
    const g = '#ecbd4c'
    await save('daruma', svg(W, W, `<rect width="${W}" height="${W}" fill="#c0211b"/>
      <path d="M500,214C700,196 806,278 800,392C796,500 700,566 500,566C300,566 204,500 200,392C194,278 300,196 500,214Z" fill="#f7e4c9"/>
      <path d="M500,214C700,196 806,278 800,392C796,500 700,566 500,566C300,566 204,500 200,392C194,278 300,196 500,214Z" fill="none" stroke="#7d1511" stroke-width="12"/>
      <path d="M500,300C486,252 420,226 336,246C286,258 250,290 238,334C286,292 340,286 384,300C424,312 466,322 500,300ZM500,300C514,252 580,226 664,246C714,258 750,290 762,334C714,292 660,286 616,300C576,312 534,322 500,300Z" fill="${INK}"/>
      <path d="M262,300C300,268 352,258 398,268M738,300C700,268 648,258 602,268" stroke="#6d5a48" stroke-width="7" fill="none"/>
      <circle cx="372" cy="382" r="62" fill="#fffdf6" stroke="${INK}" stroke-width="9"/><circle cx="628" cy="382" r="62" fill="#fffdf6" stroke="${INK}" stroke-width="9"/>
      <circle cx="380" cy="386" r="36" fill="${INK}"/><circle cx="620" cy="386" r="36" fill="${INK}"/><circle cx="392" cy="372" r="10" fill="#fff"/><circle cx="632" cy="372" r="10" fill="#fff"/>
      <path d="M470,452C484,470 516,470 530,452" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M430,506C470,488 530,488 570,506C540,528 460,528 430,506Z" fill="#c9372c" stroke="${INK}" stroke-width="7"/>
      <path d="M418,488C372,470 316,480 286,522C322,520 336,534 332,556C374,556 402,532 418,488ZM582,488C628,470 684,480 714,522C678,520 664,534 668,556C626,556 598,532 582,488Z" fill="${INK}"/>
      <path d="M222,486C188,560 196,700 262,820M778,486C812,560 804,700 738,820" stroke="${g}" stroke-width="20" fill="none" stroke-linecap="round"/>
      <path d="M170,520C136,610 144,730 196,812M830,520C864,610 856,730 804,812" stroke="${g}" stroke-width="13" fill="none" stroke-linecap="round"/>
      ${across('福', 500, 800, 226, g)}${across('入', 326, 742, 92, g)}${across('大', 674, 742, 92, g)}`))
  },
  async hundred() {
    await save('hundred', svg(520, 1040, `<rect width="520" height="1040" fill="#fff"/>${down('百客', 260, 500, 330, INK, BRUSH, 1.05)}<rect x="196" y="908" width="128" height="60" fill="none"/>${across('第百人目', 260, 962, 58, '#8c1f18', KAI)}`))
  },
  async thousand() {
    // (its paper, seen from the front: the four letters, a red band at its foot and its head)
    const W = 1000
    await save('thousand', svg(W, W, `<rect width="${W}" height="${W}" fill="#f7e7c1"/><rect width="${W}" height="150" fill="#b7221b"/><rect y="${W - 150}" width="${W}" height="150" fill="#b7221b"/>
      <path d="M0,166H${W}M0,${W - 166}H${W}" stroke="${INK}" stroke-width="9"/>${down('千客', 640, 478, 296, '#a81e18', BRUSH, 1.0)}${down('萬來', 352, 478, 296, '#a81e18', BRUSH, 1.0)}`))
  },
  async stars() {
    // (the medal's relief: a wreath, a star, the word on it; five small ones over)
    const leaf = (a, r) => { const x = 512 + r * Math.cos(a), y = 512 + r * Math.sin(a); return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="15" ry="40" fill="#e4e4e4" transform="rotate(${f1((a * 180) / Math.PI + 22)} ${f1(x)} ${f1(y)})"/>` }
    const wreath = Array.from({ length: 22 }, (_, i) => leaf(((-60 + (i / 21) * 300) * Math.PI) / 180 + 0, 398)).join('')
    await save('stars_h', svg(1024, 1024, `<rect width="1024" height="1024" fill="#6a6a6a"/><circle cx="512" cy="512" r="478" fill="#8a8a8a"/><circle cx="512" cy="512" r="478" fill="none" stroke="#f2f2f2" stroke-width="26"/>${wreath}
      <circle cx="512" cy="512" r="318" fill="#747474"/><g fill="#f0f0f0" stroke="#5a5a5a" stroke-width="6">${star(512, 440, 206)}</g><g fill="#e9e9e9">${[-2, -1, 0, 1, 2].map((i) => star(512 + i * 74, 706 - Math.abs(i) * 16, 30)).join('')}</g>${across('好評', 512, 498, 118, '#4c4c4c', BRUSH)}`), 1.6)
  },
  async kokeshi() {
    const W = 520, H = 1040, red = '#b8261d', green = '#2f6b46'
    await save('kokeshi', svg(W, H, `<rect width="${W}" height="${H}" fill="#e9c48c"/>
      <path d="M0,0H${W}V204C470,196 432,170 410,132C380,168 322,184 260,184C198,184 140,168 110,132C88,170 50,196 0,204Z" fill="${INK}"/><path d="M196,40C220,74 300,74 324,40" stroke="${red}" stroke-width="22" fill="none"/>
      <path d="M44,196C60,260 60,330 34,392M476,196C460,260 460,330 486,392" stroke="${INK}" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="M150,262C174,242 202,242 222,258M298,258C318,242 346,242 370,262" stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M154,300C174,284 202,284 220,300M300,300C318,284 346,284 366,300" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M250,322C246,338 252,344 266,342" stroke="${INK}" stroke-width="7" fill="none"/>
      <path d="M240,376C252,384 268,384 280,376" stroke="${red}" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="142" cy="352" r="24" fill="#e58a72" opacity=".55"/><circle cx="378" cy="352" r="24" fill="#e58a72" opacity=".55"/>
      <rect y="470" width="${W}" height="24" fill="${red}"/><rect y="502" width="${W}" height="10" fill="${green}"/>
      ${petals(260, 668, 128, 13, red, '#e8b53c')}<path d="M260,790C240,830 180,836 128,812C150,776 206,762 260,790ZM260,790C280,830 340,836 392,812C370,776 314,762 260,790Z" fill="${green}"/>${petals(118, 590, 56, 11, red, '#e8b53c')}${petals(402, 590, 56, 11, red, '#e8b53c')}
      <rect y="900" width="${W}" height="12" fill="${green}"/><rect y="924" width="${W}" height="30" fill="${red}"/>`))
  },
  async ledger() {
    const W = 760, H = 1120
    await save('ledger', svg(W, H, `<rect width="${W}" height="${H}" fill="#d9bd84"/><rect width="${W}" height="${H}" fill="url(#f)"/>
      <path d="M0,150H${W}" stroke="#8d6f42" stroke-width="5"/><rect x="230" y="232" width="300" height="760" fill="#f6ecd2"/><rect x="230" y="232" width="300" height="760" fill="none" stroke="#a8321f" stroke-width="9"/><rect x="246" y="248" width="268" height="728" fill="none" stroke="#a8321f" stroke-width="2.6"/>
      ${down('大福帳', 380, 446, 232, INK, BRUSH, 1.02)}${down('火鉢', 640, 860, 78, '#5a3a20', BRUSH, 1.06)}<rect x="596" y="980" width="88" height="88" fill="none" stroke="#a8321f" stroke-width="7"/>${across('福', 640, 1052, 74, '#a8321f')}
      ${down('開店吉日', 128, 330, 66, '#5a3a20', KAI, 1.1)}`,
    `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.4" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .36 0 0 0 0 .24 0 0 0 0 .1 0 0 0 .5 -.2"/></filter><pattern id="f" width="${W}" height="${H}" patternUnits="userSpaceOnUse"><rect width="${W}" height="${H}" filter="url(#n)" opacity=".5"/></pattern>`))
  },
  // ---- what's found and what's given
  async ticket() {
    const W = 1000, H = 540
    await save('ticket', svg(W, H, `<rect width="${W}" height="${H}" fill="#e9d8ae"/><rect width="${W}" height="${H}" fill="url(#s)" opacity=".55"/><rect width="${W}" height="${H}" fill="url(#n)" opacity=".0"/>
      ${across('港町', 268, 236, 128, INK, SONG, 'font-weight="700"')}<path d="M420,190H566M536,164L570,190L536,216" stroke="${INK}" stroke-width="13" fill="none"/>${across('大阪', 730, 236, 128, INK, SONG, 'font-weight="700"')}
      ${across('夜行・片道　一枚きり', 500, 330, 62, INK, KAI)}<path d="M90,372H910" stroke="${INK}" stroke-width="4"/>${across('發行當日限用・途中下車前途無效', 500, 430, 44, '#4b3a28', KAI)}
      ${across('No. 0428', 806, 500, 54, '#9c241a', ROMAN, 'font-weight="700"')}<circle cx="186" cy="454" r="58" fill="none" stroke="#9c241a" stroke-width="8"/>${across('火', 186, 482, 74, '#9c241a')}`, seigaiha('s', 34, '#e9d8ae', '#cf9f7c', 4)))
  },
  async postcard() {
    const W = 1080, H = 720
    const sea = Array.from({ length: 34 }, (_, i) => { const y = 470 + i * 7.2, x = 60 + ((i * 137) % 700), w = 60 + ((i * 53) % 170); return `<path d="M${x},${f1(y)}h${w}" stroke="${i % 3 ? '#8fd0d8' : '#fff4cf'}" stroke-width="${i % 3 ? 4 : 5}" stroke-linecap="round" opacity="${0.35 + (i % 4) * 0.13}"/>` }).join('')
    const house = (x, y, w, h, c, r) => `<path d="M${x},${y}h${w}v${-h}l${-w / 2},${-w * 0.42}l${-w / 2},${w * 0.42}Z" fill="${c}"/><path d="M${x - 5},${y - h + 3}l${w / 2 + 5},${-w * 0.45}l${w / 2 + 5},${w * 0.45}" fill="none" stroke="${r}" stroke-width="13" stroke-linejoin="round"/><rect x="${x + w * 0.2}" y="${y - h * 0.62}" width="${w * 0.2}" height="${h * 0.22}" fill="#33506b"/><rect x="${x + w * 0.6}" y="${y - h * 0.62}" width="${w * 0.2}" height="${h * 0.22}" fill="#33506b"/>`
    await save('postcard', svg(W, H, `<rect width="${W}" height="${H}" fill="#fbf6e8"/><clipPath id="c"><rect x="34" y="34" width="${W - 68}" height="${H - 68}"/></clipPath><g clip-path="url(#c)">
      <rect width="${W}" height="480" fill="url(#sky)"/><circle cx="742" cy="330" r="74" fill="#fff1c0"/><circle cx="742" cy="330" r="112" fill="#fff1c0" opacity=".3"/>
      <path d="M34,250C160,214 240,262 360,232C450,210 520,246 600,226" stroke="#fff" stroke-width="22" opacity=".5" fill="none" stroke-linecap="round"/><path d="M700,150C780,130 860,160 960,138" stroke="#fff" stroke-width="16" opacity=".5" fill="none" stroke-linecap="round"/>
      <rect y="452" width="${W}" height="280" fill="url(#sea)"/>${sea}<path d="M700,470h84l-18,210h-48Z" fill="#fff1c0" opacity=".35"/>
      <path d="M0,480C70,400 190,372 300,384C390,392 450,430 486,486L520,560H0Z" fill="#4f7a53"/><path d="M0,520C120,470 300,470 400,500L470,580L0,660Z" fill="#c89f68"/>
      ${house(66, 500, 96, 88, '#f4e6cf', '#b8432f')}${house(170, 506, 82, 74, '#e9b45c', '#8c3222')}${house(262, 512, 92, 96, '#fdf6e6', '#b8432f')}${house(120, 560, 104, 86, '#d8ebe9', '#b8432f')}${house(238, 570, 90, 70, '#f2cf9b', '#7b2c20')}
      <path d="M396,508h64l-9,-216h-46Z" fill="#fdf8ee"/><path d="M399,452h58l-2,-46h-54ZM403,366h50l-1,-40h-48Z" fill="#c9372c"/><rect x="398" y="268" width="60" height="30" fill="#2b3b4c"/><path d="M392,270h72l-36,-34Z" fill="#c9372c"/><path d="M462,282l210,-46v84Z" fill="#fff6cf" opacity=".28"/>
      <g transform="translate(800 520)"><path d="M-104,40h208l-34,46h-136Z" fill="#c9372c"/><path d="M-104,40h208l-6,12h-196Z" fill="#fff"/><path d="M-6,34V-138L-96,34ZM6,34V-112L82,34Z" fill="#fffaf0"/><path d="M0,40V-146" stroke="#5a3a20" stroke-width="8"/></g>
      <g transform="translate(610 612) scale(.62)"><path d="M-104,40h208l-34,46h-136Z" fill="#2f6f8f"/><path d="M-6,34V-138L-96,34ZM6,34V-112L82,34Z" fill="#fff0cf"/><path d="M0,40V-146" stroke="#5a3a20" stroke-width="9"/></g>
      ${[[560, 180], [620, 214], [520, 226]].map(([x, y]) => `<path d="M${x - 26},${y - 8}q14,-16 26,4q12,-20 26,-4" stroke="#3d3328" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('')}
      </g><text x="64" y="112" font-family="Georgia" font-style="italic" font-size="70" fill="#fffaf0" stroke="#33506b" stroke-width="7" paint-order="stroke">Hello from the harbour</text>`,
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9fc4"/><stop offset=".55" stop-color="#f3c98c"/><stop offset="1" stop-color="#f0a26a"/></linearGradient><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f94a8"/><stop offset="1" stop-color="#1c5a78"/></linearGradient>'))
  },
  async crane() {
    // (the shop's own chopstick sleeve, opened out: indigo waves, its name, washi)
    await save('crane', svg(512, 512, `<rect width="512" height="512" fill="#f7efdc"/><rect width="512" height="250" fill="url(#s)"/><path d="M0,250H512M0,262H512" stroke="#b8261d" stroke-width="5"/>${across('火鉢居酒屋', 256, 378, 86, INK)}<rect x="226" y="410" width="60" height="60" fill="#b8261d"/>${across('福', 256, 460, 52, '#f7efdc')}`, seigaiha('s', 40, '#24457a', '#e9e2cd', 4)))
  },
  async hidariuma() {
    // (the horse the wrong way round (左馬): the carver's lucky one; grey 255 the wood, 0 cut and lacquered)
    await save('hidariuma', svg(880, 960, `<rect width="880" height="960" fill="#fff"/><g transform="translate(880 0) scale(-1 1)">${across('馬', 440, 690, 560, '#000')}</g>`), 0.8)
  },
  async matchbox() {
    const W = 960, H = 640
    await save('matchbox', svg(W, H, `<rect width="${W}" height="${H}" fill="#f3e3bd"/><rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="#b8301f" stroke-width="16"/><rect x="50" y="50" width="${W - 100}" height="${H - 100}" fill="none" stroke="#24457a" stroke-width="5"/>
      ${across('純喫茶', 480, 178, 104, '#24457a', SONG, 'font-weight="700" letter-spacing="22"')}
      <circle cx="480" cy="330" r="132" fill="#b8301f"/><g fill="#f3e3bd"><path d="M392,306h150v52c0,42 -30,64 -75,64s-75,-22 -75,-64Z"/><path d="M542,320h26c26,0 34,48 -34,66l-4,-20c34,-8 34,-26 12,-26h-6Z"/><path d="M378,432h178v14h-178Z"/></g><path d="M430,286c-16,-22 14,-30 0,-54M468,286c-16,-22 14,-30 0,-54M506,286c-16,-22 14,-30 0,-54" stroke="#f3e3bd" stroke-width="11" fill="none" stroke-linecap="round"/>
      ${across('みなと', 480, 560, 118, '#b8301f', SONG, 'font-weight="700"')}${star(150, 330, 40).replace('/>', ' fill="#24457a"/>')}${star(810, 330, 40).replace('/>', ' fill="#24457a"/>')}`))
  },
  async bag() {
    // (the 茄芷袋: red, blue and green nylon strips woven, the green and the blue wide, white lines between)
    const W = 1024, H = 1024, cols = []
    const plan = [['#c62f2a', 5], ['#f2ead8', 1], ['#2558a6', 4], ['#f2ead8', 1], ['#2f8a4c', 5], ['#f2ead8', 1], ['#c62f2a', 5], ['#f2ead8', 1], ['#2558a6', 4], ['#f2ead8', 1]]
    const s = 18
    let x = 0
    while (x < W) for (const [c, n] of plan) for (let i = 0; i < n && x < W; i++, x += s) cols.push([x, c])
    const cells = []
    for (let r = 0; r * s < H; r++) cols.forEach(([cx, c], i) => { const over = (r + i) % 2; cells.push(`<rect x="${cx + 1}" y="${r * s + 1}" width="${s - 2}" height="${s - 2}" rx="4" fill="${c}"/>`); if (over) cells.push(`<rect x="${cx}" y="${r * s + 3}" width="${s}" height="${s - 6}" rx="4" fill="#fff" opacity=".2"/>`); else cells.push(`<rect x="${cx + 2}" y="${r * s}" width="${s - 4}" height="${s}" rx="4" fill="#000" opacity=".1"/>`) })
    await save('bag', svg(W, H, `<rect width="${W}" height="${H}" fill="#1c1712"/>${cells.join('')}`))
    await save('bag_h', svg(W, H, `<rect width="${W}" height="${H}" fill="#000"/>${cols.map(([cx], i) => Array.from({ length: Math.ceil(H / s) }, (_, r) => `<rect x="${cx + 1}" y="${r * s + 1}" width="${s - 2}" height="${s - 2}" rx="5" fill="${(r + i) % 2 ? '#ffffff' : '#9a9a9a'}"/>`).join('')).join('')}`), 1.4)
  },
  async harmonica() {
    await save('harmonica_h', svg(1200, 320, `<rect width="1200" height="320" fill="#808080"/><rect x="40" y="34" width="1120" height="252" rx="40" fill="none" stroke="#c8c8c8" stroke-width="8"/>${across('HIBIKI', 600, 196, 118, '#e8e8e8', ROMAN, 'font-weight="700" letter-spacing="24"')}${across('・ひびき・', 600, 262, 54, '#d8d8d8', KAI)}
      <g fill="none" stroke="#dedede" stroke-width="8" stroke-linecap="round"><path d="M150,232C190,150 250,120 300,120M170,240C220,176 262,158 312,160M150,232c-14,14 -20,26 -18,38"/><path d="M1050,232C1010,150 950,120 900,120M1030,240C980,176 938,158 888,160M1050,232c14,14 20,26 18,38"/></g>`), 1)
  },
  async chime() {
    // (on its glass: two goldfish and the water; on its strip of paper: 涼)
    const fish = (x, y, r, k, c, d) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-70,0C-40,-44 30,-46 74,-6C78,-2 78,4 74,8C30,46 -40,44 -70,0Z" fill="${c}"/><path d="M-58,-4C-100,-62 -160,-66 -186,-44C-160,-28 -156,-10 -166,4C-156,14 -160,34 -186,52C-160,70 -98,60 -58,6Z" fill="${d}" opacity=".9"/><path d="M-10,-34C-4,-66 30,-70 44,-60C40,-46 32,-36 24,-30ZM-6,34C-6,58 18,68 34,62C32,48 26,38 18,32Z" fill="${d}"/><circle cx="50" cy="-10" r="8" fill="#1a1a1a"/><path d="M34,-26C22,-10 22,12 34,28" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/></g>`
    await save('chime', svg(1000, 1000, `${fish(360, 420, 14, 1.25, '#d8321f', '#ef6a3c')}${fish(690, 610, 196, 1.0, '#1f2430', '#5a6272')}<g stroke="#3f93b8" stroke-width="13" fill="none" stroke-linecap="round" opacity=".85"><path d="M150,730C230,700 300,760 380,730S530,700 610,730S760,760 850,730"/><path d="M230,800C300,776 370,826 440,800S580,776 650,800S740,820 780,804"/></g>
      <g stroke="#3a8f57" stroke-width="16" fill="none" stroke-linecap="round"><path d="M210,300C250,260 240,220 270,190M180,330C200,280 180,250 196,220"/></g>`))
    await save('chime_strip', svg(260, 900, `<rect width="260" height="900" fill="#f8f1de"/><rect width="260" height="900" fill="url(#g)"/>${across('涼', 130, 500, 210, '#24457a')}<rect x="104" y="700" width="52" height="52" fill="#b8301f"/>${across('風', 130, 744, 44, '#f8f1de')}`, '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fc0d8" stop-opacity=".9"/><stop offset=".42" stop-color="#7fc0d8" stop-opacity="0"/></linearGradient>'))
  },
  async owner_face() {
    // (the owner's face as he smiles for the photo: his eyes shut with it; his skin all round, blender/boss.py's BossSkin)
    // (its patch takes the first of a sheet's four by two)
    await save('owner_face', svg(2048, 1024, `<rect width="2048" height="1024" fill="#d99a68"/><g fill="none" stroke="#2a1710" stroke-width="18" stroke-linecap="round"><path d="M84,258C104,214 158,214 178,258"/><path d="M334,258C354,214 408,214 428,258"/><path d="M204,396C232,432 280,432 308,396"/></g><g fill="#e8734f" opacity=".5"><ellipse cx="78" cy="352" rx="40" ry="23"/><ellipse cx="434" cy="352" rx="40" ry="23"/></g>`))
  },
  async photo() {
    // (the night the shop opened: its front, the game's own picture of it from the street (blender/treasures/front.webp), and the owner stood before it
    // (owner.webp, rendered by blender/treasures.py))
    const W = 1000, H = 760, PW = W - 96, PH = H - 176, src = join(SHOTS, 'front.webp'), him = join(SHOTS, 'owner.webp')
    if (!existsSync(src) || !existsSync(him)) { console.log('photo: no blender/treasures/front.webp or owner.webp yet'); return }
    const { data: d, info: { width: w, height: h } } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    // (the sky made night: the page's own pale ground behind the shop, left of it and right (the lantern's paper and the fish's spots are as pale); what's
    // next to it is part ink, part sky)
    const PALE = [223, 230, 240], off = new Float32Array(w * h), sky = new Uint8Array(w * h)
    for (let i = 0; i < w * h; i++) { off[i] = Math.hypot(d[i * 3] - PALE[0], d[i * 3 + 1] - PALE[1], d[i * 3 + 2] - PALE[2]); const x = (i % w) / w, y = Math.floor(i / w) / h; sky[i] = off[i] < 12 && (x > 0.6 || (x < 0.12 && y < 0.3)) ? 1 : 0 }
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let by = sky[i]
      for (let q = -2; q <= 2 && !by; q++) for (let p = -2; p <= 2 && !by; p++) by = sky[Math.min(h - 1, Math.max(0, y + q)) * w + Math.min(w - 1, Math.max(0, x + p))]
      const k = by ? Math.min(1, off[i] / 330) : 1, v = y / h, night = [20 + 24 * v, 28 + 30 * v, 56 + 38 * v]
      // (the lantern's light on what's near it; a photo's blacks never quite black)
      const near = Math.exp(-(((x / w - 0.45) / 0.34) ** 2 + ((y / h - 0.12) / 0.62) ** 2)), warm = [1 + near * 0.5, 1 + near * 0.3, 1 + near * 0.06]
      for (let c = 0; c < 3; c++) d[i * 3 + c] = Math.max(0, Math.min(255, 14 + 0.94 * ((d[i * 3 + c] - PALE[c] * (1 - k)) * warm[c] + (night[c] + near * [46, 26, 6][c]) * (1 - k))))
    }
    const hw = 330, man = await sharp((await inked('owner', 256)).buf).resize(hw).toBuffer(), mh = (await sharp(man).metadata()).height, top = 136, left = 548, cut = Math.min(mh, PH - top)
    const cutMan = await sharp(man).extract({ left: 0, top: 0, width: hw, height: cut }).toBuffer()
    const shade = await sharp({ create: { width: hw + 80, height: cut, channels: 4, background: '#0000' } }).composite([{ input: await sharp(cutMan).ensureAlpha().linear([0, 0, 0, 0.62], [0, 0, 0, 0]).toBuffer(), left: 52, top: 0 }]).png().toBuffer().then((b) => sharp(b).blur(13).toBuffer())
    const front = await sharp(d, { raw: { width: w, height: h, channels: 3 } }).resize(PW, PH, { fit: 'cover' }).png().toBuffer()
    const pic = await sharp(front).composite([{ input: shade, left: left - 40, top }, { input: cutMan, left, top }]).png().toBuffer().then((b) => sharp(b).modulate({ saturation: 0.92 }).toBuffer())
    await sharp(Buffer.from(svg(W, H, `<rect width="${W}" height="${H}" fill="#fbf6ea"/>${across('開店初日　火鉢居酒屋', 500, 706, 60, '#4a3628', BRUSH)}`))).composite([{ input: pic, left: 48, top: 48 }]).png().toFile(join(OUT, 'photo.png'))
    console.log('photo')
  },
}

/** the chest's lining: indigo cotton, twelve squares by seven sewn on it in running stitch (刺し子), cream thread; how it's raised, grey (`h`); and the
 * same in green, the safe's (item 2013) */
DECALS.cloth = () => lining('cloth', [36, 58, 98])
DECALS.baize = () => lining('baize', [38, 74, 60])
async function lining(name, dye) {
  const S = 128, W = 12 * S, H = 7 * S, col = Buffer.alloc(W * H * 3), up = Buffer.alloc(W * H * 3)
  let seed = 1979
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  // (the dye taken a little unevenly: broad soft patches; each thread of the weave its own shade)
  const warp = Float32Array.from({ length: W }, () => rnd() - 0.5), weft = Float32Array.from({ length: H }, () => rnd() - 0.5)
  const G = 14, soft = Array.from({ length: (G + 2) * (G + 2) }, () => rnd() - 0.5)
  const patch = (x, y) => { const u = (x / W) * G, v = (y / H) * G, i = Math.floor(u), j = Math.floor(v), f = (t) => t * t * (3 - 2 * t), a = f(u - i), b = f(v - j), g = (p, q) => soft[q * (G + 2) + p]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b }
  // (along every line of the squares, six stitches to a side, none over a crossing; each a little off, as a hand sews)
  const st = new Float32Array(W * H)
  const stitch = (x0, y0, x1, y1) => {
    const n = 40, r = 2.5
    for (let k = 0; k <= n; k++) {
      const t = k / n, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t, w = r * (0.72 + 0.28 * Math.sin(Math.PI * t))
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
        if (d < w + 0.6) st[y * W + x] = Math.max(st[y * W + x], Math.min(1, w + 0.6 - d) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (d / (w + 0.6)) ** 2))))
      }
    }
  }
  const N = 6, jig = () => (rnd() - 0.5) * 1.6
  for (let i = 0; i <= 12; i++) for (let j = 0; j < 7; j++) for (let k = 0; k < N; k++) { const x = Math.min(W - 4, Math.max(4, i * S)), a = j * S + ((k + 0.5) / N) * S; stitch(x + jig(), a - 6.4, x + jig(), a + 6.4) }
  for (let j = 0; j <= 7; j++) for (let i = 0; i < 12; i++) for (let k = 0; k < N; k++) { const y = Math.min(H - 4, Math.max(4, j * S)), a = i * S + ((k + 0.5) / N) * S; stitch(a - 6.4, y + jig(), a + 6.4, y + jig()) }
  // (bare at its very edge: past it, under the boards, the edge's own dots go on)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 2 || y < 2 || x > W - 3 || y > H - 3) st[y * W + x] = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, over = ((x >> 1) + (y >> 1)) & 1, t = 1 + (over ? warp[x] : weft[y]) * 0.2 + patch(x, y) * 0.3 + (over ? 0.05 : -0.05), s = st[i]
    // (the cloth drawn in a little either side of a stitch)
    const base = dye.map((v) => v * t), thread = [236, 224, 196]
    for (let c = 0; c < 3; c++) { col[i * 3 + c] = Math.max(0, Math.min(255, Math.round(base[c] * (1 - Math.min(1, s * 1.5)) + thread[c] * (0.82 + 0.18 * s) * Math.min(1, s * 1.5)))); up[i * 3 + c] = Math.round(110 + (over ? 7 : -7) + (over ? warp[x] : weft[y]) * 14 + s * 120) }
  }
  const raw = { raw: { width: W, height: H, channels: 3 } }
  await sharp(col, raw).png().toFile(join(OUT, `${name}.png`))
  await sharp(up, raw).png().toFile(join(OUT, `${name}_h.png`))
  console.log(name)
}

if (MODE === 'decals') {
  const only = process.argv.slice(3)
  for (const [k, f] of Object.entries(DECALS)) if (!only.length || only.includes(k)) await f()
}

// (item 2013: the safe seen into, on its own: none of the chest's things made again for it)
if (MODE === 'safe') await sharp(join(SHOTS, 'safe.webp')).resize(1344).webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(join(ROOT, 'public', 'textures', 'safe-box.webp'))

// ---------------------------------------------------------------- the renders on one picture
/** a render inked as the shop's things are: a line round it, and finer ones where its faces turn or one stands before another (its `-line` picture: which way
 * each point faces, red and green, and how far off it is, blue) */
async function inked(id, to = TO) {
  const pic = await sharp(join(SHOTS, `${id}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const ln = await sharp(join(SHOTS, `${id}-line.webp`)).ensureAlpha().raw().toBuffer()
  const { width: w, height: h } = pic.info, a = pic.data, n = w * h
  const solid = new Float32Array(n), line = new Float32Array(n)
  for (let i = 0; i < n; i++) solid[i] = ln[i * 4 + 3] / 255
  // (its edge: a soft ring a few dots either side of it)
  const mask = Buffer.from(Uint8Array.from(solid, (v) => Math.round(v * 255))), blurred = (r) => sharp(mask, { raw: { width: w, height: h, channels: 1 } }).blur(r).extractChannel(0).raw().toBuffer()
  // (a thread or a wire, all edge, keeps its own colour: inked the less the thinner it is)
  const soft = await blurred(2.6), wide = await blurred(7)
  const at = (x, y, c) => ln[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4 + c]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, e = soft[i] / 255
    const rim = Math.min(1, Math.max(0, 1 - Math.abs(e - 0.46) / 0.36) * 1.7) * Math.min(1, 0.4 + Math.max(0, wide[i] / 255 - 0.1) * 3)
    let turn = 0, far = 0
    if (solid[i] > 0.9) {
      const d = 2
      for (const [p, q] of [[d, 0], [0, d], [d, d], [d, -d]]) {
        turn = Math.max(turn, Math.hypot(at(x + p, y + q, 0) - at(x - p, y - q, 0), at(x + p, y + q, 1) - at(x - p, y - q, 1)))
        far = Math.max(far, Math.abs(at(x + p, y + q, 2) - at(x - p, y - q, 2)))
      }
    }
    const inner = Math.max(Math.min(1, Math.max(0, (turn - 78) / 60)) * 0.5, Math.min(1, Math.max(0, (far - 30) / 34)) * 0.72)
    line[i] = Math.max(rim, solid[i] > 0.9 ? inner : 0)
  }
  // (laid over it: the ink's brown black, not quite covering)
  const out = Buffer.alloc(n * 4), INKED = [32, 20, 13]
  for (let i = 0; i < n; i++) {
    const k = line[i] * 0.88, b = a[i * 4 + 3] / 255, o = k + b * (1 - k)
    for (let c = 0; c < 3; c++) out[i * 4 + c] = o ? Math.round((INKED[c] * k + a[i * 4 + c] * b * (1 - k)) / o) : 0
    out[i * 4 + 3] = Math.round(o * 255)
  }
  return { buf: await sharp(out, { raw: { width: w, height: h, channels: 4 } }).resize(Math.round((w / FROM) * to), Math.round((h / FROM) * to), { kernel: 'lanczos3' }).png().toBuffer(), w: w / FROM, h: h / FROM }
}
/** each its place on the page, the biggest first, the first way round that takes them all */
function packed(things) {
  const page = Array.from({ length: SIDE }, () => Array(SIDE).fill(null)), at = {}
  const order = [...things].sort((a, b) => b.w * b.h - a.w * a.h || b.h - a.h || (a.id < b.id ? -1 : 1))
  const free = (x, y, t) => { for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) if (page[y + j]?.[x + i] !== null) return false; return true }
  const put = (x, y, t, v) => { for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) page[y + j][x + i] = v }
  let tries = 0
  const go = (k) => {
    if (k === order.length) return true
    if (++tries > 4e6) return false
    const t = order[k]
    for (let y = 0; y + t.h <= SIDE; y++) for (let x = 0; x + t.w <= SIDE; x++) {
      if (!free(x, y, t)) continue
      put(x, y, t, t.id); at[t.id] = [x, y]
      if (go(k + 1)) return true
      put(x, y, t, null)
    }
    return false
  }
  if (!go(0)) throw new Error('no room on the page')
  return at
}
if (MODE === 'pack') {
  const { readdirSync } = await import('node:fs'), { createHash } = await import('node:crypto')
  const to = process.argv[3], ids = readdirSync(SHOTS).filter((f) => f.endsWith('-line.webp')).map((f) => f.slice(0, -10)).filter((id) => id !== 'owner').sort()
  const things = []
  for (const id of ids) things.push({ id, ...await inked(id) })
  const at = packed(things), dir = to ?? join(ROOT, 'public', 'textures')
  // (each told of with its own mark, so a changed one's fetched anew)
  const file = (name) => `textures/${name}?v=${createHash('sha1').update(readFileSync(join(dir, name))).digest('hex').slice(0, 8)}`
  await sharp({ create: { width: SIDE * TO, height: SIDE * TO, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(things.map((t) => ({ input: t.buf, left: at[t.id][0] * TO, top: at[t.id][1] * TO })))
    .webp({ quality: 88, alphaQuality: 92, effort: 6, smartSubsample: true }).toFile(join(dir, 'treasures.webp'))
  await sharp(join(SHOTS, 'chest.webp')).resize(1344).webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(join(dir, 'treasure-chest.webp'))
  const rows = things.map((t) => `  ${t.id}: [${at[t.id].join(', ')}],`).join('\n')
  writeFileSync(to ? join(to, 'treasureSheet.ts') : join(ROOT, 'src', 'ui', 'art', 'treasureSheet.ts'), `// Made by scripts/treasure-art.mjs (pack): the chest seen into (its picture so many of its own squares wide and high, its lining's top left corner that far in: blender/
// treasures.py's print), and the picture of all that's kept in it, \`side\` squares by \`side\`: where each is on it, in squares from its top left.
export const CHEST_PIC = { file: '${file('treasure-chest.webp')}', wide: 14.9085, high: 9.6315, x: 1.4543, y: 1.4445 }
export const TREASURE_SHEET = { file: '${file('treasures.webp')}', side: ${SIDE} }
export const SHEET_AT = {\n${rows}\n} as const\n`)
  console.log(ids.length, 'things packed')
}
