import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { boardPrice, toChineseNumber } from '@/data/menu'
import { currencyNow } from '@/data/currency'
import type { Lang } from '@/data/i18n'
import { specialSigns } from '@/data/marketText'
import { SPECIAL_FISH } from '@/data/specialFish'
import type { DaySpecial } from '@/game/kitchen/daySpecial'
import { inkTogether } from '@/scene/render/inkHull'
import { tapSound } from '@/scene/interact/tapSound'
import { signTexture } from '@/scene/props/signFont'
import { tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { SPECIAL, upSign } from '@/shops/grill/stock/specialNow'

/**
 * The day's special on the wall (item 2032, the owner's 「拿來當高級料理賣(當日限定)」): a strip of washi in a red frame, three tags wide, on the plaster under the digital
 * clock, beside the menu's own tags: 本日限定 in white on red over the dish, brushed down it as big as it goes, its price at its foot and how many there are. Let down from
 * its pin as it's put up; struck through and stamped 完售 with the last one sold; rolled up and gone at closing. Nothing there on an ordinary day. Clicked, the menu's opened,
 * as the tags do. A sheet of six folds, drawn once with its ink.
 */
/** the wall's own measures (DiningRoom hangs it ROOM_K the size): the strip's, its thickness; how far its foot curls off the plaster */
const W = 0.24, H = 0.64, T = 0.005, ROWS = 6, CURL = 0.022
export const STRIP_H = H
const PX: [number, number] = [264, 704]
const FONT = '"LXGW WenKai TC", "Noto Serif TC", serif'
const RED = '#b3261c', INK = '#1b120a'

const langNow = (): Lang => { const l = document.documentElement.lang; return l === 'ja' ? 'ja' : l === 'en' ? 'en' : 'zh' }
const font = (px: number) => `700 ${px}px ${FONT}`

/** letters down a column about `x`, from `y0` to `y1` at the most, as big as `most`; from the top, or (`low`) standing on `y1` */
function down(g: CanvasRenderingContext2D, text: string, x: number, y0: number, y1: number, most: number, low = false) {
  const chars = [...text], size = Math.min(most, Math.floor((y1 - y0) / Math.max(1, chars.length)))
  const step = Math.min(size * 1.12, (y1 - y0) / Math.max(1, chars.length)), top = low ? y1 - step * chars.length : y0
  g.font = font(size)
  chars.forEach((ch, i) => {
    // (a long vowel's bar turned to run down the column)
    if (ch === 'ー') { g.save(); g.translate(x, top + step * (i + 0.5)); g.rotate(Math.PI / 2); g.fillText('ー', 0, 0); g.restore() } else g.fillText(ch, x, top + step * (i + 0.5))
  })
}
/** words along the strip, read from the top down (as a book's back), as big as `size`, `long` at the most */
function along(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, long: number) {
  g.save()
  g.translate(x, y)
  g.rotate(Math.PI / 2)
  g.textAlign = 'left'
  g.font = font(size)
  const wide = g.measureText(text).width
  if (wide > long) g.font = font(Math.floor((size * long) / wide))
  g.fillText(text, 0, 0)
  g.restore()
}
/** a dish's name in two, where it's too long for one line down the strip: after の, before how it's cooked, or at the space nearest its middle */
function halves(name: string, en: boolean): string[] {
  if (en) {
    const gaps = [...name.matchAll(/ /g)].map((m) => m.index), mid = name.length / 2
    const at = gaps.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]
    return at === undefined ? [name] : [name.slice(0, at), name.slice(at + 1)]
  }
  const no = name.lastIndexOf('の')
  return name.length > 7 && no > 0 ? [name.slice(0, no + 1), name.slice(no + 1)] : [name]
}

let SHOWN: { up: DaySpecial | null; lang: Lang } = { up: null, lang: 'zh' }
let SAID = ''
function paint(g: CanvasRenderingContext2D, w: number, h: number) {
  const { up, lang } = SHOWN, words = specialSigns(lang), en = lang === 'en', gone = !!up && up.left <= 0
  SAID = words.head + words.out + (up ? SPECIAL_FISH[up.id].dish[lang] + words.only(up.n, toChineseNumber(up.n)) + boardPrice(up.price, !en) : '')
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = 1
  // ---- washi, its fibres laid every way, the same each time it's painted
  g.fillStyle = '#fbf3e0'
  g.fillRect(0, 0, w, h)
  let a = 2032
  const rnd = () => { a = (a * 48271) % 2147483647; return a / 2147483647 }
  g.lineWidth = 1
  for (let i = 0; i < 110; i++) {
    const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 26, t = rnd() * Math.PI
    g.strokeStyle = i % 3 ? 'rgba(178,146,92,0.13)' : 'rgba(255,255,255,0.55)'
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + Math.cos(t) * r, y + Math.sin(t) * r, x + Math.cos(t + 0.5) * r * 1.8, y + Math.sin(t + 0.5) * r * 1.8)
    g.stroke()
  }
  // ---- its red frame, a broad line and a thin one inside it, and the head's block
  g.strokeStyle = RED
  g.lineWidth = 12
  g.strokeRect(13, 13, w - 26, h - 26)
  g.lineWidth = 2.5
  g.strokeRect(27, 27, w - 54, h - 54)
  g.fillStyle = RED
  g.fillRect(27, 27, w - 54, 74)
  g.fillStyle = '#fff6e6'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let hs = 47
  g.font = font(hs)
  while (hs > 20 && g.measureText(words.head).width > w - 72) { hs--; g.font = font(hs) }
  g.fillText(words.head, w / 2, 66)
  // ---- the pin it hangs from
  g.fillStyle = '#7c1710'
  g.beginPath(); g.arc(w / 2, 14, 7.5, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f3a08e'
  g.beginPath(); g.arc(w / 2 - 2, 11.5, 2.4, 0, Math.PI * 2); g.fill()
  if (!up) return
  // ---- the dish, its price, how many
  const name = halves(SPECIAL_FISH[up.id].dish[lang], en), price = boardPrice(up.price, !en), only = words.only(up.n, toChineseNumber(up.n))
  g.globalAlpha = gone ? 0.45 : 1
  g.fillStyle = INK
  if (en) {
    // (two lines along it, the first on the right as it's turned; the price upright under them, the count over it)
    if (name.length > 1) { along(g, name[0], w * 0.65, 122, 62, 430); along(g, name[1], w * 0.34, 122, 62, 430) } else along(g, name[0], w * 0.5, 122, 74, 430)
    g.textAlign = 'center'
    g.fillStyle = RED
    g.font = font(27)
    g.fillText(only, w / 2, h - 116)
    let ps = 54
    g.font = font(ps)
    while (ps > 20 && g.measureText(price).width > w - 74) { ps--; g.font = font(ps) }
    g.fillText(price, w / 2, h - 66)
  } else {
    // (read from the right: the count small, the dish as big as it goes, its price at its foot)
    if (name.length > 1) { down(g, name[0], w * 0.655, 124, h - 48, 60); down(g, name[1], w * 0.38, 210, h - 200, 60) } else down(g, name[0], w * 0.56, 122, h - 48, 92)
    g.fillStyle = RED
    down(g, only, w - 46, 120, 330, 25)
    down(g, price, 58, h - 60 - Math.min(7, [...price].length) * 36, h - 44, 36, true)
  }
  g.globalAlpha = 1
  if (!gone) return
  // ---- sold out: a line brushed down through it, and the stamp
  g.strokeStyle = 'rgba(179,38,28,0.85)'
  g.lineCap = 'round'
  g.lineWidth = 13
  g.beginPath(); g.moveTo(w * 0.76, 128); g.quadraticCurveTo(w * 0.62, h * 0.5, w * 0.24, h - 58); g.stroke()
  g.save()
  g.translate(w / 2, h * 0.52)
  g.rotate(-0.24)
  g.fillStyle = 'rgba(251,243,224,0.94)'
  g.fillRect(-98, -47, 196, 94)
  g.strokeStyle = RED
  g.lineWidth = 8
  g.strokeRect(-98, -47, 196, 94)
  g.fillStyle = RED
  let os = 70
  g.font = font(os)
  while (os > 24 && g.measureText(words.out).width > 168) { os--; g.font = font(os) }
  g.fillText(words.out, 0, 3)
  g.restore()
}
const TEX = typeof document === 'undefined' ? null : signTexture(PX[0], PX[1], paint)
if (TEX) TEX.anisotropy = 4
/** its own canvas (the texture's may be a smaller copy: scene/render/textureCap) */
const CANVAS = TEX?.image as HTMLCanvasElement | undefined
const MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: TEX })
MAT.name = 'SpecialStrip'

/** the sheet, `long` of it let down from its pin and its foot stood `flap` further off the wall: ROWS folds, a front and a back, its edges round them */
const VERTS = (ROWS + 1) * 4
function pose(pos: Float32Array, uv: Float32Array, long: number, flap: number) {
  for (let j = 0; j <= ROWS; j++) {
    const t = j / ROWS, y = H / 2 - H * t * long
    // (what isn't down yet rolled up at its foot; let down, it curls off the wall a little)
    const z = T + CURL * t ** 3 + (1 - long) * 0.05 * t + flap * t * t
    for (let k = 0; k < 4; k++) {
      const v = (j * 4 + k) * 3
      pos[v] = (k % 2 ? 0.5 : -0.5) * W
      pos[v + 1] = y
      pos[v + 2] = k < 2 ? z : z - T * 0.8
      uv[(j * 4 + k) * 2] = k % 2 ? 1 : 0
      uv[(j * 4 + k) * 2 + 1] = 1 - t * long
    }
  }
}
function sheet() {
  const pos = new Float32Array(VERTS * 3), uv = new Float32Array(VERTS * 2), idx: number[] = []
  pose(pos, uv, 1, 0)
  for (let j = 0; j < ROWS; j++) {
    const a = j * 4, b = a + 4
    // (its front, its back, its two edges)
    idx.push(b, b + 1, a + 1, b, a + 1, a, b + 3, b + 2, a + 2, b + 3, a + 2, a + 3, b + 2, b, a, b + 2, a, a + 2, b + 1, b + 3, a + 3, b + 1, a + 3, a + 1)
  }
  const e = ROWS * 4
  idx.push(0, 1, 3, 0, 3, 2, e + 2, e + 3, e + 1, e + 2, e + 1, e)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  // (lit as the flat sheet it is, whichever way it's bent)
  const n = new Float32Array(VERTS * 3)
  for (let i = 0; i < VERTS; i++) n[i * 3 + 2] = i % 4 < 2 ? 1 : -1
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3))
  g.setIndex(idx)
  return g
}

/** it let down, in how long (s); rolled up again; how long its foot flutters after (or as it's stamped) */
const DOWN_S = 0.5, UP_S = 0.35, FLUTTER_S = 1.1
const TIP = tipOver('【牆上】本日限定', '點一下打開菜單')
const openMenu = (e: ThreeEvent<MouseEvent>) => {
  e.stopPropagation()
  if (getEdit().on) return
  window.dispatchEvent(new CustomEvent('jgs-menu'))
}

export function SpecialStrip() {
  const parts = useMemo(() => {
    const g = new THREE.Group()
    g.name = 'look-special'
    const paper = new THREE.Mesh(sheet(), MAT)
    paper.castShadow = false
    paper.receiveShadow = true
    paper.visible = false
    g.add(paper)
    const ink = inkTogether([paper], { width: 0.0016, weld: true })
    if (ink) { ink.visible = false; g.add(ink) }
    return { g, paper, ink }
  }, [])
  useEffect(() => () => { parts.paper.geometry.dispose(); parts.ink?.geometry.dispose() }, [parts])
  /** what's painted on it (which special, sold out or not, the language, the currency); how much of it's down; when its foot last stirred */
  const now = useRef({ first: true, sign: '', lang: '', cur: '', long: 0, stirred: -9, still: false })
  useFrame((_, dt) => {
    const s = now.current, edit = getEdit().on, sign = upSign(), on = !!sign || edit, lang = document.documentElement.lang, cur = currencyNow()
    if (on && (sign !== s.sign || lang !== s.lang || cur !== s.cur || !parts.paper.visible)) {
      const stamped = !!s.sign && sign !== s.sign
      SHOWN = { up: SPECIAL.kept.up, lang: langNow() }
      rewrite()
      if (stamped) { s.stirred = performance.now() / 1000; tapSound('thing') }
      // (up already as the page is opened: there, not let down again)
      if (s.first || (edit && !sign)) s.long = 1
      s.sign = sign; s.lang = lang; s.cur = cur; s.still = false
      parts.paper.visible = true
    }
    s.first = false
    if (!parts.paper.visible) return
    const was = s.long
    s.long = on ? Math.min(1, was + dt / DOWN_S) : Math.max(0, was - dt / UP_S)
    const t = performance.now() / 1000
    if (on && was < 1 && s.long >= 1) { s.stirred = t; tapSound('thing') }
    if (!on && s.long <= 0) { parts.paper.visible = false; if (parts.ink) parts.ink.visible = false; s.sign = ''; return }
    const u = (t - s.stirred) / FLUTTER_S, stir = u >= 0 && u < 1
    if (s.still && s.long === was && !stir) return
    // (out to its length soon, slowing as it gets there; its foot flutters off the wall and comes to rest, never into it)
    const long = on ? 1 - (1 - s.long) ** 3 : s.long ** 2
    const geo = parts.paper.geometry, pos = geo.attributes.position as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute
    pose(pos.array as Float32Array, uv.array as Float32Array, long, stir ? 0.05 * Math.abs(Math.sin(u * Math.PI * 3.2)) * (1 - u) ** 2 : 0)
    pos.needsUpdate = true
    uv.needsUpdate = true
    s.still = s.long === 1 && !stir
    if (parts.ink) parts.ink.visible = s.still
  })
  return <primitive object={parts.g} {...TIP} onClick={openMenu} />
}

/** painted again for what's SHOWN, and once more when the hand's letters for it have come in */
function rewrite() {
  const g = CANVAS?.getContext?.('2d')
  if (!TEX || !g) return
  paint(g, PX[0], PX[1])
  TEX.needsUpdate = true
  const text = SAID
  void document.fonts?.load(font(40), text).then(() => { if (SAID !== text) return; paint(g, PX[0], PX[1]); TEX.needsUpdate = true }).catch(() => {})
}
