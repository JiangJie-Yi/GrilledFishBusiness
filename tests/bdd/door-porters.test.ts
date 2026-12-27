// (item 1999) The owner and the stock keeper seeing to what's by the front door together, run as the game runs them (shops/grill/guestbar/porter): nobody walks through anybody, all of it ends
// up in the stock room, and nothing's left spoken for.
import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { packed, type Order } from '@/game/stock/deliveries'
import { placesFor } from '@/game/stock/doorStack'
import { lotsOf } from '@/game/stock/vanRun'
import { SHOP } from '@/game/world/shopState'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { BEFORE, COL, DOOR, drawDoor, IN_BY, MEET, onStand, standMine } from '@/shops/grill/guestbar/doorBoxes'
import { newPort, portStep, portWanted, type PortTrip } from '@/shops/grill/guestbar/porter'
import { SIGNING, SIGNS } from '@/shops/grill/guestbar/vanNow'
import { downBy, ON_ORDER, signBy } from '@/shops/grill/stock/onOrder'

const P = (x: number, z: number) => new THREE.Vector3(x, 0, z), SCALE = 2.41
/** the way in from the road to the stock room as the shop lies (guestbar/delivery works it out) */
const PTS = [P(-4.35, 5.1), P(-3.79, 4.95), P(BEFORE.driver.x, BEFORE.driver.z), P(0.96, 4.92), P(1.25, 4.41), P(1.23, 3.76), P(1.17, 3.61), P(1.17, 3.01), P(1, 1.86), P(1, 1.65), P(1, 0.6), P(1, -0.6), P(1, -1.6),
  P(1, -2.52), P(0.5, -3.07), P(-4.32, -3.21), P(-4.07, -3.84), P(-3.94, -4.48), P(-3.8, -4.68)]
const SPOTS = [P(-3.36, -5.3), P(-3.71, -5.3), P(-3.36, -5.07), P(-3.71, -5.07)], HOME = P(-3.5, -4.62)
const FOOD = { Salmon: 40, Aji: 40, Saury: 40, Rice: 40, Chicken: 40, 'season:salt': 30 }, DRINKS = { 'drink:beer': 48, 'drink:cola': 24, 'drink:tea': 24 }

type Run = { near: number; at: string; left: number; seconds: number; inside: number; signedBy: string | undefined }
/** the two of them at it from the first, a second lot to be signed for as they carry the first in; how near they ever came to each other, and how it ended */
function runIt(who: ('owner' | 'stock')[]): Run {
  const doc = globalThis as unknown as { document?: unknown }, had = doc.document, clock = performance.now
  let t = 1e6
  performance.now = () => t
  doc.document = { documentElement: { lang: 'zh-TW' }, hidden: false, addEventListener() {} }
  const wasBed = BOSS_BODY.bed, wasOpen = SHOP.open
  BOSS_BODY.bed = 'off'; SHOP.open = false
  try {
    const scene = new THREE.Scene(), frame = new THREE.Group(), slots = Array.from({ length: 24 }, () => new THREE.Object3D())
    frame.scale.setScalar(SCALE); scene.add(frame); scene.updateMatrixWorld(true)
    DOOR.scene = { frame, counters: [], way: () => ({ pts: PTS, front: 2, far: 4, door: 6, cut: 8, sign: P(0.9, 1.6), lane: 16, gate: P(-4, -4.2), back: -4.4, spots: SPOTS, stands: SPOTS.map((s) => P(s.x, s.z + 0.4)) }), room: () => true, under: () => 0, float: () => {} } as unknown as typeof DOOR.scene
    DOOR.cargo = { root: new THREE.Group(), slots, show: () => {} } as unknown as typeof DOOR.cargo
    const all: Order[] = [{ id: 1, van: 'food', boxes: packed(FOOD), paid: 1, at: 0, due: 900 }, { id: 2, van: 'drinks', boxes: packed(DRINKS), paid: 1, at: 0, due: 918 }]
    ON_ORDER.orders = { next: 3, list: all }
    const put = (o: Order) => { const at = placesFor(ON_ORDER.orders.list, o)!; lotsOf(o.boxes).forEach((ks, i) => downBy(o.id, ks, at[i])) }
    put(all[0]); signBy(1, 'driver')
    const trips: Partial<Record<'owner' | 'stock', PortTrip>> = {}, figure = { owner: new THREE.Group(), stock: new THREE.Group() }
    let near = 9, at = '', inside = 0, down = false, signedBy: string | undefined, seconds = 0
    for (let i = 0; i < 60 * 150; i++) {
      t += 1000 / 60; seconds += 1 / 60
      ON_ORDER.seenAt = t
      DOOR.stock = { in: who.includes('stock'), free: true, rest: false }; DOOR.stockAt = t
      DOOR.ownerFree = who.includes('owner'); DOOR.ownerAt = t
      // (the next van's, once there's room for all of it: its driver asks for a name)
      const next = ON_ORDER.orders.list.find((o) => o.id === 2)
      if (!down && next && placesFor(ON_ORDER.orders.list, next) && standMine('driver')) { put(next); down = true; SIGNING.ask = { id: 2, who: 'owner', here: false, t: -1, done: false, at: t, tip: P(0, 0), k: 0 } }
      const ask = SIGNING.ask
      if (ask && ask.t < 0 && ask.here) ask.t = 0
      else if (ask && ask.t >= 0 && (ask.t += 1 / 60) >= SIGNS.done) { ask.done = true; signBy(2, 'owner'); signedBy = ON_ORDER.orders.list.find((o) => o.id === 2)?.signed; SIGNING.ask = null }
      if (who.includes('owner') && !trips.owner && portWanted('owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
      if (who.includes('stock') && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
      for (const w of who) if (trips[w] && !portStep(trips[w]!, figure[w], 1 / 60, t)) trips[w] = undefined
      const a = trips.owner, b = trips.stock
      if (a && b) {
        const d = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z)
        if (d < near) { near = d; at = `${a.phase}>${a.aim} (${a.at.x.toFixed(2)}, ${a.at.z.toFixed(2)}) / ${b.phase}>${b.aim} (${b.at.x.toFixed(2)}, ${b.at.z.toFixed(2)})` }
        if (a.load?.up && b.load?.up && a.at.z < 1.6 && b.at.z < 1.6) inside++
      }
      drawDoor(1 / 60, null)
      if (!ON_ORDER.orders.list.length && !a && !b && !DOOR.floor.length) break
    }
    return { near, at, left: ON_ORDER.orders.list.length + DOOR.held.size + DOOR.floor.length, seconds, inside, signedBy }
  } finally {
    performance.now = clock; doc.document = had
    BOSS_BODY.bed = wasBed; SHOP.open = wasOpen; DOOR.scene = null; DOOR.cargo = null; SIGNING.ask = null
  }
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
  })
  scenario('只有老闆一個人在，也搬得完', ({ when, then }) => {
    when('老闆自己來', (w) => { w.run = runIt(['owner']) })
    then('全部進倉庫', (w) => { expect((w.run as Run).left).toBe(0); expect((w.run as Run).seconds).toBeLessThan(110) })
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
