// The recycling bins before the shop, on the front gravel's end at the building's corner under the sake (item 853's cart, 「這邊增加子母回收
// 車」; the owner's own wheelie bins in item 1114). Items 1123 to 1125, the owner's 「這三張紙拿掉，然後我需要複刻一份 就是3個垃圾桶 用 hover 也
// 能辨別的出差異。」「也能互動打開」「複刻候取代掉它」: his trash_can.glb (Sketchfab's, each bin one mesh with its lid) made again our own way
// (blender/wheeliebin.py: a lid of its own on a hinge along its back, what's in it under the rim, no paper on its front), and three of it here,
// each its own: tinted by what goes in (PET bottles blue, cans yellow, glass grey (item 1169)), named as the pointer's over it (it lights up, its tag
// says what goes in and what a click does), its lid lifted with a click and let down with another. Item 1191, the owner's 「這邊也得有圖示，畢竟
// 環境是在日本」: on each front a sticker saying in Japanese what goes in (ペットボトル, かん, びん), the thing's picture and the marks Japan
// prints on it (the model's WheelieLabel0 to 2, each bin its own), where the chasing arrows and RECYCLE were moulded. Item 1863, the owner's
// 「垃圾桶的材質感、舊化感得出來，輪子得黑色」: each worn its own way, its colour and its wear painted in its own cell of the bins' one picture
// (ATLAS_CELL), all of a bin but its sticker and what's in it that one material; black tyres on pressed rims; a foot pedal under its front.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CART_LID, CART_LIFT, CART_PUSH, lidLetGo } from '@/game/service/lidSwing'
import { inkModel } from '@/scene/render/inkHull'
import { lipOf, shutMid } from '@/scene/kit/lidLip'
import { setTip } from '@/scene/interact/hoverTip'
import { handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { binLidSound } from '@/shops/grill/sounds/restroomSound'
import { followLang } from './langPrint'

const URL = import.meta.env.BASE_URL + 'models/wheeledRecyclingBins.glb'
useGLTF.preload(URL)

/** the bins left to right as one faces them: the bin's name and what its tag says goes in, which of the model's insides is its (what's in it:
 * PET bottles, cans, glass bottles; its sticker the same). Their colours (navy, mustard, a cool mid grey) are painted in the model's picture
 * (blender/wheeliebin.py's TINTS: item 1863; the body was a grey tinted here) */
const KINDS = [
  { name: '寶特瓶回收桶', what: '空的寶特瓶丟這裡', inside: 0 },
  { name: '鐵鋁罐回收桶', what: '空的鐵罐、鋁罐丟這裡', inside: 1 },
  // (item 1169, the owner's 「玻璃回收桶改成灰色」: a mid grey, a little cool, clear of the lids' black; its moulded word a lighter grey)
  { name: '玻璃瓶回收桶', what: '空的玻璃瓶丟這裡', inside: 2 },
] as const
/** a bin (the model's, made in metres): across at its lid, how far it reaches back (its wheels) and forward (its lid's lip), and between two
 * of them */
const BIN_W = 0.604, BIN_BACK = -0.37, BIN_FRONT = 0.345, BIN_GAP = 0.05
/** its lid's swing, in radians up from shut (turned the other way about x as it's drawn): where it rests open (on its stop, a little past
 * upright, leaning back toward the handle), where the hand lets it go as it lifts it (it swings on over upright by itself) and where it lets
 * it go as it pushes it shut (back over upright: it falls), and the pull of its weight (its turn's quickening, lying level); the hand's moves
 * (game/service/lidSwing, item 1631) */
const LID = CART_LID, LIFT = CART_LIFT, PUSH = CART_PUSH

/** the row's size (made in metres, its foot's middle at its origin, its fronts toward +z): how far it reaches each way along x and z, and
 * the metre's length in the floor's frame it stands in (as tall as item 1114's bins stood, 1.13 at 0.52: two thirds of a person, by the
 * sake's barrels; these 1.054 tall) */
export const RECYCLE_CART = { x: [-(1.5 * BIN_W + BIN_GAP), 1.5 * BIN_W + BIN_GAP] as const, z: [BIN_BACK, BIN_FRONT] as const, scale: 0.52 * 1.131 / 1.054 }

/** a lid's state: open or shut as last asked, its angle (up from shut, negative) and turn; the hand's move under way (from, to, the turn it
 * starts and ends with, how far through and how long), and whether it's hit its rim or stop since it was last clicked */
type LidState = {
  open: boolean; a: number; v: number; moving: boolean; hit: boolean
  hand: { a0: number; a1: number; v0: number; v1: number; t: number; T: number } | null
}
type Bin = { group: THREE.Group; pivot: THREE.Group; pedal: THREE.Mesh | null }

/** the model's materials as the room's toon ones, their pictures kept, one for each for as long as the page is open (the
 * model's cached as long). (Item 1279, the owner's 「注意一下，這邊也得是卡通材質」: no normal maps: the body's moulded word was raised by one,
 * shaded soft across the plastic's grain; it's painted now, its edge's shade drawn in) */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
function toon(made: THREE.Material | THREE.Material[]) {
  const m = (Array.isArray(made) ? made[0] : made) as THREE.MeshStandardMaterial
  let t = TOONS.get(m.uuid)
  if (!t) {
    // (item 1703: the stickers' picture see-through where the moulded word's letters aren't)
    t = new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color, transparent: m.transparent, depthWrite: !m.transparent })
    t.name = m.name
    TOONS.set(m.uuid, t)
  }
  return t
}
/** (item 1863) where each bin's tub and its lid are in their one picture, off the first one's (the picture's own share, across and down:
 * blender/wheeliebin.py's BODY_CELL and LID_CELL, up there down here), and each shape with its places moved to its bin's, once for as long as
 * the page is open: the bins one material between them (the room's merge draws them as one), each its own colour and its own wear */
const TUB_AT = [[0, 0], [0.5, 0], [0, -0.5]] as const, LID_AT = [[0, 0], [0.25, 0], [0, -0.25]] as const
const PLACED = new Map<string, THREE.BufferGeometry>()
function placed(geo: THREE.BufferGeometry, [du, dv]: readonly [number, number]) {
  if (!du && !dv) return geo
  const key = `${geo.uuid}|${du}|${dv}`
  let g = PLACED.get(key)
  if (!g) {
    g = geo.clone()
    const uv = g.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) + du, uv.getY(k) + dv)
    PLACED.set(key, g)
  }
  return g
}
/** (item 1863) its foot pedal trodden down as its lid comes up (radians, its front down): right down by the lid's this far up */
const TROD = { down: 0.21, by: 1.2 }

/** (item 1178) the bins' lids for the stock keeper's hands, worked as a click works them: one lifted or let down (its index in KINDS' order:
 * PET bottles, cans, glass), and how far up one is (radians up from shut); nothing while the bins aren't there */
export const RECYCLE_LIDS: { set: ((i: number, open: boolean) => void) | null; up: (i: number) => number
  /** (item 1381) where a lid's lip is in the world now, as it's turned (where the stock keeper's hand takes it); its middle as it lies shut
   * (over the bin's mouth, where what's tipped in goes in) */
  lip: ((i: number, out: THREE.Vector3) => THREE.Vector3 | null) | null; mid: ((i: number, out: THREE.Vector3) => THREE.Vector3 | null) | null } = {
  set: null, up: () => 0, lip: null, mid: null }
/** the bins, standing (the row's foot's middle at the origin, their fronts toward +z): pointed at, each says what it is; clicked, its lid goes
 * up or down */
export function RecycleCart() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const bins = useMemo((): Bin[] => {
    const src = gltf.scene
    src.updateMatrixWorld(true)
    const node = (name: string) => src.getObjectByName(name) as THREE.Mesh | undefined
    const body = node('WheelieBody'), lidNode = node('WheelieLid')
    // (the parts each has the same of: its wheels, the steel of its axle and lift bar, the dark plastic of its handle and feet; its pedal)
    const parts = node('WheelieParts'), pedalNode = node('WheeliePedal')
    return KINDS.map((k, i) => {
      const group = new THREE.Group()
      group.name = `RecycleBin${i}`
      group.position.x = (i - 1) * (BIN_W + BIN_GAP)
      const add = (from: THREE.Mesh, mat: THREE.Material, geo = from.geometry) => {
        const m = new THREE.Mesh(geo, mat)
        from.matrixWorld.decompose(m.position, m.quaternion, m.scale)
        m.castShadow = true
        m.receiveShadow = true
        group.add(m)
        return m
      }
      if (body) add(body, toon(body.material), placed(body.geometry, TUB_AT[i])).name = `RecycleBinBody${i}`
      // (what's in it, under its rim: seen only with its lid up, deep in the tub; casting nothing)
      const inside = node(`WheelieInside${k.inside}`)
      if (inside) { const m = add(inside, toon(inside.material)); m.castShadow = false; m.userData.inside = true }
      // (item 1191: its sticker on its front; casting nothing, no ink round it. Item 1703: its picture its own (it was the insides'), a band
      // for each of the page's languages, shown in the page's; the word moulded into its shoulder in the same mesh)
      const label = node(`WheelieLabel${k.inside}`)
      if (label) { const m = add(label, toon(label.material)); m.castShadow = false; m.userData.label = true; followLang((m.material as THREE.MeshToonMaterial).map) }
      if (parts) add(parts, toon(parts.material))
      const pedal = pedalNode ? add(pedalNode, toon(pedalNode.material)) : null
      // (its lid on a pivot on the hinge's line (the lid's own origin, blender/wheeliebin.py): lifted by turning the pivot about x)
      const pivot = new THREE.Group()
      pivot.name = `RecycleBinLid${i}`
      if (lidNode) {
        lidNode.matrixWorld.decompose(pivot.position, pivot.quaternion, pivot.scale)
        const lid = new THREE.Mesh(placed(lidNode.geometry, LID_AT[i]), toon(lidNode.material))
        lid.castShadow = true
        lid.receiveShadow = true
        pivot.add(lid)
      }
      group.add(pivot)
      // (the ink round each, and round its bags as well (item 1153: what was in it a flat picture, its bags have a shape of their own); not
      // round its sticker, flat on it)
      inkModel(group, (m) => !!m.userData.label, { width: 0.0018, weld: true })
      return { group, pivot, pedal }
    })
  }, [gltf])
  const lids = useRef<LidState[]>(KINDS.map(() => ({ open: false, a: 0, v: 0, moving: false, hit: false, hand: null })))
  const at = useRef(new THREE.Vector3())
  const where = (i: number) => bins[i].pivot.getWorldPosition(at.current)
  /** what a bin's tag says: what goes in, and what a click does now */
  const hintOf = (i: number) => `${KINDS[i].what}｜${lids.current[i].open ? '點一下蓋上' : '點一下打開蓋子'}`
  /** a lid lifted or let down, by a click or by the stock keeper (item 1178) */
  const flip = (i: number, open: boolean) => {
    const s = lids.current[i]
    s.open = open
    s.moving = true
    s.hit = false
    s.hand = null
    if (s.open) {
      // (lifted: the hand takes its lip (the lip let go of the rim with a pop, if it was shut) and lifts it, quicker as it goes, and lets it
      // go short of upright, still turning: on over by itself onto its stop. Already past there: helped on its way)
      if (s.a > -0.05) binLidSound('lift', where(i))
      if (s.a > -LID.lifted) s.hand = { a0: s.a, a1: -LID.lifted, v0: s.v, v1: -LIFT.v, t: 0, T: Math.max(0.1, LIFT.t * (s.a + LID.lifted) / LID.lifted) }
      else s.v = Math.min(s.v, -1)
    } else if (s.a < -LID.pushed) {
      // (let down: pushed back over upright, and let go to fall shut by its own weight)
      s.hand = { a0: s.a, a1: -LID.pushed, v0: s.v, v1: PUSH.v, t: 0, T: Math.max(0.1, PUSH.t * (-LID.pushed - s.a) / (LID.stop - LID.pushed)) }
    } else s.v = Math.max(s.v, 0)
  }
  const handlers = useMemo(() => KINDS.map((k, i) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOver(e); if (!getEdit().on) setTip({ title: k.name, hint: hintOf(i) }) },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); setTip(null) },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (getEdit().on) return
      flip(i, !lids.current[i].open)
      setTip({ title: k.name, hint: hintOf(i) })
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [bins])
  // (item 1178: the stock keeper's hands on them, sorting the recycling in)
  useEffect(() => {
    RECYCLE_LIDS.set = (i, open) => { if (lids.current[i] && lids.current[i].open !== open) flip(i, open) }
    RECYCLE_LIDS.up = (i) => -(lids.current[i]?.a ?? 0)
    // (item 1381: each lid's lip in its own frame, found once)
    const lips: (THREE.Vector3 | null)[] = bins.map(() => null)
    const lipOfLid = (i: number) => { const b = bins[i]; if (!b) return null; return lips[i] ?? (lips[i] = lipOf(b.pivot)) }
    RECYCLE_LIDS.lip = (i, out) => { const p = lipOfLid(i); if (!p) return null; bins[i].pivot.updateWorldMatrix(true, false); return bins[i].pivot.localToWorld(out.copy(p)) }
    RECYCLE_LIDS.mid = (i, out) => { const p = lipOfLid(i); return p ? shutMid(bins[i].pivot, p, out) : null }
    return () => { RECYCLE_LIDS.set = null; RECYCLE_LIDS.up = () => 0; RECYCLE_LIDS.lip = null; RECYCLE_LIDS.mid = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bins])
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    for (let i = 0; i < bins.length; i++) {
      const s = lids.current[i]
      if (!s.moving) continue
      const h = s.hand
      if (h) {
        // (in the hand: eased from where it was to where it's let go, from the turn it had to the turn it's let go with (Hermite's))
        h.t = Math.min(h.T, h.t + dt)
        const u = h.t / h.T, u2 = u * u, u3 = u2 * u, d = h.a1 - h.a0
        s.a = h.a0 + d * (3 * u2 - 2 * u3) + h.v0 * h.T * (u3 - 2 * u2 + u) + h.v1 * h.T * (u3 - u2)
        s.v = (d * (6 * u - 6 * u2) + h.v0 * h.T * (3 * u2 - 4 * u + 1) + h.v1 * h.T * (3 * u2 - 2 * u)) / h.T
        if (u >= 1) { s.hand = null; s.v = h.v1 }
      } else {
        // (let go: its weight turns it toward where it falls, shut short of upright, onto its stop past it; a knock and a little bounce off
        // either (game/service/lidSwing's, the food drum's (item 1553); item 1631: this one's own went on bouncing a hair's height off the
        // rim at slow frames); the first knock heard, a thunk on the rim, a knock on the stop if it's hit hard enough)
        const k = lidLetGo(s, dt, LID)
        if (k?.first && (k.on === 'shut' || k.v > 0.8)) binLidSound(k.on, where(i), k.on === 'shut' ? k.v / 6 : k.v / 4)
        // (come to rest: open or shut as it lies)
        if (s.v === 0 && (s.a === 0 || s.a === -LID.stop)) { s.moving = false; s.open = s.a !== 0 }
      }
      bins[i].pivot.rotation.x = s.a
      const p = bins[i].pedal
      if (p) p.rotation.x = TROD.down * Math.sin(Math.min(1, -s.a / TROD.by) * Math.PI / 2)
    }
  })
  return (
    <group>
      {bins.map((b, i) => <primitive key={i} object={b.group} {...handlers[i]} />)}
    </group>
  )
}
