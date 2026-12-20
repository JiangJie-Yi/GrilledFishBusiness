import { memo, useLayoutEffect, useMemo, useRef } from 'react'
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
import { bottleEmpty, cupsLeft, jugLevel, litresShown, radiusAt, seatBottle, CUP_LITRES, JUG_LITRES } from '@/game/service/waterJug'
import { JUG } from '@/game/stock/jugStock'
import { jugGlugSound, jugSetSound } from '@/shops/grill/sounds/waterJugSound'
import { getEdit } from '@/shops/grill/edit'
import { useModel } from './meters'
import { WATER_JUG, setJug } from './waterJugState'
import { BUBBLE_GEO, BUBBLE_MAT, JUG_BACK, JUG_FRONT, JUG_ORDER, JUG_WET, jugShapes, levelWater, type JugShapes } from './waterJugLook'
import { WATER_PIC_MAT } from './waterPic'

/**
 * The water dispenser (飲水機, item 1717, the owner's 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot, warm and cold one
 * by the dining room's wall, and beside it a little wooden stand for the cups. Now and then a customer gets up for a cup of water
 * (GuestBar3D's 'water' errand): holds it under the cold or the warm tap (pushed in, the water running, WATER_DISP.pourUntil), and drinks it
 * there or takes it back to their seat. A wisp of steam off the hot side. blender/waterdispenser.py makes it (waterDispenser.glb, metres;
 * drawn at DISP_SCALE).
 * (Item 1792, the owner's 「杯子要像台灣小吃那樣，從牆壁上取」) The customers' cups are paper ones now, pulled out of the tube on the wall to
 * the stand's right and dropped in the bin to the dispenser's left once drunk (decor/cupTube); the stand keeps the shop's own stainless
 * tumblers, two stacks of them upside down on its tray, its plates saying so and that the paper cups are to the right.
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
/** (the same) the cups' stand: its top; its tray's two stacks of the shop's own cups (x) and the tray's top; a cup's height and how much
 * higher each nested one stands on the one under it; how many in each stack */
const STAND_TOP = 0.62, CLEAN_X = [0.245, 0.325], CLEAN_Z = 0.01, TRAY_TOP = STAND_TOP + 0.012
const CUP_H = 0.085, NEST = 0.012, STACK_N = 6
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

/** (item 1792) its details painted on (its vents, the drip tray's grille, its maker's badge, the energy label: blender/waterdispenser.py's
 * DispDetail): their picture and its alpha, the paint's edges cut clean (drawn with the rest, never blended over them); given the model's
 * picture once it's loaded (useDetail), before the model's made the room's */
const DETAIL_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', alphaTest: 0.5 })
DETAIL_MAT.name = 'DispDetail'
let DETAIL_SET = false
function useDetail() {
  const gltf = useGLTF(DISP_URL) as unknown as { scene: THREE.Group }
  useMemo(() => {
    if (DETAIL_SET) return
    let src: THREE.MeshStandardMaterial | null = null
    gltf.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!src && m?.name === 'DispDetail') src = m })
    const m = src as THREE.MeshStandardMaterial | null
    if (!m) return
    DETAIL_MAT.map = m.map
    DETAIL_MAT.normalMap = m.normalMap
    if (m.normalMap) DETAIL_MAT.normalScale.copy(m.normalScale)
    DETAIL_MAT.needsUpdate = true
    DETAIL_SET = true
  }, [gltf])
}
/** the water running from a tap: a thin pale stream, from the nozzle down past the tray's top */
const STREAM_GEO = new THREE.CylinderGeometry(0.004, 0.005, NOZZLE_Y - TRAY_Y + 0.01, 6, 1, true)
STREAM_GEO.translate(0, -(NOZZLE_Y - TRAY_Y + 0.01) / 2, 0)
const STREAM_MAT = new THREE.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.7, depthWrite: false })
STREAM_MAT.name = 'DispStream'
/** how far a tap's paddle is pushed back while it pours */
const PUSH = 0.008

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
const tipNow = () => setTip({ title: '飲水機', hint: `冷、溫、熱水，客人自己裝水喝｜${jugSays()}｜紙杯在右邊牆上，喝完丟左邊的回收桶` })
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

/** (item 1792) the shop's own cups on the stand's tray, upside down in its two stacks: where each stands (made once, merged with the rest) */
const STAND_CUPS = Array.from({ length: STACK_N * 2 }, (_, i) => [CLEAN_X[i % 2], TRAY_TOP + CUP_H + NEST * Math.floor(i / 2), CLEAN_Z] as const)

/** the dispenser by the wall (its foot's middle at the origin, its front toward +z, its back WALL_GAP off the wall behind it) and its cups'
 * stand on its right; its marks for the customers' way to it: \`water-front\` (where they stand), \`water-from\` (where they come to it from),
 * \`water-face\` (the taps, which they face) */
export function WaterDispenser() {
  // (item 1777: the bottle's materials given their pictures before the model's made the room's (jugShapes); item 1792: the details' too)
  const shapes = useJugShapes()
  useDetail()
  const { model, apart } = useModel(DISP_URL, 'WaterDispenser', { DispPanelPic: WATER_PIC_MAT, JugShellBlue: JUG_FRONT, JugWaterBlue: JUG_WET, DispDetail: DETAIL_MAT },
    /^(DispPanel|DispRecess|CupSign(Clean|Used)|Jug(Shell|Water))$/, ['DispTapWarm', 'DispTapCold', 'Cup', 'DispJug'])
  const [warm, cold, cupSrc, jugSrc] = apart
  // (its bottle on its seat, its water and its bubbles its own: let go of with it; where it is told the stock keeper, for his swap)
  const jug = useMemo(() => seatJug(jugSrc, shapes), [jugSrc, shapes])
  useLayoutEffect(() => (jug ? jugOn(jug) : undefined), [jug])
  const tapZ = useMemo(() => warm.position.z, [warm])
  // (item 1792: the stand's own cups, its model's one's shape and look (none drawn when the model has none: an old one, useModel's stand-in))
  const cup = cupSrc as THREE.Mesh
  const stream = useRef<THREE.Mesh>(null)
  const shown = useRef({ on: false, tap: '', dry: false })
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
  })
  return (
    <group name="look-dispenser" scale={DISP_SCALE}>
      <StaticBatch plain>
        <group {...SAYS}>
          <primitive object={model} />
          {cup.isMesh && STAND_CUPS.map((at, i) => <mesh key={i} geometry={cup.geometry} material={cup.material} position={at} rotation-x={Math.PI} />)}
        </group>
      </StaticBatch>
      {jug && <primitive object={jug.group} {...SAYS} />}
      <primitive object={warm} />
      <primitive object={cold} />
      <mesh ref={stream} name="water-stream" geometry={STREAM_GEO} material={STREAM_MAT} position={[TAP_X, NOZZLE_Y, NOZZLE_Z]} visible={false} />
      {/* (a wisp of steam off the hot side, rising past the hood's lip) */}
      <Steam position={[-TAP_X, 0.6, FRONT + 0.09]} width={0.06} height={0.22} opacity={0.16} layers={1} face />
      <group name="water-front" position={[DISP_STAND_X, 0, FRONT + DISP_STAND]} userData={{ marker: true }} />
      <group name="water-from" position={[DISP_STAND_X, 0, FRONT + DISP_FROM]} userData={{ marker: true }} />
      <group name="water-face" position={[TAP_X / 2, 0, FRONT]} userData={{ marker: true }} />
    </group>
  )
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
