import type * as THREE from 'three'

/**
 * A callback put into a scene's (or any object's) onBeforeRender / onAfterRender beside the others there (item 1768, from 1762's front door
 * that would not open). Each user had chained itself in by hand (`const was = scene.onBeforeRender; scene.onBeforeRender = function () {
 * was(); mine() }`) and undone it with `scene.onBeforeRender = was`: right only when they come off in the reverse of the order they went in.
 * One taken off out of turn (a hot update of app/sceneParts or the boss, his figure made again, the lamps' copies put away and back) put back
 * the chain as it was when it went in, and everything chained in after it was gone with it: the genkan door's own pass (who wants it open,
 * its leaves where a hand has them) among them, the door no longer opening to a click, the hearth's guard and the blob shadows off too.
 * Here the link stays in the chain: taken off while it's the last one in, the one before it is put back; taken off out of turn, it's left in
 * as a pass-through (dead, never called again), the ones after it kept.
 *
 * `first`: this one's callback before those already in (as app/sceneParts' shadow pacer and the boss's eye fold had it), else after them.
 */
export type RenderHook = THREE.Object3D['onBeforeRender']

export function hookRender(on: THREE.Object3D, key: 'onBeforeRender' | 'onAfterRender', fn: RenderHook, first = false): () => void {
  const link = { was: on[key], live: true }
  const mine: RenderHook = function (this: THREE.Object3D, ...args) {
    if (first && link.live) fn.apply(this, args)
    link.was.apply(this, args)
    if (!first && link.live) fn.apply(this, args)
  }
  on[key] = mine
  return () => {
    if (!link.live) return
    link.live = false
    if (on[key] === mine) on[key] = link.was
  }
}
