import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { DRY_S, WET_MOST, leaveWet, wetRadius, type Wet } from '@/game/service/floorCare'
import { warmLater } from '@/scene/render/Prewarm'
import { keep } from '@/game/system/hotKeep'

/**
 * The boards wet where the mop's been (item 1710, the owner's 「拖過的地板留一段濕亮，慢慢乾」): darker and glossy patches laid along the mop
 * head's way (game/service/floorCare's leaveWet), each shrinking in from its edge as it dries (wetRadius) till it's gone. One instanced mesh of
 * soft-edged discs, one standard material (a sheen off the lamps, no transmission: CLAUDE.md's rendering rules), in the scene from the first
 * with none drawn (its program made at load, never while the shop's open)
 */
export const WET = keep(import.meta.hot, 'WET_FLOOR', {
  list: [] as Wet[],
  /** the floor's height under the mop (the world's), the patches a millimetre and a half over it */
  y: 0,
  leave(x: number, z: number, r: number) { leaveWet(this.list, x, z, r, performance.now() / 1000) },
})
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __wet?: typeof WET }).__wet = WET

/** a soft round patch: wet in the middle, its edge feathered (its alpha), drawn once */
function wetPatch() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 31)
  r.addColorStop(0, '#ffffff')
  r.addColorStop(0.6, '#e0e0e0')
  r.addColorStop(1, '#000000')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  return t
}
const GEO = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3()

export function WetFloor() {
  const { mesh, mat } = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ color: '#241812', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42,
      alphaMap: wetPatch(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
    const mesh = new THREE.InstancedMesh(GEO, mat, WET_MOST)
    mesh.name = 'wet-floor'
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.renderOrder = 1
    mesh.raycast = () => {}
    return { mesh, mat }
  }, [])
  useEffect(() => { warmLater(mesh) }, [mesh])
  useEffect(() => () => { mat.alphaMap?.dispose(); mat.dispose(); mesh.dispose() }, [mesh, mat])
  useFrame(() => {
    const l = WET.list, now = performance.now() / 1000
    let n = 0
    for (let i = 0; i < l.length; i++) {
      const w = l[i]
      if (now - w.at >= DRY_S) continue
      const r = wetRadius(w, now)
      M.compose(P.set(w.x, WET.y + 0.0015, w.z), Q.identity(), S.set(r, 1, r))
      mesh.setMatrixAt(n++, M)
    }
    if (n !== mesh.count || n > 0) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true }
  })
  return <primitive object={mesh} />
}
