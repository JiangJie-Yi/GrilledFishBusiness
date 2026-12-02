// The dumpster before the shop (item 1162, the owner's 「我有新增一個 commercial_dumpster.glb 請幫我放在紅框處，原有的資源回收移置旁邊」,
// his red box round the recycling bins' corner of the front gravel; 「就用 python 重畫一份，然後就移除原本的」: his model drawn again as our
// own, blender/dumpster.py → commercialDumpster.glb, his own out of the project): standing at the gravel's end at the building's corner, the
// three recycling bins beside it toward the door. It doesn't move: its parts in the room's toon materials with the ink round them, named
// as the pointer's over it.
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { nameOver } from '@/shops/grill/bar'
import { RECYCLE_CART } from './recycleCart'

const URL = import.meta.env.BASE_URL + 'models/commercialDumpster.glb'
useGLTF.preload(URL)

/** its reach (the model's metres, its foot's middle at the origin, its front toward +z): across with its lip and lids, back to its lids'
 * back edge, forward to the bar along its front; and the metre's length in the floor's frame it stands in (as the recycling bins': the
 * same world, a real two-yard container beside real wheelie bins) */
export const DUMPSTER = { x: [-0.935, 0.935] as const, z: [-0.535, 0.65] as const, scale: RECYCLE_CART.scale }

/** the model's materials as the room's toon ones (their pictures kept), one for each for as long as the page is open */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
function toon(made: THREE.Material) {
  const m = made as THREE.MeshStandardMaterial
  let t = TOONS.get(m.uuid)
  if (!t) {
    t = new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color })
    t.name = m.name
    TOONS.set(m.uuid, t)
  }
  return t
}

export function Dumpster() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = toon(m.material as THREE.Material)
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, undefined, { width: 0.0018, weld: true })
    return r
  }, [gltf])
  return <primitive object={model} {...nameOver('大型垃圾箱', '店裡的一般垃圾，綁好袋子丟這裡；資源回收在旁邊的三個桶')} />
}
