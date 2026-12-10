// What a still camera's picture shows of the scene, and what it doesn't (item 1395: the front door's security camera, its picture on the stock room's
// TV). Most of what's in such a camera's view is behind something: of the shop's front and the doorway's part of the inside, two draws in three left no
// dot in the picture, the same ones every time. So the GPU's asked (an occlusion query: whether any of a thing's dots are before what's in the finished
// picture there), a few things each picture, each in its turn; one that isn't seen is left out of the pictures from then on, and asked about again now
// and then. Nothing's kept by name or place: what's moved, put in or taken away finds its own way in or out within a couple of seconds.
import * as THREE from 'three'

type Draw = THREE.WebGLRenderer['renderBufferDirect']
type Args = Parameters<Draw>
/** a draw kept to be asked about after the picture: what it's drawn with */
type Due = { camera: Args[0]; scene: Args[1]; geometry: Args[2]; material: Args[3]; object: Args[4]; group: Args[5]; side: THREE.Side; t: Thing }
/** one thing: how many times running it wasn't seen, whether it ever was, the picture it's asked about next, the question still open and the picture it
 * was asked in */
type Thing = { no: number; ever: boolean; next: number; asked: WebGLQuery | null; at: number }
/** how often it's asked about (pictures): one that's seen, one that isn't; and for how long one that's been seen is drawn on while it's hidden (times
 * asked: someone stood before it, the noren down over it; gone again, it's there) */
const ASK = { seen: 30, hidden: 12 }, HOLD = 16
/** how long an answer's waited for (pictures): past that it won't come (the GPU started afresh), and the thing's drawn till it's asked about again */
const WAIT = 60

export type SeenOnly = {
  /** a picture begun: the answers that have come by now taken in */
  begin: (gl: THREE.WebGLRenderer) => void
  /** whether this one's to be drawn (as renderBufferDirect's given it); if its turn's come, it's kept to be asked about */
  shows: (camera: Args[0], scene: Args[1], geometry: Args[2], material: Args[3], object: Args[4], group: Args[5]) => boolean
  /** those whose turn it is asked about, against the picture as it's just been drawn: within that drawing still (its scene's onAfterRender) */
  ask: (gl: THREE.WebGLRenderer, draw: Draw) => void
}

export function seenOnly(): SeenOnly {
  const things = new WeakMap<THREE.Object3D, Thing>()
  const open: Thing[] = [], free: WebGLQuery[] = []
  /** those to be asked about in this drawing */
  const due: Due[] = []
  let now = 0, met = 0
  return {
    begin: (gl) => {
      const ctx = gl.getContext() as WebGL2RenderingContext
      now++
      due.length = 0
      let keep = 0
      for (const t of open) {
        const q = t.asked!
        if (!ctx.getQueryParameter(q, ctx.QUERY_RESULT_AVAILABLE)) {
          if (now - t.at < WAIT) open[keep++] = t
          else { t.asked = null; t.no = 0 }
          continue
        }
        if (ctx.getQueryParameter(q, ctx.QUERY_RESULT)) { t.no = 0; t.ever = true } else t.no++
        t.asked = null
        free.push(q)
      }
      open.length = keep
    },
    shows: (camera, scene, geometry, material, object, group) => {
      // (a part of something in several materials: always drawn, what's seen of it isn't asked part by part)
      if (group) return true
      let t = things.get(object)
      // (met first: drawn, and asked about within the next few pictures, not all of them in one)
      if (!t) things.set(object, (t = { no: 0, ever: false, next: now + (met++ % 8), asked: null, at: 0 }))
      const hidden = t.no > (t.ever ? HOLD : 0)
      if (now >= t.next && !t.asked) {
        t.next = now + (hidden ? ASK.hidden : ASK.seen) + (met++ % 8)
        due.push({ camera, scene, geometry, material, object, group, side: material.side, t })
      }
      return !hidden
    },
    ask: (gl, draw) => {
      if (!due.length) return
      const ctx = gl.getContext() as WebGL2RenderingContext, { color, depth } = gl.state.buffers
      // (nothing written: the picture's as it is)
      color.setMask(false); color.setLocked(true)
      depth.setMask(false); depth.setLocked(true)
      try {
        for (const d of due) {
          // (one three draws in two goes, its back and then its front: not asked about, a program of its own would be made for it whole)
          if (d.material.side !== d.side) continue
          const q = free.pop() ?? ctx.createQuery()
          if (!q) continue
          ctx.beginQuery(ctx.ANY_SAMPLES_PASSED_CONSERVATIVE, q)
          draw(d.camera, d.scene, d.geometry, d.material, d.object, d.group)
          ctx.endQuery(ctx.ANY_SAMPLES_PASSED_CONSERVATIVE)
          d.t.asked = q
          d.t.at = now
          open.push(d.t)
        }
      } finally {
        color.setLocked(false); color.setMask(true)
        depth.setLocked(false); depth.setMask(true)
        due.length = 0
      }
    },
  }
}
