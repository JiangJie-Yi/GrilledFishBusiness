// A bright little room for polished metal to reflect (three's RoomEnvironment, rendered once): gold, brass and chrome only look like metal
// by what they reflect, so they're given this whatever the shop's own light.
import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { holdVeil } from './Later'

let studio: THREE.Texture | null = null
const waiting = new Set<THREE.MeshStandardMaterial>()
/** every material given the studio, with how strongly it reflects it at full light; and how much of the light there is now (setStudioLight) */
const given = new Map<THREE.MeshStandardMaterial, number>()
let level = 1
/** (item 1944) the same for what stands out of doors: that goes by the sky's light, not the room's lamps */
const outside = new Map<THREE.MeshStandardMaterial, number>()
let sky = 1
/** (item 1165) materials whose own warm glow follows the room's light too, with their glow at full light: never quite out (40% of it in the
 * dark), the gold still gold where the room's dim */
const glows = new Map<THREE.MeshStandardMaterial, number>()
const glowAt = (k: number) => 0.4 + 0.6 * k

/** give these materials the studio to reflect (now, or as soon as a renderer's there to make it) */
export function reflectStudio(...mats: THREE.MeshStandardMaterial[]) { for (const m of mats) reflect(m, given, level) }
/** (item 1944) ... and these, standing out of doors, as strongly as the sky's bright (the food waste's iron bin shone in the night street by the shop's lamps) */
export function reflectOutside(...mats: THREE.MeshStandardMaterial[]) { for (const m of mats) reflect(m, outside, sky) }
function reflect(m: THREE.MeshStandardMaterial, to: Map<THREE.MeshStandardMaterial, number>, k: number) {
  if (!to.has(m)) to.set(m, m.envMapIntensity)
  m.envMapIntensity = to.get(m)! * k
  if (studio) { m.envMap = studio; m.needsUpdate = true } else waiting.add(m)
}

/** (item 1165) these materials' own glow (their emissive) turned with the room's light as the reflection is: given at its full light's */
export function glowWithStudio(...mats: THREE.MeshStandardMaterial[]) {
  for (const m of mats) {
    if (!glows.has(m)) glows.set(m, m.emissiveIntensity)
    m.emissiveIntensity = glows.get(m)! * glowAt(level)
  }
}

/** how much of the studio's light the metal reflects (1 all of it): the room's light, so the gold and brass don't shine in the dark; `out` (item 1944) what
 * stands out of doors, the sky's */
export function setStudioLight(k: number, out = sky) {
  level = k
  sky = out
  for (const [m, base] of given) m.envMapIntensity = base * k
  for (const [m, base] of outside) m.envMapIntensity = base * out
  for (const [m, base] of glows) m.emissiveIntensity = base * glowAt(k)
}

/** what of three's own maker of reflections is reached into (makeStudio) */
export type Maker = { _setSize(size: number): void; _allocateTargets(): THREE.WebGLRenderTarget; _blurMaterial: THREE.Material | null; _ggxMaterial: THREE.Material | null; _backgroundBox: THREE.Mesh | null }
/** its picture's size, a side of the room (three's own) */
const SIZE = 256
/**
 * The studio, made. (item 1833) Its picture there at once for the metal to be given, but drawn a moment later, once the six programs it's drawn
 * with are ready: drawn there and then, the page stood still 0.6 s, longer on a weak machine, for the graphics driver to make them one after
 * another; asked for ahead they're made side by side, the shop being put together meanwhile. The loading veil waits for it (holdVeil), and so
 * does what's warmed and drawn under it. A three whose maker isn't as it's known here: drawn at once, as it was
 */
export function makeStudio(gl: THREE.WebGLRenderer): THREE.Texture {
  const pm = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), maker = pm as unknown as Maker
  const draw = () => {
    // (blurred a little: polished metal shows the room's light as soft broad gleams, not the box lights' hard spots)
    const { texture } = pm.fromScene(room, 0.08)
    pm.dispose()
    // (its room's materials let go too: kept, their shader programs stayed held for good)
    room.dispose()
    return texture
  }
  if (typeof maker._setSize !== 'function' || typeof maker._allocateTargets !== 'function') return draw()
  maker._setSize(SIZE)
  const to = maker._allocateTargets()
  maker._allocateTargets = () => to
  // (what it draws behind the room, as it makes it itself)
  maker._backgroundBox = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ name: 'PMREM.Background', side: THREE.BackSide, depthWrite: false, depthTest: false }))
  const release = holdVeil('studio'), was = gl.getRenderTarget()
  const eye = new THREE.PerspectiveCamera(90, 1, 0.1, 100), flat = new THREE.OrthographicCamera(), shape = new THREE.BufferGeometry()
  gl.initRenderTarget(to)
  // (a program's made for where it draws, a picture or the screen)
  gl.setRenderTarget(to)
  const made = [gl.compileAsync(room, eye), gl.compileAsync(maker._backgroundBox, eye), ...[maker._blurMaterial, maker._ggxMaterial].filter((m) => m !== null).map((m) => gl.compileAsync(new THREE.Mesh(shape, m), flat))]
  gl.setRenderTarget(was)
  void Promise.allSettled(made).then(draw).catch((e: unknown) => console.error('[studio]', e)).finally(release)
  return to.texture
}
/** make the studio, once, with this renderer (call it from any component that shows polished metal) */
export function useStudio() {
  const gl = useThree((s) => s.gl)
  useMemo(() => {
    studio ??= makeStudio(gl)
    for (const m of waiting) { m.envMap = studio; m.needsUpdate = true }
    waiting.clear()
  }, [gl])
}
