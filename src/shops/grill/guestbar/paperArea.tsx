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
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SLAB_Y, type PaperMove, type YardPlan } from '@/game/world/yard'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { nameOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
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

/** (item 2010) the big carton's hung lid for the cats (guestbar/strayCat, the two of guestbar/catFight): how far each of them has it pushed now (radians: + in, - out: game/world/catHome's
 * denFlap); the group the cardboard's laid out in, wherever it stands now (none: it isn't there) */
export const CAT_DEN: { push: [number, number, number]; at: THREE.Object3D | null } = { push: [0, 0, 0], at: null }
const INV = new THREE.Matrix4(), REL = new THREE.Matrix4(), E = REL.elements
/** (item 2010, the owner dragging the cardboard about in the shop's editor: the cats' home stayed where the plan had it, never got to any more, every night after) how it stands now from
 * where the plan has it, in the floor's frame (`floor`); undefined, not known yet (the model not in); null, there's none. Looked at again a few times a second, each frame in the editor */
export function usePaperMove(plan: YardPlan | null, floor: { current: THREE.Object3D | null }): PaperMove | null | undefined {
  const [by, setBy] = useState<PaperMove | null | undefined>(undefined)
  const next = useRef(0), waited = useRef(0)
  useFrame((_, dt) => {
    next.current -= dt
    if (by === undefined) waited.current += dt
    const g = CAT_DEN.at, f = floor.current
    if (!plan || (next.current > 0 && !getEdit().on)) return
    next.current = 0.25
    if (!g || !f) { if (by === undefined && waited.current >= 6) setBy(null); return }
    f.updateWorldMatrix(true, false)
    g.updateWorldMatrix(true, false)
    REL.multiplyMatrices(INV.copy(f.matrixWorld).invert(), g.matrixWorld)
    const x = E[12] - plan.paper.x[0], z = E[14] - plan.paper.back, up = E[13] - SLAB_Y, size = Math.hypot(E[8], E[9], E[10])
    // (tipped over: as good as turned round)
    const turn = E[5] < 0.99 * Math.hypot(E[4], E[5], E[6]) ? Math.PI : Math.atan2(E[8], E[10])
    if (!by || Math.abs(x - by.x) + Math.abs(z - by.z) + Math.abs(up - by.up) > 0.004 || Math.abs(size - by.size) + Math.abs(turn - by.turn) > 0.004) setBy({ x, z, turn, size, up })
  })
  return by
}
/** how quickly it's pushed along (/s); let go of, a light thing hung by its fold: how fast it swings to and fro (rad/s) and how soon it's still (its damping) */
const SWING = { push: 26, w: 8.5, z: 0.16 }
/** the lid itself, turned about its fold: up on the back of whoever's going under it, swung to behind it */
function DenFlap() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const flap = useMemo(() => {
    const m = paperMesh(gltf.scene, 'PaperDenFlap')
    if (!m) return null
    const g = new THREE.Group()
    g.position.copy(m.position)
    m.position.set(0, 0, 0)
    m.userData = { ...m.userData, noWorld: true }
    g.add(m)
    inkModel(g, () => false, { width: 0.0016, weld: true })
    return g
  }, [gltf])
  useEffect(() => {
    if (!flap) return
    CAT_DEN.at = flap.parent
    return () => { CAT_DEN.at = null; flap.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.userData.inked && m.geometry !== SHAPES.get('PaperDenFlap')) m.geometry.dispose() }) }
  }, [flap])
  const st = useRef({ a: 0, v: 0, on: false })
  useFrame((_, dt0) => {
    const s = st.current, P = CAT_DEN.push
    const to = Math.abs(P[0]) >= Math.abs(P[1]) && Math.abs(P[0]) >= Math.abs(P[2]) ? P[0] : Math.abs(P[1]) >= Math.abs(P[2]) ? P[1] : P[2]
    if (!flap || (to === 0 && !s.on)) return
    const dt = Math.min(dt0, 0.05)
    s.on = true
    if (to !== 0) {
      const was = s.a
      s.a += (to - s.a) * (1 - Math.exp(-dt * SWING.push))
      s.v = dt > 1e-4 ? (s.a - was) / dt : 0
    } else {
      s.v += (-SWING.w * SWING.w * s.a - 2 * SWING.z * SWING.w * s.v) * dt
      s.a += s.v * dt
      if (Math.abs(s.a) < 0.004 && Math.abs(s.v) < 0.03) { s.a = s.v = 0; s.on = false }
    }
    flap.rotation.x = -s.a
  })
  return flap ? <primitive object={flap} /> : null
}

export const PaperArea = memo(function PaperArea({ plan }: { plan: YardPlan }) {
  const at: [number, number, number] = [plan.paper.x[0], SLAB_Y, plan.paper.back]
  return (
    <>
      <Movable id="yardpaper" label="紙箱回收區" ground={SLAB_Y}>
        <StaticBatch plain><group position={at} {...PAPER_SAY}><PaperPart name="PaperPile" /><PaperPart name="PaperDen" /></group></StaticBatch>
        <group position={at} {...PAPER_SAY}><DenFlap /></group>
      </Movable>
      <Movable id="yardroof" label="回收區遮雨棚" ground={SLAB_Y}>
        <StaticBatch plain><group position={at} {...ROOF_SAY}><PaperPart name="RoofFrame" /></group></StaticBatch>
        <group position={at}><PaperPart name="RoofSheet" /><PaperPart name="RoofSignWords" /></group>
      </Movable>
    </>
  )
})
