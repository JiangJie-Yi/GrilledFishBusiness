// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)」) A rare fish's meal drawn, wherever it is just now (kitchen/mealNow): the platter on the owner's table by his
// fire, in his hands, on the bar; the fish on it, less of it with each mouthful; each one's little dish with their helping, what's at their chopsticks' tips, his cup of sake. All of it made once
// with the shop and unseen between: nothing new to draw as a meal begins.
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { SpecialId } from '@/data/specialFish'
import { SHOP } from '@/game/world/shopState'
import { Steam } from '@/scene/effects/Steam'
import { inkTogether } from '@/scene/render/inkHull'
import { GRILL_SCALE, type Seat } from '@/shops/grill/bar'
import { SakeCup } from '@/shops/grill/dining/cups'
import { MEAL, PLACES, type Thing } from '@/shops/grill/kitchen/mealNow'
import { KIND_SCALE, PLATE_MAT, plateShape, usePlateWare } from '@/shops/grill/kitchen/plateWare'
import { SPECIAL } from '@/shops/grill/stock/specialNow'
import { CHOPS_LONG } from './barSeat'
import { FISH_URL } from './catFish'
import { placeIn } from './catPlate'
import { allGone, eatRare, LAID, makeRareFish, rareBody, rareK, type RareFish } from './rareFish'

/** how high the platter's flat middle is over its foot (its own units) */
const PLATTER_FLOOR = 0.0098
/** its one of the potter's three, the biggest there are; the little dishes one each of the five */
const PLATTER = 1

/** a pair of chopsticks held, their tips together at the origin, up along +y to where they're held a little apart (the world's units) */
const PAIR = (() => {
  const one = (sd: number) => new THREE.CylinderGeometry(0.0085, 0.0048, CHOPS_LONG, 6, 1).translate(0, CHOPS_LONG / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-sd * 0.05)).translate(sd * 0.006, 0, 0)
  return mergeGeometries([one(1), one(-1)])!
})()
const PAIR_MAT = new THREE.MeshToonMaterial({ color: '#7a4a26' })
const PAIR_INK = inkTogether([new THREE.Mesh(PAIR)], { width: 0.004 })!

type Place = { dish: THREE.Mesh; food: RareFish; bite: RareFish; pair: THREE.Mesh }
function newKit() {
  const root = new THREE.Group(), quiet = <T extends THREE.Mesh>(m: T, name: string) => { m.name = name; m.visible = false; m.raycast = () => {}; m.receiveShadow = true; root.add(m); return m }
  const platter = quiet(new THREE.Mesh(new THREE.BufferGeometry(), PLATE_MAT), 'meal-platter')
  platter.castShadow = true
  const fish = makeRareFish('done', 'meal-fish')
  root.add(fish.g)
  const places: Place[] = Array.from({ length: PLACES }, (_, i) => {
    const food = makeRareFish('bit', `meal-food-${i}`), bite = makeRareFish('bit', `meal-bite-${i}`), pair = quiet(new THREE.Mesh(PAIR, PAIR_MAT), `meal-pair-${i}`), ink = PAIR_INK.clone()
    ink.raycast = () => {}
    pair.add(ink)
    root.add(food.g, bite.g)
    return { dish: quiet(new THREE.Mesh(new THREE.BufferGeometry(), PLATE_MAT), `meal-dish-${i}`), food, bite, pair }
  })
  root.name = 'bar-meal'
  return { root, platter, fish, places }
}

const HALF = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), BALL = new THREE.Sphere(), SEEN = new THREE.Frustum(), PV = new THREE.Matrix4()
/** how thick it lies (its half: the world's) */
function halfOf(scene: THREE.Object3D, id: SpecialId) {
  const g = rareBody(scene, id)
  if (!g) return 0
  if (!g.boundingBox) g.computeBoundingBox()
  return g.boundingBox!.max.z * rareK(id)
}

export const BarMeal = memo(function BarMeal({ seats }: { seats: readonly Seat[] }) {
  const { scene } = useGLTF(FISH_URL), kit = useMemo(() => newKit(), []), cup = useRef<THREE.Group>(null), wisp = useRef<THREE.Group>(null), steam = useRef(0), night = useRef(false)
  usePlateWare()
  useEffect(() => () => { MEAL.bar = null }, [])
  useFrame(({ camera }) => {
    const frame = kit.root.parent
    if (!frame) return
    if (MEAL.bar?.frame !== frame || MEAL.bar.seats !== seats) MEAL.bar = { frame, seats }
    SPECIAL.seenAt = performance.now()
    const { plate, lie, sets } = MEAL, id = MEAL.fish, put = (o: THREE.Object3D, t: Thing, k: number) => { o.visible = t.on; if (t.on) placeIn(o, kit.root, t.at, t.q, k * t.k, k * t.k, k * t.k) }
    // (back on his table, all of it had: put away once nobody's looking, as the doors open, or with the night over)
    const late = SHOP.open && SHOP.closing, shuts = night.current && !late
    night.current = late
    if (MEAL.over && plate.on) {
      SEEN.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      BALL.center.copy(plate.at); BALL.radius = 0.24 * GRILL_SCALE
      if ((SHOP.open && !late) || shuts || !SEEN.intersectsSphere(BALL)) { plate.on = MEAL.over = MEAL.near = false; MEAL.fish = null }
    }
    if (plate.on && kit.platter.geometry !== plateShape('wide', PLATTER)) kit.platter.geometry = plateShape('wide', PLATTER)
    put(kit.platter, plate, GRILL_SCALE)
    // (where the fish lies on it, or is to: flat on its side on the platter's floor)
    const of = id ?? (plate.on ? SPECIAL.meal?.fish.id as SpecialId | undefined : undefined), half = of ? halfOf(scene, of) : 0
    MEAL.half = half
    lie.on = plate.on && half > 0
    if (lie.on) {
      lie.at.copy(plate.at).addScaledVector(UP, PLATTER_FLOOR * GRILL_SCALE + half * 0.96)
      lie.q.copy(plate.q).multiply(LAID)
    }
    const fish = lie.on && !!id && !allGone(id, MEAL.had) && kit.fish.dress(scene, id)
    kit.fish.g.visible = fish
    if (fish) { placeIn(kit.fish.g, kit.root, lie.at, lie.q, rareK(id!), rareK(id!), rareK(id!)); eatRare(scene, id!, MEAL.had) }
    steam.current = fish ? Math.max(0, 1 - MEAL.had * 1.2) : 0
    if (wisp.current) {
      wisp.current.visible = fish && steam.current > 0
      if (fish) placeIn(wisp.current, kit.root, HALF.copy(lie.at).addScaledVector(UP, half), IDLE_Q, 0.6, 0.6, 0.6)
    }
    // (what's before each of them)
    let n = 0
    const his = sets.get('owner')
    for (const s of sets.values()) {
      const p = kit.places[n]
      if (!p) break
      if (s.dish.on && p.dish.geometry !== plateShape('mame', n)) p.dish.geometry = plateShape('mame', n)
      put(p.dish, s.dish, GRILL_SCALE * KIND_SCALE.mame)
      for (const [f, t] of [[p.food, s.food], [p.bite, s.bite]] as const) { t.on &&= !!of && f.dress(scene, of); put(f.g, t, of ? rareK(of) : 1) }
      put(p.pair, s.sticks, 1)
      n++
    }
    for (; n < used.current; used.current--) { const p = kit.places[used.current - 1]; p.dish.visible = p.food.g.visible = p.bite.g.visible = p.pair.visible = false }
    used.current = Math.max(used.current, n)
    if (cup.current) { cup.current.visible = !!his?.cup.on; if (his?.cup.on) placeIn(cup.current, kit.root, his.cup.at, his.cup.q, GRILL_SCALE, GRILL_SCALE, GRILL_SCALE) }
  })
  const used = useRef(0)
  return (
    <primitive object={kit.root}>
      <group ref={cup} name="meal-cup" visible={false}><SakeCup level={0.9} /></group>
      <group ref={wisp} name="meal-steam" visible={false}><Steam width={0.52} height={0.62} opacity={0.3} layers={2} level={steam} face /></group>
    </primitive>
  )
})
const IDLE_Q = new THREE.Quaternion()
