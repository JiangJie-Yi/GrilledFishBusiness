import { memo, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useCarriedFrame } from '@/shops/grill/guestbar/carried'
import { AT_PAN, DISH_OUT, eggSpread, IN_PAN, landedBy, LIT, potFill, rollAlong, rolledUp } from '@/game/staff/platerActs'
import { TIPPED } from '@/game/staff/prepWork'
import { careThing, COUNTER, FRY, restOf } from '@/game/staff/counterRound'
import { oilCovered } from '@/game/service/counterCare'
import { BASKET, basketHung, basketLeft, basketNow, basketPlace, foodIn, friedAt, PAN_TURN, panPlace, panSize, PANS, pansLeft, pansNow, PLACES } from './stoveMoves'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { glowLeave, glowOnly, HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, setTip } from '@/scene/interact/hoverTip'
import { inkModel, inkTogether } from '@/scene/render/inkHull'
import { homeCopy, mergeByMaterial, plainColours } from '@/scene/render/StaticBatch'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { Steam } from '@/scene/effects/Steam'
import { keep } from '@/game/system/hotKeep'
import { getClock } from '@/ui/kit/clockStore'
import { OIL_READY } from '@/game/kitchen/gas'
import { finishS, stepOf } from '@/game/kitchen/station'
import { ALONG, cookingAt, GRILL_OFFSET, handOver, KITCHEN_DROP, LAY, nameOver, PREP_TRAY, WORK_TOP } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { sizzleSound } from '@/shops/grill/sounds/chewSound'
import { asPainted } from '@/shops/grill/roasting/foodLook'
import { CARE, counterOut, coverLifted, endNow, newEnd } from './counterStore'
import { oilWork } from './fryerOil'
import { GAS } from './gasState'
import { useStoveFood, type Stacked } from './stoveFood'
import { DISH_SCALE, SERVED_FOOD, courseNow, gonOf } from './dishEaten'
import { LEFT } from '@/game/guests/meal'

/**
 * The work counter's gas stove (item 461, the owner's, 2026-11-21: 「這邊要細修，電鍋往左移，右邊加一個瓦斯爐灶，用平底鍋來煎料。」;
 * blender/gasstove.py): a one-burner stainless hob let into the counter right of the rice cooker (moved left up to the miso pot for it), on the shop's
 * gas (item 1970: a cassette stove with its own can it was till then), its frying pan on it, the square tamagoyaki pan hung on the rice-ball shelf's left post beside it. Its flame and its knob the game's (STOVE.on), the blue
 * flames flickering while it's lit; in the scene from the first (its programs made at loading), the flames shrunk to nothing when it's off.
 * While the third cook makes a dish at it (bar.ts's KITCHEN.cooking): the burner lit, the beaten egg poured into the frying pan and spread
 * (the omurice's, the egg-drop soup's), or the square pan taken down onto the burner for a tamagoyaki, rolled up there layer by layer; a
 * sizzle as it goes in and now and then after, a wisp of steam over the pan. (Item 1829: the pans moved by his hand on their handles, onto the
 * burner and off it, tossed, tipped out onto the plate (kitchen/stoveMoves): they never moved, and changed places there in a frame.)
 */
const URL = import.meta.env.BASE_URL + 'models/gasStove.glb'
useGLTF.preload(URL)

/** where it stands on the counter (Decor's frame: along the counter (LAY), across it (ALONG)), how big (its model's metres to the bar's
 * units; a little under the cooker's 1.45: the counter's room between the cooker's rice bowl and the rice-ball things is 0.32); let into
 * the counter since item 513 (the owner's 「瓦斯爐與油炸的爐是鑲嵌在料理臺的」): down a hole in the top, cut by these numbers
 * (blender/warmer.py's STOVE_HOLE), its rim over the hole's edge */
export const STOVE_AT = { along: 4.435, lay: -0.0835 }
export const STOVE_SCALE = 0.95
/** the counter's top (blender/warmer.py's H, bar.ts's WORK_TOP, as the cooker stands on it), and the kitchen's floor under it (item 1085:
 * the kitchen's floor as it's laid (bar.ts), the counter standing on it; -1 and 0.236 they were, and the stove and the fryer stayed there as
 * the floor came up) */
const FLOOR = GRILL_OFFSET.y - KITCHEN_DROP
const TOP = FLOOR + WORK_TOP
/** where the tamagoyaki pan hangs: on the rice-ball shelf's left post's face toward the stove (blender/warmer.py's SX[0] at the rice-ball
 * counter's PREP_AT: its face at lay 0.068), its handle's end near the post's top (0.676), its foot 4 cm over the counter; `y` its bottom's
 * middle (the pan 0.18 long, its handle 0.19 more) */
const EGGPAN_AT = { along: 4.715, lay: 0.064, y: TOP + 0.134 }
/** where the cook stands at a station: this far out in front of the counter's front edge (along 3.816), the aisle (item 509: at 3.55 his
 * head, rounder than his body, its widest just at the height of the counter top's slab (the top as high as his chin), came 19 cm into it;
 * at 3.42, 6 to 10; at 3.30 it's clear of the slab's front by 1.5 cm, his body 7 cm off the counter, his hands still on the pan's handle and
 * the basket's (a step to stand on would have to be 29 cm to lift his head over the slab)). Item 1085: the counter at half his height now
 * (bar.ts's WORK_TOP), his head over it, he stands where he does at its other places (Decor's STAND_OFF, 0.47 out: his round body 3 cm off
 * its front) */
const STAND_ALONG = 3.816 - 0.47

/** the stove's state, the game's: lit or not (the cook's work sets it) */
export const STOVE = { on: false, flame: 0 }
/** (his hand on what's placed: guestbar/platerActing's own to reckon) */
const HAND = new THREE.Vector3()
/** (out of the fryer's thermometer, toward him) */
const TO_HIM = new THREE.Vector3(0, 0, 1), TURN = new THREE.Quaternion()

const SAYS = nameOver('【廚具】瓦斯爐', '煎玉子燒與蛋包飯的蛋皮、煮蛋花湯')

/** a model's materials made the shop's toon (those lit from within, and polished metal, `lit`'s own), each once */
function toToon(r: THREE.Object3D, lit: (src: THREE.MeshStandardMaterial) => THREE.Material | null) {
  const made = new Map<THREE.Material, THREE.Material>()
  r.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    let t = made.get(src)
    if (!t) {
      t = lit(src) ?? new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
      t.name = src.name
      made.set(src, t)
    }
    m.material = t
    m.receiveShadow = true
  })
}
/** (item 1970) a gas flame's picture (blender/gaspic.py's), lit from within: round its burner over and over, nothing past its tips */
export function flameOf(src: THREE.MeshStandardMaterial) {
  const map = src.map!.clone()
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.ClampToEdgeWrapping
  map.needsUpdate = true
  return new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false })
}
/** ... and the kitchen's brushed stainless, the studio's lights in it (grey under them: a sheet of it any lighter was white enamel in the room's light) */
export function steelOf(src: THREE.MeshStandardMaterial) {
  const g = new THREE.MeshStandardMaterial({ map: src.map, color: '#b9bdc2', metalness: 0.88, roughness: 0.3, envMapIntensity: 0.68 })
  reflectStudio(g)
  return g
}
/** a marker the cooks go by (GuestBar3D's inBar, markOf), named, at a point of its parent's */
const marker = (name: string, x: number, y: number, z: number) => {
  const o = new THREE.Object3D()
  o.name = name
  o.position.set(x, y, z)
  return o
}

export const GasStove = memo(function GasStove() {
  useStudio()
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const food = useStoveFood()
  const parts = useMemo(() => {
    const r = (gltf.scene.getObjectByName('GasStoveRoot') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (the flames lit from within, seen from either side, their picture round and round the burner; the hob brushed steel (item 1970); the rest the shop's toon)
    toToon(r, (src) => (src.name === 'StoveFlame' ? flameOf(src) : src.name === 'HobMetal' ? steelOf(src) : null))
    r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = (m.material as THREE.Material).name !== 'StoveFlame' })
    const flame = r.getObjectByName('StoveFlame0')!, knob = r.getObjectByName('StoveKnob0')!
    const fry = r.getObjectByName('FryPan')!, egg = r.getObjectByName('EggPan')!, pot = r.getObjectByName('SoupPot')!
    fry.rotation.y = PAN_TURN
    PLACES.burner.copy(fry.position)
    PLACES.pot.copy(pot.position)
    // (the yukihira pot (item 494): it waits at the stove's front left; its own copy on the burner for an egg-drop soup, its handle where the
    // frying pan's is (the cook's hand on it there), the soup in it, the one at the front left gone meanwhile)
    const potOn = pot.clone(true)
    potOn.position.copy(fry.position)
    potOn.rotation.set(0, PAN_TURN, 0)
    potOn.visible = false
    r.add(potOn)
    // (the square pan's own copy for the burner, for a tamagoyaki: the hung one down off its hook meanwhile)
    const eggOn = egg.clone(true)
    eggOn.position.copy(fry.position)
    eggOn.rotation.set(0, 0, 0)
    eggOn.visible = false
    r.add(eggOn)
    // (the tamagoyaki pan taken out of the stove's frame and hung on the shelf's post: its bottom against the post, its handle up)
    r.remove(egg)
    // (its own place in the stove's model let go: placed by its hanging alone)
    egg.position.set(0, 0, 0)
    egg.rotation.set(0, 0, 0)
    // (the marks the third cook goes by: the pan's middle; where he stands, out in the aisle in front of the counter)
    r.add(marker('stove-top', fry.position.x, fry.position.y + 0.04, fry.position.z),
      marker('stove-front', fry.position.x, (FLOOR - TOP) / STOVE_SCALE, (STOVE_AT.along - STAND_ALONG) / STOVE_SCALE))
    // (item 492: twelve draws standing cold, a part each colour: the plain colours one material, on their points, and what moves together
    // merged as one: the body, the frying pan, the knob, the square pan (on the burner, and hung))
    plainColours(r)
    plainColours(egg)
    const moves = new Set<THREE.Object3D>([flame, knob, fry, eggOn, pot, potOn])
    mergeByMaterial(r, (o) => moves.has(o) || o.name.startsWith('stove-'))
    for (const part of [fry, knob, eggOn, egg, pot, potOn]) mergeByMaterial(part)
    inkModel(r, (m) => (m.material as THREE.Material).name === 'StoveFlame', { width: 0.0012, weld: true })
    inkModel(egg, () => false, { width: 0.0012, weld: true })
    // (what's in the pans while a dish is made (kitchen/stoveFood's): the beaten egg spread over the frying pan's face, the roll in the square
    // pan, the egg-drop soup's face, the bowl's own, as wide as the pot is inside at its level)
    const inPan = (node: string, up: number, size = 1) => {
      const m = food.mesh(node)
      m.position.copy(fry.position).add(new THREE.Vector3(0, up, 0))
      m.scale.setScalar(size)
      m.visible = false
      r.add(m)
      return m
    }
    const panEgg = inPan('PanEgg', 0.006), panRoll = inPan('PanRoll', 0.006), potSoup = inPan('EggDropTop', 0.046, 1.45)
    flame.visible = false
    return { r, flame, knob, fry, egg, eggOn, panEgg, panRoll, pot, potOn, potSoup, steamAt: fry.position.clone().add(new THREE.Vector3(0, 0.05, 0)) }
  }, [gltf, food])
  // (the pan hung: its handle (+z) up, its inside (+y) toward the stove (-LAY), its width along the counter's depth)
  const hang = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0)
    const m = new THREE.Matrix4().makeBasis(ALONG.clone(), LAY.clone().negate(), up)
    const q = new THREE.Quaternion().setFromRotationMatrix(m)
    const p = new THREE.Vector3().addScaledVector(ALONG, EGGPAN_AT.along).addScaledVector(LAY, EGGPAN_AT.lay).setY(EGGPAN_AT.y)
    // (its hook in the stove's own frame, for his hand and for its copy on its way down onto the burner)
    const stove = new THREE.Matrix4().compose(new THREE.Vector3().addScaledVector(ALONG, STOVE_AT.along).addScaledVector(LAY, STOVE_AT.lay).setY(TOP),
      new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(-ALONG.x, -ALONG.z)), new THREE.Vector3().setScalar(STOVE_SCALE))
    const size = new THREE.Vector3()
    stove.invert().multiply(new THREE.Matrix4().compose(p, q, size.setScalar(1))).decompose(PLACES.hook, PLACES.hung, size)
    PLACES.hungSize = size.x
    return { q, p }
  }, [])
  const at = useMemo(() => new THREE.Vector3().addScaledVector(ALONG, STOVE_AT.along).addScaledVector(LAY, STOVE_AT.lay), [])
  const steam = useRef(0)
  // (the steam's layers not drawn while there's none)
  const steamOn = useRef<THREE.Group>(null)
  // (item 1829: the pans where the third cook has them, drawn once he's stood where he is this frame (guestbar/carried), as his hands on them
  // are: the square pan down off its hook onto the burner for a tamagoyaki, the yukihira pot from beside it for an egg-drop soup (item 494), the
  // frying pan stood by before the stove meanwhile)
  useCarriedFrame(() => {
    const ck = cookingAt('stove'), { ware, held, by } = pansNow(ck)
    if (!ck) pansLeft()
    const { fry, eggOn, egg, potOn, pot, panEgg, panRoll, potSoup } = parts
    panPlace('fry', ware === 'fry' ? held : by, fry.position, fry.quaternion, HAND)
    eggOn.visible = ware === 'square'
    egg.visible = !eggOn.visible
    potOn.visible = ware === 'pot'
    pot.visible = !potOn.visible
    const pan = eggOn.visible ? eggOn : potOn.visible ? potOn : fry
    if (ware && pan !== fry) {
      panPlace(ware, held, pan.position, pan.quaternion, HAND)
      pan.scale.setScalar(panSize(ware, held))
    }
    // (what's in it: the egg spread in the frying pan as it's poured, the roll fattening as it's rolled up layer on layer and pushed back up the
    // pan, the soup's face up the pot as it's filled and down as it's poured)
    const full = !!ck && held.full
    panEgg.visible = full && ware === 'fry'
    panRoll.visible = full && ware === 'square'
    potSoup.visible = full && ware === 'pot'
    if (!full) return
    const food = panRoll.visible ? panRoll : potSoup.visible ? potSoup : panEgg
    if (food === panRoll) {
      const k = rolledUp(ck.t, ck.of)
      food.scale.set(1, 0.5 + 0.5 * k, 0.55 + 0.45 * k)
      foodIn(held, 0.006, pan.position, pan.quaternion, food.position, food.quaternion, rollAlong(ck.t, ck.of))
    } else if (food === potSoup) {
      const k = potFill(ck.t, ck.of)
      food.scale.setScalar(1.45 * (0.85 + 0.15 * k))
      foodIn(held, 0.012 + 0.034 * k, pan.position, pan.quaternion, food.position, food.quaternion)
    } else {
      const k = 0.45 + 0.55 * eggSpread(ck.t)
      food.scale.set(k, 1, k)
      foodIn(held, 0.006, pan.position, pan.quaternion, food.position, food.quaternion)
    }
  })
  const heard = useRef({ was: false, at: 0, landed: 0 })
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const ck = cookingAt('stove'), ware = ck ? PANS.ware : null
    STOVE.on = !!ck && !!ware && ck.t >= LIT[ware]
    const step = ck ? stepOf(ck.t, ck.of) : 'done'
    const cooking = !!ck && !!ware && ck.t >= IN_PAN[ware] && ck.t < ck.of - AT_PAN[ware].out
    // (lit: the flames up, licking; off: down to nothing; the knob turned with it)
    STOVE.flame += ((STOVE.on ? 1 : 0) - STOVE.flame) * 0.2
    // (out, not drawn at all: shrunk to nothing it was still a draw (item 492))
    parts.flame.visible = STOVE.flame >= 0.01
    if (parts.flame.visible) parts.flame.scale.set(1, STOVE.flame * (0.9 + 0.1 * Math.sin(t * 23) * Math.sin(t * 7.3)), 1)
    parts.knob.rotation.z = -STOVE.flame * 1.4
    // (the steam off it while it cooks; the sizzle as the egg goes in, and after that as what's tossed lands back in the frying pan, now and then in
    // the others)
    steam.current += ((cooking ? 0.7 : 0) - steam.current) * 0.05
    if (steamOn.current) steamOn.current.visible = steam.current > 0.01
    const h = heard.current, landed = cooking && ware === 'fry' ? landedBy(ck.t) : 0
    if (cooking && !h.was) { sizzleSound(1.3, 1); h.at = t }
    else if (cooking && step === 'cook' && (ware === 'fry' ? landed > h.landed : t - h.at > 2.6)) { sizzleSound(1.0, 0.45); h.at = t }
    h.was = cooking
    h.landed = landed
  })
  return (
    <group>
      <group position={[at.x, TOP, at.z]} rotation-y={Math.atan2(-ALONG.x, -ALONG.z)} scale={STOVE_SCALE}>
        <primitive object={parts.r} />
        <group ref={steamOn} visible={false} position={parts.steamAt}><Steam width={0.18} height={0.3} opacity={0.3} layers={2} level={steam} face /></group>
        <mesh visible={false} position={[0, 0.08, 0]} {...SAYS}><boxGeometry args={[0.36, 0.18, 0.3]} /></mesh>
      </group>
      <group position={hang.p} quaternion={hang.q}><primitive object={parts.egg} /></group>
    </group>
  )
})

/**
 * The frying station (item 469, the owner's, 2026-11-21: 「料理台在增加油炸台，可以炸薯條、天婦羅」; blender/fryer.py): on the work counter
 * beside the stove (item 494, the owner's 「做飯糰的區域減少至二分之一」, an arrow from the fryer over to the stove: the rice balls' place
 * halved, the hot work together; it stood on a stainless table of its own past the counter's right end), let into its top (item 513). Made anew for item 1971 (the owner's
 * 「油炸台模型看起來太陽春簡陋，請重新做過。」): a shop's gas fryer, its oil in a deep tank, its panel before it (the thermostat's knob, the thermometer, a window on the
 * burner, its lamps, the drain cock), its flue behind with two baskets hung on the bar across it, a draining tray with its rack at its right. While the third cook fries (bar.ts's
 * KITCHEN.cooking): a basket off the bar and down into the oil, the oil boiling round it, a sizzle as it goes in and the bubbling heard after; lifted out at the end, shaken, hung up
 * to drip, and what's fried turned out onto the rack.
 * Item 1989 (the owner's 「而且都沒人在，食材就這樣裸露。」): a folded steel cover for its oil, stood up behind the rack by day; put on it as the counter's put away for the night, the two baskets
 * stood on the rack (game/staff/counterRound), off it before the doors open. A click in the shut shop has it off a while, by itself.
 */
const FRYER_URL = import.meta.env.BASE_URL + 'models/fryer.glb'
useGLTF.preload(FRYER_URL)
/** where it stands: the hole in the counter's top it's let down (item 513: blender/warmer.py's FRYER_HOLE, which is cut by these numbers): its middle 4 cm forward of the
 * counter's (item 494), right of the stove; its draining tray past it to its right */
export const FRYER_AT = { along: 4.26, lay: STOVE_AT.lay + 0.17 * STOVE_SCALE + 0.04 + 0.15 * 1.1 }
export const FRYER_SCALE = 1.1
/** the fryer's state, the game's: frying (a basket down, the oil bubbling); how many basketfuls the oil's had in it since it was fresh */
export const FRYER = keep(import.meta.hot, 'FRYER', { on: false, down: 0, fried: 0, day: -1 })
/** the oil's colour, fresh and by the end of a busy evening (so many basketfuls) */
const OIL_FRESH = new THREE.Color('#dc9f33'), OIL_USED = new THREE.Color('#6e3f14'), OIL_LASTS = 16
/** what's in a basket before it's fried: how much paler (its picture's colours are as it's done) */
const RAW: Record<'Fries' | 'Tempura', THREE.Color> = { Fries: new THREE.Color(1.05, 1.3, 2.1), Tempura: new THREE.Color(1.12, 1.3, 1.75) }, DONE = new THREE.Color(1, 1, 1)
/** the thermometer's needle: straight up at so many degrees, a degree a degree (blender/fryer.py's p_dial) */
const NEEDLE_UP = 120

/** what of it goes for the night (item 1989): the baskets, the cover; put where a row of the rice-ball counter's has it, in the fryer's own measure */
const SHUTS = ['basketL', 'basketR', 'cover'] as const, ROW = [0, 0, 0, 0, 0, 0, 0, 1]
function fromCounter(o: THREE.Object3D, r: readonly number[]) {
  o.position.set((r[1] - FRY.x) / FRY.by, (r[2] - COUNTER.top) / FRY.by, (r[3] - FRY.z) / FRY.by)
  o.rotation.set(r[4], r[5], r[6], 'YXZ')
}
/** which of them lie as they do by day: all, the cover alone (a basket in the third cook's hand), none (somebody at it) */
const ALL = () => true, COVER_ONLY = (i: number) => i === 2, NONE = () => false
/** a click takes the cover off just now, or puts it on again: the counter put away, nobody at it */
const coverTurns = () => CARE.out === false && !CARE.plan && !cookingAt('fryer')
const FRYER_NAME = '【廚具】瓦斯油炸機', FRYER_DAY = '左籃薯條、右籃天婦羅，炸好掛起來滴油'
const fryerSays = () => (!coverTurns() ? FRYER_DAY : coverLifted() ? `${FRYER_DAY}｜點一下：蓋上` : '收店後油鍋蓋起來了｜點一下：打開')

export const Fryer = memo(function Fryer() {
  useStudio()
  const gltf = useGLTF(FRYER_URL) as unknown as { scene: THREE.Group }
  const food = useStoveFood()
  const parts = useMemo(() => {
    const r = (gltf.scene.getObjectByName('FryerRoot') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (brushed steel and brass, the oil shining, the baskets' net seen through, the burner's window and the lamps lit from within; the rest the shop's toon)
    toToon(r, (src) => {
      if (src.name === 'FryMetal') return steelOf(src)
      if (src.name === 'FryMesh') return new THREE.MeshToonMaterial({ map: src.map, transparent: true, depthWrite: false, side: THREE.DoubleSide })
      if (src.name === 'FryGlow') return new THREE.MeshBasicMaterial({ map: src.map })
      if (src.name !== 'FryOil') return null
      const oil = new THREE.MeshStandardMaterial({ color: OIL_FRESH, roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.86, envMapIntensity: 0.8 })
      reflectStudio(oil)
      return oil
    })
    const of = (name: string) => r.getObjectByName(name)!, meshes = (names: RegExp) => { const l: THREE.Mesh[] = []; r.traverse((o) => { if ((o as THREE.Mesh).isMesh && names.test(o.name)) l.push(o as THREE.Mesh) }); return l }
    r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = !/FryOil|FryGlow|FryMesh/.test((m.material as THREE.Material).name) })
    const oil = of('FryerOil') as THREE.Mesh, glow = of('FryerGlow') as THREE.Mesh, ready = of('FryerReady') as THREE.Mesh, needle = of('FryerNeedle'), baskets = [of('FryerBasketL'), of('FryerBasketR')], cover = of('FryerLid') as THREE.Mesh
    oil.renderOrder = 1
    ready.material = (ready.material as THREE.MeshBasicMaterial).clone()
    baskets.forEach((b, i) => PLACES.baskets[i].copy(b.position))
    // (a line round what's solid of it: none round a net's wires, the oil's face, the tank's inside)
    const line = inkTogether(meshes(/^(FryDeck|FryFlue|FryPanel|FryKnob|FryBezel|FryDrain|FryLever|FryHang|FryTap|FryHose|FryRose|FryUnion|FryerRack)/), { width: 0.0011, weld: true })
    const lines = ['L', 'R'].map((k) => inkTogether(meshes(new RegExp(`^FryBasket${k}`)), { width: 0.0009, weld: true })), coverLine = inkTogether([cover], { width: 0.0009, weld: true })
    // (what stands still one mesh a material; a basket one, its net and its line; the two of them and the cover one while they lie as they do by day, and another shut for the night)
    mergeByMaterial(r, (o) => o === oil || o === glow || o === ready || o === needle || o === cover || baskets.includes(o))
    baskets.forEach((b, i) => { mergeByMaterial(b); if (lines[i]) b.add(lines[i]) })
    if (coverLine) cover.add(coverLine)
    if (line) r.add(line)
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material).name === 'FryMesh') { o.renderOrder = 4; o.castShadow = false } })
    const goes = [...baskets, cover], coverAt = { p: cover.position.clone(), q: cover.quaternion.clone() }, hung = homeCopy(r, goes)
    goes.forEach((o, i) => fromCounter(o, restOf(SHUTS[i], true, PREP_TRAY)))
    const shut = homeCopy(r, goes)
    baskets.forEach((b, i) => { b.position.copy(PLACES.baskets[i]); b.quaternion.identity() })
    cover.position.copy(coverAt.p); cover.quaternion.copy(coverAt.q)
    hung.home(true)
    // (what's fried: the chips, the tempura, without their plate's paper; a look of its own, paler till it's done)
    const own = asPainted(food.mat.clone())
    const fries = food.mesh('Fries'), tempura = food.mesh('Tempura')
    for (const f of [fries, tempura]) { f.material = own; f.visible = false; r.add(f) }
    const work = oilWork()
    r.add(work.group)
    // (the marks the third cook goes by: the oil's middle, where he stands in the aisle)
    r.add(marker('fryer-top', 0, oil.position.y, 0), marker('fryer-front', 0, (FLOOR - TOP) / FRYER_SCALE, (FRYER_AT.along - STAND_ALONG) / FRYER_SCALE))
    return { r, baskets, goes, hung, shut, end: newEnd(), how: 0 as 0 | 0.5 | 1, oil, oilMat: oil.material as THREE.MeshStandardMaterial, oilY: oil.position.y, glow: glow.material as THREE.MeshBasicMaterial, ready: ready.material as THREE.MeshBasicMaterial,
      needle, needleAt: needle.quaternion.clone(), own, fries, tempura, work }
  }, [gltf, food])
  useEffect(() => () => { parts.work.letGo(); parts.own.dispose() }, [parts])
  const at = useMemo(() => new THREE.Vector3().addScaledVector(ALONG, FRYER_AT.along).addScaledVector(LAY, FRYER_AT.lay), [])
  // (item 1829: the basket in the third cook's hand (kitchen/stoveMoves), drawn as the pans are: let down into the oil by him before he goes off to
  // something else, up out of it as he's back, shaken, hung up to drip, tipped out onto the rack; it went down once he'd gone and was up again before he
  // was there)
  // (item 1989: the three of them shut for the night, or in the hands of whoever's shutting it or opening it: put there as well as those hands are (counterWork: CARE.poses))
  const shutting = useMemo(() => () => {
    const how = parts.how = endNow(parts.end, 'fryer', oilCovered({ out: counterOut(), frying: !!cookingAt('fryer') || BASKET.down > 0.05, lifted: coverLifted() }))
    CARE.covered = how > 0
    if (how === 1) { parts.hung.home(false); parts.shut.home(true); return true }
    parts.shut.home(false)
    if (how === 0) return false
    parts.hung.homeEach(NONE)
    for (let i = 0; i < SHUTS.length; i++) fromCounter(parts.goes[i], careThing(parts.end.plan!, parts.end.t, SHUTS[i], ROW))
    return true
  }, [parts])
  useEffect(() => { CARE.poses.add(shutting); return () => { CARE.poses.delete(shutting); CARE.covered = false } }, [shutting])
  useCarriedFrame(() => {
    const ck = cookingAt('fryer'), b = basketNow(ck)
    if (!ck) basketLeft()
    const hung = basketHung(b)
    if (!shutting()) {
      parts.hung.homeEach(hung ? ALL : COVER_ONLY)
      for (let i = 0; i < 2; i++) {
        const g = parts.baskets[i]
        if (hung || (b.side > 0) !== (i > 0)) { g.position.copy(PLACES.baskets[i]); g.quaternion.identity() } else basketPlace(b, g.position, g.quaternion, HAND)
      }
    }
    // (in the oil from when it's all in: till then it's still what he tipped in (platerActing); taken up off the rack onto its plates)
    const on = !!ck && ck.t >= TIPPED.done && ck.t < ck.of - DISH_OUT.basket, f = ck?.id === 'Tempura' ? parts.tempura : parts.fries
    parts.fries.visible = on && f === parts.fries
    parts.tempura.visible = on && f === parts.tempura
    if (!on) return
    const g = parts.baskets[b.side > 0 ? 1 : 0]
    friedAt(b, g.position, g.quaternion, f)
    const done = Math.min(1, Math.max(0, (ck.t - 2) / Math.max(1, ck.of - finishS(ck.id) - 2)))
    parts.own.color.copy(RAW[ck.id === 'Tempura' ? 'Tempura' : 'Fries']).lerp(DONE, Math.sqrt(done))
  })
  const heard = useRef({ was: false, at: 0, boil: 0, wet: 0, side: 0 })
  const steam = useRef(0), steamOn = useRef<THREE.Group>(null)
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime, h = heard.current, ck = cookingAt('fryer'), g = parts.baskets[BASKET.side > 0 ? 1 : 0]
    // (the oil boiling round what's in it, less as it dries; a last few bubbles once it's out; its face trembling)
    FRYER.down = BASKET.down
    FRYER.on = FRYER.down > 0.5
    const dry = ck ? Math.min(1, ck.t / Math.max(1, ck.of)) : 1, boil = FRYER.on && !!ck && ck.t > TIPPED.in ? 1 - 0.45 * dry : 0
    h.boil += (boil - h.boil) * (1 - Math.exp(-(boil > h.boil ? 9 : 2.2) * delta))
    if (FRYER.on && h.side !== BASKET.side) h.side = BASKET.side
    parts.oil.position.y = parts.oilY + (h.boil > 0.02 ? 0.0011 * Math.sin(t * 31) * Math.sin(t * 13.7) * h.boil : 0)
    // (dripping from when it's up out of it till it's turned out)
    if (h.was && !FRYER.on) h.wet = 1
    h.wet = FRYER.on || BASKET.over > 0.1 ? 0 : Math.max(0, h.wet - delta / 2.6)
    parts.work.frame(t, h.boil, PLACES.baskets[h.side > 0 ? 1 : 0], h.wet, g.position, parts.oilY)
    steam.current += ((FRYER.on ? 0.85 : 0) - steam.current) * 0.05
    if (steamOn.current) { steamOn.current.visible = steam.current > 0.01; steamOn.current.position.x = PLACES.baskets[h.side > 0 ? 1 : 0].x }
    // (the burner through its window and its lamp; the other as the oil's hot; the thermometer)
    parts.glow.color.setScalar(GAS.oil.lit ? 0.94 + 0.06 * Math.sin(t * 17) * Math.sin(t * 6.1) : 0.1)
    parts.ready.color.setScalar(GAS.fryer && GAS.oil.at >= OIL_READY ? 1 : 0.14)
    parts.needle.quaternion.copy(parts.needleAt).multiply(TURN.setFromAxisAngle(TO_HIM, (-(GAS.oil.at - NEEDLE_UP) * Math.PI) / 180))
    // (fresh oil a day, darker with every basketful)
    const day = getClock().day
    if (day !== FRYER.day) { FRYER.day = day; FRYER.fried = 0 }
    parts.oilMat.color.lerpColors(OIL_FRESH, OIL_USED, Math.min(1, FRYER.fried / OIL_LASTS))
    if (FRYER.on && !h.was) { sizzleSound(2.2, 1, true); h.at = t }
    else if (FRYER.on && t - h.at > 1.8) { sizzleSound(2.6, 0.5, true); h.at = t }
    if (h.was && !FRYER.on) FRYER.fried++
    h.was = FRYER.on
    if (over.current && fryerSays() !== over.current) setTip({ title: FRYER_NAME, hint: (over.current = fryerSays()) })
  })
  /** what its tag says while it's pointed at (none: it's not); whether it was lit then as what's clicked is */
  const over = useRef(''), lit = useRef(false)
  const hands = useMemo(() => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      if (HOVER.paused) return
      over.current = fryerSays()
      if (coverTurns()) { lit.current = true; handOver.onPointerOver(e); glowOnly(parts.r) } else aimTip(e)
      setTip({ title: FRYER_NAME, hint: over.current })
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      if (lit.current) { lit.current = false; handOver.onPointerOut(e); glowLeave(parts.r) }
      over.current = ''
      if (!HOVER.paused) setTip(null)
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (getEdit().on || !coverTurns()) return
      e.stopPropagation()
      if (parts.how !== 0.5) CARE.liftedAt = coverLifted() ? -1e9 : CARE.clock
    },
  }), [parts])
  return (
    <group position={[at.x, TOP, at.z]} rotation-y={Math.atan2(-ALONG.x, -ALONG.z)} scale={FRYER_SCALE}>
      <primitive object={parts.r} />
      <group ref={steamOn} visible={false} position={[0, 0.02, -0.02]}><Steam width={0.17} height={0.34} opacity={0.3} layers={2} level={steam} face /></group>
      {/* (what shows of it over the counter since it's let in (item 513): its deck and panel, the baskets and their handles, the flue, the rack) */}
      <mesh visible={false} position={[0.13, 0.06, 0.03]} {...hands}><boxGeometry args={[0.6, 0.16, 0.48]} /></mesh>
    </group>
  )
})

/** each dish as it's served (items 461, 469, 1154, 1673; made anew for 1824 and 1831): what it's on, its food on that's floor and what goes
 * beside it (the leaf and grated daikon by an omelette, the paper under what's fried…); the soup's face up in its bowl */
const FLOOR_UP = 0.008
const onPlate = (id: string, side = true, plate = 'DishPlate'): Stacked => [[plate, 0], [id, FLOOR_UP], ...(side ? [[`${id}Side`, FLOOR_UP] as const] : [])]
export const DISH_LOOK: Record<string, Stacked> = {
  Tamagoyaki: onPlate('Tamagoyaki'), Omurice: onPlate('Omurice', true, 'OmuPlate'), HandRoll: onPlate('HandRoll'), Fries: onPlate('Fries'), Tempura: onPlate('Tempura'),
  EggDropSoup: [['SoupBowl', 0], ['EggDropTop', 0.04]],
  Edamame: onPlate('Edamame', false), Hiyayakko: [...onPlate('Hiyayakko'), ['HiyayakkoTop', FLOOR_UP]], Tsukemono: onPlate('Tsukemono', false),
}
/** (item 1420) what a dish lies in on a tray (game/service/obon's DishKind): its own bowl, the omurice's oval, or the round plate */
export const dishOnTray = (id: string): 'plate' | 'omurice' | 'bowl' => { const on = DISH_LOOK[id]?.[0][0]; return on === 'SoupBowl' ? 'bowl' : on === 'OmuPlate' ? 'omurice' : 'plate' }
/** how many can be drawn at once (at the places, at the counter, on the trays) */
const SLOTS = 16

type DishAt = { key: string; id: string; at: THREE.Vector3; yaw: number }
const NO_DISHES: DishAt[] = []
/**
 * The dishes from the stove, the fryer and the board where they are (items 461, 469): at the customers' places (`seat`) and on their way out
 * (`moving`: at the serving counter, on a server's tray, being set down; GuestBar3D lays them out every frame), each on its plate (the
 * egg-drop soup in its bowl): a few slots made once, each one mesh, one draw, given the shape of the dish that's wanted there (its plate, its
 * food and its ink all one)
 */
export const KitchenDishes = memo(function KitchenDishes({ seat, moving }: { seat: DishAt[]; moving: RefObject<DishAt[]> }) {
  const food = useStoveFood()
  const { shapes, slots } = useMemo(() => {
    const shapes: Record<string, THREE.BufferGeometry> = {}
    for (const id in DISH_LOOK) shapes[id] = food.shape(DISH_LOOK[id])
    SERVED_FOOD.food = food; SERVED_FOOD.look = DISH_LOOK
    const slots = Array.from({ length: SLOTS }, () => {
      const m = new THREE.Mesh(shapes.Tamagoyaki, food.mat)
      m.name = 'kitchen-dish'
      m.visible = false
      m.receiveShadow = true
      m.scale.setScalar(DISH_SCALE)
      return m
    })
    return { shapes, slots }
  }, [food])
  // (item 1420: drawn as soon as GuestBar3D has laid them out, the same frame as the trays they're on (guestbar/carried): in their own turn,
  // first, those on a tray were drawn where it was a frame before, behind it as its server walked)
  useCarriedFrame(() => {
    // (the places' first, then those on their way; no list made each frame)
    const way = moving.current ?? NO_DISHES
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i], d = i < seat.length ? seat[i] : way[i - seat.length], shape = d && shapes[d.id]
      s.visible = !!shape
      if (!d || !shape) continue
      // (item 1947: at a place, with what's been eaten of it gone; item 2028: or in the third cook's hands, the owner tasting it)
      const left = i < seat.length || d.key.startsWith('plater:') ? LEFT.get(d.key) ?? 1 : 1
      s.geometry = left < 1 ? courseNow(d.id)?.left[gonOf(d.id, left)] ?? shape : shape
      s.position.copy(d.at)
      // (made with its front, the near side of its plate, at +z: `yaw` has -z that way (GuestBar3D's dishYawOf; till item 1831 they were all set
      // down back to front, the ketchup and the row's cut faces toward the cook))
      s.rotation.y = d.yaw + Math.PI
    }
  })
  return <group>{slots.map((s, i) => <primitive key={i} object={s} />)}</group>
})
