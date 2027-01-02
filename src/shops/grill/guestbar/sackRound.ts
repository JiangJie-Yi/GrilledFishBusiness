// (item 2021, the rest of it) The owner's round to the sacks of rice that have come: the shop shut, he goes by the stock room, takes one of them up off its floor in his arms, carries it out and round by
// the bar's gate to the mat by the bin, and swings it onto the pile; then the next, or home. They'd dropped onto the mat out of the air as the box they came in was put away, nobody there. The figure of
// him is lanternRound's, his own hidden at his place (OWNER_OUT, his job 'sack'); one round at a time, that component asks this one after the others. Which one it is, and that it lies there from then
// on, is kitchen/riceStore's (`brought`); where it lies, dining/riceSpots'.
import * as THREE from 'three'
import { RICE_KINDS } from '@/data/rice'
import { turnClear } from '@/game/guests/squeezePast'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { ease } from '@/game/staff/binRound'
import { GATE_TURNS, gatesLeft } from '@/game/staff/gateTurn'
import { isDue } from '@/game/staff/ownerDue'
import { keep } from '@/game/system/hotKeep'
import { OPEN_AT } from '@/game/world/hours'
import { OWNER_AT, SHOP } from '@/game/world/shopState'
import { BOSS_BED, bossAway, CAT_FEED, GRILL_COUNTERS, OWNER_DUE, OWNER_GRILL, OWNER_OUT, ownerAway, ownerReady, ownerWaited, SELF_GRILL, STORE_PASS, STORE_STATE } from '@/shops/grill/bar'
import { liesAt, RICE_SPOTS, alongYaw } from '@/shops/grill/dining/riceSpots'
import { newSackShape, SACK, sackSize, shapeAtRest, type SackSize } from '@/shops/grill/dining/riceSackShape'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { atBin, bringsSack, comesWithSack, laysSack, RICE_BIN, sackComing, sackWaits, type Bag } from '@/shops/grill/kitchen/riceStore'
import { riceSound } from '@/shops/grill/sounds/riceSound'
import { BOSS_DRINK, BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { getClock } from '@/ui/kit/clockStore'
import { turnOf, walkLeg, type Leg } from './boxRound'
import { LANTERN_WALKER } from './candleParts'
import { DOOR } from './doorBoxes'
import { STAFF_SCALE } from './fixedSizes'
import { facing, runOf } from './ownerTrip'
import { binPlace, HUG, placed } from './ricePour'
import { PASS_POSES } from '@/scene/people/passPose'
import { vanInLane } from './vanNow'
import { LANE_TAKEN } from './walking'

/** (item 1811) his way by the stock room's doorway, the one the stock keeper comes and goes by and the floor's staff wash and dry by (the bar's units along his way): he waits `back` of the spot before
 * it till it's free, no longer than `most` s; asks the keeper to stay in at his place from this near it (`near`); has the noren aside within `noren` of it; his hands before him from `hands` short of
 * the spot before it, till as far past that on his way out; the lane his till `clear` past it */
export const STORE = { back: 1.15, most: 24, near: 3, noren: 0.32, hands: 0.3, clear: 0.45 } as const
/** (item 1811) whether the stock room's doorway's free for him: the stock keeper in at his own place, or out past his spot on the aisle, or not about; none of the floor's staff in its lane; (item 1977)
 * nor a supplier's driver in it with his boxes */
export const storeFree = (now: number) => (now - STORE_PASS.at > 400 || STORE_PASS.stay) && !LANE_TAKEN.staff && !vanInLane()

/** how often he looks whether there's any (ms); out on it no longer than this, and off for another no later (s of the game); home, the longest he's turned for before his own figure's there again; by
 * the bin till whoever's at it is done, no longer than this; none of it this near opening time (the game's minutes) */
const TRY_MS = 500, LONGEST = 200, NO_MORE = 130, HOME_TURN = 1.2, BIN_WAIT = 14, BEFORE_OPEN = 25
/** one taken up, and one laid (s): when in it the sack leaves the floor and is in his arms; when he draws back with it, lets it go, and it lies there */
export const TAKE_S = 1.3, UP = [0.3, 0.84] as const, LAY_S = 1.35, LAY = { back: 0.24, go: 0.39, there: 0.68 } as const
/** where it stood on the stock room's floor before him, how far off (his own units); how high it's tossed onto the pile (the bar's: over the bin's rim and the heads of those that stand open before it), and when in that it's off over there, and over it; how wide his hands are off its cloth, how high on it and how near him */
const FLOOR_OUT = 0.5, TOSS = 0.5, OVER = 0.05, OFF = [0.12, 0.86] as const, PALM = 0.012, HOLD = { up: -0.02, near: 0.075 } as const
/** down to the floor with it, and bent to the pile (ownerWalker's StoopShape) */
const TO_FLOOR = { bend: 0.5, squat: 0.5, back: 0.14, nod: 0.16 }, TO_PILE = { bend: 0.34, squat: 0.16, back: 0.06, nod: 0.14 }

/** his way into the corner with it (from the bin's middle, as RICE_SPOTS.crew's), which way he's turned at the end of that, it clear of the bin, and to the pile as it's tossed (degrees): stood in
 * between the bin and the barrel; or, with one open right before him there, out on the floor, over its head (come to it turned to the pile already: turned there, he'd have had it in the barrel) */
const IN = RICE_SPOTS.crew, LAYS = {
  in: { by: [IN.withIt[1], IN.withIt[0], IN.at.by], held: 36, tossed: 50 },
  out: { by: [[-0.27, 0.91], [-0.14, 0.755]], held: 50, tossed: 50 },
} as const

const OF_HIM = 1 / STAFF_SCALE, D = Math.PI / 180, C0 = GRILL_COUNTERS[0]
type Trip = {
  phase: 'to' | 'take' | 'carry' | 'lay' | 'back'
  /** the way he's on; along it, the spot before the stock room's doorway and the doorway itself; where he turns off it into the bin's corner */
  leg: Leg; front: number; door: number; bin: number
  bag: Bag | null; home: THREE.Vector3; homeYaw: number
  /** the doorway his; the bin's corner his; how long he's waited for either */
  inside: boolean; corner: boolean; waited: number
  /** into the taking or the laying of it (s); laid; which way he's turned there, with it and as it's gone; where it was as he tossed it */
  t: number; put: boolean; held: number; tossed: number; from: THREE.Vector3; fromTurn: THREE.Quaternion; heard: number
  age: number; turned: number
}
const TRIP = keep(import.meta.hot, 'sackRound', { current: null as Trip | null })
let tried = 0, waits = false

const clear = (o: THREE.Object3D) => { const ud = o.userData; ud.holdR = ud.holdL = undefined; ud.holding = false; ud.stoop = false }
/** let go of (his figure's gone, or he's been out too long): his own back at his place, what he had in his arms in the stock room as it was */
export function dropSackRound(o?: THREE.Object3D) {
  if (!TRIP.current) return
  const { bag } = TRIP.current
  TRIP.current = null
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  // (his own: the stock keeper may have the next of them in his arms by now, the shop opened as he was on his way home)
  if (bag && bag === RICE_BIN.brought) laysSack(false)
  if (o) { o.visible = false; clear(o) }
  ownerAway('sack', false)
}

// ---- his ways (`par`'s frame)
const V = new THREE.Vector3(), W = new THREE.Vector3()
const legOf = (pts: THREE.Vector3[], yaw: number): Leg => ({ pts, cum: runOf(pts), d: 0, yaw })
/** in the corner by the bin: where anyone at it stands (the world's), his way in there to where he lays one from, and which way he's turned */
export function corner(par: THREE.Object3D): { atW: THREE.Vector3; on: THREE.Vector3[]; held: number; tossed: number } | null {
  const bar = DOOR.scene?.frame.parent, place = bar ? binPlace(bar) : null
  if (!bar || !place) return null
  const off = ([along, lay]: readonly [number, number]) => par.worldToLocal(bar.localToWorld(place.bin.clone().addScaledVector(C0.along, along).addScaledVector(C0.lay, lay)))
  const lay = RICE_BIN.front.some((b) => b.place === 0) ? LAYS.out : LAYS.in, turn = alongYaw(C0) + turnOf(par, bar)
  return { atW: bar.localToWorld(place.at.clone()), on: lay.by.map(off), held: turn + lay.held * D, tossed: turn + lay.tossed * D }
}
const mineOf = (par: THREE.Object3D, fr: THREE.Object3D) => (p: THREE.Vector3) => par.worldToLocal(fr.localToWorld(p.clone()))
/** where along `way` he leaves it for the corner, or comes onto it from there: its nearest to `p`. (Not its end, where anyone at the bin stands: turned to the bin there, he'd have had the sack in it) */
export function turnsOff(way: readonly THREE.Vector3[], p: THREE.Vector3) {
  let j = 0
  const off = (q: THREE.Vector3) => Math.hypot(q.x - p.x, q.z - p.z)
  for (let i = 1; i < way.length; i++) if (off(way[i]) < off(way[j])) j = i
  return j
}
/** out of the corner again, onto `way` */
function outOf(on: readonly THREE.Vector3[], at: THREE.Vector3, way: THREE.Vector3[]) {
  const i = turnsOff(way, on[0])
  return [at.clone(), ...on.slice(0, -1).reverse().map((p) => p.clone().setY(way[i].y)), ...way.slice(i)]
}
/** from `fromW` (the world's; in the corner by the bin: `o` there) to where he stands in the stock room */
function toStore(par: THREE.Object3D, fromW: THREE.Vector3, yaw: number, o: THREE.Object3D | null): Pick<Trip, 'leg' | 'front' | 'door'> | null {
  const fr = BOSS_BED.frame, s = fr && BOSS_BED.store ? BOSS_BED.store(fr.worldToLocal(fromW.clone())) : null, by = o ? corner(par) : null
  if (!fr || !s || (o && !by)) return null
  let pts = s.to.map(mineOf(par, fr))
  if (o && by) { pts[0].y = pts[1].y; pts = outOf(by.on, o.position, pts) }
  const leg = legOf(pts, yaw), n = pts.length
  return { leg, front: leg.cum[n - 3], door: leg.cum[n - 2] }
}
/** out of the stock room with one, and round by the bar's gate into the corner by the bin */
function toBin(par: THREE.Object3D, yaw: number): Pick<Trip, 'leg' | 'front' | 'door' | 'bin' | 'held' | 'tossed'> | null {
  const fr = BOSS_BED.frame, by = corner(par)
  if (!fr || !by || !BOSS_BED.store || !BOSS_BED.home) return null
  const at = fr.worldToLocal(by.atW.clone()), s = BOSS_BED.store(at.clone()), way = s && BOSS_BED.home(s.on[2].clone(), at.clone())
  if (!s || !way || way.length < 2) return null
  way[0].y = s.on[2].y
  way[way.length - 1].y = way[way.length - 2].y
  const pts = [s.on[0], s.on[1], ...way].map(mineOf(par, fr)), i = turnsOff(pts, by.on[0])
  pts.length = i + 1
  pts.push(...by.on.map((p) => p.setY(pts[i].y)))
  const leg = legOf(pts, yaw)
  return { leg, front: leg.cum[2], door: leg.cum[1], bin: leg.cum[i], held: by.held, tossed: by.tossed }
}
/** home from the corner, or (`o` still by the stock room) from there */
function toHome(par: THREE.Object3D, o: THREE.Object3D, yaw: number, atBinNow: boolean, home: THREE.Vector3): Leg | null {
  const fr = BOSS_BED.frame, by = atBinNow ? corner(par) : null
  if (!fr || !BOSS_BED.home || (atBinNow && !by)) return null
  const to = fr.worldToLocal(((OWNER_OUT.own as THREE.Object3D | null | undefined)?.getWorldPosition(V) ?? home).clone())
  const s = atBinNow ? null : BOSS_BED.store?.(to.clone()), from = by ? fr.worldToLocal(by.atW.clone()) : s?.on[2].clone()
  const way = from && BOSS_BED.home(from, to.clone())
  if (!way || way.length < 2) return null
  way[0].y = way[1].y; way[way.length - 1].y = to.y
  const pts = way.map(mineOf(par, fr))
  return legOf(by ? outOf(by.on, o.position, pts) : [o.position.clone(), mineOf(par, fr)(s!.on[1]), ...pts], yaw)
}

/** whether he may set out now, and does */
function setOut(o: THREE.Object3D, par: THREE.Object3D, now: number, scene: THREE.Object3D): boolean {
  if (now - tried < TRY_MS) { if (waits) ownerWaited('sack'); return false }
  tried = now
  waits = false
  if (!sackWaits() || RICE_BIN.brought || SHOP.open || SHOP.leaving) return false
  const { minute } = getClock()
  if (minute > OPEN_AT - BEFORE_OPEN && minute < OPEN_AT) return false
  if (OWNER_OUT.by !== null || bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || now - OWNER_AT.hereAt > 600 || HOOD_DUTY.wait || HOOD_DUTY.due || CAT_FEED.coming) return false
  if (OWNER_GRILL.over > 0 || SELF_GRILL.on || (OWNER_GRILL.lit && atHearth())) return false
  const boss = scene.getObjectByName('BossFollow'), fr = BOSS_BED.frame
  if (!boss || !fr) return false
  par.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false); fr.updateWorldMatrix(true, false)
  const home = boss.getWorldPosition(new THREE.Vector3()), homeYaw = facing(boss, par), way = corner(par) && toStore(par, home, homeYaw, null)
  if (!way) return false
  if (!ownerReady('sack')) { waits = true; return false }
  TRIP.current = { ...way, phase: 'to', bin: 0, bag: null, home, homeYaw, inside: false, corner: false, waited: 0, t: 0, put: false, held: 0, tossed: 0, from: new THREE.Vector3(), fromTurn: new THREE.Quaternion(), heard: 0, age: 0, turned: 0 }
  ownerAway('sack', true)
  o.position.copy(way.leg.pts[0])
  o.rotation.set(0, homeYaw, 0)
  return true
}

const P = new THREE.Vector3(), A = new THREE.Vector3(), QP = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), SHAPE = newSackShape(), HL = new THREE.Vector3(), HR = new THREE.Vector3(), AT = new THREE.Vector3(), TURN = new THREE.Quaternion()
type Hands = { left: THREE.Vector3; right: THREE.Vector3 }
const HANDS: Hands = { left: HL, right: HR }
/** both hands by its sides (the world's; `left` the one on their right, as the figures' own hands are named), wherever it is */
function hands(all: THREE.Object3D, z: SackSize, at: Hands) {
  all.updateWorldMatrix(true, false)
  const x = SACK.body * z.w + PALM
  at.left.set(-x, HOLD.up * z.l, -HOLD.near * z.t).applyMatrix4(all.matrixWorld)
  at.right.set(x, HOLD.up * z.l, -HOLD.near * z.t).applyMatrix4(all.matrixWorld)
}
/** it in his arms; nothing in them while it isn't drawn yet */
function inArms(r: Trip, o: THREE.Object3D, up: number, back = 0) {
  const drawn = !!r.bag?.parts
  o.userData.holding = drawn
  if (!drawn) return
  heldBefore(r.bag!, o, up, back, HANDS)
  o.userData.holdL = HL; o.userData.holdR = HR
}
/** one in somebody's arms (`o`, their figure as it's walked), `up` of the way there from the floor before their feet, on its back, its mouth to them; `back`: drawn in to them, a little down, to be
 * swung; their hands on it into `at` */
export function heldBefore(b: Bag, o: THREE.Object3D, up: number, back: number, at: Hands) {
  const all = b.parts!.all, z = sackSize(b.kind), e = ease(up)
  all.visible = true
  o.updateWorldMatrix(true, false)
  P.set(0, HUG.off - SACK.foot * z.l * OF_HIM - 0.05 * back, HUG.out + SACK.body * z.w * OF_HIM - 0.02 * back)
  if (up < 1) P.lerp(A.set(0, SACK.under * z.t * OF_HIM, FLOOR_OUT), 1 - e)
  QP.setFromAxisAngle(X, -Math.PI / 2 * (1 - e) - 0.16 * back)
  // (side on as they squeeze past somebody: it goes round with them, in their arms)
  const side = PASS_POSES.get(o)
  const bin = side && RICE_BIN.bin?.root
  if (bin) { const by = (side.by ??= { x: 0, z: 0, out: 0, apart: 0 }); o.worldToLocal(bin.getWorldPosition(V)); by.x = V.x; by.z = V.z; by.out = P.z; by.apart = BY_BIN * OF_HIM; side.turned = turnClear(side.turned, by.x, by.z, by.out, by.apart) }
  if (side) { side.load = performance.now(); if (side.turned) { P.applyAxisAngle(ROUND, side.turned); QP.premultiply(Q_SIDE.setFromAxisAngle(ROUND, side.turned)) } }
  placed(all, o, P, QP)
  shapeAtRest(SHAPE, false, false, 1)
  SHAPE.stood = e
  // (drawn long as it's pulled up by its sides, and into his arms with its weight)
  SHAPE.squash = up < 1 ? -0.25 * Math.sin(Math.PI * Math.min(1, up / 0.6)) : 0.2 * back
  b.parts!.shape(SHAPE)
  hands(all, z, at)
}
/** how near the bin's middle the sack's may come as he turns aside by it with it (the bar's units): the two's halves and a little over */
const BY_BIN = 0.44
const ROUND = new THREE.Vector3(0, 1, 0), Q_SIDE = new THREE.Quaternion()
/** one swung onto the others, `go` of the way from where it was let fly (`from`, `turn`: its own frame); hands on it still, if `at` */
export function swung(b: Bag, go: number, from: THREE.Vector3, turn: THREE.Quaternion, at: Hands | null) {
  const all = b.parts!.all, z = sackSize(b.kind), n = RICE_BIN.pile.length, e = ease((go - OFF[0]) / (OFF[1] - OFF[0]))
  liesAt(C0, n, [...RICE_BIN.pile.map((p) => sackSize(p.kind)), z], AT, TURN)
  // (up first, over there and turned over in the air, down onto the others at the last)
  all.position.lerpVectors(from, AT, e).y = from.y + (AT.y - from.y) * go + 4 * (TOSS + (RICE_BIN.front.length ? OVER : 0)) * go * (1 - go)
  all.quaternion.slerpQuaternions(turn, TURN, ease((go - 0.34) / 0.6))
  shapeAtRest(SHAPE, false, false, 1)
  SHAPE.stood = 1 - ease((go - 0.34) / 0.6); SHAPE.over = n ? 1 - SHAPE.stood : 0; SHAPE.squash = -0.18 * Math.sin(Math.PI * e)
  b.parts!.shape(SHAPE)
  if (at) hands(all, z, at)
}
/** the next of them fetched, or home */
function onward(r: Trip, o: THREE.Object3D, par: THREE.Object3D, atBinNow: boolean): boolean {
  clear(o)
  const more = atBinNow && !SHOP.open && !SHOP.leaving && sackWaits() && r.age < NO_MORE && !isDue(OWNER_DUE, performance.now()), way = more ? toStore(par, o.getWorldPosition(W), r.leg.yaw, o) : null
  if (way) { Object.assign(r, way, { phase: 'to', bag: null, inside: false, corner: false, waited: 0 }); return true }
  const home = toHome(par, o, r.leg.yaw, atBinNow, r.home)
  if (!home) return false
  r.leg = home; r.phase = 'back'; r.bag = null
  return true
}
/** stood still: nobody on the move to those going by one another */
const stands = () => { COMMUTERS.delete(LANTERN_WALKER); gatesLeft(GATE_TURNS, LANTERN_WALKER) }

/** his round this frame (`o` lanternRound's figure of him, `par` its frame): true while he's out on it */
export function sackRound(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  let r = TRIP.current
  if (!r) { if (!setOut(o, par, now, scene)) return false; r = TRIP.current! }
  r.age += dt
  if (r.age > LONGEST || OWNER_OUT.by !== 'sack') { dropSackRound(o); return false }
  const ud = o.userData, L = r.leg
  o.visible = true
  ud.trayDown = true
  ud.onSteps = 0
  if (r.phase !== 'back') RICE_BIN.brings = RICE_BIN.clock
  if (r.phase === 'to') {
    // ---- to the stock room: its doorway waited for just out of the gate, the stock keeper asked to stay in at his place meanwhile
    if (r.front - L.d < STORE.near) STORE_PASS.boss = now + 600
    const stop = r.front - STORE.back
    if (!r.inside && L.d >= stop - 0.02) { if (storeFree(now) || r.waited > STORE.most) r.inside = true; else r.waited += dt }
    if (r.inside) LANE_TAKEN.ownerAt = now
    if (Math.abs(L.d - r.door) < STORE.noren) { STORE_STATE.owner = now; STORE_STATE.ownerDir = 1 }
    if (walkLeg(L, o, par, dt, now, shade, r.inside ? Infinity : stop)) { stands(); r.phase = 'take'; r.t = 0; r.heard = 0; r.bag = bringsSack() }
    return true
  }
  if (r.phase === 'take') {
    LANE_TAKEN.ownerAt = now; STORE_PASS.boss = now + 600
    if (!r.bag) { if (!onward(r, o, par, false)) { dropSackRound(o); return false } return true }
    // (drawn from the next frame on: none of it till then)
    if (r.bag.parts) r.t += dt
    const k = Math.min(1, r.t / TAKE_S), up = Math.min(1, Math.max(0, (k - UP[0]) / (UP[1] - UP[0])))
    ud.stoop = k < 0.62 ? TO_FLOOR : false
    inArms(r, o, up)
    if (!r.heard && up > 0.1) { r.heard = 1; riceSound(o.getWorldPosition(W), 'heave', !!RICE_KINDS[r.bag.kind].bag.jute) }
    if (k < 1) return true
    const way = toBin(par, L.yaw)
    if (!way) { dropSackRound(o); return false }
    Object.assign(r, way, { phase: 'carry', waited: 0, corner: false })
    return true
  }
  if (r.phase === 'carry') {
    // ---- out with it, and round to the bin: its corner waited for while there's somebody at it, or on their way to it
    if (L.d < r.front + STORE.clear) { LANE_TAKEN.ownerAt = now; STORE_PASS.boss = now + 600 }
    if (Math.abs(L.d - r.door) < STORE.noren) { STORE_STATE.owner = now; STORE_STATE.ownerDir = -1 }
    const stop = r.bin - 0.9
    if (!r.corner && L.d >= stop - 0.02) { if ((!atBin() && !sackComing()) || r.waited > BIN_WAIT) r.corner = true; else r.waited += dt }
    if (r.corner) comesWithSack()
    const there = walkLeg(L, o, par, dt, now, shade, r.corner ? Infinity : stop)
    inArms(r, o, 1)
    if (there) { stands(); r.phase = 'lay'; r.t = 0; r.put = false }
    return true
  }
  if (r.phase === 'lay') {
    // ---- turned to the pile, drawn back with it, and swung onto the others; his hands on it half the way there, and a moment out after it
    comesWithSack()
    const to = r.t > LAY.back * LAY_S ? r.tossed : r.held
    L.yaw = turnEase(L.yaw, to, dt, 7)
    o.rotation.set(0, L.yaw, 0)
    o.updateWorldMatrix(true, false)
    if (r.t > 0 || Math.abs(Math.atan2(Math.sin(to - L.yaw), Math.cos(to - L.yaw))) < 0.1) r.t += dt
    const k = r.t / LAY_S, all = r.bag?.parts?.all, go = Math.min(1, Math.max(0, (k - LAY.back) / (LAY.there - LAY.back)))
    ud.stoop = k > LAY.back * 0.6 && k < 0.82 ? TO_PILE : false
    if (!r.put && (!all || !sackWaits())) { laysSack(false); r.put = true; clear(o) }
    if (!r.put && all && r.bag) {
      if (go <= 0) { inArms(r, o, 1, ease(k / LAY.back)); r.from.copy(all.position); r.fromTurn.copy(all.quaternion) } else {
        swung(r.bag, go, r.from, r.fromTurn, k < LAY.go ? HANDS : null)
        if (go >= 1) { laysSack(); r.put = true }
      }
    }
    if (k > 0.74) ud.holdL = ud.holdR = undefined
    if (r.put) ud.holding = false
    if (k < 1) return true
    if (!onward(r, o, par, true)) { dropSackRound(o); return false }
    return true
  }
  if (!walkLeg(L, o, par, dt, now, shade)) {
    if (L.d < STORE.clear * 2) LANE_TAKEN.ownerAt = now
    return true
  }
  // (home: turned back the way his own figure faces, and that one there again)
  const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw
  r.turned += dt
  L.yaw = turnEase(L.yaw, to, dt)
  o.rotation.set(0, L.yaw, 0)
  if (Math.abs(Math.atan2(Math.sin(to - L.yaw), Math.cos(to - L.yaw))) < 0.05 || r.turned > HOME_TURN) dropSackRound(o)
  return true
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __sackRound: TRIP })
