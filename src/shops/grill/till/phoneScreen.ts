// What's on the shop's phone (item 1403), painted on a canvas as it changes (till/OrderPhone): the orders in hand and when each is wanted; a delivery app's order
// or a call coming in, big enough to be made out from the till's view; a call going on; what was just taken, missed, or couldn't be had. Every app's name and
// look is made up (data/platforms), and nobody's number is ever shown.
import * as THREE from 'three'
import { guestLabel } from '@/data/guests'
import type { Lang } from '@/data/i18n'
import { tallyNames } from '@/data/lines'
import { platformOf } from '@/data/platforms'
import { dishCount, type Names, type PhoneOrder } from '@/game/guests/phoneOrders'
import { hhmm } from '@/game/world/clock'
import { drawGlyph } from '@/ui/art/glyphs'

/**
 * What it shows: asleep with the shop shut ('off'), the orders in hand ('list'), one ringing (`n` dishes wanted), a call going on (`sec` so far), one taken (its
 * dishes and the time it was told for), or one that came to nothing ('missed'; 'none', nothing of what they'd like left; 'late', not to be made in time near closing); the game's minute at its top
 */
export type PhoneFace = { kind: 'off' | 'list' | 'ring' | 'talk' | 'took' | 'missed' | 'none' | 'late'; by: 'call' | 'app'; id: number; n: number; sec: number; told: number
  dishes: readonly Names[]; list: readonly PhoneOrder[]; paused: boolean; minute: number; lang: Lang }
const NONE: readonly never[] = []
export const newFace = (): PhoneFace => ({ kind: 'off', by: 'app', id: 0, n: 0, sec: 0, told: 0, dishes: NONE, list: NONE, paused: false, minute: -1, lang: 'zh' })
/** put back to asleep with nothing on it, the same record */
export function clearFace(f: PhoneFace) { f.kind = 'off'; f.by = 'app'; f.id = f.n = f.sec = f.told = 0; f.dishes = f.list = NONE; f.paused = false }

const W = 256, H = 560
const SANS = '-apple-system, "SF Pro Text", "Noto Sans TC", "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", "Segoe UI", sans-serif'
const BRUSH = `"LXGW WenKai TC", "Noto Serif TC", ${SANS}`
const GREEN = '#30d158', RED = '#ff453a', CALL_BAR = '#34c07a'
const T = {
  zh: { taking: '接單中', off: '暫停接單', shut: '休息中', idle: '等新訂單', phone: '電話外帶', order: '新訂單', n: (n: number) => `${n} 道`, accept: '接單', incoming: '外帶來電', talking: '通話中',
    by: (t: string) => `${t} 前出餐`, fetch: (t: string) => `${t} 來拿`, got: '已接單', gone: '訂單已取消', missed: '未接來電', none: '已售完', late: '今日已收單', cooking: '製作中', ready: '可取餐', more: '還有' },
  ja: { taking: '受付中', off: '受付停止中', shut: '休業中', idle: '注文待ち', phone: '電話注文', order: '新規注文', n: (n: number) => `${n}品`, accept: '受ける', incoming: '持ち帰りの電話', talking: '通話中',
    by: (t: string) => `${t} まで`, fetch: (t: string) => `${t} 受取`, got: '受注しました', gone: 'キャンセル', missed: '不在着信', none: '売り切れ', late: '受付終了', cooking: '調理中', ready: '受取可', more: '他' },
  en: { taking: 'Taking orders', off: 'Orders paused', shut: 'Closed', idle: 'No orders yet', phone: 'Phone', order: 'New order', n: (n: number) => `${n} ${n === 1 ? 'dish' : 'dishes'}`, accept: 'Accept', incoming: 'Takeaway call',
    talking: 'On the phone', by: (t: string) => `Out by ${t}`, fetch: (t: string) => `For ${t}`, got: 'Accepted', gone: 'Cancelled', missed: 'Missed call', none: 'Sold out', late: 'Orders over', cooking: 'Cooking', ready: 'Ready', more: 'More' },
} satisfies Record<Lang, unknown>

const CANVAS = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const t = new THREE.CanvasTexture(c)
  // (the model's picture runs top to bottom, as the canvas does)
  t.flipY = false
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return { g: c.getContext('2d')!, t }
})()
export const PHONE_SCREEN = CANVAS?.t ?? null

/** as it was last drawn */
const DRAWN = newFace()
/** whether it shows another thing altogether (seen from afar too), and whether anything on it's changed */
export const faceKind = (f: PhoneFace) => f.kind !== DRAWN.kind || f.id !== DRAWN.id || f.paused !== DRAWN.paused
const FIELDS = ['kind', 'by', 'id', 'n', 'sec', 'told', 'dishes', 'list', 'paused', 'minute', 'lang'] as const
export const faceNew = (f: PhoneFace) => FIELDS.some((k) => f[k] !== DRAWN[k])

export function drawPhone(f: PhoneFace) {
  Object.assign(DRAWN, f)
  const { lang, minute } = f
  if (!CANVAS) return
  const { g, t } = CANVAS, w = T[lang], mid = W / 2
  const rr = (x: number, y: number, ww: number, h: number, r: number, fill: string) => { g.beginPath(); g.roundRect(x, y, ww, h, r); g.fillStyle = fill; g.fill() }
  const disc = (x: number, y: number, r: number, fill: string) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill() }
  const say = (text: string, x: number, y: number, font: string, ink: string, max = W - 28, align: CanvasTextAlign = 'center', family = SANS) => {
    g.font = `${font} ${family}`; g.fillStyle = ink; g.textAlign = align; g.fillText(text, x, y, max)
  }
  const back = (a: string, b: string) => { const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, W, H) }
  const status = (ink: string) => {
    say(hhmm(minute), 16, 24, '600 20px', ink, 80, 'left')
    g.beginPath(); g.roundRect(W - 42, 15, 26, 13, 4); g.lineWidth = 1.6; g.strokeStyle = ink; g.stroke()
    rr(W - 39, 18, 18, 7, 2, ink)
  }
  g.textBaseline = 'middle'
  const name = (o: { by: 'call' | 'app'; id: number }) => (o.by === 'app' ? platformOf(o.id).name : w.phone)
  const bar = (o: { by: 'call' | 'app'; id: number }) => (o.by === 'app' ? platformOf(o.id).colour : CALL_BAR)
  if (f.kind === 'off' || f.kind === 'list') {
    back('#262a38', '#0e1017')
    status('rgba(255,255,255,0.9)')
    say(hhmm(minute), mid, 84, '300 68px', '#fff')
    const on = f.kind === 'list', word = !on ? w.shut : f.paused ? w.off : w.taking
    g.font = `600 22px ${SANS}`
    const half = Math.min(170, g.measureText(word).width) / 2
    disc(mid - half - 14, 134, 5, !on ? '#8e8e93' : f.paused ? '#ff9f0a' : GREEN)
    say(word, mid, 134, '600 22px', !on ? '#a6a8b2' : f.paused ? '#ffdca8' : '#d9f7e2', 170)
    if (on) {
      const live = f.list.filter((o) => o.state === 'cooking' || o.state === 'ready')
      if (!live.length && !f.paused) say(w.idle, mid, 320, '500 24px', 'rgba(255,255,255,0.45)')
      live.slice(0, 5).forEach((o, i) => {
        const y = 164 + i * 72
        rr(12, y, W - 24, 64, 12, 'rgba(255,255,255,0.1)')
        rr(12, y, 9, 64, 4, bar(o) === '#17181b' ? '#3ed06d' : bar(o))
        say(name(o), 30, y + 21, '700 22px', '#fff', 118, 'left')
        say(o.told === undefined ? '' : hhmm(o.told), W - 22, y + 21, '700 22px', '#fff', 70, 'right')
        say(w.n(dishCount(o.dishes)), 30, y + 47, '500 18px', 'rgba(255,255,255,0.65)', 90, 'left')
        say(o.state === 'ready' ? w.ready : w.cooking, W - 22, y + 47, '600 18px', o.state === 'ready' ? GREEN : '#ffd60a', 100, 'right')
      })
    }
    rr(mid - 42, H - 14, 84, 5, 3, 'rgba(255,255,255,0.75)')
  } else if (f.kind === 'ring' && f.by === 'app') {
    const p = platformOf(f.id)
    back(p.colour, p.colour)
    status(p.ink)
    say(p.name, mid, 92, p.brush ? '700 50px' : '800 44px', p.ink, W - 24, 'center', p.brush ? BRUSH : SANS)
    rr(18, 146, W - 36, 246, 24, '#fff')
    drawGlyph(g, 'bag', mid - 34, 164, 68, p.colour, '#fff')
    say(w.order, mid, 264, '700 30px', '#1c1c1e', W - 60)
    say(w.n(f.n), mid, 334, '800 58px', p.colour === '#17181b' ? '#1d9c4c' : p.colour, W - 56)
    rr(24, 432, W - 48, 82, 41, p.ink)
    say(w.accept, mid, 474, '800 40px', p.colour, W - 80)
  } else if (f.kind === 'ring' || f.kind === 'talk') {
    const ring = f.kind === 'ring', y = ring ? 206 : 168, r = ring ? 62 : 48
    back(ring ? '#2c6b4d' : '#263a33', '#0d1512')
    status('rgba(255,255,255,0.9)')
    say(ring ? w.incoming : w.talking, mid, ring ? 84 : 74, '600 28px', 'rgba(255,255,255,0.85)')
    disc(mid, y, r, '#d8e6dd')
    g.save(); g.beginPath(); g.arc(mid, y, r, 0, Math.PI * 2); g.clip()
    drawGlyph(g, 'person', mid - r * 0.82, y - r * 0.72, r * 1.64, '#5a7b6b')
    g.restore()
    say(guestLabel(f.id, lang), mid, y + r + 46, '700 40px', '#fff')
    if (f.kind === 'talk') say(`${Math.floor(f.sec / 60)}:${String(f.sec % 60).padStart(2, '0')}`, mid, y + r + 96, '500 34px', 'rgba(255,255,255,0.8)')
    const bx = ring ? [66, W - 66] : [mid]
    bx.forEach((x, i) => {
      const end = !ring || i === 0
      disc(x, 466, 42, end ? RED : GREEN)
      g.save(); g.translate(x, 466); if (end) g.rotate(Math.PI * 0.75)
      drawGlyph(g, 'call', -24, -24, 48, '#fff')
      g.restore()
    })
  } else if (f.kind === 'took') {
    const p = f.by === 'app' ? platformOf(f.id) : null, colour = p?.colour ?? '#1f8a55', ink = p?.ink ?? '#fff'
    back('#f4f5f8', '#e6e8ee')
    g.fillStyle = colour
    g.fillRect(0, 0, W, 146)
    status(ink)
    say(p?.name ?? w.phone, mid, 70, p?.brush ? '700 36px' : '800 32px', ink, W - 24, 'center', p?.brush ? BRUSH : SANS)
    say(w.got, mid, 114, '600 26px', ink)
    const names = tallyNames(f.dishes.map((d) => d[lang]), ' ×')
    names.slice(0, 5).forEach((x, i) => { disc(22, 186 + i * 46, 5, colour); say(x, 38, 186 + i * 46, '600 25px', '#1c1c1e', W - 52, 'left') })
    if (f.told) {
      rr(16, 434, W - 32, 92, 18, '#fff')
      say(f.by === 'app' ? w.by(hhmm(f.told)) : w.fetch(hhmm(f.told)), mid, 481, '800 34px', colour === '#17181b' ? '#1d9c4c' : colour, W - 52)
    }
  } else {
    back('#3a2a2c', '#120d0e')
    status('rgba(255,255,255,0.9)')
    disc(mid, 206, 56, f.kind === 'missed' ? RED : '#8e8e93')
    drawGlyph(g, f.by === 'app' ? 'bag' : 'call', mid - 32, 174, 64, '#fff', f.kind === 'missed' ? RED : '#8e8e93')
    say(f.kind === 'none' ? w.none : f.kind === 'late' ? w.late : f.by === 'app' ? w.gone : w.missed, mid, 312, '700 36px', '#fff')
    say(f.by === 'app' ? platformOf(f.id).name : guestLabel(f.id, lang), mid, 360, '500 28px', 'rgba(255,255,255,0.7)')
  }
  t.needsUpdate = true
}
