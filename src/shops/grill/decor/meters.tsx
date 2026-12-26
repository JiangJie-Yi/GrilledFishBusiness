import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { heard, inView } from '@/scene/interact/sfx'
import { replaces } from '@/scene/kit/hot'
import { dialOf, kwhText, m3Text, todayOf } from '@/game/money/utilities'
import { METER_LIVE, handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { openMeter } from '@/shops/grill/decor/MeterPanel'
import { ON_LANG } from '@/shops/grill/dining/ambient'
import { coolerDoorSound } from '@/shops/grill/sounds/restroomSound'
import { moneyFine } from '@/data/currency'

/**
 * The shop's two meters (items 1715 and 1716), both reading what the game meters (game/money/utilities, written every second into
 * METER_LIVE by app/domains/shopSim):
 * - ElecMeter: the electricity meter on the front wall (the owner's: 「增加一個水表」「電表才對」), an old house's (item 1817, the owner's
 *   「水錶這樣做有點陽春，電錶也是」 of the grey cabinet it had): on cedar boards under a little copper roof gone green, a round meter under
 *   a glass dome, its wheels counting the kWh, its aluminium disc turning with the power drawn (fast while the shop's open, slow with only
 *   the fridges going after it shuts), sealed, the main switch under it, its cable down a conduit from above
 * - WaterMeter: the water meter in the yard behind (「水表放後院」), a brass one on the main down in a concrete box sunk in the earth
 *   (item 1779, the owner's 「水表這樣很怪」 of the box standing on it, its lid propped open), its lid (item 1817: cast iron, coloured, koi
 *   in the waves, as Japan's towns have theirs) shut in a curb of dressed stone, the yard's tap beside it, and swung open as it's pointed at: its wheels counting the m³ and litres, its red pointer turning with the water run (the washing up, the rice, a
 *   flush)
 * Pointed at, each says what's gone through it today and what that's cost. blender/meters.py makes both (elecMeter.glb, waterMeter.glb).
 */
/** the size the meters are drawn at (their metres to the room's units): the room's doors' and fridges' own, as the water dispenser's */
export const METER_K = 0.75
const ELEC_URL = import.meta.env.BASE_URL + 'models/elecMeter.glb'
const WATER_URL = import.meta.env.BASE_URL + 'models/waterMeter.glb'
useGLTF.preload(ELEC_URL)
useGLTF.preload(WATER_URL)

/** the models' plain colours as the room's toon ones (one each, shared, for as long as the page is open) */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
export const toonOf = (src: THREE.MeshStandardMaterial) => {
  let t = TOONS.get(src.name)
  if (!t) {
    t = new THREE.MeshToonMaterial({ color: src.color })
    t.name = src.name
    TOONS.set(src.name, t)
  }
  return t
}
/** what's made here of a loaded model, let go with it: what isn't the loaded model's own (its shapes are shared) */
export function letGoMade(loaded: THREE.Object3D, made: THREE.Object3D) {
  const shared = new Set<THREE.BufferGeometry>()
  loaded.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
  made.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !shared.has(m.geometry)) m.geometry.dispose() })
}
/** a picture drawn here and drawn again as what it shows changes (the readouts): its canvas, its texture */
export function livePicture(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const tex = new THREE.CanvasTexture(c)
  // (the glTF's UVs run as its own pictures do, top row first: not flipped on upload, or the words come out upside down)
  tex.flipY = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return { c, g: c.getContext('2d')!, tex }
}
/** numbers from a seed, the same each time (the lid's wear the same at every load) */
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
export const pageLang = () => (typeof document === 'undefined' ? 'zh' : (document.documentElement.lang || 'zh').slice(0, 2))
/** a readout's digits: each in its own box, as a meter's wheels or an LCD's cells are */
function digits(g: CanvasRenderingContext2D, text: string, x: number, y: number, cw: number, ch: number, ink: string, box: string | null, font: string) {
  g.font = font
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let i = 0
  for (const d of text) {
    if (d === '.') { g.fillStyle = ink; g.fillRect(x + i * cw - 3, y + ch - 9, 5, 5); continue }
    if (box) { g.fillStyle = box; g.fillRect(x + i * cw + 1, y, cw - 2, ch) }
    g.fillStyle = ink
    g.fillText(d, x + i * cw + cw / 2, y + ch / 2 + 2)
    i++
  }
}

// ---- the electricity meter: its dial (blender/meters.py's ElecDial: the picture's upper square) and the main switch's notice (ElecPlate:
// its lower third), one picture; what doesn't change on it drawn once (ELEC_BACK), the wheels over it as the count goes up
const FACE = 384, FACE_H = 576
const ELEC_FACE = livePicture(FACE, FACE_H)
const ELEC_BACK = livePicture(FACE, FACE_H)
/** the wheels' window on the dial: its left, its top, a wheel's width, its height */
const WHEEL = { x: 84, y: 92, w: 36, h: 50 }
const ELEC_WORDS: Record<string, { dial: string; plate: string; under: string }> = {
  zh: { dial: '瓦時計', plate: '總開關', under: '非工作人員請勿扳動' },
  ja: { dial: '電力量計', plate: '主幹開閉器', under: '関係者以外 操作禁止' },
  en: { dial: 'WATT-HOUR METER', plate: 'MAIN SWITCH', under: 'Staff only' },
}
export const SANS = '"Noto Sans TC", "Noto Sans JP", "Microsoft JhengHei", "Yu Gothic", "PingFang TC", sans-serif'
function drawElecBack() {
  const { g } = ELEC_BACK, c = FACE / 2, w = ELEC_WORDS[pageLang()] ?? ELEC_WORDS.zh, INK = '#2a2722'
  g.fillStyle = '#25231f'; g.fillRect(0, 0, FACE, FACE_H)
  // (the dial: ivory enamel, darker toward its edge, a double ring round it)
  const enamel = g.createRadialGradient(c, c * 0.85, 40, c, c, c)
  enamel.addColorStop(0, '#fbf6e8'); enamel.addColorStop(0.75, '#f0e8d3'); enamel.addColorStop(1, '#d8cbad')
  g.fillStyle = enamel; g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill()
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 13, 0, Math.PI * 2); g.stroke()
  g.lineWidth = 1; g.beginPath(); g.arc(c, c, c - 19, 0, Math.PI * 2); g.stroke()
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `bold 27px ${SANS}`; g.fillText(w.dial, c, 62, 210)
  // (the wheels' window, sunk: its shadow at its top; kWh by it)
  const wide = WHEEL.w * 6
  g.fillStyle = '#c9bb98'; g.fillRect(WHEEL.x - 9, WHEEL.y - 9, wide + 18, WHEEL.h + 18)
  g.fillStyle = '#17181a'; g.fillRect(WHEEL.x - 5, WHEEL.y - 5, wide + 10, WHEEL.h + 10)
  g.fillStyle = INK; g.font = `bold 22px "Arial", sans-serif`; g.fillText('kWh', c, 172)
  // (the disc's slot, a scale over it: blender's disc stands out of it, 2.1 cm under the dial's middle)
  g.fillStyle = '#c9bb98'; g.fillRect(c - 134, 226, 268, 38)
  g.fillStyle = '#141416'; g.fillRect(c - 129, 231, 258, 28)
  g.strokeStyle = INK; g.lineWidth = 2
  for (let i = -10; i <= 10; i++) { const h = i % 5 ? 7 : 13; g.beginPath(); g.moveTo(c + i * 12, 222); g.lineTo(c + i * 12, 222 - h); g.stroke() }
  g.font = `17px ${SANS}`
  g.fillText('110/220V  60Hz  10(60)A', c, 286)
  g.fillText('600 Rev/kWh', c, 308)
  g.font = `bold 17px "Arial", sans-serif`; g.fillStyle = '#9c2a1c'; g.fillText('No. 016430', c, 333)
  // (the switch's notice: enamel, a red line round it, its corners' screws)
  const y0 = Math.round(FACE_H * 0.68), h = FACE_H - y0
  g.fillStyle = '#f4ecd6'; g.fillRect(0, y0, FACE, h)
  g.strokeStyle = '#b3261a'; g.lineWidth = 9; g.strokeRect(12, y0 + 12, FACE - 24, h - 24)
  g.fillStyle = '#b3261a'; g.font = `900 68px ${SANS}`; g.fillText(w.plate, c, y0 + 78, FACE - 60)
  g.fillStyle = INK; g.font = `bold 29px ${SANS}`; g.fillText(w.under, c, y0 + 138, FACE - 60)
}
function drawElec(reading: string) {
  const { g } = ELEC_FACE
  g.drawImage(ELEC_BACK.c, 0, 0)
  // (five wheels black, the last, a tenth of a kWh, red)
  const n = reading.slice(0, 5), tenth = reading.slice(6, 7)
  digits(g, n, WHEEL.x, WHEEL.y, WHEEL.w, WHEEL.h, '#f4f1e8', '#26282b', `bold 38px "Consolas", "Courier New", monospace`)
  digits(g, tenth, WHEEL.x + 5 * WHEEL.w, WHEEL.y, WHEEL.w, WHEEL.h, '#ffffff', '#b0261a', `bold 38px "Consolas", "Courier New", monospace`)
  ELEC_FACE.tex.needsUpdate = true
}
const ELEC_FACE_MAT = new THREE.MeshToonMaterial({ map: ELEC_FACE.tex })
ELEC_FACE_MAT.name = 'ElecFacePic'
/** the dome's glass: clear, a pale rim, a window's light down its left shoulder and a smaller one across (its picture: round it, up it) */
const GLASS = livePicture(128, 64)
{
  const { g } = GLASS
  g.clearRect(0, 0, 128, 64)
  g.fillStyle = 'rgba(232, 244, 248, 0.1)'; g.fillRect(0, 0, 128, 64)
  const rim = g.createLinearGradient(0, 64, 0, 34)
  rim.addColorStop(0, 'rgba(235, 246, 250, 0.4)'); rim.addColorStop(1, 'rgba(235, 246, 250, 0)')
  g.fillStyle = rim; g.fillRect(0, 0, 128, 64)
  const streak = (u: number, wide: number, a: number) => {
    const s = g.createLinearGradient((u - wide) * 128, 0, (u + wide) * 128, 0)
    s.addColorStop(0, 'rgba(255, 255, 255, 0)'); s.addColorStop(0.35, `rgba(255, 255, 255, ${a})`)
    s.addColorStop(0.65, `rgba(255, 255, 255, ${a})`); s.addColorStop(1, 'rgba(255, 255, 255, 0)')
    g.fillStyle = s; g.fillRect((u - wide) * 128, 2, wide * 256, 52)
  }
  streak(0.36, 0.09, 0.78); streak(0.87, 0.045, 0.34)
  GLASS.tex.needsUpdate = true
}
const GLASS_MAT = new THREE.MeshBasicMaterial({ map: GLASS.tex, transparent: true, depthWrite: false })
GLASS_MAT.name = 'MeterGlass'
/** turns a second its disc makes: a quarter at a kW, no more than one and a half */
const discRate = (watts: number) => Math.min(1.5, (watts / 1000) * 0.25)

/** a small picture laid over and over a stuff (the boards' grain, the curb's stone): in place of its plain colour, inked as the plain ones */
function stuffOf(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const p = livePicture(w, h)
  p.tex.wrapS = p.tex.wrapT = THREE.RepeatWrapping
  if (p.g) draw(p.g)
  const m = new THREE.MeshToonMaterial({ map: p.tex })
  m.name = name
  TOONS.set(name, m)
}
if (typeof document !== 'undefined') {
  // (cedar: its grain up and down, knots, silvered by the weather)
  stuffOf('MeterWood', 256, 256, (g) => {
    const rnd = seeded(1817)
    g.fillStyle = '#8a6238'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 256, w = 0.8 + rnd() * 2.6, k = rnd()
      g.strokeStyle = k < 0.55 ? `rgba(74, 44, 20, ${0.18 + rnd() * 0.3})` : `rgba(205, 165, 112, ${0.14 + rnd() * 0.22})`
      g.lineWidth = w; g.beginPath(); g.moveTo(x, -4)
      g.bezierCurveTo(x + rnd() * 10 - 5, 80, x + rnd() * 10 - 5, 170, x, 260); g.stroke()
    }
    for (const [x, y] of [[58, 70], [176, 178]]) {
      for (let r = 11; r > 1; r -= 2.4) { g.strokeStyle = `rgba(66, 36, 16, ${0.75 - r * 0.04})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, r * 0.6, r, 0, 0, Math.PI * 2); g.stroke() }
      g.fillStyle = '#452610'; g.beginPath(); g.ellipse(x, y, 2.6, 4.2, 0, 0, Math.PI * 2); g.fill()
    }
  })
  // (granite: speckled grey, its joints, moss in them)
  stuffOf('WaterStonePic', 256, 256, (g) => {
    const rnd = seeded(18170)
    g.fillStyle = '#a7a396'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      const k = rnd(), s = 0.7 + rnd() * 2
      g.fillStyle = k < 0.4 ? `rgba(74, 72, 66, ${0.2 + rnd() * 0.3})` : k < 0.8 ? `rgba(226, 222, 208, ${0.2 + rnd() * 0.35})` : `rgba(132, 118, 96, ${0.25 + rnd() * 0.25})`
      g.fillRect(rnd() * 256, rnd() * 256, s, s)
    }
    for (const at of [44, 128, 212]) {
      g.fillStyle = 'rgba(58, 54, 46, 0.85)'; g.fillRect(at - 1.5, 0, 3, 256); g.fillRect(0, at - 1.5, 256, 3)
      g.fillStyle = 'rgba(236, 232, 218, 0.5)'; g.fillRect(at + 1.5, 0, 1.5, 256); g.fillRect(0, at + 1.5, 256, 1.5)
    }
    for (let i = 0; i < 150; i++) {
      const on = [44, 128, 212][i % 3], off = (rnd() - 0.5) * 16, along = rnd() * 256, r = 1.2 + rnd() * 3.4
      g.fillStyle = `rgba(${86 + rnd() * 34 | 0}, ${112 + rnd() * 34 | 0}, ${46 + rnd() * 18 | 0}, ${0.35 + rnd() * 0.4})`
      g.beginPath(); if (i % 2) g.arc(on + off, along, r, 0, Math.PI * 2); else g.arc(along, on + off, r, 0, Math.PI * 2); g.fill()
    }
  })
}

// ---- the water meter: its dial (WaterDial, under the bezel's opening) and its lid (WaterLid: the words cast in its top, the ribs under
// it), a picture each (item 1779): the dial's drawn again as the count goes up, the lid's only as the page's language is switched
const PIC = 256
const WATER_PIC = livePicture(PIC, PIC)
/** the dial's marks and wheels drawn this much of its picture, about its middle: the bezel's opening (0.040) over the dial's edge (0.046) */
const DIAL_K = 0.86
const LID_PIC = 512
const WATER_LID = livePicture(LID_PIC, LID_PIC)
/** the rows the lid's top takes (blender/meters.py's TOP_ROWS: the picture's width over the lid's, 0.372, its depth 0.252), its hinge at
 * the top row; under them its underside (x 0-236, rows 350-510, its front edge at the top) and its edges' plain patch */
const LID_TOP = Math.round((LID_PIC * 0.252) / 0.372)
const LID_WORDS: Record<string, string> = { zh: '水表', ja: '量水器', en: 'WATER' }
/** the words' letters: a heavy gothic, as a moulded lid's are */
const LID_FONT: Record<string, string> = {
  zh: '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif',
  ja: '"Noto Sans JP", "Yu Gothic", "Meiryo", "Hiragino Sans", sans-serif',
  en: '"Arial Black", "Arial", sans-serif',
}
/** a shape moulded in relief: drawn as its shadow (down and to the right), its lit edge (up and to the left), then its face over them */
function relief(g: CanvasRenderingContext2D, shape: () => void, face: string, lit: string, shade: string, d = 2) {
  g.save(); g.translate(d, d); g.fillStyle = shade; shape(); g.restore()
  g.save(); g.translate(-d * 0.6, -d * 0.6); g.fillStyle = lit; shape(); g.restore()
  g.fillStyle = face; shape()
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill()
}
/** a koi seen from above, its head toward +x, `l` long, bent by `bend`: white, its patches vermilion (or gold) */
function koi(g: CanvasRenderingContext2D, x: number, y: number, l: number, turn: number, bend: number, body: string, patch: string, line: string) {
  g.save(); g.translate(x, y); g.rotate(turn); g.lineJoin = 'round'; g.strokeStyle = line; g.lineWidth = 2.4
  const w = l * 0.155, at = (t: number) => bend * l * (t - 0.35) * (t - 0.35)
  const fin = (px: number, s: number, k: number) => {
    g.fillStyle = body; g.beginPath(); g.moveTo(px, at(0.3) + s * w * 0.7)
    g.quadraticCurveTo(px - l * 0.02 * k, s * w * (1.2 + k), px - l * 0.15 * k, s * w * (1.1 + k * 0.9))
    g.quadraticCurveTo(px - l * 0.13 * k, s * w * 1.1, px - l * 0.1, at(0.4) + s * w * 0.7); g.fill(); g.stroke()
  }
  fin(l * 0.2, 1, 1); fin(l * 0.2, -1, 1); fin(-l * 0.08, 1, 0.55); fin(-l * 0.08, -1, 0.55)
  // (its tail: two lobes trailing off)
  const ty = at(1), tx = -l * 0.42
  g.fillStyle = body; g.beginPath(); g.moveTo(tx + l * 0.05, at(0.9))
  g.quadraticCurveTo(tx - l * 0.08, ty - w * 0.3, tx - l * 0.2, ty - w * 1.25); g.quadraticCurveTo(tx - l * 0.13, ty, tx - l * 0.2, ty + w * 1.1)
  g.quadraticCurveTo(tx - l * 0.07, ty + w * 0.4, tx + l * 0.05, at(0.9)); g.fill(); g.stroke()
  const shape = () => {
    g.beginPath(); g.moveTo(l * 0.46, at(0)); g.bezierCurveTo(l * 0.4, at(0.1) - w * 1.1, l * 0.02, at(0.4) - w * 1.35, tx + l * 0.03, at(0.9) - w * 0.2)
    g.lineTo(tx + l * 0.03, at(0.9) + w * 0.2); g.bezierCurveTo(l * 0.02, at(0.4) + w * 1.35, l * 0.4, at(0.1) + w * 1.1, l * 0.46, at(0)); g.closePath()
  }
  shape(); g.fillStyle = body; g.fill(); g.save(); g.clip(); g.fillStyle = patch
  for (const [px, py, rx, ry] of [[0.3, -0.1, 0.09, 0.9], [0.06, 0.25, 0.12, 0.95], [-0.22, -0.2, 0.08, 0.9]]) { g.beginPath(); g.ellipse(px * l, py * w, rx * l, ry * w, 0.3, 0, Math.PI * 2); g.fill() }
  g.restore(); shape(); g.stroke()
  g.fillStyle = line; for (const s of [-1, 1]) { g.beginPath(); g.arc(l * 0.36, at(0.08) + s * w * 0.52, 2.6, 0, Math.PI * 2); g.fill() }
  g.restore()
}
/** (item 1817; item 1779's was blue plastic) the lid: cast iron, its picture inlaid in colour as the towns' lids in Japan are: waves, two
 * koi going round, maple leaves on the water; its words on a plate in the middle, the water's way under them; its rim's teeth, the notch
 * its ring lies in at the front, earth and scuffs on it; under it, its ribs */
function drawWaterLid() {
  const { g } = WATER_LID, W = LID_PIC, H = LID_TOP
  const rnd = seeded(1779)
  const IRON = '#3f4850', LIT = '#6d7983', SHADE = '#1f252a', LINE = '#262c31'
  g.fillStyle = IRON; g.fillRect(0, 0, LID_PIC, LID_PIC)
  // (its rim: lit along the back and the left, shaded along the front and the right, teeth cast all along it)
  g.fillStyle = LIT; g.fillRect(0, 0, W, 5); g.fillRect(0, 0, 5, H)
  g.fillStyle = SHADE; g.fillRect(0, H - 5, W, 5); g.fillRect(W - 5, 0, 5, H)
  for (let x = 12; x < W - 20; x += 17) for (const y of [9, H - 21]) relief(g, () => g.fillRect(x, y, 10, 12), '#4b555e', LIT, SHADE, 1.3)
  for (let y = 30; y < H - 36; y += 17) for (const x of [9, W - 21]) relief(g, () => g.fillRect(x, y, 12, 10), '#4b555e', LIT, SHADE, 1.3)
  // (the water inside: its field, the waves in rows, each three rings, the iron's lines between them)
  const F = { x: 28, y: 28, w: W - 56, h: H - 56 }
  g.save(); g.beginPath(); g.roundRect(F.x, F.y, F.w, F.h, 16); g.clip()
  g.fillStyle = '#2b7f9c'; g.fillRect(F.x, F.y, F.w, F.h)
  const R = 38
  for (let row = 0, y = F.y + 6; y < F.y + F.h + R; row++, y += R / 2) {
    for (let x = F.x + (row % 2 ? 0 : R); x < F.x + F.w + R * 2; x += R * 2) {
      for (const [r, tint] of [[R, row % 4 < 2 ? '#2f8fae' : '#23718f'], [R * 0.7, '#7cc6d3'], [R * 0.42, '#2a7d9b']] as const) {
        g.fillStyle = tint; g.beginPath(); g.arc(x - R, y, r, Math.PI, 0); g.fill()
        g.strokeStyle = LINE; g.lineWidth = 2.2; g.stroke()
      }
    }
  }
  koi(g, W * 0.255, H * 0.36, 176, -0.42, 0.34, '#f3ede0', '#d8432a', LINE)
  koi(g, W * 0.755, H * 0.655, 176, Math.PI - 0.42, 0.34, '#f0b23c', '#f7e6bd', LINE)
  // (maple leaves on the water: five points each)
  for (const [x, y, s, a] of [[W * 0.57, 60, 21, 0.3], [W * 0.88, 92, 17, 1.4], [W * 0.13, H - 76, 19, 2.2], [W * 0.43, H - 58, 16, 0.9]]) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#d2552b'; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath()
    for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.42 : s * (i === 4 || i === 6 ? 0.8 : 1), t = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(t) * r, Math.sin(t) * r) }
    g.closePath(); g.fill(); g.stroke(); g.restore()
  }
  g.restore()
  g.strokeStyle = SHADE; g.lineWidth = 5; g.beginPath(); g.roundRect(F.x, F.y, F.w, F.h, 16); g.stroke()
  g.strokeStyle = LIT; g.lineWidth = 1.5; g.beginPath(); g.roundRect(F.x - 3, F.y - 3, F.w, F.h, 17); g.stroke()
  // (the words' plate in the middle, round-ended, the words and the water's way raised on it)
  const panel = { w: 176, h: 104 }, px = (W - panel.w) / 2, py = (H - panel.h) / 2
  relief(g, () => roundRect(g, px, py, panel.w, panel.h, 30), IRON, '#8a97a1', '#15191d', 3)
  g.strokeStyle = '#c9a24a'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(px + 7, py + 7, panel.w - 14, panel.h - 14, 24); g.stroke()
  const lang = pageLang(), word = LID_WORDS[lang] ?? LID_WORDS.zh
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = lang === 'en' ? `900 44px ${LID_FONT.en}` : `900 ${lang === 'ja' ? 46 : 58}px ${LID_FONT[lang] ?? LID_FONT.zh}`
  relief(g, () => g.fillText(word, W / 2, py + 44, panel.w - 34), '#e9dfc2', '#fff8e2', '#15191d', 2)
  relief(g, () => {
    const y = py + 83
    g.fillRect(W / 2 - 34, y - 2.5, 54, 5)
    g.beginPath(); g.moveTo(W / 2 + 18, y - 8); g.lineTo(W / 2 + 36, y); g.lineTo(W / 2 + 18, y + 8); g.closePath(); g.fill()
  }, '#e9dfc2', '#fff8e2', '#15191d', 1.5)
  // (the notch at its front its ring lies in: sunk, its shadow inside its top edge)
  g.fillStyle = '#171b1f'; roundRect(g, W / 2 - 44, H - 38, 88, 32, 10)
  g.fillStyle = '#0c0f11'; roundRect(g, W / 2 - 44, H - 38, 88, 9, 4)
  g.fillStyle = '#5b6770'; g.fillRect(W / 2 - 36, H - 8, 72, 2)
  // (worn: darker at its edges where the earth's trodden in, earth in specks, a few light scuffs, the sun's fade in its middle)
  const edge = (x0: number, y0: number, x1: number, y1: number, x: number, y: number, w: number, h: number) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1)
    gr.addColorStop(0, 'rgba(48, 36, 24, 0.32)'); gr.addColorStop(1, 'rgba(48, 36, 24, 0)')
    g.fillStyle = gr; g.fillRect(x, y, w, h)
  }
  edge(0, 0, 0, 40, 0, 0, W, 40); edge(0, H, 0, H - 46, 0, H - 46, W, 46)
  edge(0, 0, 40, 0, 0, 0, 40, H); edge(W, 0, W - 40, 0, W - 40, 0, 40, H)
  const sun = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W / 2)
  sun.addColorStop(0, 'rgba(255, 255, 255, 0.06)'); sun.addColorStop(1, 'rgba(255, 255, 255, 0)')
  g.fillStyle = sun; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 170; i++) {
    // (more of them near its edges)
    const ex = rnd(), ey = rnd()
    const x = ex < 0.5 ? (ex * 2) ** 2.2 * (W / 2) : W - ((1 - ex) * 2) ** 2.2 * (W / 2)
    const y = ey < 0.5 ? (ey * 2) ** 1.6 * (H / 2) : H - ((1 - ey) * 2) ** 1.6 * (H / 2)
    g.fillStyle = `rgba(${86 + rnd() * 30 | 0}, ${66 + rnd() * 20 | 0}, ${42 + rnd() * 14 | 0}, ${0.3 + rnd() * 0.35})`
    g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.8, 0, Math.PI * 2); g.fill()
  }
  g.lineWidth = 1.2
  for (let i = 0; i < 16; i++) {
    const x = 40 + rnd() * (W - 80), y = 36 + rnd() * (H - 72), a = rnd() * Math.PI, l = 10 + rnd() * 30
    g.strokeStyle = `rgba(226, 232, 236, ${0.12 + rnd() * 0.14})`
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
  // (its underside: darker, its skirt round it, its ribs in thirds each way, damp earth at its hinge's end)
  const U = { x: 0, y: 350, w: 236, h: 160 }
  g.fillStyle = '#353d44'; g.fillRect(U.x, U.y, U.w, U.h)
  g.strokeStyle = '#20262b'; g.lineWidth = 8; g.strokeRect(U.x + 4, U.y + 4, U.w - 8, U.h - 8)
  for (const k of [1, 2]) {
    relief(g, () => g.fillRect(U.x + (U.w * k) / 3 - 3, U.y + 8, 6, U.h - 16), '#434d55', '#66727c', '#1a1f23', 1.5)
    relief(g, () => g.fillRect(U.x + 8, U.y + (U.h * k) / 3 - 3, U.w - 16, 6), '#434d55', '#66727c', '#1a1f23', 1.5)
  }
  const damp = g.createLinearGradient(0, U.y + U.h, 0, U.y + U.h - 50)
  damp.addColorStop(0, 'rgba(52, 40, 26, 0.45)'); damp.addColorStop(1, 'rgba(52, 40, 26, 0)')
  g.fillStyle = damp; g.fillRect(U.x, U.y + U.h - 50, U.w, 50)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(70, 54, 36, ${0.3 + rnd() * 0.3})`
    g.beginPath(); g.arc(U.x + rnd() * U.w, U.y + U.h - (rnd() ** 1.5) * 60, 0.8 + rnd() * 1.6, 0, Math.PI * 2); g.fill()
  }
  // (its edges: bare iron)
  g.fillStyle = '#39424a'; g.fillRect(300, 410, 180, 40)
  WATER_LID.tex.needsUpdate = true
}
function drawWaterDial(whole: string, litres: string) {
  const { g } = WATER_PIC, c = PIC / 2
  // (the register's dark inside round it; then the dial, a little smaller than its picture: white, its rim's shadow, its ten marks round
  // for the pointer (a turn ten litres), the wheels' window: black for the m³, red for the litres)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#2a2c2e'; g.fillRect(0, 0, PIC, PIC)
  g.setTransform(DIAL_K, 0, 0, DIAL_K, c * (1 - DIAL_K), c * (1 - DIAL_K))
  g.fillStyle = '#f2f1ec'; g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#2a2c2e'; g.lineWidth = 3
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    g.beginPath(); g.moveTo(c + Math.sin(a) * 100, c - Math.cos(a) * 100); g.lineTo(c + Math.sin(a) * 116, c - Math.cos(a) * 116); g.stroke()
  }
  g.fillStyle = '#2a2c2e'; g.font = `bold 15px "Arial", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let i = 0; i < 10; i += 2) { const a = (i / 10) * Math.PI * 2; g.fillText(String(i), c + Math.sin(a) * 88, c - Math.cos(a) * 88) }
  g.fillStyle = '#ffffff'; g.fillRect(34, 150, 188, 40)
  g.strokeStyle = '#2a2c2e'; g.lineWidth = 2; g.strokeRect(34, 150, 188, 40)
  digits(g, whole, 36, 152, 23, 36, '#ffffff', '#1d1f21', `bold 28px "Consolas", "Courier New", monospace`)
  digits(g, litres, 36 + 5 * 23 + 2, 152, 23, 36, '#ffffff', '#b21c16', `bold 28px "Consolas", "Courier New", monospace`)
  g.fillStyle = '#2a2c2e'; g.font = `bold 16px "Arial", sans-serif`
  g.fillText('m³', c, 208)
  g.setTransform(1, 0, 0, 1, 0, 0)
  WATER_PIC.tex.needsUpdate = true
}
const WATER_PIC_MAT = new THREE.MeshToonMaterial({ map: WATER_PIC.tex })
WATER_PIC_MAT.name = 'WaterMeterPic'
const WATER_LID_MAT = new THREE.MeshToonMaterial({ map: WATER_LID.tex })
WATER_LID_MAT.name = 'WaterLidPic'
/**
 * (item 1779) the earth's hole over the pit (WaterHole): depth only, no colour, drawn after everything solid (renderOrder 1, after what's in
 * the pit, which it doesn't hide: it's drawn over them, nearer, writing only how near it is). The earth (guestbar/ground's ShopGround) is
 * drawn see-through and after the solid (transparent, no depth of its own), the ground's shadow too: both lie a few millimetres under it,
 * and in the hole they're kept off what's in the pit. Were the earth made solid, the pit would be covered over
 */
const HOLE_MAT = new THREE.MeshBasicMaterial({ colorWrite: false })
HOLE_MAT.name = 'WaterHoleMask'
if (typeof document !== 'undefined') {
  drawElecBack()
  drawElec(kwhText(dialOf(METER_LIVE.meter).kwh))
  drawWaterLid()
  const r = m3Text(dialOf(METER_LIVE.meter).m3)
  drawWaterDial(r.whole, r.litres)
  // (the lid's and the switch's words in the page's language as it's switched; taken off again by the next copy of this module, a hot update's)
  const relang = () => { drawWaterLid(); drawElecBack(); drawElec(kwhText(dialOf(METER_LIVE.meter).kwh)) }
  ON_LANG.add(relang)
  replaces(import.meta.hot, () => { ON_LANG.delete(relang) })
}

type Over = Parameters<typeof handOver.onPointerOver>[0]
/** a meter as it's pointed at: lit, the hand over it, and its label worked out then, from what it's counted today (no tag drawn in edit
 * mode; `at`: what the tag's put over, the meter itself if not said); clicked, its panel (item 1874, the owner's 「水錶與電錶都可以按，並觸發
 * 介面，可看細節。」: decor/MeterPanel) */
export const liveOver = (kind: 'power' | 'water' | 'gas', say: () => { title: string; hint: string }) => ({
  onPointerOver: (e: Over, at?: THREE.Object3D) => {
    handOver.onPointerOver(e)
    if (HOVER.paused) return
    if (at) aimTip({ eventObject: at, camera: e.camera, nativeEvent: e.nativeEvent })
    setTip(say())
  },
  onPointerOut: (e: Parameters<typeof handOver.onPointerOut>[0]) => { handOver.onPointerOut(e); if (!HOVER.paused) setTip(null) },
  onClick: (e: { stopPropagation: () => void }) => { e.stopPropagation(); if (!getEdit().on) openMeter(kind) },
})
const ELEC_SAYS = liveOver('power', () => {
  const m = METER_LIVE.meter, t = todayOf(m)
  return { title: '電表', hint: `今天用電 ${t.kwh.toFixed(2)} 度・電費 ${moneyFine(t.power)}｜表上 ${kwhText(dialOf(m).kwh)} 度・現在 ${Math.round(METER_LIVE.watts)} 瓦｜點一下看用電明細` }
})
const WATER_SAYS = liveOver('water', () => {
  const m = METER_LIVE.meter, t = todayOf(m), r = m3Text(dialOf(m).m3)
  return { title: '水表', hint: `今天用水 ${Math.round(t.m3 * 1000)} 公升・水費 ${moneyFine(t.water)}｜表上 ${r.whole}.${r.litres} 立方公尺｜點一下看用水明細` }
})

/** lit a little under the pointer, the dial still to be read (hoverGlow's glowK) */
export const SOFT = { glowK: 0.1 }
/** (for the element: only the event handed on, not three's own second word) */
const ELEC_HANDS = { onPointerOver: (e: Over) => ELEC_SAYS.onPointerOver(e), onPointerOut: ELEC_SAYS.onPointerOut, onClick: ELEC_SAYS.onClick }

/** a loaded model made the room's: its colours toon ones, the pictures and the glass their own; ink round its solids */
export function useModel(url: string, root: string, own: Record<string, THREE.Material>, skipInk: RegExp, keepOut: string[]) {
  const gltf = useGLTF(url) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const r = gltf.scene.getObjectByName(root)!.clone(true)
    r.position.set(0, 0, 0)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      m.material = own[src.name] ?? toonOf(src)
      m.castShadow = false
      m.receiveShadow = !own[src.name]
    })
    inkModel(r, (m) => skipInk.test(m.name) || !!own[(m.material as THREE.Material).name], { width: 0.0015, weld: true })
    // (what moves (the pointer, the disc) kept out of the batch: drawn by itself; a part the model doesn't
    // have, an empty stand-in in its place, said in the console: the page still held the old waterDispenser.glb, without the taps and the
    // cup, the moment the code that wants them came in, and the whole page fell over on it (item 1722))
    const apart = keepOut.map((n) => {
      const o = r.getObjectByName(n)
      if (o) { o.removeFromParent(); return o }
      console.warn(`useModel: ${url} has no "${n}"; an empty stand-in in its place`)
      const stand = new THREE.Object3D()
      stand.name = n
      return stand
    })
    return { model: r, apart }
  // (made once for the model: what's passed in is the module's own, the same each time)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf])
  useEffect(() => () => letGoMade(gltf.scene, made.model), [gltf, made])
  return made
}

/** the electricity meter on the front wall (its back on the wall at z 0, its box's middle at the origin) */
export function ElecMeter() {
  const { model, apart } = useModel(ELEC_URL, 'ElecMeter', { ElecFacePic: ELEC_FACE_MAT, MeterGlass: GLASS_MAT }, /^Elec(Seal|Screw|Link|LeverSlot|DiscMark)/, ['ElecDisc'])
  const [disc] = apart
  const shown = useRef({ kwh: -1, text: '' })
  useFrame((_, dt) => {
    const s = shown.current, want = dialOf(METER_LIVE.meter).kwh
    // (its count run up to what's been metered over the second, not jumped there; a long way off (a game loaded, a new one), at once)
    s.kwh = s.kwh < 0 || Math.abs(want - s.kwh) > 1 ? want : s.kwh + (want - s.kwh) * Math.min(1, dt * 1.5)
    const text = kwhText(s.kwh)
    if (text !== s.text) { s.text = text; drawElec(text) }
    METER_LIVE.shown.kwh = s.kwh
    // (its disc round with the load, left to right as it's seen: a watt-hour meter's way)
    disc.rotation.y = (disc.rotation.y + dt * discRate(METER_LIVE.watts) * Math.PI * 2) % (Math.PI * 2)
    METER_LIVE.shown.turn = disc.rotation.y
  })
  return (
    // (the pointer's on the group round the batch, not in it: what's in it is hidden, the batch drawn in its place, and lit)
    <group name="look-elecmeter" userData={SOFT} {...ELEC_HANDS}>
      <StaticBatch plain><primitive object={model} /></StaticBatch>
      {apart.map((o) => <primitive key={o.uuid} object={o} />)}
    </group>
  )
}

/** (item 1779) the lid's swing (radians, its front up about its hinge) open: a little past standing, leaning back on its hinge */
const LID_OPEN = 1.75
/** how long it stays open after the pointer's left it (s) */
const LID_HOLD = 1
/** its spring open: quick (some 0.28 s to the top of its swing), a little over and back (some 5%), still in 0.4 s */
const LID_W = 15.7, LID_Z = 0.7
/** shutting, let fall (rad/s², lying flat: its weight's lever is longest there, cos of its angle; standing, a push at least) */
const LID_FALL = 60
/** how much of its speed it keeps coming back up off the rim; slower than LID_STOP (rad/s) it lies still */
const LID_BOUNCE = 0.28, LID_STOP = 0.9
const LID_AT = new THREE.Vector3()
/** the lid coming down on its rim, heard where it is (as loud as it's near and hard: a knock and the click of its edge), not out of view */
function lidKnock(lid: THREE.Object3D, speed: number) {
  lid.getWorldPosition(LID_AT)
  if (!inView(LID_AT)) return
  coolerDoorSound(false, heard(LID_AT).near * Math.min(1, speed / 10), true)
}
/** (item 1779) what the tag's measured over: where the lid stands open (its tag over that, not over the pit it opens), none of it drawn */
const TIP_REACH = new THREE.BoxGeometry(0.42, 0.3, 0.065).translate(0, 0.15, -0.1425)

/**
 * The water meter in the yard behind (the earth's level at the origin, its front toward +z): its box sunk in the earth, its lid shut on its
 * rim; pointed at, its lid swings open about its hinge (sprung, a little over and back), the meter down in the pit seen, its pointer
 * turning and its wheels counting; a second after the pointer's gone, it's let fall shut, a knock and a little bounce
 */
export function WaterMeter() {
  const { model, apart } = useModel(WATER_URL, 'WaterMeter', { WaterMeterPic: WATER_PIC_MAT, WaterLidPic: WATER_LID_MAT, WaterHoleMask: HOLE_MAT },
    /^Water(Pipe|BodyPipe|PitFloor|DrainHole|Nut\d|LidRing\d)$/, ['WaterPointer', 'WaterLid'])
  const [pointer, lid] = apart
  // (made with the model, before it's batched: the hole drawn after what's in the pit, no ray on it (the pointer's on what's under it); the
  // lid's line its own, as it swings out of the batch's; and what the tag's measured over)
  const reach = useMemo(() => {
    const hole = model.getObjectByName('WaterHole')
    if (hole) { hole.renderOrder = 1; hole.raycast = NO_RAY }
    if ((lid as THREE.Mesh).isMesh) {
      lid.receiveShadow = true
      inkModel(lid, () => false, { width: 0.0015, weld: true })
      // (the lid and its line drawn by themselves, never by the room's merge (scene/render/WorldBatch): the lid, a look of its own with
      // nothing to merge it with, was drawn by itself, but its line, one of the room's ink, was merged, and as the lid swung open its line
      // was left lying shut for the lid's first frame (till the merge's watch saw it had moved): a dark slab over the pit at every opening)
      lid.traverse((o) => { o.userData.noWorld = true })
    }
    const m = new THREE.Mesh(TIP_REACH, HOLE_MAT)
    m.name = 'WaterTipReach'
    m.visible = false
    m.raycast = NO_RAY
    return m
  }, [model, lid])
  const shown = useRef({ m3: -1, text: '' })
  const swing = useRef({ over: false, away: LID_HOLD, a: 0, v: 0 })
  const says = useMemo(() => ({
    onPointerOver: (e: Over) => {
      swing.current.over = true
      WATER_SAYS.onPointerOver(e, reach)
    },
    onPointerOut: (e: Parameters<typeof handOver.onPointerOut>[0]) => { swing.current.over = false; WATER_SAYS.onPointerOut(e) },
    onClick: WATER_SAYS.onClick,
  }), [reach])
  useFrame((_, dt) => {
    const s = shown.current, want = dialOf(METER_LIVE.meter).m3
    s.m3 = s.m3 < 0 || Math.abs(want - s.m3) > 0.05 ? want : s.m3 + (want - s.m3) * Math.min(1, dt * 1.2)
    METER_LIVE.shown.m3 = s.m3
    // (a turn of the pointer ten litres, clockwise seen from above)
    pointer.rotation.y = -((s.m3 * 1000) % 10) / 10 * Math.PI * 2
    const r = m3Text(s.m3), text = r.whole + r.litres
    if (text !== s.text) { s.text = text; drawWaterDial(r.whole, r.litres) }
    // (the lid: open while it's pointed at (not in edit mode, nor with the owner carried) and a second after, then let fall)
    const L = swing.current
    L.away = L.over && !HOVER.paused && !HOVER.carry ? 0 : L.away + dt
    const open = L.away < LID_HOLD
    if (open ? Math.abs(L.a - LID_OPEN) < 1e-4 && Math.abs(L.v) < 1e-3 : L.a === 0 && L.v === 0) return
    // (in steps of no more than a 240th of a second: the spring's stiff; a long frame (the tab away) taken as a twentieth)
    for (let left = Math.min(dt, 0.05); left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240)
      if (open) {
        L.v += (LID_W * LID_W * (LID_OPEN - L.a) - 2 * LID_Z * LID_W * L.v) * h
        L.a += L.v * h
        continue
      }
      L.v -= LID_FALL * Math.max(Math.cos(L.a), 0.3) * h
      L.a += L.v * h
      if (L.a > 0) continue
      const hit = -L.v
      L.a = 0
      L.v = hit > LID_STOP ? hit * LID_BOUNCE : 0
      if (hit > 0.5) lidKnock(lid, hit)
    }
    lid.rotation.x = -L.a
  })
  return (
    <group name="look-watermeter" userData={SOFT} {...says}>
      <StaticBatch plain><primitive object={model} /></StaticBatch>
      <primitive object={lid} />
      <primitive object={pointer} />
      <primitive object={reach} />
    </group>
  )
}
