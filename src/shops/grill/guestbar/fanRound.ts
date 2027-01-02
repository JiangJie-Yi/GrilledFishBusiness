// The owner's round to the wall fan (item 1884, 「老闆或客人都會主動觸發」): from his place at the fire out by the bar's gate and along the aisle to its pull
// switch, over the waiting benches; turned to the wall, his hand up to the ivory bead, a tug for each speed on, and back the way he came. His fire
// quiet (nothing on it, nothing waiting on his board; what comes meanwhile waits for him, as while he's at the stone lantern), or the shop shut and
// everyone off home, his last job before he goes up. When: game/world/wallFan's duty. The figure of him is lanternRound's, his own hidden at his place
// (OWNER_OUT, his job 'fan'); one round at a time, that component asks this one first each frame.
import * as THREE from 'three'
import { FAN_OWNER_OFF, FAN_OWNER_ON, FAN_OWNER_SHUT } from '@/data/fanLines'
import { FAN, FAN_DUTY, newTug, nextSpeed, ownersJob, pullsTo, speedFor, tugLet, tugPose, whyOn, type FanJob, type FanSpeed } from '@/game/world/wallFan'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { keep } from '@/game/system/hotKeep'
import { OWNER_AT, SHOP, STAFF_SAY } from '@/game/world/shopState'
import { setOffPace } from '@/game/staff/setOff'
import { BOSS_TURN, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { GATE_TURNS, crossingAhead, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { shadeSize } from '@/game/staff/doorSteps'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { BOSS_BED, CAT_FEED, GRILL_SCALE, OWNER_GRILL, OWNER_OUT, SELF_GRILL, bossAway, ownerAway, ownerReady, ownerWaited } from '@/shops/grill/bar'
import { FAN_CORD, TUG_D, folkDone, switchFan } from '@/shops/grill/decor/wallFan'
import { BOSS_DRINK, BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { atGate, backOnWay, byLine, facesGate, standsAt, type AtGate, type OffWay } from '@/shops/grill/staff/gateWay'
import { FIRST_LINE, SECOND_LINE, firstLineIn, secondLineIn, waitLag } from '@/shops/grill/staff/ownerHands'
import { LANTERN_WALKER, STONE_CANDLE } from './candleParts'
import type { OwnerPose } from './doorStand'
import { STAFF_SCALE } from './fixedSizes'
import { along, facing, onFloor, rightHome, runOf } from './ownerTrip'
import { SPEED } from './walking'

/** (the world's) how far out from the wall he stands at its cords: before the benches, his arm's length and a bend at the waist from them */
export const FAN_STAND = 0.96
/** open, not till the first moments are over (ms); how often he looks whether he's wanted (ms); out on it no longer than this (s of the game) */
const OPEN_SETTLE_MS = 9000, TRY_MS = 500, LONGEST = 90
/** home, the longest he's turned for before his own figure's there again (s of the game) */
const HOME_TURN = 1.2
/** leant in to the cord over the benches' ends (ownerWalker's StoopShape: no squat) */
const LEAN_IN = { bend: 0.2, squat: 0, back: 0, nod: -0.14 }

type Trip = { phase: 'go' | 'pull' | 'back'; /** (item 2026) how far off his way he's stood at the second gate, drawing it open */ off?: OffWay; job: FanJob; pts: THREE.Vector3[]; cum: number[]; d: number; t: number; yaw: number; homeYaw: number; wallYaw: number
  to: FanSpeed; pulls: number; clicks: number; age: number; turned: number; said: boolean }
const TRIP = keep(import.meta.hot, 'fanRound', { current: null as Trip | null })
const CROSS: Crossing = { gate: -1, to: 0, side: 0 }, AT = new THREE.Vector3(), GO = new THREE.Vector3(), HAND = new THREE.Vector3(), W = new THREE.Vector3(), POSE = newTug()
let tried = 0, waits = false

/** let go of (his figure's gone, or he's been out too long): his own back at his place, the cord let go, the gates no longer his */
export function dropFanRound(o?: THREE.Object3D) {
  if (!TRIP.current) return
  TRIP.current = null
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  folkDone('owner', false)
  STONE_CANDLE.holdFire = false
  if (o) { o.visible = false; clear(o) }
  ownerAway('fan', false)
}
function clear(o: THREE.Object3D) { const ud = o.userData; ud.holdR = undefined; ud.holdL = undefined; ud.stoop = false; ud.armOut = false }

/** whether he may set out now, and does: his way laid (in `par`'s frame) */
function setOut(o: THREE.Object3D, par: THREE.Object3D, now: number, scene: THREE.Object3D): boolean {
  if (now - tried < TRY_MS) { if (waits) ownerWaited('fan'); return false }
  tried = now
  waits = false
  const job = FAN_DUTY.job, open = SHOP.open, fr = BOSS_BED.frame, home = BOSS_BED.home, mark = FAN_CORD.mark
  if (!job || job === 'late' || !ownersJob(FAN_DUTY) || FAN.by !== null || !fr || !home || !mark) return false
  if (OWNER_OUT.by !== null || bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || now - OWNER_AT.hereAt > 600 || HOOD_DUTY.wait || CAT_FEED.coming) return false
  // (open, his fire quiet; shut, nobody at it, the hood over it seen to first, and the crew off home, not in his way along the aisle)
  if (open ? now - SHOP.openedAt < OPEN_SETTLE_MS || OWNER_GRILL.over > 0 || OWNER_GRILL.onBoard > 0
    : SHOP.leaving || HOOD_DUTY.due || OWNER_GRILL.over > 0 || SELF_GRILL.on || (OWNER_GRILL.lit && atHearth())) return false
  const boss = scene.getObjectByName('BossFollow')
  if (!boss) return false
  fr.updateWorldMatrix(true, false); par.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false)
  const at = boss.getWorldPosition(new THREE.Vector3()), stand = mark.getWorldPosition(new THREE.Vector3()).addScaledVector(FAN_CORD.out, FAN_STAND)
  // (his way home from there, the other way about: round what's in the kitchen and out in the room, by the nearer of the gates)
  const homeAt = fr.worldToLocal(at.clone()), way = home(fr.worldToLocal(stand.clone()), homeAt.clone())
  if (!way || way.length < 2) return false
  // (its ends at their floors' own heights: the room's, his place's)
  way[0].y = way[1].y
  rightHome(way, homeAt)
  if (!ownerReady('fan')) { waits = true; return false }
  const pts = way.map((p) => par.worldToLocal(fr.localToWorld(p.clone()))).reverse()
  W.copy(FAN_CORD.out).negate()
  const a = par.worldToLocal(stand.clone()), b = par.worldToLocal(stand.clone().add(W)), homeYaw = facing(boss, par)
  TRIP.current = { phase: 'go', job, pts, cum: runOf(pts), d: 0, t: 0, yaw: homeYaw, homeYaw, wallYaw: Math.atan2(b.x - a.x, b.z - a.z), to: 0, pulls: 0, clicks: 0, age: 0, turned: 0, said: false }
  FAN.by = 'owner'
  ownerAway('fan', true)
  STONE_CANDLE.holdFire = open
  const pool = job === 'on' ? FAN_OWNER_ON[whyOn(FAN.room)] : job === 'cold' ? FAN_OWNER_OFF : null
  if (pool) STAFF_SAY.say('owner', pool)
  o.position.copy(pts[0])
  o.rotation.set(0, homeYaw, 0)
  return true
}

/** his round this frame (`o` lanternRound's figure of him, `par` its frame): true while he's out on it */
export function fanRound(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  let r = TRIP.current
  if (!r) { if (!setOut(o, par, now, scene)) return false; r = TRIP.current! }
  r.age += dt
  if (r.age > LONGEST || OWNER_OUT.by !== 'fan') { dropFanRound(o); return false }
  // (the doors opened with him out at it: his fire kept for him)
  STONE_CANDLE.holdFire = SHOP.open
  o.visible = true
  const ud = o.userData
  ud.trayDown = true
  ud.onSteps = 0
  if (r.phase === 'pull') {
    // ---- at its cord: his right hand up to the bead, drawn down with it, a click each; a look up at it as it goes
    r.t += dt
    r.yaw = turnEase(r.yaw, r.wallYaw, dt, 6)
    o.rotation.set(0, r.yaw, 0)
    const p = tugPose(r.t, r.pulls, POSE), mark = FAN_CORD.mark
    while (r.clicks < p.clicks) { r.clicks++; switchFan(nextSpeed(FAN.speed)) }
    FAN_CORD.held = p.held
    FAN_CORD.drawn = p.drawn
    ud.stoop = p.up > 0.12 ? LEAN_IN : false
    ud.armOut = p.up > 0.02
    ud.holdR = mark && r.t < tugLet(r.pulls) ? mark.getWorldPosition(HAND).setY(HAND.y - p.drawn * TUG_D * FAN_CORD.k) : undefined
    if (p.done || !mark) {
      clear(o)
      folkDone('owner', r.clicks > 0)
      if (r.job === 'shut') STAFF_SAY.say('owner', FAN_OWNER_SHUT)
      r.phase = 'back'; r.pts = r.pts.slice().reverse(); r.cum = runOf(r.pts); r.d = 0
    }
    return true
  }
  // ---- walking: the gates taken in turn, turned to his way first (as his round to the lantern: lanternRound)
  // (the player's hand at it, or it's no longer wanted, before he's there: home from where he is)
  if (r.phase === 'go' && FAN_DUTY.job !== r.job) {
    const came = r.pts.filter((_, i) => r.cum[i] < r.d - 1e-4).reverse()
    r.phase = 'back'; r.pts = [o.position.clone(), ...came]; if (r.pts.length < 2) r.pts.push(r.pts[0].clone())
    r.cum = runOf(r.pts); r.d = 0
    folkDone('owner', false)
  }
  const len = r.cum[r.cum.length - 1], k = par.getWorldScale(W).x || 1
  let pace = 1, hold = Infinity, atLeaf: AtGate | null = null
  if (firstLineIn(par, k) && crossingAhead(r.pts, r.cum, FIRST_LINE, r.d, k, CROSS)) {
    const to = CROSS.to - waitLag(CROSS.side, CROSS.to)
    if (!gateGo(GATE_TURNS[0], LANTERN_WALKER, to, CROSS.side, now / 1000, dt, BOSS_TURN)) { pace = turnPace(to); hold = r.d + (to - FIRST_GATE.hold) / k }
  } else if (secondLineIn(par, k) && crossingAhead(r.pts, r.cum, SECOND_LINE, r.d, k, CROSS)) {
    if (!gateGo(GATE_TURNS[1], LANTERN_WALKER, CROSS.to, CROSS.side, now / 1000, dt)) hold = r.d
    // (item 2026: from the floor he draws it open, a step up to it and back again)
    else { const at = atGate(1, o, CROSS.to / GRILL_SCALE, CROSS.side, dt, CROSS.side < 0 ? byLine(o.position, r.yaw, SECOND_LINE[0], GRILL_SCALE / k) : undefined); if (at.hold) { hold = r.d; atLeaf = at } else pace = 1 - at.ease }
  } else gatesLeft(GATE_TURNS, LANTERN_WALKER)
  along(r.pts, r.cum, r.d, AT, GO)
  if (GO.lengthSq() > 1e-10) pace *= setOffPace(Math.atan2(GO.x, GO.z) - r.yaw, r.d * k)
  const was = r.d
  r.d = Math.min(len, r.d + SPEED * dt * pace)
  if (was <= hold) r.d = Math.min(r.d, hold)
  along(r.pts, r.cum, r.d, o.position, GO)
  r.off ??= { x: 0, z: 0 }
  if (atLeaf) standsAt(r.off, o.position, SECOND_LINE[0], GRILL_SCALE / k, atLeaf); else backOnWay(r.off, o.position, GRILL_SCALE / k, dt)
  const there = r.d >= len - 1e-4
  if (!there && (atLeaf || GO.lengthSq() > 1e-10)) r.yaw = turnEase(r.yaw, atLeaf ? facesGate(SECOND_LINE[0]) : Math.atan2(GO.x, GO.z), dt)
  o.rotation.set(0, r.yaw, 0)
  const over = Math.max(0, onFloor(par, r, o.position, dt, ud.ownerPose as OwnerPose | undefined))
  if (shade) { shade.position.y = -over / STAFF_SCALE; shade.scale.setScalar(shadeSize(over)) }
  o.updateWorldMatrix(true, false)
  const me = o.getWorldPosition(AT), c = COMMUTERS.get(LANTERN_WALKER)
  if (c) { c.go.copy(GO).transformDirection(par.matrixWorld).setY(0); c.p.copy(me) } else COMMUTERS.set(LANTERN_WALKER, { p: me.clone(), go: new THREE.Vector3() })
  if (!there) return true
  if (r.phase === 'go') {
    r.phase = 'pull'; r.t = 0; r.clicks = 0
    r.to = speedFor(r.job, FAN.warm)
    r.pulls = pullsTo(FAN.speed, r.to)
    COMMUTERS.delete(LANTERN_WALKER); gatesLeft(GATE_TURNS, LANTERN_WALKER)
    return true
  }
  // (home: turned back the way his own figure faces, and that one there again)
  const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw
  r.turned += dt
  r.yaw = turnEase(r.yaw, to, dt)
  o.rotation.set(0, r.yaw, 0)
  if (Math.abs(Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw))) < 0.05 || r.turned > HOME_TURN) dropFanRound(o)
  return true
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __fanRound: TRIP })
