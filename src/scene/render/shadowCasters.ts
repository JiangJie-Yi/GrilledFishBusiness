// (item 767) The shadows' maps drawn from a list of what casts, not by three walking the whole scene for each light. three's shadow map goes
// through every object shown, for every light drawn (its renderObject: each one's visibility, layers and kind asked, its children gone into),
// to find the few that cast: open with a crowd some 4,100 objects shown for 26 casting, about once a frame (the sun's map on one frame of three,
// the lamps' on another: app/sceneParts' ShadowPacer), some 1 ms a frame with the maps' own draws (tests/e2e/_shadowwalk767.mjs).
// So whatever's set to cast is kept as it's set (castShadow made an accessor on Object3D: its setter notes a mesh, line or points set to cast),
// and as it's put into a scene (castersIn, from materialNormalize's 'added': one made before this module set its own castShadow); and as a
// map's drawn, the scene three's handed is put by for a stand-in whose children are those of the list that cast now, shown all the way up
// to the scene, with nothing casting above them (it's gone into from there, as three would): three asks each of them all it asked before
// (shown, layers, cast, in the light's view) and draws them as it did. One found out of any scene is let go (found again as it's put back).
// `?casters=0`: three's own walk, as before; in development `__casters.off = true` the same, to draw a frame both ways
import * as THREE from 'three'

type Drawable = THREE.Object3D & { isMesh?: boolean; isLine?: boolean; isPoints?: boolean }
/** (kept on a key of the browser's, so a hot update of this file keeps the list its accessor fills) */
const KEY = Symbol.for('jgs-shadow-casters')
const G = globalThis as unknown as Record<symbol, Set<THREE.Object3D> | undefined>
/** every mesh, line or points set to cast and casting still (one found not casting is let go: it's noted again as it's set to cast), or
 * found casting as it was put in a scene; and one whose castShadow is its own, made before the accessor below, kept while it's in a scene */
const CASTERS: Set<THREE.Object3D> = (G[KEY] ??= new Set())
const drawable = (o: Drawable) => o.isMesh === true || o.isLine === true || o.isPoints === true
type Held = THREE.Object3D & { __cast?: boolean }
Object.defineProperty(THREE.Object3D.prototype, 'castShadow', {
  configurable: true,
  get(this: Held) { return this.__cast },
  set(this: Held, v: boolean) { this.__cast = v; if (v && drawable(this)) CASTERS.add(this) },
})
/** (those whose castShadow is their own: set so, they aren't heard of) */
const OWN = new WeakSet<THREE.Object3D>()
/** (what's put into a scene and all under it: one made before the accessor above, its castShadow its own, kept whether it casts or not) */
export function castersIn(o: THREE.Object3D) {
  if (!drawable(o)) return
  if (Object.prototype.hasOwnProperty.call(o, 'castShadow')) { OWN.add(o); CASTERS.add(o) } else if (o.castShadow) CASTERS.add(o)
}
/** (whether it's in a scene, any scene) */
const inAScene = (o: THREE.Object3D) => { let q = o; while (q.parent !== null) q = q.parent; return (q as THREE.Scene).isScene === true }

const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('casters') === '0'
/** (in development: `__casters.off = true` has three walk the whole scene again; `__casters.n` how many the list holds, `.drawn` how many it
 * handed three last) */
const STATE = { off: false, late: false, n: 0, drawn: 0 }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __casters: STATE })

/** the casters for a map of this scene: casting now, shown all the way up to it, nothing casting above them (they're gone into from it), in
 * `out`. One not casting let go (unless its castShadow is its own), and one out of any scene: found so on its way up, or, hidden, every
 * SWEEP-th time (exported for its test) */
const KEPT = new Set<THREE.Object3D>()
const SWEEP = 30
let sweeps = 0
export function castersOf(scene: THREE.Object3D, out: THREE.Object3D[]) {
  out.length = 0
  KEPT.clear()
  const sweep = ++sweeps % SWEEP === 0
  for (const c of CASTERS) {
    if (!c.castShadow) { if (!OWN.has(c) || (sweep && !inAScene(c))) CASTERS.delete(c); continue }
    let q = c.parent, top: THREE.Object3D = c, shown = c.visible !== false
    while (shown && q !== null) {
      if (q === scene) break
      if (q.visible === false) { shown = false; break }
      top = q
      q = q.parent
    }
    if (!shown) { if (sweep && !inAScene(c)) CASTERS.delete(c); continue }
    if (q === null) { if (!(top as THREE.Scene).isScene) CASTERS.delete(c); continue }
    KEPT.add(c)
    out.push(c)
  }
  let n = 0
  for (let i = 0; i < out.length; i++) {
    const c = out[i]
    let under = false
    for (let q = c.parent; q !== null && q !== scene; q = q.parent) if (KEPT.has(q)) { under = true; break }
    if (!under) out[n++] = c
  }
  out.length = n
  return out
}

type MapsRender = THREE.WebGLShadowMap & { render: (lights: THREE.Light[], scene: THREE.Object3D, camera: THREE.Camera) => void }

/**
 * (item 1838) The maps drawn under the frame number of the view they're drawn for. three sends what moves to the card (a figure's bones, an
 * instanced mesh's places, a changed shape) once for each number of its own count of renders, and moves the count on between looking over the
 * view and drawing the maps: whatever the maps had just been through was taken for sent already at the next frame's look too. With a map drawn on
 * two frames of three (app/sceneParts' ShadowPacer) everyone was drawn one frame in three as they'd stood the frame before, a small judder in every
 * step, and worked out twice in another. So the count's put back for the maps and on again after: each once a frame, every frame. (Development:
 * `__casters.late = true`, as three has it)
 */
export function shadowsInFrame(r: THREE.WebGLRenderer) {
  const sm = r.shadowMap as MapsRender, count = r.info.render, render = sm.render
  sm.render = function (this: unknown, lights: THREE.Light[], scene: THREE.Object3D, camera: THREE.Camera) {
    if (STATE.late) return render.call(this, lights, scene, camera)
    count.frame--
    try { return render.call(this, lights, scene, camera) } finally { count.frame++ }
  }
}

/** the shadow map's renders given the stand-in (see above) */
export function castersOnly(r: THREE.WebGLRenderer) {
  if (OFF) return
  const sm = r.shadowMap as MapsRender
  const render = sm.render
  let real: THREE.Object3D | null = null
  const all = new THREE.Layers()
  all.enableAll()
  // (a parent of the casters for three's walk, and the scene's own traverse for what else three asks of it: a change of the maps' kind)
  const stand = { visible: true, layers: all, children: [] as THREE.Object3D[], traverse: (f: (o: THREE.Object3D) => void) => real?.traverse(f) }
  sm.render = function (this: unknown, lights: THREE.Light[], scene: THREE.Object3D, camera: THREE.Camera) {
    if (STATE.off || sm.enabled === false || (sm.autoUpdate === false && sm.needsUpdate === false) || lights.length === 0) return render.call(this, lights, scene, camera)
    real = scene
    castersOf(scene, stand.children)
    if (import.meta.env.DEV) { STATE.n = CASTERS.size; STATE.drawn = stand.children.length }
    try { return render.call(this, lights, stand as unknown as THREE.Object3D, camera) } finally { real = null; stand.children.length = 0 }
  }
}
