import { useFrame, useThree } from '@react-three/fiber'
import { memo, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { getEdit, setSceneTris } from '@/shops/grill/edit'
import { setExportShop } from './exportModel'

/**
 * While edit mode is on, the whole scene's triangles counted every second and a half for the panel: every mesh drawn (it and everything
 * over it shown, on a layer the camera sees), instanced ones times their count, the ink outlines included (they're drawn too).
 */
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const SceneTally = memo(function SceneTally() {
  const scene = useThree((s) => s.scene), gl = useThree((s) => s.gl)
  const t = useRef(0)
  // (item 1799: the shop's view, for what's exported out of it)
  useEffect(() => setExportShop({ scene, gl }), [scene, gl])
  useFrame(({ camera }, dt) => {
    if (!getEdit().on) { t.current = 1.5; return }
    t.current += dt
    if (t.current < 1.5) return
    t.current = 0
    let tris = 0
    const walk = (o: THREE.Object3D) => {
      if (!o.visible) return
      const m = o as THREE.Mesh
      if (m.isMesh && m.geometry && camera.layers.test(m.layers)) {
        const g = m.geometry
        const n = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1
        tris += ((g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3) * n
      }
      for (const c of o.children) walk(c)
    }
    walk(scene)
    setSceneTris(Math.round(tris))
  })
  return null
})
