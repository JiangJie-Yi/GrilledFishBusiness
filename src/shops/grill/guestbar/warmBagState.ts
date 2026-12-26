// The takeaways' warm bag's lid as it is just now (item 1952), and whose hands are on it: a click's, thrown open and shut; a server's, putting a paper bag in (./bagPut); whoever's at the
// counter's, taking one out (GuestBar3D, game/guests/bagGive). Each of them says so each frame (lidBy), and it's drawn where they have it in that very frame (warmGoes, after them all);
// let go of, it stays as they left it. The bag itself: ./warmBag; how its lid goes over and falls: game/guests/warmBag.
import * as THREE from 'three'
import type { WarmAt } from '@/game/guests/bagGive'
import { flapHangs, LID, lidOpens, lidShuts, type LidJob } from '@/game/guests/warmBag'
import { keep } from '@/game/system/hotKeep'
import { bagSound } from '@/shops/grill/sounds/bagSound'

export type WarmParts = { root: THREE.Object3D; lid: THREE.Object3D; flap: THREE.Object3D }
export const WARM_BAG = keep(import.meta.hot, 'WARM_BAG', {
  parts: null as WarmParts | null,
  /** thrown open, and how long since it was changed by a click (s) */
  open: false, t: 9,
  /** how far open its lid is, how its flap hangs from the lid and how fast it's swinging (radians); which of its sounds it's past */
  lid: 0, flap: 0, swing: 0, was: 'shut' as 'shut' | 'up' | 'back',
  /** who has it in hand (null: nobody), how far open they have it, and for how many frames more unless they say so again */
  by: null as string | null, held: 0, beat: 0,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __warmBag: WARM_BAG })

/** clicked: thrown open, or shut (not out of somebody's hands) */
export function warmClick() {
  if (WARM_BAG.by) return
  WARM_BAG.open = !WARM_BAG.open
  WARM_BAG.t = 0
}
/** `who`'s at it this frame, its lid so far open; `open`, how they'll leave it */
export function lidBy(who: string, lid: number, open: boolean) {
  const B = WARM_BAG
  B.by = who; B.held = lid; B.beat = 2; B.open = open; B.t = 9
}
/** somebody else is at it */
export const lidTaken = (who: string) => WARM_BAG.by !== null && WARM_BAG.by !== who
/** what of its lid's for whoever comes to it now: left open for the next one `waiting` for what's in it, shut again else */
export const lidJob = (waiting: boolean): LidJob => ({ opens: !WARM_BAG.open, shuts: !waiting })

const AT = new THREE.Vector3(), AHEAD = new THREE.Vector3()
/** where it stands in the till's frame (`root`, its counter's top so high), for the way out of it (bagGive); null, not drawn yet */
export function warmAt(root: THREE.Object3D, top: number, job: LidJob): WarmAt | null {
  const w = WARM_BAG.parts?.root
  if (!w) return null
  w.updateWorldMatrix(true, false)
  root.worldToLocal(w.getWorldPosition(AT))
  root.worldToLocal(AHEAD.set(0, 0, 1).applyMatrix4(w.matrixWorld)).sub(AT)
  return { ...job, at: [AT.x, AT.y - top, AT.z], turn: Math.atan2(AHEAD.x, AHEAD.z) }
}

/** the lid goes no faster than this after whoever has it (radians a second); the flap's spring: how stiff, how soon it's still */
const MOST = 14, STIFF = 500, STILL = 16
/** a frame of it, after everyone who may have had a hand on it */
export function warmGoes(dt: number) {
  const B = WARM_BAG, p = B.parts
  if (B.by && B.beat-- <= 0) B.by = null
  B.t += dt
  const to = B.by ? B.held : B.open ? lidOpens(B.t) : lidShuts(B.t), from = B.lid, hung = B.flap
  B.lid += Math.min(MOST * dt, Math.max(-MOST * dt, to - from))
  const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n
  for (let i = 0; i < n; i++) { B.swing += ((flapHangs(B.lid) - B.flap) * STIFF - B.swing * STILL) * h; B.flap += B.swing * h }
  // (shut down over its front: against it, not in through it)
  if (B.lid < 0.21 && B.flap > B.lid) { B.flap = B.lid; if (B.swing > 0) B.swing *= -0.25 }
  if (!p) return
  const says = (kind: 'rip' | 'flop' | 'shut') => { p.root.getWorldPosition(AT); bagSound(AT, kind) }
  if (B.was === 'shut' && B.lid > 0.1) { B.was = 'up'; says('rip') }
  else if (B.was === 'up' && B.lid > LID.back - 0.04) { B.was = 'back'; says('flop') }
  else if (B.was === 'up' && B.lid < 0.02) { B.was = 'shut'; says('shut') }
  else if (B.was === 'back' && B.lid < LID.back - 0.3) B.was = 'up'
  if (Math.abs(B.lid - from) > 1e-5 || Math.abs(B.flap - hung) > 1e-4) { p.lid.rotation.x = -B.lid; p.flap.rotation.x = B.flap }
}
