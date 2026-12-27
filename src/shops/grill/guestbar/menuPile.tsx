import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MENUS, onPile } from '@/game/service/menus'
import { shopPicture } from '@/scene/render/flatGate'
import { setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { CHOP_INK } from '@/shops/grill/roasting/barTableware'
import { BAR_MENUS, MENU, pileSlot } from './barMenus'
import { useCarriedFrame } from './carried'

/**
 * (item 1964, the owner's 「元寶往左移，然後增加一疊menu，總共12份」) The shop's twelve menus as they're drawn (blender/barmenu.py; where each is: guestbar/barMenus): `MenuPile`, those in the
 * pile on the till, one draw and one for their ink however many there are, one fewer as each is taken off it; `MenusOut`, those in hands, before customers and in the drawers that are out,
 * a shut one the pile's own shape, an open one its back and its cover, each turned on its hinge.
 */
const URL = import.meta.env.BASE_URL + 'models/barMenu.glb'
useGLTF.preload(URL)
const PICTURE = shopPicture('barmenu.webp')
PICTURE.flipY = false
PICTURE.colorSpace = THREE.SRGBColorSpace
PICTURE.anisotropy = 8
/** cloth boards, printed pages: neither shines */
const PAINT = new THREE.MeshToonMaterial({ color: '#ffffff', map: PICTURE })
/** the cover's hinge, half way up the spine */
const HINGE = new THREE.Vector3(MENU.W / 2, MENU.T / 2, 0)
type Shapes = Record<'shut' | 'back' | 'front' | 'shutInk' | 'backInk' | 'frontInk', THREE.BufferGeometry>
let shapes: Shapes | null = null
/** a hull's shape: one corner where its faces meet, pushed out along all of them (CHOP_INK) */
function hullOf(g: THREE.BufferGeometry) {
  const s = new THREE.BufferGeometry()
  s.setAttribute('position', g.attributes.position.clone())
  if (g.index) s.setIndex(g.index.clone())
  const w = mergeVertices(s, 1e-5)
  w.computeVertexNormals()
  return w
}
function shapesOf(scene: THREE.Object3D): Shapes {
  if (shapes) return shapes
  const part = (name: string) => {
    const o = scene.getObjectByName(name)!
    let g: THREE.BufferGeometry | null = null
    o.traverse((x) => { if (!g && (x as THREE.Mesh).isMesh) g = (x as THREE.Mesh).geometry.clone() })
    return g! as THREE.BufferGeometry
  }
  const back = part('BarMenuBack'), front = part('BarMenuFront'), shut = mergeGeometries([back, front.clone().translate(HINGE.x, HINGE.y, HINGE.z)])
  return (shapes = { shut, back, front, shutInk: hullOf(shut), backInk: hullOf(back), frontInk: hullOf(front) })
}
/** `n` of one shape at once, and their ink */
function manyOf(shape: THREE.BufferGeometry, ink: THREE.BufferGeometry, n: number, name: string) {
  const m = new THREE.InstancedMesh(shape, PAINT, n), i = new THREE.InstancedMesh(ink, CHOP_INK, n)
  i.instanceMatrix = m.instanceMatrix
  m.count = i.count = 0
  m.name = name; i.name = `${name}-ink`
  m.castShadow = m.receiveShadow = true
  m.frustumCulled = i.frustumCulled = false
  m.raycast = i.raycast = NO_RAY
  return { m, i }
}
type Many = ReturnType<typeof manyOf>
const lay = (x: Many, n: number) => { x.m.count = x.i.count = n; x.m.visible = x.i.visible = n > 0; x.m.instanceMatrix.needsUpdate = true; if (n) { x.m.computeBoundingSphere(); x.i.boundingSphere = x.m.boundingSphere } }

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)
/** as high as the pile is with all of them on it: what it's pointed at by */
const BLOCK = new THREE.BoxGeometry(MENU.W + 0.012, MENU.T * 12.8, MENU.D + 0.012).translate(0, MENU.T * 6.4, 0)

export const MenuPile = memo(function MenuPile() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const root = useRef<THREE.Group>(null), ver = useRef(-1), hov = useRef(false)
  const pile = useMemo(() => { const s = shapesOf(gltf.scene); return manyOf(s.shut, s.shutInk, MENUS, 'menu-pile') }, [gltf])
  useEffect(() => {
    const g = root.current
    BAR_MENUS.pile = g
    return () => { if (BAR_MENUS.pile === g) BAR_MENUS.pile = null; pile.m.dispose(); pile.i.dispose() }
  }, [pile])
  useFrame(() => {
    if (ver.current === BAR_MENUS.ver) return
    ver.current = BAR_MENUS.ver
    const on = onPile(BAR_MENUS.list)
    on.forEach((m, k) => { const turn = pileSlot(k, m.n, P); pile.m.setMatrixAt(k, M.compose(P, Q.setFromAxisAngle(Y, turn), S)) })
    lay(pile, on.length)
    if (hov.current) setTip({ title: '菜單', hint: says() })
  })
  const says = () => `疊著 ${onPile(BAR_MENUS.list).length} 份，共 ${MENUS} 份｜點一下打開菜單`
  const over = tipOver('菜單', says())
  return (
    <group ref={root} name="menu-pile-foot">
      <primitive object={pile.m} /><primitive object={pile.i} />
      <mesh geometry={BLOCK} visible={false}
        onPointerOver={(e) => { hov.current = true; over.onPointerOver(e); if (!getEdit().on) setTip({ title: '菜單', hint: says() }) }}
        onPointerOut={(e) => { hov.current = false; over.onPointerOut(e) }}
        onClick={(e) => { if (getEdit().on) return; e.stopPropagation(); window.dispatchEvent(new CustomEvent('jgs-menu')) }} />
    </group>
  )
})

const INV = new THREE.Matrix4(), T = new THREE.Matrix4(), W = new THREE.Matrix4()
/** those out of the pile: drawn after the figures that have them in hand (useCarriedFrame), in the bar's frame */
export const MenusOut = memo(function MenusOut() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const root = useRef<THREE.Group>(null), was = useRef(false)
  const all = useMemo(() => {
    const s = shapesOf(gltf.scene)
    return { shut: manyOf(s.shut, s.shutInk, MENUS, 'menus-out'), back: manyOf(s.back, s.backInk, MENUS, 'menus-open'), front: manyOf(s.front, s.frontInk, MENUS, 'menus-covers') }
  }, [gltf])
  useEffect(() => () => { for (const x of [all.shut, all.back, all.front]) { x.m.dispose(); x.i.dispose() } }, [all])
  useCarriedFrame(() => {
    const r = root.current
    if (!r) return
    let shut = 0, open = 0
    for (const m of BAR_MENUS.list) {
      const a = BAR_MENUS.at[m.n]
      if (m.at === 'pile' || !a.seen) continue
      if (!shut && !open) { r.updateWorldMatrix(true, false); INV.copy(r.matrixWorld).invert() }
      W.compose(a.p, a.q, P.setScalar(BAR_MENUS.size)).premultiply(INV)
      if (a.cover < 0.002) { all.shut.m.setMatrixAt(shut++, W); continue }
      all.back.m.setMatrixAt(open, W)
      // (its cover up over its spine and down on the other side)
      all.front.m.setMatrixAt(open++, W.multiply(T.compose(HINGE, Q.setFromAxisAngle(Z, -Math.PI * a.cover), S)))
    }
    if (!shut && !open && !was.current) return
    was.current = shut + open > 0
    lay(all.shut, shut); lay(all.back, open); lay(all.front, open)
  })
  return <group ref={root} name="menus-out">{[all.shut, all.back, all.front].flatMap((x) => [x.m, x.i]).map((o) => <primitive key={o.name} object={o} />)}</group>
})
