import type * as THREE from 'three'
import { capTexture } from './textureCap'

/**
 * Pictures sent to the graphics card while the page is idle, not in the frame they're first drawn in (item 571, the Origin window's 577).
 * With the shop up, some 126 of its 574 pictures still weren't on the card (the fish's bodies at 1024, the vegetables, the coal, the miso
 * soup): each went up, its mipmaps made, in the middle of the frame something first showed it (the first fish on the grill, a shrine door
 * opened). Now, once the page's programs are made, every picture of every material in the scene (the hidden ones too) and of the templates
 * things are copied from is brought within the cap first (scene/textureCap, as it would be at its first draw) and uploaded, a few
 * milliseconds' worth at a time while the browser's idle (only when it is: no deadline that makes it run in a busy frame; a large picture
 * alone); and looked over again every ten seconds for what's come in since. On the high level only (the Tester window's measure, item 586:
 * all of them up early took 191 MB more of the card, +24%; a machine on medium or low shares its memory with the system, and that comes
 * first there, as the pictures' cap does; on high, a separate card, it bought the shop's opening moment its 16 large first uploads, 49 MB,
 * down to none).
 * (Item 1833) The look itself in the idle time too, a few milliseconds of it at a go, and each material once, however many pieces wear it: gone
 * over in one go as its ten seconds were up, busy frame or not, it held the picture up some 12 ms here.
 */
const BUDGET_MS = 4
const GAP_MS = 150
const LOOK_MS = 10000

export const PRE_UPLOADED = { count: 0, ms: 0, waiting: 0 }

type Idle = (cb: (d: { timeRemaining: () => number }) => void, o?: { timeout: number }) => number
const onIdle: Idle = typeof window !== 'undefined' && 'requestIdleCallback' in window
  ? (cb, o) => (window as unknown as { requestIdleCallback: Idle }).requestIdleCallback(cb, o)
  // (Safari has none: a moment later, a budget of its own)
  : (cb) => window.setTimeout(() => { const t0 = performance.now(); cb({ timeRemaining: () => Math.max(0, BUDGET_MS - (performance.now() - t0)) }) }, 50)
const offIdle = (id: number) => {
  if ('cancelIdleCallback' in window) (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(id)
  else clearTimeout(id)
}

/** a picture that's ready and not yet on the card */
function waiting(gl: THREE.WebGLRenderer, t: THREE.Texture) {
  if (t.isRenderTargetTexture || t.version === 0) return false
  const im = t.image as { width?: number; complete?: boolean; readyState?: number } | undefined
  if (!im || (im as HTMLVideoElement).readyState !== undefined || im.complete === false || !(im.width ?? 1)) return false
  return (gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture === undefined
}

function materialsOf(root: THREE.Object3D, into: Set<THREE.Material>) {
  const visit = (o: THREE.Object3D) => {
    // (item 574's till region) not into a StaticBatch's hidden originals (its holder marked drawnElsewhere, beside the group marked batchMade):
    // never drawn themselves, their merged meshes drawn for them with the same materials, or an atlas's in their place. The pictures an
    // atlas took the place of, let go off the card (scene/render/slotAtlas), were sent up again every ten seconds for those hidden originals
    if (o.userData.drawnElsewhere && o.parent?.children.some((c) => c.userData.batchMade)) return
    const mat = (o as THREE.Mesh).material
    if (Array.isArray(mat)) for (const m of mat) into.add(m)
    else if (mat) into.add(mat)
    for (const c of o.children) visit(c)
  }
  visit(root)
}
function texturesOf(m: THREE.Material, into: Set<THREE.Texture>) {
  for (const k in m) { const v = (m as unknown as Record<string, unknown>)[k] as THREE.Texture; if (v?.isTexture) into.add(v) }
  const u = (m as THREE.ShaderMaterial).uniforms
  if (u) for (const k in u) { const v = u[k]?.value as THREE.Texture; if (v?.isTexture) into.add(v) }
}

/** starts sending what's not on the card yet, from `scene` and `extra` (templates not in it); returns the stop */
export function preUpload(gl: THREE.WebGLRenderer, scene: THREE.Object3D, extra: THREE.Object3D[] = []): () => void {
  // (item 1523) the templates held weakly, looked over as long as what made them keeps them: warmLater is given some while the page's models
  // are still coming in, from renders React then threw away and made again (a model not loaded yet further on), and one of those, its
  // three object tied to the rest of that render (r3f's __r3f, the parent instances, a component's state setter, its fibers), kept every
  // piece's copy made in it: held here, for this look every ten seconds, the shut shop kept 26 MiB of buffers it drew none of (a heap
  // snapshot, item 1520: the produce sacks, the prep counter, the washrooms' fittings, the figures' bodies...)
  const templates = extra.map((o) => new WeakRef(o))
  let queue: THREE.Texture[] = []
  let idle = 0
  let stopped = false
  /** a look: due; the materials it's still to go through, and the pictures found in those it has (null: none under way) */
  let due = true, left: THREE.Material[] = [], found: Set<THREE.Texture> | null = null
  const work = (d: { timeRemaining: () => number }) => {
    idle = 0
    if (stopped) return
    const t0 = performance.now(), room = () => performance.now() - t0 < BUDGET_MS && d.timeRemaining() > 1
    if (due && !found && room()) {
      due = false
      const all = new Set<THREE.Material>()
      materialsOf(scene, all)
      for (const r of templates) { const o = r.deref(); if (o) materialsOf(o, all) }
      left = [...all]
      found = new Set()
    }
    while (left.length && room()) texturesOf(left.pop()!, found!)
    if (found && !left.length) {
      // (the small ones first: more of them up in each idle stretch)
      queue = [...found].filter((t) => waiting(gl, t)).sort((a, b) => area(a) - area(b))
      found = null
    }
    if (due || found) { idle = onIdle(work); return }
    while (queue.length && room()) {
      const t = queue.shift()!
      if (!waiting(gl, t)) continue
      capTexture(t)
      gl.initTexture(t)
      // (one a stretch: see below)
      PRE_UPLOADED.count++
      break
    }
    PRE_UPLOADED.ms += performance.now() - t0
    PRE_UPLOADED.waiting = queue.length
    // (the next a while after: the card does the upload and its mipmaps after the call's returned, in the frames that follow; one at a time,
    // GAP_MS apart, so they don't pile into the same frames (all in one go, 133 of them in 50 ms of calls, the first 45 s had 136 more frames
    // over 25 ms))
    if (queue.length) idle = window.setTimeout(() => { idle = onIdle(work) }, GAP_MS)
  }
  idle = onIdle(work)
  const t = window.setInterval(() => { due = true; if (!idle) idle = onIdle(work) }, LOOK_MS)
  return () => { stopped = true; window.clearInterval(t); if (idle) offIdle(idle) }
}

const area = (t: THREE.Texture) => { const im = t.image as { width?: number; height?: number } | undefined; return (im?.width ?? 0) * (im?.height ?? 0) }
