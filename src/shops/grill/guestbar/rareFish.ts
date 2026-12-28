/**
 * (item 2032, the owner's 「特殊魚貨可拿來料理自己吃…、烤給員工犒賞…」) The rare fish off its stick, wherever there's one in the shop but over the fire: raw on the ice in its box
 * (kitchen/IceBox) and in his arms on its way from it, done on the platter at the bar (guestbar/ownerMeal), and the helpings of it on the crew's little dishes. The very fish the
 * grill has (models/marketFish.glb, taken in with the dish's: scene/props/Dish), drawn as its pieces are, its line round it; each look of it a material of its own (its pictures
 * and its program the dish's: roasting/foodLook), made as it's first wanted.
 *
 * Its frame is the cat's fish's (guestbar/catFish): its middle at the origin, its head along +x, its back along +y, its sides facing ±z.
 */
import * as THREE from 'three'
import type { SpecialId } from '@/data/specialFish'
import { makeOutline } from '@/scene/props/Dish'
import { EYE_LOOKS, MAX_BITES, addCharring, newBites, type Looks } from '@/shops/grill/roasting/foodLook'
import { FISH_HALF, dressInk, wholeFish, type FishParts } from './catFish'

/** raw; just done; a helping broken off the middle of one just done */
export type RareLook = 'raw' | 'done' | 'bit'
/** how long each is over the fire (the world's: blender/marketfish.py's) */
const LONG: Record<SpecialId, number> = { Threadfin: 0.648, Tachiuo: 0.756, Karasumi: 0.42, Sakuradai: 0.612, Amadai: 0.654, TunaKama: 0.392, Unagi: 0.652, Kue: 0.68 }
/** drawn so big in the world, its model's units to the world's: as it is over the fire */
export const rareK = (id: SpecialId) => LONG[id] / (2 * FISH_HALF)
/** a helping: so far either side of the fish's middle (its own units); broken off with the chopsticks either end */
const HELPING = 0.05, HELPING_R = 0.4

const bodies = new Map<string, THREE.BufferGeometry>(), made = new Map<string, FishParts>()
let from: THREE.Object3D | null = null
function partsOf(scene: THREE.Object3D, id: SpecialId, look: RareLook): FishParts | null {
  if (from !== scene) { bodies.clear(); made.clear(); from = scene }
  const key = `${id}:${look}`, had = made.get(key)
  if (had) return had
  let dish: THREE.Mesh | null = null
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!dish && m.isMesh && (m.material as THREE.Material)?.name === id) dish = m })
  const src = dish as THREE.Mesh | null
  // (not till the dish has made them its own, its materials the shop's toon)
  if (!src || !(src.material instanceof THREE.MeshToonMaterial)) return null
  let body = bodies.get(id)
  if (!body) bodies.set(id, (body = wholeFish(src.geometry)))
  const done = look === 'raw' ? 0 : 1, looks: Looks = { ...EYE_LOOKS, uCookA: { value: done }, uCookB: { value: done } }, bites = newBites(), mat = src.material.clone()
  mat.side = THREE.DoubleSide
  addCharring(mat, looks, bites)
  if (look === 'bit') {
    for (const [k, way] of [1, -1].entries()) {
      bites.uBites.value[k].set(way * (HELPING + 0.9 * HELPING_R), 0, 0, HELPING_R)
      // (all beyond it gone too, its edge ragged as flakes come apart)
      bites.uBiteTo.value[k].set(-way, 0, 0, 0)
      bites.uBiteUp.value[k].set(0, 0, 1, 1)
    }
    bites.uBiteCount.value = 2
  }
  const parts: FishParts = { body, mat, ink: makeOutline(src).material as THREE.ShaderMaterial, bites, looks }
  made.set(key, parts)
  return parts
}

/** on its side as it's laid before someone, in a frame whose +z is toward them: its head to their left, its belly to them */
export const LAID = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0)))
/** a fish drawn so much bigger on the ice and in his arms than over the fire */
export const ON_ICE = 1.1

export type RareFish = { g: THREE.Group; id: SpecialId | null; dress: (scene: THREE.Object3D, id: SpecialId) => boolean }
/** one of them to be shown somewhere, `look` of it: dressed as whichever's wanted (false: not in yet), at its own units */
export function makeRareFish(look: RareLook, name: string): RareFish {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BufferGeometry()), ink = new THREE.Mesh(body.geometry)
  g.name = name
  g.visible = false
  body.castShadow = body.receiveShadow = true
  body.raycast = ink.raycast = () => {}
  body.add(ink)
  g.add(body)
  const f: RareFish = {
    g, id: null,
    dress: (scene, id) => {
      const p = partsOf(scene, id, look)
      if (!p) return false
      if (f.id === id && body.geometry === p.body) return true
      f.id = id
      body.geometry = ink.geometry = p.body
      body.material = p.mat
      dressInk(ink, p)
      return true
    },
  }
  return f
}
/** what's left of it in the end, of its length: a whole fish its head, the collar its fin; the roe and the opened eel, nothing */
const LEAVES: Partial<Record<SpecialId, number>> = { Karasumi: 0, Unagi: 0 }
const leaves = (id: SpecialId) => LEAVES[id] ?? 0.32
/** had to the last of it: a clean platter */
export const allGone = (id: SpecialId, eaten: number) => eaten >= 1 && leaves(id) === 0
/** how much of the one on the platter's been had (0 whole .. 1 all but what's left of it): a chunk at a time off its tail's end on, each broken off with the chopsticks */
export function eatRare(scene: THREE.Object3D, id: SpecialId, eaten: number) {
  const p = partsOf(scene, id, 'done')
  if (!p) return
  const e = Math.min(1, Math.max(0, eaten)), n = MAX_BITES
  p.bites.uBiteCount.value = e > 0 ? 1 : 0
  if (e <= 0) return
  // (in steps, as each mouthful's taken)
  const step = Math.ceil(e * n) / n, x = -FISH_HALF + step * 2 * (1 - leaves(id)) * FISH_HALF
  p.bites.uBites.value[0].set(x - 0.9 * 0.3, 0.02 * Math.sin(step * 19), 0, 0.3)
  p.bites.uBiteTo.value[0].set(1, 0, 0, 0)
  p.bites.uBiteUp.value[0].set(0, 0, 1, 1)
}
/** its shape once it's in, for how thick it lies */
export const rareBody = (scene: THREE.Object3D, id: SpecialId) => partsOf(scene, id, 'done')?.body ?? null
