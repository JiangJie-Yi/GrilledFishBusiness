// The food waste drum before the shop (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): what the customers leave is scraped off their
// plates into the food bin by the sink (kitchen/Sink's SinkFoodSet); full, its bag's carried out of the front door by the stock keeper and
// poured out into this drum, the bag folded up and kept for the rubbish (Taiwan's rule, as its collectors take it: the food in, never its
// plastic bag; guestbar/stocker). A collector's blue drum (blender/fooddrum.py → foodDrum.glb) on the front gravel beside the recycling bins,
// toward the door, its back on their line: pointed at it says what it is, clicked its lid goes up or down as theirs do; what's been poured in
// today lies in it, higher with every bag (the collector empties it each night).
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { lipOf, shutMid } from '@/scene/kit/lidLip'
import { setTip } from '@/scene/interact/hoverTip'
import { handOver, type Counter } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { Movable } from '@/shops/grill/editor/Movable'
import { binLidSound } from '@/shops/grill/sounds/restroomSound'
import { RECYCLE_CART } from './recycleCart'
import { GRAVEL_Y } from './fixedSizes'

const URL = import.meta.env.BASE_URL + 'models/foodDrum.glb'
useGLTF.preload(URL)

/** its reach (the model's metres, its foot's middle at the origin, its front toward +z): across to its grips' ends, back to its hinge, forward
 * to its lid's lip; the metre's length in the floor's frame it stands in (the recycling bins' beside it: the same world) */
export const FOOD_DRUM = { x: [-0.276, 0.276] as const, z: [-0.296, 0.29] as const, scale: RECYCLE_CART.scale }
/** how far along from the recycling bins' end toward the door it stands (the floor's units: about the gap between them and the dumpster) */
const BESIDE = 0.06
/** where its heap lies (the model's metres, its foot over the drum's floor): none in it, its foot on the floor (hidden); full, 18 cm up */
const HEAP_Y = { empty: 0.38, full: 0.56 }
/** its lid's swing, in radians up from shut (turned the other way about x as it's drawn): where it rests open (on its stop just past upright:
 * the building's plinth and wall behind it clear of its far edge), where the hand lets it go as it lifts it (on over by itself), where it lets
 * it go as it pushes it shut (back over upright: it falls), the pull of its weight; a light plastic lid */
const LID = { stop: 1.62, lifted: 1.2, pushed: 1.38, fall: 16 }
/** the hand's moves: how long it takes to lift the lid from shut to where it lets it go, and how fast it's turning then; the same for pushing
 * it from open to where it falls */
const LIFT = { t: 0.4, v: 2.4 }, PUSH = { t: 0.3, v: 0.9 }
const NAME = '廚餘回收桶'
const WHAT = '客人吃剩的菜倒這裡，袋子另丟一般垃圾｜回收業者每晚收走'

type LidState = {
  open: boolean; a: number; v: number; moving: boolean; hit: boolean
  hand: { a0: number; a1: number; v0: number; v1: number; t: number; T: number } | null
}
/** its lid for the stock keeper's hands, worked as a click works it: lifted or let down; how far up it is (radians up from shut); where its lip
 * is in the world now, as it's turned (his hand takes it there), and its middle as it lies shut (over the drum's mouth, where the bag's
 * poured out); nothing while it isn't there */
export const FOOD_DRUM_LID: { set: ((open: boolean) => void) | null; up: () => number
  lip: ((out: THREE.Vector3) => THREE.Vector3 | null) | null; mid: ((out: THREE.Vector3) => THREE.Vector3 | null) | null } = {
  set: null, up: () => 0, lip: null, mid: null }
/** how full it is (0 empty .. 1), and the shop's day it's of: what the stock keeper pours in adds to it (pourIn), the next day it's empty
 * again (the collector's been) */
export const FOOD_DRUM_FILL = { k: 0, day: -1 }
/** a bag of food waste poured in (`k`: how much of it there was, of a whole drum) on the shop's `day` */
export function pourIn(k: number, day: number) {
  if (FOOD_DRUM_FILL.day !== day) { FOOD_DRUM_FILL.day = day; FOOD_DRUM_FILL.k = 0 }
  FOOD_DRUM_FILL.k = Math.min(1, FOOD_DRUM_FILL.k + Math.max(0, k))
}

/** the model's materials as the room's toon ones (their pictures kept), one for each for as long as the page is open */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
function toon(made: THREE.Material) {
  const m = made as THREE.MeshStandardMaterial
  let t = TOONS.get(m.uuid)
  if (!t) {
    t = new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color })
    t.name = m.name
    TOONS.set(m.uuid, t)
  }
  return t
}
const WORDS = /^FoodDrumWord/

function FoodDrumImpl() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { model, lid, heap } = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = toon(m.material as THREE.Material)
      // (the words on its lid and what's in it cast nothing)
      m.castShadow = !WORDS.test(m.name) && m.name !== 'FoodDrumHeap'
      m.receiveShadow = true
    })
    inkModel(r, (m) => WORDS.test(m.name), { width: 0.0018, weld: true })
    return { model: r, lid: r.getObjectByName('FoodDrumLid') ?? null, heap: r.getObjectByName('FoodDrumHeap') ?? null }
  }, [gltf])
  const st = useRef<LidState>({ open: false, a: 0, v: 0, moving: false, hit: false, hand: null })
  const at = useRef(new THREE.Vector3())
  const where = () => (lid ?? model).getWorldPosition(at.current)
  const hint = () => `${WHAT}｜${st.current.open ? '點一下蓋上' : '點一下打開蓋子'}`
  /** its lid lifted or let down, by a click or by the stock keeper */
  function flip(open: boolean) {
    const s = st.current
    s.open = open
    s.moving = true
    s.hit = false
    s.hand = null
    if (s.open) {
      // (lifted: the hand takes its lip (let go of the rim with a pop, if it was shut), lifts it quicker as it goes and lets it go short of
      // upright, still turning: on over by itself onto its stop)
      if (s.a > -0.05) binLidSound('lift', where())
      if (s.a > -LID.lifted) s.hand = { a0: s.a, a1: -LID.lifted, v0: s.v, v1: -LIFT.v, t: 0, T: Math.max(0.1, LIFT.t * (s.a + LID.lifted) / LID.lifted) }
      else s.v = Math.min(s.v, -1)
    } else if (s.a < -LID.pushed) {
      // (let down: pushed back over upright, and let go to fall shut by its own weight)
      s.hand = { a0: s.a, a1: -LID.pushed, v0: s.v, v1: PUSH.v, t: 0, T: Math.max(0.1, PUSH.t * (-LID.pushed - s.a) / (LID.stop - LID.pushed)) }
    } else s.v = Math.max(s.v, 0)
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
    return () => { FOOD_DRUM_LID.set = null; FOOD_DRUM_LID.up = () => 0; FOOD_DRUM_LID.lip = null; FOOD_DRUM_LID.mid = null }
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
      if (u >= 1) { s.hand = null; s.v = h.v1 }
    } else {
      // (let go: its weight turns it toward where it falls, shut short of upright, onto its stop past it)
      s.v += LID.fall * Math.cos(s.a) * dt
      s.a += s.v * dt
      if (s.a <= -LID.stop) {
        s.a = -LID.stop
        if (s.v < 0) {
          if (!s.hit && s.v < -0.8) binLidSound('stop', where(), -s.v / 4)
          s.hit = true
          s.v = s.v < -0.35 ? -s.v * 0.15 : 0
        }
      } else if (s.a >= 0) {
        // (down on the rim: a hollow plastic knock, a little bounce up off it, and down again)
        s.a = 0
        if (s.v > 0) {
          if (!s.hit) binLidSound('shut', where(), s.v / 6)
          s.hit = true
          s.v = s.v > 0.6 ? -s.v * 0.22 : 0
        }
      }
      if (s.v === 0 && (s.a === 0 || s.a === -LID.stop)) { s.moving = false; s.open = s.a !== 0 }
    }
    lid.rotation.x = s.a
  })
  return <primitive object={model} {...handlers} />
}
const FoodDrum = memo(FoodDrumImpl)

/**
 * Where it stands: in the floor's own frame (the room's floor's, guestbar/floors' RoomFloor: the first counter's, x across the room, z along
 * it), on the front gravel beside the recycling bins' end toward the door, its back on their back's line (2 cm off the plinth's foot, as
 * theirs and the dumpster's are). Found from the bins as they stand once they're in (their place is the room's shape's, worked out in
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
    if (!B.bin?.parent) B.bin = scene.getObjectByName('RecycleBin2') ?? null
    const bin = B.bin
    if (!bin) return
    // (nothing's moved since it was placed (their matrices as last drawn): where it is)
    const frame = g.parent
    if (B.placed && sameM(bin.matrixWorld, B.bin0) && sameM(frame.matrixWorld, B.frame0)) return
    // (the door's end of the recycling bins in this frame: their box, its corners each into it)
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
    g.position.set(box.max.x + BESIDE - FOOD_DRUM.x[0] * s, 0, box.min.z - FOOD_DRUM.z[0] * s)
    g.visible = true
    B.bin0.copy(bin.matrixWorld); B.frame0.copy(frame.matrixWorld); B.placed = true
  })
  return (
    <group position={c.at} rotation-y={Math.atan2(c.along.x, c.along.z)}>
      {/* (where it's placed by the bins outside the editor's piece: moved by hand, it stays where it's put from there, not put back by them;
          its size given inside, not as the editor's baseScale: that's about its foot's middle as first measured, and it's placed after) */}
      <group ref={spot} visible={false}>
        <Movable id="fooddrum" label="廚餘回收桶" ground={GRAVEL_Y}>
          <group position-y={GRAVEL_Y} scale={FOOD_DRUM.scale}><FoodDrum /></group>
        </Movable>
      </group>
    </group>
  )
}
export const FoodDrumYard = memo(FoodDrumYardImpl, (a, b) => a.counters === b.counters)
