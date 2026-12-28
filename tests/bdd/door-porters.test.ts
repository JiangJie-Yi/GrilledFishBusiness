// (item 1999) The owner and the stock keeper seeing to what's by the front door together, run as the game runs them (shops/grill/guestbar/porter): nobody walks through anybody, all of it ends
// up in the stock room, and nothing's left spoken for.
import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { packed, type Order } from '@/game/stock/deliveries'
import { placesFor, whoSigns, type Porter } from '@/game/stock/doorStack'
import { lotsOf } from '@/game/stock/vanRun'
import { SHOP } from '@/game/world/shopState'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { atStacks, BEFORE, byLantern, COL, DOOR, drawDoor, IN_BY, MEET, onStand, onStep, ROUND, signersNow, standMine, stepMine } from '@/shops/grill/guestbar/doorBoxes'
import { newPort, portAsHeComes, portStep, portWanted, type PortTrip } from '@/shops/grill/guestbar/porter'
import { byFront, comersIn, holdAt, newWalk, offHisFeet, stoodAt, stoodBy, walkedAll, walkOn, type Walk } from '@/shops/grill/guestbar/courierWalk'
import { DOORS, SHOP_ME } from '@/game/world/doorHands'
import { DOOR_LOG, leaveDoor, LIVE, runFront, workingDoor, type DoorWalk } from '@/shops/grill/staff/doorRun'
import { YARD_PLACE } from '@/shops/grill/guestbar/yardPlace'
import { SIGNING, SIGNS } from '@/shops/grill/guestbar/vanNow'
import { downBy, ON_ORDER, signBy } from '@/shops/grill/stock/onOrder'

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
/** the shop as they're run in it: the clock (ms) in `at`, what's on order `all`; put back as it was after */
function inTheShop<X>(all: Order[], go: (w: { at: (ms?: number) => number; frame: THREE.Group; put: (o: Order) => void }) => X): X {
  const doc = globalThis as unknown as { document?: unknown }, had = doc.document, clock = performance.now, wasBed = BOSS_BODY.bed, wasOpen = SHOP.open, wasGround = YARD_PLACE.ground
  let t = 1e6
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
const HANDS = (t: number, stock: boolean, owner: boolean) => { ON_ORDER.seenAt = t; DOOR.stock = { in: stock, free: true, rest: false }; DOOR.stockAt = t; DOOR.ownerFree = owner; DOOR.ownerAt = t }

type Run = { near: number; at: string; left: number; seconds: number; inside: number; signedBy: string | undefined; open: number }
/** the two of them at it from the first, a second lot to be signed for as they carry the first in; how near they ever came to each other, and how it ended */
function runIt(who: ('owner' | 'stock')[]): Run {
  const all: Order[] = [order(1, 'food', FOOD), order(2, 'drinks', DRINKS)]
  return inTheShop(all, ({ at: clock, frame, put }) => {
    put(all[0]); signBy(1, 'driver')
    const trips: Partial<Record<'owner' | 'stock', PortTrip>> = {}, figure = { owner: new THREE.Group(), stock: new THREE.Group() }
    let near = 9, at = '', inside = 0, down = false, signedBy: string | undefined, seconds = 0
    for (let i = 0; i < 60 * 150; i++) {
      const t = clock(1000 / 60); seconds += 1 / 60
      HANDS(t, who.includes('stock'), who.includes('owner'))
      // (the next van's, once there's room for all of it: its driver asks for a name)
      const next = ON_ORDER.orders.list.find((o) => o.id === 2)
      if (!down && next && placesFor(ON_ORDER.orders.list, next) && standMine('driver')) { put(next); down = true; SIGNING.ask = { id: 2, who: 'owner', here: false, t: -1, done: false, at: t, tip: P(0, 0), k: 0 } }
      const ask = SIGNING.ask
      if (ask && ask.t < 0 && ask.here) ask.t = 0
      else if (ask && ask.t >= 0 && (ask.t += 1 / 60) >= SIGNS.done) { ask.done = true; signBy(2, 'owner'); signedBy = ON_ORDER.orders.list.find((o) => o.id === 2)?.signed; SIGNING.ask = null }
      if (who.includes('owner') && !trips.owner && portWanted('owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (who.includes('stock') && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
      for (const w of who) if (trips[w]) { if (!portStep(trips[w]!, figure[w], 1 / 60, t)) trips[w] = undefined; else drawn(frame, figure[w], trips[w]!.at) }
      const a = trips.owner, b = trips.stock
      if (a && b) {
        const d = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z)
        if (d < near) { near = d; at = `${a.phase}>${a.aim} (${a.at.x.toFixed(2)}, ${a.at.z.toFixed(2)}) / ${b.phase}>${b.aim} (${b.at.x.toFixed(2)}, ${b.at.z.toFixed(2)})` }
        if (a.load?.up && b.load?.up && a.at.z < 1.6 && b.at.z < 1.6) inside++
      }
      drawDoor(1 / 60, null)
      if (!ON_ORDER.orders.list.length && !a && !b && !DOOR.floor.length) break
    }
    for (let i = 0; i < 60; i++) clock(1000 / 60)
    return { near, at, left: ON_ORDER.orders.list.length + DOOR.held.size + DOOR.floor.length, seconds, inside, signedBy, open: LIVE.front.leaf.k }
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
