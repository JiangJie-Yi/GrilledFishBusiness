import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { clearInkShape, inkModel } from '@/scene/render/inkHull'
import { HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { paused, tick } from '@/scene/kit/speed'
import { SUPPLIES } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { BIN_MOST, SLEEVE, TUBE_LOW, TUBE_MOST, binDue, binEmptied, binLevel, binRoom, feedSleeve } from '@/game/service/paperCups'
import { CUPS } from '@/game/stock/cupStock'
import { stackDrop } from '@/game/guests/waterErrand'
import { binBagSound, cupTossSound, sleeveFeedSound, stackDropSound } from '@/shops/grill/sounds/paperCupSound'
import { LOOSE } from './looseCupState'
import { useModel } from './meters'
import { HELD_CUP, PAPER_CUPS, setPaperCups } from './paperCupState'
import { JUG_BACK, JUG_FRONT, JUG_INK } from './waterJugLook'
import { WATER_PIC_MAT } from './waterPic'
import { CUP_SCALE, useJugShapes } from './waterDispenser'

/**
 * (item 1792, the owner's 「飲水機細節再多一些，然後杯子要像台灣小吃那樣，從牆壁上取。」) The water dispenser's paper cups, as a Taiwanese
 * 小吃店 has them: a clear tube on the wall to the dispenser's left, over its bin (to its right till item 1808, the owner's 「紙杯架位移」), the cups in it mouth down and nested, the bottom one's rim
 * on the grey collar's lip at its foot (game/service/paperCups: how many there are). A customer up for water (GuestBar3D's 'water' errand,
 * game/guests/waterErrand) puts a hand up to its foot and tugs the bottom one out (PAPER_CUPS.slide: it gives a little, then comes free), and
 * the rest drop onto the lip a step and settle (stackDrop); fills it at the taps; drinks it there and drops it in the bin beside the
 * dispenser, or takes it back to their place. The stock keeper (guestbar/stocker) lifts the tube's cap and feeds a new sleeve in at its top
 * once there's room for a whole one, and takes the bin's bag back to the stock room's recycling once it's full enough; with nobody hired, a
 * click does either. blender/cuptube.py makes them (cupTube.glb, metres; drawn at the room's own, CUP_SCALE).
 */
const TUBE_URL = import.meta.env.BASE_URL + 'models/cupTube.glb'
useGLTF.preload(TUBE_URL)
/** (blender/cuptube.py) a cup's height and the step between two nested ones; the bottom cup's rim where it rests on the collar's lip, the
 * tube's axis out from the wall, its top; a sleeve's length */
export const CUP_H = 0.082
const STEP = 0.007, RIM_Y = 0.016, TUBE_Z = 0.061, TUBE_Y1 = 0.299, SLEEVE_LEN = (SLEEVE - 1) * STEP + CUP_H
/** (the same) half a sleeve's length (the stock keeper's hands on it, guestbar/stocker) */
export const SLEEVE_HALF = SLEEVE_LEN / 2
/** (the same) the bin's height (its bag's in the stock keeper's hands that long); its heap's top's foot at rest, and how far up it's raised
 * full (to 4 cm under the rim) */
export const CUP_BIN_H = 0.36
const BIN_H = CUP_BIN_H, HEAP_Y = 0.032, HEAP_RISE = BIN_H - 0.04 - (HEAP_Y + 0.03)
/**
 * Where a customer stands to the tube and to the bin under it (the one place), in each one's frame. Item 1808: they're in the gap between the
 * drinks fridge's side and the dispenser, 21 cm wide, and a customer's 50: square before it, their left side was 6 to 17 cm into the fridge.
 * Stood before the dispenser instead, turned 55° aside (`cup-turn`, `bin-turn`: what they face), the right hand into the gap by way of before it
 * (`cup-via`, `bin-via`: clear of the drip tray's corner). Item 1878: the dispenser and the bin 0.132 further out from the wall, the tube on it
 * still: its marks that much further out from it.
 */
export const TUBE_STAND: [number, number, number] = [0.28, 0, 1.059], BIN_STAND: [number, number, number] = [0.28, 0, 0.629]
const TUBE_TURN: [number, number, number] = [-0.266, 0, 0.677], BIN_TURN: [number, number, number] = [-0.266, 0, 0.247]
const TUBE_VIA: [number, number, number] = [0.033, -0.437, 0.632], BIN_VIA: [number, number, number] = [0.033, 0.613, 0.269]
/** how far out from the tube's axis a hand takes the bottom cup by its rim (item 1808: on the axis itself, it was 1.6 cm into the wall) */
const LIP_OUT = 0.027
/** where the stock keeper stands to them, in each one's frame (item 1808: square before each he was 13 cm into the fridge's side, bent to the bin
 * his head in the dispenser's too): to the tube before the dispenser's left, leant in and up on his toes, both hands into the gap; to the bin a
 * step further out and to its right, bent to it before the dispenser, its bag coming straight out of the gap to his side by the fridge */
export const TUBE_KEEP: [number, number, number] = [0.284, 0, 0.952], BIN_KEEP: [number, number, number] = [0.367, 0, 0.735]
/** (the stock keeper's sleeve) its middle over the tube's top as it's let go into it, and how long the cups take to slide down (s) */
export const SLEEVE_START = TUBE_Y1 + SLEEVE_LEN / 2 - 0.03
/** the tube's cap: its middle (its skirt's), and how far up and out it's lifted off (its frame's metres) */
const CAP_Y = TUBE_Y1 + 0.003, CAP_UP = 0.09, CAP_OUT = 0.12, CAP_SIDE = -0.06
/** a cup dropped into the bin: how long it falls at most (s) */
const FALL_S = 0.45
/** a pull not told for so long (ms: the customer taken off it) is let go of, the cup back up in the tube; not while the game's paused
 * (developer mode during business: nobody's telling it anything then, the cup held where it was) */
const SLIDE_STALE = 300

/** the paper's look (the cups, the bin's heap: their picture and its relief) and the stack's (its rims repeated: one a step), and the tube's
 * own copy of that, its repeats as many as the cups in it; given the model's pictures once it's loaded (cupLooks) */
const toon = (name: string) => { const m = new THREE.MeshToonMaterial({ color: '#ffffff' }); m.name = name; return m }
export const PAPER_MAT = toon('PaperCupPaper')
export const STACK_MAT = toon('PaperCupStack')
const TUBE_STACK_MAT = toon('PaperCupStackTube')
/** (blender/cuptube.py) the inside of a cup: its floor's and its lip's heights, its radius at each (a straight taper between them) */
const IN_Y0 = 0.007, IN_Y1 = 0.0832, IN_R0 = 0.0251, IN_R1 = 0.0366
/** how far up the inside the water stands: in one only just begun, in a full one (a finger's breadth under the lip) */
const WET_LOW = 0.08, WET_FULL = 0.8
/** (item 1877) how high the water stands in a cup `full` of it (its own metres over its foot; past 1, on up to its brim), and its radius there */
export const wetAt = (full: number) => IN_Y0 + (IN_Y1 - IN_Y0) * (WET_LOW + (WET_FULL - WET_LOW) * Math.min(1.2, full))
/** the water's surface in a cup: as many-sided as the cup (twelve, its corners in line with the cup's), a unit across its radius, filled in
 * rungs across it (no fan from its middle); looked down on */
const WET_GEO = (() => {
  const n = 12, pos: number[] = [], uv: number[] = [], up: number[] = [], index: number[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a)
    pos.push(x, 0, z); uv.push(0.5 + x / 2, 0.5 - z / 2); up.push(0, 1, 0)
  }
  index.push(0, n - 1, 1)
  for (let i = 1; i < n / 2 - 1; i++) index.push(i, n - i, i + 1, i + 1, n - i, n - i - 1)
  index.push(n / 2 - 1, n / 2 + 1, n / 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
})()
/** its look, painted: the paper's floor pale blue through it, deeper by the wall, its edge a bright line drawn up the paper, the shop's light
 * on it (two slanted panes at one side, a thin crescent at the other) */
const WET_MAT = (() => {
  const m = toon('PaperCupWater')
  if (typeof document === 'undefined') return m
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const deep = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  deep.addColorStop(0, '#d6edf6')
  deep.addColorStop(0.55, '#b7deee')
  deep.addColorStop(0.92, '#83bfd9')
  g.fillStyle = deep
  g.fillRect(0, 0, 128, 128)
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3
  g.beginPath(); g.arc(64, 64, 57, 0, Math.PI * 2); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.92)'
  for (const [x, w, h] of [[36, 13, 30], [54, 6, 24]] as const) {
    g.beginPath(); g.moveTo(x, 30); g.lineTo(x + w, 27); g.lineTo(x + w - 5, 27 + h); g.lineTo(x - 5, 30 + h); g.closePath(); g.fill()
  }
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; g.lineCap = 'round'
  g.beginPath(); g.arc(64, 64, 43, 0.1 * Math.PI, 0.38 * Math.PI); g.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  m.map = tex
  return m
})()
// (drawn first mid-business, in a customer's hand: its picture up on the card with the page's loading)
if (typeof document !== 'undefined') warmLater(new THREE.Mesh(WET_GEO, WET_MAT))
export type CupLooks = { cup: THREE.BufferGeometry; stack: THREE.BufferGeometry; sleeve: THREE.BufferGeometry }
let LOOKS: CupLooks | null = null
/** the cup's, the stack's and the sleeve's shapes out of the loaded model (once; the materials given their pictures then), or null: no model */
function cupLooks(scene: THREE.Object3D): CupLooks | null {
  if (LOOKS) return LOOKS
  const cup = scene.getObjectByName('PaperCup') as THREE.Mesh | undefined, stack = scene.getObjectByName('CupStack') as THREE.Mesh | undefined
  const sleeve = scene.getObjectByName('CupSleeve') as THREE.Mesh | undefined
  if (!cup?.isMesh || !stack?.isMesh || !sleeve?.isMesh) return null
  const paper = cup.material as THREE.MeshStandardMaterial, rims = stack.material as THREE.MeshStandardMaterial
  PAPER_MAT.map = paper.map
  PAPER_MAT.normalMap = paper.normalMap
  if (paper.normalMap) PAPER_MAT.normalScale.copy(paper.normalScale)
  for (const m of [STACK_MAT, TUBE_STACK_MAT]) {
    // (the tube's its own copy of the picture (the same pixels, one upload): its repeats changed as cups go)
    const map = rims.map ? (m === STACK_MAT ? rims.map : rims.map.clone()) : null
    if (map) { map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true }
    m.map = map
  }
  for (const m of [PAPER_MAT, STACK_MAT, TUBE_STACK_MAT]) m.needsUpdate = true
  LOOKS = { cup: cup.geometry, stack: stack.geometry, sleeve: sleeve.geometry }
  return LOOKS
}
export function useCupLooks() {
  const gltf = useGLTF(TUBE_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => cupLooks(gltf.scene), [gltf])
}
const noHit = () => {}

/** what the tube says pointed at: how many are in it and the spare sleeves; low, a click feeds one (or there's none to); the stock keeper at it */
function tubeSays() {
  const c = PAPER_CUPS.cups, spares = SUPPLIES.has(CUPS)
  const lines = [`杯管裡 ${c.tube} / ${TUBE_MOST} 個${spares >= 0 ? `・備用 ${spares} 條` : ''}`]
  if (PAPER_CUPS.doing === 'feed') lines.push('倉儲正在補紙杯')
  else if (c.tube <= TUBE_LOW) lines.push(`${c.tube === 0 ? '沒杯子了' : '快用完了'}・${spares === 0 ? '沒有備用紙杯：到庫存補貨' : '點一下補一條'}`)
  else if (c.tube > 0) lines.push('按住往下拖：抽一個紙杯')
  lines.push('客人從下面抽一個，喝完丟下面的回收桶')
  return lines.join('｜')
}
const canFeed = () => PAPER_CUPS.cups.tube <= TUBE_LOW && !PAPER_CUPS.doing && SUPPLIES.has(CUPS) > 0
const AT = new THREE.Vector3()
/** a sleeve fed in at a click (nobody to do it, or the player first): the cups in, the stack settling, the sleeve's sound */
function feedNow() {
  if (!canFeed() || !SUPPLIES.take(CUPS, 1)) return false
  setPaperCups(feedSleeve(PAPER_CUPS.cups))
  PAPER_CUPS.feeds++
  PAPER_CUPS.drops++
  if (PAPER_CUPS.tube) sleeveFeedSound(PAPER_CUPS.tube.getWorldPosition(AT))
  return true
}
/** what the bin says pointed at: how many are in it; full, the customers take theirs back to their places; a click empties it */
function binSays() {
  const c = PAPER_CUPS.cups
  const lines = [`紙杯 ${c.bin} / ${BIN_MOST} 個`]
  if (PAPER_CUPS.doing === 'empty') lines.push('倉儲正在收')
  else if (!binRoom(c)) lines.push('滿了：客人會把杯子帶回座位')
  else if (binDue(c)) lines.push('快滿了：倉儲會來收')
  if (c.bin > 0 && !PAPER_CUPS.doing) lines.push('點一下把袋子拿去倉庫回收')
  lines.push('只喝過水的紙杯，資源回收')
  return lines.join('｜')
}
const canEmpty = () => PAPER_CUPS.cups.bin > 0 && !PAPER_CUPS.doing
function emptyNow() {
  if (!canEmpty()) return false
  setPaperCups(binEmptied(PAPER_CUPS.cups))
  if (PAPER_CUPS.bin) binBagSound(PAPER_CUPS.bin.getWorldPosition(AT))
  return true
}
type Ev = { stopPropagation: () => void; eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event; button?: number }
const saysOf = (title: string, says: () => string, can: () => boolean, act: () => boolean, press?: (e: Ev & { clientX?: number; clientY?: number }) => void) => {
  const tip = () => setTip({ title, hint: says() })
  return {
    onPointerOver: (e: Ev) => {
      e.stopPropagation()
      if (HOVER.paused) return
      aimTip(e)
      tip()
      if (getEdit().on) return
      if (can()) document.body.style.cursor = 'pointer'
      else if (press && PAPER_CUPS.cups.tube > 0) document.body.style.cursor = 'grab'
    },
    onPointerDown: (e: Ev & { clientX?: number; clientY?: number }) => {
      if (!press || e.button || HOVER.paused || getEdit().on) return
      e.stopPropagation()
      press(e)
    },
    onPointerOut: () => { if (HOVER.paused) return; setTip(null); document.body.style.cursor = '' },
    onClick: (e: Ev) => {
      if (HOVER.paused || getEdit().on) return
      e.stopPropagation()
      if (!act()) return
      tip()
      document.body.style.cursor = ''
    },
  }
}
// (item 1877, the owner's 「我拖曳紙杯架的紙杯」: pressed and drawn on, one out of it into the hand (decor/looseCups))
const TUBE_SAYS = saysOf('紙杯架', tubeSays, canFeed, feedNow, (e) => { LOOSE.pull?.({ clientX: e.clientX ?? 0, clientY: e.clientY ?? 0 }) })
const BIN_SAYS = saysOf('紙杯回收桶', binSays, canEmpty, emptyNow)

/** a cup drawn mouth down with its rim at `rim` (its frame's y), on the tube's axis */
const downAt = (o: THREE.Object3D, rim: number) => { o.position.set(0, rim + CUP_H, TUBE_Z); o.rotation.set(Math.PI, 0, 0) }

/**
 * The tube on the wall (its back on the wall at z 0, its axis TUBE_Z out from it, the bottom cup's rim RIM_Y up, its front toward +z), and
 * what's in it as it is: the stack's body (its rims repeated, as many as there are under the top one), the top cup whole over it; the bottom
 * one as it's pulled out of it, the stack settling after; the cap lifted off and a sleeve going in at the top while the stock keeper feeds it.
 * Its marks: `cup-front` (where a customer stands to it; `cup-turn`, `cup-via`: TUBE_STAND), `cup-lip` (the bottom cup's rim's middle, where the hand goes), `cup-keep` (where
 * the stock keeper stands), `cup-top` (the tube's top's middle).
 */
/** (item 1810) the order its clear shell's drawn in: its far wall, its near one, its line, all before the bottle's (JUG_ORDER), which stands
 * before it as they're seen from the room: seen through the bottle, its line's as faint as the rest of it, not over the bottle */
const TUBE_ORDER = { back: 0.2, front: 0.4, ink: 0.6 }
/** (item 1810, the owner's 「只要是可以互動的物件，均有邊線。」) the line round its clear shell: the shell's own round (blender/cuptube.py: 16 sides,
 * a corner on each axis) with both its ends shut, once (the bottle's material: the same metres, the same width) */
let TUBE_LINE: THREE.BufferGeometry | null = null
function tubeLine(shell: THREE.BufferGeometry) {
  if (TUBE_LINE) return TUBE_LINE
  shell.computeBoundingBox()
  const b = shell.boundingBox!, r = b.max.x, h = b.max.y - b.min.y
  const round = new THREE.CylinderGeometry(r, r, h, 16).translate(0, b.min.y + h / 2, (b.min.z + b.max.z) / 2)
  TUBE_LINE = clearInkShape(round)
  round.dispose()
  return TUBE_LINE
}
export function CupTube() {
  const looks = useCupLooks()
  // (its shell the bottle's plastic: the bottle's materials given their pictures first)
  useJugShapes()
  const { model, apart } = useModel(TUBE_URL, 'CupTube', { TubeClear: JUG_FRONT, CupTubePic: WATER_PIC_MAT }, /^(TubeShell|TubeLabel)$/, ['TubeShell', 'TubeCap'])
  const [shell, cap] = apart
  // (its shell drawn twice: its far wall, through its near one (the bottle's way), after the cups in it; and the line round it)
  const clear = useMemo(() => {
    const m = shell as THREE.Mesh
    if (!m.isMesh) return null
    m.renderOrder = TUBE_ORDER.front
    // (see-through: the editor's click on it its piece's, pickable's `proxy`)
    m.userData.proxy = true
    const back = new THREE.Mesh(m.geometry, JUG_BACK), line = new THREE.Mesh(tubeLine(m.geometry), JUG_INK)
    back.name = 'TubeShellInside'
    back.renderOrder = TUBE_ORDER.back
    line.name = 'TubeShellInk'
    line.renderOrder = TUBE_ORDER.ink
    back.raycast = line.raycast = noHit
    return { back, line }
  }, [shell])
  const body = useRef<THREE.Mesh>(null), top = useRef<THREE.Mesh>(null), pulled = useRef<THREE.Mesh>(null), sleeve = useRef<THREE.Mesh>(null)
  const group = useRef<THREE.Group>(null), capPivot = useRef<THREE.Group>(null)
  useEffect(() => {
    const g = group.current
    PAPER_CUPS.tube = g
    return () => { if (PAPER_CUPS.tube === g) PAPER_CUPS.tube = null }
  }, [])
  const live = useRef({ drops: PAPER_CUPS.drops, since: 9, m: -1, lift: -1, slide: -1, cap: -1, feed: -2, feedTo: 0, landed: false })
  useFrame((_, dt) => {
    const L = live.current, c = PAPER_CUPS.cups
    L.since += tick(dt)
    if (PAPER_CUPS.drops !== L.drops) {
      L.drops = PAPER_CUPS.drops
      L.since = 0
      if (group.current) stackDropSound(group.current.getWorldPosition(AT))
    }
    // (being pulled: the rest stood where they were, a step up; else settling onto the lip after a drop)
    const slide = paused() || performance.now() - PAPER_CUPS.slideAt < SLIDE_STALE ? PAPER_CUPS.slide : 0, pulling = slide > 0
    const m = Math.max(0, c.tube - (pulling ? 1 : 0)), lift = pulling ? STEP : L.since < 0.4 ? STEP * stackDrop(L.since) : 0
    if (m !== L.m || lift !== L.lift) {
      L.m = m; L.lift = lift
      const b = body.current, t = top.current
      if (b) {
        b.visible = m >= 2
        if (m >= 2) {
          b.position.set(0, RIM_Y + lift, TUBE_Z)
          b.scale.set(1, (m - 1) * STEP, 1)
          if (TUBE_STACK_MAT.map) TUBE_STACK_MAT.map.repeat.set(1, m - 1)
        }
      }
      if (t) { t.visible = m >= 1; if (m >= 1) downAt(t, RIM_Y + lift + (m - 1) * STEP) }
    }
    if (slide !== L.slide) {
      L.slide = slide
      const p = pulled.current
      if (p) { p.visible = pulling; if (pulling) downAt(p, RIM_Y - slide * CUP_H) }
    }
    // (its cap lifted up and out in the stock keeper's hand (turned up a little about its own middle), and back)
    const k = PAPER_CUPS.capOff, cp = capPivot.current
    if (k !== L.cap && cp) {
      L.cap = k
      // (item 1808: and further out and aside, toward the fridge, out of the way of the sleeve coming in over the tube)
      cp.position.set(CAP_SIDE * k * k, CAP_Y + CAP_UP * k, TUBE_Z + CAP_OUT * k)
      cp.rotation.x = -0.5 * k
    }
    // (a sleeve let go into its top: down it, faster as it goes, onto the stack's top)
    const f = PAPER_CUPS.feeding, s = sleeve.current
    if (f !== L.feed && s) {
      if (L.feed < 0 && f >= 0) L.feedTo = RIM_Y + m * STEP + SLEEVE_LEN / 2
      L.feed = f
      s.visible = f >= 0
      if (f >= 0) s.position.set(0, SLEEVE_START + (L.feedTo - SLEEVE_START) * f * f, TUBE_Z)
    }
  })
  return (
    <group ref={group} name="look-cuptube" scale={CUP_SCALE}>
      <StaticBatch plain><group {...TUBE_SAYS}><primitive object={model} /></group></StaticBatch>
      <primitive object={shell} {...TUBE_SAYS} />
      {clear && <primitive object={clear.back} />}
      {clear && <primitive object={clear.line} />}
      {/* (its cap about its own middle (the model's is the tube's foot): lifted off by its middle, the stock keeper's hand on it, `cup-cap`) */}
      <group ref={capPivot} name="cup-cap" position={[0, CAP_Y, TUBE_Z]} {...TUBE_SAYS}><primitive object={cap} position={[0, -CAP_Y, -TUBE_Z]} /></group>
      {looks && (
        <>
          <mesh ref={body} name="cup-stack" geometry={looks.stack} material={TUBE_STACK_MAT} raycast={noHit} visible={false} />
          <mesh ref={top} name="cup-stack-top" geometry={looks.cup} material={PAPER_MAT} raycast={noHit} visible={false} />
          <mesh ref={pulled} name="cup-pulled" geometry={looks.cup} material={PAPER_MAT} raycast={noHit} visible={false} />
          <mesh ref={sleeve} name="cup-sleeve-in" geometry={looks.sleeve} material={STACK_MAT} raycast={noHit} visible={false} />
        </>
      )}
      <group name="cup-front" position={TUBE_STAND} userData={{ marker: true }} />
      <group name="cup-turn" position={TUBE_TURN} userData={{ marker: true }} />
      <group name="cup-via" position={TUBE_VIA} userData={{ marker: true }} />
      <group name="cup-keep" position={TUBE_KEEP} userData={{ marker: true }} />
      <group name="cup-lip" position={[0, RIM_Y, TUBE_Z + LIP_OUT]} userData={{ marker: true }} />
      {/* (and where the bottom cup's rim is once it's out, in the hand pulling it) */}
      <group name="cup-lip-out" position={[0, RIM_Y - CUP_H, TUBE_Z + LIP_OUT]} userData={{ marker: true }} />
      <group name="cup-top" position={[0, TUBE_Y1, TUBE_Z]} userData={{ marker: true }} />
      <group name="cup-sleeve-at" position={[0, SLEEVE_START, TUBE_Z]} userData={{ marker: true }} />
    </group>
  )
}

/**
 * The bin for the used cups beside the dispenser (its foot's middle at the origin, its front toward +z): the cups in it a heap raised as it
 * fills (none drawn with its bag lifted out); a cup let go of over it falling in. Its marks: `bin-front` (where a customer stands to it;
 * `bin-turn`, `bin-via`: BIN_STAND),
 * `bin-mouth` (over its opening, where a cup's let go), `bin-keep` (where the stock keeper stands), `bin-rim` (its rim's middle).
 */
export function CupBin() {
  const looks = useCupLooks()
  const { model, apart } = useModel(TUBE_URL, 'CupBin', { CupTubePic: WATER_PIC_MAT, PaperCupPaper: PAPER_MAT }, /^(BinLabel|BinHeap)$/, ['BinHeap'])
  const [heap] = apart
  const fall = useRef<THREE.Mesh>(null), group = useRef<THREE.Group>(null)
  useEffect(() => {
    const g = group.current
    PAPER_CUPS.bin = g
    return () => { if (PAPER_CUPS.bin === g) PAPER_CUPS.bin = null }
  }, [])
  const live = useRef({ level: -1, at: -1e9, from: new THREE.Vector3(), spin: 0 })
  useFrame(() => {
    const L = live.current, c = PAPER_CUPS.cups
    const level = PAPER_CUPS.bagOut || c.bin <= 0 ? 0 : binLevel(c)
    if (level !== L.level) {
      L.level = level
      heap.visible = level > 0
      heap.position.y = HEAP_RISE * level
    }
    // (a cup let go of over it: from the hand, down into it (faster as it falls, turning over a little), gone onto the heap)
    const f = PAPER_CUPS.fall, o = fall.current, g = group.current
    if (!o || !g) return
    if (f.at !== L.at) {
      L.at = f.at
      g.updateWorldMatrix(true, false)
      g.worldToLocal(L.from.copy(f.from))
      L.spin = (Math.random() - 0.5) * 2.4
    }
    const t = (performance.now() - L.at) / 1000
    const land = HEAP_Y + 0.03 + HEAP_RISE * level
    const y = L.from.y - 4.9 * (t * t) / CUP_SCALE
    if (t < 0 || t > FALL_S || y < land) {
      if (o.visible) { o.visible = false; if (t <= FALL_S + 0.1) cupTossSound(g.getWorldPosition(AT), level < 0.1) }
      return
    }
    const k = Math.min(1, t / 0.3)
    o.visible = true
    o.position.set(L.from.x * (1 - k), y, L.from.z * (1 - k))
    o.rotation.set(L.spin * t * 2, 0, 0.6 * t)
  })
  return (
    <group ref={group} name="look-cupbin" scale={CUP_SCALE}>
      <StaticBatch plain><group {...BIN_SAYS}><primitive object={model} /></group></StaticBatch>
      <primitive object={heap} />
      {looks && <mesh ref={fall} name="cup-falling" geometry={looks.cup} material={PAPER_MAT} raycast={noHit} visible={false} />}
      <group name="bin-front" position={BIN_STAND} userData={{ marker: true }} />
      <group name="bin-turn" position={BIN_TURN} userData={{ marker: true }} />
      <group name="bin-via" position={BIN_VIA} userData={{ marker: true }} />
      <group name="bin-keep" position={BIN_KEEP} userData={{ marker: true }} />
      <group name="bin-mouth" position={[0, BIN_H + 0.06, 0]} userData={{ marker: true }} />
      <group name="bin-rim" position={[0, BIN_H, 0]} userData={{ marker: true }} />
    </group>
  )
}

/** the water in a cup (the cup's own frame: its foot at the origin, mouth up): its surface as high as `full` says (0 none .. 1), as wide as
 * the cup is there; asked each frame, moved only as it changes */
function CupWater({ full }: { full: () => number }) {
  const o = useRef<THREE.Mesh>(null), was = useRef(-1)
  useFrame(() => {
    const m = o.current, v = full()
    if (!m || v === was.current) return
    was.current = v
    m.visible = v > 0.01
    if (!m.visible) return
    const k = WET_LOW + (WET_FULL - WET_LOW) * Math.min(1.2, v), r = (IN_R0 + (IN_R1 - IN_R0) * k) * 0.996
    m.position.y = IN_Y0 + (IN_Y1 - IN_Y0) * k
    m.scale.set(r, 1, r)
  })
  return <mesh ref={o} name="cup-water" geometry={WET_GEO} material={WET_MAT} raycast={noHit} visible={false} />
}
/** a held cup's radius half way up it (the world's metres): how far its middle is from the side of the hand that holds it (FolkFigure's `heldBy`) */
export const HELD_CUP_R = 0.032 * CUP_SCALE
/** the shop's ink round a cup out of the tube (its own metres, about the dispenser's own line's): white paper on the place's cream paper, by a
 * plate and chopsticks that have theirs, its rim and sides were lost in it */
const CUP_INK = 0.0016
const inkCup = (m: THREE.Mesh | null) => { if (m) inkModel(m, undefined, { width: CUP_INK, weld: true }) }
/** a paper cup of water in a customer's hand or at their place (its metres at the dispenser's size), its foot at the origin, mouth up; as much
 * in it as `full` says (0..1) */
export const HeldCup = memo(function HeldCup({ full }: { full: () => number }) {
  const looks = useCupLooks()
  if (!looks) return null
  return <group scale={CUP_SCALE}><mesh ref={inkCup} geometry={looks.cup} material={PAPER_MAT} raycast={noHit} /><CupWater full={full} /></group>
})
/** the cup just pulled out of the tube, in the hand: turned over from mouth down (as it came out) to mouth up, about its middle, as `turn`
 * says (0 down .. 1 up); then as much water in it as `full` says */
const CUP_UP = new THREE.Vector3(0, 1, 0), CUP_TO = new THREE.Vector3(), CUP_Q = new THREE.Quaternion(), CUP_ON = new THREE.Quaternion()
export const PulledCup = memo(function PulledCup({ id, turn, full, level }: { id?: number; turn: () => number; full: () => number
  /** (item 2045) stood straight up in the hand, however the hand's turned (0 .. 1): held under a tap */
  level?: () => number }) {
  const looks = useCupLooks()
  const o = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = o.current
    if (!g) return
    const a = Math.PI * (1 - Math.min(1, Math.max(0, turn())))
    if (g.rotation.x !== a) g.rotation.x = a
    const all = id === undefined ? undefined : HELD_CUP.get(id), k = all?.parent ? level?.() ?? 0 : 0
    if (all && (k > 0 || all.quaternion.w !== 1)) {
      if (k > 0) all.quaternion.identity().slerp(CUP_ON.setFromUnitVectors(CUP_UP, CUP_TO.copy(CUP_UP).applyQuaternion(all.parent!.getWorldQuaternion(CUP_Q).invert())), k)
      else all.quaternion.identity()
    }
  })
  if (!looks) return null
  return (
    <group scale={CUP_SCALE} ref={(g) => { if (!g || id === undefined) return; HELD_CUP.set(id, g); return () => { if (HELD_CUP.get(id) === g) HELD_CUP.delete(id) } }}>
      <group position-y={CUP_H / 2}><group ref={o}><group position-y={-CUP_H / 2}><mesh ref={inkCup} geometry={looks.cup} material={PAPER_MAT} raycast={noHit} /><CupWater full={full} /></group></group></group>
    </group>
  )
})
/** a sleeve of cups as the stock keeper carries it (its middle at the origin, its cups' rims toward -y), at the dispenser's size */
export const CarriedSleeve = memo(function CarriedSleeve() {
  const looks = useCupLooks()
  if (!looks) return null
  return <mesh geometry={looks.sleeve} material={STACK_MAT} raycast={noHit} />
})
