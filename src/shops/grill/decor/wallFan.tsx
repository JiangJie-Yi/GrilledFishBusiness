import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AIR } from '@/game/world/air'
import { SHOP } from '@/game/world/shopState'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { FAN, FAN_DUTY, FAN_KEY, bladeHz, blowAt, blurOf, fanByFolk, fanByHand, fanJob, heatOut, nextSpeed, readFan, spinStep, stepWarm, swingStep, swingYaw,
  warmTo, writeFan, FAN_SPIN, type FanSpeed } from '@/game/world/wallFan'
import { cordBack, cordSwing } from '@/game/kitchen/hoodDuty'
import { keep } from '@/game/system/hotKeep'
import { setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { heard } from '@/scene/interact/sfx'
import { GAME_SPEED, tick } from '@/scene/kit/speed'
import { inkTogether } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'
import { GRILL_SEATS, OWNER_GRILL, SEATS_TAKEN, tipOver } from '@/shops/grill/bar'
import { GLOW } from '@/shops/grill/dining/shrine'
import { getEdit } from '@/shops/grill/edit'
import { fanPullSound, fanRunning } from '@/shops/grill/sounds/fanSound'
import { getClock } from '@/ui/kit/clockStore'

/**
 * The fan on the wall over the waiting benches (item 1884, the owner's, 2026-12-24: 「紅圈部份增加一台吊扇，可以切換與旋轉，它沒有鐵鏽，老闆或客人都會主動
 * 觸發。」, between the menu's tags and the outing's photograph; blender/wallfan.py, wallFan.glb): black enamel and satin steel, no rust, its maker's name on its
 * front's plate. Its rules are game/world/wallFan's.
 * - The fan itself or its ivory gourd's cord clicked: low, middle, high, off, a clack each. Its blades run up and coast down; turning, they're a blur
 *   (two discs over where they were: a soft one, and one with the four blades' streaks in it, turned slowly: the blades' own mesh at that speed
 *   stands still or runs backward from frame to frame)
 * - Its vermilion gourd's cord clicked: its swing from side to side stopped where it is, or let on again; its plate and pipe aren't clicked (item 1916, the owner's
 *   「只有拉繩與風扇可以點」)
 * - Its wind: whatever asks fanBlow how much of it is on it (the way in's noren, the stock room's, the smoke over the fire)
 * - A customer on the bench or on their way in (guestbar/guestFan), or the owner (guestbar/fanRound), pulls its cord too: FAN_CORD, their hand on it
 * One material for the lot, its two pictures (item 1910: how rough and how much metal each stuff of it is, beside its colours: satin gunmetal, burnished steel,
 * brushed aluminium, black enamel, ivory, brass); the wires have no ink round them (thin black lines as they are), the rest has.
 * (item 1910, the owner's 「電扇的深度可以在深一些，可以有點厚實感…」: its cage near twice as deep, its motor's shell a big one, HIBACHI (the shop's own name, in a
 * certain maker's hand) on its plate)
 * (item 1916, the owner's 「拉繩直直滑落即可，不需要另外牽到旁邊」「擺頭與機身做結合」「"風"字太過陽春，有點現代感」: its foot and its switch one plate, its cords straight down
 * out of it, no cloth cord along the wall to a switch by itself; the 風 on its face a maker's mark now)
 * In the wall's frame turned to face the room: +z out from the wall, +x along it toward the door, y 0 the hub's height.
 */
const URL = import.meta.env.BASE_URL + 'models/wallFan.glb'
useGLTF.preload(URL)
/** blender/wallfan.py's: the neck's axis out from the wall, the cage's rim out from that and the blades' plane before it, the cage's tilt down, the blades' reach */
const PIVOT = 0.07, HUB = 0.146, BLADES_Z = 0.01, TILT = (10 * Math.PI) / 180, REACH = 0.146
const TITLE = '壁扇', SWING_TITLE = '壁扇的擺頭'
const SPEED_SAYS = ['停著', '弱風', '中風', '強風'] as const
const speedHint = () => `${SPEED_SAYS[FAN.speed]}｜${['點一下：弱風', '點一下：中風', '點一下：強風', '點一下：關掉'][FAN.speed]}`
const swingHint = () => (FAN.swing ? '左右擺頭｜點一下：停住' : '固定一個方向｜點一下：左右擺頭')

/** (how rough and how much metal: its second picture's; the room in it soft and low, the owner's 「反射可以稍微不用太強烈」) */
const METAL = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 1, envMapIntensity: 0.62 })
reflectStudio(METAL)
/** its soft shade on the plaster behind it */
const SHADE = new THREE.MeshBasicMaterial({ color: '#000000', map: GLOW, transparent: true, opacity: 0.28, depthWrite: false })
const SHADE_GEO = new THREE.PlaneGeometry(0.7, 0.68)

/** the blades gone by: `lobes`, their four streaks, or a soft round of grey; its rim a little lighter where their edges catch the light */
function blurPicture(lobes: boolean) {
  const n = 256, c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d')!, img = g.createImageData(n, n), d = img.data
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, r = Math.hypot(u, v), i = (y * n + x) * 4
    const a = Math.atan2(v, u), wave = 0.5 + 0.5 * Math.cos(4 * (a + 0.9 * r))
    const edge = Math.min(1, Math.max(0, (0.985 - r) / 0.09)) * Math.min(1, Math.max(0, (r - 0.16) / 0.1))
    const light = 150 + 62 * Math.exp(-(((r - 0.8) / 0.12) ** 2)) - 40 * Math.exp(-(((r - 0.2) / 0.16) ** 2)) + (lobes ? 78 * wave ** 3 : 0)
    d[i] = light; d[i + 1] = light + 1; d[i + 2] = light + 4
    d[i + 3] = 255 * edge * (lobes ? wave ** 3 : 0.75 + 0.25 * Math.exp(-(((r - 0.82) / 0.16) ** 2)))
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const blurMat = (lobes: boolean) => new THREE.MeshToonMaterial({ map: typeof document === 'undefined' ? null : blurPicture(lobes), transparent: true, opacity: 0, depthWrite: false })
const SOFT = blurMat(false), STREAKS = blurMat(true)
/** a round with no fan of faces to its middle (it's open there: the hub's) */
const DISC = new THREE.RingGeometry(REACH * 0.16, REACH, 24, 1)
/** how thick each blur is at a spin (its lowest speed the streaks', its highest the soft one's) */
const softOf = (spin: number) => 0.2 + 0.55 * spin, streaksOf = (spin: number) => Math.max(0.1, 1.85 - 1.75 * spin)
/** how fast the streaks go round, drawn (turns a second) */
const STREAK_HZ = 1.1

/** what's found of it by the pointer: the cage and the motor behind it; each cord, all of it down to its gourd */
const HIT_MAT = new THREE.MeshBasicMaterial()
const CAGE_HIT = new THREE.CylinderGeometry(0.165, 0.175, 0.14, 12).rotateX(Math.PI / 2)
const MOTOR_HIT = new THREE.CylinderGeometry(0.066, 0.066, 0.08, 8).rotateX(Math.PI / 2)
const CORD_HIT = new THREE.BoxGeometry(0.034, 1, 0.05)

/** a pull by the player: how far down (of TUG_D), how long down and held there (s) */
const TUG_DOWN = 0.09, TUG_HOLD = 0.05
/** how far the cords are drawn down (the housing takes as much of their chain) */
export const TUG_D = 0.034
/** how long a cord swings on after it's let go (s) */
const SWING_FOR = 7
type Cord = { pull: { t: number; clicked: boolean } | null; free: number; d: number; from: number }
const newCord = (): Cord => ({ pull: null, free: SWING_FOR, d: 0, from: 0 })

/** the speed's cord as someone takes it (guestFan, fanRound): what marks its bead (null: not up), whether it's in a hand and how far that's drawn
 * it (0..1); and where the fan is in the world, which way it faces out of the wall (level), and the way it blows just now */
export const FAN_CORD = keep(import.meta.hot, 'FAN_CORD', { mark: null as THREE.Object3D | null, held: false, drawn: 0,
  at: new THREE.Vector3(), out: new THREE.Vector3(0, 0, 1), dir: new THREE.Vector3(0, 0, 1), k: 1 })
const kept = () => { try { localStorage.setItem(FAN_KEY, writeFan(FAN)) } catch { /* (not kept: private browsing) */ } }
/** where it's heard from */
const nearNow = () => heard(FAN_CORD.at).near

/** the fan put to a speed (a pull at its cord: the next); its switch heard, its state kept */
export function switchFan(to: FanSpeed = nextSpeed(FAN.speed)) {
  if (to === FAN.speed) return
  FAN.speed = to
  fanPullSound(nearNow())
  kept()
}
/** its swing let on or stopped where it is */
export function swingFan(on = !FAN.swing) {
  if (on === FAN.swing) return
  FAN.swing = on
  fanPullSound(nearNow(), true)
  kept()
}
/** one of them's done with it (their pulls over): nobody at it for a while */
export function folkDone(who: number | 'owner', did: boolean) {
  if (FAN.by === who) { FAN.by = null; FAN_CORD.held = false }
  if (did) fanByFolk(FAN_DUTY)
}
const V = new THREE.Vector3(), Q = new THREE.Quaternion()
/** how much of its wind is on a place in the world just now (0 none .. 1) */
export function fanBlow(p: THREE.Vector3) {
  if (FAN.spin < 0.02) return 0
  V.copy(p).sub(FAN_CORD.at).setY(0)
  const far = V.length()
  if (far < 1e-3) return 0
  return blowAt(FAN.spin, V.angleTo(FAN_CORD.dir), far / FAN_CORD.k)
}
// (as it was left, the page loaded again: running, up to speed already; left on with the shop shut, the owner sees to it: game/world/wallFan's duty)
if (typeof localStorage !== 'undefined' && !FAN.read) {
  FAN.read = true
  try { const was = readFan(localStorage.getItem(FAN_KEY)); FAN.speed = was.speed; FAN.swing = was.swing; FAN.spin = FAN_SPIN[was.speed] } catch { /* (none kept) */ }
}
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __fan: FAN, __fanDuty: FAN_DUTY, __fanCord: FAN_CORD, __switchFan: (s: FanSpeed) => { switchFan(s); fanByHand(FAN_DUTY) } })

/** its parts off the model, their material the game's, their ink: made once. The cage's wires drawn with the head they turn with, its ink the head's alone */
type Parts = Record<'base' | 'head' | 'blades' | 'speed' | 'swing', THREE.Mesh>
let parts: Parts | null = null
function partsOf(scene: THREE.Group): Parts {
  if (parts) return parts
  const of = (name: string, ink: number, bare?: string) => {
    const src = scene.getObjectByName(name) as THREE.Mesh, more = bare && (scene.getObjectByName(bare) as THREE.Mesh)
    const m = new THREE.Mesh(more ? mergeGeometries([src.geometry, more.geometry]) : src.geometry, METAL)
    m.name = `wallfan-${name}`
    m.position.copy(src.position)
    m.castShadow = false
    m.receiveShadow = false
    m.raycast = NO_RAY
    if (!METAL.map) {
      const has = src.material as THREE.MeshStandardMaterial
      METAL.map = has.map
      METAL.roughnessMap = METAL.metalnessMap = has.roughnessMap
      METAL.needsUpdate = true
    }
    const line = inkTogether([new THREE.Mesh(src.geometry)], { width: ink, weld: true })
    if (line) { line.raycast = NO_RAY; m.add(line); m.userData.inked = true }
    return m
  }
  return (parts = { base: of('FanBase', 0.0022), head: of('FanHead', 0.0026, 'FanWires'), blades: of('FanBlades', 0.0018), speed: of('FanCordSpeed', 0.0016), swing: of('FanCordSwing', 0.0016) })
}
/** a cord as it hangs: its guide's foot, and its gourd's waist (blender/wallfan.py's: that far up from its foot), where it's held */
const hangOf = (m: THREE.Mesh) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const at = m.position.clone(); return { at, bead: at.clone().setY(at.y + m.geometry.boundingBox!.min.y + 0.024) } }
/** a cord's own length, a little past its gourd's foot (0.024 under its waist), and the middle of it */
const longOf = (h: { at: THREE.Vector3; bead: THREE.Vector3 }) => h.at.y - h.bead.y + 0.034, midOf = (h: { at: THREE.Vector3; bead: THREE.Vector3 }) => h.at.y - longOf(h) / 2

/** how often the room's warmth is looked at again (s) */
const LOOK_S = 0.5

function FanModel() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const p = useMemo(() => partsOf(gltf.scene), [gltf.scene])
  const hang = useMemo(() => ({ speed: hangOf(p.speed), swing: hangOf(p.swing) }), [p])
  const head = useRef<THREE.Group>(null), hub = useRef<THREE.Group>(null), soft = useRef<THREE.Mesh>(null), streaks = useRef<THREE.Mesh>(null)
  const root = useRef<THREE.Group>(null), mark = useRef<THREE.Object3D>(null)
  const cords = useRef({ speed: newCord(), swing: newCord() })
  const over = useRef<'speed' | 'swing' | null>(null), said = useRef(-1)
  const turn = useRef({ blades: 0, streaks: 0 }), look = useRef(0), hum = useRef({ on: false, near: 0, at: 0 })
  useEffect(() => { FAN_CORD.mark = mark.current; return () => { FAN_CORD.mark = null; FAN_CORD.held = false; fanRunning(0, 0) } }, [])
  const saysNow = () => FAN.speed * 2 + (FAN.swing ? 1 : 0)
  const tag = () => (over.current === 'swing' ? { title: SWING_TITLE, hint: swingHint() } : { title: TITLE, hint: speedHint() })
  useFrame((_, delta) => {
    const g = root.current
    if (!g || !head.current || !hub.current || !soft.current || !streaks.current) return
    const dt = tick(delta), real = Math.min(delta, 0.1)
    // ---- what's wanted of it (game/world/wallFan's duty), the room as warm as it is
    const c = getClock()
    look.current -= dt
    if (look.current <= 0) {
      const w = weatherOf(businessDay(c.day, c.minute)), r = FAN.room
      r.fire = OWNER_GRILL.lit
      r.crowd = SHOP.open ? SEATS_TAKEN.size / GRILL_SEATS.length : 0
      r.heat = heatOut(c.day, c.minute, w.sky, rainAt(w, c.minute))
      r.smoke = AIR.smoke
      FAN.warm = stepWarm(FAN.warm, LOOK_S, warmTo(r))
      look.current = LOOK_S
      // (where it is in the world, which way it faces out of the wall: moved by hand in the edit mode or not)
      g.updateWorldMatrix(true, false)
      g.getWorldPosition(FAN_CORD.at)
      g.getWorldQuaternion(Q)
      FAN_CORD.out.set(0, 0, 1).applyQuaternion(Q).setY(0).normalize()
      FAN_CORD.k = g.getWorldScale(V).y
    }
    if (GAME_SPEED.value > 0 && !getEdit().on) {
      const job = fanJob(FAN_DUTY, { open: SHOP.open, closing: SHOP.open && (SHOP.leaving || SHOP.closing), speed: FAN.speed, warm: FAN.warm, minute: c.day * 1440 + c.minute })
      if (job === 'late') { switchFan(0); FAN_DUTY.job = null }
    }
    // ---- its cords: drawn down by a hand, sprung back a little past where they hang, swinging on
    for (const k of ['speed', 'swing'] as const) {
      const q = cords.current[k], m = p[k]
      if (k === 'speed' && FAN_CORD.held) { q.pull = null; q.d = FAN_CORD.drawn; q.free = 0; q.from = q.d } else if (q.pull) {
        q.pull.t += real
        q.d = Math.min(1, q.pull.t / TUG_DOWN) ** 2
        if (!q.pull.clicked && q.pull.t >= TUG_DOWN) {
          q.pull.clicked = true
          if (k === 'speed') { switchFan(); fanByHand(FAN_DUTY) } else swingFan()
        }
        if (q.pull.t >= TUG_DOWN + TUG_HOLD) { q.pull = null; q.free = 0; q.from = q.d }
      } else if (q.free < SWING_FOR) {
        q.free += real
        q.d = q.from * cordBack(q.free)
        const a = q.free < SWING_FOR ? cordSwing(q.free) * 1.6 : 0
        m.rotation.set(a * 0.5, 0, a)
      }
      m.position.y = hang[k].at.y - q.d * TUG_D
    }
    // ---- its blades, their blur, its swing
    FAN.spin = spinStep(FAN.spin, FAN.speed, dt)
    const s = FAN.spin, blur = blurOf(s), T = turn.current
    if (s > 0) {
      T.blades = (T.blades + 2 * Math.PI * bladeHz(s) * dt) % (2 * Math.PI)
      T.streaks = (T.streaks + 2 * Math.PI * STREAK_HZ * dt) % (2 * Math.PI)
      p.blades.rotation.z = -T.blades
      streaks.current.rotation.z = -T.streaks
      FAN.rate += ((FAN.swing ? 1 : 0) - FAN.rate) * Math.min(1, dt * 3.5)
      FAN.phase = swingStep(FAN.phase, s, FAN.rate, dt)
      head.current.rotation.y = swingYaw(FAN.phase)
    } else if (head.current.rotation.y !== swingYaw(FAN.phase)) head.current.rotation.y = swingYaw(FAN.phase)
    FAN_CORD.dir.copy(FAN_CORD.out).applyAxisAngle(UP, head.current.rotation.y)
    p.blades.visible = blur < 0.995
    soft.current.visible = streaks.current.visible = blur > 0.005
    SOFT.opacity = blur * softOf(s)
    STREAKS.opacity = blur * streaksOf(s)
    // ---- heard as it runs, as near as it is
    const h = hum.current
    if (s > 0 || h.on) {
      h.at -= delta
      if (h.at <= 0) { h.at = 0.25; h.near = nearNow() }
      fanRunning(GAME_SPEED.value > 0 ? s : 0, h.near)
      h.on = s > 0
    }
    // (the tag, the pointer over it: said again as it's switched)
    if (over.current && saysNow() !== said.current) { said.current = saysNow(); setTip(tag()) }
  })
  // (clicked: its cord drawn down by itself, the switch over at its foot)
  const handlers = (k: 'speed' | 'swing') => ({
    onClick: (ev: ThreeEvent<MouseEvent>) => {
      if (getEdit().on) return
      ev.stopPropagation()
      const q = cords.current[k]
      if (!q.pull && !(k === 'speed' && FAN_CORD.held)) q.pull = { t: 0, clicked: false }
    },
    onPointerOver: (ev: ThreeEvent<PointerEvent>) => {
      if (getEdit().on) return
      over.current = k
      said.current = saysNow()
      const t = tag()
      tipOver(t.title, t.hint).onPointerOver(ev)
    },
    onPointerOut: (ev: ThreeEvent<PointerEvent>) => {
      if (over.current !== k) return
      over.current = null
      tipOver(TITLE, '').onPointerOut(ev)
    },
  })
  const speed = useMemo(() => handlers('speed'), []) // eslint-disable-line react-hooks/exhaustive-deps
  const swing = useMemo(() => handlers('swing'), []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group ref={root}>
      <mesh name="wallfan-shade" geometry={SHADE_GEO} material={SHADE} position={[0.012, -0.12, 0.0015]} raycast={NO_RAY} renderOrder={-1} />
      <primitive object={p.base} />
      {/* the head, about its neck */}
      <group ref={head} name="wallfan-head" position-z={PIVOT} {...speed}>
        <group position-z={-PIVOT}><primitive object={p.head} /></group>
        <group ref={hub} position-z={HUB} rotation-x={TILT}>
          <group position-z={BLADES_Z}><primitive object={p.blades} /></group>
          <mesh ref={soft} name="wallfan-blur" visible={false} geometry={DISC} material={SOFT} position-z={BLADES_Z + 0.004} raycast={NO_RAY} renderOrder={1} />
          <mesh ref={streaks} name="wallfan-streaks" visible={false} geometry={DISC} material={STREAKS} position-z={BLADES_Z + 0.008} raycast={NO_RAY} renderOrder={2} />
          <mesh visible={false} geometry={CAGE_HIT} material={HIT_MAT} position-z={0.016} />
          <mesh visible={false} geometry={MOTOR_HIT} material={HIT_MAT} position-z={-0.09} />
        </group>
      </group>
      <group {...speed}>
        <primitive object={p.speed} />
        <mesh visible={false} geometry={CORD_HIT} material={HIT_MAT} position={[hang.speed.bead.x - 0.005, midOf(hang.speed), hang.speed.bead.z]} scale-y={longOf(hang.speed)} />
      </group>
      <group {...swing}>
        <primitive object={p.swing} />
        <mesh visible={false} geometry={CORD_HIT} material={HIT_MAT} position={[hang.swing.bead.x + 0.005, midOf(hang.swing), hang.swing.bead.z]} scale-y={longOf(hang.swing)} />
      </group>
      {/* (where a hand goes for its bead, as it hangs) */}
      <object3D ref={mark} position={hang.speed.bead} />
    </group>
  )
}
const UP = new THREE.Vector3(0, 1, 0)

/** (drawn again only as its own props change: none) */
export const WallFan = memo(function WallFan() {
  return <Suspense fallback={null}><FanModel /></Suspense>
})
