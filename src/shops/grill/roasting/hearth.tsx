import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { surfaceY } from '@/game/kitchen/coalPile'
import { ashMaterial, useBinchotan } from '@/shops/grill/kitchen/binchotanModel'
import { HEARTH_HEAT } from '@/shops/grill/kitchen/coalLayer'
import { paintPit } from './saltBed'
import { ALONG, FIRE_SHIFT, LAY, COOK_NOTCH, SOUS_NOTCH } from '@/shops/grill/bar'

/**
 * How much bigger the fire pit (its bed, its frame, its coals) is drawn than it was modelled: across it (x, z), and up (PIT_TALL). Item 1090,
 * the owner's 「幫我縮小約剩一半左右大小。這樣老闆在烤的時候才不會手過長要深很遠的情況。」, a red box from the net to his side of the frame: 1.3 it
 * was every way, the frame's outer half 1.21 across the table and its middle 2.3 from where he stood, a long reach over a wide border of ash;
 * 0.8 across now (that half 0.744, the whole six tenths as wide), its heights as they were (the frame, the salt and all on it), the ring
 * of skewers (RING_FOOT) and the potatoes drawn in with it, and the seasoning ledge, the notch and his place in as far (0.465)
 */
export const PIT_SCALE = 0.8
export const PIT_TALL = 1.3
/** (item 1090) the salt's mound drawn flatter and set up higher: narrower, its shoulder went steep (past 15° 0.3 out from the middle: the coal
 * bed's rows lay tipped up it), and the net's trivet (its feet 0.4 out) stood off it; its rise half what it was (SALT_BOOST) and the
 * whole of it SALT_UP higher, as high under the trivet's feet as it was (0.19), the bed's sticks lying flat out to 0.5 (game/coalPile's
 * SALT_*, fitted to it) */
export const SALT_BOOST = 0.6215, SALT_UP = 0.0945
/** how much higher the pit (its stones, coals and net) stands than it was modelled, with the flames and smoke over it */
export const PIT_LIFT = 0
/**
 * The pit's ground texture is white salt inside and brown earth out to a fading rim: the earth is kept, but darkened and browned further out
 * like ground scorched by heat, and the disc drawn a little smaller (PIT_GROUND); the salt combed round by the frame and grey with ash in by
 * the fire (saltBed, item 1835).
 */
export const PIT_GROUND = 0.9
/** a picture's pixels on a canvas of its own, to be painted over, and the picture made of it, placed as the one it was drawn from */
function canvasOf(t: THREE.Texture | null) {
  const img = t?.image as CanvasImageSource & { width: number; height: number } | undefined
  if (!t || !img || typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0)
  const px = g.getImageData(0, 0, c.width, c.height)
  return { px, done: () => { g.putImageData(px, 0, 0); return Object.assign(new THREE.CanvasTexture(c), { flipY: t.flipY, colorSpace: t.colorSpace, anisotropy: t.anisotropy }) } }
}
export function scorchEarth(mesh: THREE.Mesh) {
  const mat = mesh.material as THREE.MeshStandardMaterial
  const colour = canvasOf(mat.map), normal = canvasOf(mat.normalMap)
  if (!colour) return
  const { width, height } = colour.px, same = normal?.px.width === width && normal.px.height === height
  paintPit(colour.px.data, same ? normal.px.data : null, width, height)
  mat.map = colour.done()
  if (same) mat.normalMap = normal.done()
  mat.transparent = true
  // (the ground is drawn first and writes its depth, so the scene's shadow-only floor, which sits a hair under it, can never be drawn over the
  // salt from any angle: that was the net's and the coals' shadows laid across it as stripes)
  mat.depthWrite = true
  mat.alphaTest = 0.06
  mesh.renderOrder = -2
  mat.needsUpdate = true
}
/** the soft orange pool of light a heap of embers throws on the salt round it: a radial gradient, drawn once. Laid over the salt, not added to it
 * (item 1835: bright under the lamp as it is, light added only bleached it, and the gaps in the fire looked white-hot) */
const EMBER_GLOW = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, 'rgba(255,118,28,0.88)'); gr.addColorStop(0.4, 'rgba(255,120,36,0.62)'); gr.addColorStop(0.72, 'rgba(255,128,48,0.26)'); gr.addColorStop(1, 'rgba(255,140,60,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace })
})()
/** how wide that pool is */
const POOL = 1.15
/**
 * The salt as it's drawn (the pit's own faces, in the dish's frame: up to 8 mm off surfaceY, which is fitted to them): how high it is at a spot,
 * for what lies on it; and the sheet the pool of light is laid on, those same faces 2 mm up. (A flat sheet, item 1090's, stood off the salt toward
 * its edge and washed the sticks' feet orange; one bent to surfaceY went under the salt here and there, and it showed through in pale patches with
 * straight edges.)
 */
function saltOf(root: THREE.Object3D) {
  const pit = root.getObjectByName('FirePit') as THREE.Mesh, sheet = new THREE.BufferGeometry()
  pit.updateMatrix()
  sheet.setAttribute('position', pit.geometry.attributes.position.clone()).setIndex(pit.geometry.index!.clone()).applyMatrix4(pit.matrix)
  const p = sheet.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / POOL + 0.5, 0.5 - p.getZ(i) / POOL], i * 2)
  sheet.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const ray = new THREE.Raycaster(), body = new THREE.Mesh(sheet), from = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0)
  return { sheet, at: (x: number, z: number) => { ray.set(from.set(x, 1, z), down); return ray.intersectObject(body)[0]?.point.y ?? surfaceY(x, z, PIT_LIFT) } }
}
/**
 * What's lying in the ash between and under the sticks and out past their feet (item 1835): flakes of ash, pale and grey, lying flat on the salt
 * (blender/binchotan.py's BinAsh: none on a point, none in the air), and black bits of charcoal with a faint red in them while the fire's up;
 * and a pool of orange light on the salt, where the most of it's burning.
 */
export const EmberBed = memo(EmberBedImpl)
function EmberBedImpl({ fuel, root }: { fuel: { current: number }; root: THREE.Object3D }) {
  const salt = useMemo(() => saltOf(root), [root])
  useEffect(() => () => salt.sheet.dispose(), [salt])
  const lumps = useMemo(() => {
    let seed = 23
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const groups: { m: THREE.Matrix4[]; k: number }[] = [{ m: [], k: 0.06 }, { m: [], k: 0 }, { m: [], k: 0.05 }]
    // (fine and many, flatter, crumbled, heaped more toward the middle where the sticks burn down, smaller and fewer out at their feet)
    for (let i = 0; i < 132; i++) {
      const a = rnd() * Math.PI * 2, far = rnd() ** 0.9, r = 0.48 * far
      const bit = i % 3 === 2, x = Math.cos(a) * r, z = Math.sin(a) * r, s = (0.45 + rnd() * 0.85) * (1 - 0.4 * far) * (bit ? 0.55 : 1)
      // (lying flat, only turned about the vertical, its flat underside a hair into the salt so no gap shows under it)
      const q = new THREE.Quaternion().setFromAxisAngle(UP_AXIS, rnd() * 6.28)
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, salt.at(x, z) - 0.002, z), q, new THREE.Vector3(s * (0.85 + rnd() * 0.5), s * ((bit ? 0.9 : 0.35) + rnd() * 0.4), s * (0.85 + rnd() * 0.5)))
      groups[i % 3].m.push(m)
    }
    return groups
  }, [salt])
  const bin = useBinchotan()
  // (the flakes pale and ashen, cooler than the salt, as the ash on the sticks is; the bits black)
  const mats = useMemo(() => lumps.map((_, i) => { const m = ashMaterial(bin); m.emissive.set('#a8280a'); m.color.fromArray([[1.5, 1.62, 1.75], [0.95, 1.02, 1.1], [0.07, 0.065, 0.065]][i]); return m }), [lumps, bin])
  const refs = useRef<(THREE.InstancedMesh | null)[]>([])
  const pool = useRef<THREE.Mesh>(null)
  useLayoutEffect(() => {
    lumps.forEach((gr, i) => { const im = refs.current[i]; if (im) { gr.m.forEach((m, j) => im.setMatrixAt(j, m)); im.instanceMatrix.needsUpdate = true } })
  }, [lumps])
  useFrame(({ clock }) => {
    const f = Math.max(0, fuel.current), t = clock.elapsedTime
    mats.forEach((m, i) => {
      const flick = 0.85 + 0.15 * Math.sin(t * (2.1 + i) + i * 1.7)
      // (ash of what's burnt through: at most a faint red in it while the fire's up)
      m.emissiveIntensity = lumps[i].k * Math.min(1.2, f) * flick
    })
    if (pool.current) {
      pool.current.visible = f > 0.03
      // (its middle where the fire's is: coalLayer's)
      EMBER_GLOW?.offset.set(-HEARTH_HEAT.x / POOL, HEARTH_HEAT.y / POOL)
      ;(pool.current.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, 1.25 * f) * (0.94 + 0.06 * Math.sin(t * 3.1))
    }
  })
  return (
    <>
      {lumps.map((gr, i) => <instancedMesh key={i} ref={(m) => { refs.current[i] = m }} args={[bin.ash(i * 2), mats[i], gr.m.length]} frustumCulled={false} receiveShadow />)}
      <mesh ref={pool} geometry={salt.sheet} position-y={0.002} renderOrder={2}>
        <meshBasicMaterial map={EMBER_GLOW} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  )
}
/** the most sticks of charcoal the bed holds at once, and how long one lasts once it's burning, in game seconds (it burns down to a third of its length, then it's ash) */
export const UP_AXIS = new THREE.Vector3(0, 1, 0)
export const COAL_LAST_S = 300
/** how far through its life one the fire's level holds burning stays: glowing, short of where its ash coat starts (0.72) */
export const COAL_HOLD_S = 0.6 * COAL_LAST_S
/** how long a fresh stick of charcoal takes to kindle to red-hot, in game seconds */
export const COAL_KINDLE_S = 22
/** how much higher the salt is heaped in the pit than it was modelled */
export const PIT_SALT_RISE = 2.4
/** the way the charcoal's rows run in its bed: along the table, as the hearth's frame does (item 211) */
export const BED_TURN = Math.atan2(ALONG.z, ALONG.x)
export const PIT_PARTS = /^(FirePit|Stone|Robuchi|Charcoal|BinchotanHeap)/
/**
 * (item 1090) where the skewers stand round the fire: their feet on a squared ring square to the hearth's frame (its length along ALONG, its
 * width across it, LAY), between the coal bed's edge (its sticks out to 0.51 each way, a layer turned a little) and the frame's inside
 * (0.751 along, 0.64 across): a superellipse, |u|^4 + |v|^4 the same all round, as the model's ring (blender/grilledfish.py's ring_at), which
 * was square to the model and not to the frame (turned 36° from it); and the potatoes in the ash as far out, just inside the frame
 */
export const RING_FOOT = { along: 0.68, across: 0.59 }
export const TUBER_R = 0.55
/** the ring's distance from the fire's middle toward (x, z) (the dish's frame) */
export function ringFootR(x: number, z: number) {
  const r = Math.hypot(x, z) || 1, u = (x * ALONG.x + z * ALONG.z) / r, v = (x * LAY.x + z * LAY.z) / r
  return 1 / ((Math.abs(u) / RING_FOOT.along) ** 4 + (Math.abs(v) / RING_FOOT.across) ** 4) ** 0.25
}
/** (item 1090) how deep a skewer's foot stands in the salt; how much of a potato's height is in it (item 582: its lower four tenths) */
export const FOOT_SINK = 0.02, TUBER_SINK = 0.4
/** how often the kitchen says a side couldn't be had (real ms): once, then not again for a while (item 229) */
export const SIDE_SAY_MS = 90000
/** the stone ring's outer edge: nothing can be pushed into the fire */
export const RING_CLEAR = 1.15 * PIT_SCALE
/** the square hearth's frame (炉縁, blender/grilledfish.py IRORI_IN + IRORI_W), its outer half-width as drawn: square to the table, along
 * ALONG and LAY; nothing is set down on it or inside it (sized so the table's front row of plates, bowls and the board stand clear of it) */
export const HEARTH_HALF = (0.8 + 0.13) * PIT_SCALE
/** the hearth a little longer along the table than across it (an oblong 囲炉裏): its frame and bed stretched this much along */
export const HEARTH_LONG = 1.15
/** a thing at `at` (from the fire's middle) of reach `r`, or a w x d board turned to the table, moved out of the square hearth the short way */
export function clearOfHearth(at: THREE.Vector3, r: number, w = 0, d = 0) {
  for (let k = 0; k < 2; k++) {
    const u = at.dot(ALONG), v = at.dot(LAY)
    const hu = HEARTH_HALF * HEARTH_LONG + r + w / 2, hv = HEARTH_HALF + r + d / 2
    if (Math.abs(u) < hu && Math.abs(v) < hv) {
      if (hu - Math.abs(u) < hv - Math.abs(v)) at.addScaledVector(ALONG, Math.sign(u || 1) * hu - u)
      else at.addScaledVector(LAY, Math.sign(v || 1) * hv - v)
    }
    // (nor over the notch cut into the table's front: moved along to its nearer side, where there's table under it)
    const a = at.dot(ALONG) + FIRE_SHIFT.dot(ALONG), l = at.dot(LAY) + FIRE_SHIFT.dot(LAY)
    const [n0, n1] = COOK_NOTCH.along, ha = r + w / 2
    if (l + r + d / 2 > COOK_NOTCH.lay[0] && a + ha > n0 && a - ha < n1) at.addScaledVector(ALONG, a - n0 < n1 - a ? n0 - ha - a : n1 + ha - a)
    // (nor over the third cook's bay at its far end: moved across to its nearer side)
    const [m0, m1] = SOUS_NOTCH.lay, hl = r + d / 2
    if (a + ha > SOUS_NOTCH.along[0] && l + hl > m0 && l - hl < m1) at.addScaledVector(LAY, l - m0 < m1 - l ? m0 - hl - l : m1 + hl - l)
  }
}
/** whether a round thing at (a, l) (the table's frame) of reach r is over the third cook's bay, where there's no top */
export const overSousBay = (a: number, l: number, r: number) => a + r > SOUS_NOTCH.along[0] && l + r > SOUS_NOTCH.lay[0] && l - r < SOUS_NOTCH.lay[1]
