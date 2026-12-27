import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { homeCopy, mergeByMaterial, plainColours } from '@/scene/render/StaticBatch'
import { inkModel } from '@/scene/render/inkHull'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { CARD_OK, PAY_TAP } from '@/game/money/invoice'
import { TAKEOUT_STAND, TILL_CASH, TILL_PREP, TILL_STATE, tipOver } from '@/shops/grill/bar'
import { SHOP } from '@/game/world/shopState'
import { coinsDrawerOpen } from '@/game/money/spareCash'
import { sharedAudio } from '@/scene/interact/sfx'
import { setTip } from '@/scene/interact/hoverTip'
import { keepReady, KEY_STEP_S, runKeys, type FrontBox, type KeyStep, type StandBox } from '@/game/money/spareDrawer'
import { hhmm } from '@/game/world/clock'
import { getClock } from '@/ui/kit/clockStore'
import { PAYING } from './paying'
import { jingleSound } from '@/shops/grill/sounds/coinSound'
import { NO_RAY } from '@/scene/interact/pickable'
import { CASH_X, cashNow, dressCash, spareShape } from './cashModel'
import { boltSound, rattleSound } from './tillSounds'
import { clickStandDrawer, drawerWords, justDragged, KEY_RUN, plugTurn, STAND, wantDrawer } from './standKey'
import { money } from '@/data/currency'

/**
 * The small things on the till's counter, from blender/tilldesk.py: the pen cup, the tablet's invoice printer, the card reader, the service
 * bell, the walnut stand with its drawers, the change tray (カルトン), the carriers' barcode scanner (item 1409) and the cat's stand (a river
 * stone). Each is its own node, shown wherever its group stands it (its own Movable in GuestBar3D); materials made toon, the bell's dome and
 * the steel bits real metal, an ink line round the bigger parts.
 */
const URL = import.meta.env.BASE_URL + 'models/tillDesk.glb'
export type DeskPiece = 'TillPens' | 'TillPrinter' | 'TillCardReader' | 'TillBell' | 'TillMat' | 'TillCatStand' | 'TillTray' | 'TillMoneyTree' | 'TillIngot' | 'TillScanner'
/** how high the cat's stand lifts the cat: the stone's worn-flat top */
export const CAT_STAND_H = 0.166
/** the parts too small or too flat for an ink line: lettering, lights, slots, teeth, keys, cables and holes */
const UNINKED = /(Label|Amount|Prompt|Led|Seam|Slot|Tooth|Vent|Switch|Feed|Lever|Key|Fn|Nfc|Stripe|Screen|Cable|Hole|Clip|Cap|Felt|Band|Floor|Stem|Knob|Slip|Rim|Blades|Ribs|Thanks|Foot|Post|Pull|Box|Sub|Seam|Arrow|Card|Lid|Tear|Catch|Lip|Tassel|ScannerFrame|ScannerGlass|DeskCash|DeskMatLock|DeskMatPlug|DrawerTray)/
const METAL = new Set(['DeskChrome', 'DeskSteel', 'BellGold', 'BellNickel', 'StandBrass', 'IngotGold'])

/**
 * The card reader's LCD, drawn as a real one reads: standing by, it says it's ready and asks for a card (and the time); while a customer pays
 * by card it shows the sale and the amount and asks for their card, and thanks them once it's gone through
 */
const READER = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 320; c.height = 140
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return { c, g: c.getContext('2d')!, t, key: '' }
})()
function drawReader() {
  if (!READER) return
  // (item 1409: what it comes to sent to it as the tablet's touched to settle it, the dishes rung up; gone through as it beeps)
  const paying = TILL_STATE.card && PAYING.u >= PAY_TAP
  // (item 1474: the game's time, as the tablet and the phone by it show it; the computer's own before)
  const hm = hhmm(getClock().minute)
  const stage = !paying ? 'idle' : TILL_STATE.k < CARD_OK ? 'sale' : 'done'
  const key = `${stage}|${TILL_STATE.bill}|${stage === 'idle' ? hm : ''}`
  if (READER.key === key) return
  READER.key = key
  const { g, c } = READER
  g.fillStyle = '#aab3a6'; g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#1c2420'
  g.textBaseline = 'middle'
  const font = (px: number, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`
  if (stage === 'idle') {
    g.font = font(22, 500); g.textAlign = 'left'; g.fillText('MULTI PAY', 14, 22)
    g.textAlign = 'right'; g.fillText(hm, c.width - 14, 22)
    g.textAlign = 'center'; g.font = font(40); g.fillText('READY', c.width / 2, 70)
    g.font = font(20, 500); g.fillText('INSERT / TAP CARD', c.width / 2, 114)
  } else if (stage === 'sale') {
    g.font = font(22); g.textAlign = 'left'; g.fillText('CREDIT  SALE', 14, 22)
    g.textAlign = 'right'; g.font = font(44); g.fillText(money(TILL_STATE.bill), c.width - 14, 72)
    g.textAlign = 'center'; g.font = font(20, 500); g.fillText('INSERT / TAP CARD', c.width / 2, 118)
  } else {
    g.font = font(22); g.textAlign = 'left'; g.fillText('CREDIT  SALE', 14, 22)
    g.textAlign = 'right'; g.font = font(36); g.fillText(money(TILL_STATE.bill), c.width - 14, 64)
    g.textAlign = 'center'; g.font = font(24); g.fillText('APPROVED  THANK YOU', c.width / 2, 112)
  }
  READER.t.needsUpdate = true
}
drawReader()

/**
 * (item 1409) The scanner's window: dark glass, a faint red deep in it as it waits; its criss-cross of red lines lit while a phone's over it, and
 * all of it green a moment once the barcode's read (game/money/invoice's scanAt). A little picture, as the reader's screen: drawn again only as
 * it changes
 */
const SCAN_WINDOW = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return { c, g: c.getContext('2d')!, t, lit: undefined as 'red' | 'green' | null | undefined }
})()
export function scanWindow(lit: 'red' | 'green' | null) {
  if (!SCAN_WINDOW || SCAN_WINDOW.lit === lit) return
  SCAN_WINDOW.lit = lit
  const { g, t } = SCAN_WINDOW, glow = g.createRadialGradient(32, 32, 2, 32, 32, 44)
  for (const [at, c] of (lit === 'green' ? [[0, '#d8ffe0'], [0.45, '#46e070'], [1, '#0b6a2c']] : lit ? [[0, '#ff5a48'], [0.5, '#a41212'], [1, '#2a0507']] : [[0, '#3a0d10'], [0.6, '#190a0d'], [1, '#0c0a0d']]) as [number, string][]) glow.addColorStop(at, c)
  g.fillStyle = glow
  g.fillRect(0, 0, 64, 64)
  // (the lines it reads with, each way across; unlit, where they'd be, hardly seen)
  if (lit !== 'green') {
    g.strokeStyle = lit ? '#ffd2c8' : 'rgba(160, 60, 60, 0.35)'
    g.lineWidth = lit ? 2 : 1
    for (const a of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      const x = Math.cos(a) * 40, y = Math.sin(a) * 40
      for (const o of [-9, 9]) { const ox = -Math.sin(a) * o, oy = Math.cos(a) * o; g.beginPath(); g.moveTo(32 - x + ox, 32 - y + oy); g.lineTo(32 + x + ox, 32 + y + oy); g.stroke() }
    }
  }
  // (the glass's own gleam along its far edge)
  g.fillStyle = 'rgba(255, 255, 255, 0.16)'
  g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 0); g.lineTo(22, 14); g.lineTo(0, 14); g.fill()
  t.needsUpdate = true
}
scanWindow(null)

let pieces: Record<DeskPiece, THREE.Object3D> | null = null
function piecesOf(scene: THREE.Group) {
  if (pieces) return pieces
  const root = scene.clone(true)
  const mats = new Map<THREE.Material, THREE.Material>()
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    let t = mats.get(src)
    if (!t) {
      t = src.name === 'TrayResin'
        // (the change tray's moulded plastic: a charcoal grey, a soft satin sheen as injection-moulded ABS has, nothing like metal)
        ? new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: src.map, metalness: 0, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.45, specularIntensity: 0.5 })
        : METAL.has(src.name)
        ? src.name === 'BellGold' || src.name === 'IngotGold'
          // (the ingot: cast and polished, a deep warm yellow, the gleam broad and soft over its curves, not glinting in spots)
          ? new THREE.MeshPhysicalMaterial({ color: '#e9b43a', metalness: 1, roughness: 0.22, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1.0 })
          : src.name === 'BellNickel'
          // (the service bell: nickel plate, a cool grey, satin rather than mirror)
          ? new THREE.MeshPhysicalMaterial({ color: '#cfd4d9', metalness: 1, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.25, envMapIntensity: 0.95 })
          : new THREE.MeshPhysicalMaterial({ color: src.color.clone(), metalness: 0.9, roughness: src.name === 'DeskChrome' ? 0.12 : 0.3, envMapIntensity: 0.8 })
        : /Cutout/.test(src.name)
        // (the money tree's leaflets: flat cards, each one's oval its picture's alpha, seen from both sides (item 99))
        ? new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map, alphaTest: 0.5, side: THREE.DoubleSide })
        : new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map })
      // (the tray's thanks: a little picture (TrayThanksPrint) on a quad a hair proud of it, its letters the picture's alpha, blended; the
      // printer's label and the money tree's paper (TillDeskPrint) cut out by theirs (alphaTest), not blended, so the room's merge draws the
      // two together (item 574's till region: their alpha's all but on or off, the close shots alike). The tray's gold letters, a few pixels
      // high, came out as specks cut out, and it's alone in its picture: nothing to merge it with)
      if (src.transparent && !/Cutout/.test(src.name)) {
        Object.assign(t, { side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
        if (/TrayThanks/.test(src.name) || /TrayThanks/.test(src.map?.name ?? '')) Object.assign(t, { transparent: true, depthWrite: false })
        else t.alphaTest = 0.5
      }
      mats.set(src, t)
    }
    if (METAL.has(src.name)) reflectStudio(t as THREE.MeshPhysicalMaterial)
    m.material = m.name === 'ReaderScreen' && READER ? new THREE.MeshBasicMaterial({ map: READER.t, toneMapped: false })
      : m.name === 'ScannerGlass' && SCAN_WINDOW ? new THREE.MeshBasicMaterial({ map: SCAN_WINDOW.t, toneMapped: false })
      : t
    m.castShadow = !UNINKED.test(m.name)
    m.receiveShadow = true
  })
  // (not the leaflets' cards: an outline round a card is its square (item 99); their edge is darkened in their picture)
  // (item 1830: the bell's plunger, its knob and its stem, too: it's what a click presses)
  inkModel(root, (m) => (UNINKED.test(m.name) && !/^Bell(Knob|Stem)$/.test(m.name)) || /^TreeLeaf/.test(m.name), { width: 0.0012, weld: true })
  const get = (n: DeskPiece) => { const o = root.getObjectByName(n)!; o.removeFromParent(); return o }
  // (their plain colours one material, the colour on the points; then each piece drawn in as few meshes as its materials allow, all but
  // what moves on its own (the bell's plunger; the stand's drawers, merged round in TillMat): the pens were fifteen draws, the card reader
  // and the printer nine and more)
  plainColours(root)
  pieces = { TillPens: get('TillPens'), TillPrinter: get('TillPrinter'), TillCardReader: get('TillCardReader'), TillBell: get('TillBell'), TillMat: get('TillMat'), TillCatStand: get('TillCatStand'), TillTray: get('TillTray'), TillMoneyTree: get('TillMoneyTree'), TillIngot: get('TillIngot'),
    TillScanner: get('TillScanner') }
  for (const [n, o] of Object.entries(pieces)) if (n !== 'TillMat') mergeByMaterial(o, (q) => /^TillBellPlunger/.test(q.name))
  // (the plunger's own two parts, and their two lines, a draw each)
  const plunger = pieces.TillBell.getObjectByName('TillBellPlunger')
  if (plunger) mergeByMaterial(plunger)
  return pieces
}

export function TillDeskPiece({ name }: { name: DeskPiece }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => piecesOf(gltf.scene)[name], [gltf, name])
  useStudio()
  useFrame(() => { if (name === 'TillCardReader') drawReader() })
  return <primitive object={obj} />
}
useGLTF.preload(URL)

/**
 * a service bell's ring, as a struck brass dome sounds: the hammer's click, then a bright fundamental with the dome's inharmonic partials
 * (each beating a little against a twin a few hertz off), the high ones dying first, the whole ringing on a second and a half
 */
let audio: AudioContext | null = null
function ding() {
  try {
    audio ??= sharedAudio()
    const t = audio.currentTime
    const out = audio.createGain()
    out.gain.value = 0.9
    out.connect(audio.destination)
    // (the click of the hammer on the dome)
    const buf = audio.createBuffer(1, Math.round(audio.sampleRate * 0.012), audio.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
    const n = audio.createBufferSource(), hp = audio.createBiquadFilter(), ng = audio.createGain()
    n.buffer = buf
    hp.type = 'highpass'
    hp.frequency.value = 3000
    ng.gain.value = 0.25
    n.connect(hp).connect(ng).connect(out)
    n.start(t)
    const F = 2480
    for (const [r, g, len] of [[1, 0.06, 1.8], [2.32, 0.03, 1.1], [4.25, 0.018, 0.6], [6.63, 0.01, 0.35], [9.4, 0.005, 0.18]] as [number, number, number][]) {
      for (const det of [0, 3.5]) {
        const o = audio.createOscillator(), v = audio.createGain()
        o.type = 'sine'
        o.frequency.value = F * r + det
        v.gain.setValueAtTime(0.0001, t)
        v.gain.exponentialRampToValueAtTime(g * (det ? 0.6 : 1), t + 0.003)
        v.gain.exponentialRampToValueAtTime(0.0001, t + len)
        o.connect(v).connect(out)
        o.start(t)
        o.stop(t + len + 0.05)
      }
    }
  } catch { /* (no sound to be had) */ }
}

/**
 * The service bell, live: pointed at, its tag; clicked, the plunger goes down and comes back and it rings. Not batched (it moves).
 */
export function TillBellLive({ tip, onRing }: { tip: Record<string, unknown>; onRing?: () => boolean }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const bell = useMemo(() => piecesOf(gltf.scene).TillBell, [gltf])
  useStudio()
  const plunger = useMemo(() => bell.getObjectByName('TillBellPlunger')!, [bell])
  const rest = useRef<number | null>(null)
  const struck = useRef(-1e9)
  useFrame(() => {
    rest.current ??= plunger.position.y
    const t = (performance.now() - struck.current) / 1000
    const d = t < 0.05 ? t / 0.05 : Math.max(0, 1 - (t - 0.05) / 0.12)
    plunger.position.y = rest.current - d * 0.005
  })
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group {...tip} onClick={(e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      if (onRing && !onRing()) return
      struck.current = performance.now()
      ding()
    }}>
      <primitive object={bell} />
    </group>
  )
}

/** a drawer's runners: a soft wooden rumble as it's pulled or pushed, and the knock as it comes home (the bar's drawers make it too; `loud`, a customer's own softer than the player's) */
export function slide(closing: boolean, loud = 1) {
  try {
    audio ??= sharedAudio()
    const t = audio.currentTime
    const len = 0.28
    const buf = audio.createBuffer(1, Math.round(audio.sampleRate * len), audio.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length
      d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(x * 90))
    }
    const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain()
    n.buffer = buf
    f.type = 'lowpass'
    f.frequency.value = 900
    g.gain.value = 0.09 * loud
    n.connect(f).connect(g).connect(audio.destination)
    n.start(t)
    if (closing) {
      const o = audio.createOscillator(), v = audio.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(160, t + len)
      o.frequency.exponentialRampToValueAtTime(70, t + len + 0.08)
      v.gain.setValueAtTime(0.12 * loud, t + len)
      v.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.12)
      o.connect(v).connect(audio.destination)
      o.start(t + len)
      o.stop(t + len + 0.14)
    }
  } catch { /* (no sound to be had) */ }
}

/** (items 1403, 1589) the phone's ringing on the marble under the drawers: whichever's out pushed in (and locked, the key ring hung on its
 * hook again); asked every frame it rings, nothing done once it's so (nor while the ring's in the hand: item 1637) */
export function shutDrawers() { wantDrawer(null) }
/** (item 1978) a drawer's money before any's been put together for it: nothing drawn */
const NO_MONEY = new THREE.MeshBasicMaterial({ visible: false })
/** (item 1978, the owner's 「備用金(左-紙鈔)為5萬台幣、備用金(右-零錢)為1萬台幣」「每當切換幣值時它是會變動的」) what's in the stand's drawer `k` as the till has it counted
 * (TILL_CASH.spare), in the currency shown: put together again only as it's changed, a trip's coins out of it or another currency picked (the money before left till
 * the new one's file is here) */
function fill(k: 0 | 1, m: THREE.Mesh) {
  const set = cashNow(), held = k ? TILL_CASH.spare?.coins : TILL_CASH.spare?.notes
  if (set && held?.cur === set.cur) dressCash(m, set, held, (s) => spareShape(s, k, held))
}
/** how far a drawer comes out at its fullest (the till's metres, along its own +z), and how near in it's taken as home for its bolt to go across */
const DRAWER_OUT = 0.2, HOME_AT = 0.02
/** the plug's turn locked: a quarter, lying (the model's made upright, open) */
const LYING = -Math.PI / 2
const LOCK_HIT = new THREE.BoxGeometry(0.026, 0.028, 0.006), LOCK_HIT_MAT = new THREE.MeshBasicMaterial()
/** (item 1637) a locked drawer clicked: tugged against its bolt, twice, this far out (the till's metres) over this long (ms) */
const RATTLE_Z = 0.003, RATTLE_MS = 260
const AT = new THREE.Vector3()

/**
 * The walnut stand, live: its two drawers, both full of the shop's spare money (item 1399; item 1978, till/cashModel's spareShape: the left one notes in
 * a tray, the right one coins in theirs, each drawn only while its drawer's out at all), and both locked as the shop's left (item 1589). The one key that opens
 * them both is on the owner's key ring on the stand's side (till/TillKeys): dragged there and touched to a drawer's lock (item 1637), it goes
 * in and turns it (the plug upright: open), and the drawer slides out toward the cashier; clicked, an open drawer slides back in, the key
 * turns it locked (the plug lying) and the ring goes back to its hook. A locked drawer clicked no longer sends for the key (item 1637): it's
 * only tugged against its bolt, and says the ring's to be brought to it. One key, one drawer open at a time. The steps and their timing are
 * game/money/spareDrawer's, the run shared (./standKey) with whoever else opens them (the cashier, item 1503, has the key fetched). Named by
 * the pointer; not batched (the drawers move); no clicks in edit mode.
 */
export function TillMatLive({ editing }: { editing: () => boolean }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const mat = useMemo(() => {
    const m = piecesOf(gltf.scene).TillMat
    // (the stand itself, which never moves, folded into a mesh or two per material (its ink lines too); the two drawers, which slide out,
    // left as they are, but each folded the same way within itself, all but its lock and its money (item 1399))
    if (!m.userData.folded) {
      // (item 1637) each drawer's pull and its posts as made, in the stand's frame, before they're folded into the drawer: the key in the hand
      // keeps in front of them
      m.updateWorldMatrix(true, true)
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), rel = new THREE.Matrix4(), one = new THREE.Box3()
      m.userData.pulls = [0, 1].map((k): FrontBox => {
        const b = new THREE.Box3()
        m.getObjectByName(`DeskMatDrawer${k}`)!.traverse((o) => {
          const q = o as THREE.Mesh
          if (!q.isMesh || !/(Pull|Post)/.test(q.name)) return
          if (!q.geometry.boundingBox) q.geometry.computeBoundingBox()
          b.union(one.copy(q.geometry.boundingBox!).applyMatrix4(rel.multiplyMatrices(inv, q.matrixWorld)))
        })
        return { x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z: b.max.z }
      })
      mergeByMaterial(m, (o) => /^DeskMatDrawer/.test(o.name))
      for (const k of [0, 1]) {
        const d = m.getObjectByName(`DeskMatDrawer${k}`)!, lock = m.getObjectByName(`DeskMatLock${k}`)!
        // (its money beside it, moved with it, not in it: the drawer pointed at glows, and the money in it is still seen as it is, not washed out)
        // (item 1978: its tray and what's left in it, put together of the currency shown as it's pulled out (`fill`, below); the pointer goes through it
        // to the drawer it's in)
        const money = new THREE.Mesh(new THREE.BufferGeometry(), NO_MONEY)
        money.name = `DeskCash${k}`
        money.position.x = CASH_X[k]
        money.raycast = NO_RAY
        money.receiveShadow = true
        money.visible = false
        m.add(money)
        mergeByMaterial(d, (o) => /^DeskMatLock/.test(o.name))
        // (the lock's a thumbnail across: an unseen box over it takes the pointer, a little bigger)
        const hit = new THREE.Mesh(LOCK_HIT, LOCK_HIT_MAT)
        hit.visible = false
        hit.position.z = 0.003
        lock.add(hit)
        // (its plug lying: locked, as the drawers rest)
        m.getObjectByName(`DeskMatPlug${k}`)!.rotation.z = LYING
      }
      m.userData.folded = true
    }
    return m
  }, [gltf])
  const drawers = useMemo(() => [0, 1].map((k) => mat.getObjectByName(`DeskMatDrawer${k}`)!), [mat])
  const locks = useMemo(() => [0, 1].map((k) => mat.getObjectByName(`DeskMatLock${k}`)!), [mat])
  const plugs = useMemo(() => [0, 1].map((k) => mat.getObjectByName(`DeskMatPlug${k}`)!), [mat])
  const cash = useMemo(() => [0, 1].map((k) => mat.getObjectByName(`DeskCash${k}`) as THREE.Mesh), [mat])
  // (both shut and locked and not pointed at, drawn as one: a draw a material, not six a drawer; pointed at, each its own, its glow on it)
  const home = useMemo(() => (mat.userData.home ??= homeCopy(mat, drawers.filter(Boolean))) as ReturnType<typeof homeCopy>, [mat, drawers])
  // (item 1589) the stand's box in its own frame, its drawers in (their pulls are its front): what the key's way goes round
  const box = useMemo<StandBox>(() => {
    mat.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(mat.matrixWorld).invert(), b = new THREE.Box3(), one = new THREE.Box3(), rel = new THREE.Matrix4()
    mat.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || m.geometry === LOCK_HIT) return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      b.union(one.copy(m.geometry.boundingBox!).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)))
    })
    return { x0: b.min.x, x1: b.max.x, y1: b.max.y, z0: b.min.z, z1: b.max.z }
  }, [mat])
  // (the key ring finds them here, as they are while the stand's in the room)
  useEffect(() => {
    STAND.mat = mat
    STAND.box = box
    STAND.locks = locks
    STAND.plugs = plugs
    STAND.pulls = (mat.userData.pulls as FrontBox[] | undefined) ?? []
    return () => { if (STAND.mat === mat) { STAND.mat = null; STAND.box = null; STAND.locks = [null, null]; STAND.plugs = [null, null]; STAND.pulls = [] } }
  }, [mat, box, locks, plugs])
  /** how far out each is (0 to 1), and how far its plug's turned (1 lying, locked; 0 upright, open) */
  const at = useRef([0, 0]), turn = useRef([1, 1])
  /** what of it the pointer's on: 0 or 1 a drawer, 2 or 3 its lock, -1 neither (a ref, not state: one pointer move reaches the group once per mesh it
   * crosses, and each must see the last one's change); and the words last put up for it */
  const hover = useRef(-1), said = useRef<object | null>(null)
  /** the step being done when last seen (its turn's sound once, as it's begun) */
  const last = useRef<KeyStep | null>(null)
  /** (item 1637) when each was last tugged against its bolt, locked (ms) */
  const rattle = useRef([-1e9, -1e9])
  /** (item 1167) whether a drawer's home for the copy: in, locked, its plug at rest, not pointed at (made once, asked every frame); (item 1637)
   * nor its lock lit by the key brought near it, nor tugged just now */
  const drawerHome = useMemo(() => (k: number) => hover.current % 2 !== k && STAND.near !== k && at.current[k] === 0 && turn.current[k] === 1
    && performance.now() - rattle.current[k] > RATTLE_MS, [])
  /** whether drawer k's in far enough for its bolt to go across (the run waits for it to lock) */
  const homeOf = useMemo(() => (k: 0 | 1) => at.current[k] < HOME_AT, [])
  useFrame((_, dt) => {
    const r = KEY_RUN
    // (item 1639, the owner's 「開店時掌櫃會拿鑰匙來開右邊的，下班後會鎖回去」: the coins' drawer kept unlocked with the key in it while the
    // cashier's in her chair, from getting the till ready till the shop's shut (game/money/spareCash's coinsDrawerOpen); locked again as she's
    // off)
    const sat = performance.now() - TAKEOUT_STAND.cashierAt < 1500
    keepReady(r, coinsDrawerOpen(sat, { prepping: TILL_PREP.on, open: SHOP.open, closing: SHOP.closing }) ? 1 : null)
    // (her trips for change (bar's payIn, TILL_CASH.trips: 1 the coins', 0 the notes' 「大鈔不夠用才會再打開左邊，但會馬上鎖回去」): made by her
    // own hands as she's free (item 1503, till/spareHands, which also has the drawer wanted open); let go of with her away from the till)
    const trips = TILL_CASH.trips ?? (TILL_CASH.trips = [])
    if (!sat && trips.length) trips.length = 0
    const began = runKeys(r, dt, homeOf)
    // (a drawer pulled or pushed: its runners, and its coins heard shifting)
    if (began && (began.do === 'pull' || began.do === 'push')) {
      const k = began.drawer, p = drawers[k].getWorldPosition(AT)
      slide(began.do === 'push')
      if (k === 1) jingleSound(p, began.do === 'pull' ? 7 : 4, 0.34, 0.4, 3700)
    }
    // (a turn begun: the plug's click, and the bolt going back or across)
    const s = r.step
    if (s !== last.current) {
      last.current = s
      if (s && (s.do === 'unlock' || s.do === 'lock')) boltSound(plugs[s.drawer].getWorldPosition(AT), s.do === 'lock')
    }
    for (let k = 0; k < 2; k++) {
      const d = r.now.drawers[k], want = d.out ? 1 : 0
      at.current[k] += (want - at.current[k]) * Math.min(1, dt * 7)
      if (!want && at.current[k] < 1e-4) at.current[k] = 0
      // (turned as its step has it, with its key in it; otherwise as it's left)
      turn.current[k] = s && s.drawer === k && (s.do === 'unlock' || s.do === 'lock')
        ? (s.do === 'unlock' ? plugTurn(1, 0, r.t / KEY_STEP_S.unlock) : plugTurn(0, 1, r.t / KEY_STEP_S.lock))
        : d.locked ? 1 : 0
      plugs[k].rotation.z = turn.current[k] * LYING
      // (out along the drawer's own +z, toward the cashier, about two thirds of its depth; tugged against its bolt, a hair out and back twice)
      const rt = (performance.now() - rattle.current[k]) / RATTLE_MS
      drawers[k].position.z = at.current[k] * DRAWER_OUT + (rt < 1 ? RATTLE_Z * Math.abs(Math.sin(rt * 2 * Math.PI)) * (1 - rt) : 0)
      STAND.out[k] = at.current[k]
      cash[k].position.z = drawers[k].position.z
      const seen = at.current[k] > 0.002
      if (seen) fill(k as 0 | 1, cash[k])
      if (cash[k].visible !== seen) cash[k].visible = seen
    }
    // (item 1167: each drawer on its own, the one pulled or pointed at by itself, the other still in the copy)
    home.homeEach(drawerHome)
    // (the key, where its step has it, now the drawers and the plugs are where they are this frame)
    STAND.pose?.(dt)
    // (pointed at: what's said of it as things now are, put up again only as that changes)
    if (hover.current >= 0) {
      const w = drawerWords((hover.current % 2) as 0 | 1, hover.current > 1 ? 'lock' : 'drawer')
      if (w !== said.current) { said.current = w; setTip(w) }
    }
  })
  // (which drawer, or which one's lock, if any, the pointer's on: the hit mesh's ancestors)
  const which = (o: THREE.Object3D | undefined) => {
    let lock = 0
    for (let p = o ?? null; p; p = p.parent) {
      if (locks.includes(p)) lock = 2
      const k = Math.max(drawers.indexOf(p), cash.indexOf(p as THREE.Mesh))
      if (k >= 0) return k + lock
    }
    return -1
  }
  type Ev = ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>
  // (only what's nearest under the pointer counts: a ray through the stand's top or face would still reach a drawer's hidden box inside)
  const nearest = (e: Ev) => which(e.intersections?.[0]?.object ?? e.object)
  type Tip = { onPointerOver: (e: Ev) => void; onPointerOut: (e: Ev) => void }
  // (the glow and the name go to the drawer itself, or its lock, not the whole stand: the event passed on as if it were its own)
  const asPart = (e: Ev, h: number) => ({ ...e, eventObject: h > 1 ? locks[h - 2] : drawers[h], stopPropagation: () => e.stopPropagation() }) as unknown as Ev
  const say = (e: Ev, h: number, over: boolean) => {
    const w = drawerWords((h % 2) as 0 | 1, h > 1 ? 'lock' : 'drawer'), t = tipOver(w.title, w.hint) as unknown as Tip
    said.current = over ? w : null
    ;(over ? t.onPointerOver : t.onPointerOut)(asPart(e, h))
  }
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group
      onPointerMove={(e: Ev) => {
        const h = editing() ? -1 : nearest(e)
        if (h >= 0) e.stopPropagation()
        if (h !== hover.current) {
          if (hover.current >= 0) say(e, hover.current, false)
          if (h >= 0) say(e, h, true)
          hover.current = h
        }
      }}
      onPointerOut={(e: Ev) => { if (hover.current >= 0) say(e, hover.current, false); hover.current = -1 }}
      onClick={(e: Ev) => {
        const h = nearest(e)
        if (h < 0 || editing()) return
        e.stopPropagation()
        // (item 1637: the key ring let go over it isn't a click on it)
        if (justDragged()) return
        // (item 1637) open (or opening): shut and locked again, the ring back on its hook (a step at a time, useFrame above); locked, its key
        // isn't sent for any more: it's tugged against its bolt, and the owner's key ring's to be brought to its lock
        const k = (h % 2) as 0 | 1
        if (clickStandDrawer(k) === 'locked') {
          rattle.current[k] = performance.now()
          rattleSound(drawers[k].getWorldPosition(AT))
        }
        const w = drawerWords(k, h > 1 ? 'lock' : 'drawer')
        said.current = w
        setTip(w)
      }}>
      <primitive object={mat} />
    </group>
  )
}
