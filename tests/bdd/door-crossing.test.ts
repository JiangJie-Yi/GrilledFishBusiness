// (item 1999, its review) The two who carry in what's by the front door, walking it as the game has them (guestbar/porter), an afternoon of three vans at a time: the stock keeper asked to put his
// name to one while the owner's on his way in with a stack doesn't walk through him, wherever there's no room for a step aside; everything's in, once, and nobody's left standing
import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { packed, type Order } from '@/game/stock/deliveries'
import { placesFor, whoSigns } from '@/game/stock/doorStack'
import { lotsOf } from '@/game/stock/vanRun'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { ON_WAY, SHOP } from '@/game/world/shopState'
import { doorComing } from '@/game/world/slideDoor'
import { FIGURES, STORE_PASS } from '@/shops/grill/bar'
import { BEFORE, DOOR, drawDoor, IN_BY, signersNow, standMine } from '@/shops/grill/guestbar/doorBoxes'
import { newPort, portStep, portWanted, roomOut, type PortTrip } from '@/shops/grill/guestbar/porter'
import { DOOR_ASK, SIGNING, SIGNS, VAN_NOW } from '@/shops/grill/guestbar/vanNow'
import { YARD_PLACE } from '@/shops/grill/guestbar/yardPlace'
import { downBy, ON_ORDER, signBy } from '@/shops/grill/stock/onOrder'

const P = (x: number, z: number) => new THREE.Vector3(x, 0, z), FPS = 30
/** the way in from the road to the stock room, the places on its floor and the stock keeper's own, as the shop lies (guestbar/delivery works them out); half a metre and more across, a body (its units) */
const PTS = [P(-4.35, 5.1), P(-3.79, 4.95), P(BEFORE.driver.x, BEFORE.driver.z), P(0.96, 4.92), P(1.25, 4.41), P(1.23, 3.76), P(1.17, 3.61), P(1.17, 3.01), P(1, 1.86), P(1, 1.65), P(1, 0.6), P(1, -0.6),
  P(1, -1.6), P(1, -2.52), P(0.5, -3.07), P(-4.32, -3.21), P(-4.07, -3.84), P(-3.94, -4.48), P(-3.8, -4.68)]
const SPOTS = [P(-3.36, -5.3), P(-3.71, -5.3), P(-3.36, -5.07), P(-3.71, -5.07)], HOME = P(-3.5, -4.62), BODY = 0.3
const GOODS: [Order['van'], Record<string, number>][] = [['food', { Salmon: 40, Aji: 40, Saury: 40, Rice: 40, Chicken: 40, 'season:salt': 30 }], ['drinks', { 'drink:beer': 48, 'drink:cola': 24 }], ['goods', { 'supply:tissue': 60, Charcoal: 60 }]]

/** a customer on their way out from the aisle's end, `dt` s on: they let whoever's in the doorway through first, stop in it themselves a while (their umbrella), then go on out into the street */
const OUTWARD = [[1, 1.86], [1.17, 3.01], [1.17, 3.3], [1.23, 3.76], [1.3, 4.6], [1.3, 6.6]].map(([x, z]) => P(x, z)), GOES = 0.75, STOPS = 2.6
type Leaver = { i: number; at: THREE.Vector3; stop: number }
const inDoorway = (p: THREE.Vector3) => p.z > 2.9 && p.z < 4.7 && p.x > 0.6
function leaving(g: Leaver, dt: number, others: readonly THREE.Vector3[]): boolean {
  if (others.some((o) => (g.i < 2 && g.at.z > 2.6 && inDoorway(o)) || (o.z > g.at.z && Math.hypot(o.x - g.at.x, o.z - g.at.z) < 0.45))) return true
  if (g.i === 3 && (g.stop += dt) < STOPS) return true
  const to = OUTWARD[g.i], l = g.at.distanceTo(to), d = GOES * dt
  if (l <= d) { g.at.copy(to); g.i++ } else g.at.lerp(to, d / l)
  return g.i < OUTWARD.length
}

/** a customer up from the street, a moment at the door, and in by it past the genkan (GuestBar3D): at the door they let whoever's coming out through first, and keep behind one going in before them */
const INWARD = [[1.301, 6.62], [1.301, 4.35], [1.23, 3.76], [1.17, 3.01], [1, 1.86]].map(([x, z]) => P(x, z)), COMES = 1.32, KNOCKS = 1.1
function calling(g: Leaver, dt: number, others: readonly { x: number; z: number; vz: number }[], staff: boolean): boolean {
  if (g.i === 2 && g.at.z > 4.3 && ((g.stop += dt) < KNOCKS || staff || others.some((p) => doorComing(false, p.x - 1.152, p.z - 3.47, p.vz)))) return true
  if (g.i >= 2 && others.some((p) => p.z < g.at.z && p.vz <= 0.05 && Math.hypot(p.x - g.at.x, p.z - g.at.z) < 0.45)) return true
  const to = INWARD[g.i], l = g.at.distanceTo(to), d = COMES * dt
  if (l <= d) { g.at.copy(to); g.i++ } else g.at.lerp(to, d / l)
  return g.i < INWARD.length
}

/** one afternoon, the vans down at `down` (s) and the stock keeper there from `comes`: how near the two came, how much came in, and by when; `goes`, a customer off out then, and how near either came to them;
 * `calls`, customers coming in from then on (the stock keeper alone at it, the owner at his hearth), and how long each was kept out in the street for him, and at the door (`atDoor`);
 * `drives`, the driver on his way out from the till by the door then, three seconds of it: how long one with a stack was on the ground between (`met`, s); `part`, a part-timer in the stock keeper's
 * place, in from the first and out by the bar's gate (item 2029) */
function afternoon(down: readonly number[], comes: number, room: boolean, goes = Infinity, calls: readonly number[] = [], drives = Infinity, part = false) {
  const doc = globalThis as unknown as { document?: unknown }, had = doc.document, clock = performance.now, wasIn = ON_ORDER.stockIn
  let t = 1e6, near = 9, done = -1, asked = -1, waited = 0, boxes = 0, byGuest = 9
  const guest = new THREE.Group(), asks = DOOR_ASK.waits, upTo = DOOR_ASK.comes
  let g: Leaver | null = null, c: Leaver | null = null, called = 0, held = 0, kept = 0, met = 0, atDoor = 0
  const before = P(0, 0)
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
  fig.owner.userData.staffId = 'the-owner'; fig.stock.userData.staffId = part ? 'the-part-timer' : 'the-stock-keeper'; frame.add(fig.owner, fig.stock, guest); FIGURES.clear(); fig.stock.position.copy(HOME)
  for (let i = 0; i < FPS * 300; i++) {
    t += 1000 / FPS
    const s = i / FPS, dt = 1 / FPS, list = ON_ORDER.orders.list, o = list.find((x) => !x.signed), here = !part && s > comes
    ON_ORDER.seenAt = DOOR.stockAt = DOOR.ownerAt = t
    DOOR.stock = { in: here, free: true }; DOOR.ownerFree = !calls.length
    if (part) { DOOR.part = { in: true, free: true }; DOOR.partAt = t }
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
    if (s >= goes && s - dt < goes) g = { i: 1, at: OUTWARD[0].clone(), stop: 0 }
    if (g && !leaving(g, dt, [trips.owner, trips.stock].flatMap((T) => (T ? [T.at] : [])))) g = null
    if (s > drives && s < drives + 3) VAN_NOW.outAt = t
    // (the next of those coming in sets out once the one before's in, and nobody of the shop's own is in the doorway or has his turn at it)
    if (!c && s >= calls[called]) { if (t - Math.max(ON_WAY.door, VAN_NOW.turnAt) > 400) { c = { i: 1, at: INWARD[0].clone(), stop: 0 }; called++; held = 0 } else kept = Math.max(kept, held += dt) }
    if (c && !calling(c, dt, trips.stock ? [{ x: trips.stock.at.x, z: trips.stock.at.z, vz: (trips.stock.at.z - before.z) / dt }] : [], t - ON_WAY.door < 400)) c = null
    if (c) atDoor = Math.max(atDoor, c.stop)
    if (trips.stock) before.copy(trips.stock.at)
    DOOR_ASK.comes = () => !!c
    g ??= c
    if (g) { guest.position.copy(g.at); guest.updateWorldMatrix(true, false); FIGURES.set(guest, 'other') } else FIGURES.delete(guest)
    // (coming in, they wait outside for whoever's on their way out, as GuestBar3D has it)
    DOOR_ASK.waits = (out) => (c ? out && c.at.z > 3.6 && c.at.z < 4.33 : !out && !!g && g.at.z > 2.2 && g.at.z < 4.6)
    if (!trips.owner && portWanted('owner')) trips.owner = newPort('owner', 'the-owner', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
    if (here) { STORE_PASS.at = t; STORE_PASS.clear = trips.stock ? trips.stock.at.z > -3.5 : true } else STORE_PASS.at = -1e9
    if (here && !trips.stock && portWanted('stock')) trips.stock = newPort('stock', 'the-stock-keeper', HOME.clone(), 0, 17.5, { p: HOME.clone(), i: 17.5 })
    if (part && !trips.stock && portWanted('part') && roomOut(t, 'part')) trips.stock = newPort('part', 'the-part-timer', P(IN_BY.x, IN_BY.z), 0, IN_BY.i, null)
    for (const w of ['owner', 'stock'] as const) {
      const T = trips[w]
      if (!T) { if (w === 'owner') FIGURES.delete(fig.owner); else if (here) { fig.stock.position.copy(HOME); fig.stock.updateWorldMatrix(true, false); FIGURES.set(fig.stock, 'other') } else FIGURES.delete(fig.stock); continue }
      if (!portStep(T, fig[w], dt, t)) { trips[w] = undefined; continue }
      fig[w].position.copy(T.at); fig[w].updateWorldMatrix(true, false); FIGURES.set(fig[w], w === 'owner' ? 'owner' : 'other')
    }
    if (trips.owner && trips.stock) near = Math.min(near, Math.hypot(trips.owner.at.x - trips.stock.at.x, trips.owner.at.z - trips.stock.at.z))
    // (from a second on: one off already goes on)
    if (s > drives + 1 && s < drives + 3) for (const T of [trips.owner, trips.stock]) if (T?.aim === 'store' && T.at.x > 0.62 && T.at.z > 4.3) met += dt
    // (in the doorway: before it and past its steps each goes round the other)
    if (g && g.at.z > 2.6 && g.at.z < 4.45) for (const T of [trips.owner, trips.stock]) if (T) byGuest = Math.min(byGuest, Math.hypot(T.at.x - g.at.x, T.at.z - g.at.z))
    if (g === c) g = null
    drawDoor(dt, null)
    if (!ON_ORDER.orders.list.length && !trips.owner && !trips.stock && !DOOR.floor.length && called === calls.length && !c) { done = s; break }
  }
  const want: Record<string, number> = {}
  for (const o of all) for (const b of o.boxes) for (const [k, n] of Object.entries(b.goods)) if (!k.startsWith('drink:')) want[k] = (want[k] ?? 0) + n
  performance.now = clock; doc.document = had; ON_ORDER.stockIn = wasIn; DOOR_ASK.waits = asks; DOOR_ASK.comes = upTo; ON_WAY.door = VAN_NOW.outAt = VAN_NOW.turnAt = -1e9
  STORE_PASS.at = -1e9; STORE_PASS.until = 0; STORE_PASS.clear = false; DOOR.scene = null; DOOR.cargo = null; SIGNING.ask = null; DOOR.held.clear(); DOOR.slots.clear(); DOOR.floor.length = 0; FIGURES.clear()
  DOOR.stepAt = DOOR.standAt = DOOR.insideAt = DOOR.comingAt = DOOR.ownerAt = DOOR.stockAt = DOOR.partAt = -1e9; DOOR.part = { in: false, free: false }; ON_ORDER.orders = { next: 1, list: [] }
  return { near, byGuest, kept, atDoor, met, done, boxes, asOrdered: Object.keys(want).every((k) => stock[k] === want[k]) }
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
  scenario('客人停在門口還沒出去：要出去簽名、要抱貨進門的人在後面等，不從他身上穿過去', ({ when, then, and }) => {
    when('客人在不同的時候走到門口、停一會兒才出去', (w) => {
      w.runs = Array.from({ length: 24 }, (_, i) => afternoon([18, 53, 72], 56, true, 22 + i * 2.5))
    })
    then('誰也沒有碰到他', (w) => { expect(Math.min(...w.runs.map((x: { byGuest: number }) => x.byGuest))).toBeGreaterThan(BODY) })
    and('等一下就過去了，貨照樣全部搬完', (w) => { expect(w.runs.filter((x: { done: number }) => x.done < 0)).toEqual([]) })
  })
  // (item 2029: found as a part-timer's carrying moved the times about: off out from the counter's end as a customer was a step from the door, he went by them, 0.21 to 0.27 apart; the times above
  // are 2.5 s apart, and these were between them)
  scenario('客人早一步走到門口：從櫃檯旁邊出來的人跟在他後面，不從旁邊擠過去', ({ when, then, and }) => {
    when('要出去的人起步時，客人剛好走到門前', (w) => { w.runs = [34, 62.5, 70.5, 74.5].map((goes) => afternoon([18, 53, 72], 56, true, goes)) })
    then('誰也沒有碰到他', (w) => { expect(Math.min(...w.runs.map((x: { byGuest: number }) => x.byGuest))).toBeGreaterThan(BODY) })
  })
  scenario('客人一位接一位走上來：走上來的那位先進門，抱貨的在裡面讓一讓；再來輪到他，後面的客人在街上等', ({ when, then, and }) => {
    when('倉儲一個人搬，客人隔幾秒來一位', (w) => {
      w.runs = Array.from({ length: 24 }, (_, i) => afternoon([4, 8, 24], 0, true, Infinity, Array.from({ length: 9 }, (_, k) => 3 + (i % 8) * 0.9 + k * (4.5 + (i % 5) * 1.3))))
    })
    then('在門口誰也沒有碰到誰', (w) => { expect(Math.min(...w.runs.map((x: { byGuest: number }) => x.byGuest))).toBeGreaterThan(BODY) })
    and('走到門口的那位沒有跟抱貨的你等我、我等你', (w) => { expect(Math.max(...w.runs.map((x: { atDoor: number }) => x.atDoor))).toBeLessThan(5) })
    and('後面的客人也沒有被晾在街上', (w) => { expect(Math.max(...w.runs.map((x: { kept: number }) => x.kept))).toBeLessThan(12) })
    and('貨照樣全部搬完', (w) => { expect(w.runs.filter((x: { done: number }) => x.done < 0)).toEqual([]) })
  })
  scenario('送貨員在收銀台簽好、從門口走出來：抱好貨的人等他過了才進門', ({ when, then, and }) => {
    when('他在不同的時候走出來', (w) => { w.runs = Array.from({ length: 24 }, (_, i) => afternoon([4, 8, 24], 0, true, Infinity, [], 8 + i * 1.7)) })
    then('沒有人抱著貨跟他在台階前迎面碰上', (w) => { expect(Math.max(...w.runs.map((x: { met: number }) => x.met))).toBe(0) })
    and('貨照樣全部搬完', (w) => { expect(w.runs.filter((x: { done: number }) => x.done < 0)).toEqual([]) })
  })
  scenario('沒有倉儲、工讀生抱貨（第 2029 項）：跟客人、送貨員照同一套輪流', ({ when, then, and }) => {
    when('客人隔幾秒來一位', (w) => {
      w.runs = Array.from({ length: 24 }, (_, i) => afternoon([4, 8, 24], 0, true, Infinity, Array.from({ length: 9 }, (_, k) => 3 + (i % 8) * 0.9 + k * (4.5 + (i % 5) * 1.3)), Infinity, true))
    })
    and('送貨員在不同的時候走出來', (w) => { w.drives = Array.from({ length: 24 }, (_, i) => afternoon([4, 8, 24], 0, true, Infinity, [], 8 + i * 1.7, true)) })
    then('在門口誰也沒有碰到誰，也沒有抱著貨跟送貨員迎面碰上', (w) => {
      expect(Math.min(...w.runs.map((x: { byGuest: number }) => x.byGuest))).toBeGreaterThan(BODY); expect(Math.max(...w.drives.map((x: { met: number }) => x.met))).toBe(0)
    })
    and('客人在門口、在街上都沒有久等', (w) => { expect(Math.max(...w.runs.map((x: { atDoor: number }) => x.atDoor))).toBeLessThan(5); expect(Math.max(...w.runs.map((x: { kept: number }) => x.kept))).toBeLessThan(12) })
    and('貨全部搬完', (w) => { expect([...w.runs, ...w.drives].filter((x: { done: number }) => x.done < 0)).toEqual([]) })
  })
})
