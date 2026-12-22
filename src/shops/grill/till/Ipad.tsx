import { useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { plainColours, mergeByMaterial } from '@/scene/render/StaticBatch'
import { asPainted } from '@/scene/render/textureCap'
import { CARD_OK, CARD_TAP, carrierCode, CARRIER, PAY_TAP, rungLines } from '@/game/money/invoice'
import { TILL_STATE, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import type { Lang } from '@/data/i18n'
import { sharedAudio } from '@/scene/interact/sfx'
import { getClock } from '@/ui/kit/clockStore'
import { PAYING } from './paying'
import { drawCardSale, drawLock, drawLockTime, drawPos, drawStatus, H, minuteRows, orderTotal, posHit, rowsOnTexture, TILL_APP, W, type CardStep } from './posArt'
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
 * The tablet as the owner works it, by touching its screen (the app itself, how it looks and where each thing on it is, in till/posArt): asleep
 * it wakes at a touch; awake, the category tabs choose what's shown, a menu card adds one of it to the order, a line of the order takes one off
 * (its stepper's + one more), the payment's segments choose how it's paid, 会計する settles it (a sheet with the total, then a fresh order),
 * and a touch on the home bar (or a minute untouched) puts it back to sleep
 */
const POS = { awakeUntil: 0, tab: 0, order: new Map<string, number>(), method: 0, paid: 0, paidAt: -1e9, seq: 42, rev: 0 }
/** how far on a card's sale is (item 1409, till/paying, game/money/invoice): its dishes rung up, the card wanted, gone through, its invoice */
const cardStep = (): CardStep => (PAYING.u < PAY_TAP ? 'ring' : TILL_STATE.k < CARD_OK ? 'card' : TILL_STATE.k < CARD_TAP ? 'ok' : PAYING.carrier ? 'saved' : PAYING.paper ? 'print' : 'none')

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
/**
 * (item 1571) the rows the minute's turn drew again, copied out of the picture into a canvas of their own and sent onto the card's copy of it
 * alone (WebGLRenderer.copyTextureToTexture: from a texture never drawn with, so it's sent from the canvas). Seen near (zoomed in by the
 * till), the whole picture, 1024 by 768, was sent again as each game minute turned, twice a second at x2: seven times in a second and a half
 * in one view, where the longest uploads took 8 to 13 ms (tests/e2e/_zoom1571.mjs's CPU profile); the status bar's 29 rows are 4% of it, the
 * lock screen's band 42%
 */
const ROWS = (() => {
  if (!SCREEN) return null
  const c = document.createElement('canvas')
  c.width = W
  c.height = 1
  return { c, g: c.getContext('2d')!, t: new THREE.Texture(c), at: new THREE.Vector2() }
})()
/** the picture's rows from `y`, `h` of them, as it's drawn now, onto the card's copy of it */
function sendRows(gl: THREE.WebGLRenderer, y: number, h: number) {
  if (!SCREEN || !ROWS) return
  // (made another height, the canvas is cleared: it's drawn into whole each time)
  if (ROWS.c.height !== h) ROWS.c.height = h
  ROWS.g.drawImage(SCREEN.c, 0, y, W, h, 0, 0, W, h)
  ROWS.at.set(0, rowsOnTexture(y, h, H, SCREEN.t.flipY))
  gl.copyTextureToTexture(ROWS.t, SCREEN.t, null, ROWS.at)
}
function drawScreen(mode: 'idle' | 'queue' | 'card', bill: number, queue: number, lang: Lang = 'zh', gl?: THREE.WebGLRenderer) {
  if (!SCREEN || !TILL_APP) return
  const step = mode === 'card' ? cardStep() : '', rung = step === 'ring' ? rungLines(PAYING.u, TILL_STATE.parts.length) : TILL_STATE.parts.length, read = PAYING.carrier && PAYING.u >= CARRIER.read
  // (settled just now: the sheet with what was paid, for a moment)
  const paid = performance.now() - POS.paidAt < 2200
  const key = step ? `card|${bill}|${TILL_STATE.payer}|${step}|${rung}|${read}|${lang}` : `${mode}|${bill}|${queue}|${POS.rev}|${paid}`
  // (item 1474: and the game's minute on it)
  const c = getClock(), minute = Math.floor(c.minute), day = Math.floor(c.day)
  if (SCREEN.key === key && SCREEN.minute === minute && SCREEN.day === day) return
  SCREEN.minute = minute
  SCREEN.day = day
  const g = SCREEN.g
  if (SCREEN.key === key) {
    // (only the minute's turned: the time and the date drawn again alone, not the whole picture; dimmed if a sheet's up)
    if (mode === 'idle') drawLockTime(g, c)
    else drawStatus(g, c, step ? step !== 'ring' : paid)
    // (item 1571: and those rows alone sent; with no renderer to hand, the whole picture. (item 1833) And whole where the card's copy is a
    // smaller one (a Mac, a machine below the best level: 512 across): rows as wide as it's painted don't fit it, the card refused them every
    // time and the tablet's clock stood still)
    if (gl && asPainted(SCREEN.t, SCREEN.c)) sendRows(gl, ...minuteRows(mode === 'idle'))
    else SCREEN.t.needsUpdate = true
    return
  }
  SCREEN.key = key
  SCREEN.mode = mode
  // (asleep: the lock screen; a card being taken: its sale; else the order screen, the queue's count on its header)
  if (mode === 'idle') drawLock(g, c)
  else if (step) {
    const { parts, items, payer } = TILL_STATE
    drawCardSale(g, c, lang, step, { parts, items, bill, payer, rung, read, carrier: read ? carrierCode(payer) : '' })
  } else drawPos(g, POS, c, queue, paid)
  SCREEN.t.needsUpdate = true
}
drawScreen('idle', 0, 0)

/** a touch on the screen, at (x, y) in the screen's pixels: what's under it (till/posArt's posHit, the same measures it's drawn with) */
function touch(x: number, y: number) {
  const now = performance.now()
  const awake = now < POS.awakeUntil || TILL_STATE.tablet
  POS.awakeUntil = now + 60000
  POS.rev++
  if (!awake || now - POS.paidAt < 2200) return
  const t = posHit(x, y, POS)
  if (!t) return
  if (t.to === 'home') POS.awakeUntil = 0
  else if (t.to === 'tab') POS.tab = t.tab
  else if (t.to === 'method') POS.method = t.method
  else if (t.to === 'add') POS.order.set(t.name, (POS.order.get(t.name) ?? 0) + 1)
  else if (t.to === 'less') {
    const n = (POS.order.get(t.name) ?? 0) - 1
    if (n > 0) POS.order.set(t.name, n)
    else POS.order.delete(t.name)
  } else {
    const total = orderTotal(POS.order)
    if (total > 0) { POS.paid = total; POS.paidAt = now; POS.order.clear(); POS.seq++ }
  }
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
      // (item 1833: drawn pulled toward the eye: it stands a tenth of a millimetre off the glass, and from afar the depth's own steps are coarser than
      // that: the black glass came through it in stripes, and hid most of it as it's drawn with the room's others (scene/render/picturePool))
      s.material = new THREE.MeshBasicMaterial({ map: SCREEN?.t ?? null, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 })
      // (and the glare on its glass, a hair in front, pulled that much more)
      const glare = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: GLARE, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 }))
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
  useFrame(({ camera, size, gl }) => {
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
    drawScreen(mode, TILL_STATE.bill, TILL_STATE.tablet ? TILL_STATE.queue : 0, lang, gl)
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
