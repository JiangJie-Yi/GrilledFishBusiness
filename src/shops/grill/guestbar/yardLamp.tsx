/**
 * The town's street lamp at the yard's corner on the back lane (item 1976, the owner's 「並在後院追加路燈，路燈電費不算本店，晚上會自動亮。」): a concrete
 * pole with a transformer and the lane's wire up it, a green enamel shade on a bent arm out over the yard, a milk glass globe under it (blender/backyard.py's
 * StreetLamp). It has its own light cell: on by itself at dusk, two flashes and then up to its full light, out at dawn (game/world/yard's
 * streetLampAt); no switch of the shop's, nor in its electricity. Its light on the yard is guestbar/binLamp's (the one that was the front floodlight's,
 * moved: not one more), its globe lit from inside, its glow drawn with the other lamps' (decor/lampFlares), and three moths about it while it's lit.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MOTHS, mothAt, SLAB_Y, YARD_WALL, type YardPlan } from '@/game/world/yard'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { QUALITY } from '@/scene/render/quality'
import { useFlare } from '@/scene/effects/lightFlare'
import { inView } from '@/scene/interact/sfx'
import { NO_RAY } from '@/scene/interact/pickable'
import { nameOver } from '@/shops/grill/bar'
import { FLARE } from '@/shops/grill/decor/lampFlares'
import { Movable } from '@/shops/grill/editor/Movable'
import { SHADE_DATA, SHADE_MAT, YARD_URL, YardPart, yardMesh } from './backyard'
import { BIN_LIT, BinLamp } from './binLamp'
import { EARTH_Y } from './fixedSizes'
import { RAIN_NOW } from './shopFront'

/** its globe's middle from its pole's foot (blender/backyard.py's), its radius */
const GLOBE = [0.55, 1.922, 0.02] as const
/** where its light's aimed (the room floor's frame): down between the steps and the dumpster, the ground under it brightest, the food drum at the row's far
 * end still in it; where the page draws no shadows, out along the lane (binLamp's narrower beam) */
const AIM: THREE.Vector3Tuple = QUALITY.shadows ? [-2.8, -0.45, -6.45] : [-2.3, -0.45, -6.78]

/** the globe: milk glass, white by day; lit, brighter than white from inside */
const GLOBE_MAT = new THREE.MeshToonMaterial({ color: '#e9ece8', emissive: '#f2fff8', emissiveIntensity: 0 })
GLOBE_MAT.name = 'StreetGlobe'
/** its number plate, as the town screws one to each: what it is, its number, whose to mend (made up, no real one's) */
const PLATE = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = 148; c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#f3f3ec'; g.fillRect(0, 0, 148, 256)
  g.fillStyle = '#1f6b4a'; g.fillRect(0, 0, 148, 66)
  g.strokeStyle = '#1f6b4a'; g.lineWidth = 6; g.strokeRect(5, 5, 138, 246)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const F = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif'
  g.fillStyle = '#ffffff'; g.font = `bold 40px ${F}`; g.fillText('路燈', 74, 37)
  g.fillStyle = '#1c2420'; g.font = `bold 34px ${F}`; g.fillText('火鉢巷', 74, 102)
  g.font = 'bold 46px "Arial Narrow", Arial, sans-serif'; g.fillText('0197', 74, 152)
  g.fillStyle = '#1f6b4a'; g.font = `bold 24px ${F}`; g.fillText('公所維護', 74, 204)
  g.fillStyle = '#8a8f8a'
  for (const [x, y] of [[74, 12], [74, 240]]) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill() }
  const t = new THREE.CanvasTexture(c)
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
})()
const PLATE_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: PLATE })
PLATE_MAT.name = 'StreetPlate'

const SAYS = nameOver('路燈', '公所設的，天一黑自己亮、天亮自己熄｜電費公所付，不算在店裡')

/** a moth's wing: a small leaf-shaped sheet out from its body along +x (4 cm of the room's to the pair, as big as they read by lamplight), and the two of
 * each beating about its body's line */
const WING = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.007, 0.019, 0, 0.011, 0.022, 0, -0.002, 0, 0, -0.007, 0.012, 0, -0.012], 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
  return g
})()
const MOTH_MAT = new THREE.MeshToonMaterial({ color: '#cfc4a8', emissive: '#d9cfb0', emissiveIntensity: 0.55, side: THREE.DoubleSide })
MOTH_MAT.name = 'LampMoth'
const P = { x: 0, y: 0, z: 0 }, Q2 = { x: 0, y: 0, z: 0 }
const M4 = new THREE.Matrix4(), POS = new THREE.Vector3(), QU = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), HERE = new THREE.Vector3()

/** the moths about the globe: drawn, and moved, only while it's lit; the page's own time (they're quick whatever the shop's clock is at) */
function Moths() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    // (none in the rain: they keep under a leaf)
    const on = BIN_LIT.k > 0.6 && RAIN_NOW.k <= 0
    if (m.visible !== on) m.visible = on
    if (!on || !inView(m.getWorldPosition(HERE), 1.3)) return
    t.current += Math.min(dt, 0.05)
    for (let i = 0; i < MOTHS.n; i++) {
      mothAt(i, t.current, P)
      mothAt(i, t.current + 0.04, Q2)
      // (heading the way it goes, its wings beating some nine times a second, each side the other's mirror)
      const yaw = Math.atan2(Q2.x - P.x, Q2.z - P.z), beat = 0.25 + 0.95 * Math.abs(Math.sin(t.current * 28 + i * 1.7))
      for (const s of [0, 1]) {
        QU.setFromEuler(EU.set(0, yaw + (s ? Math.PI : 0), beat, 'YXZ'))
        m.setMatrixAt(i * 2 + s, M4.compose(POS.set(P.x, P.y, P.z), QU, ONE))
      }
    }
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} name="lamp-moths" args={[WING, MOTH_MAT, MOTHS.n * 2]} frustumCulled={false} raycast={NO_RAY} userData={{ noWorld: true }} />
}

/** in the lamps' shadows only (guestbar/backyard's SHADE_MAT): a slab along the back of the toilets (their back's cut open, seen into from the yard: a
 * one-sided wall stops no light), as the stock room's has (dining/storeRoom): the street lamp's light stays outside; and a ledge out over the low wall's
 * lane side, this far from its middle and this far under its coping's top: the lamp hangs right over the wall, and its light, slanting by that side as
 * good as along it, came and went on it in stripes. It's in the wall's own shadow, as that side of a wall under a lamp is */
const LEDGE = { out: 0.11, under: 0.012 } as const

export const YardLamp = memo(function YardLamp({ plan, back, ends, top }: { plan: YardPlan
  /** the toilets' back line (its inside's), its two ends along the house and how high the walls there are */
  back: number; ends: readonly [number, number]; top: number }) {
  const gltf = useGLTF(YARD_URL) as unknown as { scene: THREE.Group }
  const [x, z] = plan.lamp.pole
  const { globe, plate } = useMemo(() => {
    const globe = yardMesh(gltf.scene, 'StreetLampGlass', GLOBE_MAT), plate = yardMesh(gltf.scene, 'StreetPlate', PLATE_MAT)
    if (globe) { globe.castShadow = false; globe.receiveShadow = false }
    if (plate) { plate.castShadow = false; const g = new THREE.Group(); g.add(plate); inkModel(g, () => false, { width: 0.0012, weld: true }); return { globe, plate: g } }
    return { globe, plate: null }
  }, [gltf])
  const glow = useRef<THREE.Object3D>(null)
  useFlare(glow, FLARE.street, () => BIN_LIT.k)
  const was = useRef(-1)
  useFrame(() => {
    if (was.current === BIN_LIT.k) return
    was.current = BIN_LIT.k
    GLOBE_MAT.emissiveIntensity = 1.35 * BIN_LIT.k
  })
  // (where its light falls: the yard, the lane and the ground at its two ends, up to the canopy over the door)
  const lit = useMemo(() => new THREE.Box3(new THREE.Vector3(x - 0.3, EARTH_Y, plan.wall.z[0] - 0.4), new THREE.Vector3(plan.paper.x[1] + 1, 1.7, back)), [x, plan, back])
  const shade = useMemo(() => {
    const [out, near] = plan.wall.z, y = SLAB_Y + YARD_WALL.high - LEDGE.under, mid = (out + near) / 2
    const parts = [new THREE.BoxGeometry(ends[1] - ends[0], top - EARTH_Y, 0.03).translate((ends[0] + ends[1]) / 2, (top + EARTH_Y) / 2, back + 0.02),
      ...plan.wall.runs.map(([a, b]) => new THREE.BoxGeometry(b - a, 0.008, LEDGE.out).translate((a + b) / 2, y, mid - LEDGE.out / 2))]
    const g = mergeGeometries(parts)
    for (const p of parts) p.dispose()
    return g
  }, [ends, top, back, plan])
  useEffect(() => () => shade.dispose(), [shade])
  return (
    <>
      <Movable id="streetlamp" label="後院路燈" ground={EARTH_Y}>
        <group position={[x, 0, z]}>
          <StaticBatch plain><group {...SAYS}>
            <YardPart name="StreetLamp" width={0.0022} />
            <YardPart name="StreetWire" width={0.001} />
            {plate && <primitive object={plate} />}
          </group></StaticBatch>
          {globe && <primitive object={globe} position={GLOBE} />}
          <object3D ref={glow} position={[GLOBE[0], GLOBE[1] - 0.015, GLOBE[2]]} />
          <group position={GLOBE}><Moths /></group>
        </group>
      </Movable>
      <BinLamp from={[x + GLOBE[0], GLOBE[1] - 0.05, z + GLOBE[2]]} to={AIM} lit={lit} />
      <mesh castShadow geometry={shade} material={SHADE_MAT} raycast={NO_RAY} userData={SHADE_DATA} />
    </>
  )
})
