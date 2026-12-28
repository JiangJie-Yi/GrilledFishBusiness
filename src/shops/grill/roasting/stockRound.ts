// (item 1977, its second stage, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」) The manager handed an order before the shop opens: down off his seat at the counter, his board
// taken out, round to wherever something on the list's kept (the freezer, the fridge under the cook table, the sacks and baskets, the drinks fridges, the stock room's doorway), a look at each
// and it ticked off, then his phone out: the places there was no time to look at before it gone round with it at his ear, a word to each supplier on the way, hung up (ordered, paid for:
// stock/onOrder's hangUp) and up on his seat again. How long he has and what's to be seen where: game/stock/stockTake. roasting/crewWalk steps it with its own seat; no React.
import * as THREE from 'three'
import { CALLED } from '@/game/people/phoneActs'
import { orderWords } from '@/data/deliveryText'
import { CREW_PHONE, type CrewPhone } from '@/game/staff/idleActs'
import { callS, hungUpAt, orderCall, partOf, TAKE_MOST, timeFor, toldOf, vansOf } from '@/game/stock/stockTake'
import type { Asked, Stop, Van } from '@/game/stock/deliveries'
import { SHOP, STAFF_TALK } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { pageLang } from '@/scene/people/phoneDraw'
import { TRAY_AT } from '@/scene/people/StaffFigure'
import { turnToward } from '@/shops/grill/staff/commuteWalk'
import { newWalk, offHisFeet, stoodAt, walkedAll, walkOn, type Walk } from '@/shops/grill/guestbar/courierWalk'
import { floorAt as roomFloor } from '@/shops/grill/staff/goBy'
import { goodsSaid, hangUp, ON_ORDER, ringUp, takeOver, TAKING } from '@/shops/grill/stock/onOrder'
import { aisleCornerOf, aisleOf, alongPath, BAR_GATES, FIGURES, fridgesOf, gateOf, GRILL_COUNTERS, GRILL_SCALE, inKitchen, KITCHEN_ROUTE, pathLength, storeOf } from '@/shops/grill/bar'
import { minutesNow } from '@/ui/kit/clockStore'
import { BOARD_COOK_AT, floorAt, fromBar, toBar } from './kitchen'
import { CHEF_TRIP, freezerLid, storeSpot } from './crew'

/** how fast he goes (the bar's units a second: brisk, a board and no more in his hands), how much quicker than ever he's down off his seat; how long he looks (s), when in it he ticks it off (on
 * the phone, his hand at his ear, only a look and a nod); how long the board takes to come out from under the counter and go back */
const PACE = 2.6, HURRY = 1.4, LOOK_S = 0.85, TICK = [0.32, 0.66] as const, GLANCE_S = 0.6, BOARD_S = 0.25
/** where he looks the freezer over from (its own frame), off the end of it he comes to, and what of it he's turned to. Not from before it: the lane there (its box), between it and the warming counter,
 * is 0.56 across (the world's), and he's as deep with his board held out before him, as wide with it under his arm and his phone at his ear (his head 0.17 into the freezer, a hand 0.1, the other
 * into the counter): his ways go round the counter's other side, by `FZ_ROUND` */
const FZ_LOOK = new THREE.Vector3(-1.225, 0, 0.96), FZ_SEEN = new THREE.Vector3(-0.3, 0, 0.15), FZ_ROUND = new THREE.Vector3(0.1, 0, 1.75)
const FZ_LANE = new THREE.Box3(new THREE.Vector3(-0.9, -9, 0), new THREE.Vector3(0.8, 9, 1.2))
/** how much of the way off to where a passer-by has all their room he stands, at the other two; how much further back than a customer before the drinks fridges, his board their doors' way */
const CLEAR_BY = 0.5, FRIDGE_BACK = 0.06
/** the fridge under the cook table and the sacks are by the second cook's own place at his board, and somebody may be stood at any of the others: how far short of them he stops, his board and its
 * reach between the two of them (the bar's; the cook back to his board as he was leaving it, they went through one another, 0.11 apart) */
const BESIDE = 0.56
const COOKS = toBar(BOARD_COOK_AT).setY(0)
/** the least of the time left he rings in by, over what the call takes: the clock's minute only comes round once it's gone (min) */
const RING_BY = 1
/** the tick's stroke over the board's sheet (across it, up it): down a little, and up past where it began */
const STROKE = [[-0.022, 0.008], [-0.008, -0.012], [0.03, 0.034]] as const
/** a place he goes to and what he looks at there (the bar's frame, on its floor); `out`, past the bar's gate; `whose`, whoever's own place it's by */
type Place = { spot: THREE.Vector3; face: THREE.Vector3; out: boolean; whose?: THREE.Vector3 }
export type StockRound = {
  leg: 'none' | 'down' | 'go' | 'look' | 'back'
  /** those he's been to; the one he's at */
  seen: Stop[]; at: Place | null
  walk: Walk | null; /** the same way in this frame, for the floor's height along it */ level: THREE.Vector3[]
  /** where he is (the bar's floor); how long he's looked, and been on the phone (s) */
  p: THREE.Vector3; t: number; rung: number
  call: CrewPhone | null; vans: Van[]; told: number; hung: boolean
  /** his board, how far out (0 .. 1); how much of the list he's been told to add to */
  board: number; cost: number
}
export const newStockRound = (): StockRound => ({ leg: 'none', seen: [], at: null, walk: null, level: [], p: new THREE.Vector3(), t: 0, rung: 0, call: null, vans: [], told: -1, hung: false, board: 0, cost: 0 })

/** the freezer's own frame to the bar's floor (`from`) and back; null, it isn't to be found */
type InFreezer = { from: (v: THREE.Vector3) => THREE.Vector3; to: (v: THREE.Vector3) => THREE.Vector3 }
function inFreezer(scene: THREE.Object3D, frame: THREE.Object3D): InFreezer | null {
  const fz = freezerLid(scene)?.parent
  return fz ? { from: (v) => toBar(frame.worldToLocal(fz.localToWorld(v.clone()))).setY(0), to: (v) => fz.worldToLocal(frame.localToWorld(fromBar(v))) } : null
}
/** where he goes to look at what's kept `stop`'s way (null: it isn't to be found) */
function placeOf(stop: Stop, scene: THREE.Object3D, frame: THREE.Object3D): Place | null {
  const cs = GRILL_COUNTERS
  if (stop === 'store') { const s = storeOf(cs); return s && { spot: s.at(s.mid, -0.42).setY(0), face: s.at(s.mid, 0.6).setY(0), out: true } }
  if (stop === 'drinks') {
    const f = fridgesOf(cs)
    return f && { spot: f[0].aisle.clone().add(f[1].aisle).multiplyScalar(0.5).addScaledVector(cs[1].lay, FRIDGE_BACK).setY(0), face: f[0].glass.clone().add(f[1].glass).multiplyScalar(0.5).setY(0), out: true }
  }
  // (where the second cook stands to take something out of it, but for the freezer; not while he's at one himself: it's his reach into it that's worked out there)
  if (CHEF_TRIP.phase !== 'idle') return null
  const s = storeSpot(stop === 'frozen' ? 'freezer' : stop === 'chilled' ? 'cubby' : 'sacks', scene, frame, BOARD_COOK_AT)
  if (!s) return null
  const fz = stop === 'frozen' ? inFreezer(scene, frame) : null, spot = fz ? fz.from(FZ_LOOK) : toBar(s.spot).setY(0)
  return { spot: spot.lerp(KITCHEN_ROUTE.clear?.(spot) ?? spot, fz ? 1 : CLEAR_BY), face: fz ? fz.from(FZ_SEEN) : toBar(s.face).setY(0), out: false, whose: fz ? undefined : COOKS }
}
/** the side aisle's own line, before a place off it: the stock room's doorway is in the wall past the drinks fridges, turned in to from there and not across their corner (none, the place is on it) */
function offAisle(p: THREE.Vector3): THREE.Vector3[] {
  const c1 = GRILL_COUNTERS[1], corner = aisleCornerOf(GRILL_COUNTERS, c1).clone().setY(0)
  const q = corner.addScaledVector(c1.along, p.clone().sub(corner).dot(c1.along) / c1.along.lengthSq())
  return q.distanceTo(p) > 0.1 ? [q] : []
}
/** the way over the kitchen's floor from `a` to `b` (its points between them), round what stands on it; and not by the lane before the freezer, if there's a way round it */
function overFloor(a: THREE.Vector3, b: THREE.Vector3, fz: InFreezer | null): THREE.Vector3[] {
  const route = KITCHEN_ROUTE.route
  if (!route) return []
  const by = (p: THREE.Vector3, q: THREE.Vector3) => route(p, q).slice(1, -1).map((v) => v.clone().setY(0)), short = by(a, b)
  const inLane = (way: THREE.Vector3[]) => {
    for (let d = pathLength(way); d > 0; d -= 0.1) if (FZ_LANE.containsPoint(fz!.to(alongPath(way, d).p))) return true
    return false
  }
  if (!fz || !inLane([a, ...short, b])) return short
  const mid = fz.from(FZ_ROUND), round = [...by(a, mid), mid, ...by(mid, b)]
  return inLane([a, ...round, b]) ? short : round
}
/** the way from one place to another, over the kitchen's floor, and out through the first counter's gate and along the aisle */
function wayBetween(from: THREE.Vector3, fromOut: boolean, to: THREE.Vector3, toOut: boolean, fz: InFreezer | null): THREE.Vector3[] {
  if (fromOut && toOut) return [from.clone(), ...offAisle(from), ...offAisle(to), to.clone()]
  if (fromOut) return wayBetween(to, false, from, true, fz).reverse()
  const across = (b: THREE.Vector3) => overFloor(from, b, fz)
  if (!toOut) return [from.clone(), ...across(to), to.clone()]
  const cs = GRILL_COUNTERS, c0 = cs[0], gate = gateOf(c0, BAR_GATES[0]).mid.clone().setY(0)
  const inside = gate.clone().addScaledVector(c0.lay, 0.45), out = gate.clone().addScaledVector(c0.lay, -aisleOf(c0))
  const way = [from.clone(), ...across(inside), inside, gate, out, aisleCornerOf(cs, cs[1]).clone().setY(0), ...offAisle(to), to.clone()]
  return KITCHEN_ROUTE.narrow?.(way) ?? way
}

const HAND = new THREE.Vector3(), OTHER = new THREE.Vector3()
/** how far along his way he's to stop, `stop` or before, for somebody at `p` by its end (BESIDE); undefined, there's no need to */
function before(q: Walk, p: THREE.Vector3, stop?: number): number | undefined {
  if (p.distanceTo(q.way[q.way.length - 1]) >= BESIDE) return stop
  let d = stop ?? q.len
  while (d > q.d && alongPath(q.way, d).p.distanceTo(p) < BESIDE) d -= 0.05
  return Math.max(q.d, d)
}
/** ... for whoever's place it's by, and anyone stood there (`o` his own figure, `floor` the bar's frame) */
function shortOf(q: Walk, at: Place, o: THREE.Object3D, floor: THREE.Object3D): number | undefined {
  let stop = at.whose && before(q, at.whose)
  for (const x of FIGURES.keys()) if (x !== o && x.visible && x.parent) stop = before(q, floor.worldToLocal(x.getWorldPosition(OTHER)).setY(0), stop)
  return stop
}
/** which way he faces from where he stands to see `f` */
const facing = (r: StockRound, f: THREE.Vector3) => Math.atan2(f.x - r.p.x, f.z - r.p.z)
const say = (id: string, text: string, ms = 0) => STAFF_TALK.push(crewWord(performance.now() + 0.4, id, text, ms))
/** handed a list: he says he'll see to it */
function takes(r: StockRound, id: string, a: Asked) {
  r.cost = a.cost
  const lines = orderWords(pageLang()).asked
  say(id, lines[Math.floor(Math.random() * lines.length)])
}
/** a point over his board's sheet, `x` across it and `v` up it, for his hand (the world's) */
const onBoard = (o: THREE.Object3D, x: number, v: number) => o.localToWorld(HAND.set(TRAY_AT[0] + x, TRAY_AT[1] + 0.04 + 0.565 * v + 0.05, TRAY_AT[2] - 0.02 + 0.825 * v - 0.034))

/** what his round has of its caller, the one whose figure it is (roasting/crewWalk) */
export type RoundOf = {
  id: string; scene: THREE.Object3D; bar: THREE.Object3D
  /** sat there with nothing to do: the one to ask */
  free: boolean
  /** off his seat, a frame of it, `quick` times as fast as ever: whether he's still at it */
  down: (quick: number) => boolean
  /** his place on the floor by the seat (this frame's), and the way he faces there */
  home: THREE.Vector3; yaw: number
  /** put on the floor `d` along a way (its points in his own frame), up onto the kitchen's dais and down off it */
  stand: (o: THREE.Object3D, way: THREE.Vector3[], d: number, dt: number) => void
}

function setOff(r: StockRound, way: THREE.Vector3[]) {
  r.walk = newWalk(way, PACE)
  r.level = way.map((p) => { const v = fromBar(p); return v.setY(floorAt(v)) })
}
/** his phone out: who's to be told what, one supplier after another */
function ring(r: StockRound, id: string, a: Asked) {
  r.vans = vansOf(a.goods); r.told = -1; r.rung = 0
  const n = r.vans.length
  r.call = { seed: Math.floor(Math.random() * 1e6), at: 0, len: callS(n), habit: 'any', call: 'out', who: CALLED.market, own: true, round: orderCall(n), stance: 'stand' }
  CREW_PHONE.set(id, r.call)
  ringUp()
}
/** on to the next place with something on the list: rung in from here first if there'd be no time to after it (the first of them too, if he was kept: a driver's board to sign), the rest of
 * them looked at as he talks; none left, or it's been hung up: back */
function onward(r: StockRound, o: THREE.Object3D, w: RoundOf) {
  // (handed more on his way back, he's in through the gate by the time he's off to see to it)
  const a = ON_ORDER.orders.asked, here = toBar(o.position).setY(0), out = r.leg !== 'back' && !!r.at?.out, fz = o.parent && inFreezer(w.scene, o.parent)
  if (a && !r.hung) {
    for (const stop of a.stops) {
      if (r.seen.includes(stop)) continue
      const to = o.parent && placeOf(stop, w.scene, o.parent)
      r.seen.push(stop)
      if (!to) continue
      const way = wayBetween(here, out, to.spot, to.out, fz)
      if (!r.call && !timeFor(a.at + TAKE_MOST - minutesNow(), pathLength(way), PACE, LOOK_S, vansOf(a.goods).length)) ring(r, w.id, a)
      r.at = to; r.leg = 'go'
      setOff(r, way)
      return
    }
    if (!r.call) ring(r, w.id, a)
  }
  r.leg = 'back'
  setOff(r, wayBetween(here, out, toBar(w.home).setY(0), false, fz))
}
/** given up as it is (the shop shut and everyone off home, the page's crew changed): nothing of it left in his hands; what he was asked for goes through by the clock */
export function dropRound(r: StockRound, o: THREE.Object3D, id: string) {
  if (r.leg === 'none') return
  if (r.call && CREW_PHONE.get(id) === r.call) CREW_PHONE.delete(id)
  offHisFeet(id)
  r.leg = 'none'; r.call = null; r.walk = null; r.at = null; r.board = 0
  const u = o.userData
  u.clip = 0; u.nod = 0; u.lean = 0; u.reachR = undefined
}

/** `dt` s of it (the game's): whether he's at it, and his figure's its to put */
export function stockRound(r: StockRound, o: THREE.Object3D, dt: number, w: RoundOf): boolean {
  const u = o.userData, { id } = w
  if (w.free || (r.leg !== 'none' && r.hung)) { TAKING.manager = id; TAKING.managerAt = performance.now() }
  // (the owner asked while he wasn't in, and his hands full still: his to do now)
  if (r.leg === 'none' && w.free) takeOver()
  const a = ON_ORDER.orders.asked
  if (r.leg === 'none') {
    if (!a || a.by !== 'manager' || TAKING.manager !== id || !w.free) return false
    r.leg = 'down'; r.seen = []; r.at = null; r.call = null; r.hung = false
    if (import.meta.env?.DEV) (window as unknown as { __stockRound: { now: StockRound | null } }).__stockRound.now = r
    takes(r, id, a)
  } else if (a && a.cost > r.cost && !r.hung) { r.cost = a.cost; say(id, orderWords(pageLang()).more) }
  if (a) TAKING.seen = performance.now()
  // (his board out as he's down, put away again at the counter once he's done)
  const home = r.leg === 'back' && !!r.walk && walkedAll(r.walk), done = home && !r.call
  r.board = Math.min(1, Math.max(0, r.board + (r.leg === 'down' || done ? -1 : 1) * (dt / BOARD_S)))
  u.clip = r.board
  u.nod = 0; u.reachR = undefined; u.payTurn = 0; u.leanAt = undefined; u.tight = u.beside = false
  u.lean = (u.lean ?? 0) + ((r.leg === 'look' ? 0.1 : 0) - (u.lean ?? 0)) * Math.min(1, dt * 9)
  if (r.leg === 'down') {
    if (w.down(HURRY)) return true
    onward(r, o, w)
  }
  // (kept on his way there by somebody stood in it: rung in while there's time left to be done with it)
  if (a && !r.call && !r.hung && (r.leg === 'go' || r.leg === 'look') && !timeFor(a.at + TAKE_MOST - minutesNow(), 0, PACE, RING_BY, vansOf(a.goods).length)) ring(r, id, a)
  if (r.leg === 'go' || (r.leg === 'back' && !home)) {
    const q = r.walk!
    q.stop = r.leg === 'go' ? shortOf(q, r.at!, o, w.bar) : undefined
    const yaw = walkOn(q, id, dt, w.bar, roomFloor, r.p), left = (q.stop ?? q.len) - q.d
    // (the last of it turned to what's there already)
    const want = left < 0.3 ? (r.leg === 'back' ? w.yaw : facing(r, r.at!.face)) : yaw
    if (want !== null) o.rotation.y = turnToward(o.rotation.y, want, dt)
    // (hung up on his way there: that one seen to and ticked off all the same)
    if (r.leg === 'go' && (walkedAll(q) || (q.stop !== undefined && left < 0.03))) { r.leg = 'look'; r.t = 0 }
  } else if (r.leg === 'look') {
    r.t += dt
    stoodAt(id, w.bar, r.p.x, r.p.z)
    o.rotation.y = turnToward(o.rotation.y, facing(r, r.at!.face), dt)
    // (a look at what there is, then down at his board, his right hand to it: ticked off)
    const k = (r.t - TICK[0]) / (TICK[1] - TICK[0])
    if (r.call) u.nod = 0.3 * Math.sin(Math.PI * Math.min(1, r.t / GLANCE_S))
    else if (k > 0 && k < 1) {
      const s = Math.max(0, (k - 0.3) / 0.7) * 2, i = Math.min(1, Math.floor(s)), e = s - i
      u.reachR = onBoard(o, STROKE[i][0] + (STROKE[i + 1][0] - STROKE[i][0]) * e, STROKE[i][1] + (STROKE[i + 1][1] - STROKE[i][1]) * e)
      u.nod = 0.5 * Math.sin(Math.PI * k)
    }
    if (r.t >= (r.call ? GLANCE_S : LOOK_S)) onward(r, o, w)
  } else if (home) {
    stoodAt(id, w.bar, r.p.x, r.p.z)
    o.rotation.y = turnToward(o.rotation.y, w.yaw, dt)
  }
  if (r.walk) {
    const d = r.walk.d * GRILL_SCALE, p = fromBar(r.p)
    o.position.set(p.x, alongPath(r.level, d).p.y, p.z)
    w.stand(o, r.level, d, dt)
  }
  if (r.call) onCall(r, w, dt)
  // (more asked for since he rang the last of it in: he says so there and then, and is on with it from where he is, in through the gate first if he was out along the aisle)
  if (r.leg === 'back' && !r.call && a && a.call === null) {
    if (r.hung) { r.seen = []; r.hung = false; takes(r, id, a) }
    if (home || inKitchen(GRILL_COUNTERS, r.p)) { onward(r, o, w); return true }
  }
  if (!done || r.board > 0) return true
  offHisFeet(id)
  r.leg = 'none'; r.walk = null; r.at = null
  u.lean = 0
  return false
}
/** the phone at his ear: each supplier told what's wanted of them, then hung up */
function onCall(r: StockRound, w: RoundOf, dt: number) {
  const c = r.call!, n = r.vans.length, told = toldOf(n, c.at).n
  r.rung += dt
  if (told >= 0 && told !== r.told) {
    r.told = told
    const goods = ON_ORDER.orders.asked?.goods, van = r.vans[told], lang = pageLang()
    if (goods && van) say(w.id, orderWords(lang).call(van, goodsSaid(partOf(goods, van), lang, 2), minutesNow() % 1440))
  }
  if (!r.hung && c.at >= hungUpAt(n)) { r.hung = true; hangUp() }
  // (his figure not drawn, or put through by the clock meanwhile: no longer about it than it takes)
  if (c.at >= c.len || CREW_PHONE.get(w.id) !== c || r.rung > c.len + 4) {
    // (dropped from his hand before he'd hung up: rung in all the same)
    if (!r.hung) { r.hung = true; hangUp() }
    if (CREW_PHONE.get(w.id) === c) CREW_PHONE.delete(w.id)
    r.call = null
  }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stockRound: { now: null as StockRound | null } })
/** by day, before the doors open, and nobody off home yet */
export const beforeHours = () => !SHOP.open && !SHOP.leaving && !SHOP.closing
