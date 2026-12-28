/**
 * (item 1204, the owner's 「…老闆都會拿魚去餵食。」) The sardine the owner takes out to the cat at the door: the menu's sardine (the dish's
 * model, models/grilledFish.glb's Iwashi: one fish of those side by side on its stick (item 1824: the dish is five now); a fresh one from his
 * table, raw, nothing on it for a cat), drawn as the dish's pieces are, its ink line round it as they have theirs. Its shape is its own copy
 * of that one fish; its materials its own (the dish's pictures shared, and its program: roasting/foodLook), all made once and shared by its two
 * copies: his in his hand (staff/Boss) and the one on the street (guestbar/strayCat), handed over as he lets go of it. Eaten, it's bitten away
 * from its head down to its tail (the dish's bites, as the customers eat what's served them), its program made as the shop loads (warmLater).
 *
 * Its own frame: its middle at the origin, its head along +x (FISH_HALF out), its back along +y, its sides facing ±z.
 *
 * (Item 1995, the owner's 「老闆會現烤一隻給牠」) Whichever fish he's taken out of the freezer for it (game/world/catMeal's CAT_FISH), as raw or as done as it is just now: setCatFish, both copies
 * (and the one in his hand on his way from the freezer) dressed as it.
 */
import * as THREE from 'three'
import { chunkLabels } from '@/game/service/offSkewer'
import { CAT_FISH } from '@/game/world/catMeal'
import { OUTLINE_WIDTH, makeOutline, toToon } from '@/scene/props/Dish'
import { warmLater } from '@/scene/render/Prewarm'
import { EYE_LOOKS, MAX_BITES, addCharring, biteOutline, foodGeometry, newBites, type Bites, type Looks } from '@/shops/grill/roasting/foodLook'

export const FISH_URL = import.meta.env.BASE_URL + 'models/grilledFish.glb'
/** its half length (its own units) */
export const FISH_HALF = 0.195
/** how long it's drawn in the world (a sardine at the cat's size: the cat 0.86 long nose to tail, a sardine a little under half of it) */
export const FISH_WORLD = 0.36
/** the model's units to the world's */
export const FISH_K = FISH_WORLD / (2 * FISH_HALF)

export type FishParts = { body: THREE.BufferGeometry; mat: THREE.MeshToonMaterial; ink: THREE.ShaderMaterial; bites: Bites; looks: Looks }
/** (each fish's own, made as it's first wanted) */
const made = new Map<string, FishParts>()
let madeFrom: THREE.Object3D | null = null
const WS = new THREE.Vector3(), BITE = new THREE.Vector4()
/** which fish it is just now, and every copy of it there is */
const NOW = { id: CAT_FISH[0] as string }, COPIES = new Set<THREE.Group>()

/**
 * (item 1824) One of the dish's sardines as a shape of its own: the middle one of those side by side up the stick (each its own run of
 * triangles: offSkewer's chunkLabels), brought into this file's frame: on the stick (its own +x) it hangs head down, its back up the stick
 */
function oneFish(g: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, raw = g.attributes.aRaw ?? g.attributes.color
  const at = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) { at[3 * i] = pos.getX(i); at[3 * i + 1] = pos.getY(i); at[3 * i + 2] = pos.getZ(i) }
  const corner = Array.from({ length: g.index ? g.index.count : pos.count }, (_, i) => (g.index ? g.index.getX(i) : i))
  const { n, labels } = chunkLabels([{ pos: at, index: corner }], [1, 0, 0])
  const mine = new Map<number, number>(), tris: number[] = []
  for (let t = 0; t < corner.length; t += 3) {
    if (labels[0][corner[t]] !== n >> 1) continue
    for (const i of [corner[t], corner[t + 1], corner[t + 2]]) {
      let j = mine.get(i)
      if (j === undefined) { j = mine.size; mine.set(i, j) }
      tris.push(j)
    }
  }
  if (!tris.length || !nor || !uv || !raw) return null
  const out = new THREE.BufferGeometry(), N = mine.size, box = new THREE.Box3(), mid = new THREE.Vector3(), v = new THREE.Vector3()
  const P = new Float32Array(3 * N), Q = new Float32Array(3 * N), U = new Float32Array(2 * N), R = new Float32Array(raw.itemSize * N)
  for (const [i, j] of mine) {
    v.set(-pos.getY(i), pos.getX(i), pos.getZ(i)).toArray(P, 3 * j)
    box.expandByPoint(v)
    v.set(-nor.getY(i), nor.getX(i), nor.getZ(i)).toArray(Q, 3 * j)
    U[2 * j] = uv.getX(i); U[2 * j + 1] = uv.getY(i)
    for (let k = 0; k < raw.itemSize; k++) R[raw.itemSize * j + k] = raw.getComponent(i, k)
  }
  box.getCenter(mid)
  const k = (2 * FISH_HALF) / (box.max.x - box.min.x)
  for (let j = 0; j < N; j++) v.fromArray(P, 3 * j).sub(mid).multiplyScalar(k).toArray(P, 3 * j)
  out.setAttribute('position', new THREE.BufferAttribute(P, 3))
  out.setAttribute('normal', new THREE.BufferAttribute(Q, 3))
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2))
  out.setAttribute('color', new THREE.BufferAttribute(R, raw.itemSize))
  out.setIndex(tris)
  foodGeometry(out)
  return out
}

/** (item 1995) one that's a whole fish to a serving, along its rod head first (the dish's -x): turned end for end into this file's frame, its middle at the origin, FISH_HALF either way */
export function wholeFish(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.clone().rotateY(Math.PI)
  out.computeBoundingBox()
  const box = out.boundingBox!, mid = box.getCenter(new THREE.Vector3()), k = (2 * FISH_HALF) / (box.max.x - box.min.x)
  out.translate(-mid.x, -mid.y, -mid.z).scale(k, k, k)
  return out
}

/** a fish's parts from the dish's model (its scene as loaded), made once */
function partsOf(scene: THREE.Object3D, id = NOW.id): FishParts | null {
  if (madeFrom !== scene) { made.clear(); madeFrom = scene }
  const had = made.get(id)
  if (had) return had
  let dish: THREE.Mesh | null = null
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!dish && m.isMesh && (m.material as THREE.Material)?.name === id) dish = m })
  if (!dish) return null
  const from = dish as THREE.Mesh, body = id === 'Iwashi' ? oneFish(from.geometry) : wholeFish(from.geometry)
  if (!body) return null
  const looks: Looks = { ...EYE_LOOKS, uCookA: { value: 0 }, uCookB: { value: 0 } }
  const bites = newBites(), src = from.material as THREE.MeshToonMaterial | THREE.MeshStandardMaterial
  // (its own copy of the dish's material, bitten as it's eaten: both its sides drawn, as a bitten piece's are)
  const mat = src instanceof THREE.MeshToonMaterial ? src.clone() : toToon(src)
  mat.side = THREE.DoubleSide
  addCharring(mat, looks, bites)
  // (a line of its own, as the dish's: the dish's isn't on it yet as this is made (Dish puts them on once it's in the shop), and the fish had
  // gone without one)
  const parts: FishParts = { body, mat, ink: makeOutline(from).material as THREE.ShaderMaterial, bites, looks }
  made.set(id, parts)
  // (its programs made now, as the shop loads: one copy never drawn)
  if (typeof document !== 'undefined') warmLater(build(parts))
  return parts
}

/** its line, that fish's: as wide on the screen as ever, bitten where it is */
export function dressInk(ink: THREE.Mesh, p: FishParts) {
  ink.material = p.ink
  ink.onBeforeRender = () => {
    ink.getWorldScale(WS)
    const avg = (WS.x + WS.y + WS.z) / 3
    if (avg > 1e-6) p.ink.uniforms.uWidth.value = OUTLINE_WIDTH / avg
  }
  biteOutline(ink, p.bites)
}
/** a copy of it (its own frame as above; none to be had yet: null) */
function build(p: FishParts) {
  const g = new THREE.Group()
  g.name = 'cat-fish'
  const body = new THREE.Mesh(p.body, p.mat)
  body.castShadow = true
  body.raycast = () => {}
  g.add(body)
  // (the dish's line, as wide on the screen as the dish's pieces' are: its width in its own units, by how big it's drawn)
  const ink = new THREE.Mesh(p.body, p.ink)
  ink.raycast = () => {}
  dressInk(ink, p)
  body.add(ink)
  g.visible = false
  return g
}
export function makeCatFish(scene: THREE.Object3D) {
  const p = partsOf(scene)
  if (!p) return null
  // (the others he may take out for it made ready too, their programs with them: none made with the cat waiting)
  for (const id of CAT_FISH) partsOf(scene, id)
  const g = build(p)
  COPIES.add(g)
  return g
}
/** (item 1995) it's that fish now, as done as `done` (0 raw, out of the freezer; 1 just done), whole: every copy of it dressed so */
export function setCatFish(scene: THREE.Object3D, id: string, done: number) {
  const p = partsOf(scene, id)
  if (!p) return
  NOW.id = id
  p.looks.uCookA.value = p.looks.uCookB.value = done
  for (const g of COPIES) {
    const body = g.children[0] as THREE.Mesh, ink = body.children[0] as THREE.Mesh
    if (body.geometry === p.body) continue
    body.geometry = ink.geometry = p.body
    body.material = p.mat
    dressInk(ink, p)
  }
  biteFish(scene, 0)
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
/** (item 1292) a bite's reach (the model's units): through the fish's back and belly as well as its middle (its back and belly 0.06 either side of
 * the bites' middle line, its sides 0.05; the teeth's dips take a bite in to 0.72 of it). As wide as a bite's step (0.0617, 0.044 at the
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
 * dips in its edge, foodLook's 0.72 of it) */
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
