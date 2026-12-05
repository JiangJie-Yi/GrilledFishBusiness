import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { brushText } from '@/scene/props/signFont'
import { nameOver } from '@/shops/grill/bar'
import { Movable } from '@/shops/grill/editor/Movable'
import { canvasTex } from './base'

/**
 * (item 1199, the owner's 「然後旁邊牆壁多一些清涼海報」, on the stock room's back wall beside its window (item 1198)) the summer posters an
 * izakaya's back room has up: three brewers' campaign posters, each a girl in a swimsuit with the drink (drawn as the shop's own people are,
 * a big head on a small body, Q-version), and the 氷 flag's 「かき氷はじめました」; every brand made up (なぎさビール, かもめハイボール, 青空レモン
 * サワー). Old paper: yellowed and faded a little, a crease or two, its corners taped (painted on, over the paper's edge onto the wall, the
 * wall seen round it), each hung a little askew. One picture for all four, one material: in the room's merge, one draw.
 */
/** the picture: four cells, two across, each a poster's paper (PW by PH) with a margin round it for its tape */
const PW = 400, PH = 560, PM = 24, CW = PW + 2 * PM, CH = PH + 2 * PM
const INK = '#3a2216', SKIN = '#fbd9c2'

/** a closed path's fill and its ink line */
function fillInk(g: CanvasRenderingContext2D, fill: string | CanvasGradient, w = 3) {
  g.fillStyle = fill
  g.fill()
  g.lineWidth = w
  g.strokeStyle = INK
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.stroke()
}
/** a limb: a round-ended stroke along the points, its ink line round it */
function limb(g: CanvasRenderingContext2D, pts: [number, number][], width: number, fill = SKIN) {
  g.beginPath()
  g.moveTo(pts[0][0], pts[0][1])
  if (pts.length === 3) g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1])
  else for (const [x, y] of pts.slice(1)) g.lineTo(x, y)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = INK
  g.lineWidth = width + 6
  g.stroke()
  g.strokeStyle = fill
  g.lineWidth = width
  g.stroke()
}
/** vertical words, a character at a time down from (x, y) */
function vertical(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, o: Parameters<typeof brushText>[5], step = 1.02) {
  ;[...text].forEach((ch, i) => brushText(g, ch, x, y + i * size * step, size, o))
}
/** plain small words (Latin, or a line under the brand) */
function plain(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, weight = 800, spacing = 2) {
  g.save()
  g.font = `${weight} ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;(g as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`
  g.fillStyle = fill
  g.fillText(text, x, y)
  g.restore()
}

type Look = {
  hair: string
  style: 'bob' | 'pony' | 'long'
  suit: 'one' | 'two'
  suitA: string
  suitB: string
  /** the suit's pattern: white polka dots, or stripes across in suitB */
  dots?: boolean
  stripes?: boolean
  hat?: boolean
  drink: 'mug' | 'highball' | 'can'
  ring?: boolean
}
/**
 * One of the posters' girls, as the shop's people are drawn (Q-version: a head as wide as her shoulders, two and a half heads tall), smiling
 * with her eyes shut, one hand on her hip and the drink held up by her cheek in the other; (x, y) her head's middle, u its radius
 */
function qGirl(g: CanvasRenderingContext2D, x: number, y: number, u: number, L: Look) {
  g.save()
  // (her hair behind her: long down her back, or a ponytail off to the side)
  if (L.style === 'long') {
    g.beginPath()
    g.moveTo(x - 1.02 * u, y - 0.1 * u)
    g.bezierCurveTo(x - 1.2 * u, y + 0.9 * u, x - 1.15 * u, y + 1.5 * u, x - 0.85 * u, y + 1.75 * u)
    g.lineTo(x + 0.85 * u, y + 1.75 * u)
    g.bezierCurveTo(x + 1.15 * u, y + 1.5 * u, x + 1.2 * u, y + 0.9 * u, x + 1.02 * u, y - 0.1 * u)
    g.closePath()
    fillInk(g, L.hair)
  } else if (L.style === 'pony') {
    g.save()
    g.translate(x + 0.98 * u, y + 0.05 * u)
    g.rotate(0.5)
    g.beginPath()
    g.moveTo(0, -0.2 * u)
    g.bezierCurveTo(0.55 * u, 0.1 * u, 0.5 * u, 0.9 * u, 0.15 * u, 1.25 * u)
    g.bezierCurveTo(0.05 * u, 0.85 * u, -0.25 * u, 0.4 * u, 0, -0.2 * u)
    fillInk(g, L.hair)
    g.restore()
  }
  // (her legs, short, a little apart; her feet)
  for (const s of [-1, 1]) {
    const lx = x + s * 0.27 * u
    g.beginPath()
    g.roundRect(lx - 0.19 * u, y + 2.05 * u, 0.38 * u, 1.0 * u, 0.18 * u)
    fillInk(g, SKIN)
    g.beginPath()
    g.ellipse(lx + s * 0.06 * u, y + 3.05 * u, 0.24 * u, 0.12 * u, 0, 0, Math.PI * 2)
    fillInk(g, SKIN)
  }
  // (her body: shoulders to waist to hips)
  const body = () => {
    g.beginPath()
    g.moveTo(x - 0.62 * u, y + 1.12 * u)
    g.bezierCurveTo(x - 0.5 * u, y + 1.5 * u, x - 0.42 * u, y + 1.6 * u, x - 0.46 * u, y + 1.8 * u)
    g.bezierCurveTo(x - 0.52 * u, y + 2.0 * u, x - 0.64 * u, y + 2.1 * u, x - 0.58 * u, y + 2.3 * u)
    g.lineTo(x + 0.58 * u, y + 2.3 * u)
    g.bezierCurveTo(x + 0.64 * u, y + 2.1 * u, x + 0.52 * u, y + 2.0 * u, x + 0.46 * u, y + 1.8 * u)
    g.bezierCurveTo(x + 0.42 * u, y + 1.6 * u, x + 0.5 * u, y + 1.5 * u, x + 0.62 * u, y + 1.12 * u)
    g.quadraticCurveTo(x, y + 1.0 * u, x - 0.62 * u, y + 1.12 * u)
    g.closePath()
  }
  body()
  fillInk(g, SKIN)
  // (her swimsuit, on her body: a one-piece from over her chest to her hips, or a top and high-waisted bottom with her middle bare)
  g.save()
  body()
  g.clip()
  const pattern = (y0: number, y1: number) => {
    g.fillStyle = L.suitA
    g.fillRect(x - u, y0, 2 * u, y1 - y0)
    if (L.stripes) {
      g.fillStyle = L.suitB
      for (let yy = y0 + 0.06 * u; yy < y1; yy += 0.2 * u) g.fillRect(x - u, yy, 2 * u, 0.09 * u)
    }
    if (L.dots) {
      g.fillStyle = L.suitB
      for (let yy = y0 + 0.08 * u; yy < y1; yy += 0.16 * u) for (let xx = x - u + ((Math.round((yy - y0) / (0.16 * u)) % 2) * 0.08 * u); xx < x + u; xx += 0.16 * u) {
        g.beginPath(); g.arc(xx, yy, 0.035 * u, 0, Math.PI * 2); g.fill()
      }
    }
  }
  if (L.suit === 'one') {
    g.beginPath()
    g.moveTo(x - u, y + 1.36 * u)
    g.quadraticCurveTo(x - 0.3 * u, y + 1.28 * u, x, y + 1.4 * u)
    g.quadraticCurveTo(x + 0.3 * u, y + 1.28 * u, x + u, y + 1.36 * u)
    g.lineTo(x + u, y + 2.4 * u)
    g.lineTo(x - u, y + 2.4 * u)
    g.closePath()
    g.save(); g.clip(); pattern(y + 1.25 * u, y + 2.4 * u); g.restore()
    g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke()
  } else {
    g.save()
    g.beginPath()
    g.moveTo(x - u, y + 1.36 * u)
    g.quadraticCurveTo(x - 0.3 * u, y + 1.28 * u, x, y + 1.4 * u)
    g.quadraticCurveTo(x + 0.3 * u, y + 1.28 * u, x + u, y + 1.36 * u)
    g.lineTo(x + u, y + 1.64 * u)
    g.quadraticCurveTo(x, y + 1.72 * u, x - u, y + 1.64 * u)
    g.closePath()
    g.clip(); pattern(y + 1.25 * u, y + 1.75 * u)
    g.restore()
    g.beginPath(); g.moveTo(x - u, y + 1.64 * u); g.quadraticCurveTo(x, y + 1.72 * u, x + u, y + 1.64 * u); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke()
    g.save()
    g.beginPath(); g.rect(x - u, y + 1.92 * u, 2 * u, 0.6 * u); g.clip(); pattern(y + 1.9 * u, y + 2.4 * u)
    g.restore()
    g.beginPath(); g.moveTo(x - u, y + 1.92 * u); g.lineTo(x + u, y + 1.92 * u); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke()
  }
  g.restore()
  // (the suit's leg openings over her legs' tops)
  g.beginPath()
  g.moveTo(x - 0.58 * u, y + 2.3 * u)
  g.quadraticCurveTo(x - 0.25 * u, y + 2.12 * u, x, y + 2.32 * u)
  g.quadraticCurveTo(x + 0.25 * u, y + 2.12 * u, x + 0.58 * u, y + 2.3 * u)
  g.lineTo(x + 0.58 * u, y + 2.34 * u)
  g.lineTo(x - 0.58 * u, y + 2.34 * u)
  g.closePath()
  fillInk(g, L.suitA, 2.5)
  // (its straps over her shoulders)
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(x + s * 0.32 * u, y + 1.36 * u); g.lineTo(x + s * 0.4 * u, y + 1.1 * u)
    g.lineWidth = 0.09 * u + 4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.09 * u; g.strokeStyle = L.suitA; g.stroke()
  }
  // (a float ring round her middle)
  if (L.ring) {
    g.save()
    g.beginPath()
    g.ellipse(x, y + 2.02 * u, 1.05 * u, 0.4 * u, 0, 0, Math.PI * 2)
    g.ellipse(x, y + 1.98 * u, 0.62 * u, 0.2 * u, 0, 0, Math.PI * 2, true)
    g.fillStyle = '#ffffff'
    g.fill('evenodd')
    g.clip('evenodd')
    g.fillStyle = '#f06a8c'
    for (let k = 0; k < 8; k += 2) {
      g.beginPath(); g.moveTo(x, y + 2.0 * u)
      g.arc(x, y + 2.0 * u, 1.3 * u, (k / 8) * Math.PI * 2 + 0.2, ((k + 1) / 8) * Math.PI * 2 + 0.2)
      g.closePath(); g.fill()
    }
    g.restore()
    g.beginPath(); g.ellipse(x, y + 2.02 * u, 1.05 * u, 0.4 * u, 0, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = INK; g.stroke()
    g.beginPath(); g.ellipse(x, y + 1.98 * u, 0.62 * u, 0.2 * u, 0, Math.PI * 0.05, Math.PI * 0.95); g.lineWidth = 2.5; g.stroke()
  }
  // (her arm down, the hand on her hip)
  limb(g, [[x + 0.58 * u, y + 1.2 * u], [x + 0.95 * u, y + 1.55 * u], [x + 0.62 * u, y + 1.95 * u]], 0.26 * u)
  // (her neck, then her head: round, her cheeks full)
  g.beginPath(); g.rect(x - 0.13 * u, y + 0.85 * u, 0.26 * u, 0.3 * u); g.fillStyle = SKIN; g.fill()
  g.beginPath()
  g.ellipse(x, y, u, 0.98 * u, 0, 0, Math.PI * 2)
  fillInk(g, SKIN)
  // (eyes shut in a smile, lashes; blush; an open smile)
  g.lineWidth = 3.5; g.strokeStyle = INK; g.lineCap = 'round'
  for (const s of [-1, 1]) {
    const ex = x + s * 0.38 * u, ey = y + 0.18 * u
    g.beginPath(); g.arc(ex, ey + 0.08 * u, 0.17 * u, Math.PI * 1.15, Math.PI * 1.85); g.stroke()
    g.beginPath(); g.moveTo(ex + s * 0.16 * u, ey - 0.02 * u); g.lineTo(ex + s * 0.25 * u, ey - 0.08 * u); g.stroke()
    g.fillStyle = 'rgba(244,120,130,0.45)'
    g.beginPath(); g.ellipse(ex + s * 0.08 * u, ey + 0.27 * u, 0.17 * u, 0.09 * u, 0, 0, Math.PI * 2); g.fill()
  }
  g.beginPath()
  g.moveTo(x - 0.16 * u, y + 0.46 * u)
  g.quadraticCurveTo(x, y + 0.72 * u, x + 0.16 * u, y + 0.46 * u)
  g.closePath()
  fillInk(g, '#e2525c', 2.5)
  // (her hair over her head: a bob with a fringe, or swept back to the ponytail, or long and parted)
  g.beginPath()
  if (L.style === 'bob') {
    g.moveTo(x - 1.08 * u, y + 0.55 * u)
    g.bezierCurveTo(x - 1.25 * u, y - 0.6 * u, x - 0.6 * u, y - 1.15 * u, x, y - 1.12 * u)
    g.bezierCurveTo(x + 0.6 * u, y - 1.15 * u, x + 1.25 * u, y - 0.6 * u, x + 1.08 * u, y + 0.55 * u)
    g.quadraticCurveTo(x + 0.92 * u, y + 0.6 * u, x + 0.84 * u, y + 0.2 * u)
    // (the fringe, in three locks)
    g.quadraticCurveTo(x + 0.75 * u, y - 0.35 * u, x + 0.45 * u, y - 0.3 * u)
    g.quadraticCurveTo(x + 0.25 * u, y - 0.15 * u, x + 0.12 * u, y - 0.35 * u)
    g.quadraticCurveTo(x - 0.05 * u, y - 0.12 * u, x - 0.25 * u, y - 0.32 * u)
    g.quadraticCurveTo(x - 0.5 * u, y - 0.12 * u, x - 0.7 * u, y - 0.3 * u)
    g.quadraticCurveTo(x - 0.85 * u, y - 0.2 * u, x - 0.84 * u, y + 0.2 * u)
    g.quadraticCurveTo(x - 0.92 * u, y + 0.6 * u, x - 1.08 * u, y + 0.55 * u)
  } else if (L.style === 'pony') {
    g.moveTo(x - 1.0 * u, y + 0.1 * u)
    g.bezierCurveTo(x - 1.1 * u, y - 0.8 * u, x - 0.4 * u, y - 1.12 * u, x + 0.1 * u, y - 1.08 * u)
    g.bezierCurveTo(x + 0.7 * u, y - 1.05 * u, x + 1.15 * u, y - 0.5 * u, x + 1.0 * u, y + 0.1 * u)
    g.quadraticCurveTo(x + 0.6 * u, y - 0.5 * u, x - 0.1 * u, y - 0.55 * u)
    g.quadraticCurveTo(x - 0.75 * u, y - 0.45 * u, x - 1.0 * u, y + 0.1 * u)
  } else {
    g.moveTo(x - 1.04 * u, y + 0.5 * u)
    g.bezierCurveTo(x - 1.2 * u, y - 0.7 * u, x - 0.5 * u, y - 1.14 * u, x, y - 1.1 * u)
    g.bezierCurveTo(x + 0.5 * u, y - 1.14 * u, x + 1.2 * u, y - 0.7 * u, x + 1.04 * u, y + 0.5 * u)
    g.quadraticCurveTo(x + 0.8 * u, y - 0.2 * u, x + 0.15 * u, y - 0.62 * u)
    g.quadraticCurveTo(x - 0.2 * u, y - 0.3 * u, x - 0.6 * u, y - 0.45 * u)
    g.quadraticCurveTo(x - 0.95 * u, y - 0.2 * u, x - 1.04 * u, y + 0.5 * u)
  }
  g.closePath()
  fillInk(g, L.hair)
  // (a shine on it)
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.07 * u
  g.beginPath(); g.arc(x - 0.1 * u, y - 0.25 * u, 0.72 * u, Math.PI * 1.2, Math.PI * 1.45); g.stroke()
  // (a sun hat, its red band)
  if (L.hat) {
    g.save()
    g.translate(x, y - 0.62 * u)
    g.rotate(-0.12)
    g.beginPath(); g.ellipse(0, 0.1 * u, 1.55 * u, 0.36 * u, 0, 0, Math.PI * 2); fillInk(g, '#fbf3df')
    g.beginPath(); g.ellipse(0, -0.12 * u, 0.82 * u, 0.5 * u, 0, Math.PI, Math.PI * 2); g.lineTo(0.82 * u, 0.02 * u); g.lineTo(-0.82 * u, 0.02 * u); g.closePath(); fillInk(g, '#fbf3df')
    g.beginPath(); g.rect(-0.82 * u, -0.14 * u, 1.64 * u, 0.15 * u); fillInk(g, '#d8262f', 2)
    g.restore()
  }
  // (the arm held up, bent, the drink in its hand by her cheek)
  const hx = x - 1.05 * u, hy = y + 0.42 * u
  limb(g, [[x - 0.58 * u, y + 1.2 * u], [x - 1.25 * u, y + 1.35 * u], [hx, hy + 0.12 * u]], 0.26 * u)
  drinkAt(g, hx - 0.02 * u, hy - 0.2 * u, u, L.drink)
  // (her fingers round it)
  g.beginPath(); g.ellipse(hx + 0.02 * u, hy + 0.12 * u, 0.17 * u, 0.13 * u, 0.3, 0, Math.PI * 2); fillInk(g, SKIN, 2.5)
  g.restore()
}
/** the drink held up: its middle at (x, y) */
function drinkAt(g: CanvasRenderingContext2D, x: number, y: number, u: number, kind: Look['drink']) {
  g.save()
  if (kind === 'mug') {
    const w = 0.62 * u, h = 0.8 * u
    // (the handle, then the glass, the beer in it, its foam over the rim)
    g.beginPath(); g.arc(x + w / 2, y + 0.05 * u, 0.22 * u, -Math.PI / 2, Math.PI / 2); g.lineWidth = 0.09 * u + 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.09 * u; g.strokeStyle = '#e8f2f4'; g.stroke()
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 0.08 * u)
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
    gr.addColorStop(0, '#f2a11c'); gr.addColorStop(0.45, '#ffc94a'); gr.addColorStop(1, '#e88a10')
    fillInk(g, gr)
    g.fillStyle = 'rgba(255,255,255,0.75)'
    for (const [bx, by, br] of [[-0.12, 0.2, 0.035], [0.08, 0.05, 0.03], [-0.02, -0.1, 0.025], [0.14, 0.25, 0.03]]) { g.beginPath(); g.arc(x + bx * u, y + by * u, br * u, 0, Math.PI * 2); g.fill() }
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w / 2 + 0.07 * u, y - h / 2 + 0.12 * u, 0.06 * u, h - 0.2 * u)
    g.beginPath()
    g.moveTo(x - w / 2 - 0.04 * u, y - h / 2 + 0.08 * u)
    for (let k = 0; k <= 4; k++) g.arc(x - w / 2 + (k / 4) * w, y - h / 2 - 0.02 * u, 0.13 * u, Math.PI, 0)
    g.lineTo(x + w / 2 + 0.04 * u, y - h / 2 + 0.08 * u)
    g.closePath()
    fillInk(g, '#fffdf5', 2.5)
  } else if (kind === 'highball') {
    const w = 0.46 * u, h = 1.0 * u
    g.beginPath(); g.moveTo(x - w / 2, y - h / 2); g.lineTo(x - w / 2 + 0.03 * u, y + h / 2); g.lineTo(x + w / 2 - 0.03 * u, y + h / 2); g.lineTo(x + w / 2, y - h / 2); g.closePath()
    const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2)
    gr.addColorStop(0, '#fff6cf'); gr.addColorStop(1, '#f3cf6a')
    fillInk(g, gr)
    // (ice, and the bubbles)
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.strokeStyle = 'rgba(120,150,170,0.7)'; g.lineWidth = 1.5
    for (const [ix, iy, a] of [[-0.07, -0.22, 0.2], [0.09, -0.05, -0.3], [-0.06, 0.13, 0.5]]) {
      g.save(); g.translate(x + ix * u, y + iy * u); g.rotate(a); g.beginPath(); g.roundRect(-0.1 * u, -0.1 * u, 0.2 * u, 0.2 * u, 0.04 * u); g.fill(); g.stroke(); g.restore()
    }
    g.fillStyle = 'rgba(255,255,255,0.9)'
    for (const [bx, by] of [[0.12, 0.3], [-0.12, 0.38], [0.02, 0.25]]) { g.beginPath(); g.arc(x + bx * u, y + by * u, 0.025 * u, 0, Math.PI * 2); g.fill() }
    // (a slice of lemon on its rim)
    g.beginPath(); g.arc(x + w / 2 - 0.05 * u, y - h / 2 + 0.02 * u, 0.2 * u, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2.5)
    g.strokeStyle = '#f7f2c0'; g.lineWidth = 2
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.beginPath(); g.moveTo(x + w / 2 - 0.05 * u, y - h / 2 + 0.02 * u); g.lineTo(x + w / 2 - 0.05 * u + Math.cos(a) * 0.16 * u, y - h / 2 + 0.02 * u + Math.sin(a) * 0.16 * u); g.stroke() }
  } else {
    const w = 0.5 * u, h = 0.86 * u
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 0.06 * u)
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
    gr.addColorStop(0, '#2f7fd0'); gr.addColorStop(0.5, '#6fb8f2'); gr.addColorStop(1, '#2a6fba')
    fillInk(g, gr)
    g.fillStyle = '#ffffff'; g.fillRect(x - w / 2 + 2, y - 0.08 * u, w - 4, 0.3 * u)
    g.beginPath(); g.arc(x, y + 0.07 * u, 0.12 * u, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2)
    g.fillStyle = '#c8d2da'; g.fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, 0.08 * u)
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w / 2 + 0.06 * u, y - h / 2 + 0.12 * u, 0.05 * u, h - 0.25 * u)
  }
  g.restore()
}
/** old paper over the whole poster: yellowed, a little faded, darker toward its edges, a fold across it and a few specks */
function aged(g: CanvasRenderingContext2D, seed: number) {
  let s = seed
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  g.save()
  g.fillStyle = 'rgba(238,214,158,0.2)'; g.fillRect(0, 0, PW, PH)
  g.fillStyle = 'rgba(255,252,240,0.1)'; g.fillRect(0, 0, PW, PH)
  const v = g.createRadialGradient(PW / 2, PH / 2, PH * 0.3, PW / 2, PH / 2, PH * 0.75)
  v.addColorStop(0, 'rgba(120,90,40,0)'); v.addColorStop(1, 'rgba(120,90,40,0.22)')
  g.fillStyle = v; g.fillRect(0, 0, PW, PH)
  // (folded once across, as it came: a pale line and its shadow)
  const fy = PH * (0.48 + rnd() * 0.06)
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, fy, PW, 2)
  g.fillStyle = 'rgba(90,70,40,0.12)'; g.fillRect(0, fy + 2, PW, 2)
  g.fillStyle = 'rgba(90,70,40,0.18)'
  for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(rnd() * PW, rnd() * PH, 0.6 + rnd() * 1.2, 0, Math.PI * 2); g.fill() }
  g.restore()
}
/** masking tape over each corner, out onto the wall past the paper's edge */
function taped(g: CanvasRenderingContext2D, seed: number) {
  let s = seed
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  for (const [cx, cy, a] of [[0, 0, -0.75], [PW, 0, 0.75], [0, PH, 0.75], [PW, PH, -0.75]]) {
    g.save()
    g.translate(cx + (cx ? -6 : 6), cy + (cy ? -6 : 6))
    g.rotate(a + (rnd() - 0.5) * 0.3)
    g.fillStyle = 'rgba(236,226,196,0.92)'
    g.fillRect(-34, -10, 68, 20)
    g.fillStyle = 'rgba(160,140,100,0.25)'
    g.fillRect(-34, -10, 68, 2); g.fillRect(-34, 8, 68, 2)
    // (its torn ends)
    g.fillStyle = 'rgba(236,226,196,0.92)'
    for (let k = -10; k < 10; k += 4) { g.fillRect(-36, k, 2, 2); g.fillRect(34, k + 2, 2, 2) }
    g.restore()
  }
}

/** ① なぎさビール: a girl in a red swimsuit and a sun hat by the sea under the sun, her mug of draught beer held up; 「夏だ！生だ！」 */
function paintNagisa(g: CanvasRenderingContext2D) {
  const sky = g.createLinearGradient(0, 0, 0, 330)
  sky.addColorStop(0, '#3fa9e2'); sky.addColorStop(1, '#c6ecf8')
  g.fillStyle = sky; g.fillRect(0, 0, PW, 330)
  // (the sun and its rays, a cloud)
  g.save(); g.translate(335, 78)
  g.fillStyle = 'rgba(255,236,140,0.55)'
  for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(130, -14); g.lineTo(130, 14); g.closePath(); g.fill() }
  g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.fillStyle = '#ffd23a'; g.fill()
  g.restore()
  g.fillStyle = '#ffffff'
  for (const [cx, cy, r] of [[120, 150, 34], [160, 140, 42], [205, 152, 32], [92, 162, 22], [236, 162, 20]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill() }
  g.fillRect(92, 150, 150, 34)
  // (the sea, its white wave edges; the sand)
  const sea = g.createLinearGradient(0, 330, 0, 410)
  sea.addColorStop(0, '#1d63ad'); sea.addColorStop(1, '#3b9bd8')
  g.fillStyle = sea; g.fillRect(0, 330, PW, 80)
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3
  for (const yy of [352, 378]) { g.beginPath(); for (let xx = 0; xx <= PW; xx += 20) g.arc(xx + 10, yy, 10, Math.PI, 0); g.stroke() }
  g.fillStyle = '#f4dfa6'; g.fillRect(0, 410, PW, PH - 410)
  qGirl(g, 250, 232, 56, { hair: '#24160f', style: 'bob', suit: 'one', suitA: '#d8262f', suitB: '#ffffff', hat: true, drink: 'mug' })
  // (the words: down the left in red, edged white, read from the right column as Japanese is: 夏だ！ then 生だ！ under and left of it)
  vertical(g, '夏だ！', 108, 62, 50, { fill: '#d8262f', edge: '#ffffff', shadow: 'rgba(0,0,0,0.25)' })
  vertical(g, '生だ！', 52, 112, 50, { fill: '#d8262f', edge: '#ffffff', shadow: 'rgba(0,0,0,0.25)' })
  // (the brand: a red disc, its name in white)
  g.beginPath(); g.arc(82, 466, 58, 0, Math.PI * 2); g.fillStyle = '#d8262f'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff6dc'; g.stroke()
  brushText(g, 'なぎさ', 82, 446, 28, { fill: '#fff6dc' })
  brushText(g, 'ビール', 82, 482, 30, { fill: '#fff6dc' })
  plain(g, 'NAGISA BEER', 270, 470, 20, '#1d4f8c')
  brushText(g, 'キンキンに冷えてます', 250, 520, 26, { fill: '#1d4f8c' })
}
/** ② かもめハイボール: a girl with a ponytail in a yellow polka-dot two-piece at sunset, gulls over the sea, her highball held up; 「爽快！」 */
function paintKamome(g: CanvasRenderingContext2D) {
  const sky = g.createLinearGradient(0, 0, 0, 360)
  sky.addColorStop(0, '#f2793a'); sky.addColorStop(0.55, '#ffbd5c'); sky.addColorStop(1, '#ffe2a2')
  g.fillStyle = sky; g.fillRect(0, 0, PW, 360)
  g.beginPath(); g.arc(200, 360, 92, Math.PI, 0); g.fillStyle = '#ff9a3a'; g.fill()
  const sea = g.createLinearGradient(0, 360, 0, PH)
  sea.addColorStop(0, '#2f6fb3'); sea.addColorStop(1, '#1b4a86')
  g.fillStyle = sea; g.fillRect(0, 360, PW, PH - 360)
  g.fillStyle = 'rgba(255,214,140,0.55)'
  for (let k = 0; k < 7; k++) g.fillRect(150 + (k % 2) * 14, 372 + k * 14, 100 - k * 10, 4)
  // (gulls)
  g.strokeStyle = '#3a2a3a'; g.lineWidth = 4; g.lineCap = 'round'
  for (const [gx, gy, s] of [[70, 150, 1], [120, 110, 0.7], [330, 190, 0.8]]) {
    g.beginPath(); g.moveTo(gx - 22 * s, gy); g.quadraticCurveTo(gx - 10 * s, gy - 14 * s, gx, gy); g.quadraticCurveTo(gx + 10 * s, gy - 14 * s, gx + 22 * s, gy); g.stroke()
  }
  qGirl(g, 228, 236, 54, { hair: '#6b3a1f', style: 'pony', suit: 'two', suitA: '#ffd23a', suitB: '#ffffff', dots: true, drink: 'highball' })
  brushText(g, '爽快！', 200, 58, 70, { fill: '#ffffff', edge: '#1d4f8c', shadow: 'rgba(0,0,0,0.3)' })
  vertical(g, 'ハイボール', 360, 104, 40, { fill: '#1d4f8c', edge: '#fff6dc' })
  // (the brand on a navy ribbon)
  g.fillStyle = '#1b3f73'
  g.beginPath(); g.moveTo(20, 470); g.lineTo(300, 470); g.lineTo(285, 494); g.lineTo(300, 518); g.lineTo(20, 518); g.lineTo(35, 494); g.closePath(); g.fill()
  brushText(g, 'かもめハイボール', 160, 494, 30, { fill: '#fff6dc' })
  plain(g, 'KAMOME HIGHBALL', 160, 540, 16, '#fff2c8')
}
/** ③ 青空レモンサワー: a girl with long hair in a blue-and-white striped swimsuit in a float ring, lemons round her, her can held up */
function paintAozora(g: CanvasRenderingContext2D) {
  g.fillStyle = '#cdf1ee'; g.fillRect(0, 0, PW, PH)
  g.fillStyle = 'rgba(255,255,255,0.6)'
  for (let k = -PH; k < PW; k += 46) { g.beginPath(); g.moveTo(k, PH); g.lineTo(k + PH, 0); g.lineTo(k + PH + 20, 0); g.lineTo(k + 20, PH); g.closePath(); g.fill() }
  // (lemon slices round her)
  for (const [lx, ly, r] of [[52, 300, 34], [350, 330, 40], [330, 470, 28], [70, 470, 26], [340, 60, 22]]) {
    g.beginPath(); g.arc(lx, ly, r, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2.5)
    g.beginPath(); g.arc(lx, ly, r * 0.82, 0, Math.PI * 2); g.fillStyle = '#fff6b8'; g.fill()
    g.strokeStyle = '#ffe14d'; g.lineWidth = 3
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a) * r * 0.82, ly + Math.sin(a) * r * 0.82); g.stroke() }
  }
  qGirl(g, 205, 226, 54, { hair: '#1e1512', style: 'long', suit: 'one', suitA: '#2f6fc8', suitB: '#ffffff', stripes: true, drink: 'can', ring: true })
  brushText(g, '夏は', 330, 140, 42, { fill: '#2f6fc8', edge: '#ffffff' })
  vertical(g, 'レモンサワー', 340, 186, 38, { fill: '#f0b400', edge: '#2f6fc8', shadow: 'rgba(0,0,0,0.2)' })
  // (the brand: a cloud of blue, 青空 in white)
  g.fillStyle = '#2f6fc8'
  for (const [cx, cy, r] of [[180, 506, 34], [220, 498, 40], [262, 508, 30], [150, 516, 22], [292, 518, 20]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill() }
  g.fillRect(150, 506, 142, 32)
  brushText(g, '青空', 220, 508, 40, { fill: '#ffffff' })
  plain(g, 'AOZORA LEMON SOUR', 205, 34, 18, '#2f6fc8')
}
/** ④ the 氷 flag's notice: 氷 in red on white, waves in blue under it with a plover over them, 「かき氷はじめました」 down its side, a bowl of
 * strawberry shaved ice */
function paintKakigori(g: CanvasRenderingContext2D) {
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, PW, PH)
  // (the waves: blue scallops across its foot)
  g.fillStyle = '#2a64b4'; g.fillRect(0, 430, PW, PH - 430)
  g.strokeStyle = '#ffffff'; g.lineWidth = 4
  for (let row = 0; row < 4; row++) for (let xx = (row % 2) * 25; xx < PW + 50; xx += 50) { g.beginPath(); g.arc(xx, 440 + row * 34, 22, Math.PI, 0); g.stroke() }
  // (the plover over them, in red)
  g.fillStyle = '#d8262f'
  g.beginPath(); g.ellipse(310, 398, 22, 14, -0.2, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.moveTo(300, 392); g.quadraticCurveTo(322, 360, 340, 380); g.quadraticCurveTo(326, 386, 312, 400); g.fill()
  g.beginPath(); g.moveTo(290, 398); g.lineTo(276, 394); g.lineTo(290, 404); g.fill()
  // (氷, big, red)
  brushText(g, '氷', 170, 190, 210, { fill: '#d8262f', shadow: 'rgba(0,0,0,0.12)' })
  vertical(g, 'かき氷はじめました', 352, 56, 34, { fill: '#2a2018' }, 1.06)
  // (a bowl of strawberry shaved ice)
  g.beginPath(); g.moveTo(70, 360); g.quadraticCurveTo(128, 286, 186, 360); g.closePath(); fillInk(g, '#f05a78', 2.5)
  g.beginPath(); g.moveTo(80, 346); g.quadraticCurveTo(128, 300, 176, 346); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill()
  g.beginPath(); g.moveTo(62, 360); g.lineTo(194, 360); g.lineTo(170, 402); g.lineTo(86, 402); g.closePath(); fillInk(g, '#dfeef6', 2.5)
  g.beginPath(); g.rect(110, 402, 36, 10); fillInk(g, '#dfeef6', 2.5)
}
/** each poster: its cell in the picture, its paper's size in the room (a B2's shape, the notice a little smaller), where it hangs (its
 * middle: back from the wall's far end, up from the floor, both the stock room's measure) and its slant (degrees); its name in the editor.
 * In a row along the plaster over the wainscot (its rail at 0.9, the wall's top 1.65): the notice by the window, then the three posters */
const COOL_POSTERS = [
  { id: 'poster-kakigori', label: '告示（かき氷はじめました）', cell: [1, 1], paint: paintKakigori, w: 0.25, back: 0.77, up: 1.27, tilt: 2 },
  { id: 'poster-nagisa', label: '清涼海報（なぎさ生ビール）', cell: [0, 0], paint: paintNagisa, w: 0.375, back: 1.15, up: 1.29, tilt: -1.5 },
  { id: 'poster-kamome', label: '清涼海報（かもめハイボール）', cell: [1, 0], paint: paintKamome, w: 0.375, back: 1.6, up: 1.28, tilt: 1.2 },
  { id: 'poster-aozora', label: '清涼海報（青空レモンサワー）', cell: [0, 1], paint: paintAozora, w: 0.375, back: 2.05, up: 1.29, tilt: -0.8 },
] as const
const POSTERS_TEX = canvasTex(2 * CW, 2 * CH, (g) => {
  g.clearRect(0, 0, 2 * CW, 2 * CH)
  COOL_POSTERS.forEach((p, k) => {
    g.save()
    g.translate(p.cell[0] * CW + PM, p.cell[1] * CH + PM)
    g.save()
    g.beginPath(); g.rect(0, 0, PW, PH); g.clip()
    p.paint(g)
    aged(g, 97 + k * 31)
    g.restore()
    taped(g, 11 + k * 7)
    g.restore()
  })
})
const POSTERS_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: POSTERS_TEX, alphaTest: 0.5 })
POSTERS_MAT.name = 'CoolPosters'
/** one poster's quad: its paper and its tape's margin, facing out of the wall (-x), its picture's cell */
function posterGeometry(p: (typeof COOL_POSTERS)[number]) {
  const w = p.w * (CW / PW), h = p.w * (PH / PW) * (CH / PH)
  const g = new THREE.PlaneGeometry(w, h)
  const u0 = p.cell[0] / 2, u1 = (p.cell[0] + 1) / 2, v1 = 1 - p.cell[1] / 2, v0 = 1 - (p.cell[1] + 1) / 2
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0)
  // (turned to face -x, the room, along the wall z)
  g.rotateY(-Math.PI / 2)
  return g
}
const POSTER_TIP = ['海報', '夏天的啤酒、調酒宣傳海報與刨冰告示'] as const
/** the posters on the stock room's back wall (x its face, the room toward -x; zEnd its far end; along z, up y) */
export function CoolPosters({ x, zEnd }: { x: number; zEnd: number }) {
  const meshes = useMemo(() => COOL_POSTERS.map((p) => {
    const m = new THREE.Mesh(posterGeometry(p), POSTERS_MAT)
    m.name = p.id
    m.receiveShadow = true
    m.userData.worldMerge = true
    return m
  }), [])
  useEffect(() => () => { for (const m of meshes) m.geometry.dispose() }, [meshes])
  return (
    <>
      {COOL_POSTERS.map((p, k) => (
        <Movable key={p.id} id={p.id} label={p.label}>
          <primitive object={meshes[k]} position={[x - 0.002 - k * 0.0004, p.up, zEnd - p.back]} rotation-x={(p.tilt * Math.PI) / 180} {...nameOver(...POSTER_TIP)} />
        </Movable>
      ))}
    </>
  )
}
