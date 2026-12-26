import { memo, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'
import { Steam } from '@/scene/effects/Steam'
import { tick } from '@/scene/kit/speed'
import { LID, WARM, WARM_SLOTS } from '@/game/guests/warmBag'
import { TAKEOUT_STAND, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { KraftBag } from './takeoutStand'
import { WARM_BAG, warmClick, type WarmParts } from './warmBagState'

/**
 * The takeaways' warm bag on the round table behind the cashier (item 1952, the owner's 「然後原本的保溫桶改成保溫袋(圖4)，也就是外送用的那種」; blender/warmbag.py): a delivery rider's
 * box of padded canvas lined with foil, とどけ丸's (data/platforms: the shop's own made-up names), a reflecting band round it, a pocket on its side, its lid held down in front by a flap. The
 * packed takeaways stand in it in their paper bags, as many order slips in the clear pocket on its lid. Servers put them in (./bagPut), whoever's at the counter takes them out
 * (game/guests/bagGive); a click throws it open to look in, another shuts it
 */
const BAG_URL = import.meta.env.BASE_URL + 'models/warmBag.glb'
useGLTF.preload(BAG_URL)
/** which way its front's turned, and how far off the table's middle it is (the bar's frame): its front to the room, its lid hinged between the server who puts them in and whoever takes them
 * out, falling back clear of both */
const FACES = Math.PI / 2, OFF = [0.045, -0.02] as const

const says = () => {
  const n = TAKEOUT_STAND.bags.length
  return `外送用的保溫袋（とどけ丸）｜${n ? `裡面有 ${n} 袋打包好的外帶` : '現在是空的'}｜${WARM_BAG.open ? '點一下蓋上' : '點一下打開'}`
}

/** `bags`: the paper bags' places in it, theirs to show who sets them there (GuestBar3D); `yaw`, how the table's turned; `top`, how high it is */
export const WarmBag = memo(function WarmBag({ bags, yaw, top }: { bags: RefObject<(THREE.Group | null)[]>; yaw: number; top: number }) {
  const gltf = useGLTF(BAG_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const root = gltf.scene.getObjectByName('WarmBag')!.clone(true)
    root.position.set(0, 0, 0)
    const looks = new Map<string, THREE.Material>()
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let mat = looks.get(src.name)
      if (!mat) {
        // (the foil by what it reflects; the canvas flat)
        if (src.name === 'WarmBagFoil') { const t = src.clone(); t.side = THREE.FrontSide; reflectStudio(t); mat = t } else mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map })
        mat.name = src.name
        looks.set(src.name, mat)
      }
      m.material = mat
      m.castShadow = m.receiveShadow = true
    })
    const [lid, flap, slips] = ['WarmBagLid', 'WarmBagFlap', 'WarmBagSlips'].map((n) => root.getObjectByName(n)!)
    // (the slips: as many as there are bags, left to right; drawn by themselves, not in with the rest of the room)
    const paper = (slips as THREE.Mesh).isMesh ? slips as THREE.Mesh : slips.getObjectByProperty('isMesh', true) as THREE.Mesh
    paper.geometry = paper.geometry.clone()
    paper.userData.noWorld = true
    paper.castShadow = false
    inkModel(root, (m) => m === paper, { width: 0.003, weld: true })
    return { root, paper, looks, parts: { root, lid, flap } satisfies WarmParts }
  }, [gltf])
  const inside = useRef<THREE.Group>(null), steam = useRef(0), warmth = useRef(0), shown = useRef(-1)
  useEffect(() => {
    WARM_BAG.parts = made.parts
    made.parts.lid.rotation.x = -WARM_BAG.lid
    made.parts.flap.rotation.x = WARM_BAG.flap
    return () => { if (WARM_BAG.parts === made.parts) WARM_BAG.parts = null; made.looks.forEach((m) => m.dispose()); made.paper.geometry.dispose() }
  }, [made])
  useFrame((_, dt) => {
    const n = Math.min(WARM_SLOTS.length, TAKEOUT_STAND.bags.length), open = WARM_BAG.lid > 0.03
    if (inside.current && inside.current.visible !== open) inside.current.visible = open
    if (n !== shown.current) { shown.current = n; made.paper.visible = n > 0; made.paper.geometry.setDrawRange(0, n * 6) }
    // (what's kept warm in it let out as its lid goes over, less and less while it's left open)
    const s = tick(dt), out = open && n > 0 ? Math.min(1, WARM_BAG.lid / LID.lets) : 0
    warmth.current = open ? Math.max(0.25, warmth.current - s / 5) : Math.min(1, warmth.current + s / 3)
    steam.current += (out * warmth.current - steam.current) * Math.min(1, s * (out ? 5 : 3))
  })
  return (
    <group position-y={top} rotation-y={-yaw}>
      <group position={[OFF[0], 0, OFF[1]]} rotation-y={FACES}
        onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; warmClick() }}
        onPointerOver={(e) => { if (getEdit().on) return; tipOver('保溫袋', says()).onPointerOver(e) }} onPointerOut={(e) => { if (getEdit().on) return; tipOver('保溫袋', '').onPointerOut(e) }}>
        <primitive object={made.root} />
        <group ref={inside} visible={false}>
          {WARM_SLOTS.map(([x, z], k) => (
            <group key={k} ref={(o) => { bags.current[k] = o }} position={[x, WARM.floor, z]} visible={false}><KraftBag /></group>
          ))}
        </group>
        <group position={[0, 0.2, 0]}><Steam width={0.3} height={0.42} opacity={0.34} layers={2} level={steam} face /></group>
      </group>
    </group>
  )
})
