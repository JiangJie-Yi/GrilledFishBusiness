// (item 1947, the owner's 「被咬的感覺可以更真實、自然」) What a customer has in their tips of their rice or of a dish from the stove (what's off the fire: roasting/morsel): a
// lump of the rice, the very slice or the very chips that were on the plate (kitchen/dishEaten's), up from where they lay as the tips close on them and gone in as
// the teeth meet; a big one in two bites, its bitten face showing between them; a hand roll in the hand. One mesh each, one draw while it's in the air.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { LAST_K, MEALS, PICK_K, TEETH_K, handDish, secondBite, type Meal } from '@/game/guests/meal'
import { TIPS, TIP_Y, type Tips } from '@/scene/people/tips'
import { DISH_SCALE, SERVED_FOOD, courseNow, gonOf, riceBite, type Mouthful } from '@/shops/grill/kitchen/dishEaten'

/** where each bowl and each dish at the places stands (its foot, the bar's frame) and how it's turned, by its key: GuestBar3D lays them out */
export type OnTable = { key: string; at: THREE.Vector3; yaw?: number }
export const TABLE_AT = keep(import.meta.hot, 'TABLE_AT', new Map<string, OnTable>())
export function setTable(...all: readonly (readonly OnTable[])[]) {
  TABLE_AT.clear()
  for (const list of all) for (const x of list) TABLE_AT.set(x.key, x)
}

type Held = { hold: THREE.Group; mesh: THREE.Mesh; no: number; of: Mouthful | null; q0: THREE.Quaternion; p0: THREE.Vector3; at: THREE.Vector3; up: THREE.Quaternion; seen: boolean }
const HELD = keep(import.meta.hot, 'SIDE_BITES', new Map<number, Held>())
const NONE = new THREE.BufferGeometry()

/** the mouthful of their rice or of their dish `i` they're at, or go to next */
export function mouthfulOf(m: Meal, act: 'rice' | 'side', i: number): Mouthful | null {
  if (act === 'rice') return riceBite()
  const id = m.ids[i], c = id === undefined ? null : courseNow(id)
  // (one had already as their teeth met on it is counted: still the one in the tips)
  return c?.bites[Math.min(c.bites.length - 1, Math.max(0, gonOf(id!, m.sides[i] ?? 1) - (m.of === 'side' && m.dish === i && m.k >= TEETH_K ? 1 : 0)))] ?? null
}

/** how much of a mouthful the way into the tips takes; the most of it that's between the sticks (metres of its own) */
const INTO = 0.1, GRASP = 0.05
/** in the hand: which way its long way goes (the mitten's frame: up, and a little back to the lips), and its middle's place from where its foot's held */
const HAND_UP = new THREE.Vector3(0, 0.94, -0.34).normalize(), HAND_AT = new THREE.Vector3(0.002, 0.03, 0.03), HAND_FOOT = 0.012
const HAND_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), HAND_UP), LEVEL = new THREE.Quaternion()
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)

/** where a dish's own point `v` is in the bar's frame, with its foot at `on` */
export const onDish = (v: THREE.Vector3, on: { at: THREE.Vector3; yaw?: number }, out: THREE.Vector3) => out.copy(v).multiplyScalar(DISH_SCALE).applyAxisAngle(Y, (on.yaw ?? 0) + Math.PI).add(on.at)

const ss = THREE.MathUtils.smoothstep
/** a frame of all of them, after the meals' own (guestbar/eating), in the bar's `frame` */
export function sideBitesFrame(frame: THREE.Object3D | null) {
  for (const h of HELD.values()) h.seen = false
  if (frame) for (const [id, m] of MEALS) {
    if (m.of !== 'rice' && m.of !== 'side') continue
    if (m.k < PICK_K) continue
    const tips = TIPS.get(id), hand = m.of === 'side' && handDish(m.ids[m.dish])
    if (!tips || (!hand && tips.chop.scale.x < 0.5)) continue
    let h = HELD.get(id)
    if (!h) {
      h = { hold: new THREE.Group(), mesh: new THREE.Mesh(NONE), no: -1, of: null, q0: new THREE.Quaternion(), p0: new THREE.Vector3(), at: new THREE.Vector3(), up: new THREE.Quaternion(), seen: true }
      h.hold.userData.morsel = true
      h.hold.name = 'morsel'
      h.mesh.frustumCulled = false
      h.mesh.raycast = () => {}
      h.hold.add(h.mesh)
      HELD.set(id, h)
    }
    h.seen = true
    if (h.no !== m.no) pick(h, m, tips, hand, frame)
    const b = h.of, end = secondBite(m) ? LAST_K : TEETH_K
    h.hold.visible = !!b && m.k < end
    if (!b) continue
    const geo = m.k >= TEETH_K && b.bitten ? b.bitten : b.held
    if (h.mesh.geometry !== geo) h.mesh.geometry = geo
    const e = ss(m.k, PICK_K, PICK_K + INTO)
    h.hold.position.copy(h.p0).lerp(h.at, e)
    h.hold.quaternion.copy(h.q0).slerp(h.up, e)
  }
  for (const [id, h] of HELD) if (!h.seen) { h.hold.visible = false; h.no = -1; if (!MEALS.has(id)) { h.hold.removeFromParent(); HELD.delete(id) } }
}
/** closed on it: from where it lies, as it lies there, to how it's held */
function pick(h: Held, m: Meal, tips: Tips, hand: boolean, frame: THREE.Object3D) {
  h.no = m.no
  const act = m.of as 'rice' | 'side', on = act === 'side' ? tips : null, to = hand ? tips.hand : tips.chop
  h.of = mouthfulOf(m, act, m.dish)
  const b = h.of, food = SERVED_FOOD.food
  if (!b || !food) return
  h.mesh.material = food.mat
  if (h.hold.parent !== to) to.add(h.hold)
  to.updateWorldMatrix(true, false)
  // (as big as it was there, against the figure's own measure)
  const big = (frame.matrixWorld.getMaxScaleOnAxis() * DISH_SCALE) / to.matrixWorld.getMaxScaleOnAxis(), long = b.long * big
  h.hold.scale.setScalar(big)
  if (hand) { h.up.copy(HAND_Q); h.at.copy(HAND_AT).addScaledVector(HAND_UP, long / 2 - HAND_FOOT) }
  else { h.up.copy(LEVEL); h.at.set(0, TIP_Y - Math.min(GRASP * big, long * 0.46) + long / 2, 0) }
  const at = TABLE_AT.get(dishKey(tips, m))
  if (on && at) {
    // (its held frame to the dish's, the dish's to the bar's, that to theirs)
    onDish(b.at, at, P)
    Q.setFromAxisAngle(Y, (at.yaw ?? 0) + Math.PI).multiply(b.turn)
    M.compose(P, Q, S.setScalar(DISH_SCALE)).premultiply(frame.matrixWorld)
    M2.copy(to.matrixWorld).invert().multiply(M).decompose(h.p0, h.q0, S)
  } else { h.p0.copy(h.at); h.q0.copy(h.up) }
  aimAt(tips, b, big, hand)
}
/** how wide it is between the tips, and how far past them it's bitten; in the hand, where on it */
export function aimAt(tips: Tips, b: Mouthful, big: number, hand: boolean) {
  const long = b.long * big
  tips.wide = hand ? 0 : b.wide * big
  if (hand) tips.lip.copy(HAND_AT).addScaledVector(HAND_UP, (b.bitten ? long * 0.72 : long * 0.8) - HAND_FOOT)
  else tips.past = Math.max(-0.012, long * (b.bitten ? 0.62 : 0.5) - Math.min(GRASP * big, long * 0.46))
}
const dishKey = (tips: Tips, m: Meal) => (m.of === 'side' ? `dish:${tips.seat}:${m.dish}` : '')
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __sideBites: HELD })
