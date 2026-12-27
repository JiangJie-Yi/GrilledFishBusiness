import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { careThing, GAS_TAP } from '@/game/staff/counterRound'
import { handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { counterSound } from '@/shops/grill/sounds/counterSound'
import { CARE, CUPBOARDS } from './counterStore'
import { GAS, turnsTap } from './gasState'
import { steelOf } from './Stove'

/**
 * (item 2003, the owner's 「瓦斯開關要牽線移到櫃子下面，且能手動開關。」 over the cock that stood on the counter by the soup's pot, there only to be looked at) The gas cock of the soup's burner, in the
 * cupboard under it (blender/soupburner.py's GasTap; the burner's own frame): the hose come down through the counter in front of the shelf onto a ball cock, stood on a pipe up out of the
 * cupboard's floor. A door of it open, it's turned by a click: its red handle along the pipe, open; across it, shut, and the burner's out and won't light (kitchen/gasState's GAS.tap). The staff turn
 * it as they put the counter away and set it out (game/staff/counterRound), and open it again themselves in the open shop with the soup to be on the fire. Drawn only while a door's open, in the
 * cupboard's own lamp.
 */
const TIP = '湯鍋的瓦斯栓'
const says = () => (CARE.plan?.ends.tap ? '有人正在轉，等一下' : GAS.tap ? '開著，把手順著管子｜點一下關上' : '關著，湯鍋點不著火｜點一下打開')
/** how far a door has to be open for it to be got at */
const OPEN = 0.3
/** how much of the cupboard's light its metal takes (its paint: all of it) */
const METAL_GLOW = 0.42
const ROW = [0, 0, 0, 0, 0, 0, 0, 1], AT = new THREE.Vector3()

export const GasTap = memo(function GasTap({ scene }: { scene: THREE.Object3D }) {
  const parts = useMemo(() => {
    const r = scene.getObjectByName('GasTap')!.clone(true), lever = r.getObjectByName('TapLever')!
    const made = new Map<THREE.Material, THREE.MeshStandardMaterial | THREE.MeshToonMaterial>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        t = src.name === 'BurnerMetal' ? steelOf(src) : new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
        t.name = src.name
        // (lit by the cupboard's lamp as the rest kept in it: its own picture, more of it: decor/Decor's Warmer)
        t.emissiveMap = t.map
        made.set(src, t)
      }
      m.material = t
      m.receiveShadow = true
    })
    mergeByMaterial(r, (o) => o === lever)
    inkModel(r, () => false, { width: 0.0014, weld: true })
    // (its handle out of it, to stand in the group that answers the pointer)
    lever.removeFromParent()
    return { r, lever, at: lever.position.clone(), made: [...made.values()] }
  }, [scene])
  useEffect(() => () => { for (const m of parts.made) m.dispose() }, [parts])
  // (in the hand of whoever's at it, and the door before it with it, the same frame)
  useEffect(() => {
    const pose = () => {
      const p = CARE.plan
      if (!p?.ends.tap) return
      const open = -careThing(p, CARE.t, 'gasDoor', ROW)[5]
      if (CARE.gasDoor >= 0 || open > 0.002) CARE.gasDoor = Math.max(0, open)
      if (CARE.gasDoor >= 0 && CUPBOARDS.gasDoor) CUPBOARDS.gasDoor.rotation.y = -CARE.gasDoor
      parts.lever.rotation.z = careThing(p, CARE.t, 'gasTap', ROW)[6]
    }
    CARE.poses.add(pose)
    return () => { CARE.poses.delete(pose) }
  }, [parts])
  const all = useRef<THREE.Group>(null), over = useRef(false)
  useFrame((_, dt) => {
    if (!all.current) return
    all.current.visible = CUPBOARDS.soup > 0.001
    if (!CARE.plan?.ends.tap) parts.lever.rotation.z += ((GAS.tap ? 0 : GAS_TAP.shut) - parts.lever.rotation.z) * (1 - Math.exp(-dt * 13))
    if (!all.current.visible) return
    for (const m of parts.made) m.emissive.copy(CUPBOARDS.glow).multiplyScalar(m.name === 'BurnerMetal' ? METAL_GLOW : 1)
    if (over.current) setTip({ title: TIP, hint: says() })
  })
  /** the pointer's on it, a door open and nothing nearer in the way: the counter's top from over it, its back from the customers' side */
  const met = (e: ThreeEvent<PointerEvent | MouseEvent>) => !getEdit().on && CUPBOARDS.soup > OPEN && e.intersections[0]?.eventObject === e.eventObject
  return (
    <group ref={all} name="gas-tap" visible={false}>
      <primitive object={parts.r} />
      <group onClick={(e) => {
          if (!met(e)) return
          e.stopPropagation()
          if (!CARE.plan?.ends.tap) { turnsTap(!GAS.tap); counterSound(parts.lever.getWorldPosition(AT), 'gas') }
          setTip({ title: TIP, hint: says() })
        }}
        onPointerMove={(e) => {
          const on = met(e)
          if (on) e.stopPropagation()
          if (on === over.current) return
          over.current = on
          if (on) { handOver.onPointerOver(e); setTip({ title: TIP, hint: says() }) } else { handOver.onPointerOut(e); setTip(null) }
        }}
        onPointerOut={(e) => { if (!over.current) return; over.current = false; handOver.onPointerOut(e); setTip(null) }}>
        <primitive object={parts.lever} />
        <mesh visible={false} position={[parts.at.x + 0.015, parts.at.y - 0.025, parts.at.z]}><boxGeometry args={[0.2, 0.2, 0.05]} /></mesh>
      </group>
    </group>
  )
})
