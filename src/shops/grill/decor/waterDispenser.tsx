import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { Steam } from '@/scene/effects/Steam'
import { HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { lookOff, lookOn, setCursor } from '@/scene/interact/cursors'
import { tick } from '@/scene/kit/speed'
import { SUPPLIES, WATER_DISP } from '@/shops/grill/bar'
import { ON_LANG } from '@/shops/grill/dining/ambient'
import { CUPS_TOTAL } from '@/game/service/waterCups'
import { bottleEmpty, cupsLeft, jugLevel, litresShown, radiusAt, seatBottle, CUP_LITRES, JUG_LITRES } from '@/game/service/waterJug'
import { JUG } from '@/game/stock/jugStock'
import { jugGlugSound, jugSetSound } from '@/shops/grill/sounds/waterJugSound'
import { getEdit } from '@/shops/grill/edit'
import { toonOf, useModel } from './meters'
import { WATER_JUG, setJug } from './waterJugState'
import { BUBBLE_GEO, BUBBLE_MAT, JUG_BACK, JUG_FRONT, JUG_ORDER, JUG_WET, jugShapes, levelWater, type JugShapes } from './waterJugLook'

/**
 * The water dispenser (飲水機, item 1717, the owner's 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot, warm and cold one
 * by the dining room's wall, and beside it a little wooden stand for the cups:
 * the shop's stainless tumblers (game/service/waterCups), the clean ones upside down in two stacks on its tray, the used ones nested in its
 * tub, as many of each as there are (WATER_DISP.cups). Now and then a customer gets up for a cup of water (GuestBar3D's 'water' errand):
 * takes a cup, holds it under the cold or the warm tap (pushed in, the water running, WATER_DISP.pourUntil), and drinks it there and puts
 * it in the tub, or takes it back to their seat. A wisp of steam off the hot side. blender/waterdispenser.py makes it (waterDispenser.glb,
 * metres; drawn at DISP_SCALE).
 * (Item 1777, the owner's 「放入飲水機上面做結合，記得他有容升數，是會用完」) Its water out of a 20 litre bottle stood upside down on its
 * top (blender/waterbottle.py; game/service/waterJug), no longer the shop's mains: each cup drawn out of the tank under its taps, the tank
 * filled again from the bottle at once, a few big bubbles glugging up through it and its water going down a step with each; the bottle run
 * dry, the tank's last cups, then nothing from the taps (the customer goes back to their seat). The stock keeper brings a new one up from
 * the stock room and changes it (guestbar/stocker), the empty one taken away; none in stock, he says so (it's bought in the stock's
 * supplies: game/stock/jugStock). Pointed at, it says how much is left.
 */
const DISP_URL = import.meta.env.BASE_URL + 'models/waterDispenser.glb'
useGLTF.preload(DISP_URL)
/** (blender/waterdispenser.py) its body: deep; the recess's taps (hot, warm, cold: x), their nozzles' foot, how far out; the drip tray's top */
const D = 0.33, FRONT = D / 2, TAP_X = 0.07, NOZZLE_Y = 0.545, NOZZLE_Z = FRONT + 0.07 - 0.032, TRAY_Y = 0.42
const TAPS = { hot: -TAP_X, warm: 0, cold: TAP_X }
/** (the same) the cups' stand: its top; the clean cups' two stacks (x) and their tray's top; the used cups' tub (x) and its floor; a cup's
 * height and how much higher each nested one stands on the one under it */
const STAND_TOP = 0.62, CLEAN_X = [0.245, 0.325], CLEAN_Z = 0.01, TRAY_TOP = STAND_TOP + 0.012, TUB_X = 0.45, TUB_Z = 0.01, TUB_FLOOR = STAND_TOP + 0.008
const CUP_H = 0.085, NEST = 0.012
/** the size it's drawn at in the room (its metres to the room's units): the room's doors' and fridges' own (a door 1.39 high for its 2 m,
 * a fridge 1.62 for its 2), it 0.71 high, its top 7 cm over the wainscot's rail and 22 under the picture over it */
export const DISP_SCALE = 0.75
/** (item 1777) how high the bottle on it reaches in the room's units: its foot, upturned on its seat (blender/waterdispenser.py's JUG_FOOT_Y,
 * 1.3417 of the model's metres up); the body's own top above is what was 22 under the picture, which is hung higher for the bottle now
 * (DiningRoom's KOI_Y) */
export const DISP_TOP = 1.3417 * DISP_SCALE
/** its body's back this far out from the wall's face in the room's units (blender/waterdispenser.py's WALL_GAP behind it, its valve on the
 * wall's face): out past the wainscot's rail (4.5 out from the face) and the skirting (2.6), with 6 mm to spare */
export const DISP_BACK = (D / 2 + 0.068) * DISP_SCALE
/** the middle of it and its cups' stand together, along it (the model's metres off its own middle): what's set under the picture's middle */
export const DISP_MID = 0.195
/** where a customer stands to use it (out in front, between its taps and the cups' stand, the model's metres) and the way they come to it
 * from (further out) */
export const DISP_STAND = 0.42, DISP_FROM = 0.85, DISP_STAND_X = 0.1

/** its picture: the panel over the taps (its top three fifths: each tap's word over it, a light over each, a word of care for the hot),
 * then the two words on the cups' stand's front (a fifth each: the clean ones, the used ones) */
const PIC_W = 256, PIC_H = 256
const PIC = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = PIC_W
  c.height = PIC_H
  const tex = new THREE.CanvasTexture(c)
  // (the glTF's UVs run top row first: not flipped on upload)
  tex.flipY = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return { c, tex }
})()
type Words = { hot: string; warm: string; cold: string; care: string; clean: string; used: string }
const WORDS: Record<string, Words> = {
  zh: { hot: '熱水', warm: '溫水', cold: '冷水', care: '小心燙', clean: '乾淨的杯子', used: '用過的杯子' },
  ja: { hot: '熱湯', warm: '温水', cold: '冷水', care: 'やけど注意', clean: 'きれいなコップ', used: '使用済みコップ' },
  en: { hot: 'HOT', warm: 'WARM', cold: 'COLD', care: 'CAREFUL: HOT', clean: 'CLEAN CUPS', used: 'USED CUPS' },
}
const FONT = '"Arial", "Noto Sans TC", "Noto Sans JP", sans-serif'
/** a word drawn squeezed across by `sx` about its middle (each part of the picture is stretched across its face by a different amount:
 * drawn the other way, the words come out their own shape) */
function squeezed(g: CanvasRenderingContext2D, text: string, x: number, y: number, sx: number, room: number) {
  g.save(); g.translate(x, y); g.scale(sx, 1); g.fillText(text, 0, 0, room / sx); g.restore()
}
function drawPic() {
  if (!PIC) return
  const g = PIC.c.getContext('2d')!
  const lang = (document.documentElement.lang || 'zh').slice(0, 2), w = WORDS[lang] ?? WORDS.zh
  // (the panel: 23 x 11 cm over its 256 x 154; the stand's words: 17 x 8 cm over 256 x 51 each)
  const PY = PIC_H * 0.6, panelSx = (0.11 / PY) / (0.23 / PIC_W), signSx = (0.08 / (PIC_H * 0.2)) / (0.17 / PIC_W)
  g.fillStyle = '#eef0f0'; g.fillRect(0, 0, PIC_W, PY)
  g.fillStyle = '#2f3437'; g.fillRect(8, 8, PIC_W - 16, PY - 16)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const at = (x: number) => PIC_W / 2 + (x / 0.23) * PIC_W
  g.font = `bold ${lang === 'en' ? 28 : 34}px ${FONT}`
  for (const [k, colour, light] of [['hot', '#ff5a4a', '#ff3b2e'], ['warm', '#ffb347', '#ff9a1f'], ['cold', '#58a6ff', '#3d8cff']] as const) {
    g.fillStyle = colour; squeezed(g, w[k], at(TAPS[k]), 68, panelSx, 74)
    g.fillStyle = light; g.beginPath(); g.ellipse(at(TAPS[k]), 30, 6 * panelSx, 6, 0, 0, Math.PI * 2); g.fill()
  }
  g.fillStyle = '#c9ced1'; g.font = `bold ${lang === 'zh' ? 20 : 16}px ${FONT}`
  squeezed(g, w.care, PIC_W / 2, 116, panelSx, PIC_W - 40)
  // (the stand's two words: pale plates on the dark wood, the words in its brown)
  for (const [k, y0] of [['clean', PY], ['used', PIC_H * 0.8]] as const) {
    g.fillStyle = '#f1e6cf'; g.fillRect(0, y0, PIC_W, PIC_H * 0.2)
    g.fillStyle = '#5a3a22'; g.font = `bold ${lang === 'en' ? 34 : 38}px ${FONT}`
    squeezed(g, w[k], PIC_W / 2, y0 + PIC_H * 0.1 + 2, signSx, PIC_W - 16)
  }
  PIC.tex.needsUpdate = true
}
drawPic()
if (PIC) ON_LANG.add(drawPic)
const PIC_MAT = new THREE.MeshToonMaterial({ map: PIC?.tex ?? null })
PIC_MAT.name = 'DispPanelPic'
/** the water running from a tap: a thin pale stream, from the nozzle down past the tray's top */
const STREAM_GEO = new THREE.CylinderGeometry(0.004, 0.005, NOZZLE_Y - TRAY_Y + 0.01, 6, 1, true)
STREAM_GEO.translate(0, -(NOZZLE_Y - TRAY_Y + 0.01) / 2, 0)
const STREAM_MAT = new THREE.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.7, depthWrite: false })
STREAM_MAT.name = 'DispStream'
/** how far a tap's paddle is pushed back while it pours */
const PUSH = 0.008
/** the most cups drawn: all of them in the two stacks, the tub's up to its brim */
const CLEAN_MOST = CUPS_TOTAL, USED_MOST = 6

/** (item 1777) its bottle as it is, said under the taps' line: how much is in it and the spares in the stock room; empty, what's left in its
 * tank under the taps and whether a new one's coming or has to be bought; while the stock keeper's changing it, that */
function jugSays() {
  const j = WATER_JUG.jug, spares = SUPPLIES.has(JUG)
  const lines = [`桶裝水 ${litresShown(j)} / ${JUG_LITRES} 公升${spares >= 0 ? `・備用 ${spares} 桶` : ''}`]
  if (WATER_JUG.busy || WATER_JUG.off) lines.push('倉儲正在換桶')
  else if (bottleEmpty(j)) {
    const n = cupsLeft(j)
    lines.push(`${n > 0 ? `機內還剩 ${n} 杯` : '沒水了'}・${spares === 0 ? '沒有備用桶：到庫存補貨' : '點一下換上備用桶'}`)
  }
  return lines.join('｜')
}
/** (item 1777) the bottle run dry, a spare in stock and nobody at it: changed at a click, as a washroom's refills are (the stock keeper comes
 * for it himself when there's one on; with none hired it would stay dry) */
const canChange = () => bottleEmpty(WATER_JUG.jug) && !WATER_JUG.busy && !WATER_JUG.off && SUPPLIES.has(JUG) > 0
const SET_AT = new THREE.Vector3()
function changeNow() {
  if (!canChange() || !SUPPLIES.take(JUG, 1)) return false
  const r = seatBottle(WATER_JUG.jug)
  setJug(r.jug)
  WATER_JUG.swaps++
  if (r.fed > 0) { WATER_JUG.glug = r.fed; WATER_JUG.glugAt = performance.now() }
  if (WATER_JUG.seat) jugSetSound(WATER_JUG.seat.getWorldPosition(SET_AT), true)
  return true
}
const tipNow = () => setTip({ title: '飲水機', hint: `冷、溫、熱水，客人自己裝水喝｜${jugSays()}｜杯子在旁邊的架上，用過的放回收盆，外場收去洗` })
/** its tag, worked out as it's pointed at (the bottle's litres then) */
const SAYS = {
  onPointerOver: (e: { stopPropagation: () => void; eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }) => {
    e.stopPropagation()
    if (HOVER.paused) return
    aimTip(e)
    tipNow()
    if (canChange() && !getEdit().on) setCursor(document.body, 'point')
    else lookOn()
  },
  onPointerOut: () => { if (HOVER.paused) return; setTip(null); lookOff(); setCursor(document.body, '') },
  onClick: (e: { stopPropagation: () => void }) => {
    if (HOVER.paused || getEdit().on) return
    e.stopPropagation()
    if (!changeNow()) return
    tipNow()
    setCursor(document.body, '')
    lookOn()
  },
}

/** (item 1777) a bubble going up through the bottle's water (its own frame: up is its -y, the bottle on its neck): big (a glug, breaking off
 * the neck) or small (trailing it); how long it's been going (under 0: still to come), where it started and is (height), its size and how
 * far round from the view's side of the bottle (radians), its wobble's phase, when it broke the surface (-1: not yet) */
type Bubble = { on: boolean; big: boolean; t: number; y0: number; size: number; off: number; wob: number; pop: number }
/** the bottle on its seat (useModel's DispJug, kept out of the batch): its shell drawn twice (its far wall added), its water its own copy of
 * the shape, drawn as high as what's left; the glug going (its id, the share drawn from and to, time into it, its big bubbles' times, how
 * many born); a clock of its own, when a bubble last broke the surface; the surface drawn (its height and lift), the bubbles */
type Seated = {
  group: THREE.Object3D; shell: THREE.Mesh; back: THREE.Mesh; water: THREE.Mesh; own: THREE.BufferGeometry; geo: THREE.BufferGeometry
  base: Float32Array; bubbles: THREE.InstancedMesh; shapes: JugShapes
  glugAt: number; from: number; to: number; t: number; at: number[]; n: number; born: number; going: boolean
  clock: number; brokeAt: number; drawn: number; lift: number; H: number; pool: Bubble[]; live: number
}
/** the most bubbles going at once; a big one's drawing the water down a step (s), the time between two big ones (s), a bubble breaking (s) */
const BUBBLES_MOST = 14, DROP_S = 0.32, GAP_S = 0.42, POP_S = 0.07
const noHit = () => {}
/** what the bottle on its seat needs of its own, made (nothing of the model's touched: made twice in development, React's strict mode, the
 * second copy thrown away; item 203's noren had the second one handed over, and the one drawn never swung); put on the model by jugOn */
function seatJug(src: THREE.Object3D, shapes: JugShapes | null): Seated | null {
  const shell = src.getObjectByName('JugShell') as THREE.Mesh | undefined, water = src.getObjectByName('JugWater') as THREE.Mesh | undefined
  if (!shapes || !shell?.isMesh || !water?.isMesh) return null
  const back = new THREE.Mesh(shell.geometry, JUG_BACK)
  back.name = 'JugShellInside'
  back.renderOrder = JUG_ORDER.back
  back.raycast = noHit
  const geo = water.geometry.clone()
  const bubbles = new THREE.InstancedMesh(BUBBLE_GEO, BUBBLE_MAT, BUBBLES_MOST)
  bubbles.name = 'JugBubbles'
  bubbles.count = 0
  bubbles.renderOrder = JUG_ORDER.bubbles
  bubbles.raycast = noHit
  // (where they can be: in the bottle; not worked out again from its copies as they go)
  bubbles.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, shapes.h / 2, 0), shapes.h * 0.6)
  return {
    group: src, shell, back, water, own: water.geometry, geo, base: (geo.attributes.position.array as Float32Array).slice(), bubbles, shapes,
    glugAt: WATER_JUG.glugAt, from: 0, to: 0, t: 0, at: [0, 0, 0, 0, 0, 0, 0, 0], n: 0, born: 0, going: false,
    clock: 0, brokeAt: -1e9, drawn: -1, lift: 0, H: 0,
    pool: Array.from({ length: BUBBLES_MOST }, () => ({ on: false, big: false, t: 0, y0: 0, size: 0, off: 0, wob: 0, pop: -1 })), live: 0,
  }
}
/** the bottle's own put on the model as it's drawn (its far wall, its water's copy, its bubbles; its near wall last of the see-through), and
 * taken off as it goes (under strict mode, off and on again: undone and done again, not done twice), what was made let go of */
function jugOn(j: Seated) {
  j.shell.renderOrder = JUG_ORDER.front
  j.group.add(j.back, j.bubbles)
  j.water.geometry = j.geo
  WATER_JUG.seat = j.group
  return () => {
    j.group.remove(j.back, j.bubbles)
    j.water.geometry = j.own
    if (WATER_JUG.seat === j.group) WATER_JUG.seat = null
    j.geo.dispose()
    j.bubbles.dispose()
  }
}
/** a bubble set going (in `delay` s), if there's room for it: from the neck's narrowest, a little round from the view's side */
function bubbleOff(j: Seated, big: boolean, delay: number, near: number) {
  const b = j.pool.find((x) => !x.on)
  if (!b) return near
  b.on = true; b.big = big; b.t = -delay; b.y0 = j.shapes.throat - 0.002; b.pop = -1
  b.size = big ? 0.011 + Math.random() * 0.004 : 0.0028 + Math.random() * 0.0025
  b.off = big ? (Math.random() - 0.5) * 1.6 : near + (Math.random() - 0.5) * 0.35
  b.wob = Math.random() * Math.PI * 2
  return b.off
}
const W = new THREE.Vector3(), CAM = new THREE.Vector3()
/** the bottle as it is this frame: shown or off its seat (in the stock keeper's hands), its glug, its water's height, its bubbles */
function runJug(j: Seated, cam: THREE.Camera, dt: number) {
  const off = WATER_JUG.off
  if (j.group.visible === off) j.group.visible = !off
  if (off) {
    if (j.live) { for (const b of j.pool) b.on = false; j.live = 0; j.bubbles.count = 0 }
    j.going = false
    return
  }
  j.clock += dt
  // (a new glug: a cup drawn out of the tank, or a full one just put on: what's shown goes down to what's left, a step a big bubble)
  if (WATER_JUG.glugAt !== j.glugAt) {
    j.glugAt = WATER_JUG.glugAt
    const fed = Math.max(0, WATER_JUG.glug), to = jugLevel(WATER_JUG.jug)
    j.to = to
    j.from = Math.min(1, to + fed / JUG_LITRES)
    j.n = Math.max(2, Math.min(j.at.length, Math.round((fed / CUP_LITRES) * 4)))
    for (let i = 0; i < j.n; i++) j.at[i] = i * GAP_S + Math.random() * 0.1
    j.t = 0; j.born = 0; j.going = fed > 0
  }
  let share: number
  if (j.going) {
    j.t += dt
    while (j.born < j.n && j.t >= j.at[j.born]) {
      j.born++
      j.group.getWorldPosition(W)
      jugGlugSound(W, true)
      const near = bubbleOff(j, true, 0, 0)
      for (let s = Math.random() < 0.5 ? 1 : 2; s > 0; s--) bubbleOff(j, false, 0.05 * s + Math.random() * 0.04, near)
      j.live = 1
    }
    let p = 0
    for (let i = 0; i < j.n; i++) { const q = Math.min(1, Math.max(0, (j.t - j.at[i]) / DROP_S)); p += q * q * (3 - 2 * q) }
    share = j.from + (j.to - j.from) * (p / j.n)
    if (j.born >= j.n && j.t > j.at[j.n - 1] + DROP_S) j.going = false
  } else share = jugLevel(WATER_JUG.jug)
  // (its surface bobbing a moment as a big bubble breaks it)
  const w = j.clock - j.brokeAt, lift = w < 0.7 ? 0.0016 * Math.exp(-w / 0.18) * Math.sin(w * 34.6) : 0
  if (share !== j.drawn || lift !== j.lift) { j.H = levelWater(j.geo, j.base, j.shapes.rings, share, lift); j.drawn = share; j.lift = lift }
  // (none left: drawn once and then left out, scaled to nothing: scene/render/materialNormalize)
  const empty = share < 0.0015
  if ((j.water.scale.x === 0) !== empty) j.water.scale.setScalar(empty ? 0 : 1)
  if (j.live) bubblesRun(j, cam, dt)
}
/** the bubbles going up through the water, on the side of it toward the view (just out from its surface: in front of it, under the near
 * wall), and breaking at the top; each a little round that side, wandering, the big ones flattened and wobbling */
function bubblesRun(j: Seated, cam: THREE.Camera, dt: number) {
  const { rings } = j.shapes
  CAM.copy(cam.position)
  j.group.worldToLocal(CAM)
  const az = Math.atan2(CAM.x, CAM.z), a = j.bubbles.instanceMatrix.array as Float32Array
  let k = 0, live = 0
  for (const b of j.pool) {
    if (!b.on) continue
    live++
    const was = b.t
    b.t += dt
    if (b.t < 0) continue
    if (was < 0 && !b.big) { j.group.getWorldPosition(W); jugGlugSound(W, false) }
    const v = b.big ? 0.3 : 0.2, tau = 0.09, top = j.H + b.size * 0.45
    let y = b.y0 - v * (b.t - tau * (1 - Math.exp(-b.t / tau))), grow = 1
    if (b.pop < 0 && y <= top) { b.pop = b.t; if (b.big) j.brokeAt = j.clock }
    if (b.pop >= 0) {
      const q = (b.t - b.pop) / POP_S
      if (q >= 1) { b.on = false; live--; continue }
      y = top; grow = 1 + 0.35 * q
    }
    const rw = radiusAt(rings, y), size = Math.min(b.size, rw * 0.45) * grow
    const phi = az + b.off + (b.big ? 0.1 : 0.18) * Math.sin(b.t * 7 + b.wob)
    const sx = Math.sin(phi), sz = Math.cos(phi), R = rw + 0.0012
    const sq = b.big ? 0.1 * Math.sin(b.t * 19 + b.wob) : 0
    const wd = 2 * size * (1 + sq), ht = 2 * size * (b.big ? 0.78 : 1) * (1 - sq), o = k * 16
    // (its face out from the water's side toward the view, its top up (the bottle's -y), as a matrix's columns)
    a[o] = -sz * wd; a[o + 1] = 0; a[o + 2] = sx * wd; a[o + 3] = 0
    a[o + 4] = 0; a[o + 5] = -ht; a[o + 6] = 0; a[o + 7] = 0
    a[o + 8] = sx; a[o + 9] = 0; a[o + 10] = sz; a[o + 11] = 0
    a[o + 12] = sx * R; a[o + 13] = y; a[o + 14] = sz * R; a[o + 15] = 1
    k++
  }
  j.bubbles.count = k
  j.bubbles.instanceMatrix.needsUpdate = true
  j.live = live
}

/** where the \`i\`th clean cup stands (upside down, in turn on the two stacks) or the \`i\`th used one in the tub (upright, nested) */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)
const P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1)
function cupAt(i: number, clean: boolean) {
  if (clean) P.set(CLEAN_X[i % 2], TRAY_TOP + CUP_H + NEST * Math.floor(i / 2), CLEAN_Z)
  else P.set(TUB_X, TUB_FLOOR + NEST * i, TUB_Z)
  return M.compose(P, clean ? FLIP : Q.identity(), ONE)
}

/** the dispenser by the wall (its foot's middle at the origin, its front toward +z, its back WALL_GAP off the wall behind it) and its cups'
 * stand on its right; its marks for the customers' way to it: \`water-front\` (where they stand), \`water-from\` (where they come to it from),
 * \`water-face\` (the taps, which they face), \`water-tub\` (the used cups' tub, where a cup's put) */
export function WaterDispenser() {
  // (item 1777: the bottle's materials given their pictures before the model's made the room's (jugShapes))
  const shapes = useJugShapes()
  const { model, apart } = useModel(DISP_URL, 'WaterDispenser', { DispPanelPic: PIC_MAT, JugShellBlue: JUG_FRONT, JugWaterBlue: JUG_WET },
    /^(DispPanel|DispRecess|CupSign(Clean|Used)|Jug(Shell|Water))$/, ['DispTapWarm', 'DispTapCold', 'Cup', 'DispJug'])
  const [warm, cold, cupSrc, jugSrc] = apart
  // (its bottle on its seat, its water and its bubbles its own: let go of with it; where it is told the stock keeper, for his swap)
  const jug = useMemo(() => seatJug(jugSrc, shapes), [jugSrc, shapes])
  useLayoutEffect(() => (jug ? jugOn(jug) : undefined), [jug])
  const tapZ = useMemo(() => warm.position.z, [warm])
  // (the cups, one mesh for all of them: as many as are clean on the stand and used in the tub; none drawn when the model has no cup (an
  // old one, useModel's stand-in): the shared empty look, see useCup)
  const cups = useMemo(() => {
    const src = cupSrc as THREE.Mesh, has = !!src.isMesh
    const m = new THREE.InstancedMesh(has ? src.geometry : NO_CUP.geo, has ? src.material as THREE.Material : NO_CUP.mat, CLEAN_MOST + USED_MOST)
    m.name = 'water-cups'
    m.castShadow = false
    return m
  }, [cupSrc])
  useEffect(() => () => cups.dispose(), [cups])
  const stream = useRef<THREE.Mesh>(null)
  const shown = useRef({ on: false, tap: '', dry: false, clean: -1, used: -1 })
  useFrame((state, dt) => {
    if (jug) runJug(jug, state.camera, tick(dt))
    const s = shown.current, on = performance.now() < WATER_DISP.pourUntil, tap = WATER_DISP.tap, dry = !!WATER_DISP.dry
    if (on !== s.on || tap !== s.tap || dry !== s.dry) {
      s.on = on; s.tap = tap; s.dry = dry
      warm.position.z = tapZ - (on && tap === 'warm' ? PUSH : 0)
      cold.position.z = tapZ - (on && tap === 'cold' ? PUSH : 0)
      // (item 1777: pushed in with nothing in it, no water runs)
      if (stream.current) { stream.current.visible = on && !dry; stream.current.position.x = TAPS[tap] }
    }
    const clean = Math.min(CLEAN_MOST, WATER_DISP.cups.clean), used = Math.min(USED_MOST, WATER_DISP.cups.used)
    if (clean === s.clean && used === s.used) return
    s.clean = clean; s.used = used
    for (let i = 0; i < clean; i++) cups.setMatrixAt(i, cupAt(i, true))
    for (let i = 0; i < used; i++) cups.setMatrixAt(clean + i, cupAt(i, false))
    cups.count = clean + used
    cups.instanceMatrix.needsUpdate = true
    cups.computeBoundingSphere()
  })
  return (
    <group name="look-dispenser" scale={DISP_SCALE}>
      <StaticBatch plain><group {...SAYS}><primitive object={model} /></group></StaticBatch>
      {jug && <primitive object={jug.group} {...SAYS} />}
      <primitive object={warm} />
      <primitive object={cold} />
      <primitive object={cups} />
      <mesh ref={stream} name="water-stream" geometry={STREAM_GEO} material={STREAM_MAT} position={[TAP_X, NOZZLE_Y, NOZZLE_Z]} visible={false} />
      {/* (a wisp of steam off the hot side, rising past the hood's lip) */}
      <Steam position={[-TAP_X, 0.6, FRONT + 0.09]} width={0.06} height={0.22} opacity={0.16} layers={1} face />
      <group name="water-front" position={[DISP_STAND_X, 0, FRONT + DISP_STAND]} userData={{ marker: true }} />
      <group name="water-from" position={[DISP_STAND_X, 0, FRONT + DISP_FROM]} userData={{ marker: true }} />
      <group name="water-face" position={[TAP_X / 2, 0, FRONT]} userData={{ marker: true }} />
      <group name="water-tub" position={[TUB_X, TUB_FLOOR, TUB_Z]} userData={{ marker: true }} />
      {/* (where the floor's server stands to the cups' stand, its tray (the clean ones' stacks) before them) */}
      <group name="water-stand" position={[0.37, 0, FRONT + DISP_STAND]} userData={{ marker: true }} />
      <group name="water-stand-tray" position={[(CLEAN_X[0] + CLEAN_X[1]) / 2, STAND_TOP, CLEAN_Z]} userData={{ marker: true }} />
    </group>
  )
}

/** the cup itself, its toon look, for a hand or a place (shared: one for the whole page) */
let CUP: { geo: THREE.BufferGeometry; mat: THREE.Material } | null = null
/** no cup to draw (a model without one: the old waterDispenser.glb still in the page's hands, item 1722): nothing drawn, not a crash */
const NO_CUP = { geo: new THREE.BufferGeometry(), mat: new THREE.MeshBasicMaterial({ visible: false }) }
export function useCup() {
  const gltf = useGLTF(DISP_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    if (!CUP) {
      const src = gltf.scene.getObjectByName('Cup') as THREE.Mesh | undefined
      if (!src?.isMesh) return NO_CUP
      CUP = { geo: src.geometry, mat: toonOf(src.material as THREE.MeshStandardMaterial) }
    }
    return CUP
  }, [gltf])
}
/** a cup of water in a customer's hand or at their place (its metres at the dispenser's size), its foot at the origin */
export function HeldCup() {
  const cup = useCup()
  return <group scale={DISP_SCALE}><mesh geometry={cup.geo} material={cup.mat} /></group>
}

/** (item 1777) the dispenser's bottle's shapes, its materials given their pictures (null: an older model without it, nothing drawn) */
export function useJugShapes() {
  const gltf = useGLTF(DISP_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => jugShapes(gltf.scene), [gltf])
}
/** (item 1777) a bottle in the stock keeper's arms or set down by him, full or empty: its foot's middle at the origin, stood up (+y), the
 * model's metres; the dispenser's own shapes and materials (no program of its own) */
export const CarriedJug = memo(function CarriedJug({ full }: { full: boolean }) {
  const shapes = useJugShapes()
  if (!shapes) return null
  return (
    <>
      <mesh geometry={shapes.shell} material={JUG_BACK} renderOrder={JUG_ORDER.back} raycast={noHit} />
      {full && <mesh geometry={shapes.water} material={JUG_WET} raycast={noHit} />}
      <mesh geometry={shapes.shell} material={JUG_FRONT} renderOrder={JUG_ORDER.front} raycast={noHit} />
    </>
  )
})
