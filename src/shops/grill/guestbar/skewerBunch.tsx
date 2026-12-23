// The used skewers in someone's hands as they're drawn (item 1829): the very rods of the buckets (kitchen/SkewerStore), a bunch of them, their grip at its origin.
// Where they are each frame, and how many: guestbar/skewersGo.
import { memo, useImperativeHandle, useLayoutEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { ROD, SOOTY } from '@/shops/grill/kitchen/skewerRods'
import { GRIP, MOST } from './skewersGo'

/** the bunch itself, its grip at its origin: the rods close together in the hands, their points a little apart */
export const SkewerBunch = memo(function SkewerBunch({ of }: { of: RefObject<THREE.InstancedMesh | null> }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  useImperativeHandle(of, () => mesh.current!, [])
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const at = new THREE.Matrix4(), q = new THREE.Quaternion(), out = new THREE.Vector3()
    for (let i = 0; i < MOST; i++) {
      const a = i * 2.4, r = 0.0078 * Math.sqrt(i)
      q.setFromUnitVectors(out.set(0, -1, 0), new THREE.Vector3(Math.cos(a) * r * 2.4, -1, Math.sin(a) * r * 2.4).normalize())
      at.compose(new THREE.Vector3(Math.cos(a) * r, ((i % 3) - 1) * 0.004, Math.sin(a) * r), q, new THREE.Vector3(1, 1, 1))
      m.setMatrixAt(i, at.multiply(new THREE.Matrix4().makeRotationY(i * 1.7)).multiply(new THREE.Matrix4().makeTranslation(0, -GRIP, 0)))
    }
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [])
  return <instancedMesh ref={mesh} args={[ROD, SOOTY, MOST]} visible={false} raycast={() => null} />
})
