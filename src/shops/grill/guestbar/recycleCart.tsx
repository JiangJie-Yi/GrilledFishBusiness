// The recycling cart before the shop (子母回收車, item 853, the owner's 「這邊增加子母回收車」, his picture's red box on the front gravel's end at
// the building's corner under the sake; blender/recyclecart.py): a steel cart on casters, three bins that lift out for the shop's empties
// (PET bottles blue, cans yellow, glass green), each its lid with the hole for it and its label. Not to be clicked: pointed at, it's named
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { plainColours, mergeByMaterial } from '@/scene/render/StaticBatch'
import { nameOver } from '@/shops/grill/bar'

const URL = import.meta.env.BASE_URL + 'models/recyclecart.glb'
useGLTF.preload(URL)

/** the model's size (made in metres, its foot's middle at its origin, its labels toward +z): how far it reaches each way along x (its handle
 * at +x) and z (its lids' grips at +z), and the metre's length in the floor's frame it stands in (beside the sake's barrels, a barrel about
 * half its height, as real ones are; about a person's waist) */
export const RECYCLE_CART = { x: [-0.473, 0.483], z: [-0.213, 0.226], scale: 0.62 }

/** the cart, standing (its foot's middle at the origin, its front toward +z): pointed at, it says what it is */
export function RecycleCart() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const r = gltf.scene.getObjectByName('RecycleCart')!.clone(true)
    r.position.set(0, 0, 0)
    // (toon, as the shop's things are: the bins on their picture, the frame, grip, wheels and hubs their colours)
    const made = new Map<THREE.Material, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        t = new THREE.MeshToonMaterial({ color: src.map ? '#ffffff' : src.color.clone(), map: src.map ?? null })
        t.name = src.name
        made.set(src, t)
      }
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, () => false, { width: 0.0018, weld: true })
    // (its plain colours one material, then folded together by material: some thirty parts in three or four draws)
    plainColours(r)
    mergeByMaterial(r)
    return r
  }, [gltf])
  return (
    <group {...nameOver('子母回收車', '空瓶空罐分類回收')}>
      <primitive object={obj} />
    </group>
  )
}
