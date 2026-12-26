import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { inkModel } from '@/scene/render/inkHull'
import { BAG_GRIP } from '@/game/guests/bagGive'
import { nameOver } from '@/shops/grill/bar'
import { useRiderBag, useOwnLooks, fading } from './looks'

/** the waiting bench (blender/bench.py): two cedar planks on six dark legs, its seat a stool's height, long enough for four */
const BENCH_URL = import.meta.env.BASE_URL + 'models/bench.glb'
useGLTF.preload(BENCH_URL)
export const WaitingBench = memo(function WaitingBench() {
  const gltf = useGLTF(BENCH_URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const r = (gltf.scene.getObjectByName('Bench') ?? gltf.scene).clone(true)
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
    // (its crossed rattan strips (item 789, blender/bench.py's lash_x) left out of its ink shell: thin open ribbons a few millimetres off the
    // legs, their shell's points swelled into black spikes, as the serve counter's cloth's corners did (item 820))
    inkModel(r, (m) => /BenchRattan/.test((m.material as THREE.Material).name), { width: 0.0016, weld: true })
    return mergeByMaterial(r)
  }, [gltf])
  // (item 778, the owner's 「等候椅改的很怪，改回來」: the runner item 763 laid on its seat taken off again, its woven seat bare as it was)
  return <group {...nameOver('候位長凳', '客滿時客人坐在這裡等位子')}><primitive object={model} /></group>
})
/** the takeaway stand and the kraft bag (blender/takeout.py): each stood on its foot at its origin, in the room's toon light */
const TAKEOUT_URL = import.meta.env.BASE_URL + 'models/takeout.glb'
useGLTF.preload(TAKEOUT_URL)
const takeoutPart = (scene: THREE.Group, name: string) => {
  const r = scene.getObjectByName(name)!.clone(true)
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
  inkModel(r, () => false, { width: 0.0016, weld: true })
  const merged = mergeByMaterial(r)
  // (its foot on its origin, whatever the export left under it)
  const b = new THREE.Box3().setFromObject(merged)
  const g = new THREE.Group()
  merged.position.y -= b.min.y
  merged.position.x -= (b.min.x + b.max.x) / 2
  merged.position.z -= (b.min.z + b.max.z) / 2
  g.add(merged)
  return g
}
/** (made once, every bag a copy of it sharing its shapes and paints) */
const BAGS = new WeakMap<THREE.Object3D, THREE.Group>()
export const KraftBag = memo(function KraftBag() {
  const gltf = useGLTF(TAKEOUT_URL) as unknown as { scene: THREE.Group }
  const bag = useMemo(() => {
    let base = BAGS.get(gltf.scene)
    if (!base) { base = takeoutPart(gltf.scene, 'KraftBag'); BAGS.set(gltf.scene, base) }
    return base.clone(true)
  }, [gltf])
  return <primitive object={bag} />
})
export const TakeoutStandModel = memo(function TakeoutStandModel() {
  const gltf = useGLTF(TAKEOUT_URL) as unknown as { scene: THREE.Group }
  const stand = useMemo(() => takeoutPart(gltf.scene, 'TakeoutStand'), [gltf])
  return <group {...nameOver('外帶桌', '外帶的牛皮紙袋放這裡，收銀員轉身拿給客人')}><primitive object={stand} /></group>
})
/** the stand's top's height (blender/takeout.py's STAND_H): the takeaways' warm bag stands on it (item 1952, ./warmBag) */
export const STAND_TOP = 0.34
/** (item 1134) how a bag hangs turned from their facing (its broad sides to their side, as a bag's carried), BAG_GRIP down from the fist round its handles */
export const HELD_BAG_TURN = Math.PI / 2
const HB_Q = new THREE.Quaternion(), HB_P = new THREE.Quaternion(), HB_V = new THREE.Vector3(), HB_UP = new THREE.Vector3(0, 1, 0)
/** (item 1134) the turn in the world a bag hangs at from the group it's held in (FolkFigure's `held`, in the right hand): plumb, about the up
 * only, at their facing and HELD_BAG_TURN */
export function heldBagTurn(held: THREE.Object3D, out: THREE.Quaternion) {
  held.getWorldQuaternion(HB_P)
  HB_V.set(0, 0, 1).applyQuaternion(HB_P)
  return out.setFromAxisAngle(HB_UP, Math.atan2(HB_V.x, HB_V.z) + HELD_BAG_TURN)
}
/**
 * (item 1134) the bag in a takeaway customer's hand going out: the very bag the cashier hands over (a copy of the stand's kraft bag, `scale`
 * making it the same size in the world: it was a smaller brown box, and the cashier's bag turned into it as it reached them), hung from its
 * handles in their fist, plumb (it tipped with the hand, a fifth of the way over as it's carried, half over as they reach); its paints its
 * own copies, to fade with them (FolkFigure's fade reaches all they hold), its ink the stand's
 */
export const HeldKraftBag = memo(function HeldKraftBag({ scale }: { scale: number }) {
  const gltf = useGLTF(TAKEOUT_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    let base = BAGS.get(gltf.scene)
    if (!base) { base = takeoutPart(gltf.scene, 'KraftBag'); BAGS.set(gltf.scene, base) }
    const r = base.clone(true)
    const own = new Map<THREE.Material, THREE.MeshToonMaterial>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshToonMaterial
      if (src.type !== 'MeshToonMaterial') return
      let t = own.get(src)
      if (!t) { t = fading('#ffffff'); t.color.copy(src.color); t.map = src.map; t.name = src.name; own.set(src, t) }
      m.material = t
    })
    return { r, own: [...own.values()] }
  }, [gltf])
  useEffect(() => () => { for (const m of made.own) m.dispose() }, [made])
  const hang = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = hang.current, p = g?.parent
    if (!g || !p) return
    // (plumb: the turn it hangs at in the world, taken into its group's)
    heldBagTurn(p, HB_Q)
    p.getWorldQuaternion(HB_P)
    g.quaternion.copy(HB_P.invert().multiply(HB_Q))
  })
  return <group ref={hang} name="held-bag"><group scale={scale}><group position-y={-BAG_GRIP}><primitive object={made.r} /></group></group></group>
})
/**
 * (item 1061, the owner's 「模型爆掉」 over a red box standing at the shop's lattice door at night, its rider gone in: the box as made
 * (blender/deliverybag.py, 0.46 by 0.44 by 0.30 of the figure, 0.76 m wide on a rider) hung 0.42 behind them, a hand's breadth off their
 * back, and waiting in the genkan with their back to the door (0.53 m in from its line) its back half out through the shut lattice, the
 * rider out of sight behind it) the box made a real one's size against their back (BOX_K: 0.52 m wide), its front 1 cm off it: waiting
 * there now, its back 13 cm inside the door's line. (Set down on the floor beside them as they waited, it went the door's way: they stand
 * turned there, their right to the door, and it was 4 cm from its line, half out again)
 */
const BOX_K = 0.68, BOX_BACK = new THREE.Vector3(0, 0.42, -0.24)
/**
 * (item 1134) a rider's helmet and their delivery box, worn (FolkFigure's `hat` and `pack`: put on their head's part and their body's, so
 * they turn, nod, breathe and sway with them; drawn beside the figure, the head turned inside a helmet that stood still, the body breathed
 * under a box that didn't). Both in the figure's frame as it stands at rest (blender/folk.py's measure: the head a ball of 0.27 about 0.8 up,
 * the body 0.26 round at its widest); each its own paints, faded with them
 */
// (item 374: drawn again only as its own props change: it was with every redraw of the bar, 6.8 times a second with riders in)
export const RiderHelmet = memo(function RiderHelmet({ fade }: { fade: () => number }) {
  const m = useOwnLooks()
  useFrame(() => { const f = fade(); m.helmet.opacity = f; m.band.opacity = f })
  return (
    <group>
      {/* (the helmet over the crown of the head, clear of the hair, down to the brow; a band round its rim) */}
      <mesh position-y={0.8} material={m.helmet}><sphereGeometry args={[0.34, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.4]} /></mesh>
      <mesh position-y={0.8 + 0.34 * Math.cos(Math.PI * 0.4) - 0.01} material={m.band}><cylinderGeometry args={[0.326, 0.328, 0.035, 16, 1, true]} /></mesh>
    </group>
  )
})
export const RiderPack = memo(function RiderPack({ id, fade }: { id: number; fade: () => number }) {
  const m = useOwnLooks()
  const bag = useRiderBag(id, m.strap)
  useFrame(() => { const f = fade(); m.strap.opacity = f; if (bag.mat) bag.mat.opacity = f })
  return (
    <group>
      {/* (the insulated box of a delivery on their back, worn as a backpack (the owner's, 2026-11-12: a strange brown bag floating behind
          them): its two straps over the shoulders and down the chest; the box itself the platform's, its mark facing away behind them
          (useRiderBag)) */}
      <group position={BOX_BACK} rotation-y={Math.PI}><group scale={BOX_K}><primitive object={bag.root} /></group></group>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * 0.11, 0.56, -0.1]} rotation-x={-0.25} material={m.strap}><boxGeometry args={[0.05, 0.02, 0.36]} /></mesh>
          <mesh position={[sd * 0.11, 0.42, 0.235]} rotation-x={0.25} material={m.strap}><boxGeometry args={[0.05, 0.26, 0.02]} /></mesh>
        </group>
      ))}
    </group>
  )
})
