import { memo, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { IDLE_RELEASED, idleRelease } from './gpuSweep'
import { PRE_UPLOADED, preUpload } from './preUpload'
import { paceFirstDraws, type FirstDraws } from './firstDraws'
import { paintNow } from './paintAhead'
import { capTexture } from './textureCap'
import { forgetPools, poolTemplates } from './picturePool'
import { behindRoomTemplates } from './behindRoom'
import { forgetTogether, togetherTemplates } from './drawTogether'
import { forgetKept, keptRoomTemplates } from './keptRoom'
import { QUALITY } from './quality'
import type * as THREE from 'three'
import { hookRender } from '@/scene/kit/sceneHook'
import { holdVeil, shopGone, shopIn, WHOLE_SHOP } from './Later'

/**
 * Shader programs linked while the page loads, not the first time each thing is drawn. A dish's food (once it's ordered), the first
 * customer, the coins in the drawer, the coal in the fire: each, the first time it showed, stopped the picture for a tenth of a second to
 * over half a second while its program was linked (ANGLE turns each into Direct3D's on the spot). Once the whole shop is in (every stage
 * mounted), every material in it, the hidden ones too, is compiled, and so is each template warmLater() was given (what
 * things made only later are copied from); the loading veil waits till they're ready. The programs are kept as long as their materials
 * are: the ones the later things use.
 */
const later = new Set<THREE.Object3D>()
/** those of them given as the page's own code ran, before there was a 3D view (`viewed`): wanted again by one made anew */
const standing: THREE.Object3D[] = []
let viewed = false
/** once the page's compiling is done: compiles what's given it straight away (a template that came after) */
let warmNow: ((o: THREE.Object3D) => void) | null = null
/** (item 652, the Optimization window's) whether the warming's done (its programs, its shadows; the loading's veil let go), and those
 * waiting for it: work of their own that's not to be laid over the loading's paced first frames */
const WARMED = { done: false, waiting: new Set<(templates: readonly THREE.Object3D[]) => void>() }
/** `f` once the warming's done (at once if it is); what it gives back calls it off. It's given the templates of what's made only later
 * (warmLater's; item 1792), for a picture of its own to have their programs made for it too (asked after they're let go of: none) */
export function whenWarm(f: (templates: readonly THREE.Object3D[]) => void): () => void {
  if (WARMED.done) { f([]); return () => {} }
  WARMED.waiting.add(f)
  return () => { WARMED.waiting.delete(f) }
}
/** a template of things made only later (copies of it, on its materials), to compile with the scene while the page loads */
export function warmLater(o: THREE.Object3D) {
  if (!viewed) standing.push(o)
  if (warmNow) warmNow(o)
  else later.add(o)
}

/** a material whose customProgramCacheKey isn't a function (given a string, or not a material at all) stops three's compile with
 * "material.customProgramCacheKey is not a function": compile goes through the hidden meshes too, so one there held the loading veil
 * for good. Such a one is put back to three's own key (or none) and named in the console, so where it was set can be found. */
function mendKeys(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.material) return
    for (const x of ([] as THREE.Material[]).concat(m.material)) {
      if (!x || typeof x.customProgramCacheKey === 'function') continue
      console.warn(`[prewarm] ${o.name || o.type}: material "${x.name}" (${x.type}) had a customProgramCacheKey that isn't a function:`, x.customProgramCacheKey)
      delete (x as { customProgramCacheKey?: unknown }).customProgramCacheKey
      if (typeof x.customProgramCacheKey !== 'function') x.customProgramCacheKey = () => ''
    }
  })
}

/** compiles what it's given, a throw (a material three can't take) caught here: it mustn't keep the veil down */
function compileSafe(gl: THREE.WebGLRenderer, o: THREE.Object3D, camera: THREE.Camera, scene?: THREE.Scene) {
  try {
    mendKeys(o)
    return gl.compileAsync(o, camera, scene ?? null).catch((e) => { console.error('[prewarm]', e) })
  } catch (e) {
    console.error('[prewarm]', e)
    return Promise.resolve()
  }
}

/**
 * Every program the renderer has linked kept for good (item 565: the slowdowns past midnight): three lets a program go the moment the last
 * material drawn with it is disposed (a customer gone, the coal bed made again, a piece's copy let go), and the next thing drawn with the
 * same settings links it again, a stop of a tenth to a quarter of a second (the menu's tags 180 ms, the coal 130, the freezer's goods
 * 260, measured past midnight with the clock moved on: the programs 65, then 63 as two were let go, then 66 as they were made again). A
 * program's taken once more as it's seen, so it's never at nought; there are some seventy of them, a few kilobytes of the GPU's each.
 */
function keepPrograms(gl: THREE.WebGLRenderer) {
  const kept = new WeakSet<object>()
  const keep = () => {
    for (const p of (gl.info.programs ?? []) as unknown as ({ usedTimes: number } & object)[]) {
      if (kept.has(p)) continue
      kept.add(p)
      p.usedTimes++
    }
  }
  keep()
  const t = window.setInterval(keep, 500)
  return () => window.clearInterval(t)
}

/**
 * The shadows' programs for a figure bent by bones and for a mesh drawn as instances made now, with the room's lights all in (item 589,
 * fixed rule 7): each is made only as the first such thing is drawn into the shadows' picture, and three makes a program apart for every
 * count of lights, so one made in the first frames (StaffWarm, the lights not all in yet) wasn't the one needed: the Tester's count found a
 * shadow program made two to three minutes into business, once a skinned body, once an instanced mesh (a customer, the seats' bowls…).
 * Every one of them in view made to cast a shadow, wherever the shadows' camera looks, for a few frames under the loading veil, then as they
 * were. (item 1833: WARM_FRAMES of them, one round of ShadowPacer's three (the sun's picture, the other lamps', none) and one to spare; twelve
 * while the first round was still drawn with three's own depth material, before each was given its kind's (materialNormalize's OWN_DEPTH) as
 * it's met: a third of a second here, over a second on a weak laptop, for nothing; frames drawn, not those left out for a picture come late
 * to be sent first (firstDraws), WARM_MOST in all, so the veil's never kept)
 * `once`: what's there only for its program, for things made later: in the scene for those frames, so that it's been drawn with (ANGLE makes a
 * program's part for what it's drawn with the first time it's drawn: made ready, the picture still stopped at the first thing drawn with it).
 * `figures`: those bent by bones that were in the scene as the programs were asked for: one gone again since (StaffWarm's, there for forty frames
 * to be drawn, and none were while the programs were made) stands in it for those frames too.
 */
const WARM_FRAMES = 4, WARM_MOST = 120
export function warmShadows(scene: THREE.Object3D, once: readonly THREE.Object3D[] = [], figures: readonly THREE.Object3D[] = []): Promise<void> {
  const back = new Set<THREE.Object3D>()
  for (const f of figures) { let top = f; while (top.parent) top = top.parent; if (top !== scene) back.add(top) }
  for (const o of back) scene.add(o)
  const was: [THREE.Object3D, boolean, boolean][] = []
  scene.traverseVisible((o) => {
    if (!(o as THREE.SkinnedMesh).isSkinnedMesh && !(o as THREE.InstancedMesh).isInstancedMesh) return
    was.push([o, o.castShadow, o.frustumCulled])
    o.castShadow = true
    o.frustumCulled = false
  })
  for (const o of once) { o.frustumCulled = false; o.userData.noWorld = true; scene.add(o) }
  return new Promise((done) => {
    let n = 0, drawn = 0
    const unhook = hookRender(scene, 'onAfterRender', (r) => { if (r.getRenderTarget() === null) drawn++ })
    const f = () => {
      if (drawn < WARM_FRAMES && ++n < WARM_MOST) { requestAnimationFrame(f); return }
      unhook()
      for (const [o, cast, culled] of was) { o.castShadow = cast; o.frustumCulled = culled }
      // (one put in a place of its own again meanwhile stays there)
      for (const o of [...once, ...back]) if (o.parent === scene) o.removeFromParent()
      done()
    }
    requestAnimationFrame(f)
  })
}

/** how many rounds of programs at the most: the whole shop's as its last stage comes in, then what's come in meanwhile's */
const ROUNDS = 3
/** the longest the pictures in view are waited for (ms): they go up one after another and come to an end; the veil's never kept all the same */
const SENT_MOST = 20000

/** whether anything in the scene, hidden or not, wears a material not `known` that no program's been asked for; all of them are known after */
function unmade(gl: THREE.WebGLRenderer, scene: THREE.Object3D, known: WeakSet<THREE.Material>) {
  let some = false
  scene.traverse((o) => {
    const d = o as THREE.Mesh & { isLine?: boolean; isPoints?: boolean; isSprite?: boolean }
    if (!d.material || !(d.isMesh || d.isLine || d.isPoints || d.isSprite)) return
    for (const m of Array.isArray(d.material) ? d.material : [d.material]) {
      if (known.has(m)) continue
      known.add(m)
      if ((gl.properties.get(m) as { programs?: unknown }).programs === undefined) some = true
    }
  })
  return some
}

/**
 * The shop made ready to be shown, from the moment its last stage is in (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」): every
 * program there will be asked for at once, while the pictures in view are still on their way to the graphics card; the first frames drawn only
 * once both are there, with all of it. (It began as the shop's whole first picture had been drawn, which had waited for the pictures and
 * for the programs of what's in view, one after the other.) What's come in meanwhile has its programs made too, hidden or not, before the veil's
 * let go.
 * `state.making`: nothing's to be drawn just now, a round of programs being made or the shop not all in yet (firstDraws' `busy`); `made`: the
 * first round's are.
 */
export async function warmAll(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, first: Pick<FirstDraws, 'waiting'>, state: { making: boolean }, made: () => void) {
  const known = new WeakSet<THREE.Material>()
  const now = (o: THREE.Object3D) => { void compileSafe(gl, o, camera, scene) }
  // (a template given while they're being made: made there and then, and kept with the rest till they are)
  warmNow = (o) => { later.add(o); now(o) }
  // (what's painted only as it's first wanted painted meanwhile (paintAhead), and sent up where there's room for it to wait there)
  const send = QUALITY.tier === 'high' ? (t: THREE.Texture) => { capTexture(t); gl.initTexture(t) } : undefined
  const figures: THREE.Object3D[] = []
  scene.traverseVisible((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) figures.push(o) })
  for (let round = 0; round < ROUNDS; round++) {
    // (one more template for each kind of the pools the room's merge will draw its pieces from (scene/render/picturePool): their programs made
    // here with the rest, never with the shop open; one for each kind of what's drawn by itself, for all of a kind to go out together
    // (scene/render/drawTogether); what's cut out by its picture, its shape alone (scene/render/keptRoom); and the plain shapes by which what's
    // behind the room is asked about (scene/render/behindRoom))
    const once = [...poolTemplates(scene), ...togetherTemplates(scene), ...keptRoomTemplates(scene), ...(round ? [] : behindRoomTemplates())]
    if (round && !once.length && !unmade(gl, scene, known)) break
    state.making = true
    const t0 = performance.now(), templates = round ? once : [...later, ...once]
    const linked = Promise.all([compileSafe(gl, scene, camera), ...templates.map((o) => compileSafe(gl, o, camera, scene)), paintNow(send)])
    // (all that's in there now asked for: what comes in while they're linked is told by not being known)
    unmade(gl, scene, known)
    await linked
    if (import.meta.env.DEV) console.info(`[prewarm] ${Math.round(performance.now() - t0)} ms, ${templates.length} templates, ${gl.info.programs?.length ?? '?'} programs`)
    if (!round) { made(); later.clear(); warmNow = now }
    // (and the pictures in view all sent)
    const s0 = performance.now()
    while (first.waiting(camera) && performance.now() - s0 < SENT_MOST) await new Promise<unknown>((r) => requestAnimationFrame(r))
    state.making = false
    // (and the shadows' programs for the skinned and the instanced, the lights all in)
    await warmShadows(scene, once, figures)
  }
}

// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const Prewarm = memo(function Prewarm() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    viewed = true
    const release = holdVeil('prewarm')
    // (item 594: till the rest's made, a frame's programs compiled and pictures sent before it's drawn, not in it; item 1833: and none drawn
    // before the shop's all in, nobody to see it: its programs were asked for three times over, the first part's, then the next's)
    const state = { making: WHOLE_SHOP }, first = paceFirstDraws(gl, scene, () => state.making)
    const unkeep = keepPrograms(gl)
    // (item 566: what's hidden a while let go of on the GPU, put back as it's drawn again)
    // (`?idle=0`: not, to measure against)
    const unidle = new URLSearchParams(location.search).get('idle') === '0' ? () => {} : idleRelease(scene)
    if (import.meta.env.DEV) (window as unknown as { __idle?: typeof IDLE_RELEASED }).__idle = IDLE_RELEASED
    let started = false
    let unupload = () => {}
    const tick = window.setInterval(() => {
      if (started || !shopIn()) return
      started = true
      window.clearInterval(tick)
      let had: THREE.Object3D[] = []
      warmAll(gl, scene, camera, first, state, () => {
        had = [...later]
        // (item 571: and the pictures not on the card yet sent while it's idle, the templates' too)
        if (QUALITY.tier === 'high' && new URLSearchParams(location.search).get('upload') !== '0') unupload = preUpload(gl, scene, had)
        if (import.meta.env.DEV) (window as unknown as { __preUpload?: typeof PRE_UPLOADED }).__preUpload = PRE_UPLOADED
      })
        .catch((e) => { console.error('[prewarm]', e) })
        .finally(() => {
          first.stop(); release()
          WARMED.done = true
          // (each on its own: one that throws doesn't keep the rest from theirs (the Optimization window's))
          for (const f of [...WARMED.waiting]) { try { f(had) } catch (e) { console.error('[prewarm] whenWarm', e) } }
          WARMED.waiting.clear()
        })
    }, 16)
    return () => {
      window.clearInterval(tick); first.stop(); release(); warmNow = null; unkeep(); unidle(); unupload()
      // (the 3D view taken down (the window made as small as a phone's), its programs with it: all of it afresh as it's put up again)
      WARMED.done = false; shopGone(); forgetPools(); forgetTogether(); forgetKept()
      for (const o of standing) later.add(o)
    }
  }, [gl, scene, camera])
  return null
})
