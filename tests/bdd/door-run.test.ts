import * as THREE from 'three'
import { beforeEach, expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DOORS, type DoorId } from '@/game/world/doorHands'
import { DOOR_LOG, LIVE, doorHands, doorOnWay, doorPlace, doorYaw, newPin, runDoor, runFront, slideDoor, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'

// (item 2026: the doors as the shop runs them (staff/doorRun), figures walked along their own way through each, whatever way the door's turned in the room; what's measured is what's drawn)
const WALK = 1.05, BODY = 0.2, HANDS = { side: 0.31, up: 0.26 }
type Man = { o: THREE.Group; path: THREE.Vector3[]; len: number; d: number; w: DoorWalk | null; pin: ReturnType<typeof newPin>; yaw: number; from: number; how?: How; gone: boolean; was: THREE.Vector3; quick: number }
type World = { id: DoorId; room: THREE.Group; root: THREE.Group; men: Man[]; t: number; off: number; startOff: number; startGrip: number; squeezed: number; near: number; k: number; most: number }
const V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3()
function world(id: DoorId): World {
  const room = new THREE.Group(), root = new THREE.Group(), l = LIVE[id]
  root.position.set(1.3, 0.2, -0.7); root.rotation.y = 0.9; room.add(root); room.updateMatrixWorld(true)
  Object.assign(l, { root, out: -1, kept: false, frame: 0, held: false, alone: 0, back: null, since: 0 }); l.at.length = 0; Object.assign(l.leaf, { k: 0, v: 0, to: null, knock: 0, end: 0 })
  DOOR_LOG.on = true; DOOR_LOG.rows.length = 0
  return { id, room, root, men: [], t: 0, off: 0, startOff: NaN, startGrip: NaN, squeezed: 0, near: 9, k: 0, most: 0 }
}
/** one on their way in at it (from its outside) or out, setting off `from` s in: a figure with two hands, as far off it as a room */
function comes(w: World, inward: boolean, from = 0, how?: How): Man {
  const o = new THREE.Group()
  for (const [name, x] of [['handL', -HANDS.side], ['handR', HANDS.side]] as const) { const h = new THREE.Group(); h.name = name; h.position.set(x, HANDS.up, 0.05); o.add(h) }
  const a = w.root.localToWorld(new THREE.Vector3(inward ? -2.2 : 2.2, 0, 0.05)), b = w.root.localToWorld(new THREE.Vector3(inward ? 2.2 : -2.2, 0, 0.05))
  const yaw = Math.atan2(b.x - a.x, b.z - a.z), m: Man = { o, path: [a, b], len: a.distanceTo(b), d: 0, w: null, pin: newPin(), yaw, from, how, gone: false, was: a.clone(), quick: 0 }
  o.position.copy(a); o.rotation.y = yaw; w.room.add(o); w.men.push(m)
  return m
}
function step(w: World, m: Man, h: number) {
  for (const [name, x] of [['handL', -HANDS.side], ['handR', HANDS.side]] as const) m.o.getObjectByName(name)!.position.set(x, HANDS.up, 0.05)
  m.w = m.d < m.len ? doorOnWay(m.w, [w.id], m.o, m.path, m.d, h, m.how) : null
  m.d = Math.min(m.len, Math.max(m.d, Math.min(m.w ? m.d + m.w.hold / m.w.per : Infinity, m.d + WALK * h)))
  P.copy(m.path[0]).lerp(m.path[1], m.d / m.len)
  doorPlace(m.w, w.room, P)
  const to = (m.w && doorYaw(m.w, w.room)) ?? Math.atan2(m.path[1].x - m.path[0].x, m.path[1].z - m.path[0].z)
  m.yaw += Math.atan2(Math.sin(to - m.yaw), Math.cos(to - m.yaw)) * Math.min(1, h * 9)
  m.o.position.copy(P); m.o.rotation.y = m.yaw; m.o.updateMatrixWorld(true)
  doorHands(m.o, m.w, m.pin); m.o.updateMatrixWorld(true)
  m.quick = Math.max(m.quick, m.o.position.distanceTo(m.was) / h); m.was.copy(m.o.position)
}
function run(w: World, s: number, h = 1 / 60) {
  const d = DOORS[w.id], l = LIVE[w.id]
  for (let k = 0; k * h < s; k++) {
    w.t += h
    const here = w.men.filter((m) => !m.gone && w.t >= m.from)
    for (const m of here) step(w, m, h)
    if (w.id === 'front') runFront(w.root, -1, false, false, true, h); else runDoor(l, h)
    if (here.length && l.leaf.k > w.k + 1e-6 && Number.isNaN(w.startOff)) {
      // (who's at it as it starts to go, how far their hand's out to it)
      const at = here.reduce((a, b) => (w.root.worldToLocal(V.copy(a.o.position)).length() < w.root.worldToLocal(Q.copy(b.o.position)).length() ? a : b))
      w.root.worldToLocal(V.copy(at.o.position)); w.startOff = Math.hypot(V.x, V.z); w.startGrip = at.w?.grip ?? 0
    }
    w.k = l.leaf.k; w.most = Math.max(w.most, w.k)
    for (const m of here) {
      const at = m.w
      if (at && at.grip > 0.99) w.off = Math.max(w.off, m.o.getObjectByName(at.side > 0 ? 'handL' : 'handR')!.getWorldPosition(Q).distanceTo(at.at))
      w.root.worldToLocal(V.copy(m.o.position))
      // (in the way through it: its edge past them)
      if (Math.abs(V.x) < 0.12 && (-d.leaf / 2 + d.run * w.k) - (V.z * d.opens - BODY) < 0) w.squeezed++
    }
    for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) if (here[i].d < here[i].len && here[j].d < here[j].len) w.near = Math.min(w.near, here[i].o.position.distanceTo(here[j].o.position))
  }
}
const log = () => DOOR_LOG.rows.map((r) => r.what)
const IDS: DoorId[] = ['stair', 'wcM', 'wcF', 'front']

feature('店裡的門真的照手走', () => {
  beforeEach(() => { for (const id of IDS) { LIVE[id].at.length = 0; LIVE[id].root = null } })
  scenario('每一扇門，進去、出來，空手、一隻手有東西、兩手抱著：都是人到了門前、手搭上去，門才動', ({ given, when, then, and }) => {
    const all: { name: string; w: World; m: Man; full: boolean; rows: string[] }[] = []
    given('四扇拉門，每一種各走一次', () => {
      for (const id of IDS) for (const inward of [true, false]) for (const [name, how] of [['空手', undefined], ['一隻手有東西', { hands: 'one', free: 1 }], ['抱箱', { hands: 'full', load: 0.42 }]] as [string, How | undefined][]) {
        const w = world(id), m = comes(w, inward, 0, how)
        run(w, 10)
        all.push({ name: `${DOORS[id].zh} ${inward ? '進' : '出'} ${name}`, w, m, full: how?.hands === 'full', rows: log() })
      }
    })
    when('量門開始動的那一刻', () => {})
    then('人就在門前（不到一步），不是還在遠處', () => { for (const { name, w } of all) expect(w.startOff, name).toBeLessThan(0.6) })
    and('手已經在門把上（抱箱的是箱子頂上去）', () => { for (const { name, w, full } of all) if (!full) expect(w.startGrip, name).toBeGreaterThan(0.99) })
    and('手扣著門的時候，畫出來的手離門把不到一公分', () => { for (const { name, w } of all) expect(w.off, name).toBeLessThan(0.02) })
    and('人從門裡過的時候，門板已經讓開', () => { for (const { name, w } of all) { expect(w.most, name).toBeGreaterThan(0.99); expect(w.squeezed, name).toBe(0) } })
    and('走過去以後是他自己拉上的，沒有一扇是「沒有人碰就關」', () => { for (const { name, w, rows } of all) { expect(rows, name).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']); expect(LIVE[w.id].at.length, name).toBe(0); expect(w.k, name).toBe(0) } })
    and('一路上沒有一格瞬移', () => { for (const { name, m } of all) { expect(m.d, name).toBe(m.len); expect(m.quick, name).toBeLessThan(2.2) } })
  })
  scenario('兩三個人一起到門口：一個一個過，站開的不會疊在一起，最後一個人關', ({ given, when, then, and }) => {
    const all: { name: string; w: World; rows: string[] }[] = []
    given('前後腳、面對面、兩進一出，一倍與三倍速', () => {
      for (const id of IDS) for (const [name, men] of [['前後腳', [[true, 0], [true, 0.6]]], ['面對面', [[true, 0], [false, 0]]], ['面對面晚一點', [[true, 0], [false, 1.5]]], ['兩進一出', [[true, 0], [true, 0.7], [false, 1]]]] as [string, [boolean, number][]][]) for (const h of [1 / 60, 3 / 60]) {
        const w = world(id)
        for (const [inward, from] of men) comes(w, inward, from)
        run(w, 14, h)
        all.push({ name: `${DOORS[id].zh} ${name} ${h > 0.02 ? '三倍' : '一倍'}`, w, rows: log() })
      }
    })
    when('全部走完', () => {})
    then('每個人都過去了', () => { for (const { name, w } of all) for (const m of w.men) expect(m.d, name).toBe(m.len) })
    and('門只開一次、只關一次，都在手裡', () => { for (const { name, w, rows } of all) { expect(rows, name).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']); expect(w.k, name).toBe(0) } })
    and('誰也沒有疊在誰身上，也沒有從門板穿過去', () => { for (const { name, w } of all) { expect(w.near, name).toBeGreaterThan(2 * BODY); expect(w.squeezed, name).toBe(0) } })
  })
  scenario('人在半路不見了（跳時間、下班）：門自己拉上，下一個人照樣能用', ({ given, when, then }) => {
    const all: { name: string; w: World; rows: string[] }[] = []
    given('在拉開、過門、回身的時候各消失一次', () => {
      for (const at of [1.9, 2.3, 2.8, 3.4, 4.2]) {
        const w = world('stair'), m = comes(w, true)
        run(w, at); m.gone = true; w.room.remove(m.o); run(w, 8)
        all.push({ name: `${at} 秒`, w, rows: log() })
      }
    })
    when('過幾秒', () => {})
    then('門是關的，沒有人還算在門口', () => {
      for (const { name, w } of all) { expect(w.k, name).toBe(0); expect(LIVE.stair.at.length, name).toBe(0) }
      const w = all.at(-1)!.w, b = comes(w, true, w.t); run(w, 9)
      expect(b.d).toBe(b.len); expect(LIVE.stair.leaf.k).toBe(0)
    })
  })
  scenario('玩家自己點開的門：誰走過都不關，再點一次才關', ({ given, when, then, and }) => {
    given('玩家點開樓梯門', (w) => { w.w = world('stair'); expect(slideDoor('stair')).toBe(true); run(w.w, 1.5); expect(LIVE.stair.leaf.k).toBe(1) })
    when('員工走進去', (w) => { w.m = comes(w.w, true, w.w.t); run(w.w, 7) })
    then('他直接走過去，門還開著', (w) => { expect(w.m.d).toBe(w.m.len); expect(LIVE.stair.leaf.k).toBe(1) })
    and('再點一次就關上', (w) => { expect(slideDoor('stair')).toBe(false); run(w.w, 2); expect(LIVE.stair.leaf.k).toBe(0) })
  })
})
