// What the stove, the fryer and the board make, as it's drawn wherever it's seen: at the customers' places and on the trays (Stove's KitchenDishes),
// in the pans, on the fryer's rack, in the takeaway's boxes (PulpBoxes); the rice and the miso soup (SideBowls); and what's on the rice-ball counter (Decor, guestbar/heldRice). Blender/stovefood.py: a node a thing, one mesh each with its ink in it;
// items 1824 and 1831, a flat colour a material before. One material for all of it, the grilled food's own (roasting/foodLook's asPainted: its
// relief and how wet it is in the lamps' light, by the same program): a thing's one draw.
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toToon } from '@/scene/props/Dish'
import { warmLater } from '@/scene/render/Prewarm'
import { asPainted, foodGeometry } from '@/shops/grill/roasting/foodLook'

const URL = import.meta.env.BASE_URL + 'models/stoveFood.glb'
useGLTF.preload(URL)

/** a thing on its plate (or in its bowl): its nodes, each this far up (the model's metres) */
export type Stacked = readonly (readonly [node: string, up: number])[]
/** a node where it stands */
export type Placed = readonly [node: string, at: THREE.Matrix4]
export type StoveFood = {
  mat: THREE.MeshToonMaterial
  /** the same for what's drawn as many in one draw (instanced: the bowls at the places): a material of its own, or three works out which of its
   * two programs to use each time it's drawn (item 374) */
  many: THREE.MeshToonMaterial
  /** a thing's shape, its few nodes as one, made once however many are out (never let go of: one a kind of thing) */
  shape: (parts: Stacked) => THREE.BufferGeometry
  /** a whole set of them, each where it stands, as one shape (made once by its `name`), in the order given */
  placed: (name: string, parts: readonly Placed[]) => THREE.BufferGeometry
  /** a mesh of a node (or of a few as one) at its own origin, not in the pointer's way (its ink's in it: inkModel passes it over) */
  mesh: (node: string, ...on: string[]) => THREE.Mesh
}
const MADE = new WeakMap<THREE.Object3D, StoveFood>()
const noRay = () => {}

function made(scene: THREE.Object3D): StoveFood {
  const has = MADE.get(scene)
  if (has) return has
  const first = (node: string) => {
    // (a model made before this, still held by a page these files are hot-swapped into: a thing of several meshes; its first will do till it's loaded anew)
    let m: THREE.Mesh | undefined
    scene.getObjectByName(node)?.traverse((o) => { if (!m && (o as THREE.Mesh).isMesh) m = o as THREE.Mesh })
    return m
  }
  const src = first('DishPlate')?.material as THREE.MeshStandardMaterial | undefined
  const painted = () => {
    const m = asPainted(toToon(src ?? new THREE.MeshStandardMaterial()))
    m.side = THREE.FrontSide
    return m
  }
  const mat = painted(), many = painted()
  const shapes = new Map<string, THREE.BufferGeometry>()
  const placed = (name: string, parts: readonly Placed[]) => {
    let g = shapes.get(name)
    if (!g) {
      const bits = parts.flatMap(([n, at]) => { const m = first(n); return m ? [m.geometry.clone().applyMatrix4(at)] : [] })
      g = (bits.length > 1 ? mergeGeometries(bits) : bits[0]) ?? new THREE.BufferGeometry()
      foodGeometry(g)
      g.name = `stove-${parts[0][0]}`
      shapes.set(name, g)
    }
    return g
  }
  const shape = (parts: Stacked) => {
    const key = parts.map(([n, up]) => `${n}@${up}`).join('+')
    return shapes.get(key) ?? placed(key, parts.map(([n, up]) => [n, new THREE.Matrix4().makeTranslation(0, up, 0)] as const))
  }
  const mesh = (node: string, ...on: string[]) => {
    const m = new THREE.Mesh(shape([node, ...on].map((n) => [n, 0] as const)), mat)
    m.name = node
    m.receiveShadow = true
    m.raycast = noRay
    m.userData.inked = true
    return m
  }
  const food = { mat, many, shape, placed, mesh }
  MADE.set(scene, food)
  // (none of it's out till the first order's made: its program and its pictures ready with the shop's)
  warmLater(mesh('DishPlate'))
  return food
}

export function useStoveFood(): StoveFood {
  const { scene } = useGLTF(URL) as unknown as { scene: THREE.Group }
  return made(scene)
}
