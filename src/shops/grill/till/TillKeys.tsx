import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'

/**
 * The keys left lying on the till's marble top (item 1405, the owner's 「我有在…public\models\keys放一些key，都先幫我放在收銀台桌上」): the owner's
 * four models (Sketchfab, CC BY 4.0: src/data/credits.ts) made again as the shop's small things are by blender/tillkeys.py: a door key, a key on
 * its tag, a ring of three keys and a name tag, a motorbike key; flat plates a thickness each, their colour, hollows, relief and what's steel
 * baked into one set of pictures, each lot let down onto the marble as it'd lie. In the till's own frame, each lot's foot at its origin.
 */
const URL = import.meta.env.BASE_URL + 'models/tillKeys.glb'
export const TILL_KEYS = ['door', 'tag', 'set', 'bike'] as const
export type TillKey = (typeof TILL_KEYS)[number]
const NODE: Record<TillKey, string> = { door: 'TillKeyDoor', tag: 'TillKeyTag', set: 'TillKeySet', bike: 'TillKeyBike' }

/** the four lots, cut from the model once: their one material (the model's: steel and plastic in its pictures) a touch more of the room's
 * reflections on it, as the till's coins have; a fine ink line round each (a key's 2 to 6 mm thick: the phone's 0.9 mm would swallow it) */
let lots: Record<TillKey, THREE.Object3D> | null = null
function lotsOf(gltf: { scene: THREE.Group }) {
  if (lots) return lots
  const root = gltf.scene.clone(true)
  let one: THREE.MeshStandardMaterial | null = null
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (!one) {
      one = (m.material as THREE.MeshStandardMaterial).clone()
      one.envMapIntensity = 1.2
    }
    m.material = one
    m.castShadow = true
    m.receiveShadow = true
  })
  inkModel(root, () => false, { width: 0.0005, weld: true })
  const out = {} as Record<TillKey, THREE.Object3D>
  for (const k of TILL_KEYS) {
    const lot = root.getObjectByName(NODE[k])!
    lot.removeFromParent()
    lot.position.set(0, 0, 0)
    out[k] = lot
  }
  lots = out
  return lots
}

/** one lot of keys, still: batched with the rest of the room's still things */
export function TillKeys({ lot }: { lot: TillKey }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => lotsOf(gltf)[lot], [gltf, lot])
  return <StaticBatch><primitive object={obj} /></StaticBatch>
}
useGLTF.preload(URL)
