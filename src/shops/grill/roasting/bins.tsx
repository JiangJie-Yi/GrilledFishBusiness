import { memo, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { BASKET_SHOWN, basketAdd } from '@/game/service/closeUp'
import { BASKETS } from '@/shops/grill/bar'
import { useCarriedFrame } from '@/shops/grill/guestbar/carried'
import { brushText, signTexture } from '@/scene/props/signFont'
import { LAY_DIR } from './tuning'

/**
 * The little waste basket on the bar (the owner's, 2026-11-10: the woven basket that stood on the floor by the cook, put out for the customers,
 * one between each two places, in front of their soy and wasabi): twill-woven bamboo, its mouth and foot bound in rattan, a strip of washi with
 * ごみ on it. (Item 1869, the owner's 「垃圾桶可以在大一些且應符合比例，材質感更美化些。」: a model of its own now, blender/tablebasket.py, 1.3 times the
 * size it was, made at the size it's drawn; its shape and pictures shared by them all.) (Item 1349: what's in each is BasketBalls', as the
 * customers drop them in and the floor's staff empty them as the shop shuts)
 */
const BASKET_URL = import.meta.env.BASE_URL + 'models/tableBasket.glb'
/** (item 1349) how high a basket's rim stands over the bar (its own frame; tablebasket.py's TOP): a hand comes to its mouth there */
export const BASKET_TOP = 0.1045
const TISSUE_MAT = new THREE.MeshToonMaterial({ color: '#f1ece0' })
const BASKET_INK = new THREE.MeshBasicMaterial({ color: '#3b2a20' })
/** the basket's material in the room's light, made once for its picture */
const basketMats = new WeakMap<THREE.Material, THREE.Material>()
function basketMat(src: THREE.MeshStandardMaterial) {
  let t = basketMats.get(src)
  if (!t) basketMats.set(src, t = new THREE.MeshToonMaterial({ name: src.name, map: src.map, normalMap: src.normalMap }))
  return t
}
export function TableBasket() {
  const { nodes } = useGLTF(BASKET_URL) as unknown as { nodes: Record<string, THREE.Mesh> }
  return (
    <group>
      <mesh geometry={nodes.TableBasket.geometry} material={basketMat(nodes.TableBasket.material as THREE.MeshStandardMaterial)} />
      <mesh geometry={nodes.TableBasketInk.geometry} material={BASKET_INK} />
    </group>
  )
}
useGLTF.preload(BASKET_URL)

/** (item 1349) a crumpled tissue's size (the bar's frame) */
export const TISSUE_R = 0.016
/** a crumpled tissue: an icosphere of 80 faces, each corner pushed in or out a little by where it is (the same for a corner the faces share,
 * so it holds together), a touch flattened; lit face by face (its creases). No pole for its faces to crowd to */
export const TISSUE_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1)
  const p = g.attributes.position as THREE.BufferAttribute
  const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + 4.1) * 43758.5453; return s - Math.floor(s) }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 0.76 + 0.38 * hash(Math.round(x * 1000), Math.round(y * 1000), Math.round(z * 1000))
    p.setXYZ(i, x * k * TISSUE_R, y * k * 0.88 * TISSUE_R, z * k * TISSUE_R)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
})()
/** where the tissues lie in a basket (its own frame), the first two side by side on its floor, the third on them; all raised a little as it
 * holds more than are drawn (BASKET_SHOWN of BASKET_HOLD) */
const TISSUE_IN: readonly [number, number, number][] = [[0.013, 0.019, 0.008], [-0.015, 0.02, -0.010], [0, 0.043, 0]]
const TISSUE_LIFT = 0.007
/** one dropped in from a customer's hand: how long its arc takes (ms), and how high it goes over the straight line (the bar's frame) */
const TISSUE_TOSS_MS = 450
const TISSUE_ARC = 0.12
const TISSUE_GONE = new THREE.Matrix4().makeScale(0, 0, 0)
/**
 * (item 1349, the owner's 「下班時，筷子得洗、得收，垃圾桶也得清」, circled over the crumpled tissue in a basket on the bar) The crumpled tissues
 * in the bar's baskets, one instanced draw for them all, in the bar's batch's frame (BarTableware's): in each basket as many as are in it
 * (the bar's BASKETS, up to BASKET_SHOWN); one a customer drops in as they get up, from their hand over the bar's edge in an arc into it,
 * turning over (BASKETS.toss: in its basket once it's landed); and those out of them (BASKETS.out: on a floor server's hand as the shop
 * shuts, tossed into the rubbish bin by the sink), where GuestBar3D puts them. In the scene from the page's start with none shown (its
 * shader made then, not as the first's dropped in); drawn again only as something's moving or a basket's changed
 */
export const BasketBalls = memo(function BasketBalls({ baskets }: { baskets: number }) {
  const ref = useRef<THREE.InstancedMesh | null>(null)
  const max = baskets * BASKET_SHOWN + BASKETS.out.length + 8
  const v = useMemo(() => ({ inv: new THREE.Matrix4(), w: new THREE.Matrix4(), l: new THREE.Matrix4(), m: new THREE.Matrix4(), e: new THREE.Euler(),
    p: new THREE.Vector3(), to: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), s: new THREE.Vector3(),
    ax: new THREE.Vector3(1, 0, 0.4).normalize(), ver: -1, shown: 0, live: false }), [])
  // (item 1392: the same frame as the tray they're on)
  useCarriedFrame(() => {
    const I = ref.current
    if (!I?.parent) return
    const now = performance.now()
    // (dropped in: one more in its basket once it's landed)
    for (let i = BASKETS.toss.length - 1; i >= 0; i--) {
      const t = BASKETS.toss[i]
      if (now < t.t0 + TISSUE_TOSS_MS) continue
      BASKETS.n.set(t.basket, basketAdd(BASKETS.n.get(t.basket) ?? 0))
      BASKETS.toss.splice(i, 1)
      BASKETS.ver++
    }
    let flying = false
    for (const t of BASKETS.toss) if (now >= t.t0) flying = true
    if (!flying && BASKETS.outN === 0 && !v.live && v.ver === BASKETS.ver) return
    v.ver = BASKETS.ver
    v.live = flying || BASKETS.outN > 0
    I.parent.updateWorldMatrix(true, false)
    v.inv.copy(I.parent.matrixWorld).invert()
    let k = 0
    const put = (world: THREE.Matrix4) => { if (k < max) I.setMatrixAt(k++, v.w.multiplyMatrices(v.inv, world)) }
    /** the world's place of a basket's `j`th tissue (each its own turn, by its basket and its place in it) */
    const slot = (b: number, j: number, at: THREE.Matrix4, lift: number) => {
      const [x, y, z] = TISSUE_IN[j]
      v.e.set(0.9 * j + 0.37 * b, 1.7 * j + 0.61 * b, 0.5 * j)
      return v.m.multiplyMatrices(at, v.l.makeRotationFromEuler(v.e).setPosition(x, y + lift, z))
    }
    for (const [b, at] of BASKETS.at) {
      const all = BASKETS.n.get(b) ?? 0, lift = Math.max(0, all - BASKET_SHOWN) * TISSUE_LIFT
      for (let j = 0; j < Math.min(BASKET_SHOWN, all); j++) put(slot(b, j, at, lift))
    }
    for (const t of BASKETS.toss) {
      const at = BASKETS.at.get(t.basket)
      if (now < t.t0 || !at) continue
      const c = Math.min(1, (now - t.t0) / TISSUE_TOSS_MS), all = BASKETS.n.get(t.basket) ?? 0
      slot(t.basket, Math.min(BASKET_SHOWN - 1, all), at, Math.max(0, all + 1 - BASKET_SHOWN) * TISSUE_LIFT).decompose(v.to, v.q, v.s)
      v.p.lerpVectors(t.from, v.to, c * (2 - c))
      v.p.y += Math.sin(Math.PI * c) * TISSUE_ARC * v.s.y
      v.q.multiply(v.q2.setFromAxisAngle(v.ax, 7 * (1 - c)))
      put(v.m.compose(v.p, v.q, v.s))
    }
    for (let i = 0; i < Math.min(BASKETS.outN, BASKETS.out.length); i++) put(BASKETS.out[i])
    const n = k
    for (; k < v.shown; k++) I.setMatrixAt(k, TISSUE_GONE)
    v.shown = n
    I.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh args={[TISSUE_GEO, TISSUE_MAT, max]} frustumCulled={false} raycast={() => {}} name="basket-tissues"
      ref={(o) => {
        ref.current = o
        if (o && !o.userData.cleared) { for (let i = 0; i < max; i++) o.setMatrixAt(i, TISSUE_GONE); o.instanceMatrix.needsUpdate = true; o.userData.cleared = true }
      }} />
  )
})

/**
 * The food-waste bin on the floor by the cook (blender/foodwaste.py; the owner's, 2026-11-10: it was the woven waste basket, which went out on the
 * bar for the customers): olive-green plastic, its lid sat on a little askew; its label written here (生ごみ, and 廚餘 under it). Burnt scraps
 * and the like go in it as they did the basket (its `container`, 'trash')
 */
const FOOD_WASTE_URL = import.meta.env.BASE_URL + 'models/foodWaste.glb'
const FOOD_WASTE_LABEL = signTexture(256, 160, (g) => {
  g.fillStyle = '#f7f6f0'; g.fillRect(0, 0, 256, 160)
  g.strokeStyle = '#3f6a2a'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 144)
  brushText(g, '生ごみ', 128, 66, 58, { fill: '#2f4a1f', shadow: 'rgba(60,80,40,0.25)' })
  g.fillStyle = '#3f6a2a'; g.font = '700 30px "Noto Sans TC", "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText('廚餘', 128, 122)
})
export const FoodWasteBin = memo(function FoodWasteBin({ position, container }: { position: [number, number, number]; container: string }) {
  const gltf = useGLTF(FOOD_WASTE_URL) as unknown as { scene: THREE.Group }
  const root = useMemo(() => {
    const r = (gltf.scene.getObjectByName('FoodWaste') ?? gltf.scene).clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      m.material = new THREE.MeshToonMaterial({ color: src.color, map: src.name === 'WasteLabel' ? FOOD_WASTE_LABEL : src.map })
      if (src.name === 'WasteLabel' && FOOD_WASTE_LABEL) { FOOD_WASTE_LABEL.flipY = false; (m.material as THREE.MeshToonMaterial).color.set('#ffffff') }
      m.castShadow = src.name !== 'WasteLabel'
      m.receiveShadow = true
    })
    // (item 1867's look over what answers the pointer: named and lit under it, it had no ink line)
    inkModel(r, (m) => (m.material as THREE.MeshToonMaterial).map === FOOD_WASTE_LABEL, { width: 0.006, weld: true })
    return r
  }, [gltf])
  // (it stands with its label to the cook's way out, as the basket's strip faced)
  return <group position={position} rotation-y={Math.atan2(LAY_DIR.x, LAY_DIR.z)} userData={{ container }}><primitive object={root} /></group>
})
useGLTF.preload(FOOD_WASTE_URL)
