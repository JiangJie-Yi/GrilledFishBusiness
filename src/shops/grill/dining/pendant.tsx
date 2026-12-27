import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { NO_RAY } from '@/scene/interact/pickable'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { signTexture } from '@/scene/props/signFont'
import { getLights } from '@/scene/render/lightsStore'
import { useFlare } from '@/scene/effects/lightFlare'
import { FLARE, throughPaper } from '@/shops/grill/decor/lampFlares'
import { AnchoredLight } from '@/scene/render/AnchoredLight'
import { FLOOR, UP_LAMP } from '@/scene/props/floors'
import { QUALITY } from '@/scene/render/quality'
import { lampLit } from '@/shops/grill/decor/lampShades'
import { nightGlow, skyNow } from './ambient'
import { pendantByHour } from '@/game/world/indoorTone'
import { INK, WALL_H, ROOM_K } from './base'
import { GLOW } from './shrine'
import { hookRender } from '@/scene/kit/sceneHook'

/**
 * A paper pendant lamp over the bar, lit. Its light is painted, not cast: a halo round the shade and a warm pool on
 * the bar top under it (added on, so it brightens what it falls on). Six real lights would cost every lit surface in
 * the room on every frame; these cost two quads each.
 */
/** the paper lantern's body: a round ball, a circle in section, drawn in to the wooden rings at its two ends, turned on a lathe */
const LANTERN_R = 0.125
const LANTERN_END = Math.sqrt(LANTERN_R ** 2 - 0.05 ** 2)
/** a ball's band turned (a paper lantern's body): from `end` below its middle to `end` above, its points evenly round the curve (they were
 * evenly up its height, crowded across the flat middle and few where it rounds in to its rings: twice the faces for a coarser outline) */
function ballLathe(R: number, end: number, bands: number, round: number) {
  const top = Math.asin(Math.min(1, end / R)), pts: THREE.Vector2[] = []
  for (let i = 0; i <= bands; i++) {
    const a = -top + (2 * top * i) / bands
    pts.push(new THREE.Vector2(R * Math.cos(a), R * Math.sin(a)))
  }
  return new THREE.LatheGeometry(pts, round)
}
// (eight bands and sixteen round, smooth shaded: 256 faces (12 x 24, 576, before; the owner's count had each lamp at 1,418 with its outline))
const LANTERN_GEO = ballLathe(LANTERN_R, LANTERN_END, 8, 16)
/** (item 1655, the owner's 「燈籠放大1.2倍」, the seven lanterns round the room ringed in a shot of the whole shop) the lantern this much bigger
 * than it was, its paper, its rings, its loop, its ink line, its halo and its own light with it, hung from its cord's end as it was: its
 * cord as long, its foot 3.9 cm lower (its bloom by night and its pool of light on the bar as they were) */
export const LANTERN_K = 1.2
/** a little seeded stream of numbers, the same pictures every time */
export function seeded(seed: number) {
  let n = seed
  return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646 }
}
/** a band round a lantern's top or its foot, after the owner's two pattern sheets (their references pattern-uroko.jpg, 鱗, and pattern-tatewaku.jpg, 立涌; before
 * them seigaiha and shippo from another sheet, thin seigaiha lines and 麻の葉, none of which would do), in one family of colour, indigo
 * (the owner's), multiplied into the paper at half strength (色彩增值、半透明 50%, the owner's: it was colour dodge for a while, the shapes
 * glowing out of a deep blue band), so the washi's fibres, ribs and glow come through every shape: on a pale blue ground, the shapes from deep
 * indigo to a light blue, fine dark lines round them. 鱗 (uroko): rows of scales, each a round-topped dome, every row lying over the one behind
 * it half a scale along; 立涌 (tatewaku): upright stripes of every width waving up the band together. Its width a whole number of repeats, so
 * it runs on round the lantern with no seam */
const BAND_COLOURS = ['#1d3468', '#2c4c8c', '#4568a8', '#6a8cc6', '#9ab2dc']
function patternBand(g: CanvasRenderingContext2D, W: number, y0: number, y1: number, kind: 'uroko' | 'tatewaku', flip = false) {
  const h = Math.ceil(y1 - y0)
  const sheet = document.createElement('canvas')
  sheet.width = W; sheet.height = h
  const s = sheet.getContext('2d')
  if (!s) return
  const rnd = seeded(kind === 'uroko' ? 47 : 53)
  // (the lines and flecks: the deepest indigo, the dye at its strongest)
  const LINE = '#13254d'
  /** a colour of the sheet, not the one just used (two the same side by side read as one) */
  let last = -1
  // (the navy a little more often than the rest, as the sheets have it: `deep`)
  const pick = (deep = false) => {
    const n = BAND_COLOURS.length + (deep ? 1 : 0)
    let k = Math.floor(rnd() * n) % BAND_COLOURS.length
    if (k === last) k = (k + 1) % BAND_COLOURS.length
    last = k
    return BAND_COLOURS[k]
  }
  /** watercolour: the shape just filled mottled lighter and darker, inside its own outline (`path` clipped to) */
  const mottle = (path: Path2D, x: number, y: number, r: number) => {
    s.save(); s.clip(path)
    for (let k = 0; k < 3; k++) {
      const cx = x + (rnd() - 0.5) * r, cy = y + (rnd() - 0.5) * r, rr = r * (0.5 + rnd() * 0.7)
      const gr = s.createRadialGradient(cx, cy, 0, cx, cy, rr)
      gr.addColorStop(0, k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,30,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
      s.fillStyle = gr
      s.fillRect(cx - rr, cy - rr, rr * 2, rr * 2)
    }
    s.restore()
  }
  s.fillStyle = '#dce5f3'
  s.fillRect(0, 0, W, h)
  s.lineWidth = 1.5
  if (kind === 'uroko') {
    // (18 scales round it; the rows from the top down, each over the one before so only each scale's dome shows)
    const n = 18, R = W / n / 2, step = R * 0.8
    for (let row = 0, y = -R * 0.2; y < h + R; row++, y += step) {
      for (let k = -1; k <= n; k++) {
        const x = k * 2 * R + (row % 2 ? R : 0)
        const path = new Path2D()
        path.arc(x, y, R - 0.6, 0, Math.PI * 2)
        s.fillStyle = pick()
        s.fill(path)
        mottle(path, x, y - R * 0.3, R)
        s.strokeStyle = LINE
        s.stroke(path)
      }
    }
  } else {
    // (stripes of every width, 34 round it, their edges waving up the band together, a little out of step with each other)
    const N = 34, widths = Array.from({ length: N }, () => 0.5 + rnd() * 1.3)
    const sum = widths.reduce((a, b) => a + b, 0)
    const A = h * 0.085, lam = h * 0.58
    const edge = (x: number, y: number, ph: number) => x + A * Math.sin((2 * Math.PI * y) / lam + ph)
    let x = 0
    const phases = widths.map(() => (rnd() - 0.5) * 0.5)
    const colours: string[] = []
    for (let k = 0; k < N; k++) {
      const w = (widths[k] / sum) * W
      for (const shift of [0, W, -W]) {
        const x0 = x + shift, x1 = x + w + shift, p0 = phases[k], p1 = phases[(k + 1) % N]
        if (x1 + A < 0 || x0 - A > W) continue
        const path = new Path2D()
        path.moveTo(edge(x0, -2, p0), -2)
        for (let y = -2; y <= h + 2; y += 3) path.lineTo(edge(x0, y, p0), y)
        for (let y = h + 2; y >= -2; y -= 3) path.lineTo(edge(x1, y, p1), y)
        path.closePath()
        s.fillStyle = shift === 0 ? (colours[k] = pick(true)) : colours[k]
        s.fill(path)
        mottle(path, (x0 + x1) / 2, h / 2, Math.max(w, h * 0.5))
        s.strokeStyle = LINE
        s.stroke(path)
      }
      x += w
    }
  }
  // (a few flecks of the dye)
  s.fillStyle = LINE
  for (let k = 0; k < 70; k++) { s.beginPath(); s.arc(rnd() * W, rnd() * h, 0.6 + rnd() * 1.2, 0, Math.PI * 2); s.fill() }
  g.save()
  // (multiplied into the paper at half strength, as dye is, see-through: the upper band turned upside down, so the two face each other
  // across the lantern's middle)
  g.globalCompositeOperation = 'multiply'
  g.globalAlpha = 0.5
  if (flip) { g.translate(0, y0 + h); g.scale(1, -1); g.drawImage(sheet, 0, 0) } else g.drawImage(sheet, 0, y0)
  // (a fine line of indigo along either edge)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = 1
  g.fillStyle = 'rgba(37,56,95,0.6)'
  g.fillRect(0, y0 - 5, W, 2.5)
  g.fillRect(0, y0 + h + 3, W, 2.5)
  g.restore()
}
/**
 * A lantern's paper (u round it, v up it: 1024 x 300, about as many pixels to the inch round its belly as up it, so what's painted on it
 * keeps its shape there). `lit`: glowing from within, warm, brightest in the middle of its belly; unlit, plain washi, a little cream (only
 * a little). Its bamboo ribs and the seams between its panels, the paper's fibres here and there, and a band round its lower belly (`band`:
 * 鱗 or 立涌, after the owner's pattern sheets; it had two sea bream painted on it, then thin seigaiha lines, then 麻の葉, then seigaiha and
 * shippo from another sheet).
 */
function lanternPaper(g: CanvasRenderingContext2D, lit: boolean, band: 'uroko' | 'tatewaku' = 'uroko') {
  const W = 1024, H = 300
  const grad = g.createLinearGradient(0, 0, 0, H)
  for (const [t, c] of (lit ? [[0, '#f2b878'], [0.22, '#ffe2b0'], [0.5, '#fff6e0'], [0.78, '#ffe2b0'], [1, '#f2b878']]
    : [[0, '#e0d9cb'], [0.28, '#f1ebdf'], [0.52, '#f7f2e8'], [0.76, '#efe9dc'], [1, '#dcd5c6']]) as [number, string][]) grad.addColorStop(t, c)
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)
  const rnd = seeded(lit ? 11 : 29)
  // (the washi's own clouding and its long kozo fibres, a little lighter and darker than the sheet)
  for (let k = 0; k < 26; k++) {
    const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 60
    const cl = g.createRadialGradient(x, y, 0, x, y, r)
    cl.addColorStop(0, lit ? 'rgba(255,250,235,0.16)' : 'rgba(255,255,255,0.22)'); cl.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = cl
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  g.lineCap = 'round'
  for (let k = 0; k < 360; k++) {
    const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, l = 8 + rnd() * 26, bend = (rnd() - 0.5) * 10
    g.strokeStyle = k % 3 ? (lit ? 'rgba(255,248,230,0.28)' : 'rgba(255,255,255,0.45)') : (lit ? 'rgba(170,110,60,0.12)' : 'rgba(150,140,120,0.16)')
    g.lineWidth = 0.6 + rnd() * 0.7
    g.beginPath(); g.moveTo(x, y)
    g.quadraticCurveTo(x + Math.cos(a) * l / 2 - Math.sin(a) * bend, y + Math.sin(a) * l / 2 + Math.cos(a) * bend, x + Math.cos(a) * l, y + Math.sin(a) * l)
    g.stroke()
  }
  // (the bamboo ribs it's wound on: a fine line every few pixels, a shade darker, a pale one beside it)
  for (let y = 3; y < H; y += 6.6) {
    g.fillStyle = lit ? 'rgba(190,130,70,0.22)' : 'rgba(120,112,98,0.2)'
    g.fillRect(0, y, W, 1.5)
    g.fillStyle = lit ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.35)'
    g.fillRect(0, y + 1.8, W, 1)
  }
  // (the seams between its panels)
  g.fillStyle = lit ? 'rgba(200,140,80,0.16)' : 'rgba(120,110,95,0.14)'
  for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 1.6, H)
  // (its bands, one round its shoulder and one round its foot, mirrored (the owner's: top and bottom, the one the other way up), each out
  // toward its end so the white of the paper between them is wide (the owner's: wider))
  patternBand(g, W, H * 0.07, H * 0.27, band, true)
  patternBand(g, W, H * 0.73, H * 0.93, band)
}
const LANTERN_SKIN = signTexture(1024, 300, (g) => lanternPaper(g, true))
// (the halo round a lamp and its wide bloom by night: quads turned square to the camera, every lamp's in one draw (item 1184, lampLight
// below); they were sprites, a draw each)
const PENDANT_GLOW = nightGlow(new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffcf90' }), 0.35, 0.75)
const PENDANT_BLOOM = nightGlow(new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffb870' }), 0, 0.28)
// (pulled toward the camera in depth so it never fights the bar's top under it, seen from far off)
const PENDANT_POOL = nightGlow(new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0.18, 0.42)
/** and the same paper with no light in it: plain washi, a little cream, its fibres and its band */
const LANTERN_SKIN_OFF = signTexture(1024, 300, (g) => lanternPaper(g, false))
const LANTERN_SHADE = lampLit(new THREE.MeshBasicMaterial({ color: '#ffffff', map: LANTERN_SKIN, toneMapped: false, side: THREE.DoubleSide }), { offMap: LANTERN_SKIN_OFF })
/** (item 1712) lit, the lanterns' washi lit through from inside (decor/lampFlares' throughPaper: brightest where it faces the eye), with the
 * room's lights */
const PENDANT_PAPER_LIT = { value: getLights().on ? 1 : 0 }
throughPaper(LANTERN_SHADE, PENDANT_PAPER_LIT, 'pendant-paper-1712')
/** every other lantern's: the same washi, its band 立涌 */
const LANTERN_SHADE_TATEWAKU = lampLit(new THREE.MeshBasicMaterial({ color: '#ffffff', map: signTexture(1024, 300, (g) => lanternPaper(g, true, 'tatewaku')),
  toneMapped: false, side: THREE.DoubleSide }), { offMap: signTexture(1024, 300, (g) => lanternPaper(g, false, 'tatewaku')) })
throughPaper(LANTERN_SHADE_TATEWAKU, PENDANT_PAPER_LIT, 'pendant-paper-1712')
/**
 * Each pendant's own light (item 194, the owner's, 2026-11-16: "the shop's light by night isn't enough, and isn't real"): a warm lamp's
 * light (about 2700 K) from inside the lantern, a pool of it on the bar and on the faces and plates round it, falling away to the room's
 * darker corners; on with the room's lights (the room circuit, as the shades are). In the scene from the first and always there (the count
 * of lights never changes: every material would be compiled again), its strength alone changed; casts no shadow; not at the lowest quality
 */
const PENDANT_LIGHT = 4
// (item 1473: its strength and reach by the part of the day (game/world/indoorTone's pendantByHour): weak by day beside the daylight, its
// orange had the day looking like evening; by night a little stronger and reaching further, the tables between the lamps out of the dark)
// (item 1960: the first of them lent to the lamp in the room upstairs while that's the floor looked at (scene/props/floors' UP_LAMP): hung over its low table, as bright as that lamp is; its own
// again as the shop's looked at. LENT whose it is)
const LENT: { by: object | null } = { by: null }
/** (item 2031: that room's twice as big as it was: its light falls off more gently, so the kitchen, the desk and the walls are lit by it too, no more of it on the heads of those right under it) */
const UP_LIGHT = { intensity: 9, distance: 18, decay: 1.2 }
function PendantLight({ y, z = 0 }: { y: number; z?: number }) {
  const lamp = useRef<THREE.PointLight | null>(null)
  useEffect(() => {
    LENT.by ??= lamp
    return () => { if (LENT.by === lamp) LENT.by = null }
  }, [])
  useFrame(() => {
    const l = lamp.current
    if (!l) return
    if (FLOOR.up && LENT.by === lamp) {
      l.position.set(UP_LAMP.x, UP_LAMP.y, UP_LAMP.z)
      l.intensity = UP_LIGHT.intensity * UP_LAMP.k
      l.distance = UP_LIGHT.distance
      l.decay = UP_LIGHT.decay
      return
    }
    const hour = pendantByHour(skyNow())
    const want = getLights().on ? PENDANT_LIGHT * hour.share : 0
    if (l.intensity !== want) l.intensity = want
    if (l.distance !== hour.reach) l.distance = hour.reach
    if (l.decay !== 2) l.decay = 2
  })
  const first = pendantByHour(skyNow())
  return <AnchoredLight light={lamp} position={[0, y, z]} color="#ffb46a" intensity={getLights().on ? PENDANT_LIGHT * first.share : 0} distance={first.reach} decay={2} />
}
/** (item 492) the pendant lamps' own parts made once for them all (each lamp made its own of every one: six of each the same), and their
 * rings and loop drawn as one (StaticBatch plain): nine draws a lamp were six. (Item 1270) Their cords drawn all at once with their light
 * (lampLight below): one a metre long, each lamp's stretched to its own */
const PENDANT_RING_GEO = new THREE.CylinderGeometry(0.056, 0.056, 0.024, 12)
const PENDANT_LOOP_GEO = new THREE.TorusGeometry(0.012, 0.0025, 4, 8)
const PENDANT_POOL_GEO = new THREE.PlaneGeometry(1.3, 1.3)
const PENDANT_CORD_GEO = new THREE.CylinderGeometry(0.004, 0.004, 1, 4)
const PENDANT_CORD_MAT = new THREE.MeshToonMaterial({ color: INK })
const PENDANT_RING_MAT = new THREE.MeshToonMaterial({ color: '#cdb083' })
const PENDANT_LOOP_MAT = new THREE.MeshToonMaterial({ color: '#8a6a3a' })
const PENDANT_INK_MAT = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })

/**
 * (item 1184, the owner's 「持續做優化」) The lamps' light and ink lines drawn for them all at once: each lamp's halo and its bloom by night
 * (two sprites), its pool of light on the bar top and its ink line were a draw each, 24 a frame for the six (tests/e2e/_draws1184.mjs, outside
 * git: the lamps some 40 draws a frame with their shades and cords); now one draw for all the halos, one for the blooms, one for the pools and
 * one for the ink lines, each an instanced quad or hull filled from the lamps' own places the moment before the scene's drawn (as the blob
 * shadows are: the room's matrices all worked out by then, and the camera where it draws from), the halo and the bloom turned square to the
 * camera as the sprites were (a sprite lies in the view's plane, as wide as its world size). Each lamp still draws its own shade (what the
 * pointer finds in the edit mode, and what fades out of the camera's way) and its rings (its cord with the others', since item 1270, below). A lamp hidden, or under something hidden,
 * draws none of it; one faded out of the camera's way draws no ink line (OccluderFade put its ink away while it was faded: its black hull
 * showed through its see-through shade). The halos and blooms come after the room's other see-through things (renderOrder 1, as the pools):
 * as sprites at a lamp's middle they came after its shade faded (the two as far off, the shade made first), the light laid over it.
 * (Item 1270, the owner's 「有不知名的線」) Their cords too, one draw for them all, and a lamp faded out of the camera's way draws none, as
 * it draws no ink line: drawn with its lamp, it faded with it to half, and the lamp there right in front of the camera, its washi at half
 * gone into the pale bar top behind, a thin line was left standing in the air over the bar with nothing to show what it was.
 */
type Lamp = {
  /** the lamp at the room's top (its pool's frame and its cord's), and its lantern's middle (its halo's and its ink line's) */
  top: THREE.Object3D; body: THREE.Object3D
  /** its shade: on a see-through copy while it's faded out of the camera's way (OccluderFade's fadeOrig) */
  shade: THREE.Mesh
  /** where its pool lies in its frame (on the bar top under it, flat) */
  pool: THREE.Matrix4
  /** its cord in its frame: down from where it hangs to its lantern's loop (PENDANT_CORD_GEO stretched to its length) */
  cord: THREE.Matrix4
}
const LAMPS = new Set<Lamp>()
/** as many lamps as their light's drawn for (the shop has six) */
const LAMP_CAP = 16
const LAMP_QUAD = new THREE.PlaneGeometry(1, 1)
/** the halo's and the bloom's width, in the lantern's frame (as the sprites were scaled; the bloom as wide in the room as it was, the
 * lantern grown LANTERN_K: item 1655) */
const HALO_W = 0.85, BLOOM_W = 2.2 / LANTERN_K
/** an ink line: the shade's own shape a little larger, drawn from inside out */
const INK_OUT = new THREE.Matrix4().makeScale(1.035, 1.035, 1.035)
const LP = new THREE.Vector3(), LQ = new THREE.Quaternion(), LS = new THREE.Vector3(), LM = new THREE.Matrix4()
const CP = new THREE.Vector3(), CQ = new THREE.Quaternion(), CS = new THREE.Vector3()
/** the meshes the lamps' light is drawn with, in the scene while there's a lamp in it */
let LAMP_LIGHT: { meshes: THREE.InstancedMesh[]; off: () => void } | null = null
/** shown: it and everything it's under, to the scene */
function shownIn(o: THREE.Object3D, scene: THREE.Object3D) {
  for (let q: THREE.Object3D | null = o; q; q = q.parent) {
    if (q === scene) return true
    if (!q.visible) return false
  }
  return false
}
/** (item 1655) where the lamps' lanterns are in the world (their middles, as last drawn), those shown, into `out` (to its length); how many
 * (decor/roomHaze: the room's smoke, thickest round them, lit by them) */
export function lanternsAt(out: THREE.Vector3[], scene: THREE.Object3D) {
  let n = 0
  for (const l of LAMPS) {
    if (n >= out.length) break
    if (shownIn(l.top, scene)) out[n++].setFromMatrixPosition(l.body.matrixWorld)
  }
  return n
}
/** an instanced mesh's copy `n` put at a matrix; whether that moved it (set against it as it's kept, in single precision) */
function setCopy(m: THREE.InstancedMesh, n: number, at: THREE.Matrix4) {
  const a = m.instanceMatrix.array, e = at.elements, o = n * 16
  let moved = false
  for (let i = 0; i < 16; i++) {
    const v = Math.fround(e[i])
    if (a[o + i] !== v) { a[o + i] = v; moved = true }
  }
  return moved
}
/** a lamp's light drawn with the others' from now (its meshes put into the scene with the first lamp); what takes it out again */
function lampIn(lamp: Lamp, scene: THREE.Scene, eye: () => THREE.Camera) {
  LAMPS.add(lamp)
  if (!LAMP_LIGHT) LAMP_LIGHT = lampLight(scene, eye)
  return () => {
    LAMPS.delete(lamp)
    if (!LAMPS.size && LAMP_LIGHT) { LAMP_LIGHT.off(); LAMP_LIGHT = null }
  }
}
function lampLight(scene: THREE.Scene, eye: () => THREE.Camera) {
  const made = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
    const m = new THREE.InstancedMesh(geo, mat, LAMP_CAP)
    m.name = name
    // (its copies' bounds move with the lamps and turn with the camera: not culled by three's sphere, worked out once; left out when none is
    // in the view by materialNormalize's outOfView. Light, not the lamps: the pointer goes through it)
    m.frustumCulled = false
    m.matrixAutoUpdate = false
    m.raycast = NO_RAY
    m.renderOrder = order
    m.count = 0
    scene.add(m)
    return m
  }
  const halo = made('lamp-halos', LAMP_QUAD, PENDANT_GLOW, 1), bloom = made('lamp-blooms', LAMP_QUAD, PENDANT_BLOOM, 1)
  const pool = made('lamp-pools', PENDANT_POOL_GEO, PENDANT_POOL, 1), ink = made('lamp-inks', LANTERN_GEO, PENDANT_INK_MAT, 0)
  const cord = made('lamp-cords', PENDANT_CORD_GEO, PENDANT_CORD_MAT, 0)
  const meshes = [halo, bloom, pool, ink, cord]
  // (sent again only when a copy's moved or their number's changed; their bounds, which the renderer sorts them by, worked out again then, in
  // place)
  const counted = (m: THREE.InstancedMesh, n: number, moved: boolean) => {
    if (m.count !== n) { m.count = n; moved = true }
    if (moved) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }
  }
  const place = (cam: THREE.Camera) => {
    cam.matrixWorld.decompose(CP, CQ, CS)
    let n = 0, k = 0, mh = false, mb = false, mp = false, mi = false, mc = false
    for (const l of LAMPS) {
      if (n >= LAMP_CAP || !shownIn(l.top, scene)) continue
      l.body.matrixWorld.decompose(LP, LQ, LS)
      const sx = Math.abs(LS.x), sy = Math.abs(LS.y)
      if (setCopy(halo, n, LM.compose(LP, CQ, LS.set(sx * HALO_W, sy * HALO_W, 1)))) mh = true
      if (setCopy(bloom, n, LM.compose(LP, CQ, LS.set(sx * BLOOM_W, sy * BLOOM_W, 1)))) mb = true
      if (setCopy(pool, n, LM.multiplyMatrices(l.top.matrixWorld, l.pool))) mp = true
      n++
      // (faded out of the camera's way: no ink line, no cord)
      if (l.shade.userData.fadeOrig) continue
      if (setCopy(ink, k, LM.multiplyMatrices(l.body.matrixWorld, INK_OUT))) mi = true
      if (setCopy(cord, k, LM.multiplyMatrices(l.top.matrixWorld, l.cord))) mc = true
      k++
    }
    counted(halo, n, mh); counted(bloom, n, mb); counted(pool, n, mp); counted(ink, k, mi); counted(cord, k, mc)
  }
  // (item 1768: hooked in beside the others, kept in through a hot update of one hooked in before it)
  const unhook = hookRender(scene, 'onBeforeRender', (...args) => {
    // (as the eye's own camera draws: not a mirror's, nor a picture of the room drawn from elsewhere, whose draws can come in the middle of
    // the eye's and would leave the halos turned to them)
    if (args[2] === eye()) place(args[2])
  })
  // (in development: the lamps and the drawn copies, for the probes)
  if (import.meta.env.DEV) Object.assign(window, { __lamps: { lamps: LAMPS, meshes } })
  return { meshes, off: () => { unhook(); for (const m of meshes) { m.removeFromParent(); m.dispose() } } }
}
const roomLit = () => (getLights().on ? 1 : 0)
/** a pendant lamp, an oval washi lantern, its band 鱗 or 立涌 (`band` 0 or 1; the owner's: every one the plain lantern again, the round
 * one with 日式烤魚 and the fish taken down) */
export function Pendant({ z, drop, pool, band = 0, hang = 0, light = 0 }: { z: number; drop: number; pool: number; band?: number
  /** how far under the room's top its cord starts (the shelf over the bar's foot, item 450: the lamps hang from it) */
  hang?: number
  /** (item 1965) how far along from it (in the room) its light shines from; null: none of its own (bar's lampLightsAlong: three to a counter, however many the lamps) */
  light?: number | null }) {
  const top = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), shade = useRef<THREE.Mesh>(null)
  // (item 1712: its glow and star to the eye, with the room's lights)
  useFlare(body, FLARE.pendant, roomLit)
  useFrame(() => { PENDANT_PAPER_LIT.value = roomLit() })
  const scene = useThree((s) => s.scene), get = useThree((s) => s.get)
  // (its halo, its bloom, its pool of light on the bar top below (down from the lamp's height) and its ink line drawn with the other lamps',
  // from its place (item 1184, lampLight above); and its cord (item 1270), in the room's scale (ROOM_K) as the lamp is, down from where it
  // hangs to the loop on its lantern)
  useLayoutEffect(() => {
    const t = top.current, b = body.current, s = shade.current
    if (!t || !b || !s) return
    const cord = new THREE.Matrix4().makeScale(ROOM_K, ROOM_K, ROOM_K)
      .multiply(new THREE.Matrix4().makeTranslation(0, -(hang + drop) / 2, 0)).multiply(new THREE.Matrix4().makeScale(1, drop - hang, 1))
    return lampIn({ top: t, body: b, shade: s, pool: new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, pool - WALL_H + 0.004, 0), cord }, scene, () => get().camera)
  }, [pool, drop, hang, scene, get])
  return (
    <group ref={top} position={[0, WALL_H, z]}>
      {/* (item 1096: the lamp, its cord and its glow ROOM_K the size, hung from the room's top as much lower: its pool of light on the bar top
          where it falls, outside it) */}
      <group scale={ROOM_K}>
      {/* (a paper lantern: the oval of ribbed washi, a pale wooden ring at each end, a little ring at the top for the cord; the rings and
          the loop never move: drawn as one. Its cord's drawn with the other lamps' (lampLight, item 1270)) */}
      <StaticBatch plain>
        <group position-y={-drop - 0.13 * LANTERN_K} scale={LANTERN_K}>
          {[LANTERN_END + 0.004, -LANTERN_END - 0.004].map((y) => <mesh key={y} position-y={y} geometry={PENDANT_RING_GEO} material={PENDANT_RING_MAT} />)}
          <mesh position-y={LANTERN_END + 0.028} rotation-x={Math.PI / 2} geometry={PENDANT_LOOP_GEO} material={PENDANT_LOOP_MAT} />
        </group>
      </StaticBatch>
      {/* (a lamp casts no shadow: the moon threw the lit lanterns' onto the floor, well away under them; grown LANTERN_K from its cord's end,
          as its rings (item 1655)) */}
      <group ref={body} position-y={-drop - 0.13 * LANTERN_K} scale={LANTERN_K}>
        <mesh ref={shade} geometry={LANTERN_GEO} material={band ? LANTERN_SHADE_TATEWAKU : LANTERN_SHADE} />
        {/* (its ink line, its halo and by night a wide soft bloom round it are drawn with the other lamps', from here (lampLight); light, not
            the lamp: the pointer goes through them (they took clicks meant for the drinks behind, 3.6 m of bloom there by day too)) */}
        {/* (and its own light, a little under the lantern's middle (item 194)) */}
        {QUALITY.tier !== 'low' && light !== null && <PendantLight y={-0.12} z={light / (ROOM_K * LANTERN_K)} />}
      </group>
      </group>
    </group>
  )
}
