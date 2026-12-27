// (item 1977, the owner's 「目前採買是東西一買，食材會瞬間跳出…會有貨車停在門口卸貨，送貨員會幫忙抬進至倉庫」) What's been ordered brought to the shop: the supplier's small truck comes along the road,
// goes on past its place and backs up to it, its hazard lights and its beeper going; its driver gets out, swings the doors at its back open, and carries the boxes in, two at a
// time, through the front door and along the aisles to the stock room, down before the back door there: each in the shop's stock as it's put down (stock/onOrder's boxIn). The
// last one in, he has it signed for by the till, shuts the truck up and drives off past the door. By game/stock/deliveries' orders and game/stock/vanRun's road; the truck
// guestbar/vanModel's, his walk guestbar/courierWalk's; who has to mind them, guestbar/vanNow's.
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { courierName, courierSays, inLang, VAN_NAME } from '@/data/deliveryText'
import type { Lang } from '@/data/i18n'
import { aisleLine, calledFor, driveTo, floorPlace, HIS_HALF, LOTS_MOST, lotsOf, newDrive, onCrossing, PACE, roadOf, SAT_BACK, shortOf, smooth, truckPlace, TRUCK, type Drive, type Road } from '@/game/stock/vanRun'
import type { BoxKind, Goods, Order, Van } from '@/game/stock/deliveries'
import { groundTop } from '@/game/world/doorGround'
import { GROUND_FADE } from '@/game/world/groundEdge'
import { ON_WAY, SPEAKERS, STAFF_TALK } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { ROAD_Y } from '@/game/world/yard'
import { BlobShadow, blobOf } from '@/scene/effects/BlobShadow'
import { setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { timedTo, type Said } from '@/game/staff/crewActs'
import { tick } from '@/scene/kit/speed'
import { StaffFigure, type Courier } from '@/scene/people/StaffFigure'
import { holdPacer } from '@/scene/render/FramePacer'
import { AISLE, aisleCornerOf, askPantry, CARRIED, doorOf, doorOutOf, FIGURES, genkanY, handOver, seatsOf, setDrinkPanel, STORE_PASS, STORE_STATE, storeOf, type Counter } from '@/shops/grill/bar'
import { backingBeep, boxDown, engineRunning, vanDoor, vanHorn } from '@/shops/grill/sounds/vanSound'
import { turnToward } from '@/shops/grill/staff/commuteWalk'
import { doorHands, doorOnWay, doorPlace, doorYaw, leaveDoor, newPin, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { comingAlong, floorAt } from '@/shops/grill/staff/goBy'
import { boxIn, goodsSaid, ON_ORDER, vanAt } from '@/shops/grill/stock/onOrder'
import { minutesNow } from '@/ui/kit/clockStore'
import { measureWall, type WallKeep } from './aisle'
import { holdAt, newWalk, offHisFeet, onTrip, stoodAt, walkedAll, walkOn, type Walk } from './courierWalk'
import { standStaff } from './doorStand'
import { STAFF_SCALE } from './fixedSizes'
import { groundShowOf } from './onGround'
import { PayFloat } from './seats'
import { DOOR_BOUND } from './shopFront'
import { STOCKER_FIG } from './stocker'
import { STOOLS_HELD } from './stoolsHeld'
import { BOX, CLOTH, layRoad, paintOf, shownAt, VAN_URL, vanModel } from './vanModel'
import { courierId, DOOR_ASK, VAN_NOW } from './vanNow'
import { LANE_TAKEN, ownerInLane, wayOf } from './walking'
import { BACK_LEAF, backDoorAlong, barToFloor, floorToBar, floorYaw, YARD_PLACE } from './yardPlace'

useGLTF.preload(VAN_URL)
const langNow = (): Lang => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }

/** (item 2026) his body in it as he takes boxes up into his arms (where in `heave` he has hold of them) and puts them down */
const LIFTS: Said = { id: 'heave', t: 0, free: 0 }, SETS: Said = { id: 'setDown', t: 0, free: 0 }, HOLDS_IT = 0.43
/** his pace with boxes in his arms (the floor's servers'), without (a delivery man's half run), and round the truck */
const HIS = { loaded: 2.1, empty: 2.7, near: 1.7 } as const
/** how long each of it takes him (s): before the truck backs up; stopped, before he gets out; out of the cab and its door shut; the doors at its back; a step up to the boxes, a hold
 * on them, pulled out (those further in longer), down to where he carries them; put down, and up again; signed for; in again; before it drives off; each box put away once it's gone */
const TAKES = { gear: 0.35, stood: 0.4, out: 1.3, open: 0.9, step: 0.26, grab: 0.26, pull: 0.42, far: 0.2, low: 0.26, set: 0.62, up: 0.26, note: 2.6, shut: 0.8, board: 1.35, start: 0.45, put: 0.26 } as const
/** in the truck's own frame (+x its left, the driver's, the shop's side; +z on along the road): where he sits, how big he's drawn there, how high; where he steps down (his cap, 0.24 to its
 * side, clear of the open door's frame), and stands to shut the door; the wheel's middle. Where he stands to the doors at its back, and to its boxes (z) */
const CAB = { x: 0.17, y: 0.24, z: 1.03, k: 0.86, down: [0.65, 0.88], by: [0.67, 0.7], wheel: [0.14, 0.6, 1.27] } as const
const REAR = { stand: -0.9, reach: -0.645 } as const
/** its bed over the road; its back doors' hinges, either side of its middle; how far round its doors go */
const BED_Y = 0.327, REAR_X = 0.402, CAB_OPEN = (63 * Math.PI) / 180, REAR_OPEN = (268 * Math.PI) / 180
/** the hinges at its back carry a door round the corner of its side, as it's folded right back on it: how far out, `a` round */
const hinge = (a: number) => (a < 2.3 ? 0 : a < Math.PI ? 0.034 * smooth((a - 2.3) / (Math.PI - 2.3)) : 0.034 + 0.054 * Math.sin(Math.min(a - Math.PI, Math.PI / 2)))
/** how a stack's held: how far before his middle, how high its foot is over the ground (a tall one lower), and how far its edges are kept over a step he's coming up to */
const ARM = { out: 0.296, up: 0.17, tall: 0.1, over: 0.035 } as const
/** the longest he waits (s): at the front door for those coming the other way, before the first aisle for those coming out along it, before the stock room for its lane; and the truck, for
 * whoever's before it */
const WAITS = { door: 6, aisle: 5, lane: 9, road: 14 } as const
/** where he waits for the door going out, and has it signed for (the floor's x and z): in by the end of the counter, between the first stool and the kitchen's gate, the customers' way to
 * the door and the servers' out of the gate both clear of him; as far in as that he comes onto the aisle, and from there on (`line`) along its line */
const SIGN = { x: 0.7, z: 1.86, line: 1.65 } as const
/** and with boxes in his arms, someone coming out along the first aisle, no room beside them there: in by there till they're by (his boxes before him, short of the counter's end) */
const LET_BY = { x: 0.66, z: 2.2 } as const
/** how far from him it's to be clear for a step aside (the world's): his boxes and all */
const WIDE = 0.23
/** how far in on someone sat at the counter he may step, letting another by in the aisle behind them, a body's width short of room for the two (the floor's units; stepped
 * through offline: any further and he's longer into those sat than he's spared the other) */
const BRUSH = 0.08
/** how far in from the customers' lines his are (the floor's units; his boxes nearly as wide as he is): along the aisles, between those sat at the counter and what stands by the wall or
 * those at the drink fridges; and through the front door: up its steps, through the middle of its opening, and on through the genkan between the shoe cabinet and the shoes those on
 * the bench left there */
const ASIDE = { aisle: 0.07, steps: 0.05, door: 0.075, genkan: 0.13 } as const
/** the last of his way with a stack, faced square to the wall it goes down by (the floor's units); how far short of the places by the cartons he stands, and reaches */
const SQUARE = 0.45, REACH_OVER = 0.135
const HIS_LOOK = { female: false, age: 'young' } as const
const LIT = { glowK: 0.18 }

type Phase = 'in' | 'gear' | 'back' | 'stood' | 'out' | 'round' | 'open' | 'take' | 'carry' | 'set' | 'empty' | 'sign' | 'note' | 'home' | 'shut' | 'cab' | 'board' | 'start' | 'off' | 'put'
const ENGINE_ON: ReadonlySet<Phase> = new Set(['in', 'gear', 'back', 'start', 'off'])
/** what he takes at a time: its boxes' places in the order, what they are and what's in them, their places among the truck's boxes; how high they stand together; where they are */
type Lot = { boxes: number[]; kinds: BoxKind[]; goods: Goods[]; slots: number[]; h: number; at: 'truck' | 'arms' | 'floor' }
type Visit = {
  id: number; van: Van; phase: Phase; t: number; min: number; road: Road; z: number; drive: Drive; lots: Lot[]; lot: number; walk: Walk | null; done: Set<string>
  /** he, in the floor's frame: where, how high up (null: on the ground) and how high that is, which way he faces, how big; whether he's down out of his cab */
  at: THREE.Vector3; y: number | null; lift: number; yaw: number; k: number; afoot: boolean
  /** its doors: the cab's, those at the back (0 shut .. 1 open); how it's rocked on its springs, and how quickly; till its next beep; how long the crossing's been clear, how long it's
   * waited there; how far behind the shop's front the view is (0 out on the street, 1 inside: what's heard of it), and when that was looked at */
  cab: number; rear: number; rock: number; rockV: number; beep: number; claim: number; held: number; wall: number; wallAt: number
  said: boolean
  /** (item 2026) at the front door: opened by him (his arms full, shoved along with what's in them), left open while there's more to bring in, shut after him as he goes for good */
  front: DoorWalk | null
}
/** his way in from beside the truck's tail (the floor's frame), and the places along it by their numbers: before the shop short of the door's way, on the steps, in the doorway, on the aisle, before
 * the stock room; the stock room's doorway; the back wall's face there, where each lot goes down, and where he stands to put it there */
type Way = { pts: THREE.Vector3[]; front: number; far: number; door: number; cut: number; sign: THREE.Vector3; lane: number; gate: THREE.Vector3; back: number; spots: THREE.Vector3[]; stands: THREE.Vector3[] }

const AT = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), OUT = new THREE.Vector3(), BY = new THREE.Vector3(), INV = new THREE.Matrix4()
const ON: [number, number, number, number] = [0, 0, 0, 0]
const FRONT = ['front'] as const, DOOR_HOW: How = { hands: 'free' }, DOOR_PIN = newPin(), AT_DOOR = new THREE.Vector3()
const HOLDS = { left: new THREE.Vector3(), right: new THREE.Vector3(), arm: 0 }, REACH = new THREE.Vector3(), LIFT = { k: 0 }

/** who's on the road: the nearest before the truck's nose, whether anyone's on the crossing or on their way out to it */
const ROAD_FOLK = { nose: 0, near: Infinity, cross: false, road: null as Road | null, z: 0, c: null as Counter | null }
function onRoad(_role: unknown, o: THREE.Object3D) {
  if (!o.visible || !o.parent || !ROAD_FOLK.road) return
  o.getWorldPosition(W).applyMatrix4(INV)
  const { cross } = ROAD_FOLK.road
  if (Math.abs(W.z - ROAD_FOLK.z) < TRUCK.half + 0.22 && W.x > ROAD_FOLK.nose - 0.2) ROAD_FOLK.near = Math.min(ROAD_FOLK.near, W.x)
  if (W.x < cross[0] || W.x > cross[1] || W.z < 3.5) return
  if (W.z > ROAD_FOLK.z - TRUCK.half - 0.2) { ROAD_FOLK.cross = true; return }
  // (before the steps, or on them: only one on their way out to the street)
  const w = wayOf(o), end = w && (w.back ? w.path[0] : w.path[w.path.length - 1])
  if (end && ROAD_FOLK.c && barToFloor(ROAD_FOLK.c, end)[1] > ROAD_FOLK.z) ROAD_FOLK.cross = true
}

export const Delivery = memo(function Delivery({ counters }: { counters: Counter[] }) {
  const gltf = useGLTF(VAN_URL) as unknown as { scene: THREE.Group }
  const { truck, cargo } = useMemo(() => vanModel(gltf.scene), [gltf])
  const camera = useThree((s) => s.camera), scene = useThree((s) => s.scene)
  const c0 = counters[0]
  const floor = useRef<THREE.Group>(null), him = useRef<THREE.Group>(null), hit = useRef<THREE.Mesh>(null), shade = useRef<THREE.Group>(null)
  const visit = useRef<Visit | null>(null), way = useRef<Way | null>(null)
  /** what stands against the first counter's wall, measured as a van comes (aisle's measureWall; the customers' own isn't made till there are some) */
  const wall = useRef<WallKeep['boxes']>([])
  /** the truck pointed at: what the pointer went over, for its glow and its name to go with it as it drives away */
  const pointed = useRef<{ nativeEvent: Event; eventObject?: THREE.Object3D } | null>(null)
  /** whose driver's here (his figure's there only while his truck is), and what's just been put down, over it */
  const [van, setVan] = useState<Van | null>(null)
  const [floats, setFloats] = useState<{ key: number; text: string; slot: number }[]>([])
  const place = useMemo(() => ({ at: floorToBar(c0, 0, 0, 0), yaw: floorYaw(c0), door: barToFloor(c0, doorOf(counters)) }), [c0, counters])
  /** where the counters' stools stand sat on (the floor's frame), by seat */
  const stools = useMemo(() => seatsOf(counters).map((s) => barToFloor(c0, s.stool)), [c0, counters])

  const leftOf = (v: Visit) => v.lots.reduce((n, l) => n + (l.at === 'floor' ? 0 : l.boxes.length), 0)
  const say = (v: Visit, text: string) => { STAFF_TALK.push(crewWord(performance.now() + 0.4, courierId(v.van), text, 2600)) }
  const courier = useMemo<Courier | undefined>(() => (van ? {
    cloth: CLOTH[van],
    tag: () => courierName(van, langNow()),
    hint: () => courierSays(van, langNow()).hint,
    onHit: () => { const v = visit.current; if (v) say(v, courierSays(van, langNow()).chat(leftOf(v))) },
  } : undefined), [van])

  const leave = () => {
    const e = pointed.current
    if (!e) return
    pointed.current = null
    handOver.onPointerOut(e)
    setTip(null)
  }
  useEffect(() => () => {
    // (gone from the page: nobody kept waiting for him, the boxes in by the clock)
    const v = visit.current
    if (v) offHisFeet(courierId(v.van))
    visit.current = null
    leave()
    VAN_NOW.on = null; VAN_NOW.boxes = 0; VAN_NOW.toSign = false
    ON_ORDER.seenAt = -Infinity
    vanAt(null)
    truck.root.visible = cargo.root.visible = false
  }, [truck, cargo])

  const wallNow = () => {
    const frame = floor.current?.parent, keep: WallKeep = { at: 0, boxes: [], roots: new Map(), sig: NaN, full: 0, looked: performance.now() }
    if (!frame) return keep.boxes
    scene.traverse((o) => { const id = o.userData.editId as unknown; if (typeof id === 'string' && !keep.roots.has(id)) keep.roots.set(id, o) })
    measureWall(scene, frame, c0, keep)
    return keep.boxes
  }
  /** worked out as he sets out along it: what stands along the aisles may have been moved, and who's sat at the counter just now */
  const wayIn = (road: Road, z: number): Way | null => {
    const c1 = counters[1], store = storeOf(counters), backAt = backDoorAlong(counters)
    if (!c1 || !store || backAt === null) return null
    const F = (p: THREE.Vector3) => { const [x, y] = barToFloor(c0, p); return new THREE.Vector3(x, 0, y) }
    const at = (x: number, y: number) => new THREE.Vector3(x, 0, y)
    const X = road.stop, [sill, steps] = doorOutOf(counters).map(F), from = store.at(store.mid - 0.25, 0), genkan = sill.x - ASIDE.genkan, inAt = F(doorOf(counters)).z
    sill.x -= ASIDE.door
    steps.x -= ASIDE.steps
    const corner = F(aisleCornerOf(counters, c1)), x = corner.x - ASIDE.aisle, y = corner.z + ASIDE.aisle
    // (down the first aisle between those sat at the counter and what stands against its wall)
    const by = (a: number, l: number) => F(c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l))
    const things = wall.current.map((b) => { const p = by(b.a0, b.front), q = by(b.a1, b.front); return { z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z), x: p.x } })
    const sat = seatsOf(counters).flatMap((s, n): [number, number][] => { if (s.counter !== 0 || !STOOLS_HELD.has(n)) return []; const p = F(s.stool); return [[p.x, p.z]] })
    const aisle = aisleLine([x, SIGN.line], [x, y + 0.55], sat, things).map(([a, b]) => at(a, b))
    const homeAisle = F(c1.at.clone().addScaledVector(c1.along, from.sub(c1.at).dot(c1.along) / c1.along.lengthSq()).addScaledVector(c1.lay, -AISLE))
    const inside = [at(genkan, inAt + 0.15), at(genkan, inAt - 0.45), at(x, SIGN.z), ...aisle, at(x - 0.5, y), homeAisle]
    const yard = [at(X - 0.78, z - 0.6), at(X - 0.22, z - 0.75), at(road.cross[0] - 0.36, z - 0.8), at(steps.x - 0.12, steps.z + 0.2)]
    // (in through its doorway and round to its back wall, clear of the low shelf behind the fridges, and what he's holding of the water rack's bottles)
    const pts = [...yard, steps, sill, ...inside, F(store.at(store.mid, -0.42)), F(store.at(store.mid + 0.127, 0.221)), F(store.at(store.mid + 0.272, 0.421))]
    const door = yard.length + 2
    const back = F(store.at(backAt, store.deep)), along = F(store.at(backAt + 1, store.deep)).sub(back)
    const spots = Array.from({ length: LOTS_MOST }, (_, lot) => { const [a, off] = floorPlace(lot), p = back.clone().addScaledVector(along, a); p.z += off; return p })
    // (those by the cartons put down a little over from before him: the rest of him with room to turn)
    const stands = spots.map((p, lot) => at(p.x - (floorPlace(lot)[0] > 0 ? REACH_OVER : 0), p.z + ARM.out))
    return { pts, front: 2, far: yard.length, door, cut: door + 2, sign: at(SIGN.x, SIGN.z), lane: door + inside.length, gate: F(store.at(store.mid + 0.08, 0)), back: back.z, spots, stands }
  }

  /** a van sets off for the shop with what's ordered; null before the ground's laid */
  const come = (o: Order): Visit | null => {
    const park = YARD_PLACE.park, ground = YARD_PLACE.ground, fl = floor.current
    if (!park || !ground || !fl) return null
    const [dx] = barToFloor(c0, doorOutOf(counters)[1])
    const road = roadOf([ground[0], ground[2]], [park.truck[0], park.truck[2]], dx), z = (park.truck[1] + park.truck[3]) / 2
    wall.current = wallNow()
    const w = wayIn(road, z)
    if (!w) return null
    way.current = w
    fl.updateWorldMatrix(true, false)
    INV.copy(fl.matrixWorld).invert()
    layRoad(fl, ground[0], ground[2])
    paintOf(o.van)
    let s = 0
    const lots = lotsOf(o.boxes).map((ks): Lot => {
      const bs = ks.map((k) => o.boxes[k])
      return { boxes: ks, kinds: bs.map((b) => b.kind), goods: bs.map((b) => b.goods), slots: ks.map(() => s++), h: bs.reduce((h, b) => h + BOX[b.kind].h, 0), at: 'truck' }
    })
    for (let i = 0; i < cargo.slots.length; i++) { cargo.show(i, null); cargo.slots[i].scale.setScalar(1) }
    for (const l of lots) l.kinds.forEach((k, i) => cargo.show(l.slots[i], k))
    truck.part.cooler.scale.setScalar(o.van === 'goods' ? 0 : 1)
    holdPacer()
    return { id: o.id, van: o.van, phase: 'in', t: 0, min: minutesNow(), road, z, drive: newDrive(road), lots, lot: 0, walk: null, done: new Set(),
      at: new THREE.Vector3(), y: 0, lift: 0, yaw: Math.PI / 2, k: CAB.k, afoot: false, cab: 0, rear: 0, rock: 0, rockV: 0, beep: 0, claim: 0, held: 0, wall: 1, wallAt: 0, said: false, front: null }
  }
  /** it's all over: nothing of it to be seen */
  const over = (v: Visit) => {
    offHisFeet(courierId(v.van))
    leaveDoor(v.front); v.front = null
    const o = him.current
    if (o) { FIGURES.delete(o); CARRIED.delete(o); DOOR_BOUND.delete(o); o.visible = false }
    visit.current = null; way.current = null
    truck.root.visible = cargo.root.visible = false
    VAN_NOW.on = null; VAN_NOW.boxes = 0; VAN_NOW.toSign = false
    if (hit.current) hit.current.raycast = NO_RAY
    leave()
    engineRunning(0, 0, AT)
    vanAt(null)
    setVan(null)
    setFloats([])
  }

  useFrame((_, dt0) => {
    const now = performance.now(), fl = floor.current, dt = tick(Math.min(dt0, 0.1)), min = minutesNow()
    ON_ORDER.seenAt = now
    let v = visit.current
    if (!v) {
      const o = fl && dt > 0 ? calledFor(ON_ORDER.orders.list, min) : null
      v = visit.current = o && come(o)
      if (!v) return
      SPEAKERS.set(courierId(v.van), courierName(v.van, langNow()))
      setVan(v.van)
    }
    if (!fl) return
    // (its order gone some other way, everything brought in at once, or the clock set on over it: it's been and gone)
    if (Math.abs(min - v.min) > 20 || (v.lots.some((l) => l.at !== 'floor') && !ON_ORDER.orders.list.some((o) => o.id === v!.id))) { over(v); return }
    v.min = min
    v.t += dt
    if (dt > 0) stepOf(v, way.current!, fl, dt, now)
    if (visit.current !== v) return
    drawTruck(v, dt, now)
    drawHim(v, fl, dt)
    drawBoxes(v, way.current!, dt)
  })

  const next = (v: Visit, phase: Phase, walk: Walk | null = null) => { v.phase = phase; v.t = 0; v.done.clear(); v.walk = walk }
  /** something done the once, `at` seconds into a phase */
  const once = (v: Visit, key: string, at = 0) => { if (v.t < at || v.done.has(key)) return false; v.done.add(key); return true }
  const soundAt = (x: number, z: number, y = 0) => floor.current!.localToWorld(AT.set(x, y, z))
  /** a place in the truck's own frame on the floor's (into BY: `newBy` one to keep) */
  const byTruck = (v: Visit, mx: number, mz: number) => BY.set(v.drive.x + mz, 0, v.z - mx)
  const newBy = (v: Visit, mx: number, mz: number) => byTruck(v, mx, mz).clone()

  /** the stock room free for him to go in: nobody in its lane, the stock keeper stood out of its way, nobody out in the yard by its back door */
  const laneFree = () => {
    const s = STOCKER_FIG.o, inYard = !!s?.visible && !!way.current && barToFloor(c0, s.position)[1] < way.current.back + 0.05
    return (performance.now() - STORE_PASS.at > 400 || STORE_PASS.clear) && !ownerInLane() && !LANE_TAKEN.staff && !BACK_LEAF.busy && !inYard
  }
  /** worked out again as he sets out, those sat at the counter come and gone */
  const anew = (v: Visit, w: Way) => (way.current = wayIn(v.road, v.z) ?? w)
  const inward = (v: Visit, w: Way, lot: number): Walk => newWalk([newBy(v, truckPlace(lot)[0], REAR.stand), ...w.pts.map((p) => p.clone()), w.stands[lot].clone()], HIS.loaded,
    [holdAt(w.front + 1, WAITS.door, (t) => DOOR_ASK.waits(false, t)), holdAt(w.lane + 1, WAITS.lane, () => !laneFree())], [w.far + 1, w.door + 1])
  /** whether anyone's coming out along the first aisle */
  const comingOut = (w: Way, fl: THREE.Object3D) => {
    const a = fl.localToWorld(P.copy(w.pts[w.cut])), b = fl.localToWorld(BY.copy(w.pts[w.lane - 3]))
    return comingAlong(a.x, a.z, b.x, b.z, 0.8, onTrip)
  }
  /** and someone is, as he comes to it with boxes in his arms: in by the counter's end till they're by, and on from there */
  const letBy = (v: Visit, w: Way, fl: THREE.Object3D): Walk => newWalk([v.at.clone(), new THREE.Vector3(LET_BY.x, 0, LET_BY.z), ...w.pts.slice(w.cut + 1).map((p) => p.clone()), w.stands[v.lot].clone()], HIS.loaded,
    [holdAt(1, WAITS.aisle, () => comingOut(w, fl)), holdAt(w.lane - w.cut + 1, WAITS.lane, () => !laneFree())])
  /** and back out by it to behind the truck, from its place `since` on; `wait`: in by the counter's end first, till those at the front door are through it */
  const outward = (v: Visit, w: Way, across: number, since = w.pts.length - 1, wait = false): Walk => {
    const first = wait ? [w.sign.clone()] : [], rest = w.pts.slice(0, since + 1).reverse().map((p) => p.clone()), at = (i: number) => first.length + rest.length - i
    return newWalk([v.at.clone(), ...first, ...rest, newBy(v, across, REAR.stand)], HIS.empty, wait ? [holdAt(1, WAITS.door, (t) => DOOR_ASK.waits(true, t))] : [], [at(w.door), at(w.far)])
  }
  /** there in the stock room's lane: it's his till he's out of it */
  const inLane = (now: number) => { VAN_NOW.laneAt = now; STORE_PASS.until = now + 600 }
  /** not in on any of those sat at the counters: a brush of their back at most */
  const offSat = (x: number, z: number) => {
    for (let n = 0; n < stools.length; n++) if (STOOLS_HELD.has(n) && Math.hypot(x - stools[n][0], z - stools[n][1]) < HIS_HALF + SAT_BACK - BRUSH) return false
    return true
  }
  /** where there's room for him to step aside: the shop's own floor, clear of those sat there; out before it, the pavement and the road this side of the truck */
  const room = (x: number, z: number) => {
    const v = visit.current, g = YARD_PLACE.ground
    W.set(x, 0, z).applyMatrix4(INV)
    // (between what stands in the genkan he goes by his own line; in the room, with room for his boxes)
    if (v && way.current && W.z > 2.4 && W.z < 3.9) return Math.abs(W.x - way.current.pts[way.current.door].x) < 0.03
    if (!v || !g || W.z < 3.9) return offSat(W.x, W.z) && floorAt(x, z) && floorAt(x + WIDE, z) && floorAt(x - WIDE, z) && floorAt(x, z + WIDE) && floorAt(x, z - WIDE)
    const by = W.x > v.drive.x - TRUCK.tail - 0.1 && W.x < v.drive.x + TRUCK.nose + 0.1
    return W.x > g[0] + 0.25 && W.x < g[2] - 0.25 && W.z > 4.72 && W.z < (by ? v.z - TRUCK.half - 0.26 : g[3] - 0.25)
  }
  /** as he goes by the front door and through the stock room's doorway: known to those who'd go through them */
  const atDoors = (v: Visit, q: Walk, w: Way, now: number) => {
    const o = him.current, carrying = v.phase === 'carry'
    if (q.door) {
      const a = q.at[q.door[0]], b = q.at[q.door[1]]
      if (q.v > 0.05 && q.d > a - 1.1 && q.d < b + 1.1) ON_WAY.door = now
      if (o) { if (q.d > a - 0.9 && q.d < b + 0.1) DOOR_BOUND.add(o); else DOOR_BOUND.delete(o) }
      if (carrying && !v.said && q.d > b - 0.3) { v.said = true; say(v, courierSays(v.van, langNow()).hello) }
    }
    if (carrying) {
      const left = q.at[q.way.length - 1 - (w.pts.length - w.lane)] - q.d
      if (left < 2.6 && left > -0.02) { VAN_NOW.wantsAt = now; STORE_PASS.until = now + 600 }
    }
    if (v.at.z < w.pts[w.lane].z - 0.03) inLane(now)
    if (Math.hypot(v.at.x - w.gate.x, v.at.z - w.gate.z) < 0.3) { STORE_STATE.owner = now; STORE_STATE.ownerDir = carrying ? 1 : -1 }
  }

  // ---- what they're at: `dt` seconds of it
  const stepOf = (v: Visit, w: Way, fl: THREE.Object3D, dt: number, now: number) => {
    const d = v.drive, id = courierId(v.van)
    const look = () => {
      ROAD_FOLK.nose = d.x + TRUCK.nose; ROAD_FOLK.near = Infinity; ROAD_FOLK.cross = false; ROAD_FOLK.road = v.road; ROAD_FOLK.z = v.z; ROAD_FOLK.c = c0
      FIGURES.forEach(onRoad)
      if (d.v < 0.06) v.held += dt
      return v.held > WAITS.road ? Infinity : Math.max(d.x, shortOf(ROAD_FOLK.near))
    }
    /** a step of his way (the last `square` of it faced to the back wall); true at its end */
    const walk = (square = 0) => {
      const q = v.walk!, o = him.current, bar = o?.parent
      // (item 2026: through the front door by his own hand: it had slid open for him by itself)
      if (o && bar) {
        const lot = v.phase === 'carry' ? v.lots[v.lot] : null
        DOOR_HOW.hands = lot ? 'full' : 'free'
        DOOR_HOW.load = lot ? ARM.out + BOX[lot.kinds[0]].d / 2 : undefined
        DOOR_HOW.back = v.phase === 'carry' || v.phase === 'empty'
        v.front = doorOnWay(v.front, FRONT, o, q.way, q.d, dt, DOOR_HOW, 0, fl)
        q.most = v.front ? q.d + v.front.hold / v.front.per : undefined
      }
      const on = walkOn(q, id, dt, fl, room, OUT), face = q.len - q.d < square ? Math.PI : on
      v.at.set(OUT.x, 0, OUT.z)
      const toLeaf = v.front && bar ? doorYaw(v.front, bar) : null
      if (v.front && bar) { const [x, z] = barToFloor(c0, doorPlace(v.front, bar, floorToBar(c0, OUT.x, OUT.z, 0, AT_DOOR))); v.at.set(x, 0, z) }
      if (toLeaf !== null) v.yaw = turnToward(v.yaw, toLeaf - place.yaw, dt)
      else if (face !== null) v.yaw = turnToward(v.yaw, face, dt)
      atDoors(v, q, w, now)
      return walkedAll(q)
    }
    const stand = (p: THREE.Vector3, yaw: number) => {
      v.at.copy(p).setY(0)
      v.yaw = turnToward(v.yaw, yaw, dt)
      if (v.afoot) stoodAt(id, fl, p.x, p.z)
    }
    const cabAt = () => soundAt(d.x + 1.1, v.z - 0.45), backAt = () => soundAt(d.x - 0.45, v.z)
    switch (v.phase) {
      case 'in': {
        const to = Math.min(v.road.past, look())
        if (driveTo(d, to, PACE.road, dt) && to === v.road.past) next(v, 'gear')
        break
      }
      case 'gear': if (v.t > TAKES.gear) next(v, 'back'); break
      case 'back':
        v.beep -= dt
        if (v.beep <= 0) { v.beep = 0.62; backingBeep(soundAt(d.x, v.z), v.wall) }
        if (driveTo(d, v.road.stop, PACE.back, dt)) { next(v, 'stood'); vanAt(v.id) }
        break
      case 'stood': if (v.t > TAKES.stood) next(v, 'out'); break
      case 'out': {
        // (the door open, round to it and down, a step back along the truck and the door shut again; round the door's post, not over it)
        const t = v.t, [hx, hz] = CAB.down, [bx, bz] = CAB.by, go = smooth((t - 0.2) / 0.4), back = smooth((t - 0.66) / 0.2)
        if (once(v, 'catch', 0.02)) vanDoor(false, false, cabAt(), v.wall)
        v.cab = t < 0.9 ? smooth(t / 0.28) : 1 - smooth((t - 0.92) / 0.26)
        if (once(v, 'slam', 1.16)) { vanDoor(true, false, cabAt(), v.wall); v.rockV += 0.12 }
        v.afoot = go > 0.6
        v.k = CAB.k + (1 - CAB.k) * smooth((go - 0.5) / 0.5)
        stand(byTruck(v, CAB.x + (hx - CAB.x) * go + (bx - hx) * back, CAB.z + (hz - CAB.z) * go + 0.09 * Math.sin(Math.PI * Math.min(1, go * 1.4)) + (bz - hz) * back), t < 0.18 ? Math.PI / 2 : t < 0.72 ? Math.PI : Math.PI / 2)
        // (under the cab's roof till he's through the doorway: the hop's after it)
        v.y = go < 1 ? ROAD_Y + CAB.y * (1 - smooth(go * 1.15)) + 0.05 * Math.sin(Math.PI * Math.max(0, (go - 0.45) / 0.55)) : null
        if (go >= 1 && once(v, 'land') && him.current) him.current.userData.hopAt = now
        if (t > TAKES.out) next(v, 'round', newWalk([v.at.clone(), newBy(v, 0.72, 0.3), newBy(v, 0.62, -0.72), newBy(v, 0, REAR.stand)], HIS.near))
        break
      }
      case 'round': if (walk()) next(v, 'open'); break
      case 'open':
        stand(byTruck(v, 0, REAR.stand), Math.PI / 2)
        if (once(v, 'catch', 0.16)) vanDoor(false, true, backAt(), v.wall)
        v.rear = smooth((v.t - 0.16) / (TAKES.open - 0.16))
        if (v.t > TAKES.open) next(v, v.lots.length ? 'take' : 'shut')
        break
      case 'take': {
        // (up to its bed, a hold on them; back a step with them till they're clear of it, and down to where he carries them)
        const [mx, mz] = truckPlace(v.lot), from = v.lot ? mx : 0, more = mz > -0.2 ? TAKES.far : 0, grab = TAKES.step + TAKES.grab, step = smooth(v.t / TAKES.step), pull = smooth((v.t - grab) / (TAKES.pull + more))
        stand(byTruck(v, from + (mx - from) * step, REAR.stand + (REAR.reach - REAR.stand) * (step - pull)), Math.PI / 2)
        if (once(v, 'up', grab)) { v.lots[v.lot].at = 'arms'; boxDown(v.lots[v.lot].kinds[0], backAt(), v.wall, true) }
        if (v.t > grab + TAKES.pull + more + TAKES.low) next(v, 'carry', inward(v, anew(v, w), v.lot))
        break
      }
      case 'carry': {
        const q = v.walk!
        if (v.at.z < 2.75 && v.at.z > LET_BY.z && q.door && comingOut(w, fl) && once(v, 'by')) { v.walk = letBy(v, w, fl); v.walk.v = q.v }
        if (walk(SQUARE)) next(v, 'set')
        break
      }
      case 'set': {
        const lot = v.lots[v.lot], spot = w.spots[v.lot], last = v.lot === v.lots.length - 1
        stand(w.stands[v.lot], Math.PI)
        inLane(now)
        if (once(v, 'down', TAKES.set)) {
          lot.at = 'floor'
          VAN_NOW.boxes += lot.boxes.length
          if (last) VAN_NOW.toSign = true
          boxDown(lot.kinds[0], soundAt(spot.x, spot.z), v.wall)
          const all: Record<string, number> = {}
          for (const g of lot.goods) for (const [good, n] of Object.entries(g)) all[good] = (all[good] ?? 0) + n
          const q = { key: v.id * 10 + v.lot, text: goodsSaid(all, langNow(), 2), slot: lot.slots[lot.slots.length - 1] }
          setFloats((f) => [...f, q])
          for (const k of lot.boxes) boxIn(v.id, k)
        }
        if (v.t > TAKES.set + TAKES.up) {
          const out = anew(v, w)
          if (last) next(v, 'sign', newWalk([v.at.clone(), ...out.pts.slice(out.cut + 1).reverse().map((p) => p.clone()), out.sign.clone()], HIS.near))
          else { v.lot++; next(v, 'empty', outward(v, out, truckPlace(v.lot)[0])) }
        }
        break
      }
      case 'empty': {
        // (someone at the front door as he comes up to it: in by the counter's end till they're through)
        const q = v.walk!
        if (!q.holds.length && v.at.z > SIGN.line - 0.15 && v.at.z < SIGN.z && DOOR_ASK.waits(true, 0)) { v.walk = outward(v, w, truckPlace(v.lot)[0], w.cut - 1, true); v.walk.v = q.v }
        if (walk()) next(v, 'take')
        break
      }
      // (the last of it in: by the till, his board held out to be signed, a bow, and off)
      case 'sign': if (walk()) next(v, 'note'); break
      case 'note':
        stand(v.at, -Math.PI / 4)
        if (once(v, 'done', 0.35)) say(v, courierSays(v.van, langNow()).done)
        if (once(v, 'signed', 1.4)) VAN_NOW.toSign = false
        if (v.t > TAKES.note) next(v, 'home', outward(v, w, 0, w.cut - 1, true))
        break
      case 'home': if (walk()) next(v, 'shut'); break
      case 'shut':
        stand(byTruck(v, 0, REAR.stand), Math.PI / 2)
        v.rear = 1 - smooth(v.t / (TAKES.shut - 0.1))
        if (once(v, 'slam', TAKES.shut - 0.12)) { vanDoor(true, true, backAt(), v.wall); v.rockV -= 0.2 }
        if (v.t > TAKES.shut) next(v, 'cab', newWalk([v.at.clone(), newBy(v, 0.62, -0.72), newBy(v, 0.72, 0.2), newBy(v, CAB.by[0], CAB.by[1])], HIS.near))
        break
      case 'cab': if (walk()) next(v, 'board'); break
      case 'board': {
        // (as he got out, the other way about: the door open, up to it, in and round to the wheel, the door shut)
        const t = v.t, [hx, hz] = CAB.down, [bx, bz] = CAB.by, up = smooth((t - 0.26) / 0.18), go = smooth((t - 0.5) / 0.42)
        if (once(v, 'catch', 0.02)) vanDoor(false, false, cabAt(), v.wall)
        v.cab = t < 0.98 ? smooth(t / 0.28) : 1 - smooth((t - 1) / 0.26)
        v.afoot = go < 0.4
        if (!v.afoot) offHisFeet(id)
        v.k = 1 - (1 - CAB.k) * smooth(go / 0.5)
        stand(byTruck(v, bx + (hx - bx) * up + (CAB.x - hx) * go, bz + (hz - bz) * up + (CAB.z - hz) * go + (go > 0 ? 0.09 * Math.sin(Math.PI * Math.min(1, (1 - go) * 1.4)) : 0)), t < 0.3 ? Math.PI / 2 : go < 0.55 ? 0 : Math.PI / 2)
        v.y = go > 0 ? ROAD_Y + CAB.y * smooth(go * 1.15) + 0.05 * Math.sin(Math.PI * Math.max(0, (0.55 - go) / 0.55)) : null
        if (once(v, 'slam', 1.24)) { vanDoor(true, false, cabAt(), v.wall); v.rockV += 0.12 }
        if (t > TAKES.board) { v.cab = 0; next(v, 'start') }
        break
      }
      case 'start': if (v.t > TAKES.start) { v.held = 0; next(v, 'off'); vanAt(null); leave() } break
      case 'off': {
        // (nobody let start out over the road before it from now till it's by; on over it once those on it already are)
        const near = look(), before = d.x < v.road.hold + 0.02
        if (before || onCrossing(d, v.road)) { VAN_NOW.crossAt = now; ON_WAY.door = now }
        v.claim = ROAD_FOLK.cross ? 0 : v.claim + dt
        const to = Math.min(!before || v.claim > 0.3 || v.held > WAITS.road ? v.road.gone : v.road.hold, near)
        if (driveTo(d, to, PACE.road, dt) && to === v.road.gone) next(v, 'put')
        break
      }
      case 'put': {
        // (gone: what he brought put away off the floor, one after another)
        const slots = v.lots.flatMap((l) => l.slots), n = slots.length, gone = Math.floor((v.t - 0.8) / TAKES.put)
        for (let s = 0; s < n; s++) cargo.slots[slots[n - 1 - s]].scale.setScalar(Math.max(1e-3, 1 - smooth((v.t - 0.8 - s * TAKES.put) / (TAKES.put * 1.3))))
        VAN_NOW.boxes = Math.max(0, n - Math.max(0, gone))
        if (gone > n) { over(v); return }
        break
      }
    }
    const g = YARD_PLACE.ground, x0 = d.x - TRUCK.tail, x1 = d.x + TRUCK.nose
    if (v.phase !== 'put' && g && x1 > g[0] && x0 < g[2]) {
      ON[0] = Math.max(x0, g[0]); ON[1] = v.z - TRUCK.half; ON[2] = Math.min(x1, g[2]); ON[3] = v.z + TRUCK.half
      VAN_NOW.on = ON
    } else VAN_NOW.on = null
  }

  // ---- as they are to be seen
  const drawTruck = (v: Visit, dt: number, now: number) => {
    const d = v.drive, r = truck.root, p = truck.part, on = ENGINE_ON.has(v.phase), back = v.phase === 'back', h = Math.min(dt, 0.03)
    r.visible = v.phase !== 'put'
    const there = r.visible && shownAt(d.x + 0.55) > 0.9
    if (hit.current) hit.current.raycast = there ? THREE.Mesh.prototype.raycast : NO_RAY
    if (!there) leave()
    if (!r.visible) return
    r.position.set(d.x, ROAD_Y, v.z)
    r.rotation.y = Math.PI / 2
    for (const k of ['fl', 'fr', 'rl', 'rr'] as const) p[k].rotation.x = d.x / 0.15
    // (on its springs: nose down as it brakes, back as it pulls away, a nod as it stops; its engine shaking it a little, the road)
    v.rockV += (((back ? d.a : -d.a) * 0.017 - v.rock) * 120 - v.rockV * 9) * h
    v.rock += v.rockV * h
    truck.sway.rotation.x = v.rock
    truck.sway.position.y = 0.15 + (on ? Math.sin(now * 0.052) * 0.0012 : 0) + Math.sin(d.x * 5.1) * 0.004 * Math.min(1, d.v)
    p.doorL.rotation.y = -CAB_OPEN * v.cab
    const a = REAR_OPEN * v.rear
    p.rearL.rotation.y = -a; p.rearR.rotation.y = a
    p.rearL.position.x = REAR_X + hinge(a); p.rearR.position.x = -REAR_X - hinge(a)
    const blink = v.phase !== 'in' && v.phase !== 'off' && now % 760 < 400 ? 1 : 0
    p.head.scale.setScalar(on && document.documentElement.dataset.sky !== 'day' ? 1 : 0)
    p.brake.scale.setScalar(on && (d.a < -0.35 || d.v < 0.05) ? 1 : 0)
    p.blinkL.scale.setScalar(blink); p.blinkR.scale.setScalar(blink)
    truck.glassAt(shownAt(d.x + 1.2))
    if (shade.current) {
      const b = blobOf(shade.current)
      shade.current.position.set(d.x + 0.55, ROAD_Y, v.z)
      if (b) b.userData.k = Math.min(shownAt(d.x - 0.2), shownAt(d.x + 1.3))
    }
    if (now - v.wallAt > 300) { v.wallAt = now; v.wall = Math.min(1, Math.max(0, (3.9 - AT.copy(camera.position).applyMatrix4(INV).z) / 1.4)) }
    engineRunning(on ? 1 + d.v * 0.5 + (back && d.v > 0.05 ? 0.5 : 0) : 0, d.v, soundAt(d.x + 1, v.z), v.wall)
  }

  /** how high what's under him is over the shop's floor: the genkan, the steps, the gravel, the earth, the road */
  const under = (p: THREE.Vector3) => {
    const [x, z] = barToFloor(c0, p), park = YARD_PLACE.park
    return z < 3.3 ? genkanY(counters, p) : Math.max(groundTop(x - place.door[0], z - place.door[1]), park && z > park.road ? ROAD_Y : -9)
  }
  const drawHim = (v: Visit, fl: THREE.Object3D, dt: number) => {
    const o = him.current
    if (!o) return
    const u = o.userData as Record<string, unknown>, lot = v.lots[v.lot], seated = !v.afoot && v.phase !== 'out' && v.phase !== 'board'
    if (seated) { v.at.copy(byTruck(v, CAB.x, CAB.z)); v.y = ROAD_Y + CAB.y; v.yaw = Math.PI / 2; v.k = CAB.k }
    if (v.afoot !== FIGURES.has(o)) { if (v.afoot) FIGURES.set(o, 'other'); else { FIGURES.delete(o); DOOR_BOUND.delete(o) } }
    const yaw = place.yaw + v.yaw, blob = blobOf(o)
    floorToBar(c0, v.at.x, v.at.z, 0, o.position)
    o.scale.setScalar(STAFF_SCALE * v.k)
    if (blob) blob.userData.k = v.y === null ? 1 : v.afoot ? 0.6 : 0
    o.position.y += v.y ?? standStaff(counters, o, yaw, dt, under)
    o.rotation.y = yaw
    v.lift = o.position.y - c0.at.y
    const show = v.afoot ? groundShowOf(o, GROUND_FADE.edge) : shownAt(v.at.x)
    o.visible = v.phase !== 'put' && show > 0.02
    u.fade = show
    // (what he's at: walking; both hands to the boxes, or at the wheel; bent down with them; his board held out, a bow)
    const taking = v.phase === 'take', held = !!lot && (lot.at === 'arms' || (taking && v.t > TAKES.step * 0.6) || (v.phase === 'set' && v.t < TAKES.set + 0.08)), deep = taking && truckPlace(v.lot)[1] > -0.2
    // (nor waddling as he climbs down or in)
    u.riding = seated || ((v.phase === 'out' || v.phase === 'board') && v.y !== null)
    u.walking = !!v.walk && v.walk.v > 0.12
    u.note = v.phase === 'note' && v.t > 0.25 && v.t < TAKES.note - 0.3
    // (item 2026: a bow as everyone's is, game/staff/crewMotions' `bow`; the boxes taken out and up into his arms, and borne down to the floor, with all of him)
    const bows = v.phase === 'note' ? (v.t - 1.55) / 0.85 : -1
    u.bow = bows >= 0 && bows < 1 ? bows : undefined
    u.nod = u.bow === undefined ? 0 : Math.sin(Math.PI * bows)
    u.act = taking ? ((LIFTS.t = timedTo(HOLDS_IT, v.t, TAKES.step + TAKES.grab, TAKES.step + TAKES.grab + TAKES.pull + (deep ? TAKES.far : 0) + TAKES.low)), LIFTS) : v.phase === 'set' ? ((SETS.t = v.t / (TAKES.set + TAKES.up)), SETS) : undefined
    u.stoop = v.phase === 'set' && v.t > 0.12 && v.t < TAKES.set + 0.1
    u.lean = taking ? smooth((v.t - TAKES.step * 0.5) / 0.3) * (1 - smooth((v.t - TAKES.step - TAKES.grab - 0.1) / 0.4)) * (deep ? 0.42 : 0.2) : 0
    u.handsDown = !held && !u.note
    u.handsAt = u.reachR = undefined
    o.updateWorldMatrix(true, false)
    doorHands(o, v.front, DOOR_PIN)
    const { left, right } = HOLDS, p = truck.part
    if (seated) {
      const [wx, wy, wz] = CAB.wheel
      truck.root.updateWorldMatrix(true, false)
      truck.root.localToWorld(left.set(wx - 0.08, wy, wz)); truck.root.localToWorld(right.set(wx + 0.08, wy, wz))
      HOLDS.arm = 0
      u.handsAt = HOLDS
    } else if (held) {
      // (either side of the lower one, a little nearer him than its middle)
      const s = cargo.slots[lot.slots[0]], k = BOX[lot.kinds[0]], w = k.w / 2 + 0.014, c = Math.cos(s.rotation.y), n = Math.sin(s.rotation.y), y = s.position.y + Math.min(0.11, k.h * 0.6), x = s.position.x - n * 0.05, z = s.position.z - c * 0.05
      fl.localToWorld(left.set(x - c * w, y, z + n * w)); fl.localToWorld(right.set(x + c * w, y, z - n * w))
      HOLDS.arm = deep ? 1 : 0.5
      u.handsAt = HOLDS
    } else if ((v.phase === 'open' || v.phase === 'shut') && v.rear < 0.32) {
      // (a hand to each of the doors at its back as they start to swing, and as they come to)
      p.rearL.updateWorldMatrix(true, false); p.rearR.updateWorldMatrix(true, false)
      p.rearL.localToWorld(right.set(-0.36, 0.3, -0.05)); p.rearR.localToWorld(left.set(0.36, 0.3, -0.05))
      HOLDS.arm = 0.6
      u.handsAt = HOLDS
    } else if ((v.phase === 'out' && v.t > 0.82 && v.cab > 0.04) || (v.phase === 'board' && v.t < 0.26)) {
      p.doorL.updateWorldMatrix(true, false)
      u.reachR = p.doorL.localToWorld(REACH.set(0.03, 0.2, -0.4))
    }
  }

  const drawBoxes = (v: Visit, w: Way, dt: number) => {
    const o = him.current, u = o?.userData as { stepPh?: number; walkK?: number } | undefined, d = v.drive
    let list = o && CARRIED.get(o)
    if (o && !list) CARRIED.set(o, (list = []))
    if (list) list.length = 0
    cargo.root.visible = v.lots.length > 0
    v.lots.forEach((l, i) => {
      const [mx, mz] = truckPlace(i), bed = ROAD_Y + BED_Y - (mz - 0.54) * truck.sway.rotation.x
      let x = d.x + mz, y = bed, z = v.z - mx, yaw = Math.PI / 2
      if (l.at === 'floor') { const s = w.spots[i]; x = s.x; y = 0; z = s.z; yaw = Math.PI } else if (l.at === 'arms') {
        // (before him, moving with his step; a hand's breadth higher over a step he's coming up to)
        const s = Math.sin(v.yaw), c = Math.cos(v.yaw), base = l.h > 0.38 ? ARM.tall : ARM.up
        let most = -9
        if (v.phase === 'carry' && v.at.z > 2.6) for (let r = 0.1; r < 0.46; r += 0.09) most = Math.max(most, under(floorToBar(c0, v.at.x + s * r, v.at.z + c * r, 0, P)))
        LIFT.k += (Math.max(0, most + ARM.over - v.lift - base) - LIFT.k) * Math.min(1, dt * 14)
        yaw = v.yaw
        x = v.at.x + s * ARM.out; z = v.at.z + c * ARM.out
        y = v.lift + base + LIFT.k + Math.abs(Math.sin(u?.stepPh ?? 0)) * 0.022 * (u?.walkK ?? 0)
        if (v.phase === 'take') {
          // (straight out over its bed, and let down only once they're past its edge)
          const from = TAKES.step + TAKES.grab, len = TAKES.pull + (mz > -0.2 ? TAKES.far : 0)
          x = d.x + mz + (x - d.x - mz) * smooth((v.t - from) / len)
          y = bed + (v.lift + base - bed) * smooth((v.t - from - len) / TAKES.low)
        } else if (v.phase === 'set') {
          const k = smooth((v.t - 0.18) / (TAKES.set - 0.2)), g = w.spots[i]
          x += (g.x - x) * k; z += (g.z - z) * k; y = v.lift + base * (1 - k)
          yaw += Math.atan2(Math.sin(Math.PI - yaw), Math.cos(Math.PI - yaw)) * k
        }
        for (const q of l.slots) list?.push(cargo.slots[q])
      }
      l.slots.forEach((q, n) => {
        cargo.slots[q].position.set(x, y, z)
        cargo.slots[q].rotation.y = yaw
        y += BOX[l.kinds[n]].h
      })
    })
  }

  /** the truck clicked: a toot, and what's on its way, where it's kept */
  const open = () => {
    const v = visit.current
    if (!v) return
    vanHorn(soundAt(v.drive.x + 1, v.z), v.wall)
    if (v.van === 'drinks') setDrinkPanel(true)
    else askPantry(v.van === 'goods' ? 'supplies' : 'frozen')
  }
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __van: { visit, way, truck, cargo, him, wall } })
  return (
    <>
      <group ref={floor} position={place.at} rotation-y={place.yaw}>
        {/* (white, all of it: lit a little, its firm's name still to be read) */}
        <group userData={LIT} onPointerOver={(e) => { pointed.current = { nativeEvent: e.nativeEvent, eventObject: e.eventObject }; handOver.onPointerOver(e); if (van) setTip({ title: inLang(VAN_NAME[van], langNow()), hint: courierSays(van, langNow()).truck }) }}
          onPointerOut={leave} onClick={(e) => { e.stopPropagation(); open() }}>
          <primitive object={truck.root}>
            <mesh ref={hit} position={[0, 0.61, 0.55]} visible={false} raycast={NO_RAY}><boxGeometry args={[0.9, 1.2, 2]} /></mesh>
          </primitive>
        </group>
        <primitive object={cargo.root} />
        <group ref={shade} scale={[2.15, 1, 1.02]} visible={van !== null}><BlobShadow r={0.5} /></group>
      </group>
      {van && courier && (
        <group ref={him} scale={STAFF_SCALE} visible={false} userData={{ staffId: courierId(van), role: 'stock' }}>
          <BlobShadow r={0.17} />
          <StaffFigure id={courierId(van)} role="stock" look={HIS_LOOK} courier={courier} />
        </group>
      )}
      {floats.map((q) => <PayFloat key={q.key} text={q.text} paper follow={() => cargo.slots[q.slot]} done={() => setFloats((all) => all.filter((x) => x !== q))} />)}
    </>
  )
})
