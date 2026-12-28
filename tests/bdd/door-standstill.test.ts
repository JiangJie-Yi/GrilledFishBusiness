// (item 2039) 休息完回來上工的員工，跟正要進門的客人，在大門口互相等：客人讓店裡的人先過，員工排在客人後面等他先進去，兩個人站到客人氣走，
// 之後來的客人與員工也都進不來（第 18 天的一晚，22:50 到 01:20 沒有人端菜、沒有人拿料）。用遊戲裡同一套走路、過門的程式走一遍。
import * as THREE from 'three'
import { afterEach, beforeEach, expect } from 'vitest'
import { feature, scenario } from './bdd'
import { newDoes, newPass, newSees, othersAt, passStep, SHOP_ME, STILL_S, type AtDoor } from '@/game/world/doorHands'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { DOOR_STOPS } from '@/game/world/doorGround'
import { ON_WAY, staffAtDoor } from '@/game/world/shopState'
import { DOOR_LANE } from '@/shops/grill/bar'
import { frontStep, type AtFront } from '@/shops/grill/guestbar/guestDoor'
import { makeTrip, tripStep, type Trip } from '@/shops/grill/staff/commuteWalk'
import { LIVE, runFront } from '@/shops/grill/staff/doorRun'
import { tripDoor, tripFaces, tripHands } from '@/shops/grill/staff/tripDoor'

const clock = performance.now
let now = 1e6
beforeEach(() => { now = 1e6; performance.now = () => now; ON_WAY.door = -1e9; LIVE.front.at.length = 0; Object.assign(LIVE.front, { frame: 0, held: false, kept: false, back: null, since: 0, owed: 0 }); Object.assign(LIVE.front.leaf, { k: 0, v: 0, to: null }) })
afterEach(() => { performance.now = clock; LIVE.front.at.length = 0 })

/** 大門前的一段路（人物的尺寸）：門在 0，外面是 +z；客人在門前停一下（收傘、等門）`stop` 秒才算準備好 */
type Guest = { o: THREE.Group; f: AtFront; d: number; ready: number; at: number; in: number | null }
type Staff = { o: THREE.Group; tr: Trip; from: number; in: number | null }
type World = { room: THREE.Group; door: THREE.Group; guests: Guest[]; staff: Staff[]; t: number }
/** 客人在門前停下的地方離門多遠（跟 GuestBar3D 的 doorLead 同一個算法） */
const STOPS = (DOOR_LANE.wait + DOOR_STOPS.back - DOOR_LANE.line) / SHOP_ME
const FAR = 3.4, WAY = [new THREE.Vector3(0, 0, FAR), new THREE.Vector3(0, 0, -2.6)], LEN = FAR + 2.6
function world(): World {
  const room = new THREE.Group(), door = new THREE.Group()
  // （門的正面朝外：它自己的 x 是出去的方向）
  door.rotation.y = Math.PI / 2; room.add(door); room.updateMatrixWorld(true)
  return { room, door, guests: [], staff: [], t: 0 }
}
const body = (w: World) => { const o = new THREE.Group(); for (const n of ['handL', 'handR']) { const h = new THREE.Group(); h.name = n; o.add(h) } o.position.copy(WAY[0]); w.room.add(o); o.updateMatrixWorld(true); return o }
const guest = (w: World, at: number, ready: number) => { const g: Guest = { o: body(w), f: { id: 700 + w.guests.length, at: 0, door: null }, d: 0, ready, at, in: null }; w.guests.push(g); return g }
const staff = (w: World, from: number) => { const s: Staff = { o: body(w), tr: makeTrip('back-' + w.staff.length, 'in', WAY.map((p) => p.clone()), 0, 1), from, in: null }; w.staff.push(s); return s }
/** 客人照 GuestBar3D 的規矩：走到門前，店裡的人正在門口就讓他先過；都好了才伸手開門（尺寸換成店裡的：SHOP_ME） */
function run(w: World, s: number, h = 1 / 30) {
  for (let k = 0; k * h < s; k++) {
    w.t += h; now += h * 1000
    for (const g of w.guests) if (w.t >= g.at && g.in === null) {
      const stopAt = FAR - STOPS
      let raw = g.d + 1.1 * h
      if (raw >= stopAt && g.ready > 0) { raw = Math.min(raw, stopAt); if (!staffAtDoor()) g.ready -= h }
      raw -= frontStep(g.f, g.o, true, raw * SHOP_ME, FAR * SHOP_ME, g.ready <= 0, false, WAY[0], WAY[1], h) / SHOP_ME
      g.d = raw
      g.o.position.copy(WAY[0]).lerp(WAY[1], Math.min(1, g.d / LEN)); g.o.updateMatrixWorld(true)
      if (g.d >= LEN) g.in = w.t
    }
    for (const m of w.staff) if (w.t >= m.from && !m.tr.done) {
      tripDoor(m.o, m.tr, h)
      const pose = tripStep(m.tr, h, 1.1, (v) => w.room.localToWorld(v.clone()))
      m.o.position.copy(pose.p); m.o.visible = true
      m.o.rotation.y = tripFaces(m.o, m.tr, pose, m.o.position, m.o.rotation.y, h); m.o.updateMatrixWorld(true)
      tripHands(m.o, m.tr)
      if (m.tr.done) m.in = w.t
    }
    runFront(w.door, -1, false, false, true, h)
  }
}

feature('大門口不會有人互相等到打烊（第 2039 項）', () => {
  scenario('客人剛走到門口，休息完的員工也回來了：客人先進，員工跟著進', ({ given, when, then, and }) => {
    given('一位客人走到門前，員工在他後面回來', (w) => { w.w = world(); w.g = guest(w.w, 0, 0.6); w.s = staff(w.w, 1.2) })
    when('半分鐘', (w) => run(w.w, 30))
    then('客人進去了', (w) => expect(w.g.in).not.toBeNull())
    and('員工也進去了', (w) => expect(w.s.in).not.toBeNull())
    and('誰也沒有多等十秒', (w) => { expect(w.g.in).toBeLessThan(16); expect(w.s.in).toBeLessThan(20) })
  })
  scenario('不管員工早到、晚到幾秒，客人在門口要弄多久，都進得去', ({ given, when, then }) => {
    const all: { name: string; g: Guest; s: Staff }[] = []
    given('各種先後', () => {})
    when('每一種走半分鐘', () => {
      for (const from of [0, 0.4, 0.8, 1.2, 1.6, 2.2, 3, 4]) for (const ready of [0.35, 1.35, 2.6]) {
        LIVE.front.at.length = 0; Object.assign(LIVE.front.leaf, { k: 0, v: 0, to: null }); ON_WAY.door = -1e9; now += 1e5
        const w = world(), g = guest(w, 0, ready), s = staff(w, from)
        run(w, 40)
        all.push({ name: `員工晚 ${from} 秒、客人弄 ${ready} 秒`, g, s })
      }
    })
    then('兩個人都進去了', () => { for (const { name, g, s } of all) { expect(g.in, name).not.toBeNull(); expect(s.in, name).not.toBeNull() } })
  })
  scenario('排在前面的人一直不動，門也沒有人在用：後面的等一會兒就自己過去，不會永遠站在門口', ({ given, when, then, and }) => {
    given('前面一位停在門前不走，後面一位排在他後面', (w) => {
      w.front = { inward: true, pass: newPass(), toStop: 0.4, toPast: 1.6 } as AtDoor
      w.back = { inward: true, pass: newPass(), toStop: 2, toPast: 3.2 } as AtDoor
      w.sees = newSees(); w.does = newDoes(); w.leaf = 0; w.passed = null
    })
    when('看他二十秒', (w) => {
      for (let t = 0; t < 20 && w.passed === null; t += 1 / 60) {
        const all = [w.front, w.back]
        othersAt(w.back, all, w.sees)
        Object.assign(w.sees, { toStop: w.back.toStop, toPast: w.back.toPast, open: w.leaf, shutting: false, kept: false, toSide: 0 })
        passStep(w.back.pass, w.sees, CREW_MOTIONS.slideOpen, CREW_MOTIONS.slideShut, 1 / 60, w.does)
        if (w.does.at !== null) w.leaf = w.does.at
        if (w.does.lets === 1) w.leaf = 1
        const most = w.does.hold === 'stop' ? Math.max(0, w.back.toStop - w.does.short) : w.does.hold === 'past' ? Math.max(0, w.back.toPast) : Infinity, by = Math.min(most, 1 / 60)
        w.back.toStop -= by; w.back.toPast -= by
        if (t < STILL_S - 1) w.early = w.back.toStop
        if (w.back.toPast <= 0.02) w.passed = t
      }
    })
    then('先照規矩排著', (w) => expect(w.early).toBeGreaterThan(0.5))
    and('等不到，就自己開門過去', (w) => { expect(w.passed).not.toBeNull(); expect(w.passed).toBeGreaterThan(STILL_S) })
  })
})
