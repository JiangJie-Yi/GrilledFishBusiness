// What the televisions' pictures are drawn with (item 1886: the set downstairs' and the one upstairs' the same): the picture's size, its words and its shapes. Plain canvas
// drawing, no React, no three.
import type { Lang } from '@/data/i18n'

export const PIC_W = 512, PIC_H = 288
/** (item 1736, the owner's 「電視品質提升」: its words, score and ticker blurred, drawn at 512 across) every picture of it drawn at twice as many
 * dots each way, its drawing as it was (in the dots above: each canvas scaled by this as it's made) */
export const PIX = 2
const W = PIC_W, H = PIC_H
export type G = CanvasRenderingContext2D

// ------------------------------------------------------------------------------------------------ words and shapes
export const FACE: Record<Lang, string> = {
  zh: '"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif',
  ja: '"Yu Gothic UI", "Meiryo", "Hiragino Sans", "Noto Sans JP", sans-serif',
  en: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
}
export const NUM = '"Segoe UI", "Helvetica Neue", Arial, sans-serif'
export type Say = { lang: Lang; px: number; max: number; w?: number; align?: CanvasTextAlign; color?: string; edge?: string; num?: boolean }
/** a line of words, never broken: made smaller to fit its room (to 72%), then drawn narrower if it still doesn't */
export function say(g: G, s: string, x: number, y: number, o: Say) {
  const face = (px: number) => `${o.w ?? 700} ${px}px ${o.num ? NUM : FACE[o.lang]}`
  g.textAlign = o.align ?? 'left'
  g.textBaseline = 'middle'
  let px = o.px
  g.font = face(px)
  let wide = g.measureText(s).width
  if (wide > o.max) {
    px = Math.max(Math.round(o.px * 0.72), Math.floor((o.px * o.max) / wide))
    g.font = face(px)
    wide = g.measureText(s).width
  }
  g.save()
  g.translate(x, y)
  if (wide > o.max) g.scale(o.max / wide, 1)
  if (o.edge) { g.lineWidth = Math.max(2, px / 5); g.lineJoin = 'round'; g.strokeStyle = o.edge; g.strokeText(s, 0, 0) }
  g.fillStyle = o.color ?? '#ffffff'
  g.fillText(s, 0, 0)
  g.restore()
  return Math.min(wide, o.max)
}
export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
export function box(g: G, x: number, y: number, w: number, h: number, r: number, c: string) { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill() }
export function oval(g: G, x: number, y: number, rx: number, ry: number, c: string) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill() }
export function dot(g: G, x: number, y: number, r: number, c: string) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
export function diamond(g: G, x: number, y: number, r: number) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath() }
/** a limb: a thick stroke, its ends round */
export function limb(g: G, x0: number, y0: number, x1: number, y1: number, w: number, c: string) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
}
export function poly(g: G, pts: readonly number[], c: string) {
  g.fillStyle = c
  g.beginPath()
  g.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
  g.closePath()
  g.fill()
}

/** pictures painted once (backgrounds, the news' pictures): kept for as long as the page is open */
const PAINTED = new Map<string, HTMLCanvasElement>()
export function painted(key: string, paint: (g: G) => void, w = W, h = H) {
  let c = PAINTED.get(key)
  if (!c) {
    c = document.createElement('canvas')
    c.width = w * PIX; c.height = h * PIX
    const g = c.getContext('2d')!
    g.scale(PIX, PIX)
    paint(g)
    PAINTED.set(key, c)
  }
  return c
}

// ------------------------------------------------------------------------------------------------ a change of channel
/** how long a change of channel is static, and how long after it (or its coming on) what it's on is said in the corner (s) */
export const TV_STATIC_S = 0.32, TV_TAG_S = 2.4
/** three frames of snow, made the first time it's wanted */
let snow: HTMLCanvasElement[] | null = null
function snowFrames() {
  if (snow) return snow
  snow = [0, 1, 2].map(() => {
    const c = document.createElement('canvas')
    c.width = 96; c.height = 54
    const x = c.getContext('2d')!, img = x.createImageData(96, 54)
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255 }
    x.putImageData(img, 0, 0)
    return c
  })
  return snow
}
/** what's between two channels */
export function staticSnow(g: G, t: number) {
  const f = snowFrames()
  g.imageSmoothingEnabled = false
  g.drawImage(f[Math.floor(t * 30) % f.length], 0, 0, W, H)
  g.imageSmoothingEnabled = true
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, (t * 320) % H, W, 14)
}
/** which channel it's on, top left: its number, its name and what's on it now */
export function channelTag(g: G, c: { no: number; name: string; now: string | null }, lang: Lang) {
  g.font = `800 25px ${FACE[lang]}`
  const nameW = g.measureText(c.name).width
  g.font = `600 16px ${FACE[lang]}`
  const nowW = c.now ? g.measureText(c.now).width + 14 : 0, w = Math.min(330, 58 + nameW + nowW)
  box(g, 10, 8, w, 42, 7, 'rgba(8,14,26,0.86)')
  box(g, 10, 8, 38, 42, 7, '#7dff8a')
  say(g, String(c.no), 29, 30, { lang: 'en', px: 27, max: 30, align: 'center', color: '#0b1a10', num: true, w: 800 })
  say(g, c.name, 57, 30, { lang, px: 25, max: Math.min(nameW + 2, 200), w: 800 })
  if (c.now) say(g, c.now, 67 + Math.min(nameW, 200), 31.5, { lang, px: 16, max: w - 70 - Math.min(nameW, 200), color: '#b8c8de', w: 600 })
}
