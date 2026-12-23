import { memo, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { BASKET_SHOWN, basketAdd } from '@/game/service/closeUp'
import { BASKETS } from '@/shops/grill/bar'
import { useCarriedFrame } from '@/shops/grill/guestbar/carried'
import { brushText, signTexture } from '@/scene/props/signFont'
import { forPhone } from '@/shops/grill/kitchen/ware'
import { LAY_DIR, TRASH_R, TRASH_H } from './tuning'

/** split bamboo in a 2-over-2 twill (網代編み), honey-coloured and a little smoked, wrapped round the basket */
const TRASH_WEAVE = (() => {
  if (typeof document === 'undefined') return null
  const W = 512
  const H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  let seed = 8
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  g.fillStyle = '#4a3420'
  g.fillRect(0, 0, W, H)
  const cell = 16
  for (let i = 0; i < W / cell; i++) {
    for (let j = 0; j < H / cell; j++) {
      const over = (i + j) % 4 < 2
      const tone = 0.85 + rnd() * 0.2
      const r = Math.round((over ? 214 : 186) * tone)
      const gg = Math.round((over ? 172 : 140) * tone)
      const b = Math.round((over ? 104 : 80) * tone)
      g.fillStyle = `rgb(${r}, ${gg}, ${b})`
      if (over) g.fillRect(i * cell, j * cell + 1.5, cell, cell - 3)
      else g.fillRect(i * cell + 1.5, j * cell, cell - 3, cell)
      // the bamboo's sheen and its fibres
      g.fillStyle = 'rgba(255, 240, 200, 0.25)'
      if (over) g.fillRect(i * cell, j * cell + 4, cell, 1.5)
      else g.fillRect(i * cell + 4, j * cell, 1.5, cell)
      g.fillStyle = 'rgba(80, 50, 20, 0.3)'
      if (over) g.fillRect(i * cell, j * cell + 10, cell, 1)
      else g.fillRect(i * cell + 10, j * cell, 1, cell)
    }
  }
  // smoked darker toward the foot
  const grad = g.createLinearGradient(0, H, 0, 0)
  grad.addColorStop(0, 'rgba(60, 35, 15, 0.35)')
  grad.addColorStop(1, 'rgba(60, 35, 15, 0)')
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)
  const t = new THREE.CanvasTexture(forPhone(c))
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(2, 1.4)
  return t
})()
/** rattan wound round and round: diagonal dark-and-light bands */
const RATTAN = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 16
  const g = c.getContext('2d')!
  for (let x = -16; x < 128; x += 6) {
    g.fillStyle = (x / 6) % 2 ? '#7a4e2a' : '#3e2412'
    g.beginPath()
    g.moveTo(x, 16)
    g.lineTo(x + 6, 16)
    g.lineTo(x + 12, 0)
    g.lineTo(x + 6, 0)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.repeat.set(8, 1)
  return t
})()
const TRASH_LABEL = signTexture(96, 180, (g) => {
  // washi: off-white with fibres
  g.fillStyle = '#f3ecd9'
  g.fillRect(0, 0, 96, 180)
  g.strokeStyle = 'rgba(150, 130, 100, 0.25)'
  for (let i = 0; i < 40; i++) {
    g.beginPath()
    g.moveTo(Math.random() * 96, Math.random() * 180)
    g.lineTo(Math.random() * 96, Math.random() * 180)
    g.stroke()
  }
  brushText(g, 'ご', 48, 52, 52, { fill: '#1e1a16', shadow: 'rgba(120,90,50,0.25)' })
  brushText(g, 'み', 48, 112, 52, { fill: '#1e1a16', shadow: 'rgba(120,90,50,0.25)' })
  g.fillStyle = '#b4302a'
  g.fillRect(34, 148, 28, 22)
  brushText(g, '屑', 48, 160, 18, { fill: '#f3ecd9' })
})

/**
 * The little waste basket on the bar (the owner's, 2026-11-10: the woven basket that stood on the floor by the cook, put out for the customers,
 * one between each two places, in front of their soy and wasabi): the same twill-woven bamboo and rattan rims and its strip of washi with
 * ごみ, a third the size; its shapes and looks shared by them all (the bar's batch draws them all at once). (Item 1349: the crumpled tissue
 * that was part of it, there day and night, is gone: what's in each is BasketBalls', as the customers drop them in and the floor's staff
 * empty them as the shop shuts)
 */
const BASKET_K = 0.34
/** how much of its height it keeps (item 283, the owner's, 2026-11-17: 「稍微短一節」): a band of its weave lower, its weave cut short with it
 * (the same cells, not squashed) */
const BASKET_SHORT = 0.78
const BASKET_GEO = (() => {
  const R = TRASH_R * BASKET_K, H = TRASH_H * BASKET_K * BASKET_SHORT
  const cut = (g: THREE.BufferGeometry) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * BASKET_SHORT); return g }
  const body = cut(new THREE.CylinderGeometry(R * 1.04, R * 0.86, H, 16, 1, true).translate(0, H / 2, 0))
  const inner = cut(new THREE.CylinderGeometry(R * 0.99, R * 0.82, H - 0.006, 16, 1, true).translate(0, H / 2 + 0.003, 0))
  const floor = new THREE.CircleGeometry(R * 0.84, 16).rotateX(-Math.PI / 2).translate(0, 0.006, 0)
  const rim = new THREE.TorusGeometry(R * 1.04, 0.006, 5, 16).rotateX(Math.PI / 2).translate(0, H, 0)
  const foot = new THREE.TorusGeometry(R * 0.87, 0.005, 5, 16).rotateX(Math.PI / 2).translate(0, 0.005, 0)
  // (its strip of washi on the front, toward the customers (-z))
  const label = new THREE.PlaneGeometry(0.03 * BASKET_SHORT, 0.057 * BASKET_SHORT).rotateY(Math.PI).translate(0, H * 0.48, -(R * 1.04 * 0.95 + 0.002))
  return { body, inner, floor, rim, foot, label, ink: body }
})()
/** (item 1349) how high a basket's rim stands over the bar (its own frame): a hand comes to its mouth there */
export const BASKET_TOP = TRASH_H * BASKET_K * BASKET_SHORT
const BASKET_MAT = {
  body: new THREE.MeshToonMaterial({ color: '#ffffff', map: TRASH_WEAVE }),
  inner: new THREE.MeshToonMaterial({ color: '#9a8058', map: TRASH_WEAVE, side: THREE.BackSide }),
  floor: new THREE.MeshToonMaterial({ color: '#6e5634' }),
  rim: new THREE.MeshToonMaterial({ color: '#4a2e18', map: RATTAN }),
  label: new THREE.MeshToonMaterial({ map: TRASH_LABEL }),
  paper: new THREE.MeshToonMaterial({ color: '#f1ece0' }),
  ink: new THREE.MeshBasicMaterial({ color: '#3b2a20', side: THREE.BackSide }),
}
export function TableBasket() {
  const G = BASKET_GEO, M = BASKET_MAT
  return (
    <group>
      <mesh geometry={G.body} material={M.body} />
      <mesh geometry={G.inner} material={M.inner} />
      <mesh geometry={G.ink} material={M.ink} scale={[1.04, 1.01, 1.04]} />
      <mesh geometry={G.floor} material={M.floor} />
      <mesh geometry={G.rim} material={M.rim} />
      <mesh geometry={G.foot} material={M.rim} />
      <mesh geometry={G.label} material={M.label} />
    </group>
  )
}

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
const TISSUE_IN: readonly [number, number, number][] = [[0.009, 0.021, 0.006], [-0.012, 0.022, -0.008], [0, 0.044, 0]]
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
    <instancedMesh args={[TISSUE_GEO, BASKET_MAT.paper, max]} frustumCulled={false} raycast={() => {}} name="basket-tissues"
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
