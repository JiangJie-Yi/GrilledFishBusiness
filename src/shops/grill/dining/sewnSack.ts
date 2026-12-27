// (item 2021) What a rice's sack looks like sewn up, for whoever has one in their hands before it's down on the pile (the one that's carried in from the door): `sewnSack` makes one, in its own
// rice's bag, lying on its back, its middle at its middle, its mouth toward +y, its print toward +z (dining/riceSackShape's SACK has how thick it lies). One still piece and the line round it on the
// same cloth the ones on the mat have (dining/riceSacks), each kind made once however many of them there are.
import * as THREE from 'three'
import type { RiceId } from '@/data/rice'
import { inkModel } from '@/scene/render/inkHull'
import { newSackShape, SACK_PARTS, sackPoints, type SackModel, type SackPart } from './riceSackShape'

/** the sacks' model (a dev's address has the site's own folder before it) */
export const RICE_URL = import.meta.env.BASE_URL + 'models/riceSacks.glb'

/** the model's parts, as the numbers they're made of */
function modelOf(scene: THREE.Object3D): SackModel {
  return Object.fromEntries(SACK_PARTS.map((name): [string, SackPart] => {
    const m = scene.getObjectByName(name) as THREE.Mesh, g = m.geometry, to: SackPart['to'] = {}
    for (const [key, i] of Object.entries(m.morphTargetDictionary ?? {})) to[key as keyof SackPart['to']] = { p: g.morphAttributes.position![i].array, n: g.morphAttributes.normal![i].array }
    return [name, { p: g.attributes.position.array, n: g.attributes.normal.array, uv: g.attributes.uv.array, index: g.index!.array, to }]
  })) as SackModel
}

type Cloth = { model: SackModel; mat: THREE.MeshToonMaterial; sewn: Map<RiceId, THREE.Mesh[]> }
const CLOTHS = new WeakMap<THREE.Object3D, Cloth>()
/** the loaded model (`scene`) as the sacks are made of it, and the one cloth they all have; made once, and kept with the model */
export function sackCloth(scene: THREE.Object3D): Cloth {
  let c = CLOTHS.get(scene)
  if (!c) {
    const src = (scene.getObjectByName('RiceSack') as THREE.Mesh).material as THREE.MeshStandardMaterial
    // (its inside seen down its mouth, open)
    const mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map, normalMap: src.normalMap, side: THREE.DoubleSide })
    mat.name = 'RiceSackCloth'
    mat.normalScale.copy(src.normalScale)
    // (lit a little under the pointer, not at the whole of the glow, which leaves the pale ones one flat yellow: it's pointed at to see which rice it is, and that's printed on it)
    mat.userData.glowK = 0.16
    CLOTHS.set(scene, (c = { model: modelOf(scene), mat, sewn: new Map() }))
  }
  return c
}

/** a `kind`'s sack sewn up (`scene`: the model loaded from RICE_URL) */
export function sewnSack(scene: THREE.Object3D, kind: RiceId): THREE.Group {
  const c = sackCloth(scene)
  let made = c.sewn.get(kind)
  if (!made) {
    const s = sackPoints(c.model, kind), g = new THREE.BufferGeometry(), line = new THREE.BufferGeometry()
    s.shape(newSackShape())
    const at = new THREE.BufferAttribute(s.p, 3)
    g.setAttribute('position', at); g.setAttribute('normal', new THREE.BufferAttribute(s.n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2)); g.setIndex(s.index)
    line.setAttribute('position', at); line.setAttribute('normal', new THREE.BufferAttribute(s.line, 3)); line.setIndex(s.inked)
    const cloth = new THREE.Mesh(g, c.mat), inked = new THREE.Mesh(line, c.mat)
    cloth.castShadow = cloth.receiveShadow = true
    inkModel(inked, undefined, { width: 0.004 })
    c.sewn.set(kind, (made = [cloth, inked.children[0] as THREE.Mesh]))
  }
  const one = new THREE.Group()
  one.name = `rice-sack-${kind}-sewn`
  for (const m of made) one.add(m.clone())
  return one
}
