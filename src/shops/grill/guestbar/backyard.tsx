/**
 * The yard behind the shop (item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高，並在後院追加路燈，路燈電費不算本店，晚上會自動亮。」):
 * the stock room's back door, a sliding door on wheels as the shop's others are (item 1968), its frosted panes warm with the stock room's bulb after dark; its concrete
 * steps with their handrail down to the slab (guestbar/paving); the low wall of concrete blocks along the back lane, open before the dumpster for the
 * truck that empties it; the beer and milk crates by the steps, out where the liquor shop's man leaves them (they stood where the door is now). The bins
 * themselves are guestbar/floors' (their pieces as they were at the front, turned to the lane), the street lamp guestbar/yardLamp's, the cardboard and the roof over
 * the recycling guestbar/paperArea's. And at the front, in the corner the bins left, three mossy stones and a nandina; along the building's side by the door the
 * hose and a bucket, and the kitchen's own spring onions, shiso and an aloe in what came to hand (item 2011: by the water meter's tap in the yard till then).
 *
 * All of it one model with one picture and one relief (blender/backyard.py: its colours and what shades it on its points), drawn as the rush mat is (one
 * program with it); laid out by game/world/yard's plan, in the room floor's frame.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Rect } from '@/game/world/groundLayout'
import { FOLIAGE, isFoliage } from '@/scene/props/foliage'
import { BACK_DOOR, CRATES, PAPER, SIDE_PLOT, SLAB_Y, paperRects, type YardPlan } from '@/game/world/yard'
import { lightOn } from '@/game/world/roomLights'
import { closedInkShape, inkBoxes, inkModel, inkTogether } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { getLights } from '@/scene/render/lightsStore'
import { handOver, nameOver } from '@/shops/grill/bar'
import { CrateBottles, CrateBoxes, MilkCrate, StockHit } from '@/shops/grill/dining/crates'
import { skyNow } from '@/shops/grill/dining/ambient'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { slideDoorSound } from '@/shops/grill/sounds/restroomSound'
import { EARTH_Y, GRAVEL_Y } from './fixedSizes'
import { BACK_LEAF } from './yardPlace'

export const YARD_URL = import.meta.env.BASE_URL + 'models/backyard.glb'
useGLTF.preload(YARD_URL)

/** the model's one material as the room's toon one, and its shapes with three colours to a point (the glTF's have a fourth, a program of their own):
 * made once, shared, for as long as the page is open */
let ATLAS: THREE.MeshToonMaterial | null = null
const SHAPES = new Map<string, THREE.BufferGeometry>()
export function yardAtlas(src: THREE.MeshStandardMaterial) {
  if (!ATLAS) {
    ATLAS = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map, normalMap: src.normalMap, vertexColors: true })
    ATLAS.name = 'YardAtlas'
  }
  return ATLAS
}
/** one of the model's pieces as made (in its own frame), its material the room's (`other`: one of its own) */
export function yardMesh(scene: THREE.Object3D, name: string, other?: THREE.Material): THREE.Mesh | null {
  const src = scene.getObjectByName(name) as THREE.Mesh | undefined
  if (!src?.isMesh) return null
  let g = SHAPES.get(name)
  if (!g) {
    g = src.geometry.clone()
    const c = g.attributes.color
    if (c && c.itemSize === 4) {
      const a = new Float32Array(c.count * 3)
      for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i) }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    }
    SHAPES.set(name, g)
  }
  // (item 2006: the nandina in the one material every plant's leaves have)
  const m = new THREE.Mesh(g, other ?? (isFoliage(src.material as THREE.Material) ? FOLIAGE : yardAtlas(src.material as THREE.MeshStandardMaterial)))
  m.name = name
  m.castShadow = true
  m.receiveShadow = true
  return m
}
/** a piece with the ink round it: `leafy` round its solid parts only (its pot, not its leaves: flat sheets, they'd show their line all over them) */
function inked(m: THREE.Mesh, width: number, leafy: boolean) {
  const g = new THREE.Group()
  g.add(m)
  if (leafy) {
    const line = inkTogether([new THREE.Mesh(closedInkShape(m.geometry))], { width, weld: true })
    if (line) g.add(line)
  } else inkModel(g, () => false, { width, weld: true })
  return g
}
/** one piece of the yard's model, laid where it's put (still: its line let go with it) */
export function YardPart({ name, width = 0.0016, leafy = false }: { name: string; width?: number; leafy?: boolean }) {
  const gltf = useGLTF(YARD_URL) as unknown as { scene: THREE.Group }
  const o = useMemo(() => {
    const m = yardMesh(gltf.scene, name)
    return m && inked(m, width, leafy)
  }, [gltf, name, width, leafy])
  useEffect(() => () => o?.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.userData.inked && m.geometry !== SHAPES.get(name)) m.geometry.dispose() }), [o, name])
  return o ? <primitive object={o} /> : null
}

// ---- the back door

/** the panes: frosted glass, the stock room's bulb warm behind it after dark (its glow by how lit that is, as strong at its strongest) */
const PANE = new THREE.MeshToonMaterial({ color: '#dfe3dc', emissive: '#ffc983', emissiveIntensity: 0 })
PANE.name = 'BackDoorPane'
const PANE_NIGHT = 0.62, PANE_DUSK = 0.32
/** how long a slide the whole way takes, let go of by a click (s); where it stands: its origin, its foot 7.5 mm under that in the sill's groove (blender/backyard.py's
 * LEAF_Y, FOOT), and how far out from the house's line it runs */
const SLIDE_S = 0.62
const RAIL = { y: 0.0105, out: 0.054 }
const NAME = '後門'
/** (in the lamps' shadows only) the leaf 4 cm wider each side and over its top, over its frame's posts: it shut, neither the bulb's light nor the street
 * lamp's comes through round its edges (two bright lines lay across the stock room's floor by night) */
const LEAF = { w: BACK_DOOR.clear + 0.03, h: 1.372 }
const LEAF_SHADE = new THREE.BoxGeometry(LEAF.w + 0.08, LEAF.h + 0.03, 0.012).translate(0, (LEAF.h + 0.03) / 2, 0)
/** a thing in the lamps' shadows only: nothing of it drawn in the view, nor in the sun's shadow */
export const SHADE_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
export const SHADE_DATA = { noWorld: true, sunless: true }
const says = () => `通往後院：垃圾桶都在外面｜${BACK_LEAF.busy ? '倉儲出去倒垃圾，回來會關上' : BACK_LEAF.want > 0.5 ? '點一下拉上' : '點一下拉開拉門'}`
const RAINED_DOOR = { rained: 'backdoor' }, RAINED_STEPS = { rained: 'backsteps' }
const V = new THREE.Vector3()
/** how near the door is to who's looking (1 at it .. 0 far off): how loud it's heard */
const nearK = (g: THREE.Object3D, camera: THREE.Camera) => Math.max(0, 1 - g.getWorldPosition(V).distanceTo(camera.position) / 14)

function BackDoor({ plan }: { plan: YardPlan }) {
  const gltf = useGLTF(YARD_URL) as unknown as { scene: THREE.Group }
  const leaf = useMemo(() => {
    const g = new THREE.Group()
    const wood = yardMesh(gltf.scene, 'BackDoorLeaf'), glass = yardMesh(gltf.scene, 'BackDoorGlass', PANE)
    if (!wood || !glass) return g
    g.add(wood, glass)
    // (its line round it as a board, as the shop's other sliding doors have)
    g.add(inkBoxes(g, [[wood]], 0.0024))
    return g
  }, [gltf])
  useEffect(() => () => leaf.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== 'BackDoorLeaf' && m.name !== 'BackDoorGlass') m.geometry.dispose() }), [leaf])
  const at = useRef<THREE.Group>(null)
  const over = useRef(false)
  /** the slide under way, let go of: from where, to where, how long it's run and how long it takes */
  const run = useRef({ from: 0, to: 0, t: 1, T: 1 })
  const x = plan.door.x, z = plan.door.outside - RAIL.out
  useFrame(({ camera }, dt) => {
    const g = at.current, r = run.current, s = BACK_LEAF
    if (!g) return
    // (set going by the stock keeper's hand: heard as it goes)
    if (s.run > 0) { slideDoorSound(s.want > 0.5, nearK(g, camera), s.run); s.run = 0 }
    if (s.hand !== null) { s.k = s.hand; r.to = -1; r.t = r.T } else if (r.to !== s.want) {
      // (wanted the other way, or let go of on its way: off from where it is, easing away and up to its stop, less of a way in less time)
      const far = Math.abs(s.want - s.k)
      r.from = s.k; r.to = s.want; r.t = 0; r.T = SLIDE_S * Math.sqrt(Math.max(0.04, far))
      if (far < 0.005) { s.k = s.want; r.t = r.T }
      else if (!s.quiet && far > 0.05) slideDoorSound(r.to > r.from, nearK(g, camera), r.T)
      s.quiet = false
    }
    if (r.t < r.T) {
      r.t = Math.min(r.T, r.t + Math.min(dt, 0.1))
      const q = r.t / r.T
      s.k = r.from + (r.to - r.from) * q * q * (3 - 2 * q)
    }
    const px = x + plan.door.slide * s.k
    if (g.position.x !== px) g.position.x = px
    // (its panes: lit by the bulb behind them as the light goes, and not while it's slid open past the wall)
    const sky = skyNow(), dark = sky === 'night' ? PANE_NIGHT : sky === 'day' ? 0 : PANE_DUSK
    const want = lightOn(getLights(), 'store') ? dark * (1 - 0.8 * Math.min(1, s.k * 1.4)) : 0
    const e = PANE.emissiveIntensity
    if (e !== want) PANE.emissiveIntensity = Math.abs(want - e) < 0.004 ? want : e + (want - e) * Math.min(1, dt * 7)
  })
  const on = useMemo(() => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { if (getEdit().on) return; over.current = true; handOver.onPointerOver(e); setTip({ title: NAME, hint: says() }) },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => { over.current = false; handOver.onPointerOut(e); setTip(null) },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      // (not out of the stock keeper's hand as he slides it, nor shut on him while he's out in the yard: he shuts it as he's back in)
      if (getEdit().on || BACK_LEAF.busy || BACK_LEAF.hand !== null) return
      BACK_LEAF.want = BACK_LEAF.want > 0.5 ? 0 : 1
      if (over.current) setTip({ title: NAME, hint: says() })
    },
  }), [])
  return (
    <>
      {/* (`rained`: the rain comes down on its canopy, guestbar/doorRain) */}
      <group userData={RAINED_DOOR}><StaticBatch plain><group position={[x, 0, plan.door.outside]}><YardPart name="BackDoorFrame" /></group></StaticBatch></group>
      <group ref={at} name="back-door-leaf" position={[x, RAIL.y, z]} {...on}>
        <primitive object={leaf} />
        {/* (pointed at by it as well: all of the leaf, no hair's breadth between a pane and its bars missed) */}
        <mesh castShadow geometry={LEAF_SHADE} material={SHADE_MAT} userData={SHADE_DATA} />
      </group>
    </>
  )
}

// ---- the crates

/** the milk crates' step up, one on the next (dining/crates') */
const MILK_STEP = 0.25
/** the beer crates (two up, their bottles as many as the back has) and the milk crates (three up), out by the steps: pointed at, what's lowest in the back; a
 * click, the drinks' stock, as the cartons inside do */
function YardCrates({ plan }: { plan: YardPlan }) {
  const goods = useRef<THREE.Group>(null)
  const drawn = useMemo(() => () => goods.current, [])
  const z = plan.crates.back - CRATES.deep / 2, beer = plan.crates.x[0] + CRATES.wide / 2, milk = plan.crates.x[1] - CRATES.wide / 2
  return (
    <Movable id="yardcrates" label="後院的酒箱" ground={SLAB_Y}>
      <group ref={goods}>
        <StaticBatch plain>
          <group position={[beer, SLAB_Y, z]} rotation-y={-Math.PI / 2}><CrateBoxes /></group>
          <group name="look-milkcrates" position={[milk, SLAB_Y, z]} rotation-y={-Math.PI / 2}>
            {[0, 1, 2].map((k) => <group key={k} position-y={k * MILK_STEP}><MilkCrate /></group>)}
          </group>
        </StaticBatch>
        <group position={[beer, SLAB_Y, z]} rotation-y={-Math.PI / 2}><CrateBottles /></group>
      </group>
      <StockHit goods={drawn} />
    </Movable>
  )
}

// ---- what grows by the building's side

const POTS_SAY = nameOver('種菜區', '青蔥、紫蘇與蘆薈，拿保麗龍箱和舊盆子種的')
const HOSE_SAY = nameOver('水管與水桶', '澆花、沖洗門口用，用完盤好收在牆邊')
/** the kitchen's pots, the bucket and the hose along the foot of the building's side by the door, where the cats' box was, each turned out to the side (`foot` the
 * plinth's foot, `front` where the strip starts) */
export const SideGarden = memo(function SideGarden({ foot, front }: { foot: number; front: number }) {
  const at = (q: readonly [number, number]): [number, number, number] => [foot + q[1], EARTH_Y, front - q[0]]
  return (
    <>
      <Movable id="yardpots" label="種菜區" ground={EARTH_Y}><StaticBatch plain><group {...POTS_SAY}>
        <group position={at(SIDE_PLOT.onions)} rotation-y={Math.PI / 2}><YardPart name="YardOnions" leafy /></group>
        <group position={at(SIDE_PLOT.aloe)} rotation-y={0.93}><YardPart name="YardAloe" leafy /></group>
        <group position={at(SIDE_PLOT.shiso)} rotation-y={-0.97}><YardPart name="YardShiso" leafy /></group>
      </group></StaticBatch></Movable>
      <Movable id="yardhose" label="水管與水桶" ground={EARTH_Y}><StaticBatch plain><group {...HOSE_SAY}>
        <group position={at(SIDE_PLOT.hose)} rotation-y={Math.PI / 2}><YardPart name="YardHose" /></group>
        <group position={at(SIDE_PLOT.bucket)} rotation-y={0.9}><YardPart name="YardBucket" /></group>
      </group></StaticBatch></Movable>
    </>
  )
})

export const Backyard = memo(function Backyard({ plan }: { plan: YardPlan }) {
  const { wall, door } = plan
  return (
    <>
      <group userData={RAINED_STEPS}><StaticBatch plain><group position={[door.x, 0, door.outside]}><YardPart name="BackSteps" /></group></StaticBatch></group>
      <BackDoor plan={plan} />
      <Movable id="yardwall" label="後院矮牆" ground={SLAB_Y}><StaticBatch plain>
        <group position={[wall.runs[0][0], SLAB_Y, wall.z[1]]}><YardPart name="YardWallA" /></group>
        <group position={[wall.runs[1][0], SLAB_Y, wall.z[1]]}><YardPart name="YardWallB" /></group>
      </StaticBatch></Movable>
      <YardCrates plan={plan} />
    </>
  )
})
/** the cardboard's, the roof's posts' and the crates' feet on the slab, darker under them (guestbar/paving): the box's its walls', not its flaps' */
export const yardFeet = (p: YardPlan): Rect[] => {
  const { pile, den, posts } = paperRects(p), bx = p.paper.x[0] + PAPER.box[0], bz = p.paper.back + PAPER.box[1]
  return [pile, den, ...posts, [bx - 0.19, bz - 0.15, bx + 0.19, bz + 0.15], [p.crates.x[0], p.crates.back - CRATES.deep, p.crates.x[1], p.crates.back]]
}

// ---- the front's corner, where the bins stood

const GARDEN_SAY = nameOver('門前的石頭與南天竹', '南天竹諧音「難轉」，日本人家種在門口擋厄運')
/** three mossy stones in the gravel at the building's corner and a nandina behind them (`left` the gravel's end, `foot` the plinth's foot) */
export const FrontGarden = memo(function FrontGarden({ left, foot }: { left: number; foot: number }) {
  return (
    <Movable id="frontgarden" label="門前植栽" ground={GRAVEL_Y}><StaticBatch plain><group {...GARDEN_SAY}>
      <group position={[left + 0.3, GRAVEL_Y, foot + 0.25]} rotation-y={0.5}><YardPart name="GardenNandina" leafy /></group>
      <group position={[left + 0.4, GRAVEL_Y, foot + 0.53]}><YardPart name="GardenStones" /></group>
    </group></StaticBatch></Movable>
  )
})
