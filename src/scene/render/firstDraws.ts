import type * as THREE from 'three'
import { capTexture } from './textureCap'

/**
 * The shop's first frames drawn only once what they need is ready, not made in the frame (item 594, the Origin window's find: as the page
 * loaded, one task held the main thread 4.4 to 5.4 s: the first frame that drew the shop linked every one of its programs on the spot (1.8 s
 * of it) and sent every picture up (1.0 s), the rest the GPU's own wait; the loading veil's count and fish stood still, nothing else could
 * run). While the page loads (till Prewarm has made the rest), each frame looks first at what's in view:
 *   - a material never compiled: the scene compiled with compileAsync (the browser links the programs off the main thread where it can,
 *     KHR_parallel_shader_compile), and the frame skipped till it's done;
 *   - pictures not on the card yet: sent a few milliseconds' worth (within the cap, as at their first draw), and the frame skipped;
 *   - else drawn as ever.
 * The frames skipped are under the loading veil; between them the page's own work (the veil's count, its fish) goes on.
 * A frame skipped still has the scene's places worked out, as drawing it would have (item 595, the owner's 「注意竹筷子」: the bar's
 * chopsticks are laid where their pieces stand in their first frames, and laid then with the pieces' places not yet worked out, the
 * counters' own place and turn left out of them, they lay in a row across the cook table and the hearth: skipped().
 *
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」) The pictures were a third of the wait after the last file had come: 1.7 s of
 * sending spread over some two hundred frames, 8 ms of each, every one of which first went through the whole scene for what was left (0.6 s)
 * and then sat idle till the screen's next. Now the scene's gone through once for a list, the list sent over as many frames as it takes, and
 * the scene looked at again before it's drawn; a frame's share is three times as large (the veil's count and fish still go on at some 30 a
 * second), and pictures go up while the programs are being linked, which the page only waits for.
 * And nothing's drawn, though it could be, while Prewarm makes the last of the programs (`busy`): nobody sees it under the veil, and the page and
 * the graphics process have those and the pictures to see to.
 */
const BUDGET_MS = 24
/** the list is made anew this often all the same: a picture whose thing has gone meanwhile (put in a sheet with others, painted again) isn't
 * sent for nothing */
const LOOK_MS = 250

type Mat = THREE.Material & Record<string, unknown>
function texturesOf(m: Mat, into: THREE.Texture[]) {
  for (const k in m) { const v = m[k] as THREE.Texture; if (v?.isTexture) into.push(v) }
  const u = (m as unknown as THREE.ShaderMaterial).uniforms
  if (u) for (const k in u) { const v = u[k]?.value as THREE.Texture; if (v?.isTexture) into.push(v) }
}
function waiting(gl: THREE.WebGLRenderer, t: THREE.Texture) {
  if (t.isRenderTargetTexture || t.version === 0) return false
  const im = t.image as { width?: number; complete?: boolean; readyState?: number } | undefined
  if (!im || (im as HTMLVideoElement).readyState !== undefined || im.complete === false || !(im.width ?? 1)) return false
  return (gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture === undefined
}

/** a frame not drawn: its places worked out all the same, the scene's and the camera's, as the renderer does first thing as it draws (the
 * Optimization window's: else what's worked out from where the camera is, a sign turned to it, a sound by how far, read it as it was) */
function skipped(scene: THREE.Object3D, camera: THREE.Camera) {
  if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld()
  if (camera.parent === null && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld()
}

export interface FirstDraws {
  /** the renderer drawing every frame as ever again */
  stop: () => void
  /** whether there's a picture in view still to be sent, or a program being linked (looked over again if none's known of) */
  waiting: (camera: THREE.Camera) => boolean
}
/** starts pacing the renderer's frames; `busy`: Prewarm at a round of programs of its own just now */
export function paceFirstDraws(gl: THREE.WebGLRenderer, main: THREE.Object3D, busy: () => boolean = () => false): FirstDraws {
  const render = gl.render.bind(gl)
  /** how many rounds of programs are being linked */
  let compiling = 0
  let stopped = false
  // (never stuck: a material compileAsync gives no program to is drawn anyway after three tries, a picture's sent only once)
  let tries = 0
  const tried = new WeakSet<THREE.Texture>()
  /** the pictures found the last time the scene was gone through, and how many of them have been sent */
  let list: THREE.Texture[] = []
  let sent = 0
  let lookedAt = -Infinity
  /** goes through what's in view: its pictures listed, its programs asked for if any's missing */
  const look = (scene: THREE.Object3D, camera: THREE.Camera) => {
    let fresh = false
    const pics: THREE.Texture[] = []
    scene.traverseVisible((o) => {
      const mat = (o as THREE.Mesh).material as Mat | Mat[] | undefined
      if (!mat) return
      for (const m of Array.isArray(mat) ? mat : [mat]) {
        if (!fresh && (gl.properties.get(m) as { programs?: unknown }).programs === undefined) fresh = true
        texturesOf(m, pics)
      }
    })
    sent = 0
    list = pics.filter((t) => !tried.has(t) && waiting(gl, t))
    if (!fresh) tries = 0
    // (what's come in since Prewarm asked for everything's: once it's done with that)
    if (!fresh || tries >= 3 || busy()) return
    tries++
    compiling++
    gl.compileAsync(scene, camera).catch(() => undefined).finally(() => { compiling-- })
  }
  gl.render = (scene, camera) => {
    // (only the shop drawn on the screen: a picture drawn into a target of its own (the room's light from its studio, a sheet baked flat) is
    // drawn there and then, as it's asked for: skipped, the room's light was never made, and the shop came up cold and blue)
    if (stopped || scene !== main || gl.getRenderTarget() !== null) { render(scene, camera); return }
    const t0 = performance.now(), held = compiling > 0 || busy()
    // (drawn only in a frame that's looked and found nothing left, or sent what was: something may have come in since the last look. Held up by
    // programs, it's looked over again as a list's done and then every LOOK_MS)
    const looked = t0 - lookedAt > LOOK_MS || (sent >= list.length && (!held || list.length > 0))
    if (looked) { lookedAt = t0; look(scene, camera) }
    while (sent < list.length && performance.now() - t0 < BUDGET_MS) {
      const t = list[sent++]
      if (tried.has(t) || !waiting(gl, t)) continue
      tried.add(t)
      capTexture(t)
      gl.initTexture(t)
    }
    if (!looked || compiling > 0 || busy() || sent < list.length) return skipped(scene, camera)
    render(scene, camera)
  }
  return {
    stop: () => { stopped = true; gl.render = render },
    waiting: (camera) => {
      if (compiling > 0 || sent < list.length) return true
      lookedAt = performance.now()
      look(main, camera)
      return compiling > 0 || list.length > 0
    },
  }
}
