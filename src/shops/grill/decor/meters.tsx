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
import { METER_LIVE } from '@/shops/grill/bar'
import { ON_LANG } from '@/shops/grill/dining/ambient'
import { coolerDoorSound } from '@/shops/grill/sounds/restroomSound'
import { moneyFine } from '@/data/currency'
import { lookOff, lookOn } from '@/scene/interact/cursors'

/**
 * The shop's two meters (items 1715 and 1716), both reading what the game meters (game/money/utilities, written every second into
 * METER_LIVE by app/domains/shopSim):
 * - ElecMeter: the electricity meter on the front wall (the owner's: 「增加一個水表」「電表才對」), a smart meter in a grey steel cabinet
 *   with a window, a seal at its latch, its cable down a conduit from above: its readout counting up the kWh, its pulse light blinking
 *   with the power drawn (fast while the shop's open, slow with only the fridges going after it shuts)
 * - WaterMeter: the water meter in the yard behind (「水表放後院」), a brass one on the main down in a concrete box sunk in the earth
 *   (item 1779, the owner's 「水表這樣很怪」 of the box standing on it, its lid propped open), its blue lid shut on its rim and swung open
 *   as it's pointed at: its wheels counting the m³ and litres, its red pointer turning with the water run (the washing up, the rice, a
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
function livePicture(w: number, h: number) {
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
const pageLang = () => (typeof document === 'undefined' ? 'zh' : (document.documentElement.lang || 'zh').slice(0, 2))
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

// ---- the electricity meter: its face (the smart meter seen through the cabinet's window: blender/meters.py's ElecFace, 0.2 x 0.17)
const FACE_W = 256, FACE_H = 218
const ELEC_FACE = livePicture(FACE_W, FACE_H)
function drawElec(reading: string) {
  const { g } = ELEC_FACE
  // (the meter's own pale grey case, its LCD window, the words printed on it; nothing of any maker's)
  g.fillStyle = '#d9dcd8'; g.fillRect(0, 0, FACE_W, FACE_H)
  g.fillStyle = '#c4c8c4'; g.fillRect(0, 0, FACE_W, 30)
  g.fillStyle = '#3c4246'
  g.font = `bold 17px "Arial", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'
  g.fillText('kWh  SMART METER', 14, 16)
  // (the LCD: grey-green glass in a dark frame, its digits black, kWh after them)
  g.fillStyle = '#2b3033'; g.fillRect(14, 44, FACE_W - 28, 66)
  g.fillStyle = '#a9b8a2'; g.fillRect(19, 49, FACE_W - 38, 56)
  digits(g, reading, 24, 54, 25, 44, '#16201a', null, `bold 40px "Consolas", "Courier New", monospace`)
  g.fillStyle = '#16201a'; g.font = `bold 14px "Arial", sans-serif`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'
  g.fillText('kWh', FACE_W - 24, 101)
  // (its ratings, small, and the pulse light's mark at the lower right (ElecLed sits over it))
  g.fillStyle = '#3c4246'; g.font = `13px "Arial", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'
  g.fillText('1φ3W  110/220V  60Hz', 16, 134)
  g.fillText('10(60)A   1000 imp/kWh', 16, 154)
  g.fillText('CLASS 1.0', 16, 174)
  g.fillStyle = '#9aa09c'; g.fillRect(200, 166, 34, 34)
  g.fillStyle = '#3c4246'; g.font = `11px "Arial", sans-serif`; g.textAlign = 'center'
  g.fillText('imp', 217, 208)
  ELEC_FACE.tex.needsUpdate = true
}
const ELEC_FACE_MAT = new THREE.MeshToonMaterial({ map: ELEC_FACE.tex })
ELEC_FACE_MAT.name = 'ElecFacePic'
/** the window's glass: a pale sheen over the face */
const GLASS_MAT = new THREE.MeshBasicMaterial({ color: '#e4f0f4', transparent: true, opacity: 0.16, depthWrite: false })
GLASS_MAT.name = 'MeterGlass'
/** the pulse light: dark red, lit bright as it blinks (its colour changed, nothing else: no new program) */
const LED_OFF = new THREE.Color('#4a0f0c'), LED_ON = new THREE.Color(2.4, 0.35, 0.25)
const LED_MAT = new THREE.MeshBasicMaterial({ color: LED_OFF.clone(), toneMapped: false })
LED_MAT.name = 'ElecLedRed'
/** how often it blinks a second (its pulses a kWh, as the game's clock runs a minute a second, drawn slower to be seen): 1.2 at a kW,
 * no more than 4 */
const blinkRate = (watts: number) => Math.min(4, (watts / 1000) * 1.2)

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
/** numbers from a seed, the same each time (the lid's wear the same at every load) */
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
/** a shape moulded in relief: drawn as its shadow (down and to the right), its lit edge (up and to the left), then its face over them */
function relief(g: CanvasRenderingContext2D, shape: () => void, face: string, lit: string, shade: string, d = 2) {
  g.save(); g.translate(d, d); g.fillStyle = shade; shape(); g.restore()
  g.save(); g.translate(-d * 0.6, -d * 0.6); g.fillStyle = lit; shape(); g.restore()
  g.fillStyle = face; shape()
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill()
}
/** (item 1779) the lid: blue moulded plastic, as a yard's meter box in Taiwan has (Japan's 量水器 lids too): its rim, its studs against
 * slipping, its raised panel with the words and the water's way, the notch it's lifted by at its front, its hinge's knuckles at the back,
 * earth and scuffs on it; under it, its ribs */
function drawWaterLid() {
  const { g } = WATER_LID, W = LID_PIC, H = LID_TOP
  const rnd = seeded(1779)
  const BASE = '#2f6aab', FACE = '#3574b8', LIT = '#5d95d0', SHADE = '#1d4a7e'
  g.fillStyle = BASE; g.fillRect(0, 0, LID_PIC, LID_PIC)
  // (its rim: lit along the back and the left, shaded along the front and the right, a groove inside it)
  g.fillStyle = '#4682c3'; g.fillRect(0, 0, W, 12); g.fillRect(0, 0, 12, H)
  g.fillStyle = '#24578f'; g.fillRect(0, H - 12, W, 12); g.fillRect(W - 12, 0, 12, H)
  g.strokeStyle = SHADE; g.lineWidth = 2; g.strokeRect(15, 15, W - 30, H - 30)
  g.strokeStyle = LIT; g.lineWidth = 1; g.strokeRect(17.5, 17.5, W - 35, H - 35)
  // (the studs over it all but the panel)
  const panel = { x: 96, y: 70, w: W - 192, h: 196 }
  for (let row = 0, y = 30; y < H - 34; row++, y += 19) {
    for (let x = 30 + (row % 2) * 9.5; x < W - 34; x += 19) {
      if (x > panel.x - 16 && x < panel.x + panel.w + 6 && y > panel.y - 16 && y < panel.y + panel.h + 6) continue
      relief(g, () => g.fillRect(x, y, 9, 9), FACE, LIT, SHADE, 1.5)
    }
  }
  // (the panel, raised, the words cast in it raised again, the water's way under them)
  relief(g, () => roundRect(g, panel.x, panel.y, panel.w, panel.h, 18), FACE, LIT, SHADE, 2.5)
  const lang = pageLang(), word = LID_WORDS[lang] ?? LID_WORDS.zh
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = lang === 'en' ? `900 82px ${LID_FONT.en}` : `900 ${lang === 'ja' ? 92 : 112}px ${LID_FONT[lang] ?? LID_FONT.zh}`
  relief(g, () => g.fillText(word, W / 2, panel.y + 82, panel.w - 36), '#3d7fc4', '#6ea3da', '#173f6e', 2.5)
  relief(g, () => {
    const y = panel.y + 160
    g.fillRect(W / 2 - 62, y - 5, 96, 10)
    g.beginPath(); g.moveTo(W / 2 + 30, y - 15); g.lineTo(W / 2 + 62, y); g.lineTo(W / 2 + 30, y + 15); g.closePath(); g.fill()
  }, '#3d7fc4', '#6ea3da', '#173f6e', 2)
  // (the notch at its front it's lifted by: sunk, its shadow inside its top edge)
  g.fillStyle = '#163a64'; roundRect(g, W / 2 - 32, H - 34, 64, 18, 8)
  g.fillStyle = '#0f2b4c'; roundRect(g, W / 2 - 32, H - 34, 64, 7, 4)
  g.fillStyle = '#4d86c2'; g.fillRect(W / 2 - 26, H - 17, 52, 2)
  // (its hinge's two knuckles at the back)
  for (const x of [92, W - 152]) {
    g.fillStyle = '#23517f'; g.fillRect(x, 0, 60, 13)
    g.fillStyle = '#5b8fc4'; g.fillRect(x, 2, 60, 2)
    g.fillStyle = '#163a60'; g.fillRect(x, 11, 60, 2)
  }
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
    g.strokeStyle = `rgba(205, 225, 245, ${0.12 + rnd() * 0.12})`
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
  // (its underside: darker, its skirt round it, its ribs in thirds each way, damp earth at its hinge's end)
  const U = { x: 0, y: 350, w: 236, h: 160 }
  g.fillStyle = '#28588d'; g.fillRect(U.x, U.y, U.w, U.h)
  g.strokeStyle = '#1b406a'; g.lineWidth = 8; g.strokeRect(U.x + 4, U.y + 4, U.w - 8, U.h - 8)
  for (const k of [1, 2]) {
    relief(g, () => g.fillRect(U.x + (U.w * k) / 3 - 3, U.y + 8, 6, U.h - 16), '#2e64a0', '#4a80bd', '#163a62', 1.5)
    relief(g, () => g.fillRect(U.x + 8, U.y + (U.h * k) / 3 - 3, U.w - 16, 6), '#2e64a0', '#4a80bd', '#163a62', 1.5)
  }
  const damp = g.createLinearGradient(0, U.y + U.h, 0, U.y + U.h - 50)
  damp.addColorStop(0, 'rgba(52, 40, 26, 0.45)'); damp.addColorStop(1, 'rgba(52, 40, 26, 0)')
  g.fillStyle = damp; g.fillRect(U.x, U.y + U.h - 50, U.w, 50)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(70, 54, 36, ${0.3 + rnd() * 0.3})`
    g.beginPath(); g.arc(U.x + rnd() * U.w, U.y + U.h - (rnd() ** 1.5) * 60, 0.8 + rnd() * 1.6, 0, Math.PI * 2); g.fill()
  }
  // (its edges: plain blue)
  g.fillStyle = '#2c64a2'; g.fillRect(300, 410, 180, 40)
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
  drawElec(kwhText(dialOf(METER_LIVE.meter).kwh))
  drawWaterLid()
  const r = m3Text(dialOf(METER_LIVE.meter).m3)
  drawWaterDial(r.whole, r.litres)
  // (the lid's words in the page's language as it's switched; taken off again by the next copy of this module, a hot update's)
  const relang = () => drawWaterLid()
  ON_LANG.add(relang)
  replaces(import.meta.hot, () => { ON_LANG.delete(relang) })
}

/** a meter's label as it's pointed at: worked out then, from what it's counted today (no tag drawn in edit mode); (item 1763) only to be read
 * about, the magnifier (cursors' look), as the rest that are: it had kept the plain arrow */
const liveOver = (say: () => { title: string; hint: string }) => ({
  onPointerOver: (e: { stopPropagation: () => void; eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }) => {
    e.stopPropagation(); if (HOVER.paused) return; aimTip(e); setTip(say()); lookOn()
  },
  onPointerOut: () => { if (HOVER.paused) return; setTip(null); lookOff() },
})
const ELEC_SAYS = liveOver(() => {
  const m = METER_LIVE.meter, t = todayOf(m)
  return { title: '電表', hint: `今天用電 ${t.kwh.toFixed(2)} 度・電費 ${moneyFine(t.power)}｜表上 ${kwhText(dialOf(m).kwh)} 度・現在 ${Math.round(METER_LIVE.watts)} 瓦｜開店時燈、冷氣、排煙機都在跑；打烊後只剩冰箱、冷凍櫃慢慢走` }
})
const WATER_SAYS = liveOver(() => {
  const m = METER_LIVE.meter, t = todayOf(m), r = m3Text(dialOf(m).m3)
  return { title: '水表', hint: `今天用水 ${Math.round(t.m3 * 1000)} 公升・水費 ${moneyFine(t.water)}｜表上 ${r.whole}.${r.litres} 立方公尺｜洗碗、煮飯、沖馬桶、洗手的水都從這裡過` }
})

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
    // (what moves (the pointer) or changes colour on its own (the light) kept out of the batch: drawn by itself; a part the model doesn't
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
  const { model, apart } = useModel(ELEC_URL, 'ElecMeter', { ElecFacePic: ELEC_FACE_MAT, MeterGlass: GLASS_MAT, ElecLedRed: LED_MAT }, /^ElecSeal/, ['ElecLed'])
  const shown = useRef({ kwh: -1, text: '', blink: 0, lit: false })
  useFrame((_, dt) => {
    const s = shown.current, want = dialOf(METER_LIVE.meter).kwh
    // (its count run up to what's been metered over the second, not jumped there; a long way off (a game loaded, a new one), at once)
    s.kwh = s.kwh < 0 || Math.abs(want - s.kwh) > 1 ? want : s.kwh + (want - s.kwh) * Math.min(1, dt * 1.5)
    const text = kwhText(s.kwh)
    if (text !== s.text) { s.text = text; drawElec(text) }
    const rate = blinkRate(METER_LIVE.watts)
    s.blink = (s.blink + dt * rate) % 1
    const lit = rate > 0 && s.blink < 0.14
    if (lit !== s.lit) { s.lit = lit; LED_MAT.color.copy(lit ? LED_ON : LED_OFF) }
  })
  return (
    <group name="look-elecmeter">
      <StaticBatch plain><group {...ELEC_SAYS}><primitive object={model} /></group></StaticBatch>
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
    /^Water(Pipe|BodyPipe|PitFloor)$/, ['WaterPointer', 'WaterLid'])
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
    onPointerOver: (e: { stopPropagation: () => void; camera: THREE.Camera; nativeEvent: Event }) => {
      swing.current.over = true
      WATER_SAYS.onPointerOver({ stopPropagation: () => e.stopPropagation(), eventObject: reach, camera: e.camera, nativeEvent: e.nativeEvent })
    },
    onPointerOut: () => { swing.current.over = false; WATER_SAYS.onPointerOut() },
  }), [reach])
  useFrame((_, dt) => {
    const s = shown.current, want = dialOf(METER_LIVE.meter).m3
    s.m3 = s.m3 < 0 || Math.abs(want - s.m3) > 0.05 ? want : s.m3 + (want - s.m3) * Math.min(1, dt * 1.2)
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
    <group name="look-watermeter" {...says}>
      <StaticBatch plain><primitive object={model} /></StaticBatch>
      <primitive object={lid} />
      <primitive object={pointer} />
      <primitive object={reach} />
    </group>
  )
}
