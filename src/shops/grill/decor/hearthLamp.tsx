import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { unlitShade } from '@/game/world/roomLights'
import { AIR, AIR_KEY, airWord, readAir, stepAir, writeAir, type AirIn, type AirWord } from '@/game/world/air'
import { MINUTES_PER_SECOND } from '@/game/world/clock'
import { BENDS, hoodBend, hoodStirs, rattleKnock, shakePhases, spinLook, spinStep, type HoodNow } from '@/game/kitchen/hood'
import { HOOD_DUTY, hoodByHand } from '@/game/kitchen/hoodDuty'
import { SHOP } from '@/game/world/shopState'
import { NO_RAY } from '@/scene/interact/pickable'
import { setTip } from '@/scene/interact/hoverTip'
import { heard } from '@/scene/interact/sfx'
import { getLights } from '@/scene/render/lightsStore'
import { useFlare } from '@/scene/effects/lightFlare'
import { FLARE } from './lampFlares'
import { inkModel } from '@/scene/render/inkHull'
import { reflectStudio } from '@/scene/render/studio'
import { tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { MOUTH_GLOW } from '@/shops/grill/dining/storeRoom'
import { GLOW } from '@/shops/grill/dining/shrine'
import { ROUND_AIR } from '@/shops/grill/dining/roundWindow'
import { DOOR_OPEN } from '@/shops/grill/guestbar/shopFront'
import { hoodKnock, hoodRunning, hoodSwitchSound } from '@/shops/grill/sounds/hoodSound'
import { RoomHaze } from './roomHaze'
import { FAN_CORD, fanBlow } from './wallFan'

/**
 * (item 1564, the owner's 「改成抽油煙管」, a red box round the copper lamp hung over the hearth on its thin rod) The exhaust duct over the
 * hearth, a yakiniku shop's (blender/exhaustduct.py, exhaustDuct.glb): a wide shallow hood over the fire, a duct up from it to a plate at the
 * room's top. (Item 1620, the owner's 「抽油煙管要銀色，稍微大一些、不規則。」: galvanized sheet steel, its spangle faint in it, soot round its
 * mouth and grease run down from a few of its joints; 18% bigger, the hood 48.7 cm across its rolled mouth (41.3 it was); put up by hand a
 * piece at a time, as a real one is: five pieces of uneven lengths and a little uneven widths, two gored elbows jogging it 17 cm aside on its
 * way up, the hood beaten out a little out of round, its rim a little wavy, dented.) (Item 1643, the owner's 「你還是改直的好了，要銀色」
 * 「量的」(亮的), a shot of that dark grey duct jogging up in an S: straight up, no elbows, the plate right over the hood; polished stainless
 * steel, bright, a faint hairline grain, only a thin ring of soot under the hood's rim, no grease, no dents, no mallet's marks.) (Item 1655, the
 * owner's 「抽油煙管放大1.15倍」: the whole of it 1.15 times as big (DUCT_K), hung from the same place under the room's top, its mouth lower.)
 * The hearth's lamp is in its hood, as a yakiniku hood's lamp is (item 1338's: the room's warm spot, app/Scene's, hangs in it, HEARTH_LAMP,
 * each frame): the spot where the lamp's bulb was
 * (1.56 over the kitchen's floor, the hearth lit as it was, its cone and strength the same), over the middle of the hood's mouth, the
 * mouth 18 cm under it since item 1655 (3.4 cm before), the hood's own bulb 3.9 cm over its mouth. The smoke over the fire is drawn up
 * into the hood (HEARTH_HOOD; app/Scene's Steam `hood`).
 * (Item 1655, the owner's 「點抽油煙管會打開並吸燻烤的煙，打開時會一直抖動，室內空氣乾淨」: clicked, its fan's switched on or off (its own
 * switch, kept through a reload: game/world/air's AIR_KEY); on, the smoke's drawn up into it (HEARTH_HOOD.pull, eased as the fan spins up
 * and down), the duct shakes all the while on its ceiling mount (game/kitchen/hood: a fine fast buzz over a slow sway, a jolt as it's
 * switched), its fan's heard (sounds/hoodSound) and its power's on the bill (game/money/utilities' hood); off, the smoke spreads out under it
 * into the room. The room's air is stepped here every frame (game/world/air: the fire's smoke in, the hood, the way in's door and the round
 * window's shoji letting it out), and shown in it as a haze (roomHaze).)
 * (Item 1836, the owner's 「每當營業的時候，老闆會自己去開抽油煙機。」: the owner switches it on himself as the shop opens, and off as the night's
 * over (game/kitchen/hoodDuty, staff/Boss), by its pull cord beside him (decor/hoodCord); clicked, it's the player's till the next opening.)
 * (Item 1881, the owner's, 2026-12-24: 「抽油煙機材質可以更真實些，要點自然微彎，開機時的抖動感需更真實。」, a shot of the straight clean steel one: a
 * thin flexible aluminium duct, ribbed, seven rings down it, hung a little slack, so it bows of its own weight; the hood on three steel
 * wires from the ceiling's plate; the fire's yellow film and soot the more the nearer the hood, wiped hands and small knocks in it, its
 * bright and its dull places a picture of their own; a baffle filter up in its mouth. Switched on, it shakes as a hung duct does: from the
 * ceiling's joint down to the hood, wide as the fan comes up through the duct's own rate, then a fine tremble, now and then a rattle with its
 * knock; it swings twice as it stops (game/kitchen/hood's hoodBend: its points moved by a table down it (bendParts), nothing made anew).)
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

/** (item 1643) a bright silver: the studio's light in it as the room's lamps are (scene/render/studio), as the copper's was (seen from over it,
 * as the overview sees it, a dull toon metal is a dark disc). (Item 1881) aluminium, used: its picture, its relief, and how rough and how much
 * metal each place of it is (one picture: bright where it's wiped, dull in the film, the soot no metal at all), all the model's; the same
 * program (every standard material has a roughness picture: scene/render/materialNormalize) */
const STEEL = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 1, envMapIntensity: 1.25 })
reflectStudio(STEEL)
/** its inside (the hood's inner face, its baffle filter, the bulb's stem and the opal bulb) and the three wires it hangs by, lit warm by the
 * bulb, the room's unlit grey with it out (its own, set as it's lit); (item 1881) its picture the body's (its own places in it), its faces
 * the way they're seen (they were turned round, drawn from behind) */
const INSIDE = new THREE.MeshBasicMaterial({ color: '#fff3dc', toneMapped: false })
const C_INSIDE = new THREE.Color('#fff3dc'), C_OFF = new THREE.Color()
/** the glow at its mouth: under the hood's rim only, as the stock room's bulb's (dining/storeRoom, item 761: a shade keeps what's over it
 * dark), its light falling toward the hearth; by night more than by day */
const MOUTH = new THREE.SpriteMaterial({ map: MOUTH_GLOW ?? GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#ffd29a', opacity: 0 })
/** (item 1620: as the hood's mouth is wide, 18% wider: 0.95 it was; item 1655, 15% again) */
const MOUTH_W = 1.12 * DUCT_K

/** where the lamp's bulb is in the world (app/Scene's warm spot hangs there, straight down), once it's hung; (item 2024) how bright it is just now, of what it is by night (1; Scene's too), and
 * the fire's light under it, of a full fire's by night */
export const HEARTH_LAMP = { at: new THREE.Vector3(), set: false, k: 1, fire: 0 }
/** (item 1564) the hood's mouth in the world (its middle, at its rim's foot) and its radius there: the smoke over the fire narrows into it and
 * is gone inside it (scene/effects/Steam's `hood`), wherever the duct's moved to; (item 1655) as much as its fan draws (`pull`, 0 off .. 1
 * full on, eased as it spins up and down): off, the smoke spreads out under it into the room */
export const HEARTH_HOOD = { mouth: new THREE.Vector3(), r: HOOD_R, set: false, pull: 0,
  /** (item 1884) the wall fan's wind across it (scene/effects/Steam's `hood.wind`) */
  wind: new THREE.Vector3() }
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
      if (!STEEL.map) {
        STEEL.map = INSIDE.map = src.map
        STEEL.normalMap = src.normalMap
        STEEL.normalScale.copy(src.normalScale)
        STEEL.roughnessMap = STEEL.metalnessMap = src.roughnessMap
        STEEL.needsUpdate = INSIDE.needsUpdate = true
      }
      m.material = STEEL
    } else m.material = INSIDE
    // (its own points: moved as it shakes)
    m.geometry = m.geometry.clone()
    m.castShadow = false
    m.receiveShadow = false
  })
  inkModel(root, (m) => m.material === INSIDE, { width: 0.005, weld: true })
  root.traverse((o) => {
    o.raycast = NO_RAY
    const g = (o as THREE.Mesh).geometry
    if (g) bendable(g)
  })
  return (parts = root)
}

/** (item 1881) the shapes that shake (the body, its line, its inside with the wires): each one's points as made, and how far down the duct
 * each is: the place over it in the table (game/kitchen/hood's hoodBend) and how far on to the next */
type Bending = { at: THREE.BufferAttribute; made: Float32Array; k: Uint8Array; u: Float32Array }
const BENDING = new Map<THREE.BufferGeometry, Bending>()
function bendable(g: THREE.BufferGeometry) {
  if (BENDING.has(g)) return
  const at = g.attributes.position as THREE.BufferAttribute, n = at.count
  const made = new Float32Array(n * 3), k = new Uint8Array(n), u = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    made[i * 3] = at.getX(i); made[i * 3 + 1] = at.getY(i); made[i * 3 + 2] = at.getZ(i)
    const h = Math.max(0, Math.min(1, 1 - made[i * 3 + 1] / PLATE_AT)) * BENDS
    k[i] = Math.min(BENDS - 1, Math.floor(h))
    u[i] = h - k[i]
  }
  at.setUsage(THREE.DynamicDrawUsage)
  BENDING.set(g, { at, made, k, u })
}
/** the table (the room's x and z down it), the same in the model's own frame (turned TURN), and whether it was off its place last */
const BEND = new Float32Array((BENDS + 1) * 2), BEND_M = new Float32Array((BENDS + 1) * 2)
/** every shape's points moved as far as the table has each place of the duct, and tipped as it leans there (so the hood's rim rises on one
 * side as it falls on the other); `up` the hood plucked up, less the nearer the ceiling */
function bendParts(up: number) {
  const c = Math.cos(TURN), s = Math.sin(TURN), dh = PLATE_AT / BENDS
  for (let k = 0; k <= BENDS; k++) {
    const x = BEND[k * 2], z = BEND[k * 2 + 1]
    BEND_M[k * 2] = x * c - z * s
    BEND_M[k * 2 + 1] = x * s + z * c
  }
  for (const { at, made, k, u } of BENDING.values()) {
    const a = at.array as Float32Array
    for (let i = 0, j = 0; i < k.length; i++, j += 3) {
      const q = k[i] * 2, f = u[i]
      const lx = BEND_M[q + 2] - BEND_M[q], lz = BEND_M[q + 3] - BEND_M[q + 1]
      const X = made[j], Z = made[j + 2]
      a[j] = X + BEND_M[q] + lx * f
      a[j + 1] = made[j + 1] + (lx * X + lz * Z) / dh + (up * (k[i] + f)) / BENDS
      a[j + 2] = Z + BEND_M[q + 1] + lz * f
    }
    at.needsUpdate = true
  }
}
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __hoodBend: BEND })

function DuctModel() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const body = useMemo(() => ductParts(gltf.scene), [gltf.scene])
  return <primitive object={body} />
}

/** (item 1884) how far the wall fan's wind leans the fire's smoke over at its top (the world's units), all of it on it */
const FAN_LEAN = 0.5
/** scratch: the mouth's scale in the world (a duct sized in the edit mode: its mouth with it) */
const WORLD_S = new THREE.Vector3()

// ---- (item 1655) the hood's switch, its fan, its shake and the room's air
/** the plate's top over the hood's mouth (its ceiling mount: the duct hangs from it, and shakes from there down) */
const PLATE_AT = 0.982 * DUCT_K
/** what the pointer finds of it (its meshes take no rays: their faces many, and its inside drawn from behind): an unseen drum round the hood
 * and a thinner one up the duct to its plate, each a little larger than what's drawn (item 1881: its bow too), still as it shakes (their
 * middles from the mount) */
const HIT_MAT = new THREE.MeshBasicMaterial()
const HOOD_TOP = 0.188 * 1.18 * DUCT_K
const HOOD_HIT = new THREE.CylinderGeometry(0.29, 0.29, HOOD_TOP + 0.015, 16)
const DUCT_HIT = new THREE.CylinderGeometry(0.16, 0.16, PLATE_AT - HOOD_TOP + 0.01, 12)
/** the switch's word, as it's put on the tag (data/tipText has them in Japanese and English): what it's doing, the room's air in a word, and
 * what a click does */
const HOOD_TITLE = '抽油煙機'
const AIR_SAYS: Record<AirWord, string> = { fresh: '空氣清新', hint: '有點煙味', smoky: '煙很重', thick: '很嗆' }
const AIR_WORDS: AirWord[] = ['fresh', 'hint', 'smoky', 'thick']
export const hoodSays = () => `${AIR.hood ? '運轉中' : '停著'}・${AIR_SAYS[airWord(AIR.smoke)]}｜${AIR.hood ? '點一下關閉（開著會計電費）' : '點一下開啟（把燒烤的煙抽走）'}`
/** what the tag says as a number (switch and the air's word), to tell when it's to be said again without making its words every frame */
export const saysKey = () => (AIR.hood ? 10 : 0) + AIR_WORDS.indexOf(airWord(AIR.smoke))
/** (item 1881) how it's running just now (game/kitchen/hood's HoodNow): its phases, its spin, how long since it was last switched and whether
 * that was off, how long it's been up to speed, how long since it stopped; and whether its points were off their places at the last frame */
const NOW: HoodNow = { buzz: 0, sway: 0, spin: 0, kick: 99, cut: false, run: 0, rest: 99 }
const STIRRED = { on: false }
/** what the room's air is stepped by each frame: filled in, not made anew */
const AIR_NOW: AirIn = { pale: 0, black: 0, hood: 0, door: 0, window: 0 }
/** whether its fan was heard running at the last frame (its sound let fall to nothing once, after it stops); how near it's heard (worked
 * out a few times a second, not every frame: sfx's heard makes its answer anew) and when that was last */
const HUM = { on: false, near: 0, at: -1 }

/** the hood switched (a click on it or its cord, the owner's pull at that; in development `__hood(on)`): its fan to spin up or run down, its
 * switch heard, its state kept (item 1836: and whether that was with the shop open: air's AIR_KEY) */
export function switchHood(on = !AIR.hood) {
  if (on === AIR.hood) return
  AIR.hood = on
  NOW.kick = 0
  NOW.cut = !on
  NOW.run = 0
  hoodSwitchSound(on, heard(HEARTH_LAMP.at).near)
  try { localStorage.setItem(AIR_KEY, writeAir({ hood: on, shop: SHOP.open })) } catch { /* (not kept: private browsing) */ }
}
// (the switch as it was left, the page loaded again: running, its fan already up to speed; item 1836: not one switched on with the shop open,
// which is shut now: off, for the owner to switch on as it opens)
if (typeof localStorage !== 'undefined') {
  try { const was = readAir(localStorage.getItem(AIR_KEY)); if (was.hood && !was.shop && !AIR.hood) { AIR.hood = true; AIR.spin = 1 } } catch { /* (none kept) */ }
}
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __hood: (on?: boolean) => { switchHood(on); hoodByHand(HOOD_DUTY) }, __hoodDuty: HOOD_DUTY })
/** faded out of the camera's way just now (OccluderFade): the pointer's for what's behind it then, not its switch */
const faded = () => !!parts?.children.some((m) => m.name === 'DuctBody' && m.userData.fadeOrig)

function HearthLampImpl() {
  const mark = useRef<THREE.Object3D>(null)
  const mouth = useRef<THREE.Object3D>(null)
  const glow = useRef<THREE.Sprite>(null)
  /** whether the pointer's over it, and what its tag said last */
  const over = useRef(false)
  const said = useRef(-1)
  /** how lit it is (0 out .. 1 lit), eased as the spot's light is; and what its colours were last set for */
  const lit = useRef(getLights().on ? 1 : 0)
  const shown = useRef(-1)
  // (item 1712: its glow and star to the eye, seen up into the hood's mouth)
  useFlare(glow, FLARE.hood, () => lit.current)
  useFrame(({ clock }, dt) => {
    const m = mark.current
    if (m) { m.getWorldPosition(HEARTH_LAMP.at); HEARTH_LAMP.set = true }
    const h = mouth.current
    if (h) { h.getWorldPosition(HEARTH_HOOD.mouth); HEARTH_HOOD.r = HOOD_R * h.getWorldScale(WORLD_S).x; HEARTH_HOOD.set = true }
    // (item 1655: its fan spun up or run down, the smoke drawn in as hard as it spins; the room's air stepped by the game's clock (a scene
    // second a game minute's worth), what's open letting it out; item 1881: held through its lurch first)
    const was = AIR.spin, ran = NOW.run
    NOW.kick += dt
    AIR.spin = spinStep(was, AIR.hood, dt, NOW.kick)
    NOW.run = AIR.spin >= 1 ? ran + dt : 0
    NOW.rest = AIR.spin > 0 || AIR.hood ? 99 : was > 0 ? 0 : NOW.rest + dt
    const pull = spinLook(AIR.spin)
    HEARTH_HOOD.pull = pull
    // (item 1884: the wall fan's wind, as it faces the fire: the smoke leant over away from it, wavering)
    HEARTH_HOOD.wind.copy(FAN_CORD.dir).multiplyScalar(fanBlow(HEARTH_HOOD.mouth) * FAN_LEAN * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 3.1)))
    AIR_NOW.pale = AIR.pale; AIR_NOW.black = AIR.black; AIR_NOW.hood = pull; AIR_NOW.door = DOOR_OPEN.k; AIR_NOW.window = ROUND_AIR.k
    AIR.smoke = stepAir(AIR.smoke, dt * MINUTES_PER_SECOND, AIR_NOW)
    // (item 1881: its shake, down it from its mount; its points put back as made once it's still. The glow in its mouth goes with the mouth)
    NOW.spin = AIR.spin
    const stirs = hoodStirs(NOW)
    if (stirs || STIRRED.on) {
      STIRRED.on = stirs
      shakePhases(NOW, AIR.spin, dt)
      bendParts(hoodBend(BEND, NOW))
      if (glow.current) { glow.current.position.x = BEND[BENDS * 2]; glow.current.position.z = BEND[BENDS * 2 + 1] }
      if (NOW.run > 0 && rattleKnock(ran, NOW.run)) hoodKnock(heard(HEARTH_LAMP.at).near)
    }
    // (its fan heard as it runs, as near as the hood is; let fall to nothing once as it stops)
    if (AIR.spin > 0 || HUM.on) {
      HUM.at -= dt
      if (HUM.at <= 0) { HUM.at = 0.25; HUM.near = heard(HEARTH_LAMP.at).near }
      hoodRunning(pull, HUM.near)
      HUM.on = AIR.spin > 0
    }
    // (the tag, the pointer over it: said again as the switch or the air's word changes)
    if (over.current && saysKey() !== said.current) { said.current = saysKey(); setTip({ title: HOOD_TITLE, hint: hoodSays() }) }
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
  useEffect(() => () => { HEARTH_LAMP.set = false; HEARTH_HOOD.set = false; hoodRunning(0, 0); HUM.on = false }, [])
  // (item 1655: clicked, its switch; in the edit mode, or faded out of the camera's way, the pointer's for the piece and what's behind it)
  const onClick = (ev: ThreeEvent<MouseEvent>) => {
    if (getEdit().on || faded()) return
    ev.stopPropagation()
    switchHood()
    // (item 1836: the player's own now, till the shop next opens or shuts)
    hoodByHand(HOOD_DUTY)
    said.current = saysKey()
    setTip({ title: HOOD_TITLE, hint: hoodSays() })
  }
  const onPointerOver = (ev: ThreeEvent<PointerEvent>) => {
    if (getEdit().on || faded()) return
    over.current = true
    said.current = saysKey()
    tipOver(HOOD_TITLE, hoodSays()).onPointerOver(ev)
  }
  const onPointerOut = (ev: ThreeEvent<PointerEvent>) => {
    if (!over.current) return
    over.current = false
    tipOver(HOOD_TITLE, '').onPointerOut(ev)
  }
  return (
    <group position-y={MOUTH_AT}>
      {/* (item 1655: what the pointer finds of it and lights up) */}
      <group onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
        <group name="hood-mount" position-y={PLATE_AT}>
          {/* (out of the camera's way, faded as the pendants are (OccluderFade)) */}
          <group position-y={-PLATE_AT} userData={{ fadeOccluder: 0.5 }}>
            {/* (the model as it comes: the lamp's light, its place and the glow are there from the first) */}
            <Suspense fallback={null}><DuctModel /></Suspense>
            {/* (its centre (the picture's mouth, 38% down it) at the hood's mouth) */}
            <sprite ref={glow} scale={MOUTH_W} position-y={-MOUTH_W * (0.5 - 0.38)} material={MOUTH} raycast={NO_RAY} />
          </group>
          {/* (unseen: the pointer's rays don't mind it; outside what fades, which would take them for its own) */}
          <mesh name="hood-hit" visible={false} geometry={HOOD_HIT} material={HIT_MAT} position-y={HOOD_TOP / 2 - PLATE_AT} />
          <mesh name="duct-hit" visible={false} geometry={DUCT_HIT} material={HIT_MAT} position-y={(HOOD_TOP + PLATE_AT) / 2 - PLATE_AT} />
        </group>
      </group>
      {/* (the spot's place and the mouth the smoke's drawn to: still, whatever the duct's shake) */}
      <object3D ref={mark} position-y={BULB_AT} />
      <object3D ref={mouth} />
      {/* (item 1655: the room's smoke as it's seen) */}
      <RoomHaze hood={HEARTH_HOOD} />
    </group>
  )
}
/** (drawn again only as its own props change: none) */
export const HearthLamp = memo(HearthLampImpl)
