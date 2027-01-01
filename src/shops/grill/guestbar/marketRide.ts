// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食」) The owner off to the market on his scooter, and home again with a box of fish: from his place at the fire by the till for its key, out at
// the door to where it stands; what he does at it (guestbar/rideMoves) down the road and out of sight; gone, till the trip's clock has him home (shops/grill/stock/marketNow has the trip, and
// moves on as each part of it's seen done here); ridden in, stood, the key hung back, a rare fish tipped onto the ice of the market's box (kitchen/IceBox), and home to his fire, his headcloth on
// again on the way (bareheaded till then: his arms are full). With nothing bought: in with his hands free, and straight home from the key's ring. The figure of him is
// lanternRound's, his own hidden at his place (OWNER_OUT, his job 'market'): one round at a time, that component asks this one each frame. With nobody to see it, or the time skipped over,
// the clock has him wherever he'd be, and he's taken up on it from there. What he says as he goes and comes is the market's (app/domains/market).
import * as THREE from 'three'
import { AT_HELMET, BIKE, CROSS, emptyHanded, fits, follow, landsOn, newPose, nextOf, onBike, partOf, TAKES, TIES, type RideStep } from '@/game/stock/scooterRide'
import { driverDoes, kerbOf, newDriver } from '@/game/stock/vanHorn'
import { smooth, TRUCK } from '@/game/stock/vanRun'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { keep } from '@/game/system/hotKeep'
import { groundTop } from '@/game/world/doorGround'
import { OWNER_AT, SHOP } from '@/game/world/shopState'
import { ROAD_Y } from '@/game/world/yard'
import { setOffPace } from '@/game/staff/setOff'
import { BOSS_TURN, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { GATE_TURNS, crossingAhead, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { overTread, shadeSize, soleUp } from '@/game/staff/doorSteps'
import { easeOff, newPassing, passStep, straightOn, type FloorAt, type Passing, type WayAt } from '@/game/staff/passBy'
import { puff } from '@/scene/effects/DustPuffs'
import { FOLLOW_STAND_IN } from '@/scene/kit/viewNow'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { BOSS_BED, CAT_FEED, FIGURES, GRILL_SCALE, KITCHEN_FOLK, OWNER_GRILL, OWNER_OUT, SELF_GRILL, bossAway, ownerAway, ownerReady, ownerWaited } from '@/shops/grill/bar'
import { scooterEngine, scooterHorn, scooterSound } from '@/shops/grill/sounds/scooterSound'
import { boxDown } from '@/shops/grill/sounds/vanSound'
import { BOSS_DRINK, BOSS_TASTE, drawnCentre } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { doorHands, doorOnWay, doorPlace, doorYaw, leaveDoor, newPin, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { atGate, backOnWay, byLine, facesGate, standsAt, type AtGate, type OffWay } from '@/shops/grill/staff/gateWay'
import { FIRST_LINE, SECOND_LINE, firstLineIn, secondLineIn, waitLag } from '@/shops/grill/staff/ownerHands'
import { gone, MARKET, parked, unpacked } from '@/shops/grill/stock/marketNow'
import { keyInSound, keysSound } from '@/shops/grill/till/tillSounds'
import { minutesNow } from '@/ui/kit/clockStore'
import { LANTERN_WALKER, STONE_CANDLE } from './candleParts'
import type { OwnerPose } from './doorStand'
import { STAFF_SCALE } from './fixedSizes'
import { fadeOwner, turnHead, wearOn } from './ownerRides'
import { along, facing, onFloor, runOf } from './ownerTrip'
import { atIt, AT_SIDE, CLOTH_GRIPS, CRATE_GRIPS, goOn, gripAt, handAt, hasIt, hugs, hump, IN_ARMS, knock, leap, moveOn, newMoves, putAway, setUp, type Moves, type RideEnv } from './rideMoves'
import { putBack, shows } from './scooterModel'
import { CRATE_SPOT, SCOOTER, type ScooterOwn } from './scooterNow'
import { RAIN_NOW } from './shopFront'
import { shownAt } from './vanModel'
import { VAN_NOW } from './vanNow'
import { VAN_WAY } from './vanWay'
import { SPEED } from './walking'
import { YARD_PLACE } from './yardPlace'
import { atStacks } from './doorBoxes'
import { TALLER } from '@/game/staff/shortArm'

/** open, not till the first moments are over; how often he looks whether he can set out (ms) */
const OPEN_SETTLE_MS = 9000, TRY_MS = 500
/** what's being grilled by hand at his fire kept to so long, then left to whoever's at it; waited for at his fire so long, he's off by the clock, nobody having seen him go (up with those upstairs
 * of an afternoon (item 1960), at the shrine, taken up by the player: waited for till he's back down, `UP_MOST` at most; it fell due with him up there on two days in five); a walk of his that
 * takes longer than this is over (s of the game); home, the longest he's turned for */
const HANDS_BUSY = 25, PATIENCE = 60, UP_MOST = 150, LONGEST = 45, HOME_TURN = 1.2
/** no further from his way than this (the way in's units) the key's ring is in his reach; he stops so far short of it; the fish in his arms, how fast he walks with it */
const KEY_FAR = 0.68, KEY_SHORT = 0.08, LADEN = 0.95
/** from under his arm round to before him as he comes away from the scooter with it (s) */
const ROUND_S = 0.55
/** how far his body goes after his hands of itself as he's at his scooter (guestbar/ownerWalker's, his arms no longer than they are): rideMoves has him jump and stretch for things already */
const AT_SCOOTER = { top: 0, lean: 0.1, tall: TALLER, squat: 0.03, toes: 0.05, hop: 0, turn: 0.12, step: 0.1, own: 0.1 } as const
/** and up at the key's ring over the till, its marble as high as his chest, stood along it: on his toes, that shoulder first, drawn out no longer than anyone is (item 2012's); and what that's short of
 * he springs up for (off the floor from .. to, so high; with the fish in his arms: down first, his hand at the ring at the top of it). With the fish in his arms, brought round before him, tipped in, put
 * down: hardly at all, it's his arms that go with it */
const AT_RING = { top: 0, lean: 0.24, tall: TALLER, squat: 0, toes: 0.08, hop: 0, turn: 0.6, step: 0.12 } as const
const SPRING = { from: 0.34, to: 0.62, high: 0.08, laden: 0.065 } as const
/** the key's reached for so far past it and over it (an arm at full stretch is brought back to its own length: his mitt's on it then); the way his hand goes there: up before him, clear of his cheek, and down over
 * the marble's edge (so far short of that, on before him, and over it) */
const KEY_PAST = 0.03, KEY_OVER = 0.03, KEY_BY = { short: 0.28, on: 0.18, up: 0.28 } as const
const WITH_BOX = { top: 0, lean: 0.08, tall: TALLER, squat: 0.05, toes: 0.02, hop: 0, turn: 0.2, step: 0.03, own: 0.1 } as const
/** the door's steps, where they have him (lanternRound's) */
const STEPS = { from: -1.08, over: 0.18 }
/** the engine heard from down the road as he comes, and after he's gone (s; the floor's units a second) */
const HEARD_OFF = 2.8, OFF_FAST = 2.6

type Walk = { pts: THREE.Vector3[]; cum: number[]; d: number; key: number; /** how he's going by those about out there (game/staff/passBy; the world's) */ pass: Passing
  /** (item 2026) him at the front door, opening it and shutting it after him; how far off his way he's stood by the bar's gate, drawing it open */ front?: DoorWalk | null; off?: OffWay }
/** (item 2026) the front door by his own hand, there and back; the box of fish against it, his arms round that: how deep it is from its middle (the world's) */
const FRONT_DOOR = ['front'] as const, DOOR_HOW: How = { hands: 'free', broad: true }, DOOR_PIN = newPin(), BOX_DEEP = 0.09
type Ride = {
  step: RideStep; t: number; yaw: number; m: Moves; env: RideEnv; own: ScooterOwn; way: Walk | null
  /** which way he faces at his fire; how long he's been turning back to it; where his box is put down (the way in's frame), which way he's turned to it, and to the ice; where he's stood to put it
   * down once he's tipped a rare one onto that (null: nothing rare in it, put down as he comes) */
  homeYaw: number; turned: number; down: THREE.Vector3; downYaw: number; iceYaw: number; beside: THREE.Vector3 | null
  /** round it, on his way home from there: out past its end first (null: straight home) */
  round: THREE.Vector3 | null
  /** what's done once in a step; his figure as it's drawn */
  done: Set<string>; model: THREE.Object3D | null
  /** where the owner's view is left at the road's corner: where it was, how it was turned, how long since (s) */
  view: { at: THREE.Object3D; from: THREE.Vector3; yaw: number; t: number } | null
}
/** him out on it now (null: he isn't) */
export const TRIP = keep(import.meta.hot, 'marketRide', { current: null as Ride | null })
const CROSSING: Crossing = { gate: -1, to: 0, side: 0 }, AT = new THREE.Vector3(), GO = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = newPose()
const HOLD_L = new THREE.Vector3(), HOLD_R = new THREE.Vector3(), KEY = new THREE.Vector3(), KEY_VIA = new THREE.Vector3(), HEAR = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), BOX = new THREE.Box3(), P4 = new THREE.Matrix4()
let tried = 0, waits = false, waited = 0, up = 0

/** let go of: his own back at his place, the scooter its component's again (stood, or not there), nothing of it left on him */
export function dropMarketRide(o?: THREE.Object3D) {
  const r = TRIP.current
  if (!r) return
  TRIP.current = null
  leaveDoor(r.way?.front)
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  STONE_CANDLE.holdFire = false
  scooterEngine(0, HEAR)
  const him = o ?? r.env.o
  letGo(him)
  if (r.model) wearOn(r.model, 1, 0, 0)
  him.visible = false
  him.scale.setScalar(STAFF_SCALE)
  if (r.view) { if (FOLLOW_STAND_IN.obj === r.view.at) FOLLOW_STAND_IN.obj = null; r.view.at.removeFromParent() }
  // (its box stays where he's put it down; the rest of it's back on the scooter)
  if (r.step !== 'back') { putAway(r.own.bike); SCOOTER.boxAt = null }
  SCOOTER.at = SCOOTER.him = null
  SCOOTER.coming = false
  asked()
  SCOOTER.keyOut = MARKET.trip.phase !== 'home' && MARKET.trip.phase !== 'leaving'
  ownerAway('market', false)
}
function letGo(o: THREE.Object3D) {
  const ud = o.userData
  ud.holdR = ud.holdL = ud.after = ud.reachRoom = undefined
  ud.stoop = ud.armOut = ud.riding = ud.noBrolly = false
  ud.armR = ud.armL = ud.leanBy = ud.sipHead = 0
  fadeOwner(o, 1)
}

// ---- who's in his way
const VAN = { x: NaN, at: -1e9, least: 0.05 }
/** a van on the move there (gone on by `least` in the last moments: not one that's come up a hair after him, waiting for him), or stood on the road for whoever's crossing before it, its nose past `past` along it */
function vanOn(past: number) {
  const on = VAN_NOW.on, now = performance.now()
  if (!on) VAN.x = NaN
  else if (!(Math.abs(on[0] - VAN.x) < VAN.least)) { VAN.at = now; VAN.x = on[0] }
  return now - VAN.at < 400 || (!!on && on[2] > past)
}
/** ... in his way: any that isn't at its own place; with him out at the curb already, one that's past him there (it waits for him with its nose short of that) */
const vanThere = (m: Moves) => vanOn(AT_CURB.has(m.step) ? m.ways.off.x + 0.5 : (YARD_PLACE.park?.truck[2] ?? Infinity) + 0.1)
const AT_CURB: ReadonlySet<RideStep> = new Set(['mount', 'start', 'look', 'ride'])
const shown = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true }
/** how near someone may be to the way it goes, how far short of them it stops; the street before the shop's front (the floor's z), and no higher than this: upstairs */
const NEAR = 0.5, SHORT = 1.1, STREET = 4.15, HIGH = 0.6
/** stood there so long (s), they're letting it by: it needs no more than `near` of them; where each was last, and since when (`outFor`: how long he's been out on it, s) */
const LETS = { after: 1.2, near: 0.36, moved: 0.04, stood: 0.2 } as const, STILL = new WeakMap<THREE.Object3D, { x: number; z: number; t: number }>()
let outFor = 0
function stoodFor(o: THREE.Object3D, x: number, z: number) {
  const was = STILL.get(o)
  if (was && was.t <= outFor && Math.hypot(x - was.x, z - was.z) < LETS.moved) return outFor - was.t
  STILL.set(o, { x, z, t: outFor })
  return 0
}
/** those in its way as a supplier's driver has them (game/stock/vanHorn's driverDoes): one of the shop's own, somebody walking by, or stood there; and which of them it was, looked at last */
const WHO = [null, 'ours', 'going', 'stood'] as const, ASKS = { driver: newDriver(), way: null as (typeof WHO)[number] }
/** how far along its way it may go for whoever's in it; `near` given, for those that near it only, not for who's in the doorway */
function clearTo(m: Moves, way: 'ride' | 'home', env: RideEnv, near?: number): number {
  const w = m.ways, [from, path, hold] = way === 'ride' ? [w.off, w.ride, w.hold] : [w.from, w.home, w.homeHold], { s, v } = m.roll, door = SCOOTER.own?.door ?? 0
  // (a van coming, or backing in, along the road: that first)
  let far = v < 0.05 && vanThere(m) && s < hold ? Math.max(s, way === 'ride' ? 0 : hold) : Infinity, who = 0
  // (the line stepped in for him: not on their way over the road, in there)
  const aside = VAN_WAY.bike ? kerbOf(VAN_WAY.z) + 0.06 : -Infinity
  for (const [o, role] of FIGURES) {
    if (o === env.o || !shown(o)) continue
    env.floor.worldToLocal(o.getWorldPosition(P))
    if (P.z < STREET || P.y > HIGH) continue
    const still = stoodFor(o, P.x, P.z), lets = still > LETS.after, room = near ?? (lets ? LETS.near : NEAR)
    // (someone before the door in its way, stood in line there or not: no further than short of the crossing for them)
    const lane = !near && s < hold + 0.05 && Math.abs(P.x - door) < CROSS.half + 0.12
    let to = lane && !lets && P.z > aside ? hold : Infinity
    for (let a = s + SHORT - 0.35; a < s + SHORT + 1.5; a += 0.2) {
      follow(from, path, a, T)
      if (Math.hypot(P.x - T.x, P.z - T.z) < room) { to = Math.min(to, a - SHORT, lane ? hold : Infinity); break }
    }
    if (to === Infinity) continue
    far = Math.min(far, to)
    who = Math.max(who, role !== 'other' || o.userData.staffId || KITCHEN_FOLK.has(o) ? 1 : still > LETS.stood ? 3 : 2)
  }
  if (!near) ASKS.way = WHO[who]
  return far
}
/** a frame of him riding by the door, out or in (item 2022's, as the owner had it of a supplier's truck: 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」): nobody sets out over the road before him till he's by; the line
 * outside stood in his way, he's pulled up short of them, gives them a moment, and one short toot; they step in as they do for the truck (guestbar/vanWay), as far off his side as they'd be off its */
function asks(r: Ride, dt: number, now: number) {
  const { m, own, env } = r, W = VAN_WAY, out = r.step === 'ride', w = m.ways, way = out ? 1 : -1
  if (m.roll.s < (out ? w.past : w.homePast)) VAN_NOW.crossAt = now
  // (a truck's asking them just now: his turn after it)
  if (!W.bike && now - W.seen < 400) return
  const toot = driverDoes(ASKS.driver, ASKS.way, m.roll.v < 0.06, minutesNow() % 1440, dt)
  if (toot) {
    if (!W.bike) { W.bike = way; W.toots = W.made.length = 0 }
    W.toots++; W.tootAt = now
    scooterHorn(own.floor.localToWorld(HEAR.set(m.at.x + way * BIKE.base, 0.2, m.at.z)), own.wall(), toot.kind === 'hush')
  }
  if (!W.bike) return
  W.seen = now; W.nose = m.at.x + way * BIKE.nose; W.tail = m.at.x - way * BIKE.tail
  follow(out ? w.off : w.from, out ? w.ride : w.home, out ? w.gone : 0, T)
  W.z = T.z - BIKE.half + TRUCK.half
  W.rain = RAIN_NOW.k > 0.1
  env.o.getWorldPosition(W.cab); W.cab.y += 0.6 * env.o.getWorldScale(HEAR).y
  W.n = 0
  for (const o of FIGURES.keys()) {
    if (o === env.o || !shown(o)) continue
    own.floor.worldToLocal(o.getWorldPosition(P))
    if (P.z < STREET || P.y > HIGH) continue
    const f = (W.folk[W.n++] ??= { x: 0, z: 0 })
    f.x = P.x; f.z = P.z
  }
}
/** ... and done with that */
function asked() {
  ASKS.driver = newDriver(); ASKS.way = null
  if (VAN_WAY.bike) VAN_WAY.bike = VAN_WAY.toots = 0
}

/** whether someone's walking by just where it'd stand, wheeled out: so near its middle there */
const PASSING = 1.1
function passing(m: Moves, env: RideEnv): boolean {
  const [x, z] = onBike(m.ways.off, 0.35, 0)
  for (const o of FIGURES.keys()) {
    if (o === env.o || !shown(o)) continue
    env.floor.worldToLocal(o.getWorldPosition(P))
    if (P.z > STREET && P.y < HIGH && stoodFor(o, P.x, P.z) <= LETS.after && Math.hypot(P.x - x, P.z - z) < PASSING) return true
  }
  return false
}

/** a cough out of its silencer, the balls of it: each so big (of its size), so far behind it, to a side and over (in that size), blown back so fast (the floor's units a second) */
const COUGH = [{ size: 1, back: 0, side: 0, up: 0, v: 0.26 }, { size: 0.72, back: 0.75, side: 0.3, up: 0.12, v: 0.36 }, { size: 0.5, back: 0.3, side: -0.35, up: 0.55, v: 0.16 }] as const
/** what rideMoves asks of the shop */
function envOf(o: THREE.Object3D, par: THREE.Object3D, own: ScooterOwn): RideEnv {
  const { floor, stand } = own, at = floor.position
  const top = (x: number, z: number) => Math.max(groundTop(x + at.x, z + at.z), YARD_PLACE.park && z > YARD_PLACE.park.road ? ROAD_Y : -9)
  const env: RideEnv = {
    o, par, floor, stand, size: STAFF_SCALE, head: o.getObjectByName('BossHeadBone') ?? null, top, busy: vanThere, passing: (m) => passing(m, env), clear: (m, way, near) => clearTo(m, way, env, near),
    stands: (x, z) => {
      let y = top(x, z) - soleUp(0)
      for (const d of [0.04, 0.08, 0.12]) { const u = soleUp(d); y = Math.max(y, top(x + d, z) - u, top(x - d, z) - u, top(x, z + d) - u, top(x, z - d) - u) }
      return y
    },
    hear: (what, p, k) => { if (what === 'key') keyInSound(p, true); else if (what === 'crate') boxDown('foam', p, own.wall(), true); else scooterSound(what, p, own.wall(), k ?? 1) },
    smoke: (p, yaw, size) => {
      const k = floor.getWorldScale(W).x, s = size * k
      W.set(-Math.sin(yaw), 0, -Math.cos(yaw)).transformDirection(floor.matrixWorld)
      for (const c of COUGH) puff(P.set(p.x + (W.x * c.back - W.z * c.side) * s, p.y + c.up * s, p.z + (W.z * c.back + W.x * c.side) * s), W.x * c.v * k, W.z * c.v * k, s * c.size)
    },
  }
  return env
}

// ---- his ways
/** the middle of his key on its ring by the till (the world's); null: none there */
function keyAt(scene: THREE.Object3D, out: THREE.Vector3) {
  const k = scene.getObjectByName('TillKeyBike')
  if (!k) return null
  k.updateWorldMatrix(true, true)
  return BOX.setFromObject(k).isEmpty() ? k.getWorldPosition(out) : BOX.getCenter(out)
}
/** a way laid, and how far along it he's nearest the key's ring (0: nowhere he could reach it) */
function laid(pts: THREE.Vector3[], par: THREE.Object3D, scene: THREE.Object3D): Walk {
  const cum = runOf(pts), k = keyAt(scene, KEY)
  let best = KEY_FAR, key = 0
  if (k) {
    par.worldToLocal(k)
    for (let i = 1; i < pts.length; i++) for (let j = 0; j <= 24; j++) { W.lerpVectors(pts[i - 1], pts[i], j / 24); const d = Math.hypot(W.x - k.x, W.z - k.z); if (d < best) { best = d; key = cum[i - 1] + ((cum[i] - cum[i - 1]) * j) / 24 } }
    if (key) key = Math.max(1e-3, key - KEY_SHORT)
  }
  return { pts, cum, d: 0, key, pass: newPassing() }
}
const lengthOf = (w: Walk) => w.cum[w.cum.length - 1]
/** from a place in the kitchen (its floor's frame) out to a place by the scooter (the room floor's): out onto the street, along it, and in to it; the way in's frame */
function wayOut(from: THREE.Vector3, own: ScooterOwn, par: THREE.Object3D, x: number, z: number): THREE.Vector3[] | null {
  const fr = BOSS_BED.frame, way = fr && BOSS_BED.cat?.(from, own.floor.localToWorld(new THREE.Vector3(x, 0, z)), CAT_FEED.groundW)
  return way && way.length > 1 ? way.map((p) => par.worldToLocal(fr.localToWorld(p.clone()))) : null
}
/** where the fish goes (scooterNow's CRATE_SPOT; the world's): before the market's ice box, to tip it in (null: none there); where his own box is put down, and he's stood to that; and which way
 * he's turned at the one (`ice`) and the other (the way in's frame) */
function crateSpot(par: THREE.Object3D, own: ScooterOwn, scene: THREE.Object3D) {
  const ice = scene.getObjectByName('look-icebox'), at = new THREE.Vector3(), front = new THREE.Vector3(0, 0, 1), from = new THREE.Vector3(1, 0, 0), size = own.floor.getWorldScale(W).x, S = CRATE_SPOT
  const inv = P4.copy(par.matrixWorld).invert(), faced = (d: THREE.Vector3) => { d.transformDirection(inv); return Math.atan2(-d.x, -d.z) }
  let tip: THREE.Vector3 | null = null
  if (ice) {
    ice.updateWorldMatrix(true, false)
    front.transformDirection(ice.matrixWorld); from.transformDirection(ice.matrixWorld)
    ice.getWorldPosition(at)
    tip = at.clone().addScaledVector(front, S.ice * size)
    at.addScaledVector(from, S.side * size).addScaledVector(front, S.out * size)
  } else {
    own.floor.localToWorld(at.set(S.x, 0, S.z))
    from.set(Math.sin(S.from), 0, Math.cos(S.from)).transformDirection(own.floor.matrixWorld)
  }
  const stand = at.clone().addScaledVector(from, S.off * size)
  return { at, stand, tip, round: tip && stand.clone().addScaledVector(front, S.round * size), yaw: faced(from), ice: faced(front) }
}

// ---- off with him
/** whether he may set out now, and does; or he's out on it already, and is taken up on it where he'd be */
function setOut(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D): boolean {
  const { phase } = MARKET.trip, own = SCOOTER.own
  // (item 2025: his already, as the time's skipped over (app/domains/market); home again with nobody having seen it, he's let go)
  const his = OWNER_OUT.by === 'market' && phase !== 'leaving'
  if (his && phase === 'home') ownerAway('market', false)
  if (phase === 'home' || !own) { waited = up = 0; return false }
  // (looked for at his fire: on his way as soon as his hands are free, for so long)
  if (phase === 'leaving') { if (bossAway() && up < UP_MOST) up += dt; else waited += dt; if (waited < PATIENCE) MARKET.seenAt = now }
  if (now - tried < TRY_MS) { if (waits) ownerWaited('market'); return false }
  tried = now
  waits = false
  if ((OWNER_OUT.by !== null && !his) || bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || HOOD_DUTY.wait || CAT_FEED.coming) return false
  const boss = scene.getObjectByName('BossFollow'), fr = BOSS_BED.frame, ways = own.ways()
  if (!boss || !ways) return false
  par.updateWorldMatrix(true, false)
  if (phase === 'leaving') {
    if (now - OWNER_AT.hereAt > 600 || !fr) return false
    const byHand = waited < HANDS_BUSY && (OWNER_GRILL.over > 0 || SELF_GRILL.on || (OWNER_GRILL.lit && atHearth()))
    if (SHOP.open ? now - SHOP.openedAt < OPEN_SETTLE_MS || OWNER_GRILL.over > 0 || OWNER_GRILL.onBoard > 0 : SHOP.leaving || HOOD_DUTY.due || byHand) return false
    fr.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false)
    const [x, z] = onBike(ways.stand, AT_HELMET.along, AT_HELMET.from), pts = wayOut(fr.worldToLocal(boss.getWorldPosition(new THREE.Vector3())), own, par, x, z)
    if (!pts) return false
    if (!ownerReady('market')) { waits = true; return false }
    begin(o, par, own, 'till', facing(boss, par)).way = laid(pts, par, scene)
    o.position.copy(pts[0])
    return true
  }
  // (away already, or on his way home: the time skipped over, the page loaded again)
  begin(o, par, own, landsOn(phase, emptyHanded(MARKET.trip.crate))!, facing(boss, par))
  return true
}
function begin(o: THREE.Object3D, par: THREE.Object3D, own: ScooterOwn, step: RideStep, homeYaw: number): Ride {
  const r: Ride = { step, t: 0, yaw: homeYaw, m: newMoves(own.bike, own.ways()!), env: envOf(o, par, own), own, way: null, homeYaw, turned: 0, down: new THREE.Vector3(), downYaw: 0, iceYaw: 0, beside: null, round: null, done: new Set(), model: null, view: null }
  TRIP.current = r
  r.m.bare = emptyHanded(MARKET.trip.crate)
  waited = up = 0
  SCOOTER.boxAt = null
  ownerAway('market', true)
  o.scale.setScalar(STAFF_SCALE)
  o.rotation.set(0, homeYaw, 0)
  setUp(r.m, r.env, atIt(step) ? step : 'helmet')
  SCOOTER.keyOut = partOf(step) !== 'leaving'
  return r
}
/** on to a step: `cut`, not from the one before it (the time skipped over) */
function to(r: Ride, step: RideStep, cut = false) {
  const { m, env } = r
  r.step = step; r.t = 0
  r.done.clear()
  asked()
  if (!atIt(step)) return
  if (!cut && step !== 'helmet' && step !== 'heard') { goOn(m, step); return }
  setUp(m, env, step)
  // (come up to it on his own feet: turned as he came)
  if (!cut && step === 'helmet') { m.him.yaw = r.yaw; m.him.up = env.o.position.y }
}

/** out before the shop he goes by those about there (a driver at his boxes, one on their way in or out) as those of the shop's do on theirs (game/staff/passBy): round them where there's room for a step
 * aside (`ROOM`, the floor's: out over the earth and the road, on his way along the street, not on the gravel), else stood till they're by; a little further off them than they'd be, he's rounder (`CLEAR`,
 * the world's), and with a box of fish out at his left that much more on that side of him; quicker on his feet than they are, he's slower while he's still that much short of where he's stepping to */
const ROOM = { from: 5, to: 5.9, in: 0.3 } as const, CLEAR = 0.12, BOX_OUT = 0.22, SIDEWAYS = { short: 0.15, pace: 0.5 } as const
type Seen = { x: number; z: number; vx: number; vz: number; n: number }
const SEEN = new WeakMap<THREE.Object3D, Seen>(), OTHERS: number[] = [], HERE = [0, 0, 1, 0], ON = { r: null as Ride | null, par: null as THREE.Object3D | null, k: 1, n: 0, street: false }
const wayAt: WayAt = (s, out) => {
  const w = ON.r!.way!
  along(w.pts, w.cum, Math.min(w.d + s / ON.k, w.cum[w.cum.length - 1]), W, GO)
  ON.par!.localToWorld(W); GO.transformDirection(ON.par!.matrixWorld)
  out[0] = W.x; out[1] = W.z; out[2] = GO.x; out[3] = GO.z
}
const roomOut: FloorAt = (x, z) => {
  const g = YARD_PLACE.ground
  ON.r!.own.floor.worldToLocal(W.set(x, 0, z))
  return ON.street && !!g && W.z > ROOM.from && W.z < ROOM.to && W.x > g[0] + ROOM.in && W.x < g[2] - ROOM.in
}
/** a frame of it, on his way to `end` of it at `pace`: how much of that he keeps to; his step aside left in the way's `pass` */
function goingBy(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, end: number, pace: number, k: number): number {
  const w = r.way!, p = w.pass, floor = r.own.floor
  along(w.pts, w.cum, w.d, W, GO)
  ON.street = Math.abs(GO.x) > 0.8 * GO.length()
  // (from his scooter: out over the gravel's edge first)
  if (o.position.z - floor.position.z < STREET || (r.step === 'in' && w.d < w.cum[1] && !ON.street)) { p.k = p.wantK = 1; p.side = 0; easeOff(p, 0, 0, dt); return 1 }
  ON.r = r; ON.par = par; ON.k = k; ON.n++
  OTHERS.length = 0
  wayAt(0, HERE)
  const boxed = r.step === 'in' && !r.m.bare ? CLEAR + BOX_OUT : CLEAR, [hx, hz, ux, uz] = HERE
  for (const q of FIGURES.keys()) {
    if (q === o || !shown(q)) continue
    q.getWorldPosition(P)
    let n = SEEN.get(q)
    if (!n) SEEN.set(q, (n = { x: P.x, z: P.z, vx: 0, vz: 0, n: 0 }))
    const a = Math.min(1, dt * 12), was = n.n === ON.n - 1 && dt > 1e-4, vx = was ? (P.x - n.x) / dt : 0, vz = was ? (P.z - n.z) / dt : 0
    // (put somewhere else all at once: no walk)
    if (vx * vx + vz * vz > 36) n.vx = n.vz = 0; else { n.vx += (vx - n.vx) * a; n.vz += (vz - n.vz) * a }
    n.x = P.x; n.z = P.z; n.n = ON.n
    floor.worldToLocal(W.copy(P))
    if (W.z < STREET || W.y > HIGH) continue
    const left = (P.x - hx) * uz - (P.z - hz) * ux, by = Math.max(-CLEAR, Math.min(boxed, left))
    straightOn(P.x - uz * by, P.z + ux * by, n.vx, n.vz, OTHERS)
  }
  const by = passStep(p, wayAt, (end - w.d) * k, SPEED * pace * k, OTHERS, roomOut, dt)
  return Math.abs(p.side) - Math.hypot(p.x, p.z) > SIDEWAYS.short ? Math.min(by, SIDEWAYS.pace) : by
}
const HIM = { x: 0, z: 0, vx: 0, vz: 0 }
/** walking on along his way, as far as `end` along it: the gates taken in turn, turned to his way first (lanternRound's); whether he's there */
function walk(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, shade: THREE.Object3D | null, end: number, fast = 1): boolean {
  const w = r.way!, k = par.getWorldScale(W).x || 1
  let pace = fast, hold = Infinity, atLeaf: AtGate | null = null
  if (firstLineIn(par, k) && crossingAhead(w.pts, w.cum, FIRST_LINE, w.d, k, CROSSING)) {
    const at = CROSSING.to - waitLag(CROSSING.side, CROSSING.to)
    if (!gateGo(GATE_TURNS[0], LANTERN_WALKER, at, CROSSING.side, now / 1000, dt, BOSS_TURN)) { pace *= turnPace(at); hold = w.d + (at - FIRST_GATE.hold) / k }
  } else if (secondLineIn(par, k) && crossingAhead(w.pts, w.cum, SECOND_LINE, w.d, k, CROSSING)) {
    if (!gateGo(GATE_TURNS[1], LANTERN_WALKER, CROSSING.to, CROSSING.side, now / 1000, dt)) hold = w.d
    // (item 2026: from the floor he draws it open, a step up to it and back again)
    else { const at = atGate(1, o, CROSSING.to / GRILL_SCALE, CROSSING.side, dt, CROSSING.side < 0 ? byLine(o.position, r.yaw, SECOND_LINE[0], GRILL_SCALE / k) : undefined); if (at.hold) { hold = w.d; atLeaf = at } else pace *= 1 - at.ease }
  } else gatesLeft(GATE_TURNS, LANTERN_WALKER)
  const boxed = r.step === 'in' && !r.m.bare
  DOOR_HOW.hands = boxed ? 'full' : 'free'; DOOR_HOW.load = boxed ? (IN_ARMS.ahead + BOX_DEEP) / r.env.size : undefined
  w.front = doorOnWay(w.front, FRONT_DOOR, o, w.pts, w.d, dt, DOOR_HOW)
  if (w.front) hold = Math.min(hold, w.d + w.front.hold / w.front.per)
  const { x: offX, z: offZ } = w.pass, by = goingBy(r, o, par, dt, end, pace, k)
  pace *= by
  along(w.pts, w.cum, w.d, AT, GO)
  if (GO.lengthSq() > 1e-10) pace *= setOffPace(Math.atan2(GO.x, GO.z) - r.yaw, w.d * k)
  const was = w.d
  w.d = Math.min(end, w.d + SPEED * dt * pace)
  if (was <= hold) w.d = Math.min(w.d, hold)
  if (r.t > LONGEST) w.d = end
  along(w.pts, w.cum, w.d, o.position, GO)
  w.off ??= { x: 0, z: 0 }
  if (atLeaf) standsAt(w.off, o.position, SECOND_LINE[0], GRILL_SCALE / k, atLeaf); else backOnWay(w.off, o.position, GRILL_SCALE / k, dt)
  doorPlace(w.front, par, o.position)
  o.userData.onSteps = smooth((o.position.z - STEPS.from) / STEPS.over)
  const aside = Math.hypot(w.pass.x, w.pass.z) > 0.01, there = w.d >= end - 1e-4 && !aside
  // (as far off his way as he's stepped aside, turned to where he's really going)
  if (aside || offX || offZ) {
    GO.transformDirection(par.matrixWorld).multiplyScalar(SPEED * k * Math.max(0.5, by) * dt)
    par.localToWorld(W.copy(o.position)); W.x += w.pass.x; W.z += w.pass.z; par.worldToLocal(W)
    o.position.x = W.x; o.position.z = W.z
    GO.x += w.pass.x - offX; GO.z += w.pass.z - offZ
    GO.transformDirection(P4.copy(par.matrixWorld).invert())
  }
  const toLeaf = atLeaf ? facesGate(SECOND_LINE[0]) : doorYaw(w.front, par)
  if (!there && (toLeaf !== null || GO.lengthSq() > 1e-10)) r.yaw = turnEase(r.yaw, toLeaf ?? Math.atan2(GO.x, GO.z), dt)
  stood(r, o, par, dt, shade)
  doorHands(o, w.front, DOOR_PIN, drawnCentre)
  // (told those out there: where he is, and how he's going)
  r.own.floor.worldToLocal(par.localToWorld(W.copy(o.position)))
  if (!there && W.z > STREET) {
    const on = (SPEED * pace) / (Math.hypot(GO.x, GO.z) || 1)
    HIM.x = W.x; HIM.z = W.z; HIM.vx = GO.x * on; HIM.vz = GO.z * on
    SCOOTER.him = HIM
  }
  if (there) { COMMUTERS.delete(LANTERN_WALKER); gatesLeft(GATE_TURNS, LANTERN_WALKER); return true }
  const me = o.getWorldPosition(AT), c = COMMUTERS.get(LANTERN_WALKER)
  if (c) { c.go.copy(GO).transformDirection(par.matrixWorld).setY(0); c.p.copy(me) } else COMMUTERS.set(LANTERN_WALKER, { p: me.clone(), go: new THREE.Vector3() })
  return false
}
/** stood on his way as he's turned, as high as his round bottom has him there, his shadow on what's under it */
function stood(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, shade: THREE.Object3D | null) {
  const w = r.way!
  o.rotation.set(0, r.yaw, 0)
  const over = Math.max(overTread(o.position.z, o.position.y), onFloor(par, { pts: w.pts, d: w.d, yaw: r.yaw }, o.position, dt, o.userData.ownerPose as OwnerPose | undefined))
  if (shade) { shade.position.y = -over / STAFF_SCALE; shade.scale.setScalar(shadeSize(over)) }
  o.updateWorldMatrix(true, false)
  // (item 1999: the ground before the goods by the front door his as he goes over it)
  if (r.step === 'in' || r.step === 'out') atStacks(LANTERN_WALKER, o.getWorldPosition(AT))
}
/** by the ring at the till, stood as he came along it: the way through there's no wider than he is (game/staff/firstGate has him along it, as he's drawn), the ring to his right on his way out, to his
 * left on his way in, and he looks round to it as far as `k`; where the key is on it (the world's; null: no ring there) */
function atRing(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, shade: THREE.Object3D | null, scene: THREE.Object3D, k: number) {
  const key = keyAt(scene, KEY), w = r.way!, t = r.t, laden = r.step === 'hang' && !r.m.bare, high = laden ? SPRING.laden : SPRING.high
  along(w.pts, w.cum, w.d, o.position, GO)
  if (key) {
    o.position.y += leap(t, SPRING.from, SPRING.to, high)
    const press = 0.05 * hump(t, 0.17, 0.29, 0.32, SPRING.from + 0.04) - high * hump(t, SPRING.from, 0.44, 0.5, SPRING.to) + 0.05 * knock(t, SPRING.to, 3, 0.16)
    o.scale.set(STAFF_SCALE * (1 + press * 0.6), STAFF_SCALE * (1 - press), STAFF_SCALE * (1 + press * 0.6))
    if (t >= SPRING.to && !r.done.has('sprung')) { r.done.add('sprung'); r.env.hear('hop', o.getWorldPosition(AT).clone(), 0.35) }
  }
  if (key) {
    W.copy(par.worldToLocal(key)).sub(o.position).setY(0).normalize()
    key.addScaledVector(W, KEY_PAST).y += KEY_OVER
    KEY_VIA.copy(key).addScaledVector(W, -KEY_BY.short)
    KEY_VIA.x += Math.sin(r.yaw) * KEY_BY.on; KEY_VIA.z += Math.cos(r.yaw) * KEY_BY.on; KEY_VIA.y += KEY_BY.up
    par.localToWorld(KEY_VIA); par.localToWorld(key)
  }
  r.m.him.look = (r.step === 'hang' ? 0.6 : -0.6) * k
  o.userData.after = wears
  stood(r, o, par, dt, shade)
  return key
}
/** his hand (the world's) `k` of the way from where it is to the key */
const overTo = (hand: THREE.Vector3, key: THREE.Vector3, k: number) => hand.multiplyScalar((1 - k) * (1 - k)).addScaledVector(KEY_VIA, 2 * k * (1 - k)).addScaledVector(key, k * k)
/** the scooter's key in the hand he has on the ring's side of him; or gone from it (into his pocket, onto its ring) */
function keyInHand(r: Ride, o: THREE.Object3D, on: boolean) {
  const { bike, floor } = r.own, hand = o.getObjectByName(r.step === 'hang' ? 'BossHandR' : 'BossHandL'), part = bike.part.key
  if (!on || !hand) { putBack(bike, 'key'); shows(bike, 'key', false); return }
  if (part.parent !== hand) { hand.add(part); part.position.copy(drawnCentre(o, hand)); part.quaternion.identity() }
  part.scale.setScalar(floor.getWorldScale(W).x / (hand.getWorldScale(P).x || 1))
}

// ---- the owner's view, once he's round the corner
/** left at the road's corner once he's this far past the door's middle; so long turning round and back to the shop's front (s), where it waits till he's stood his scooter: out on the road before the
 * door, the shop before it (the way in's frame) */
const CORNER = 0.9, GLIDE = 4.5, FRONT = new THREE.Vector3(0.1, -0.458, 2.45)
function leftBehind(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number) {
  const off = r.step === 'ride' && r.m.at.x > r.own.door + CORNER
  if (!off && r.step !== 'away' && r.step !== 'heard' && r.step !== 'come') { if (r.view) { r.view.at.removeFromParent(); r.view = null } return }
  if (!r.view) {
    const at = new THREE.Object3D()
    par.add(at)
    r.view = off ? { at, from: o.position.clone(), yaw: r.m.at.yaw, t: 0 } : { at, from: FRONT, yaw: Math.PI, t: GLIDE }
  }
  const v = r.view, k = smooth((v.t += dt) / GLIDE)
  v.at.position.lerpVectors(v.from, FRONT, k)
  v.at.rotation.set(0, v.yaw + (Math.PI - v.yaw) * k, 0)
  v.at.updateWorldMatrix(true, false)
  FOLLOW_STAND_IN.obj = v.at
}

/** his trip this frame (`o` lanternRound's figure of him, `par` its frame): true while he's out on it */
export function marketRide(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  if (!TRIP.current && !setOut(o, par, dt, now, scene)) return false
  const r = TRIP.current!, { phase, crate } = MARKET.trip
  if (OWNER_OUT.by !== 'market' || SCOOTER.own !== r.own) { dropMarketRide(o); return false }
  if (crate) r.m.bare = emptyHanded(crate)
  // (moved on without him: time he's home (the trip's clock says), or the time skipped over. Done with already: his own at his place)
  if (!fits(r.step, phase)) {
    const step = landsOn(phase, r.m.bare)
    if (!step) { dropMarketRide(o); return false }
    if (step !== nextOf(r.step, r.m.bare)) putAway(r.own.bike)
    leaveDoor(r.way?.front)
    r.way = null
    to(r, step, true)
  }
  MARKET.seenAt = now
  STONE_CANDLE.holdFire = SHOP.open
  r.t += dt
  outFor += dt
  const ud = o.userData, { m, env, own } = r, { bike } = own, away = r.step === 'away'
  env.head ??= o.getObjectByName('BossHeadBone') ?? null
  ud.trayDown = true
  ud.noBrolly = atIt(r.step)
  ud.onSteps = 0
  // (nor is there anything of him to be seen as he's first heard, out past the ground's end; nor minded there by a van on its way out)
  o.visible = bike.root.visible = !away && r.step !== 'heard'
  if (atIt(r.step)) {
    // ---- at the scooter
    const next = moveOn(m, env, dt)
    if (r.step === 'ride' || r.step === 'come') asks(r, dt, now)
    r.yaw = m.him.yaw
    ud.riding = m.him.sat || r.step === 'mount' || r.step === 'off'
    ud.leanBy = m.him.sat ? 0 : m.him.lean
    ud.sipHead = -m.him.bow
    ud.reachRoom = AT_SCOOTER
    ud.after = wears
    const l = handAt(m, env, 0, dt), h = handAt(m, env, 1, dt)
    ud.holdR = l ? HOLD_L.copy(l) : undefined; ud.holdL = h ? HOLD_R.copy(h) : undefined
    ud.armR = ud.armL = 1
    if (shade) {
      const over = Math.max(0, m.him.up + m.him.air - env.top(m.him.x, m.him.z))
      shade.position.y = -over / STAFF_SCALE
      shade.scale.setScalar(m.him.sat ? 0.001 : shadeSize(over))
    }
    fadeOwner(o, m.him.sat ? shownAt(m.him.x) : 1)
    out(r)
    if (next) {
      if (r.step === 'ride') gone()
      if (r.step === 'stand') parked()
      if (next === 'away') { o.visible = bike.root.visible = false; letGo(o) }
      to(r, next)
    }
  } else if (away) {
    // ---- gone: the last of him heard down the road
    SCOOTER.at = SCOOTER.him = null
    own.floor.localToWorld(HEAR.set(m.at.x + r.t * OFF_FAST, 0.2, m.at.z))
    scooterEngine(r.t < HEARD_OFF ? 2.8 : 0, HEAR, own.wall(), 1 - r.t / HEARD_OFF)
  } else ashore(r, o, par, dt, now, scene, shade)
  if (TRIP.current) leftBehind(r, o, par, dt)
  return TRIP.current !== null
}
/** laid on him the last thing, as he's drawn: what's on his head, and that turned */
const wears = (model: THREE.Object3D) => {
  const r = TRIP.current
  if (!r) return
  r.model = model
  wearOn(model, r.m.band, r.m.hair, r.m.bandUp)
  turnHead(model, r.m.him.look)
}

/** where he has it out there, for those who mind it; its tracks in the gravel; its engine */
function out(r: Ride) {
  const { m, own } = r
  SCOOTER.at = hasIt(r.step) ? m.at : null
  SCOOTER.him = m.him.sat ? null : m.him
  SCOOTER.coming = r.step === 'come'
  // (its tracks behind it as he wheels it off; all of them there, taken up on it further on)
  if (SCOOTER.at && partOf(r.step) === 'leaving') {
    if (!r.done.has('laid')) { r.done.add('laid'); own.lay() }
    own.marks.upTo(r.step === 'upright' ? 0 : r.step === 'push' ? m.roll.s : Infinity)
  }
  // (heard before he's seen: from as far down the road as he still has to come)
  const k = r.step === 'heard' ? smooth(m.t / TAKES.heard) : 1
  own.floor.localToWorld(HEAR.set(m.at.x + (1 - k) * 4, 0.2, m.at.z))
  scooterEngine(m.engine ? m.revs : 0, HEAR, own.wall(), 0.1 + 0.9 * k)
}

/** on his feet in the shop, or on his way through it */
function ashore(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null) {
  const ud = o.userData, { m, env, own, t } = r
  // (nothing bought: he's home once the key's back)
  const on = () => { const next = nextOf(r.step, m.bare)!; if (m.bare && next === 'back') unpacked(); to(r, next) }
  const once = (key: string, at = 0) => { if (t < at || r.done.has(key)) return false; r.done.add(key); return true }
  SCOOTER.at = SCOOTER.him = null
  ud.riding = false
  // (bareheaded since his helmet's off, till his headcloth's on again)
  ud.after = m.band < 1 || m.bandUp > 0 ? wears : undefined
  ud.reachRoom = r.step === 'key' || r.step === 'hang' ? AT_RING : r.step === 'tip' || r.step === 'aside' || r.step === 'down' || (t < ROUND_S * 2 && r.step !== 'till' && r.step !== 'out') ? WITH_BOX : undefined
  ud.leanBy = ud.sipHead = 0
  m.him.look = m.him.lean = 0
  o.scale.setScalar(STAFF_SCALE)
  /** the fish in his arms: both hands on it, `hip` of the way still under his left arm; or `off` of the way over on his right, that hand under it, his left up to the key's ring (`to`) */
  const carries = (hip = 0, to: THREE.Vector3 | null = null, off = 0) => {
    hugs(m, env, hip - 0.2 * off)
    gripAt(m, env, CRATE_GRIPS.left, HOLD_L)
    if (hip > 0) HOLD_L.lerp(gripAt(m, env, CRATE_GRIPS.hip, AT), hip)
    if (to) overTo(HOLD_L, to, off)
    ud.holdR = HOLD_L
    // (his right's to its end once that's round where it can be)
    gripAt(m, env, CRATE_GRIPS.right, HOLD_R)
    if (off > 0) HOLD_R.lerp(gripAt(m, env, CRATE_GRIPS.under, AT), off)
    ud.holdL = hip > 0.45 ? undefined : HOLD_R
    ud.armR = ud.armL = 1
  }
  /** his way in: to the ring (or straight on, none in his reach) */
  switch (r.step) {
    case 'till': case 'in': {
      const home = r.step === 'in', laden = home && !m.bare
      if (laden) carries(1 - smooth(t / ROUND_S))
      if (!r.way) {
        // (the way he'd come out to it from where the fish goes, or with none from his own place, the other way about; none to be found: put away as it is)
        const spot = crateSpot(par, own, scene), fr = BOSS_BED.frame, [x, z] = onBike(m.at, AT_HELMET.along, AT_HELMET.from), rare = MARKET.trip.crate?.special ? spot.tip : null
        const mine = OWNER_OUT.own as THREE.Object3D | null | undefined, to = m.bare ? mine?.getWorldPosition(new THREE.Vector3()) : (rare ?? spot.stand).clone()
        const pts = home && fr && to ? wayOut(fr.worldToLocal(to), own, par, x, z) : null
        if (!pts) { if (t > 3) { if (home) unpacked(); dropMarketRide(o) } return }
        r.way = laid([o.position.clone(), ...pts.reverse()], par, scene)
        par.worldToLocal(r.down.copy(spot.at))
        r.downYaw = spot.yaw; r.iceYaw = spot.ice
        r.beside = rare && par.worldToLocal(spot.stand)
        r.round = spot.round && par.worldToLocal(spot.round)
      }
      const { key } = r.way
      if (!walk(r, o, par, dt, now, shade, key || 1e-3, laden ? LADEN : 1)) return
      on()
      if (!key) { SCOOTER.keyOut = !home; on() }
      return
    }
    case 'key': {
      // (his right hand up to it, and off its ring with it)
      const up = smooth((t - 0.2) / 0.29) * (1 - smooth((t - 0.53) / 0.3)), key = atRing(r, o, par, dt, shade, scene, up)
      ud.holdL = key && t < 0.83 ? overTo(gripAt(m, env, AT_SIDE.right, HOLD_R), key, up) : undefined
      ud.armL = 1
      if (once('taken', 0.49)) { SCOOTER.keyOut = true; keyInHand(r, o, true); keysSound(o.getWorldPosition(AT), 4, 0.4) }
      if (t >= TAKES.key) { ud.holdL = undefined; on() }
      return
    }
    case 'out':
      if (walk(r, o, par, dt, now, shade, lengthOf(r.way!))) { r.way = null; on() }
      return
    case 'hang': {
      // (the box over on his right arm, his left up to the ring with it, and back to the box)
      const off = smooth((t - 0.17) / 0.3) * (1 - smooth((t - 0.52) / 0.28)), key = atRing(r, o, par, dt, shade, scene, off)
      if (once('out', 0.06)) keyInHand(r, o, true)
      if (!m.bare) carries(0, key, key ? off : 0)
      else { ud.holdR = key && t < 0.8 ? overTo(gripAt(m, env, AT_SIDE.left, HOLD_L), key, off) : undefined; ud.armR = 1 }
      if (once('hung', 0.47)) { keyInHand(r, o, false); SCOOTER.keyOut = false; keysSound(o.getWorldPosition(AT), 5, 0.5) }
      if (t >= TAKES.hang) on()
      return
    }
    case 'carry': case 'aside':
      carries()
      if (walk(r, o, par, dt, now, shade, lengthOf(r.way!), LADEN)) to(r, r.step === 'carry' && r.beside ? 'tip' : 'down')
      return
    case 'tip': if (tipsIn(r, o, par, dt, shade, once, carries)) { r.way = { ...laid([o.position.clone(), r.beside!], par, scene), key: 0 }; on() } return
    case 'down': if (putsDown(r, o, par, dt, shade, once, carries)) { SCOOTER.boxAt = minutesNow(); r.way = null; on() } return
    case 'back': {
      const mine = OWNER_OUT.own as THREE.Object3D | null | undefined, fr = BOSS_BED.frame
      ud.stoop = false
      // (his hands free at last: his headcloth down over his hair, and tied, as he goes)
      const tie = t < 0.08 || t > TIES.tied ? null : t < TIES.on + 0.04 ? CLOTH_GRIPS.down : CLOTH_GRIPS.tie
      if (once('cloth', TIES.from)) m.band = 1
      if (m.band) { m.bandUp = 1 - smooth((t - TIES.from) / (TIES.on - TIES.from)); m.hair = t < TIES.on ? 1 - 0.07 * (1 - m.bandUp) : 0 }
      ud.holdR = tie ? gripAt(m, env, tie[0], HOLD_L) : undefined
      ud.holdL = tie ? gripAt(m, env, tie[1], HOLD_R) : undefined
      ud.armR = ud.armL = 1
      if (!r.way) {
        const at = mine && fr ? fr.worldToLocal(mine.getWorldPosition(new THREE.Vector3())) : null, from = fr?.worldToLocal(par.localToWorld((r.round ?? o.position).clone()))
        const way = at && from && BOSS_BED.home?.(from, at.clone())
        if (!way || way.length < 2 || !fr) { dropMarketRide(o); return }
        way[0].y = from.y; way[way.length - 1].y = at.y
        const pts = way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
        r.way = { ...laid(r.round ? [o.position.clone(), ...pts] : pts, par, scene), key: 0 }
      }
      if (!walk(r, o, par, dt, now, shade, lengthOf(r.way))) return
      // (home: turned back the way his own figure faces, and that one there again)
      const face = mine ? facing(mine, par) : r.homeYaw
      r.turned += dt
      r.yaw = turnEase(r.yaw, face, dt)
      o.rotation.set(0, r.yaw, 0)
      if (Math.abs(Math.atan2(Math.sin(face - r.yaw), Math.cos(face - r.yaw))) < 0.05 || r.turned > HOME_TURN) dropMarketRide(o)
    }
  }
}

/** the cold off the fish as its box is opened, now and then through a step (s) */
function cold(r: Ride, once: (key: string, at?: number) => boolean, at: readonly number[]) {
  at.forEach((s, i) => { if (once(`cold${i}`, s)) puff(r.own.bike.part.crate.localToWorld(AT.set(i % 2 ? 0.05 : -0.06, 0.13, 0.01)), 0, 0, 0.13) })
}
/** at the ice box with a rare one: its box's lid up, and drawn back with it as the ice box's own goes up (kitchen/IceBox's, as the fish is given it); a step in, and it's tipped out over the rim onto
 * the ice, a shake to be sure, and back to his chest. When he gives it (s): it's seen in the air some 0.4 after, on the ice 0.3 after that. True: done */
const GIVES = 0.22, TIPPED = 0.95
function tipsIn(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, shade: THREE.Object3D | null, once: (key: string, at?: number) => boolean, carries: () => void) {
  const { t, m, env, own } = r, ud = o.userData, w = r.way!, { crate, crateLid } = own.bike.part, seg = (a: number, b: number) => smooth((t - a) / (b - a))
  const back = seg(0.08, 0.3) * (1 - seg(0.42, 0.56)), over = seg(0.46, 0.7) * (1 - seg(1.12, 1.4)), near = seg(0.42, 0.66) * (1 - seg(1.14, 1.44)) * CRATE_SPOT.nearer
  r.yaw = turnEase(r.yaw, r.iceYaw, dt)
  along(w.pts, w.cum, w.d, o.position, GO)
  o.position.x += Math.sin(r.iceYaw) * near; o.position.z += Math.cos(r.iceYaw) * near
  stood(r, o, par, dt, shade)
  carries()
  const s = env.size, shake = t > 0.78 && t < 1.08 ? Math.sin((t - 0.78) * (4 * Math.PI) / 0.3) : 0
  crate.position.y += (0.1 * over - 0.03 * back + 0.012 * shake) / s
  crate.position.z += (0.03 * over - 0.03 * back) / s
  crate.rotation.x = TIPPED * over + 0.07 * shake - 0.08 * back
  crateLid.rotation.x = -seg(0.05, 0.24) * (1 - seg(1.24, 1.38))
  ud.holdR = gripAt(m, env, CRATE_GRIPS.left, HOLD_L); ud.holdL = gripAt(m, env, CRATE_GRIPS.right, HOLD_R)
  ud.leanBy = 0.13 * over - 0.06 * back
  cold(r, once, [0.2, 0.52, 0.66])
  if (once('gives', GIVES)) unpacked()
  if (once('shut', 1.36)) boxDown('foam', crate.getWorldPosition(AT), 0)
  return t >= TAKES.tip
}
/** got down with the box, onto the floor before him, and up again (no ice box there for a rare one: its lid up, the cold coming off it, proud of it). True: done */
const SQUAT = { bend: 0.56, squat: 0.32, back: 0.07, nod: 0.12 }, PROUD_S = 0.55
function putsDown(r: Ride, o: THREE.Object3D, par: THREE.Object3D, dt: number, shade: THREE.Object3D | null, once: (key: string, at?: number) => boolean, carries: () => void) {
  const { t, m, env, own } = r, ud = o.userData, { crate, crateLid } = own.bike.part
  if (once('rare') && MARKET.trip.crate?.special) r.done.add('proud')
  const special = r.done.has('proud'), off = r.downYaw - r.yaw
  r.yaw = turnEase(r.yaw, r.downYaw, dt)
  stood(r, o, par, dt, shade)
  // (turned to where it's to go with it still in his arms)
  if (!r.done.has('go') && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 0.2) { r.t = 0; carries(); return false }
  if (once('go')) { carries(); par.updateWorldMatrix(true, false); par.attach(crate); m.p0.copy(crate.position); m.q0.copy(crate.quaternion) }
  ud.stoop = t > 0.12 && t < 0.78 ? SQUAT : false
  // (down and out before him; its long side along what it stands by)
  const k = smooth((t - 0.16) / 0.46), held = t < 0.66
  crate.position.lerpVectors(m.p0, r.down, k)
  crate.quaternion.slerpQuaternions(m.q0, Q.setFromAxisAngle(UP, r.downYaw), k)
  crate.updateWorldMatrix(true, true)
  // (his hands up its ends as it goes down: let go of by its top edge)
  const higher = 0.055 * k * env.floor.getWorldScale(W).y
  ud.holdR = held ? gripAt(m, env, CRATE_GRIPS.left, HOLD_L).setY(HOLD_L.y + higher) : undefined
  ud.holdL = held ? gripAt(m, env, CRATE_GRIPS.right, HOLD_R).setY(HOLD_R.y + higher) : undefined
  ud.armR = ud.armL = 1
  if (once('down', 0.6)) { boxDown('foam', crate.getWorldPosition(AT), 0); unpacked() }
  if (special) {
    crateLid.rotation.x = -1.2 * smooth((t - 0.86) / 0.24)
    ud.leanBy = -0.1 * smooth((t - 0.8) / 0.25)
    cold(r, once, [0.95, 1.05, 1.16, 1.3])
  }
  return t >= TAKES.down + (special ? PROUD_S : 0)
}

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __marketRide: { TRIP } })
