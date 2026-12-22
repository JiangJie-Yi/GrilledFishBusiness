// The motions in play (item 1828): the shop's own (game/staff/crewMotions), each with the changes made to it in developer mode's motion editor in
// its place, kept in the browser. And the acting put on a figure.
import * as THREE from 'three'
import { readMotion, type Acting, type Motion } from '@/game/staff/acting'
import { CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'
import { restPose } from '@/game/staff/moodAct'
import { headGive } from './moodPose'

const KEY = 'jgs-motions-1'
const changed = new Map<CrewMotionId, Motion>()
try {
  const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null
  if (kept) for (const id of Object.keys(CREW_MOTIONS) as CrewMotionId[]) { const m = readMotion(kept[id]); if (m) changed.set(id, m) }
} catch { /* (none kept, or nothing to be read of it: the shop's own) */ }
const subs = new Set<() => void>()
export const onMotions = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

/** the motion as it's played now */
export const motionOf = (id: CrewMotionId): Motion => changed.get(id) ?? CREW_MOTIONS[id]
export const motionChanged = (id: CrewMotionId) => changed.has(id)
/** every motion that's been changed, as they'd be written in game/staff/crewMotions */
export const changedMotions = (): Partial<Record<CrewMotionId, Motion>> => Object.fromEntries(changed)
/** a motion changed (null: put back to the shop's own) and played from the next frame; kept in the browser, or (`keep` false: a key still being
 * dragged) not yet */
export function setMotion(id: CrewMotionId, m: Motion | null, keep = true) {
  if (m) changed.set(id, m)
  else changed.delete(id)
  if (!keep) { subs.forEach((f) => f()); return }
  try {
    if (changed.size) localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(changed)))
    else localStorage.removeItem(KEY)
  } catch { /* (not kept past this page) */ }
  subs.forEach((f) => f())
}

type Part = THREE.Object3D | null | undefined
/** a figure's height in its own frame, `up`'s measure */
const TALL = 0.97
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), HEAD = restPose()
/** the acting `a` laid over a figure as it's been posed this frame (its pose made afresh every frame, so this never adds up): its body and its
 * waist (none on the owner's: his body has it); its hands (`handR` the one to its +x; `palm`, layHandActing's). Its head's layHeadActing's */
export function layActing(a: Acting, body: THREE.Object3D, waist: Part, handR: Part, handL: Part, palm: THREE.Vector3 | null = null) {
  layBodyActing(a, body, waist)
  if (handR) layHandActing(a, 1, handR, palm)
  if (handL) layHandActing(a, -1, handL, palm)
}
export function layBodyActing(a: Acting, body: THREE.Object3D, waist: Part) {
  layTrunkActing(a, body)
  layWaistActing(a, body, waist)
}
/** the whole of them; and what's bent and turned at the waist (its bone, or the whole of one without) */
export function layTrunkActing(a: Acting, body: THREE.Object3D) {
  body.position.y += a.up * TALL
  body.rotation.x += a.nod
  body.rotation.z -= a.sway
  body.rotation.y += a.turn
  const wide = 1 + a.squash * 0.5
  body.scale.set(body.scale.x * wide, body.scale.y * (1 - a.squash), body.scale.z * wide)
}
export function layWaistActing(a: Acting, body: THREE.Object3D, waist: Part) {
  if (waist) { waist.rotation.x += a.bend; waist.rotation.y += a.twist } else { body.rotation.x += a.bend * 0.6; body.rotation.y += a.twist * 0.7 }
}
/** a hand's (`side` 1 the +x one), `k` of it (0..1). `palm`: where the +x one's drawn, on a figure whose hands' parts turn at its feet (the owner's: its wrist tipped
 * there, the whole hand swung round by his feet with it) */
export function layHandActing(a: Acting, side: 1 | -1, hand: THREE.Object3D, palm: THREE.Vector3 | null = null, k = 1) {
  const r = side > 0, w = (r ? a.rw : a.lw) * k, p = hand.position
  p.x += side * (r ? a.rx : a.lx) * k
  p.y += (r ? a.ry : a.ly) * k
  p.z += (r ? a.rz : a.lz) * k
  if (!w) return
  if (!palm) { hand.rotation.x -= w; return }
  P0.set(palm.x * side, palm.y, palm.z).multiply(hand.scale)
  P1.copy(P0).applyQuaternion(hand.quaternion)
  hand.rotation.x -= w
  p.add(P1).sub(P0.applyQuaternion(hand.quaternion))
}
/** the head's own, about its neck (`neck`, in the figure's frame; null, where its part turns anyway, `up` that high up them), let down into the collar
 * as it tips (moodPose's headGive); `beside`, a part of its own that goes with it (the owner's moustache) */
export function layHeadActing(a: Acting, head: THREE.Object3D, neck: readonly number[] | null, up: number, beside: Part = null) {
  if (!a.hn && !a.ht && !a.hs) return
  HEAD.nod = a.hn; HEAD.shake = a.ht; HEAD.tip = a.hs
  const give = headGive(HEAD, up)
  Q.setFromEuler(E.set(a.hn, a.ht, -a.hs, 'YXZ'))
  for (let o: Part = head; o; o = o === head ? beside : null) {
    if (neck) o.position.set(o.position.x - neck[0], o.position.y - neck[1], o.position.z - neck[2]).applyQuaternion(Q).add(P0.set(neck[0], neck[1], neck[2]))
    o.position.add(give)
    o.quaternion.premultiply(Q)
  }
}
