// (item 1999) The owner's round to what a van's brought: from his place at the fire out to the front door to sign for it if there's no manager in, and to carry it in himself, a stack
// at a time, while there's no stock keeper to (with him, before the doors open): guestbar/porter's trip in between, his own way out and home as his round to the wall fan
// (fanRound). His fire quiet, or the shop shut; what comes meanwhile waits for him, and with the doors open he's home again as soon as something has. The figure of him is
// lanternRound's, his own hidden at his place (OWNER_OUT, his job 'boxes'): one round at a time, that component asks this one each frame.
import * as THREE from 'three'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { clearsFire, hearthWaits, mayCarry, type AtHearth } from '@/game/stock/doorStack'
import { BOSS_TURN, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { crossingAhead, GATE_TURNS, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { isDue } from '@/game/staff/ownerDue'
import { setOffPace } from '@/game/staff/setOff'
import { shadeSize } from '@/game/staff/doorSteps'
import { keep } from '@/game/system/hotKeep'
import { OWNER_AT, SHOP } from '@/game/world/shopState'
import { BOSS_BED, bossAway, CAT_FEED, OWNER_DUE, OWNER_GRILL, OWNER_OUT, ownerAway, ownerReady, ownerRound, ownerWaited, SELF_GRILL } from '@/shops/grill/bar'
import { handsNow } from '@/shops/grill/kitchen/hearthHands'
import { BOSS_DRINK, BOSS_TASTE, drawnCentre } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { doorHands } from '@/shops/grill/staff/doorRun'
import { FIRST_LINE, firstLineIn, SECOND_LINE, secondLineIn, waitLag } from '@/shops/grill/staff/ownerHands'
import { LANTERN_WALKER, STONE_CANDLE } from './candleParts'
import { DOOR, IN_BY, keeperAbout, leftOut } from './doorBoxes'
import { standAt, staffStand, type OwnerPose } from './doorStand'
import { STAFF_SCALE } from './fixedSizes'
import { along, facing, onFloor, runOf } from './ownerTrip'
import { carriedBy, comesOutBy, endPort, GATE, newPort, portStep, portWanted, roomOut, type PortTrip } from './porter'
import { SPEED } from './walking'

/** how often he looks whether he's wanted (ms); open, not till the first moments are over; out on it no longer than this (s of the game: a morning's three vans); home, the longest he's
 * turned for before his own figure's there again (s) */
const TRY_MS = 300, OPEN_SETTLE_MS = 9000, LONGEST = 400, HOME_TURN = 1.2
/** (ms) his fire kept clear for him to go to them no longer than this at a stretch, then let be a while (as the stone lantern's round has it) */
const CLEAR_MS = 90000, CLEAR_REST_MS = 60000
/** a little quicker on his feet than at his unhurried rounds: somebody's stood waiting for him */
const BRISK = 1.35
/** (s) the longest he stands by the bar's gate for the stock keeper to be by */
const GATE_WAIT = 12
/** bent to a stack, and to the board (ownerWalker's StoopShape) */
const TO_BOX = { bend: 0.42, squat: 0.36, back: 0.12, nod: 0.12 }, TO_SIGN = { bend: 0.1, squat: 0, back: 0, nod: 0.3 }

export type Leg = { pts: THREE.Vector3[]; cum: number[]; d: number; yaw: number }
/** (`one`: he's had a stack in his arms, this time out) */
type Round = { leg: Leg | null; back: boolean; trip: PortTrip | null; one: boolean; age: number; stood: number; homeYaw: number; turned: number }
const ROUND = keep(import.meta.hot, 'boxRound', { current: null as Round | null })
const CROSS: Crossing = { gate: -1, to: 0, side: 0 }, AT = new THREE.Vector3(), GO = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3()
let tried = 0, waits = false
/** (the shop's minutes) how long they've been left out by the door with only him to carry them; since he last had one in. And his fire kept clear for it: since when, not again before (ms) */
const LEFT = keep(import.meta.hot, 'boxLeft', { for: 0, since: 1e9, clear: false, from: 0, rest: 0 })

const clear = (o: THREE.Object3D) => { const ud = o.userData; ud.holdR = ud.holdL = undefined; ud.stoop = false; ud.armOut = false; delete ud.staffId }
/** let go of (his figure's gone, or he's been out too long): his own back at his place, what he had in his arms back by the door */
export function dropBoxRound(o?: THREE.Object3D) {
  const r = ROUND.current
  if (!r) return
  ROUND.current = null
  if (r.trip) endPort(r.trip, o)
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  STONE_CANDLE.holdFire = false
  if (o) { o.visible = false; clear(o) }
  ownerAway('boxes', false)
}
const HEARTH: AtHearth = { open: false, onFire: 0, onBoard: 0, hands: false, left: 0, since: 0 }
/** his hearth as it is (doorStack's rules go by it): the player's at it by what their hands are doing, not by which view they've stopped at (item 2000) */
function hearth() {
  HEARTH.open = SHOP.open; HEARTH.onFire = OWNER_GRILL.over; HEARTH.onBoard = OWNER_GRILL.onBoard; HEARTH.hands = handsNow()
  HEARTH.left = LEFT.for; HEARTH.since = LEFT.since
  return HEARTH
}
/** whether he could leave what he's at for it just now, but for his fire: in, at his place, on nothing else */
const mayGo = (now: number) => !(bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || now - OWNER_AT.hereAt > 600 || HOOD_DUTY.wait || CAT_FEED.coming || SELF_GRILL.on || SHOP.leaving)
  && (!SHOP.open || now - SHOP.openedAt > OPEN_SETTLE_MS)
/** out on it, one of them in, and something waiting at his hearth, or something else of his that's waited: home after that one */
const calledHome = (r: Round) => (r.one && hearthWaits(hearth())) || isDue(OWNER_DUE, performance.now())
/** (item 1999, the review's) each frame: how long they've been left with only him to carry them; and whether nothing more's put on his fire for him to go (Roasting's, by STONE_CANDLE.holdFire: lanternRound) */
function leftTick(dt: number, now: number) {
  LEFT.for = leftOut() && !keeperAbout() ? LEFT.for + dt : 0
  LEFT.since = Math.min(1e9, LEFT.since + dt)
  const want = clearsFire(hearth()) && !SHOP.closing && OWNER_OUT.by === null && mayGo(now) && now >= LEFT.rest
  if (want && !LEFT.clear) LEFT.from = now
  LEFT.clear = want
  if (want && now - LEFT.from > CLEAR_MS) { LEFT.clear = false; LEFT.rest = now + CLEAR_REST_MS }
}
export const clearForBoxes = () => LEFT.clear

/** his way between his place and a place out on the shop's floor (the bar's nearer gate, round what's in the kitchen), from there home, in `par`'s frame */
function wayHome(par: THREE.Object3D, from: THREE.Vector3, homeAt: THREE.Vector3): THREE.Vector3[] | null {
  const fr = BOSS_BED.frame, home = BOSS_BED.home
  if (!fr || !home) return null
  fr.updateWorldMatrix(true, false)
  const h = fr.worldToLocal(homeAt.clone()), way = home(fr.worldToLocal(from.clone()), h.clone())
  if (!way || way.length < 2) return null
  way[0].y = way[1].y; way[way.length - 1].y = h.y
  return way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
}
function setOut(o: THREE.Object3D, par: THREE.Object3D, now: number, scene: THREE.Object3D): boolean {
  if (now - tried < TRY_MS) { if (waits) ownerWaited('boxes'); return false }
  tried = now
  waits = false
  const boss = scene.getObjectByName('BossFollow'), fl = DOOR.scene?.frame, h = hearth(), may = OWNER_OUT.by === null && mayGo(now) && mayCarry(h)
  DOOR.ownerFree = may
  DOOR.ownerKept = !h.open && hearthWaits(h)
  DOOR.ownerAt = now
  if (!may || !boss || !fl || !portWanted('owner')) return false
  par.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false); fl.updateWorldMatrix(true, false)
  const way = wayHome(par, fl.localToWorld(W.set(IN_BY.x, 0, IN_BY.z)), boss.getWorldPosition(Q))
  if (!way) return false
  if (!ownerReady('boxes')) { waits = true; return false }
  const pts = way.reverse(), homeYaw = facing(boss, par)
  ROUND.current = { leg: { pts, cum: runOf(pts), d: 0, yaw: homeYaw }, back: false, trip: null, one: false, age: 0, stood: 0, homeYaw, turned: 0 }
  ownerAway('boxes', true)
  o.position.copy(pts[0])
  o.rotation.set(0, homeYaw, 0)
  return true
}

/** along his own way, the bar's gates taken in turn (as fanRound), no further than `stop` along it; true at its end (item 2034: guestbar/wallRound's too) */
export function walkLeg(l: Leg, o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, shade: THREE.Object3D | null, stop = Infinity) {
  const len = l.cum[l.cum.length - 1], k = par.getWorldScale(W).x || 1, ud = o.userData
  let pace = BRISK, hold = stop
  if (firstLineIn(par, k) && crossingAhead(l.pts, l.cum, FIRST_LINE, l.d, k, CROSS)) {
    const to = CROSS.to - waitLag(CROSS.side, CROSS.to)
    if (!gateGo(GATE_TURNS[0], LANTERN_WALKER, to, CROSS.side, now / 1000, dt, BOSS_TURN)) { pace = turnPace(to); hold = Math.min(hold, l.d + (to - FIRST_GATE.hold) / k) }
  } else if (secondLineIn(par, k) && crossingAhead(l.pts, l.cum, SECOND_LINE, l.d, k, CROSS)) {
    if (!gateGo(GATE_TURNS[1], LANTERN_WALKER, CROSS.to, CROSS.side, now / 1000, dt)) hold = Math.min(hold, l.d)
  } else gatesLeft(GATE_TURNS, LANTERN_WALKER)
  along(l.pts, l.cum, l.d, AT, GO)
  if (GO.lengthSq() > 1e-10) pace *= setOffPace(Math.atan2(GO.x, GO.z) - l.yaw, l.d * k)
  const was = l.d
  l.d = Math.min(len, l.d + SPEED * dt * pace)
  if (was <= hold) l.d = Math.min(l.d, hold)
  along(l.pts, l.cum, l.d, o.position, GO)
  const there = l.d >= len - 1e-4
  if (!there && GO.lengthSq() > 1e-10) l.yaw = turnEase(l.yaw, Math.atan2(GO.x, GO.z), dt)
  o.rotation.set(0, l.yaw, 0)
  const over = Math.max(0, onFloor(par, l, o.position, dt, ud.ownerPose as OwnerPose | undefined))
  if (shade) { shade.position.y = -over / STAFF_SCALE; shade.scale.setScalar(shadeSize(over)) }
  o.updateWorldMatrix(true, false)
  const me = o.getWorldPosition(AT), c = COMMUTERS.get(LANTERN_WALKER)
  if (c) { c.go.copy(GO).transformDirection(par.matrixWorld).setY(0); c.p.copy(me) } else COMMUTERS.set(LANTERN_WALKER, { p: me.clone(), go: new THREE.Vector3() })
  return there
}

/** his round this frame (`o` lanternRound's figure of him, `par` its frame): true while he's out on it */
export function boxRound(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  let r = ROUND.current
  // (its round under way or not, heard of each frame: bar's ownerRound)
  ownerRound('boxes', !!r)
  leftTick(dt, now)
  if (!r) { if (!setOut(o, par, now, scene)) return false; r = ROUND.current! }
  r.age += dt
  const sc = DOOR.scene
  if (r.age > LONGEST || OWNER_OUT.by !== 'boxes' || !sc) { dropBoxRound(o); return false }
  STONE_CANDLE.holdFire = SHOP.open
  // (one in: the count of how long the rest have been left goes on, he's to be at his fire a while before the next)
  if (r.trip?.load?.up) { r.one = true; LEFT.since = 0 }
  DOOR.ownerFree = !(r.trip && calledHome(r))
  DOOR.ownerKept = false
  DOOR.ownerAt = now
  const ud = o.userData
  o.visible = true
  ud.trayDown = true
  ud.onSteps = 0
  if (r.leg && !r.back) {
    // (out past the bar's gate once the stock keeper's by there with his; he, not come out of the aisle yet, lets him out before him)
    const len = r.leg.cum[r.leg.cum.length - 1], per = sc.frame.getWorldScale(W).x / (par.getWorldScale(Q).x || 1), gate = len - GATE.short * per
    const stop = r.leg.d > len - GATE.from * per && r.leg.d <= gate + 1e-3 && r.stood < GATE_WAIT && !roomOut(now, 'owner') ? gate : Infinity
    if (r.leg.d >= gate - 1e-3 && stop < Infinity) r.stood += dt
    else if (r.leg.d > gate) comesOutBy('owner', now)
    if (!walkLeg(r.leg, o, par, dt, now, shade, stop)) return true
    // (a few steps in from the door: from here on at the boxes, in the floor's frame)
    gatesLeft(GATE_TURNS, LANTERN_WALKER)
    sc.frame.worldToLocal(o.getWorldPosition(AT))
    r.trip = newPort('owner', LANTERN_WALKER, AT, r.leg.yaw - turnOf(par, sc.frame), IN_BY.i, null)
    r.leg = null
  }
  if (r.trip) {
    const T = r.trip, turn = turnOf(par, sc.frame), bar = sc.frame.parent!
    // (himself, to those going by one another: goBy leaves whoever has the walker's own id out)
    ud.staffId = LANTERN_WALKER
    const on = portStep(T, o, dt, now)
    // (as high as he stands there, in the bar's frame; drawn in his own)
    sc.frame.updateMatrix()
    const at = W.copy(T.at).applyMatrix4(sc.frame.matrix), yaw = T.yaw + sc.frame.rotation.y, st = staffStand(o)
    const up = standAt(sc.counters, at, yaw, st, dt, o.rotation.x + (ud.tilt as number | undefined ?? 0), 0, sc.under)
    T.lift = up
    at.y = sc.counters[0].at.y + up
    par.worldToLocal(bar.localToWorld(at))
    o.position.copy(at)
    o.rotation.set(0, T.yaw + turn, 0)
    if (shade) { shade.position.y = -st.over / STAFF_SCALE; shade.scale.setScalar(shadeSize(st.over)) }
    ud.onSteps = T.at.z > 2.4 ? 1 : 0
    ud.holdL = T.hands ? HL.copy(T.hands.left) : undefined
    ud.holdR = T.pen ?? (T.hands ? HR.copy(T.hands.right) : undefined)
    ud.stoop = T.stoop ? TO_BOX : T.phase === 'sign' && T.nod > 0.1 ? TO_SIGN : false
    ud.armOut = !!T.pen
    carriedBy(T, o)
    doorHands(o, T.front, T.pin, drawnCentre)
    if (on) return true
    // (none left for him: home by his own way)
    clear(o)
    r.trip = null
    const own = OWNER_OUT.own as THREE.Object3D | null | undefined
    const way = own ? wayHome(par, o.getWorldPosition(AT), own.getWorldPosition(Q)) : null
    if (!way) { dropBoxRound(o); return false }
    r.leg = { pts: way, cum: runOf(way), d: 0, yaw: o.rotation.y }
    r.back = true
    return true
  }
  if (r.leg && !walkLeg(r.leg, o, par, dt, now, shade)) return true
  // (home: turned back the way his own figure faces, and that one there again)
  const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw, l = r.leg!
  r.turned += dt
  l.yaw = turnEase(l.yaw, to, dt)
  o.rotation.set(0, l.yaw, 0)
  if (Math.abs(Math.atan2(Math.sin(to - l.yaw), Math.cos(to - l.yaw))) < 0.05 || r.turned > HOME_TURN) dropBoxRound(o)
  return true
}
const HL = new THREE.Vector3(), HR = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3()
/** how far round the floor's frame is in `par`'s (a way it faces in the one, that much more in the other) */
export function turnOf(par: THREE.Object3D, fl: THREE.Object3D) {
  fl.localToWorld(A.set(0, 0, 0)); fl.localToWorld(B.set(0, 0, 1))
  par.worldToLocal(A); par.worldToLocal(B)
  return Math.atan2(B.x - A.x, B.z - A.z)
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __boxRound: ROUND })
