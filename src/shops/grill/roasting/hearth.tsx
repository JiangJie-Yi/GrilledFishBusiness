import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SALT_TOP, surfaceY } from '@/game/kitchen/coalPile'
import { EMBERS_AT } from '@/game/kitchen/coalTower'
import { offHearth } from '@/game/kitchen/hearthBox'
import { ashMaterial, useBinchotan } from '@/shops/grill/kitchen/binchotanModel'
import { HEARTH } from '@/shops/grill/kitchen/hearthStore'
import { ALONG, FIRE_SHIFT, LAY, COOK_NOTCH, SOUS_NOTCH } from '@/shops/grill/bar'

/**
 * How much bigger the fire's things (its coals, the reach of its ring) are drawn than they were modelled. Item 1090, the owner's 「幫我縮小約剩一半左右大小。這樣老闆在烤的時候才不會手過長要深
 * 很遠的情況。」: 1.3 it was; 0.8 since, the ring of skewers (RING_FOOT) and the potatoes drawn in with it. (Item 2025: the hearth itself is game/kitchen/hearthBox's and roasting/hearthBed's now;
 * the fire's middle and the ring round it, where that item put them)
 */
export const PIT_SCALE = 0.8
export const PIT_TALL = 1.3
/** how much higher the pit (its coals and net) stands than it was modelled, with the flames and smoke over it */
export const PIT_LIFT = 0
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
/** two of them, flat on the salt: round the crib's foot, and (item 2025) a smaller one under the net, round the embers there */
const POOLS = (() => {
  const pool = (x: number, z: number, wide: number) => new THREE.PlaneGeometry(wide, wide).rotateX(-Math.PI / 2).translate(x, 0, z)
  return mergeGeometries([pool(0, 0, 1.15), pool(EMBERS_AT.x, EMBERS_AT.z, 0.74)])!
})()
/**
 * What's lying on the salt between and under the sticks and out past their feet (item 1835): flakes of ash, pale and grey, lying flat on it
 * (blender/binchotan.py's BinAsh: none on a point, none in the air), and black bits of charcoal with a faint red in them while the fire's up;
 * and a pool of orange light on the salt, where the most of it's burning. (Item 2025: none of the ash or the bits on it as it's just been combed; more and more of them as the night goes on
 * (HEARTH.litter), those nearest the fire first)
 */
export const EmberBed = memo(EmberBedImpl)
function EmberBedImpl({ fuel }: { fuel: { current: number } }) {
  const lumps = useMemo(() => {
    let seed = 23
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const groups: { m: THREE.Matrix4[]; k: number }[] = [{ m: [], k: 0.06 }, { m: [], k: 0 }, { m: [], k: 0.05 }]
    // (fine and many, flatter, crumbled, heaped more toward the middle where the sticks burn down, smaller and fewer out at their feet)
    for (let i = 0; i < 132; i++) {
      const a = rnd() * Math.PI * 2, far = (Math.floor(i / 3) + rnd()) / 44, r = 0.07 + 0.46 * far ** 0.9
      const bit = i % 3 === 2, x = Math.cos(a) * r, z = Math.sin(a) * r, s = (0.45 + rnd() * 0.85) * (1 - 0.4 * far) * (bit ? 0.55 : 1)
      // (lying flat, only turned about the vertical, its flat underside a hair into the salt so no gap shows under it)
      const q = new THREE.Quaternion().setFromAxisAngle(UP_AXIS, rnd() * 6.28)
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, surfaceY(x, z, PIT_LIFT) - 0.001, z), q, new THREE.Vector3(s * (0.85 + rnd() * 0.5), s * ((bit ? 0.9 : 0.35) + rnd() * 0.4), s * (0.85 + rnd() * 0.5)))
      groups[i % 3].m.push(m)
    }
    return groups
  }, [])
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
      const im = refs.current[i]
      if (im) { im.count = Math.round(lumps[i].m.length * Math.min(1, Math.max(0, HEARTH.litter))); im.visible = im.count > 0 }
      const flick = 0.85 + 0.15 * Math.sin(t * (2.1 + i) + i * 1.7)
      // (ash of what's burnt through: at most a faint red in it while the fire's up)
      m.emissiveIntensity = lumps[i].k * Math.min(1.2, f) * flick
    })
    if (pool.current) {
      pool.current.visible = f > 0.03
      ;(pool.current.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, 1.25 * f) * (0.94 + 0.06 * Math.sin(t * 3.1))
    }
  })
  return (
    <>
      {lumps.map((gr, i) => <instancedMesh key={i} ref={(m) => { refs.current[i] = m }} args={[bin.ash(i * 2), mats[i], gr.m.length]} frustumCulled={false} receiveShadow />)}
      {/* (just over the furrows' tops) */}
      <mesh ref={pool} geometry={POOLS} position-y={PIT_LIFT + SALT_TOP + 0.006} renderOrder={2}>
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
/** the way the charcoal's rows run in its bed: along the table, as the hearth's frame does (item 211) */
export const BED_TURN = Math.atan2(ALONG.z, ALONG.x)
export const PIT_PARTS = /^(Charcoal|BinchotanHeap)/
/** (item 2025) the model's own hearth (blender/grilledfish.py's): not drawn, the frame and the salt roasting/hearthBed's now */
export const OLD_HEARTH = /^(FirePit|Stone|Robuchi)/
/**
 * (item 1090) where the skewers stand round the fire: their feet on a squared ring square to the hearth's frame (its length along ALONG, its
 * width across it, LAY): a superellipse, |u|^4 + |v|^4 the same all round, as the model's ring (blender/grilledfish.py's ring_at), which
 * was square to the model and not to the frame (turned 36° from it). (Item 2025: further out, a hand clear of the charcoal leant round the tower, its feet out to
 * 0.52: 0.68 by 0.59 it was); and the potatoes in the ash between the two
 */
export const RING_FOOT = { along: 0.84, across: 0.74 }
export const TUBER_R = 0.62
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
/** a thing at `at` (from the fire's middle) of reach `r`, or a w x d board turned to the table, moved out of the square hearth the short way */
export function clearOfHearth(at: THREE.Vector3, r: number, w = 0, d = 0) {
  for (let k = 0; k < 2; k++) {
    const [du, dv] = offHearth(at.dot(ALONG), at.dot(LAY), r, w, d)
    at.addScaledVector(ALONG, du).addScaledVector(LAY, dv)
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
