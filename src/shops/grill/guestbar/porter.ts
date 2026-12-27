// (item 1999, the owner's 「…若老闆不在再由倉儲，然後最後是倉儲搬進儲藏室。」) One of the shop's own seeing to what's by the front door: the stock keeper (guestbar/stocker), or the owner while there's none in, and
// with him before the doors open (guestbar/boxRound). Out through the door to sign for it if it's him the driver's asked; to a stack, down to it, a hold on it and up with it; in along the
// aisles to the stock room and down before the back door there, in the stock from then; out again for the next, and home once there's none left for him. Where he is, which way he faces and
// where his hands are, worked out here in the room floor's frame (guestbar/delivery's); his figure's put there by whoever moves it. No React.
import * as THREE from 'three'
import { signerSays } from '@/data/deliveryText'
import type { Lang } from '@/data/i18n'
import type { BoxKind } from '@/game/stock/deliveries'
import { nextStack, whoCarries, type Porter } from '@/game/stock/doorStack'
import { smooth } from '@/game/stock/vanRun'
import { ON_WAY, SHOP, STAFF_TALK } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { CARRIED, STORE_PASS, STORE_STATE } from '@/shops/grill/bar'
import { boxDown } from '@/shops/grill/sounds/vanSound'
import { COMMUTERS, turnToward } from '@/shops/grill/staff/commuteWalk'
import { boxIn, goodsSaid, ON_ORDER } from '@/shops/grill/stock/onOrder'
import { holdAt, newWalk, offHisFeet, stoodAt, walkedAll, walkOn, type Hold, type Walk } from './courierWalk'
import { BEFORE, carryPose, COL, COL_YAW, colX, DOOR, dropFloor, footOf, gripAt, handsNow, heightOf, heldKeys, IN_BY, keepFloor, layStack, leftOut, MEET, onStand, slotsFor, standMine, TO_SHOP, upKeys, type Pose, type Way } from './doorBoxes'
import { DOOR_BOUND } from './shopFront'
import { DOOR_ASK, laneOthers, SIGNING, VAN_NOW } from './vanNow'
import { LANE_TAKEN, ownerInLane } from './walking'
import { BACK_LEAF } from './yardPlace'

/** his pace (the floor's units a second), with boxes in his arms and without; before the doors open, brisker: it's to be in by then */
const PACE = { loaded: 2.1, empty: 2.6 } as const, HASTE = 1.2
/** how long it takes him (s): down to a stack, a hold on it, up with it; put down, and up again */
const TAKES = { down: 0.3, hold: 0.16, up: 0.5, set: 0.62, rise: 0.22 } as const
/** how a stack's held: how far before his middle, how high its foot is over the ground (a tall one lower), and how far its edges are kept over a step he's coming up to: the owner, rounder,
 * further out */
const ARM: Readonly<Record<Porter, { out: number; up: number; tall: number }>> = { stock: { out: 0.296, up: 0.17, tall: 0.1 }, owner: { out: 0.37, up: 0.2, tall: 0.13 } }
const OVER = 0.035
/** the longest he waits (s): at the front door for those coming the other way, by the counter's end for whoever's carrying in before him, before the stock room for its lane; at the aisle's end
 * till there's room out there for him, or out there for the other of them to be by */
const WAITS = { door: 5, by: 14, lane: 9, out: 14 } as const
/** in by the counter's end (the floor's x and z), out of the way of those coming out along the first aisle; past there one of them at a time */
const LET_BY = { x: 0.66, z: 2.2 } as const, INSIDE_Z = 1.76, OUT_Z = 2.45
/** the owner on his way out to them, how far short of IN_BY (the floor's units) he's by the bar's gate, clear of whoever goes by there; and from how far the stock keeper lets him out before him */
export const GATE = { short: 0.72, from: 1.9 } as const
/** the last of his way faced square to where he's going */
const SQUARE = 0.45

type Load = { key: string; id: number; place: number; boxes: number[]; kinds: BoxKind[]; slots: number[]; h: number; from: number; up: boolean }
export type PortTrip = {
  who: Porter; id: string; phase: 'walk' | 'wait' | 'sign' | 'take' | 'set' | 'home'; aim: 'meet' | 'stack' | 'store' | 'home'
  t: number; did: Set<string>; walk: Walk | null
  /** where he is (the floor's frame), how far along the way in, which way he faces; his own place to go back to; how high he stands (by whoever moves him) */
  at: THREE.Vector3; i: number; yaw: number; home: { p: THREE.Vector3; i: number } | null; lift: number
  load: Load | null; spot: number
  /** what his figure's at: his hands on the stack (the world's), the pen in his right; bent down, bowing; walking */
  hands: { left: THREE.Vector3; right: THREE.Vector3; arm: number } | null; pen: THREE.Vector3 | null
  stoop: boolean; nod: number; walking: boolean
}
const TRIPS = new Map<Porter, PortTrip>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __porters: TRIPS })
const twoHands = () => ({ left: new THREE.Vector3(), right: new THREE.Vector3(), arm: 0.5 })
const HANDS: Readonly<Record<Porter, ReturnType<typeof twoHands>>> = { stock: twoHands(), owner: twoHands() }
const OUT = new THREE.Vector3(), P = new THREE.Vector3(), LIFT: Record<Porter, number> = { stock: 0, owner: 0 }
const IN_ARMS: Pose = { x: 0, y: 0, z: 0, yaw: 0 }, THERE: Pose = { x: 0, y: 0, z: 0, yaw: 0 }, NOW: Pose = { x: 0, y: 0, z: 0, yaw: 0 }
const langNow = (): Lang => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }
/** the driver's asked him, and hasn't had it signed yet */
const asked = (who: Porter) => { const a = SIGNING.ask; return a && a.who === who && !a.done ? a : null }

/** whether there's anything of it for him just now: his name to be put, or a stack to be carried in */
export function portWanted(who: Porter): boolean {
  if (!DOOR.scene) return false
  if (asked(who)) return true
  if (!leftOut()) return false
  // (the stock keeper doesn't set out along the aisle against one coming in along it with their arms full)
  return whoCarries(handsNow(), leftOut(), SHOP.open).includes(who) && (who !== 'stock' || performance.now() - DOOR.insideAt > 300) && !!nextStack(ON_ORDER.orders.list, heldKeys(), upKeys())
}
/** he sets out from `at` (the floor's frame), `i` along the way in */
export function newPort(who: Porter, id: string, at: THREE.Vector3, yaw: number, i: number, home: PortTrip['home']): PortTrip {
  const T: PortTrip = { who, id, phase: 'home', aim: 'home', t: 0, did: new Set(), walk: null, at: at.clone().setY(0), i, yaw, home, lift: 0, load: null, spot: -1, hands: null, pen: null, stoop: false, nod: 0, walking: false }
  TRIPS.set(who, T)
  aimNext(T)
  return T
}
/** he's off it, wherever he is: what he had in his arms back by the door */
export function endPort(T: PortTrip, o?: THREE.Object3D | null) {
  if (T.load) DOOR.held.delete(T.load.key)
  T.load = null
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
function go(T: PortTrip, w: Way, aim: PortTrip['aim'], to: THREE.Vector3, i: number) {
  const { out, ks } = along(w, T.i, i), inward = T.i < i, holds: Hold[] = [], door = ks.includes(w.door) && ks.includes(w.far)
  // (the owner, setting out from in there: by the counter's end first, while there's no room out there for him)
  const aside = !inward && door && !ks.includes(w.cut) && staysIn(T, aim), n = (k: number) => ks.indexOf(k) + (aside ? 2 : 1)
  if (aside) { out.unshift(new THREE.Vector3(LET_BY.x, 0, LET_BY.z)); holds.push(holdAt(1, WAITS.out, (t) => staysIn(T, aim) || DOOR_ASK.waits(true, t))) }
  // (signed for, from where he stood for that: once the other of them's by with his, out or in, and the ground before the stacks is his or the door's clear)
  const edge = T.at.z > BEFORE.z[1]
  if (edge) holds.push(holdAt(0, WAITS.out, (t) => otherBy(T) || (aim === 'stack' ? !standMine(T.id) : door && DOOR_ASK.waits(false, t))))
  if (inward && door && !edge) holds.push(holdAt(n(w.far - 1), WAITS.door, (t) => DOOR_ASK.waits(false, t)))
  // (out: at the aisle's end till there's room for him out there)
  if (!inward && door && ks.includes(w.cut)) holds.push(holdAt(n(w.cut + 1), WAITS.out, () => staysIn(T, aim)), holdAt(n(w.cut), WAITS.door, (t) => DOOR_ASK.waits(true, t) || (aim === 'stack' && !standMine(T.id))))
  if (inward && ks.includes(w.lane)) holds.push(holdAt(n(w.lane), WAITS.lane, () => !laneFree(T)))
  T.walk = newWalk([T.at.clone(), ...out, to.clone()], paceOf(T), holds, door ? (inward ? [n(w.far), n(w.door)] : [n(w.door), n(w.far)]) : null)
  T.i = i; T.aim = aim
  phase(T, 'walk')
}
const paceOf = (T: PortTrip) => (T.load?.up ? PACE.loaded : PACE.empty) * (SHOP.open ? 1 : HASTE)
const phase = (T: PortTrip, p: PortTrip['phase']) => { T.phase = p; T.t = 0; T.did.clear() }
const once = (T: PortTrip, key: string, at = 0) => { if (T.t < at || T.did.has(key)) return false; T.did.add(key); return true }
/** to sign for it, to another stack, or home */
function aimNext(T: PortTrip) {
  const w = DOOR.scene?.way()
  if (!w) { T.aim = 'home'; phase(T, 'home'); return }
  if (asked(T.who)) { go(T, w, 'meet', P.set(MEET.signer.x, 0, MEET.signer.z), MEET.signer.i); return }
  const s = whoCarries(handsNow(), leftOut(), SHOP.open).includes(T.who) ? nextStack(ON_ORDER.orders.list, heldKeys(), upKeys()) : null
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

/** the stock room's lane free for him: nobody of the floor's in it nor the driver, nobody out in the yard by its back door; for the owner, the stock keeper stood out of its way */
function laneFree(T: PortTrip) {
  if (LANE_TAKEN.staff || BACK_LEAF.busy || laneOthers(T.id)) return false
  return T.who === 'stock' ? !ownerInLane() : performance.now() - STORE_PASS.at > 400 || STORE_PASS.clear
}
/** another of them in past the counter's end just now */
const othersIn = (T: PortTrip) => DOOR.inside !== T.id && performance.now() - DOOR.insideAt < 300
const otherOf = (T: PortTrip) => TRIPS.get(T.who === 'stock' ? 'owner' : 'stock')
/** the owner, that near coming out: whether there's room for him past the bar's gate just now, the stock keeper not by there, out for a stack or in with one */
export function roomOut(now: number): boolean {
  const o = TRIPS.get('stock')
  if (o && o.at.z > INSIDE_Z - 0.08 && (o.aim !== 'meet' || o.phase === 'walk')) return false
  DOOR.comingAt = now
  return true
}
/** no room out there for him: the other of them there for a stack, or before him on his way to it, or on his way in from there and not stood aside yet for those coming out; for the stock keeper,
 * the owner about to; and for a stack himself, the driver at them, his arms full */
function staysIn(T: PortTrip, aim: PortTrip['aim']) {
  const o = otherOf(T)
  if (T.who === 'stock' && performance.now() - DOOR.comingAt < 300) return true
  if (o && ((o.aim === 'stack' && o.at.z > T.at.z) || (o.aim === 'store' && o.at.z > LET_BY.z - 0.3 && !(o.did.has('by') && o.walk!.d > o.walk!.at[1] - 0.1)) ||
    (o.aim === 'home' && o.phase === 'walk' && o.at.z > LET_BY.z && o.walk!.d > 0.02))) return true
  return aim === 'stack' && !standMine(T.id)
}
/** the other of them between the aisle and the stacks, on his way out for one or in with it (stood waiting in there for him to be by: not) */
function otherBy(T: PortTrip) {
  const o = otherOf(T)
  return !!o && ((o.aim === 'stack' && o.at.z > 1.6 && !(o.phase === 'walk' && o.at.z < 2.6 && (o.walk?.v ?? 0) < 0.05)) || (o.aim === 'store' && o.at.z > 3.3))
}

/** by the front door and the stock room's doorway: known to those who'd go through them */
function atDoors(T: PortTrip, w: Way, o: THREE.Object3D, now: number) {
  const q = T.walk
  if (T.phase === 'walk' && q?.door) {
    const a = q.at[q.door[0]], b = q.at[q.door[1]]
    if (q.v > 0.05 && q.d > a - 1.1 && q.d < b + 1.1) ON_WAY.door = now
    if (q.d > a - 0.9 && q.d < b + 0.1) DOOR_BOUND.add(o); else DOOR_BOUND.delete(o)
  } else DOOR_BOUND.delete(o)
  const z = T.at.z, far = z < w.pts[w.lane].z - 0.03, outward = T.aim === 'stack' || T.aim === 'meet'
  // (in there till he's out past whoever's stood by the counter's end for him)
  if (z < INSIDE_Z && outward) T.did.add('in')
  if ((z < INSIDE_Z && (T.load || T.aim !== 'home' || T.who === 'owner')) || (outward && z < OUT_Z && T.did.has('in'))) { DOOR.inside = T.id; DOOR.insideAt = now }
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
  if (T.load && !ON_ORDER.orders.list.some((x) => x.id === T.load!.id && x.boxes[T.load!.boxes[0]]?.door !== undefined)) { DOOR.held.delete(T.load.key); T.load = null; dropFloor(T.id); aimNext(T) }
  T.t += dt
  T.hands = T.pen = null
  T.stoop = false; T.nod = 0
  const stand = (x: number, z: number, yaw: number) => { T.at.set(x, 0, z); T.yaw = turnToward(T.yaw, yaw, dt); stoodAt(T.id, sc.frame, x, z); mark(T) }
  switch (T.phase) {
    case 'walk': {
      const q = T.walk!, on = walkOn(q, T.id, dt, sc.frame, sc.room, OUT), left = q.len - q.d
      mark(T)
      T.at.set(OUT.x, 0, OUT.z)
      // (stood by the counter's end: turned to the bar's gate, his boxes out of the way of whoever's by)
      const face = left < SQUARE ? (T.aim === 'store' || T.aim === 'stack' ? TO_SHOP : T.aim === 'meet' ? -Math.PI / 2 : on) : on ?? (T.load?.up && T.did.has('by') && T.at.z > INSIDE_Z ? -Math.PI / 2 : null)
      if (face !== null) T.yaw = turnToward(T.yaw, face, dt)
      // (another of them still in there, or on their way out: in by the counter's end till they're by, and on from there)
      if (T.aim === 'store' && T.at.z > LET_BY.z && T.at.z < 2.75 && othersIn(T) && once(T, 'by')) {
        T.walk = newWalk([T.at.clone(), new THREE.Vector3(LET_BY.x, 0, LET_BY.z), ...w.pts.slice(w.cut + 1).map((p) => p.clone()), w.stands[T.spot].clone()], paceOf(T),
          [holdAt(1, WAITS.by, () => othersIn(T)), holdAt(w.lane - w.cut + 1, WAITS.lane, () => !laneFree(T))])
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
      if (a.t >= 0) phase(T, 'sign')
      break
    }
    case 'sign': {
      stand(MEET.signer.x, MEET.signer.z, -Math.PI / 2)
      const a = SIGNING.ask
      if (!a || a.who !== T.who) { aimNext(T); break }
      if (once(T, 'said', 0.7)) STAFF_TALK.push(crewWord(now + 1, T.who === 'owner' ? 'owner' : T.id, signerSays(T.who, langNow()), 2400))
      T.nod = 0.7 * smooth((a.t - 0.25) / 0.3) * (1 - smooth((a.t - 1.85) / 0.35))
      if (a.k > 0.02) T.pen = a.tip
      if (a.done) aimNext(T)
      break
    }
    case 'take': {
      const l = T.load
      if (!l) { aimNext(T); break }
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
  if (c) c.aside = T.phase === 'walk' && !T.walking && Math.hypot(T.at.x - LET_BY.x, T.at.z - LET_BY.z) < 0.1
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
