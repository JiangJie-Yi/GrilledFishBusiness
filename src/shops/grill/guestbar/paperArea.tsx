/**
 * The cardboard's corner of the yard and the roof over the recycling (item 2011, the owner's 「增加紙箱回收區域然後把側邊的紙箱與種菜區對調，並且資源回收區有
 * 遮雨棚。」): where the kitchen's pots stood beside the bins (they're along the building's side by the door now: guestbar/backyard's SideGarden), the
 * cartons the deliveries come in, folded flat and tied crosswise with jute: a stack lying on a low pallet, a bundle stood on edge behind it; the cats' box
 * (guestbar/catBox, laid by guestbar/floors); and a big carton on its side, its lid hung over its mouth (a cat's door: game/world/catHome). Over them, the three recycling bins and the
 * food drum, a roof on six posts in the gaps between them: clear corrugated sheets (an ordinary see-through material: the bins, the cats and the toilets
 * behind are all still seen through them), a copper gutter along the low edge and a rain chain down to a stone bowl. No rain comes down under it
 * (guestbar/doorRain) and the slab's dry there (guestbar/paving). The dumpster's left out: its lids swing up over it.
 *
 * All one model, one picture (blender/cardboardarea.py), laid out by game/world/yard's PAPER and YARD_ROOF, in the room floor's frame.
 */
import { memo, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SLAB_Y, type YardPlan } from '@/game/world/yard'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { nameOver } from '@/shops/grill/bar'
import { Movable } from '@/shops/grill/editor/Movable'
import { followLang } from './langPrint'

const URL = import.meta.env.BASE_URL + 'models/cardboardArea.glb'
useGLTF.preload(URL)

const PAPER_SAY = nameOver('紙箱回收區', '壓平折好、用麻繩十字綁成一捆，等回收車來收')
const ROOF_SAY = nameOver('回收區遮雨棚', '透明浪板搭的，雨天倒垃圾不用淋雨，貓也愛躲在底下')

/** the model's materials as the room's toon ones, and its shapes with three colours to a point (the glTF's have a fourth, a program of their own): made once,
 * shared, for as long as the page is open. The sheets see-through, both their faces, casting nothing and nothing the pointer meets (what's under them is) */
const MATS = new Map<string, THREE.MeshToonMaterial>()
const SHAPES = new Map<string, THREE.BufferGeometry>()
const SHEET_CLEAR = 0.34
function matOf(name: string, m: THREE.MeshStandardMaterial) {
  let t = MATS.get(m.name)
  if (!t) {
    t = name === 'RoofSheet' ? new THREE.MeshToonMaterial({ color: '#e4f1f3', vertexColors: true, transparent: true, opacity: SHEET_CLEAR, depthWrite: false, side: THREE.DoubleSide })
      : name === 'RoofSignWords' ? new THREE.MeshToonMaterial({ map: m.map, transparent: true, depthWrite: false })
        : new THREE.MeshToonMaterial({ map: m.map, vertexColors: true })
    t.name = m.name
    if (name === 'RoofSignWords') followLang(t.map)
    MATS.set(m.name, t)
  }
  return t
}
/** (the rain comes down on the sheets all the same, clear as they are: guestbar/doorRain's `rainOn`) */
const SHEET_DATA = { rainOn: true, noWorld: true }
/** one of the model's pieces, its material the room's */
export function paperMesh(scene: THREE.Object3D, name: string): THREE.Mesh | null {
  const src = scene.getObjectByName(name) as THREE.Mesh | undefined
  if (!src?.isMesh) return null
  let g = SHAPES.get(name)
  if (!g) {
    g = src.geometry.clone()
    const c = g.attributes.color
    if (c && c.itemSize === 4) {
      const a = new Float32Array(c.count * 3)
      for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i) }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    }
    SHAPES.set(name, g)
  }
  const solid = name !== 'RoofSheet' && name !== 'RoofSignWords'
  const m = new THREE.Mesh(g, matOf(name, src.material as THREE.MeshStandardMaterial))
  m.name = name
  m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale)
  m.castShadow = m.receiveShadow = solid
  if (!solid) m.raycast = NO_RAY
  if (name === 'RoofSheet') m.userData = SHEET_DATA
  return m
}
/** a piece with the ink round it (its line let go with it) */
export function PaperPart({ name, width = 0.0016 }: { name: string; width?: number }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const o = useMemo(() => {
    const m = paperMesh(gltf.scene, name)
    if (!m || !m.castShadow) return m
    const g = new THREE.Group()
    g.add(m)
    inkModel(g, () => false, { width, weld: true })
    return g
  }, [gltf, name, width])
  useEffect(() => () => o?.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.userData.inked && m.geometry !== SHAPES.get(name)) m.geometry.dispose() }), [o, name])
  return o ? <primitive object={o} /> : null
}

export const PaperArea = memo(function PaperArea({ plan }: { plan: YardPlan }) {
  const at: [number, number, number] = [plan.paper.x[0], SLAB_Y, plan.paper.back]
  return (
    <>
      <Movable id="yardpaper" label="紙箱回收區" ground={SLAB_Y}>
        <StaticBatch plain><group position={at} {...PAPER_SAY}><PaperPart name="PaperPile" /><PaperPart name="PaperDen" /></group></StaticBatch>
        <group position={at} {...PAPER_SAY}><PaperPart name="PaperDenFlap" /></group>
      </Movable>
      <Movable id="yardroof" label="回收區遮雨棚" ground={SLAB_Y}>
        <StaticBatch plain><group position={at} {...ROOF_SAY}><PaperPart name="RoofFrame" /></group></StaticBatch>
        <group position={at}><PaperPart name="RoofSheet" /><PaperPart name="RoofSignWords" /></group>
      </Movable>
    </>
  )
})
