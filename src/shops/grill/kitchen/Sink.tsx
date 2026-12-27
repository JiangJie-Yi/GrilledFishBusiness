// The kitchen's sink (blender/sink.py): a Japanese one, as an old shop's kitchen has it, against the back by the freezer: its counter (one
// slab) and deep basin of terrazzo, its dark sugi cabinet with an indigo noren under the basin and a dish washer (洗碗機) let into its right, a
// steel tap, a draining rack of stainless wire (item 1955; it was a basket of woven bamboo), a hinoki pail, a bin for the used sticks beside it. The customers' dirty plates are rinsed in
// it by a server (GuestBar3D sets SINK.washing while they are, and the tap runs into the basin) and stood in the washer, its door down while
// they do (DRYER.open). The player can work it too (the owner's, 2026-11-10): its door clicked down (not while it washes) and its basket slid
// out; the basket clicked, the sink's dirty plates put in it; the door clicked shut with plates in, it washes (game/plates DRY_S, about eight
// seconds: its lamp blue, a ring round on its panel, the spray heard), done with a chime, its door eased ajar and a breath of steam out of it.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel, inkTogether, sheetInkShape } from '@/scene/render/inkHull'
import { plainColours, mergeByMaterial } from '@/scene/render/StaticBatch'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { Steam } from '@/scene/effects/Steam'
import { canOpen, DRY_S, drainSays, dryerPhase, shutStarts, type DryerPhase } from '@/game/service/plates'
import { EMPTY_AT, type BinKind } from '@/game/service/bins'
import { DRAIN, DRYER, HAND_WASH, IN_USE, POINTER_HINT, SINK, SINK_BIN, DISH_PUMP, SUPPLIES, WARE, nameOver, squeezeSoap, tipOver } from '@/shops/grill/bar'
import { sinkWareSays, wareCount } from '@/game/service/ware'
import { DISH_SOAP } from '@/game/stock/household'
import { waterTick } from '@/game/service/sinkWater'
import { BUBBLES, bubbleAt, dollopAt, sudsStep } from '@/game/service/suds'
import { BASIN } from '@/game/service/sinkBasin'
import { FOAM_GEO, FOAM_MAT } from '@/shops/grill/guestbar/service'
import { GUIDE_OF, SOAP_X, WASH_WET, handStep, pumpSoap, soapWith } from '@/game/service/handWash'
import { basinHintOf, doorSays as doorSaysOf, plugSays as plugSaysOf, rackSays as rackSaysOf, tapSays } from '@/game/service/sinkSays'
import { glowOff, glowOn } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { HOVER } from '@/scene/interact/hoverGlow'
import { getEdit } from '@/shops/grill/edit'
import { coolerDoorSound, plipSound, pumpSound, tapRunning, tapTurnSound, washerBeep, washerChime, washerStart } from '@/shops/grill/sounds/restroomSound'
import { drip } from '@/scene/effects/Drips'
import { tick } from '@/scene/kit/speed'

const URL = import.meta.env.BASE_URL + 'models/sink.glb'
/** the brass, the copper and the dryer's stainless: real metal, reflecting the studio (it only reads as metal by what it reflects) */
const METAL = /^Sink(Brass|Copper|Steel|SteelTap|DryerLiner|TraySteel)$/
/** too fine for an ink line, or cloth: the tap's arms and knobs, its bag and string, the rods, rims and pegs, the plates' rims, the slats, the draining rack's wires */
const FINE = /^Sink(Tap(Arm|Knob|String|Bag|Cap|Stem|Screen|Mouth)|Basket(Wire|Foot)|Plug|Drain(Bar|Pipe|Ring)|Overflow|Water|NorenRod|Noren\d|Towel|Pull|RackPlateRim|DrainHole|Slat|PailWater|Dryer(Button|Lamp|Rail|Handle|Cavity|Glass)|Bin(Liner|Label|Heap|Rec(Liner|Label|Heap))|Food(Liner|Label|Heap)|RackWire|Detergent(Soap|Collar|Pump|Head|Spout))/
/** cloth, seen from either side */
const CLOTH = /^Sink(Noren|Cloth)$/

/** what stands on it, each a piece of its own (the owner's: they're split off), placed by Decor's SinkAt each in its own Movable */
export const SINK_SETS = [
  { node: 'SinkBasketSet', id: 'sink-basket', label: '瀝水籃' },
  { node: 'SinkScrubSet', id: 'sink-scrub', label: '棕櫚刷' },
  { node: 'SinkSoapSet', id: 'sink-soap', label: '肥皂' },
  { node: 'SinkTowelSet', id: 'sink-towel', label: '布巾' },
  // (the rubbish bin and the recycling bin beside it (the owner's, 2026-11-11: in place of the stainless bin for the sticks): one piece)
  { node: 'SinkBinSet', id: 'sink-bin', label: '垃圾桶與資源回收桶' },
  // (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」: a piece of its own, named apart from the kitchen's own 廚餘桶 by the hearth, which
  // takes the cooks' scraps; item 1956: the end of the row the other two stand in, by the floor's edge)
  { node: 'SinkFoodSet', id: 'sink-food-bin', label: '剩菜廚餘桶' },
  // (behind the tap to its left (the owner's): the dish soap's pump bottle and the sponge scourer)
  { node: 'SinkDetergentSet', id: 'sink-detergent', label: '洗碗精' },
  { node: 'SinkSpongeSet', id: 'sink-sponge', label: '菜瓜布' },
] as const
/** the washer's lamp: off, blue while it washes, green once its plates are clean (one material, lit by the frame) */
const DRYER_LAMP = new THREE.MeshBasicMaterial({ color: '#3a3a36', toneMapped: false })
const LAMP_OFF = new THREE.Color('#3a3a36'), LAMP_RUN = new THREE.Color('#4aa8ff'), LAMP_DONE = new THREE.Color('#52f07a')
/** the dish soap's bottle: a pale green, half see-through, the soap in it showing */
const SOAP_BOTTLE = (() => {
  const g = new THREE.MeshStandardMaterial({ color: '#d6eed6', transparent: true, opacity: 0.45, roughness: 0.15, metalness: 0, depthWrite: false })
  reflectStudio(g)
  return g
})()
/** its window: dark glass, a little see-through (the plates standing in it show), catching the studio's light */
const DRYER_GLASS = (() => {
  const g = new THREE.MeshStandardMaterial({ color: '#3a4652', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.25, envMapIntensity: 0.8 })
  reflectStudio(g)
  return g
})()
/** the sink's materials made over for the room, one for each of the model's (shared by the sink and what's split off it) */
const sinkMats = new Map<THREE.Material, THREE.Material>()
function sinkMat(src: THREE.MeshStandardMaterial) {
  let t = sinkMats.get(src)
  if (!t) {
    if (src.name === 'SinkLamp') t = DRYER_LAMP
    else if (src.name === 'SinkGlass') t = DRYER_GLASS
    else if (src.name === 'SinkSoapBottle') t = SOAP_BOTTLE
    else if (METAL.test(src.name)) {
      // (item 1955: the draining rack's tray and cup by their picture: brushed, darker where the rack keeps the light off them. Plain, they shone white as enamel)
      const g = new THREE.MeshStandardMaterial({ color: src.color.clone(), map: src.map ?? null, metalness: 0.85, roughness: Math.max(0.22, src.roughness), envMapIntensity: 0.9 })
      // (and a quarter of the usual glow under the pointer (hoverGlow's glowK): at the whole of it the tray was one flat yellow sheet; its wires light as ever)
      if (src.name === 'SinkTraySteel') g.userData.glowK = 0.25
      reflectStudio(g)
      t = g
    } else if (src.name === 'SinkBinSteel' || src.name === 'SinkBinResin') {
      // (item 1956: the bins: brushed steel, half of it the room's own light (all of it the studio's, three sheets of it glowed in a dark shop); their lids, feet and bags a
      // satin plastic, the studio's light only a little in them (any more, seen low the lids lost their colours to it))
      const steel = src.name === 'SinkBinSteel'
      const g = new THREE.MeshStandardMaterial({ map: src.map, metalness: steel ? 0.62 : 0, roughness: steel ? 0.36 : 0.62, envMapIntensity: steel ? 0.72 : 0.2 })
      reflectStudio(g)
      t = g
    } else t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null, ...(src.normalMap ? { normalMap: src.normalMap } : {}), side: CLOTH.test(src.name) ? THREE.DoubleSide : THREE.FrontSide })
    if (t !== DRYER_LAMP && t !== DRYER_GLASS && t !== SOAP_BOTTLE) t.name = src.name
    sinkMats.set(src, t)
  }
  return t
}
/** a part of the sink's model in the room's light: its materials made over, inked */
function dressSink(r: THREE.Object3D) {
  r.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    m.material = sinkMat(m.material as THREE.MeshStandardMaterial)
    m.castShadow = !FINE.test(m.name)
    m.receiveShadow = true
  })
  inkModel(r, (m) => FINE.test(m.name), { width: 0.004, weld: true })
  // (item 1830: the towel, an open sheet: its line round its edges)
  const towel = r.getObjectByName('SinkTowel') as THREE.Mesh | undefined
  if (towel?.isMesh) towel.add(inkTogether([new THREE.Mesh(sheetInkShape(towel.geometry))], { width: 0.004 })!)
}

const SINK_AT_V = new THREE.Vector3()
/** the water standing in the basin (the plug in): clear, a little blue, catching the studio's light; see-through to nothing when it's empty */
const POOL = (() => {
  const g = new THREE.MeshStandardMaterial({ color: '#5f9fc0', transparent: true, opacity: 0, roughness: 0.05, metalness: 0.1, depthWrite: false, envMapIntensity: 1.2 })
  reflectStudio(g)
  return g
})()
/** where the plug lies out of the drain (the owner's, 2026-11-13, circled: on the counter by the tap's foot, to its left), in the model's frame
 * (blender/sink.py: the counter's top at 0.86, the basin's back wall at z -0.28 and its floor at 0.64, the tap at x -0.40 z -0.355) */
const SINK_TOP = 0.86, BASIN_BACK = -0.28, BASIN_FLOOR = 0.64
const PLUG_REST = new THREE.Vector3(-0.475, SINK_TOP, -0.35)
/**
 * The plug's chain (the owner's, 2026-11-13: "add a chain"): from a little eye on the basin's back rim before where the plug's laid, over the
 * rim, down the back wall and along the floor to the ring on the plug's top in the drain; drawn shorter as the plug comes out to lie by
 * it. Low-poly: each link one small card with a link drawn on it (see-through round it), each turned a quarter to the one before, as a
 * chain's links lie; one draw for all of them
 */
const CHAIN_STEP = 0.0125, CHAIN_MAX = 64
const CHAIN_EYE = new THREE.Vector3(-0.475, SINK_TOP + 0.003, BASIN_BACK - 0.01)
const CHAIN_TEX = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 32; c.height = 64
  const g = c.getContext('2d')!
  g.clearRect(0, 0, 32, 64)
  g.strokeStyle = '#ffffff'; g.lineWidth = 7
  g.beginPath(); g.moveTo(9, 16); g.arc(16, 16, 7, Math.PI, 0); g.lineTo(23, 48); g.arc(16, 48, 7, 0, Math.PI); g.closePath(); g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const CHAIN_MAT = (() => {
  const m = new THREE.MeshStandardMaterial({ color: '#c8cdd4', map: CHAIN_TEX, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.35 })
  reflectStudio(m)
  return m
})()
const CHAIN_GEO = new THREE.PlaneGeometry(0.0085, 0.0165)
const CHAIN_UP = new THREE.Vector3(0, 1, 0), CHAIN_Q = new THREE.Quaternion(), CHAIN_TWIST = new THREE.Quaternion(), CHAIN_M = new THREE.Matrix4()
const CHAIN_P = new THREE.Vector3(), CHAIN_D = new THREE.Vector3(), CHAIN_S = new THREE.Vector3(1, 1, 1), CHAIN_NONE = new THREE.Matrix4().makeScale(0, 0, 0)
const CHAIN_PTS = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
const WATER = new THREE.MeshBasicMaterial({ color: '#cfeaf6', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })
const SPLASH = new THREE.MeshBasicMaterial({ color: '#e8f6fc', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })

/** the washer's progress ring, on its panel: a dark track, the arc round it as it washes (blue), whole once it's done (green), the seconds left
 * in its middle, a tick when it's done (drawn again only when what it shows changes) */
const RING_CANVAS = typeof document !== 'undefined' ? document.createElement('canvas') : null
if (RING_CANVAS) RING_CANVAS.width = RING_CANVAS.height = 128
const RING_TEX = RING_CANVAS ? new THREE.CanvasTexture(RING_CANVAS) : null
if (RING_TEX) RING_TEX.colorSpace = THREE.SRGBColorSpace
const RING_MAT = new THREE.MeshBasicMaterial({ map: RING_TEX, transparent: true, toneMapped: false, depthWrite: false })
let ringShown = ''
function paintRing(ph: DryerPhase, k: number, left: number) {
  const g = RING_CANVAS?.getContext('2d')
  const key = `${ph}|${Math.round(k * 60)}|${Math.ceil(left)}`
  if (!g || key === ringShown) return
  ringShown = key
  g.clearRect(0, 0, 128, 128)
  g.lineCap = 'round'
  g.lineWidth = 12
  g.strokeStyle = 'rgba(70,74,80,0.9)'; g.beginPath(); g.arc(64, 64, 48, 0, Math.PI * 2); g.stroke()
  if (ph === 'washing' || ph === 'clean') {
    g.strokeStyle = ph === 'clean' ? '#52f07a' : '#4aa8ff'
    g.beginPath(); g.arc(64, 64, 48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, k)); g.stroke()
  }
  g.fillStyle = ph === 'clean' ? '#52f07a' : '#cfe6ff'
  if (ph === 'washing') {
    g.font = '700 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(String(Math.max(1, Math.ceil(left))), 64, 67)
  } else if (ph === 'clean') {
    g.strokeStyle = '#52f07a'; g.lineWidth = 10
    g.beginPath(); g.moveTo(42, 66); g.lineTo(58, 82); g.lineTo(88, 48); g.stroke()
  }
  if (RING_TEX) RING_TEX.needsUpdate = true
}
const SOUND_V = new THREE.Vector3()
/** how far the washer's basket slides out once its door's right down (item 1889: 0.16, its plates still under the counter's edge as they went in) */
const RACK_OUT = 0.26

/**
 * (item 1889, the owner's 「在洗碗時應該會有泡泡」) The suds in the basin (game/service/suds): a sheet of small bubbles over the water, drawn on one flat
 * picture (round every bubble a bluish rim, a spot of light on it), as much of it as there is; dollops of foam standing on it, along the walls and
 * round what's soaking, all of them one draw; and the odd bubble got loose, drifting up and bursting. In the basin's own frame (sinkBasin's BASIN).
 */
const bubbleRing = (g: CanvasRenderingContext2D, x: number, y: number, r: number, body: number) => {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = `rgba(255,255,255,${body})`; g.fill()
  g.strokeStyle = 'rgba(150,185,206,0.85)'; g.lineWidth = Math.max(1, r * 0.16); g.stroke()
  g.beginPath(); g.arc(x - r * 0.35, y - r * 0.38, r * 0.2, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill()
}
const sudsPicture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const SUDS_MAT = new THREE.MeshBasicMaterial({ color: '#dde4e8', transparent: true, depthWrite: false, toneMapped: false, opacity: 0, map: sudsPicture(512, 460, (g) => {
  // (kept in from the basin's rounded corners; the big ones first, the small ones between them)
  let s = 7
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (const [n, a, b] of [[190, 15, 24], [420, 8, 14], [700, 3, 7]] as const) for (let i = 0; i < n; i++) {
    const x = rnd() * 512, y = rnd() * 460, r = a + rnd() * (b - a), m = 40
    const cx = Math.max(m - x, x - (512 - m), 0), cy = Math.max(m - y, y - (460 - m), 0)
    if (Math.hypot(cx, cy) > m - r - 1 || x < r + 1 || y < r + 1 || x > 511 - r || y > 459 - r) continue
    bubbleRing(g, x, y, r, 0.86)
  }
}) })
const BUBBLE_MAT = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: sudsPicture(64, 64, (g) => {
  const f = g.createRadialGradient(32, 32, 12, 32, 32, 30)
  f.addColorStop(0, 'rgba(255,255,255,0.08)'); f.addColorStop(0.72, 'rgba(206,232,246,0.28)'); f.addColorStop(0.94, 'rgba(255,255,255,0.95)'); f.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = f; g.fillRect(0, 0, 64, 64)
  g.lineCap = 'round'; g.lineWidth = 3
  g.strokeStyle = 'rgba(255,170,205,0.75)'; g.beginPath(); g.arc(32, 32, 24, 0.35, 1.5); g.stroke()
  g.strokeStyle = 'rgba(150,220,255,0.8)'; g.beginPath(); g.arc(32, 32, 24, 3.4, 4.4); g.stroke()
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(22, 20, 5, 3.4, -0.7, 0, Math.PI * 2); g.fill()
}) })
const BUBBLE_GEO = new THREE.PlaneGeometry(1, 1)
/** the dollops on the water: across the basin and out to its front, and how big (metres): the first along the front and by the plates, the last along the back */
const DOLLOPS: [number, number, number][] = [[-0.13, 0.215, 0.05], [0.06, 0.225, 0.046], [0.22, 0.17, 0.05], [-0.255, 0.12, 0.048], [-0.03, 0.235, 0.036], [0.15, 0.225, 0.038], [-0.21, 0.2, 0.04],
  [0.262, 0.07, 0.042], [-0.268, 0.02, 0.04], [0.2, 0.225, 0.03], [-0.17, 0.16, 0.034], [0.1, 0.18, 0.032], [0.258, -0.03, 0.036], [-0.25, -0.07, 0.034], [0.005, 0.19, 0.028], [0.17, 0.12, 0.03],
  [-0.12, -0.08, 0.04], [0.12, -0.09, 0.04], [0.02, -0.105, 0.034], [-0.2, -0.045, 0.03], [0.2, -0.085, 0.032], [-0.05, -0.12, 0.03], [0.266, 0.14, 0.03], [-0.275, 0.17, 0.028]]
const SUDS_M = new THREE.Matrix4(), SUDS_P = new THREE.Vector3(), SUDS_S3 = new THREE.Vector3(), SUDS_Q = new THREE.Quaternion(), SUDS_Q2 = new THREE.Quaternion()
type Loose = { t: number; x: number; y: number; z: number; r: number; w: number }

/** the sink itself (what stands on it is SinkPart's), its tap's handle turned to run the water by hand (the owner's); the washer worked by hand
 * too (its door and its basket) */
/** the step stool before the basin (blender/stepstool.py, item 221, the owner's, 2026-11-16: 「在流理台前面加一張小矮凳，供給使用者洗碗盤用」):
 * in the sink's own frame (its metres), stood before the basin; toon-shaded and inked as the room's things are, one batch by material. Its
 * StepStoolTop empty kept, for GuestBar3D to stand those washing on it */
const STEP_STOOL_URL = import.meta.env.BASE_URL + 'models/stepStool.glb'
useGLTF.preload(STEP_STOOL_URL)
/** where it stands in the sink's frame: its middle before the basin's (the basin's x from -0.71 to -0.09), its back clear of the noren
 * hung before the cupboard (its foot sways out to 0.415; at 0.435 a corner of the top went into it: clips.mjs) (blender/sink.py) */
export const STEP_STOOL_AT: [number, number, number] = [-0.4, 0, 0.66]
export function StepStoolModel() {
  const gltf = useGLTF(STEP_STOOL_URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const r = (gltf.scene.getObjectByName('StepStool') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    const made = new Map<THREE.Material, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) { t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null }); t.name = src.name; made.set(src, t) }
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, () => false, { width: 0.008, weld: true })
    return mergeByMaterial(r, (o) => o.name === 'StepStoolTop')
  }, [gltf])
  // (item 1180, the owner's 「且可以hover」: pointed at, it says what it is, as the things there's nothing to do with do (no glow, the cursor as
  // it is: a glow and a pointing hand say it can be clicked))
  return <primitive object={model} {...nameOver(STEP_STOOL_TIP[0], STEP_STOOL_TIP[1])} />
}
/** what the step stool's tag says */
const STEP_STOOL_TIP = ['踏台', '站上去洗碗的矮木台，流理台才不會太高'] as const

export function SinkModel() {
  useStudio()
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { root, tip, floor, handle, faucet, tapBox, door, rack, rackZ, ringAt, steamAt, plug, plugAt, plugOut, ringTop, chain, pool, poolY, base, rise, basinAt, suds, dollops, bubbles } = useMemo(() => {
    const r = gltf.scene.clone(true)
    // (what stands on it taken off: each placed as a piece of its own)
    for (const set of SINK_SETS) r.getObjectByName(set.node)?.removeFromParent()
    // (the plug and its ring, lifted in and out of the drain as one, turned about the drain's middle; the water, raised as it fills)
    r.updateMatrixWorld(true)
    const lift = (n: string) => { const o = r.getObjectByName(n)!, m = o.matrixWorld.clone(); o.removeFromParent(); m.decompose(o.position, o.quaternion, o.scale); return o }
    const pool = lift('SinkWater') as THREE.Mesh
    const base = new THREE.Box3().setFromObject(pool).min.y, poolY = pool.position.y
    const plug = new THREE.Group()
    for (const n of ['SinkPlug', 'SinkPlugRing']) plug.add(lift(n))
    const plugBox = new THREE.Box3().setFromObject(plug)
    const plugAt = plugBox.getCenter(new THREE.Vector3())
    for (const o of plug.children) o.position.sub(plugAt)
    plug.position.copy(plugAt)
    // (out of the drain it stands on the counter by the tap: its foot on the counter's top; and its ring's top, where the chain's made fast)
    const plugOut = new THREE.Vector3(PLUG_REST.x - plugAt.x, PLUG_REST.y + (plugAt.y - plugBox.min.y) - plugAt.y, PLUG_REST.z - plugAt.z)
    const ringTop = plugBox.max.y - plugAt.y
    const chain = new THREE.InstancedMesh(CHAIN_GEO, CHAIN_MAT, CHAIN_MAX)
    chain.frustumCulled = false
    chain.raycast = () => {}
    chain.castShadow = false
    const top = r.getObjectByName('SinkWaterTop')!.getWorldPosition(new THREE.Vector3()).y
    // (and the tap's handle, turned as the water's turned on and off: in a group of its own, to take the pointer; and the washer's door,
    // turned down about its hinge as it's loaded and emptied, and its basket, slid out with it (the plates' marks in it go with it))
    const handle = r.getObjectByName('SinkTapHandle')!
    handle.removeFromParent()
    // (and the rest of the tap, its foot, body, spout and mouth, with it: the whole tap takes the pointer, not its lever alone (item 196, the
    // owner's 「我還是沒法用流理台桌來手動洗碗」: told to turn the water on, he clicked the tap, and its spout and body were the basin's, the
    // basin's hint again and the water never on; of the points on the tap, three in four were taken by the basin))
    const faucet = new THREE.Group()
    for (const n of ['SinkTapFoot', 'SinkTapBody', 'SinkTapSpout', 'SinkTapMouth', 'SinkTapScreen']) if (r.getObjectByName(n)) faucet.add(lift(n))
    // (the handle's box, a couple of centimetres over every way: more of it to point at (item 215); not the whole tap's, whose spout reaches
    // out over the middle of the basin, over the plug: a box round it all took the plug's, the basin's and the dirty plates' clicks)
    const tb = new THREE.Box3().setFromObject(handle)
    const tapBox = { at: tb.getCenter(new THREE.Vector3()), size: tb.getSize(new THREE.Vector3()).addScalar(0.03).toArray() as [number, number, number] }
    const door = r.getObjectByName('SinkDryerDoor')!
    const doorAt = door.position.clone()
    door.removeFromParent()
    const rack = r.getObjectByName('SinkDryerRack')!
    const rackAt = rack.position.clone()
    rack.removeFromParent()
    dressSink(r)
    dressSink(handle)
    dressSink(faucet)
    dressSink(door)
    dressSink(rack)
    r.updateMatrixWorld(true)
    const at = (n: string) => r.worldToLocal(r.getObjectByName(n)!.getWorldPosition(new THREE.Vector3()))
    // (item 1889: the suds: the sheet of them, the dollops on it, the bubbles loose over it; in the scene from the first, none drawn till there are some)
    const basinAt = at('SinkBasin').setY(0)
    const suds = new THREE.Mesh(new THREE.PlaneGeometry(BASIN.x * 2 - 0.016, BASIN.z * 2 - 0.016).rotateX(-Math.PI / 2), SUDS_MAT)
    suds.name = 'sink-suds'
    suds.renderOrder = 3
    const dollops = new THREE.InstancedMesh(FOAM_GEO, FOAM_MAT, DOLLOPS.length)
    dollops.name = 'sink-foam'
    const bubbles = new THREE.InstancedMesh(BUBBLE_GEO, BUBBLE_MAT, BUBBLES.most)
    bubbles.name = 'sink-bubbles'
    bubbles.renderOrder = 4
    for (const m of [suds, dollops, bubbles]) { m.raycast = () => {}; m.castShadow = false; m.frustumCulled = m === suds }
    dollops.count = bubbles.count = 0
    const tip = at('SinkSpoutTip'), floor = at('SinkBasinFloor'), ringAt = at('SinkDryerRing'), steamAt = at('SinkDryerSteam')
    dressSink(plug)
    // (item 1830: a click pulls it out: its line, round its rubber and its ring)
    inkModel(plug, () => false, { width: 0.0014, weld: true })
    mergeByMaterial(plug)
    pool.material = POOL
    pool.renderOrder = 2
    pool.raycast = () => {}
    // (never moving: a mesh or two for each material, its ink one line; the marks the game reads (the tap's mouth, the basin's floor) kept)
    plainColours(r)
    mergeByMaterial(r)
    mergeByMaterial(handle)
    plainColours(faucet)
    mergeByMaterial(faucet)
    mergeByMaterial(door)
    mergeByMaterial(rack)
    door.position.copy(doorAt)
    rack.position.copy(rackAt)
    return { root: r, tip, floor, handle, faucet, tapBox, door, rack, rackZ: rackAt.z, ringAt, steamAt, plug, plugAt, plugOut, ringTop, chain, pool, poolY, base, rise: top - base, basinAt, suds, dollops, bubbles }
  }, [gltf])
  // (the plug's way out of the drain and back: 0 in, 1 lying beside it)
  const plugK = useRef(SINK.plug ? 0 : 1)
  // (the washer's door eased down and up; it drops forward, about its foot)
  const opened = useRef(0)
  // (what it was doing a moment ago, when it finished, and its steam's strength)
  const was = useRef<DryerPhase>(dryerPhase(DRYER))
  const doneAt = useRef(-1e9)
  const steam = useRef(0)
  // (the handle a quarter turn round while the water's on, turned there and back, heard as it's turned)
  const turn = useRef(0)
  const wasOn = useRef(SINK.tap)
  // (item 1889: how stirred the water is; the bubbles loose, and how long till the next; when the washer's door was let down on what's been washed)
  const stir = useRef(0)
  const loose = useRef<Loose[]>([])
  const nextLoose = useRef(0)
  const puffAt = useRef(-1e9)
  const puffed = useRef(false)
  // the tap running while the plates are being washed: a stream from its mouth to the basin's floor, wavering, a splash ring where it lands
  const stream = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  const len = tip.y - floor.y
  // (what the tap, the plug, the washer's door and its basket say: game/service/sinkSays, short and in the page's language (item 1059))
  const says = () => tapSays(SINK.tap, SINK.washing)
  const plugSays = () => plugSaysOf(SINK.plug)
  // (what the washer's door and its basket say, as it is now)
  const doorSays = () => doorSaysOf(DRYER)
  const rackSays = () => rackSaysOf(SINK.dirty, DRYER)
  // (which of the washer's is pointed at: its tag kept up to date as it counts down, and as it's loaded and emptied by the staff)
  const hov = useRef<'door' | 'rack' | 'basin' | null>(null)
  useFrame(({ clock, camera }, dt) => {
    // (a plate in the player's hand (item 224): it says how it's coming on, not what's under it)
    if (HAND_WASH.held) { /* (the plate's own) */ }
    else if (hov.current === 'door') setTip({ title: '洗碗機', hint: doorSays() })
    else if (hov.current === 'rack') setTip({ title: '洗碗籃', hint: rackSays() })
    else if (hov.current === 'basin') setTip({ title: '流理台', hint: basinHint() })
    const on = SINK.washing || SINK.tap
    // (the basin's water: filled by the tap with the plug in, let out by the drain without it, never over the overflow (game/sinkWater))
    const waterWas = SINK.water
    SINK.water = waterTick(SINK.water, on, SINK.plug, tick(dt))
    // (the washing-up liquid goes with the water: the basin let out, none left in it (squeezed onto the sponge, with none standing, it stays))
    SINK.soap = soapWith(SINK.soap, waterWas, SINK.water)
    // (item 1889: stirred as it's washed in: rocking a little, settling after)
    const rub = SINK.rub, now = clock.elapsedTime
    SINK.rub = 0
    stir.current += ((rub > 0 ? 1 : on ? 0.6 : 0) - stir.current) * Math.min(1, tick(dt) * 3)
    pool.position.y = poolY + rise * SINK.water + 0.0015 * Math.sin(now * 6.3) * stir.current
    pool.rotation.set(0.007 * Math.sin(now * 5.1) * stir.current, 0, 0.007 * Math.sin(now * 4.3 + 1) * stir.current)
    // (and the suds on it: more as it's rubbed with the liquid, rinsed off by the tap, gone down the drain with the water)
    SINK.suds = sudsStep(SINK.suds, tick(dt), { rub, tap: on, draining: !SINK.plug && !on && waterWas > 0.002 })
    {
      const k = SINK.suds, y = Math.max(floor.y + 0.006, base + rise * SINK.water) + 0.003
      suds.visible = k > 0.01
      SUDS_MAT.opacity = Math.min(0.96, k * 1.5)
      suds.position.set(basinAt.x, y, basinAt.z)
      dollops.count = k > 0.01 ? DOLLOPS.length : 0
      if (dollops.count) {
        for (let i = 0; i < DOLLOPS.length; i++) {
          const [x, z, r] = DOLLOPS[i], s = Math.max(1e-4, (r / 0.016) * dollopAt(k, i, DOLLOPS.length) * (1 + 0.05 * Math.sin(now * 3.1 + i * 1.7)))
          dollops.setMatrixAt(i, SUDS_M.compose(SUDS_P.set(basinAt.x + x, y + 0.004 * s * 0.4 + 0.002 * Math.sin(now * 4 + i) * stir.current, basinAt.z + z), SUDS_Q.setFromAxisAngle(CHAIN_UP, i * 1.3), SUDS_S3.set(s, s * 0.62, s)))
        }
        dollops.instanceMatrix.needsUpdate = true
      }
      const L = loose.current
      nextLoose.current -= tick(dt) * rub
      if (rub > 0 && nextLoose.current <= 0 && k > 0.12 && L.length < BUBBLES.most && root.parent) {
        nextLoose.current = BUBBLES.every * (0.7 + 0.6 * Math.random())
        root.parent.worldToLocal(SUDS_P.copy(SINK.rubAt))
        L.push({ t: 0, x: SUDS_P.x + (Math.random() - 0.5) * 0.12, y: SUDS_P.y + 0.02, z: SUDS_P.z + (Math.random() - 0.5) * 0.08, r: 0.026 + 0.026 * Math.random(), w: Math.random() * 6 })
      }
      for (let i = L.length - 1; i >= 0; i--) { L[i].t += tick(dt); if (L[i].t >= BUBBLES.life) L.splice(i, 1) }
      bubbles.count = L.length
      if (L.length && root.parent) {
        // (turned to whoever's looking)
        SUDS_Q.copy(root.parent.getWorldQuaternion(SUDS_Q2)).invert().multiply(camera.quaternion)
        L.forEach((b, i) => {
          const a = bubbleAt(b.t), s = b.r * a.size
          bubbles.setMatrixAt(i, SUDS_M.compose(SUDS_P.set(b.x + 0.025 * Math.sin(b.t * 2.4 + b.w), b.y + BUBBLES.up * a.up, b.z + 0.02 * Math.cos(b.t * 1.9 + b.w)), SUDS_Q, SUDS_S3.set(s, s, s)))
        })
        bubbles.instanceMatrix.needsUpdate = true
      }
    }
    POOL.opacity = SINK.water > 0.002 ? 0.38 : 0
    // (the plug lifted out and laid by the drain, or back in: up out of the hole first, then over)
    plugK.current += ((SINK.plug ? 0 : 1) - plugK.current) * Math.min(1, tick(dt) * 6)
    const k = plugK.current
    // (up out of the hole and over the basin's back wall in an arc, down on the counter by the tap; a little tipped on the way)
    plug.position.set(plugAt.x + plugOut.x * k, plugAt.y + plugOut.y * k + Math.sin(Math.PI * k) * 0.12, plugAt.z + plugOut.z * k)
    plug.rotation.z = 0.15 * Math.sin(Math.PI * k)
    // (the chain from its eye on the rim over the edge, down the wall and along the floor to the plug's ring; the wall and floor runs drawn
    // in as the plug comes out, so it's the rim to the ring on the counter)
    {
      const [a, b, c, d] = CHAIN_PTS
      a.copy(CHAIN_EYE)
      b.set(CHAIN_EYE.x, SINK_TOP + 0.003, BASIN_BACK + 0.006)
      c.set(THREE.MathUtils.lerp(CHAIN_EYE.x, plug.position.x, 0.35), BASIN_FLOOR + 0.004, BASIN_BACK + 0.012).lerp(b, k)
      d.copy(plug.position).y += ringTop
      let n = 0, carry = 0
      for (let i = 0; i < 3 && n < CHAIN_MAX; i++) {
        const p0 = CHAIN_PTS[i], p1 = CHAIN_PTS[i + 1]
        const len = p0.distanceTo(p1)
        if (len < 1e-5) continue
        CHAIN_D.copy(p1).sub(p0).divideScalar(len)
        CHAIN_Q.setFromUnitVectors(CHAIN_UP, CHAIN_D)
        for (let s = carry; s < len && n < CHAIN_MAX; s += CHAIN_STEP, n++) {
          CHAIN_P.copy(p0).addScaledVector(CHAIN_D, s)
          CHAIN_TWIST.setFromAxisAngle(CHAIN_D, n % 2 ? Math.PI / 2 : 0).multiply(CHAIN_Q)
          chain.setMatrixAt(n, CHAIN_M.compose(CHAIN_P, CHAIN_TWIST, CHAIN_S))
        }
        carry = (carry + Math.ceil((len - carry) / CHAIN_STEP) * CHAIN_STEP) - len
      }
      for (let i = n; i < CHAIN_MAX; i++) chain.setMatrixAt(i, CHAIN_NONE)
      chain.instanceMatrix.needsUpdate = true
    }
    // (heard running, as loud as it's near)
    const near = Math.max(0, Math.min(1, 1 - (root.getWorldPosition(SINK_AT_V).distanceTo(camera.position) - 1.5) / 7))
    tapRunning('sink', on ? near : 0)
    // (item 1889: its lever turned by whoever's washing too: the water ran with it shut)
    if (on !== wasOn.current) { wasOn.current = on; if (SINK.tap || near > 0) tapTurnSound(on, SINK.tap ? Math.max(0.35, near) : near * 0.6) }
    turn.current += ((on ? 1 : 0) - turn.current) * Math.min(1, tick(dt) * 8)
    handle.rotation.y = turn.current * (Math.PI / 2)
    // (the washer: done just now, a chime and a breath of steam; its door down while someone's at it or the player's let it down, ajar
    // once it's done; its basket out once the door's right down; its lamp, its ring, its spray)
    const ph = dryerPhase(DRYER)
    if (ph === 'clean' && was.current === 'washing') { doneAt.current = performance.now(); washerChime(root.localToWorld(SOUND_V.copy(ringAt))) }
    if (ph === 'washing' && was.current !== 'washing') washerStart(root.localToWorld(SOUND_V.copy(ringAt)))
    was.current = ph
    const want = Math.max(DRYER.open, DRYER.manual ? 1 : 0, ph === 'clean' ? 0.15 : 0)
    opened.current += (want - opened.current) * Math.min(1, tick(dt) * 7)
    door.rotation.x = opened.current * (Math.PI / 2)
    rack.position.z = rackZ + RACK_OUT * Math.min(1, Math.max(0, (opened.current - 0.55) / 0.45))
    DRYER_LAMP.color.copy(ph === 'washing' ? LAMP_RUN : ph === 'clean' ? LAMP_DONE : LAMP_OFF)
    const left = DRYER.left ?? 0
    paintRing(ph, ph === 'washing' ? 1 - left / DRY_S : ph === 'clean' ? 1 : 0, left)
    tapRunning('washer', ph === 'washing' ? near * 0.45 : 0)
    // (item 1889: a wisp of it out round the door as it washes; a cloud as the door's let down on what's just been washed)
    if (opened.current > 0.3 && ph === 'clean') { if (!puffed.current) { puffed.current = true; puffAt.current = performance.now() } } else if (ph !== 'clean' && opened.current < 0.2) puffed.current = false
    steam.current = Math.max(ph === 'washing' ? 0.3 : 0, Math.max(0, 1 - (performance.now() - doneAt.current) / 7000) * (0.4 + 0.4 * opened.current), Math.max(0, 1 - (performance.now() - puffAt.current) / 4000))
    const t = clock.elapsedTime
    // (the owner rinsing a plate under it (item 174): the stream stops on the plate's face, no ring on the water under it)
    let stop: number | null = null
    if (on && HAND_WASH.stream && stream.current?.parent) {
      const y = stream.current.parent.worldToLocal(STOP_AT.copy(HAND_WASH.stream)).y
      if (y > floor.y && y < tip.y - 0.002) stop = y
    }
    if (stream.current) {
      stream.current.visible = on
      if (on) {
        const from = stop ?? floor.y
        stream.current.scale.set(1 + Math.sin(t * 31) * 0.12, (tip.y - from) / len, 1 + Math.cos(t * 27) * 0.12)
        stream.current.position.y = from + (tip.y - from) / 2
      }
    }
    if (ring.current) {
      ring.current.visible = on && stop === null
      if (on) { const k = 1 + ((t * 2.4) % 1) * 1.6; ring.current.scale.set(k, k, k); (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - ((t * 2.4) % 1)) }
      // (where the stream lands: on the water once there's any)
      ring.current.position.y = SINK.water > 0.002 ? Math.max(floor.y + 0.004, base + rise * SINK.water + 0.002) : floor.y + 0.004
    }
  })
  const doorClick = (e: Parameters<NonNullable<ReturnType<typeof tipOver>['onPointerOver']>>[0] & { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (getEdit().on) return
    const at = door.getWorldPosition(SOUND_V)
    if (!canOpen(DRYER)) { washerBeep(at); tipOver('洗碗機', doorSays()).onPointerOver(e); return }
    if (DRYER.manual) {
      DRYER.manual = false
      if (shutStarts(DRYER)) DRYER.left = DRY_S
      coolerDoorSound(false, 0.5)
    } else {
      DRYER.manual = true
      coolerDoorSound(true, 0.5)
    }
    tipOver('洗碗機', doorSays()).onPointerOver(e)
  }
  const rackClick = (e: Parameters<NonNullable<ReturnType<typeof tipOver>['onPointerOver']>>[0] & { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (getEdit().on || (!DRYER.manual && DRYER.open < 1)) return
    DRYER.ask = 1
    window.setTimeout(() => tipOver('洗碗籃', rackSays()).onPointerOver(e), 60)
  }
  return (
    <group>
      {/* (the sink itself: pointed at, it says how much water's in its basin and whether the plug's in) */}
      <group ref={(g) => { WASH_GUIDE.basin = g }} onPointerOver={(e) => { e.stopPropagation(); if (getEdit().on || HOVER.paused || HAND_WASH.held) return; hov.current = 'basin'; aimTip(e); const cur = e.nativeEvent?.target as HTMLElement | null; if (cur?.style && SINK.dirty > 0) cur.style.cursor = 'pointer'; setTip({ title: '流理台', hint: basinHint() }); if (SINK.dirty > 0) guideOn() }}
        onPointerOut={(e) => { if (hov.current === 'basin') hov.current = null; const cur = e.nativeEvent?.target as HTMLElement | null; if (cur?.style && cur.style.cursor === 'pointer' && !POINTER_HINT.hand) cur.style.cursor = ''; if (!HOVER.paused) setTip(null); guideOff() }}
        onPointerDown={(e) => { if (getEdit().on || HAND_WASH.held || e.nativeEvent.button !== 0) return; if ((SINK.dirty > 0 || HAND_WASH.soaking) && HAND_WASH.take?.(e.nativeEvent.clientX, e.nativeEvent.clientY)) e.stopPropagation() }}
        onClick={(e) => { e.stopPropagation(); if (getEdit().on || HAND_WASH.held) return; setTip({ title: '流理台', hint: basinHint() }); guideOn() }}>
        <primitive object={root} />
      </group>
      <primitive object={pool} />
      {/* (item 1889: the suds on the water, and the bubbles over it) */}
      <primitive object={suds} />
      <primitive object={dollops} />
      <primitive object={bubbles} />
      {/* (the plug: pointed at it lights and says so; clicked, it's pulled out and laid by the drain, or put back in) */}
      <group ref={(g) => { WASH_GUIDE.plug = g }} onPointerDown={stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; tipOver('塞子', plugSays()).onPointerOver(e) }}
        onPointerOut={(e) => { if (getEdit().on) return; tipOver('塞子', '').onPointerOut(e) }}
        onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; SINK.plug = !SINK.plug; tapTurnSound(SINK.plug, 0.4); guideOff(); tipOver('塞子', plugSays()).onPointerOver(e) }}>
        <primitive object={plug} />
        {/* (a box round it a little bigger than it, unseen, to point at: it's a coin's size down in the basin (item 215)) */}
        <mesh visible={false} position={plugAt}><boxGeometry args={[0.07, 0.04, 0.07]} /></mesh>
      </group>
      <primitive object={chain} />
      {/* (the washer's door: pointed at it lights and says what the washer's doing; clicked, down or up (not while it washes)) */}
      <group ref={(g) => { WASH_GUIDE.door = g }} onPointerDown={stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; hov.current = 'door'; tipOver('洗碗機', doorSays()).onPointerOver(e) }}
        onPointerOut={(e) => { if (hov.current === 'door') hov.current = null; if (getEdit().on) return; tipOver('洗碗機', '').onPointerOut(e) }}
        onClick={doorClick}>
        <primitive object={door} />
      </group>
      {/* (its basket, behind the door: once the door's down, clicked, the sink's dirty plates put in it) */}
      <group ref={(g) => { WASH_GUIDE.rack = g }} onPointerDown={stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; hov.current = 'rack'; tipOver('洗碗籃', rackSays()).onPointerOver(e) }}
        onPointerOut={(e) => { if (hov.current === 'rack') hov.current = null; if (getEdit().on) return; tipOver('洗碗籃', '').onPointerOut(e) }}
        onClick={rackClick}>
        <primitive object={rack} />
      </group>
      {/* (its progress ring, lit on its panel) */}
      <mesh position={ringAt} material={RING_MAT} raycast={() => {}} renderOrder={2}>
        {/* (item 1889: 3.4 cm, nobody could read the seconds off it) */}
        <planeGeometry args={[0.078, 0.078]} />
      </mesh>
      {/* (the breath of steam out of its door as it finishes) */}
      <Steam position={[steamAt.x, steamAt.y, steamAt.z]} level={steam} width={0.6} height={0.85} opacity={0.95} layers={3} speed={0.16} />
      {/* (the tap, its handle and the rest of it: pointed at it lights and says so; clicked, the water's turned on, or off) */}
      <group ref={(g) => { WASH_GUIDE.tap = g }} onPointerDown={stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; tipOver('水龍頭', says()).onPointerOver(e) }}
        onPointerOut={(e) => { if (getEdit().on) return; tipOver('水龍頭', '').onPointerOut(e) }}
        onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; SINK.tap = !SINK.tap; guideOff(); tipOver('水龍頭', says()).onPointerOver(e) }}>
        <primitive object={handle} />
        <primitive object={faucet} />
        {/* (a box round its handle, unseen, a little bigger, to point at (item 215: in the sink's view the tap's a thin rod, and the owner
            couldn't find where to click it; lit as the next step, it shows itself)) */}
        <mesh visible={false} position={tapBox.at}><boxGeometry args={tapBox.size} /></mesh>
      </group>
      <mesh ref={stream} position={[tip.x, floor.y + len / 2, tip.z]} material={WATER} visible={false}>
        <cylinderGeometry args={[0.007, 0.009, len, 8, 1, true]} />
      </mesh>
      <mesh ref={ring} position={[floor.x, floor.y + 0.004, floor.z]} rotation-x={-Math.PI / 2} material={SPLASH.clone()} visible={false}>
        <ringGeometry args={[0.012, 0.022, 20]} />
      </mesh>
    </group>
  )
}
/** the sink as washing up by hand sees it (game/handWash) */
/** where the tap's stream stops on a plate held under it (the owner's washing, or the player's own: item 224) */
const STOP_AT = new THREE.Vector3()
const handSink = () => ({ dirty: SINK.dirty, drain: DRAIN, plug: SINK.plug, water: SINK.water, soap: SINK.soap, sponge: SINK.sponge, tap: SINK.tap })
/** what lights up as the next thing to click to wash up by hand (item 215): the plug, the tap, the washing-up liquid, the sponge, the
 * draining basket (each set as it's drawn); lit while the dirty plates or the basin are pointed at, put out as the pointer leaves */
// (and where a plate carried is let go (item 458): the basin, the washer's door and its basket (item 460))
export const WASH_GUIDE: Record<'plug' | 'tap' | 'soap' | 'sponge' | 'basket' | 'basin' | 'door' | 'rack', THREE.Object3D | null> = { plug: null, tap: null, soap: null, sponge: null, basket: null, basin: null, door: null, rack: null }
let guideLit: THREE.Object3D | null = null
export function guideOn() {
  const want = GUIDE_OF[handStep(handSink())]
  const o = want ? WASH_GUIDE[want] : null
  if (o === guideLit) return
  guideOff()
  if (o) { glowOn(o); guideLit = o }
}
export function guideOff() {
  if (guideLit) glowOff(guideLit)
  guideLit = null
}
/** what the basin says pointed at: its water, plug and dirty plates, then who's at it or the next step of washing up by hand (item 103);
 * the bowls, the renge and the chopsticks waiting in it for the washer (item 600: they go in its bowls' rack and cutlery basket, never the
 * draining basket) after. Two lines, three with the bowls (item 1059, the owner's 「沒翻譯好，且文字太長」: it ran to six, in Chinese only) */
export const basinHint = () => basinHintOf({ water: SINK.water, plug: SINK.plug, dirty: SINK.dirty, step: handStep(handSink()), boss: !!HAND_WASH.boss,
  asked: HAND_WASH.ask === 'wash', ware: wareCount(WARE.sink) > 0 ? sinkWareSays(WARE.sink) : '' })
/** how far a bin's lid lifts (rad); how far it stands open with the bin heaped over full (it won't shut on it) */
// (item 1956: up to 5 degrees short of upright, its stop: its hinge 3.5 cm off the wall, the food's with its bar 5 cm thick, clear of the wall there. It leant on the wall
// (item 434))
const BIN_LID_OPEN = 1.48
// (item 1956: how much of its way open: 9 degrees up)
const BIN_LID_AJAR = 0.2
/** (item 1381) a sink bin's lid's turn about its hinge, `k` open (0 shut .. 1 stood open) */
export const binLidTurn = (k: number) => -BIN_LID_OPEN * k * k * (3 - 2 * k)
/** (item 1956) its pedal, on a rod to its lid: its tread down to just off the floor with the lid stood open, however it's opened (a foot on it, a hand to the lid) (rad, about its
 * axle) */
const BIN_PEDAL_DOWN = 0.2
export const binPedalTurn = (k: number) => BIN_PEDAL_DOWN * k * k * (3 - 2 * k)
/** each bin's own parts (item 208): its lid on its hinge and its pedal on its axle, its bag and what's in it (raised as it fills, taken out with the bag), and the bags
 * carried out and the new one brought back (copies for the stock keeper's hands, GuestBar3D: hidden here) */
const BIN_OWN = new Set(['SinkBinLid', 'SinkBinRecLid', 'SinkBinPedal', 'SinkBinRecPedal', 'SinkBinLiner', 'SinkBinRecLiner', 'SinkBinHeap', 'SinkBinRecHeap', 'SinkBinBag', 'SinkBinRecBag',
  'SinkBinNewBag', 'SinkFoodLid', 'SinkFoodPedal', 'SinkFoodLiner', 'SinkFoodHeap', 'SinkFoodBag'])
/** (item 1553) the bags for carrying, hidden in their bins */
const PUMP_PARTS = /^SinkDetergent(Pump|Head|Spout)$/
/** (item 1889) how far the bottle's pump goes down, and how long it's down and up again (s) */
const PUMP_DOWN = 0.018, PUMP_S = 0.34
const BIN_BAGS = ['SinkBinBag', 'SinkBinRecBag', 'SinkBinNewBag', 'SinkFoodBag']
/** the bags tied up and carried out of the bins, and the new one brought back folded (item 208): each a copy of the model's own, dressed as
 * the sink is, its knot (its origin) at the hands, for the stock keeper to carry */
export function useBinBags() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    const one = (name: string) => {
      const src = gltf.scene.getObjectByName(name)
      const o = src ? src.clone(true) : new THREE.Group()
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      o.visible = false
      dressSink(o)
      return o
    }
    return { rubbish: one('SinkBinBag'), recycle: one('SinkBinRecBag'), food: one('SinkFoodBag'), fresh: one('SinkBinNewBag') }
  }, [gltf])
}
/** what a bin says pointed at: how full it is and with what, whether its bag is out (item 208); each its own (item 434, the owner's 「怎兩個一起
 *亮?」: pointed at either, both lit and the one tip spoke of both) */
const pctOf = (k: number) => Math.min(100, Math.round(k * 100))
const BIN_NAME: Record<BinKind, string> = { rubbish: '一般垃圾桶', recycle: '資源回收桶', food: '剩菜廚餘桶' }
/** (item 1956) lit a tenth of the usual under the pointer, as the meters' dials (hoverGlow's glowK): all of it, a bin was one flat cream, its lid's colour and its sticker gone, which say
 * what goes in it; at a sixth the three lids' colours still ran together */
const BIN_SOFT = { glowK: 0.1 }
function binSays(kind: BinKind) {
  const b = SINK_BIN.b, k = b[kind]
  // (the recycling by what it is, for the bins outside (item 1178: 「記得分類」)); (item 1553) the food bin's: what the customers left
  const what = kind === 'rubbish' ? '竹籤、魚骨、衛生紙' : kind === 'food' ? '客人吃剩的菜、盤飾' : `寶特瓶 ${b.pet}、空罐 ${b.cans}、玻璃瓶 ${b.glass}`
  const level = k <= 0 ? '空的' : k >= EMPTY_AT ? `滿了 ${pctOf(k)}%，等倉儲來倒` : `${pctOf(k)}%（${what}）`
  // (its bag out: carried out of the front door to the bins there (item 1178), a new one to come)
  const out = SINK_BIN.out === kind ? '｜倉儲拿到後院倒，等他換新袋子' : ''
  return `${level}${out}｜${SINK_BIN.lids[kind].open ? '點一下蓋上' : '點一下掀開蓋子'}`
}
/** the sponge taken up: lifted off its dish this far */
const SPONGE_UP = 0.05
/** one of what stands on the sink (SINK_SETS' node), in the sink's own frame: Decor's SinkAt sets it where the sink is, in a Movable of its own */
export function SinkPart({ node }: { node: string }) {
  useStudio()
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const src = gltf.scene.getObjectByName(node)
    if (!src) return new THREE.Group()
    const r = src.clone(true)
    dressSink(r)
    plainColours(r)
    // (the bins' lids left whole, each on its hinge, to be lifted (items 136, 208); their bags and what's in them their own, to be raised as
    // they fill and taken out; the bags for carrying hidden (item 208))
    // (and each bin a group of its own, merged by itself (item 434): pointed at, only it lights)
    if (node === 'SinkBinSet') {
      const sides = { rubbish: new THREE.Group(), recycle: new THREE.Group() }
      sides.rubbish.name = 'SinkBinRubbish'
      sides.recycle.name = 'SinkBinRecycle'
      for (const c of [...r.children]) (c.name.startsWith('SinkBinRec') ? sides.recycle : sides.rubbish).add(c)
      for (const g of [sides.rubbish, sides.recycle]) { r.add(g); mergeByMaterial(g, (o) => BIN_OWN.has(o.name)) }
      r.userData.sides = sides
    } else if (node === 'SinkDetergentSet') {
      // (item 1889: its pump by itself, to go down as it's pressed)
      const pump = new THREE.Group()
      for (const c of [...r.children]) if (PUMP_PARTS.test(c.name)) pump.add(c)
      mergeByMaterial(r)
      mergeByMaterial(pump)
      r.add(pump)
      r.userData.pump = pump
    } else mergeByMaterial(r, (o) => BIN_OWN.has(o.name))
    for (const nm of BIN_BAGS) { const o = r.getObjectByName(nm); if (o) o.visible = false }
    return r
  }, [gltf, node])
  // (a box a little bigger than it, in its own frame, to point at (item 215): the washing-up liquid and the sponge are small. The draining rack's from its
  // foot to its hoop (item 1955: blender/sink.py's two corners of it): it's wire, a click went through between)
  const hit = useMemo(() => {
    obj.updateMatrixWorld(true)
    const lo = obj.getObjectByName('SinkRackBox0'), hi = obj.getObjectByName('SinkRackBox1')
    const b = lo && hi ? new THREE.Box3().setFromPoints([lo, hi].map((o) => o.getWorldPosition(new THREE.Vector3()))) : new THREE.Box3().setFromObject(obj)
    return { at: b.getCenter(new THREE.Vector3()), size: b.getSize(new THREE.Vector3()).addScalar(lo ? 0 : 0.04).toArray() as [number, number, number] }
  }, [obj])
  // (each bin's lid: lifted while it's asked open, for a moment as something's thrown in, or held up by the stock keeper at it; standing a
  // little open on a bin heaped over full; eased up and back down. Its bag and what's in it: what's in it raised from the bin's floor toward
  // its mouth as it fills, none of it there while its bag's out (item 208))
  const bins = useMemo(() => {
    if (node !== 'SinkBinSet' && node !== 'SinkFoodSet') return null
    const sides = obj.userData.sides as Record<BinKind, THREE.Group> | undefined
    const get = (n: string) => (sides ? sides.rubbish.getObjectByName(n) ?? sides.recycle.getObjectByName(n) : obj.getObjectByName(n)) ?? null
    const one = (pre: string) => {
      const h = get(`${pre}Heap`)
      return { lid: get(`${pre}Lid`), pedal: get(`${pre}Pedal`), liner: get(`${pre}Liner`), heap: h, y0: h?.position.y ?? 0, k: 0 }
    }
    // (from its floor to a few centimetres under its mouth, the heap's crown just under the lid with it full)
    const spanOf = (floor: THREE.Object3D | null, top: THREE.Object3D | null) => (floor && top ? Math.max(0, top.position.y - 0.03 - floor.position.y) : 0.4)
    // (item 1553) the food bin: its own piece
    if (node === 'SinkFoodSet') return { span: spanOf(get('SinkFoodFloor'), get('SinkFoodTop')), kinds: ['food'] as const, food: one('SinkFood') }
    return { span: spanOf(get('SinkBinFloor'), get('SinkBinTop')), kinds: ['rubbish', 'recycle'] as const, rubbish: one('SinkBin'), recycle: one('SinkBinRec') }
  }, [obj, node])
  useFrame((_, dt) => {
    if (!bins) return
    const now = performance.now()
    for (const kind of bins.kinds) {
      const b = (bins as Partial<Record<BinKind, { lid: THREE.Object3D | null; pedal: THREE.Object3D | null; liner: THREE.Object3D | null; heap: THREE.Object3D | null; y0: number; k: number }>>)[kind]
      if (!b) continue
      const L = SINK_BIN.lids[kind], fill = SINK_BIN.b[kind], out = SINK_BIN.out === kind
      const want = L.open || now < L.until ? 1 : fill > 1 ? BIN_LID_AJAR : 0
      // (item 1381: held where a server's foot has it (item 1956: by its pedal), it goes with it; let go of, it's its own again from there)
      if (L.held != null && now < (L.heldUntil ?? 0)) b.k = L.held
      else b.k += (want - b.k) * Math.min(1, dt * 7)
      if (b.lid) b.lid.rotation.x = binLidTurn(b.k)
      if (b.pedal) b.pedal.rotation.x = binPedalTurn(b.k)
      if (b.liner) b.liner.visible = !out
      if (b.heap) {
        b.heap.visible = !out && fill > 0.01
        b.heap.position.y = b.y0 + Math.min(1.08, fill) * bins.span
      }
    }
  })
  // (the draining basket says how many plates stand in it and whether they're dry (the owner's: every plate counted))
  const name = SINK_SETS.find((s) => s.node === node)?.label ?? ''
  // (the sponge, taken up to wash with (item 103): lifted off its dish while it's held)
  const lift = useRef<THREE.Group>(null)
  const pressedAt = useRef(-1e9)
  useFrame(() => {
    if (!lift.current) return
    // (item 1889: the bottle's pump down as it's pressed, by the pointer or by whoever's washing, and up again)
    const pump = obj.userData.pump as THREE.Group | undefined
    if (pump) { const u = (performance.now() - pressedAt.current) / 1000 / PUMP_S; pump.position.y = u < 1 ? -PUMP_DOWN * Math.sin(Math.PI * u) : 0 }
    lift.current.position.y += ((node === 'SinkSpongeSet' && SINK.sponge && !HAND_WASH.spongeAt ? SPONGE_UP : 0) - lift.current.position.y) * 0.25
    // (taken up by the owner to wash with (item 174): his hand has it, drawn there)
    // (and in the player's hand over the water (item 458): GuestBar3D draws it there)
    // (and on its way back onto its dish as it's let go of (item 606): GuestBar3D draws it there till it lands)
    lift.current.visible = !(node === 'SinkSpongeSet' && (HAND_WASH.spongeHeld || (SINK.sponge && !!HAND_WASH.spongeAt) || performance.now() < (HAND_WASH.spongeBack ?? 0)))
  })
  /** a drop of the washing-up liquid out of its pump's spout (item 289), as the pump's pressed, flung a little way: into the water if the
   * basin's filled, else onto the sponge (where it's lying, or held up); heard as it's pumped and as it lands */
  const dripSoap = (onto?: THREE.Vector3) => {
    pressedAt.current = performance.now()
    obj.updateWorldMatrix(true, true)
    const box = solidBox(obj)
    const wet = SINK.water >= WASH_WET
    // (item 1889: or onto the one in the hand of whoever's pressing it)
    let to: THREE.Vector3 | null = onto?.clone() ?? null
    // (onto the sponge in the player's hand (item 458), brought under the spout to catch it (item 459: where the pointer was, on the bottle,
    // it lay behind it, out of sight, and the liquid went up and back over the bottle's top to it): a hand's width out from the bottle toward
    // the water, a little over the counter)
    const pool = obj.parent?.parent?.getObjectByName('SinkWater') ?? null
    if (!to && SINK.sponge) {
      const c0 = box.getCenter(new THREE.Vector3()), w = pool ? pool.getWorldPosition(new THREE.Vector3()).sub(c0).setY(0) : new THREE.Vector3(0, 0, 1)
      if (w.lengthSq() < 1e-8) w.set(0, 0, 1)
      const at = c0.clone().addScaledVector(w.normalize(), Math.max(box.getSize(new THREE.Vector3()).x, 0.05) * 0.9 + 0.03).setY(box.min.y + 0.05)
      HAND_WASH.spongeTo = { at, until: performance.now() + 1100 }
      // (onto the sponge's top: it's held about its middle, a couple of centimetres thick)
      to = at.clone().add(new THREE.Vector3(0, 0.016, 0))
    }
    // (onto the sponge on its dish (item 606: it's only in hand while it's dragged, so it's lying there as the pump's pressed): into the water
    // only with no sponge there to catch it)
    let onSponge = false
    if (!to && WASH_GUIDE.sponge) {
      const b = solidBox(WASH_GUIDE.sponge)
      to = b.getCenter(new THREE.Vector3()).setY(b.max.y + 0.002)
      onSponge = true
    }
    if (!to && wet && pool) to = pool.getWorldPosition(new THREE.Vector3())
    pumpSound(0.45)
    if (!to) return
    // (out of the spout's end: the pump head's furthest reach toward where it's going, just under its top)
    const c = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5)
    const way = new THREE.Vector3(to.x - c.x, 0, to.z - c.z).normalize()
    const from = c.clone().add(new THREE.Vector3(way.x * half.x * 0.6, 0, way.z * half.z * 0.6)).setY(box.max.y - 0.012)
    drip({ from, to, kind: 'dishSoap', delay: 0.05, arc: 0.3, onLand: () => plipSound(0.4, wet && !onSponge) })
  }
  const dripNow = useRef(dripSoap)
  useEffect(() => { dripNow.current = dripSoap })
  useEffect(() => {
    if (node !== 'SinkDetergentSet') return
    const press = (to?: THREE.Vector3) => dripNow.current(to)
    DISH_PUMP.press = press
    return () => { if (DISH_PUMP.press === press) DISH_PUMP.press = null }
  }, [node])
  // (the washing-up liquid squeezed onto the sponge, clicked (it's pressed); the sponge pressed and carried while it's held (item 606, the
  // owner's 「這邊都用拖曳的」: it was clicked up and clicked down): steps of washing up by hand (item 103))
  const grabSponge = (e: { stopPropagation: () => void; nativeEvent: PointerEvent }) => {
    e.stopPropagation()
    if (getEdit().on || e.nativeEvent.button !== 0) return
    if (HAND_WASH.grabSponge?.(e.nativeEvent.clientX, e.nativeEvent.clientY)) { guideOff(); setTip(null) }
  }
  if (node === 'SinkDetergentSet' || node === 'SinkSpongeSet') return (
    <group ref={(g) => { lift.current = g; WASH_GUIDE[node === 'SinkDetergentSet' ? 'soap' : 'sponge'] = g }} onPointerDown={node === 'SinkSpongeSet' ? grabSponge : stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; tipOver(name, partSays(node)).onPointerOver(e) }}
      onPointerOut={(e) => { if (getEdit().on) return; tipOver(name, '').onPointerOut(e) }}
      onClick={(e) => {
        e.stopPropagation(); if (getEdit().on) return
        // (out of the bottle in use, a new one opened from stock as it runs out: none at all, nothing comes (item 203))
        if (node !== 'SinkDetergentSet') return
        if (squeezeSoap()) { SINK.soap = pumpSoap(SINK.soap); dripSoap() }
        guideOff()
        window.setTimeout(() => setTip({ title: name, hint: partSays(node) }), 60)
      }}>
      <primitive object={obj} />
      {/* (a box a little bigger than it, unseen, to point at (item 215)) */}
      <mesh visible={false} position={hit.at}><boxGeometry args={hit.size} /></mesh>
    </group>
  )
  if (node === 'SinkBinSet' || node === 'SinkFoodSet') {
    // (the bins: pointed at, what's in it; clicked, its lid lifted or shut (items 136, 208)); each its own (item 434: pointed at either, both
    // lit and one tip spoke of both); (item 1553) the food bin the same, a piece of its own
    const sides = (node === 'SinkFoodSet' ? { food: obj } : obj.userData.sides) as Partial<Record<BinKind, THREE.Object3D>>
    return (
      <>
        {(node === 'SinkFoodSet' ? ['food'] as const : ['rubbish', 'recycle'] as const).map((kind) => (
          <group key={kind} userData={BIN_SOFT} onPointerDown={stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; tipOver(BIN_NAME[kind], binSays(kind)).onPointerOver(e) }}
            onPointerOut={(e) => { tipOver(BIN_NAME[kind], '').onPointerOut(e) }}
            onClick={(e) => {
              e.stopPropagation(); if (getEdit().on) return
              const L = SINK_BIN.lids[kind]
              L.open = !L.open
              tapTurnSound(L.open, 0.3)
              window.setTimeout(() => setTip({ title: BIN_NAME[kind], hint: binSays(kind) }), 60)
            }}>
            <primitive object={sides[kind]!} />
          </group>
        ))}
      </>
    )
  }
  if (node !== 'SinkBasketSet') return (
    // (the rest name themselves pointed at (the owner's, 2026-11-11: every one of them), the bin with how many sticks are in it)
    <group onPointerDown={stopPress} onPointerOver={(e) => { e.stopPropagation(); if (HOVER.paused) return; aimTip(e); setTip({ title: name, hint: partSays(node) }) }}
      onPointerOut={() => { if (!HOVER.paused) setTip(null) }}
      // (a click is theirs, to do nothing with but say what they are: it went on through the soap or the brush to the basin behind, and
      // washed a plate (the owner, 2026-11-15, item 166: "why does clicking the soap and the brush clean the plates?"))
      onClick={(e) => { if (getEdit().on) return; e.stopPropagation(); setTip({ title: name, hint: partSays(node) }) }}>
      <primitive object={obj} />
    </group>
  )
  return (
    // (clickable now (the player takes its dry plates back to the racks): the pointing hand and its glow, as everything that can be clicked)
    <group ref={(g) => { WASH_GUIDE.basket = g }} onPointerDown={stopPress} onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; tipOver('瀝水籃', drainSays(DRAIN)).onPointerOver(e) }}
      onPointerOut={(e) => { if (getEdit().on) return; tipOver('瀝水籃', '').onPointerOut(e) }}
      onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; HAND_WASH.ask = 'take'; window.setTimeout(() => setTip({ title: '瀝水籃', hint: drainSays(DRAIN) }), 80) }}>
      <primitive object={obj} />
      {/* (unseen, to point at; and what GuestBar3D has the plates' pile stand clear of and a plate let go over) */}
      <mesh name="SinkRackBox" visible={false} position={hit.at}><boxGeometry args={hit.size} /></mesh>
    </group>
  )
}
/** a press on one of the sink's own things is its own (item 458): it went on through it to the basin behind, and a dirty plate was taken up
 * and let go into the water, as the liquid was squeezed */
const stopPress = (e: { stopPropagation: () => void }) => e.stopPropagation()
/** a thing's own box, its ink line and its unseen box to point at left out (both bigger than the thing: a drop aimed at a box's top with
 * them landed in the air over the sponge) */
function solidBox(o: THREE.Object3D) {
  const b = new THREE.Box3()
  o.traverse((m) => {
    const mesh = m as THREE.Mesh
    if (!mesh.isMesh || !mesh.visible) return
    if (([] as THREE.Material[]).concat(mesh.material).every((x) => x.side === THREE.BackSide)) return
    b.expandByObject(mesh, false)
  })
  return b
}
/** what each of the rest of what stands on the sink says pointed at */
function partSays(node: string) {
  switch (node) {
    case 'SinkScrubSet': return '棕櫚刷，刷鍋子和烤網'
    case 'SinkSoapSet': return '洗手用的肥皂'
    case 'SinkTowelSet': return '擦乾碗盤的布巾'
    // (each its own short line: run together it broke onto two)
    case 'SinkBinSet': return `${BIN_NAME.rubbish} ${binSays('rubbish')}｜${BIN_NAME.recycle} ${binSays('recycle')}`
    case 'SinkFoodSet': return binSays('food')
    // (the name's the tip's title already: not said again at the head of its hint)
    // (item 1059: short lines, each in data/tipText)
    case 'SinkDetergentSet': return IN_USE.soap <= 0 && SUPPLIES.has(DISH_SOAP) === 0 ? '用完了：到庫存訂洗碗精'
      : `點一下擠在菜瓜布上，刷得快 ×${SOAP_X}｜${SINK.soap > 0 ? `夠洗 ${SINK.soap} 個・` : ''}這瓶還能擠 ${IN_USE.soap} 次`
    case 'SinkSpongeSet': return '黃的那面軟，綠的那面刷｜按住拖到盤子上來回刷'
    default: return ''
  }
}
useGLTF.preload(URL)
