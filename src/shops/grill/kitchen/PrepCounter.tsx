// The rice-ball counter (blender/warmer.py's prepCounter.glb; the owner's, 2026-11-11: where the warming counter stood, a counter for making the rice balls): made like the sink, its height; the
// hinoki board at its front, the hand water, the nori, the salt and the toppings in a row behind it, the garnishes' grater at its right end, the electric cooker at its sink end (Decor's
// DENKI_AT): the cook takes the rice from the cooker and shapes them here. The food on it is made with the kitchen's dishes (items 1824 and 1831: blender/stovefood.py), all of it one draw in
// the food's material, the half daikon by the grater another.
// Item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」: nothing to eat's out on it uncovered any more, open or shut (blender/prepcare.py's prepCare.glb): the rice balls
// made ahead stand in a glass case framed in hinoki, the toppings in the cells of a glass-lidded box, the knife has its block, the cloth its rail. The night's orders
// done it's put away, before the doors open set out again (kitchen/counterStore, game/service/counterCare): each thing taken in hand moves by itself while somebody's at it, and lies as one
// with the rest of the counter otherwise: a copy of it all set out, another of it all put away.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { COUNTER, LID_OPENS, PAIL, THINGS, careBack, carePours, careSoupRuns, careThing, careWater, onThing, restOf, type Thing } from '@/game/staff/counterRound'
import { CARE_OWNER } from '@/game/service/counterCare'
import { SHOP } from '@/game/world/shopState'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { homeCopy, mergeByMaterial } from '@/scene/render/StaticBatch'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { CREW_OWN, GRATING, HELPER_OUT, ONIGIRI_TRAY, OWNER_OUT, PLATER_OUT, PREP_TRAY, WORK_TOP, nameOver } from '@/shops/grill/bar'
import { ballsHeld, CARE, CUPBOARDS, careTick, lidHeld } from './counterStore'
import { useStoveFood, type Placed, type StoveFood } from './stoveFood'

const PREP_URL = import.meta.env.BASE_URL + 'models/prepCounter.glb'
export const CARE_URL = import.meta.env.BASE_URL + 'models/prepCare.glb'
useGLTF.preload(PREP_URL)
useGLTF.preload(CARE_URL)

/** the board's middle along the counter and across it, and its top, in the counter's own frame (blender/warmer.py's BOARD_X, BZ, H + the board; right of the fryer since item 494, the rice
 * balls' things in half the room they had; forward at the counter's front since item 1132, its mise en place in a row behind it) */
const PREP_BOARD_X = 0.47, PREP_BOARD_Z = 0.22, PREP_TOP = WORK_TOP + 0.035
/** (item 392) the garnishes' grater along the counter and across it (blender/warmer.py's GX, GZ): at its right end since item 494; in the board's row at the front since item 1132; in a tray
 * of its own with the half daikon since item 1972 */
const PREP_GRATER_X = 1.258, PREP_GRATER_Z = 0.22
type Row = number[]
const ROW: Row = [0, 0, 0, 0, 0, 0, 0, 1]
/** the toppings in their box, then the finished rice balls in the case, in the order they're set down (made lying: stood up, their points up) */
const BOX_AT = restOf('box', false, PREP_TRAY)
const PREP_FARE: readonly Placed[] = [['PrepFoods', new THREE.Matrix4().makeTranslation(BOX_AT[1], BOX_AT[2], BOX_AT[3])], ...PREP_TRAY.z.map((z, k) =>
  ['PrepBall', new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2, PREP_TRAY.turn[k], 0, 'YXZ')).setPosition(PREP_TRAY.x, PREP_TRAY.up, z)] as const)]
/** the half daikon's made standing on its top end, its cut end up: lying, its cut end to the cook, its top so far back of its middle */
const LYING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), RADISH_BACK = -0.1
const GRATE_V = new THREE.Vector3(), GRATE_W = new THREE.Vector3(), GRATE_UP = new THREE.Vector3(0, 1, 0)

/** what each thing taken in hand is made of (nodes of prepCare.glb, laid out over the counter's top, or of prepCounter.glb, up off the floor), and where in there its own middle is */
const MADE_OF: Partial<Record<Thing, { care?: boolean; nodes: readonly string[]; at: readonly [number, number, number] }>> = {
  lid: { care: true, nodes: ['CareCaseLid'], at: [0.783, 0.268, 0.16] },
  spread: { care: true, nodes: ['CareSpread'], at: [0.47, 0.035, 0.2] },
  bundle: { care: true, nodes: ['CareBundle'], at: [0.47, 0.035, 0.2] },
  box: { care: true, nodes: ['CareTop', 'CareTopLid'], at: [0.472, 0, -0.195] },
  nori: { care: true, nodes: ['CareNoriLid'], at: [1.16, 0.0552, -0.225] },
  pad: { care: true, nodes: ['CarePad'], at: [0.1, 0, 0.3] },
  knife: { nodes: ['knifeblade', 'knifehandle'], at: [0.54, 1.036, 0.026] },
  bowl: { nodes: ['bowl', 'bowlin', 'bowlfoot', 'water'], at: [0.13, WORK_TOP, 0.15] },
  board: { nodes: ['board'], at: [0.47, WORK_TOP + 0.0175, 0.19] },
}
const BALLS = ['ball0', 'ball1', 'ball2'] as const
/** what's drawn as one with the counter while it lies as it's to: set out, and put away (the box, the toppings and the daikon are in the cupboard then) */
const LIES: { out: readonly Thing[]; away: readonly Thing[] } = { out: ['lid', 'box', 'nori', 'bowl', 'board'], away: ['lid', 'nori', 'bowl', 'board'] }

/** prepCare.glb's materials as the room draws them, one set however often they're asked for: the wood (its one picture: the wood, the paper, the cloth), the brass, the glass (its picture's
 * alpha: clear, its glints and its edges not), and the wood again for what's in the cupboards, which their lamp lights up (the Warmer's own way with what's in its others, item 953) */
type CareLook = { of: (m: THREE.Material) => THREE.Material; kept: THREE.MeshToonMaterial }
const LOOKS = new WeakMap<THREE.Object3D, CareLook>()
export function careLook(scene: THREE.Object3D): CareLook {
  const has = LOOKS.get(scene)
  if (has) return has
  const made = new Map<string, THREE.Material>()
  const of = (src: THREE.Material) => {
    let t = made.get(src.name)
    if (!t) {
      const s = src as THREE.MeshStandardMaterial
      if (/Brass/.test(s.name)) {
        const b = new THREE.MeshStandardMaterial({ color: s.color.clone(), metalness: 0.7, roughness: 0.35, envMapIntensity: 0.9 })
        reflectStudio(b)
        t = b
      } else t = new THREE.MeshToonMaterial({ color: s.color.clone(), map: s.map ?? null, ...(/Glass/.test(s.name) ? { transparent: true, depthWrite: false } : {}) })
      t.name = s.name
      made.set(s.name, t)
    }
    return t
  }
  let wood: THREE.Material | undefined
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!wood && m.isMesh && (m.material as THREE.Material).name === 'CareWood') wood = m.material as THREE.Material })
  const kept = (wood ? of(wood) as THREE.MeshToonMaterial : new THREE.MeshToonMaterial()).clone()
  kept.emissiveMap = kept.map
  const look = { of, kept }
  LOOKS.set(scene, look)
  return look
}
/** the enamel plate on the cold cupboard's door, its origin that door's hinge (Decor's Warmer hangs it on its door, before it draws its shut doors as one) */
export function useColdPlate(): THREE.Mesh | null {
  const { scene } = useGLTF(CARE_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    const src = scene.getObjectByName('CarePlate') as THREE.Mesh | undefined
    if (!src?.isMesh) return null
    const m = new THREE.Mesh(src.geometry, careLook(scene).of(src.material as THREE.Material))
    m.name = 'CarePlate'
    m.receiveShadow = true
    return m
  }, [scene])
}

/** put where a row has it; gone, if it's no size */
function put(o: THREE.Object3D, r: Row) {
  o.visible = r[7] > 0.01
  if (!o.visible) return
  o.position.set(r[1], r[2], r[3])
  o.rotation.set(r[4], r[5], r[6], 'YXZ')
  o.scale.setScalar(r[7])
}
/** where the bundle hangs at the small of a back, in a figure's own measure (its middle out from the figure's: the crew's, the owner's rounder one) */
const ON_BACK = { x: -0.02, y: 0.3, z: -0.33, owner: -0.37 } as const
const M = new THREE.Matrix4(), N = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler()
const hisOf = (o: THREE.Object3D) => o.getObjectByName('BossHips')?.parent ?? null, bodyOf = (o: THREE.Object3D) => o.getObjectByName('body') ?? o
/** whichever figure of theirs is out in the room just now (at their place, or the one walked on the floor's rounds; the owner's own, or the one out for this) */
function figureOf(who: string): THREE.Object3D | null {
  const l = who === CARE_OWNER ? [OWNER_OUT.own, CARE.walker] : [CREW_OWN.get(who), PLATER_OUT.id === who ? PLATER_OUT.walker : null, HELPER_OUT.id === who ? HELPER_OUT.walker : null]
  return (l.find((x) => x?.visible) ?? null) as THREE.Object3D | null
}

/** what runs out over the pail: the hand water, and (item 1989) what's left of the soup, over the pot's lip (that far out from its ears' middle, so high over it) */
const WATER = { color: '#cfe4ea', opacity: 0.72 } as const, BROTH = { color: '#b57f3f', opacity: 0.9 } as const, LIP = { out: 0.326, up: 0.084 } as const

function counterModel(prepScene: THREE.Object3D, careScene: THREE.Object3D, food: StoveFood) {
  const prep = (prepScene.getObjectByName('PrepCounter') ?? prepScene).clone(true), care = (careScene.getObjectByName('PrepCare') ?? careScene).clone(true), look = careLook(careScene)
  prep.position.set(0, 0, 0)
  care.position.set(0, WORK_TOP, 0)
  const own = new Map<THREE.Material, THREE.Material>()
  prep.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    let t = own.get(src)
    if (!t) { t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null }); t.name = src.name; own.set(src, t) }
    m.material = t
    m.receiveShadow = true
  })
  care.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = look.of(m.material as THREE.Material); m.receiveShadow = !/Glass/.test((m.material as THREE.Material).name) } })
  // (what's in the cupboards: lit up by their lamp, so in a material of its own)
  const cold = care.getObjectByName('CareCold'), dry = care.getObjectByName('CareDry')
  for (const g of [cold, dry]) g?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = look.kept })
  // (nor the plate, on the cold one's door; nor the egg's cap, by the stove: kitchen/EggLid)
  for (const n of ['CarePlate', 'CareEggLid']) care.getObjectByName(n)?.removeFromParent()
  // (inked as the room's things are (item 254, the owner's, 2026-11-17: 「這風格明顯不符」), the kitchen counters' line; not what lies flat on another (the water in the bowl, the bowl's
  // inside, the nori's sheets, the leaves under the rice balls), nor the glass)
  inkModel(prep, (m) => /water|bowlin|sasa|nori/i.test(m.name), { width: 0.0016, weld: true })
  inkModel(care, (m) => /Leaves/.test(m.name) || /Glass/.test((m.material as THREE.Material).name), { width: 0.0016, weld: true })
  const root = new THREE.Group(), still = new THREE.Group(), things = {} as Record<Thing, THREE.Object3D>
  root.add(still)
  for (const th of THINGS) {
    const of = MADE_OF[th], g = new THREE.Group()
    // (item 1829: the third cook takes the knife from where it lies: guestbar/platerActing, by this name)
    g.name = th === 'knife' ? 'prep-knife' : `care-${th}`
    things[th] = g
    root.add(g)
    for (const n of of?.nodes ?? []) {
      const o = (of!.care ? care : prep).getObjectByName(n)
      if (!o) continue
      g.add(o)
      o.position.x -= of!.at[0]; o.position.y -= of!.at[1]; o.position.z -= of!.at[2]
    }
  }
  const water = things.bowl.getObjectByName('water') ?? null, cloth = care.getObjectByName('CareCloth') ?? new THREE.Group()
  root.attach(cloth)
  for (const th of BALLS) { const m = food.mesh('PrepBall'); m.quaternion.copy(LYING); things[th].add(m) }
  for (const g of [cold, dry]) if (g) { root.attach(g); g.visible = false; warmLater(g) }
  for (const th of THINGS) if (MADE_OF[th]) mergeByMaterial(things[th], (o) => o === water)
  still.add(prep, care)
  mergeByMaterial(still)
  // (the toppings by themselves while their box is in hand or in the cupboard; else as one with the rice balls, drawn up to as many as there are (item 129))
  const foods = food.mesh('PrepFoods'), shape = food.placed('prep-counter', PREP_FARE), one = food.shape([['PrepBall', 0]]).index?.count ?? 0
  const fare = new THREE.Mesh(shape, food.mat), laid = (shape.index?.count ?? 0) - PREP_TRAY.z.length * one, daikon = food.mesh('PrepRadish')
  fare.name = 'prep-foods'
  daikon.name = 'prep-daikon'
  fare.receiveShadow = true
  fare.raycast = NO_RAY
  fare.userData.inked = true
  // (the hand water running out of the bowl into the pail: from its lip down, so long)
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.011, 1, 7, 1, true).translate(0, -0.5, 0), new THREE.MeshToonMaterial({ color: WATER.color, transparent: true, opacity: WATER.opacity, depthWrite: false }))
  jet.name = 'care-water'
  jet.raycast = NO_RAY
  jet.visible = false
  root.add(foods, fare, daikon, jet)
  warmLater(jet)

  /** the daikon where its row has it */
  const radishAt = (r: Row) => {
    onThing(r, 0, 0, RADISH_BACK, AT3)
    daikon.position.set(AT3[0], AT3[1], AT3[2])
    daikon.quaternion.setFromEuler(E.set(r[4], r[5], r[6], 'YXZ')).multiply(LYING)
  }
  const lay = (away: boolean) => {
    for (const th of THINGS) put(things[th], restOf(th, away, PREP_TRAY) as Row)
    for (const th of BALLS) things[th].visible = false
    foods.position.copy(things.box.position)
    radishAt(restOf('radish', away, PREP_TRAY) as Row)
    cloth.visible = true
    if (water) water.visible = !away
    jet.visible = false
  }
  // (as it's set out, all but what's in the food's own material, one draw a material; and as it's put away)
  const lies = { out: LIES.out.map((t) => things[t]), away: LIES.away.map((t) => things[t]) }
  lay(true)
  const away = homeCopy(root, [still, cloth, ...lies.away])
  lay(false)
  const out = homeCopy(root, [still, cloth, ...lies.out])
  /** where the lid is among those */
  const lidAt = 2 + LIES.out.indexOf('lid')
  return { root, things, water, cloth, cold, dry, kept: look.kept, foods, fare, daikon, jet, laid, one, lay, away, out, lidAt, radishAt }
}
const AT3 = [0, 0, 0]

/** (the scene's frame) where it stands, which way it faces, how far out from its middle the staff stand to work at it: Decor's */
export function PrepCounter({ at, face, front }: { at: THREE.Vector3; face: number; front: number }) {
  useStudio()
  const prepGltf = useGLTF(PREP_URL) as unknown as { scene: THREE.Group }, careGltf = useGLTF(CARE_URL) as unknown as { scene: THREE.Group }, food = useStoveFood()
  const frame = useRef<THREE.Group>(null)
  const model = useMemo(() => {
    const m = counterModel(prepGltf.scene, careGltf.scene, food), { things, water, cloth, cold, dry, foods, fare, daikon, jet } = m
    /** how it's drawn just now (none: not yet); the lid lifted so far; so many rice balls drawn; the bundle's own size once it's tied */
    const now = { as: '' as '' | 'out' | 'away' | 'round', lid: 0, balls: -1, tied: 1, unseen: 0 }
    /** how far the daikon's up in the hand (0 where it lay, 1 in the hand), and where it was in the hand last (its counter's frame) */
    const lift = { k: 0, at: new THREE.Vector3(), q: new THREE.Quaternion(), from: new THREE.Vector3(), was: new THREE.Quaternion() }
    const notLid = (i: number) => i !== m.lidAt, all = () => true, waterY = water?.position.y ?? 0
    const as = (to: 'out' | 'away' | 'round') => {
      now.as = to
      m.out.home(false)
      m.away.home(false)
      m.lay(to === 'away')
      now.lid = 0
      if (to === 'out') m.out.home(true)
      else if (to === 'away') m.away.home(true)
      fare.visible = to === 'out'
      foods.visible = to === 'round'
    }
    /** the bundle at the small of `o`'s back, `k` of the way there from where its row has it */
    const onBack = (o: THREE.Object3D, g: THREE.Object3D, k: number, size: number) => {
      const b = things.bundle, his = hisOf(o), body = his ?? bodyOf(o)
      body.updateWorldMatrix(true, false)
      g.updateWorldMatrix(true, false)
      M.copy(g.matrixWorld).invert().multiply(body.matrixWorld).multiply(N.makeTranslation(ON_BACK.x, ON_BACK.y, his ? ON_BACK.owner : ON_BACK.z)).decompose(P, Q, S)
      b.visible = true
      b.position.lerp(P, k)
      b.quaternion.slerp(Q, k)
      b.scale.setScalar(size * (1 + (S.y / COUNTER.his - 1) * k))
    }
    /** everything where whoever's at it (`o`) has it now: called by who walks them as they've moved, so what's in a hand is in it in the same frame */
    const pose = (o: THREE.Object3D) => {
      const p = CARE.plan, t = CARE.t, g = frame.current
      if (!p || p.aside || !g) return
      if (now.as !== 'round') as('round')
      for (const th of THINGS) {
        careThing(p, t, th, ROW)
        if (th === 'door') {
          if (CARE.door >= 0 || ROW[5] > 0.002) CARE.door = Math.max(0, ROW[5])
          if (CARE.door >= 0 && CUPBOARDS.door) CUPBOARDS.door.rotation.y = CARE.door
        } else if (th === 'radish') m.radishAt(ROW)
        else if ((th === 'ball0' && p.n < 1) || (th === 'ball1' && p.n < 2) || (th === 'ball2' && p.n < 3)) things[th].visible = false
        else put(things[th], ROW)
        if (th === 'box') { foods.position.copy(things.box.position); foods.quaternion.copy(things.box.quaternion) }
        if (th === 'bundle' && ROW[7] > 0.01) {
          now.tied = ROW[7]
          const k = careBack(p, t)
          if (k > 0) onBack(o, g, k, now.tied)
        }
      }
      cloth.visible = !things.pad.visible
      const w = careWater(p, t), pours = carePours(p, t)
      if (water) { water.visible = w > 0.3; water.position.y = waterY - 0.03 * (1 - w) }
      const soup = careSoupRuns(p, t), run = Math.max(pours, soup)
      jet.visible = run > 0.02
      if (jet.visible) {
        const b = things.bowl, of = soup > 0 ? BROTH : WATER, wide = soup > 0 ? 2.1 * run : run
        jet.material.color.set(of.color); jet.material.opacity = of.opacity
        if (soup > 0) { onThing(careThing(p, t, 'pot', ROW), LIP.out, LIP.up, 0, AT3); jet.position.set(AT3[0], AT3[1], AT3[2]) } else jet.position.set(0, 0.09, -0.12).applyQuaternion(b.quaternion).add(b.position)
        jet.scale.set(wide * (1 + 0.14 * Math.sin(t * 43)), Math.max(0.02, jet.position.y - (soup > 0 ? PAIL.water : 0.4)), wide * (1 + 0.14 * Math.cos(t * 37)))
      }
    }
    const step = (dt: number) => {
      const g = frame.current
      if (!g) return
      CARE.group = g
      CARE.pose = pose
      careTick(dt)
      // (item 2003: whoever's only at the gas cock in the soup's cupboard is at none of it)
      const round = !!CARE.plan && !CARE.plan.aside, to = round ? 'round' : CARE.out === false ? 'away' : 'out'
      // (a round's laid as whoever's at it has it from its first frame: `pose`)
      if (to !== 'round' && to !== now.as) as(to)
      // ---- last night's rice balls on the back of whoever has them, till they're off home
      const tied = CARE.tied, who = tied && !round ? figureOf(tied.who) : null
      if (tied && !round) {
        now.unseen = who ? 0 : now.unseen + dt
        things.bundle.visible = !!who
        if (who) onBack(who, g, 1, now.tied)
        // (off his back as he lies down for the night: how upright he is, from the turn it's just been given)
        if (now.unseen > 6 || (who && 1 - 2 * (Q.x * Q.x + Q.z * Q.z) < 0.6)) CARE.tied = null
      } else if (!round) things.bundle.visible = false
      // ---- the case's lid in a hand while the shop's open, let down if it's let go of
      if (to === 'out') {
        now.lid = lidHeld() ? CARE.lid : Math.max(0, now.lid - dt / 0.35)
        m.out.homeEach(now.lid > 0 ? notLid : all)
        if (now.lid > 0) things.lid.rotation.z = LID_OPENS * now.lid
        // (and those taken out of it for the fire, till they're the order's in his hands: roasting/caseTake)
        const held = ballsHeld()
        for (let i = 0; i < BALLS.length; i++) {
          const b = things[BALLS[i]], at = CARE.held[i]
          b.visible = i < held && !!at
          if (b.visible) { b.position.set(at[0], at[1], at[2]); b.rotation.set(0, at[3], 0, 'YXZ'); b.scale.setScalar(1) }
        }
      }
      // ---- what's in the cupboards: the toppings' box and the daikon with the rest of it, seen while its door's open
      if (cold) cold.visible = CUPBOARDS.cold > 0.001
      if (dry) dry.visible = CUPBOARDS.dry > 0.001
      if (to === 'away') { const seen = CUPBOARDS.cold > 0.001; things.box.visible = foods.visible = daikon.visible = seen } else daikon.visible = true
      if (!m.kept.emissive.equals(CUPBOARDS.glow)) m.kept.emissive.copy(CUPBOARDS.glow)
      // ---- grating: the daikon's top in the hand, its cut end down on the grater (its own +y runs from its top to its cut end), taken up from where it lay over a quarter second as the
      // hand comes to it, and put back so as he lets go
      if (to === 'out' && (GRATING.on || lift.k > 0)) {
        if (lift.k === 0) { lift.from.copy(daikon.position); lift.was.copy(daikon.quaternion) }
        if (GRATING.on) {
          const hand = g.worldToLocal(GRATE_V.copy(GRATING.hand)), cut = g.worldToLocal(GRATE_W.copy(GRATING.cut))
          lift.at.copy(hand)
          lift.q.setFromUnitVectors(GRATE_UP, cut.sub(hand).normalize())
        }
        lift.k = THREE.MathUtils.clamp(lift.k + ((GRATING.on ? 1 : -1) * dt) / 0.25, 0, 1)
        const e = lift.k * lift.k * (3 - 2 * lift.k)
        // (up a little over the straight way as it's stood up and laid down: its cut end went 5 cm down into the counter's top)
        daikon.position.lerpVectors(lift.from, lift.at, e).setY(daikon.position.y + 0.075 * Math.sin(Math.PI * e))
        daikon.quaternion.slerpQuaternions(lift.was, lift.q, e)
      } else if (to !== 'out') lift.k = 0
      if (ONIGIRI_TRAY.n !== now.balls) {
        now.balls = ONIGIRI_TRAY.n
        fare.geometry.setDrawRange(0, m.laid + Math.min(ONIGIRI_TRAY.n, PREP_TRAY.z.length) * m.one)
      }
    }
    return { root: m.root, step }
  }, [prepGltf, careGltf, food])
  useFrame((_, dt) => model.step(tick(dt)))
  /** the tag by the pointer over it says how it is just now */
  const says = useMemo(() => {
    const [working, laid, putBy, away, out] = [
      '白飯從電鍋取，三廚捏成飯糰，放進有蓋的木盒', '砧板、小菜都擺好了，等開店', '收好了：小菜和蘿蔔在下面的冷藏櫃，檯面只留工具', '正在收檯：小菜、蘿蔔放進冷藏櫃，檯面擦乾淨', '正在準備開店：小菜、砧板拿出來擺好',
    ].map((hint) => nameOver('料理台', hint))
    const now = () => (CARE.plan && !CARE.plan.aside ? (CARE.plan.away ? away : out) : CARE.out === false ? putBy : SHOP.open ? working : laid)
    return { onPointerOver: (e: Parameters<typeof working.onPointerOver>[0]) => now().onPointerOver(e), onPointerOut: working.onPointerOut }
  }, [])
  return (
    <group ref={frame} position={at} rotation-y={face} {...says}>
      <primitive object={model.root} />
      {/* (its bare stone tells how it is too, not only what's out on it) */}
      <mesh position={[0.36, WORK_TOP + 0.003, 0]} visible={false}><boxGeometry args={[2.2, 0.006, 0.96]} /></mesh>
      {/* (where the third cook shapes the rice balls: the board's middle, and a step out from the counter's front before it (item 129)) */}
      <group name="prep-board" position={[PREP_BOARD_X, PREP_TOP + 0.06, PREP_BOARD_Z]} />
      <group name="prep-front" position={[PREP_BOARD_X, 0, front]} />
      {/* (item 1829: each place in the case, how one stands there: where they set down the one in their hands (guestbar/platerActing)) */}
      {PREP_TRAY.z.map((z, k) => <group key={k} name={`prep-tray${k}`} position={[PREP_TRAY.x, PREP_TRAY.up, z]} rotation={[Math.PI / 2, PREP_TRAY.turn[k], 0, 'YXZ']} />)}
      {/* (the garnishes' grater (item 392: blender/warmer.py's GX), its top's middle; and where the third cook stands to grate the daikon on it) */}
      <group name="prep-grater" position={[PREP_GRATER_X, WORK_TOP + 0.012, PREP_GRATER_Z]} />
      <group name="prep-garnish-front" position={[PREP_GRATER_X, 0, front]} />
    </group>
  )
}
