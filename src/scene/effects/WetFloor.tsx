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

/** a soft round patch (the mop's trail lays them overlapping, one a patch's width on: each light, so they add up to the wet): the boards darker
 * under it (its middle), feathered at its edge, with a soft streak of light off its wet top (the
 * lamps' sheen, drawn: a flat dark patch on the dark boards didn't read as wet from over the shop); drawn once */
function wetPatch() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 8, 64, 64, 63)
  r.addColorStop(0, 'rgba(18, 11, 7, 0.36)')
  r.addColorStop(0.65, 'rgba(18, 11, 7, 0.27)')
  r.addColorStop(1, 'rgba(18, 11, 7, 0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  g.save()
  g.translate(64, 64)
  g.rotate(-0.55)
  for (const [x, y, w, h, a] of [[-4, -10, 34, 5, 0.24]]) {
    const s = g.createRadialGradient(x, y, 0, x, y, w)
    s.addColorStop(0, `rgba(235, 240, 245, ${a})`)
    s.addColorStop(1, 'rgba(235, 240, 245, 0)')
    g.fillStyle = s
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const GEO = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)

export function WetFloor() {
  const { mesh, mat } = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0, transparent: true,
      map: wetPatch(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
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
  useEffect(() => () => { mat.map?.dispose(); mat.dispose(); mesh.dispose() }, [mesh, mat])
  useFrame(() => {
    const l = WET.list, now = performance.now() / 1000
    let n = 0
    for (let i = 0; i < l.length; i++) {
      const w = l[i]
      if (now - w.at >= DRY_S) continue
      const r = wetRadius(w, now)
      // (each turned a little its own way (from where it lies), so the streaks along a trail aren't all one stamp)
      M.compose(P.set(w.x, WET.y + 0.0015, w.z), Q.setFromAxisAngle(UP, Math.sin(w.x * 12.9898 + w.z * 78.233) * 0.5), S.set(r, 1, r))
      mesh.setMatrixAt(n++, M)
    }
    if (n !== mesh.count || n > 0) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true }
  })
  return <primitive object={mesh} />
}
