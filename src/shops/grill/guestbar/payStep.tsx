import { memo, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { inkModel } from '@/scene/render/inkHull'
import { PAY_STEP, PAY_STEP_Z } from '@/game/world/payStep'
import { ALONG, type Counter, doorAt, nameOver } from '@/shops/grill/bar'
import { Movable } from '@/shops/grill/editor/Movable'

// (item 1953, the owner's 「我看客人都要身很長的手來結帳，看要不要上台階，如果還太遠就加一個小台階。」) The small wooden step before the till, up which
// those paying go (its sizes and why: game/world/payStep; its model: blender/paystep.py)
const STEP_URL = import.meta.env.BASE_URL + 'models/paystep.glb'
useGLTF.preload(STEP_URL)

const StepModel = memo(function StepModel() {
  const gltf = useGLTF(STEP_URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const r = (gltf.scene.getObjectByName('PayStep') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      const t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
      t.name = src.name
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, undefined, { width: 0.0016, weld: true })
    return mergeByMaterial(r)
  }, [gltf])
  return <primitive object={model} />
})

/** the step where it stands: its back at the counter's foot, on the genkan's rug and over the edge of the room's floor (the bar's frame) */
export const PayStep = memo(function PayStep({ counters }: { counters: Counter[] }) {
  const { at, yaw } = useMemo(() => {
    const a = ALONG.clone().normalize()
    return { at: doorAt(counters, PAY_STEP.x0, PAY_STEP_Z, PAY_STEP.foot), yaw: Math.atan2(a.z, -a.x) }
  }, [counters])
  return (
    <Movable id="paystep" label="結帳踏台">
      <group position={at} rotation-y={yaw} {...nameOver('結帳踏台', '付錢時站上來，手就搆得到零錢盤')}><StepModel /></group>
    </Movable>
  )
})
