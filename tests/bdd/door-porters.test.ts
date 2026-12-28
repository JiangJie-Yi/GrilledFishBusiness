// (item 1999) The owner and the stock keeper seeing to what's by the front door together, run as the game runs them (shops/grill/guestbar/porter): nobody walks through anybody, all of it ends
// up in the stock room, and nothing's left spoken for.
import { expect, vi } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { packed, type Order } from '@/game/stock/deliveries'
import { placesFor, whoSigns, type Porter } from '@/game/stock/doorStack'
import { lotsOf } from '@/game/stock/vanRun'
import { SHOP } from '@/game/world/shopState'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { atStacks, BEFORE, byLantern, COL, DOOR, drawDoor, IN_BY, keeperAbout, MEET, onStand, onStep, ROUND, signersNow, standMine, stepMine } from '@/shops/grill/guestbar/doorBoxes'
import { boxBegin, boxesDue, boxesTo, boxStep, boxWaits, PART_PORT, partHands } from '@/shops/grill/guestbar/partPort'
import { carrying, newPort, portAsHeComes, portStep, portWanted, roomOut, type PortTrip } from '@/shops/grill/guestbar/porter'
import { ownerMayGo } from '@/shops/grill/guestbar/ownerThrough'
import { AISLE } from '@/shops/grill/guestbar/aisleTurn'
import { GATE_TURNS, gateGo, gatesLeft } from '@/game/staff/gateTurn'
import { narrowGo, narrowStand, NARROW_TURNS } from '@/game/staff/narrowTurn'
import { LANTERN_WALKER, STONE_CANDLE } from '@/shops/grill/guestbar/candleParts'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { byFront, comersIn, holdAt, newWalk, offHisFeet, stoodAt, stoodBy, walkedAll, walkOn, type Walk } from '@/shops/grill/guestbar/courierWalk'
import { DOORS, SHOP_ME } from '@/game/world/doorHands'
import { DOOR_LOG, leaveDoor, LIVE, runFront, workingDoor, type DoorWalk } from '@/shops/grill/staff/doorRun'
import { YARD_PLACE } from '@/shops/grill/guestbar/yardPlace'
import { SIGNING, SIGNS } from '@/shops/grill/guestbar/vanNow'
import { downBy, ON_ORDER, signBy } from '@/shops/grill/stock/onOrder'

// (how high he stands on the steps is the shop's own to measure: flat here)
vi.mock('@/shops/grill/guestbar/doorStand', async (real) => ({ ...(await real<object>()), standStaff: () => 0 }))
const P = (x: number, z: number) => new THREE.Vector3(x, 0, z), SCALE = 2.41
/** the way in from the road to the stock room as the shop lies (guestbar/delivery works it out) */
const PTS = [P(-4.35, 5.1), P(-3.79, 4.95), P(BEFORE.driver.x, BEFORE.driver.z), P(0.96, 4.92), P(1.25, 4.41), P(1.23, 3.76), P(1.17, 3.61), P(1.17, 3.01), P(1, 1.86), P(1, 1.65), P(1, 0.6), P(1, -0.6), P(1, -1.6),
  P(1, -2.52), P(0.5, -3.07), P(-4.32, -3.21), P(-4.07, -3.84), P(-3.94, -4.48), P(-3.8, -4.68)]
const SPOTS = [P(-3.36, -5.3), P(-3.71, -5.3), P(-3.36, -5.07), P(-3.71, -5.07)], HOME = P(-3.5, -4.62)
const FOOD = { Salmon: 40, Aji: 40, Saury: 40, Rice: 40, Chicken: 40, 'season:salt': 30 }, DRINKS = { 'drink:beer': 48, 'drink:cola': 24, 'drink:tea': 24 }

/** (item 2026) the front door as the shop runs it (its line and its middle from the way in: bar's DOOR_LANE), opened and shut by whoever goes through it; how often anyone's been in the way of its leaf as they
 * went by it, how often it's gone by nobody's hand */
const LEAF = { x: 1.305, z: 3.867, into: 0, nobody: 0 }, V = new THREE.Vector3()
/** one of them drawn where his trip has him (the floor's frame), and whether that's in the leaf */
function drawn(frame: THREE.Object3D, o: THREE.Object3D, p: THREE.Vector3) {
  frame.localToWorld(o.position.copy(p)); o.updateMatrixWorld(true)
  const d = DOORS.front, l = LIVE.front
  l.root!.worldToLocal(V.copy(o.position))
  if (Math.abs(V.x) < 0.12 && -d.leaf / 2 + d.run * l.leaf.k - (V.z * d.opens - 0.2) < 0) LEAF.into++
}
/** (a clock of its own for each run, later than the last one's: who was last in the lane, the aisle, on the step, is told by the time) */
let clock0 = 0
/** the shop as they're run in it: the clock (ms) in `at`, what's on order `all`; put back as it was after */
function inTheShop<X>(all: Order[], go: (w: { at: (ms?: number) => number; frame: THREE.Group; put: (o: Order) => void }) => X): X {
  const doc = globalThis as unknown as { document?: unknown }, had = doc.document, clock = performance.now, wasBed = BOSS_BODY.bed, wasOpen = SHOP.open, wasGround = YARD_PLACE.ground
  let t = (clock0 += 1e6)
  performance.now = () => t
  doc.document = { documentElement: { lang: 'zh-TW' }, hidden: false, addEventListener() {} }
  BOSS_BODY.bed = 'off'; SHOP.open = false; YARD_PLACE.ground = [-4.7, 3.9, 2.87, 6.4]
  try {
    const scene = new THREE.Scene(), frame = new THREE.Group(), slots = Array.from({ length: 24 }, () => new THREE.Object3D())
    const leaf = new THREE.Group(), l = LIVE.front
    leaf.position.set(LEAF.x, 0, LEAF.z); leaf.rotation.y = Math.PI / 2; leaf.scale.setScalar(SHOP_ME); frame.add(leaf)
    frame.scale.setScalar(SCALE); scene.add(frame); scene.updateMatrixWorld(true)
    Object.assign(l, { root: leaf, out: -1, kept: false, frame: 0, held: false, alone: 0, back: null, since: 0 }); l.at.length = 0; Object.assign(l.leaf, { k: 0, v: 0, to: null, knock: 0, end: 0 })
    DOOR_LOG.on = true; DOOR_LOG.rows.length = 0; LEAF.into = LEAF.nobody = 0
    DOOR.scene = { frame, counters: [], way: () => ({ pts: PTS, front: 2, far: 4, door: 6, cut: 8, sign: P(0.9, 1.6), lane: 16, gate: P(-4, -4.2), back: -4.4, spots: SPOTS, stands: SPOTS.map((s) => P(s.x, s.z + 0.4)) }), room: () => true, under: () => 0, float: () => {} } as unknown as typeof DOOR.scene
    DOOR.cargo = { root: new THREE.Group(), slots, show: () => {} } as unknown as typeof DOOR.cargo
    ON_ORDER.orders = { next: all.length + 1, list: all }
    const put = (o: Order) => { const at = placesFor(ON_ORDER.orders.list, o)!; lotsOf(o.boxes).forEach((ks, i) => downBy(o.id, ks, at[i])) }
    return go({ at: (ms) => { if (ms !== undefined) { if (ms < 100) runFront(leaf, -1, false, false, true, ms / 1000); t += ms } return t }, frame, put })
  } finally {
    LEAF.nobody = DOOR_LOG.rows.filter((r) => r.what.includes('nobody')).length; DOOR_LOG.on = false; LIVE.front.root = null; LIVE.front.at.length = 0
    performance.now = clock; doc.document = had; BOSS_BODY.bed = wasBed; SHOP.open = wasOpen; YARD_PLACE.ground = wasGround
    DOOR.scene = null; DOOR.cargo = null; SIGNING.ask = null; DOOR.held.clear(); DOOR.slots.clear(); DOOR.floor.length = 0; DOOR.stepAt = DOOR.standAt = -1e9; ON_ORDER.orders = { next: 1, list: [] }
  }
}
const order = (id: number, van: Order['van'], goods: Record<string, number>): Order => ({ id, van, boxes: packed(goods), paid: 1, at: 0, due: 900 })
const HANDS = (t: number, stock: boolean, owner: boolean, part = false) => {
  ON_ORDER.seenAt = t; DOOR.stock = { in: stock, free: true, rest: false }; DOOR.stockAt = t; DOOR.ownerFree = owner; DOOR.ownerAt = t; DOOR.part = { in: part, free: part }; DOOR.partAt = t
}

type Run = { near: number; at: string; left: number; seconds: number; inside: number; signedBy: string | undefined; met: number; stands: number; open: number }
/** those of them at it from the first, a second lot to be signed for as they carry the first in; how near any two ever came to each other, and how it ended (item 2029: `part`, a part-timer; `after`,
 * the stock keeper in only so many seconds later; `open`, the doors open) */
function runIt(who: readonly Porter[], { after = 0, open = false }: { after?: number; open?: boolean } = {}): Run {
  const all: Order[] = [order(1, 'food', FOOD), order(2, 'drinks', DRINKS)]
  return inTheShop(all, ({ at: clock, frame, put }) => {
    put(all[0]); signBy(1, 'driver')
    const trips: Partial<Record<Porter, PortTrip>> = {}, figure = { owner: new THREE.Group(), stock: new THREE.Group(), part: new THREE.Group() }
    let near = 9, at = '', inside = 0, down = false, signedBy: string | undefined, seconds = 0, met = 0, stood = 0, stands = 0
    SHOP.open = open
    for (let i = 0; i < 60 * 150; i++) {
      const t = clock(1000 / 60); seconds += 1 / 60
      HANDS(t, who.includes('stock') && seconds >= after, who.includes('owner'), who.includes('part'))
      // (the next van's, once there's room for all of it: its driver asks for a name)
      const next = ON_ORDER.orders.list.find((o) => o.id === 2)
      if (!down && next && placesFor(ON_ORDER.orders.list, next) && standMine('driver')) {
        put(next); down = true
        const signs = who.includes('owner') ? 'owner' : who.includes('stock') ? 'stock' : null
        if (signs) SIGNING.ask = { id: 2, who: signs, here: false, t: -1, done: false, at: t, tip: P(0, 0), k: 0 }; else { signBy(2, 'driver'); signedBy = 'driver' }
      }
      const ask = SIGNING.ask
      if (ask && ask.t < 0 && ask.here) ask.t = 0
      else if (ask && ask.t >= 0 && (ask.t += 1 / 60) >= SIGNS.done) { ask.done = true; signBy(2, ask.who); signedBy = ON_ORDER.orders.list.find((o) => o.id === 2)?.signed; SIGNING.ask = null }
      // (the two who come out of the kitchen past the bar's gate, each once there's room for him there)
      if (who.includes('owner') && !trips.owner && portWanted('owner') && roomOut(t, 'owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (who.includes('part') && !trips.part && portWanted('part') && roomOut(t, 'part')) trips.part = newPort('part', 'the-part-timer', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (who.includes('stock') && seconds >= after && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
      for (const w of who) if (trips[w]) { if (!portStep(trips[w]!, figure[w], 1 / 60, t)) trips[w] = undefined; else drawn(frame, figure[w], trips[w]!.at) }
      const all3 = [trips.owner, trips.part, trips.stock].filter((x): x is PortTrip => !!x)
      for (const [n, a] of all3.entries()) for (const b of all3.slice(n + 1)) {
        const d = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z)
        if (d < near) { near = d; at = `${a.who} ${a.phase}>${a.aim} (${a.at.x.toFixed(2)}, ${a.at.z.toFixed(2)}) / ${b.who} ${b.phase}>${b.aim} (${b.at.x.toFixed(2)}, ${b.at.z.toFixed(2)})` }
        if (a.load?.up && b.load?.up && a.at.z < 1.6 && b.at.z < 1.6) inside++
      }
      // (item 2029: a server in the kitchen all the while, a step from coming out by the bar's gate: how often she'd have walked into one stood in its mouth, and the longest any of them was)
      if (all3.some((a) => Math.hypot(a.at.x - 0.66, a.at.z - 2.2) < 0.12)) { stood += 1 / 60; stands = Math.max(stands, stood); if (gateGo(GATE_TURNS[0], 'a-server', 1.4, 1, t / 1000, 1 / 60)) met++ } else { stood = 0; gatesLeft(GATE_TURNS, 'a-server') }
      drawDoor(1 / 60, null)
      if (!ON_ORDER.orders.list.length && !all3.length && !DOOR.floor.length) break
    }
    for (let i = 0; i < 60; i++) clock(1000 / 60)
    return { near, at, left: ON_ORDER.orders.list.length + DOOR.held.size + DOOR.floor.length, seconds, inside, signedBy, met, stands, open: LIVE.front.leaf.k }
  })
}
const pathLen = (way: THREE.Vector3[]) => way.slice(1).reduce((s, p, i) => s + p.distanceTo(way[i]), 0)
const alongPath = (way: THREE.Vector3[], d: number) => {
  let i = 1
  for (; i < way.length - 1 && d > way[i].distanceTo(way[i - 1]); i++) d -= way[i].distanceTo(way[i - 1])
  return way[i - 1].clone().lerp(way[i], Math.min(1, d / Math.max(1e-6, way[i].distanceTo(way[i - 1]))))
}
/** (item 2029) the part-timer as the floor's own loop has them (guestbar/partPort): from their place in the kitchen by the bar's gate to the door, the porter's from there on, and back in again; with the
 * stock keeper or the owner at it too. `from`: their hands free only so many seconds in; `call`: wanted on the floor from then on; `off`: their hours up then; `lamp`: the owner off from his fire to
 * light the stone lantern (lanternRound), so many seconds in, as soon as nobody's carrying (`asked`: at once, the player having asked him to) */
function fromTheFloor(others: readonly Porter[], { open = true, from = 0, call = 1e9, off = 1e9, lamp = 1e9, asked = false, vans = 2 }: { open?: boolean; from?: number; call?: number; off?: number; lamp?: number; asked?: boolean; vans?: number } = {}) {
  const all = [order(1, 'food', FOOD), order(2, 'drinks', DRINKS)].slice(0, vans), me = 'the-part-timer', GATE = [P(-2.75, 2.43), P(-1, 1.96), P(-0.57, 2.26), P(0.35, 2.26)], STEP = 1 / 60
  return inTheShop(all, ({ at: clock, frame, put }) => {
    for (const o of all) { put(o); signBy(o.id, 'driver') }
    SHOP.open = open
    const w = { pos: GATE[0].clone(), yaw: 0, look: 0, path: [GATE[0].clone()], len: 0, t: 0 }, o = new THREE.Group(), was = new THREE.Vector3(), figure = { owner: new THREE.Group(), stock: new THREE.Group() }
    const trips: Partial<Record<Porter, PortTrip>> = {}
    // (his way out to it: from the fire by the bar's gate, over to the front door and out of it, to beside the lantern)
    const LIT = 6, wayOut = [P(-1.9, 1.2), P(-1, 1.96), P(-0.57, 2.26), P(0.35, 2.26), P(1.17, 3.01), P(1.17, 3.61), P(1.23, 3.76), P(1.25, 4.41), P(0.76, 4.9)], boss = { way: wayOut, d: 0, lit: -1, p: wayOut[0].clone(), held: 0, back: 0 }
    const meet = (p: THREE.Vector3, his: string) => {
      const far = Math.hypot(p.x - w.pos.x, p.z - w.pos.z)
      if (far < near) { near = far; at = `${phase} ${PART_PORT.trip?.phase ?? ''}>${PART_PORT.trip?.aim ?? ''} (${w.pos.x.toFixed(2)}, ${w.pos.z.toFixed(2)}) / ${his} (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) ${seconds.toFixed(1)} s` }
    }
    const lampRound = () => {
      const was = boss.p.clone(), end = pathLen(boss.way)
      if (boss.d < end) {
        STONE_CANDLE.round = boss.lit < 0 ? 'way' : 'back'
        if (ownerMayGo(frame.localToWorld(boss.p.clone()), boss.d, STEP)) boss.d = Math.min(end, boss.d + 1.4 * STEP); else boss.held += STEP
        boss.p.copy(alongPath(boss.way, boss.d))
        const c = COMMUTERS.get(LANTERN_WALKER) ?? { p: P(0, 0), go: P(0, 0) }
        frame.localToWorld(c.p.copy(boss.p)); if (boss.p.distanceTo(was) > 1e-6) c.go.copy(boss.p).sub(was).normalize()
        COMMUTERS.set(LANTERN_WALKER, c)
      } else { STONE_CANDLE.round = 'at'; COMMUTERS.delete(LANTERN_WALKER); if (boss.lit < 0 || (boss.lit += STEP) > LIT) { if (boss.lit < 0) boss.lit = 0; else if (boss.way === wayOut) { boss.way = [...wayOut].reverse(); boss.d = 0 } else { boss.back = seconds; STONE_CANDLE.round = 'none' } } }
      atStacks(LANTERN_WALKER, frame.localToWorld(boss.p.clone()))
      // (at the gate itself it's its turns that keep them apart: staff/gateTurn)
      if (boss.p.x > 0.25) meet(boss.p, `lamp ${STONE_CANDLE.round}`)
    }
    frame.add(o); o.position.copy(w.pos)
    let phase: 'idle' | 'boxGo' | 'boxOut' | 'back' = 'idle', d = 0, near = 9, at = '', leap = 0, waited = 0, sets = 0, had = false, ended: string[] = [], seconds = 0, home = 0
    const go = (path: THREE.Vector3[], to: typeof phase) => { w.path = path; w.len = path.slice(1).reduce((s, p, i) => s + p.distanceTo(path[i]), 0); d = 0; phase = to }
    const walks = () => {
      let left = (d = Math.min(w.len, d + 2.1 * STEP)), i = 1
      while (i < w.path.length - 1 && left > w.path[i].distanceTo(w.path[i - 1])) left -= w.path[i].distanceTo(w.path[i++ - 1])
      w.pos.lerpVectors(w.path[i - 1], w.path[i], Math.min(1, left / Math.max(1e-6, w.path[i].distanceTo(w.path[i - 1]))))
      o.position.copy(w.pos)
      return d >= w.len
    }
    for (let i = 0; i < 60 * 150; i++) {
      const t = clock(1000 / 60); seconds += STEP
      HANDS(t, others.includes('stock'), others.includes('owner'))
      partHands(seconds < off, seconds >= from && (phase === 'idle' || phase === 'back'), phase === 'boxGo' || phase === 'boxOut')
      was.copy(w.pos)
      if (phase === 'idle') { if (seconds >= from && seconds < off && !(seconds >= call && boxesDue(me) === 'help') && boxesDue(me)) go([...GATE.map((p) => p.clone()), boxesTo(me, o, 0)], 'boxGo') }
      else if (phase === 'boxGo') {
        if (boxWaits(w.len - d, STEP)) waited += STEP
        else if (walks()) phase = boxBegin(w, o, me) ? 'boxOut' : 'back'
      } else if (phase === 'boxOut') {
        PART_PORT.off = seconds >= off; PART_PORT.call = PART_PORT.off || (seconds >= call && boxesDue(me) !== 'theirs')
        const left = boxStep(w, o, 0, STEP), holds = !!PART_PORT.trip?.load?.up
        if (had && !holds) sets++
        had = holds
        if (left) { ended.push(left); go([w.pos.clone(), ...GATE.map((p) => p.clone()).reverse()], 'back') }
      } else if (walks()) { phase = 'idle'; home = seconds }
      leap = Math.max(leap, w.pos.distanceTo(was))
      if (others.includes('owner') && !trips.owner && portWanted('owner') && roomOut(t, 'owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (others.includes('stock') && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
      for (const k of ['owner', 'stock'] as const) {
        if (trips[k] && !portStep(trips[k]!, figure[k], STEP, t)) trips[k] = undefined
        const T = trips[k]
        if (T) drawn(frame, figure[k], T.at)
        if (T) meet(T.at, `${T.who} ${T.phase}>${T.aim}`)
      }
      if (boss.d > 0 ? !boss.back : seconds >= lamp && !byLantern() && (asked || !carrying())) lampRound()
      drawDoor(STEP, null)
      if (phase === 'idle' && !trips.owner && !trips.stock && !(lamp < 1e9 && !boss.back) && (!ON_ORDER.orders.list.length || seconds > off + 30)) break
    }
    partHands(false, false, false)
    COMMUTERS.delete(LANTERN_WALKER); STONE_CANDLE.round = 'none'
    return { lit: boss.back, stood: boss.held, near, at, leap, waited, sets, ended, seconds, home, left: ON_ORDER.orders.list.reduce((n, x) => n + x.boxes.filter((b) => !b.in).length, 0), held: DOOR.held.size, trip: PART_PORT.id }
  })
}
/** (item 2029) those carrying (`who`), and a server going down the first counter's aisle and back out of it again `every` so many seconds, stopping at a place along it on the way, each by the turns
 * the floor takes in there: how near one of them and she ever came in it, and how long till the last of it's in */
function alongTheAisle(who: readonly Porter[], every: number) {
  const all = [order(1, 'food', FOOD), order(2, 'drinks', DRINKS)]
  return inTheShop(all, ({ at: clock, frame, put }) => {
    for (const o of all) { put(o); signBy(o.id, 'driver') }
    AISLE.in = frame; AISLE.f = { x: 0, z: 0, ax: 0, az: 1, lx: 1, lz: 0 }; AISLE.list = [{ a0: -2.2, a1: 1.6, l0: 0.5, l1: 1.5 }]
    NARROW_TURNS.length = 0
    const down = [P(0.35, 2.26), P(1, 1.86), P(1, 0.6), P(1, -2.5), P(1, -2.9)], trips: Partial<Record<Porter, PortTrip>> = {}, figure = { owner: new THREE.Group(), stock: new THREE.Group(), part: new THREE.Group() }
    const she = { way: down, d: 0, rest: 0, p: down[0].clone(), stood: 0, waited: 0, rounds: 0, stopped: false }
    let near = 9, at = '', seconds = 0
    for (let i = 0; i < 60 * 240; i++) {
      const t = clock(1000 / 60); seconds += 1 / 60
      HANDS(t, who.includes('stock'), who.includes('owner'), who.includes('part'))
      const len = pathLen(she.way), half = she.way === down ? 3.2 : 1.9, going = she.way === down ? -1 : 1
      // (and behind one of them on his way before her, as the floor's own are: followHold)
      const after = who.some((k) => { const T = trips[k], on = T ? (T.at.z - she.p.z) * going : 0; return !!T && (T.aim === 'store') === (going < 0) && on > 0 && on < 0.5 && Math.abs(T.at.x - she.p.x) < 0.3 })
      if (she.stood > 0) { she.stood -= 1 / 60; narrowStand(NARROW_TURNS, 'the-server', she.p, AISLE.f, AISLE.list, t / 1000) }
      else if (she.d >= len) { if ((she.rest += 1 / 60) > every) { she.way = she.way === down ? [...down].reverse() : down; she.d = 0; she.rest = 0; she.rounds++; she.stopped = false } }
      else if (narrowGo(NARROW_TURNS, 'the-server', she.way, AISLE.f, AISLE.list, she.d, t / 1000, 1 / 60)) {
        if (!after) she.d = Math.min(len, she.d + 1.9 / 60); she.p.copy(alongPath(she.way, she.d))
        if (!she.stopped && she.d > half) { she.stopped = true; she.stood = 2; she.p.x = 0.66 }
      } else she.waited += 1 / 60
      if (who.includes('owner') && !trips.owner && portWanted('owner') && roomOut(t, 'owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (who.includes('part') && !trips.part && portWanted('part') && roomOut(t, 'part')) trips.part = newPort('part', 'the-part-timer', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (who.includes('stock') && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
      for (const k of who) {
        if (trips[k] && !portStep(trips[k]!, figure[k], 1 / 60, t)) trips[k] = undefined
        const T = trips[k], d = T ? Math.hypot(T.at.x - she.p.x, T.at.z - she.p.z) : 9
        if (T) drawn(frame, figure[k], T.at)
        if (T && d < near && T.at.z < 1.3 && T.at.z > -2 && she.p.z < 1.3 && she.p.z > -2) { near = d; at = `${T.who} ${T.phase}>${T.aim} (${T.at.x.toFixed(2)}, ${T.at.z.toFixed(2)}) / she (${she.p.x.toFixed(2)}, ${she.p.z.toFixed(2)}) ${seconds.toFixed(1)} s` }
      }
      drawDoor(1 / 60, null)
      if (!ON_ORDER.orders.list.length && !trips.owner && !trips.part && !trips.stock) break
    }
    AISLE.in = null; AISLE.f = null; AISLE.list = []; NARROW_TURNS.length = 0
    return { near, at, seconds, waited: she.waited, rounds: she.rounds, left: ON_ORDER.orders.list.length }
  })
}
/** the driver signed for at the till and off out again as the stock keeper carries in what he's put down: how near the two of them came, and how long till the last of it's in */
function throughTheDoor() {
  const all = [order(1, 'food', FOOD)]
  return inTheShop(all, ({ at: clock, frame, put }) => {
    put(all[0]); signBy(1, 'driver')
    let T: PortTrip | undefined, near = 9, at = '', seconds = 0, k: Walk | null = null, from = 0, him = P(MEET.till.x, MEET.till.z), rounds = 0, there = true
    const fig = new THREE.Group(), his = new THREE.Group(), out = new THREE.Vector3(), room = () => true
    let front: DoorWalk | null = null
    for (let i = 0; i < 60 * 150 && ON_ORDER.orders.list.length; i++) {
      const t = clock(1000 / 60); seconds += 1 / 60
      HANDS(t, true, false)
      if (!T && portWanted('stock')) T = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
      if (T) { if (!portStep(T, fig, 1 / 60, t)) T = undefined; else drawn(frame, fig, T.at) }
      // (out from the till to his truck, and in to it again from the stacks a while after, over and over: at every point of the other's way there's a go of it)
      from += 1 / 60
      if (!k && from > 1.3) {
        if (rounds % 2 === 0) k = newWalk([him.clone(), P(1.17, 3.01), P(1.17, 3.61), P(1.23, 3.76), P(1.25, 4.41), P(0.96, 4.92), ...ROUND.map(([x, z]) => P(x, z))], 3.2, [holdAt(0, 6, () => comersIn(frame) || !stepMine('driver', true))], [2, 4])
        else if (standMine('driver')) { there = true; him = P(0.23, COL.stand); k = newWalk([him.clone(), P(0.96, 4.92), P(1.25, 4.41), P(1.23, 3.76), P(1.17, 3.61), P(1.17, 3.01), P(MEET.till.x, MEET.till.z)], 1.9, [holdAt(0, 6, () => !stepMine('driver', false))], [3, 5]) }
      }
      if (k) {
        front = byFront(front, k, his, frame, 1 / 60, { hands: 'free', back: rounds % 2 === 1 })
        walkOn(k, 'driver', 1 / 60, frame, room, out); him = out.clone(); stoodBy(front, frame, him); drawn(frame, his, him)
        if ((k.v > 0.05 || workingDoor(front)) && onStep(him.z)) stepMine('driver', !(rounds % 2))
        if (onStand(him.x, him.z)) standMine('driver')
        if (walkedAll(k)) { k = null; from = 0; if (!(rounds++ % 2)) { offHisFeet('driver'); there = false } }
      } else if (there) stoodAt('driver', frame, him.x, him.z)
      if (T && there) { const d = Math.hypot(T.at.x - him.x, T.at.z - him.z); if (d < near) { near = d; at = `${T.phase}>${T.aim}${T.load?.up ? ' boxes' : ''} (${T.at.x.toFixed(2)}, ${T.at.z.toFixed(2)}) / (${him.x.toFixed(2)}, ${him.z.toFixed(2)})` } }
    }
    offHisFeet('driver'); leaveDoor(front)
    return { near, at, seconds, rounds, left: ON_ORDER.orders.list.length }
  })
}

feature('一起把門口的貨搬進倉庫（第 1999 項）', () => {
  /** a body's 0.72 across (the world's metres), as the way in keeps them apart: in the floor's units */
  const BODY = 0.72 / SCALE
  scenario('還沒開店，老闆和倉儲一起搬，第二台車的貨由老闆簽收', ({ when, then, and }) => {
    when('兩人從頭一起搬五疊', (w) => { w.run = runIt(['owner', 'stock']) })
    then('沒有人從另一個人身上走過去', (w) => { expect((w.run as Run).near, (w.run as Run).at).toBeGreaterThan(BODY) })
    and('走道裡一次只有一個人抱著貨', (w) => { expect((w.run as Run).inside).toBe(0) })
    and('全部進倉庫，沒有漏掉的，也沒有還佔著的', (w) => { expect((w.run as Run).left).toBe(0) })
    and('第二台車簽的是老闆的名字', (w) => { expect((w.run as Run).signedBy).toBe('owner') })
    and('五疊在一分半鐘的時鐘裡搬完', (w) => { expect((w.run as Run).seconds).toBeLessThan(90) })
    and('門由他們的手（抱著箱子就用箱子前緣）開，沒有自己開關，沒有人穿過門扇，搬完門是關上的（第 2026 項）', (w) => { expect([LEAF.nobody, LEAF.into]).toEqual([0, 0]); expect((w.run as Run).open).toBeLessThan(0.02) })
  })
  // (item 2029, the owner's 「工讀生多半是打雜(打掃、洗碗、搬貨)」)
  scenario('工讀生跟倉儲一起搬，營業中也一樣', ({ when, then, and }) => {
    when('兩人從頭一起搬五疊', (w) => { w.runs = [false, true].map((open) => runIt(['stock', 'part'], { open })); w.alone = runIt(['stock'], { open: true }) })
    then('沒有人從另一個人身上走過去', (w) => { for (const r of w.runs as Run[]) expect(r.near, r.at).toBeGreaterThan(BODY) })
    and('走道裡一次只有一個人抱著貨，全部進倉庫', (w) => { for (const r of w.runs as Run[]) { expect(r.inside).toBe(0); expect(r.left).toBe(0) } })
    and('比倉儲一個人搬快', (w) => { expect((w.runs as Run[])[1].seconds).toBeLessThan((w.alone as Run).seconds * 0.85) })
  })
  scenario('沒有倉儲：工讀生自己搬；還沒開店，老闆跟他一起', ({ when, then, and }) => {
    when('從頭搬五疊', (w) => { w.runs = [runIt(['part'], { open: true }), runIt(['part', 'owner'])] })
    then('全部進倉庫，沒有人從另一個人身上走過去', (w) => { for (const r of w.runs as Run[]) { expect(r.left).toBe(0); expect(r.inside).toBe(0); expect(r.near, r.at).toBeGreaterThan(BODY) } })
    and('一個人也在兩分鐘的時鐘裡搬完', (w) => { expect((w.runs as Run[])[0].seconds).toBeLessThan(110) })
  })
  scenario('抱著貨站在櫃檯邊讓路的人，正好在吧台的門口：廚房裡的人等他走開才出來（第 2029 項）', ({ when, then, and }) => {
    when('兩個人一起搬，廚房裡一直有一位外場要出來', (w) => { w.runs = [runIt(['stock', 'part'], { open: true }), runIt(['stock', 'part']), runIt(['owner', 'stock']), runIt(['part', 'owner'])] })
    then('真的有人站在那裡讓過', (w) => { expect(Math.max(...w.runs.map((r: Run) => r.stands))).toBeGreaterThan(0.5) })
    and('外場沒有一次從他身上走過去', (w) => { for (const r of w.runs as Run[]) expect(r.met, `stood ${r.stands.toFixed(1)} s`).toBe(0) })
    and('等的時間不長', (w) => { for (const r of w.runs as Run[]) expect(r.stands).toBeLessThan(12) })
  })
  scenario('他從吧台的門走出來搬，搬完走回自己的位置', ({ when, then, and, but }) => {
    type Turn = ReturnType<typeof fromTheFloor>
    when('自己搬、跟倉儲、跟老闆', (w) => { w.runs = [fromTheFloor([]), fromTheFloor(['stock']), fromTheFloor(['owner'], { open: false })] })
    then('貨全部進倉庫，人回到位置，手上沒有留東西', (w) => { for (const r of w.runs as Turn[]) { expect(r.left).toBe(0); expect(r.held).toBe(0); expect(r.trip).toBeNull(); expect(r.home).toBeGreaterThan(0); expect(r.sets).toBeGreaterThan(0) } })
    and('一路上沒有跳一下，也沒有從別人身上走過去', (w) => { for (const r of w.runs as Turn[]) { expect(r.leap, r.at).toBeLessThan(0.07); expect(r.near, r.at).toBeGreaterThan(BODY) } })
    but('外場缺人叫他回來：手上這疊放好就走，剩下的倉儲搬完', () => {
      for (const call of [6, 11, 18]) { const r = fromTheFloor(['stock'], { call }); expect(r.left).toBe(0); expect(r.sets).toBeLessThanOrEqual(2); expect(r.near, r.at).toBeGreaterThan(BODY) }
    })
    and('老闆、倉儲已經在搬，他半路才空下來加入：讓路的地方一次只站一個人', () => {
      for (const o of [{ from: 1 }, { from: 5.8 }, { from: 16.2 }, { from: 0, call: 20.9 }]) { const r = fromTheFloor(['owner', 'stock'], { open: false, ...o }); expect(r.left).toBe(0); expect(r.near, r.at).toBeGreaterThan(BODY) }
    })
    and('他的下班時間到了，也是放好手上的再走，其他的留在門口', () => { const r = fromTheFloor([], { off: 12 }); expect(r.sets).toBe(1); expect(r.held).toBe(0); expect(r.left).toBeGreaterThan(0); expect(r.trip).toBeNull() })
  })
  // (the third of them walked through the one next in at the aisle's corner, and two of them stood on one spot by the counter's end; the stock keeper out to sign, through the part-timer in with a box)
  scenario('搬到一半倉儲才來：接手、出來簽收，三個人也不會撞在一起', ({ when, then }) => {
    when('倉儲第 5、9、15、22、41 秒才進來', (w) => {
      w.runs = [5, 9, 15, 22, 41].flatMap((after) => [runIt(['part', 'owner', 'stock'], { after }), runIt(['part', 'stock'], { after, open: true })])
    })
    then('全部進倉庫，沒有人從另一個人身上走過去', (w) => { for (const r of w.runs as Run[]) { expect(r.left).toBe(0); expect(r.inside).toBe(0); expect(r.near, r.at).toBeGreaterThan(BODY) } })
  })
  // (as it got dark a part-timer set out for the last of them by the bar's gate right behind the owner, on his way to light the stone lantern: a quarter of a body apart in the game)
  scenario('天黑了，老闆要去點門口的石燈籠：跟搬貨的人一個等一個', ({ when, then, and }) => {
    type Turn = ReturnType<typeof fromTheFloor>
    const apart = (runs: Turn[]) => { for (const r of runs) { expect(r.left).toBe(0); expect(r.lit).toBeGreaterThan(0); expect(r.near, r.at).toBeGreaterThan(BODY) } }
    when('工讀生先搬了，他等搬完再去；他先出門，工讀生等他回來再搬', (w) => {
      w.runs = [{ lamp: 2, from: 0 }, { lamp: 9, from: 0 }, { lamp: 0, from: 1.5 }, { lamp: 0, from: 6 }].flatMap((o) => [fromTheFloor([], { ...o, vans: 1, open: false }), fromTheFloor(['stock'], { ...o, vans: 1, open: false })])
    })
    then('燈籠點了，貨也全部進倉庫，路上沒有誰走進誰身上', (w) => { apart(w.runs as Turn[]) })
    and('玩家點了石燈籠，要他馬上去換蠟燭：抱貨的人先過，他再出去', () => { apart([1, 4, 8, 12].map((lamp) => fromTheFloor([], { lamp, asked: true, vans: 1, open: false }))) })
  })
  // (a part-timer with a stack in his arms and a server on her way out met in there, where there's room for one: less than half a body between them in the game)
  scenario('第一段走道窄的地方一次只過一個人：搬貨的人跟外場照同一個規則輪流', ({ when, then, and }) => {
    type Aisle = ReturnType<typeof alongTheAisle>
    when('外場在走道來來回回，半路停下來收一個位子，工讀生、倉儲照樣搬', (w) => {
      w.runs = [0.4, 1.6, 3.4, 5.8].flatMap((every) => [alongTheAisle(['part'], every), alongTheAisle(['part', 'stock'], every)])
    })
    then('在走道裡沒有誰走進誰身上', (w) => { for (const r of w.runs as Aisle[]) expect(r.near, r.at).toBeGreaterThan(BODY) })
    and('誰也沒有等到卡住：貨照樣全部搬進去，她也照樣來來回回', (w) => { for (const r of w.runs as Aisle[]) { expect(r.left).toBe(0); expect(r.seconds).toBeLessThan(110); expect(r.rounds).toBeGreaterThan(3); expect(r.waited).toBeLessThan(12) } })
  })
  scenario('只有老闆一個人在，也搬得完', ({ when, then }) => {
    when('老闆自己來', (w) => { w.run = runIt(['owner']) })
    then('全部進倉庫，門也是他自己開、自己關的', (w) => { expect((w.run as Run).left).toBe(0); expect((w.run as Run).seconds).toBeLessThan(110); expect([LEAF.nobody, LEAF.into]).toEqual([0, 0]); expect((w.run as Run).open).toBeLessThan(0.02) })
  })
  // (the stock keeper out with his arms full as the driver came in from the till: 0.03 apart in the doorway)
  scenario('掌櫃在收銀台簽收：送貨員進出門口，跟抱著貨的倉儲不會在門口撞上', ({ when, then, and }) => {
    when('送貨員一趟一趟進出，倉儲照樣搬', (w) => { w.run = throughTheDoor() })
    then('門口一次只走一個方向，兩人沒有疊在一起', (w) => { const r = w.run as ReturnType<typeof throughTheDoor>; expect(r.rounds).toBeGreaterThan(4); expect(r.near, r.at).toBeGreaterThan(BODY) })
    and('誰都沒有穿過門扇，門也沒有自己開關', () => { expect([LEAF.nobody, LEAF.into]).toEqual([0, 0]) })
    and('貨還是全部搬得進去', (w) => { const r = w.run as ReturnType<typeof throughTheDoor>; expect(r.left).toBe(0); expect(r.seconds).toBeLessThan(120) })
  })
  scenario('倉儲來上班，門口有簽好的貨：順手抱一疊進去', ({ then, and }) => {
    const comes = (o: { signed: boolean; open: boolean }) => {
      const all = [order(1, 'drinks', DRINKS)], lots = lotsOf(all[0].boxes).length
      return inTheShop(all, ({ at: clock, frame, put }) => {
        put(all[0]); if (o.signed) signBy(1, 'owner'); SHOP.open = o.open
        HANDS(clock(), false, false)
        let T = portAsHeComes('the-stock-keeper', { p: HOME.clone(), i: 17.5 })
        const came = T ? T.at.clone() : null, fig = new THREE.Group()
        let up = 0, seconds = 0
        for (let i = 0; T && i < 60 * 40; i++) { const t = clock(1000 / 60); seconds += 1 / 60; HANDS(t, true, false); if (!portStep(T, fig, 1 / 60, t)) T = null; else { drawn(frame, fig, T.at); if (T.load?.up) up ||= T.at.z } }
        return { came, up, seconds, left: ON_ORDER.orders.list.length, lots, shoved: DOOR_LOG.rows.find((x) => x.what.startsWith('open'))?.what }
      })
    }
    then('他從人行道走過來，先到貨堆，一路抱進倉庫；剩下的接著搬完', () => {
      const r = comes({ signed: true, open: false })
      expect(r.came!.z).toBeGreaterThan(4.6); expect(r.came!.x).toBeGreaterThan(2); expect(r.up).toBeGreaterThan(4.6)
      expect(r.left).toBe(0); expect(r.seconds).toBeLessThan(32)
    })
    and('門還關著，他兩手抱著箱子：用箱子前緣頂開，不是門自己開（第 2026 項）', () => { expect(comes({ signed: true, open: false }).shoved).toBe('open in hand'); expect([LEAF.nobody, LEAF.into]).toEqual([0, 0]) })
    and('還沒簽收、或已經開店，就照平常進店上班', () => { expect(comes({ signed: false, open: false }).came).toBeNull(); expect(comes({ signed: true, open: true }).came).toBeNull() })
  })
  scenario('老闆空著手要出來搬，送貨員請他簽名：先去簽', ({ then, and }) => {
    const all = [order(1, 'food', FOOD), order(2, 'goods', { 'supply:tissue': 30 })]
    const r = inTheShop(all, ({ at: clock, put }) => {
      put(all[0]); signBy(1, 'driver'); HANDS(clock(), false, true)
      const T = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null), fig = new THREE.Group(), was = T.aim
      for (let i = 0; i < 18; i++) { const t = clock(1000 / 60); HANDS(t, false, true); portStep(T, fig, 1 / 60, t) }
      const held = DOOR.held.size
      SIGNING.ask = { id: 2, who: 'owner', here: false, t: -1, done: false, at: clock(), tip: P(0, 0), k: 0 }
      const v0 = T.walk!.v, z0 = T.at.z
      { const t = clock(1000 / 60); HANDS(t, false, true); portStep(T, fig, 1 / 60, t) }
      const after = { aim: T.aim, held: DOOR.held.size, step: Math.abs(T.at.z - z0), v: T.walk!.v }
      let s = 0
      for (; s < 12 && !SIGNING.ask.here; s += 1 / 60) { const t = clock(1000 / 60); HANDS(t, false, true); portStep(T, fig, 1 / 60, t) }
      return { was, held, after, v0, s, at: T.at.clone() }
    })
    then('原本要搬的那疊讓出來，腳步不停，直接走到簽名的地方', () => {
      expect(r.was).toBe('stack'); expect(r.held).toBe(1)
      expect(r.after.aim).toBe('meet'); expect(r.after.held).toBe(0); expect(r.after.v).toBeGreaterThan(r.v0 * 0.6); expect(r.after.step).toBeLessThan(0.08)
    })
    and('幾秒內就站到簽名的位置', () => { expect(r.s).toBeLessThan(4); expect(Math.hypot(r.at.x - MEET.signer.x, r.at.z - MEET.signer.z)).toBeLessThan(0.05) })
  })
  scenario('老闆正抱著一疊在倉庫：空著手的倉儲來簽，不用等老闆', ({ then, and }) => {
    const asks = (arms: Porter[]) => inTheShop([order(1, 'food', FOOD)], ({ at: clock }) => {
      HANDS(clock(), true, true)
      for (const who of arms) DOOR.held.set(who, { by: who, who, up: true })
      return whoSigns(signersNow())
    })
    then('兩個人手上都空著，照順序是老闆', () => { expect(asks([])).toBe('owner') })
    and('老闆抱著箱子，換倉儲簽', () => { expect(asks(['owner'])).toBe('stock') })
    and('兩個人都抱著，等一下', () => { expect(asks(['owner', 'stock'])).toBe('wait') })
  })
  scenario('石燈籠前面那一欄還有貨：老闆先不去點燈；他在點燈時，搬貨的人等他', ({ then, and }) => {
    const all = [order(1, 'food', FOOD), order(2, 'drinks', DRINKS)]
    then('一台車的貨疊在左邊兩欄，照樣點得到燈；第三欄也放了箱子就先不去', () => {
      const r = inTheShop(all, ({ put }) => { const none = byLantern(); put(all[0]); const one = byLantern(); put(all[1]); return [none, one, byLantern()] })
      expect(r).toEqual([false, false, true])
    })
    and('他站在貨前面，那塊地就是他的', () => {
      const r = inTheShop(all, ({ at: clock, frame }) => {
        clock(1000)
        atStacks('the-owner', frame.localToWorld(P(0.55, 4.9))); const taken = standMine('driver')
        clock(1000)
        atStacks('the-owner', frame.localToWorld(P(1.2, 2.4)))
        return [taken, standMine('driver')]
      })
      expect(r).toEqual([false, true])
    })
  })
  scenario('門口的貨放著，老闆什麼時候才要為它停火（第 2029 項：工讀生也算有人搬）', ({ then, but, and }) => {
    const asIf = (stock: boolean, part: { in: boolean; rest?: boolean } | null, f: () => void) => {
      const clock = performance.now, was = { ...DOOR }
      performance.now = () => 5e6
      try {
        DOOR.stockAt = stock ? 5e6 : -1e9; DOOR.stock = { in: stock, free: true }; DOOR.partAt = part ? 5e6 : -1e9; DOOR.part = { in: false, free: true, ...part }
        f()
      } finally { performance.now = clock; Object.assign(DOOR, { stock: was.stock, stockAt: was.stockAt, part: was.part, partAt: was.partAt, held: was.held, inside: was.inside, insideAt: was.insideAt }) }
    }
    then('倉儲在、或工讀生在：有人會搬，老闆不停火', () => { asIf(true, null, () => expect(keeperAbout()).toBe(true)); asIf(false, { in: true }, () => expect(keeperAbout()).toBe(true)) })
    but('兩個都不在，或工讀生去吃飯：只剩老闆', () => { asIf(false, null, () => expect(keeperAbout()).toBe(false)); asIf(false, { in: true, rest: true }, () => expect(keeperAbout()).toBe(false)) })
    and('工讀生抱著貨在裡面時，不叫倉儲迎面出來簽名；他放好了就可以', () => asIf(true, { in: true }, () => {
      DOOR.inside = 'the-part-timer'; DOOR.insideAt = 5e6; DOOR.held = new Map([['1:0', { by: 'the-part-timer', who: 'part', at: true, up: true }]])
      expect(signersNow().stock.free).toBe(false)
      DOOR.held = new Map()
      expect(signersNow().stock.free).toBe(true)
    }))
  })
  scenario('簽收的兩個人不擋著搬貨的人', ({ then, and }) => {
    then('送貨員與簽收的人站在貨前一步外，搬貨的人從中間過得去', () => {
      for (const p of [MEET.driver, MEET.signer]) expect(p.z - COL.stand).toBeGreaterThan(BODY)
      for (const p of [MEET.driver, MEET.signer]) expect(onStand(p.x, p.z)).toBe(false)
    })
    and('貨前那塊地一次站一個人：第一個人走開（或不再動）以前，別人要等', () => {
      const clock = performance.now
      let t = 5e6
      performance.now = () => t
      try {
        DOOR.standAt = -1e9
        expect(standMine('driver')).toBe(true); t += 100
        expect(standMine('the-owner')).toBe(false); t += 100
        expect(standMine('driver')).toBe(true); t += 400
        expect(standMine('the-owner')).toBe(true)
      } finally { performance.now = clock; DOOR.standAt = -1e9 }
    })
  })
})
