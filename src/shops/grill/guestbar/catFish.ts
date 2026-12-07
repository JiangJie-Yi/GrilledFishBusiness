/**
 * (item 1204, the owner's 「…老闆都會拿魚去餵食。」) The sardine the owner takes out to the cat at the door: the menu's sardine (the dish's
 * model, models/grilledFish.glb's Iwashi: its body, its eye and its pupil; not its salt, not its skewer: a fresh one from his table, nothing
 * on it for a cat), in the shop's toon light, its ink line round its body as the dish's pieces have theirs. Its shape is the dish's own
 * (shared, never changed); its materials its own, made once and shared by its two copies: his in his hand (staff/Boss) and the one on the
 * street (guestbar/strayCat), handed over as he lets go of it. Eaten, it's bitten away from its head down to its tail (the dish's bites:
 * roasting/pieceLook's, as the customers eat what's served them), its program made as the shop loads (warmLater).
 *
 * Its own frame is the model's: its middle at the origin, its head along +x (FISH_HALF out), its back along +y, its sides facing ±z (lying on
 * one, it's FISH_SIDE from its middle to the ground).
 */
import * as THREE from 'three'
import { OUTLINE_WIDTH } from '@/scene/props/Dish'
import { warmLater } from '@/scene/render/Prewarm'
import { MAX_BITES, biteOutline, addBites, newBites, type Bites } from '@/shops/grill/roasting/pieceLook'

export const FISH_URL = import.meta.env.BASE_URL + 'models/grilledFish.glb'
/** its half length, and how far its side is from its middle (the model's units: its body 0.39 long, x ±0.195; its sides z -0.035 to 0.032) */
export const FISH_HALF = 0.195, FISH_SIDE = 0.0351
/** how long it's drawn in the world (a sardine at the cat's size: the cat 0.86 long nose to tail, a sardine a little under half of it) */
export const FISH_WORLD = 0.36
/** the model's units to the world's */
export const FISH_K = FISH_WORLD / (2 * FISH_HALF)

type FishParts = { body: THREE.BufferGeometry; eye: THREE.BufferGeometry | null; pupil: THREE.BufferGeometry | null
  mats: { body: THREE.MeshToonMaterial; eye: THREE.MeshToonMaterial | null; pupil: THREE.MeshToonMaterial | null; ink: THREE.ShaderMaterial | null }; bites: Bites }
let made: { from: THREE.Object3D; parts: FishParts } | null = null
const WS = new THREE.Vector3(), BITE = new THREE.Vector4()

/** the sardine's parts from the dish's model (its scene as loaded), made once */
function partsOf(scene: THREE.Object3D): FishParts | null {
  if (made?.from === scene) return made.parts
  let node: THREE.Object3D | null = null
  scene.traverse((o) => { if (!node && o.name === 'Iwashi') node = o })
  if (!node) return null
  const find = (mat: string) => {
    let m: THREE.Mesh | null = null
    ;(node as THREE.Object3D).traverse((o) => { const x = o as THREE.Mesh; if (!m && x.isMesh && (x.material as THREE.Material)?.name === mat) m = x })
    return m as THREE.Mesh | null
  }
  const body = find('Iwashi'), eye = find('FishEye'), pupil = find('FishPupil')
  if (!body) return null
  const bites = newBites()
  // (its own copies of the dish's materials (the model's picture shared), bitten as it's eaten: both its sides drawn, as a bitten piece's are)
  const mine = (m: THREE.Mesh | null) => {
    if (!m) return null
    const c = (m.material as THREE.MeshToonMaterial).clone()
    c.side = THREE.DoubleSide
    addBites(c, bites)
    return c
  }
  const hull = body.children.find((c) => (c as THREE.Mesh).isMesh && c.name.endsWith('_outline')) as THREE.Mesh | undefined
  const ink = hull ? (hull.material as THREE.ShaderMaterial).clone() : null
  const parts: FishParts = { body: body.geometry, eye: eye?.geometry ?? null, pupil: pupil?.geometry ?? null,
    mats: { body: mine(body)!, eye: mine(eye), pupil: mine(pupil), ink }, bites }
  made = { from: scene, parts }
  // (its programs made now, as the shop loads: one copy never drawn)
  if (typeof document !== 'undefined') warmLater(build(parts))
  return parts
}

/** a copy of it (its own frame as above; none to be had yet: null) */
function build(p: FishParts) {
  const g = new THREE.Group()
  g.name = 'cat-fish'
  const body = new THREE.Mesh(p.body, p.mats.body)
  body.castShadow = true
  body.raycast = () => {}
  g.add(body)
  if (p.eye && p.mats.eye) { const e = new THREE.Mesh(p.eye, p.mats.eye); e.raycast = () => {}; g.add(e) }
  if (p.pupil && p.mats.pupil) { const e = new THREE.Mesh(p.pupil, p.mats.pupil); e.raycast = () => {}; g.add(e) }
  if (p.mats.ink) {
    // (the dish's line, as wide on the screen as the dish's pieces' are: its width in its own units, by how big it's drawn)
    const ink = new THREE.Mesh(p.body, p.mats.ink)
    ink.raycast = () => {}
    ink.onBeforeRender = () => {
      ink.getWorldScale(WS)
      const avg = (WS.x + WS.y + WS.z) / 3
      if (avg > 1e-6) (ink.material as THREE.ShaderMaterial).uniforms.uWidth.value = OUTLINE_WIDTH / avg
    }
    biteOutline(ink, p.bites)
    body.add(ink)
  }
  g.visible = false
  return g
}
export function makeCatFish(scene: THREE.Object3D) {
  const p = partsOf(scene)
  return p ? build(p) : null
}

/**
 * How much of it's eaten (0 whole .. 1 gone): bitten from its head down to its tail, MAX_BITES bites along it, each growing as it's taken
 * (the cat's mouth at the head end: the fish drawn in to it by as much as is gone, catEaten's `pull`)
 */
export function biteFish(scene: THREE.Object3D, eaten: number) {
  const p = partsOf(scene)
  if (!p) return
  let count = 0
  for (let k = 0; k < MAX_BITES; k++) {
    if (biteOf(k, eaten, p.bites.uBites.value[k]).w <= 0) break
    count = k + 1
  }
  p.bites.uBiteCount.value = count
}
/** (item 1292) a bite's reach (the model's units): through the fish's back and belly as well as its middle (its back 0.055 over the bites'
 * middle line, its belly 0.058 under it; the teeth's dips take a bite in to 0.72 of it). As wide as a bite's step (0.0617, 0.044 at the
 * teeth's dips), they'd left its back and belly standing, a prong either side as long as what was gone: it was as long as ever as it was
 * drawn in to the cat's mouth (the owner's 「魚好像被吸過去一樣」) */
const BITE_R = 0.13
/** the k-th bite with `eaten` gone, into `out` (its middle and its reach, the model's units; not taken yet: w 0): each a bite's width further
 * down it, from its head; (item 1292) at the teeth's middle reach, back along its middle line to its step's end (its back's and belly's
 * edges, its rounded edge's, a little short of it), each growing as it's taken (its reach as the root of it: none of it's into the fish
 * till a fifth of the way) */
function biteOf(k: number, eaten: number, out: THREE.Vector4) {
  const n = MAX_BITES, step = (2 * FISH_HALF) / n
  const grow = Math.min(1, Math.max(0, Math.min(1, Math.max(0, eaten)) * n - k))
  return out.set(FISH_HALF - step * (k + 1) + 0.86 * BITE_R, 0.006, 0, grow > 0 ? BITE_R * Math.sqrt(grow) : 0)
}
/** (item 1225) whether a point of it (the model's units) is still there with `eaten` gone (outside every bite by its least reach: the teeth's
 * dips in its edge, pieceLook's 0.72 of it) */
export function fishLeft(x: number, y: number, z: number, eaten: number) {
  for (let k = 0; k < MAX_BITES; k++) {
    const b = biteOf(k, eaten, BITE)
    if (b.w <= 0) break
    if (Math.hypot(x - b.x, y - b.y, z - b.z) < b.w * 0.72) return false
  }
  return true
}
/** (item 1225) its body's shape (the dish's: shared), once its model's in */
export const fishBody = (scene: THREE.Object3D) => partsOf(scene)?.body ?? null
