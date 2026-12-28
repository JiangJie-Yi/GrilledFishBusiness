import { memo, useEffect, useMemo } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { boardRows, boardSplit, boardWidths, HEAD_ROOM, LEAD_ROOM, type BoardLang } from '@/game/kitchen/menuBoard'
import { hoursText } from '@/game/world/hours'
import { boardPrice } from '@/data/menu'
import { currencyNow } from '@/data/currency'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { signTexture } from '@/scene/props/signFont'
import { specialSigns } from '@/data/marketText'
import { SPECIAL_FISH } from '@/data/specialFish'
import type { DaySpecial } from '@/game/kitchen/daySpecial'
import { SPECIAL, upSign } from '@/shops/grill/stock/specialNow'
import { SHOP_MENU, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { ON_LANG } from '@/shops/grill/dining/ambient'

/**
 * The menu board out before the door (item 1498, the owner's, 2026-12-11: 「門口外可以放一個菜單」; blender/menuboard.py): a roofed A-frame
 * chalkboard as small izakaya put out on the street, the shop's menu as it stands (bar's SHOP_MENU, as the wall's tags read it) chalked on
 * its front face in the page's language (item 1657, the owner's 「背面不該顯示」: the back board's face a slate wiped clean, and the inside
 * of the A bare wood, 「內側用木板」, the model's), its sections in yellow chalk, the hours and a grilled fish on a skewer under it; written out again
 * as the menu or the language changes. Pointed at, it lights and says what it is; clicked, the menu's opened, as the wall's tags do (item
 * 364: the board unfolded while the shop's open, the office's menu book while it's shut). Its wood and iron one draw (one picture), its two
 * slates one (the one canvas: the front's page left, the back's right), its ink one; no shadow of its own (the soft one under it, beside the stone lantern's).
 */
const URL = import.meta.env.BASE_URL + 'models/menuBoard.glb'
useGLTF.preload(URL)

/** the slate's picture: pixels across and down (its face 0.400 by 0.689, menuboard.py's MENUBOARD_SLATE); (item 1657) its canvas two of
 * them side by side, the front's (the menu) left and the back's (plain slate) right, as menuboard.py's SLATE_PAGE lays the faces on it */
const PIC_W = 512, PIC_H = 882
/** chalk lettering: the wall tags' brush hand (index.html asks for it), its weight */
const CHALK_FONT = '"LXGW WenKai TC", "Noto Serif TC", serif'
/** the least height a line of the menu has in one column (else it's written in two) */
const ROW_LEAST = 33
const CHALK = { white: 'rgba(244,241,230,0.93)', yellow: 'rgba(247,214,112,0.93)', pink: 'rgba(242,164,160,0.9)', orange: 'rgba(242,166,96,0.92)' }

const langNow = (): BoardLang => {
  const l = typeof document === 'undefined' ? '' : document.documentElement.lang
  return l === 'ja' ? 'ja' : l === 'en' ? 'en' : 'zh'
}
/** its words: the head, what it says with nothing on the menu yet, the hours' word */
const WORDS: Record<BoardLang, { head: string; none: string; open: string }> = {
  zh: { head: '本日菜單', none: '菜單準備中', open: '營業' },
  ja: { head: 'お品書き', none: '献立準備中', open: '営業' },
  en: { head: "Today's Menu", none: 'Menu coming soon', open: 'Open' },
}

/** the same scatter every time it's written out (no shimmer as the menu changes) */
function seeded(n: number) {
  let a = n >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** the slate itself: dark green-black, old chalk wiped over it in soft clouds and eraser swipes, darker toward the frame, chalk dust in the
 * tray along its foot */
function paintSlate(g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number) {
  g.fillStyle = '#28322e'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 10; i++) {
    const x = rnd() * w, y = rnd() * h, r = 60 + rnd() * 150
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, 'rgba(222,230,222,0.055)')
    gr.addColorStop(1, 'rgba(222,230,222,0)')
    g.fillStyle = gr
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  g.lineCap = 'round'
  for (let i = 0; i < 5; i++) {
    const x = rnd() * w, y = rnd() * h, r = 120 + rnd() * 160, a = rnd() * Math.PI * 2
    g.strokeStyle = 'rgba(222,230,222,0.03)'
    g.lineWidth = 34 + rnd() * 20
    g.beginPath()
    g.arc(x, y, r, a, a + 0.6 + rnd() * 0.6)
    g.stroke()
  }
  const edge = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.55)
  edge.addColorStop(0, 'rgba(0,0,0,0)')
  edge.addColorStop(1, 'rgba(0,0,0,0.28)')
  g.fillStyle = edge
  g.fillRect(0, 0, w, h)
  const dust = g.createLinearGradient(0, h - 22, 0, h)
  dust.addColorStop(0, 'rgba(236,236,226,0)')
  dust.addColorStop(1, 'rgba(236,236,226,0.16)')
  g.fillStyle = dust
  g.fillRect(0, h - 22, w, 22)
}

/** the least a line of the menu is drawn narrowed to, of its width, before it's drawn smaller as well */
const NARROW_MOST = 0.72
/** a line of the menu written from (x, y) on its left, as wide as `most` at most: narrowed first (chalk written narrower to fit, as a hand
 * does), down to NARROW_MOST of its width, and only then smaller (cut down in size alone, the Japanese board's longest names were 12 px
 * tall); never wrapped. Its width as written and its size */
function writeFit(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, most: number) {
  c.font = `700 ${size}px ${CHALK_FONT}`
  let wide = c.measureText(text).width, sx = 1
  if (wide > most) {
    const k = most / wide
    if (k >= NARROW_MOST) sx = k
    else {
      size = Math.max(8, Math.floor((size * k) / NARROW_MOST))
      c.font = `700 ${size}px ${CHALK_FONT}`
      wide = c.measureText(text).width
      sx = Math.min(1, most / wide)
    }
  }
  c.save()
  c.translate(x, y)
  c.scale(sx, 1)
  c.textAlign = 'left'
  c.fillText(text, 0, 0)
  c.restore()
  return { wide: wide * sx, size }
}

/** (item 1938) an English dish's: its name, and what goes on it after it, smaller and softer, both together as wide as `most` at most, narrowed and then cut down as writeFit does */
const NOTE_K = 0.8, NOTE_GAP = 0.42
const noteWide = (c: CanvasRenderingContext2D, note: string, size: number) => {
  c.font = `700 ${Math.round(size * NOTE_K)}px ${CHALK_FONT}`
  return size * NOTE_GAP + c.measureText(note).width
}
function writeNoted(c: CanvasRenderingContext2D, text: string, note: string, x: number, y: number, size: number, most: number) {
  c.font = `700 ${size}px ${CHALK_FONT}`
  const a = c.measureText(text).width, k = Math.min(1, most / (a + noteWide(c, note, size)))
  const sz = k >= NARROW_MOST ? size : Math.max(8, Math.floor((size * k) / NARROW_MOST))
  c.font = `700 ${sz}px ${CHALK_FONT}`
  const an = c.measureText(text).width, n = noteWide(c, note, sz), sx = Math.min(1, most / (an + n))
  c.save()
  c.translate(x, y)
  c.scale(sx, 1)
  c.textAlign = 'left'
  c.font = `700 ${sz}px ${CHALK_FONT}`
  c.fillText(text, 0, 0)
  c.fillStyle = 'rgba(244,241,230,0.68)'
  c.font = `700 ${Math.round(sz * NOTE_K)}px ${CHALK_FONT}`
  c.fillText(note, an + sz * NOTE_GAP, sz * 0.06)
  c.restore()
  return { wide: (an + n) * sx, size: sz }
}

/** text as wide as `most` at most: its size cut down to fit (never wrapped) */
function fitFont(c: CanvasRenderingContext2D, text: string, size: number, most: number) {
  c.font = `700 ${size}px ${CHALK_FONT}`
  const wide = c.measureText(text).width
  if (wide > most) {
    size = Math.max(8, Math.floor((size * most) / wide))
    c.font = `700 ${size}px ${CHALK_FONT}`
  }
  return size
}

/** a chalk line that wanders a little (drawn by hand) */
function wavy(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, amp: number, period: number) {
  c.beginPath()
  for (let x = x0; x <= x1; x += 4) {
    const yy = y + Math.sin(((x - x0) / period) * Math.PI * 2) * amp
    if (x === x0) c.moveTo(x, yy)
    else c.lineTo(x, yy)
  }
  c.stroke()
}

/** a grilled fish on its skewer, smoke curling off it, about (x, y), `s` its size (its body 120 s long) */
function fishDoodle(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = CHALK.white
  c.fillStyle = CHALK.white
  c.lineWidth = 3 * s
  // (the skewer through it, a little up toward its head)
  c.beginPath()
  c.moveTo(x - 78 * s, y + 7 * s)
  c.lineTo(x + 80 * s, y - 5 * s)
  c.stroke()
  // (its body, the tail's fork, its eye and gill)
  c.beginPath()
  c.moveTo(x - 60 * s, y)
  c.quadraticCurveTo(x - 12 * s, y - 32 * s, x + 38 * s, y - 4 * s)
  c.lineTo(x + 60 * s, y - 20 * s)
  c.lineTo(x + 53 * s, y)
  c.lineTo(x + 60 * s, y + 20 * s)
  c.lineTo(x + 38 * s, y + 4 * s)
  c.quadraticCurveTo(x - 12 * s, y + 32 * s, x - 60 * s, y)
  c.stroke()
  c.beginPath()
  c.arc(x - 43 * s, y - 5 * s, 3.4 * s, 0, Math.PI * 2)
  c.fill()
  c.beginPath()
  c.moveTo(x - 30 * s, y - 15 * s)
  c.quadraticCurveTo(x - 23 * s, y, x - 30 * s, y + 15 * s)
  c.stroke()
  // (the grill's marks across it in orange chalk)
  c.strokeStyle = CHALK.orange
  c.lineWidth = 3.4 * s
  for (const k of [-12, 3, 18]) {
    c.beginPath()
    c.moveTo(x + (k - 6) * s, y + 12 * s)
    c.lineTo(x + (k + 6) * s, y - 12 * s)
    c.stroke()
  }
  // (and its smoke)
  c.strokeStyle = 'rgba(244,241,230,0.55)'
  c.lineWidth = 2.4 * s
  for (const k of [-20, 2, 24]) {
    c.beginPath()
    c.moveTo(x + k * s, y - 30 * s)
    c.bezierCurveTo(x + (k - 9) * s, y - 40 * s, x + (k + 9) * s, y - 48 * s, x + k * s, y - 58 * s)
    c.stroke()
  }
}

/** the chalk's own layer (written on it, its grain rubbed out of it, then laid on the slate) */
let LAYER: HTMLCanvasElement | null = null
/** what was last written on it (its letters, the font's asked for them; the menu's turn it was written at, and the currency its prices were in) */
const SAYS = { text: '', v: -1, cur: '', up: '' }

/** (item 2032, the owner's 「拿來當高級料理賣(當日限定)」) the day's special over the menu, its band's height: a box drawn round it in pink chalk, its word (本日限定) rubbed out of a
 * block of it on the left, the dish as big as it goes, its price; sold out, a line through it and 完售 in the price's place */
const BAND_H = 88
function paintBand(c: CanvasRenderingContext2D, up: DaySpecial, lang: BoardLang, w: number, y: number) {
  const words = specialSigns(lang), gone = up.left <= 0, x0 = 28, x1 = w - 28, mid = y + 38, label = 92
  c.strokeStyle = CHALK.pink
  c.lineWidth = 3.4
  // (drawn round by hand, its corners not quite met, a second line under it)
  c.beginPath()
  c.moveTo(x0 + 3, y + 2); c.quadraticCurveTo(w / 2, y - 3, x1, y + 1); c.quadraticCurveTo(x1 + 3, mid, x1 - 1, y + 76)
  c.quadraticCurveTo(w / 2, y + 80, x0, y + 75); c.quadraticCurveTo(x0 - 3, mid, x0 + 2, y - 1)
  c.stroke()
  // (the block: its two words left bare, the slate showing through)
  c.fillStyle = CHALK.pink
  c.fillRect(x0 + 5, y + 5, label, 67)
  const lines = lang === 'en' ? words.head.split(' ') : [words.head.slice(0, 2), words.head.slice(2)]
  c.save()
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  c.textAlign = 'center'
  lines.forEach((t, i) => { fitFont(c, t, 31, label - 12); c.fillText(t, x0 + 5 + label / 2, y + 23 + i * 32) })
  c.restore()
  // (the dish, and its price or its being gone, at the right)
  const price = gone ? words.out : boardPrice(up.price, false), left = x0 + label + 18
  c.fillStyle = gone ? CHALK.pink : CHALK.yellow
  c.textAlign = 'right'
  const ps = fitFont(c, price, 36, 118), pw = c.measureText(price).width
  c.fillText(price, x1 - 13, mid + 1)
  c.fillStyle = gone ? 'rgba(244,241,230,0.5)' : CHALK.white
  const room = x1 - 13 - pw - 16 - left, said = writeFit(c, SPECIAL_FISH[up.id].dish[lang], left, mid + 1, 42, room)
  if (!gone) return
  c.strokeStyle = CHALK.white
  c.lineWidth = 3.4
  wavy(c, left - 6, left + Math.max(said.wide, ps) + 6, mid + 2, 1.6, 46)
}

/** the slate written out: its head, the menu, the hours and the fish under it, in chalk */
function paintBoard(g: CanvasRenderingContext2D, w: number, h: number) {
  const lang = langNow(), words = WORDS[lang], rows = boardRows(SHOP_MENU.dishes, lang)
  const up = SPECIAL.kept.up
  SAYS.v = SHOP_MENU.v
  SAYS.cur = currencyNow()
  SAYS.up = upSign()
  SAYS.text = words.head + words.none + words.open + rows.map((r) => r.name + (r.note ?? '')).join('') + '0123456789:.–'
    + (up ? specialSigns(lang).head + specialSigns(lang).out + SPECIAL_FISH[up.id].dish[lang] : '')
  // (item 1938: in the currency shown, whole, as the wall's tags are: 117.6, 220.5 stood on it, the book's own NT$)
  const priced = rows.map((r) => (r.head ? '' : boardPrice(r.price, false)))
  const rnd = seeded(1498)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = 'source-over'
  g.globalAlpha = 1
  paintSlate(g, w, h, rnd)
  if (!LAYER) LAYER = document.createElement('canvas')
  if (LAYER.width !== w || LAYER.height !== h) { LAYER.width = w; LAYER.height = h }
  const c = LAYER.getContext('2d')!
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'source-over'
  c.clearRect(0, 0, w, h)
  c.textBaseline = 'middle'
  c.lineCap = 'round'
  // ---- its head, a wavy pink line under it
  c.fillStyle = CHALK.white
  c.textAlign = 'center'
  fitFont(c, words.head, 60, w - 90)
  c.fillText(words.head, w / 2, 66)
  c.strokeStyle = CHALK.pink
  c.lineWidth = 3.2
  wavy(c, 76, w - 76, 106, 2.6, 38)
  // ---- the day's special, where there's one (item 2032)
  if (up) paintBand(c, up, lang, w, 124)
  // ---- the menu: a column, two once it's too long for one
  const top = up ? 136 + BAND_H - 10 : 136, bottom = h - 124, x0 = 34, x1 = w - 34
  if (!rows.length) {
    c.fillStyle = CHALK.white
    fitFont(c, words.none, 42, x1 - x0)
    c.fillText(words.none, w / 2, (top + bottom) / 2)
  } else {
    // (one column while each line has ROW_LEAST of the height or more; two, split at a section's name near the middle, past that)
    const split = boardSplit(rows, Math.floor((bottom - top) / ROW_LEAST)), cols = split < rows.length ? 2 : 1
    const per = Math.max(split, rows.length - split)
    const rowH = Math.min(50, (bottom - top) / per)
    const gap = 18, sizeDish = Math.min(29, Math.round(rowH * 0.6)), sizeHead = Math.min(31, Math.round(rowH * 0.66))
    // (each line's widths written in full: two columns as wide as their lines want (game/kitchen/menuBoard's boardWidths), the one with the
    // long names the wider)
    const wides = rows.map((r, i) => {
      const font = `700 ${r.head ? sizeHead : sizeDish}px ${CHALK_FONT}`
      c.font = font
      const name = c.measureText(r.name).width, note = r.note ? noteWide(c, r.note, sizeDish) : 0
      c.font = font
      return r.head ? { name, price: 0, head: true } : { name: name + note, price: c.measureText(priced[i]).width }
    })
    const inner = x1 - x0 - (cols - 1) * gap
    const [wide0, wide1] = cols === 2 ? boardWidths(wides.slice(0, split), wides.slice(split), inner) : [inner, 0]
    const rowTop = top + ((bottom - top) - rowH * per) / 2
    rows.forEach((r, i) => {
      const col = cols === 2 && i >= split ? 1 : 0, k = col ? i - split : i
      const colW = col ? wide1 : wide0
      const cx0 = col ? x0 + wide0 + gap : x0, cx1 = cx0 + colW, y = rowTop + rowH * (k + 0.5)
      if (r.head) {
        c.fillStyle = CHALK.yellow
        const end = cx0 + writeFit(c, r.name, cx0, y, sizeHead, colW - HEAD_ROOM).wide + 10
        c.strokeStyle = 'rgba(247,214,112,0.5)'
        c.lineWidth = 2
        if (end < cx1 - 10) wavy(c, end, cx1, y + 2, 1.2, 30)
        return
      }
      const price = priced[i]
      c.fillStyle = CHALK.white
      c.font = `700 ${sizeDish}px ${CHALK_FONT}`
      const pw = c.measureText(price).width
      const room = colW - pw - LEAD_ROOM, said = r.note ? writeNoted(c, r.name, r.note, cx0 + 6, y, sizeDish, room) : writeFit(c, r.name, cx0 + 6, y, sizeDish, room), size = said.size
      const nameEnd = cx0 + 6 + said.wide
      c.font = `700 ${sizeDish}px ${CHALK_FONT}`
      c.textAlign = 'right'
      c.fillText(price, cx1 - 4, y)
      // (dots led along from the name to its price)
      c.fillStyle = 'rgba(244,241,230,0.55)'
      for (let x = nameEnd + 9; x < cx1 - 4 - pw - 8; x += 9) {
        c.beginPath()
        c.arc(x, y + size * 0.28, 1.4, 0, Math.PI * 2)
        c.fill()
      }
    })
  }
  // ---- under it: a line, the fish on its skewer, the hours
  c.strokeStyle = 'rgba(244,241,230,0.4)'
  c.lineWidth = 2
  wavy(c, 40, w - 40, h - 108, 1.4, 52)
  fishDoodle(c, 118, h - 52, 0.62)
  c.fillStyle = CHALK.yellow
  c.textAlign = 'right'
  const hours = `${words.open} ${hoursText()}`
  fitFont(c, hours, 27, w - 240)
  c.fillText(hours, w - 36, h - 56)
  // ---- the chalk's grain: specks of it rubbed out, the slate showing through
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = 'rgba(0,0,0,0.5)'
  for (let i = 0; i < 7000; i++) c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.2)
  c.globalCompositeOperation = 'source-over'
  g.drawImage(LAYER, 0, 0)
  // (item 1657, the owner's 「背面不該顯示」: the back board's face, right of the menu's, a slate wiped clean: no menu on the side toward the
  // shop, its old chalk clouds of its own)
  g.setTransform(1, 0, 0, 1, w, 0)
  paintSlate(g, w, h, seeded(1657))
  g.setTransform(1, 0, 0, 1, 0, 0)
}

/** both slates' one picture, the front's page and the back's (drawn in whatever stands in for the hand till it's loaded, then again) */
const BOARD_TEX = signTexture(2 * PIC_W, PIC_H, (g, _w, h) => paintBoard(g, PIC_W, h))
// (the model's picture coordinates are glTF's, the picture's top row at v 0: not turned over as it goes up, as a canvas's is by default
// (it stood upside down on the slate))
// Its lettering's fine: held at up to twice the pictures' cap (scene/render/textureCap: 512 on a Mac, a laptop on its battery or below the
// high level, where it was held at 297 by 512, the small names a blur), as the drinks fridges' light boxes and the wall's signs are
if (BOARD_TEX) { BOARD_TEX.anisotropy = 4; BOARD_TEX.flipY = false; BOARD_TEX.userData.capScale = 2 }
/** its own canvas, as it's painted: the texture may hold a smaller copy of it (textureCap, drawn into it again each time it's marked
 * changed); written into that copy, a menu's dishes were painted over by the canvas's old picture as soon as they were (the board stayed as
 * it was first painted, at the low level) */
const BOARD_CANVAS = BOARD_TEX?.image as HTMLCanvasElement | undefined
const BOARD_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: BOARD_TEX })
BOARD_MAT.name = 'MenuSlate'
/** written out again now (the menu or the language changed), and once more when the hand's letters for it have come in */
function rewrite(again = true) {
  const canvas = BOARD_CANVAS
  if (!BOARD_TEX || !canvas?.getContext) return
  paintBoard(canvas.getContext('2d')!, PIC_W, canvas.height)
  BOARD_TEX.needsUpdate = true
  const font = `700 40px "LXGW WenKai TC"`, text = SAYS.text
  if (!again || !document.fonts || document.fonts.check(font, text)) return
  void document.fonts.load(font, text).then(() => { if (SAYS.text === text) rewrite(false) }).catch(() => {})
}

const BOARD_TIP = tipOver('【門口】菜單看板', '黑板上用粉筆寫著店裡的菜單｜點一下打開菜單')
const openMenu = (e: ThreeEvent<MouseEvent>) => {
  e.stopPropagation()
  if (getEdit().on) return
  window.dispatchEvent(new CustomEvent('jgs-menu'))
}

export const MenuBoard = memo(function MenuBoard() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const r = (gltf.scene.getObjectByName('MenuBoard') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    let wood: THREE.MeshToonMaterial | null = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'MenuSlate') m.material = BOARD_MAT
      else {
        wood ??= Object.assign(new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map ?? null }), { name: 'MenuWood' })
        m.material = wood
      }
      // (item 1632, the owner's 「門口菜單也要有陰影」: it stands out of doors on the gravel, so it throws the sun's and the moon's shadow there
      // as the bins and the bamboo out there do; the soft shadow under its feet kept (entrance.tsx). Its ink lines cast none (inkModel's
      // hulls, made after this); the two left once they're merged (the wood, the slates) drawn in the sun's map, plain toon, no program of
      // their own for it)
      m.castShadow = true
      m.receiveShadow = true
    })
    // (its slates no ink: set back in their frames, the frame's is their edge)
    inkModel(r, (m) => m.material === BOARD_MAT, { width: 0.0018, weld: true })
    mergeByMaterial(r)
    return r
  }, [gltf])
  // (the menu's changed: written out again; the page's language changed, too; and as the page's letters come in (the hand's sheet loads
  // after the page: drawn before it's there, the board was in whatever stood in for it))
  useFrame(() => { if (SAYS.v !== SHOP_MENU.v || SAYS.cur !== currencyNow() || SAYS.up !== upSign()) rewrite() })
  useEffect(() => {
    const f = () => rewrite()
    ON_LANG.add(f)
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    fonts?.addEventListener('loadingdone', f)
    return () => { ON_LANG.delete(f); fonts?.removeEventListener('loadingdone', f) }
  }, [])
  return <primitive object={obj} {...BOARD_TIP} onClick={openMenu} />
})
