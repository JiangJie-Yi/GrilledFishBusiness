// (item 1999, the owner's 「…若老闆不在再由倉儲，然後最後是倉儲搬進儲藏室。」) One of the shop's own seeing to what's by the front door: the stock keeper (guestbar/stocker), or the owner while there's none in, and
// with him before the doors open (guestbar/boxRound); and a part-timer (item 2029: guestbar/partPort), who's asked for no name. Out through the door to sign for it if it's him the driver's asked; to a stack, down to it, a hold on it and up with it; in along the
// aisles to the stock room and down before the back door there, in the stock from then; out again for the next, and home once there's none left for him. Where he is, which way he faces and
// where his hands are, worked out here in the room floor's frame (guestbar/delivery's); his figure's put there by whoever moves it. No React.
import * as THREE from 'three'
import { signerSays } from '@/data/deliveryText'
import type { Lang } from '@/data/i18n'
import type { BoxKind } from '@/game/stock/deliveries'
import { nextStack, SIGN_WAIT, whoCarries, whoSigns, type Porter } from '@/game/stock/doorStack'
import { smooth } from '@/game/stock/vanRun'
import { GATE_TURNS, gateStood } from '@/game/staff/gateTurn'
import { ON_WAY, SHOP, STAFF_TALK } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { CARRIED, STORE_PASS, STORE_STATE } from '@/shops/grill/bar'
import { boxDown } from '@/shops/grill/sounds/vanSound'
import { COMMUTERS, turnToward } from '@/shops/grill/staff/commuteWalk'
import { SHOP_ME } from '@/game/world/doorHands'
import { leaveDoor, newPin, notBack, workingDoor, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { boxIn, goodsSaid, ON_ORDER } from '@/shops/grill/stock/onOrder'
import { byFront, comersIn, comingOut, holdAt, newWalk, offHisFeet, stoodAt, stoodBy, walkedAll, walkOn, type Hold, type Walk } from './courierWalk'
import { aisleTurn } from './aisleTurn'
import { BEFORE, carryPose, COL, COL_YAW, colX, DOOR, dropFloor, footOf, gripAt, handsNow, heightOf, heldKeys, IN_BY, keepFloor, layStack, leftOut, MEET, onStand, onStep, oneInside, slotsFor, standMine, stepMine, TO_SHOP, upKeys, type Pose, type Way } from './doorBoxes'
import { STONE_CANDLE } from './candleParts'
import { DOOR_BOUND } from './shopFront'
import { BOX } from './vanModel'
import { customersFirst, DOOR_ASK, driverOut, laneOthers, SIGNING, VAN_NOW } from './vanNow'
import { LANE_TAKEN, ownerInLane } from './walking'
import { BACK_LEAF, YARD_PLACE } from './yardPlace'

/** his pace (the floor's units a second), with boxes in his arms and without; before the doors open, brisker: it's to be in by then */
const PACE = { loaded: 2.1, empty: 2.6 } as const, HASTE = 1.2
/** how long it takes him (s): down to a stack, a hold on it, up with it; put down, and up again */
const TAKES = { down: 0.3, hold: 0.16, up: 0.5, set: 0.62, rise: 0.22 } as const
/** how a stack's held: how far before his middle, how high its foot is over the ground (a tall one lower), and how far its edges are kept over a step he's coming up to: the owner, rounder,
 * further out */
const ARM: Readonly<Record<Porter, { out: number; up: number; tall: number }>> = { stock: { out: 0.296, up: 0.17, tall: 0.1 }, owner: { out: 0.37, up: 0.2, tall: 0.13 }, part: { out: 0.296, up: 0.17, tall: 0.1 } }
const OVER = 0.035
/** the longest he waits (s): at the front door for those coming the other way, by the counter's end for whoever's in there before him and for anyone else coming out along the aisle, before
 * the stock room for its lane; out there for the other of them to be by, or in the aisle for him to be stood out of the way; and (`one`) till the doorway's his way */
const WAITS = { door: 9, one: 10, by: 28, aisle: 5, lane: 9, out: 22 } as const
/** in by the counter's end (the floor's x and z), out of the way of those coming out along the first aisle; past there one of them at a time */
const LET_BY = { x: 0.66, z: 2.2, i: 7.6 } as const, INSIDE_Z = 1.76, OUT_Z = 2.45
/** ... and where one just out of the kitchen lets one coming in with his arms full by, who may be to stand there himself: a body's width back, in the mouth of the bar's gate (item 2029: with three of
 * them at it, two stood on the one spot) */
const GATE_MOUTH = { x: 0.34, z: 2.26 } as const
/** ... LET_BY's in the way out of that gate: from how near it, on his way to stand there, and how far on from it again it's his (the floor's units); how far short of the gate's line he's stood (m) */
const IN_MOUTH = { near: 0.7, off: 0.25, to: 0.75 } as const
/** out on the steps (the floor's z), the ground before the stacks somebody's yet: to one side of them, the way in and whoever signs left room, till it's his */
const OFF = { from: 4.1, x: 1.32, z: 5.12, next: 0.44 } as const
/** the owner on his way out to them, how far short of IN_BY (the floor's units) he's by the bar's gate, clear of whoever goes by there; and from how far the stock keeper lets him out before him */
export const GATE = { short: 0.72, from: 1.9 } as const
/** (item 2029) those who come out by it: the owner and a part-timer, from the kitchen; the stock keeper's out of the stock room */
const byGate = (who: Porter) => who !== 'stock'
/** the stock keeper come to work along the pavement, a stack of it to go in with him: how far in from the ground's end he's first seen, how fast he comes, and where he waits, short of the ground
 * before the stacks */
const COMES = { in: 0.05, pace: 1.7, x: 1.78 } as const
/** the last of his way faced square to where he's going */
const SQUARE = 0.45

type Load = { key: string; id: number; place: number; boxes: number[]; kinds: BoxKind[]; slots: number[]; h: number; from: number; up: boolean }
export type PortTrip = {
  who: Porter; id: string; phase: 'walk' | 'wait' | 'sign' | 'take' | 'set' | 'home'; aim: 'meet' | 'stack' | 'store' | 'home'
  t: number; did: Set<string>; walk: Walk | null
  /** how far along the way in each point of that is */
  ks: number[]
  /** where he is (the floor's frame), how far along the way in, which way he faces; his own place to go back to; how high he stands (by whoever moves him) */
  at: THREE.Vector3; i: number; yaw: number; home: { p: THREE.Vector3; i: number } | null; lift: number
  load: Load | null; spot: number
  /** what his figure's at: his hands on the stack (the world's), the pen in his right; bent down, bowing; walking */
  hands: { left: THREE.Vector3; right: THREE.Vector3; arm: number } | null; pen: THREE.Vector3 | null
  stoop: boolean; nod: number; walking: boolean
  /** (item 2026) at the front door: slid open by his own hand (shoved along with what's in his arms, if they're full), left open while there's more out there for him, shut after him with the last of it;
   * and what holds his hand to it (staff/doorRun's doorHands: by whoever moves his figure, once it's where he is) */
  front: DoorWalk | null; pin: ReturnType<typeof newPin>
}
const DOOR_HOW: How = { hands: 'free' }
const TRIPS = new Map<Porter, PortTrip>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __porters: TRIPS })
const twoHands = () => ({ left: new THREE.Vector3(), right: new THREE.Vector3(), arm: 0.5 })
const HANDS: Readonly<Record<Porter, ReturnType<typeof twoHands>>> = { stock: twoHands(), owner: twoHands(), part: twoHands() }
const OUT = new THREE.Vector3(), P = new THREE.Vector3(), LIFT: Record<Porter, number> = { stock: 0, owner: 0, part: 0 }
const IN_ARMS: Pose = { x: 0, y: 0, z: 0, yaw: 0 }, THERE: Pose = { x: 0, y: 0, z: 0, yaw: 0 }, NOW: Pose = { x: 0, y: 0, z: 0, yaw: 0 }
export const langNow = (): Lang => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }
/** the driver's asked him, and hasn't had it signed yet */
const asked = (who: Porter) => { const a = SIGNING.ask; return a && a.who === who && !a.done ? a : null }
/** who carries just now, those in somebody's arms, or about to be, counted too */
const carriers = () => whoCarries(handsNow(), leftOut(), SHOP.open, DOOR.held.size)

/** whether there's anything of it for him just now: his name to be put, or a stack to be carried in (`inside`: he'd set out from in by the stock room, not from the kitchen) */
export function portWanted(who: Porter, inside = !byGate(who)): boolean {
  if (!DOOR.scene) return false
  // (nor set out for one with the owner out to the stone lantern, before them: once he's home. Item 2029: he and a part-timer went out of the same gate and through the same door)
  if (who !== 'owner' && !TRIPS.has(who) && STONE_CANDLE.round !== 'none' && !asked(who)) return false
  // (from in there not along the aisle against one coming in along it with their arms full, for a stack or to sign (he walked through the owner on his way in with one), nor with one stood by the
  // counter's end with his, next in: item 2029, a part-timer carrying too)
  if (inside && (oneInside() || [...TRIPS.values()].some(nextIn))) return false
  return !!asked(who) || (leftOut() > 0 && carriers().includes(who) && !!nextStack(ON_ORDER.orders.list, heldKeys(), upKeys()))
}
/** somebody's at it just now: the owner's not off to the stone lantern meanwhile, unless it won't wait */
export const carrying = () => TRIPS.size > 0
const nextIn = (o: PortTrip) => o.aim === 'store' && o.did.has('by') && o.at.z > INSIDE_Z
/** ... or to be: at the stacks taking his up, or on his way in with it */
const comesNext = (o: PortTrip) => o.phase === 'take' || (o.aim === 'store' && o.at.z > INSIDE_Z)
/** the driver's bringing it to the door just now, and it'll be the stock keeper's to sign for, were he free: nobody at the till, the owner at his fire */
const signsNext = () => VAN_NOW.bringing && whoSigns({ ...handsNow(), stock: { ...DOOR.stock, free: true } }, SIGN_WAIT.manager) === 'stock'
/** the same, and only somebody else in the way of it just now: he stays by for it, nothing else begun meanwhile (a fridge filled first, he was at it in the owner's way with the stacks stood out
 * there; or, of an evening, as the driver's board was held out, and he drove off with the slip left on the boxes) */
export const portSoon = (who: Porter) => !!DOOR.scene && (!!asked(who) || carriers().includes(who) || (who === 'stock' && signsNext()))
/** the stock keeper come to work, the doors not open yet and what a van's brought stood there signed for: up to it along the pavement, and a stack of it in with him; null with none for him.
 * `home`: his own place in there */
export function portAsHeComes(id: string, home: PortTrip['home']): PortTrip | null {
  const sc = DOOR.scene, g = YARD_PLACE.ground
  if (!sc?.way() || !g || SHOP.open || !leftOut() || !nextStack(ON_ORDER.orders.list, heldKeys(), upKeys())) return null
  DOOR.stock = { in: true, rest: false, free: true }; DOOR.stockAt = performance.now()
  const T = newPort('stock', id, new THREE.Vector3(g[2] - COMES.in, 0, COL.stand), -Math.PI / 2, MEET.signer.i, home)
  if (T.walk) T.walk.top = COMES.pace
  return T
}
/** he sets out from `at` (the floor's frame), `i` along the way in */
export function newPort(who: Porter, id: string, at: THREE.Vector3, yaw: number, i: number, home: PortTrip['home']): PortTrip {
  const T: PortTrip = { who, id, phase: 'home', aim: 'home', t: 0, did: new Set(), walk: null, ks: [], at: at.clone().setY(0), i, yaw, home, lift: 0, load: null, spot: -1, hands: null, pen: null, stoop: false, nod: 0, walking: false, front: null, pin: newPin() }
  TRIPS.set(who, T)
  aimNext(T)
  return T
}
/** the stack he has, or was on his way to, left for whoever's next */
const letGoOf = (T: PortTrip) => { if (T.load) DOOR.held.delete(T.load.key); T.load = null }
/** he's off it, wherever he is: what he had in his arms back by the door */
export function endPort(T: PortTrip, o?: THREE.Object3D | null) {
  letGoOf(T)
  leaveDoor(T.front); T.front = null
  notBack('front', o)
  dropFloor(T.id)
  offHisFeet(T.id)
  if (DOOR.inside === T.id) DOOR.insideAt = -1e9
  if (TRIPS.get(T.who) === T) TRIPS.delete(T.who)
  if (o) { DOOR_BOUND.delete(o); CARRIED.delete(o) }
}

// ---- where he goes next
/** the points of the way in between two places along it, from the one to the other, and which they are */
function along(w: Way, a: number, b: number) {
  const out: THREE.Vector3[] = [], ks: number[] = []
  if (a < b) for (let k = Math.ceil(a + 1e-6); k < b - 1e-6 && k < w.pts.length; k++) { out.push(w.pts[k].clone()); ks.push(k) }
  else for (let k = Math.min(w.pts.length - 1, Math.floor(a - 1e-6)); k > b + 1e-6 && k >= 0; k--) { out.push(w.pts[k].clone()); ks.push(k) }
  return { out, ks }
}
/** how far along the way in he is just now, on his way between two places on it */
function iNow(T: PortTrip) {
  const q = T.walk
  if (T.phase !== 'walk' || !q) return T.i
  let n = 1
  while (n < q.way.length - 1 && q.d >= q.at[n]) n++
  const seg = q.at[n] - q.at[n - 1], a = T.ks[n - 1], b = T.ks[n]
  return a + (b - a) * (seg > 1e-6 ? Math.min(1, (q.d - q.at[n - 1]) / seg) : 1)
}
function go(T: PortTrip, w: Way, aim: PortTrip['aim'], to: THREE.Vector3, i: number) {
  const { out, ks } = along(w, T.i, i), inward = T.i < i, holds: Hold[] = [], door = ks.includes(w.door) && ks.includes(w.far)
  // (the owner, setting out from in there: by the counter's end first, while there's no room out there for him, or somebody's on their way in; where he is, on his way out from in there already: they go in by there for him)
  const out0 = !inward && door && !ks.includes(w.cut), crossed = out0 && (staysIn(T) || comersIn(DOOR.scene!.frame) || !stepMine(T.id, true)), waits = crossed || (out0 && DOOR_ASK.comes()), inside = T.did.has('in'), aside = (crossed || (waits && byGate(T.who))) && !inside, late = aside && another(T, comesNext), n = (k: number) => ks.indexOf(k) + (aside ? 2 : 1)
  T.ks = [T.i, ...(aside ? [LET_BY.i] : []), ...ks, i]
  if (aside) out.unshift(late ? new THREE.Vector3(GATE_MOUTH.x, 0, GATE_MOUTH.z) : new THREE.Vector3(LET_BY.x, 0, LET_BY.z))
  if (waits) { holds.push(holdAt(aside ? 1 : 0, WAITS.out, (t) => staysIn(T) || (late && another(T, nextIn)) || comersIn(DOOR.scene!.frame) || customersFirst(true, t) || !stepMine(T.id, true))) }
  // (come along the pavement to them: short of the ground before the stacks till that's his)
  if (aim === 'stack' && !door && T.at.x > COMES.x) { out.push(new THREE.Vector3(COMES.x, 0, COL.stand)); T.ks.splice(-1, 0, i); holds.push(holdAt(1, WAITS.out, () => !standMine(T.id))) }
  // (signed for, from where he stood for that: once the other of them's by with his, out or in, and the ground before the stacks is his or the door's clear)
  const edge = T.at.z > BEFORE.z[1]
  if (edge) holds.push(holdAt(0, WAITS.out, (t) => (aim === 'stack' ? !standMine(T.id) : otherBy(T) || othersIn(T) || (door && (driverOut() || customersFirst(false, t) || !stepMine(T.id, false))))))
  // (in with one: from where he's taken it up, the other of them on his way out with too little of it left for him to be in by the counter's end first, or in with one before him, not past there
  // yet: there's room for one of them stood by it; and whoever else is coming out through the door; and up to the steps, once more)
  if (inward && door && !edge) holds.push(holdAt(0, WAITS.out, (t) => comesOut(T) || another(T, goesIn) || driverOut() || customersFirst(false, t) || !stepMine(T.id, false)), holdAt(n(w.far - 1), WAITS.door, (t) => DOOR_ASK.waits(false, t)))
  // (out: in the aisle till the other of them, in already with one, is stood out of the way; and at its end till the doorway's his way)
  if (!inward && door && ks.includes(w.cut)) holds.push(holdAt(n(w.cut + 1), WAITS.out, () => staysIn(T)), holdAt(n(w.cut), WAITS.one, (t) => comersIn(DOOR.scene!.frame) || customersFirst(true, t) || !stepMine(T.id, true)))
  if (inward && ks.includes(w.lane)) holds.push(holdAt(n(w.lane), WAITS.lane, () => !laneFree(T)))
  T.walk = newWalk([T.at.clone(), ...out, to.clone()], paceOf(T), holds, door ? (inward ? [n(w.far), n(w.door)] : [n(w.door), n(w.far)]) : null)
  T.i = i; T.aim = aim
  phase(T, 'walk')
  if (inside && !inward) T.did.add('in')
}
const paceOf = (T: PortTrip) => (T.load?.up ? PACE.loaded : PACE.empty) * (SHOP.open ? 1 : HASTE)
const phase = (T: PortTrip, p: PortTrip['phase']) => { T.phase = p; T.t = 0; T.did.clear() }
const once = (T: PortTrip, key: string, at = 0) => { if (T.t < at || T.did.has(key)) return false; T.did.add(key); return true }
/** to sign for it, to another stack, or home */
function aimNext(T: PortTrip) {
  const w = DOOR.scene?.way()
  if (!w) { T.aim = 'home'; phase(T, 'home'); return }
  if (asked(T.who)) { go(T, w, 'meet', P.set(MEET.signer.x, 0, MEET.signer.z), MEET.signer.i); return }
  const s = carriers().includes(T.who) ? nextStack(ON_ORDER.orders.list, heldKeys(), upKeys()) : null
  if (s) {
    const o = ON_ORDER.orders.list.find((x) => x.id === s.id)!, kinds = s.boxes.map((k) => o.boxes[k].kind)
    DOOR.held.set(s.key, { by: T.id, who: T.who, up: false })
    T.load = { key: s.key, id: s.id, place: s.place, boxes: s.boxes, kinds, slots: slotsFor(s.id, s.boxes, kinds), h: heightOf(kinds), from: 0, up: false }
    go(T, w, 'stack', P.set(colX(s.place), 0, COL.stand), MEET.signer.i)
    return
  }
  // (home: the stock keeper to his own place; the owner in from the street, or out of the stock room to the aisle, and on from there by his own way)
  const to = T.home ?? (T.i < IN_BY.i ? { p: P.set(IN_BY.x, 0, IN_BY.z).clone(), i: IN_BY.i } : T.i > w.lane - 1 ? { p: w.pts[w.lane - 1], i: w.lane - 1 } : null)
  if (to) go(T, w, 'home', to.p, to.i)
  else { T.aim = 'home'; phase(T, 'home') }
}

/** the stock room's lane free for him: nobody of the floor's in it nor the driver, nor the owner after a candle, nobody out in the yard by its back door; but for the stock keeper himself, he stood
 * out of its way */
function laneFree(T: PortTrip) {
  if (LANE_TAKEN.staff || BACK_LEAF.busy || laneOthers(T.id) || ownerInLane()) return false
  return T.who === 'stock' || performance.now() - STORE_PASS.at > 400 || STORE_PASS.clear
}
/** another of them in past the counter's end just now */
const othersIn = (T: PortTrip) => DOOR.inside !== T.id && performance.now() - DOOR.insideAt < 300
/** whether any of the others at it is so (two of them as a rule; a third for as long as one takes over from another: item 2029) */
function another(T: PortTrip, is: (o: PortTrip) => boolean) {
  for (const o of TRIPS.values()) if (o !== T && is(o)) return true
  return false
}
/** `who` of those out of the kitchen is on his way out past the bar's gate to it: his turn at the front door too, the next of the customers up from the street after him */
export const comesOutBy = (who: Porter, now: number) => { DOOR.comingAt = now; DOOR.comingBy = who; VAN_NOW.turnAt = now }
/** (one of them walking between the counter's end and the stacks, out or in; stood out there with his arms full yet, he sees who's in the door before he sets off) */
const byThere = (o: PortTrip) => o.phase === 'walk' && o.at.z > INSIDE_Z - 0.4 && o.at.z < 4.9 && !(o.aim === 'store' && o.walk!.d < 0.02)
/** `who`, that near coming out: whether there's room for him past the bar's gate just now, none of the others on his way by there, out or in, or coming out at it himself; nor (item 2029) a customer
 * on their way in: past there's their way too, and out there he'd stand in it as he let them in first */
export function roomOut(now: number, who: Porter): boolean {
  if (DOOR.comingBy !== who && now - DOOR.comingAt < 300) return false
  for (const o of TRIPS.values()) if (o.who !== who && byThere(o)) return false
  if (customersFirst(true, 0)) return false
  comesOutBy(who, now)
  return true
}
const comesIn = (o: PortTrip) => o.phase === 'walk' && o.walk!.d > 0.02 && ((o.aim === 'store' && o.at.z > LET_BY.z - 0.3 && !(o.did.has('by') && o.walk!.d > o.walk!.at[1] - 0.1)) || (o.aim === 'home' && o.at.z > LET_BY.z))
/** he's in the way of it in there: another of them on his way in already, not stood by the counter's end yet for those coming out, or about to come out at the bar's gate */
const staysIn = (T: PortTrip) => (DOOR.comingBy !== T.who && performance.now() - DOOR.comingAt < 300) || another(T, comesIn)
/** the other of them in the first aisle on his way out, or past it: the one with his arms full is in by the counter's end before he's there, if he's further off than that */
const NEAR_OUT = -1.7
const isOut = (o: PortTrip) => o.phase === 'walk' && (o.aim === 'stack' || o.aim === 'meet') && o.at.z > NEAR_OUT && o.at.z < 4.75 && o.at.x > 0.5
const comesOut = (T: PortTrip) => another(T, isOut)
/** on his way in with one, not past the counter's end yet */
const goesIn = (o: PortTrip) => o.aim === 'store' && o.phase === 'walk' && o.walk!.d > 0.02 && o.at.z > INSIDE_Z
/** another of them before him at the door: on his way out through it, or in with a stack */
const atIt = (o: PortTrip) => (o.aim === 'stack' && o.phase === 'walk' && o.at.z > 1.6 && o.at.z < 4.75 && (o.walk?.v ?? 0) > 0.05) || (o.aim === 'store' && o.at.z > 3.3)
const otherBy = (T: PortTrip) => another(T, atIt)
/** another of them stood off to the side out there yet, before him: he's next along from him, and goes to them after him (item 2029: the owner at the stone lantern before them, two of them were on the one spot) */
const offYet = (T: PortTrip) => another(T, (o) => o.aim === 'stack' && o.phase === 'walk' && o.did.has('off') && o.walk!.d < o.walk!.at[1] + 0.02 && (!T.did.has('off') || o.at.x < T.at.x - 0.1))

/** the front door's mouth, in and out of it, and the last of the way up to it (the floor's) */
const MOUTH = { x: 0.92, z: [2.9, 4.95] } as const
/** by the front door and the stock room's doorway: known to those who'd go through them */
function atDoors(T: PortTrip, w: Way, o: THREE.Object3D, now: number) {
  const q = T.walk, outward = T.aim === 'stack' || T.aim === 'meet'
  if (T.phase === 'walk' && q?.door) {
    const a = q.at[q.door[0]], b = q.at[q.door[1]]
    // (going out, from the counter's end on: nobody sets out for the door in his face)
    if ((q.v > 0.05 || workingDoor(T.front)) && q.d > a - (outward ? 1.9 : 1.1) && q.d < b + 1.1) ON_WAY.door = now
    if (q.d > a - 0.9 && q.d < b + 0.1) DOOR_BOUND.add(o); else DOOR_BOUND.delete(o)
  } else DOOR_BOUND.delete(o)
  // (item 2029: by the counter's end, for somebody to be by: nobody out through the bar's gate into him meanwhile, item 1459's turns)
  if (T.phase === 'walk' && q && (T.did.has('by') || T.ks[1] === LET_BY.i) && q.d < q.at[1] + IN_MOUTH.off && Math.hypot(T.at.x - LET_BY.x, T.at.z - LET_BY.z) < IN_MOUTH.near) gateStood(GATE_TURNS[0], T.id, IN_MOUTH.to, now / 1000)
  // (nor while he's stood in its mouth, or by it with a stack in his arms, whatever he's waiting for: they'd walk up into him)
  if (T.at.x > MOUTH.x && T.at.z > MOUTH.z[0] && T.at.z < MOUTH.z[1]) VAN_NOW.turnAt = now
  const z = T.at.z, far = z < w.pts[w.lane].z - 0.03
  // (in there till he's out past whoever's stood by the counter's end for him)
  if (z < INSIDE_Z && outward) T.did.add('in')
  // (in with one: from the counter's end on, but stood there)
  const inOn = T.aim === 'store' && z < LET_BY.z + 0.05 && !(q && T.did.has('by') && q.d < q.at[1] + 0.02)
  if (inOn || (z < INSIDE_Z && (T.load || T.aim !== 'home' || byGate(T.who))) || (outward && z < OUT_Z && T.did.has('in'))) { DOOR.inside = T.id; DOOR.insideAt = now }
  if (T.aim === 'store' && q && q.len - q.d < 3.4 && !far) { VAN_NOW.wantsAt = now; if (T.who !== 'stock') STORE_PASS.until = now + 600 }
  if (far) { VAN_NOW.laneAt = now; VAN_NOW.laneBy = T.id; if (T.who !== 'stock') STORE_PASS.until = now + 600 }
  if (Math.hypot(T.at.x - w.gate.x, z - w.gate.z) < 0.3) { STORE_STATE.owner = now; STORE_STATE.ownerDir = T.aim === 'store' ? 1 : -1 }
}
/** (one of the shop's own at his work, not come in for the day: the others don't greet him at the door as if he had: staff/DoorGreet) */
const mark = (T: PortTrip) => { const c = COMMUTERS.get(T.id); if (c) c.port = true }

/** `dt` seconds of it (`o` his figure; `bob`: how far up his step has his arms): true while he's at it, false once he's home */
export function portStep(T: PortTrip, o: THREE.Object3D, dt: number, now: number, bob = 0): boolean {
  const sc = DOOR.scene, w = sc?.way()
  if (!sc || !w) { endPort(T, o); return false }
  // (what he was going for gone some other way: brought in at once, the clock set on over it)
  if (T.load && !ON_ORDER.orders.list.some((x) => x.id === T.load!.id && x.boxes[T.load!.boxes[0]]?.door !== undefined)) { letGoOf(T); dropFloor(T.id); aimNext(T) }
  T.t += dt
  T.hands = T.pen = null
  T.stoop = false; T.nod = 0
  const stand = (x: number, z: number, yaw: number) => { T.at.set(x, 0, z); T.yaw = turnToward(T.yaw, yaw, dt); stoodAt(T.id, sc.frame, x, z); mark(T) }
  switch (T.phase) {
    case 'walk': {
      const q = T.walk!, l = T.load
      aisleTurn(q, T.id, sc.frame, dt)
      DOOR_HOW.hands = l?.up ? 'full' : 'free'; DOOR_HOW.broad = T.who === 'owner'
      DOOR_HOW.load = l?.up ? (ARM[T.who].out + BOX[l.kinds[0]].d / 2) / SHOP_ME : undefined
      // (out for one, or in with one and another left out there for him: he's back through it soon)
      DOOR_HOW.back = T.aim === 'stack' || T.aim === 'meet' || (T.aim === 'store' && leftOut() > 0 && carriers().includes(T.who))
      T.front = byFront(T.front, q, o, sc.frame, dt, DOOR_HOW)
      const on = walkOn(q, T.id, dt, sc.frame, sc.room, OUT), left = q.len - q.d
      mark(T)
      T.at.set(OUT.x, 0, OUT.z)
      const toLeaf = stoodBy(T.front, sc.frame, T.at)
      // (asked for his name on his way out for a stack, his arms empty: that first, on from where he is)
      if (T.aim === 'stack' && asked(T.who)) { const v = q.v; T.i = iNow(T); letGoOf(T); go(T, w, 'meet', P.set(MEET.signer.x, 0, MEET.signer.z), MEET.signer.i); T.walk!.v = v; break }
      // (item 2026: and as he opens it or shuts it after him, stood there)
      if (q.door && (q.v > 0.05 || workingDoor(T.front)) && onStep(T.at.z)) stepMine(T.id, T.aim === 'stack' || T.aim === 'meet')
      // (out for a stack and somebody at them yet, one with his in his arms waiting for him to be out: to one side, and to it from there as they're by)
      if (T.aim === 'stack' && T.did.has('off')) { if (q.d > q.at[1] + 0.02) standMine(T.id) }
      else if (T.aim === 'stack' && q.door && T.at.z > OFF.from && !standMine(T.id) && once(T, 'off')) {
        T.did.delete('off')
        const x = OFF.x + (offYet(T) ? OFF.next : 0)
        T.did.add('off')
        T.walk = newWalk([T.at.clone(), new THREE.Vector3(x, 0, OFF.z), q.way[q.way.length - 1].clone()], paceOf(T), [holdAt(1, WAITS.out, () => offYet(T) || !standMine(T.id))])
        T.walk.v = q.v; T.ks = [iNow(T), T.i, T.i]
        break
      }
      // (stood by the counter's end: turned to the bar's gate, his boxes out of the way of whoever's by)
      const face = left < SQUARE ? (T.aim === 'store' || T.aim === 'stack' ? TO_SHOP : T.aim === 'meet' ? -Math.PI / 2 : on) : on ?? (T.load?.up && T.did.has('by') && T.at.z > INSIDE_Z ? -Math.PI / 2 : null)
      if (toLeaf !== null) T.yaw = turnToward(T.yaw, toLeaf, dt)
      else if (face !== null) T.yaw = turnToward(T.yaw, face, dt)
      // (another of them still in there, or on their way out, or anyone coming out along the aisle: in by the counter's end till they're by, and on from there)
      if (T.aim === 'store' && T.at.z > LET_BY.z && T.at.z < 2.75 && (othersIn(T) || comingOut(w, sc.frame)) && once(T, 'by')) {
        T.walk = newWalk([T.at.clone(), new THREE.Vector3(LET_BY.x, 0, LET_BY.z), ...w.pts.slice(w.cut + 1).map((p) => p.clone()), w.stands[T.spot].clone()], paceOf(T),
          [holdAt(1, WAITS.by, (t) => othersIn(T) || (t < WAITS.aisle && comingOut(w, sc.frame))), holdAt(w.lane - w.cut + 1, WAITS.lane, () => !laneFree(T))])
        T.walk.v = q.v
      }
      if (!walkedAll(T.walk!)) break
      phase(T, T.aim === 'meet' ? 'wait' : T.aim === 'stack' ? 'take' : T.aim === 'store' ? 'set' : 'home')
      break
    }
    // ---- before the stacks, the driver's board held out to him: a look down it, his name, and back to him with it
    case 'wait': {
      stand(MEET.signer.x, MEET.signer.z, -Math.PI / 2)
      const a = asked(T.who)
      if (!a) { aimNext(T); break }
      a.here = true
      a.by = T.who === 'owner' ? 'owner' : T.id
      if (a.t >= 0) phase(T, 'sign')
      break
    }
    case 'sign': {
      stand(MEET.signer.x, MEET.signer.z, -Math.PI / 2)
      const a = SIGNING.ask
      if (!a || a.who !== T.who) { aimNext(T); break }
      if (once(T, 'said', 0.7)) STAFF_TALK.push(crewWord(now + 1, a.who === 'owner' ? 'owner' : T.id, signerSays(a.who, langNow()), 2400))
      T.nod = 0.7 * smooth((a.t - 0.25) / 0.3) * (1 - smooth((a.t - 1.85) / 0.35))
      if (a.k > 0.02) T.pen = a.tip
      if (a.done) aimNext(T)
      break
    }
    case 'take': {
      const l = T.load
      if (!l) { aimNext(T); break }
      if (once(T, 'at')) { const h = DOOR.held.get(l.key); if (h) h.at = true }
      const got = TAKES.down + TAKES.hold
      stand(colX(l.place), COL.stand, TO_SHOP)
      if (!l.up) l.from = footOf(l.place)
      T.stoop = l.from < T.lift + 0.12 && T.t < got + 0.12
      if (once(T, 'up', got)) {
        l.up = true
        const h = DOOR.held.get(l.key)
        if (h) h.up = true
        boxDown(l.kinds[0], sc.frame.localToWorld(P.set(colX(l.place), l.from, COL.z)).clone(), 0, true)
      }
      if (T.t > got + TAKES.up) { T.spot = keepFloor(T.id); go(T, w, 'store', w.stands[T.spot], w.lane + 2.5) }
      break
    }
    case 'set': {
      const l = T.load, g = w.spots[T.spot], s = w.stands[T.spot]
      stand(s.x, s.z, TO_SHOP)
      T.stoop = T.t > 0.12 && T.t < TAKES.set + 0.1
      if (l && once(T, 'down', TAKES.set)) {
        const o = ON_ORDER.orders.list.find((x) => x.id === l.id), all: Record<string, number> = {}
        for (const k of l.boxes) for (const [good, n] of Object.entries(o?.boxes[k]?.goods ?? {})) all[good] = (all[good] ?? 0) + n
        boxDown(l.kinds[0], sc.frame.localToWorld(P.set(g.x, 0, g.z)).clone(), 0)
        dropFloor(T.id)
        DOOR.floor.push({ key: l.key, kinds: l.kinds, slots: l.slots, spot: T.spot, t: 0 })
        DOOR.held.delete(l.key)
        T.load = null
        sc.float(goodsSaid(all, langNow(), 2), l.slots[l.slots.length - 1])
        for (const k of l.boxes) boxIn(l.id, k)
      }
      if (T.t > TAKES.set + TAKES.rise) aimNext(T)
      break
    }
    case 'home': endPort(T, o); return false
  }
  T.walking = T.phase === 'walk' && !!T.walk && T.walk.v > 0.12
  const c = COMMUTERS.get(T.id)
  if (c) c.aside = T.phase === 'walk' && !T.walking && [LET_BY, GATE_MOUTH].some((q) => Math.hypot(T.at.x - q.x, T.at.z - q.z) < 0.1)
  if (T.aim === 'stack' ? T.at.z > LET_BY.z + 0.1 || (T.at.z > INSIDE_Z && T.walking) : T.aim === 'store' && onStand(T.at.x, T.at.z)) standMine(T.id)
  atDoors(T, w, o, now)
  arms(T, w, dt, bob)
  return true
}

/** the stack in his arms where it is this frame, and his hands on it */
function arms(T: PortTrip, w: Way, dt: number, bob: number) {
  const l = T.load, sc = DOOR.scene!, taking = T.phase === 'take'
  if (!l || (!l.up && !(taking && T.t > 0.08))) { LIFT[T.who] = 0; return }
  const arm = ARM[T.who], s = Math.sin(T.yaw), c = Math.cos(T.yaw), base = l.h > 0.38 ? arm.tall : arm.up
  THERE.x = colX(l.place); THERE.y = l.from; THERE.z = COL.z; THERE.yaw = COL_YAW
  if (!l.up) { gripAt(sc.frame, l.kinds[0], THERE, T.yaw, HANDS[T.who].left, HANDS[T.who].right); T.hands = HANDS[T.who]; return }
  // (a hand's breadth higher over a step he's coming up to)
  let most = -9
  if (T.phase === 'walk' && T.at.z > 2.3) { sc.frame.updateMatrix(); for (let r = 0.1; r < arm.out + 0.17; r += 0.09) most = Math.max(most, sc.under(P.set(T.at.x + s * r, 0, T.at.z + c * r).applyMatrix4(sc.frame.matrix))) }
  LIFT[T.who] += (Math.max(0, most + OVER - T.lift - base) - LIFT[T.who]) * Math.min(1, dt * 14)
  IN_ARMS.x = T.at.x + s * arm.out; IN_ARMS.z = T.at.z + c * arm.out; IN_ARMS.y = T.lift + base + LIFT[T.who] + bob; IN_ARMS.yaw = T.yaw
  let at = IN_ARMS
  if (taking) at = carryPose(IN_ARMS, THERE, 1 - Math.min(1, (T.t - TAKES.down - TAKES.hold) / TAKES.up), NOW)
  else if (T.phase === 'set') {
    const g = w.spots[T.spot]
    THERE.x = g.x; THERE.y = 0; THERE.z = g.z; THERE.yaw = TO_SHOP
    at = carryPose(IN_ARMS, THERE, Math.min(1, Math.max(0, (T.t - 0.14) / (TAKES.set - 0.16))), NOW)
  }
  layStack(l.slots, l.kinds, at.x, at.y, at.z, at.yaw)
  gripAt(sc.frame, l.kinds[0], at, T.yaw, HANDS[T.who].left, HANDS[T.who].right)
  T.hands = HANDS[T.who]
}
/** what's in his arms, for the hearth's guard and the like (bar's CARRIED) */
export function carriedBy(T: PortTrip, o: THREE.Object3D) {
  let list = CARRIED.get(o)
  if (!list) CARRIED.set(o, (list = []))
  list.length = 0
  if (T.load?.up && DOOR.cargo) for (const s of T.load.slots) list.push(DOOR.cargo.slots[s])
}
