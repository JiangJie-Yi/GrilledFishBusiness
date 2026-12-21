// (item 1777) The water dispenser's bottle's looks (blender/waterbottle.py, in waterDispenser.glb as DispJug: its shell and the water in it):
// its blue plastic seen through, drawn twice (the far wall from inside first, then the near one from outside, over what's in it), the water
// drawn as high as what's left (its shape's points under the surface brought up onto it: volume true, game/service/waterJug's surfaceAt),
// and the bubbles going up through it as it glugs. Shared by the one on the dispenser (decor/waterDispenser) and the ones in the stock
// keeper's arms (guestbar/stocker): the same shapes and materials, the same programs (no new one compiled when he's first seen with one).
import * as THREE from 'three'
import { radiusAt, surfaceAt, type Rings } from '@/game/service/waterJug'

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
/** (item 1807) the ink down its two sides, in and out with its ribs: a deep blue of the plastic's, the shop's brown too heavy on clear plastic */
export const JUG_INK = new THREE.MeshBasicMaterial({ color: '#1d3f63', side: THREE.DoubleSide })
JUG_INK.name = 'JugInk'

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
 * way, the liquid under the glass: decor/Decor) */
export const JUG_ORDER = { back: 1, bubbles: 2, front: 3 }

export type JugShapes = {
  /** its shell's and its water's shapes, as loaded (shared: never let go of here) */
  shell: THREE.BufferGeometry
  water: THREE.BufferGeometry
  ink: THREE.BufferGeometry | null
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
  const ink = scene.getObjectByName('JugInk') as THREE.Mesh | undefined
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
  SHAPES = { shell: shell.geometry, water: water.geometry, ink: ink?.isMesh ? ink.geometry : null, rings, band, h: b.max.y - b.min.y, r: Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z), throat }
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
