// What's set beside the grilled food on a customer's plate, as it's drawn (item 1831, 「擺盤完整…照菜搭，不是每盤都一樣」; item 272's shiso leaf and lemon
// before it, the same on every plate). What there is for each dish, and what's left of it once it's eaten: game/service/garnish; where it
// lies, found with the food's own places so neither's in the other: game/service/plateSize's platePlan; the things themselves: garnish.glb
// (blender/garnish.py), their ink in them.
//
// A plate's is one mesh, one draw: its few things put together as it's laid, let go of with it. In the food's own material (roasting/foodLook):
// the same light and wet shine on a wedge of lemon as on the fish by it, and no program of its own.
import { memo, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GARNISHES, LEAF_AT, type GarnishAt } from '@/game/service/garnish'
import { platePlan, type PlateKind } from '@/game/service/plateSize'
import { toToon } from '@/scene/props/Dish'
import { warmLater } from '@/scene/render/Prewarm'
import { EYE_LOOKS, addCharring, foodGeometry, newBites, type Looks } from '@/shops/grill/roasting/foodLook'
import { plateFloor } from './service'

const GARNISH_URL = import.meta.env.BASE_URL + 'models/garnish.glb'
useGLTF.preload(GARNISH_URL)
/** the model's units to the bar's metres (the food's own: BAR_FOOD_SCALE at the bar), and how far over the plate its lowest point lies */
const MODEL = 0.5, OVER_FLOOR = 0.0005
/** neither raw nor browned, wet: a cut lemon, dressed daikon (what's dry on it, a leaf or salt, its picture says) */
const LOOKS: Looks = { ...EYE_LOOKS, uCookA: { value: 0.6 }, uCookB: { value: 0.6 }, uOil: { value: 0.7 } }
const noRay = () => {}

let material: THREE.MeshToonMaterial | null = null
const bitOf = (scene: THREE.Object3D, name: string) => (scene.getObjectByName(name) as THREE.Mesh | undefined)?.geometry
/** the model, in with the plates as the shop loads (its material made once then, its program and its pictures ready before the first plate's out) */
export function useGarnish(): THREE.Object3D {
  const { scene } = useGLTF(GARNISH_URL) as unknown as { scene: THREE.Group }
  if (!material) {
    const any = scene.getObjectByName('Leaf') as THREE.Mesh | undefined
    if (any) {
      material = toToon(any.material as THREE.MeshStandardMaterial)
      material.side = THREE.FrontSide
      addCharring(material, LOOKS, newBites())
      const g = any.geometry.clone()
      foodGeometry(g)
      warmLater(new THREE.Mesh(g, material))
    }
  }
  return scene
}

const AT = new THREE.Matrix4(), OVER = new THREE.Matrix4().makeScale(1, -1, -1), SIZE = new THREE.Matrix4()
/** one thing at its place on the plate (`x`, `z`: its set's middle, metres), its lowest point on the plate's face or `up` over it */
function placed(scene: THREE.Object3D, [bit, x, z, turn = 0, size = 1, up = 0, over = false]: GarnishAt, x0: number, z0: number): THREE.BufferGeometry | null {
  const src = bitOf(scene, bit)
  if (!src) return null
  const g = src.clone()
  AT.makeRotationY((turn * Math.PI) / 180).multiply(SIZE.makeScale(MODEL * size, MODEL * size, MODEL * size))
  if (over) AT.multiply(OVER)
  g.applyMatrix4(AT)
  g.computeBoundingBox()
  return g.translate(x0 + x / 100, OVER_FLOOR + up / 100 - g.boundingBox!.min.y, z0 + z / 100)
}
/** what's on the plate of someone who ordered `dishes` beside their food (`left`: what of it once they've eaten), over its floor, in the
 * plate's own way round and the bar's metres; null: nothing */
function garnishOf(scene: THREE.Object3D, dishes: readonly string[], left: boolean): THREE.BufferGeometry | null {
  const plan = platePlan(dishes), bits: THREE.BufferGeometry[] = []
  const put = (at: GarnishAt, x: number, z: number) => { const g = placed(scene, at, x, z); if (g) bits.push(g) }
  if (plan.leaf) put(LEAF_AT, plan.leaf.x, plan.leaf.z)
  if (plan.garnish) for (const at of GARNISHES[plan.garnish.set][left ? 'left' : 'full']) put(at, plan.garnish.x, plan.garnish.z)
  if (!bits.length) return null
  const g = mergeGeometries(bits)
  for (const b of bits) b.dispose()
  if (g) foodGeometry(g)
  return g
}

/** it, on the plate it's in the same group as (not that plate's scaled one: it's made in metres) */
export const PlateGarnish = memo(function PlateGarnish({ scene, kind, dishes, left }: { scene: THREE.Object3D; kind: PlateKind; dishes: readonly string[]; left: boolean }) {
  const ids = dishes.join(',')
  const geo = useMemo(() => garnishOf(scene, ids.split(','), left), [scene, ids, left])
  useEffect(() => () => { geo?.dispose() }, [geo])
  return geo && material ? <mesh name="plate-garnish" geometry={geo} material={material} position-y={plateFloor(kind)} receiveShadow raycast={noRay} /> : null
})
