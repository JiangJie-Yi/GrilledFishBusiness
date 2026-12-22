import { memo, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCarriedFrame } from '@/shops/grill/guestbar/carried'
import { AT_PAN, DISH_OUT, eggSpread, IN_PAN, landedBy, LIT, potFill, rollAlong, rolledUp } from '@/game/staff/platerActs'
import { BASKET, basketLeft, basketNow, basketPlace, foodIn, ontoRack, PAN_TURN, panPlace, panSize, PANS, pansLeft, pansNow, PLACES, RACK_AT } from './stoveMoves'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial, plainColours } from '@/scene/render/StaticBatch'
import { Steam } from '@/scene/effects/Steam'
import { stepOf } from '@/game/kitchen/station'
import { ALONG, cookingAt, GRILL_OFFSET, KITCHEN_DROP, LAY, nameOver, WORK_TOP } from '@/shops/grill/bar'
import { sizzleSound } from '@/shops/grill/sounds/chewSound'

/**
 * The work counter's gas stove (item 461, the owner's, 2026-11-21: 「這邊要細修，電鍋往左移，右邊加一個瓦斯爐灶，用平底鍋來煎料。」;
 * blender/gasstove.py): a one-burner cassette stove right of the rice cooker (moved left up to the miso pot for it), its frying pan on it,
 * the square tamagoyaki pan hung on the rice-ball shelf's left post beside it. Its flame and its knob the game's (STOVE.on), the blue
 * flames flickering while it's lit; in the scene from the first (its programs made at loading), the flames shrunk to nothing when it's off.
 * While the third cook makes a dish at it (bar.ts's KITCHEN.cooking): the burner lit, the beaten egg poured into the frying pan and spread
 * (the omurice's, the egg-drop soup's), or the square pan taken down onto the burner for a tamagoyaki, rolled up there layer by layer; a
 * sizzle as it goes in and now and then after, a wisp of steam over the pan. (Item 1829: the pans moved by his hand on their handles, onto the
 * burner and off it, tossed, tipped out onto the plate (kitchen/stoveMoves): they never moved, and changed places there in a frame.)
 */
const URL = import.meta.env.BASE_URL + 'models/gasStove.glb'
useGLTF.preload(URL)
/** what the stove and the fryer make, and what's seen in their pans (blender/stovefood.py) */
const FOOD_URL = import.meta.env.BASE_URL + 'models/stoveFood.glb'
useGLTF.preload(FOOD_URL)

/** where it stands on the counter (Decor's frame: along the counter (LAY), across it (ALONG)), how big (its model's metres to the bar's
 * units; a little under the cooker's 1.45: the counter's room between the cooker's rice bowl and the rice-ball things is 0.32); let into
 * the counter since item 513 (the owner's 「瓦斯爐與油炸的爐是鑲嵌在料理臺的」): its body down a hole in the top, cut by these numbers
 * (blender/warmer.py's STOVE_HOLE), its top plate 1.2 cm over the counter (blender/gasstove.py's SINK) */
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

const SAYS = nameOver('【廚具】卡式瓦斯爐', '煎玉子燒、蛋包飯的蛋皮，雪平鍋煮蛋花湯；平底鍋在爐上，玉子燒鍋掛在旁邊架子上，後面筷筒插著湯勺、鍋鏟、長筷，左後方一碗打好的蛋，雪平鍋放在它後面')

/** a model's materials made the shop's toon (those lit from within kept so), each once */
function toToon(r: THREE.Object3D, lit: (name: string) => THREE.Material | null) {
  const made = new Map<THREE.Material, THREE.Material>()
  r.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    let t = made.get(src)
    if (!t) {
      t = lit(src.name) ?? new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null })
      t.name = src.name
      made.set(src, t)
    }
    m.material = t
    m.receiveShadow = true
  })
}
/** a node of the dishes' model, its own copy, at its own origin */
const foodOf = (scene: THREE.Group, name: string) => {
  const o = scene.getObjectByName(name)!.clone(true)
  o.position.set(0, 0, 0)
  o.rotation.set(0, 0, 0)
  return o
}
/** a marker the cooks go by (GuestBar3D's inBar, markOf), named, at a point of its parent's */
const marker = (name: string, x: number, y: number, z: number) => {
  const o = new THREE.Object3D()
  o.name = name
  o.position.set(x, y, z)
  return o
}

export const GasStove = memo(function GasStove() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const food = useGLTF(FOOD_URL) as unknown as { scene: THREE.Group }
  const parts = useMemo(() => {
    const r = (gltf.scene.getObjectByName('GasStoveRoot') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (the flames lit from within, seen from either side; the rest the shop's toon)
    toToon(r, (n) => (n === 'StoveFlame' ? new THREE.MeshBasicMaterial({ color: '#6aa8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }) : null))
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
    // (what's in the pans while a dish is made: the beaten egg spread over the frying pan's face, the roll in the square pan)
    const panEgg = foodOf(food.scene, 'PanEgg'), panRoll = foodOf(food.scene, 'PanRoll')
    toToon(panEgg, () => null)
    toToon(panRoll, () => null)
    panEgg.position.copy(fry.position).add(new THREE.Vector3(0, 0.006, 0))
    panRoll.position.copy(eggOn.position).add(new THREE.Vector3(0, 0.006, 0))
    panEgg.visible = panRoll.visible = false
    r.add(panEgg, panRoll)
    // (the egg-drop soup in the pot on the burner: its face (the bowl's own), as wide as the pot is inside at its level)
    const potSoup = foodOf(food.scene, 'EggDropTop')
    toToon(potSoup, () => null)
    potSoup.position.copy(fry.position).add(new THREE.Vector3(0, 0.046, 0))
    potSoup.scale.setScalar(1.45)
    potSoup.visible = false
    r.add(potSoup)
    // (the marks the third cook goes by: the pan's middle; where he stands, out in the aisle in front of the counter)
    r.add(marker('stove-top', fry.position.x, fry.position.y + 0.04, fry.position.z),
      marker('stove-front', fry.position.x, (FLOOR - TOP) / STOVE_SCALE, (STOVE_AT.along - STAND_ALONG) / STOVE_SCALE))
    // (item 492: twelve draws standing cold, a part each colour: the plain colours one material, on their points, and what moves together
    // merged as one: the body, the frying pan, the knob, the square pan (on the burner, and hung))
    plainColours(r)
    plainColours(egg)
    const moves = new Set<THREE.Object3D>([flame, knob, fry, eggOn, panEgg, panRoll, pot, potOn, potSoup])
    mergeByMaterial(r, (o) => moves.has(o) || o.name.startsWith('stove-'))
    for (const part of [fry, knob, eggOn, egg, pot, potOn]) mergeByMaterial(part)
    // (no line round the soup's face in the pot (item 494): a flat round of one side, its hull was a black round laid over it)
    const soupFace = new Set<THREE.Object3D>()
    potSoup.traverse((o) => soupFace.add(o))
    inkModel(r, (m) => (m.material as THREE.Material).name === 'StoveFlame' || soupFace.has(m), { width: 0.0012, weld: true })
    inkModel(egg, () => false, { width: 0.0012, weld: true })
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
 * halved, the hot work together; it stood on a stainless table of its own past the counter's right end), the tabletop fryer (its oil well,
 * its basket hung on its back rim, its control box with the knob and the lamp) and the draining tray with its rack at its right. While
 * the third cook fries (bar.ts's KITCHEN.cooking): the basket let down into the oil, the oil trembling and bubbling, a sizzle as it goes
 * in and the bubbling heard after; lifted out at the end, what's fried set on the rack to drain.
 */
const FRYER_URL = import.meta.env.BASE_URL + 'models/fryer.glb'
useGLTF.preload(FRYER_URL)
/** where it stands: the fryer's middle, on the counter 4 cm right of the stove's right side (the stove 0.34 across at its 0.95, the fryer
 * 0.3 at its 1.1), its draining tray past it to its right; 4 cm forward of the counter's middle (item 494); let into the counter there,
 * its body down a hole in the top (item 513: blender/fryer.py's SINK, blender/warmer.py's FRYER_HOLE, which is cut by these numbers) */
export const FRYER_AT = { along: 4.26, lay: STOVE_AT.lay + 0.17 * STOVE_SCALE + 0.04 + 0.15 * 1.1 }
export const FRYER_SCALE = 1.1
/** the fryer's state, the game's: frying (the basket down, the oil bubbling) */
export const FRYER = { on: false, down: 0 }

const FRYER_SAYS = nameOver('【廚具】油炸台', '炸薯條、天婦羅；炸好放上旁邊的瀝油架瀝油')

export const Fryer = memo(function Fryer() {
  const gltf = useGLTF(FRYER_URL) as unknown as { scene: THREE.Group }
  const food = useGLTF(FOOD_URL) as unknown as { scene: THREE.Group }
  const parts = useMemo(() => {
    const r = (gltf.scene.getObjectByName('FryerRoot') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (the lamp lit from within; the rest the shop's toon)
    toToon(r, (n) => (n === 'FryerLamp' ? new THREE.MeshBasicMaterial({ color: '#ff6a46' }) : null))
    r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = !/FryerOil|FryerLamp/.test((m.material as THREE.Material).name) })
    const basket = r.getObjectByName('FryerBasket')!, oil = r.getObjectByName('FryerOil')!
    // (item 492: eleven draws, a part each colour: the plain colours one material, on their points, the still parts merged as one and the
    // basket as one (it's let down and lifted); the oil (its face trembles) and the lamp (lit) their own)
    plainColours(r)
    mergeByMaterial(r, (o) => o === basket || o === oil)
    mergeByMaterial(basket)
    // (no line round the oil's face or the lamp: the oil known by itself now its colour's on its points)
    inkModel(r, (m) => m === oil || /FryerLamp/.test((m.material as THREE.Material).name), { width: 0.0012, weld: true })
    // (what's been fried, set on the rack to drain at the end: the chips (out of their cone), the tempura)
    const fries = foodOf(food.scene, 'Fries'), tempura = foodOf(food.scene, 'Tempura')
    toToon(fries, () => null)
    toToon(tempura, () => null)
    for (const f of [fries, tempura]) { f.position.copy(RACK_AT); f.visible = false; r.add(f) }
    // (the marks the third cook goes by: the oil's middle, where he stands in the aisle)
    r.add(marker('fryer-top', oil.position.x, oil.position.y, oil.position.z),
      marker('fryer-front', 0, (FLOOR - TOP) / FRYER_SCALE, (FRYER_AT.along - STAND_ALONG) / FRYER_SCALE))
    PLACES.basket.copy(basket.position)
    return { r, basket, oil, oilY: oil.position.y, fries, tempura }
  }, [gltf, food])
  const at = useMemo(() => new THREE.Vector3().addScaledVector(ALONG, FRYER_AT.along).addScaledVector(LAY, FRYER_AT.lay), [])
  // (item 1829: the basket in the third cook's hand (kitchen/stoveMoves), drawn as the pans are: let down into the oil by him before he goes off to
  // something else, up out of it as he's back, shaken, tipped out onto the rack to drain; it went down once he'd gone and was up again before he
  // was there)
  useCarriedFrame(() => {
    const ck = cookingAt('fryer'), b = basketNow(ck)
    if (!ck) basketLeft()
    basketPlace(b, parts.basket.position, parts.basket.quaternion, HAND)
    const out = !!ck && b.out > 0 && ck.t < ck.of - DISH_OUT.basket
    parts.fries.visible = out && ck.id === 'Fries'
    parts.tempura.visible = out && ck.id === 'Tempura'
    if (out) ontoRack(b, (parts.fries.visible ? parts.fries : parts.tempura).position)
  })
  const heard = useRef({ was: false, at: 0 })
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // (the oil's face trembling as it bubbles)
    FRYER.down = BASKET.down
    FRYER.on = FRYER.down > 0.5
    parts.oil.position.y = parts.oilY + (FRYER.down > 0.05 ? 0.0015 * Math.sin(t * 31) * Math.sin(t * 13.7) * FRYER.down : 0)
    const h = heard.current
    if (FRYER.on && !h.was) { sizzleSound(1.6, 1); h.at = t }
    else if (FRYER.on && t - h.at > 1.8) { sizzleSound(1.4, 0.35); h.at = t }
    h.was = FRYER.on
  })
  return (
    <group position={[at.x, TOP, at.z]} rotation-y={Math.atan2(-ALONG.x, -ALONG.z)} scale={FRYER_SCALE}>
      <primitive object={parts.r} />
      {/* (what shows of it over the counter since it's let in (item 513): its rim, its control panel, the basket's handle, the rack) */}
      <mesh visible={false} position={[0.13, 0.05, 0]} {...FRYER_SAYS}><boxGeometry args={[0.66, 0.14, 0.44]} /></mesh>
    </group>
  )
})

/** each dish's look at the customer's place (items 461, 469): its food (a node of blender/stovefood.py), on a plate or in the soup bowl */
// (`size`: the food drawn smaller than it was made, to lie inside the plate's rim: the rolled omelette and the tempura were as long as the
// plate is across (0.184); `plate`: a plate of its own instead of the round one: the omurice's long oval (item 1154, the owner's 「這蛋包飯也太
// 小盤了」), the omelette's foot a millimetre over its floor)
const DISH_LOOK: Record<string, { node: string; bowl: boolean; lift: number; size?: number; plate?: 'OmuPlate' }> = {
  Tamagoyaki: { node: 'Tamagoyaki', bowl: false, lift: 0.012, size: 0.78 }, Omurice: { node: 'Omurice', bowl: false, lift: 0.010, plate: 'OmuPlate' },
  HandRoll: { node: 'HandRoll', bowl: false, lift: 0.012 }, Fries: { node: 'Fries', bowl: false, lift: 0.012 },
  Tempura: { node: 'Tempura', bowl: false, lift: 0.012, size: 0.82 }, EggDropSoup: { node: 'EggDropTop', bowl: true, lift: 0.042 },
  // (item 1673: the small plates, on the round plate)
  Edamame: { node: 'Edamame', bowl: false, lift: 0.012 }, Hiyayakko: { node: 'Hiyayakko', bowl: false, lift: 0.012 },
  Tsukemono: { node: 'Tsukemono', bowl: false, lift: 0.012 },
}
/** (item 1420) what a dish lies in on a tray (game/service/obon's DishKind): its own bowl, the omurice's oval, or the round plate */
export const dishOnTray = (id: string): 'plate' | 'omurice' | 'bowl' => (DISH_LOOK[id]?.bowl ? 'bowl' : DISH_LOOK[id]?.plate === 'OmuPlate' ? 'omurice' : 'plate')
/** how many can be drawn at once (at the places, at the counter, on the trays) */
const SLOTS = 16
/** their size in the bar's units (their model's metres) */
const DISH_SCALE = 0.75

type DishAt = { key: string; id: string; at: THREE.Vector3; yaw: number }
const NO_DISHES: DishAt[] = []
/**
 * The dishes from the stove, the fryer and the board where they are (items 461, 469): at the customers' places (`seat`) and on their way out
 * (`moving`: at the serving counter, on a server's tray, being set down; GuestBar3D lays them out every frame), each on its plate (the
 * egg-drop soup in its bowl): a few slots made once, each the plate, the bowl and every dish's food, shown as one's wanted
 */
export const KitchenDishes = memo(function KitchenDishes({ seat, moving }: { seat: DishAt[]; moving: RefObject<DishAt[]> }) {
  const food = useGLTF(FOOD_URL) as unknown as { scene: THREE.Group }
  const slots = useMemo(() => Array.from({ length: SLOTS }, () => {
    const g = new THREE.Group()
    g.visible = false
    g.scale.setScalar(DISH_SCALE)
    // (the omurice's plate the round one in a model made before it had its own (a page still holding that model as this is hot-swapped in))
    const plate = foodOf(food.scene, 'DishPlate'), bowl = foodOf(food.scene, 'SoupBowl')
    const omuPlate = foodOf(food.scene, food.scene.getObjectByName('OmuPlate') ? 'OmuPlate' : 'DishPlate')
    const foods: Record<string, THREE.Object3D> = {}
    for (const [id, look] of Object.entries(DISH_LOOK)) {
      const f = foodOf(food.scene, look.node)
      f.position.y = look.lift
      if (look.size) f.scale.multiplyScalar(look.size)
      f.visible = false
      foods[id] = f
      g.add(f)
    }
    g.add(plate, omuPlate, bowl)
    toToon(g, () => null)
    // (the ink round the plates, the bowl and the food, as round the rest of the places' things (item 1154, the owner's 「不夠精美，python畫
    // 得出黑線嗎?」: they had none); not round the soup's face, a flat round in its bowl, nor the omurice's thin line of ketchup (inked, it
    // stood out as a black-edged sign over the egg))
    inkModel(g, (m) => m.name.startsWith('EggDropTop') || !!m.parent?.name.startsWith('EggDropTop') || (m.material as THREE.Material).name === 'FoodKetchup',
      { width: 0.0012, weld: true })
    return { g, plate, omuPlate, bowl, foods }
  }), [food])
  // (item 1420: drawn as soon as GuestBar3D has laid them out, the same frame as the trays they're on (guestbar/carried): in their own turn,
  // first, those on a tray were drawn where it was a frame before, behind it as its server walked)
  useCarriedFrame(() => {
    // (the places' first, then those on their way; no list made each frame)
    const way = moving.current ?? NO_DISHES
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i], d = i < seat.length ? seat[i] : way[i - seat.length]
      s.g.visible = !!d
      if (!d) continue
      s.g.position.copy(d.at)
      s.g.rotation.y = d.yaw
      const look = DISH_LOOK[d.id], bowl = !!look?.bowl
      s.plate.visible = !bowl && !look?.plate
      s.omuPlate.visible = look?.plate === 'OmuPlate'
      s.bowl.visible = bowl
      for (const id in s.foods) s.foods[id].visible = id === d.id
    }
  })
  return <group>{slots.map((s, i) => <primitive key={i} object={s.g} />)}</group>
})
