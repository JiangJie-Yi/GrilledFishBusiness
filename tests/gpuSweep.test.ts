// The GPU's idle release (scene/render/gpuSweep's idleRelease, item 566): a shape no shown mesh drew at two looks running let go of on the
// GPU (three puts it up again the next time it's drawn); and (item 1310) one back on the GPU by the very next look after it was let go of,
// shown and hidden by turns every few seconds (the lucky cat's wave: its ten poses in turn, five a second), kept there from then on, not let
// go of and put up again as it comes round; one back only later let go of again as before
import * as THREE from 'three'
import { afterAll, expect, it, vi } from 'vitest'

// (a page whose looks run when the test says: the sweep's interval kept, its idle moments run at once)
let look: (() => void) | null = null
vi.stubGlobal('window', { setInterval: (f: () => void) => { look = f; return 1 }, clearInterval: () => {}, requestIdleCallback: (f: () => void) => f() })
const { IDLE_RELEASED, idleRelease, gpuSweep } = await import('@/scene/render/gpuSweep')
afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

/** a shop of one hidden mesh, swept: its shape, how many times it's been let go of, the sweep's next look and its stop */
function shop() {
  const scene = new THREE.Scene()
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial())
  mesh.visible = false
  scene.add(mesh)
  const gone = vi.spyOn(mesh.geometry, 'dispose')
  const stop = idleRelease(scene, 10000)
  const next = look!
  return { mesh, gone, next, stop }
}
/** drawn again between two looks: three puts its points on the GPU again, and listens for its dispose (WebGLGeometries) */
function drawnAgain(g: THREE.BufferGeometry) {
  const off = () => g.removeEventListener('dispose', off)
  g.addEventListener('dispose', off)
}

it('lets go of a shape hidden at two looks running, not one shown', () => {
  const { mesh, gone, next, stop } = shop()
  next()
  expect(gone).not.toHaveBeenCalled()
  next()
  expect(gone).toHaveBeenCalledTimes(1)
  // (shown at the next look: back, and not let go of while it's shown)
  mesh.visible = true
  next(); next(); next()
  expect(gone).toHaveBeenCalledTimes(1)
  stop()
})

it('keeps on the GPU from then on a shape back by the very next look (shown and hidden by turns)', () => {
  const { mesh, gone, next, stop } = shop()
  const kept = IDLE_RELEASED.kept
  next(); next()
  expect(gone).toHaveBeenCalledTimes(1)
  // (drawn again in a moment between the looks, hidden again by the next)
  drawnAgain(mesh.geometry)
  next()
  expect(IDLE_RELEASED.kept).toBe(kept + 1)
  // (hidden at look after look: never let go of again)
  for (let i = 0; i < 6; i++) next()
  expect(gone).toHaveBeenCalledTimes(1)
  // (and the same when it's found shown at the next look)
  const b = shop()
  b.next(); b.next()
  b.mesh.visible = true
  b.next()
  b.mesh.visible = false
  for (let i = 0; i < 6; i++) b.next()
  expect(b.gone).toHaveBeenCalledTimes(1)
  stop(); b.stop()
})

it('lets go of again one back only later than the next look (a look a customer wears again a while after)', () => {
  const { mesh, gone, next, stop } = shop()
  const kept = IDLE_RELEASED.kept
  next(); next()
  expect(gone).toHaveBeenCalledTimes(1)
  // (two looks with it let go of and not drawn, then drawn again)
  next(); next()
  drawnAgain(mesh.geometry)
  next()
  expect(IDLE_RELEASED.kept).toBe(kept)
  // (hidden two looks running again: let go of again)
  next(); next()
  expect(gone).toHaveBeenCalledTimes(2)
  stop()
})

// (item 1533) A hot update's sweep (gpuSweep, in development) lets go of what three put on the GPU that the scene no longer draws: noted by
// three's own dispose listener as it uploads it. Not one only the shop listens on (signFont's listener on every sign as it's made): noted so,
// a sign made in a render React threw away was kept by the sweep's list for good, never drawn
it('notes for the sweep only what three put on the GPU, not a picture only the shop listens on', () => {
  const up = new THREE.Texture({ width: 4, height: 4 }), shops = new THREE.Texture({ width: 4, height: 4 })
  // (three's own, as WebGLTextures' initTexture hangs it: its name is what's looked for)
  function onTextureDispose() {}
  up.addEventListener('dispose', onTextureDispose)
  shops.addEventListener('dispose', () => {})
  const upGone = vi.spyOn(up, 'dispose'), shopsGone = vi.spyOn(shops, 'dispose')
  gpuSweep(new THREE.Scene())
  expect(upGone).toHaveBeenCalledTimes(1)
  expect(shopsGone).not.toHaveBeenCalled()
  // (and one the scene still draws is kept, though three put it up)
  const drawn = new THREE.Texture({ width: 4, height: 4 })
  drawn.addEventListener('dispose', onTextureDispose)
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map: drawn })))
  const drawnGone = vi.spyOn(drawn, 'dispose')
  gpuSweep(scene)
  expect(drawnGone).not.toHaveBeenCalled()
})
