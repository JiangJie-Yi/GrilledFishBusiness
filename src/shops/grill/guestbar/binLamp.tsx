// The lamp over the bins before the shop (item 1190, the owner's 「晚上會有盞燈打再垃圾桶區域，注意是僅有外面」, his shot the dumpster and the
// three recycling bins on the front gravel by night, dark): a yard lamp as a Japanese back street has one over its rubbish, an enamel shade
// (ホーロー笠, green outside, white in) hung from a bracket off a slim steel post. The post stands in the gap between the dumpster and the
// recycling bins against the plinth, its bracket out over them (0.9 m: the shade a little before their fronts, so their fronts and their
// lids are lit, not only the gravel). From dusk to dawn its bulb is lit and its light thrown down on them, and only outside: the shop's floor
// behind the bins stands higher than the gravel, so the cone leans back from the bulb no further than the line from it to the floor's front
// edge (BACK_LEAN under that line's 33°): nothing of the shop behind is lit (the dumpster's lids' last few centimetres at their hinges fall
// just outside it). By day it's out. Its light is in the scene from the first (a spot hung in the scene's root, following the bulb, as
// AnchoredLight's points are): only its intensity changes, with the bulb's colour, the glow round it and the shade's lit inside (no light
// added or taken away, no material compiled anew). Pointed at, it's named (nothing to do with it: no glow).
import { useEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { warmLater } from '@/scene/render/Prewarm'
import { nameOver } from '@/shops/grill/bar'
import { skyNow } from '@/shops/grill/dining/ambient'

/** its sizes (metres; the post's foot on the gravel at the origin, the bracket out along +z, the street's way): the post's radius and top,
 * its foot's plate; the bracket's height, reach and radius, the brace under it; the stem down to the shade; the shade's top (where the stem
 * goes in) and the bulb's middle under it */
const POST_R = 0.035, POST_TOP = 2.88, FOOT = 0.12
const ARM_Y = 2.8, ARM_L = 0.9, ARM_R = 0.02, BRACE = { y0: 2.47, z1: 0.48 }
const SHADE_TOP = ARM_Y - 0.12, BULB_Y = SHADE_TOP - 0.085
/** its light: how far the cone's axis leans out toward the street from straight down, how wide it is (half its angle) and how soft its edge;
 * its back edge then leans back by BACK_LEAN (the angle less the lean), under the 33° of the line from the bulb, 0.5 before the floor's edge
 * and 1.8 m over it, to the shop's floor's front edge; its intensity (candela) and colour (a warm bulb's) */
const AXIS_LEAN = 0.4, CONE = 0.96, SOFT = 0.4
export const BACK_LEAN = CONE - AXIS_LEAN
const CD = 60, WARM = '#ffd08f'
/** how fast it comes on and goes out (a bulb's: a little under half a second) */
const FADE = 5

const NO_RAY = () => {}
/** an open tube from a to b (the metres' frame): no caps, its ends always inside something */
function tube(a: THREE.Vector3, b: THREE.Vector3, r: number, sides: number) {
  const d = b.clone().sub(a)
  const g = new THREE.CylinderGeometry(r, r, d.length(), sides, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g.toNonIndexed()
}
/** a ball (twenty faces, no fan): the post's finial, the bracket's elbow */
function knob(at: THREE.Vector3, r: number) {
  const g = new THREE.IcosahedronGeometry(r, 0)
  g.translate(at.x, at.y, at.z)
  return g
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** the steel: the post, its foot's plate, its finial; the bracket, its elbow, its brace; the stem and the socket, one shape */
const STEEL_GEO = (() => {
  const plate = new THREE.BoxGeometry(FOOT, 0.012, FOOT)
  plate.translate(0, 0.006, 0)
  const g = mergeGeometries([
    tube(V(0, 0.004, 0), V(0, POST_TOP, 0), POST_R, 10),
    plate.toNonIndexed(),
    knob(V(0, POST_TOP + 0.03, 0), 0.045),
    tube(V(0, ARM_Y, 0), V(0, ARM_Y, ARM_L), ARM_R, 8),
    knob(V(0, ARM_Y, ARM_L), 0.028),
    tube(V(0, BRACE.y0, 0.02), V(0, ARM_Y - 0.01, BRACE.z1), 0.012, 6),
    tube(V(0, ARM_Y, ARM_L), V(0, SHADE_TOP - 0.01, ARM_L), 0.014, 6),
    tube(V(0, SHADE_TOP + 0.01, ARM_L), V(0, SHADE_TOP - 0.05, ARM_L), 0.022, 8),
  ])!
  return g
})()
/** the shade: an enamel dish, its collar round the socket, flaring out and down to a rolled rim (16 round: a lathe, its top left open over
 * the socket); its outside and its inside the same shape, each drawn from its own side */
const SHADE_GEO = (() => {
  // (from the rim up to the collar: a lathe's faces face out of a profile drawn upward)
  const pts = [[0.198, -0.132], [0.19, -0.122], [0.165, -0.098], [0.11, -0.05], [0.05, -0.012], [0.026, 0]].map(([r, y]) => new THREE.Vector2(r, y))
  const g = new THREE.LatheGeometry(pts, 16)
  g.translate(0, SHADE_TOP, ARM_L)
  return g
})()
/** the bulb: a pear of glass under the socket */
const BULB_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(0.038, 1)
  g.scale(1, 1.15, 1)
  g.translate(0, BULB_Y, ARM_L)
  return g
})()
const STEEL = new THREE.MeshToonMaterial({ color: '#34393a' })
const ENAMEL = new THREE.MeshToonMaterial({ color: '#2f5d43', side: THREE.FrontSide })
/** the shade's inside: white enamel, lit by its bulb by night (its emissive's strength: none by day) */
const INSIDE = new THREE.MeshToonMaterial({ color: '#f1efe6', side: THREE.BackSide, emissive: new THREE.Color('#ffdca6'), emissiveIntensity: 0 })
/** the bulb's glass: grey by day, glowing by night (its colour between the two) */
const BULB_OFF = new THREE.Color('#d9d6cf'), BULB_ON = new THREE.Color('#fff1c9')
const BULB = new THREE.MeshBasicMaterial({ color: BULB_OFF.clone(), toneMapped: false })
/** the glow round the bulb by night: a soft round of warm light, added to what's behind it */
const GLOW_TEX = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,240,210,1)')
  r.addColorStop(0.25, 'rgba(255,214,150,0.55)')
  r.addColorStop(1, 'rgba(255,200,120,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const GLOW = new THREE.SpriteMaterial({ map: GLOW_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffd9a0', opacity: 0 })
// (its program made with the scene as it loads (rule 7: a game loaded by day shows it first at dusk, in the hours): a copy, never shown)
warmLater(new THREE.Sprite(GLOW))
/** what its tag says */
export const BIN_LAMP_TIP = ['外燈', '天一暗就自己亮起來，照著門外的垃圾桶區'] as const
/** lit from dusk to dawn (a light-sensing lamp's: on as the day goes, off as it comes) */
const litNow = () => { const s = skyNow(); return s === 'dusk' || s === 'night' }

export function BinLamp() {
  const scene = useThree((s) => s.scene)
  const bulbMark = useRef<THREE.Object3D>(null)
  const aimMark = useRef<THREE.Object3D>(null)
  const light = useRef<THREE.SpotLight>(null)
  const glow = useRef<THREE.Sprite>(null)
  // (its aim: in the scene's root with the light, where the light's direction is taken from)
  const target = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene, target])
  // (how lit it is, 0 out to 1 on: as the page is at the start, so a game loaded by night has it on from its first frame)
  const k = useRef(litNow() ? 1 : 0)
  const shown = useRef(-1)
  useFrame((_, delta) => {
    const l = light.current, b = bulbMark.current, a = aimMark.current
    if (!l || !b || !a) return
    b.getWorldPosition(l.position)
    a.getWorldPosition(target.position)
    target.updateMatrixWorld()
    const want = litNow() ? 1 : 0
    if (k.current !== want) k.current = want > k.current ? Math.min(1, k.current + delta * FADE) : Math.max(0, k.current - delta * FADE)
    if (k.current === shown.current) return
    shown.current = k.current
    const v = k.current
    l.intensity = CD * v
    BULB.color.copy(BULB_OFF).lerp(BULB_ON, v)
    INSIDE.emissiveIntensity = 0.55 * v
    GLOW.opacity = 0.8 * v
    if (glow.current) glow.current.visible = v > 0.002
  })
  const tip = useMemo(() => nameOver(BIN_LAMP_TIP[0], BIN_LAMP_TIP[1]), [])
  const along = Math.sin(AXIS_LEAN), down = Math.cos(AXIS_LEAN)
  return (
    <>
      <group {...tip}>
        <mesh geometry={STEEL_GEO} material={STEEL} castShadow receiveShadow />
        <mesh geometry={SHADE_GEO} material={ENAMEL} castShadow receiveShadow />
        <mesh geometry={SHADE_GEO} material={INSIDE} raycast={NO_RAY} />
        <mesh geometry={BULB_GEO} material={BULB} raycast={NO_RAY} />
        <sprite ref={glow} position={[0, BULB_Y, ARM_L]} scale={0.55} material={GLOW} raycast={NO_RAY} visible={k.current > 0.002} />
        <object3D ref={bulbMark} position={[0, BULB_Y, ARM_L]} />
        <object3D ref={aimMark} position={[0, BULB_Y - down, ARM_L + along]} />
      </group>
      {createPortal(<spotLight ref={light} target={target} color={WARM} intensity={CD * k.current} angle={CONE} penumbra={SOFT} decay={2} distance={0} />, scene)}
    </>
  )
}
