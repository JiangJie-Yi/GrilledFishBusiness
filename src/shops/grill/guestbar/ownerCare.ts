// The owner's round to the rice-ball counter (item 1972, 「而且都沒人在，食材就這樣裸露」) with no cook in to see to it: put away as the shop's shut up, before he goes up for the night; set
// out again before the doors open. From his place at the fire across the kitchen to it, there the work the cooks' is (kitchen/counterWork), and back. His fire quiet, nobody at it; what comes
// meanwhile waits for him, as while he's at the wall fan (guestbar/fanRound, whose way of going this is). The figure of him is lanternRound's, his own hidden at his place (bar's OWNER_OUT, his
// job 'care'); one round at a time, that component asks this one after the fan's.
import * as THREE from 'three'
import { CARE_OWNER } from '@/game/service/counterCare'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { shadeSize } from '@/game/staff/doorSteps'
import { setOffPace } from '@/game/staff/setOff'
import { keep } from '@/game/system/hotKeep'
import { OWNER_AT, SHOP } from '@/game/world/shopState'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { BOSS_BED, CAT_FEED, OWNER_GRILL, OWNER_OUT, SELF_GRILL, bossAway, ownerAway, ownerReady, ownerWaited } from '@/shops/grill/bar'
import { CARE, careBegins, careFor, leavesCounter, takesCounter } from '@/shops/grill/kitchen/counterStore'
import { careLets, careStart, careStood, careWorks, newCareHands } from '@/shops/grill/kitchen/counterWork'
import { BOSS_DRINK, BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { LANTERN_WALKER, STONE_CANDLE } from './candleParts'
import type { OwnerPose } from './doorStand'
import { STAFF_SCALE } from './fixedSizes'
import { along, facing, onFloor, runOf } from './ownerTrip'
import { SPEED } from './walking'

/** how often he looks whether he's wanted (ms); out on it no longer than this (s of the game); home, the longest he's turned for before his own figure's there again */
const TRY_MS = 500, LONGEST = 90, HOME_TURN = 1.2
/** the last of the way there, turned already to the counter (the frame's units) */
const TURNS_IN = 0.35

type Trip = { phase: 'go' | 'at' | 'back'; pts: THREE.Vector3[]; cum: number[]; d: number; yaw: number; faceYaw: number; homeYaw: number; homeAt: THREE.Vector3; age: number; turned: number }
const TRIP = keep(import.meta.hot, 'ownerCare', { current: null as Trip | null, hands: newCareHands() })
const AT = new THREE.Vector3(), GO = new THREE.Vector3(), W = new THREE.Vector3()
let tried = 0, waits = false

/** let go of (his figure's gone, or he's been out too long): his own back at his place, the counter anybody's */
export function dropOwnerCare(o?: THREE.Object3D) {
  if (!TRIP.current) return
  TRIP.current = null
  COMMUTERS.delete(LANTERN_WALKER)
  STONE_CANDLE.holdFire = false
  if (o) { o.visible = false; careLets(o, TRIP.hands) }
  leavesCounter(CARE_OWNER)
  ownerAway('care', false)
}
/** the way from `from` (the world's) to his place (`homeAt`, the grill's frame) round what's in the kitchen, in `par`'s frame */
function wayHome(fr: THREE.Object3D, par: THREE.Object3D, from: THREE.Vector3, homeAt: THREE.Vector3): THREE.Vector3[] | null {
  const way = BOSS_BED.home?.(fr.worldToLocal(from.clone()), homeAt.clone())
  if (!way || way.length < 2) return null
  way[way.length - 1].y = homeAt.y
  return way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
}
/** whether he may set out now, and does */
function setOut(o: THREE.Object3D, par: THREE.Object3D, now: number, scene: THREE.Object3D): boolean {
  if (!careFor(CARE_OWNER)) { waits = false; return false }
  if (now - tried < TRY_MS) { if (waits) ownerWaited('care'); return false }
  tried = now
  waits = false
  const fr = BOSS_BED.frame
  if (!fr || OWNER_OUT.by !== null || bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || now - OWNER_AT.hereAt > 600 || HOOD_DUTY.wait || CAT_FEED.coming) return false
  // (open, his fire quiet; shut, nobody at it)
  if (OWNER_GRILL.over > 0 || (SHOP.open ? OWNER_GRILL.onBoard > 0 : SELF_GRILL.on || (OWNER_GRILL.lit && atHearth()))) return false
  const boss = scene.getObjectByName('BossFollow')
  if (!boss) return false
  fr.updateWorldMatrix(true, false); par.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false)
  const faceYaw = careStart(par, AT)
  if (faceYaw === null) return false
  const homeAt = fr.worldToLocal(boss.getWorldPosition(new THREE.Vector3())), pts = wayHome(fr, par, par.localToWorld(AT), homeAt)?.reverse()
  if (!pts) return false
  if (!ownerReady('care')) { waits = true; return false }
  if (!takesCounter(CARE_OWNER)) return false
  const homeYaw = facing(boss, par)
  TRIP.current = { phase: 'go', pts, cum: runOf(pts), d: 0, yaw: homeYaw, faceYaw, homeYaw, homeAt, age: 0, turned: 0 }
  ownerAway('care', true)
  o.position.copy(pts[0])
  o.rotation.set(0, homeYaw, 0)
  return true
}

/** his round this frame (`o` lanternRound's figure of him, `par` its frame): true while he's out on it */
export function ownerCare(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  let r = TRIP.current
  if (!r) { if (!setOut(o, par, now, scene)) return false; r = TRIP.current! }
  CARE.walker = o
  r.age += dt
  if (r.age > LONGEST || OWNER_OUT.by !== 'care' || !takesCounter(CARE_OWNER)) { dropOwnerCare(o); return false }
  STONE_CANDLE.holdFire = SHOP.open
  o.visible = true
  const ud = o.userData
  ud.trayDown = true
  ud.onSteps = 0
  if (r.phase === 'at') {
    // ---- at the counter: stood, turned and bent as the work goes, his hands on it all
    if (careWorks(CARE_OWNER, o, par, TRIP.hands, dt, true)) { r.yaw = o.rotation.y; return true }
    careLets(o, TRIP.hands)
    const fr = BOSS_BED.frame
    fr?.updateWorldMatrix(true, false)
    const pts = fr ? wayHome(fr, par, o.getWorldPosition(AT), r.homeAt) : null
    if (!pts) { dropOwnerCare(o); return false }
    r.phase = 'back'; r.pts = pts; r.cum = runOf(pts); r.d = 0
  }
  // ---- walking, turned to his way first (as his other rounds: fanRound); no gate on it, all of it in the kitchen
  // (no longer wanted before he's there: home from where he is)
  if (r.phase === 'go' && !careFor(CARE_OWNER)) {
    const came = r.pts.filter((_, i) => r.cum[i] < r.d - 1e-4).reverse()
    r.phase = 'back'; r.pts = [o.position.clone(), ...came]; if (r.pts.length < 2) r.pts.push(r.pts[0].clone())
    r.cum = runOf(r.pts); r.d = 0
  }
  const len = r.cum[r.cum.length - 1], k = par.getWorldScale(W).x || 1
  along(r.pts, r.cum, r.d, AT, GO)
  const pace = GO.lengthSq() > 1e-10 ? setOffPace(Math.atan2(GO.x, GO.z) - r.yaw, r.d * k) : 1
  r.d = Math.min(len, r.d + SPEED * dt * pace)
  along(r.pts, r.cum, r.d, o.position, GO)
  const there = r.d >= len - 1e-4
  if (r.phase === 'go' && len - r.d < TURNS_IN) r.yaw = turnEase(r.yaw, r.faceYaw, dt)
  else if (!there && GO.lengthSq() > 1e-10) r.yaw = turnEase(r.yaw, Math.atan2(GO.x, GO.z), dt)
  o.rotation.set(0, r.yaw, 0)
  const over = Math.max(0, onFloor(par, r, o.position, dt, ud.ownerPose as OwnerPose | undefined))
  if (shade) { shade.position.y = -over / STAFF_SCALE; shade.scale.setScalar(shadeSize(over)) }
  o.updateWorldMatrix(true, false)
  const me = o.getWorldPosition(AT), c = COMMUTERS.get(LANTERN_WALKER)
  if (c) { c.go.copy(GO).transformDirection(par.matrixWorld).setY(0); c.p.copy(me) } else COMMUTERS.set(LANTERN_WALKER, { p: me.clone(), go: new THREE.Vector3() })
  if (!there) return true
  if (r.phase === 'go') {
    COMMUTERS.delete(LANTERN_WALKER)
    if (!careBegins(CARE_OWNER)) { dropOwnerCare(o); return false }
    r.phase = 'at'
    careStood(o, par, TRIP.hands)
    careWorks(CARE_OWNER, o, par, TRIP.hands, 0, true)
    return true
  }
  // (home: turned back the way his own figure faces, and that one there again)
  const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw
  r.turned += dt
  r.yaw = turnEase(r.yaw, to, dt)
  o.rotation.set(0, r.yaw, 0)
  if (Math.abs(Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw))) < 0.05 || r.turned > HOME_TURN) dropOwnerCare(o)
  return true
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerCare: TRIP })
