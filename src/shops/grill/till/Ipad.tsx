import { useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { plainColours, mergeByMaterial } from '@/scene/render/StaticBatch'
import { CARD_OK, CARD_TAP, carrierCode, CARRIER, PAY_TAP, rungLines } from '@/game/money/invoice'
import { TILL_STATE, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import type { Lang } from '@/data/i18n'
import { drawGlyph } from '@/ui/art/glyphs'
import { sharedAudio } from '@/scene/interact/sfx'
import { dateAt, hhmm } from '@/game/world/clock'
import { getClock } from '@/ui/kit/clockStore'
import { PAYING } from './paying'
import { glassSound } from './tillSounds'

/**
 * The till's order tablet on its stand, from blender/ipad.py, in the frame the till had it (the stand's middle at the origin, the screen
 * toward +z), held landscape. Unlike the room's toon things it's finished as it really is: bead-blasted aluminium and glass that catch the
 * room's light, the lenses dark and glossy, a faint reflection over the screen; the screen shows a till app the way a tablet's OS draws it.
 */
const IPAD_URL = import.meta.env.BASE_URL + 'models/ipad.glb'
/** the parts too small or too flat for an ink line */
const UNINKED = /^Ipad(Screen|Glass|FrontCam|Grille|Port|Connector|BackLens|BackIris|Lidar|Flash|MicHole|TopButton|Volume|Logo|StandFoot|StandLedgePad)/

/** each of the model's materials as it really looks */
function realMaterial(src: THREE.MeshStandardMaterial): THREE.Material {
  switch (src.name) {
    case 'IpadAlu':
      // (silver: metal enough to catch the light, not so much that the room's warm lamps turn it to bronze)
      return new THREE.MeshPhysicalMaterial({ color: '#e8ebf0', map: src.map, metalness: 0.3, roughness: 0.5, envMapIntensity: 0.45 })
    case 'IpadStand':
      return new THREE.MeshPhysicalMaterial({ color: '#d2d6dc', metalness: 0.3, roughness: 0.45, envMapIntensity: 0.45 })
    case 'IpadGlass':
      return new THREE.MeshPhysicalMaterial({ color: '#08090b', metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 })
    case 'IpadLens':
      return new THREE.MeshPhysicalMaterial({ color: '#07080b', metalness: 0.1, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.01 })
    case 'IpadRing':
      return new THREE.MeshPhysicalMaterial({ color: '#46494f', metalness: 0.95, roughness: 0.22 })
    case 'IpadIris':
      return new THREE.MeshPhysicalMaterial({ color: '#2b3f80', metalness: 0.6, roughness: 0.08, iridescence: 0.8 })
    case 'IpadFlashGlass':
      return new THREE.MeshPhysicalMaterial({ color: '#efe6cf', roughness: 0.15, clearcoat: 1 })
    case 'IpadLogo':
      // (polished, as the maker's mark is: a mirror in the bead-blasted back)
      return new THREE.MeshPhysicalMaterial({ color: '#f1f3f6', metalness: 1, roughness: 0.06 })
    case 'IpadLogoStone':
      return new THREE.MeshPhysicalMaterial({ color: '#c3c7cd', metalness: 0.9, roughness: 0.28 })
    case 'IpadRubber':
      return new THREE.MeshStandardMaterial({ color: src.color.clone(), roughness: 0.9 })
    default:
      return new THREE.MeshStandardMaterial({ color: src.color.clone(), map: src.map, roughness: src.roughness, metalness: src.metalness })
  }
}

/** a soft streak of light across the screen's glass, as a window or lamp leaves on it */
const GLARE = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 180
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 256, 180)
  grad.addColorStop(0, 'rgba(255,255,255,0.10)')
  grad.addColorStop(0.32, 'rgba(255,255,255,0.03)')
  grad.addColorStop(0.42, 'rgba(255,255,255,0.09)')
  grad.addColorStop(0.5, 'rgba(255,255,255,0)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 180)
  return new THREE.CanvasTexture(c)
})()

/**
 * The till app on the screen, landscape, as the tablet's OS draws its apps: the status bar (time, date, Wi-Fi, battery), the app's nav bar,
 * category tabs as a segmented control, the menu as rounded cards, the order on the right with the subtotal, tax, total and a big blue pay
 * button, and the home indicator at the foot. System fonts, its greys and its blue.
 */
// (the screen's own proportions: 2752 x 2064, 4:3)
const W = 1024, H = 768
const SANS = '-apple-system, "SF Pro Text", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", "Segoe UI", sans-serif'
const BLUE = '#007aff'
/** the menu: name, price, the picture's colour, and its tab (1 焼き物, 2 飲み物, 3 定食, 4 小鉢; tab 0 shows all) */
const ITEMS: [string, number, string, number][] = [
  ['鮎の塩焼き', 420, '#f2c38b', 1], ['秋刀魚', 380, '#9fb7d9', 1], ['鯖の塩焼き', 400, '#a9c8a0', 1], ['焼きおにぎり', 160, '#e9d79c', 1],
  ['ししとう', 120, '#b9d79a', 1], ['エリンギ', 140, '#d9c4a6', 1], ['生ビール', 180, '#f4d36b', 2], ['烏龍茶', 120, '#c9a27a', 2],
  ['鮎定食', 1200, '#e8b98a', 3], ['秋刀魚定食', 1100, '#a8bfe0', 3], ['味噌汁', 150, '#d6b48a', 4], ['枝豆', 300, '#9fcf8a', 4],
]
const TABS = ['すべて', '焼き物', '飲み物', '定食', '小鉢']
/**
 * The tablet as the owner works it, by touching its screen: asleep it wakes at a touch; awake, the category tabs choose what's shown, a menu
 * card adds one of it to the order, a line of the order takes one off, 会計する settles it (a sheet with the total, then a fresh order), and a
 * touch on the home bar (or a minute untouched) puts it back to sleep
 */
const POS = { awakeUntil: 0, tab: 0, order: new Map<string, number>(), paid: 0, paidAt: -1e9, seq: 42, rev: 0 }
const shown = () => ITEMS.filter((it) => POS.tab === 0 || it[3] === POS.tab)
const orderLines = () => [...POS.order].filter(([, n]) => n > 0).map(([name, n]) => [name, n, n * (ITEMS.find((i) => i[0] === name)?.[1] ?? 0)] as [string, number, number])
/** the layout's measures, shared by the drawing and the touches */
const TAB = { x: 24, y: 96, w: 644, h: 32 }, CARD = { x: 24, y: 142, w: 152, h: 168, gx: 12, gy: 10 }
const PANEL = { x: 692, w: W - 692 - 20 }
const PAY = { x: PANEL.x + 16, y: H - 104, w: PANEL.w - 32, h: 52 }
const yen = (n: number) => '¥' + n.toLocaleString('ja-JP')
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
/** the status bar's strip down from the top: all of it above this (the queue's badge starts under it) */
const STATUS_H = 29
/** the days of the week as the app's Japanese shows them, from Sunday */
const WEEK = '日月火水木金土'
/** (item 1474, the owner's 「時間記得同步」: it read 9:41 on the 26th of October whatever the clock said) the status bar: the game's time and the
 * shop's date at the left (game/world/clock's hhmm and dateAt, the time as the phone by it shows it), Wi-Fi and the battery at the right; its strip
 * painted over first, so it's drawn again alone as the minute turns */
function drawStatus(g: CanvasRenderingContext2D) {
  const c = getClock(), d = dateAt(c), time = hhmm(c.minute)
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  g.fillStyle = '#f2f2f7'
  g.fillRect(0, 0, W, STATUS_H)
  g.fillStyle = '#000'
  g.font = `600 17px ${SANS}`
  g.fillText(time, 22, 16)
  const w = g.measureText(time).width
  g.font = `500 17px ${SANS}`
  g.fillText(`${d.getMonth() + 1}月${d.getDate()}日(${WEEK[d.getDay()]})`, 22 + w + 10, 16)
  g.textAlign = 'right'
  g.fillText('100%', W - 54, 16)
  g.textAlign = 'left'
  rr(g, W - 46, 9, 26, 13, 4); g.lineWidth = 1.3; g.strokeStyle = '#000'; g.stroke()
  rr(g, W - 44, 11, 22, 9, 2.5); g.fill()
  g.fillRect(W - 19, 13, 2, 5)
  for (let k = 0; k < 3; k++) {
    g.beginPath(); g.arc(W - 112, 22, 4 + k * 4, -Math.PI * 0.75, -Math.PI * 0.25); g.lineWidth = 2.2; g.stroke()
  }
}
/** the till app as it stands (POS's tab and order) */
function drawPos(g: CanvasRenderingContext2D) {
  g.textBaseline = 'middle'
  // the app's background, the system's grouped grey
  g.fillStyle = '#f2f2f7'
  g.fillRect(0, 0, W, H)
  // the status bar: the time and the date at the left, Wi-Fi and the battery at the right
  drawStatus(g)
  // the nav bar: a large title, a search field, the buttons in the system blue
  g.font = `700 34px ${SANS}`
  g.fillText('お会計', 24, 64)
  rr(g, 170, 48, 300, 34, 10); g.fillStyle = '#e3e3e8'; g.fill()
  g.fillStyle = '#8e8e93'; g.font = `400 16px ${SANS}`; g.fillText('メニューを検索', 206, 66)
  drawGlyph(g, 'search', 183, 58, 16, '#8e8e93')
  g.fillStyle = BLUE; g.font = `500 17px ${SANS}`; g.textAlign = 'right'; g.fillText('履歴', 668, 65); g.textAlign = 'left'
  // the category tabs, a segmented control
  rr(g, TAB.x, TAB.y, TAB.w, TAB.h, 9); g.fillStyle = '#e3e3e8'; g.fill()
  const tw = TAB.w / TABS.length
  rr(g, TAB.x + 2 + tw * POS.tab, TAB.y + 2, tw - 4, 28, 7); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,0.12)'; g.shadowBlur = 4; g.fill(); g.shadowBlur = 0
  g.font = `700 17px ${SANS}`; g.fillStyle = '#000'; g.textAlign = 'center'
  TABS.forEach((t, i) => g.fillText(t, TAB.x + tw * (i + 0.5), TAB.y + 17))
  g.textAlign = 'left'
  // the menu as cards: a picture swatch, the name, the price
  const cw = CARD.w, ch = CARD.h
  shown().forEach(([name, price, col], i) => {
    const x = CARD.x + (i % 4) * (cw + CARD.gx), y = CARD.y + Math.floor(i / 4) * (ch + CARD.gy)
    rr(g, x, y, cw, ch, 14); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,0.08)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fill()
    g.shadowBlur = 0; g.shadowOffsetY = 0
    g.save(); rr(g, x, y, cw, 92, 14); g.clip(); g.fillStyle = col; g.fillRect(x, y, cw, 92)
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x + cw / 2, y + 48, 40, 24, -0.3, 0, Math.PI * 2); g.fill(); g.restore()
    g.fillStyle = '#000'; g.font = `700 21px ${SANS}`; g.fillText(name, x + 12, y + 118, cw - 20)
    g.fillStyle = '#6c6c70'; g.font = `600 19px ${SANS}`; g.fillText(yen(price), x + 12, y + 146)
    const n = POS.order.get(name) ?? 0
    if (n > 0) { g.beginPath(); g.arc(x + cw - 18, y + 18, 11, 0, Math.PI * 2); g.fillStyle = BLUE; g.fill(); g.fillStyle = '#fff'; g.font = `700 13px ${SANS}`; g.textAlign = 'center'; g.fillText(String(n), x + cw - 18, y + 18); g.textAlign = 'left' }
  })
  // the order, a panel down the right: its lines, the sums, the pay button
  const px = PANEL.x, pw = PANEL.w
  rr(g, px, 48, pw, H - 74, 16); g.fillStyle = '#fff'; g.fill()
  g.fillStyle = '#000'; g.font = `700 24px ${SANS}`; g.fillText('ご注文', px + 18, 76)
  g.fillStyle = '#8e8e93'; g.font = `500 14px ${SANS}`; g.textAlign = 'right'; g.fillText(`#${String(POS.seq).padStart(4, '0')}`, px + pw - 16, 77); g.textAlign = 'left'
  let y = 112
  const lines = orderLines()
  if (!lines.length) { g.fillStyle = '#8e8e93'; g.font = `500 18px ${SANS}`; g.fillText('メニューをタップして追加', px + 18, y + 10) }
  for (const [name, n, sum] of lines.slice(0, 6)) {
    g.fillStyle = '#000'; g.font = `600 20px ${SANS}`; g.fillText(name, px + 18, y)
    g.fillStyle = '#8e8e93'; g.font = `500 16px ${SANS}`; g.fillText(`× ${n}`, px + 18, y + 24)
    g.fillStyle = '#000'; g.font = `600 20px ${SANS}`; g.textAlign = 'right'; g.fillText(yen(sum), px + pw - 18, y + 6); g.textAlign = 'left'
    g.fillStyle = '#e5e5ea'; g.fillRect(px + 18, y + 40, pw - 36, 1)
    y += 60
  }
  const total = lines.reduce((a, o) => a + o[2], 0)
  const row = (a: string, b: string, yy: number, big = false) => {
    g.fillStyle = big ? '#000' : '#6c6c70'; g.font = `${big ? 700 : 600} ${big ? 28 : 18}px ${SANS}`
    g.fillText(a, px + 18, yy); g.textAlign = 'right'; g.fillText(b, px + pw - 18, yy); g.textAlign = 'left'
  }
  row('小計', yen(total), H - 200)
  row('内消費税 (10%)', yen(Math.round(total / 11)), H - 174)
  row('合計', yen(total), H - 136, true)
  rr(g, PAY.x, PAY.y, PAY.w, PAY.h, 14); g.fillStyle = lines.length ? BLUE : '#b8c9e0'; g.fill()
  g.fillStyle = '#fff'; g.font = `700 24px ${SANS}`; g.textAlign = 'center'; g.fillText('会計する', px + pw / 2, H - 78); g.textAlign = 'left'
  // the home indicator
  rr(g, W / 2 - 70, H - 12, 140, 5, 3); g.fillStyle = '#1c1c1e'; g.fill()
  // (settled just now: a sheet with what was paid, for a moment)
  if (performance.now() - POS.paidAt < 2200) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, W, H)
    rr(g, W / 2 - 220, H / 2 - 130, 440, 260, 26); g.fillStyle = '#fff'; g.fill()
    g.textAlign = 'center'
    g.beginPath(); g.arc(W / 2, H / 2 - 60, 30, 0, Math.PI * 2); g.fillStyle = '#34c759'; g.fill()
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 - 13, H / 2 - 60); g.lineTo(W / 2 - 3, H / 2 - 49); g.lineTo(W / 2 + 15, H / 2 - 72); g.stroke()
    g.fillStyle = '#000'; g.font = `700 30px ${SANS}`; g.fillText('お会計完了', W / 2, H / 2 + 5)
    g.font = `700 44px ${SANS}`; g.fillText(yen(POS.paid), W / 2, H / 2 + 60)
    g.textAlign = 'left'
  }
}
/** the till app drawn once as it starts (for anything that wants a picture of it: item 1409, a card's sale is drawn over it) */
export const TILL_APP = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  drawPos(c.getContext('2d')!)
  return c
})()

/**
 * A card's sale on the tablet (item 1409, the owner's 「收銀機跟平板是不同的」「如果是刷卡是僅有平版區」: rung up, paid and its invoice printed here, none of
 * it on the register), as far on as it is (till/paying, game/money/invoice): its dishes onto the order one after another as they're touched; what
 * it comes to on a sheet over it, where their invoice goes and their card wanted; gone through; its invoice printed, or onto their phone. The
 * sheet's words in the page's language. Drawn over TILL_APP's picture: the cards' shadows alone are most of what drawPos takes
 */
const CARD_WORDS: Record<Lang, { dish: string; drink: string; title: string; tap: string; ok: string; print: string; saved: string; none: string; carrier: string; paper: string }> = {
  zh: { dish: '料理', drink: '飲料', title: '刷卡結帳', tap: '請感應或插入卡片', ok: '刷卡成功', print: '發票列印中', saved: '發票已存入載具', none: '發票紙用完了', carrier: '載具', paper: '紙本發票' },
  ja: { dish: '料理', drink: 'お飲み物', title: 'カード決済', tap: 'カードをかざしてください', ok: '決済完了', print: 'レシート印刷中', saved: '電子レシートに保存しました', none: '用紙切れです', carrier: '電子レシート', paper: '紙のレシート' },
  en: { dish: 'Dish', drink: 'Drink', title: 'Card payment', tap: 'Tap or insert the card', ok: 'Approved', print: 'Printing the invoice', saved: 'Invoice saved to the phone', none: 'Out of paper', carrier: 'E-invoice', paper: 'Paper invoice' },
}
type CardStep = 'ring' | 'card' | 'ok' | 'print' | 'saved' | 'none'
const cardStep = (): CardStep => (PAYING.u < PAY_TAP ? 'ring' : TILL_STATE.k < CARD_OK ? 'card' : TILL_STATE.k < CARD_TAP ? 'ok' : PAYING.carrier ? 'saved' : PAYING.paper ? 'print' : 'none')
function drawCardSale(g: CanvasRenderingContext2D, lang: Lang, step: CardStep, rung: number, read: boolean) {
  const t = CARD_WORDS[lang], { parts, items, bill, payer } = TILL_STATE, px = PANEL.x, pw = PANEL.w
  g.drawImage(TILL_APP!, 0, 0)
  // (item 1474: its status bar as the time is now, not as it was when the app was first drawn)
  drawStatus(g)
  g.textBaseline = 'middle'
  // (the order: the last six touched, and what they come to so far)
  rr(g, px, 48, pw, H - 74, 16); g.fillStyle = '#fff'; g.fill()
  g.textAlign = 'left'
  g.fillStyle = '#000'; g.font = `700 24px ${SANS}`; g.fillText('ご注文', px + 18, 76)
  let sum = 0
  for (let i = 0; i < rung; i++) sum += parts[i]
  for (let i = Math.max(0, rung - 6), y = 112; i < rung; i++, y += 60) {
    g.fillStyle = '#000'; g.font = `600 20px ${SANS}`; g.fillText(i < items ? t.dish : t.drink, px + 18, y)
    g.fillStyle = '#8e8e93'; g.font = `500 16px ${SANS}`; g.fillText('× 1', px + 18, y + 24)
    g.fillStyle = '#000'; g.font = `600 20px ${SANS}`; g.textAlign = 'right'; g.fillText(yen(parts[i]), px + pw - 18, y + 6); g.textAlign = 'left'
    g.fillStyle = '#e5e5ea'; g.fillRect(px + 18, y + 40, pw - 36, 1)
  }
  for (const [a, b, yy, big] of [['小計', yen(sum), H - 200, false], ['内消費税 (10%)', yen(Math.round(sum / 11)), H - 174, false], ['合計', yen(sum), H - 136, true]] as const) {
    g.fillStyle = big ? '#000' : '#6c6c70'; g.font = `${big ? 700 : 600} ${big ? 28 : 18}px ${SANS}`
    g.fillText(a, px + 18, yy); g.textAlign = 'right'; g.fillText(b, px + pw - 18, yy); g.textAlign = 'left'
  }
  rr(g, PAY.x, PAY.y, PAY.w, PAY.h, 14); g.fillStyle = rung ? BLUE : '#b8c9e0'; g.fill()
  g.textAlign = 'center'
  g.fillStyle = '#fff'; g.font = `700 24px ${SANS}`; g.fillText('会計する', px + pw / 2, H - 78)
  if (step === 'ring') return
  // (the sheet: dimmed behind, a white card in the middle)
  const mx = W / 2, my = H / 2, line = (text: string, y: number, font: string, colour: string) => { g.fillStyle = colour; g.font = `${font} ${SANS}`; g.fillText(text, mx, y, 460) }
  g.fillStyle = 'rgba(0,0,0,0.38)'
  g.fillRect(0, 0, W, H)
  rr(g, mx - 260, my - 215, 520, 430, 28); g.fillStyle = '#fff'; g.fill()
  line(t.title, my - 168, '600 26px', '#8e8e93')
  line(yen(bill), my - 88, '700 82px', '#000')
  // (where the invoice goes: onto their phone once it's read, or on paper)
  line(read ? `${t.carrier} ${carrierCode(payer)}` : t.paper, my - 20, '600 26px', read ? '#2b7a78' : '#6c6c70')
  if (step === 'card') {
    // (a card held to a reader, its waves)
    rr(g, mx - 92, my + 28, 120, 76, 10); g.fillStyle = '#2f7fd0'; g.fill()
    g.fillStyle = '#e8c56a'; g.fillRect(mx - 74, my + 50, 26, 20)
    g.strokeStyle = BLUE; g.lineWidth = 7; g.lineCap = 'round'
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(mx + 30, my + 66, 22 + i * 18, -0.75, 0.75); g.stroke() }
    g.lineCap = 'butt'
    line(t.tap, my + 158, '700 32px', '#000')
  } else {
    const bad = step === 'none'
    g.beginPath(); g.arc(mx, my + 68, 38, 0, Math.PI * 2); g.fillStyle = bad ? '#ff9500' : '#34c759'; g.fill()
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath()
    if (bad) { g.moveTo(mx, my + 48); g.lineTo(mx, my + 72); g.moveTo(mx, my + 82); g.lineTo(mx, my + 88) }
    else { g.moveTo(mx - 17, my + 68); g.lineTo(mx - 4, my + 82); g.lineTo(mx + 19, my + 53) }
    g.stroke()
    line(step === 'ok' ? t.ok : step === 'print' ? t.print : bad ? t.none : t.saved, my + 158, '700 32px', '#000')
  }
}

/**
 * What the tablet shows, by what's going on at the till (TILL_STATE.tablet, from game/till): at rest, the lock screen (dark, the time and the
 * shop's name, "待機中"); in use with a queue, the order screen (the POS above, the queue's count on it); taking a card, its sale (drawCardSale).
 * Redrawn only when that changes.
 */
const SCREEN = (() => {
  if (typeof document === 'undefined' || !TILL_APP) return null
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  // (`mode`: what the picture shows as last drawn; `day`, `minute`: the game's time on it (item 1474))
  return { c, g: c.getContext('2d')!, t, key: '', mode: '', day: -1, minute: -1 }
})()
/** the lock screen's dark ground, top to bottom */
let LOCK_GROUND: CanvasGradient | null = null
const lockGround = (g: CanvasRenderingContext2D) => {
  if (!LOCK_GROUND) {
    LOCK_GROUND = g.createLinearGradient(0, 0, 0, H)
    LOCK_GROUND.addColorStop(0, '#1b1d27'); LOCK_GROUND.addColorStop(1, '#0c0d12')
  }
  return LOCK_GROUND
}
/** the band of the lock screen its date and its time are in (nothing else is) */
const LOCK_BAND = [100, 420] as const
/** (item 1474) the lock screen's date and time, the game's (as the phone by it shows it; 9:41 on the 26th of October before): their band of its dark
 * ground painted over first, so they're drawn again alone as the minute turns */
function drawLockTime(g: CanvasRenderingContext2D) {
  const c = getClock(), d = dateAt(c)
  g.fillStyle = lockGround(g)
  g.fillRect(0, LOCK_BAND[0], W, LOCK_BAND[1] - LOCK_BAND[0])
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.fillStyle = 'rgba(255,255,255,0.92)'
  g.font = `200 150px ${SANS}`
  g.fillText(hhmm(c.minute), W / 2, H * 0.36)
  g.font = `500 28px ${SANS}`
  g.fillText(`${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}曜日`, W / 2, H * 0.17)
}
function drawScreen(mode: 'idle' | 'queue' | 'card', bill: number, queue: number, lang: Lang = 'zh') {
  if (!SCREEN || !TILL_APP) return
  const step = mode === 'card' ? cardStep() : '', rung = step === 'ring' ? rungLines(PAYING.u, TILL_STATE.parts.length) : TILL_STATE.parts.length, read = PAYING.carrier && PAYING.u >= CARRIER.read
  const key = step ? `card|${bill}|${TILL_STATE.payer}|${step}|${rung}|${read}|${lang}` : `${mode}|${bill}|${queue}|${POS.rev}|${performance.now() - POS.paidAt < 2200}`
  // (item 1474: and the game's minute on it)
  const c = getClock(), minute = Math.floor(c.minute), day = Math.floor(c.day)
  if (SCREEN.key === key && SCREEN.minute === minute && SCREEN.day === day) return
  SCREEN.minute = minute
  SCREEN.day = day
  const g = SCREEN.g
  if (SCREEN.key === key) {
    // (only the minute's turned: the time and the date drawn again alone, not the whole picture)
    if (mode === 'idle') drawLockTime(g)
    else drawStatus(g)
    g.textAlign = 'left'
    SCREEN.t.needsUpdate = true
    return
  }
  SCREEN.key = key
  SCREEN.mode = mode
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  if (mode === 'idle') {
    // (asleep: a dark lock screen, the time large, the shop and the app's name under it)
    g.fillStyle = lockGround(g)
    g.fillRect(0, 0, W, H)
    drawLockTime(g)
    g.fillStyle = 'rgba(255,255,255,0.7)'
    g.font = `600 30px ${SANS}`
    g.fillText('火鉢 POS ・ 待機中', W / 2, H * 0.62)
    g.font = `400 22px ${SANS}`
    g.fillText('混雑時・カード決済時に起動', W / 2, H * 0.68)
    rr(g, W / 2 - 70, H - 12, 140, 5, 3); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill()
  } else if (step) drawCardSale(g, lang, step, rung, read)
  else {
    drawPos(g)
    // (the queue's count on the order screen, a red badge at its top)
    if (queue > 0) {
      g.textAlign = 'center'
      rr(g, W / 2 - 110, 30, 220, 40, 20); g.fillStyle = '#ff3b30'; g.fill()
      g.fillStyle = '#fff'; g.font = `700 22px ${SANS}`
      g.fillText(`会計待ち ${queue} 組`, W / 2, 50)
    }
  }
  g.textAlign = 'left'
  SCREEN.t.needsUpdate = true
}
drawScreen('idle', 0, 0)

/** a touch on the screen, at (x, y) in the screen's pixels */
function touch(x: number, y: number) {
  const now = performance.now()
  const awake = now < POS.awakeUntil || TILL_STATE.tablet
  POS.awakeUntil = now + 60000
  POS.rev++
  if (!awake || now - POS.paidAt < 2200) return
  // (the home bar: back to sleep)
  if (y > H - 34 && Math.abs(x - W / 2) < 120) { POS.awakeUntil = 0; return }
  if (y >= TAB.y && y <= TAB.y + TAB.h && x >= TAB.x && x <= TAB.x + TAB.w) { POS.tab = Math.min(TABS.length - 1, Math.floor((x - TAB.x) / (TAB.w / TABS.length))); return }
  if (x < PANEL.x - 10) {
    const col = Math.floor((x - CARD.x) / (CARD.w + CARD.gx)), row = Math.floor((y - CARD.y) / (CARD.h + CARD.gy))
    const inCard = x - CARD.x - col * (CARD.w + CARD.gx) <= CARD.w && y - CARD.y - row * (CARD.h + CARD.gy) <= CARD.h
    const it = col >= 0 && col < 4 && row >= 0 && inCard ? shown()[row * 4 + col] : undefined
    if (it) POS.order.set(it[0], (POS.order.get(it[0]) ?? 0) + 1)
    return
  }
  if (x >= PAY.x && x <= PAY.x + PAY.w && y >= PAY.y && y <= PAY.y + PAY.h) {
    const total = orderLines().reduce((a, o) => a + o[2], 0)
    if (total > 0) { POS.paid = total; POS.paidAt = now; POS.order.clear(); POS.seq++ }
    return
  }
  // (a line of the order: one fewer of it)
  const line = orderLines()[Math.floor((y - 112 + 24) / 60)]
  if (line && y > 88) { const n = (POS.order.get(line[0]) ?? 0) - 1; if (n > 0) POS.order.set(line[0], n); else POS.order.delete(line[0]) }
}

/** the screen at least this many pixels across on the page: drawn again as the till changes; smaller, only as what it's showing changes (asleep,
 * the orders, a card: the light of it shows from the overview, the words don't); out of the view, left as it is till it's seen (item 800:
 * its picture 1024 by 768 painted and sent to the card whole each time the till changed, 17-18 times a minute open, 5-6 ms each, from views
 * where it was a few pixels or not in them at all) */
const SEEN_PX = 60
const SEEN = { sphere: new THREE.Sphere(), frustum: new THREE.Frustum(), m: new THREE.Matrix4(), v: new THREE.Vector3() }
/** 0 out of the view, 1 in it but small, 2 seen */
function sight(s: THREE.Mesh, camera: THREE.Camera, pageHeight: number): 0 | 1 | 2 {
  if (!s.geometry.boundingSphere) s.geometry.computeBoundingSphere()
  const sphere = SEEN.sphere.copy(s.geometry.boundingSphere!).applyMatrix4(s.matrixWorld)
  if (!SEEN.frustum.setFromProjectionMatrix(SEEN.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(sphere)) return 0
  const cam = camera as THREE.PerspectiveCamera
  if (!cam.isPerspectiveCamera) return 2
  const d = SEEN.v.setFromMatrixPosition(cam.matrixWorld).distanceTo(sphere.center)
  return d <= sphere.radius || (sphere.radius / d) * pageHeight / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) >= SEEN_PX ? 2 : 1
}

export function IpadModel({ lang = 'zh' }: { lang?: Lang }) {
  const gltf = useGLTF(IPAD_URL) as unknown as { scene: THREE.Group }
  const root = useMemo(() => {
    const r = gltf.scene.clone(true)
    const mats = new Map<THREE.Material, THREE.Material>()
    let screen: THREE.Mesh | null = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      if (m.name === 'IpadScreen') { screen = m; return }
      const src = m.material as THREE.MeshStandardMaterial
      let t = mats.get(src)
      if (!t) { t = realMaterial(src); mats.set(src, t) }
      m.material = t
      m.castShadow = !UNINKED.test(m.name)
    })
    inkModel(r, (m) => UNINKED.test(m.name), { width: 0.0009, weld: true })
    if (screen) {
      const s = screen as THREE.Mesh
      // (the app, as bright as a screen is: glTF's UVs run top to bottom, the canvas's bottom to top)
      const g = s.geometry.clone()
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
      s.geometry = g
      s.material = new THREE.MeshBasicMaterial({ map: SCREEN?.t ?? null, toneMapped: false })
      // (and the glare on its glass, a hair in front)
      const glare = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: GLARE, transparent: true, depthWrite: false, toneMapped: false }))
      glare.position.z = 0.0002
      glare.renderOrder = 2
      glare.raycast = () => {}
      s.add(glare)
    }
    // (the case, the stand and the cable drawn a few parts at a time; the screen, drawn on as the till's worked, on its own)
    plainColours(r)
    mergeByMaterial(r, (o) => o.name === 'IpadScreen')
    return r
  }, [gltf])
  // (what's on the screen follows the till: asleep, the order screen, or a card being taken)
  // (and the owner's touches: awake while it's being worked, or while the till has it in use)
  const screen = useMemo(() => (root.getObjectByName('IpadScreen') as THREE.Mesh | undefined) ?? null, [root])
  const touches = useRef(0)
  useFrame(({ camera, size }) => {
    const awake = performance.now() < POS.awakeUntil
    const mode = TILL_STATE.tablet ? (TILL_STATE.k >= 0 && TILL_STATE.card ? 'card' : 'queue') : awake ? 'queue' : 'idle'
    // (item 1409: each touch of whoever's taking a card heard: the dishes, the button to settle them, and the one for the invoice)
    const n = mode === 'card' ? rungLines(PAYING.u, TILL_STATE.parts.length) + (PAYING.u >= PAY_TAP ? 1 : 0) + (TILL_STATE.k >= CARD_TAP ? 1 : 0) : 0
    if (n > touches.current && screen) glassSound(screen.getWorldPosition(SEEN.v))
    touches.current = n
    if (screen && SCREEN) {
      const s = sight(screen, camera, size.height)
      if (s === 0 || (s === 1 && mode === SCREEN.mode)) return
    }
    drawScreen(mode, TILL_STATE.bill, TILL_STATE.tablet ? TILL_STATE.queue : 0, lang)
  })
  const tip = lang === 'ja' ? tipOver('タブレット', '画面をタップして操作') : tipOver('平板', '點螢幕操作：點單、分類、結帳')
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group {...tip} onClick={(e: { stopPropagation: () => void; object: THREE.Object3D; uv?: THREE.Vector2 }) => {
      e.stopPropagation()
      if (getEdit().on) return
      tapSound()
      // (where on the screen: its UVs were flipped to run top to bottom as the canvas does)
      if (e.object.name === 'IpadScreen' && e.uv) touch(e.uv.x * W, (1 - e.uv.y) * H)
      else { POS.awakeUntil = performance.now() + 60000; POS.rev++ }
    }}>
      <primitive object={root} />
    </group>
  )
}
/** a touch on the glass: the tablet's soft keyboard click, a very short muffled tick (a burst of noise through a low filter, over a faint
 * low knock) */
let audio: AudioContext | null = null
function tapSound() {
  try {
    audio ??= sharedAudio()
    const t = audio.currentTime
    const n = Math.floor(audio.sampleRate * 0.03)
    const buf = audio.createBuffer(1, n, audio.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12))
    const src = audio.createBufferSource()
    src.buffer = buf
    const f = audio.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 2600
    f.Q.value = 0.9
    const g = audio.createGain()
    g.gain.value = 0.22
    src.connect(f).connect(g).connect(audio.destination)
    src.start(t)
    const o = audio.createOscillator()
    const og = audio.createGain()
    o.frequency.setValueAtTime(320, t)
    o.frequency.exponentialRampToValueAtTime(140, t + 0.03)
    og.gain.setValueAtTime(0.05, t)
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    o.connect(og).connect(audio.destination)
    o.start(t)
    o.stop(t + 0.05)
  } catch { /* (no sound to be had: the tablet works all the same) */ }
}
useGLTF.preload(IPAD_URL)
