import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { norenBreeze } from '@/shops/grill/guestbar/lanterns'
import { AIR_MORE, WIND_NOW } from '@/shops/grill/guestbar/windNow'
import { RAIN_NOW } from '@/shops/grill/guestbar/shopFront'
import { leafFar, leafPace } from '@/game/world/rainLook'
import { reflectStudio } from '@/scene/render/studio'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'

/**
 * The bar stool (blender/stools.py), the till's two seats (blender/tillstools.py) and the potted bamboo (blender/barfurnish.py): drawn in the room's toon light, with
 * the room's ink line round them; the pot's glaze keeps a little gloss.
 */
const STOOL_URL = import.meta.env.BASE_URL + 'models/stool.glb'
const TILLSTOOL_URL = import.meta.env.BASE_URL + 'models/tillStool.glb'
const BAMBOO_URL = import.meta.env.BASE_URL + 'models/bambooPot.glb'
/** the tall clump of bamboo in its charred-cedar box out by the door (blender/bamboo.py, item 703) */
const DOOR_BAMBOO_URL = import.meta.env.BASE_URL + 'models/bamboo.glb'
const TOILET_URL = import.meta.env.BASE_URL + 'models/toilet.glb'
const WASH_URL = import.meta.env.BASE_URL + 'models/washStand.glb'
const GLOSSY = new Set(['StoolBrass', 'PotGlaze', 'WcChina', 'WcIvory', 'WcChrome', 'WcWater', 'WashBrass', 'WashMirror', 'WashBowl', 'WashSoap', 'WashFrame', 'BitWalnut',
  'JetPearl', 'JetSteel', 'JetAcrylic', 'TowelSteel', 'TowelAbs'])
/** a few made as asked (the owner's): the toilet's china a warm ivory, glazed (clear coat, a little rough); its chrome bright metal; the
 * paper holder's walnut with a soft sheen */
const FINISH: Record<string, { color?: string; roughness: number; metalness: number; clearcoat: number }> = {
  WcChina: { color: '#f4f4f0', roughness: 0.15, metalness: 0.05, clearcoat: 0.8 },
  WcChrome: { roughness: 0.2, metalness: 0.9, clearcoat: 0.3 },
  BitWalnut: { roughness: 0.45, metalness: 0, clearcoat: 0.35 },
  // (the hand dryer's pearl white shell, a little metal in it, its acrylic strip glossy black, its grille and the towel box brushed steel
  // (the owner's, 2026-11-10))
  JetPearl: { color: '#f4f3ef', roughness: 0.3, metalness: 0.4, clearcoat: 0.2 },
  JetAcrylic: { color: '#1b1e23', roughness: 0.1, metalness: 0, clearcoat: 0.8 },
  JetSteel: { roughness: 0.35, metalness: 0.85, clearcoat: 0 },
  TowelSteel: { color: '#c9ccd1', roughness: 0.38, metalness: 0.85, clearcoat: 0 },
  // (the paper towel box's engineering plastic (the owner's, 2026-11-10): a matt warm white, a soft sheen, no metal)
  TowelAbs: { color: '#f8fafc', roughness: 0.35, metalness: 0, clearcoat: 0.1 },
}
/** parts too thin or small for an ink line */
// (and the hand soap's glass and the soap in it, item 199: a black shell would be seen through the glass)
const UNINKED = /(Piping|Button|WcSeat|Wand|Screen|ArmFace|Leaves|Pebble|Moss|Node|Branch|Rail|Water|Mirror|Spout|Lever|Tap|Handle|Ring|Kumiko|Shoe|FootBrass|Rush|Panel|Slat|Drain|Pull|Pad\d|Vent|Lamp|Acrylic|Slit|Seam|Window|Slot|Grille|Nozzle|Sensor|Lock|TowelKey|SoapGlass|SoapLiquid)/

const made = new Map<string, THREE.Object3D>()
function toonOf(url: string, scene: THREE.Group) {
  const hit = made.get(url)
  if (hit) return hit.clone(true)
  const root = scene.clone(true)
  const mats = new Map<THREE.Material, THREE.Material>()
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    let t = mats.get(src)
    if (!t) {
      t = GLOSSY.has(src.name)
        // (the washroom's mirror kept a mirror: nearly smooth (the rest a little softened))
        ? new THREE.MeshPhysicalMaterial({ color: src.color.clone(), map: src.map, metalness: src.metalness, roughness: src.name === 'WashMirror' ? 0.04 : Math.max(0.2, src.roughness), clearcoat: 0.5,
          ...(FINISH[src.name] ? { ...FINISH[src.name], color: FINISH[src.name].color ? new THREE.Color(FINISH[src.name].color) : src.color.clone() } : {}) })
        // (the chair back's kumiko, and the bamboo's leaves (each a card, item 154): one picture, its gaps cut out by its alpha (tested, not
        // blended), seen from either side)
        : src.name === 'TillKumiko' || /Cutout/.test(src.name)
          ? new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map, alphaTest: 0.5, side: THREE.DoubleSide })
          : new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map, side: /Leaves/.test(m.name) ? THREE.DoubleSide : THREE.FrontSide })
      mats.set(src, t)
    }
    // (chrome real metal, the studio in it: with nothing to reflect it drew black (the cistern's spout, the owner saw))
    // (and the washroom's brass and mirror the same)
    if (/Chrome|^Wash(Brass|Mirror)$|^Jet(Pearl|Steel)$|^TowelSteel$/.test(src.name) && (t as THREE.MeshStandardMaterial).metalness > 0.3) reflectStudio(t as THREE.MeshStandardMaterial)
    m.material = t
    m.castShadow = !UNINKED.test(m.name)
    m.receiveShadow = true
  })
  inkModel(root, (m) => UNINKED.test(m.name), { width: 0.0012, weld: true })
  made.set(url, root)
  return root.clone(true)
}

/** a customer's stool, its cushion blue or (`red`) red (the owner's: the places' cushions in the two, by turns) */
export function StoolModel({ red = false }: { red?: boolean }) {
  const gltf = useGLTF(STOOL_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const r = toonOf(STOOL_URL, gltf.scene)
    // (the other colour's cushion and button taken off, before the stool's batched)
    const drop: THREE.Object3D[] = []
    r.traverse((o) => { if (/^Stool(Cushion|Button)/.test(o.name) && /Red$/.test(o.name) !== red) drop.push(o) })
    for (const o of drop) o.parent?.remove(o)
    return r
  }, [gltf, red])
  return <primitive object={obj} />
}
/** an unseen box over the bamboo pot, the size of its model (a batch's merged meshes take no pointer): what's said when it's pointed at */
export function BambooHit(props: { onPointerOver: (e: { stopPropagation: () => void }) => void; onPointerOut: () => void }) {
  const gltf = useGLTF(BAMBOO_URL) as unknown as { scene: THREE.Group }
  const box = useMemo(() => new THREE.Box3().setFromObject(gltf.scene), [gltf])
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3())
  return <mesh visible={false} position={mid} {...props}><boxGeometry args={[size.x * 0.8, size.y, size.z * 0.8]} /></mesh>
}
/** one of the till's two seats (blender/tillstools.py): the cashier's walnut chair with its kumiko back (`High`), a helper's stool of the same
 * make (`Low`), each stood at its own origin, facing -z */
export function TillStoolModel({ which }: { which: 'High' | 'Low' }) {
  const gltf = useGLTF(TILLSTOOL_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const one = toonOf(TILLSTOOL_URL, gltf.scene).getObjectByName(`TillStool${which}`)!
    one.position.set(0, 0, 0)
    return one
  }, [gltf, which])
  return <primitive object={obj} />
}
export function BambooModel() {
  const gltf = useGLTF(BAMBOO_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => toonOf(BAMBOO_URL, gltf.scene), [gltf])
  return <primitive object={obj} />
}
/** the tall clump of green bamboo out by the door (item 703), its box's foot's middle at its origin, in the doorway's frame's axes */
export function DoorBambooModel() {
  const gltf = useGLTF(DOOR_BAMBOO_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const o = toonOf(DOOR_BAMBOO_URL, gltf.scene)
    // (item 737, the owner's 「然後陰影要算出來」: out under the eave, in the sun, it casts and takes shadows: its culms, its box and its
    // leaves, these cut out by their picture (alphaTest: toonOf's Cutout), so the sun's map has them leaf shaped, not as cards; its batch
    // carries the flag on (StaticBatch))
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true } })
    return o
  }, [gltf])
  return <primitive object={obj} />
}
/**
 * (item 1044, the owner's 「門口的青竹也會隨風飄盪」) the door's bamboo in the street's air, as the door's noren is (guestbar/lanterns'
 * norenBreeze: the same gusts, so the two go together): each culm bent from the soil up, its top the most (h^1.7: the soil holds its foot),
 * out to the street and back along the way in's line and a little aside, a little lower as it bends; across the clump each culm a little
 * behind the next (SWAY_BANDS of them along it); its leaves fluttering in it the more. Done on the points of its own merged meshes each
 * frame (no program of its own: a shader of its own would be one more for each of its two materials; its draws as the batch made them, a
 * material each and its ink line), the box, the soil and the pebbles as they stand; out of the room's merge (noWorld), its bounds grown by
 * the sway. In its own units (the planter 0.3 across, its soil 0.27 up, the culms to 2.45 over it: the first one again, item 1048): SWAY_AMP
 * at a culm's top in a full gust, about 2% of its height
 */
const SWAY_SOIL = 0.27, SWAY_H = 2.3, SWAY_AMP = 0.045, SWAY_FLUTTER = 0.006, SWAY_BANDS = 16
/** (item 1686) in a typhoon's wind: leant over along the street the way it blows (SWAY_LEAN at a culm's top in the hardest gust, 4% of its
 * height, a bamboo bowed), its leaves fluttering SWAY_GUST_FLUTTER times as much; the gusts' own sway more already (norenBreeze's airMul) */
const SWAY_LEAN = 0.09, SWAY_GUST_FLUTTER = 2.5
/** how quick the leaves' flutter is (radians a second) in the street's air; (item 1821) under the rain's drops quicker and further, the harder it
 * rains (game/world/rainLook's leafPace, leafFar), never further than the hardest gust has them (the most of the two, not both) */
const SWAY_PACE = 7.1
/** the most it's carried anywhere (its bounds grown by it) */
const SWAY_REACH = SWAY_AMP * (1 + AIR_MORE) + SWAY_LEAN + SWAY_FLUTTER * (1 + SWAY_GUST_FLUTTER)
const SWAY_DX = 0.3 / Math.hypot(0.3, 0.95), SWAY_DZ = 0.95 / Math.hypot(0.3, 0.95)
type SwayPart = { geo: THREE.BufferGeometry; attr: THREE.BufferAttribute; base: Float32Array; k: Float32Array; band: Uint8Array; ph: Float32Array | null }
/** (only while it's in view, or nearly: SWAY_NEAR more round it in its own units, for its shadow on the ground beside it) */
const SWAY_NEAR = 1.0
const SWAY_FRUSTUM = new THREE.Frustum(), SWAY_PROJ = new THREE.Matrix4(), SWAY_SPHERE = new THREE.Sphere()
export function DoorBambooSway() {
  const gltf = useGLTF(DOOR_BAMBOO_URL) as unknown as { scene: THREE.Group }
  const sway = useMemo(() => {
    const o = toonOf(DOOR_BAMBOO_URL, gltf.scene)
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true } })
    // (the model as made, shared by every copy: what's left whole by the merge (the leaves, one mesh already) is copied before it's moved)
    const shared = new Set<THREE.BufferGeometry>()
    made.get(DOOR_BAMBOO_URL)?.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g) shared.add(g) })
    mergeByMaterial(o)
    o.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(o.matrixWorld).invert()
    const meshes: THREE.Mesh[] = []
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) meshes.push(m as THREE.Mesh) })
    const parts: SwayPart[] = []
    for (const me of meshes) {
      if (shared.has(me.geometry)) {
        me.geometry = me.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, me.matrixWorld))
        o.add(me)
        me.position.set(0, 0, 0)
        me.quaternion.identity()
        me.scale.set(1, 1, 1)
      }
      me.userData.noWorld = true
      const geo = me.geometry, attr = geo.attributes.position as THREE.BufferAttribute, n = attr.count
      const base = Float32Array.from(attr.array as ArrayLike<number>)
      const k = new Float32Array(n), band = new Uint8Array(n)
      const leaf = /Cutout/.test((me.material as THREE.Material).name) || /Leaves/.test(me.name)
      const ph = leaf ? new Float32Array(n) : null
      for (let i = 0; i < n; i++) {
        const x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2]
        const h = (y - SWAY_SOIL) / SWAY_H
        k[i] = h > 0 ? Math.pow(Math.min(1.2, h), 1.7) : 0
        // (where across the clump it stands: its culm's place in the gusts' passing (the clump 0.45 wide, its culms arched 0.8 out))
        band[i] = Math.max(0, Math.min(SWAY_BANDS - 1, Math.floor(((x + 0.25) * 1.2 + (z + 0.2) * 0.8) / 1.4 * SWAY_BANDS)))
        if (ph) ph[i] = x * 31 + z * 27 + y * 13
      }
      geo.computeBoundingSphere()
      if (geo.boundingSphere) geo.boundingSphere.radius += SWAY_REACH * 2
      parts.push({ geo, attr, base, k, band, ph })
    }
    // (all of it in one sphere, in its own frame (its parts' points are), for the test whether it's in view)
    const box = new THREE.Box3()
    for (const p of parts) { p.geo.computeBoundingBox(); if (p.geo.boundingBox) box.union(p.geo.boundingBox) }
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    sphere.radius += SWAY_REACH * 2 + SWAY_NEAR
    return { o, parts, sphere }
  }, [gltf])
  // (its points' own copies, let go as it goes)
  useEffect(() => () => { for (const p of sway.parts) p.geo.dispose() }, [sway])
  const wind = useMemo(() => new Float32Array(SWAY_BANDS), [])
  // (item 1821: how far on the leaves' flutter is, run on by the time since the frame before: its rate changes with the rain, with no jump)
  const leafT = useRef({ at: 0, last: 0 })
  useFrame(({ clock, camera }) => {
    // (not while it's out of view: its points left as they were, and none sent to the card again (0.12 ms a frame and its buffers sent,
    // looked at or not); back in view, at once where the time has it (the sway's the time's, not the last frame's))
    SWAY_PROJ.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    SWAY_FRUSTUM.setFromProjectionMatrix(SWAY_PROJ)
    if (!SWAY_FRUSTUM.intersectsSphere(SWAY_SPHERE.copy(sway.sphere).applyMatrix4(sway.o.matrixWorld))) return
    const t = clock.elapsedTime
    for (let b = 0; b < SWAY_BANDS; b++) wind[b] = norenBreeze(t, b * 0.22) * SWAY_AMP
    // (item 1686: leant along the street with the typhoon's wind, the more in a gust; its leaves all a-flutter)
    const lean = WIND_NOW.dir * SWAY_LEAN * WIND_NOW.k, flutter = SWAY_FLUTTER * (1 + Math.max(SWAY_GUST_FLUTTER * WIND_NOW.k, leafFar(RAIN_NOW.k)))
    const L = leafT.current
    L.at += (t - L.last) * SWAY_PACE * leafPace(RAIN_NOW.k)
    L.last = t
    for (const p of sway.parts) {
      const a = p.attr.array as Float32Array, n = p.attr.count, { base, k, band, ph } = p
      for (let i = 0; i < n; i++) {
        const kk = k[i]
        if (kk === 0) continue
        let d = kk * wind[band[i]], fy = 0
        if (ph) { const f = kk * flutter * Math.sin(L.at + ph[i]); d += f; fy = f * 0.5 }
        const j = 3 * i, ln = kk * lean
        a[j] = base[j] + d * SWAY_DX + ln
        a[j + 1] = base[j + 1] - (Math.abs(d) + Math.abs(ln)) * 0.12 * kk + fy
        a[j + 2] = base[j + 2] + d * SWAY_DZ
      }
      p.attr.needsUpdate = true
    }
  })
  return <primitive object={sway.o} />
}
/** unseen boxes over the door's bamboo, its planter and over it its culms' own reach (their lean to the building's side, their arch out to
 * the street), not its leaves' spread: what's said when it's pointed at. (Item 849: the whole clump's box at 0.6 a side, as it was, reached
 * 11 cm into the fish lantern's box beside it once the culms arched out, so pointing at the fish lit the bamboo; the culms' own box keeps
 * 2 cm off it) */
export function DoorBambooHit(props: { onPointerOver: (e: { stopPropagation: () => void }) => void; onPointerOut: () => void }) {
  const gltf = useGLTF(DOOR_BAMBOO_URL) as unknown as { scene: THREE.Group }
  const boxes = useMemo(() => {
    gltf.scene.updateMatrixWorld(true)
    return [/^Planter/, /^BambooCulm/].map((re) => {
      const b = new THREE.Box3()
      gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && re.test(o.name)) b.expandByObject(o) })
      return b
    }).filter((b) => !b.isEmpty()).map((b) => ({ mid: b.getCenter(new THREE.Vector3()), size: b.getSize(new THREE.Vector3()) }))
  }, [gltf])
  return (
    <>
      {boxes.map((b, i) => (
        <mesh key={i} visible={false} position={b.mid} {...props}><boxGeometry args={[b.size.x, b.size.y, b.size.z]} /></mesh>
      ))}
    </>
  )
}
// (the toilet and the hand-wash counter (blender/wc.py) are drawn by rooms/Restroom from these same files, in its toon light (toonOf):
// their download started here)
export { toonOf }
useGLTF.preload(TOILET_URL)
useGLTF.preload(WASH_URL)
useGLTF.preload(STOOL_URL)
useGLTF.preload(TILLSTOOL_URL)
useGLTF.preload(BAMBOO_URL)
useGLTF.preload(DOOR_BAMBOO_URL)
