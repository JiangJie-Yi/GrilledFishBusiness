import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { unlitShade } from '@/game/world/roomLights'
import { NO_RAY } from '@/scene/interact/pickable'
import { getLights } from '@/scene/render/lightsStore'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { reflectStudio } from '@/scene/render/studio'
import { MOUTH_GLOW } from '@/shops/grill/dining/storeRoom'
import { GLOW } from '@/shops/grill/dining/shrine'

/**
 * (item 1338, the owner's 「店內光源不夠精準」) The lamp over the hearth: a copper shade on a copper stem from the room's top, its bulb's warm
 * light straight down over the fire and the cook tables round it. That light is the room's warm spot (app/Scene's), there since the shop
 * sold its dishes from a stall (a lamp over the counter): it shone from 2 m over the room's top (4.2 up, out over the bar's side) with
 * nothing there, the hearth and the tables bright from nowhere. It hangs in this lamp now (HEARTH_LAMP: where its bulb is, each frame), its
 * cone the shade's mouth, falling off as a lamp's a metre over the fire does: brightest on the hearth, the tables' far ends dimmer. On the
 * room's circuit with the pendants: its light, its lit inside and its glow out with them. In the kitchen's frame (its origin over the
 * fire's middle, FIRE_SHIFT; world units).
 */
/** the room's top in the kitchen's frame (where the pendants' cords start, dining/pendant), and the shade's top: its mouth 1.15 over the
 * hearth's coals (0.31), 0.3 over the tallest of the cooks' heads (1.16); a rigid stem up from its socket (no cord to swing in the fire's
 * draught) */
const ROOM_TOP = 2.51
const SHADE_TOP = 1.61
const MOUTH_Y = -0.15
/** the shade: a copper dome 41 cm across and 15 deep, turned (16 round; three bands: its flared rim, its shoulder, its crown up to the
 * socket), open round the socket at its top (no fan of faces to a point); its outside copper, its inside (the same faces from within) lit */
const SHADE_GEO = new THREE.LatheGeometry([[0.205, MOUTH_Y], [0.17, -0.105], [0.085, -0.045], [0.032, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 16)
/** the socket's cover over its crown, closed in to the stem (a ring, not a point); the stem up to the room's top */
const SOCKET_TOP = 0.056
const SOCKET_GEO = new THREE.LatheGeometry([[0.034, -0.004], [0.03, 0.042], [0.018, 0.052], [0.009, SOCKET_TOP]].map(([r, y]) => new THREE.Vector2(r, y)), 8)
const STEM_LEN = ROOM_TOP - SHADE_TOP - SOCKET_TOP + 0.004
const STEM_GEO = new THREE.CylinderGeometry(0.009, 0.009, STEM_LEN, 6, 1, true)
/** an opal bulb in it, its foot 7 cm up from the shade's mouth (no glare from the side), its neck up in the socket; its middle the light's.
 * Its faces turned in (its profile from the neck down) and drawn from behind with the shade's inside, the two lit as one: one draw */
const BULB_AT = -0.05
const BULB_PROFILE = [[0.012, 0.004], [0.012, -0.014], [0.026, -0.03], [0.031, -0.054], [0.022, -0.077], [0.004, -0.083]]
const INSIDE_GEO = mergeGeometries([SHADE_GEO, new THREE.LatheGeometry(BULB_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 8)])!
/** (polished copper, the studio's light in it as the room's lamps are (scene/render/studio): seen from over it, as the overview sees it, a
 * dull toon copper was a dark disc on the counter under it, its shadow as it were, not a lamp) */
const COPPER = new THREE.MeshStandardMaterial({ color: '#c8804f', metalness: 0.8, roughness: 0.34, envMapIntensity: 0.9 })
reflectStudio(COPPER)
/** its inside, white enamel, and the bulb's opal glass: lit warm by the bulb, the room's unlit grey with it out (its own, set as it's lit) */
const INSIDE = new THREE.MeshBasicMaterial({ color: '#fff3dc', toneMapped: false, side: THREE.BackSide })
const C_INSIDE = new THREE.Color('#fff3dc'), C_OFF = new THREE.Color()
/** the glow at its mouth: under the shade's rim only, as the stock room's bulb's (dining/storeRoom, item 761: a shade keeps what's over it
 * dark), its light falling toward the hearth; by night more than by day */
const MOUTH = new THREE.SpriteMaterial({ map: MOUTH_GLOW ?? GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffd29a', opacity: 0 })
const MOUTH_W = 0.95

/** where the lamp's bulb is in the world (app/Scene's warm spot hangs there, straight down), once it's hung */
export const HEARTH_LAMP = { at: new THREE.Vector3(), set: false }
/** its strength, of the room's warm light by the hour (app/lighting's `spot`, 30 by night: 6.2 here, the hearth's paper as bright under it
 * in the grill's view as under the spot from afar, measured: 131.9 then, 112.6 at half this, 132.8 at 0.21, tests/e2e/_light1338k2.mjs;
 * the counter beside it a little darker, 87 from 95, out of its cone and lit by the room's lamps), its cone's half angle (the shade's mouth
 * from the bulb: 0.205 out, 0.1 down, 64 degrees; a little inside it, the bulb's glass blurring the rim's cut), how much of the cone fades
 * in, and how far it reaches (the floor round the island) */
export const HEARTH_LAMP_K = 0.205
export const HEARTH_LAMP_CONE = 1.0
export const HEARTH_LAMP_SOFT = 0.55
export const HEARTH_LAMP_REACH = 3.5

/** the shade, its socket and its stem drawn as one, and their ink as one (the stem's too thin for a line), made once */
let parts: THREE.Group | null = null
function lampParts() {
  if (parts) return parts
  const root = new THREE.Group()
  const shade = new THREE.Mesh(SHADE_GEO, COPPER)
  const socket = new THREE.Mesh(SOCKET_GEO, COPPER)
  const stem = new THREE.Mesh(STEM_GEO, COPPER)
  stem.position.y = SOCKET_TOP - 0.004 + STEM_LEN / 2
  root.add(shade, socket, stem)
  inkModel(root, (m) => m === stem, { width: 0.005, weld: true })
  mergeByMaterial(root)
  root.traverse((o) => { o.raycast = NO_RAY })
  return (parts = root)
}

function HearthLampImpl() {
  const mark = useRef<THREE.Object3D>(null)
  const glow = useRef<THREE.Sprite>(null)
  const body = useMemo(lampParts, [])
  /** how lit it is (0 out .. 1 lit), eased as the spot's light is; and what its colours were last set for */
  const lit = useRef(getLights().on ? 1 : 0)
  const shown = useRef(-1)
  useFrame((_, dt) => {
    const m = mark.current
    if (m) { m.getWorldPosition(HEARTH_LAMP.at); HEARTH_LAMP.set = true }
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
  useEffect(() => () => { HEARTH_LAMP.set = false }, [])
  return (
    // (out of the camera's way, faded as the pendants are (OccluderFade))
    <group position-y={SHADE_TOP} userData={{ fadeOccluder: 0.5 }}>
      <primitive object={body} />
      <mesh geometry={INSIDE_GEO} material={INSIDE} raycast={NO_RAY} />
      {/* (its centre (the picture's mouth, 38% down it) at the shade's mouth) */}
      <sprite ref={glow} scale={MOUTH_W} position-y={MOUTH_Y - MOUTH_W * (0.5 - 0.38)} material={MOUTH} raycast={NO_RAY} />
      <object3D ref={mark} position-y={BULB_AT} />
    </group>
  )
}
/** (drawn again only as its own props change: none) */
export const HearthLamp = memo(HearthLampImpl)
