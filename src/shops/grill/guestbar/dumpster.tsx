// The dumpster before the shop (item 1162, the owner's 「我有新增一個 commercial_dumpster.glb 請幫我放在紅框處，原有的資源回收移置旁邊」,
// his red box round the recycling bins' corner of the front gravel; 「就用 python 重畫一份，然後就移除原本的」: his model drawn again as our
// own, blender/dumpster.py → commercialDumpster.glb, his own out of the project): standing at the gravel's end at the building's corner, the
// three recycling bins beside it toward the door. Its parts in the room's toon materials with the ink round them. Item 1168, the owner's
// 「這也要可以開」: its two lids open as the bins' do, each on its own: a click on its half lifts that one, up and back on its hinge onto its
// stop just past upright (105°: the plinth and the eave behind it clear to 110°), another lets it down to fall shut; inside, the bags.
// Item 1182, the owner's 「改成子母垃圾桶，且環境是日本。」: made over as a 子母車's container (lifting pins on its sides for the truck, pressed
// steel lids with grab handles, its words in Japanese: blender/dumpster.py), and named as one: 子母垃圾桶.
// Item 1367, the owner's 「貓咪…有時候會跑、跳或是跳上垃圾桶上」: a stray cat sits up on its lids now and then (guestbar/strayCat); a lid lifted
// with one sat on it waits a moment for it to jump off first.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { followLang } from './langPrint'
import { lipOf, shutMid } from '@/scene/kit/lidLip'
import { setTip } from '@/scene/interact/hoverTip'
import { handOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { binLidSound } from '@/shops/grill/sounds/restroomSound'
import type { LidModel } from '@/game/world/catPlay'
import { RECYCLE_CART } from './recycleCart'

const URL = import.meta.env.BASE_URL + 'models/commercialDumpster.glb'
useGLTF.preload(URL)

/** its reach (the model's metres, its foot's middle at the origin, its front toward +z): across with its lip and lids, back to its lids'
 * back edge, forward to the bar along its front; and the metre's length in the floor's frame it stands in (as the recycling bins': the
 * same world, a real two-yard container beside real wheelie bins); (item 1367) its lids as a cat finds them up there (blender/dumpster.py's:
 * either way across from the seam, back and front edges, their top there, the two beads across them, the grab handles) */
const LID_MODEL: LidModel = { x1: 0.935, zb: -0.535, zf: 0.63, yb: 1.295, yf: 1.245, t: 0.05, beads: [0.2106, -0.1855], beadHz: 0.03, beadH: 0.012, handleX: 0.4695,
  handleHx: 0.11, handleZ: [0.538, 0.562], handleH: 0.046 }
/** (item 1367) the middle of its foot as the editor's Movable takes it, which it's sized about there (editor/Movable's footOf): its whole
 * box's middle (across to its lifting pins' ends, along from its lids' back edge to their front edge), off the model's origin */
const MID = [0, (-0.535 + 0.63) / 2] as const
export const DUMPSTER = { x: [-0.935, 0.935] as const, z: [-0.535, 0.65] as const, scale: RECYCLE_CART.scale, lid: LID_MODEL, mid: MID }

/** a lid's swing, in radians up from shut (turned the other way about x as it's drawn): where it rests open (on its stop, 105°: just past
 * upright, leaning back), where the hand lets it go as it lifts it (it swings on over by itself), where it lets it go as it pushes it shut
 * (back over upright: it falls), and the pull of its weight (its turn's quickening, lying level): a lid a metre and more long, heavier and
 * slower than the bins' */
const LID = { stop: 1.83, lifted: 1.3, pushed: 1.45, fall: 10 }
/** the hand's moves: how long it takes to lift a lid from shut to where it lets it go and how fast it's turning then; the same for pushing
 * it from open to where it falls */
const LIFT = { t: 0.6, v: 1.8 }, PUSH = { t: 0.4, v: 0.7 }
/** (item 1182) its name, and what its tag says: what goes in and how it's emptied (two lines), and what a click does now */
const NAME = '子母垃圾桶'
const WHAT = '店裡的可燃垃圾，綁好袋子丟這裡｜清運車來時整台吊起倒空，資源回收在旁邊的三個桶'

type LidState = {
  open: boolean; a: number; v: number; moving: boolean; hit: boolean
  hand: { a0: number; a1: number; v0: number; v1: number; t: number; T: number } | null
  /** (item 1367) lifted with a cat sat on it: how long before it's lifted (s; the cat off it first) */
  wait: number
  /** (item 1381) held up in the stock keeper's hand: turned as his hand has it, its weight not its own till he lets it go */
  held?: boolean
}
/** (item 1367) how long a lid waits, lifted with a cat sat on it, for it to jump off (s: off over its front edge in this, catPlay's leapDown) */
const SHOO_S = 0.45

/** (item 1178) its lids for the stock keeper's hands, worked as a click works them: one lifted or let down (0 the left as one faces it, 1 the
 * right), how far up one is (radians up from shut), and where one's hinge is in the world (the nearer one's gone to); nothing while it isn't
 * there. (Item 1367) Which lid a stray cat's sat up on (-1 none), and what sends it off (it jumps down): set by the cat (guestbar/strayCat) */
export const DUMPSTER_LIDS: { set: ((i: number, open: boolean) => void) | null; up: (i: number) => number; at: ((i: number, out: THREE.Vector3) => THREE.Vector3) | null
  perch: number; shoo: (() => void) | null
  /** (item 1381) where a lid's lip is in the world now, as it's turned (where the stock keeper's hand takes it to lift it and push it down);
   * and its middle as it lies shut (where what's put in goes in) */
  lip: ((i: number, out: THREE.Vector3) => THREE.Vector3 | null) | null; mid: ((i: number, out: THREE.Vector3) => THREE.Vector3 | null) | null
  /** (item 1381) a lid in the stock keeper's hand: held `a` radians up from shut (as his hand lifts it, holds it up over his head, brings it
   * down), or let go of (null): from there it falls shut by its weight, a thump on the rim */
  hold: ((i: number, a: number | null) => void) | null } = {
  set: null, up: () => 0, at: null, perch: -1, shoo: null, lip: null, mid: null, hold: null }
/** the model's materials as the room's toon ones (their pictures kept), one for each for as long as the page is open */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
function toon(made: THREE.Material) {
  const m = made as THREE.MeshStandardMaterial
  let t = TOONS.get(m.uuid)
  if (!t) {
    // (item 1703: its words' picture see-through round its letters)
    t = new THREE.MeshToonMaterial({ map: m.map ?? null, color: m.color, transparent: m.transparent, depthWrite: !m.transparent })
    t.name = m.name
    TOONS.set(m.uuid, t)
  }
  return t
}

/** (item 1703) its words, printed over its front (blender/dumpster.py's DUMPSTER_WORDS): no ink round them */
const WORDS = /^DumpsterWord/

export function Dumpster() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { model, lids } = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = toon(m.material as THREE.Material)
      // (the bags inside cast nothing: seen only with a lid up, deep in it; nor its words, on its front)
      m.castShadow = m.name !== 'DumpsterBags' && !WORDS.test(m.name)
      m.receiveShadow = true
      // (item 1703: its words printed over its front in the page's language)
      if (WORDS.test(m.name)) followLang((m.material as THREE.MeshToonMaterial).map)
    })
    inkModel(r, (m) => WORDS.test(m.name), { width: 0.0018, weld: true })
    // (its two lids, each turned about its own x: their origins are their hinges (blender/dumpster.py), left as one faces it, then right)
    const lids = ['DumpsterLidL', 'DumpsterLidR'].map((n) => r.getObjectByName(n) ?? null)
    return { model: r, lids }
  }, [gltf])
  const st = useRef<LidState[]>([0, 1].map(() => ({ open: false, a: 0, v: 0, moving: false, hit: false, hand: null, wait: 0 })))
  const at = useRef(new THREE.Vector3())
  const local = useRef(new THREE.Vector3())
  /** which lid's half the pointer's on (0 left, 1 right): the lid itself, else by where on the dumpster, across */
  const sideOf = (e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => {
    for (let q: THREE.Object3D | null = e.object; q && q !== model; q = q.parent) {
      if (q === lids[0]) return 0
      if (q === lids[1]) return 1
    }
    return model.worldToLocal(local.current.copy(e.point)).x < 0 ? 0 : 1
  }
  const where = (i: number) => (lids[i] ?? model).getWorldPosition(at.current)
  const hintOf = (i: number) => `${WHAT}｜${st.current[i].open ? '點一下蓋上' : '點一下打開蓋子'}`
  const shown = useRef(-1)
  const handlers = useMemo(() => {
    const tell = (e: ThreeEvent<PointerEvent>) => {
      if (getEdit().on) return
      const i = sideOf(e)
      if (i === shown.current) return
      shown.current = i
      setTip({ title: NAME, hint: hintOf(i) })
    }
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOver(e); shown.current = -1; tell(e) },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); tell(e) },
      onPointerOut: (e: ThreeEvent<PointerEvent>) => { handOver.onPointerOut(e); shown.current = -1; setTip(null) },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (getEdit().on) return
        const i = sideOf(e)
        if (!lids[i]) return
        flip(i, !st.current[i].open)
        shown.current = i
        setTip({ title: NAME, hint: hintOf(i) })
      },
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, lids])
  /** a lid lifted or let down, by a click or by the stock keeper (item 1178); (item 1367) lifted with a stray cat sat up on the lids, off it
   * goes, and its own lid's lifted once it's jumped off it */
  function flip(i: number, open: boolean) {
    // (item 1381: one in the stock keeper's hand is his)
    if (st.current[i].held) return
    if (open && DUMPSTER_LIDS.perch >= 0) {
      const on = DUMPSTER_LIDS.perch === i
      DUMPSTER_LIDS.shoo?.()
      if (on) { const s = st.current[i]; s.open = true; s.wait = SHOO_S; return }
    }
    move(i, open)
  }
  function move(i: number, open: boolean) {
    const s = st.current[i]
    s.open = open
    s.moving = true
    s.hit = false
    s.hand = null
    s.wait = 0
    if (s.open) {
      // (lifted: the hand takes its front lip (let go of the rim with a pop, if it was shut) and lifts it, quicker as it goes, and lets it go
      // short of upright, still turning: on over by itself onto its stop. Already past there: helped on its way)
      if (s.a > -0.05) binLidSound('lift', where(i))
      if (s.a > -LID.lifted) s.hand = { a0: s.a, a1: -LID.lifted, v0: s.v, v1: -LIFT.v, t: 0, T: Math.max(0.12, LIFT.t * (s.a + LID.lifted) / LID.lifted) }
      else s.v = Math.min(s.v, -0.8)
    } else if (s.a < -LID.pushed) {
      // (let down: pushed back over upright, and let go to fall shut by its own weight)
      s.hand = { a0: s.a, a1: -LID.pushed, v0: s.v, v1: PUSH.v, t: 0, T: Math.max(0.12, PUSH.t * (-LID.pushed - s.a) / (LID.stop - LID.pushed)) }
    } else s.v = Math.max(s.v, 0)
  }
  // (item 1178: the stock keeper's hands on its lids, the rubbish heaved in)
  useEffect(() => {
    DUMPSTER_LIDS.set = (i, open) => { if (lids[i] && st.current[i].open !== open) flip(i, open) }
    DUMPSTER_LIDS.up = (i) => -(st.current[i]?.a ?? 0)
    DUMPSTER_LIDS.at = (i, out) => (lids[i] ?? model).getWorldPosition(out)
    // (item 1381: its lip in its own frame, found once; its middle shut, through the hinge's parent: as it lay before it was turned)
    const lips: (THREE.Vector3 | null)[] = [null, null]
    const lipOfLid = (i: number) => { const l = lids[i]; if (!l) return null; return lips[i] ?? (lips[i] = lipOf(l)) }
    DUMPSTER_LIDS.lip = (i, out) => { const l = lids[i], p = lipOfLid(i); if (!l || !p) return null; l.updateWorldMatrix(true, false); return l.localToWorld(out.copy(p)) }
    DUMPSTER_LIDS.mid = (i, out) => { const l = lids[i], p = lipOfLid(i); return l && p ? shutMid(l, p, out) : null }
    DUMPSTER_LIDS.hold = (i, a) => {
      const s = st.current[i], lid = lids[i]
      if (!lid) return
      if (a === null) {
        // (let go of: down by its weight from where it's held, still as it was)
        if (!s.held) return
        s.held = false; s.open = false; s.hand = null; s.hit = false; s.wait = 0
        s.v = 0; s.moving = true
        return
      }
      // (taken from shut: let go of the rim with a pop)
      if (!s.held && s.a > -0.05 && a > 0.01) binLidSound('lift', where(i))
      s.held = true; s.hand = null; s.wait = 0; s.moving = false
      s.a = -Math.max(0, a); s.v = 0; s.open = s.a < 0
      lid.rotation.x = s.a
    }
    return () => { DUMPSTER_LIDS.set = null; DUMPSTER_LIDS.up = () => 0; DUMPSTER_LIDS.at = null; DUMPSTER_LIDS.lip = null; DUMPSTER_LIDS.mid = null; DUMPSTER_LIDS.hold = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, lids])
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    for (let i = 0; i < 2; i++) {
      const s = st.current[i], lid = lids[i]
      // (item 1367: lifted once the cat sat on it's off it)
      if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0 && s.open) move(i, true) }
      if (!s.moving || !lid) continue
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
          // (back against its stop: a knock, a little bounce off it, and back again)
          s.a = -LID.stop
          if (s.v < 0) {
            if (!s.hit && s.v < -0.6) binLidSound('stop', where(i), -s.v / 3)
            s.hit = true
            s.v = s.v < -0.3 ? -s.v * 0.12 : 0
          }
        } else if (s.a >= 0) {
          // (down on the rim: a heavy thump, a little bounce up off it, and down again)
          s.a = 0
          if (s.v > 0) {
            if (!s.hit) binLidSound('shut', where(i), s.v / 4)
            s.hit = true
            s.v = s.v > 0.5 ? -s.v * 0.18 : 0
          }
        }
        // (come to rest: open or shut as it lies)
        if (s.v === 0 && (s.a === 0 || s.a === -LID.stop)) { s.moving = false; s.open = s.a !== 0 }
      }
      lid.rotation.x = s.a
    }
  })
  return <primitive object={model} {...handlers} />
}
