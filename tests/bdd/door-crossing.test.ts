// (item 1999, its review) The two who carry in what's by the front door, walking it as the game has them (guestbar/porter), an afternoon of three vans at a time: the stock keeper asked to put his
// name to one while the owner's on his way in with a stack doesn't walk through him, wherever there's no room for a step aside; everything's in, once, and nobody's left standing
import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { packed, type Order } from '@/game/stock/deliveries'
import { placesFor, whoSigns } from '@/game/stock/doorStack'
import { lotsOf } from '@/game/stock/vanRun'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { SHOP } from '@/game/world/shopState'
import { FIGURES, STORE_PASS } from '@/shops/grill/bar'
import { BEFORE, DOOR, drawDoor, IN_BY, signersNow, standMine } from '@/shops/grill/guestbar/doorBoxes'
import { newPort, portStep, portWanted, type PortTrip } from '@/shops/grill/guestbar/porter'
import { SIGNING, SIGNS } from '@/shops/grill/guestbar/vanNow'
import { YARD_PLACE } from '@/shops/grill/guestbar/yardPlace'
import { downBy, ON_ORDER, signBy } from '@/shops/grill/stock/onOrder'

const P = (x: number, z: number) => new THREE.Vector3(x, 0, z), FPS = 30
/** the way in from the road to the stock room, the places on its floor and the stock keeper's own, as the shop lies (guestbar/delivery works them out); half a metre and more across, a body (its units) */
const PTS = [P(-4.35, 5.1), P(-3.79, 4.95), P(BEFORE.driver.x, BEFORE.driver.z), P(0.96, 4.92), P(1.25, 4.41), P(1.23, 3.76), P(1.17, 3.61), P(1.17, 3.01), P(1, 1.86), P(1, 1.65), P(1, 0.6), P(1, -0.6),
  P(1, -1.6), P(1, -2.52), P(0.5, -3.07), P(-4.32, -3.21), P(-4.07, -3.84), P(-3.94, -4.48), P(-3.8, -4.68)]
const SPOTS = [P(-3.36, -5.3), P(-3.71, -5.3), P(-3.36, -5.07), P(-3.71, -5.07)], HOME = P(-3.5, -4.62), BODY = 0.3
const GOODS: [Order['van'], Record<string, number>][] = [['food', { Salmon: 40, Aji: 40, Saury: 40, Rice: 40, Chicken: 40, 'season:salt': 30 }], ['drinks', { 'drink:beer': 48, 'drink:cola': 24 }], ['goods', { 'supply:tissue': 60, Charcoal: 60 }]]

/** one afternoon, the vans down at `down` (s) and the stock keeper there from `comes`: how near the two came, how much came in, and by when */
function afternoon(down: readonly number[], comes: number, room: boolean) {
  const doc = globalThis as unknown as { document?: unknown }, had = doc.document, clock = performance.now, wasIn = ON_ORDER.stockIn
  let t = 1e6, near = 9, done = -1, asked = -1, waited = 0, boxes = 0
  performance.now = () => t
  doc.document = { documentElement: { lang: 'zh-TW' }, hidden: false, addEventListener() {} }
  BOSS_BODY.bed = 'off'; SHOP.open = false; YARD_PLACE.ground = [-4.7, 3.9, 2.87, 6.4]
  const stock: Record<string, number> = {}, scene = new THREE.Scene(), frame = new THREE.Group()
  ON_ORDER.stockIn = (g) => { for (const [k, n] of Object.entries(g)) stock[k] = (stock[k] ?? 0) + n }
  frame.scale.setScalar(2.41); scene.add(frame); scene.updateMatrixWorld(true)
  DOOR.scene = { frame, counters: [], way: () => ({ pts: PTS, front: 2, far: 4, door: 6, cut: 8, sign: P(0.9, 1.6), lane: 16, gate: P(-4, -4.2), back: -4.4, spots: SPOTS, stands: SPOTS.map((s) => P(s.x, s.z + 0.4)) }), room: () => room, under: () => 0, float: () => {} } as unknown as typeof DOOR.scene
  DOOR.cargo = { root: new THREE.Group(), slots: Array.from({ length: 40 }, () => new THREE.Object3D()), show: () => {} } as unknown as typeof DOOR.cargo
  const all: Order[] = GOODS.map(([van, g], i) => ({ id: i + 1, van, boxes: packed(g), paid: 1, at: 0, due: 900 + i * 18 }))
  ON_ORDER.orders = { next: 4, list: all }
  boxes = all.reduce((n, o) => n + o.boxes.length, 0)
  const trips: { owner?: PortTrip; stock?: PortTrip } = {}, fig = { owner: new THREE.Group(), stock: new THREE.Group() }
  fig.owner.userData.staffId = 'the-owner'; fig.stock.userData.staffId = 'the-stock-keeper'; frame.add(fig.owner, fig.stock); FIGURES.clear(); fig.stock.position.copy(HOME)
  for (let i = 0; i < FPS * 300; i++) {
    t += 1000 / FPS
    const s = i / FPS, dt = 1 / FPS, list = ON_ORDER.orders.list, o = list.find((x) => !x.signed), here = s > comes
    ON_ORDER.seenAt = DOOR.stockAt = DOOR.ownerAt = t
    DOOR.stock = { in: here, free: true }; DOOR.ownerFree = true
    // (the driver, as guestbar/delivery has him: all of it down once there's room, then a name asked for, and nobody's in the end)
    if (!o) { asked = -1; SIGNING.ask = null } else if (asked !== o.id) {
      const at = s > down[o.id - 1] && standMine('driver') ? placesFor(list, o) : null
      if (at) { lotsOf(o.boxes).forEach((ks, k) => downBy(o.id, ks, at[k])); asked = o.id; waited = 0; SIGNING.ask = null }
    } else {
      const a = SIGNING.ask
      if (!a) {
        waited += dt
        const who = waited > 28 ? null : whoSigns(signersNow(), waited)
        if (who === null) signBy(o.id, 'driver'); else if (who !== 'wait') SIGNING.ask = { id: o.id, who, here: false, t: -1, done: false, at: t, tip: P(0, 0), k: 0 }
      } else if (a.t < 0 && !a.here) { waited += dt; if (t - a.at > 14000) SIGNING.ask = null } else if (a.t < 0) a.t = 0; else if ((a.t += dt) >= SIGNS.done) { a.done = true; signBy(o.id, a.who); SIGNING.ask = null }
    }
    if (!trips.owner && portWanted('owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
    if (here) { STORE_PASS.at = t; STORE_PASS.clear = trips.stock ? trips.stock.at.z > -3.5 : true } else STORE_PASS.at = -1e9
    if (here && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
    for (const w of ['owner', 'stock'] as const) {
      const T = trips[w]
      if (!T) { if (w === 'owner') FIGURES.delete(fig.owner); else if (here) { fig.stock.position.copy(HOME); fig.stock.updateWorldMatrix(true, false); FIGURES.set(fig.stock, 'other') } continue }
      if (!portStep(T, fig[w], dt, t)) { trips[w] = undefined; continue }
      fig[w].position.copy(T.at); fig[w].updateWorldMatrix(true, false); FIGURES.set(fig[w], w === 'owner' ? 'owner' : 'other')
    }
    if (trips.owner && trips.stock) near = Math.min(near, Math.hypot(trips.owner.at.x - trips.stock.at.x, trips.owner.at.z - trips.stock.at.z))
    drawDoor(dt, null)
    if (!ON_ORDER.orders.list.length && !trips.owner && !trips.stock && !DOOR.floor.length) { done = s; break }
  }
  const want: Record<string, number> = {}
  for (const o of all) for (const b of o.boxes) for (const [k, n] of Object.entries(b.goods)) if (!k.startsWith('drink:')) want[k] = (want[k] ?? 0) + n
  performance.now = clock; doc.document = had; ON_ORDER.stockIn = wasIn
  STORE_PASS.at = -1e9; STORE_PASS.until = 0; STORE_PASS.clear = false; DOOR.scene = null; DOOR.cargo = null; SIGNING.ask = null; DOOR.held.clear(); DOOR.slots.clear(); DOOR.floor.length = 0; FIGURES.clear()
  DOOR.stepAt = DOOR.standAt = DOOR.insideAt = DOOR.comingAt = DOOR.ownerAt = DOOR.stockAt = -1e9; ON_ORDER.orders = { next: 1, list: [] }
  return { near, done, boxes, asOrdered: Object.keys(want).every((k) => stock[k] === want[k]) }
}

feature('搬貨的兩個人在走道上交會（第 1999 項的審查）', () => {
  scenario('倉儲出去簽名，不會從抱著貨進來的老闆身上穿過去；貨都進倉庫，一箱不多一箱不少', ({ when, then, and }) => {
    when('三台車接著來，倉儲在老闆搬到一半時進門，錯開幾秒各走一遍；走道有沒有地方讓都一樣', (w) => {
      w.runs = [true, false].flatMap((room) => Array.from({ length: 24 }, (_, i) => afternoon([18 + (i % 5) * 2, 53 + (i % 7) * 2, 72 + (i % 4) * 3], 56 + (i % 6) * 1.7, room)))
    })
    then('兩個人的身體從頭到尾沒有碰在一起', (w) => { expect(Math.min(...w.runs.map((x: { near: number }) => x.near))).toBeGreaterThan(BODY) })
    and('全部搬完，沒有人卡在路上', (w) => { expect(w.runs.filter((x: { done: number }) => x.done < 0)).toEqual([]) })
    and('進庫存的就是訂的那些', (w) => { expect(w.runs.every((x: { asOrdered: boolean }) => x.asOrdered)).toBe(true) })
  })
})
