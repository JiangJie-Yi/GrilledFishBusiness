// The till tablet's app as it's painted (item 1543, the owner's 「畫面可以再細緻些，細節要做到。」 over a shot of it: each menu card a flat colour
// and a white oval, the order its words alone): an iPad till app finished as a real one is, in the system's own look (its greys, its blue, red
// and green, rounded cards, hairlines). A header with the shop's mark and name, the screen's title, who's on the till and the queue waiting to
// pay; the categories and a search field; the menu as cards, each with a drawn picture of its dish, a tag where it has one and its price;
// down the right the order, each line with its dish's picture, its unit price and a - n + stepper, the sums with the tax in them, how it's
// paid and the pay button. Only canvas drawing here, no three and no React: till/Ipad paints it onto the screen's texture and works its
// touches through posHit. What never changes is painted once as the module loads (every dish's picture, each card whole with its shadow,
// the app's frame); a repaint lays those down and writes only what changes.
import type { Lang } from '@/data/i18n'
import { dateAt, hhmm, type Clock } from '@/game/world/clock'
import { drawGlyph } from '@/ui/art/glyphs'
import { money } from '@/data/currency'

type G = CanvasRenderingContext2D
/** the screen's own proportions (2752 x 2064, 4:3) */
export const W = 1024, H = 768
const SANS = '-apple-system, "SF Pro Text", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", "Segoe UI", sans-serif'
/** the system's colours: its blue, red, green and orange; the label's three greys, the hairline, the grouped ground and a field's fill */
const BLUE = '#007aff', RED = '#ff3b30', GREEN = '#34c759', ORANGE = '#ff9500'
/** what's behind a sheet dimmed by (both sheets', the status bar's too) */
const SHEET_DIM = 'rgba(0,0,0,0.35)'
const INK = '#000', INK2 = '#6c6c70', INK3 = '#8e8e93', HAIR = '#e5e5ea', GROUND = '#f2f2f7', FIELD = '#e3e3e8'
const TAU = Math.PI * 2

/** a dish's tag on its card: the shop's favourites, what it recommends, what's in season now (winter's mackerel) */
type Tag = '' | '人気' | 'おすすめ' | '旬'
const TAG_INK: Record<Exclude<Tag, ''>, string> = { 人気: RED, おすすめ: ORANGE, 旬: GREEN }
/** the menu: name, price, its tab (1 焼き物, 2 飲み物, 3 定食, 4 小鉢; tab 0 shows all), the ground of its picture and its tag */
export type Dish = { name: string; price: number; tab: number; tint: string; tag: Tag }
export const ITEMS: readonly Dish[] = [
  { name: '鮎の塩焼き', price: 420, tab: 1, tint: '#f6ead5', tag: '人気' },
  { name: '秋刀魚', price: 380, tab: 1, tint: '#e1eaf5', tag: '' },
  { name: '鯖の塩焼き', price: 400, tab: 1, tint: '#dfeee7', tag: '旬' },
  { name: '焼きおにぎり', price: 160, tab: 1, tint: '#f5ecd6', tag: 'おすすめ' },
  { name: 'ししとう', price: 120, tab: 1, tint: '#e4f1d9', tag: '' },
  { name: 'エリンギ', price: 140, tab: 1, tint: '#f0e9df', tag: '' },
  { name: '生ビール', price: 180, tab: 2, tint: '#fbf0cd', tag: '人気' },
  { name: '烏龍茶', price: 120, tab: 2, tint: '#f2e5d6', tag: '' },
  { name: '鮎定食', price: 1200, tab: 3, tint: '#f6e8da', tag: 'おすすめ' },
  { name: '秋刀魚定食', price: 1100, tab: 3, tint: '#e6e8f4', tag: '' },
  { name: '味噌汁', price: 150, tab: 4, tint: '#f5e7d7', tag: '' },
  { name: '枝豆', price: 300, tab: 4, tint: '#e2f0dc', tag: '' },
]
export const TABS = ['すべて', '焼き物', '飲み物', '定食', '小鉢']
/** how it's paid: the segmented control over the pay button */
export const METHODS = ['現金', 'カード', 'QRコード']
export const shown = (tab: number) => ITEMS.filter((it) => tab === 0 || it.tab === tab)
/** the order's lines, as they were first added: the dish, how many, what they come to */
export const orderLines = (order: ReadonlyMap<string, number>) => [...order].filter(([, n]) => n > 0)
  .map(([name, n]) => [name, n, n * (ITEMS.find((i) => i.name === name)?.price ?? 0)] as [string, number, number])
export const orderTotal = (order: ReadonlyMap<string, number>) => orderLines(order).reduce((a, o) => a + o[2], 0)
// (item 1738: in the currency shown, its symbol and figure; it was the books' NT$ figure under a yen sign)
const yen = (n: number) => money(n)

/** the layout's measures (an 8-point grid, 20 in from the sides), shared by the drawing and the touches. The status bar's strip at the top
 * is all its own (it's drawn again alone as the minute turns); the header under it; the menu down the left, the order panel down the right */
export const STATUS_H = 29
const HEAD_Y = STATUS_H, HEAD_H = 58
export const TAB = { x: 20, y: 100, w: 432, h: 36 }
const SEARCH = { x: 464, y: 100, w: 212, h: 36 }
/** the menu's cards, four along and three down (the picture `pic` high); the cashier's touches in guestbar/register land on them */
export const CARD = { x: 20, y: 148, w: 155, h: 188, gx: 12, gy: 12, pic: 110 }
export const PANEL = { x: 692, y: 100, w: 312, h: 636 }
const PL = PANEL.x + 16, PR = PANEL.x + PANEL.w - 16
/** the order's lines: from `y`, `h` each, `rows` of them (more, and the first row says how many more there are above) */
export const LIST = { y: 190, h: 62, rows: 5 }
/** a line's stepper: from its right, `dy` down its line */
export const STEP = { w: 92, h: 28, dy: 30 }
export const METHOD = { x: PL, y: 616, w: PR - PL, h: 36 }
export const PAY = { x: PL, y: 664, w: PR - PL, h: 56 }
/** the home indicator, and the strip along the foot it's touched in */
const HOME_Y = H - 26

/** the counter seat on an order and how many are at it (made up from its number: the app is the till's, not the seats') */
const seatOf = (n: number) => `カウンター ${1 + ((n * 5) % 8)}`
const guestsOf = (n: number) => 1 + ((n * 7) % 4)
/** which of the order's lines the list shows: all, or the last `rows - 1` under a row saying how many are above them */
export function listWindow(n: number) {
  return n <= LIST.rows ? { first: 0, more: 0 } : { first: n - (LIST.rows - 1), more: n - (LIST.rows - 1) }
}

// ---- small paint tools ----
const paint = (g: G, ink: string | CanvasGradient) => { g.fillStyle = ink; g.fill() }
const oval = (g: G, x: number, y: number, rx: number, ry: number, ink: string | CanvasGradient, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); paint(g, ink) }
const slab = (g: G, x: number, y: number, w: number, h: number, r: number | number[], ink: string | CanvasGradient) => { g.beginPath(); g.roundRect(x, y, w, h, r); paint(g, ink) }
const line = (g: G, ink: string, width: number) => { g.strokeStyle = ink; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke() }
const say = (g: G, text: string, x: number, y: number, font: string, ink: string, align: CanvasTextAlign = 'left') => {
  g.font = `${font} ${SANS}`; g.fillStyle = ink; g.textAlign = align; g.fillText(text, x, y)
}
/** a soft shadow on the ground under something, `rx` by `ry` */
function shade(g: G, x: number, y: number, rx: number, ry: number, a = 0.17) {
  g.save()
  g.translate(x, y)
  g.scale(1, ry / rx)
  const k = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  k.addColorStop(0, `rgba(70,45,20,${a})`); k.addColorStop(0.6, `rgba(70,45,20,${a * 0.55})`); k.addColorStop(1, 'rgba(70,45,20,0)')
  oval(g, 0, 0, rx, rx, k)
  g.restore()
}
/** a long plate seen from the diner's side: its top, its edge under it, a painted line round its rim */
function plate(g: G, x: number, y: number, w: number, h: number, top: string, edge: string, rim: string | null, r = 12) {
  slab(g, x, y + 5, w, h, r, edge)
  slab(g, x, y, w, h, r, top)
  // (the well a shade deeper than the rim)
  slab(g, x + 7, y + 6, w - 14, h - 11, r - 5, 'rgba(120,100,70,0.05)')
  if (rim) { g.beginPath(); g.roundRect(x + 4, y + 3.5, w - 8, h - 7, r - 3); line(g, rim, 1.4) }
}
/** a round plate or a bowl's mouth, its edge under it */
function dish(g: G, x: number, y: number, rx: number, ry: number, top: string, edge: string, rim: string | null) {
  oval(g, x, y + 4, rx, ry, edge)
  oval(g, x, y, rx, ry, top)
  oval(g, x, y + 1.5, rx - 8, ry - 4, 'rgba(120,100,70,0.06)')
  if (rim) { g.beginPath(); g.ellipse(x, y, rx - 3.5, ry - 2.5, 0, 0, TAU); line(g, rim, 1.3) }
}

/** a grilled fish lying head to the left (its snout at (x, y), `l` long, `h` deep at its deepest): its back, its silver side, its belly, the
 * grill's marks across it, its fins (crusted white with salt, as an ayu is grilled), the eye gone white */
type Fish = { back: string; side: string; belly: string; fin: string; marks: number; salt?: boolean; beak?: string; spot?: string }
function fish(g: G, x: number, y: number, l: number, h: number, f: Fish) {
  g.save()
  g.translate(x, y)
  const body = new Path2D()
  body.moveTo(0, 0.02 * h)
  body.bezierCurveTo(0.02 * l, -0.32 * h, 0.12 * l, -0.5 * h, 0.3 * l, -0.5 * h)
  body.bezierCurveTo(0.5 * l, -0.5 * h, 0.68 * l, -0.33 * h, 0.82 * l, -0.1 * h)
  body.lineTo(0.82 * l, 0.1 * h)
  body.bezierCurveTo(0.68 * l, 0.33 * h, 0.5 * l, 0.5 * h, 0.3 * l, 0.48 * h)
  body.bezierCurveTo(0.12 * l, 0.46 * h, 0.02 * l, 0.3 * h, 0, 0.02 * h)
  body.closePath()
  const tail = new Path2D()
  tail.moveTo(0.78 * l, -0.07 * h)
  tail.quadraticCurveTo(0.9 * l, -0.28 * h, l, -0.55 * h)
  tail.quadraticCurveTo(0.92 * l, 0, l, 0.55 * h)
  tail.quadraticCurveTo(0.9 * l, 0.28 * h, 0.78 * l, 0.07 * h)
  tail.closePath()
  const dorsal = new Path2D()
  dorsal.moveTo(0.34 * l, -0.46 * h)
  dorsal.quadraticCurveTo(0.4 * l, -0.86 * h, 0.53 * l, -0.7 * h)
  dorsal.lineTo(0.56 * l, -0.4 * h)
  dorsal.closePath()
  g.fillStyle = f.fin
  g.fill(tail)
  g.fill(dorsal)
  if (f.salt) {
    // (the salt crusted white along the fins' and the tail's edges)
    g.save(); g.clip(tail); g.lineWidth = 0.22 * h; g.strokeStyle = '#fbfaf4'; g.stroke(tail); g.restore()
    g.save(); g.clip(dorsal); g.lineWidth = 0.26 * h; g.strokeStyle = '#fbfaf4'; g.stroke(dorsal); g.restore()
  }
  g.lineWidth = 1; g.strokeStyle = 'rgba(60,50,30,0.3)'; g.stroke(tail)
  g.fillStyle = f.side
  g.fill(body)
  g.save()
  g.clip(body)
  g.beginPath(); g.moveTo(-1, -0.04 * h); g.bezierCurveTo(0.3 * l, -0.2 * h, 0.6 * l, -0.12 * h, 0.9 * l, -0.02 * h); g.lineTo(0.9 * l, -h); g.lineTo(-1, -h); paint(g, f.back)
  g.beginPath(); g.moveTo(-1, 0.18 * h); g.bezierCurveTo(0.3 * l, 0.14 * h, 0.6 * l, 0.15 * h, 0.9 * l, 0.05 * h); g.lineTo(0.9 * l, h); g.lineTo(-1, h); paint(g, f.belly)
  if (f.spot) oval(g, 0.27 * l, -0.06 * h, 0.06 * l, 0.11 * h, f.spot)
  // (browned where the fire was nearest: the head, the back's ridge; then the grill's marks)
  oval(g, 0.1 * l, -0.05 * h, 0.12 * l, 0.5 * h, 'rgba(120,70,25,0.16)')
  oval(g, 0.5 * l, -0.48 * h, 0.34 * l, 0.16 * h, 'rgba(90,50,20,0.2)')
  g.strokeStyle = 'rgba(80,40,14,0.55)'
  g.lineWidth = Math.max(1.6, 0.15 * h)
  g.lineCap = 'round'
  for (let i = 0; i < f.marks; i++) {
    const mx = (0.27 + (0.46 * i) / Math.max(1, f.marks - 1)) * l
    g.beginPath(); g.moveTo(mx + 0.32 * h, -0.62 * h); g.lineTo(mx - 0.32 * h, 0.62 * h); g.stroke()
  }
  // (a sheen along the side)
  g.beginPath(); g.moveTo(0.26 * l, 0.06 * h); g.bezierCurveTo(0.45 * l, 0.02 * h, 0.62 * l, 0.03 * h, 0.76 * l, 0); line(g, 'rgba(255,255,255,0.4)', Math.max(1, 0.07 * h))
  g.restore()
  g.lineWidth = 1; g.strokeStyle = 'rgba(60,50,30,0.3)'; g.stroke(body)
  // (the gill's edge, the pectoral fin behind it, the eye gone white in the cooking, the mouth)
  g.beginPath(); g.moveTo(0.2 * l, -0.42 * h); g.quadraticCurveTo(0.245 * l, 0, 0.19 * l, 0.4 * h); line(g, 'rgba(60,35,15,0.38)', Math.max(1, 0.06 * h))
  g.beginPath(); g.moveTo(0.23 * l, 0.08 * h); g.quadraticCurveTo(0.3 * l, 0.12 * h, 0.33 * l, 0.3 * h); g.quadraticCurveTo(0.27 * l, 0.28 * h, 0.23 * l, 0.16 * h); g.closePath()
  paint(g, f.salt ? 'rgba(255,255,253,0.85)' : f.fin)
  oval(g, 0.085 * l, -0.07 * h, 0.12 * h, 0.12 * h, '#f5f1e8')
  oval(g, 0.085 * l, -0.07 * h, 0.055 * h, 0.055 * h, '#57504a')
  g.beginPath(); g.moveTo(0.005 * l, 0.06 * h); g.lineTo(0.05 * l, 0.1 * h); line(g, 'rgba(60,35,15,0.45)', Math.max(0.8, 0.04 * h))
  if (f.beak) { g.beginPath(); g.moveTo(-0.025 * l, 0.06 * h); g.lineTo(0.04 * l, -0.06 * h); g.lineTo(0.05 * l, 0.16 * h); g.closePath(); paint(g, f.beak) }
  g.restore()
}
const AYU: Fish = { back: '#66704f', side: '#a8a684', belly: '#f2ead5', fin: '#8b8866', marks: 4, salt: true, spot: '#e4c15a' }
const SANMA: Fish = { back: '#384862', side: '#b2bfcd', belly: '#eff2f5', fin: '#566179', marks: 6, beak: '#e6b53a' }

/** grated daikon in a little heap, a drop of soy on it */
function daikon(g: G, x: number, y: number, s = 1) {
  g.beginPath()
  g.moveTo(x - 13 * s, y + 5 * s)
  g.bezierCurveTo(x - 13 * s, y - 4 * s, x - 6 * s, y - 9 * s, x, y - 9 * s)
  g.bezierCurveTo(x + 7 * s, y - 9 * s, x + 13 * s, y - 4 * s, x + 13 * s, y + 5 * s)
  g.closePath()
  paint(g, '#fbfaf5')
  oval(g, x + 2 * s, y + 3 * s, 10 * s, 3 * s, 'rgba(150,140,120,0.18)')
  for (const [dx, dy] of [[-6, -1], [-1, -5], [4, -1], [7, 2], [-3, 2]]) oval(g, x + dx * s, y + dy * s, 1.4 * s, 0.6 * s, 'rgba(140,130,110,0.35)')
  oval(g, x + 1 * s, y - 6 * s, 3.4 * s, 2 * s, '#6c3c1c')
  oval(g, x + 0.2 * s, y - 6.6 * s, 1.1 * s, 0.6 * s, 'rgba(255,255,255,0.6)')
}
/** half a sudachi, cut face up */
function sudachi(g: G, x: number, y: number, r: number) {
  oval(g, x, y + 1.5, r, r * 0.62, '#4f8a26')
  oval(g, x, y, r, r * 0.62, '#62a02f')
  oval(g, x, y, r * 0.8, r * 0.48, '#e3ec9a')
  g.strokeStyle = '#c4d66e'; g.lineWidth = 0.9
  for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.46); g.stroke() }
}
/** a pickled ginger shoot (hajikami), lying from its pink foot to its tip */
function ginger(g: G, x0: number, y0: number, x1: number, y1: number) {
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); line(g, '#eef0cf', 3.4)
  const mx = x0 + (x1 - x0) * 0.32, my = y0 + (y1 - y0) * 0.32
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx, my); line(g, '#e4567a', 3.6)
  oval(g, x0, y0, 3.6, 2.8, '#d9406a', Math.atan2(y1 - y0, x1 - x0))
  g.beginPath(); g.moveTo(mx, my); g.lineTo(x1, y1); line(g, 'rgba(255,255,255,0.35)', 1)
}
/** a lemon wedge on a shiso leaf */
function lemon(g: G, x: number, y: number) {
  g.save(); g.translate(x, y); g.rotate(-0.5)
  g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(0, -13, 17, 0); g.quadraticCurveTo(0, 13, -17, 0); paint(g, '#4c8c35')
  g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(0, -13, 17, 0); g.closePath(); paint(g, '#5e9f44')
  g.beginPath(); g.moveTo(-15, 0); g.lineTo(15, 0); line(g, '#3f7a2c', 0.9)
  g.restore()
  g.beginPath(); g.moveTo(x - 10, y + 2); g.quadraticCurveTo(x, y - 12, x + 10, y + 2); g.closePath(); paint(g, '#f2c62e')
  g.beginPath(); g.moveTo(x - 8, y + 1); g.quadraticCurveTo(x, y - 9, x + 8, y + 1); g.closePath(); paint(g, '#fbe684')
  g.strokeStyle = '#efcf55'; g.lineWidth = 0.8
  for (const k of [-4, 0, 4]) { g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x + k, y - 5); g.stroke() }
}

// ---- the dishes' pictures, each in its card's picture (CARD.w by CARD.pic) ----
function ayu(g: G) {
  shade(g, 78, 90, 68, 9)
  plate(g, 9, 47, 137, 38, '#fdfbf6', '#d9d1c2', '#4a66a0')
  fish(g, 17, 65, 114, 25, AYU)
  ginger(g, 104, 82, 143, 73)
}
function sanma(g: G) {
  shade(g, 78, 90, 70, 9)
  plate(g, 6, 49, 143, 36, '#fbfcfd', '#c6ceda', '#8fa3bf')
  fish(g, 9, 63, 130, 15, SANMA)
  sudachi(g, 97, 80, 7)
  daikon(g, 120, 78)
}
function saba(g: G) {
  shade(g, 78, 91, 64, 9)
  plate(g, 14, 44, 127, 44, '#fefdfa', '#d8d2c6', null, 11)
  // (the fillet: its cooked side under it, its skin up with the mackerel's dark waves, charred along its edge)
  const fil = new Path2D()
  fil.moveTo(28, 57)
  fil.bezierCurveTo(52, 50, 88, 48, 110, 50)
  fil.bezierCurveTo(120, 51, 122, 62, 118, 68)
  fil.bezierCurveTo(112, 77, 80, 80, 40, 80)
  fil.bezierCurveTo(30, 80, 24, 74, 24, 67)
  fil.bezierCurveTo(24, 62, 25, 59, 28, 57)
  fil.closePath()
  g.save(); g.translate(0, 4); g.fillStyle = '#e6cfa6'; g.fill(fil); g.restore()
  g.fillStyle = '#7d9d95'
  g.fill(fil)
  g.save()
  g.clip(fil)
  g.beginPath(); g.moveTo(20, 70); g.bezierCurveTo(50, 72, 90, 70, 125, 62); g.lineTo(125, 90); g.lineTo(20, 90); paint(g, '#e3e8e4')
  g.strokeStyle = 'rgba(30,58,56,0.85)'; g.lineWidth = 1.7; g.lineCap = 'round'
  for (let k = 0; k < 5; k++) {
    g.beginPath()
    for (let x = 24; x <= 122; x += 3) { const y = 53 + k * 3.6 + Math.sin(x / 4.2 + k * 1.7) * 1.6 + (x - 24) * -0.02; if (x === 24) g.moveTo(x, y); else g.lineTo(x, y) }
    g.stroke()
  }
  oval(g, 70, 54, 46, 6, 'rgba(255,255,255,0.22)')
  for (const [cx, cy, r] of [[34, 62, 9], [64, 52, 8], [102, 55, 9], [114, 66, 7]] as const) oval(g, cx, cy, r, r * 0.7, 'rgba(95,55,22,0.35)')
  g.strokeStyle = 'rgba(70,36,12,0.55)'; g.lineWidth = 3.2
  for (const mx of [48, 72, 96]) { g.beginPath(); g.moveTo(mx + 9, 46); g.lineTo(mx - 9, 84); g.stroke() }
  g.restore()
  lemon(g, 124, 80)
}
/** a rice ball grilled in soy, a rounded triangle (its foot `w` wide, `h` high, its middle at (x, y)), with a band of nori round its foot */
function riceBall(g: G, x: number, y: number, w: number, h: number, nori: boolean) {
  const tri = new Path2D()
  const t = [x, y - h / 2], a = [x + w / 2, y + h / 2], b = [x - w / 2, y + h / 2]
  tri.moveTo((t[0] + b[0]) / 2, (t[1] + b[1]) / 2)
  tri.arcTo(t[0], t[1], a[0], a[1], 11)
  tri.arcTo(a[0], a[1], b[0], b[1], 9)
  tri.arcTo(b[0], b[1], t[0], t[1], 9)
  tri.closePath()
  g.save()
  g.translate(0, 3); g.fillStyle = '#93592a'; g.fill(tri)
  g.restore()
  const k = g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
  k.addColorStop(0, '#e8b263'); k.addColorStop(1, '#b4692a')
  g.fillStyle = k
  g.fill(tri)
  g.save()
  g.clip(tri)
  // (the rice's grains showing through the glaze, a few charred; the grill's bars; the glaze's shine)
  for (const [dx, dy, r] of [[-0.3, 0.12, 0.5], [0.04, -0.22, -0.3], [0.26, 0.18, 0.9], [-0.1, 0.3, 0.2], [0.14, 0.02, -0.8], [-0.2, -0.04, 1.1], [0.32, 0.36, 0.4],
    [-0.02, 0.14, -0.2], [0.1, -0.1, 0.7], [-0.34, 0.34, -0.6], [0.2, 0.3, 1.4], [-0.06, -0.1, 0.3], [0.0, 0.36, 1]]) {
    oval(g, x + dx * w, y + dy * h, 2.5, 1.25, 'rgba(255,232,182,0.85)', r)
  }
  for (const [dx, dy] of [[-0.22, 0.24], [0.2, -0.02], [0.06, 0.34]]) oval(g, x + dx * w, y + dy * h, 1.6, 1.1, 'rgba(70,35,10,0.6)')
  g.strokeStyle = 'rgba(105,52,16,0.42)'; g.lineWidth = 4; g.lineCap = 'round'
  for (const k2 of [-12, 0, 12]) { g.beginPath(); g.moveTo(x + k2 - 14, y - h / 2); g.lineTo(x + k2 + 14, y + h / 2); g.stroke() }
  oval(g, x - w * 0.12, y - h * 0.1, w * 0.13, h * 0.2, 'rgba(255,240,210,0.38)', -0.5)
  if (nori) {
    g.fillStyle = '#1d2a21'; g.fillRect(x - w, y + h / 2 - 15, w * 2, 16)
    g.fillStyle = 'rgba(120,150,120,0.3)'; g.fillRect(x - w, y + h / 2 - 12.5, w * 2, 1.2); g.fillRect(x - w, y + h / 2 - 6, w * 2, 0.8)
  }
  g.restore()
}
function onigiri(g: G) {
  shade(g, 78, 92, 60, 8)
  // (a bamboo leaf under them)
  g.beginPath(); g.moveTo(10, 88); g.quadraticCurveTo(76, 56, 150, 66); g.quadraticCurveTo(82, 96, 10, 88); paint(g, '#4c9242')
  g.beginPath(); g.moveTo(10, 88); g.quadraticCurveTo(76, 56, 150, 66); g.quadraticCurveTo(80, 74, 10, 88); paint(g, '#68ac57')
  g.beginPath(); g.moveTo(14, 87); g.quadraticCurveTo(80, 74, 146, 66); line(g, '#3d7c36', 1)
  riceBall(g, 58, 56, 52, 46, false)
  riceBall(g, 96, 64, 54, 48, true)
}
/** a shishito pepper lying at (x, y) along `rot`, its stalk to the left */
function pepper(g: G, x: number, y: number, len: number, w: number, rot: number) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  const p = new Path2D()
  p.moveTo(3, -w * 0.45)
  p.bezierCurveTo(len * 0.4, -w * 0.62, len * 0.82, -w * 0.42, len, -w * 0.05)
  p.bezierCurveTo(len * 0.82, w * 0.42, len * 0.4, w * 0.6, 3, w * 0.45)
  p.quadraticCurveTo(-1, 0, 3, -w * 0.45)
  p.closePath()
  g.fillStyle = '#4f9c30'
  g.fill(p)
  g.save()
  g.clip(p)
  g.fillStyle = '#3c7e25'; g.fillRect(0, w * 0.14, len, w)
  // (blistered by the fire: paler puckered skin, browned patches with a few dark flecks)
  for (const [bx, r] of [[0.3, 0.5], [0.58, 0.42], [0.82, 0.34]]) oval(g, bx * len, -w * 0.08, r * w, r * w * 0.6, 'rgba(190,225,140,0.5)')
  for (const [bx, by, r] of [[0.4, 0.05, 0.42], [0.68, -0.1, 0.34], [0.2, 0.12, 0.3]]) oval(g, bx * len, by * w, r * w * 1.4, r * w * 0.55, 'rgba(110,80,30,0.42)', 0.15)
  for (const [bx, by] of [[0.42, 0.1], [0.7, -0.05], [0.56, 0.2], [0.24, 0.05]]) oval(g, bx * len, by * w, 1.3, 0.9, 'rgba(45,35,15,0.6)')
  g.restore()
  g.beginPath(); g.moveTo(6, -w * 0.28); g.bezierCurveTo(len * 0.4, -w * 0.45, len * 0.75, -w * 0.3, len * 0.92, -w * 0.08); line(g, 'rgba(170,222,120,0.85)', 1.6)
  oval(g, 3, 0, 3.4, w * 0.48, '#6f8f2c')
  g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(-5, -1, -9, -5); line(g, '#88a83e', 2.2)
  g.restore()
}
function shishito(g: G) {
  shade(g, 78, 91, 62, 8)
  dish(g, 78, 70, 64, 21, '#fdfcf7', '#d8d2c5', '#89aa63')
  pepper(g, 30, 64, 74, 12, -0.16)
  pepper(g, 38, 73, 78, 12.5, -0.03)
  pepper(g, 33, 81, 70, 11, 0.07)
  // (bonito flakes over them)
  for (const [fx, fy, r] of [[64, 63, 0.5], [86, 69, -0.4], [100, 64, 0.9], [74, 77, 0.2]] as const) { oval(g, fx, fy, 4.2, 2, '#ecd2b0', r); oval(g, fx + 0.8, fy + 0.5, 2.6, 0.9, '#c99d74', r) }
}
/** a slice of king oyster mushroom cut lengthwise and grilled: its long stem to the left, its cap's dome to the right with its brown rim */
function eringiSlice(g: G, x: number, y: number, len: number, rot: number) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  const p = new Path2D()
  p.moveTo(0, -7.5)
  p.lineTo(len * 0.6, -8.5)
  p.bezierCurveTo(len * 0.65, -12, len * 0.74, -12.5, len * 0.86, -12)
  p.bezierCurveTo(len * 0.97, -11, len, -5, len, 0)
  p.bezierCurveTo(len, 5, len * 0.97, 11, len * 0.86, 12)
  p.bezierCurveTo(len * 0.74, 12.5, len * 0.65, 12, len * 0.6, 8.5)
  p.lineTo(0, 7.5)
  p.closePath()
  g.fillStyle = '#f5ead0'
  g.fill(p)
  g.save()
  g.clip(p)
  g.strokeStyle = 'rgba(205,178,128,0.5)'; g.lineWidth = 0.8
  for (const fy of [-3.5, 0, 3.5]) { g.beginPath(); g.moveTo(3, fy); g.lineTo(len * 0.6, fy * 1.25); g.stroke() }
  g.beginPath(); g.moveTo(len * 0.62, -10); g.bezierCurveTo(len * 0.74, -13, len, -11, len, 0); g.bezierCurveTo(len, 11, len * 0.74, 13, len * 0.62, 10); line(g, '#c99a64', 4.5)
  oval(g, len * 0.74, -2, len * 0.1, 5, 'rgba(255,255,255,0.35)')
  g.strokeStyle = 'rgba(150,86,30,0.72)'; g.lineWidth = 3; g.lineCap = 'round'
  for (const k of [0.2, 0.42, 0.66]) { g.beginPath(); g.moveTo(k * len + 5, -14); g.lineTo(k * len - 5, 14); g.stroke() }
  g.restore()
  g.lineWidth = 1; g.strokeStyle = 'rgba(150,108,55,0.7)'; g.stroke(p)
  g.restore()
}
function eringi(g: G) {
  shade(g, 78, 92, 62, 8)
  slab(g, 16, 50, 124, 40, 8, '#211f24')
  slab(g, 16, 45, 124, 40, 8, '#3b3a41')
  slab(g, 21, 49, 114, 32, 6, '#45424a')
  eringiSlice(g, 26, 58, 92, -0.1)
  eringiSlice(g, 30, 74, 90, 0.06)
  // (butter melting on them, soy browning the butter's edge; spring onion)
  slab(g, 66, 57, 15, 11, 3, '#f3d77a')
  slab(g, 66, 55, 15, 11, 3, '#fff1ad')
  oval(g, 70, 57.5, 3, 1.4, 'rgba(255,255,255,0.85)')
  for (const [nx, ny] of [[48, 62], [92, 70], [104, 60], [58, 79], [116, 76], [84, 82]] as const) { g.beginPath(); g.arc(nx, ny, 2.1, 0, TAU); line(g, '#7fbe46', 1.4) }
}
function beer(g: G) {
  // (a little right of the middle: the card's tag is at its top left)
  g.translate(5, 0)
  shade(g, 74, 97, 40, 6)
  // (the mug's handle behind its right side, thick glass)
  g.beginPath(); g.roundRect(90, 41, 28, 42, 13); line(g, 'rgba(206,220,228,0.95)', 7.5)
  g.beginPath(); g.roundRect(90, 41, 28, 42, 13); line(g, 'rgba(255,255,255,0.7)', 2)
  const k = g.createLinearGradient(0, 30, 0, 94)
  k.addColorStop(0, '#f9cb4f'); k.addColorStop(1, '#e7930f')
  slab(g, 42, 29, 56, 66, [5, 5, 10, 10], k)
  slab(g, 42, 86, 56, 9, [0, 0, 10, 10], 'rgba(255,243,210,0.8)')
  for (const [bx, by, r] of [[54, 76, 1.4], [62, 60, 1.1], [70, 82, 1.5], [80, 66, 1.2], [86, 50, 1], [58, 46, 1], [76, 44, 1.3], [66, 70, 0.9], [88, 78, 1.1]] as const) oval(g, bx, by, r, r, 'rgba(255,252,232,0.8)')
  slab(g, 47, 38, 6, 46, 3, 'rgba(255,255,255,0.42)')
  slab(g, 89, 38, 3, 46, 2, 'rgba(255,255,255,0.22)')
  // (the head: a dome of foam over the rim, a little running down the side)
  g.fillStyle = '#efe3c4'
  g.beginPath(); g.roundRect(40, 27, 60, 15, 7); g.fill()
  g.fillStyle = '#fffcf2'
  g.beginPath(); g.roundRect(40, 24, 60, 15, 7); g.fill()
  for (const [fx, fy, r] of [[47, 24, 7], [59, 20, 9], [73, 19, 9.5], [87, 21, 8], [96, 25, 5.5]] as const) { g.beginPath(); g.arc(fx, fy, r, 0, TAU); g.fill() }
  slab(g, 44, 37, 6, 10, 3, '#fffcf2')
  oval(g, 62, 17, 4, 2.2, 'rgba(255,255,255,0.95)')
  g.beginPath(); g.roundRect(42, 29, 56, 66, [5, 5, 10, 10]); line(g, 'rgba(150,110,40,0.28)', 1)
}
function oolong(g: G) {
  oval(g, 78, 94, 36, 8, '#a97b4f')
  oval(g, 78, 92, 36, 8, '#cf9f6c')
  oval(g, 78, 92, 28, 5.5, 'rgba(255,255,255,0.12)')
  const cup = new Path2D()
  cup.moveTo(54, 21); cup.lineTo(102, 21); cup.lineTo(98, 88); cup.quadraticCurveTo(97.5, 93, 92, 93); cup.lineTo(64, 93); cup.quadraticCurveTo(58.5, 93, 58, 88); cup.closePath()
  g.fillStyle = 'rgba(255,255,255,0.4)'
  g.fill(cup)
  g.save()
  g.clip(cup)
  const k = g.createLinearGradient(0, 30, 0, 93)
  k.addColorStop(0, '#c97f34'); k.addColorStop(1, '#8a461a')
  g.fillStyle = k; g.fillRect(50, 31, 60, 70)
  oval(g, 78, 31, 25, 3, '#dc9a52')
  for (const [ix, iy, r] of [[66, 36, 0.3], [84, 38, -0.25], [74, 48, 0.1]] as const) {
    g.save(); g.translate(ix, iy); g.rotate(r)
    slab(g, -8, -7, 16, 14, 3, 'rgba(255,238,215,0.42)')
    g.beginPath(); g.roundRect(-8, -7, 16, 14, 3); line(g, 'rgba(255,255,255,0.75)', 1.1)
    g.restore()
  }
  g.fillStyle = 'rgba(255,255,255,0.36)'; g.fillRect(59, 24, 5, 64)
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(92, 24, 3, 64)
  g.restore()
  g.beginPath(); g.ellipse(78, 21, 24, 2.6, 0, 0, TAU); line(g, 'rgba(255,255,255,0.95)', 1.3)
  g.lineWidth = 1; g.strokeStyle = 'rgba(110,70,40,0.3)'; g.stroke(cup)
}
/** a rice bowl heaped up, an indigo band round it, at its mouth's middle */
function riceBowl(g: G, x: number, y: number, s: number) {
  g.beginPath(); g.moveTo(x - 16 * s, y); g.bezierCurveTo(x - 15 * s, y + 13 * s, x + 15 * s, y + 13 * s, x + 16 * s, y); g.closePath(); paint(g, '#f3f0e8')
  g.beginPath(); g.moveTo(x - 15.5 * s, y + 3 * s); g.bezierCurveTo(x - 13 * s, y + 7 * s, x + 13 * s, y + 7 * s, x + 15.5 * s, y + 3 * s); line(g, '#3d5c9c', 2.2 * s)
  oval(g, x, y + 12 * s, 6 * s, 1.6 * s, '#d9d3c6')
  g.beginPath(); g.moveTo(x - 16 * s, y); g.bezierCurveTo(x - 14 * s, y - 13 * s, x + 14 * s, y - 13 * s, x + 16 * s, y); g.closePath(); paint(g, '#fffefa')
  oval(g, x - 4 * s, y - 6 * s, 5 * s, 2.6 * s, 'rgba(255,255,255,0.9)')
  for (const [dx, dy] of [[-8, -2], [3, -4], [8, -1], [-2, -8]]) oval(g, x + dx * s, y + dy * s, 1.6 * s, 0.8 * s, 'rgba(200,190,170,0.5)', 0.4)
}
/** a lacquered soup bowl, red, its soup (miso) at its mouth with spring onion in it */
function soupBowl(g: G, x: number, y: number, s: number) {
  g.beginPath(); g.moveTo(x - 17 * s, y); g.bezierCurveTo(x - 16 * s, y + 15 * s, x + 16 * s, y + 15 * s, x + 17 * s, y); g.closePath(); paint(g, '#a8302a')
  g.beginPath(); g.moveTo(x + 4 * s, y + 1 * s); g.bezierCurveTo(x + 13 * s, y + 3 * s, x + 14 * s, y + 9 * s, x + 9 * s, y + 12 * s); g.lineTo(x + 16 * s, y + 2 * s); g.closePath(); paint(g, 'rgba(70,10,8,0.35)')
  g.beginPath(); g.moveTo(x - 13 * s, y + 4 * s); g.quadraticCurveTo(x - 11 * s, y + 10 * s, x - 5 * s, y + 12 * s); line(g, 'rgba(255,190,170,0.5)', 1.6 * s)
  oval(g, x, y, 17 * s, 4.6 * s, '#2c1210')
  oval(g, x, y + 0.4 * s, 15 * s, 3.6 * s, '#c48a4c')
  oval(g, x - 3 * s, y - 0.4 * s, 7 * s, 1.6 * s, 'rgba(230,180,120,0.6)')
  for (const [dx, dy] of [[-6, 0.5], [3, -0.5], [8, 1]]) oval(g, x + dx * s, y + dy * s, 1.6 * s, 0.7 * s, '#86bf52')
}
/** a set meal on its tray: the grilled fish at the back on its plate, pickles beside it; rice and miso soup at the front; chopsticks */
function setMeal(g: G, kind: 'ayu' | 'sanma') {
  shade(g, 78, 99, 74, 7)
  const top = kind === 'ayu' ? '#c99258' : '#2f2a29', edge = kind === 'ayu' ? '#a06b37' : '#171413', rim = kind === 'ayu' ? '#b37b42' : '#8f2b22'
  slab(g, 4, 41, 147, 58, 7, edge)
  slab(g, 4, 36, 147, 58, 7, top)
  g.beginPath(); g.roundRect(8, 39.5, 139, 51, 5); line(g, rim, 2)
  plate(g, 14, 40, 98, 22, '#fdfbf6', '#d6cebf', kind === 'ayu' ? '#4a66a0' : '#8fa3bf', 8)
  if (kind === 'ayu') fish(g, 20, 50, 82, 15, AYU)
  else { fish(g, 18, 50, 90, 10, SANMA); daikon(g, 96, 56, 0.55) }
  // (takuan pickles on a little square dish)
  slab(g, 118, 44, 26, 16, 4, '#d4cdbf'); slab(g, 118, 42, 26, 16, 4, '#f6f2ea')
  for (const [px, py] of [[124, 49], [131, 51], [137, 48]] as const) oval(g, px, py, 4.2, 3, '#f0cf3c')
  riceBowl(g, 42, 74, 1.05)
  soupBowl(g, 108, 72, 1.05)
  // (the chopsticks along the front, on their rest)
  g.beginPath(); g.moveTo(24, 91); g.lineTo(130, 88); line(g, '#6b4426', 2)
  g.beginPath(); g.moveTo(24, 93.5); g.lineTo(130, 90.5); line(g, '#7d5232', 2)
}
function miso(g: G) {
  shade(g, 78, 97, 48, 7)
  const x = 78, y = 56
  // (the bowl: red lacquer, its foot, its shade on the right and the light on its left)
  g.beginPath(); g.moveTo(x - 45, y); g.bezierCurveTo(x - 43, y + 40, x + 43, y + 40, x + 45, y); g.closePath(); paint(g, '#a8302a')
  g.beginPath(); g.moveTo(x + 12, y + 2); g.bezierCurveTo(x + 36, y + 8, x + 38, y + 24, x + 24, y + 32); g.lineTo(x + 43, y + 6); g.closePath(); paint(g, 'rgba(70,10,8,0.33)')
  g.beginPath(); g.moveTo(x - 36, y + 10); g.quadraticCurveTo(x - 30, y + 26, x - 14, y + 31); line(g, 'rgba(255,190,170,0.55)', 3)
  slab(g, x - 17, y + 29, 34, 6, 3, '#7e1f1b')
  oval(g, x, y, 45, 12.5, '#2c1210')
  oval(g, x, y + 0.8, 41, 10.2, '#c4884a')
  oval(g, x - 6, y - 0.5, 22, 4.6, 'rgba(232,184,124,0.65)')
  // (tofu, wakame, spring onion)
  for (const [tx, ty] of [[x - 18, y + 2], [x + 6, y - 3], [x + 20, y + 3]] as const) { slab(g, tx - 4.5, ty - 3.5, 9, 7, 1.5, '#fbf6ea'); slab(g, tx - 4.5, ty + 1.5, 9, 2, 1, '#e2d8c2') }
  for (const [wx, wy, r] of [[x - 6, y + 4, 0.3], [x + 14, y - 1, -0.5], [x - 26, y - 2, 0.8]] as const) oval(g, wx, wy, 6, 2.4, '#2f4a2b', r)
  for (const [ox, oy] of [[x - 12, y - 4], [x + 28, y], [x - 30, y + 3], [x, y + 5], [x + 16, y + 6]] as const) { g.beginPath(); g.ellipse(ox, oy, 2.4, 1.6, 0, 0, TAU); line(g, '#85c04f', 1.4) }
  // (its steam)
  for (const [sx, a] of [[x - 14, 0.75], [x + 2, 0.9], [x + 18, 0.7]] as const) {
    g.beginPath(); g.moveTo(sx, y - 14); g.bezierCurveTo(sx - 6, y - 21, sx + 6, y - 28, sx, y - 35); g.bezierCurveTo(sx - 5, y - 41, sx + 3, y - 45, sx + 1, y - 48)
    line(g, `rgba(255,255,255,${a})`, 3)
  }
}
/** an edamame pod: three beans in it, its seam, salt on it */
function pod(g: G, x: number, y: number, len: number, rot: number) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  const p = new Path2D()
  p.moveTo(0, 0)
  p.bezierCurveTo(2, -6, len * 0.3, -7, len * 0.36, -5.5)
  p.bezierCurveTo(len * 0.45, -7.5, len * 0.62, -7.5, len * 0.68, -5.5)
  p.bezierCurveTo(len * 0.78, -7.5, len * 0.98, -6, len, -1)
  p.bezierCurveTo(len * 0.9, 4.5, len * 0.2, 5, 0, 0)
  p.closePath()
  g.fillStyle = '#6aad3d'
  g.fill(p)
  g.save()
  g.clip(p)
  g.fillStyle = '#4f8f2b'; g.fillRect(0, 1.6, len, 6)
  for (const bx of [0.2, 0.52, 0.84]) oval(g, bx * len, -2.6, len * 0.13, 2.6, 'rgba(170,222,120,0.55)')
  g.restore()
  for (const [sx, sy] of [[0.25, -3], [0.6, -4], [0.8, -2]]) oval(g, sx * len, sy, 0.8, 0.8, 'rgba(255,255,255,0.9)')
  g.restore()
}
function edamame(g: G) {
  shade(g, 78, 96, 54, 7)
  const x = 78, y = 62
  g.beginPath(); g.moveTo(x - 48, y); g.bezierCurveTo(x - 46, y + 34, x + 46, y + 34, x + 48, y); g.closePath(); paint(g, '#2f4f88')
  g.beginPath(); g.moveTo(x + 14, y + 2); g.bezierCurveTo(x + 38, y + 8, x + 40, y + 22, x + 26, y + 27); g.lineTo(x + 46, y + 6); g.closePath(); paint(g, 'rgba(10,20,50,0.3)')
  g.beginPath(); g.moveTo(x - 40, y + 7); g.quadraticCurveTo(x - 32, y + 22, x - 16, y + 26); line(g, 'rgba(255,255,255,0.3)', 2.5)
  // (a white band painted round it)
  g.beginPath(); g.moveTo(x - 45, y + 9); g.bezierCurveTo(x - 30, y + 20, x + 30, y + 20, x + 45, y + 9); line(g, 'rgba(230,238,250,0.85)', 1.6)
  slab(g, x - 16, y + 26, 32, 5, 2.5, '#22396a')
  oval(g, x, y, 48, 12, '#e8edf5')
  oval(g, x, y + 1, 44, 9.6, '#1f3460')
  // (the pods heaped up over the mouth)
  for (const [px, py, l, r] of [[x - 40, y - 2, 38, -0.25], [x - 6, y - 4, 40, 0.18], [x - 30, y - 10, 36, 0.1], [x + 2, y - 14, 38, -0.3],
    [x - 18, y - 18, 36, 0.35], [x + 10, y - 6, 34, 0.5], [x - 24, y + 1, 36, -0.05], [x + 6, y + 2, 36, 0.12]] as const) pod(g, px, py, l, r)
}
/** what a line is when the dish isn't known (a card's sale rings up what was eaten, not this menu's dishes): a dish or a drink. (A glyph's
 * cut parts, its eye here, are in the colour of what's under them, never cut through: a hole in a picture painted once would show whatever
 * the screen last had there, and one in the screen is black on its texture) */
function anyDish(g: G) {
  drawGlyph(g, 'fish', 40, 22, 76, '#c58a4a', '#f6ead5')
}
function anyDrink(g: G) {
  const cup = new Path2D()
  cup.moveTo(56, 22); cup.lineTo(100, 22); cup.lineTo(95, 88); cup.quadraticCurveTo(94, 92, 90, 92); cup.lineTo(66, 92); cup.quadraticCurveTo(62, 92, 61, 88); cup.closePath()
  g.fillStyle = 'rgba(120,170,215,0.28)'; g.fill(cup)
  g.save(); g.clip(cup); g.fillStyle = '#7fb3e0'; g.fillRect(50, 44, 60, 60); g.restore()
  g.lineWidth = 3; g.strokeStyle = '#5b8fc0'; g.stroke(cup)
}
/** each dish's picture, and its thumbnail's middle and scale (the dish filling the thumbnail): ITEMS's order, then the two for a card's sale */
const PICTURES: readonly [(g: G) => void, number, number, number][] = [
  [ayu, 78, 66, 0.4], [sanma, 78, 66, 0.37], [saba, 76, 66, 0.42], [onigiri, 78, 64, 0.43], [shishito, 76, 70, 0.42], [eringi, 76, 66, 0.42],
  [beer, 81, 60, 0.52], [oolong, 78, 58, 0.5], [(g) => setMeal(g, 'ayu'), 78, 66, 0.3], [(g) => setMeal(g, 'sanma'), 78, 66, 0.3], [miso, 78, 64, 0.44],
  [edamame, 78, 64, 0.43], [anyDish, 78, 60, 0.42], [anyDrink, 78, 57, 0.48],
]
const DISH_PIC = ITEMS.length, DRINK_PIC = ITEMS.length + 1

/** the shop's mark: a charcoal tile, a flame over a brazier's bowl */
function mark(g: G, x: number, y: number, s: number) {
  const k = s / 40
  slab(g, x, y, s, s, 10 * k, '#2b2522')
  g.beginPath(); g.moveTo(x + 20 * k, y + 6 * k)
  g.bezierCurveTo(x + 27 * k, y + 13 * k, x + 31 * k, y + 19 * k, x + 29 * k, y + 25 * k)
  g.bezierCurveTo(x + 27.5 * k, y + 29 * k, x + 24 * k, y + 30.5 * k, x + 20 * k, y + 30.5 * k)
  g.bezierCurveTo(x + 16 * k, y + 30.5 * k, x + 12.5 * k, y + 29 * k, x + 11 * k, y + 25 * k)
  g.bezierCurveTo(x + 9.5 * k, y + 20 * k, x + 13 * k, y + 16 * k, x + 15.5 * k, y + 13 * k)
  g.bezierCurveTo(x + 16 * k, y + 17 * k, x + 17.5 * k, y + 19 * k, x + 19 * k, y + 19.5 * k)
  g.bezierCurveTo(x + 18.5 * k, y + 15 * k, x + 18.5 * k, y + 10 * k, x + 20 * k, y + 6 * k)
  g.closePath()
  paint(g, '#ff6a1f')
  g.beginPath(); g.moveTo(x + 20.5 * k, y + 16 * k)
  g.bezierCurveTo(x + 25 * k, y + 20 * k, x + 26 * k, y + 24 * k, x + 24.5 * k, y + 27 * k)
  g.bezierCurveTo(x + 23 * k, y + 29.5 * k, x + 17 * k, y + 29.5 * k, x + 15.5 * k, y + 27 * k)
  g.bezierCurveTo(x + 14.5 * k, y + 24.5 * k, x + 17 * k, y + 21 * k, x + 20.5 * k, y + 16 * k)
  g.closePath()
  paint(g, '#ffc53d')
  g.beginPath(); g.moveTo(x + 7 * k, y + 29 * k); g.lineTo(x + 33 * k, y + 29 * k); g.bezierCurveTo(x + 32 * k, y + 35 * k, x + 27 * k, y + 36 * k, x + 20 * k, y + 36 * k)
  g.bezierCurveTo(x + 13 * k, y + 36 * k, x + 8 * k, y + 35 * k, x + 7 * k, y + 29 * k); g.closePath(); paint(g, '#c9773f')
  slab(g, x + 6 * k, y + 27.5 * k, 28 * k, 3 * k, 1.5 * k, '#e7a46c')
}

// ---- what's painted once: the dishes' cards and thumbnails, the sprites, the app's frame ----
/** a card in the atlas: CARD's size and `M` round it for its shadow (less than the gaps between the cards, so one's never laid over the next) */
const M = 10, TW = CARD.w + 2 * M, TH = CARD.h + 2 * M
/** a line's thumbnail, and the row of them under the cards */
const TS = 44
const THUMB_Y = 3 * TH
/** the small things under the thumbnails: the categories' chosen pill and the payment's (each with its shadow, 4 round it), the payment's
 * icons and words, the mark for the lock screen. All of it one canvas with the cards, so a repaint draws from two pictures in all (this
 * and the frame), each sent to the card once */
const SPRITE_Y = THUMB_Y + TS + 4
const TAB_PILL = { x: 0, y: SPRITE_Y, w: Math.round(TAB.w / TABS.length) - 4, h: TAB.h - 4 }
const METHOD_PILL = { x: 100, y: SPRITE_Y, w: Math.round(METHOD.w / 3) - 4, h: METHOD.h - 4 }
const METHOD_WORDS = { x: 208, y: SPRITE_Y }
const LOCK_MARK = { x: 500, y: SPRITE_Y, s: 56 }
type Art = { atlas: HTMLCanvasElement; base: HTMLCanvasElement }
function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
/** a white pill with a soft shadow under it, a segmented control's chosen segment: `w` by `h` and 4 round it for the shadow, from (x, y) */
function pill(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.save()
  g.shadowColor = 'rgba(0,0,0,0.14)'; g.shadowBlur = 4; g.shadowOffsetY = 1
  slab(g, x + 4, y + 3, w, h, r, '#fff')
  g.restore()
  g.beginPath(); g.roundRect(x + 4.5, y + 3.5, w - 1, h - 1, r); line(g, 'rgba(0,0,0,0.04)', 1)
}
/** a dish's card: its picture on its ground (its top corners rounded), its tag, its name, its price */
function paintCard(g: G, i: number, x: number, y: number) {
  const it = ITEMS[i], [draw] = PICTURES[i]
  g.save()
  g.shadowColor = 'rgba(30,20,10,0.10)'; g.shadowBlur = 10; g.shadowOffsetY = 3
  slab(g, x, y, CARD.w, CARD.h, 14, '#fff')
  g.restore()
  g.save()
  g.beginPath(); g.roundRect(x, y, CARD.w, CARD.pic, [14, 14, 0, 0]); g.clip()
  g.fillStyle = it.tint; g.fillRect(x, y, CARD.w, CARD.pic)
  const k = g.createRadialGradient(x + CARD.w / 2, y + CARD.pic * 0.55, 4, x + CARD.w / 2, y + CARD.pic * 0.55, CARD.w * 0.62)
  k.addColorStop(0, 'rgba(255,255,255,0.55)'); k.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = k; g.fillRect(x, y, CARD.w, CARD.pic)
  g.translate(x, y)
  draw(g)
  g.restore()
  g.fillStyle = 'rgba(60,60,67,0.08)'; g.fillRect(x, y + CARD.pic, CARD.w, 1)
  if (it.tag) {
    g.font = `700 12px ${SANS}`
    const w = g.measureText(it.tag).width + 14
    slab(g, x + 8, y + 8, w, 22, 11, TAG_INK[it.tag])
    say(g, it.tag, x + 8 + w / 2, y + 19.5, '700 12px', '#fff', 'center')
  }
  g.textBaseline = 'middle'
  say(g, it.name, x + 12, y + CARD.pic + 24, '700 18px', INK)
  say(g, yen(it.price), x + 12, y + CARD.pic + 52, '600 17px', '#1c1c1e')
  const pw = g.measureText(yen(it.price)).width
  say(g, '税込', x + 16 + pw, y + CARD.pic + 53, '500 11px', INK3)
}
/** a dish's thumbnail for the order's lines: its picture's middle, on its ground, its corners rounded */
function paintThumb(g: G, i: number, x: number, y: number) {
  const [draw, cx, cy, s] = PICTURES[i]
  g.save()
  g.beginPath(); g.roundRect(x, y, TS, TS, 10); g.clip()
  g.fillStyle = i < ITEMS.length ? ITEMS[i].tint : i === DISH_PIC ? '#f6ead5' : '#e3eef8'; g.fillRect(x, y, TS, TS)
  g.translate(x + TS / 2, y + TS / 2)
  g.scale(s, s)
  g.translate(-cx, -cy)
  draw(g)
  g.restore()
  g.beginPath(); g.roundRect(x + 0.5, y + 0.5, TS - 1, TS - 1, 9.5); line(g, 'rgba(0,0,0,0.06)', 1)
}
/** the order panel's frame (its ground, its title, the sums' words and hairlines, the payment's track), the header, the search field */
function paintBase(g: G) {
  g.textBaseline = 'middle'
  g.fillStyle = GROUND; g.fillRect(0, 0, W, H)
  // (the header: white under the status bar, a hairline at its foot)
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, HEAD_Y + HEAD_H)
  g.fillStyle = '#d1d1d6'; g.fillRect(0, HEAD_Y + HEAD_H, W, 1)
  const mid = HEAD_Y + HEAD_H / 2
  mark(g, 20, mid - 19, 38)
  say(g, '火鉢', 68, mid - 8, '700 23px', INK)
  say(g, '炭火焼 居酒屋', 69, mid + 13, '500 12px', INK3)
  say(g, 'お会計', W / 2, mid, '700 20px', INK, 'center')
  // (who's on the till, and the till's history)
  slab(g, 800, mid - 17, 128, 34, 17, GROUND)
  oval(g, 818, mid, 12.5, 12.5, ORANGE)
  drawGlyph(g, 'person', 811, mid - 7, 14, '#fff')
  say(g, '担当', 837, mid + 1, '500 12px', INK3)
  say(g, '店長', 864, mid, '600 16px', INK)
  drawGlyph(g, 'caretD', 902, mid - 5, 11, INK3)
  drawGlyph(g, 'receipt', 944, mid - 9, 18, BLUE, '#fff')
  say(g, '履歴', 966, mid, '600 17px', BLUE)
  // (the search field by the categories)
  slab(g, SEARCH.x, SEARCH.y, SEARCH.w, SEARCH.h, 10, FIELD)
  drawGlyph(g, 'search', SEARCH.x + 12, SEARCH.y + 10, 16, INK3)
  say(g, 'メニューを検索', SEARCH.x + 36, SEARCH.y + 18, '400 15px', INK3)
  // (the order's panel: its ground, its title; under the lines the sums and the payment's track)
  slab(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16, '#fff')
  say(g, 'ご注文', PL, PANEL.y + 28, '700 22px', INK)
  g.fillStyle = HAIR; g.fillRect(PL, LIST.y - 2, PR - PL, 1)
  const foot = LIST.y + LIST.rows * LIST.h + 4
  g.fillRect(PL, foot, PR - PL, 1)
  say(g, '小計', PL, foot + 20, '500 15px', INK2)
  say(g, '内消費税 (10%)', PL, foot + 44, '500 15px', INK2)
  g.fillStyle = HAIR; g.fillRect(PL, foot + 62, PR - PL, 1)
  say(g, '合計', PL, foot + 86, '700 20px', INK)
  say(g, '税込', PL + 46, foot + 88, '500 12px', INK3)
  slab(g, METHOD.x, METHOD.y, METHOD.w, METHOD.h, 10, '#eeeef0')
  // (the home indicator)
  slab(g, W / 2 - 70, H - 12, 140, 5, 3, '#1c1c1e')
}
/** the payment's three choices, their icons and their words, over the track and its chosen pill */
function paintMethods(g: G) {
  const sw = METHOD.w / 3, cy = METHOD.h / 2
  g.textBaseline = 'middle'
  for (let i = 0; i < 3; i++) {
    const cx = sw * (i + 0.5), word = METHODS[i]
    g.font = `600 14px ${SANS}`
    const tw = g.measureText(word).width, x = cx - (tw + 22) / 2
    // (the coin's hole cut through: these are laid over the track and its pill as each repaint draws them, so it shows those)
    if (i === 0) drawGlyph(g, 'coin', x, cy - 8, 16, '#3a3a3c')
    else if (i === 1) { slab(g, x, cy - 6, 17, 12, 2.5, '#3a3a3c'); g.fillStyle = '#e9e9ee'; g.fillRect(x, cy - 3, 17, 2.4); g.fillRect(x + 2.5, cy + 2, 6, 1.6) }
    else {
      for (const [qx, qy] of [[0, 0], [9, 0], [0, 9]]) { g.fillStyle = '#3a3a3c'; g.fillRect(x + qx, cy - 8 + qy, 7, 7); g.fillStyle = '#fff'; g.fillRect(x + qx + 1.6, cy - 8 + qy + 1.6, 3.8, 3.8); g.fillStyle = '#3a3a3c'; g.fillRect(x + qx + 2.6, cy - 8 + qy + 2.6, 1.8, 1.8) }
      g.fillStyle = '#3a3a3c'; g.fillRect(x + 10, cy + 2, 2.4, 2.4); g.fillRect(x + 13.6, cy + 5.4, 2.4, 2.4); g.fillRect(x + 10, cy + 6, 2, 2)
    }
    say(g, word, x + 22, cy + 0.5, '600 14px', INK)
  }
}
function paintArt(): Art {
  const atlas = canvas(4 * TW, SPRITE_Y + LOCK_MARK.s), a = atlas.getContext('2d')!
  ITEMS.forEach((_, i) => paintCard(a, i, (i % 4) * TW + M, Math.floor(i / 4) * TH + M))
  PICTURES.forEach((_, i) => paintThumb(a, i, i * (TS + 4), THUMB_Y))
  pill(a, TAB_PILL.x, TAB_PILL.y, TAB_PILL.w, TAB_PILL.h, 8)
  pill(a, METHOD_PILL.x, METHOD_PILL.y, METHOD_PILL.w, METHOD_PILL.h, 8)
  a.save(); a.translate(METHOD_WORDS.x, METHOD_WORDS.y); paintMethods(a); a.restore()
  mark(a, LOCK_MARK.x, LOCK_MARK.y, LOCK_MARK.s)
  const base = canvas(W, H)
  paintBase(base.getContext('2d')!)
  return { atlas, base }
}
const ART: Art | null = typeof document === 'undefined' ? null : paintArt()

// ---- the screens ----
/** the days of the week as the app's Japanese shows them, from Sunday */
const WEEK = '日月火水木金土'
/** (item 1474) the status bar: the game's time and the shop's date at the left, Wi-Fi and the battery at the right; its strip painted over
 * first (white, the header's), so it's drawn again alone as the minute turns */
export function drawStatus(g: G, clock: Clock, dim = false) {
  const d = dateAt(clock), time = hhmm(clock.minute)
  g.textBaseline = 'middle'
  g.fillStyle = '#fff'
  g.fillRect(0, 0, W, STATUS_H)
  say(g, time, 22, 16, '600 17px', INK)
  const w = g.measureText(time).width
  say(g, `${d.getMonth() + 1}月${d.getDate()}日(${WEEK[d.getDay()]})`, 22 + w + 10, 16, '500 17px', INK)
  say(g, '100%', W - 54, 16, '500 17px', INK, 'right')
  g.textAlign = 'left'
  g.beginPath(); g.roundRect(W - 46, 9, 26, 13, 4); g.lineWidth = 1.3; g.strokeStyle = INK; g.stroke()
  slab(g, W - 44, 11, 22, 9, 2.5, INK)
  g.fillRect(W - 19, 13, 2, 5)
  // (the Wi-Fi's arcs round at their ends, set here: the canvas keeps what the last repaint left, and this is drawn alone as well as in one)
  g.lineCap = 'round'
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(W - 112, 22, 4 + k * 4, -Math.PI * 0.75, -Math.PI * 0.25); g.lineWidth = 2.2; g.stroke() }
  g.lineCap = 'butt'
  // (a sheet up: dimmed with all the rest, so it's the same drawn alone as under the sheet's dimming)
  if (dim) { g.fillStyle = SHEET_DIM; g.fillRect(0, 0, W, STATUS_H) }
}
/** the queue waiting to pay, a red badge in the header before who's on the till */
function queueBadge(g: G, queue: number) {
  const mid = HEAD_Y + HEAD_H / 2, text = `会計待ち ${queue}組`
  g.font = `700 19px ${SANS}`
  const w = g.measureText(text).width + 54, x = 788 - w
  slab(g, x, mid - 18, w, 36, 18, RED)
  drawGlyph(g, 'people', x + 14, mid - 9, 18, '#fff')
  say(g, text, x + 38, mid + 0.5, '700 19px', '#fff')
}
/** the categories: the track, the chosen one's pill, the words; a hairline between two not chosen */
function tabs(g: G, tab: number) {
  const tw = TAB.w / TABS.length
  slab(g, TAB.x, TAB.y, TAB.w, TAB.h, 10, FIELD)
  g.fillStyle = 'rgba(60,60,67,0.18)'
  for (let i = 1; i < TABS.length; i++) if (i !== tab && i !== tab + 1) g.fillRect(Math.round(TAB.x + tw * i), TAB.y + 9, 1, TAB.h - 18)
  if (ART) g.drawImage(ART.atlas, TAB_PILL.x, TAB_PILL.y, TAB_PILL.w + 8, TAB_PILL.h + 8, Math.round(TAB.x + 2 + tw * tab) - 4, TAB.y + 2 - 3, TAB_PILL.w + 8, TAB_PILL.h + 8)
  TABS.forEach((t, i) => say(g, t, TAB.x + tw * (i + 0.5), TAB.y + TAB.h / 2 + 0.5, i === tab ? '700 15px' : '500 15px', INK, 'center'))
  g.textAlign = 'left'
}
/** a card's place on the screen, the `i`th shown */
const cardAt = (i: number) => [CARD.x + (i % 4) * (CARD.w + CARD.gx), CARD.y + Math.floor(i / 4) * (CARD.h + CARD.gy)] as const
/** the menu: each shown dish's card as painted, a blue ring and its count on it once it's in the order */
function cards(g: G, tab: number, order: ReadonlyMap<string, number>) {
  shown(tab).forEach((it, i) => {
    const [x, y] = cardAt(i), at = ITEMS.indexOf(it)
    if (ART) g.drawImage(ART.atlas, (at % 4) * TW, Math.floor(at / 4) * TH, TW, TH, x - M, y - M, TW, TH)
    const n = order.get(it.name) ?? 0
    if (n <= 0) return
    g.beginPath(); g.roundRect(x + 1.25, y + 1.25, CARD.w - 2.5, CARD.h - 2.5, 13); line(g, BLUE, 2.5)
    oval(g, x + CARD.w - 20, y + 20, 15, 15, '#fff')
    oval(g, x + CARD.w - 20, y + 20, 13, 13, BLUE)
    say(g, String(n), x + CARD.w - 20, y + 20.5, '700 15px', '#fff', 'center')
    g.textAlign = 'left'
  })
}
/** a line of the order as the panel shows it: its name, its unit price, how many, its picture (PICTURES's) */
type Line = { name: string; unit: number; n: number; pic: number }
/** the order panel over its frame: its number, the seat and how many at it, how many things; the lines (their pictures, names, unit prices,
 * steppers or counts, sums); the sums; the payment chosen; the pay button. `steppers`: the order's own, its lines changed by touch */
function panel(g: G, lines: readonly Line[], o: { seq: number; method: number; steppers: boolean }) {
  g.textBaseline = 'middle'
  const top = PANEL.y
  // (its number, the seat and the guests, how many things in all)
  const no = `#${String(o.seq).padStart(4, '0')}`
  g.font = `600 13px ${SANS}`
  const nw = g.measureText(no).width + 18
  slab(g, PR - nw, top + 16, nw, 24, 12, GROUND)
  say(g, no, PR - nw / 2, top + 28.5, '600 13px', INK2, 'center')
  const seat = seatOf(o.seq), guests = `${guestsOf(o.seq)}名`
  g.font = `600 13px ${SANS}`
  const sw = g.measureText(seat).width + 20, gw = g.measureText(guests).width + 38
  slab(g, PL, top + 50, sw, 26, 13, GROUND)
  say(g, seat, PL + 10, top + 63.5, '600 13px', INK)
  slab(g, PL + sw + 8, top + 50, gw, 26, 13, GROUND)
  drawGlyph(g, 'people', PL + sw + 17, top + 56, 14, INK2)
  say(g, guests, PL + sw + 36, top + 63.5, '600 13px', INK)
  let count = 0, total = 0
  for (const l of lines) { count += l.n; total += l.n * l.unit }
  if (lines.length) say(g, `${lines.length}品・${count}点`, PR, top + 63.5, '500 13px', INK3, 'right')
  g.textAlign = 'left'
  // (the lines, or what to do when there are none)
  const win = listWindow(lines.length)
  if (!lines.length) {
    const cy = LIST.y + (LIST.rows * LIST.h) / 2 - 16, cx = PANEL.x + PANEL.w / 2
    oval(g, cx, cy - 26, 30, 30, GROUND)
    drawGlyph(g, 'receipt', cx - 14, cy - 40, 28, '#c7c7cc', GROUND)
    say(g, 'メニューをタップして追加', cx, cy + 22, '600 15px', INK3, 'center')
    say(g, 'ご注文がここに並びます', cx, cy + 44, '400 13px', '#aeaeb2', 'center')
    g.textAlign = 'left'
  }
  let row = 0
  if (win.more) {
    let hidden = 0
    for (let i = 0; i < win.first; i++) hidden += lines[i].n * lines[i].unit
    const ly = LIST.y + LIST.h / 2
    slab(g, PL, ly - 15, PR - PL, 30, 15, GROUND)
    drawGlyph(g, 'arrowU', PL + 12, ly - 6, 12, INK3)
    say(g, `ほか ${win.more}品`, PL + 30, ly + 0.5, '600 13px', INK2)
    say(g, yen(hidden), PR - 12, ly + 0.5, '600 13px', INK2, 'right')
    g.textAlign = 'left'
    row = 1
  }
  for (let i = win.first; i < lines.length; i++, row++) {
    const l = lines[i], ly = LIST.y + row * LIST.h
    if (ART) g.drawImage(ART.atlas, l.pic * (TS + 4), THUMB_Y, TS, TS, PL, ly + 9, TS, TS)
    const tx = PL + TS + 12
    say(g, l.name, tx, ly + 20, '600 16px', INK)
    say(g, yen(l.n * l.unit), PR, ly + 20, '600 16px', INK, 'right')
    g.textAlign = 'left'
    say(g, yen(l.unit), tx, ly + 44, '500 13px', INK3)
    if (o.steppers) {
      const sx = PR - STEP.w, sy = ly + STEP.dy
      slab(g, sx, sy, STEP.w, STEP.h, STEP.h / 2, GROUND)
      g.beginPath(); g.moveTo(sx + 11, sy + STEP.h / 2); g.lineTo(sx + 21, sy + STEP.h / 2)
      g.moveTo(sx + STEP.w - 21, sy + STEP.h / 2); g.lineTo(sx + STEP.w - 11, sy + STEP.h / 2)
      g.moveTo(sx + STEP.w - 16, sy + STEP.h / 2 - 5); g.lineTo(sx + STEP.w - 16, sy + STEP.h / 2 + 5); line(g, BLUE, 2.2)
      g.fillStyle = 'rgba(60,60,67,0.16)'; g.fillRect(sx + 31, sy + 7, 1, STEP.h - 14); g.fillRect(sx + STEP.w - 32, sy + 7, 1, STEP.h - 14)
      say(g, String(l.n), sx + STEP.w / 2, sy + STEP.h / 2 + 0.5, '700 15px', INK, 'center')
      g.textAlign = 'left'
    } else say(g, `× ${l.n}`, PR, ly + 44, '500 13px', INK3, 'right')
    g.textAlign = 'left'
    if (i < lines.length - 1) { g.fillStyle = HAIR; g.fillRect(tx, ly + LIST.h - 1, PR - tx, 1) }
  }
  // (the sums)
  const foot = LIST.y + LIST.rows * LIST.h + 4
  say(g, yen(total), PR, foot + 20, '500 15px', INK, 'right')
  say(g, yen(Math.round(total / 11)), PR, foot + 44, '500 15px', INK2, 'right')
  say(g, yen(total), PR, foot + 86, '700 28px', INK, 'right')
  g.textAlign = 'left'
  // (how it's paid, and the pay button: grey till there's something to pay)
  const segw = METHOD.w / 3
  if (ART) {
    g.drawImage(ART.atlas, METHOD_PILL.x, METHOD_PILL.y, METHOD_PILL.w + 8, METHOD_PILL.h + 8, Math.round(METHOD.x + 2 + segw * o.method) - 4, METHOD.y + 2 - 3, METHOD_PILL.w + 8, METHOD_PILL.h + 8)
    g.drawImage(ART.atlas, METHOD_WORDS.x, METHOD_WORDS.y, METHOD.w, METHOD.h, METHOD.x, METHOD.y, METHOD.w, METHOD.h)
  }
  const on = lines.length > 0
  slab(g, PAY.x, PAY.y, PAY.w, PAY.h, 14, on ? BLUE : '#d9e8fb')
  say(g, '会計する', PAY.x + PAY.w / 2, PAY.y + PAY.h / 2 + 0.5, '700 21px', on ? '#fff' : '#9cbfe9', 'center')
  g.textAlign = 'left'
}
/** a moment's sheet once it's settled: what was paid, how, on which order */
function paidSheet(g: G, paid: number, method: number, seq: number) {
  g.fillStyle = SHEET_DIM
  g.fillRect(0, 0, W, H)
  const mx = W / 2, my = H / 2
  slab(g, mx - 210, my - 150, 420, 300, 26, '#fff')
  oval(g, mx, my - 74, 34, 34, GREEN)
  g.beginPath(); g.moveTo(mx - 15, my - 74); g.lineTo(mx - 4, my - 62); g.lineTo(mx + 16, my - 87); line(g, '#fff', 6.5)
  say(g, 'お会計完了', mx, my - 10, '700 28px', INK, 'center')
  say(g, yen(paid), mx, my + 44, '700 46px', INK, 'center')
  say(g, `${METHODS[method]} ・ #${String(seq).padStart(4, '0')}`, mx, my + 98, '500 16px', INK3, 'center')
  g.textAlign = 'left'
}
/** what the order screen is drawn from: the chosen category, the order (each dish and how many), its number, the payment chosen, and the last
 * paid (for its sheet) */
export type PosView = { tab: number; order: ReadonlyMap<string, number>; seq: number; method: number; paid: number }
/** the till app as it stands: the queue waiting to pay on its header (0 for none); `sheet`, the paid sheet over it */
export function drawPos(g: G, v: PosView, clock: Clock, queue = 0, sheet = false) {
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  if (ART) g.drawImage(ART.base, 0, 0)
  drawStatus(g, clock)
  if (queue > 0) queueBadge(g, queue)
  tabs(g, v.tab)
  cards(g, v.tab, v.order)
  panel(g, orderLines(v.order).map(([name, n]) => ({ name, n, unit: ITEMS.find((it) => it.name === name)!.price, pic: ITEMS.findIndex((it) => it.name === name) })),
    { seq: v.seq, method: v.method, steppers: true })
  if (sheet) paidSheet(g, v.paid, v.method, v.seq - 1)
  g.textAlign = 'left'
}
/** the till app drawn once as it starts (for anything that wants a picture of it: item 1409, a card's sale is drawn over it) */
export const TILL_APP = (() => {
  if (!ART) return null
  const c = canvas(W, H)
  drawPos(c.getContext('2d')!, { tab: 0, order: new Map(), seq: 1, method: 0, paid: 0 }, { day: 1, minute: 0 })
  return c
})()

/**
 * A card's sale on the tablet (item 1409: rung up, paid and its invoice printed here), as far on as it is: its dishes onto the order one after
 * another as they're touched; what it comes to on a sheet over it, where their invoice goes and their card wanted; gone through; its invoice
 * printed, or onto their phone. The sheet's words in the page's language. Drawn over TILL_APP's picture (the cards' shadows were most of what
 * the app's picture took, before item 1543 painted them once)
 */
export const CARD_WORDS: Record<Lang, { dish: string; drink: string; free: string; title: string; tap: string; ok: string; print: string; saved: string; none: string; carrier: string; paper: string }> = {
  zh: { dish: '料理', drink: '飲料', free: '招待', title: '刷卡結帳', tap: '請感應或插入卡片', ok: '刷卡成功', print: '發票列印中', saved: '發票已存入載具', none: '發票紙用完了', carrier: '載具', paper: '紙本發票' },
  ja: { dish: '料理', drink: 'お飲み物', free: 'サービス', title: 'カード決済', tap: 'カードをかざしてください', ok: '決済完了', print: 'レシート印刷中', saved: '電子レシートに保存しました', none: '用紙切れです', carrier: '電子レシート', paper: '紙のレシート' },
  en: { dish: 'Dish', drink: 'Drink', free: 'On the house', title: 'Card payment', tap: 'Tap or insert the card', ok: 'Approved', print: 'Printing the invoice', saved: 'Invoice saved to the phone', none: 'Out of paper', carrier: 'E-invoice', paper: 'Paper invoice' },
}
export type CardStep = 'ring' | 'card' | 'ok' | 'print' | 'saved' | 'none'
/** the sale: what each dish and drink rung up comes to (the dishes first, `items` of them), the bill, the one paying, how many of them are rung
 * up so far, whether their phone's carrier has been read and its code */
export type CardSale = { parts: readonly number[]; items: number; bill: number; payer: number; rung: number; read: boolean; carrier: string }
export function drawCardSale(g: G, clock: Clock, lang: Lang, step: CardStep, s: CardSale) {
  const t = CARD_WORDS[lang]
  if (TILL_APP) g.drawImage(TILL_APP, 0, 0)
  // (item 1474: its status bar as the time is now, not as it was when the app was first drawn)
  drawStatus(g, clock)
  // (the order: what's rung up so far, on the panel's frame again)
  if (ART) g.drawImage(ART.base, PANEL.x, PANEL.y, PANEL.w, PANEL.h, PANEL.x, PANEL.y, PANEL.w, PANEL.h)
  const lines: Line[] = []
  // (item 2023: a small dish on the house, at nothing)
  for (let i = 0; i < s.rung; i++) {
    const free = i >= s.items && s.parts[i] === 0, dish = i < s.items || free
    lines.push({ name: free ? t.free : dish ? t.dish : t.drink, unit: s.parts[i], n: 1, pic: dish ? DISH_PIC : DRINK_PIC })
  }
  panel(g, lines, { seq: s.payer, method: 1, steppers: false })
  if (step === 'ring') return
  // (the sheet: dimmed behind, a white card in the middle)
  const mx = W / 2, my = H / 2, text = (words: string, y: number, font: string, ink: string) => { g.fillStyle = ink; g.font = `${font} ${SANS}`; g.fillText(words, mx, y, 460) }
  g.textAlign = 'center'
  g.fillStyle = SHEET_DIM
  g.fillRect(0, 0, W, H)
  slab(g, mx - 260, my - 215, 520, 430, 28, '#fff')
  text(t.title, my - 168, '600 26px', INK3)
  text(yen(s.bill), my - 88, '700 82px', INK)
  // (where the invoice goes: onto their phone once it's read, or on paper)
  text(s.read ? `${t.carrier} ${s.carrier}` : t.paper, my - 20, '600 26px', s.read ? '#2b7a78' : INK2)
  if (step === 'card') {
    // (a card held to a reader, its waves)
    slab(g, mx - 96, my + 26, 124, 80, 11, '#2a6fd6')
    g.save(); g.beginPath(); g.roundRect(mx - 96, my + 26, 124, 80, 11); g.clip(); oval(g, mx + 20, my + 110, 90, 46, 'rgba(255,255,255,0.12)'); g.restore()
    slab(g, mx - 80, my + 48, 26, 20, 4, '#e8c56a')
    g.strokeStyle = 'rgba(120,90,30,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(mx - 80, my + 58); g.lineTo(mx - 54, my + 58); g.moveTo(mx - 67, my + 48); g.lineTo(mx - 67, my + 68); g.stroke()
    slab(g, mx - 80, my + 84, 60, 6, 3, 'rgba(255,255,255,0.55)')
    g.strokeStyle = BLUE; g.lineWidth = 7; g.lineCap = 'round'
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(mx + 30, my + 66, 22 + i * 18, -0.75, 0.75); g.stroke() }
    g.lineCap = 'butt'
    text(t.tap, my + 158, '700 32px', INK)
  } else {
    const bad = step === 'none'
    oval(g, mx, my + 68, 38, 38, bad ? ORANGE : GREEN)
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath()
    if (bad) { g.moveTo(mx, my + 48); g.lineTo(mx, my + 72); g.moveTo(mx, my + 84); g.lineTo(mx, my + 86) }
    else { g.moveTo(mx - 17, my + 68); g.lineTo(mx - 4, my + 82); g.lineTo(mx + 19, my + 53) }
    g.stroke()
    g.lineCap = 'butt'
    text(step === 'ok' ? t.ok : step === 'print' ? t.print : bad ? t.none : t.saved, my + 158, '700 32px', INK)
  }
  g.textAlign = 'left'
}

/** the lock screen's dark ground, top to bottom */
let LOCK_GROUND: CanvasGradient | null = null
const lockGround = (g: G) => {
  if (!LOCK_GROUND) {
    LOCK_GROUND = g.createLinearGradient(0, 0, 0, H)
    LOCK_GROUND.addColorStop(0, '#1b1d27'); LOCK_GROUND.addColorStop(1, '#0c0d12')
  }
  return LOCK_GROUND
}
/** the band of the lock screen its date and its time are in (nothing else is) */
const LOCK_BAND = [100, 420] as const
/** (item 1571) the rows drawn again as the minute turns, [the first, how many]: asleep, the lock screen's band of its date and time
 * (drawLockTime's); awake, the status bar (drawStatus's) */
export const minuteRows = (asleep: boolean): readonly [number, number] => (asleep ? [LOCK_BAND[0], LOCK_BAND[1] - LOCK_BAND[0]] : [0, STATUS_H])
/** (item 1571) where the rows from `y`, `h` of them, of a picture `height` high are on a texture made from it: counted from its bottom if
 * it's flipped as it's sent (three's way with a canvas, flipY), from its top if not */
export const rowsOnTexture = (y: number, h: number, height: number, flipY: boolean) => (flipY ? height - y - h : y)
/** (item 1474) the lock screen's date and time, the game's: their band of its dark ground painted over first, so they're drawn again alone as the
 * minute turns */
export function drawLockTime(g: G, clock: Clock) {
  const d = dateAt(clock)
  g.fillStyle = lockGround(g)
  g.fillRect(0, LOCK_BAND[0], W, LOCK_BAND[1] - LOCK_BAND[0])
  g.textBaseline = 'middle'
  say(g, hhmm(clock.minute), W / 2, H * 0.36, '200 150px', 'rgba(255,255,255,0.92)', 'center')
  say(g, `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}曜日`, W / 2, H * 0.17, '500 28px', 'rgba(255,255,255,0.92)', 'center')
  g.textAlign = 'left'
}
/** asleep: the dark lock screen, the time large, and under it the app's note as the lock screen shows one (its mark, its name, that it's
 * waiting and when it wakes) */
export function drawLock(g: G, clock: Clock) {
  g.fillStyle = lockGround(g)
  g.fillRect(0, 0, W, H)
  drawLockTime(g, clock)
  const x = W / 2 - 250, y = 458
  slab(g, x, y, 500, 84, 22, 'rgba(255,255,255,0.13)')
  if (ART) g.drawImage(ART.atlas, LOCK_MARK.x, LOCK_MARK.y, LOCK_MARK.s, LOCK_MARK.s, x + 14, y + 14, LOCK_MARK.s, LOCK_MARK.s)
  say(g, '火鉢 POS', x + 84, y + 29, '700 21px', 'rgba(255,255,255,0.95)')
  say(g, '待機中', x + 486, y + 29, '500 15px', 'rgba(255,255,255,0.55)', 'right')
  say(g, '混雑時・カード決済時に起動します', x + 84, y + 57, '500 17px', 'rgba(255,255,255,0.72)')
  slab(g, W / 2 - 70, H - 12, 140, 5, 3, 'rgba(255,255,255,0.8)')
  g.textAlign = 'left'
}

/** what a touch at (x, y) on the order screen does: the home bar (back to sleep), a category, a dish's card (one more of it), a line of the
 * order (one fewer; its stepper's + one more), how it's paid, the pay button; null for nothing */
export type PosTouch = { to: 'home' } | { to: 'tab'; tab: number } | { to: 'add' | 'less'; name: string } | { to: 'method'; method: number } | { to: 'pay' } | null
const inside = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
export function posHit(x: number, y: number, v: Pick<PosView, 'tab' | 'order'>): PosTouch {
  if (y >= HOME_Y && Math.abs(x - W / 2) < 120) return { to: 'home' }
  if (inside(x, y, TAB)) return { to: 'tab', tab: Math.min(TABS.length - 1, Math.floor((x - TAB.x) / (TAB.w / TABS.length))) }
  if (x < PANEL.x - 6) {
    const col = Math.floor((x - CARD.x) / (CARD.w + CARD.gx)), row = Math.floor((y - CARD.y) / (CARD.h + CARD.gy))
    const inCard = x - CARD.x - col * (CARD.w + CARD.gx) <= CARD.w && y - CARD.y - row * (CARD.h + CARD.gy) <= CARD.h
    const it = col >= 0 && col < 4 && row >= 0 && inCard ? shown(v.tab)[row * 4 + col] : undefined
    return it ? { to: 'add', name: it.name } : null
  }
  if (inside(x, y, PAY)) return { to: 'pay' }
  if (inside(x, y, METHOD)) return { to: 'method', method: Math.min(METHODS.length - 1, Math.floor((x - METHOD.x) / (METHOD.w / METHODS.length))) }
  // (a line of the order)
  if (x < PANEL.x || x > PANEL.x + PANEL.w || y < LIST.y || y >= LIST.y + LIST.rows * LIST.h) return null
  const lines = orderLines(v.order), win = listWindow(lines.length), row = Math.floor((y - LIST.y) / LIST.h)
  if (win.more && row === 0) return null
  const l = lines[win.first + row - (win.more ? 1 : 0)]
  if (!l) return null
  const ly = LIST.y + row * LIST.h
  if (y >= ly + STEP.dy - 4 && x >= PR - STEP.w - 4) return { to: x >= PR - STEP.w / 2 ? 'add' : 'less', name: l[0] }
  return { to: 'less', name: l[0] }
}
