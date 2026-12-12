// The stone lantern on the gravel left of the way in's steps (item 1260, the owner's 「我在 public/models 有新增
// japanese_stone_lantern.glb，幫我放置在紅圈這，然後把文字「春日社」拿掉，記得重新拓鋪後改檔名。」): blender/stonelantern.py's, the owner's model
// (Sahir Virmani's "Japanese Stone Lantern", CC BY 4.0) made again low, 558 triangles, its colours baked from it and the writing cut down
// its post painted out. Its window's paper lit from within, as the door's lanterns' is: its own picture its glow, so the lattice over it
// stays dark; no light of its own. (Item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」, a shot of it lit at night: it came on by itself
// with the door's lanterns (the `door` circuit), or after dark whatever that switch (item 1318)) what lights it now is a candle in its fire
// box, lit by hand: each evening the owner walks out to it (lanternRound.tsx), swings open the little door its street window is, strikes a
// long match and lights the candle, and shuts the door again; it burns through the night and is out by daybreak (game/world/stoneCandle).
// Its window's door hung on its side away from the steps (he stands off its other corner, on the gravel before the lower step); inside,
// seen only with it open, the fire box's walls (lit by the flame), the candle and its flame. (Item 1383, the owner's 「白天會自己熄滅，然後
// 燈籠顏色要有變化」, a shot of it by day, its paper yellow as if lit) out, its paper's the white-grey of washi by day, a dim grey by night
// (its paper's own picture was the yellow of a lit paper); lit (from dusk now), its glow's a pale gold, deepening to an amber as the dark
// comes, an orange-red as it gutters at daybreak. (Item 1388, the owner's 「門口石燈籠，也可手動打開，自己點蠟燭，會慢慢燒完(比照真實生活)」)
// its candle burns down as the clock goes, shorter all night (game/world/stoneCandle's Candle: a new one lit at dusk is burnt down at
// daybreak); a click at it is the player's own hand at it, as the research's grilling is: out, its little door swung open, a burnt-down
// candle changed for a new one, a match struck at its window and carried in to the wick, the door shut again; lit, the door opened and the
// flame blown out, a thread of smoke going up off the wick, what's left kept for the next time. Its label says what a click does and how
// long the candle has left.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { skyAt, type Sky } from '@/game/world/clock'
import { candleFlick } from '@/game/world/candleFlick'
import {
  HAND_FRESH, HAND_LIGHT, HAND_SNUFF, LIGHT_BEATS, absMin, beatsS, burningAt, caughtAt, doorOpenAt, flameLeft, glowWarmth, leftAt, lightBeat,
  lightCandle, matchAt, minsLeft, snuffAt, snuffCandle, swapAt, wantsNew, wispAt,
} from '@/game/world/stoneCandle'
import { OWNER_OUT, handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { NO_RAY } from '@/scene/interact/pickable'
import { setTip } from '@/scene/interact/hoverTip'
import { glowLeave, glowOnly } from '@/scene/interact/hoverGlow'
import { lanternDoorSound, matchStrikeSound, snuffSound } from '@/shops/grill/sounds/candleSound'
import { EARTH_Y, GRAVEL_Y } from './fixedSizes'
import {
  FLAME_CORE_MAT, FLAME_GEO, FLAME_MAT, HEAD_GEO, HEAD_MAT, MATCH_LEN, STICK_GEO, STICK_MAT, STONE_CANDLE, WISP_MAT, flicker, setCandle,
} from './candleParts'

const URL = import.meta.env.BASE_URL + 'models/stoneLantern.glb'
useGLTF.preload(URL)
const TITLE = '【門口】石燈籠'
/** (item 1388) what its label says: what it is, how it's lit, how long its candle has left, and what a click does now (lines between ｜:
 * data/tipText's in Japanese and English) */
function hintNow() {
  const c = getClock(), cand = STONE_CANDLE.candle, now = absMin(c.day, c.minute), mins = Math.round(minsLeft(cand, now))
  const left = mins <= 0 ? '蠟燭燒完了' : mins >= 90 ? `蠟燭還能燒約 ${Math.round(mins / 60)} 小時` : `蠟燭還能燒約 ${mins} 分鐘`
  const what = OWNER_OUT.by === 'lantern' ? '老闆正要去點' : STONE_CANDLE.hand.t >= 0 ? '' : burningAt(cand, now) ? '點一下吹熄，剩下的下次再點'
    : wantsNew(cand, c.day, c.minute) ? '點一下換新蠟燭點上' : '點一下把蠟燭點上'
  return ['花崗岩的石燈籠，木框格子紙窗', '裡面是蠟燭：傍晚老闆出來點上', '蠟燭慢慢燒短，天亮燒完自己熄', left, what].filter(Boolean).join('｜')
}
/** (item 1388) the player's hand set to it (a click): lit, put out (what's left of its flame kept, to blow out); out, lit, a new one in first
 * if what's left is burnt down (by night, wouldn't burn till daybreak); not while he or the hand's at it */
function handTo() {
  const h = STONE_CANDLE.hand
  if (h.t >= 0 || STONE_CANDLE.beatT >= 0 || OWNER_OUT.by === 'lantern') return false
  const c = getClock(), cand = STONE_CANDLE.candle, now = absMin(c.day, c.minute)
  h.snuff = burningAt(cand, now)
  h.flame = h.snuff ? flameLeft(cand, now) : 1
  h.beats = h.snuff ? HAND_SNUFF : wantsNew(cand, c.day, c.minute) ? HAND_FRESH : HAND_LIGHT
  h.t = 0
  h.heard = 0
  h.done = false
  return true
}
/** (item 1316, the owner's 「並把它顏色調亮」) its stone and frame lighter than the baked picture: the picture's colour times this (its paper as
 * it was: its own glow) */
const BODY_LIFT = 2.8
/** (item 1365) how far its window's little door swings open (radians: square to the window, clear of the post beside its hinge) */
const DOOR_SWING = Math.PI / 2
/** (the model's own units) the fire box inside: how far in from the paper its walls are drawn, how far under the paper's foot its floor
 * (the platform's top, under the sill's bars) is; the candle (its radius, its height, the wick's), its flame's height */
const INSIDE = { inset: 0.005, floor: 0.025 }
const CANDLE = { r: 0.017, h: 0.094, wick: 0.01, flame: 0.05 }
/** the fire box's walls (soot-dark, warmed by the flame), the candle's wax, its wick: made once (one lantern), their programs with the rest's */
const WALL_MAT = new THREE.MeshToonMaterial({ color: '#2f241c' })
const WAX_MAT = new THREE.MeshToonMaterial({ color: '#efe3c6' })
const WICK_MAT = new THREE.MeshToonMaterial({ color: '#2a211b' })
const WALL_GLOW = new THREE.Color('#ff9f4a'), WAX_GLOW = new THREE.Color('#ffc978')
/** the candle: turned about its height, its top rounded in to a ring round the wick (no point at its middle), 10 round, 80 triangles. (Item
 * 1388) in two, to burn down: its side a plain tube a unit high, drawn as high as what's left of it (its round kept), and its top (CAP high)
 * set on it with the wick in it; as tall as a new one less what's burnt, down to a stub (STUB_H) burnt down */
const CAP = 0.008, STUB_H = 0.012
const BODY_GEO = new THREE.LatheGeometry([new THREE.Vector2(CANDLE.r, 0), new THREE.Vector2(CANDLE.r, 1)], 10)
const TOP_GEO = new THREE.LatheGeometry([[CANDLE.r, 0], [CANDLE.r * 0.93, CAP - 0.002], [CANDLE.r * 0.68, CAP], [CANDLE.r * 0.25, CAP - 0.002]]
  .map(([x, y]) => new THREE.Vector2(x, y)), 10)
const WICK_GEO = new THREE.BoxGeometry(0.003, CANDLE.wick + 0.004, 0.003).translate(0, CAP - 0.002 + (CANDLE.wick + 0.004) / 2, 0)
/** (item 1388) a candle `left` of a new one high (the model's units) */
const candleH = (left: number) => STUB_H + (CANDLE.h - STUB_H) * Math.min(1, Math.max(0, left))
/** (item 1388, the world's) the player's hand's match: where its head is from the window (out from the paper, under its middle), struck
 * along it from beside to its middle, held in at the wick, drawn back out to */
const HAND_MATCH = { out: 0.09, down: 0.02, from: -0.05, to: 0.03, drawn: 0.11 }
/** (item 1388, the model's own units, as the candle's) how far a blown-out wick's smoke goes up, how thick and how tall it is */
const WISP = { rise: 0.06, w: 0.008, h: 0.05 }
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const WS = new THREE.Vector3(), HEAD = new THREE.Vector3(), HEAD_A = new THREE.Vector3(), HEAD_B = new THREE.Vector3(), V = new THREE.Vector3()
const AT_WICK = new THREE.Vector3(), DRAWN = new THREE.Vector3()
const FL = { h: 1, w: 1, lean: 0 }

/**
 * (item 1383) its paper's own picture (baked off the original's) is a warm yellow, the yellow of a lit paper: out, by day, its paper was drawn
 * (195, 179, 93) at noon, and lit by night (216, 206, 133), the one as yellow as the other. Its colour's off a picture of its own: its
 * paper's texels (the light ones) turned from that yellow to washi (each channel's light times these, the more the lighter the texel: its
 * fibres and shading kept), its lattice (the dark ones) as it was. The day's sun is warm (on the paper its light's blue was under half its
 * red), so the washi's a cool white, drawn a white-grey by day (196, 191, 174). Its glow's still off the loaded picture: its warm yellow
 * under the glow's colour (GLOW_*)
 */
const WASHI: readonly [number, number, number] = [1.035, 1.22, 4.4]
/** the texels' lightness (0..255) under which they're the lattice (left as they are) and over which the paper (made washi): a blend between */
const LATTICE_LUM = 45, PAPER_LUM = 105
/** (item 1383) its paper's colour over its washi in each part of the day: as it is by day; its blue down a little at dusk and dawn, and more
 * by night (the moon's light is bluer than the sun's: the day's cool white went a cold blue by night, (84, 92, 120)), a dim grey */
const PAPER_SKY: Record<Sky, THREE.Color> = {
  day: new THREE.Color(1, 1, 1), dusk: new THREE.Color(1, 0.98, 0.9), night: new THREE.Color(0.97, 0.93, 0.61), dawn: new THREE.Color(1, 0.98, 0.85),
}
/** (item 1383) its glow's colour (in light, over the loaded picture's warm paper): a pale gold just lit at dusk, a deep amber in the dark, a
 * guttering orange-red (game/world/stoneCandle's glowWarmth 0, 1, 2) */
const GLOW_PALE = new THREE.Color('#fff1cc'), GLOW_AMBER = new THREE.Color().setRGB(1.4, 0.55, 0.035), GLOW_EMBER = new THREE.Color().setRGB(1.2, 0.2, 0)
const GLOW = new THREE.Color()
/**
 * (item 1401, the owner's 「應該要有光暈一閃一閃」, a shot of it lit at night: its paper glowed, evenly, and nothing round it) once it's lit, a
 * soft glow in the air round its fire box (HALO) and its light on the ground at its foot (POOL), both its glow's colour (the pale gold, the
 * amber, the guttering orange) and both flickering with its paper, as the candle does (candleFlick). Laid over what's drawn, no light of the
 * scene's; each made once (one lantern), its program made at load (warmLater), not drawn while it's out
 */
const glowTex = (a: (r: number) => number, solid = false) => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 63)
  for (let i = 0; i <= 24; i++) {
    const v = Math.min(1, Math.max(0, a(i / 24))), b = Math.round(v * 255)
    grad.addColorStop(i / 24, solid ? `rgb(${b},${b},${b})` : `rgba(255,255,255,${v.toFixed(4)})`)
  }
  // (a round of it: past its edge, nothing at all, not even black (the ground's is cut off there, drawn and kept in the depth no further))
  g.fillStyle = grad
  g.beginPath()
  g.arc(64, 64, 63, 0, Math.PI * 2)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  if (solid) t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** its halo: close round the fire box and a wide faint skirt, a little less over the paper itself (bright as it is: its flicker's seen) */
const HALO_MAT = new THREE.SpriteMaterial({
  map: glowTex((r) => (0.6 * Math.exp(-((r / 0.33) ** 2)) + 0.24 * Math.exp(-((r / 0.58) ** 2))) * (1 - 0.35 * Math.exp(-((r / 0.16) ** 2))) * (1 - r * r) ** 2),
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 })
/** (the lantern's own units) how bright, how far it reaches and how much taller than wide; how far before the fire box's middle it's drawn,
 * toward the eye (clear of the roof's corners, so it's over the whole lantern: at its middle, nearly all of it was behind the stone); how far
 * behind that middle the building's wall is (it's never so wide that it goes into it) */
const HALO = { k: 0.9, half: 0.95, tall: 1.06, out: 0.47, wall: 0.5 }
/**
 * Its light on the ground: how bright by how far out from under the flame (over the flame's height), dim under its platform, brightest a step
 * out. Not a film of light over the stones but a gain on them (each pixel there brought up by its own colour times the light, and that once
 * more: POOL_GEO's faces are drawn twice): the pebbles go bright and warm, the dark between them stays dark, as in light. Its faces keep their
 * depth, so no place is lit twice over (a face's a few mm off its stone: seen at a slant, its edge is over what's behind it: along the curb
 * the pebbles went white)
 */
const POOL_S = 1.75
const POOL_MAT = new THREE.MeshBasicMaterial({
  map: glowTex((r) => { const s = r * POOL_S, e = Math.min(1, Math.max(0, (s - 0.3) / 0.55)); return 1.85 * (1 + s * s) ** -0.625 * (1 - r * r) ** 1.5 * (0.35 + 0.65 * e * e * (3 - 2 * e)) }, true),
  transparent: true, depthWrite: true, alphaTest: 0.002, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, toneMapped: false,
  polygonOffset: true, polygonOffsetFactor: -2 })
/** how much it brings them up (each time over), by its red, green and blue */
const POOL_K = [0.82, 0.62, 0.34] as const
/**
 * What it falls on, in the way in's frame (its edges measured to the millimetre: tests/e2e/_steps1401.mjs, outside git): [x from, x to], its
 * back edge and its front edge ([y, z] each), 3 mm off each surface, the higher before the lower (POOL_MAT): the two stone steps' treads; the
 * building's timber foot, the ledge and the slope of the stones under it, their light at a slant (`dim`: taken as from that much further
 * out); the curb's top, the gravel (over the stepping stones in it), the earth past the curb. The flame's place over them is the lantern's
 * own, wherever it's been moved (layPool)
 */
const POOL_ON: { x: [number, number]; a: [number, number]; b: [number, number]; dim?: number }[] = [
  { x: [-0.7305, 0.5], a: [-0.2253, 0.4725], b: [-0.2253, 0.6685] },
  { x: [-0.7285, 0.5], a: [-0.3377, 0.6685], b: [-0.3377, 0.8785] },
  { x: [-3, -0.7305], a: [0.019, 0.462], b: [-0.18, 0.462], dim: 1.05 },
  { x: [-3, -0.7305], a: [-0.18, 0.462], b: [-0.1865, 0.481], dim: 0.95 },
  { x: [-3, -0.7305], a: [-0.1865, 0.481], b: [GRAVEL_Y + 0.014, 0.5505], dim: 0.95 },
  { x: [-3, 0.5], a: [-0.4135, 1.2885], b: [-0.4135, 1.3385] },
  { x: [-3, 0.5], a: [GRAVEL_Y + 0.014, 0.5505], b: [GRAVEL_Y + 0.014, 1.2885] },
  { x: [-3, 0.5], a: [EARTH_Y + 0.005, 1.34], b: [EARTH_Y + 0.005, 1.69] },
]
const POOL_GEO = (() => {
  const g = new THREE.BufferGeometry(), p: number[] = [], k: number[] = []
  POOL_ON.forEach(({ x, a, b }, i) => {
    p.push(x[0], a[0], a[1], x[1], a[0], a[1], x[1], b[0], b[1], x[0], b[0], b[1])
    k.push(4 * i, 4 * i + 3, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 1)
  })
  k.push(...k)
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(POOL_ON.length * 8), 2))
  g.setIndex(k)
  g.computeBoundingSphere()
  return g
})()
const POOL = new THREE.Mesh(POOL_GEO, POOL_MAT)
POOL.name = 'StoneLanternLight'
POOL.visible = false
// (after the ground, its soft shadows, its puddles and their rings (ground.tsx, up to 2), before the rain (doorRain.tsx, 3), whose splashes
// lie over it; its halo after them all, light in the air)
POOL.renderOrder = 2.5
POOL.raycast = NO_RAY
/** where the flame was as the light was last laid (the way in's frame) */
const POOL_FROM = new THREE.Vector3(NaN, 0, 0)
/** the light laid on the ground from a flame at `f` (the way in's frame): each place's share of the picture, by how far out it is from under
 * the flame over how far under it it is */
function layPool(f: THREE.Vector3) {
  if (POOL_FROM.distanceToSquared(f) < 1e-6) return
  POOL_FROM.copy(f)
  const uv = POOL_GEO.attributes.uv as THREE.BufferAttribute
  POOL_ON.forEach(({ x, a, b, dim }, i) => {
    const up = Math.max(0.1, f.y - (a[0] + b[0]) / 2) * 2 * POOL_S
    const v = (e: [number, number]) => 0.5 + (dim === undefined ? (e[1] - f.z) / up : dim / (2 * POOL_S))
    const u0 = 0.5 + (x[0] - f.x) / up, u1 = 0.5 + (x[1] - f.x) / up
    uv.setXY(4 * i, u0, v(a)); uv.setXY(4 * i + 1, u1, v(a)); uv.setXY(4 * i + 2, u1, v(b)); uv.setXY(4 * i + 3, u0, v(b))
  })
  uv.needsUpdate = true
}
/** (item 1401) its light on the ground, put in the way in's frame (entrance.tsx): the ground's where it is, wherever the lantern's moved to in
 * the editor; lit by the lantern's own beat (StoneLantern) */
export const StoneLanternLight = () => <primitive object={POOL} />
const EYE = new THREE.Vector3(), TINT = new THREE.Color()
/** an sRGB byte's light (0..1), and the byte back from it */
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
const toByte = (l: number) => Math.max(0, Math.min(255, Math.round((l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055) * 255)))

/**
 * (item 1383) its paper's washi picture: of the loaded picture (the stone's and the paper's, one), only the part its paper's drawn from (its
 * UVs' box and a few texels round it), its paper made washi (WASHI); set so its paper's UVs fall where they did in the whole (its repeat and
 * offset). Null if the picture can't be read: its paper as it was
 */
function washiOf(src: THREE.Texture, uv: THREE.BufferAttribute): THREE.Texture | null {
  const img = src.image as (CanvasImageSource & { width: number; height: number }) | null
  if (!img?.width || !img.height || typeof document === 'undefined') return null
  let u0 = 1, u1 = 0, v0 = 1, v1 = 0
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v)
  }
  const W = img.width, H = img.height, PAD = 4
  // (its rows from the picture's top: a v down from it as the loader's pictures are (not flipped), up from its foot if flipped)
  const ya = (src.flipY ? 1 - v1 : v0) * H, yb = (src.flipY ? 1 - v0 : v1) * H
  const x0 = Math.max(0, Math.floor(u0 * W) - PAD), x1 = Math.min(W, Math.ceil(u1 * W) + PAD)
  const y0 = Math.max(0, Math.floor(ya) - PAD), y1 = Math.min(H, Math.ceil(yb) + PAD)
  const w = x1 - x0, h = y1 - y0
  if (w <= 0 || h <= 0) return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  try { g.drawImage(img, x0, y0, w, h, 0, 0, w, h) } catch { return null }
  const px = g.getImageData(0, 0, w, h), d = px.data
  for (let i = 0; i < d.length; i += 4) {
    const t = Math.min(1, ((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) - LATTICE_LUM) / (PAPER_LUM - LATTICE_LUM))
    if (t <= 0) continue
    const k = t * t * (3 - 2 * t)
    for (let j = 0; j < 3; j++) d[i + j] = toByte(LIN[d[i + j]] * (1 + (WASHI[j] - 1) * k))
  }
  g.putImageData(px, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.flipY = src.flipY
  tex.colorSpace = src.colorSpace
  tex.magFilter = src.magFilter
  tex.minFilter = src.minFilter
  tex.anisotropy = src.anisotropy
  tex.channel = src.channel
  tex.repeat.set(W / w, H / h)
  tex.offset.set(-x0 / w, src.flipY ? (h - H + y0) / h : -y0 / h)
  return tex
}

/**
 * (item 1365) its street window's paper (the triangles of its paper facing +z, its own frame) taken out of the paper's shape to be a door of
 * its own: what's left of the paper (a new shape, the loaded one shared), and the door's paper both ways (front and back, so it's seen swung
 * open and from inside), set about its hinge (its edge away from the steps, -x: the door's own frame's origin, at its foot), its front alone
 * for its ink line; where its hinge is, its free edge's middle (the door's frame), the window's middle and size (the lantern's frame), and
 * the middle of all its paper (the fire box's: its axis)
 */
function doorOf(mesh: THREE.Mesh, toL: THREE.Matrix4) {
  const src = mesh.geometry, pos = src.attributes.position, nor = src.attributes.normal, uv = src.attributes.uv, idx = src.index
  const n = (idx ? idx.count : pos.count) / 3
  const nm = new THREE.Matrix3().getNormalMatrix(toL)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const rest: number[] = [], tris: number[][] = [], all = new THREE.Box3()
  for (let t = 0; t < n; t++) {
    const i = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k))
    a.fromBufferAttribute(pos, i[0]).applyMatrix4(toL); b.fromBufferAttribute(pos, i[1]).applyMatrix4(toL); c.fromBufferAttribute(pos, i[2]).applyMatrix4(toL)
    all.expandByPoint(a).expandByPoint(b).expandByPoint(c)
    const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (f.z > 0.9) tris.push(i); else rest.push(...i)
  }
  if (!tris.length) return null
  const left = src.clone()
  left.setIndex(rest)
  const P: THREE.Vector3[] = [], N: THREE.Vector3[] = [], U: number[] = []
  for (const tri of tris) for (const i of tri) {
    P.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(toL))
    N.push(nor ? new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize() : new THREE.Vector3(0, 0, 1))
    U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
  }
  const box = new THREE.Box3().setFromPoints(P)
  const hinge = new THREE.Vector3(box.min.x, box.min.y, (box.min.z + box.max.z) / 2)
  const face = (back: boolean) => {
    const g = new THREE.BufferGeometry(), p: number[] = [], q: number[] = [], u: number[] = []
    const one = (k: number, flip: boolean) => {
      for (const j of flip ? [k, k + 2, k + 1] : [k, k + 1, k + 2]) {
        p.push(P[j].x - hinge.x, P[j].y - hinge.y, P[j].z - hinge.z)
        q.push(flip ? -N[j].x : N[j].x, flip ? -N[j].y : N[j].y, flip ? -N[j].z : N[j].z)
        u.push(U[j * 2], U[j * 2 + 1])
      }
    }
    for (let k = 0; k < P.length; k += 3) one(k, false)
    if (back) for (let k = 0; k < P.length; k += 3) one(k, true)
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.computeBoundingSphere()
    return g
  }
  const size = box.getSize(new THREE.Vector3())
  return { left, front: face(false), both: face(true), hinge, edge: new THREE.Vector3(size.x, size.y / 2, 0), mid: box.getCenter(new THREE.Vector3()), size,
    axis: all.getCenter(new THREE.Vector3()) }
}

/** (item 1365) the fire box's three walls and its roof inside (the street's side its door), facing in, `inset` in from the paper: a shape
 * in the lantern's frame, about its axis, from the window's middle and size (the box as wide as it's deep) */
function insideOf(mid: THREE.Vector3, size: THREE.Vector3, axis: THREE.Vector3) {
  const d = mid.z - axis.z - INSIDE.inset, y0 = mid.y - size.y / 2 - INSIDE.floor + 0.0005, y1 = mid.y + size.y / 2 - 0.001
  const x0 = axis.x - d, x1 = axis.x + d, z0 = axis.z - d, z1 = axis.z + d
  const p: number[] = [], q: number[] = []
  const quad = (v: number[][], nrm: number[]) => { for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...v[k]); q.push(...nrm) } }
  // (the far wall, across from the door (the building's side); the side away from the steps; the steps' side; the roof)
  quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, 1])
  quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], [1, 0, 0])
  quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [-1, 0, 0])
  quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, -1, 0])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3))
  g.computeBoundingSphere()
  return { geo: g, floor: y0 - 0.0005 }
}

export function StoneLantern() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const ref = useRef<THREE.Group>(null)
  // (its stone and frame toon-shaded on their baked picture, as the door's lanterns' caps are; its paper as their paper is, and it alone
  // takes no shadow (the door lanterns' items 120, 125): lit, its glow isn't cut by the eave's)
  const { model, body, paper, washi, door, inside, win, halo, hand, stick, spark } = useMemo(() => {
    const r = gltf.scene.getObjectByName('StoneLantern')!.clone(true)
    r.position.set(0, 0, 0)
    r.updateMatrixWorld(true)
    let body: THREE.MeshToonMaterial | null = null, paper: THREE.MeshToonMaterial | null = null, washi: THREE.Texture | null = null
    let cut: ReturnType<typeof doorOf> = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'StoneLanternPaper') {
        // (item 1383: its colour off its washi picture, its glow off the loaded one)
        if (!paper) {
          washi = src.map ? washiOf(src.map, m.geometry.attributes.uv as THREE.BufferAttribute) : null
          paper = new THREE.MeshToonMaterial({ map: washi ?? src.map, emissiveMap: src.map, emissive: 0x000000 })
        }
        m.material = paper
        m.receiveShadow = false
        // (item 1365: its street window cut out of it, a door of its own)
        if (!cut) { cut = doorOf(m, m.matrixWorld); if (cut) m.geometry = cut.left }
      } else {
        // (its normals baked from the original's, the granite's bumps and the wood's grain, as the stone steps' beside it are (floors.tsx):
        // the loader's own scale kept with them, which turns their green the way three wants it)
        if (!body) {
          body = new THREE.MeshToonMaterial({ map: src.map, normalMap: src.normalMap ?? null })
          body.color.setScalar(BODY_LIFT)
          if (src.normalMap) body.normalScale.copy(src.normalScale)
        }
        m.material = body
        m.receiveShadow = true
      }
      m.castShadow = false
    })
    inkModel(r, () => false, { width: 0.0015, weld: true })
    // (its two ink lines, the stone's and the paper's, one draw)
    mergeByMaterial(r)
    // (item 1365: the door on its hinge, its ink line round its front; turned open about it as he swings it)
    const door = new THREE.Group(), inside = new THREE.Group()
    let win: { hinge: THREE.Vector3; edge: THREE.Vector3; mid: THREE.Vector3; wick: THREE.Vector3; axis: THREE.Vector3; flame: THREE.Group; walls: THREE.Mesh
      candle: THREE.Group; body: THREE.Mesh; top: THREE.Group; wisp: THREE.Mesh; floor: number } | null = null
    let halo: THREE.Sprite | null = null
    const c = cut as ReturnType<typeof doorOf>
    if (c && paper) {
      const leaf = new THREE.Mesh(c.front, paper)
      leaf.receiveShadow = false
      door.add(leaf)
      door.position.copy(c.hinge)
      inkModel(door, () => false, { width: 0.0015, weld: true })
      leaf.geometry = c.both
      c.front.dispose()
      // (inside: its walls and roof, the candle on its floor in the middle, its wick, its flame (hidden till it's lit))
      const box = insideOf(c.mid, c.size, c.axis)
      const walls = new THREE.Mesh(box.geo, WALL_MAT)
      // (item 1388: its side drawn as high as what's left of it, its top and wick set on that; a thread of smoke off the wick once it's blown out)
      const body = new THREE.Mesh(BODY_GEO, WAX_MAT), top = new THREE.Group()
      top.add(new THREE.Mesh(TOP_GEO, WAX_MAT), new THREE.Mesh(WICK_GEO, WICK_MAT))
      const candle = new THREE.Group()
      candle.position.set(c.axis.x, box.floor, c.axis.z)
      candle.add(body, top)
      const flame = new THREE.Group(), core = new THREE.Mesh(FLAME_GEO, FLAME_CORE_MAT)
      core.scale.setScalar(0.55)
      core.position.y = 0.04
      flame.add(new THREE.Mesh(FLAME_GEO, FLAME_MAT), core)
      flame.position.y = CAP + CANDLE.wick - 0.004
      flame.visible = false
      top.add(flame)
      const wisp = new THREE.Mesh(FLAME_GEO, WISP_MAT)
      wisp.visible = false
      wisp.renderOrder = 3
      inside.add(walls, candle, wisp)
      inside.visible = false
      inside.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false } })
      wisp.raycast = NO_RAY
      win = { hinge: c.hinge, edge: c.edge, mid: c.mid, wick: new THREE.Vector3(c.axis.x, box.floor + CANDLE.h + CANDLE.wick, c.axis.z), axis: c.axis, flame, walls,
        candle, body, top, wisp, floor: box.floor }
      // (item 1401: its halo about the fire box's middle)
      halo = new THREE.Sprite(HALO_MAT)
      halo.name = 'StoneLanternHalo'
      halo.renderOrder = 4
      halo.raycast = NO_RAY
      halo.visible = false
    }
    // (item 1388: the player's hand's match, the stick with its head and, apart from it (upright), its head's flame; shown only while the
    // hand's at it, made at load)
    const hand = new THREE.Group(), stick = new THREE.Group(), spark = new THREE.Group(), sparkCore = new THREE.Mesh(FLAME_GEO, FLAME_CORE_MAT)
    stick.add(new THREE.Mesh(STICK_GEO, STICK_MAT), new THREE.Mesh(HEAD_GEO, HEAD_MAT))
    sparkCore.scale.setScalar(0.55)
    sparkCore.position.y = 0.04
    spark.add(new THREE.Mesh(FLAME_GEO, FLAME_MAT), sparkCore)
    hand.add(stick, spark)
    hand.visible = false
    hand.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.raycast = NO_RAY } })
    return { model: r, body: body as THREE.MeshToonMaterial | null, paper: paper as THREE.MeshToonMaterial | null,
      washi: washi as THREE.Texture | null, door, inside, win, halo: halo as THREE.Sprite | null, hand, stick, spark }
  }, [gltf])
  // (what's its own, made here, let go with it: the merged ink line and its two materials, its paper's washi picture, the door's shapes and
  // the inside's walls; the loaded model's shapes and picture are shared, and the ink's material is all the ink lines' of that width; the
  // candle and the flame are made once for good)
  // (item 1401: its halo's and its light's programs made at load, as the inside's: they show first at dusk)
  useEffect(() => { if (halo) warmLater(halo); warmLater(POOL); return () => { POOL.visible = false } }, [halo])
  useEffect(() => {
    warmLater(inside)
    warmLater(hand)
    return () => {
      const shared = new Set<THREE.BufferGeometry>([BODY_GEO, TOP_GEO, WICK_GEO, FLAME_GEO])
      gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
      for (const root of [model, door, inside]) root.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.Mesh).isMesh && !shared.has(g)) g.dispose() })
      body?.dispose()
      paper?.dispose()
      washi?.dispose()
    }
  }, [gltf, model, body, paper, washi, door, inside, hand])
  /** how lit it is (0 out .. 1 lit), going to the candle's over some 0.4 s */
  const lit = useRef(0)
  /** (item 1401) how dark it is out (0 by day, at dusk and daybreak, 1 by night), eased */
  const dark = useRef(skyAt(getClock().minute) === 'night' ? 1 : 0)
  /** (item 1388) whether the pointer's on it, and how long since its label was put up again (as the candle burns and what a click does
   * changes; and after anyone passing before it put up their own name and took it down: scene/interact/hoverTip's whoOver) */
  const over = useRef(false), tipT = useRef(0)
  const handlers = useMemo(() => {
    const tell = () => setTip({ title: TITLE, hint: hintNow() })
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        handOver.onPointerOver(e)
        if (getEdit().on) return
        over.current = true
        // (come onto it while the hand's at it: no glow, no label, till it's done)
        if (STONE_CANDLE.hand.t >= 0) glowLeave(e.eventObject)
        else tell()
      },
      onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); over.current = false; setTip(null) },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (getEdit().on || !handTo()) return
        // (its glow under the pointer and its label let go while the hand's at it: the fire box, the candle and its flame seen as they
        // are, not lit up orange nor under the label (stood over the window, it hid the match at the wick); both back as it's done, if the
        // pointer's still on it)
        glowLeave(e.eventObject)
        setTip(null)
      },
    }
  }, [])
  useFrame(({ clock, camera }, dt) => {
    const g = ref.current, c = getClock(), beat = STONE_CANDLE.beatT, t = clock.elapsedTime, h = STONE_CANDLE.hand, now = absMin(c.day, c.minute)
    // (item 1388: the player's hand at it, beat by beat on the wall's clock (not the game's: paused or sped up, a hand's a hand): its sounds;
    // the candle lit as the wick catches, put out as the breath gets to it; done, let go of)
    if (h.t >= 0) {
      h.t += Math.min(dt, 0.1)
      const hb = lightBeat(h.t, h.beats), w = STONE_CANDLE.win
      if (hb && w.ok) {
        const ev = hb.beat === 'open' ? 1 : hb.beat === 'strike' && hb.k >= 0.5 ? 2 : hb.beat === 'close' && hb.k >= 0.85 ? 4
          : hb.beat === 'snuff' && hb.k >= 0.1 ? 8 : 0
        if (ev && !(h.heard & ev)) {
          h.heard |= ev
          if (ev === 2) matchStrikeSound(w.wick)
          else if (ev === 8) snuffSound(w.wick)
          else lanternDoorSound(w.mid, ev === 1)
        }
      }
      if (!h.done && (h.snuff ? snuffAt(h.t, h.beats) < 1 : caughtAt(h.t, h.beats) > 0)) {
        h.done = true
        const was = STONE_CANDLE.candle
        setCandle(h.snuff ? snuffCandle(was, c.day, c.minute) : lightCandle(was, c.day, c.minute, h.beats === HAND_FRESH))
      }
      if (h.t >= beatsS(h.beats)) {
        h.t = -1
        if (over.current && g && !getEdit().on) { glowOnly(g); setTip({ title: TITLE, hint: hintNow() }) }
      }
    }
    const cand = STONE_CANDLE.candle, handOn = h.t >= 0
    // (its flame: caught from his match, or the player's, while they're at it; blown out by the player; burning as long as the candle has
    // any left, guttering at its last (item 1388: it burnt down at daybreak whatever was left of it))
    const fl = handOn && h.snuff ? h.flame : flameLeft(cand, now)
    const k = beat >= 0 ? caughtAt(beat) * flameLeft(cand, now)
      : handOn ? (h.snuff ? snuffAt(h.t, h.beats) * h.flame : caughtAt(h.t, h.beats) * flameLeft(cand, now)) : fl
    lit.current += (k - lit.current) * Math.min(1, (handOn ? dt : tick(dt)) * (handOn && h.snuff ? 14 : 7))
    // (its flame breathing on its own beat, not the hanging lanterns'; guttering as it burns down)
    // (item 1401: flickering as a candle does behind paper, a draught's flutter now and then: it was 0.9 +- 0.1, a slow breath, and read as a lamp)
    let flame = candleFlick(t)
    if (fl > 0 && fl < 1) flame *= 0.8 + 0.2 * Math.sin(t * 17 + 3 * Math.sin(t * 5))
    // (item 1383: its glow's colour going with the night, a pale gold to an amber to an orange-red; its paper's own colour with the sky's)
    if (paper) {
      const w = glowWarmth(c.minute, fl)
      if (w <= 1) GLOW.copy(GLOW_PALE).lerp(GLOW_AMBER, w)
      else GLOW.copy(GLOW_AMBER).lerp(GLOW_EMBER, Math.min(1, w - 1))
      paper.emissive.copy(GLOW).multiplyScalar(flame * lit.current)
      // (item 1401: its halo (its glow's hue, paler) and its light on the ground, as bright as it's lit, flaring with it; less while there's
      // daylight left, at dusk and daybreak, the ground's hardly any)
      dark.current += ((skyAt(c.minute) === 'night' ? 1 : 0) - dark.current) * Math.min(1, tick(dt) * 1.2)
      const a = lit.current * flame, air = a * (0.5 + 0.5 * dark.current), ground = a * (0.2 + 0.8 * dark.current)
      const on = a > 0.003 && !!g && !!win
      POOL.visible = on
      if (halo) halo.visible = on
      if (on && halo) {
        TINT.copy(GLOW).multiplyScalar(1 / Math.max(GLOW.r, GLOW.g, GLOW.b)).lerp(GLOW_PALE, 0.3)
        POOL_MAT.color.setRGB(Math.min(1, POOL_K[0] * ground), Math.min(1, POOL_K[1] * ground), Math.min(1, POOL_K[2] * ground), THREE.SRGBColorSpace)
        layPool(POOL.worldToLocal(g.localToWorld(EYE.copy(win.axis))))
        HALO_MAT.color.copy(TINT)
        HALO_MAT.opacity = Math.min(1, HALO.k * air * flame)
        // (drawn before the lantern as the eye has it: out toward the eye, at its middle's size from there; from the building's side, at its
        // middle; as wide as clears the wall behind it, however the eye's round to the side; bigger as it flares, smaller as it gutters)
        g.worldToLocal(EYE.copy(camera.position)).sub(win.axis)
        const far = Math.max(0.01, EYE.length()), side = EYE.z / far
        const out = Math.min(far * 0.5, HALO.out * Math.min(1, Math.max(0, (side + 0.1) / 0.35)))
        const wide = Math.min(HALO.half * (0.8 + 0.2 * flame) * (fl < 1 ? 0.75 + 0.25 * fl : 1), (HALO.wall + out * side) / Math.sqrt(Math.max(1e-4, 1 - side * side)))
        const k = 2 * wide * (far - out) / far
        halo.position.copy(win.axis).addScaledVector(EYE, out / far)
        halo.scale.set(k, k * HALO.tall, 1)
      }
      paper.color.copy(PAPER_SKY[skyAt(c.minute)])
    }
    // (its door: swung open by him, or the player's hand, shut otherwise; the inside drawn only while it's open)
    const open = beat >= 0 ? doorOpenAt(beat) : handOn ? doorOpenAt(h.t, h.beats) : 0
    door.rotation.y = -DOOR_SWING * open
    inside.visible = open > 0.001
    if (win) {
      // (item 1388: the candle as tall as what's left of it; changed for a new one as he takes his matches out (his 'box') or by the player's
      // hand (its 'swap'): the old one lifted up and gone, the new one set down in its place; his match's and the hand's at its wick)
      let hc = candleH(leftAt(cand, now)), s = 1, lift = 0
      const sw = beat >= 0 && STONE_CANDLE.fresh ? swapAt(beat, LIGHT_BEATS, 'box') : handOn && h.beats === HAND_FRESH ? swapAt(h.t, HAND_FRESH) : -1
      if (sw >= 0 && sw < 0.5) { const e = ease(sw / 0.5); s = 1 - e; lift = 0.03 * e }
      else if (sw >= 0.5) { const e = ease((sw - 0.5) / 0.5); hc = CANDLE.h; s = e; lift = 0.03 * (1 - e) }
      win.candle.scale.setScalar(Math.max(0.001, s))
      win.candle.position.y = win.floor + lift
      win.body.scale.y = hc - CAP
      win.top.position.y = hc - CAP
      win.wick.y = win.floor + lift + (hc + CANDLE.wick) * s
    }
    if (win && inside.visible) {
      WALL_MAT.emissive.copy(WALL_GLOW).multiplyScalar(0.55 * lit.current * flame)
      WAX_MAT.emissive.copy(WAX_GLOW).multiplyScalar(0.3 * lit.current * flame)
      win.flame.visible = lit.current > 0.01
      if (win.flame.visible) {
        flicker(t, 2.1, FL)
        const s = CANDLE.flame * lit.current
        win.flame.scale.set(s * FL.w, s * FL.h, s * FL.w)
        win.flame.rotation.z = FL.lean
        // (item 1388: blown out, bent away from the window as it goes)
        win.flame.rotation.x = handOn && h.snuff ? -0.9 * (1 - snuffAt(h.t, h.beats)) : 0
      }
      // (item 1388: the thread of smoke off the blown-out wick, going up and thinning, swaying a little)
      const wk = handOn && h.snuff ? wispAt(h.t, h.beats) : null
      win.wisp.visible = wk !== null
      if (wk !== null) {
        // (on the material it has now: under the pointer (it's blown out with a click) it has the glow's copy of it (scene/interact/hoverGlow))
        (win.wisp.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.min(1, wk * 6) * (1 - wk) ** 1.5
        win.wisp.position.set(win.wick.x + 0.004 * Math.sin(t * 6 + wk * 5), win.wick.y + WISP.rise * wk, win.wick.z)
        win.wisp.scale.set(WISP.w * (1 + wk), WISP.h * (0.6 + 0.8 * wk), WISP.w * (1 + wk))
      }
    }
    // (item 1388: the player's hand's match: struck along the window from beside it, carried in to the wick and held there till it's caught,
    // drawn back out and shaken out, put away as the door's shut; its flame upright on its head)
    const hb = handOn && !h.snuff ? lightBeat(h.t, h.beats) : null
    const showM = !!g && !!win && !!hb && (hb.beat === 'strike' || hb.beat === 'carry' || hb.beat === 'catch' || hb.beat === 'shake' || (hb.beat === 'close' && hb.k < 0.35))
    hand.visible = showM
    if (showM && g && win && hb) {
      const u = 1 / g.getWorldScale(WS).x
      HEAD_A.copy(win.mid).add(V.set(HAND_MATCH.from * u, -HAND_MATCH.down * u, HAND_MATCH.out * u))
      HEAD_B.copy(win.mid).add(V.set(HAND_MATCH.to * u, -HAND_MATCH.down * u, HAND_MATCH.out * u))
      AT_WICK.copy(win.wick).add(V.set(0, 0, 0.006 * u))
      DRAWN.copy(win.mid).add(V.set(0, 0, HAND_MATCH.drawn * u))
      let wag = 0, kept = 1
      if (hb.beat === 'strike') HEAD.copy(HEAD_A).lerp(HEAD_B, ease(hb.k / 0.6))
      else if (hb.beat === 'carry') HEAD.copy(HEAD_B).lerp(AT_WICK, ease(hb.k))
      else if (hb.beat === 'catch') HEAD.copy(AT_WICK).add(V.set(0, 0.0015 * u * Math.sin(t * 40), 0))
      else if (hb.beat === 'shake') {
        HEAD.copy(AT_WICK).lerp(DRAWN, ease(hb.k / 0.35))
        if (hb.k > 0.35) wag = 0.5 * Math.sin((hb.k - 0.35) * 32) * (1 - hb.k)
      } else { HEAD.copy(DRAWN); kept = 1 - ease(hb.k / 0.35) }
      // (pointing in at the window, level, turned with its shaking: its +z the lantern's -z; its head where it's to be)
      const turn = Math.PI + wag, dx = Math.sin(turn), dz = Math.cos(turn), len = MATCH_LEN * u * Math.max(0.001, kept)
      stick.rotation.set(0, turn, 0)
      stick.scale.setScalar(u * Math.max(0.001, kept))
      stick.position.set(HEAD.x - dx * len, HEAD.y, HEAD.z - dz * len)
      const f = matchAt(h.t, h.beats) * kept
      spark.visible = f > 0.01
      if (spark.visible) {
        flicker(t, 0.7, FL)
        spark.position.set(HEAD.x + dx * 0.004 * u, HEAD.y, HEAD.z + dz * 0.004 * u)
        spark.rotation.z = FL.lean
        spark.scale.set(0.05 * f * FL.w * u, 0.075 * f * FL.h * u, 0.05 * f * FL.w * u)
      }
    }
    // (item 1388: its label kept up while the pointer's on it, twice a second (the same one isn't put up again: hoverTip's showTip))
    if (over.current && h.t < 0) {
      tipT.current += dt
      if (tipT.current > 0.5 && !getEdit().on) {
        tipT.current = 0
        setTip({ title: TITLE, hint: hintNow() })
      }
    }
    // (its window in the world, for the owner's round: its middle, which way it looks out (+z, to the street) and along it to the door's
    // free edge (+x, the steps' side), the free edge as the door's swung, the wick)
    if (g && win) {
      const w = STONE_CANDLE.win, m = g.matrixWorld
      g.localToWorld(w.mid.copy(win.mid))
      w.out.set(0, 0, 1).transformDirection(m).setY(0).normalize()
      w.side.set(1, 0, 0).transformDirection(m).setY(0).normalize()
      door.updateWorldMatrix(true, false)
      door.localToWorld(w.edge.copy(win.edge))
      g.localToWorld(w.wick.copy(win.wick))
      w.ok = true
    }
  })
  return (
    <group ref={ref} name="look-stonelantern" {...handlers}>
      <primitive object={model} />
      <primitive object={door} />
      <primitive object={inside} />
      <primitive object={hand} />
      {halo && <primitive object={halo} />}
    </group>
  )
}
