// The food waste drum before the shop (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): what the customers leave is scraped off their
// plates into the food bin by the sink (kitchen/Sink's SinkFoodSet); full, its bag's carried out of the front door by the stock keeper and
// poured out into this drum, the bag folded up and kept for the rubbish (Taiwan's rule, as its collectors take it: the food in, never its
// plastic bag; guestbar/stocker). A restaurant's big blue pedal pail (blender/fooddrum.py → foodDrum.glb) on the front gravel beside the recycling bins,
// toward the door, its back on their line: pointed at it says what it is, clicked its lid goes up or down as theirs do; what's been poured in
// today lies in it, higher with every bag (the collector empties it each night).
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { DRUM_LID, lidLetGo } from '@/game/service/lidSwing'
import { DRUM_PEDAL, pedalFor } from '@/game/service/drumPedal'
import { inkModel } from '@/scene/render/inkHull'
import { lipOf, shutMid } from '@/scene/kit/lidLip'
import { setTip } from '@/scene/interact/hoverTip'
import { reflectOutside, useStudio } from '@/scene/render/studio'
import { handOver, type Counter } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { binLidSound } from '@/shops/grill/sounds/restroomSound'
import { RECYCLE_CART } from './recycleCart'
import { SLAB_Y } from '@/game/world/yard'
import { followLang } from './langPrint'

const URL = import.meta.env.BASE_URL + 'models/foodDrum.glb'
useGLTF.preload(URL)

/** its reach (the model's metres, its foot's middle at the origin, its front toward +z), as blender/fooddrum.py prints it: across to its bails'
 * ends, back to where its lid's loop comes stood open (its hinge is at 0.3), forward to its pedal; the metre's length in the floor's frame it
 * stands in (the recycling bins' beside it: the same world) */
export const FOOD_DRUM = { x: [-0.306, 0.306] as const, z: [-0.358, 0.306] as const, scale: RECYCLE_CART.scale }
/** how far along from the recycling bins' end toward the door it stands (the floor's units: about the gap between them and the dumpster) */
const BESIDE = 0.06
/** where its heap lies (the model's metres, its foot over the drum's floor): none in it, its foot on the floor (hidden); full, 18 cm up */
const HEAP_Y = { empty: 0.38, full: 0.56 }
/** its lid's swing, in radians up from shut (turned the other way about x as it's drawn: game/service/lidSwing) */
const LID = DRUM_LID
/** (item 1704) the foot on its pedal: how long the pedal takes trodden right down (the lid up with it, game/service/drumPedal), slower
 * from part way; and let up, how fast its spring sends the lid on its way down (radians a second): let go still from 80 degrees, its
 * weight barely turned it at first (11 degrees in the first third of a second, the stock keeper's pour in the browser) */
const TREAD = { t: 0.32, back: 1.1 }
const NAME = '廚餘回收桶'
const WHAT = '客人吃剩的菜倒這裡，袋子另丟一般垃圾｜回收業者每晚收走'

type LidState = {
  open: boolean; a: number; v: number; moving: boolean; hit: boolean
  /** (item 1704) its pedal trodden and held down: its lid held up by it */
  held: boolean
  hand: { a0: number; a1: number; v0: number; v1: number; t: number; T: number } | null
}
/** its lid for the stock keeper, worked as a click works it: (item 1704) its pedal trodden down and held (the lid up with it), or let up
 * (the lid falls shut by its weight); how far up it is (radians up from shut); where its lip is in the world now, as it's turned, and its
 * middle as it lies shut (over the drum's mouth, where the bag's poured out); where the pedal's tread is in the world now (its middle, on
 * top: where his foot goes); nothing while it isn't there. (Item 2010) `nose`: up on the cat's paw and its back, in it for the leftovers, as far as
 * it says (radians up from shut); null, let go of: it falls shut by its weight. False: someone's got it open (guestbar/strayCat's out of it then) */
export const FOOD_DRUM_LID: { set: ((open: boolean) => void) | null; up: () => number
  lip: ((out: THREE.Vector3) => THREE.Vector3 | null) | null; mid: ((out: THREE.Vector3) => THREE.Vector3 | null) | null
  pedal: ((out: THREE.Vector3) => THREE.Vector3 | null) | null; nose: ((up: number | null) => boolean) | null } = {
  set: null, up: () => 0, lip: null, mid: null, pedal: null, nose: null }
/** how full it is (0 empty .. 1), and the shop's day it's of: what the stock keeper pours in adds to it (pourIn), the next day it's empty
 * again (the collector's been) */
export const FOOD_DRUM_FILL = { k: 0, day: -1 }
/** a bag of food waste poured in (`k`: how much of it there was, of a whole drum) on the shop's `day` */
export function pourIn(k: number, day: number) {
  if (FOOD_DRUM_FILL.day !== day) { FOOD_DRUM_FILL.day = day; FOOD_DRUM_FILL.k = 0 }
  FOOD_DRUM_FILL.k = Math.min(1, FOOD_DRUM_FILL.k + Math.max(0, k))
}

// (Item 1930, the owner's 「然後廚餘桶的造型得重作。」: made over as the big blue pail behind every eating house, narrow at its foot, its lid
// domed in pleats with a loop on top, a bail each side, a label with a fish's bones on its front; item 1937, their 「下面的輪子與背後的推把可以不用，且設計
// 不自然」: stood on the ground on its own foot, the pedal in a notch in it: blender/fooddrum.py. The pail, its lid and the pedal one picture, one material.)
/** the model's materials as the shop's (their pictures kept), one for each for as long as the page is open: its words and what's in it toon ones; the pail
 * itself (item 1944, 「可以有點鐵的質感，顏色飽和度淡些」) greyed blue enamel on sheet iron, by its own pictures: its relief, how rough, where it's rubbed bare,
 * the studio's light on it. A toon one has no shine: the hoops and flutes, only painted on, were moulded plastic's */
const DRESSED = new Map<string, THREE.Material>()
function dressed(made: THREE.Material) {
  const m = made as THREE.MeshStandardMaterial
  let t = DRESSED.get(m.uuid)
  if (!t) {
    if (m.name === 'FoodDrumPaint') {
      const iron = new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale.clone(), roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: 1, metalness: 1, envMapIntensity: 0.8 })
      reflectOutside(iron)
      t = iron
    // (item 1703: the words' picture see-through round its letters, as made (it was drawn solid: a pale card where the words were))
    } else t = new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color, transparent: m.transparent, depthWrite: !m.transparent })
    t.name = m.name
    DRESSED.set(m.uuid, t)
  }
  return t
}
const WORDS = /^FoodDrumWord/

function FoodDrumImpl() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  useStudio()
  const { model, lid, heap, pedal } = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = dressed(m.material as THREE.Material)
      // (the words on its lid and its front and what's in it cast nothing)
      m.castShadow = !WORDS.test(m.name) && m.name !== 'FoodDrumHeap'
      m.receiveShadow = true
      // (item 1703: its words in the page's language)
      if (WORDS.test(m.name)) followLang((m.material as THREE.MeshToonMaterial).map)
    })
    inkModel(r, (m) => WORDS.test(m.name), { width: 0.0018, weld: true })
    // (lit a tenth of the usual under the pointer (hoverGlow): iron takes more of it than a toon colour did, all of it one flat cream, its sticker gone)
    r.userData.glowK = 0.1
    return { model: r, lid: r.getObjectByName('FoodDrumLid') ?? null, heap: r.getObjectByName('FoodDrumHeap') ?? null,
      pedal: r.getObjectByName('FoodDrumPedal') ?? null }
  }, [gltf])
  const st = useRef<LidState>({ open: false, a: 0, v: 0, moving: false, hit: false, held: false, hand: null })
  const nosed = useRef(false)
  const at = useRef(new THREE.Vector3())
  const where = () => (lid ?? model).getWorldPosition(at.current)
  const hint = () => `${WHAT}｜${st.current.open ? '點一下蓋上' : '點一下打開蓋子'}`
  /** (item 1704) its pedal trodden down or let up, by a click or by the stock keeper's foot: trodden, the lid comes up with it (off the rim
   * with a pop, if it was shut), eased up as the foot goes down, held up as long as it's held down (DRUM_PEDAL.open: short of upright);
   * let up, the lid's let go of where it is and falls shut by its weight, knocking down on the rim with a little bounce (lidLetGo), the
   * pedal coming up with it. Before, the lid was lifted by a hand at its lip and swung on over onto its stop past upright */
  function flip(open: boolean) {
    const s = st.current
    nosed.current = false
    s.open = open
    s.moving = true
    s.hit = false
    s.hand = null
    s.held = open
    if (open) {
      if (s.a > -0.05) binLidSound('lift', where())
      const to = -DRUM_PEDAL.open
      s.hand = { a0: s.a, a1: to, v0: Math.min(0, s.v), v1: 0, t: 0, T: Math.max(0.08, TREAD.t * (s.a - to) / DRUM_PEDAL.open) }
    } else s.v = Math.max(s.v, TREAD.back)
  }
  const handlers = useMemo(() => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOver(e); if (!getEdit().on) setTip({ title: NAME, hint: hint() }) },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); setTip(null) },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (getEdit().on || !lid) return
      flip(!st.current.open)
      setTip({ title: NAME, hint: hint() })
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [model, lid])
  // (the stock keeper's hands on its lid, the food poured in)
  useEffect(() => {
    if (!lid) return
    FOOD_DRUM_LID.set = (open) => { if (st.current.open !== open) flip(open) }
    FOOD_DRUM_LID.up = () => -st.current.a
    // (its lip in its own frame, found once; its middle shut, through the hinge's parent: as it lay before it was turned)
    let lp: THREE.Vector3 | null = null
    const lipOfLid = () => lp ?? (lp = lipOf(lid))
    FOOD_DRUM_LID.lip = (out) => { lid.updateWorldMatrix(true, false); return lid.localToWorld(out.copy(lipOfLid())) }
    FOOD_DRUM_LID.mid = (out) => shutMid(lid, lipOfLid(), out)
    // (item 1704: the pedal's tread, its middle on top (its own frame: forward of its pivot by its middle's reach), as turned)
    FOOD_DRUM_LID.pedal = pedal ? (out) => { pedal.updateWorldMatrix(true, false); return pedal.localToWorld(out.set(0, DRUM_PEDAL.tread, DRUM_PEDAL.front)) } : null
    FOOD_DRUM_LID.nose = (up) => {
      const s = st.current
      if (up === null) {
        if (nosed.current) { nosed.current = false; s.held = false; s.hit = false; s.v = TREAD.back; s.moving = true }
        return true
      }
      if (s.open) return false
      if (s.a > -0.05 && up >= 0.05) binLidSound('lift', where())
      nosed.current = true
      s.hand = null; s.held = true; s.v = 0; s.a = -up; s.moving = true
      return true
    }
    return () => { FOOD_DRUM_LID.set = null; FOOD_DRUM_LID.up = () => 0; FOOD_DRUM_LID.lip = null; FOOD_DRUM_LID.mid = null; FOOD_DRUM_LID.pedal = null; FOOD_DRUM_LID.nose = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, lid])
  const shownK = useRef(-1)
  useFrame((_, delta) => {
    // (what's in it: as high as it's full, out of sight when it's empty)
    const k = FOOD_DRUM_FILL.k
    if (heap && k !== shownK.current) {
      shownK.current = k
      heap.visible = k > 0
      heap.position.y = HEAP_Y.empty + (HEAP_Y.full - HEAP_Y.empty) * Math.max(0.15, k)
    }
    const s = st.current
    if (!s.moving || !lid) return
    const dt = Math.min(delta, 0.05)
    const h = s.hand
    if (h) {
      // (in the hand: eased from where it was to where it's let go, from the turn it had to the turn it's let go with (Hermite's))
      h.t = Math.min(h.T, h.t + dt)
      const u = h.t / h.T, u2 = u * u, u3 = u2 * u, d = h.a1 - h.a0
      s.a = h.a0 + d * (3 * u2 - 2 * u3) + h.v0 * h.T * (u3 - 2 * u2 + u) + h.v1 * h.T * (u3 - u2)
      s.v = (d * (6 * u - 6 * u2) + h.v0 * h.T * (3 * u2 - 4 * u + 1) + h.v1 * h.T * (3 * u2 - 2 * u)) / h.T
      if (u >= 1) { s.hand = null; s.v = h.v1; if (s.held) s.moving = false }
    } else if (s.held) {
      s.moving = false
    } else {
      // (let go: its weight turns it toward where it falls, shut short of upright, onto its stop past it, never back off it over upright
      // (game/service/lidSwing); the first knock heard: onto its stop if it came hard, down on the rim always)
      const k = lidLetGo(s, dt, LID)
      if (k?.first && (k.on === 'shut' || k.v > 0.8)) binLidSound(k.on, where(), k.on === 'stop' ? k.v / 4 : k.v / 6)
      if (s.v === 0 && (s.a === 0 || s.a === -LID.stop)) { s.moving = false; s.open = s.a !== 0 }
    }
    lid.rotation.x = s.a
    // (item 1704: the pedal down as far as the lid's up (game/service/drumPedal))
    if (pedal) pedal.rotation.x = pedalFor(s.a)
  })
  return <primitive object={model} {...handlers} />
}
const FoodDrum = memo(FoodDrumImpl)

/**
 * Where it stands: in the floor's own frame (the room's floor's, guestbar/floors' RoomFloor: the first counter's, x across the room, z along
 * it), in the yard behind (item 1976, the owner's 「將垃圾桶往後院移動」; on the front gravel before), at the recycling bins' far end from the back door,
 * its back on their back's line and its front to the lane, as theirs are. Found from the bins as they stand once they're in (their place is the room's shape's, worked out in
 * floors): till then it isn't shown. Found again whenever they or this frame have moved since (their own piece sized about its foot by the
 * editor after they first stand, the room's shape laid out again, either moved by hand): placed once, by the bins as they first stood, it
 * stood 2.2 off along the front from where they ended up (4.4 in the world), in the building's footprint, sunk under the room's floor, and
 * the stock keeper poured into it from the boards (tests/e2e/_foodbin1553.mjs). A piece of its own in the editor.
 */
const YARD = { box: new THREE.Box3(), inv: new THREE.Matrix4(), p: new THREE.Vector3() }
/** whether two matrices are the same (to a hair) */
const sameM = (a: THREE.Matrix4, b: THREE.Matrix4) => {
  for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > 1e-6) return false
  return true
}
function FoodDrumYardImpl({ counters }: { counters: Counter[] }) {
  const c = counters[0]
  const spot = useRef<THREE.Group>(null)
  // (the bin it stands by, and its and this frame's world matrices when it was last placed by them)
  const by = useRef<{ bin: THREE.Object3D | null; bin0: THREE.Matrix4; frame0: THREE.Matrix4; placed: boolean }>({ bin: null, bin0: new THREE.Matrix4(), frame0: new THREE.Matrix4(), placed: false })
  useFrame(({ scene }) => {
    const g = spot.current
    if (!g?.parent) return
    const B = by.current
    if (!B.bin?.parent) B.bin = scene.getObjectByName('RecycleBin0') ?? null
    const bin = B.bin
    if (!bin) return
    // (nothing's moved since it was placed (their matrices as last drawn): where it is)
    const frame = g.parent
    if (B.placed && sameM(bin.matrixWorld, B.bin0) && sameM(frame.matrixWorld, B.frame0)) return
    // (the end of the recycling bins away from the back door, in this frame: that bin's box, its corners each into it)
    frame.updateWorldMatrix(true, false)
    bin.updateWorldMatrix(true, true)
    const { box, inv, p } = YARD
    box.makeEmpty()
    inv.copy(frame.matrixWorld).invert()
    bin.traverse((m) => {
      const mesh = m as THREE.Mesh
      if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const gb = mesh.geometry.boundingBox!
      for (let k = 0; k < 8; k++) {
        p.set(k & 1 ? gb.max.x : gb.min.x, k & 2 ? gb.max.y : gb.min.y, k & 4 ? gb.max.z : gb.min.z).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv)
        box.expandByPoint(p)
      }
    })
    if (box.isEmpty()) return
    const s = FOOD_DRUM.scale
    g.position.set(box.max.x + BESIDE + FOOD_DRUM.x[1] * s, 0, box.max.z + FOOD_DRUM.z[0] * s)
    g.visible = true
    B.bin0.copy(bin.matrixWorld); B.frame0.copy(frame.matrixWorld); B.placed = true
  })
  return (
    <group position={c.at} rotation-y={Math.atan2(c.along.x, c.along.z)}>
      {/* (where it's placed by the bins outside the editor's piece: moved by hand, it stays where it's put from there, not put back by them;
          its size given inside, not as the editor's baseScale: that's about its foot's middle as first measured, and it's placed after) */}
      <group ref={spot} visible={false}>
        <Movable id="fooddrum" label="廚餘回收桶" ground={SLAB_Y}>
          <group position-y={SLAB_Y} rotation-y={Math.PI} scale={FOOD_DRUM.scale}><FoodDrum /></group>
        </Movable>
      </group>
    </group>
  )
}
export const FoodDrumYard = memo(FoodDrumYardImpl, (a, b) => a.counters === b.counters)
