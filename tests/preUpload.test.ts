// Pictures sent up while the page is idle (scene/render/preUpload, item 571): the templates warmLater was given are looked over every ten
// seconds for pictures put on since, only as long as what made them keeps them (item 1523: some came from renders React threw away as the
// models came in, and one of those, held for the look, kept that whole render and every piece's copy made in it: 26 MiB of buffers in the
// shut shop)
import * as THREE from 'three'
import { afterAll, expect, it, vi } from 'vitest'

vi.mock('@/scene/render/textureCap', () => ({ capTexture: () => {} }))
type Deadline = { timeRemaining: () => number }
const idle: ((d: Deadline) => void)[] = [], later: (() => void)[] = []
let look: (() => void) | null = null
// (a page with idle moments and timers of our own: each run when the test says)
vi.stubGlobal('window', {
  requestIdleCallback: (f: (d: Deadline) => void) => idle.push(f),
  cancelIdleCallback: () => {},
  setTimeout: (f: () => void) => later.push(f),
  setInterval: (f: () => void) => { look = f; return 1 },
  clearInterval: () => {},
})
// (and weak references of our own: the test says when what one points at has gone)
const refs: { o: object; gone: boolean }[] = []
vi.stubGlobal('WeakRef', class {
  r: { o: object; gone: boolean }
  constructor(o: object) { this.r = { o, gone: false }; refs.push(this.r) }
  deref() { return this.r.gone ? undefined : this.r.o }
})
const { preUpload } = await import('@/scene/render/preUpload')
afterAll(() => { vi.unstubAllGlobals() })

/** the pictures on the card */
const up = new Set<THREE.Texture>()
const gl = {
  properties: { get: (t: THREE.Texture) => (up.has(t) ? { __webglTexture: {} } : {}) },
  initTexture: (t: THREE.Texture) => { up.add(t) },
} as unknown as THREE.WebGLRenderer
const picture = () => {
  const t = new THREE.Texture({ width: 4, height: 4, complete: true } as unknown as HTMLImageElement)
  t.needsUpdate = true
  return t
}
const template = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
/** the idle moments and the gaps between them asked for, each run, till there's nothing left to send */
function drain() {
  for (let n = 0; n < 50 && (idle.length || later.length); n++) {
    idle.shift()?.({ timeRemaining: () => 10 })
    later.shift()?.()
  }
}

it('sends up what is put on a template still kept, and nothing of one let go of by what made it', () => {
  const kept = template(), dropped = template()
  const stop = preUpload(gl, new THREE.Scene(), [kept, dropped])
  drain()
  // (a picture each, put on after the first look; the second template let go of, as one from a render React threw away is)
  const a = picture(), b = picture()
  ;(kept.material as THREE.MeshBasicMaterial).map = a
  ;(dropped.material as THREE.MeshBasicMaterial).map = b
  refs.find((r) => r.o === dropped)!.gone = true
  look!()
  drain()
  expect(up.has(a), 'the kept template\'s picture sent up').toBe(true)
  expect(up.has(b), 'the let-go template\'s picture not looked for').toBe(false)
  stop()
})
