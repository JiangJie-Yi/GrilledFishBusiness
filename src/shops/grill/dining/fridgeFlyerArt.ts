import { brushText } from '@/scene/props/signFont'
import { grain } from './base'

/**
 * (item 1241, the owner's 「這邊的海報或宣傳單品質要提升，像倉庫內的就很OK」) the six flyers taped up on the drinks fridges' outer sides
 * (fridge.tsx's FLYERS: the shop's own promotions and what's new in), drawn as the stock room's posters are (coolPosterArt, item 1217):
 * the drinks drawn with an ink line round them, lit and shaded, glass catching the light, cold drops on it; the words set as a printer
 * sets a flyer (a brush face for the names, a heavy gothic and heavy Latin figures for the prices, bursts and ribbons round the deals);
 * printed on paper (its grain, a little ink-worn, its edge), masking tape over its top corners out onto the fridge past the paper's edge.
 * Same six as before, the same words. All in one picture, a cell each (the paper FW by FH, a margin FM round it for the tape: the quad
 * takes the margin too, cut out by the material's alpha test), so the six are still one texture and each fridge side one draw.
 */
type Ctx = CanvasRenderingContext2D
export const FW = 316, FH = 448, FM = 12, FCW = FW + 2 * FM, FCH = FH + 2 * FM
/** the picture: three cells across, two down (1020 by 944: under the texture cap's 1024) */
export const FLYER_ATLAS: [number, number] = [3 * FCW, 2 * FCH]
const INK = '#2a1a12'
const GOTHIC = '"Yu Gothic", "Hiragino Kaku Gothic ProN", "Meiryo", "Noto Sans JP", sans-serif'
const HANGUL = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
const LATIN = '"Arial Black", "Helvetica Neue", Arial, sans-serif'
const KAI = '"LXGW WenKai TC", "Klee One", serif'
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

/** a closed path's fill and its ink line */
function fillInk(g: Ctx, fill: string | CanvasGradient, w = 2.4, ink = INK) {
  g.fillStyle = fill
  g.fill()
  g.lineWidth = w
  g.strokeStyle = ink
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.stroke()
}
/** words in a face, middle at (x, y): an edge round them in a second colour, a drop shadow, squeezed across if wider than `max` */
function words(g: Ctx, text: string, x: number, y: number, size: number, fill: string, o: { face?: string; weight?: number | string; edge?: string; edgeW?: number; shadow?: string; spacing?: number; max?: number; align?: CanvasTextAlign } = {}) {
  g.save()
  g.font = `${o.weight ?? 900} ${size}px ${o.face ?? GOTHIC}`
  g.textAlign = o.align ?? 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  if (o.spacing) (g as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing}px`
  const w = g.measureText(text).width
  g.translate(x, y)
  if (o.max && w > o.max) g.scale(o.max / w, 1)
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(text, size * 0.05, size * 0.07) }
  if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.edgeW ?? Math.max(3, size * 0.16); g.strokeText(text, 0, 0) }
  g.fillStyle = fill
  g.fillText(text, 0, 0)
  g.restore()
}
/** a burst (a deal's star): `n` points, out to r1 and in to r0 between them, a little uneven */
function burst(g: Ctx, cx: number, cy: number, r0: number, r1: number, n: number, rot = 0, seed = 1) {
  const rnd = seeded(seed)
  g.beginPath()
  for (let k = 0; k < 2 * n; k++) {
    const a = rot + (k / (2 * n)) * Math.PI * 2, r = (k % 2 ? r0 : r1) * (1 + (rnd() - 0.5) * 0.08)
    if (k) g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
    else g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  }
  g.closePath()
}
/** a ribbon across (its middle at (x, y), w by h), its ends folded back behind it, notched */
function ribbon(g: Ctx, x: number, y: number, w: number, h: number, fill: string, back: string) {
  for (const s of [-1, 1]) {
    const ex = x + s * (w / 2 + h * 0.55)
    g.beginPath()
    g.moveTo(x + s * (w / 2 - h * 0.3), y - h * 0.22); g.lineTo(ex, y - h * 0.22); g.lineTo(ex - s * h * 0.32, y + h * 0.28); g.lineTo(ex, y + h * 0.78)
    g.lineTo(x + s * (w / 2 - h * 0.3), y + h * 0.78); g.closePath()
    fillInk(g, back, 2)
    g.beginPath(); g.moveTo(x + s * w / 2, y + h / 2); g.lineTo(x + s * (w / 2 - h * 0.3), y + h * 0.78); g.lineTo(x + s * (w / 2 - h * 0.3), y + h * 0.5); g.closePath()
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill()
  }
  g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h)
  fillInk(g, fill, 2)
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, h * 0.22)
}
/** cold drops on glass: a few beads, each lit at its top, a run under one or two */
function drops(g: Ctx, pts: [number, number, number][]) {
  for (const [x, y, r] of pts) {
    g.fillStyle = 'rgba(255,255,255,0.28)'
    g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(40,60,70,0.25)'; g.lineWidth = 1; g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.beginPath(); g.arc(x - r * 0.25, y - r * 0.35, r * 0.3, 0, Math.PI * 2); g.fill()
  }
}
/** a glass's light: a long soft streak down its left and a thin one by its right edge */
function gleam(g: Ctx, x0: number, y0: number, x1: number, y1: number, w: number) {
  g.fillStyle = 'rgba(255,255,255,0.55)'
  g.beginPath(); g.roundRect(x0, y0, w, y1 - y0, w / 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.3)'
  g.beginPath(); g.roundRect(x1 - w * 0.4, y0 + (y1 - y0) * 0.12, w * 0.35, (y1 - y0) * 0.6, w * 0.2); g.fill()
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The drinks, each about (x, y) its middle, u its height-ish (px)

/** a jockey of draught: thick glass, its handle, the beer gold through it, the foam heaped over the rim, cold drops */
function beerMug(g: Ctx, x: number, y: number, u: number) {
  const w = 0.6 * u, h = 0.84 * u, top = y - h / 2, bot = y + h / 2
  // (the handle: a thick loop of glass on the right)
  g.beginPath()
  g.moveTo(x + w / 2 - 2, top + 0.16 * u)
  g.bezierCurveTo(x + w / 2 + 0.36 * u, top + 0.1 * u, x + w / 2 + 0.38 * u, bot - 0.18 * u, x + w / 2 - 2, bot - 0.16 * u)
  g.lineTo(x + w / 2 - 2, bot - 0.27 * u)
  g.bezierCurveTo(x + w / 2 + 0.22 * u, bot - 0.3 * u, x + w / 2 + 0.2 * u, top + 0.24 * u, x + w / 2 - 2, top + 0.27 * u)
  g.closePath()
  fillInk(g, 'rgba(226,240,244,0.95)', 2.6)
  // (the glass and the beer in it: gold, deeper down one side, bubbles rising)
  g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x + w / 2, top); g.lineTo(x + w / 2, bot - 0.06 * u); g.quadraticCurveTo(x + w / 2, bot, x + w / 2 - 0.06 * u, bot)
  g.lineTo(x - w / 2 + 0.06 * u, bot); g.quadraticCurveTo(x - w / 2, bot, x - w / 2, bot - 0.06 * u); g.closePath()
  const beer = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
  beer.addColorStop(0, '#f6b22a'); beer.addColorStop(0.42, '#ffd45a'); beer.addColorStop(1, '#e48a12')
  fillInk(g, beer, 2.6)
  // (the thick glass foot, clear)
  g.fillStyle = 'rgba(236,246,248,0.85)'; g.fillRect(x - w / 2 + 1.5, bot - 0.11 * u, w - 3, 0.1 * u)
  g.strokeStyle = 'rgba(42,26,18,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - w / 2 + 2, bot - 0.11 * u); g.lineTo(x + w / 2 - 2, bot - 0.11 * u); g.stroke()
  const rnd = seeded(7)
  g.fillStyle = 'rgba(255,250,220,0.85)'
  for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(x - w * 0.36 + rnd() * w * 0.72, top + 0.2 * u + rnd() * 0.5 * u, 0.008 * u + rnd() * 0.012 * u, 0, Math.PI * 2); g.fill() }
  gleam(g, x - w / 2 + 0.06 * u, top + 0.16 * u, x + w / 2 - 0.05 * u, bot - 0.14 * u, 0.07 * u)
  // (the foam: heaped over the rim, a bump or two over the side)
  g.beginPath()
  g.moveTo(x - w / 2 - 0.04 * u, top + 0.1 * u)
  const bumps: [number, number, number][] = [[-0.3, -0.01, 0.08], [-0.2, -0.07, 0.1], [-0.07, -0.11, 0.11], [0.07, -0.11, 0.11], [0.19, -0.07, 0.1], [0.3, -0.01, 0.08]]
  for (const [bx, by, br] of bumps) g.arc(x + bx * u, top + by * u, br * u, Math.PI * 1.08, Math.PI * 1.92)
  g.lineTo(x + w / 2 + 0.05 * u, top + 0.08 * u)
  g.quadraticCurveTo(x + w / 2 + 0.06 * u, top + 0.16 * u, x + w / 2 - 0.02 * u, top + 0.14 * u)
  g.quadraticCurveTo(x + 0.05 * u, top + 0.1 * u, x - 0.1 * u, top + 0.13 * u)
  // (a tongue of it run down over the rim)
  g.quadraticCurveTo(x - 0.13 * u, top + 0.27 * u, x - 0.17 * u, top + 0.27 * u)
  g.quadraticCurveTo(x - 0.21 * u, top + 0.27 * u, x - 0.22 * u, top + 0.15 * u)
  g.quadraticCurveTo(x - w / 2 - 0.06 * u, top + 0.18 * u, x - w / 2 - 0.04 * u, top + 0.08 * u)
  g.closePath()
  const foam = g.createLinearGradient(0, top - 0.2 * u, 0, top + 0.2 * u)
  foam.addColorStop(0, '#ffffff'); foam.addColorStop(1, '#f1e8cf')
  fillInk(g, foam, 2.4)
  g.fillStyle = 'rgba(215,200,160,0.5)'
  for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x - w * 0.4 + rnd() * w * 0.8, top - 0.04 * u + rnd() * 0.14 * u, 0.012 * u, 0, Math.PI * 2); g.fill() }
  drops(g, [[x - w * 0.28, y + 0.12 * u, 0.025 * u], [x + w * 0.2, y + 0.02 * u, 0.02 * u], [x + w * 0.05, y + 0.26 * u, 0.022 * u], [x - w * 0.1, y - 0.06 * u, 0.016 * u]])
}
/** a green soju bottle: its cap, its long neck, sloping shoulders, its white label (`kind` its words, `glass` its green) */
function sojuBottle(g: Ctx, x: number, y: number, u: number, glass: [string, string, string], label: string, labelInk: string) {
  const s = u / 240
  g.save(); g.translate(x, y); g.scale(s, s)
  // (glass: deeper green at its edges, a gleam down it)
  g.beginPath()
  g.moveTo(-13, -104); g.lineTo(13, -104); g.lineTo(14, -66); g.bezierCurveTo(16, -48, 36, -40, 36, -12); g.lineTo(36, 104)
  g.quadraticCurveTo(36, 116, 24, 116); g.lineTo(-24, 116); g.quadraticCurveTo(-36, 116, -36, 104); g.lineTo(-36, -12); g.bezierCurveTo(-36, -40, -16, -48, -14, -66); g.closePath()
  const gr = g.createLinearGradient(-36, 0, 36, 0)
  gr.addColorStop(0, glass[0]); gr.addColorStop(0.45, glass[1]); gr.addColorStop(1, glass[2])
  fillInk(g, gr, 3.4)
  // (the cap: a green screw cap, its ridges)
  g.beginPath(); g.roundRect(-15, -124, 30, 22, 3); fillInk(g, '#1f6a34', 3)
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5
  for (let k = -10; k <= 10; k += 5) { g.beginPath(); g.moveTo(k, -121); g.lineTo(k, -105); g.stroke() }
  // (the label: white, its words, a band of green under them)
  g.beginPath(); g.rect(-34, -4, 68, 66); fillInk(g, '#f8f8f2', 2.2)
  g.fillStyle = labelInk; g.fillRect(-34, 46, 68, 8)
  words(g, label, 0, 20, 24, labelInk, { face: HANGUL, weight: 800, max: 60 })
  g.beginPath(); g.ellipse(0, -16, 9, 5, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill()
  gleam(g, -28, -36, 30, 100, 7)
  drops(g, [[22, 78, 4], [-20, 86, 3.4], [10, 96, 3]])
  g.restore()
}
/** a ramune bottle: aqua glass pinched at its neck round its marble, the plastic cap on top, its wave-printed label, bubbles, cold */
function ramune(g: Ctx, x: number, y: number, u: number) {
  const s = u / 260
  g.save(); g.translate(x, y); g.scale(s, s)
  g.beginPath()
  g.moveTo(-14, -112); g.lineTo(14, -112); g.lineTo(13, -98); g.bezierCurveTo(24, -92, 24, -74, 15, -66); g.lineTo(12, -60)
  g.bezierCurveTo(20, -44, 34, -36, 34, -10); g.lineTo(34, 108); g.quadraticCurveTo(34, 120, 22, 120); g.lineTo(-22, 120); g.quadraticCurveTo(-34, 120, -34, 108)
  g.lineTo(-34, -10); g.bezierCurveTo(-34, -36, -20, -44, -12, -60); g.lineTo(-15, -66); g.bezierCurveTo(-24, -74, -24, -92, -13, -98); g.closePath()
  const gr = g.createLinearGradient(-34, 0, 34, 0)
  gr.addColorStop(0, 'rgba(92,178,206,0.96)'); gr.addColorStop(0.45, 'rgba(176,230,244,0.96)'); gr.addColorStop(1, 'rgba(70,150,190,0.96)')
  fillInk(g, gr, 3.4)
  // (the marble in its chamber, the pinch under it)
  g.beginPath(); g.arc(0, -82, 11, 0, Math.PI * 2)
  const m = g.createRadialGradient(-4, -86, 1, 0, -82, 11); m.addColorStop(0, '#ffffff'); m.addColorStop(1, '#9ad8ea')
  fillInk(g, m, 2.2)
  // (the cap: blue plastic, its ring)
  g.beginPath(); g.roundRect(-17, -132, 34, 22, 5); fillInk(g, '#1f5ab0', 3)
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-13, -128, 26, 4)
  // (the label: blue, a white wave along it, ラムネ on it)
  g.beginPath(); g.rect(-34, 8, 68, 48); fillInk(g, '#2a6fd0', 2.2)
  g.strokeStyle = '#ffffff'; g.lineWidth = 2.4
  g.beginPath(); for (let k = -34; k <= 34; k += 4) g.lineTo(k, 46 + Math.sin(k * 0.25) * 3); g.stroke()
  words(g, 'ラムネ', 0, 26, 18, '#ffffff', { weight: 900, max: 60 })
  // (bubbles up through it)
  const rnd = seeded(41)
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.4
  for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(-24 + rnd() * 48, -40 + rnd() * 150 - (rnd() < 0.3 ? 30 : 0), 1.5 + rnd() * 2.5, 0, Math.PI * 2); g.stroke() }
  gleam(g, -27, -30, 28, 104, 7)
  drops(g, [[24, 80, 4], [-22, 92, 3.6], [12, 100, 3], [-14, -20, 3]])
  g.restore()
}
/** a little cultured-milk bottle: waisted, its red foil top, milky white, a red band round it */
function milkBottle(g: Ctx, x: number, y: number, u: number) {
  const s = u / 150
  g.save(); g.translate(x, y); g.scale(s, s)
  g.beginPath()
  g.moveTo(-20, -60); g.lineTo(20, -60); g.bezierCurveTo(30, -48, 30, -22, 22, -8); g.bezierCurveTo(16, 4, 16, 14, 26, 28); g.lineTo(28, 62)
  g.quadraticCurveTo(28, 72, 18, 72); g.lineTo(-18, 72); g.quadraticCurveTo(-28, 72, -28, 62); g.lineTo(-26, 28); g.bezierCurveTo(-16, 14, -16, 4, -22, -8); g.bezierCurveTo(-30, -22, -30, -48, -20, -60); g.closePath()
  const gr = g.createLinearGradient(-28, 0, 28, 0)
  gr.addColorStop(0, '#f1d8cc'); gr.addColorStop(0.4, '#fffaf5'); gr.addColorStop(1, '#e9c8bb')
  fillInk(g, gr, 2.8)
  g.beginPath(); g.ellipse(0, -62, 22, 6, 0, 0, Math.PI * 2); fillInk(g, '#e2232a', 2.4)
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-6, -64, 8, 2, 0, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.rect(-24, 32, 48, 22); fillInk(g, '#e2232a', 2)
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 43, 13, 6, 0, 0, Math.PI * 2); g.fill()
  gleam(g, -20, -48, 22, 60, 6)
  g.restore()
}
/** a tall highball: clear glass, ice in it, the whisky and soda pale gold, bubbles, a slice of lemon on its rim */
function highball(g: Ctx, x: number, y: number, u: number, ink = INK) {
  const w = 0.5 * u, h = 1.0 * u, top = y - h / 2, bot = y + h / 2
  g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x - w / 2 + 0.04 * u, bot - 0.04 * u); g.quadraticCurveTo(x - w / 2 + 0.05 * u, bot, x - w / 2 + 0.1 * u, bot)
  g.lineTo(x + w / 2 - 0.1 * u, bot); g.quadraticCurveTo(x + w / 2 - 0.05 * u, bot, x + w / 2 - 0.04 * u, bot - 0.04 * u); g.lineTo(x + w / 2, top); g.closePath()
  g.fillStyle = 'rgba(235,245,248,0.35)'; g.fill()
  // (the drink: up to under the rim)
  g.save(); g.clip()
  const gr = g.createLinearGradient(0, top + 0.1 * u, 0, bot)
  gr.addColorStop(0, '#fff2bf'); gr.addColorStop(1, '#efbf4a')
  g.fillStyle = gr; g.fillRect(x - w, top + 0.1 * u, 2 * w, h)
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - w, top + 0.1 * u, 2 * w, 0.02 * u)
  // (ice: three cubes, rounded, lit)
  for (const [ix, iy, a] of [[-0.08, 0.18, 0.25], [0.1, 0.36, -0.3], [-0.05, 0.56, 0.5]] as const) {
    g.save(); g.translate(x + ix * u, top + iy * u); g.rotate(a)
    g.beginPath(); g.roundRect(-0.12 * u, -0.11 * u, 0.24 * u, 0.22 * u, 0.04 * u)
    g.fillStyle = 'rgba(255,255,255,0.72)'; g.fill(); g.strokeStyle = 'rgba(150,170,180,0.8)'; g.lineWidth = 1.6; g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(-0.09 * u, -0.08 * u, 0.08 * u, 0.03 * u)
    g.restore()
  }
  const rnd = seeded(23)
  g.fillStyle = 'rgba(255,255,255,0.9)'
  for (let k = 0; k < 18; k++) { g.beginPath(); g.arc(x - w * 0.4 + rnd() * w * 0.8, top + 0.3 * u + rnd() * 0.62 * u, 0.008 * u + rnd() * 0.01 * u, 0, Math.PI * 2); g.fill() }
  g.restore()
  g.lineWidth = 2.6; g.strokeStyle = ink; g.lineJoin = 'round'
  g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x - w / 2 + 0.04 * u, bot - 0.04 * u); g.quadraticCurveTo(x - w / 2 + 0.05 * u, bot, x - w / 2 + 0.1 * u, bot)
  g.lineTo(x + w / 2 - 0.1 * u, bot); g.quadraticCurveTo(x + w / 2 - 0.05 * u, bot, x + w / 2 - 0.04 * u, bot - 0.04 * u); g.lineTo(x + w / 2, top); g.stroke()
  g.beginPath(); g.ellipse(x, top, w / 2, 0.035 * u, 0, 0, Math.PI * 2); g.stroke()
  // (the thick glass bottom)
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w / 2 + 0.07 * u, bot - 0.08 * u, w - 0.14 * u, 0.06 * u)
  gleam(g, x - w / 2 + 0.05 * u, top + 0.08 * u, x + w / 2 - 0.05 * u, bot - 0.12 * u, 0.055 * u)
  // (the lemon slice over its rim: a wheel, cut to its middle)
  const lx = x + w / 2 - 0.04 * u, ly = top + 0.02 * u, lr = 0.17 * u
  g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2.2, ink)
  g.beginPath(); g.arc(lx, ly, lr * 0.8, 0, Math.PI * 2); g.fillStyle = '#fff3a8'; g.fill()
  g.strokeStyle = '#ffe14d'; g.lineWidth = 2
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a) * lr * 0.8, ly + Math.sin(a) * lr * 0.8); g.stroke() }
  drops(g, [[x - w * 0.3, y + 0.3 * u, 0.022 * u], [x + w * 0.28, y + 0.12 * u, 0.018 * u], [x + w * 0.1, y + 0.4 * u, 0.02 * u]])
}
/** a sour in its glass (for the list of what's poured): a round tumbler, pale, a wedge of lemon */
function sourGlass(g: Ctx, x: number, y: number, u: number) {
  const w = 0.62 * u, h = 0.72 * u, top = y - h / 2, bot = y + h / 2
  g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x - w / 2 + 0.05 * u, bot); g.lineTo(x + w / 2 - 0.05 * u, bot); g.lineTo(x + w / 2, top); g.closePath()
  const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#f4fbe0'); gr.addColorStop(1, '#d8eea0')
  fillInk(g, gr, 2.4)
  g.beginPath(); g.moveTo(x + w * 0.1, top - 0.02 * u); g.arc(x + w * 0.1, top, 0.18 * u, Math.PI, 0); g.closePath(); fillInk(g, '#ffe14d', 2)
  gleam(g, x - w / 2 + 0.06 * u, top + 0.08 * u, x + w / 2 - 0.06 * u, bot - 0.06 * u, 0.06 * u)
}
/** a bunch of green grapes, its leaf and stem */
function grapes(g: Ctx, x: number, y: number, r: number) {
  g.beginPath(); g.moveTo(x, y - r * 2.2); g.quadraticCurveTo(x + r * 0.3, y - r * 3, x + r * 0.9, y - r * 3.1); g.lineWidth = 2.2; g.strokeStyle = '#5a3a1a'; g.stroke()
  g.beginPath(); g.ellipse(x - r * 1.1, y - r * 2.6, r * 1.1, r * 0.6, -0.5, 0, Math.PI * 2); fillInk(g, '#4f9a3a', 1.8)
  for (const [gx, gy] of [[-1, -1.6], [1, -1.6], [0, -1.7], [-1.5, -0.6], [-0.5, -0.6], [0.5, -0.6], [1.5, -0.6], [-1, 0.4], [0, 0.4], [1, 0.4], [-0.5, 1.4], [0.5, 1.4], [0, 2.3]]) {
    g.beginPath(); g.arc(x + gx * r, y + gy * r, r * 0.62, 0, Math.PI * 2); fillInk(g, '#a8d65a', 1.6)
    g.fillStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.arc(x + gx * r - r * 0.2, y + gy * r - r * 0.22, r * 0.16, 0, Math.PI * 2); g.fill()
  }
}
/** a clock face (the hours' badge) */
function clockIcon(g: Ctx, x: number, y: number, r: number, ink: string) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = 2.4; g.strokeStyle = ink; g.stroke()
  g.beginPath(); g.moveTo(x, y - r * 0.62); g.lineTo(x, y); g.lineTo(x + r * 0.45, y + r * 0.2); g.stroke()
}
/** a snowflake, six arms each branched */
function snowflake(g: Ctx, x: number, y: number, r: number, ink: string) {
  g.save(); g.translate(x, y); g.strokeStyle = ink; g.lineWidth = 2; g.lineCap = 'round'
  for (let k = 0; k < 6; k++) {
    g.rotate(Math.PI / 3)
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.28, -r * 0.78); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.28, -r * 0.78); g.stroke()
  }
  g.restore()
}
/** a heart */
function heart(g: Ctx, x: number, y: number, r: number, fill: string) {
  g.beginPath(); g.moveTo(x, y + r * 0.9)
  g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.45)
  g.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9)
  g.closePath(); fillInk(g, fill, 1.8)
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The six flyers, each on its paper (0, 0)-(FW, FH)

/** ① HAPPY HOUR: a red head over a yellow sheet with the sun's rays out from behind a jockey of draught; 生ビール, and 一杯目 半額 in a burst */
function paintHappy(g: Ctx) {
  g.fillStyle = '#ffd23c'; g.fillRect(0, 0, FW, FH)
  g.save(); g.translate(FW / 2, 226)
  g.fillStyle = '#ffe582'
  for (let k = 0; k < 18; k++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(320, -36); g.lineTo(320, 36); g.closePath(); g.fill() }
  g.restore()
  // (the head: red, a line of cream under it; HAPPY HOUR, the hours in a cream pill)
  g.fillStyle = '#d42a22'; g.fillRect(0, 0, FW, 96)
  g.fillStyle = '#fff1c2'; g.fillRect(0, 96, FW, 4)
  g.fillStyle = '#8e1410'; g.fillRect(0, 100, FW, 3)
  words(g, 'HAPPY HOUR', FW / 2, 36, 40, '#fff4cc', { face: LATIN, weight: 900, spacing: 1, shadow: 'rgba(90,10,6,0.6)', max: FW - 28 })
  g.beginPath(); g.roundRect(FW / 2 - 92, 58, 184, 30, 15); g.fillStyle = '#fff4cc'; g.fill()
  clockIcon(g, FW / 2 - 70, 73, 9, '#d42a22')
  words(g, '16:30 – 18:00', FW / 2 + 12, 74, 21, '#d42a22', { face: LATIN, weight: 900 })
  beerMug(g, FW / 2 - 14, 204, 150)
  brushText(g, '生ビール', FW / 2, 314, 60, { fill: '#2a1a12', edge: '#fff8e0', shadow: 'rgba(120,60,0,0.3)' })
  // (一杯目 on the left, 半額 in a red burst on the right)
  words(g, '一杯目', 90, 398, 36, '#2a1a12', { edge: '#fff8e0', edgeW: 6 })
  burst(g, 228, 396, 34, 47, 14, 0.1, 3); fillInk(g, '#d42a22', 2.6)
  burst(g, 228, 396, 28, 39, 14, 0.1, 3); g.strokeStyle = '#fff4cc'; g.lineWidth = 2; g.stroke()
  brushText(g, '半額', 228, 398, 36, { fill: '#fff8e0', shadow: 'rgba(80,0,0,0.4)' })
}
/** ② 新入荷！ Korean soju: a mint sheet, 新入荷！ on a yellow burst, two bottles (soju, green grape), 소주 and 韓国焼酎 by them, the price on
 * a green foot */
function paintSoju(g: Ctx) {
  g.fillStyle = '#eef7e8'; g.fillRect(0, 0, FW, FH)
  g.fillStyle = 'rgba(190,226,176,0.45)'
  for (let k = -FH; k < FW; k += 26) { g.beginPath(); g.moveTo(k, FH); g.lineTo(k + FH, 0); g.lineTo(k + FH + 10, 0); g.lineTo(k + 10, FH); g.closePath(); g.fill() }
  g.save(); g.translate(110, 60); g.rotate(-0.08); g.scale(1.5, 1); burst(g, 0, 0, 34, 50, 18, 0.2, 5); g.restore()
  fillInk(g, '#ffe14d', 2.4)
  g.save(); g.translate(110, 62); g.rotate(-0.08)
  brushText(g, '新入荷！', 0, 0, 36, { fill: '#d42a22', edge: '#ffffff', shadow: 'rgba(0,0,0,0.2)' })
  g.restore()
  sojuBottle(g, 84, 230, 210, ['#1f6e38', '#5fb46e', '#1a5a30'], '소주', '#1f7a3a')
  sojuBottle(g, 150, 244, 192, ['#4f8f2a', '#a6d870', '#3f7a22'], '청포도', '#3f8a2a')
  // (the words by them: 소주 big, 韓国焼酎 under it)
  words(g, '소주', 252, 140, 58, '#1f7a3a', { face: HANGUL, weight: 800, edge: '#ffffff', edgeW: 7 })
  brushText(g, '韓国', 252, 206, 40, { fill: '#2a1a12', edge: '#ffffff' })
  brushText(g, '焼酎', 252, 252, 40, { fill: '#2a1a12', edge: '#ffffff' })
  // (青ぶどうも, a bunch of grapes by it)
  grapes(g, 258, 316, 7)
  words(g, '青ぶどうも', FW / 2, 362, 28, '#2f7a24', { face: KAI, weight: 700, edge: '#ffffff', edgeW: 6 })
  // (the price on the green foot)
  g.fillStyle = '#1f7a3a'; g.fillRect(0, 388, FW, FH - 388)
  g.fillStyle = '#ffe14d'; g.fillRect(0, 388, FW, 4)
  words(g, '一本', 78, 420, 26, '#ffffff')
  words(g, '¥120', 168, 418, 42, '#ffffff', { face: LATIN, weight: 900, shadow: 'rgba(0,0,0,0.3)' })
  words(g, '〜', 246, 422, 26, '#ffffff')
}
/** ③ 飲み放題: a cream notice in a navy double frame, 飲み放題 in the brush, 90分 in a red seal, the price, what's poured with a row of
 * glasses */
function paintNomihoudai(g: Ctx) {
  g.fillStyle = '#faf3e2'; g.fillRect(0, 0, FW, FH)
  g.strokeStyle = '#1c2a4a'; g.lineWidth = 6; g.strokeRect(12, 12, FW - 24, FH - 24)
  g.lineWidth = 1.6; g.strokeRect(21, 21, FW - 42, FH - 42)
  // (the frame's corners: a small diamond each)
  g.fillStyle = '#c4161c'
  for (const [cx, cy] of [[21, 21], [FW - 21, 21], [21, FH - 21], [FW - 21, FH - 21]]) { g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 6, cy); g.lineTo(cx, cy + 6); g.lineTo(cx - 6, cy); g.closePath(); g.fill() }
  brushText(g, '飲み放題', FW / 2, 78, 62, { fill: '#1c2a4a', shadow: 'rgba(0,0,0,0.12)' })
  g.strokeStyle = '#c4161c'; g.lineWidth = 2
  g.beginPath(); g.moveTo(52, 124); g.lineTo(FW / 2 - 12, 124); g.moveTo(FW / 2 + 12, 124); g.lineTo(FW - 52, 124); g.stroke()
  g.fillStyle = '#c4161c'; g.beginPath(); g.moveTo(FW / 2, 118); g.lineTo(FW / 2 + 6, 124); g.lineTo(FW / 2, 130); g.lineTo(FW / 2 - 6, 124); g.closePath(); g.fill()
  // (90分 in a red seal, its ring worn a little)
  g.beginPath(); g.arc(FW / 2, 186, 50, 0, Math.PI * 2); g.fillStyle = '#c4161c'; g.fill()
  g.beginPath(); g.arc(FW / 2, 186, 43, 0, Math.PI * 2); g.strokeStyle = '#faf3e2'; g.lineWidth = 2; g.stroke()
  words(g, '90', FW / 2 - 12, 188, 40, '#faf3e2', { face: LATIN, weight: 900 })
  brushText(g, '分', FW / 2 + 26, 194, 26, { fill: '#faf3e2' })
  // (the price)
  words(g, '¥', FW / 2 - 100, 272, 36, '#2a1a12', { face: LATIN, weight: 900 })
  words(g, '1,500', FW / 2 + 14, 268, 62, '#2a1a12', { face: LATIN, weight: 900, shadow: 'rgba(196,22,28,0.25)' })
  // (a row of what's poured: a jockey, a highball, a sour)
  beerMug(g, 92, 326, 48)
  highball(g, FW / 2, 324, 56)
  sourGlass(g, 222, 332, 48)
  words(g, 'ビール・ハイボール', FW / 2, 378, 20, '#3a3a3a', { weight: 700, max: FW - 64 })
  words(g, 'サワー・ソフトドリンク', FW / 2, 403, 20, '#3a3a3a', { weight: 700, max: FW - 64 })
}
/** ④ 夏季限定 ラムネ: a summer sky, a cloud and the sun's light across it, 夏季限定 on a red ribbon, a ramune bottle in the middle with
 * ice at its foot, ラムネ in blue edged white, よく冷えてます between two snowflakes */
function paintRamune(g: Ctx) {
  const sky = g.createLinearGradient(0, 0, 0, FH)
  sky.addColorStop(0, '#58bde9'); sky.addColorStop(0.6, '#a9e0f6'); sky.addColorStop(1, '#e8f8ff')
  g.fillStyle = sky; g.fillRect(0, 0, FW, FH)
  g.fillStyle = 'rgba(255,255,255,0.22)'
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(FW, 0); g.lineTo(FW - 120 - k * 70, FH); g.lineTo(FW - 80 - k * 70, FH); g.closePath(); g.fill() }
  g.fillStyle = '#ffffff'
  for (const [cx, cy, r] of [[46, 300, 30], [84, 286, 38], [124, 302, 26], [20, 312, 18], [272, 160, 22], [298, 150, 26]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill() }
  g.fillRect(20, 300, 104, 26)
  ribbon(g, FW / 2, 50, 168, 44, '#d42a22', '#9a1a14')
  brushText(g, '夏季限定', FW / 2, 52, 32, { fill: '#fff8e0', shadow: 'rgba(60,0,0,0.35)' })
  // (ice at the bottle's foot)
  for (const [ix, iy, a] of [[118, 298, 0.3], [200, 300, -0.4], [152, 304, 0.1]] as const) {
    g.save(); g.translate(ix, iy); g.rotate(a); g.beginPath(); g.roundRect(-16, -14, 32, 28, 6); fillInk(g, 'rgba(255,255,255,0.85)', 1.8, '#3a7aa8')
    g.fillStyle = '#ffffff'; g.fillRect(-11, -10, 10, 4); g.restore()
  }
  ramune(g, FW / 2, 196, 232)
  brushText(g, 'ラムネ', FW / 2, 352, 66, { fill: '#1f5ab0', edge: '#ffffff', shadow: 'rgba(0,40,90,0.3)' })
  snowflake(g, 46, 404, 11, '#1f5ab0'); snowflake(g, FW - 46, 404, 11, '#1f5ab0')
  words(g, 'よく冷えてます', FW / 2, 404, 26, '#1f5ab0', { face: KAI, weight: 700, edge: '#ffffff', edgeW: 6 })
}
/** ⑤ 乳酸菌ドリンク, two for ¥30 off: a pink dotted sheet under a scalloped edge, 乳酸菌 in the brush, two little bottles and a heart, 2本で
 * and ¥30引き in a red burst */
function paintNyusan(g: Ctx) {
  g.fillStyle = '#fff3f5'; g.fillRect(0, 0, FW, FH)
  g.fillStyle = '#f9d2dd'
  for (let yy = 70; yy < FH; yy += 28) for (let xx = (yy / 28) % 2 ? 14 : 0; xx < FW + 14; xx += 28) { g.beginPath(); g.arc(xx, yy, 5, 0, Math.PI * 2); g.fill() }
  const glow = g.createRadialGradient(FW / 2, 240, 40, FW / 2, 240, 200)
  glow.addColorStop(0, 'rgba(255,255,255,0.9)'); glow.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = glow; g.fillRect(0, 0, FW, FH)
  // (the scalloped head)
  g.fillStyle = '#e8708f'; g.fillRect(0, 0, FW, 22)
  for (let xx = 0; xx <= FW; xx += 24) { g.beginPath(); g.arc(xx + 12, 22, 12, 0, Math.PI); g.fill() }
  brushText(g, '乳酸菌', FW / 2, 86, 58, { fill: '#b8305a', edge: '#ffffff', shadow: 'rgba(120,0,40,0.2)' })
  words(g, 'ドリンク', FW / 2, 140, 34, '#b8305a', { edge: '#ffffff', edgeW: 6, spacing: 4 })
  milkBottle(g, 116, 236, 128)
  milkBottle(g, 200, 240, 128)
  heart(g, 158, 186, 12, '#ff7fa0')
  words(g, '2本で', 84, 366, 38, '#2a1a12', { edge: '#ffffff', edgeW: 6 })
  burst(g, 224, 372, 48, 66, 16, 0.05, 9); fillInk(g, '#d42a22', 2.6)
  burst(g, 224, 372, 41, 56, 16, 0.05, 9); g.strokeStyle = '#fff4cc'; g.lineWidth = 2; g.stroke()
  words(g, '¥30', 224, 358, 34, '#fff8e0', { face: LATIN, weight: 900 })
  brushText(g, '引き', 224, 392, 26, { fill: '#fff8e0' })
}
/** ⑥ ハイボール, ¥100 off from the second: a bar's navy, a gold double frame, bubbles rising, ハイボール in gold, a tall glass, the offer */
function paintHighball(g: Ctx) {
  const bg = g.createRadialGradient(FW / 2, 200, 30, FW / 2, 220, 300)
  bg.addColorStop(0, '#2b4372'); bg.addColorStop(1, '#121c33')
  g.fillStyle = bg; g.fillRect(0, 0, FW, FH)
  const rnd = seeded(61)
  g.strokeStyle = 'rgba(232,196,90,0.25)'; g.lineWidth = 1.4
  for (let k = 0; k < 26; k++) { g.beginPath(); g.arc(rnd() * FW, rnd() * FH, 2 + rnd() * 6, 0, Math.PI * 2); g.stroke() }
  g.strokeStyle = '#d9b45a'; g.lineWidth = 3; g.strokeRect(12, 12, FW - 24, FH - 24)
  g.lineWidth = 1; g.strokeRect(19, 19, FW - 38, FH - 38)
  brushText(g, 'ハイボール', FW / 2, 70, 52, { fill: '#f0cf6a', edge: '#0d1428', shadow: 'rgba(0,0,0,0.5)', shine: '#fff6d0' })
  highball(g, FW / 2 - 6, 200, 150, '#0d1428')
  g.strokeStyle = '#d9b45a'; g.lineWidth = 2
  g.beginPath(); g.moveTo(44, 300); g.lineTo(FW / 2 - 10, 300); g.moveTo(FW / 2 + 10, 300); g.lineTo(FW - 44, 300); g.stroke()
  g.fillStyle = '#d9b45a'; g.beginPath(); g.moveTo(FW / 2, 294); g.lineTo(FW / 2 + 6, 300); g.lineTo(FW / 2, 306); g.lineTo(FW / 2 - 6, 300); g.closePath(); g.fill()
  words(g, '2杯目から', FW / 2, 338, 32, '#f4efe2', { shadow: 'rgba(0,0,0,0.5)' })
  words(g, '¥100 OFF', FW / 2, 394, 50, '#f0cf6a', { face: LATIN, weight: 900, shadow: 'rgba(0,0,0,0.55)', max: FW - 48 })
}

/** a print's finish over the paper: its grain, the ink a little worn here and there, darker toward its edges, a few specks, its edge */
function printed(g: Ctx, seed: number) {
  const rnd = seeded(seed)
  g.save()
  g.globalCompositeOperation = 'multiply'
  const tile = grain()
  g.fillStyle = g.createPattern(tile, 'repeat')!; g.fillRect(0, 0, FW, FH)
  g.globalCompositeOperation = 'source-over'
  // (worn: a few pale patches where the ink took thinly)
  for (let k = 0; k < 10; k++) {
    const x = rnd() * FW, y = rnd() * FH, r = 20 + rnd() * 50
    const wr = g.createRadialGradient(x, y, 0, x, y, r)
    wr.addColorStop(0, 'rgba(255,252,240,0.1)'); wr.addColorStop(1, 'rgba(255,252,240,0)')
    g.fillStyle = wr; g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const v = g.createRadialGradient(FW / 2, FH / 2, FH * 0.32, FW / 2, FH / 2, FH * 0.78)
  v.addColorStop(0, 'rgba(110,80,40,0)'); v.addColorStop(1, 'rgba(110,80,40,0.16)')
  g.fillStyle = v; g.fillRect(0, 0, FW, FH)
  g.fillStyle = 'rgba(90,70,40,0.2)'
  for (let k = 0; k < 24; k++) { g.beginPath(); g.arc(rnd() * FW, rnd() * FH, 0.5 + rnd(), 0, Math.PI * 2); g.fill() }
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 2; g.strokeRect(1, 1, FW - 2, FH - 2)
  g.restore()
}
/** masking tape over the paper's two top corners, out past its edge onto the fridge: within the cell's margin (a longer piece ran over
 * into the cell above and beside, a scrap of tape under the next flyer's corners) */
function taped(g: Ctx, seed: number) {
  const rnd = seeded(seed)
  g.save()
  g.beginPath(); g.rect(-FM, -FM, FCW, FCH); g.clip()
  for (const [cx, a] of [[0, -0.72], [FW, 0.72]] as const) {
    g.save()
    g.translate(cx + (cx ? -8 : 8), 8)
    g.rotate(a + (rnd() - 0.5) * 0.16)
    g.fillStyle = 'rgba(238,228,198,0.93)'; g.fillRect(-20, -7, 40, 14)
    g.fillStyle = 'rgba(160,140,100,0.25)'; g.fillRect(-20, -7, 40, 1.5); g.fillRect(-20, 5.5, 40, 1.5)
    g.fillStyle = 'rgba(238,228,198,0.93)'
    for (let k = -7; k < 7; k += 3) { g.fillRect(-21.5, k, 1.5, 1.5); g.fillRect(20, k + 1.5, 1.5, 1.5) }
    g.restore()
  }
  g.restore()
}

/** each flyer's picture and its cell (column, row) */
export const FLYER_ART = {
  happy: { cell: [0, 0], paint: paintHappy },
  soju: { cell: [1, 0], paint: paintSoju },
  nomihoudai: { cell: [2, 0], paint: paintNomihoudai },
  ramune: { cell: [0, 1], paint: paintRamune },
  nyusan: { cell: [1, 1], paint: paintNyusan },
  highball: { cell: [2, 1], paint: paintHighball },
} as const
export type FlyerArt = keyof typeof FLYER_ART
/** the characters the flyers set in the sign's brush face (signFont's SIGN_CHARS and index.html's request for it have them) */
export const FLYER_BRUSH_CHARS = '生ビール半額新入荷！韓国焼酎飲み放題分夏季限定ラムネ乳酸菌引きハイボール'
/** all six, each in its cell: its paper (clipped to it), printed, its top corners taped */
export function paintFlyerAtlas(g: Ctx) {
  g.clearRect(0, 0, FLYER_ATLAS[0], FLYER_ATLAS[1])
  Object.values(FLYER_ART).forEach((f, k) => {
    g.save()
    g.translate(f.cell[0] * FCW + FM, f.cell[1] * FCH + FM)
    g.save()
    g.beginPath(); g.rect(0, 0, FW, FH); g.clip()
    f.paint(g)
    printed(g, 131 + k * 17)
    g.restore()
    taped(g, 19 + k * 5)
    g.restore()
  })
}
