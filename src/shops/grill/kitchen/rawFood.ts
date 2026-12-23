// The grill's own food as it's kept, raw, off its rod (items 1824 and 1831): what lies in the freezer (Decor's IngredientFridge) are the very
// shapes and pictures of what's put on the fire (models/grilledFish.glb), as big, so what's taken out is what's cooked. Painted raw and never
// cooked there (roasting/foodLook's asPainted, the grilled food's own program); all the food of one picture one material, for pileBatch to fold
// into one draw. (The cook table's two fridges hold it uncut or cut, before it's on a rod: blender/foodlarder.py's own, in KitchenStores.)
import * as THREE from 'three'
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { toToon } from '@/scene/props/Dish'
import { inkModel } from '@/scene/render/inkHull'
import { pileBatch } from '@/scene/render/StaticBatch'
import { asPainted, foodGeometry } from '@/shops/grill/roasting/foodLook'

const URL = import.meta.env.BASE_URL + 'models/grilledFish.glb'

/** a food's body, a mesh of its own to be laid somewhere (its raw tint its points' colour, as the model brings it); null: no such food */
export type RawFood = (id: string) => THREE.Mesh | null

/** `tint`: what its pictures' colours are multiplied by where it's kept (frosted, or in a fridge's lamp) */
export function useRawFood(tint: string, lift = 1): RawFood {
  const { scene } = useGLTF(URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    const mats = new Map<string, THREE.MeshToonMaterial>()
    return (id) => {
      let src: THREE.Mesh | undefined
      scene.getObjectByName(id)?.traverse((o) => {
        const m = o as THREE.Mesh
        if (!src && m.isMesh && (m.material as THREE.Material).name === id) src = m
      })
      if (!src) return null
      const from = src.material as THREE.MeshToonMaterial | THREE.MeshStandardMaterial, page = from.map?.source.uuid ?? id
      let mat = mats.get(page)
      if (!mat) {
        // (the dish's own may be made over into toon by now (scene/props/Dish), or not yet)
        mat = asPainted(from instanceof THREE.MeshToonMaterial ? from.clone() : toToon(from))
        mat.color.set(tint).multiplyScalar(lift)
        mat.side = THREE.FrontSide
        mats.set(page, mat)
      }
      // (the model's own shape, its raw tint by the name a merge keeps, whether the fire's had it made ready (foodGeometry) or not)
      const g = src.geometry, view = new THREE.BufferGeometry()
      view.setIndex(g.index)
      for (const a of ['position', 'normal', 'uv']) if (g.attributes[a]) view.setAttribute(a, g.attributes[a])
      const raw = g.attributes.aRaw ?? g.attributes.color
      if (raw) view.setAttribute('color', raw)
      const m = new THREE.Mesh(view, mat)
      m.name = id
      m.receiveShadow = true
      return m
    }
  }, [scene, tint, lift])
}

/** the food laid under `root`, folded together: one draw for each picture and one for the ink round all of it (`width`, the root's units), any
 * piece shown or not (pileBatch's show, by its place in `items`) */
export function rawPile(root: THREE.Object3D, items: THREE.Mesh[][], width: number) {
  inkModel(root, () => false, { width, weld: true })
  const before = new Set(root.children), pile = pileBatch(root, items)
  for (const c of root.children) {
    if (before.has(c)) continue
    const g = (c as THREE.Mesh).geometry
    if (g.attributes.uv) foodGeometry(g)
    // (what holds it is what's pointed at: a ray needn't go through every face of a heap of fish)
    c.raycast = () => {}
  }
  return pile
}
