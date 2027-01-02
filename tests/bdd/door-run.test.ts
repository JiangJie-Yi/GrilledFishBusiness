import { PEAK } from '@/scene/people/folkLooks'
import * as THREE from 'three'
import { beforeEach, expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DOORS, SHOP_ME, type DoorId } from '@/game/world/doorHands'
import { MOTIONS } from '@/data/motions'
import { addMotion, clearMix, newMix } from '@/game/guests/motion'
import { actAt, stillActing, type Acting } from '@/game/staff/acting'
import { backSoon, enterHome, newDay, newHome, setAct, stepHome, type Home, type HomeCtx } from '@/game/staff/dormHome'
import { DOORWAY, STAIR_TOP, WASH_ALL } from '@/game/staff/dormPlaces'
import { washDay } from '@/game/staff/dormWash'
import { AT_THE_DOOR, armsLength, facing, movedBy, newReach, reachFor, TALLER, type Room } from '@/game/staff/shortArm'
import { layHeadActing, layTrunkActing, motionOf } from '@/scene/people/crewMotionStore'
import { guestSheet } from '@/scene/people/guestMotionStore'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { BALCONY_DOOR, atBalcony, newAtBalcony } from '@/shops/grill/rooms/dorm/balconyHand'
import { DOOR_LOG, LIVE, doorHands, doorOnWay, doorPlace, doorYaw, newPin, notBack, runDoor, runFront, slideDoor, unbent, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'

// (item 2026: the doors as the shop runs them (staff/doorRun), figures walked along their own way through each, whatever way the door's turned in the room; what's measured is what's drawn)
const WALK = 1.05, BODY = 0.2, HANDS = { side: 0.31, up: 0.26 }
type Man = { o: THREE.Group; path: THREE.Vector3[]; len: number; d: number; w: DoorWalk | null; pin: ReturnType<typeof newPin>; yaw: number; from: number; how?: How; gone: boolean; was: THREE.Vector3; quick: number; him?: boolean; yet?: number; pace?: number }
type World = { id: DoorId; room: THREE.Group; root: THREE.Group; men: Man[]; t: number; off: number; startOff: number; startGrip: number; squeezed: number; near: number; k: number; most: number; short: number; tall: number; head: number; post: number }
const V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3()
function world(id: DoorId): World {
  const room = new THREE.Group(), root = new THREE.Group(), l = LIVE[id]
  root.position.set(1.3, 0.2, -0.7); root.rotation.y = 0.9; room.add(root); room.updateMatrixWorld(true)
  Object.assign(l, { root, out: -1, kept: false, frame: 0, held: false, alone: 0, back: null, since: 0, owed: 0 }); l.at.length = 0; Object.assign(l.leaf, { k: 0, v: 0, to: null, knock: 0, end: 0 })
  DOOR_LOG.on = true; DOOR_LOG.rows.length = 0
  return { id, room, root, men: [], t: 0, off: 0, startOff: NaN, startGrip: NaN, squeezed: 0, near: 9, k: 0, most: 0, short: 0, tall: 0, head: 9, post: 0 }
}
/** one on their way in at it (from its outside) or out, setting off `from` s in: a figure with two hands, as far off it as a room */
function comes(w: World, inward: boolean, from = 0, how?: How): Man {
  const o = new THREE.Group()
  for (const [name, x] of [['handL', -HANDS.side], ['handR', HANDS.side]] as const) { const h = new THREE.Group(); h.name = name; h.position.set(x, HANDS.up, 0.05); o.add(h) }
  const a = w.root.localToWorld(new THREE.Vector3(inward ? -2.2 : 2.2, 0, 0.05)), b = w.root.localToWorld(new THREE.Vector3(inward ? 2.2 : -2.2, 0, 0.05))
  const yaw = Math.atan2(b.x - a.x, b.z - a.z), m: Man = { o, path: [a, b], len: a.distanceTo(b), d: 0, w: null, pin: newPin(), yaw, from, how, gone: false, was: a.clone(), quick: 0 }
  o.position.copy(a); o.rotation.y = yaw; o.scale.setScalar(how?.size ?? 1); w.room.add(o); w.men.push(m)
  return m
}
function step(w: World, m: Man, h: number) {
  for (const [name, x] of [['handL', -HANDS.side], ['handR', HANDS.side]] as const) m.o.getObjectByName(name)!.position.set(x, HANDS.up, 0.05)
  m.w = m.d < m.len ? doorOnWay(m.w, [w.id], m.o, m.path, m.d, h, m.how, w.t < (m.yet ?? 0) ? 0.4 : 0) : null
  // (something to see to first: stopped a little short of it, as those at the front door are)
  const stop = DOORS[w.id].stop, own = w.t < (m.yet ?? 0) ? m.len / 2 - (w.root.worldToLocal(V.copy(m.path[0])).x < 0 ? stop.out : stop.in) - 0.07 : Infinity
  m.d = Math.min(m.len, Math.max(m.d, Math.min(m.w ? m.d + m.w.hold / m.w.per : Infinity, m.d + (m.pace ?? WALK) * h, own)))
  P.copy(m.path[0]).lerp(m.path[1], m.d / m.len)
  doorPlace(m.w, w.room, P)
  const to = (m.w && doorYaw(m.w, w.room)) ?? Math.atan2(m.path[1].x - m.path[0].x, m.path[1].z - m.path[0].z)
  m.yaw += Math.atan2(Math.sin(to - m.yaw), Math.cos(to - m.yaw)) * Math.min(1, h * 9)
  m.o.position.copy(P); m.o.rotation.y = m.yaw; m.o.updateMatrixWorld(true)
  doorHands(m.o, m.w, m.pin); m.o.updateMatrixWorld(true)
  m.quick = Math.max(m.quick, m.o.position.distanceTo(m.was) / h); m.was.copy(m.o.position)
}
/**
 * 頭的中心（店員：脖子 0.64 高、頭心再上去 0.16；客人 0.56 與 0.24，跟畫他們的程式同一份姿勢）：開關門的動作把身體帶歪，搆不到門把的那一截由身體靠過去（第 2012 項：手臂不變長，
 * 同一份算法），都算在內。`w.short`：靠過去以後，手還差多少；`w.tall`：身體拉長多少
 */
const TRUNK = new THREE.Group(), HEAD = new THREE.Group(), ACTED = {} as Acting, MIX = newMix(), REACH = newReach(), NONE = newReach(), ROOM: Room = { ...AT_THE_DOOR }
/** （第 2040 項：身子不拉長、手臂短短的）門把離手掌正中最多這麼遠：手掌的半寬（0.08，game/staff/greetMoves 的 HAND_R）上下，手掌的邊還貼著門把；再站近一點，額頭就在門板裡 */
const PALM = 0.1
const SHOULDERS = [-0.21, 0.21].map((x) => new THREE.Vector3(x, 0.475, 0)), WRISTS: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null], WRIST = new THREE.Vector3(), E = new THREE.Euler(), T4 = new THREE.Quaternion()
TRUNK.add(HEAD)
function headOf(w: World, m: Man, out: THREE.Vector3) {
  TRUNK.position.set(0, 0, 0); TRUNK.rotation.set(0, 0, 0); TRUNK.scale.set(1, 1, 1); HEAD.quaternion.identity()
  const at = m.w, a = at?.act, guest = !!m.how?.open, neck = guest ? 0.56 : 0.64
  HEAD.position.set(0, neck, 0)
  if (a && guest) {
    clearMix(MIX); addMotion(MIX, MOTIONS[at.does.does === 'open' ? 'slideOpen' : 'slideShut'], a.t, 1, at.side < 0)
    TRUNK.rotation.set(MIX.lean, MIX.turn, 0); TRUNK.position.y = MIX.rise; HEAD.quaternion.setFromEuler(E.set(-MIX.pitch, MIX.yaw, 0, 'YXZ'))
  } else if (a) { actAt(motionOf(a.id), a.t, ACTED, a.amp ?? 1, 1, 0, a.side ?? 1); if (m.him) unbent(a.id, ACTED); layTrunkActing(ACTED, TRUNK); TRUNK.position.z -= 0.55 * Math.sin(Math.max(0, ACTED.nod)); layHeadActing(ACTED, HEAD, null, 0.64) }
  TRUNK.updateMatrixWorld(true)
  const b = TRUNK.matrix.elements
  let q = NONE
  if (at && at.grip > 0) {
    const i = at.side > 0 ? 0 : 1, hand = m.o.getObjectByName(i ? 'handR' : 'handL')!.position, s = P.copy(SHOULDERS[i]).applyMatrix4(TRUNK.matrix)
    WRIST.set(hand.x, hand.y + 0.062, hand.z); WRISTS[i] = WRIST; WRISTS[1 - i] = null
    if (armsLength(facing(NONE, b, { x: 0, y: 0, z: 0 }), WRIST.x - s.x, WRIST.y - s.y, WRIST.z - s.z) > 0.3) {
      V.copy(at.into).applyQuaternion(m.o.getWorldQuaternion(T4).invert()); ROOM.round = Math.atan2(V.x, V.z)
      const left = reachFor(SHOULDERS, WRISTS, b, 1, ROOM, REACH)
      if (at.grip > 0.99) { w.short = Math.max(w.short, left); w.tall = Math.max(w.tall, REACH.tall) }
      q = REACH
    }
  }
  const p = movedBy(q, b, 1, 0, neck, 0, { x: 0, y: 0, z: 0 })
  return m.o.localToWorld(out.set(0, guest ? 0.24 : 0.16, guest ? 0 : 0.015).applyQuaternion(HEAD.getWorldQuaternion(T4)).add(V.set(p.x, p.y, p.z)))
}
function run(w: World, s: number, h = 1 / 60, again = 0) {
  const d = DOORS[w.id], l = LIVE[w.id]
  for (let k = 0; k * h < s; k++) {
    w.t += h
    const here = w.men.filter((m) => !m.gone && w.t >= m.from)
    for (const m of here) step(w, m, h)
    if (w.id === 'front') runFront(w.root, -1, false, false, true, h); else runDoor(l, h)
    for (let n = 0; n < again; n++) if (w.id === 'front') runFront(w.root, -1, false, false, true, 0); else runDoor(l, 0)
    if (here.length && l.leaf.k > w.k + 1e-6 && Number.isNaN(w.startOff)) {
      // (who's at it as it starts to go, how far their hand's out to it)
      const at = here.reduce((a, b) => (w.root.worldToLocal(V.copy(a.o.position)).length() < w.root.worldToLocal(Q.copy(b.o.position)).length() ? a : b))
      w.root.worldToLocal(V.copy(at.o.position)); w.startOff = Math.hypot(V.x, V.z); w.startGrip = at.w?.grip ?? 0
    }
    w.k = l.leaf.k; w.most = Math.max(w.most, w.k)
    for (const m of here) {
      const at = m.w
      if (at && at.grip > 0.99) w.off = Math.max(w.off, m.o.getObjectByName(at.side > 0 ? 'handL' : 'handR')!.getWorldPosition(Q).distanceTo(at.at))
      // (stood at it: how far their head's middle is from the leaf, wherever that is by then, in their own measure)
      if (at && (at.pass.step === 'open' || at.pass.step === 'shut' || at.pass.step === 'turn')) {
        const H = w.root.worldToLocal(headOf(w, m, Q)), lo = d.opens * d.run * w.k - d.leaf / 2
        w.head = Math.min(w.head, Math.hypot(Math.max(0, d.back + H.x, -H.x - d.pull.out), Math.max(0, lo - H.z, H.z - lo - d.leaf)) / (m.how?.size ?? 1))
      }
      w.root.worldToLocal(V.copy(m.o.position))
      // (going through it: how deep their shoulder, 0.29 round, comes into the posts either side of the way)
      if (at?.pass.step === 'through') w.post = Math.max(w.post, Math.min(0.29, d.way / 2 - 0.02) - Math.hypot(Math.max(0, Math.abs(V.x) - 0.06), Math.max(0, d.way / 2 - Math.abs(V.z))))
      // (in the way through it: its edge past them)
      if (Math.abs(V.x) < 0.1 && (-d.leaf / 2 + d.run * w.k) - (V.z * d.opens - BODY) < 0) w.squeezed++
    }
    for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) if (here[i].d < here[i].len && here[j].d < here[j].len) w.near = Math.min(w.near, here[i].o.position.distanceTo(here[j].o.position))
  }
}
const log = () => DOOR_LOG.rows.map((r) => r.what)
/** (the same throws of it every time) */
const rnd = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const IDS: DoorId[] = ['stair', 'wcM', 'wcF', 'front', 'balcony']

const upThere = (minute: number): HomeCtx => ({ minute, of: () => ({ nature: 'gentle', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false, rain: 0 })
/** (rooms/DormRoom's and rooms/dorm/OwnerVisit's own frame) one of them up there gone on with for `secs`, through the balcony's glass door by their own hand as they come to it; how it went, into `w` */
function atTheGlass(w: Record<string, unknown> & { quick: number; shutThrough: number; off: number; full: number; stood: number; turn: number }, h: Home, ctx: HomeCtx, id: string, secs: number, each: () => boolean | void = () => {}) {
  const v = world('balcony'), l = LIVE.balcony
  v.root.position.set(BALCONY_DOOR.x, BALCONY_DOOR.floor, BALCONY_DOOR.z); v.root.rotation.y = 0; v.root.scale.setScalar(BALCONY_DOOR.scale)
  const o = new THREE.Group(), fig = new THREE.Group(); fig.scale.setScalar(BALCONY_DOOR.scale); o.add(fig); v.room.add(o)
  for (const [name, x] of [['handL', -HANDS.side], ['handR', HANDS.side]] as const) { const g = new THREE.Group(); g.name = name; fig.add(g); g.position.set(x, HANDS.up, 0.05) }
  v.room.updateMatrixWorld(true)
  const at = newAtBalcony(), was = new THREE.Vector3(NaN, 0, 0), dt = 1 / 60
  Object.assign(w, { quick: 0, shutThrough: 0, off: 0, full: 0, stood: 0, turn: 0, h, l })
  let yaw = NaN
  for (let t = 0; t < secs; t += dt) {
    ctx.minute += dt; stepHome(h, dt, ctx)
    const p = h.who.get(id)!
    for (const [name, x] of [['handL', -HANDS.side], ['handR', HANDS.side]] as const) fig.getObjectByName(name)!.position.set(x, HANDS.up, 0.05)
    o.position.set(p.x, BALCONY_DOOR.floor, p.z); o.rotation.y = p.yaw
    p.most = atBalcony(at, o, fig, p.way, p.s, p.len, p.hold !== null, p.yaw, dt, backSoon(p))
    o.updateMatrixWorld(true); runDoor(l, dt)
    if (!Number.isNaN(was.x)) w.quick = Math.max(w.quick, o.position.distanceTo(was) / dt)
    if (!Number.isNaN(yaw)) w.turn = Math.max(w.turn, Math.abs(Math.atan2(Math.sin(o.rotation.y - yaw), Math.cos(o.rotation.y - yaw))) / dt)
    was.copy(o.position); yaw = o.rotation.y
    // (in the doorway: the leaf's edge past them)
    if (o.position.x > DOORWAY.x0 && o.position.x < DOORWAY.x1 && DOORWAY.z1 - l.leaf.k * BALCONY_DOOR.slide > o.position.z - BODY * BALCONY_DOOR.scale) w.shutThrough++
    if (at.w && at.w.grip > 0.99) { w.off = Math.max(w.off, fig.getObjectByName(at.w.side > 0 ? 'handL' : 'handR')!.getWorldPosition(Q).distanceTo(at.w.at)); w.stood++ }
    if (at.w?.act?.id === 'shoveDoor') w.full++
    if (each()) return
  }
}

feature('店裡的門真的照手走', () => {
  beforeEach(() => { for (const id of IDS) { LIVE[id].at.length = 0; LIVE[id].root = null } })
  scenario('每一扇門，進去、出來，空手、一隻手有東西、兩手抱著：都是人到了門前、手搭上去，門才動', ({ given, when, then, and }) => {
    const all: { name: string; w: World; m: Man; full: boolean; rows: string[] }[] = []
    given('每一扇拉門，每一種各走一次', () => {
      const guest = { open: guestSheet('slideOpen'), shut: guestSheet('slideShut') }
      for (const id of IDS) for (const inward of [true, false]) for (const [name, how] of [['空手', undefined], ['左手有東西', { hands: 'one', free: 1 }], ['右手有東西', { hands: 'one', free: -1 }], ['抱箱', { hands: 'full', load: 0.42 }], ['抱著衣服', { hands: 'full' }],
        ['客人', { hands: 'free', ...guest }], ['客人左手有東西', { hands: 'one', free: 1, ...guest }], ['客人右手有東西', { hands: 'one', free: -1, ...guest }],
        // (item 2045: a cap's peak, a pompadour before their face)
        ['戴帽子的客人', { hands: 'free', more: PEAK, broad: true, ...guest }], ['戴帽子的客人一隻手有東西', { hands: 'one', free: -1, more: PEAK, broad: true, ...guest }]] as [string, How | undefined][]) {
        if (how?.open && (id === 'stair' || id === 'balcony')) continue
        const w = world(id), m = comes(w, inward, 0, how)
        run(w, 10)
        all.push({ name: `${DOORS[id].zh} ${inward ? '進' : '出'} ${name}`, w, m, full: how?.hands === 'full', rows: log() })
      }
    })
    when('量門開始動的那一刻', () => {})
    then('量的尺寸就是店裡人的尺寸（門的尺寸照店裡的，換成人物的）', () => { expect(SHOP_ME).toBeCloseTo(STAFF_SCALE, 3); expect(DOORS.stair.run * SHOP_ME).toBeCloseTo(0.82, 6); expect(DOORS.wcM.pull.up * SHOP_ME).toBeCloseTo(0.61, 6) })
    and('人就在門前（不到一步），不是還在遠處', () => { for (const { name, w } of all) expect(w.startOff, name).toBeLessThan(0.6) })
    and('頭從來不插進門板裡（頭半徑 0.27、加頭髮 0.286）：抱著東西的用身體側面頂，上半身往外靠', () => { for (const { name, w } of all) expect(w.head, name).toBeGreaterThan(0.286) })
    and('手已經在門把上（抱箱的是箱子頂上去）', () => { for (const { name, w, full } of all) if (!full) expect(w.startGrip, name).toBeGreaterThan(0.99) })
    and('手扣著門的時候，畫出來的手離門把不到一公分', () => { for (const { name, w } of all) expect(w.off, name).toBeLessThan(0.02) })
    // (item 2012: the arm no longer than it is, the rest their body's: a step, a stretch)
    and('手臂還是短短的，一直搆得到：身體站近、跟著門轉過去，不用拉得長長的', () => { for (const { name, w, full } of all) if (!full) { expect(w.short, name).toBeLessThan(PALM); expect(w.tall, name).toBeLessThan(TALLER + 1e-6) } })
    and('人從門裡過的時候，門板已經讓開', () => { for (const { name, w } of all) { expect(w.most, name).toBeGreaterThan(0.99); expect(w.squeezed, name).toBe(0) } })
    and('走過去以後是他自己拉上的，沒有一扇是「沒有人碰就關」', () => { for (const { name, w, rows } of all) { expect(rows, name).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']); expect(LIVE[w.id].at.length, name).toBe(0); expect(w.k, name).toBe(0) } })
    and('一路上沒有一格瞬移', () => { for (const { name, m } of all) { expect(m.d, name).toBe(m.len); expect(m.quick, name).toBeLessThan(2.2) } })
  })
  scenario('小朋友：站得更近、手掌按在門把下面推開，手不會離開手臂飛到門把上', ({ given, then, and }) => {
    const all: { name: string; w: World; m: Man; rows: string[] }[] = []
    given('個子只有大人八成的小學生，自己開每一扇客人會走的門', () => { for (const id of ['wcM', 'wcF', 'front'] as DoorId[]) for (const inward of [true, false]) { const w = world(id), m = comes(w, inward, 0, { hands: 'free', size: 0.78, open: guestSheet('slideOpen'), shut: guestSheet('slideShut') }); run(w, 10); all.push({ name: `${DOORS[id].zh} ${inward ? '進' : '出'}`, w, m, rows: log() }) } })
    then('以他自己的身材來說，手臂跟大人一樣短，頭也在門板外面', () => { for (const { name, w } of all) { expect(w.short, name).toBeLessThan(PALM); expect(w.tall, name).toBeLessThan(TALLER + 1e-6); expect(w.head, name).toBeGreaterThan(0.286); expect(w.head, name).toBeLessThan(0.6) } })
    and('手一直在門板上，門是他開的、也是他關的，過得去', () => { for (const { name, w, m, rows } of all) { expect(w.off, name).toBeLessThan(0.02); expect(w.startGrip, name).toBeGreaterThan(0.99); expect(w.squeezed, name).toBe(0); expect(rows, name).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']); expect(m.d, name).toBe(m.len) } })
  })
  scenario('老闆的頭比大家大一點：在門前微微抬頭、往後站直，額頭不碰到，手還是搆得到門把', ({ given, then, and }) => {
    const all: { name: string; w: World; at: number }[] = []
    given('老闆會過的每一扇，進去、出來各一次', () => { for (const id of IDS) if (DOORS[id].by.includes('owner')) for (const inward of [true, false]) { const w = world(id), m = comes(w, inward, 0, { hands: 'free', broad: true }); m.him = true
      let at = -1
      for (let k = 0; k < 14 * 60; k++) { run(w, 1 / 60); if (at < 0 && m.w?.pass.step === 'through') at = LIVE[id].leaf.k }
      all.push({ name: `${DOORS[id].zh} ${inward ? '進' : '出'}`, w, at }) } })
    then('頭心離門板比大家（0.286）再遠一點', () => { for (const { name, w } of all) expect(w.head, name).toBeGreaterThan(0.311) })
    and('別人低頭看門把的時候，他抬著頭、不往門板彎，抬得不誇張', () => { for (const id of ['slideOpen', 'slideShut'] as const) for (let t = 0; t <= 1.5; t += 0.05) { const a = actAt(motionOf(id), t, stillActing()), low = a.hn, him = unbent(id, { ...a }); expect(him.nod).toBeLessThanOrEqual(0); expect(him.hn).toBeLessThanOrEqual(0); expect(him.hn).toBeGreaterThan(-0.15); if (low > 0.03) expect(him.hn).toBeLessThan(-0.06) } })
    and('門全開了才往前走，頭不會擦過還在滑的門板', () => { for (const { name, at } of all) expect(at, name).toBeGreaterThan(0.97) })
    and('手臂還是短短的，手在門把上', () => { for (const { name, w } of all) { expect(w.short, name).toBeLessThan(PALM); expect(w.tall, name).toBeLessThan(TALLER + 1e-6); expect(w.off, name).toBeLessThan(0.02) } })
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
    and('讓路、站開、回到門把前面，都是一步一步走過去，不是一格就到旁邊', () => { for (const { name, w } of all) for (const m of w.men) expect(m.quick, name).toBeLessThan(2.2) })
  })
  scenario('一整晚的人潮：幾個人、哪個方向、手上有什麼、誰半路不見、玩家點幾下，都隨機', ({ given, when, then, and }) => {
    const all: { name: string; w: World; rows: string[]; vanished: number; clicks: number }[] = []
    given('一百二十場，每場二到六個人，一格 1/60 到 1/10 秒', () => {
      for (let seed = 1; seed <= 120; seed++) {
        const r = rnd(seed), id = IDS[Math.floor(r() * IDS.length)], w = world(id), h = [1 / 60, 1 / 30, 1 / 20, 0.1][Math.floor(r() * 4)], spread = 1 + r() * 12
        const gone: { m: Man; at: number }[] = [], clicks = Array.from({ length: r() < 0.2 ? 1 + Math.floor(r() * 3) : 0 }, () => r() * 14), n = clicks.length
        for (let i = 2 + Math.floor(r() * 5); i > 0; i--) {
          // (every fourth of them a child, the same as the rest at it)
          const how: How | undefined = r() < 0.6 ? (i % 4 ? undefined : { hands: 'free', size: 0.78 }) : r() < 0.5 ? { hands: 'one', free: r() < 0.5 ? 1 : -1 } : { hands: 'full', load: r() < 0.5 ? 0.42 : 0 }
          const m = comes(w, r() < 0.5, r() * spread, how)
          if (r() < 0.1) gone.push({ m, at: m.from + 1 + r() * 5 })
        }
        for (let t = 0; t < 40 && !w.men.every((m) => m.gone || m.d === m.len); t += 0.5) {
          for (const g of gone) if (!g.m.gone && w.t >= g.at) { g.m.gone = true; w.room.remove(g.m.o) }
          for (let i = clicks.length - 1; i >= 0; i--) if (w.t >= clicks[i]) { slideDoor(id); clicks.splice(i, 1) }
          run(w, 0.5, h)
        }
        // (left open by the player's hand: shut again by it)
        if (LIVE[id].kept) slideDoor(id)
        run(w, 8, h)
        all.push({ name: `${seed} ${DOORS[id].zh}`, w, rows: log(), vanished: gone.length, clicks: n })
      }
    })
    when('全部走完', () => {})
    then('沒有一個人卡住', () => { for (const { name, w } of all) for (const m of w.men) if (!m.gone) expect(m.d, name).toBe(m.len) })
    and('門都關好了，沒有一次是沒有人碰就開的；人沒有半路不見，也沒有一次是沒有人碰就關的', () => {
      for (const { name, w, rows, vanished } of all) { expect(w.k, name).toBe(0); expect(rows, name).not.toContain('opened by nobody'); if (!vanished) expect(rows, name).not.toContain('shut by nobody') }
    })
    and('沒有人從門板穿過去，沒有人瞬移', () => { for (const { name, w } of all) { expect(w.squeezed, name).toBe(0); for (const m of w.men) expect(m.quick, name).toBeLessThan(2.2) } })
  })
  scenario('開門時站在門把那一側，門開了先回到門口正中間再進去（第 2045 項）：肩膀不從門框、疊起來的門板裡過', ({ given, when, then, and }) => {
    const all: { name: string; w: World; m: Man }[] = []
    given('客人走路的快慢（一秒 1.6），每一扇門進去、出來各走一次，一格長一格短都算', () => { for (const id of IDS) for (const inward of [true, false]) for (const h of [1 / 60, 1 / 30, 1 / 15]) { const w = world(id), m = comes(w, inward); m.pace = 1.6; run(w, 12, h); all.push({ name: `${id} ${inward ? '進' : '出'} ${h.toFixed(3)}`, w, m }) } })
    when('都走到了另一頭', () => { for (const { name, m } of all) expect(m.d, name).toBe(m.len) })
    then('過門的時候肩膀在門框之間', () => { for (const { name, w } of all) expect(w.post, name).toBeLessThan(0.07) })
    and('沒有一格衝過去', () => { for (const { name, m } of all) expect(m.quick, name).toBeLessThan(3) })
  })
  scenario('收好傘、讓完人才輪到他開門（第 2045 項）：站在原地等，輪到的那一格不會往前跳一步', ({ given, when, then, and }) => {
    const all: { name: string; m: Man }[] = []
    given('走到玄關門前還有事，過幾秒才好：早一點、晚一點、還沒走到就好了', () => { for (const inward of [true, false]) for (const yet of [1, 1.6, 2.2, 3, 5]) { const w = world('front'), m = comes(w, inward); m.yet = yet; run(w, 14); all.push({ name: `${inward ? '進' : '出'} ${yet}`, m }) } })
    when('都走到了另一頭', () => { for (const { name, m } of all) expect(m.d, name).toBe(m.len) })
    then('一路上最快也就是走路加上往旁邊的一步', () => { for (const { name, m } of all) expect(m.quick, name).toBeLessThan(2.2) })
  })
  scenario('同一格把店面多畫幾次（拍照、量畫面）：走到一半的人不會被當成走掉了', ({ given, then }) => {
    const all: { name: string; w: World; rows: string[] }[] = []
    given('每一格多畫四次，每一扇門進去、出來各走一次', () => { for (const id of IDS) for (const inward of [true, false]) { const w = world(id); comes(w, inward); run(w, 10, 1 / 60, 4); all.push({ name: `${DOORS[id].zh} ${inward ? '進' : '出'}`, w, rows: log() }) } })
    then('照樣一次拉開、一次拉上，人走過去', () => { for (const { name, w, rows } of all) { expect(rows, name).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']); expect(w.startOff, name).toBeLessThan(0.6); expect(w.men[0].d, name).toBe(w.men[0].len) } })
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
  scenario('抱第一疊進門、門留著要再出去，卻被叫回火邊：門等下一個過門的人關，不在大家面前自己滑上', ({ given, when, then, and }) => {
    given('老闆進門，外面還有一疊，門留著', (w) => { w.w = world('front'); w.m = comes(w.w, true, 0, { back: true }); run(w.w, 8); expect(w.m.d).toBe(w.m.len); expect(LIVE.front.leaf.k).toBeGreaterThan(0.9) })
    when('他不出去了，過了十秒', (w) => { notBack('front', w.m.o); run(w.w, 10) })
    then('門還開著', () => expect(LIVE.front.leaf.k).toBeGreaterThan(0.9))
    and('下一個進來的客人用手帶上', (w) => { comes(w.w, true, w.w.t); run(w.w, 8); expect(LIVE.front.leaf.k).toBeLessThan(0.02); expect(log()).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']) })
    and('一分鐘都沒有人經過，才自己拉上', (w) => {
      const q = (w.w = world('front')), m = comes(q, true, 0, { back: true })
      run(q, 8); notBack('front', m.o); run(q, 50); expect(LIVE.front.leaf.k).toBeGreaterThan(0.9)
      run(q, 16); expect(LIVE.front.leaf.k).toBeLessThan(0.02)
    })
  })
  scenario('玩家自己點開的門：誰走過都不關，再點一次才關', ({ given, when, then, and }) => {
    given('玩家點開樓梯門', (w) => { w.w = world('stair'); expect(slideDoor('stair')).toBe(true); run(w.w, 1.5); expect(LIVE.stair.leaf.k).toBe(1) })
    when('員工走進去', (w) => { w.m = comes(w.w, true, w.w.t); run(w.w, 7) })
    then('他直接走過去，門還開著', (w) => { expect(w.m.d).toBe(w.m.len); expect(LIVE.stair.leaf.k).toBe(1) })
    and('再點一次就關上', (w) => { expect(slideDoor('stair')).toBe(false); run(w.w, 2); expect(LIVE.stair.leaf.k).toBe(0) })
  })
  scenario('二樓的人抱著衣服出去陽台曬、曬完進來：都在玻璃門前停下，自己拉開，過去以後自己拉上', ({ given, when, then, and }) => {
    given('早上有一籃洗好的衣服，一個人去曬', (w) => {
      const ctx = upThere(11 * 60), h = newHome(8), dry = () => 0
      newDay(h, 3, ctx.minute, washDay(3, dry), ctx.stays); enterHome(h, 'a', 0, null, ctx); setAct(h, 'a', 'air', null, ctx, false)
      atTheGlass(w as never, h, ctx, 'a', 110)
    })
    when('全部曬好、回到房裡', (w) => { expect(w.h.line.out).toBe(WASH_ALL); expect(w.h.who.get('a')!.x).toBeLessThan(DOORWAY.x0) })
    then('門開了兩次、關了兩次，都是他自己做的', () => { expect(log()).toEqual([1, 2].flatMap(() => ['open in hand', 'open let go', 'shut in hand', 'shut let go'])) })
    and('抱著衣服出去是用肩膀頂，空手進來是手拉，手沒有離開門把', (w) => { expect(w.full).toBeGreaterThan(20); expect(w.stood).toBeGreaterThan(20); expect(w.off).toBeLessThan(0.02) })
    and('門板讓開了才過，也沒有一格瞬移、一格轉過頭', (w) => { expect(w.shutThrough).toBe(0); expect(w.quick).toBeLessThan(1.8); expect(w.turn).toBeLessThan(30); expect(w.l.leaf.k).toBe(0) })
  })
  scenario('大家都上班了，老闆四點多上來收衣服：陽台的門也是他自己拉開；抱著衣服馬上要回來，門留著，進來以後他關', ({ given, when, then, and }) => {
    given('九件衣服在竿子上，老闆趕著開店，走得比平常快', (w) => {
      w.runs = [3, 8, 21].map((seed) => {
        const ctx = upThere(16 * 60 + 4), h = newHome(seed), dry = () => 0, r = { up: ctx.minute, gone: 0 } as Record<string, unknown> & { up: number; gone: number }
        newDay(h, 3, ctx.minute, washDay(3, dry), ctx.stays, { day: 3, m: 364, out: WASH_ALL, done: false })
        h.forHim = 'bringIn'; enterHome(h, 'owner', 2, STAIR_TOP, ctx)
        atTheGlass(r as never, h, ctx, 'owner', 60, () => { const p = h.who.get('owner')!; if (!h.forHim && !p.act && !p.hold && !LIVE.balcony.at.length) { r.gone = ctx.minute; return true } })
        return { ...r, rows: log(), out: h.line.out, k: LIVE.balcony.leaf.k, x: h.who.get('owner')!.x }
      })
    })
    when('收完、把籃子放好', (w) => { for (const r of w.runs) { expect(r.out).toBe(0); expect(r.x).toBeLessThan(DOORWAY.x0); expect(r.gone).toBeGreaterThan(0) } })
    then('門只開一次、關一次，都在他手裡；沒有一次是自己開、自己關的', (w) => { for (const r of w.runs) { expect(r.rows).toEqual(['open in hand', 'open let go', 'shut in hand', 'shut let go']); expect(r.k).toBe(0) } })
    and('手沒有離開門把，門板讓開了才過，沒有一格瞬移、一格轉過頭', (w) => { for (const r of w.runs) { expect(r.stood).toBeGreaterThan(20); expect(r.off).toBeLessThan(0.02); expect(r.shutThrough).toBe(0); expect(r.quick).toBeLessThan(2.6); expect(r.turn).toBeLessThan(30) } })
    and('連開門、關門一起算，還是在開店（四點半）以前收好', (w) => { for (const r of w.runs) expect(r.gone).toBeLessThan(16 * 60 + 30) })
  })
})
