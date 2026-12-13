import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { unlitShade } from '@/game/world/roomLights'
import { NO_RAY } from '@/scene/interact/pickable'
import { getLights } from '@/scene/render/lightsStore'
import { inkModel } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'
import { MOUTH_GLOW } from '@/shops/grill/dining/storeRoom'
import { GLOW } from '@/shops/grill/dining/shrine'

/**
 * (item 1564, the owner's 「改成抽油煙管」, a red box round the copper lamp hung over the hearth on its thin rod) The exhaust duct over the
 * hearth, a yakiniku shop's (blender/exhaustduct.py, exhaustDuct.glb): a wide shallow hood over the fire, a duct up from it to a plate at the
 * room's top. (Item 1620, the owner's 「抽油煙管要銀色，稍微大一些、不規則。」: galvanized sheet steel, its spangle faint in it, soot round its
 * mouth and grease run down from a few of its joints; 18% bigger, the hood 48.7 cm across its rolled mouth (41.3 it was); put up by hand a
 * piece at a time, as a real one is: five pieces of uneven lengths and a little uneven widths, two gored elbows jogging it 17 cm aside on its
 * way up, the hood beaten out a little out of round, its rim a little wavy, dented.) (Item 1643, the owner's 「你還是改直的好了，要銀色」
 * 「量的」(亮的), a shot of that dark grey duct jogging up in an S: straight up, no elbows, the plate right over the hood; polished stainless
 * steel, bright, a faint hairline grain, only a thin ring of soot under the hood's rim, no grease, no dents, no mallet's marks.) (Item 1655, the
 * owner's 「抽油煙管放大1.15倍」: the whole of it 1.15 times as big (DUCT_K), hung from the same place under the room's top, its mouth lower.) The hearth's lamp is in its hood, as a yakiniku hood's
 * lamp is (item 1338's: the room's warm spot, app/Scene's, hangs in it, HEARTH_LAMP, each frame): the spot where the lamp's bulb was
 * (1.56 over the kitchen's floor, the hearth lit as it was, its cone and strength the same), over the middle of the hood's mouth, the
 * mouth 18 cm under it since item 1655 (3.4 cm before), the hood's own bulb 3.9 cm over its mouth. The smoke over the fire is drawn up into the hood (HEARTH_HOOD; app/Scene's Steam `hood`).
 * On the room's circuit as the lamp was: its light, the hood's lit inside and the glow out of its mouth with the pendants. In the kitchen's
 * frame (its origin over the fire's middle, FIRE_SHIFT; world units).
 */
const URL = import.meta.env.BASE_URL + 'models/exhaustDuct.glb'
useGLTF.preload(URL)
/** (item 1655, the owner's 「抽油煙管放大1.15倍」) the duct and its hood this much bigger than item 1643's: made so (blender/exhaustduct.py's
 * GROW), the numbers here grown with it */
const DUCT_K = 1.15
/** (the kitchen's frame) the hood's mouth, its rolled rim's foot: the duct's plate 0.982 over it at item 1643's size (DUCT_TOP in
 * blender/exhaustduct.py), 1.129 grown, its top 2 mm under the room's top (2.51, where the pendants' cords start: dining/pendant) as it
 * was; so 1.379 (1.526 it was, 14.7 cm higher): 1.07 over the hearth's coals (0.31), 0.22 over the tallest of the cooks' heads (1.16) */
const MOUTH_AT = 2.508 - 0.982 * DUCT_K
/** the room's warm spot's place (HEARTH_LAMP): 1.56 over the kitchen's floor, where the lamp's bulb was and the hood's was till item 1655
 * (0.034 over its mouth); the hood's bulb 3.9 cm over its lower mouth now, the spot left where it was, in the hood over it, so the hearth's
 * lit as it was (its light no nearer, its pool no smaller: item 1338's measured strength) */
const BULB_AT = 1.56 - MOUTH_AT
/** the hood's mouth's radius, inside its rolled rim (the smoke drawn in narrows to it): 0.194 it was, 18% bigger (item 1620), 15% again
 * (item 1655) */
const HOOD_R = 0.229 * DUCT_K
/** the duct turned so its pictures' seam is at its back, away from the grill's view (its camera from the duct (0.48, 0.88) in the world, the
 * overview's (0.98, 0.18): away from that one too); the model's +z toward the grill view's camera. (Item 1620's jog it turned across both
 * views; straight since item 1643, the turn only keeps the seam at its back) */
const TURN = 0.5

/** (item 1643) polished stainless steel, a bright silver: the studio's light in it as the room's lamps are (scene/render/studio), as the
 * copper's was (seen from over it, as the overview sees it, a dull toon metal is a dark disc); smoother than item 1620's galvanized (0.42),
 * so the studio's lights are sharp streaks down it, and a little less metal (0.8), so the room's own light still shows on it where the
 * studio's is low (item 1620's read as a dark grey); its picture the steel's hairline, the soot under its rim and the shut-in shade baked
 * in, its relief the normal map (beads, lock seams, screws, rivets). The copper's program (a standard material with its picture, its
 * relief and the studio): only its numbers changed */
const STEEL = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.7, roughness: 0.22, envMapIntensity: 1.25 })
reflectStudio(STEEL)
/** its inside (the hood's inner face, its grease filter, the bulb's stem and the opal bulb), lit warm by the bulb, the room's unlit grey with
 * it out (its own, set as it's lit); its faces turned so it's drawn from behind, as the lamp's inside was (the same program) */
const INSIDE = new THREE.MeshBasicMaterial({ color: '#fff3dc', toneMapped: false, side: THREE.BackSide })
const C_INSIDE = new THREE.Color('#fff3dc'), C_OFF = new THREE.Color()
/** the glow at its mouth: under the hood's rim only, as the stock room's bulb's (dining/storeRoom, item 761: a shade keeps what's over it
 * dark), its light falling toward the hearth; by night more than by day */
const MOUTH = new THREE.SpriteMaterial({ map: MOUTH_GLOW ?? GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffd29a', opacity: 0 })
/** (item 1620: as the hood's mouth is wide, 18% wider: 0.95 it was; item 1655, 15% again) */
const MOUTH_W = 1.12 * DUCT_K

/** where the lamp's bulb is in the world (app/Scene's warm spot hangs there, straight down), once it's hung */
export const HEARTH_LAMP = { at: new THREE.Vector3(), set: false }
/** (item 1564) the hood's mouth in the world (its middle, at its rim's foot) and its radius there: the smoke over the fire narrows into it and
 * is gone inside it (scene/effects/Steam's `hood`), wherever the duct's moved to */
export const HEARTH_HOOD = { mouth: new THREE.Vector3(), r: HOOD_R, set: false }
/** its strength, of the room's warm light by the hour (app/lighting's `spot`, 30 by night: 6.2 here, the hearth's paper as bright under it
 * in the grill's view as under the spot from afar, measured: 131.9 then, 112.6 at half this, 132.8 at 0.21, tests/e2e/_light1338k2.mjs;
 * the counter beside it a little darker, 87 from 95, out of its cone and lit by the room's lamps), its cone's half angle (the lamp's shade's
 * mouth from its bulb, kept for the hood: the hearth and its tables lit as they were), how much of the cone fades in, and how far it reaches
 * (the floor round the island) */
export const HEARTH_LAMP_K = 0.205
export const HEARTH_LAMP_CONE = 1.0
export const HEARTH_LAMP_SOFT = 0.55
export const HEARTH_LAMP_REACH = 3.5

/** the duct and its inside, their materials the game's, the body's ink round it (not the inside's: drawn from behind, it's lit, not an
 * outline), made once */
let parts: THREE.Object3D | null = null
function ductParts(scene: THREE.Group) {
  if (parts) return parts
  const root = (scene.getObjectByName('ExhaustDuct') ?? scene).clone(true)
  root.position.set(0, 0, 0)
  root.rotation.set(0, TURN, 0)
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    if (m.name === 'DuctBody') {
      // (its pictures from the model, the normal map's scale as the loader set it (its y turned for the glTF's frame))
      if (!STEEL.map) { STEEL.map = src.map; STEEL.normalMap = src.normalMap; STEEL.normalScale.copy(src.normalScale); STEEL.needsUpdate = true }
      m.material = STEEL
    } else m.material = INSIDE
    m.castShadow = false
    m.receiveShadow = false
  })
  inkModel(root, (m) => m.material === INSIDE, { width: 0.005, weld: true })
  root.traverse((o) => { o.raycast = NO_RAY })
  return (parts = root)
}

function DuctModel() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const body = useMemo(() => ductParts(gltf.scene), [gltf.scene])
  return <primitive object={body} />
}

/** scratch: the mouth's scale in the world (a duct sized in the edit mode: its mouth with it) */
const WORLD_S = new THREE.Vector3()

function HearthLampImpl() {
  const mark = useRef<THREE.Object3D>(null)
  const mouth = useRef<THREE.Object3D>(null)
  const glow = useRef<THREE.Sprite>(null)
  /** how lit it is (0 out .. 1 lit), eased as the spot's light is; and what its colours were last set for */
  const lit = useRef(getLights().on ? 1 : 0)
  const shown = useRef(-1)
  useFrame((_, dt) => {
    const m = mark.current
    if (m) { m.getWorldPosition(HEARTH_LAMP.at); HEARTH_LAMP.set = true }
    const h = mouth.current
    if (h) { h.getWorldPosition(HEARTH_HOOD.mouth); HEARTH_HOOD.r = HOOD_R * h.getWorldScale(WORLD_S).x; HEARTH_HOOD.set = true }
    const want = getLights().on ? 1 : 0
    lit.current += (want - lit.current) * Math.min(1, dt * 12)
    if (Math.abs(lit.current - want) < 0.002) lit.current = want
    const night = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
    const v = lit.current, key = v + (night ? 10 : 0)
    if (key === shown.current) return
    shown.current = key
    C_OFF.set(unlitShade(night)).multiplyScalar(0.9)
    INSIDE.color.copy(C_OFF).lerp(C_INSIDE, v)
    MOUTH.opacity = v * (night ? 0.6 : 0.25)
    if (glow.current) glow.current.visible = MOUTH.opacity > 0.002
  })
  useEffect(() => () => { HEARTH_LAMP.set = false; HEARTH_HOOD.set = false }, [])
  return (
    // (out of the camera's way, faded as the pendants are (OccluderFade))
    <group position-y={MOUTH_AT} userData={{ fadeOccluder: 0.5 }}>
      {/* (the model as it comes: the lamp's light, its place and the glow are there from the first) */}
      <Suspense fallback={null}><DuctModel /></Suspense>
      {/* (its centre (the picture's mouth, 38% down it) at the hood's mouth) */}
      <sprite ref={glow} scale={MOUTH_W} position-y={-MOUTH_W * (0.5 - 0.38)} material={MOUTH} raycast={NO_RAY} />
      <object3D ref={mark} position-y={BULB_AT} />
      <object3D ref={mouth} />
    </group>
  )
}
/** (drawn again only as its own props change: none) */
export const HearthLamp = memo(HearthLampImpl)
