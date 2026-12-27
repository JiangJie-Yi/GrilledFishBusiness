import { keepOut } from '@/game/kitchen/hearthGuard'
import * as THREE from 'three'
import { binOf, PREP_S, TAKE_S, type ChefPhase, type Store } from '@/game/kitchen/chefFlow'
import { CUBBY_TAKE, cubbyTakeS, doorRoom } from '@/game/kitchen/cubbyTake'
import { cubbyPartsOf } from '@/shops/grill/kitchen/cubbyParts'
import { RING_AZ } from '@/game/kitchen/fireSlots'
import { SHAPE_S } from '@/game/kitchen/rice'
import { freezerGrabS, freezerTakeS } from '@/game/kitchen/freezerTake'
import { takeHold, type Lump, type Mouth } from '@/game/kitchen/sackTake'
import { atCounter, COUNTER_SEATS, type CounterSeat } from '@/game/staff/counterCrew'
import type { Role } from '@/data/staff'
import { KITCHEN_ROUTE, ALONG, staffWayOut, TILL, roomEnd, GRILL_COUNTERS, FIRE_SHIFT, LAY, pathLength, toGrillScene, CUBBY2, CUBBY_SWING } from '@/shops/grill/bar'
import { UP } from './tuning'
import { type Piece } from './piece'
import { PIT_LIFT, UP_AXIS, ringFootR } from './hearth'
import type { Stand } from './standing'
import { surfaceY } from '@/game/kitchen/coalPile'
import { worldMark } from '@/scene/render/hiddenMatrices'
import { COOK_TABLE, type CrewAt, KITCHEN_YAW, fromBar, toBar, floorAt, SOUS_AT, WALK_LAY, BOARD_COOK_AT, BOARD_COOK_YAW, HEARTH_ZONES } from './kitchen'

/**
 * The crew's way home once the shop's shut and empty (Roasting's frame), each from their place: past the table's end (between it and the
 * rice tub) to the gate by the till, through it and out of the front door; the cook first out of his notch, along the table's front;
 * the cashier along behind the till to the gate.
 */
/** (item 1213) the cashier's turn-off on the kitchen's floor on their way from the till's chair (and the owner's to it, after closing:
 * bossBed's BOSS_BED.till): along and across the kitchen's axes */
export const CASHIER_TURN: [number, number] = [5.35, -0.3]
function crewWayOut(role: Role, at: THREE.Vector3, place: number) {
  const end = (lay: number) => new THREE.Vector3().addScaledVector(ALONG, 2.95).addScaledVector(LAY, lay)
  // (the third cook straight out of his bay first, then round)
  const via = role === 'chef' ? [new THREE.Vector3().addScaledVector(ALONG, at.dot(ALONG)).addScaledVector(LAY, WALK_LAY), end(WALK_LAY), end(-0.8)] : role === 'sous' ? [end(at.dot(LAY)), end(-0.8)]
    // (item 1409: the counter's second straight on to the gate, up on the kitchen's floor already; item 1549: the manager in the chair as a cashier)
    : atCounter(role) && !place ? [new THREE.Vector3().addScaledVector(ALONG, CASHIER_TURN[0]).addScaledVector(LAY, CASHIER_TURN[1])] : []
  return [at.clone(), ...via, ...staffWayOut(GRILL_COUNTERS).map(fromBar)].map((v) => v.setY(floorAt(v)))
}
/**
 * One of the staff at their place; once the shop's shut and empty (SHOP.leaving) they walk their way out (`way`, from wherever they are)
 * and are gone. `seat`: the name of an unseen mark in the scene they sit on instead, facing its -z (the cashier's chair: it can be moved).
 */
/**
 * The head chef's round with the orders (game/chefFlow): what's being fetched (their pieces' keys), from where, and how far it's got; the
 * chef's CrewWalk walks it (and notes where his hands are, for what he carries), Roasting starts each trip and takes what he brings back
 * onto the board. `seenAt`: when a chef last walked it, by bar.ts's SEEN (with nobody drawn to, orders come out onto the board as they used to).
 */
export const CHEF_TRIP = {
  phase: 'idle' as ChefPhase, store: 'freezer' as Store, keys: [] as string[], t: 0, seenAt: -1e9, fanUntil: 0,
  /** (item 1212) at the freezer: its lid up already as he got to it (opened by hand): his to reach in under, not to lift or let down */
  lidUp: false,
  /** (item 1212) at the freezer: whether the lid's held by his +x hand (the one on its side as he got there), the other reaching in */
  lidOnRight: false,
  /** the foods he's fetching (their ids, the keys' order): at the roots' corner, out of the one the first is in (game/kitchen/chefFlow's binOf) */
  ids: [] as string[],
  /** of an order of rice balls, how many he's to shape himself, the rest taken off the third cook's tray (item 129; -1: not looked yet) */
  shape: -1,
  /** where he stands to take it out, and what he faces there (Roasting's frame) */
  spot: new THREE.Vector3(), face: new THREE.Vector3(),
  /** where what he carries is held, in the world */
  hand: new THREE.Vector3(),
  /** (item 1829) what he's at on the board, in the order he does it, and how many of them go on rods (Roasting's, as he begins); how many
   * seconds of his own there are to one, just now; when the last rod's to be in (performance.now(); 0: not begun with them yet) */
  work: [] as Piece[], rods: 0, rate: 1, inBy: 0,
  /** where the board is (Roasting's frame) */
  board: new THREE.Vector3(),
  /** the one whose rod's in his hand, not in it yet (boardHands): where its loop is and which way it lies from its point to that (the world), how
   * much of it's drawn */
  rod: null as Piece | null, end: new THREE.Vector3(), way: new THREE.Vector3(1, 0, 0), size: 1,
  /** how far he's bent to the board, and is to be (radians) */
  bend: 0, bendTo: 0,
  /** what he's carrying: where it is, from where he stands (his own units); how far up over the table's edge he's brought it, and how far his right hand's
   * gone on to the knife meanwhile (0..1); and when he set to it at the board, turned round to it (s of `t`; -1 not yet) */
  held: new THREE.Vector3(), up: 0, lead: 0, began: -1,
}
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __chefTrip?: typeof CHEF_TRIP }).__chefTrip = CHEF_TRIP
/** how long what he's brought is prepared on the board: a rice ball shaped in his hands (game/rice's SHAPE_S), else salted, scored, skewered */
// (the rice balls are shaped at the rice-ball counter, by the cooker, as the rice is taken (TAKE_S + SHAPE_S there): a moment at the board)
export const prepOf = (store: Store) => (store === 'ricetub' ? 0.3 : PREP_S)
// (none to shape, all off the third cook's tray (item 129): only the taking)
// (item 1212: out of the freezer, the lid lifted, held, let down shut before he turns away: game/freezerTake)
// (item 1379: out of the fridge under the cook table, its door pulled open by hand, reached into and swung shut: game/kitchen/cubbyTake)
export const takeOf = (store: Store, shape = 1, lidUp = false) =>
  (store === 'freezer' ? freezerTakeS(lidUp) : store === 'cubby' ? cubbyTakeS() : store === 'ricetub' && shape > 0 ? TAKE_S + SHAPE_S : TAKE_S)
/** from when, of the taking, what he's taken is in his hands (item 1212: at the freezer as his hand comes up out of it with it; item 1379: out
 * of the fridge under the cook table as his hand takes hold of it in there; item 1834: out of a sack a little past half way, his hands down on it by
 * then, both of them) */
export const inHandFrom = (store: Store, lidUp = false) =>
  (store === 'freezer' ? freezerGrabS(lidUp) : store === 'cubby' ? CUBBY_TAKE.grab : store === 'sacks' ? TAKE_S * 0.6 : TAKE_S * 0.5)
/**
 * What the head chef has in his hands (the owner's: nothing flies across the kitchen by itself): a piece taken off the board to the fire,
 * or off the fire to the plating place. Its steps (roasting/tongsCarry, in the owner's tongs): reaching for it where it is, carrying it as he
 * turns and steps to where it's going, setting it there leaning in (the skewer pushed into the ash, or laid on the plate), and back up from it.
 * Where he stands to it, what he's turned to and how far he leans are said here too (the fire's frame), for the owner drawn at his fire (Boss)
 */
export const CHEF_CARRY = {
  key: null as string | null, kind: 'toFire' as 'toFire' | 'toPlate', phase: 'idle' as 'idle' | 'reach' | 'carry' | 'place' | 'back', t: 0,
  from: new THREE.Vector3(), fromQ: new THREE.Quaternion(),
  stand: new THREE.Vector3(), face: new THREE.Vector3(), lean: 0, hold: false,
}
/** how far he steps from his place toward what he's at (he's in the notch: the fire's right before him), and how far he leans setting it */
export const CARRY_STEP = 0.08, CARRY_LEAN = 0.26
const RING_TURN = new THREE.Quaternion()
/** (scratch: a skewer's foot as it's turned round to a new place) */
const RING_FOOT_AT = new THREE.Vector3()
/**
 * A skewer's place on the fire turned round the fire's middle to ring place `k` (game/fireSlots' RING_AZ, the dish's own frame), kept on the
 * squared ring (out or in as the ring is there): its place, its turn, and those kept on its node (roasting/standing)
 */
export function toRingPlace(p: Piece, k: number) {
  const phi = Math.atan2(p.homeP.z, p.homeP.x)
  const theta = THREE.MathUtils.degToRad(RING_AZ[k])
  // (turning about +y by an angle moves the bearing back by it)
  RING_TURN.setFromAxisAngle(UP, phi - theta)
  // (item 1090: then out or in, and up or down, till its foot (Roasting's scan kept it) is on the hearth's ring there and in its salt as
  // deep as it was (the salt's lower toward the frame); with no foot kept, out or in by the ring's own reach at the two bearings)
  const foot = p.node.userData.foot as THREE.Vector3 | undefined
  const shift = new THREE.Vector3()
  if (foot) {
    RING_FOOT_AT.copy(foot).applyQuaternion(RING_TURN)
    const r = Math.hypot(RING_FOOT_AT.x, RING_FOOT_AT.z) || 1, want = ringFootR(RING_FOOT_AT.x, RING_FOOT_AT.z)
    shift.set(RING_FOOT_AT.x * (want / r - 1), 0, RING_FOOT_AT.z * (want / r - 1))
    shift.y = surfaceY(RING_FOOT_AT.x + shift.x, RING_FOOT_AT.z + shift.z, PIT_LIFT) - surfaceY(RING_FOOT_AT.x, RING_FOOT_AT.z, PIT_LIFT)
    foot.copy(RING_FOOT_AT).add(shift)
  }
  const out = foot ? 1 : ringFootR(Math.cos(theta), Math.sin(theta)) / ringFootR(Math.cos(phi), Math.sin(phi))
  const move = (v: THREE.Vector3) => { v.applyQuaternion(RING_TURN); v.x *= out; v.z *= out; v.add(shift) }
  move(p.homeP)
  p.homeQ.premultiply(RING_TURN)
  p.homeQ0.premultiply(RING_TURN)
  const h = p.node.userData.stand as Stand | undefined
  if (h) { move(h.p); h.q.premultiply(RING_TURN) }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __chefCarry?: typeof CHEF_CARRY }).__chefCarry = CHEF_CARRY
/** the Movable each store is, to find where it's been put (the cubby has none: it's the cook table's) */
// (the rice balls' rice: the electric cooker, on the rice-ball counter (the rice tub's out of use))
const STORE_PIECE: Record<Exclude<Store, 'cubby'>, string> = { freezer: 'freezer', ricetub: 'denkinabe', sacks: 'produce' }
/** the counter a store stands on, if any (he stands before its front) */
// (the warmer's: the two counters are one, its body all the warmer's model (blender/warmer.py), the rice-ball counter's only what's on it)
const STORE_COUNTER: Partial<Record<Store, string>> = { ricetub: 'warmer' }
/**
 * (item 804) a piece found by its edit id, or a group by its name, once, and kept while it's still in the scene: the second cook's every trip
 * walked the whole room (fourteen thousand objects) for each of them, two to six times a trip, a millisecond or so each, a long frame each
 * time he set off
 */
const FOUND = new Map<string, THREE.Object3D>()
const inScene = (o: THREE.Object3D, scene: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === scene) return true; return false }
function kept(scene: THREE.Object3D, k: string, find: () => THREE.Object3D | undefined) {
  const was = FOUND.get(k)
  if (was && inScene(was, scene)) return was
  const got = find()
  if (got) FOUND.set(k, got); else FOUND.delete(k)
  return got
}
function byEdit(scene: THREE.Object3D, id: string) {
  return kept(scene, `e:${id}`, () => { let got: THREE.Object3D | undefined; scene.traverse((o) => { if (!got && o.userData.editId === id) got = o }); return got })
}
function byName(scene: THREE.Object3D, name: string) {
  return kept(scene, `n:${name}`, () => scene.getObjectByName(name))
}
/**
 * A spot (in `frame`) put out of the cook table and its hearth where the table's guard (HearthGuard) would put whoever stood there, before
 * anyone sets off for it: walked to as it was, they'd been held at the table's edge every frame of the way in and all the while they stood
 * there, drawn up to 0.75 off where they were, sliding along the edge (item 55: the second cook's spot at the vegetables' stand was in the
 * table, past his own place at the board, the stand's box being long and its middle far off).
 */
function clearOfTable(spot: THREE.Vector3, frame: THREE.Object3D, scene: THREE.Object3D) {
  const t = byName(scene, 'cook-table-c0')?.parent
  if (!t) return spot
  t.updateWorldMatrix(true, false)
  frame.updateWorldMatrix(true, false)
  const q = t.worldToLocal(frame.localToWorld(spot.clone()))
  const al = q.dot(ALONG), la = q.dot(LAY)
  const [a2, l2] = keepOut(al, la, 'other', HEARTH_ZONES)
  if (a2 === al && l2 === la) return spot
  q.addScaledVector(ALONG, a2 - al).addScaledVector(LAY, l2 - la)
  return frame.worldToLocal(t.localToWorld(q))
}
/**
 * (item 1212) Where the second cook's hands go taking something out of the ingredient freezer, in its model's own frame (blender/freezer.py:
 * x along it, its front toward +z, y up; the lid's own origin on its hinge along the back edge): the lid hand on the lid's front edge by
 * its corner at the housing (x; up and out from the hinge in the lid's own frame, y and z: just under the edge, a hand's thickness out
 * before its front); the other hand's way in, before the front at the rim's height, just over the rim inside, down among what's kept at
 * that end (the white fish box); and what he faces there, between the two. He stands where he did, before the housing a little out from
 * the front's end (storeSpot): the lid's corner before him, the way in past it. His mitts reach 0.084 of the freezer's out round where
 * they're put (corner to corner 0.13 across, tests/e2e/_fzmitt1212.mjs): the lid hand 0.08 before the lid's front, touching it (0.03 out
 * of it went 6.6 cm into its slab, sinkin); the hand in just over the rim (item 2012: as far as a short arm goes from before it; it was down
 * on the fish box's lid, 0.27 in); what it takes seen in it only half way back up out (game/freezerTake's FZ_SHOW: a skewer's stick, laid along the
 * board's way, toward the housing here, was in its wall a moment taken up from down there).
 */
const FZ_GRIP = { x: 0.35, y: 0.02, z: 0.82 }
const FZ_WAY = [new THREE.Vector3(0.3, 0.86, 0.5), new THREE.Vector3(0.28, 0.9, 0.33), new THREE.Vector3(0.25, 0.81, 0.22)]
/** (item 2012) where whoever takes something out of it stands, before the lid's corner, half his height off its front (the freezer's own frame); off its side toward wherever he came from, the owner was
 * 1.3 m off it, and his arm made up the rest */
const FZ_STAND = new THREE.Vector3(0.35, 0, 0.9)
/** (the lid up already as he came: both hands in) the other hand's way in, beside it a little further along */
const FZ_WAY2 = FZ_WAY.map((v) => v.clone().add(new THREE.Vector3(-0.17, 0, 0)))
const FZ_FACE = new THREE.Vector3(0.3, 0.6, 0.22)
/** the freezer's lid as it's drawn (Decor's IngredientFridge: the model's FreezerLid, swung on its hinge), found once */
export function freezerLid(scene: THREE.Object3D) {
  return kept(scene, 'fz-lid', () => byEdit(scene, 'freezer')?.getObjectByName('FreezerLid'))
}
/** (in the world) the lid hand's place on the lid's edge with the lid `up` radians up off shut */
export function freezerGrip(lid: THREE.Object3D, up: number, out: THREE.Vector3) {
  const c = Math.cos(up), sn = Math.sin(up)
  out.set(FZ_GRIP.x, lid.position.y + FZ_GRIP.y * c + FZ_GRIP.z * sn, lid.position.z - FZ_GRIP.y * sn + FZ_GRIP.z * c)
  return lid.parent ? lid.parent.localToWorld(out) : out
}
/** (in the world) the reaching hand `along` its way in (0 before the front, 1 over the rim, 2 down in it: game/freezerTake's
 * freezerReachAt); `second`, the other hand's way beside it */
export function freezerWay(lid: THREE.Object3D, along: number, second: boolean, out: THREE.Vector3) {
  const w = second ? FZ_WAY2 : FZ_WAY
  if (along <= 1) out.lerpVectors(w[0], w[1], Math.max(0, along)); else out.lerpVectors(w[1], w[2], Math.min(1, along - 1))
  return lid.parent ? lid.parent.localToWorld(out) : out
}
/** (item 1212) his hands in before him with what he's taken out of the freezer (Roasting's frame, as sackLift: how far before him, how far
 * up off his feet, how far apart), as he turns from it and till he's walked this far off: turned with his hands out where they'd been,
 * at the lid's edge and before its front, they swung round with him through its housing (sinkin, 19 cm) */
const FZ_HOLD_OUT = 0.45, FZ_HOLD_UP = 0.75, FZ_HOLD_GAP = 0.15
export const FZ_CLEAR_WALK = 0.4
const FZ_FWD = new THREE.Vector3(), FZ_SIDE = new THREE.Vector3()
/** (in the world) where his hand on `side` (1 his +x one, -1 the other: StaffFigure's handR, handL) holds it before him */
export function freezerHold(o: THREE.Object3D, side: number, out: THREE.Vector3) {
  if (!o.parent) return out.copy(o.position)
  FZ_FWD.set(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y))
  FZ_SIDE.set(FZ_FWD.z, 0, -FZ_FWD.x)
  out.copy(o.position).addScaledVector(FZ_FWD, FZ_HOLD_OUT).addScaledVector(FZ_SIDE, side * FZ_HOLD_GAP).setY(o.position.y + FZ_HOLD_UP)
  return o.parent.localToWorld(out)
}
/** what he faces taking something out of the freezer (in `frame`): between where his hands go */
function freezerFace(scene: THREE.Object3D, frame: THREE.Object3D) {
  const lid = freezerLid(scene)
  if (!lid?.parent) return null
  frame.updateWorldMatrix(true, false)
  return frame.worldToLocal(lid.parent.localToWorld(FZ_FACE.clone()))
}
/**
 * Where the chef stands to take something out of a store (Roasting's frame): before the fridge under the cook table on the left, its
 * doors' swing clear; else just off the side of the store (as it stands, wherever it's been moved) nearest his place, facing it; never in
 * the cook table (clearOfTable).
 */
export function storeSpot(store: Store, scene: THREE.Object3D, frame: THREE.Object3D, home: THREE.Vector3) {
  if (store === 'cubby') {
    const at = cubbySpot(scene, frame, CHEF_TRIP.ids[0] ?? '')
    if (at) return at
    CUBBY_REACH.leaf = -1
    CUBBY_REACH.openK = roomK(cubbyRoom(scene)[0])
    const face = new THREE.Vector3().addScaledVector(ALONG, (CUBBY2.along[0] + CUBBY2.along[1]) / 2).addScaledVector(LAY, COOK_TABLE.lay[1] - 0.11).sub(FIRE_SHIFT)
    // (out of its doors' swing, 0.95 before its front, or as near as it is that's clear of what stands on the floor there (item 516: the
    // vegetables' basket and the sacks are there now, the owner's places, and he stood in the basket, his hand in the sweet potatoes' sack;
    // its doors open part way, their edges 0.47 out at the most, his round 0.21 past that at 0.68; item 1379: where its doors or what's in it
    // can't be found, as it was)
    const floor = floorPieces(scene, frame)
    let spot = face.clone().addScaledVector(LAY, 0.95)
    for (const [d, a] of CUBBY_STANDS) {
      const q = face.clone().addScaledVector(LAY, d).addScaledVector(ALONG, a)
      if (floorGap(q, floor.pts, floor.n) >= CUBBY_ROUND) { spot = q; break }
    }
    return { spot: spot.setY(floorAt(spot)), face }
  }
  if (store === 'sacks') {
    const s = sackSpot(scene, frame, home, CHEF_TRIP.ids[0] ?? '')
    if (s) return s
  }
  const piece = byEdit(scene, STORE_PIECE[store])
  if (!piece) return null
  if (store === 'freezer') {
    const lid = freezerLid(scene), face = freezerFace(scene, frame)
    if (lid?.parent && face) { const at = clearOfTable(frame.worldToLocal(lid.parent.localToWorld(FZ_STAND.clone())), frame, scene); return { spot: at.setY(floorAt(at)), face } }
  }
  // (its box in the chef's frame, from the corners of its box in the world)
  const wb = new THREE.Box3().setFromObject(piece)
  if (wb.isEmpty()) return null
  const inv = frame.matrixWorld.clone().invert(), lb = new THREE.Box3()
  for (let i = 0; i < 8; i++) lb.expandByPoint(new THREE.Vector3(i & 1 ? wb.max.x : wb.min.x, i & 2 ? wb.max.y : wb.min.y, i & 4 ? wb.max.z : wb.min.z).applyMatrix4(inv))
  const face = lb.getCenter(new THREE.Vector3()), half = lb.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  // (up on a counter (Decor's PrepCounter: the cooker): before the counter's front, the kitchen's side, across from it; off its own side,
  // toward his place, he stood in the counter)
  const counter = STORE_COUNTER[store] ? warmerFront(scene, piece, frame, STORE_COUNTER[store]!) : null
  if (counter) return { spot: counter.setY(floorAt(counter)), face }
  const d = home.clone().sub(face).setY(0)
  if (d.lengthSq() < 1e-6) d.set(1, 0, 0)
  d.normalize()
  const out = Math.min(Math.abs(d.x) > 1e-4 ? half.x / Math.abs(d.x) : 1e9, Math.abs(d.z) > 1e-4 ? half.z / Math.abs(d.z) : 1e9)
  const spot = clearOfTable(face.clone().addScaledVector(d, out + 0.45), frame, scene)
  return { spot: spot.setY(floorAt(spot)), face }
}
/** how far (Roasting's frame, the world's metres) the second cook's middle stands off the widest round of what he takes out of (a sack, the
 * vegetables' basket), and off anything else on the floor round it (item 1036, the Tester window's 889 and 894): his round body 0.43 out
 * before him and 0.46 to his sides at 0.2 to 0.5 up, his chin 0.41 out at 1.15 up (`_sack1036.mjs`, upright); the sacks 0.27 to 0.29
 * round there, 0.33 to 0.35 at their rims, 0.87 to 1.02 up. 0.21 off the nearest sack (his blob shadow's round and a little more), as it
 * was, he stood 13 to 15 cm in the onions' sack, the more turned to the basket beside it; from here his body clears a sack by 3 cm, and
 * bent over it his chin's outside its rim */
const SACK_STAND = 0.47
/** (item 516) how far clear of what stands on the floor there he stands before the fridge under the cook table (his round as it was put
 * then: item 1036 left it, his trips to it touching nothing (`_sack1036.mjs`)) */
const CUBBY_ROUND = 0.21
/** where he can stand before the fridge under the cook table, in the order tried: how far out from its front, and along it (Roasting's
 * frame): out of its doors' swing first, then nearer, then to either side */
const CUBBY_STANDS: [number, number][] = [[0.95, 0], [0.85, 0], [0.75, 0], [0.68, 0], [0.75, 0.2], [0.75, -0.2], [0.68, 0.35], [0.68, -0.35]]
/**
 * (item 1379, the owner's 「檢查一下實際營業時，會不會翻冰箱、根莖蔬菜區拿食材，這點很重要，要有實際感。」) Taking something out of the fridge
 * under the cook table (the left-hand one, the foods'; its doors a pair hung at its two ends, meeting in its middle): which door is on what's
 * wanted's side (0 the one hung at its low end along the table, 1 the other; -1 none: as it was before) and where his hands go there, in the
 * world, worked out as he sets off for it (cubbySpot): the cupboard's mouth before what's wanted and what's wanted (as far in as he reaches);
 * and whether the door's pull is at his +x hand; how far he bends reaching in (game/kitchen/cubbyTake's cubbyLeanAt: deeper the lower
 * what's wanted is). The door's pull, as the door swings, his walk takes from cubbyPull
 */
export const CUBBY_REACH = { leaf: -1, mouth: new THREE.Vector3(), item: new THREE.Vector3(), onRight: false, bend: CUBBY_TAKE.lean, openK: 1 }
/** his round as he stands (item 1036: his body 0.43 out before him and 0.46 to his sides) and a little more: where he stands before a door he
 * opens, clear of everywhere it swings through (its width round its hinge), at the side its pull's on */
const CUBBY_BODY = 0.47
/** how far out before the doors he stands, and the stands tried after that one, further out or along toward the middle (the doors' frame)
 * where something on the floor's in the way (CUBBY_ROUND clear of it). 0.52: his front 9 cm off the doors' pulls, before the other door, a
 * little round toward this one; at 0.7 (the first go) his hand went 1.14 m out from his middle to what's at the back
 * (tests/e2e/_fetch1379.mjs), the old sacks' 0.64 */
const CUBBY_OUT = 0.52
const CUBBY_TRIES: [number, number][] = [[0, 0], [0, 0.1], [0.1, 0], [0.1, 0.12], [0.2, 0.05], [0.25, 0.2]]
/** how far into the cupboard his hand goes at the most (from its doors), how far over what he takes his hand comes down to, how far in
 * from the cupboard's top, floor and middle it keeps, and from its hinge's end (the door stood open there, 80 degrees: its thickness by the
 * hinge) (the doors' frame) */
const CUBBY_REACH_IN = 0.2, CUBBY_OVER = 0.03, CUBBY_INSIDE = 0.05, CUBBY_HINGE_IN = 0.1
/** how far he bends reaching in for what's down at the cupboard's floor and what's up on its shelf (radians at the waist), by how high over
 * the floor his hand goes in (m) */
const CUBBY_BEND: [number, number] = [0.7, 0.45], CUBBY_BEND_AT: [number, number] = [0.2, 0.42]
/** the left fridge's door frame (cookTable's CubbyDoors: x along the table, +z out toward the kitchen, y the cook table's), a door of it,
 * and the door's pull (named for this) */
const cubbyDoors = (scene: THREE.Object3D) => byName(scene, 'cubby-doors-left')
const cubbyLeaf = (scene: THREE.Object3D, leaf: number) => byName(scene, `cubby-leaf-left-${leaf}`)
const cubbyPullOf = (scene: THREE.Object3D, leaf: number) => kept(scene, `cubby-pull-${leaf}`, () => cubbyLeaf(scene, leaf)?.getObjectByName('cubby-pull'))
/** how far before its face the hand's middle holds the pull */
const PULL_OUT = 0.03
const CB_V = new THREE.Vector3(), CB_BOX = new THREE.Box3()
/** (in the world) the hand on the pull of a door of the left fridge under the cook table (`leaf`), the door `k` of its whole swing open
 * (CUBBY_SWING: the cook table swings it so); false if it isn't there */
export function cubbyPull(scene: THREE.Object3D, leaf: number, k: number, out: THREE.Vector3) {
  const g = cubbyLeaf(scene, leaf), p = cubbyPullOf(scene, leaf)
  if (!g?.parent || !p) return false
  const sd = g.position.x < 0 ? -1 : 1
  out.copy(p.position)
  out.z += PULL_OUT
  out.applyAxisAngle(UP_AXIS, sd * k * CUBBY_SWING).add(g.position)
  g.parent.localToWorld(out)
  return true
}
/**
 * (item 1379) Where he stands to take a food out of the left fridge under the cook table, and where his hands go there (CUBBY_REACH): what
 * it's on or the first of it (kitchen/cubbyParts' cubbyPartsOf, shown or not), the door on its side, he at that door's pull's side, out of
 * everywhere it swings (its width and his round from its hinge) and CUBBY_OUT before the doors, or the nearest of CUBBY_TRIES that's clear of
 * what stands on the floor there; facing that door's half; his hand into the cupboard's mouth before it (between its floor and top) and in to
 * it, CUBBY_REACH_IN at the most. What's wanted not shown in it, where the trip's other foods are, or at the back of the half it's kept in
 * (keptSide). Null if the doors aren't to be found, or no stand is clear.
 */
function cubbySpot(scene: THREE.Object3D, frame: THREE.Object3D, food: string) {
  const doors = cubbyDoors(scene), stock = byName(scene, 'StockLeft'), l0 = cubbyLeaf(scene, 0), l1 = cubbyLeaf(scene, 1)
  if (!doors || !stock || !l0 || !l1) return null
  doors.updateWorldMatrix(true, true)
  frame.updateWorldMatrix(true, false)
  // (the cupboard's opening: its floor and its top where the doors' are (the two doors the same))
  const doorBox = CB_BOX.setFromObject(l0)
  const lo = doors.worldToLocal(CB_V.copy(doorBox.min)).y, hi = doors.worldToLocal(new THREE.Vector3().copy(doorBox.max)).y
  // (what's wanted in the doors' frame: the middle of its top. Not shown (half of what's kept in it, the blood cake, the okra, the rice
  // cakes...: the stock shows what there's a model of), where the trip's other foods are; none of them shown, at the back of the floor of
  // the half it's kept in. Its door pulled open and his hand in to it all the same: at first, for those, he stood 2.3 s before it shut
  // (tests/e2e/_fetchshots1379.mjs, outside git: the blood cake and the chicken))
  let item = cubbyItem(stock, doors, food)
  for (const id of CHEF_TRIP.ids) if (!item && id !== food) item = cubbyItem(stock, doors, id)
  item ??= new THREE.Vector3(keptSide(food) * Math.abs(l0.position.x) * 0.5, lo + (hi - lo) * 0.25, -CUBBY_REACH_IN)
  // (stood at the pull's side of the door on its side, clear of everywhere it swings (its width and his round from its hinge); where that's
  // taken up by what stands on the floor, or the door can't open far for it (CUBBY_ROOM), the other door, his hand into the cupboard through
  // it as near to it as its opening lets (one cupboard behind the two: as the owner's placed them, the sacks stand where he'd stand to open
  // the door at its high end, and all that's kept behind it was taken by the other, tests/e2e/_cubbyspot1379.mjs, outside git))
  const room = cubbyRoom(scene), floor = floorPieces(scene, frame), first = item.x < 0 ? 0 : 1
  let spot: THREE.Vector3 | null = null, leaf = first
  for (const l of [first, 1 - first]) {
    if (room[l] < CUBBY_OPEN_LEAST) continue
    const gl = l ? l1 : l0, sdl = gl.position.x < 0 ? -1 : 1, hl = gl.position.x, wl = Math.abs(hl) - 0.006
    for (const [out, along] of CUBBY_TRIES) {
      const z = CUBBY_OUT + out, off = Math.sqrt(Math.max(0, (wl + CUBBY_BODY) ** 2 - z * z))
      const q = frame.worldToLocal(doors.localToWorld(new THREE.Vector3(hl - sdl * (off + along), 0, z)))
      if (floorGap(q, floor.pts, floor.n) >= CUBBY_ROUND) { spot = q; break }
    }
    if (spot) { leaf = l; break }
  }
  if (!spot) return null
  const g = leaf ? l1 : l0, hinge = g.position.x
  // (the cupboard's opening's two ends: at the hinges)
  const x = Math.min(Math.max(item.x, Math.min(hinge, 0) + (leaf ? CUBBY_INSIDE : CUBBY_HINGE_IN)), Math.max(hinge, 0) - (leaf ? CUBBY_HINGE_IN : CUBBY_INSIDE))
  const y = Math.min(Math.max(item.y + CUBBY_OVER, lo + CUBBY_INSIDE), hi - CUBBY_INSIDE)
  const mouthY = Math.min(Math.max(item.y + CUBBY_OVER + 0.06, lo + CUBBY_INSIDE * 2), hi - CUBBY_INSIDE)
  spot.setY(floorAt(spot))
  // (bent the deeper the lower his hand goes in over the floor where he stands)
  const over = mouthY - doors.worldToLocal(frame.localToWorld(CB_V.copy(spot))).y
  const lowK = Math.min(1, Math.max(0, (over - CUBBY_BEND_AT[0]) / (CUBBY_BEND_AT[1] - CUBBY_BEND_AT[0])))
  CUBBY_REACH.bend = CUBBY_BEND[0] + (CUBBY_BEND[1] - CUBBY_BEND[0]) * lowK
  // (facing the middle of that door's half of the opening)
  const face = frame.worldToLocal(doors.localToWorld(new THREE.Vector3(hinge / 2, 0, 0))).setY(spot.y)
  doors.localToWorld(CUBBY_REACH.item.set(x, y, Math.max(item.z, -CUBBY_REACH_IN)))
  doors.localToWorld(CUBBY_REACH.mouth.set(x, mouthY, PULL_OUT + 0.02))
  CUBBY_REACH.leaf = leaf
  CUBBY_REACH.openK = roomK(room[leaf])
  // (his +x hand the pull's if the pull, the door as open as he opens it, is further his +x way than the cupboard's mouth)
  const yaw = Math.atan2(face.x - spot.x, face.z - spot.z), ax = Math.cos(yaw), az = -Math.sin(yaw)
  const p = new THREE.Vector3()
  cubbyPull(scene, leaf, CUBBY_TAKE.open * CUBBY_REACH.openK, p)
  frame.worldToLocal(p)
  const m = frame.worldToLocal(CB_V.copy(CUBBY_REACH.mouth))
  CUBBY_REACH.onRight = (p.x - spot.x) * ax + (p.z - spot.z) * az > (m.x - spot.x) * ax + (m.z - spot.z) * az
  return { spot, face }
}
/** (item 1379) the middle of the top of what in the left fridge's stock (`stock`) shows a food, in its doors' frame; null if nothing does */
function cubbyItem(stock: THREE.Object3D, doors: THREE.Object3D, food: string) {
  for (const re of cubbyPartsOf(food)) {
    const part = stock.children.find((c) => re.test(c.name))
    if (!part) continue
    CB_BOX.setFromObject(part)
    if (!CB_BOX.isEmpty()) return doors.worldToLocal(CB_BOX.getCenter(new THREE.Vector3()).setY(CB_BOX.max.y))
  }
  return null
}
/** (item 1379) which half of the left fridge a food it doesn't show is kept in (-1 the doors' frame's -x, 1 its +x), the same each time */
function keptSide(food: string) {
  let h = 0
  for (let i = 0; i < food.length; i++) h = (h * 31 + food.charCodeAt(i)) | 0
  return h & 1 ? 1 : -1
}
/** the pieces standing on the kitchen floor round the second cook's board (the sacks, the vegetables' basket and crates): their points
 * on the floor, in `frame` (every third of their meshes' points), taken afresh as he sets off (they can be moved in edit mode): x and z
 * by twos, the first `n` of `pts` (kept for the next time, made larger only when there are more). (item 804) Not worked out again when
 * nothing they're made from has changed since the last time (FLOOR_SEEN): the same list */
function floorPieces(scene: THREE.Object3D, frame: THREE.Object3D) {
  frame.updateWorldMatrix(true, false)
  const k = FLOOR_SEEN, fm = worldMark(frame)
  seenStart(k)
  seeRef(k, frame); seeNum(k, fm ?? NaN)
  for (let i = 0; i < FLOOR_PIECES.length; i++) {
    const o = byEdit(scene, FLOOR_PIECES[i])
    seeRef(k, o ?? null)
    if (!o) continue
    o.updateWorldMatrix(true, true)
    seeFloor(o, k)
  }
  if (seenEnd(k) && FLOOR.made && fm !== null) return FLOOR
  const inv = FLOOR_INV.copy(frame.matrixWorld).invert()
  FLOOR.n = 0
  for (let i = 0; i < FLOOR_PIECES.length; i++) {
    const o = byEdit(scene, FLOOR_PIECES[i])
    if (o) floorOf(o, inv)
  }
  FLOOR.made = true
  FLOOR.ver++
  return FLOOR
}
const FLOOR_PIECES = ['produce', 'vegbasket', 'vegcrate', 'vegcrate2']
/**
 * (item 804, the Origin window's list of the garbage: thousands of points pushed onto a list made each time he set off, and gone through
 * again every time whether anything had moved or not) What a list was last worked out from, set against as it's next asked for, in the
 * order it goes through them (`nums` and `refs`, written over as it goes; anything not the same, `same` false): each mesh's world matrix's
 * mark (scene/render/hiddenMatrices' worldMark: made again, it's moved or what it's under has), its shape and its positions (their
 * version). All the same, what was worked out from them is as it was
 */
type Seen = { nums: number[]; refs: unknown[]; n: number; r: number; same: boolean }
const seenOf = (): Seen => ({ nums: [], refs: [], n: 0, r: 0, same: false })
function seenStart(k: Seen) { k.n = 0; k.r = 0; k.same = true }
function seeNum(k: Seen, v: number) {
  if (k.n >= k.nums.length || k.nums[k.n] !== v) { k.same = false; k.nums[k.n] = v }
  k.n++
}
function seeRef(k: Seen, v: unknown) {
  if (k.r >= k.refs.length || k.refs[k.r] !== v) { k.same = false; k.refs[k.r] = v }
  k.r++
}
/** whether all of it was as it was (and no more of it): what's left over from the last time let go */
function seenEnd(k: Seen) {
  const same = k.same && k.n === k.nums.length && k.r === k.refs.length
  k.nums.length = k.n; k.refs.length = k.r
  return same
}
/** a mesh's makings: whether it's taken (`shownOnly`: only those shown, as floorOf takes them), and for each taken its mark, shape and
 * positions, the piece and then what's in it, in turn (the order the points are taken in) */
function seeMeshes(m: THREE.Object3D, k: Seen, shownOnly: boolean) {
  const pos = (m as THREE.Mesh).isMesh && (!shownOnly || m.visible) ? (m as THREE.Mesh).geometry.attributes.position : null
  seeNum(k, pos ? 1 : 0)
  if (pos) {
    seeRef(k, m); seeNum(k, worldMark(m) ?? NaN); seeRef(k, (m as THREE.Mesh).geometry); seeRef(k, pos); seeNum(k, versionOf(pos)); seeNum(k, pos.count)
  }
  const ch = m.children
  for (let i = 0; i < ch.length; i++) seeMeshes(ch[i], k, shownOnly)
}
const seeFloor = (m: THREE.Object3D, k: Seen) => seeMeshes(m, k, true)
const FLOOR_SEEN = seenOf()
/** each mesh's own points (every third of them) kept with its shape, taken again only when its positions aren't the ones they were taken
 * from (another attribute, or written since: its version) */
type OwnPoints = { pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; ver: number; count: number; p: Float64Array }
const OWN_POINTS = new WeakMap<THREE.BufferGeometry, OwnPoints>()
const versionOf = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) =>
  (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data.version : (a as THREE.BufferAttribute).version
/** a shape's every third point (x, y, z by threes), in its own frame */
function ownPoints(geo: THREE.BufferGeometry, pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const ver = versionOf(pos), c = OWN_POINTS.get(geo)
  if (c && c.pos === pos && c.ver === ver && c.count === pos.count) return c.p
  const p = new Float64Array(3 * Math.ceil(pos.count / 3))
  for (let k = 0, j = 0; k < pos.count; k += 3, j += 3) { p[j] = pos.getX(k); p[j + 1] = pos.getY(k); p[j + 2] = pos.getZ(k) }
  OWN_POINTS.set(geo, { pos, ver, count: pos.count, p })
  return p
}
/** the floor's points (x and z by twos, the first `n`), whether they've been worked out yet, and a count of the times they have */
const FLOOR = { pts: new Float64Array(8192), n: 0, made: false, ver: 0 }
const FLOOR_INV = new THREE.Matrix4()
/** the room to put `more` numbers on the end of a kept list (a larger one, what's in it carried over) */
function roomFor(list: { pts: Float64Array; n: number }, more: number) {
  if (list.n + more <= list.pts.length) return
  const bigger = new Float64Array(Math.max(2 * list.pts.length, list.n + more))
  bigger.set(list.pts.subarray(0, list.n))
  list.pts = bigger
}
/** a point put through a mesh's world matrix and then into the frame, by three's own applyMatrix4 (as it was, the same numbers; the
 * engine's own, kept quick by all the scene's use of it, where a function of this file's own, used only as he sets off, was run as the
 * engine first runs anything, every number in it made anew: more garbage than the list it was to spare, tests/e2e/alloc.mjs) */
const FP = new THREE.Vector3()
/** a floor piece's shown meshes' points in the frame `inv` takes them into, x and z onto FLOOR (the piece and then what's in it, in turn: the
 * order its traverse went in) */
function floorOf(m: THREE.Object3D, inv: THREE.Matrix4) {
  const pos = (m as THREE.Mesh).isMesh && m.visible ? (m as THREE.Mesh).geometry.attributes.position : null
  if (pos) {
    const own = ownPoints((m as THREE.Mesh).geometry, pos), w = m.matrixWorld
    roomFor(FLOOR, (own.length / 3) * 2)
    const out = FLOOR.pts
    let n = FLOOR.n
    for (let j = 0; j < own.length; j += 3) {
      FP.set(own[j], own[j + 1], own[j + 2]).applyMatrix4(w).applyMatrix4(inv)
      out[n++] = FP.x; out[n++] = FP.z
    }
    FLOOR.n = n
  }
  const ch = m.children
  for (let i = 0; i < ch.length; i++) floorOf(ch[i], inv)
}
/** how far a place on the floor (`frame`) is from the nearest of those points, the first `n` of `pts` (x and z by twos) (item 804: by the
 * squares, one root at the end: Math.hypot for each of some thousands of points made garbage and a long frame each time he set off,
 * tests/e2e/alloc.mjs) */
function floorGap(p: THREE.Vector3, pts: Float64Array, n: number) {
  let d = Infinity
  for (let i = 0; i < n; i += 2) {
    const dx = pts[i] - p.x, dz = pts[i + 1] - p.z, q = dx * dx + dz * dz
    if (q < d) d = q
  }
  return Math.sqrt(d)
}
/**
 * (item 1379) How far each door of the left fridge under the cook table may swing open (radians, CUBBY_SWING at the most), clear of what
 * stands on the floor before it (FLOOR_PIECES, wherever they've been put): their points as high as the doors' bottom or higher, DOOR_CLEAR
 * off its leaf (hinge to free edge) all the way round. As the owner's placed them, the three sacks stand 0.27 off its doors before the hinge
 * of the one at its low end, and that door swung into them from 1.15 (he opened it 1.4, 80 degrees; clicked open, 1.75), the other clear
 * all the way (tests/e2e/_cubbyspot1379.mjs, outside git). Worked out again only when something it's from has moved (ROOM_SEEN); the
 * cook table's doors open no further, his hand's or clicked open
 */
export const CUBBY_ROOM: [number, number] = [CUBBY_SWING, CUBBY_SWING]
/** how near a door's leaf comes to what's on the floor at the most (its pull stands out 3 cm on its face), and the least a door's to open
 * for his hand to go in through it (else the other's) */
const DOOR_CLEAR = 0.06, CUBBY_OPEN_LEAST = 0.7
const ROOM_SEEN = seenOf()
const ROOM_PTS = { pts: new Float64Array(4096), n: 0 }
const ROOM_INV = new THREE.Matrix4()
let roomMade = false
/** what part of the way he opens a door (CUBBY_TAKE.open of CUBBY_SWING) it may open to `room` */
const roomK = (room: number) => Math.min(1, room / (CUBBY_TAKE.open * CUBBY_SWING))
/** a floor piece's shown meshes' points as high as `lo` or higher and within `reach` of a hinge (at `h0` or `h1` along) in the doors'
 * frame (`inv`), x and z onto ROOM_PTS */
function roomOf(m: THREE.Object3D, inv: THREE.Matrix4, lo: number, h0: number, h1: number, reach: number) {
  const pos = (m as THREE.Mesh).isMesh && m.visible ? (m as THREE.Mesh).geometry.attributes.position : null
  if (pos) {
    const own = ownPoints((m as THREE.Mesh).geometry, pos), w = m.matrixWorld, r2 = reach * reach
    for (let j = 0; j < own.length; j += 3) {
      FP.set(own[j], own[j + 1], own[j + 2]).applyMatrix4(w).applyMatrix4(inv)
      if (FP.y < lo) continue
      const z2 = FP.z * FP.z, d0 = FP.x - h0, d1 = FP.x - h1
      if (d0 * d0 + z2 > r2 && d1 * d1 + z2 > r2) continue
      roomFor(ROOM_PTS, 2)
      ROOM_PTS.pts[ROOM_PTS.n++] = FP.x; ROOM_PTS.pts[ROOM_PTS.n++] = FP.z
    }
  }
  const ch = m.children
  for (let i = 0; i < ch.length; i++) roomOf(ch[i], inv, lo, h0, h1, reach)
}
export function cubbyRoom(scene: THREE.Object3D) {
  const doors = cubbyDoors(scene), l0 = cubbyLeaf(scene, 0), l1 = cubbyLeaf(scene, 1)
  if (!doors || !l0 || !l1) return CUBBY_ROOM
  doors.updateWorldMatrix(true, false)
  const k = ROOM_SEEN, dm = worldMark(doors)
  seenStart(k)
  seeRef(k, doors); seeNum(k, dm ?? NaN); seeNum(k, l0.position.x); seeNum(k, l1.position.x)
  for (let i = 0; i < FLOOR_PIECES.length; i++) {
    const o = byEdit(scene, FLOOR_PIECES[i])
    seeRef(k, o ?? null)
    if (!o) continue
    o.updateWorldMatrix(true, true)
    seeFloor(o, k)
  }
  if (seenEnd(k) && roomMade && dm !== null) return CUBBY_ROOM
  // (the doors' bottom, in their frame: what's lower on the floor they swing over)
  CB_BOX.setFromObject(l0)
  const lo = doors.worldToLocal(CB_V.copy(CB_BOX.min)).y
  const h0 = l0.position.x, h1 = l1.position.x
  ROOM_INV.copy(doors.matrixWorld).invert()
  ROOM_PTS.n = 0
  for (let i = 0; i < FLOOR_PIECES.length; i++) {
    const o = byEdit(scene, FLOOR_PIECES[i])
    if (o) roomOf(o, ROOM_INV, lo, h0, h1, Math.max(Math.abs(h0), Math.abs(h1)) + DOOR_CLEAR)
  }
  for (let leaf = 0; leaf < 2; leaf++) {
    const hinge = leaf ? h1 : h0
    CUBBY_ROOM[leaf] = doorRoom(ROOM_PTS.pts, ROOM_PTS.n, hinge, hinge < 0 ? -1 : 1, Math.abs(hinge) - 0.006, CUBBY_SWING, DOOR_CLEAR)
  }
  roomMade = true
  return CUBBY_ROOM
}
/** a piece's middle on the floor kept from (its points' farthest round it, squared) and its rim's height, in the frame `inv` takes them into:
 * all its meshes', shown or not (sackSpot's measure) */
const ROUND = { r2: 0, top: -Infinity }
function roundOf(m: THREE.Object3D, inv: THREE.Matrix4, cx: number, cz: number) {
  const pos = (m as THREE.Mesh).isMesh ? (m as THREE.Mesh).geometry.attributes.position : null
  if (pos) {
    const own = ownPoints((m as THREE.Mesh).geometry, pos), w = m.matrixWorld
    for (let j = 0; j < own.length; j += 3) {
      FP.set(own[j], own[j + 1], own[j + 2]).applyMatrix4(w).applyMatrix4(inv)
      const dx = FP.x - cx, dz = FP.z - cz, q = dx * dx + dz * dz
      if (q > ROUND.r2) ROUND.r2 = q
      ROUND.top = Math.max(ROUND.top, FP.y)
    }
  }
  const ch = m.children
  for (let i = 0; i < ch.length; i++) roundOf(ch[i], inv, cx, cz)
}
/** each piece's round and rim as last worked out, with what they were worked out from (its meshes, the frame, the middle): the same, not
 * worked out again */
type Round = { seen: Seen; r2: number; top: number; made: boolean }
const ROUNDS = new WeakMap<THREE.Object3D, Round>()
function roundKept(g: THREE.Object3D, frame: THREE.Object3D, inv: THREE.Matrix4, cx: number, cz: number) {
  let e = ROUNDS.get(g)
  if (!e) ROUNDS.set(g, (e = { seen: seenOf(), r2: 0, top: -Infinity, made: false }))
  const k = e.seen, fm = worldMark(frame)
  seenStart(k)
  seeRef(k, frame); seeNum(k, fm ?? NaN); seeNum(k, cx); seeNum(k, cz)
  seeMeshes(g, k, false)
  if (seenEnd(k) && e.made && fm !== null) return e
  ROUND.r2 = 0; ROUND.top = -Infinity
  roundOf(g, inv, cx, cz)
  e.r2 = ROUND.r2; e.top = ROUND.top; e.made = true
  return e
}
/** (sackSpot) what's left of the floor's points once those of what he takes out of are put aside, and what it was left from (the floor's
 * points as they were worked out that time, the middle and round put aside): the same, as it was */
const FLOOR_KEPT = { pts: new Float64Array(8192), n: 0, ver: -1, cx: NaN, cz: NaN, r: NaN }
/** the sack's mouth he reaches into and the way across it (Roasting's frame; set as he sets off, read by his walk while he takes it out),
 * how far apart his hands go in it, and his hands there (the world: StaffFigure's handsAt) */
export const SACK_MOUTH = new THREE.Vector3()
export const SACK_ACROSS = new THREE.Vector3()
/** (item 1834) what's heaped in the open sacks, the crates and the basket as he set off, and their mouths (Roasting's frame); and how high his hands are as he
 * comes up to the one he takes out of, this much over it and what he reaches over to it */
export const SACK_HEAP: Lump[] = []
export const SACK_MOUTHS: Mouth[] = []
export const SACK_OVER = { y: 0 }
const SACK_COME_OVER = 0.1
export const SACK_HAND_GAP = 0.075
/** how far he bends over it at the deepest (half way through taking them out) */
export const SACK_LEAN = 0.5
/** (item 1036) his face's front as he stands (Roasting's frame: how far up from his feet, how far out before him), and how far over the top
 * of what he's bent over it keeps: bent at the waist (StaffFigure's LEAN_WAIST) his head goes forward and down, and bent SACK_LEAN over the
 * tall sack (the sweet potatoes', its rim 1.02 up) his face would be 11 cm down in its mouth */
const FACE_UP = 1.28, FACE_OUT = 0.5, FACE_OVER = 0.03
/** how far he bends over what he's taking out of this time (set as he sets off for it: SACK_LEAN, or as far as keeps his face over it) */
export const SACK_BEND = { v: SACK_LEAN }
/** how far he can bend with his face kept over a top `top` up from his feet: FACE_UP cos a - FACE_OUT sin a over it (the lean turns him
 * about his feet and draws him back level, so his face goes down as it goes out) */
function bendOver(top: number) {
  const r = Math.hypot(FACE_UP, FACE_OUT), c = (top + FACE_OVER) / r
  if (c >= 1) return 0
  return Math.max(0, Math.min(SACK_LEAN, Math.acos(Math.max(-1, c)) - Math.atan2(FACE_OUT, FACE_UP)))
}
export const SACK_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }
/** what he's taken out lifted up out of the sack (item 516): from this far through taking them out his hands come up over its rim and in
 * close before his chest (how far before him and how far over the mouth), and so they stay till he's walked this far away from it; held
 * out to carry at once, his hands were in the sack's side as he turned from it */
export const SACK_LIFT_AT = 0.45
const SACK_LIFT_OUT = 0.35
const SACK_LIFT_UP = 0.12
/** (item 1831, the owner's 「蔬果區…請做得飽滿一些」) and no higher than this up from his feet, as they are before his chest on the way there: over a sack heaped full, his hands went up into his
 * chin (their tops 6 cm under it here; they're clear of the heap's top as he's drawn them in toward him by then) */
export const SACK_LIFT_MOST = 0.94
export const SACK_CLEAR_WALK = 0.4
/** how far from the end of his way he turns to what's next there (Roasting's frame) */
export const ARRIVE_TURN = 0.5
const SACK_FWD = new THREE.Vector3(), SACK_SIDE = new THREE.Vector3()
/** his hands held up before him over the sack's mouth's height (Roasting's frame: his own place and turn) */
export function sackLift(o: THREE.Object3D) {
  if (!o.parent) return
  SACK_FWD.set(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y))
  SACK_SIDE.set(SACK_FWD.z, 0, -SACK_FWD.x)
  for (const [h, s] of [[SACK_HANDS.left, 1], [SACK_HANDS.right, -1]] as const) {
    h.copy(o.position).addScaledVector(SACK_FWD, SACK_LIFT_OUT).addScaledVector(SACK_SIDE, s * SACK_HAND_GAP).setY(Math.min(SACK_MOUTH.y + SACK_LIFT_UP, o.position.y + SACK_LIFT_MOST))
    o.parent.localToWorld(h)
  }
  o.userData.handsAt = SACK_HANDS
}
/** a piece on the floor's middle, its round and its rim's height (Roasting's frame) */
type OnFloor = { c: THREE.Vector3; r: number; top: number }
/** (item 1379) the room-temperature corner's crates and basket (game/kitchen/chefFlow's binOf) as they're known to edit mode (Decor's), the
 * ones a sack behind them is reached over from, and how far up a crate the top of what's in it is (of its foot to its sides' tops) */
const FLOOR_OF: Record<string, string> = { VegBasket: 'vegbasket', VegCrate: 'vegcrate', VegCrate2: 'vegcrate2' }
const FRONT_PIECES = ['vegbasket', 'vegcrate2', 'vegcrate']
/** (item 1379) reached over the one before it, how far out of a sack's middle toward him his hands go into it (of its round) */
const SACK_OVER_IN = 0.72
const CRATE_RIM = 0.85
/**
 * Where he stands to take what keeps at room temperature out (item 516; item 1379: out of the one it's in, game/kitchen/chefFlow's binOf):
 * its own sack (KitchenStores' produce-sack-0..2; that one emptied and put away, the nearest), or the crate or the basket its kind's in
 * (Decor's vegcrate, vegcrate2, vegbasket), his middle SACK_STAND off its round toward him, facing it, bent over it (SACK_BEND), his hands
 * into its mouth (SACK_MOUTH). Off the whole row's box toward him he stood by the board a metre and more from any of them and took them out of
 * the air (item 1036: by the sack, turned to the basket at his other hand, he stood in the sack). A sack walled in by the others and the
 * crates and the basket before it (the owner's places, item 524) he reaches into over the one before it, stood off that.
 */
function sackSpot(scene: THREE.Object3D, frame: THREE.Object3D, home: THREE.Vector3, food: string) {
  /** what's heaped in one of them (kitchen/KitchenStores), all of it or the ones of one food, and how high its rim is (this frame) */
  const heapOf = (p: THREE.Object3D | null | undefined) => {
    type Has = { heap?: (food?: string) => Lump[]; rim?: () => number }
    let has: Has = {}
    p?.traverse((o) => { if (!has.heap && o.userData.heap) has = o.userData as Has })
    const here = (l: Lump) => { FP.set(l.x, l.y, l.z).applyMatrix4(inv); return { ...l, x: FP.x, y: FP.y, z: FP.z } }
    return { of: (food?: string) => (has.heap?.(food) ?? []).map(here), rim: has.rim ? FP.set(0, has.rim(), 0).applyMatrix4(inv).y : -Infinity }
  }
  frame.updateWorldMatrix(true, false)
  const inv = frame.matrixWorld.clone().invert()
  /** a piece's middle on the floor, its round and its rim's height (this frame), from its points */
  const measure = (g: THREE.Object3D, c: THREE.Vector3) => {
    g.updateWorldMatrix(true, true)
    const e = roundKept(g, frame, inv, c.x, c.z)
    return { c, r: Math.sqrt(e.r2), top: e.top }
  }
  // (item 1379: out of the one it's in (game/kitchen/chefFlow's binOf): its own sack, or the crate or the basket its kind's in. Before, the
  // potatoes' kind came out of the open sack nearest his place and all the rest out of the basket: the corn, the tomatoes, the aubergines,
  // the peppers and the burdock out of the basket, which has none of them, and the potatoes out of the onions' sack)
  const bin = binOf(food), sackAt = bin?.startsWith('sack') ? +bin.slice(4) : -1
  let best: (OnFloor & { d: number; g: THREE.Object3D }) | null = null
  for (let i = 0; i < 3; i++) {
    const g = byName(scene, `produce-sack-${i}`)
    if (!g || !g.visible) continue
    const m = measure(g, g.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv))
    // (its own sack first; that one emptied and put away, the nearest)
    const d = i === sackAt ? -1 : Math.hypot(home.x - m.c.x, home.z - m.c.z)
    if (m.r > 0 && (!best || d < best.d)) best = { ...m, d, g }
  }
  /** a crate or the basket: its middle (its box's: the basket's handle over it) and round, stood off by; what's in it, its round a little in
   * from its sides and its top `rim` of the way up from its foot (the basket's under its handle's top, a crate's under its sides' tops) */
  const onFloor = (id: string, rim: number) => {
    const p = byEdit(scene, id)
    if (!p) return null
    const wb = new THREE.Box3().setFromObject(p)
    const m = measure(p, wb.getCenter(new THREE.Vector3()).applyMatrix4(inv).setY(0))
    const lo = new THREE.Vector3(0, wb.min.y, 0).applyMatrix4(inv).y
    return { from: m, into: { c: m.c, r: m.r * 0.8, top: lo + (m.top - lo) * rim } }
  }
  let into: OnFloor | null = best, from: OnFloor | null = best, reachOver: string | null = null
  const crate = bin && sackAt < 0 ? onFloor(FLOOR_OF[bin] ?? 'vegbasket', bin === 'VegBasket' ? 0.62 : CRATE_RIM) : null
  if (crate) { into = crate.into; from = crate.from }
  if (!into || !from) return null
  // (straight off it toward his place, or turned round it a little either way till he's clear of the rest beside it (its own points left
  // out: he's its round off it); none clear, the clearest)
  const all = floorPieces(scene, frame)
  const standOff = (f: OnFloor) => {
    const out = new THREE.Vector3(home.x - f.c.x, 0, home.z - f.c.z)
    if (out.lengthSq() < 1e-6) out.set(1, 0, 0)
    out.normalize()
    // (put aside again only when the floor's points or what's put aside isn't as it was the last time)
    if (FLOOR_KEPT.ver !== all.ver || FLOOR_KEPT.cx !== f.c.x || FLOOR_KEPT.cz !== f.c.z || FLOOR_KEPT.r !== f.r) {
      const keep2 = (f.r + 0.02) ** 2
      FLOOR_KEPT.n = 0
      roomFor(FLOOR_KEPT, all.n)
      const pts = FLOOR_KEPT.pts
      let n = 0
      for (let i = 0; i < all.n; i += 2) {
        const dx = all.pts[i] - f.c.x, dz = all.pts[i + 1] - f.c.z
        if (dx * dx + dz * dz > keep2) { pts[n++] = all.pts[i]; pts[n++] = all.pts[i + 1] }
      }
      FLOOR_KEPT.n = n; FLOOR_KEPT.ver = all.ver; FLOOR_KEPT.cx = f.c.x; FLOOR_KEPT.cz = f.c.z; FLOOR_KEPT.r = f.r
    }
    const floor = FLOOR_KEPT.pts, left = FLOOR_KEPT.n
    const at = (a: number) => f.c.clone().addScaledVector(out.clone().applyAxisAngle(UP_AXIS, a), f.r + SACK_STAND)
    const turns = [0, 0.26, -0.26, 0.52, -0.52, 0.79, -0.79], gaps = turns.map((a) => floorGap(at(a), floor, left))
    const clear = gaps.findIndex((g) => g >= SACK_STAND - 0.005)
    out.applyAxisAngle(UP_AXIS, turns[clear >= 0 ? clear : gaps.indexOf(Math.max(...gaps))])
    return { spot: clearOfTable(f.c.clone().addScaledVector(out, f.r + SACK_STAND), frame, scene), out, clear: clear >= 0 }
  }
  let stand = standOff(from)
  // (item 1379: its own sack walled in by the others, the crates and the basket before it (the owner's places, item 524): stood off the one
  // before it on his side, bent over that, his hands over it into the sack's mouth)
  if (!stand.clear && sackAt >= 0) {
    const ahead = from.c.clone().add(new THREE.Vector3(home.x - from.c.x, 0, home.z - from.c.z).setLength(from.r + 0.25))
    let front: OnFloor | null = null, which = '', near = Infinity
    for (const id of FRONT_PIECES) {
      const p = onFloor(id, 1)
      if (!p) continue
      const d = Math.hypot(p.from.c.x - ahead.x, p.from.c.z - ahead.z) - p.from.r
      if (d < near) { near = d; front = p.from; which = id }
    }
    if (front) { from = front; stand = standOff(front); reachOver = which }
  }
  const spot = stand.spot
  // (his hands into its mouth a hand's breadth in from the rim on his side, a little under it, where the top of what's in it is; across it,
  // the way his shoulders go; reached over the one before it, just in over its rim on his side: into its middle his hands went 1.06 m out
  // from his)
  const toMe = new THREE.Vector3(spot.x - into.c.x, 0, spot.z - into.c.z)
  if (toMe.lengthSq() < 1e-6) toMe.copy(stand.out)
  toMe.normalize()
  SACK_MOUTH.copy(into.c).addScaledVector(toMe, into.r * (reachOver ? SACK_OVER_IN : 0.35)).setY(into.top - 0.05)
  SACK_ACROSS.set(-toMe.z, 0, toMe.x)
  // (item 1834: his two hands on one of what he's after that lies on top there (game/kitchen/sackTake; none of it to be seen: the nearest of the rest).
  // At a sack's rim they were over a full heap and touched nothing, and went through the cloth of one nearly out)
  const heap = heapOf(crate ? byEdit(scene, FLOOR_OF[bin!] ?? 'vegbasket') : best!.g), mine = heap.of(food), heaped = heap.of()
  const hold = takeHold(heaped, mine.length ? mine : heaped, spot, SACK_ACROSS, SACK_HAND_GAP)
  if (hold) SACK_MOUTH.set(hold.x, hold.y, hold.z)
  // (and what's in his way there: its rim and the rest in it, and those of the one he reaches over; and, as he turns away with it, those of all the others)
  SACK_HEAP.length = 0
  SACK_MOUTHS.length = 0
  const inWay = (p: THREE.Object3D | null | undefined, of: { c: THREE.Vector3; r: number } | undefined, has = heapOf(p)) => {
    if (!p || !of || !Number.isFinite(has.rim)) return
    SACK_HEAP.push(...has.of())
    SACK_MOUTHS.push({ x: of.c.x, z: of.c.z, r: of.r, top: has.rim })
  }
  const its = crate ? byEdit(scene, FLOOR_OF[bin!] ?? 'vegbasket') : best!.g, over = reachOver ? byEdit(scene, reachOver) : null
  inWay(its, crate ? crate.from : into, heap)
  if (over) inWay(over, from)
  spot.setY(floorAt(spot))
  SACK_OVER.y = Math.max(SACK_MOUTH.y, ...SACK_MOUTHS.map((m) => m.top), ...SACK_HEAP.map((l) => l.y + l.tall)) + SACK_COME_OVER
  for (let i = 0; i < 3; i++) {
    const g = byName(scene, `produce-sack-${i}`)
    if (g && g.visible && g !== its) inWay(g, measure(g, g.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv)))
  }
  for (const id of FRONT_PIECES) { const p = byEdit(scene, id); if (p !== its && p !== over) inWay(p, onFloor(id, 1)?.from) }
  SACK_BEND.v = bendOver(from.top - spot.y)
  return { spot, face: into.c.clone().setY(spot.y) }
}
/** the warming counter's front (Decor's Warmer: its own +z the kitchen's side) across from a piece on it, a step out (the chef's frame); null
 * if it's not on it */
function warmerFront(scene: THREE.Object3D, piece: THREE.Object3D, frame: THREE.Object3D, id: string) {
  const w = byEdit(scene, id)
  // (the counter's own frame: the turned group in it)
  let f: THREE.Object3D | undefined
  w?.traverse((o) => { if (!f && o !== w && Math.abs(o.rotation.y) > 1e-3) f = o })
  if (!w || !f) return null
  f.updateWorldMatrix(true, true)
  const inv = f.matrixWorld.clone().invert(), b = new THREE.Box3(), v = new THREE.Vector3()
  w.traverse((m) => {
    const mesh = m as THREE.Mesh
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return
    const pos = mesh.geometry.attributes.position, m4 = inv.clone().multiply(mesh.matrixWorld)
    for (let i = 0; i < pos.count; i += 4) b.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(m4))
  })
  if (b.isEmpty()) return null
  const at = f.worldToLocal(new THREE.Box3().setFromObject(piece).getCenter(new THREE.Vector3()))
  if (at.x < b.min.x || at.x > b.max.x || at.z < b.min.z || at.z > b.max.z) return null
  const spot = f.localToWorld(new THREE.Vector3(at.x, 0, b.max.z + 0.4))
  return frame.worldToLocal(spot)
}
/** the chef's way from his place by the board to a spot (Roasting's frame): round all that stands on the kitchen floor (GuestBar3D's route)
 * from where he stands (item 516: it first went straight back off his place onto the aisle's line (WALK_LAY), as out of a notch, where his
 * place once was; from the board that point is between the onions' sack and the vegetables' basket, and every trip he made went through
 * them, his hands in the sacks) */
export function chefWay(home: THREE.Vector3, to: THREE.Vector3) {
  const across = KITCHEN_ROUTE.route ? KITCHEN_ROUTE.route(toBar(home), toBar(to)) : null
  const mid = across ? across.slice(1, -1).map(fromBar).map((v) => v.setY(floorAt(v))) : []
  return [home.clone(), ...mid, to.clone()]
}
/** (item 1975) one of the kitchen's two on their way over to the other's place (CrewWalk's changeOver): where to, the way there and how far along it */
export type Over = { to: THREE.Vector3; way: THREE.Vector3[]; len: number; gone: number }
/**
 * (item 1975) their way over as it is now: `was` it a moment ago (null: not on their way), `stands` the place they've come to last, `at` the one that's theirs now, `pos` where they are.
 * Null, stood at it. Called back halfway over (the second cook gone home the moment he'd come back from his break), back from where they've got to: taken as never gone, the third cook was
 * at the board the next frame, four metres off
 */
export function overFrom(was: Over | null, stands: THREE.Vector3, at: THREE.Vector3, pos: THREE.Vector3): Over | null {
  if (!was && stands.distanceToSquared(at) < 1e-6) return null
  if (was?.to === at) return was
  const way = chefWay(pos.clone(), at)
  return { to: at, way, len: pathLength(way), gone: 0 }
}
/** how long sitting down onto a seat (or getting up off it) takes (the shop's seconds), and how high over the straight way up they step */
export const SIT_S = 0.7
export const SIT_HOP = 0.08
/** (item 1409) where whoever has a seat at the counter stands before they're up on it and once they're down off it (the bar's units, along the till and
 * back from it): by the stool, at its open side, up on the kitchen's floor (behind it as well, they stood in its back legs); and, down off the stool, aside
 * by the takeaways' table, for the one in the chair to go by. The chair (item 1546, the owner's 「老闆上椅子的時候有點怪」; item 1413): beside it on its
 * left, behind the low stool's corner as it's tucked in, clear of the chair's back leg and of the takeaways' barrel (game/staff/counterCrew's CHAIR_SIDE,
 * from its seat's mark: the two the same place). Behind it, as it was, they stood in its kumiko back, and got up onto it through it */
const COUNTER_STAND: Record<CounterSeat | 'aside', readonly [number, number]> = { chair: [-0.536, 0.033], stool: [-1.05, -0.2], aside: [-0.88, 0.47] }
/** (item 1646) the owner's own place by the chair: this much further back along the way in behind the low stool than its cashiers' (the bar's units).
 * Come up to theirs facing the chair, his hands drawn in before his belly went 2.6 cm into its back leg and his head 0.7 into its back post (round as he
 * is, his front's further out than theirs; tests/e2e/_trips1476.mjs outside git, 12-13) */
const OWNER_CHAIR_BACK = 0.025
/** where whoever's at the counter's `seat` stands by it; `owner`, the owner (his own place by the chair) */
export function counterStand(seat: CounterSeat | 'aside', owner = false) {
  const c0 = GRILL_COUNTERS[0], [x, z] = COUNTER_STAND[seat], back = owner && seat === 'chair' ? OWNER_CHAIR_BACK : 0
  const v = toGrillScene(c0.at.clone().addScaledVector(c0.along, roomEnd(c0) + TILL.along + x - back).addScaledVector(c0.lay, TILL.lay + TILL.D / 2 + 0.5 + z))
  return v.setY(floorAt(v))
}
/** (item 1393: each at their own place (handover's Placed), one on their way home still at the place they're leaving while the next comes in to it) */
export function crewPlaces(crew: CrewAt[]) {
  const c0 = GRILL_COUNTERS[0]
  const counter = COUNTER_SEATS.map((s) => ({ at: counterStand(s), yaw: Math.atan2(-c0.lay.x, -c0.lay.z) }))
  const spots: Record<Role, { at: THREE.Vector3; yaw: number }[]> = {
    // (at the big chopping board: the fire's the owner's)
    chef: [{ at: BOARD_COOK_AT, yaw: BOARD_COOK_YAW }],
    sous: [{ at: SOUS_AT, yaw: KITCHEN_YAW }],
    // (the stocker's GuestBar3D's: by the drinks' crates, carrying them to the fridges; drawn here too they stood in the rice tub)
    stock: [],
    cashier: counter,
    // (item 1549: the manager at the counter's places with its cashiers, the stool his beside one: handover's places for the two of them together)
    manager: counter,
    // (the servers are on the floor with the customers, and walk: GuestBar3D draws them; item 2029: the part-timers with them)
    server: [],
    part: [],
  }
  return crew.flatMap((m) => {
    const spot = spots[m.role][m.place]
    // (the first cashier sits on the till's chair: GuestBar3D's Register marks its seat; the second on the low stool by the tablet, item 1409; the
    // manager on the stool beside a cashier, in the chair alone, item 1549)
    const seat = atCounter(m.role) ? (m.place === 0 ? 'cashier-seat' : 'helper-seat') : undefined
    return spot ? [{ m, ...spot, way: crewWayOut(m.role, spot.at, m.place), seat }] : []
  })
}
