// (item 2034, the owner's 「門口名人簽名是漸進式獲得」) The owner's round to the wall by the way in, with what's come for it that night: the shop shut, everybody off home, he takes it up from behind the
// bar, carries it before him in both hands out by the bar's gate and along the aisle, and stood before its place hangs it (game/play/wallHang: his arms are short, so for what's over them he
// jumps), looks at it a moment and goes on to the next, or home. The last of his jobs before he goes up (ui/kit/wallFameStore's wallHolds); not done by the next day, it's up all the same. The
// figure of him is lanternRound's, his own hidden at his place (OWNER_OUT, his job 'wall'); one round at a time, that component asks this one after the others.
import * as THREE from 'three'
import { FAME_HUNG, type FameId } from '@/data/wallFame'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { inHand } from '@/game/play/wallFame'
import { hangBeat, hopFor, newHang } from '@/game/play/wallHang'
import { shadeSize } from '@/game/staff/doorSteps'
import { GATE_TURNS, gatesLeft } from '@/game/staff/gateTurn'
import { AT_A_FRONT, type Room } from '@/game/staff/shortArm'
import { keep } from '@/game/system/hotKeep'
import { OWNER_AT, SHOP, STAFF_SAY } from '@/game/world/shopState'
import { businessDay } from '@/game/world/weather'
import { BOSS_BED, bossAway, CAT_FEED, OWNER_GRILL, OWNER_OUT, ownerAway, ownerReady, ownerWaited, SELF_GRILL } from '@/shops/grill/bar'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { BOSS_DRINK, BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { laidSound } from '@/shops/grill/till/tillSounds'
import { getClock } from '@/ui/kit/clockStore'
import { carryPieces, hangByHand, hangPiece, wallNow } from '@/ui/kit/wallFameStore'
import { walkLeg, type Leg } from './boxRound'
import { LANTERN_WALKER } from './candleParts'
import { DOOR } from './doorBoxes'
import { STAFF_SCALE } from './fixedSizes'
import { facing, runOf } from './ownerTrip'
import { SPEED } from './walking'
import { WALL_HANDS } from './wallHands'

/** how often he looks whether there's any (ms); out on it no longer than this (s of the game); home, the longest he's turned for before his own figure's there again; up into his hands as he sets off (s) */
const TRY_MS = 500, LONGEST = 90, HOME_TURN = 1.2, UP_S = 0.4
/** (the way in's units) how far out from the wall he stands to it: the shoe cupboard's depth and his own round; no nearer the wall's end at the door than this */
const STAND = 0.48, DOOR_END = 0.36
/** how high his hands are over his feet with them up before him as far as they go, stood on his toes: the rest is a jump */
const REACH = 0.58
/** before his chest: how far out, how high its middle, how far it's tipped up to him (0 flat); over his head, and how far out there */
const CHEST = { out: 0.37, up: 0.4, tip: 0.72 } as const, OVER = { out: 0.33, up: 0.05 } as const
/** a hand's middle on its edge, past it; how far down its sides from its middle (a share of its height) */
const PAST = 0.012, LOW = 0.3
/** at the wall: up on his toes and drawn out, leant to it no further than has his head clear of it; the jump his own (the figure's put up by it) */
export const AT_THE_WALL: Room = { ...AT_A_FRONT, hop: 0, step: 0, lean: 0.32, flat: false }

type Trip = {
  phase: 'go' | 'hang' | 'step' | 'back'
  /** those still in his hands, the one that's next first */
  ids: FameId[]
  leg: Leg; home: THREE.Vector3[]; homeYaw: number
  /** which way he faces the wall; into the hanging of the one now (s); how high he jumps for it; how high he stands there */
  wallYaw: number; t: number; hop: number; foot: number
  age: number; turned: number
}
const TRIP = keep(import.meta.hot, 'wallRound', { current: null as Trip | null })
const BEAT = newHang()
let tried = 0, waits = false

// (`holding`, item 2026: both his hands on it, the bar's gate goes by his hip: roasting/barGate)
const clear = (o: THREE.Object3D) => { const ud = o.userData; ud.holdR = ud.holdL = undefined; ud.holding = false; ud.stoop = false; ud.reachRoom = undefined }
/** let go of (his figure's gone, or he's been out too long): his own back at his place, what he had in his hands with him */
export function dropWallRound(o?: THREE.Object3D) {
  if (!TRIP.current) return
  TRIP.current = null
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  carryPieces([])
  if (o) { o.visible = false; clear(o) }
  ownerAway('wall', false)
}

// ---- where it goes (`par`'s frame)
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3(), B = new THREE.Matrix4()
/** what `restOf` last had (guestbar/crewPins' too) */
export const REST = { p: P, n: N, q: Q, s: S } as const
/** a piece as it hangs: its middle (`P`), the way out from the wall (`N`), and its own frame (`M`), all in `par`'s */
export function restOf(id: FameId, par: THREE.Object3D): boolean {
  const h = WALL_HANDS.get(id)
  if (!h) return false
  par.updateWorldMatrix(true, false)
  h.rest(M).premultiply(B.copy(par.matrixWorld).invert()).decompose(P, Q, S)
  N.set(-1, 0, 0).applyQuaternion(Q).setY(0).normalize()
  return true
}
/** where he stands to it: straight out from it, but no nearer the wall's end by the door than there's room for him */
export function standFor(id: FameId, par: THREE.Object3D, scene: THREE.Object3D): THREE.Vector3 | null {
  const wall = scene.getObjectByName('wall-signs')
  if (!wall || !restOf(id, par)) return null
  const at = P.clone().addScaledVector(N, STAND)
  // (the wall's end by the way in, and along it from there)
  wall.updateWorldMatrix(true, false)
  par.worldToLocal(wall.localToWorld(E.set(0, 0, wall.userData.end as number)))
  par.worldToLocal(wall.localToWorld(V.set(0, 0, (wall.userData.end as number) - 1))).sub(E).setY(0).normalize()
  const along = at.clone().sub(E).dot(V)
  if (along < DOOR_END) at.addScaledVector(V, DOOR_END - along)
  return at
}
/** his way from his place to `stand`: the way he goes to the door (BOSS_BED.cat), as far as he's by it, and over to it; its heights that way's */
function wayTo(par: THREE.Object3D, homeW: THREE.Vector3, stand: THREE.Vector3): THREE.Vector3[] | null {
  const fr = BOSS_BED.frame, fl = DOOR.scene?.frame
  if (!fr || !fl || !BOSS_BED.cat) return null
  fr.updateWorldMatrix(true, false); fl.updateWorldMatrix(true, false)
  // (on and out into the street, so it goes by there)
  const way = BOSS_BED.cat(fr.worldToLocal(homeW.clone()), fl.localToWorld(V.set(1, 0, 5.2)).clone(), CAT_FEED.groundW)
  if (!way || way.length < 3) return null
  const pts = way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
  const off = (p: THREE.Vector3) => Math.hypot(p.x - stand.x, p.z - stand.z)
  let j = 0
  for (let i = 1; i < pts.length; i++) if (off(pts[i]) < off(pts[j]) - 1e-4) j = i
  // (over to it slantwise from a little before he's by it, not square off the aisle)
  let i = j
  while (i > 1 && pts[i - 1].distanceTo(pts[j]) < 0.22) i--
  return [...pts.slice(0, i + 1), stand.clone().setY(pts[j].y)]
}

/** whether he may set out now, and does */
function setOut(o: THREE.Object3D, par: THREE.Object3D, now: number, scene: THREE.Object3D): boolean {
  if (now - tried < TRY_MS) { if (waits) ownerWaited('wall'); return false }
  tried = now
  waits = false
  const { day, minute } = getClock(), wall = wallNow(), today = businessDay(day, minute)
  // (whatever's still about from a day before: he's put it up since, seen to or not)
  for (const id of inHand(wall)) if ((wall[id]!.day ?? 0) < today) hangPiece(id)
  const ids = inHand(wallNow())
  if (!ids.length || SHOP.open || SHOP.leaving) return false
  if (OWNER_OUT.by !== null || bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || now - OWNER_AT.hereAt > 600 || HOOD_DUTY.wait || HOOD_DUTY.due || CAT_FEED.coming) return false
  if (OWNER_GRILL.over > 0 || SELF_GRILL.on || (OWNER_GRILL.lit && atHearth())) return false
  const boss = scene.getObjectByName('BossFollow')
  if (!boss) return false
  // (on the wall for them first, not to be seen: there by the next look)
  if (!ids.every((id) => WALL_HANDS.has(id))) { carryPieces(ids); return false }
  par.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false)
  // (the furthest from the door first: on his way there)
  const along = new Map(ids.map((id) => [id, standFor(id, par, scene)]))
  if ([...along.values()].some((s) => !s)) return false
  const home = boss.getWorldPosition(new THREE.Vector3()), from = par.worldToLocal(home.clone())
  ids.sort((a, b) => along.get(a)!.distanceTo(from) - along.get(b)!.distanceTo(from))
  const pts = wayTo(par, home, along.get(ids[0])!)
  if (!pts) return false
  if (!ownerReady('wall')) { waits = true; return false }
  const homeYaw = facing(boss, par)
  TRIP.current = { phase: 'go', ids, leg: { pts, cum: runOf(pts), d: 0, yaw: homeYaw }, home: pts.slice().reverse(), homeYaw, wallYaw: 0, t: 0, hop: 0, foot: 0, age: 0, turned: 0 }
  ownerAway('wall', true)
  o.position.copy(pts[0])
  o.rotation.set(0, homeYaw, 0)
  return true
}

const F = new THREE.Vector3(), R = new THREE.Vector3(), C = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), HL = new THREE.Vector3(), HR = new THREE.Vector3(), PC = new THREE.Vector3()
/** those in his hands drawn, `up` of the way from before his chest to over his head, `on` from there to the wall (the first of them; the rest under it), `big` as they come up into his hands; and his hands on
 * their edges */
export function hold(r: Pick<Trip, 'ids'>, o: THREE.Object3D, par: THREE.Object3D, up: number, on: number, big: number, left = 0) {
  const a = o.rotation.y, ud = o.userData, id = r.ids[0], h = WALL_HANDS.get(id)
  ud.holding = !!h
  if (!h || !restOf(id, par)) { ud.holdL = ud.holdR = undefined; return }
  const tall = h.size[1] * S.y, wide = h.size[0] * S.x
  F.set(Math.sin(a), 0, Math.cos(a)); R.set(-Math.cos(a), 0, Math.sin(a))
  // (its picture to him: tipped up to be looked at as he carries it, stood up straight over his head)
  const tip = CHEST.tip + (Math.PI / 2 - CHEST.tip) * up, c = Math.cos(tip), s = Math.sin(tip)
  X.copy(F).multiplyScalar(s).setY(-c); Y.copy(F).multiplyScalar(c).setY(s); Z.copy(R)
  Q1.setFromRotationMatrix(B.makeBasis(X, Y, Z))
  C.copy(o.position).addScaledVector(F, CHEST.out + (OVER.out - CHEST.out) * up)
  C.y += (CHEST.up + 0.1 * tall) * (1 - up) + (REACH + OVER.up - 0.12 + LOW * tall) * up - 0.18 * (1 - big)
  Q2.copy(Q1).slerp(Q, on)
  // (into the wall only at the last of it)
  PC.copy(C).lerp(P, on).addScaledVector(N, 0.035 * Math.sin(Math.PI * Math.min(1, on)))
  // (up with him, as high over him as his arms have it (`left`: what's still to come of his jump); what that's short of its place it's tossed, at the top of it)
  const short = P.y - C.y - left, toss = Math.max(0, short - 0.13 + OVER.up) * Math.max(0, (on - 0.72) / 0.28) ** 1.6
  PC.y = C.y + Math.min(short, 0.13 - OVER.up) * on + toss
  const grow = Math.max(0.001, big), k = S.x * grow
  h.put(M.compose(PC, Q2, S.set(k, k, k)).premultiply(par.matrixWorld))
  // (his hands either side of it, low on it: the one on his right the model's left hand's: ownerWalker)
  ud.holdL = HL.set(0, -LOW * h.size[1], h.size[0] / 2 + PAST / k).applyMatrix4(M)
  ud.holdR = HR.set(0, -LOW * h.size[1], -h.size[0] / 2 - PAST / k).applyMatrix4(M)
  HL.y -= toss * par.matrixWorld.elements[5]; HR.y -= toss * par.matrixWorld.elements[5]
  void wide
  // (the others under it, against his belly)
  r.ids.slice(1).forEach((other, i) => {
    const g = WALL_HANDS.get(other)
    if (!g) return
    Q1.setFromRotationMatrix(B.makeBasis(X.copy(F).multiplyScalar(Math.sin(CHEST.tip)).setY(-Math.cos(CHEST.tip)), Y.copy(F).multiplyScalar(Math.cos(CHEST.tip)).setY(Math.sin(CHEST.tip)), Z))
    C.copy(o.position).addScaledVector(F, CHEST.out - 0.02).setY(o.position.y + CHEST.up - 0.02 - 0.014 * (i + 1) - 0.18 * (1 - big))
    g.put(M.compose(C, Q1, S.set(k, k, k)).premultiply(par.matrixWorld))
  })
}

/** his round this frame (`o` lanternRound's figure of him, `par` its frame): true while he's out on it */
export function wallRound(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  let r = TRIP.current
  if (!r) { if (!setOut(o, par, now, scene)) return false; r = TRIP.current! }
  r.age += dt
  // (held up somewhere for good: up all the same, as if he'd got there)
  if (r.age > LONGEST) hangPiece()
  if (r.age > LONGEST || OWNER_OUT.by !== 'wall') { dropWallRound(o); return false }
  const ud = o.userData
  o.visible = true
  ud.trayDown = true
  ud.onSteps = 0
  // (put up some other way meanwhile, the next day begun: nothing left of them in his hands)
  const left = inHand(wallNow())
  r.ids = r.ids.filter((id) => left.includes(id) && WALL_HANDS.has(id))
  if (r.phase === 'go' || r.phase === 'back') {
    if (r.phase === 'go' && !r.ids.length) homeFrom(r, o)
    const there = walkLeg(r.leg, o, par, dt, now, shade)
    if (r.phase === 'go') {
      hold(r, o, par, 0, 0, Math.min(1, r.age / UP_S))
      if (there) atWall(r, o, par)
      return true
    }
    if (!there) return true
    // (home: turned back the way his own figure faces, and that one there again)
    const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw
    r.turned += dt
    r.leg.yaw = turnEase(r.leg.yaw, to, dt)
    o.rotation.set(0, r.leg.yaw, 0)
    if (Math.abs(Math.atan2(Math.sin(to - r.leg.yaw), Math.cos(to - r.leg.yaw))) < 0.05 || r.turned > HOME_TURN) dropWallRound(o)
    return true
  }
  if (r.phase === 'step') {
    // ---- along the wall to the next, facing it
    const end = r.leg.pts[1], gap = Math.hypot(end.x - o.position.x, end.z - o.position.z), go = SPEED * 0.8 * dt
    if (gap > go) { o.position.x += ((end.x - o.position.x) / gap) * go; o.position.z += ((end.z - o.position.z) / gap) * go; o.position.y += (end.y - o.position.y) * Math.min(1, dt * 10) } else o.position.copy(end)
    hold(r, o, par, 0, 0, 1)
    if (gap <= go) atWall(r, o, par)
    return true
  }
  // ---- before the wall: turned to it, and it's hung
  r.leg.yaw = turnEase(r.leg.yaw, r.wallYaw, dt, 7)
  o.rotation.set(0, r.leg.yaw, 0)
  const turned = Math.abs(Math.atan2(Math.sin(r.wallYaw - r.leg.yaw), Math.cos(r.wallYaw - r.leg.yaw))) < 0.12
  if (turned || r.t > 0) r.t += dt
  const was = BEAT.hung, b = hangBeat(r.t, r.hop, BEAT)
  o.position.y = r.foot + b.air
  if (shade) { shade.position.y = -b.air / STAFF_SCALE; shade.scale.setScalar(shadeSize(b.air)) }
  o.updateWorldMatrix(true, false)
  ud.stoop = b.down > 0.05 ? DOWN : b.look > 0.05 ? LOOK_UP : false
  ud.reachRoom = b.up > 0 && !b.hung ? AT_THE_WALL : undefined
  if (!b.hung) { hold(r, o, par, b.up, b.on, 1, r.hop - b.air); return true }
  if (!was) {
    // (on the wall: a light tap, his hands off it)
    const id = r.ids[0], h = id && WALL_HANDS.get(id)
    if (h) { h.rest(M); laidSound(PC.setFromMatrixPosition(M)) }
    ud.holdL = ud.holdR = undefined
    if (id) hangByHand(id)
    r.ids = r.ids.slice(1)
    if (!r.ids.length) STAFF_SAY.say('owner', FAME_HUNG)
  }
  if (!b.over) { if (r.ids.length) holdRest(r, o, par); return true }
  ud.stoop = false
  const next = r.ids.length ? standFor(r.ids[0], par, scene) : null
  if (next) {
    next.y = r.foot
    r.leg = { pts: [o.position.clone(), next], cum: [0, 1], d: 0, yaw: r.leg.yaw }
    r.phase = 'step'
  } else homeFrom(r, o)
  return true
}
const DOWN = { bend: 0.12, squat: 0.3, back: 0.02, nod: -0.2 }, LOOK_UP = { bend: 0, squat: 0, back: 0.02, nod: -0.3 }
/** the others under his arm still as he looks at the one just hung */
const holdRest = (r: Trip, o: THREE.Object3D, par: THREE.Object3D) => hold(r, o, par, 0, 0, 1)
/** how high a jump it takes to hang it, stood `foot` high (`restOf` it before) */
export const hopOf = (id: FameId, foot: number) => hopFor(P.y - LOW * WALL_HANDS.get(id)!.size[1] * S.y - foot, REACH)
/** stood before the wall with it: which way he faces, how high he has to jump for it */
function atWall(r: Trip, o: THREE.Object3D, par: THREE.Object3D) {
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  const h = WALL_HANDS.get(r.ids[0])
  if (!h || !restOf(r.ids[0], par)) { homeFrom(r, o); return }
  r.phase = 'hang'; r.t = 0; r.foot = o.position.y
  r.wallYaw = Math.atan2(-N.x, -N.z)
  r.hop = hopOf(r.ids[0], r.foot)
  BEAT.hung = false
}
/** home by the way he came, from where he is */
function homeFrom(r: Trip, o: THREE.Object3D) {
  const at = o.position
  let j = 0
  const off = (p: THREE.Vector3) => Math.hypot(p.x - at.x, p.z - at.z)
  for (let i = 1; i < r.home.length; i++) if (off(r.home[i]) < off(r.home[j])) j = i
  const pts = [at.clone(), ...r.home.slice(j + (off(r.home[j]) < 0.02 ? 1 : 0)).map((p) => p.clone())]
  if (pts.length < 2) pts.push(at.clone())
  r.leg = { pts, cum: runOf(pts), d: 0, yaw: r.leg.yaw }
  r.phase = 'back'
  clear(o)
  carryPieces([])
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __wallRound: TRIP, __wallBeat: BEAT })
