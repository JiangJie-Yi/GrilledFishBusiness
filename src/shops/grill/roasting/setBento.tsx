import { memo, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { tick } from '@/scene/kit/speed'
import { NO_RAY } from '@/scene/interact/pickable'
import { clearInk, clearInkShape, inkTogether } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { ALONG, nameOver, TAKEOUT } from '@/shops/grill/bar'
import { pulpBoxSound } from '@/shops/grill/sounds/pulpSound'
import { plainRice, SET_SAYS } from '@/game/guests/takeoutPack'
import type { TakeoutOrder } from '@/game/guests/takeout'
import { useStoveFood } from '@/shops/grill/kitchen/stoveFood'
import { setRiceOf } from './setRice'
import { BOX_INK, BOX_TIER, BOX_TIERS, BOX_Z0, BOX_Z1 } from './takeout'

/**
 * The sets' compartment bentos (item 1783, the owner's 「free_japanese_bento_box___3d_food_model.glb 外帶便當盒，可以拿來用」: his bento box
 * made again low by blender/setbento.py, a grey plastic tray of 210 triangles, his plastic's grey and his salad baked onto it, and a clear
 * lid of 110): a
 * takeaway with two grilled things or more that fit its cells (game/guests/takeoutPack's setFits) is laid in one instead of the
 * cedar box, where that would stand and in the same stack (roasting/takeout's tiers: an order's either). Its pieces fly in from the fire as
 * the cedar box's do (Roasting's serveTo), each to its cell as its order's plan has it (game/guests/takeoutPack's setPlan, sized to what's
 * laid there): the rice ball on its side in the rice's, behind on the left (none ordered, plain rice with a pickled plum there: roasting/setRice); the fish or meat along the long one in front; the vegetables
 * on the salad, behind on the right (one past the fish, the vegetables' full). With all of it in, its lid's pressed on: brought down
 * over it front edge first, the back edge pushed down after it, a snap, the tray giving a little under it. Gone (into the order's kraft bag)
 * as a server takes the order out. Named when pointed at. Each shown tray one draw, its lid one (see-through: no shadow); round each its
 * ink line (item 1888, the owner's 「外帶便當請加黑線」; the lid's a see-through thing's).
 */
const URL = import.meta.env.BASE_URL + 'models/setbento.glb'
useGLTF.preload(URL)
/** the tray's middle across its place (its own z, the table's ALONG): the cedar box's, between that's two ends; its cells (game/guests/
 * takeoutPack's SET_TRAY) about it, as Roasting lays the pieces in */
export const SET_Z = (BOX_Z0 + BOX_Z1) / 2
/** the lid's pressing on (s, from all of it in): brought down onto the tray, its front edge first; its back edge pushed down after it, a
 * snap; the tray giving under the hand and back */
const LID = { land: 0.28, seat: 0.42, done: 0.62 }
/** how high over the tray it comes from, how far tilted (rad, its back edge up) as it comes and as its front edge lands */
const LID_FROM = 0.1, TILT_FROM = 0.22, TILT_LAND = 0.1
/** the lid's front edge, where it's turned about as its back edge comes down (the lid's own frame: its rim over the tray's, the tray's front) */
const FRONT = new THREE.Vector3(0, 0.066, 0.187)

const easeIn = (x: number) => x * x
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))

/** the tray's material, the shop's toon over its baked colour, made once (the same however often it's put in again) */
let trayMat: THREE.MeshToonMaterial | null = null
const trayToon = (src: THREE.MeshStandardMaterial) => {
  if (trayMat) return trayMat
  trayMat = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
  trayMat.name = 'SetTray'
  // (shown only once a set's packed, mid-evening: its program linked with the shop's as it loads (CLAUDE.md's rule 7))
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), trayMat)
  w.castShadow = true
  w.receiveShadow = true
  warmLater(w)
  return trayMat
}
/** the lids' clear plastic, one for all of them: a little white, the light's shine on it; see-through as a material's opacity, never
 * transmission (CLAUDE.md's rule 5), its depth unwritten (what's under it drawn whole) */
const LID_MAT = new THREE.MeshStandardMaterial({ color: '#f1f5f7', transparent: true, opacity: 0.26, roughness: 0.12, metalness: 0, depthWrite: false })
LID_MAT.name = 'SetLid'
warmLater(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), LID_MAT))
/** hit by the pointer's ray only while it's drawn (as the cedar boxes': three's ray goes through what's hidden) */
function raycastShown(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]) {
  for (let q: THREE.Object3D | null = this; q; q = q.parent) if (!q.visible) return
  THREE.Mesh.prototype.raycast.call(this, ray, hits)
}
const SAYS = nameOver(SET_SAYS.title, SET_SAYS.hint)

type Slot = { g: THREE.Group; tray: THREE.Object3D; lid: THREE.Object3D; rice: THREE.Mesh; id: number; shutAt: number; snapped: boolean }
/** (each frame, nothing made: no closures) the set waiting at a tier, its box out (from its first piece on its way into it), not taken */
function setAt(tier: number): TakeoutOrder | undefined {
  for (const o of TAKEOUT.orders) if (o.set && !o.taken && !o.gone && o.tier === tier && (o.packed > 0 || !!o.opened)) return o
  return undefined
}
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0)

export const SetBoxes = memo(function SetBoxes({ at }: { at: () => THREE.Vector3 }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const root = useRef<THREE.Group>(null)
  const atRef = useRef(at)
  const food = useStoveFood()
  atRef.current = at
  const slots = useMemo(() => {
    const tray = gltf.scene.getObjectByName('dynamic_SetTray') as THREE.Mesh | undefined
    if (!tray) return null
    const mat = trayToon(tray.material as THREE.MeshStandardMaterial)
    // (their lines, one shape each for every tier's)
    const line = inkTogether([new THREE.Mesh(tray.geometry)], { width: BOX_INK, weld: true })
    const riceShape = setRiceOf(food.shape([['BentoSides', 0]]))
    const clearLine = clearInkShape((gltf.scene.getObjectByName('dynamic_SetLid') as THREE.Mesh).geometry)
    return Array.from({ length: BOX_TIERS }, (_, k): Slot => {
      const t = tray.clone(true)
      t.position.set(0, 0, 0)
      t.rotation.set(0, 0, 0)
      const lid = t.getObjectByName('dynamic_SetLid')!
      t.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        const clear = m === lid
        m.material = clear ? LID_MAT : mat
        m.castShadow = !clear
        m.receiveShadow = !clear
        m.raycast = raycastShown
      })
      if (line) t.add(line.clone())
      const rim = new THREE.Mesh(clearLine, clearInk(BOX_INK))
      rim.raycast = NO_RAY
      rim.userData.inked = true
      // (after the lid itself, over what's in it)
      rim.renderOrder = 1
      lid.add(rim)
      const rice = new THREE.Mesh(riceShape, food.mat)
      rice.name = 'set-rice'
      rice.receiveShadow = true
      rice.raycast = raycastShown
      rice.userData.inked = true
      rice.visible = false
      t.add(rice)
      const g = new THREE.Group()
      g.position.set(0, k * BOX_TIER, SET_Z)
      g.visible = false
      g.add(t)
      return { g, tray: t, lid, rice, id: -1, shutAt: -1, snapped: false }
    })
  }, [gltf, food])
  /** (the game's own clock for the lids: standing still with it paused) */
  const clock = useRef(0)
  // (dev: the slots and their clock, for tests/e2e's probe to stop the game at each beat of a lid pressed on)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __setBento: { slots, clock } })
  useFrame((_, dt) => {
    const r = root.current
    if (!slots || !r) return
    clock.current += Math.min(0.05, tick(dt))
    const now = clock.current
    let shown = false
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k], o = setAt(k)
      s.g.visible = !!o
      if (!o) { s.id = -1; continue }
      shown = true
      s.rice.visible = !!o.plan && plainRice(o.plan)
      // (a new one at this tier: its lid off till all its food's in; one found already full (the page put in again) shut as it is)
      if (s.id !== o.id) { s.id = o.id; s.shutAt = o.packed >= o.items ? -99 : -1; s.snapped = s.shutAt < -1 }
      if (s.shutAt === -1 && o.packed >= o.items) s.shutAt = now
      const t = s.shutAt === -1 ? -1 : s.shutAt === -99 ? 99 : now - s.shutAt
      s.lid.visible = t >= 0
      s.tray.scale.set(1, 1, 1)
      if (t < 0) continue
      // (down onto it, quicker as it comes, its back edge up; its front edge on the rim; then its back edge pushed down after it)
      const drop = easeIn(span(t, 0, LID.land))
      const tilt = t < LID.land ? TILT_FROM + (TILT_LAND - TILT_FROM) * drop : TILT_LAND * (1 - easeIn(span(t, LID.land, LID.seat)))
      s.lid.rotation.set(tilt, 0, 0)
      // (turned about its front edge: that stays where it lands)
      Q.setFromAxisAngle(X, tilt)
      V.copy(FRONT).applyQuaternion(Q)
      s.lid.position.set(0, LID_FROM * (1 - drop), 0).add(FRONT).sub(V)
      // (the snap, and the tray giving under the hand pressing it, and back)
      if (!s.snapped && t >= LID.seat) {
        s.snapped = true
        pulpBoxSound(s.g.getWorldPosition(V), 'snap')
      }
      const give = t > LID.seat && t < LID.done ? Math.sin((Math.PI * (t - LID.seat)) / (LID.done - LID.seat)) : 0
      s.tray.scale.set(1, 1 - 0.03 * give, 1)
    }
    // (where they stand asked only while one's shown: the serving counter's found a moment after, and may be moved in edit mode)
    r.visible = shown
    if (shown) r.position.copy(atRef.current())
  })
  if (!slots) return null
  return (
    <group ref={root} name="set-bentos" rotation-y={Math.atan2(ALONG.x, ALONG.z)} visible={false} {...SAYS}>
      {slots.map((s, i) => <primitive key={i} object={s.g} />)}
    </group>
  )
}, () => true)
