// The food channel, the sea's and the coded one (item 1886), on both sets alike: drawn with tvBrush at the size of doorTvShows' programmes, their still parts painted once
// and only what moves drawn each time. Nobody's programme copied: a cook at her counter and the pan close to, a manta and a reef, a coded channel that clears now and then.
import { TV_CAPTIONS } from '@/data/tvChannels'
import type { Lang } from '@/data/i18n'
import { unit2 } from '@/game/staff/commute'
import { PIC_H, PIC_W, box, dot, limb, oval, painted, poly, rr, say, type G } from './tvBrush'

const W = PIC_W, H = PIC_H
const clamp = (u: number) => Math.max(0, Math.min(1, u))
const ease = (u: number) => { const v = clamp(u); return v * v * (3 - 2 * v) }
/** a colour part of the way from one to another (`#rrggbb` both) */
function mix(a: string, b: string, k: number) {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16)
  return `rgb(${[1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k)).join(',')})`
}
function down(g: G, y0: number, y1: number, stops: readonly (readonly [number, string])[]) {
  const c = g.createLinearGradient(0, y0, 0, y1)
  for (const [k, s] of stops) c.addColorStop(k, s)
  return c
}
/** a soft puff (steam, a haze of light), painted once and laid on by its middle */
const puff = (rgb: string) => painted(`puff-${rgb}`, (g) => {
  const c = g.createRadialGradient(32, 32, 2, 32, 32, 31)
  c.addColorStop(0, `rgba(${rgb},0.5)`); c.addColorStop(0.5, `rgba(${rgb},0.2)`); c.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = c; g.fillRect(0, 0, 64, 64)
}, 64, 64)
function steam(g: G, x: number, y: number, t: number, n: number, size: number, high: number) {
  for (let i = 0; i < n; i++) {
    const u = (t * 0.28 + i / n) % 1, s = size * (0.5 + u)
    g.globalAlpha = Math.sin(Math.PI * u) * 0.75
    g.drawImage(puff('255,255,255'), x + (i - (n - 1) / 2) * size * 0.42 + Math.sin(t * 0.9 + i * 2.1) * 9 * u - s / 2, y - high * u - s / 2, s, s)
  }
  g.globalAlpha = 1
}
/** the line under a picture: a dark band fading in from the left, its words on it */
function caption(g: G, s: string, lang: Lang, t: number, edge: string) {
  const k = ease(t / 0.5), w = 330
  if (k <= 0) return
  const c = g.createLinearGradient(20, 0, 20 + w, 0)
  c.addColorStop(0, 'rgba(8,12,20,0.82)'); c.addColorStop(0.75, 'rgba(8,12,20,0.6)'); c.addColorStop(1, 'rgba(8,12,20,0)')
  g.globalAlpha = k
  g.fillStyle = c; g.fillRect(20, 240, w, 30)
  g.fillStyle = edge; g.fillRect(20, 240, 4, 30)
  say(g, s, 34, 255.5, { lang, px: 19, max: w - 40 })
  g.globalAlpha = 1
}

// ------------------------------------------------------------------------------------------------ the food
type Fish = { flesh: string; skin: string; done: string; bars: string }
const FISH: readonly [Fish, Fish] = [
  { flesh: '#f39a6c', skin: '#c9b9a8', done: '#b4561c', bars: '#ffd2b0' },
  { flesh: '#d9b9a4', skin: '#5f7f92', done: '#8f4a1e', bars: '#2c4456' },
]
/** a fillet lying flat, its head end to the left: skin along its top edge, its flesh's lines, browner and glossier as it cooks */
function fillet(g: G, x: number, y: number, s: number, turn: number, f: Fish, cooked: number, shine: number) {
  g.save()
  g.translate(x, y); g.rotate(turn); g.scale(s, s)
  const shape = () => {
    g.beginPath(); g.moveTo(-74, 8)
    g.bezierCurveTo(-72, -24, -34, -34, 4, -31); g.bezierCurveTo(40, -29, 66, -16, 78, 2)
    g.bezierCurveTo(70, 22, 36, 31, 0, 31); g.bezierCurveTo(-38, 32, -72, 30, -74, 8); g.closePath()
  }
  g.save(); g.translate(3, 7); shape(); g.fillStyle = 'rgba(20,8,2,0.4)'; g.fill(); g.restore()
  shape(); g.fillStyle = mix(f.flesh, f.done, cooked); g.fill()
  g.save(); shape(); g.clip()
  // (the skin's edge, and the flesh's lines leaning back from it)
  g.fillStyle = mix(f.skin, '#4a2410', cooked * 0.7)
  g.beginPath(); g.moveTo(-80, -40); g.lineTo(84, -40); g.lineTo(84, -6); g.bezierCurveTo(50, -24, -30, -28, -80, 0); g.closePath(); g.fill()
  g.strokeStyle = mix(f.bars, '#f0a050', cooked * 0.6); g.lineWidth = 2.4; g.lineCap = 'round'; g.globalAlpha = 0.75
  for (let i = -3; i <= 4; i++) { g.beginPath(); g.moveTo(i * 17 - 8, 34); g.quadraticCurveTo(i * 17 - 1, 8, i * 17 + 9, -14); g.stroke() }
  // (browned at its edges, and what it shines with)
  g.globalAlpha = cooked * 0.55
  g.strokeStyle = '#4a1d08'; g.lineWidth = 9; shape(); g.stroke()
  g.globalAlpha = shine * 0.85
  g.fillStyle = '#ffe9c4'
  oval(g, -22, -4, 26, 4.5, '#ffe9c4'); oval(g, 28, 6, 17, 3.2, '#fff4de'); oval(g, -44, 12, 8, 2.4, '#fff4de')
  g.restore()
  g.globalAlpha = 1
  g.restore()
}
function paintKitchen(g: G) {
  g.fillStyle = down(g, 0, 200, [[0, '#f8ecd2'], [1, '#e2c797']]); g.fillRect(0, 0, W, 200)
  g.strokeStyle = 'rgba(150,108,58,0.18)'; g.lineWidth = 1
  for (let x = 12; x <= W; x += 28) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 200); g.stroke() }
  for (let y = 14; y < 200; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  // the window: the town going dark, a herb pot on its sill
  box(g, 22, 22, 128, 104, 4, '#7d5230')
  g.fillStyle = down(g, 30, 118, [[0, '#26386a'], [0.6, '#a8627a'], [1, '#f3a565']]); g.fillRect(30, 30, 112, 88)
  poly(g, [30, 118, 30, 92, 50, 80, 70, 92, 70, 86, 92, 86, 92, 98, 112, 84, 142, 100, 142, 118], '#1d2540')
  for (let i = 0; i < 9; i++) { g.fillStyle = '#ffd98a'; g.fillRect(36 + i * 12, 101 + (i % 3) * 5, 4, 3) }
  g.fillStyle = '#8d5f38'; g.fillRect(84, 30, 5, 88); g.fillRect(16, 118, 140, 9)
  box(g, 38, 98, 26, 21, 3, '#b5552f')
  for (let i = 0; i < 11; i++) oval(g, 36 + unit2(i, 3) * 30, 84 + unit2(i, 5) * 13, 7, 4, i % 2 ? '#4f8a42' : '#3a6f34')
  // the shelf: bowls, a teapot, jars
  g.fillStyle = '#8d5f38'; g.fillRect(352, 78, 146, 7); g.fillStyle = 'rgba(60,30,10,0.25)'; g.fillRect(352, 85, 146, 5)
  for (let i = 0; i < 3; i++) { oval(g, 380, 74 - i * 8, 20, 6, '#24466e'); oval(g, 380, 71 - i * 8, 20, 5.5, '#f3f0e6') }
  oval(g, 424, 63, 17, 14, '#3a3f45'); limb(g, 408, 60, 399, 52, 5, '#3a3f45'); oval(g, 424, 49, 9, 3, '#23272c')
  for (const [x, c] of [[456, '#d98f3a'], [482, '#7b9a4a']] as const) { box(g, x - 10, 48, 21, 30, 4, 'rgba(255,255,255,0.7)'); box(g, x - 8, 58, 17, 18, 3, c); box(g, x - 9, 44, 19, 6, 2, '#6b4526') }
  // the counter
  g.fillStyle = down(g, 200, H, [[0, '#c68a4e'], [1, '#85501f']]); g.fillRect(0, 200, W, H - 200)
  g.fillStyle = '#e5b077'; g.fillRect(0, 197, W, 6)
  g.strokeStyle = 'rgba(80,40,10,0.22)'; g.lineWidth = 1.5
  for (let i = 0; i < 6; i++) { const y = 212 + i * 13; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(140, y - 5, 330, y + 7, W, y - 2); g.stroke() }
  // what's laid out on it: butter in its dish, soy sauce, half a lemon, ginger
  oval(g, 76, 236, 44, 13, '#dfe7ea'); oval(g, 76, 233, 38, 10, '#f7fafb'); box(g, 56, 212, 40, 20, 3, '#ffe28a'); g.fillStyle = '#ffd25a'; g.fillRect(56, 226, 40, 6)
  box(g, 432, 196, 24, 46, 6, '#2c1206'); box(g, 438, 180, 12, 18, 3, '#2c1206'); box(g, 437, 174, 14, 9, 3, '#b8322a'); box(g, 433, 210, 22, 20, 2, '#f1e7d0')
  oval(g, 486, 238, 17, 14, '#f2cf3a'); oval(g, 484, 236, 13, 10.5, '#fbe98a'); dot(g, 484, 236, 2, '#fff8d0')
}
function paintPan(g: G) {
  g.fillStyle = down(g, 0, H, [[0, '#3a3330'], [1, '#1a1614']]); g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(256, 158, 120, 256, 158, 300)
  glow.addColorStop(0, 'rgba(255,140,50,0.4)'); glow.addColorStop(1, 'rgba(255,120,30,0)')
  g.fillStyle = glow; g.fillRect(0, 0, W, H)
  limb(g, 470, 212, 540, 250, 30, '#15110f')
  oval(g, 256, 160, 246, 134, '#0f0d0c'); oval(g, 256, 154, 240, 128, '#4a4441'); oval(g, 256, 158, 228, 118, '#231f1d')
  const oil = g.createRadialGradient(210, 120, 10, 256, 158, 220)
  oil.addColorStop(0, 'rgba(255,214,130,0.5)'); oil.addColorStop(0.5, 'rgba(180,110,40,0.28)'); oil.addColorStop(1, 'rgba(40,20,8,0)')
  g.fillStyle = oil; g.beginPath(); g.ellipse(256, 158, 224, 114, 0, 0, Math.PI * 2); g.fill()
}
function paintTable(g: G) {
  g.fillStyle = down(g, 0, H, [[0, '#2b1a10'], [0.4, '#4a2d19'], [1, '#6b4326']]); g.fillRect(0, 0, W, H)
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2
  for (let i = 0; i < 9; i++) { const y = 60 + i * 27; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, W, y + 3); g.stroke() }
  // (lamps out of focus behind it)
  for (const [x, y, r] of [[70, 34, 40], [180, 20, 28], [330, 26, 34], [452, 40, 46]] as const) g.drawImage(puff('255,190,110'), x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2)
  // the dish: a wide pale plate with a blue rim, its shadow
  oval(g, 262, 192, 186, 68, 'rgba(0,0,0,0.42)'); oval(g, 256, 180, 184, 66, '#dfe6ea'); oval(g, 256, 178, 180, 62, '#fbfcfa')
  g.strokeStyle = '#2f5d93'; g.lineWidth = 5; g.beginPath(); g.ellipse(256, 178, 170, 56, 0, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = '#2f5d93'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(256, 178, 160, 51, 0, 0, Math.PI * 2); g.stroke()
  oval(g, 252, 182, 118, 36, 'rgba(110,60,20,0.22)')
}
/** the cook at her counter, from the waist up, talking as she slices: her head tilting a little, her eyes shut a moment now and then */
function cook(g: G, t: number) {
  const x = 262, sway = Math.sin(t * 0.8) * 2, chop = Math.abs(Math.sin(t * 5.2)), slicing = Math.sin(t * 0.5) > -0.3
  // her body behind the counter
  g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(x - 62, 202); g.bezierCurveTo(x - 62, 156, x - 38, 142, x - 14, 138); g.lineTo(x + 14, 138); g.bezierCurveTo(x + 38, 142, x + 62, 156, x + 62, 202); g.closePath(); g.fill()
  g.fillStyle = '#2f6b58'; g.beginPath(); g.moveTo(x - 30, 202); g.lineTo(x - 25, 160); g.lineTo(x + 25, 160); g.lineTo(x + 30, 202); g.closePath(); g.fill()
  limb(g, x - 24, 161, x - 12, 140, 5, '#2f6b58'); limb(g, x + 24, 161, x + 12, 140, 5, '#2f6b58')
  g.save(); g.translate(x + sway, 104); g.rotate(Math.sin(t * 0.63) * 0.05)
  // (her neck, her hair tied behind, her face)
  box(g, -9, 22, 18, 20, 6, '#e8b996')
  oval(g, 0, -4, 36, 38, '#3b2417'); oval(g, 27, 12, 12, 15, '#3b2417')
  oval(g, 0, 3, 28, 32, '#f6cfae')
  g.fillStyle = '#3b2417'; g.beginPath(); g.moveTo(-30, 2); g.bezierCurveTo(-28, -34, 28, -36, 30, 2); g.bezierCurveTo(20, -14, 6, -20, -8, -17); g.bezierCurveTo(-20, -14, -27, -8, -30, 2); g.closePath(); g.fill()
  box(g, -33, -33, 66, 15, 7, '#d6503f'); dot(g, -20, -26, 2, '#fff'); dot(g, 0, -26, 2, '#fff'); dot(g, 20, -26, 2, '#fff')
  const shut = t % 3.7 < 0.16
  for (const s of [-1, 1]) {
    if (shut) { g.strokeStyle = '#33211a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 11 - 5, 5); g.quadraticCurveTo(s * 11, 8, s * 11 + 5, 5); g.stroke() }
    else { oval(g, s * 11, 4, 4, 5.4, '#33211a'); dot(g, s * 11 + 1.4, 2.2, 1.6, '#ffffff') }
    limb(g, s * 11 - 5, -7, s * 11 + 5, -8, 2, '#4b2f20')
    oval(g, s * 17, 14, 6, 3.4, 'rgba(240,120,100,0.35)')
  }
  const open = 0.5 + 0.5 * Math.sin(t * 11) * Math.sin(t * 2.3 + 1)
  oval(g, 0, 19, 6.5, 1.6 + open * 4.4, '#8f2f2a'); if (open > 0.4) oval(g, 0, 17, 5, 1.5, '#ffffff')
  g.restore()
  // the board, the ginger she's slicing, her two hands and the knife
  box(g, 168, 216, 196, 34, 6, '#e9c58f'); g.fillStyle = '#c99c61'; g.fillRect(172, 244, 188, 6)
  for (let i = 0; i < 7; i++) oval(g, 200 + i * 11, 229 + (i % 2) * 5, 9, 5.5, i % 2 ? '#f4e2a2' : '#ecd587')
  oval(g, 300, 228, 24, 11, '#d9b874'); oval(g, 318, 220, 9, 7, '#d9b874')
  const lift = slicing ? chop * 15 : 6
  limb(g, x + 52, 178, 324, 212, 21, '#f4f1ea'); oval(g, 320, 217, 11, 9, '#f6cfae')
  limb(g, x - 52, 178, 262, 206 - lift, 21, '#f4f1ea'); oval(g, 268, 208 - lift, 11, 9, '#f6cfae')
  poly(g, [276, 200 - lift, 284, 200 - lift, 286, 232 - lift, 270, 240 - lift], '#dfe6ea'); poly(g, [276, 200 - lift, 279, 200 - lift, 275, 237 - lift, 270, 240 - lift], '#aebac2')
  box(g, 262, 198 - lift, 20, 7, 3, '#5a3820')
}
/** the two fillets in the pan, close to: the butter gone down round them, turned over half way, the sauce poured in and boiled to a shine */
function pan(g: G, t: number, f: Fish) {
  g.drawImage(painted('pan', paintPan), 0, 0, W, H)
  const cooked = ease(t / 6) * 0.55 + ease((t - 6) / 4) * 0.45, sauce = ease((t - 5.4) / 1.4), flip = clamp((t - 4.2) / 0.9)
  if (sauce > 0) { g.globalAlpha = sauce * 0.85; oval(g, 256, 172, 90 + 118 * sauce, 44 + 60 * sauce, '#5a2408'); g.globalAlpha = sauce * 0.4; oval(g, 220, 150, 90 * sauce, 26 * sauce, '#a4561c'); g.globalAlpha = 1 }
  // (the fat spitting round them)
  for (let i = 0; i < 46; i++) {
    const a = unit2(i, 61) * Math.PI * 2, k = 0.55 + 0.42 * unit2(i, 62), u = (t * (1.3 + unit2(i, 63)) + unit2(i, 64)) % 1
    g.globalAlpha = 0.75 * (1 - u)
    g.strokeStyle = sauce > 0.5 ? '#e0a35a' : '#ffe6a8'; g.lineWidth = 1.4
    g.beginPath(); g.arc(256 + Math.cos(a) * 208 * k, 160 + Math.sin(a) * 104 * k, 1.5 + u * 5, 0, Math.PI * 2); g.stroke()
  }
  g.globalAlpha = 1
  const up = Math.sin(Math.PI * flip) * 46, thin = Math.max(0.12, Math.abs(Math.cos(Math.PI * flip)))
  for (const [x, y, r] of [[192, 142, -0.16], [312, 186, -0.1]] as const) {
    g.save(); g.translate(x, y - up); g.scale(1, thin); fillet(g, 0, 0, 1.12, r, f, cooked, 0.35 + sauce * 0.65); g.restore()
  }
  // the butter, melting where it was put
  const left = 1 - ease(t / 4)
  if (left > 0.02) { oval(g, 262, 96, 30 + 26 * (1 - left), 10 + 9 * (1 - left), 'rgba(255,226,130,0.75)'); box(g, 262 - 15 * left, 84 + 6 * (1 - left), 30 * left, 17 * left, 3, '#fff0a8') }
  // the sauce out of its jug
  if (t > 5.2 && t < 7) { const k = Math.sin((Math.PI * (t - 5.2)) / 1.8); limb(g, 402, 22, 384, 140, 7 * k + 1, '#6b2a0a'); g.save(); g.translate(414, 12); g.rotate(-0.7 * k); box(g, -14, -26, 40, 40, 8, '#eef3f4'); box(g, -10, -8, 32, 18, 5, '#5a2408'); g.restore() }
  steam(g, 256, 130, t, 7, 92, 120)
}
function served(g: G, t: number, f: Fish) {
  const k = 1 + 0.09 * ease(t / 9)
  g.save(); g.translate(256, 170); g.scale(k, k); g.translate(-256, -170)
  g.drawImage(painted('table', paintTable), 0, 0, W, H)
  // greens under it, the fish, ground radish and a lemon beside it, spring onion over it
  for (let i = 0; i < 6; i++) oval(g, 150 + i * 11, 190 - Math.abs(2.5 - i) * 4, 13, 7, i % 2 ? '#5d9a49' : '#7ab45c')
  fillet(g, 246, 170, 1.42, -0.08, f, 1, 0.8 + 0.2 * Math.sin(t * 1.7))
  oval(g, 372, 184, 21, 13, '#eef1ec'); oval(g, 370, 180, 17, 9, '#ffffff'); oval(g, 370, 176, 6, 3, '#c98a4a')
  g.fillStyle = '#f4d23c'; g.beginPath(); g.arc(352, 206, 19, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = '#fdf0a0'; g.beginPath(); g.arc(352, 206, 14.5, Math.PI, 0); g.closePath(); g.fill()
  for (let i = 0; i < 16; i++) { const x = 206 + unit2(i, 71) * 84, y = 150 + unit2(i, 72) * 26; g.strokeStyle = i % 2 ? '#7cc25a' : '#4f9a3c'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, 3.4, 0, Math.PI * 2); g.stroke() }
  steam(g, 246, 140, t, 5, 86, 104)
  g.restore()
}
/** a programme's round: her at the counter, the pan close to, the dish; another fish the next hour */
const COOK_S = 30
export function drawCooking(g: G, minute: number, t: number, lang: Lang) {
  const w = TV_CAPTIONS[lang], n = Math.floor(minute / 60) % 2, f = FISH[n], u = t % COOK_S
  if (u < 9) { g.drawImage(painted('kitchen', paintKitchen), 0, 0, W, H); cook(g, t); caption(g, `${w.tonight}：${w.dishes[n]}`.replace('：', lang === 'en' ? ': ' : '：'), lang, u - 0.6, '#e8603c') }
  else if (u < 21) { const v = u - 9, k = v < 4 ? 0 : v < 8 ? 1 : 2; pan(g, v, f); caption(g, w.steps[k], lang, v - k * 4 - 0.2, '#e8603c') }
  else {
    served(g, u - 21, f)
    const k = ease((u - 21.6) / 0.8)
    g.globalAlpha = k; say(g, w.dishes[n], 256, 44, { lang, px: 38, max: 440, align: 'center', color: '#fff6e0', edge: 'rgba(40,14,4,0.85)', w: 800 }); g.globalAlpha = 1
    caption(g, w.done, lang, u - 22.6, '#e8603c')
  }
}

// ------------------------------------------------------------------------------------------------ the sea
function paintSea(g: G) {
  g.fillStyle = down(g, 0, H, [[0, '#4fc3dc'], [0.25, '#1f8fc4'], [0.65, '#0d4f8e'], [1, '#062a57']]); g.fillRect(0, 0, W, H)
  g.globalAlpha = 0.55; g.drawImage(puff('235,255,255'), 130, -110, 260, 210); g.globalAlpha = 1
}
/** the light coming down through the water, swinging slowly */
function shafts(g: G, t: number) {
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 88 + Math.sin(t * 0.23 + i * 1.7) * 24, lean = 60 + i * 9
    const c = g.createLinearGradient(0, 0, 0, 230)
    c.addColorStop(0, `rgba(215,250,255,${(0.17 + 0.08 * Math.sin(t * 0.6 + i * 2)).toFixed(3)})`); c.addColorStop(1, 'rgba(215,250,255,0)')
    g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26 + i * 3, 0); g.lineTo(x + 84 - lean, 230); g.lineTo(x - 6 - lean, 230); g.closePath(); g.fill()
  }
}
function bubbles(g: G, t: number, x: number, n: number) {
  g.strokeStyle = 'rgba(230,250,255,0.75)'; g.lineWidth = 1.3
  for (let i = 0; i < n; i++) { const u = (t * 0.17 + i / n) % 1; g.beginPath(); g.arc(x + Math.sin(t * 2 + i * 1.9) * 7 + (unit2(i, 81) - 0.5) * 26, H - u * 300, 1.5 + unit2(i, 82) * 3.4, 0, Math.PI * 2); g.stroke() }
}
/** a manta seen from above and off to one side, going away to the right: its back lit strip by strip along each wing as they beat, the beat running out to their tips; the
 * pale marks on its shoulders, its two horns, its thin tail */
const MANTA = { half: 92, strips: 18, yaw: 0.36, up: 0.62, over: 0.785, beat: 1.7 }
const mantaFront = (a: number) => 47 - 8 * a - 75 * Math.pow(a, 1.8), mantaBack = (a: number) => -56 + 78 * a - 60 * a * a
function manta(g: G, x: number, y: number, s: number, t: number) {
  const { half, strips, yaw, up, over, beat } = MANTA, c = Math.cos(yaw), n = Math.sin(yaw)
  const lift = (a: number) => 46 * Math.sin(t * beat - 1.3 * a) * Math.pow(a, 1.6) + 7 * a
  // (a point of it, `f` ahead of its middle, `u` of the way out along its span, -1 the far wing's tip: where it's seen)
  const at = (f: number, u: number): [number, number] => { const z = u * half; return [f * c + z * n, (z * c - f * n) * up - lift(Math.abs(u)) * over] }
  const shape = (pts: readonly [number, number][], colour: string) => { g.fillStyle = g.strokeStyle = colour; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); g.stroke() }
  g.save(); g.translate(x, y - Math.sin(t * beat) * 5); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 0.9
  const [tx, ty] = at(-54, 0); g.strokeStyle = '#14304a'; g.lineWidth = 2.6; g.lineCap = 'round'
  g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx - 44, ty + 14, tx - 104, ty + 24 + Math.sin(t * beat - 1) * 9); g.stroke(); g.lineWidth = 0.9
  for (const side of [-1, 1]) for (const [f0, f1] of [[45, 57], [56, 66]]) { const p = at(f0, side * 0.1), q = at(f1, side * (f1 > 60 ? 0.075 : 0.115)); limb(g, p[0], p[1], q[0], q[1], f1 > 60 ? 5 : 7, side < 0 ? '#17354f' : '#214a69') }
  for (const side of [-1, 1]) for (let i = strips - 1; i >= 0; i--) {
    const a = i / strips, b = (i + 1) / strips, slope = (side * (lift(b) - lift(a))) / (half / strips)
    const lit = clamp(((0.8 - 0.6 * -slope) / Math.hypot(1, slope) - 0.3) / 0.85 + 0.05 * Math.sin(t * 2.1 + i * 0.9 * side))
    shape([at(mantaFront(a), side * a), at(mantaFront(b), side * b), at(mantaBack(b), side * b), at(mantaBack(a), side * a)], mix('#0f2740', '#4b86a8', lit))
  }
  for (const side of [-1, 1]) shape([at(36, side * 0.15), at(23, side * 0.13), at(15, side * 0.28), at(18, side * 0.46), at(27, side * 0.36)], 'rgba(222,236,243,0.82)')
  g.globalAlpha = 0.4; g.drawImage(puff('150,205,232'), -42, -17, 84, 30); g.globalAlpha = 1
  const eye = at(41, 0.17); dot(g, eye[0], eye[1], 2.6, '#081320'); dot(g, eye[0] + 0.8, eye[1] - 0.8, 0.8, '#ffffff')
  g.restore()
}
/** a shoal going round in a ball, three deep, a band of light going through them as they turn; a hunter through the middle of it, those by it giving way (`u`, its seconds) */
const SHOAL = Array.from({ length: 260 }, (_, i) => ({ a: unit2(i, 91) * Math.PI * 2, r: 0.35 + 0.65 * Math.sqrt(unit2(i, 92)), h: unit2(i, 93) * 2 - 1, size: 0.85 + unit2(i, 94) * 0.35 }))
function shoal(g: G, t: number, x: number, y: number, u: number) {
  const hx = -110 + u * 76, hy = y + 6 + Math.sin(u * 0.9) * 10
  const fish = (depth: number) => {
    for (const bright of [false, true]) {
      g.beginPath()
      for (let i = 0; i < SHOAL.length; i++) {
        const f = SHOAL[i], round = Math.sqrt(Math.max(0, 1 - f.h * f.h * 0.8)), a = f.a + t * 0.42, c = Math.cos(a), n = Math.sin(a), near = n * f.r
        if ((near < -0.2 ? 0 : near < 0.35 ? 1 : 2) !== depth) continue
        let px = x + c * f.r * round * 168 + Math.sin(t * 1.1 + i) * 3, py = y + f.h * 70 + n * f.r * round * 30
        if ((Math.sin(px * 0.035 + py * 0.02 - t * 2.4) > 0.35) !== bright) continue
        const dx = px - hx, dy = py - hy, off = Math.hypot(dx / 1.7, dy)
        if (off < 46) { const push = (46 - off) / 46; py += (dy < 0 ? -1 : 1) * push * 34; px += dx * 0.25 * push }
        const vx = -n * 168, vy = c * 30 + (off < 46 ? (dy < 0 ? -60 : 60) : 0), v = Math.hypot(vx, vy) || 1, l = (4.4 + depth * 1.9) * f.size, ex = (vx / v) * l, ey = (vy / v) * l, w = 0.3
        g.moveTo(px + ex, py + ey); g.quadraticCurveTo(px + ey * w * 1.5, py - ex * w * 1.5, px - ex, py - ey)
        g.lineTo(px - ex * 1.55 + ey * 0.42, py - ey * 1.55 - ex * 0.42); g.lineTo(px - ex * 1.3, py - ey * 1.3); g.lineTo(px - ex * 1.55 - ey * 0.42, py - ey * 1.55 + ex * 0.42)
        g.lineTo(px - ex, py - ey); g.quadraticCurveTo(px - ey * w * 1.5, py + ex * w * 1.5, px + ex, py + ey)
      }
      g.fillStyle = (bright ? ['#7fb6cf', '#cfe8f2', '#ffffff'] : ['#2f6f98', '#5c97b8', '#8fbcd2'])[depth]; g.fill()
    }
  }
  fish(0); fish(1)
  const wag = Math.sin(t * 7) * 5
  g.fillStyle = '#0b2c49'; g.beginPath(); g.moveTo(hx + 52, hy + 1); g.bezierCurveTo(hx + 26, hy - 17, hx - 18, hy - 15, hx - 50, hy - 2); g.lineTo(hx - 68, hy - 19 + wag); g.lineTo(hx - 60, hy + wag * 0.5); g.lineTo(hx - 67, hy + 19 + wag)
  g.lineTo(hx - 50, hy + 3); g.bezierCurveTo(hx - 18, hy + 15, hx + 26, hy + 16, hx + 52, hy + 1); g.fill()
  poly(g, [hx + 6, hy - 11, hx - 12, hy - 27, hx - 9, hy - 11], '#0b2c49'); poly(g, [hx + 14, hy + 8, hx - 8, hy + 22, hx, hy + 9], '#123c5e'); oval(g, hx + 6, hy + 6, 34, 4.5, 'rgba(160,200,220,0.35)'); dot(g, hx + 40, hy - 2, 1.8, '#dff1f8')
  fish(2)
}
function paintReef(g: G) {
  paintSea(g)
  g.fillStyle = down(g, 190, H, [[0, 'rgba(12,58,92,0.9)'], [1, '#0a2f4c']]); g.beginPath(); g.moveTo(0, 214); g.bezierCurveTo(120, 178, 210, 226, 300, 204); g.bezierCurveTo(390, 184, 450, 214, W, 192); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill()
  // (branching coral, round heads of it, fans: near ones bright, far ones blue)
  const branch = (x: number, y: number, a: number, l: number, w: number, c: string) => {
    const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l
    limb(g, x, y, x1, y1, w, c)
    if (l > 9) { branch(x1, y1, a - 0.42, l * 0.72, w * 0.74, c); branch(x1, y1, a + 0.36, l * 0.7, w * 0.74, c) }
  }
  branch(60, 270, -1.5, 34, 11, '#2f7aa0'); branch(440, 262, -1.6, 32, 10, '#2f7aa0')
  branch(112, 292, -1.62, 40, 13, '#f0714f'); branch(392, 296, -1.5, 42, 13, '#f6b04a')
  for (const [x, y, r, c, d] of [[30, 282, 40, '#c95a8a', '#e88ab0'], [482, 284, 44, '#7d5bb8', '#a688d8'], [186, 292, 30, '#3fa38a', '#76cfb4']] as const) {
    oval(g, x, y, r, r * 0.78, c)
    for (let i = 0; i < 26; i++) { const a = unit2(i, r) * Math.PI * 2, k = Math.sqrt(unit2(i, r + 1)) * 0.86; dot(g, x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.78 * k, 2.6, d) }
  }
}
function clown(g: G, x: number, y: number, s: number, way: number, t: number) {
  g.save(); g.translate(x, y + Math.sin(t * 2.4) * 3); g.scale(s * way, s)
  poly(g, [-22, 0, -36, -11 + Math.sin(t * 9) * 4, -33, 0, -36, 11 + Math.sin(t * 9) * 4], '#f07a1e')
  oval(g, 0, 0, 25, 14.5, '#f5842a'); g.save(); g.beginPath(); g.ellipse(0, 0, 25, 14.5, 0, 0, Math.PI * 2); g.clip()
  for (const [a, w] of [[10, 7], [-5, 6.5], [-20, 5]] as const) { g.fillStyle = '#1a1512'; g.fillRect(a - 1.4, -16, w + 2.8, 32); g.fillStyle = '#ffffff'; g.fillRect(a, -16, w, 32) }
  g.restore(); oval(g, -2, -14, 11, 4, '#e06a14'); dot(g, 19, -3, 3, '#14100e'); dot(g, 20, -4, 1, '#ffffff'); g.restore()
}
function anemone(g: G, x: number, y: number, t: number) {
  for (let i = 0; i < 17; i++) {
    const a = -Math.PI / 2 + (i - 8) * 0.17, l = 46 + (i % 3) * 7, sway = Math.sin(t * 1.4 + i * 0.7) * 11
    g.strokeStyle = i % 2 ? '#e7a6d2' : '#cf7fbb'; g.lineWidth = 7.5; g.lineCap = 'round'
    g.beginPath(); g.moveTo(x + (i - 8) * 4, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l + sway, y + Math.sin(a) * l); g.stroke()
    dot(g, x + Math.cos(a) * l + sway, y + Math.sin(a) * l, 4.4, '#ffd9f0')
  }
}
const SEA_S = 36
export function drawOcean(g: G, t: number, lang: Lang) {
  const w = TV_CAPTIONS[lang], u = t % SEA_S
  if (u < 14) {
    g.drawImage(painted('sea', paintSea), 0, 0, W, H); shafts(g, t)
    // (away up to the right: along the way it faces)
    const gone = u * 58; manta(g, -140 + gone, 214 - gone * Math.tan(MANTA.yaw) * MANTA.up, 1.22, t); bubbles(g, t, 420, 7)
    caption(g, w.sea[0], lang, u - 1.2, '#55d0e8')
  } else if (u < 24) {
    g.drawImage(painted('sea', paintSea), 0, 0, W, H); shafts(g, t)
    shoal(g, t, 262 + Math.sin(t * 0.4) * 16, 126 + Math.cos(t * 0.31) * 8, u - 14); bubbles(g, t, 60, 6)
    caption(g, w.sea[1], lang, u - 14.8, '#55d0e8')
  } else {
    g.drawImage(painted('reef', paintReef), 0, 0, W, H); shafts(g, t)
    anemone(g, 268, 272, t); clown(g, 268 + Math.sin(t * 0.7) * 52, 206, 1.15, Math.cos(t * 0.7) >= 0 ? 1 : -1, t); clown(g, 330 + Math.sin(t * 0.5 + 2) * 34, 172, 0.8, Math.cos(t * 0.5 + 2) >= 0 ? 1 : -1, t + 1)
    bubbles(g, t, 200, 6); caption(g, w.sea[2], lang, u - 24.8, '#55d0e8')
  }
}

// ------------------------------------------------------------------------------------------------ the coded one
/** what's under the code: three sauries over the coals, their fat running, in a rosy light */
function paintSaury(g: G) {
  g.fillStyle = down(g, 0, H, [[0, '#3a1024'], [0.5, '#7a2438'], [1, '#2a0a12']]); g.fillRect(0, 0, W, H)
  for (const [x, y, r] of [[80, 60, 80], [430, 50, 90], [250, 250, 150]] as const) g.drawImage(puff('255,120,120'), x - r, y - r, r * 2, r * 2)
  for (let i = 0; i < 60; i++) { const x = unit2(i, 101) * W, y = 226 + unit2(i, 102) * 60; oval(g, x, y, 17, 10, i % 3 ? '#2a1512' : '#ff7a2c'); if (i % 3 === 0) oval(g, x, y, 9, 5, '#ffd27a') }
  g.strokeStyle = '#8d8f94'; g.lineWidth = 3; for (let x = 10; x < W; x += 24) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x - 18, 232); g.stroke() }
  for (const [y, s] of [[104, 1], [150, 1.06], [198, 1.12]] as const) {
    g.save(); g.translate(256, y); g.scale(s, s)
    g.fillStyle = down(g, -19, 19, [[0, '#2f4458'], [0.42, '#7f8f99'], [0.6, '#e6cfa6'], [1, '#b06a2c']])
    g.beginPath(); g.moveTo(-190, 0); g.bezierCurveTo(-150, -21, 60, -24, 150, -6); g.lineTo(184, -17); g.lineTo(176, 0); g.lineTo(184, 17); g.lineTo(150, 6); g.bezierCurveTo(60, 23, -140, 20, -190, 0); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(40,16,6,0.6)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-110 + i * 36, -13); g.lineTo(-124 + i * 36, 12); g.stroke() }
    dot(g, -164, -4, 5, '#f4f0e0'); dot(g, -164, -4, 2.6, '#1a1210'); oval(g, -30, -10, 74, 3, 'rgba(255,240,210,0.7)')
    g.restore()
  }
}
const CODE_S = 17, CLEAR_S = 3.4
/** upstairs: the coded picture torn sideways in bands, its colours turned over, clearing a few seconds now and then; in the shop, locked */
export function drawCoded(g: G, t: number, lang: Lang, upstairs: boolean) {
  const w = TV_CAPTIONS[lang]
  if (!upstairs) {
    g.fillStyle = down(g, 0, H, [[0, '#1c2438'], [1, '#0d1220']]); g.fillRect(0, 0, W, H)
    g.strokeStyle = '#f2c230'; g.lineWidth = 11; g.beginPath(); g.arc(256, 88, 25, Math.PI, 0); g.lineTo(281, 108); g.moveTo(231, 88); g.lineTo(231, 108); g.stroke()
    box(g, 214, 104, 84, 62, 9, '#f2c230'); dot(g, 256, 129, 8, '#1c2438'); box(g, 252, 131, 8, 20, 3, '#1c2438')
    say(g, w.locked, 256, 200, { lang, px: 29, max: 440, align: 'center' })
    say(g, w.upstairs, 256, 236, { lang, px: 19, max: 400, align: 'center', color: '#9fb0cc', w: 600 })
    return
  }
  const pic = painted('saury', paintSaury), k = pic.width / W, u = t % CODE_S, clear = u > CODE_S - CLEAR_S
  if (clear) {
    g.drawImage(pic, 0, 0, W, H); steam(g, 256, 130, t, 7, 96, 120)
    caption(g, w.clear, lang, u - (CODE_S - CLEAR_S) - 0.3, '#ff8fb0')
    return
  }
  const beat = Math.floor(t * 9)
  for (let i = 0; i < 32; i++) {
    const h = H / 32, y = i * h, dx = Math.round(Math.sin(i * 0.52 + t * 2.1) * 74 + (unit2(beat, i) - 0.5) * 110)
    g.drawImage(pic, 0, y * k, W * k, h * k, dx, y, W, h + 0.5); g.drawImage(pic, 0, y * k, W * k, h * k, dx > 0 ? dx - W : dx + W, y, W, h + 0.5)
  }
  // (its colours turned over in wide bands rolling down it, the lines of the code over all)
  g.globalCompositeOperation = 'difference'
  for (let i = 0; i < 3; i++) { g.fillStyle = ['#8a4aff', '#ff5a9a', '#3ad0c0'][i]; const y = ((t * 46 + i * 118) % (H + 90)) - 90; g.fillRect(0, y, W, 62) }
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = 'rgba(0,0,0,0.26)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.6)
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${(0.2 + 0.4 * unit2(beat, i + 50)).toFixed(2)})`; g.fillRect(0, unit2(beat, i + 70) * H, W, 1.5 + unit2(beat, i + 90) * 3) }
  rr(g, 176, 122, 160, 44, 6); g.fillStyle = 'rgba(0,0,0,0.72)'; g.fill()
  say(g, w.coded, 256, 145, { lang, px: 25, max: 144, align: 'center', color: Math.floor(t * 1.6) % 2 ? '#ff9fc0' : '#ffffff' })
}
