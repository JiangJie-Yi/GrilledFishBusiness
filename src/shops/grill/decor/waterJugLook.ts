// (item 1777) The water dispenser's bottle's looks (blender/waterbottle.py, in waterDispenser.glb as DispJug: its shell and the water in it):
// its blue plastic seen through, drawn twice (the far wall from inside first, then the near one from outside, over what's in it), the water
// drawn as high as what's left (its shape's points under the surface brought up onto it: volume true, game/service/waterJug's surfaceAt),
// and the bubbles going up through it as it glugs. Shared by the one on the dispenser (decor/waterDispenser) and the ones in the stock
// keeper's arms (guestbar/stocker): the same shapes and materials, the same programs (no new one compiled when he's first seen with one).
import * as THREE from 'three'
import { radiusAt, surfaceAt, type Rings } from '@/game/service/waterJug'
import { clearInk, clearInkShape } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'

const plastic = (side: THREE.Side, name: string) => {
  const m = new THREE.MeshToonMaterial({ transparent: true, depthWrite: false, side })
  m.name = name
  return m
}
/** its plastic seen from inside (the far wall, through the near one) and from outside: the model's painted blue (its ribs' lit and dark sides,
 * its deep edges, the lights down it, its cap; how see-through in its alpha), given once the model's loaded (jugShapes; item 1807: its ribs
 * are its shape's now, not a normal picture's). Two materials, not one
 * two-sided: a two-sided see-through one is drawn in one pass here (scene/render/materialNormalize), its far wall over its near */
export const JUG_BACK = plastic(THREE.BackSide, 'JugShellInside')
export const JUG_FRONT = plastic(THREE.FrontSide, 'JugShellBlue')
/** the water in it (the same picture: its own strip, its bright edge, its surface) */
export const JUG_WET = new THREE.MeshToonMaterial({ color: '#ffffff' })
JUG_WET.name = 'JugWaterBlue'
/** (item 1810, the owner's 「只要是可以互動的物件，均有邊線。」) the shop's own line round it, as wide as the dispenser's other parts' (`JUG_LINE`, the
 * model's metres): round all of it whichever way it's seen, and under each rib as it's looked down on. (Item 1807 had a flat blue one down
 * its two sides only, turned to the eye) */
export const JUG_LINE = 0.0015
export const JUG_INK = clearInk(JUG_LINE)
/** (item 1810) the cap on its neck: solid, nothing of the water in its neck showing through it (its shell's own is as see-through as the rest) */
export const JUG_CAP = new THREE.MeshToonMaterial({ color: '#215cb8' })
JUG_CAP.name = 'JugCap'
/** (item 1807, the owner's 「飲水機水桶該要有的光澤要保留，跟我提供的模型那樣」) its gloss: what the smooth plastic gives back of the lights round
 * it, along each rib and shoulder and off its foot, moving as it's walked round (a light painted on it stays put). The shop's studio
 * (scene/render/studio: down with the room's light, as the metal's is) and its lamps, added over the shell as it's drawn, so what's seen
 * through it stays as it is: no transmission. By the owner's own model's material (its "BlueGlass": roughness 0, no metal, #b5e3ff a quarter
 * solid, all its light through it): as smooth as that; what glass gives back is 4 % straight on and all of it at a glance, here 4 to 16 %
 * (`color`, the plastic's blue) and all of it at a glance: white, as that's is, the water's blue behind was washed out. Its program's the
 * supplies' clear tape's (dining/supplies: a see-through standard one with the studio). Item 1819, the owner's 「光澤感太強烈」: about a
 * third of it (`envMapIntensity` 0.42 before) and somewhat rough (0 before): from the overview the lamps are a soft glow on its ribs, not white
 * sparks; close by it's still plainly glossy (0.26 and 0.24, 0.32 and 0.2, 0.44 and 0.13 tried beside it) */
export const JUG_GLOSS = new THREE.MeshStandardMaterial({ color: '#3a5a70', metalness: 1, roughness: 0.38, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 0.16 })
JUG_GLOSS.name = 'JugGloss'
reflectStudio(JUG_GLOSS)

const EYE = new THREE.Vector3(), UNDO = new THREE.Matrix4(), TURN = new THREE.Matrix4()
/**
 * (item 1807) Drawn turned about its own upright so its picture's middle (its -z) faces whoever's looking, whichever camera: it's round, so
 * nothing shows it's turned, and its deep edges, the lights down it and its ink are always where clear plastic has them. An
 * `onBeforeRender` for each of the bottle's pieces (each stands on its parent's own axis, nothing of its own put on it).
 */
export function faceEye(this: THREE.Object3D, _r: THREE.WebGLRenderer, _s: THREE.Scene, camera: THREE.Camera) {
  const p = this.parent
  if (!p) return
  EYE.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(UNDO.copy(p.matrixWorld).invert())
  this.matrixWorld.multiplyMatrices(p.matrixWorld, TURN.makeRotationY(Math.atan2(-EYE.x, -EYE.z)))
}
/** the order they're drawn in among the see-through things: the far wall, the bubbles on the water, the near wall (the drinks' bottles' own
 * way, the liquid under the glass: decor/Decor), the lights off it, the line round it all; the line of one in the stock keeper's arms
 * (`held`) before the others', which he stands before: where it is, theirs aren't drawn over it */
export const JUG_ORDER = { back: 1, bubbles: 2, front: 3, gloss: 4, held: 4.5, ink: 5 }

export type JugShapes = {
  /** its shell's and its water's shapes, as loaded (shared: never let go of here) */
  shell: THREE.BufferGeometry
  water: THREE.BufferGeometry
  /** the line round it (scene/render/inkHull's clearInkShape: its shell, cap and all) */
  ink: THREE.BufferGeometry
  /** (item 1810) its cap by itself, and its shell without it (capOff): it's seen off the dispenser, its neck up in the stock keeper's arms,
   * toward the room on the stock room's rack; on the dispenser it's down in the well */
  cap: THREE.BufferGeometry
  bare: THREE.BufferGeometry
  /** its shell's shape for its gloss (glossOf) */
  gloss: THREE.BufferGeometry
  /** the water's turned shape: its rings' (radius, height) up from its surface as it's full, in its own frame; the bright band round its edge
   * stands `band` over that (0: a model without one) */
  rings: Rings
  band: number
  /** its height and its widest radius, and the height of the narrowest of its neck (its own frame, the model's metres) */
  h: number
  r: number
  throat: number
}
let SHAPES: JugShapes | null = null
/** how far its foot's rim leans in for its gloss (the slope at the rim: a real one's foot is dished), 0 at its middle */
const FOOT_DISH = 1
/** its shell as its gloss sees it: the same, but its flat foot a shallow dish. Flat, all of it gave back the one light at once: looked down on
 * at 45 degrees, up on the dispenser, it was a white plate; dished, the light's a patch on it that slides across as it's walked round */
function glossOf(shell: THREE.BufferGeometry, r: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), pos = shell.attributes.position as THREE.BufferAttribute, was = shell.attributes.normal as THREE.BufferAttribute
  const n = was.clone(), v = new THREE.Vector3()
  for (let i = 0; i < n.count; i++) {
    if (was.getY(i) > -0.98) continue
    v.set((-pos.getX(i) / r) * FOOT_DISH, -1, (-pos.getZ(i) / r) * FOOT_DISH).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  g.setAttribute('position', pos.clone())
  g.setAttribute('normal', n)
  if (shell.index) g.setIndex(shell.index.clone())
  return g
}
/** (item 1810) its cap (the last of its neck, as wide as its very end) taken off its shell: the cap's faces by themselves (points and normals
 * only), and the rest of the shell (its points its own, shared) */
function capOff(shell: THREE.BufferGeometry): Pick<JugShapes, 'cap' | 'bare'> {
  const p = shell.attributes.position, n = shell.attributes.normal, idx = shell.index!, wide = (i: number) => Math.hypot(p.getX(i), p.getZ(i))
  let top = -Infinity, r = 0
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i))
  for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 1e-4) r = Math.max(r, wide(i))
  let foot = top
  for (let i = 0; i < p.count; i++) if (p.getY(i) > top * 0.8 && Math.abs(wide(i) - r) < 2e-4) foot = Math.min(foot, p.getY(i))
  const pos: number[] = [], nor: number[] = [], rest: number[] = []
  for (let t = 0; t < idx.count; t += 3) {
    const f = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]
    if (Math.min(...f.map((i) => p.getY(i))) < foot - 1e-4) rest.push(...f)
    else for (const i of f) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)) }
  }
  const cap = new THREE.BufferGeometry(), bare = new THREE.BufferGeometry()
  cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  cap.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  cap.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i))
  for (const [k, a] of Object.entries(shell.attributes)) bare.setAttribute(k, a)
  bare.setIndex(rest)
  return { cap, bare }
}
/** the water's rings from its points: the widest at each height (its axis its own frame's y) */
function ringsOf(g: THREE.BufferGeometry): Rings {
  const p = g.attributes.position as THREE.BufferAttribute, by = new Map<number, number>()
  for (let i = 0; i < p.count; i++) {
    const y = Math.round(p.getY(i) * 1e4) / 1e4, r = Math.hypot(p.getX(i), p.getZ(i))
    by.set(y, Math.max(by.get(y) ?? 0, r))
  }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([y, r]) => [r, y] as const)
}
/** the bottle's shapes out of the loaded model (once; its materials given their pictures then), or null: an older model without it */
export function jugShapes(scene: THREE.Object3D): JugShapes | null {
  if (SHAPES) return SHAPES
  const shell = scene.getObjectByName('JugShell') as THREE.Mesh | undefined, water = scene.getObjectByName('JugWater') as THREE.Mesh | undefined
  if (!shell?.isMesh || !water?.isMesh) return null
  const src = shell.material as THREE.MeshStandardMaterial
  for (const m of [JUG_BACK, JUG_FRONT]) {
    m.color.copy(src.color)
    m.map = src.map
    m.normalMap = src.normalMap
    if (src.normalMap) m.normalScale.copy(src.normalScale)
    m.needsUpdate = true
  }
  const wet = water.material as THREE.MeshStandardMaterial
  JUG_WET.color.copy(wet.color)
  JUG_WET.map = wet.map
  JUG_WET.needsUpdate = true
  shell.geometry.computeBoundingBox()
  const b = shell.geometry.boundingBox!, all = ringsOf(water.geometry), step = all[1][1] - all[0][1]
  const band = step < 0.005 ? step : 0, rings = band ? all.slice(1) : all, top = rings[rings.length - 1][1]
  // (the neck's narrowest, in its top fifth: where a bubble breaks off up into the bottle)
  let throat = top, least = Infinity
  for (const [r, y] of rings) if (y > top * 0.8 && r < least) { least = r; throat = y }
  const r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z)
  SHAPES = { shell: shell.geometry, water: water.geometry, ink: clearInkShape(shell.geometry), ...capOff(shell.geometry), gloss: glossOf(shell.geometry, r), rings, band, h: b.max.y - b.min.y, r, throat }
  return SHAPES
}

/**
 * The water drawn `share` full (0..1) in the bottle stood on its neck (the air at its foot's end, up top): its shape's points under the
 * surface (nearer its foot) brought up onto it, drawn in toward the axis to the shape's radius there, so its foot's cap is the surface;
 * `lift` (the model's metres) moves the surface a little (a bubble breaking it), `slope` tips it across (item 1807: the bottle knocked, the
 * water slopping: how much higher a metre to its +x). The bright band round its edge stays on it, `band` over it. Into `geo`'s points from
 * `base` (its own as loaded); the surface's height back.
 */
export function levelWater(geo: THREE.BufferGeometry, base: Float32Array, rings: Rings, share: number, lift = 0, band = 0, slope = 0): number {
  const lo = rings[0][1], hi = rings[rings.length - 1][1]
  const h = Math.min(hi, Math.max(lo, surfaceAt(rings, share, true) + lift))
  const rH = radiusAt(rings, h)
  const pos = geo.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array
  for (let i = 0; i < a.length; i += 3) {
    const y = base[i + 1]
    // (tipped, a point under the surface where the slope has gone down past it comes down with it too)
    const under = slope ? h + Math.abs(slope) * rH : h
    if (y >= under) { a[i] = base[i]; a[i + 1] = y; a[i + 2] = base[i + 2]; continue }
    const r0 = radiusAt(rings, y), k = r0 > 1e-6 ? rH / r0 : 0, x = base[i] * k, at = h + slope * x
    if (y >= at) { a[i] = base[i]; a[i + 1] = y; a[i + 2] = base[i + 2]; continue }
    a[i] = x; a[i + 1] = y < lo - 1e-4 ? at - band : at; a[i + 2] = base[i + 2] * k
  }
  pos.needsUpdate = true
  return h
}

/** a bubble's look: a ring of light round it, a bright spot up at one side, see-through in its middle (drawn once, shared) */
export const BUBBLE_GEO = new THREE.PlaneGeometry(1, 1)
export const BUBBLE_MAT = (() => {
  const m = new THREE.MeshBasicMaterial({ color: '#f2faff', transparent: true, depthWrite: false })
  m.name = 'JugBubble'
  if (typeof document === 'undefined') return m
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!, R = 30
  const rim = g.createRadialGradient(32, 32, 0, 32, 32, R)
  rim.addColorStop(0, 'rgba(255,255,255,0.08)')
  rim.addColorStop(0.72, 'rgba(255,255,255,0.16)')
  rim.addColorStop(0.86, 'rgba(255,255,255,0.85)')
  rim.addColorStop(0.95, 'rgba(255,255,255,0.45)')
  rim.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = rim
  g.beginPath(); g.arc(32, 32, R, 0, Math.PI * 2); g.fill()
  // (the light on it: a bright spot up at its left, a fainter crescent low at its right)
  g.fillStyle = 'rgba(255,255,255,0.95)'
  g.beginPath(); g.ellipse(22, 20, 6, 4.5, -0.6, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 3
  g.beginPath(); g.arc(32, 32, R * 0.66, 0.15 * Math.PI, 0.45 * Math.PI); g.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  m.map = tex
  return m
})()
