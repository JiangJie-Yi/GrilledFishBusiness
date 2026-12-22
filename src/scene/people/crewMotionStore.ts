// The motions in play (item 1828): the shop's own (game/staff/crewMotions), each with the changes made to it in developer mode's motion editor in
// its place, kept in the browser. And the acting put on a figure.
import type * as THREE from 'three'
import { readMotion, type Acting, type Motion } from '@/game/staff/acting'
import { CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'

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
/** the acting `a` laid over a figure as it's been posed this frame (its pose made afresh every frame, so this never adds up): the whole of it,
 * its waist (none on the owner's: his body has it), its hands (`handR` the one to its +x) */
export function layActing(a: Acting, body: THREE.Object3D, waist: Part, handR: Part, handL: Part) {
  body.position.y += a.up * TALL
  body.rotation.x += a.nod
  body.rotation.z -= a.sway
  body.rotation.y += a.turn
  const wide = 1 + a.squash * 0.5
  body.scale.set(body.scale.x * wide, body.scale.y * (1 - a.squash), body.scale.z * wide)
  if (waist) { waist.rotation.x += a.bend; waist.rotation.y += a.twist } else { body.rotation.x += a.bend * 0.6; body.rotation.y += a.twist * 0.7 }
  if (handR) { handR.position.x += a.rx; handR.position.y += a.ry; handR.position.z += a.rz; handR.rotation.x -= a.rw }
  if (handL) { handL.position.x -= a.lx; handL.position.y += a.ly; handL.position.z += a.lz; handL.rotation.x -= a.lw }
}
