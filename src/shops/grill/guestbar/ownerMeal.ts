// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)」) The rare fish off his fire and to the bar: the big platter put out on his cook table's corner by the
// aisle as it's still over the coals, taken up from there in both his hands with the fish on it, round by the gate, up onto his stool with it and set down before him; his hands together, a
// mouthful at a time off it with his chopsticks and a sip of sake between (game/staff/mealBeats); with the crew round him (staff/crewGather) he waits till they're sat and served first. Then the
// platter back to his table, and he to his fire. The figure of him is lanternRound's, his own hidden at his place (OWNER_OUT, his job 'meal'), as on his round to the wall fan (./fanRound); that
// component asks this each frame. How far the meal's got: stock/specialNow; the things themselves: kitchen/mealNow, drawn by ./BarMeal.
import * as THREE from 'three'
import { SERVES } from '@/data/marketText'
import type { SpecialId } from '@/data/specialFish'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { munch, bitten, emptyMouth } from '@/game/guests/chew'
import { BITES, beatAt, hadOf, hisCourse, hisWith, HELP, lasts, mouthful, sipOf, WAITS, type Course, type MealBeat, type Mouthful, type Sip } from '@/game/staff/mealBeats'
import { shadeSize } from '@/game/staff/doorSteps'
import { BOSS_TURN, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { GATE_TURNS, crossingAhead, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { setOffPace } from '@/game/staff/setOff'
import { CARRYING, overEdge } from '@/game/staff/shortArm'
import { keep } from '@/game/system/hotKeep'
import { OWNER_AT, SHOP, STAFF_SAY } from '@/game/world/shopState'
import { ALONG, BOSS_BED, CAT_FEED, GRILL_SCALE, LAY, OWNER_GRILL, OWNER_OUT, bossAway, ownerAway, ownerReady, ownerWaited, type Seat } from '@/shops/grill/bar'
import { cleared, MEAL, settingOf } from '@/shops/grill/kitchen/mealNow'
import { gulpSound, tasteHeard } from '@/shops/grill/sounds/chewSound'
import { clapSound, plateClink } from '@/shops/grill/sounds/restroomSound'
import { BOSS_DRINK, BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { FIRST_LINE, SECOND_LINE, firstLineIn, secondLineIn, waitLag } from '@/shops/grill/staff/ownerHands'
import { mealOn, SPECIAL } from '@/shops/grill/stock/specialNow'
import { minutesNow } from '@/ui/kit/clockStore'
import { barYaw, freeSeat, handFor, onStool, PLATTER_ON, sleevesTo, span, standAt, sticksTo, stoolHome, type StoolStep } from './barSeat'
import { LANTERN_WALKER, STONE_CANDLE } from './candleParts'
import type { OwnerPose } from './doorStand'
import { STAFF_SCALE } from './fixedSizes'
import { along, facing, onFloor, runOf } from './ownerTrip'
import { FISH_HALF } from './catFish'
import { rareK } from './rareFish'
import { SPEED } from './walking'

/** where the platter's put out on the cook table, on the fire's own lines (ALONG and LAY in roasting's frame: his figure's is the way in's, turned another way): in the tasting bowl's place, as
 * far as his tongs come from his fire, that put by for it (`near`: MEAL.bowlBy); put down again beyond the bowl, by the aisle (`far`), and out there too with food in the bowl. After closing
 * it's the square tray's place, the server's tongs beyond it, and it goes back there: they're done with for the night. And where he stands to it, his belly clear of the table's edge */
const TABLE = { near: 1.1, far: 2.022, lay: 1.828, stand: 2.608 } as const
/** where he has it in his hands (the bar's metres): on before him clear of his belly, up off his feet; his palms at its ends, under its rim */
const HOLD = { out: 0.365, up: 0.42, half: 0.2, under: 0.016 } as const
/** taken up, set down (s); looked at whether he may set out so often (ms); no longer out than this (s, the game's) */
const TAKE_S = 0.95, SET_S = 0.75, TRY_MS = 300, LONGEST = 320, HOME_TURN = 1.2
/** where his place at the bar is: the middle stool of the long counter, else the nearest to it free */
const HIS_SEAT = 2
/** his lips, his figure's own frame; the way his hand's off the chopsticks' tips over the fish, and at his lips */
const LIPS = new THREE.Vector3(0.01, 0.685, 0.285), OFF_ON = new THREE.Vector3(-0.1, 0.15, -0.11), OFF_UP = new THREE.Vector3(-0.14, -0.04, 0.09)
/** his cup on the bar: on from him, to his left (the bar's metres) */
const CUP_AT = { on: 0.35, side: 0.2 } as const
/** (item 2012) how far his body goes after his hands, sat: the bar's top over his stool and its near edge before his middle, his own measure (a customer's: scene/people/FolkFigure) */
const SAT_THERE = overEdge(0.28, 0.284)

type Phase = 'toTable' | 'take' | 'toSeat' | StoolStep | 'set' | 'wait' | 'eat' | 'lift' | 'toPut' | 'put' | 'home'
type Trip = {
  phase: Phase; meal: number; crew: boolean; seat: number; t: number; age: number; d: number; yaw: number; homeYaw: number; turned: number
  pts: THREE.Vector3[]; cum: number[]
  /** his ways: to the platter on his table, and on from there to his stool; back to the table with it, and to his place from there */
  first: THREE.Vector3[]; then: THREE.Vector3[]; back: THREE.Vector3[]; last: THREE.Vector3[]
  /** where the platter stands on his table (the world's), where it goes back to (null: there again), and the way he faces to it */
  rest: THREE.Vector3; goes: THREE.Vector3 | null; tableYaw: number
  course: Course; beat: string; took: number
}
const TRIP = keep(import.meta.hot, 'ownerMeal', { current: null as Trip | null, last: -1 })
const CROSS: Crossing = { gate: -1, to: 0, side: 0 }, AT = new THREE.Vector3(), GO = new THREE.Vector3(), W = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3()
const PALM_R = new THREE.Vector3(), PALM_L = new THREE.Vector3(), TIP = new THREE.Vector3(), LIP_W = new THREE.Vector3(), HAND = new THREE.Vector3(), HELD = new THREE.Vector3(), Q = new THREE.Quaternion()
const Y = new THREE.Vector3(0, 1, 0), BEAT: MealBeat = { is: 'wait', k: 0, n: 0 }, BITE: Mouthful = { near: 0, dip: 0, has: false, took: false, chew: 0 }, DRAW: Sip = { reach: 0, up: 0, back: 0 }
const MOUTH = emptyMouth()
let tried = 0, waits = false, clinked = -1

function clear(o: THREE.Object3D) {
  const ud = o.userData
  ud.holdR = ud.holdL = ud.armR = ud.armL = undefined
  ud.stoop = false; ud.armOut = false; ud.face = undefined; ud.sipHead = 0; ud.sipPuff = 0; ud.reachRoom = undefined
}
/** let go of wherever he is with it (his figure's gone, the player's taken hold of him): his own back at his place, the stool home, nothing left on the bar */
export function dropOwnerMeal(o?: THREE.Object3D) {
  const r = TRIP.current
  if (!r) return
  TRIP.current = null
  COMMUTERS.delete(LANTERN_WALKER)
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  if (r.phase !== 'toTable' && r.phase !== 'take' && r.phase !== 'home' && r.seat >= 0) stoolHome(r.seat)
  if (r.phase !== 'toTable' && r.phase !== 'home') { MEAL.plate.on = MEAL.over = MEAL.near = false; MEAL.fish = null }
  cleared('owner')
  MEAL.t = -1
  STONE_CANDLE.holdFire = false
  if (o) { o.visible = false; clear(o) }
  ownerAway('meal', false)
}

const DIR = new THREE.Vector3(), PQ = new THREE.Quaternion()
/** a way in `from`'s frame (x, z) as a turn about the upright in his figure's (`par`) */
function yawIn(par: THREE.Object3D, from: THREE.Object3D, x: number, z: number) {
  DIR.set(x, 0, z).transformDirection(from.matrixWorld).applyQuaternion(par.getWorldQuaternion(PQ).invert())
  return Math.atan2(DIR.x, DIR.z)
}
/** by his table, so far along it and so far out from the fire (roasting's frame) */
const byTable = (at: number, lay: number, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(ALONG, at).addScaledVector(LAY, lay)

/** the platter out on his table for the fish to come off the fire onto */
function putOut(par: THREE.Object3D) {
  const p = MEAL.plate, fr = BOSS_BED.frame
  if (!fr || (p.on && !MEAL.over)) return
  fr.updateWorldMatrix(true, false); par.updateWorldMatrix(true, false)
  MEAL.near = !!MEAL.bowlBy?.()
  fr.localToWorld(byTable(MEAL.near ? TABLE.near : TABLE.far, TABLE.lay, p.at)).y = OWNER_GRILL.top
  faced(yawIn(par, fr, -LAY.x, -LAY.z), par, p.q)
  p.on = true; p.k = 1
  MEAL.over = false; MEAL.fish = null; MEAL.had = 0; MEAL.r = 0
  plateClink(p.at)
}

/** his stool: the middle one, or the nearest to it nobody has */
function seatFor(seats: readonly Seat[]) {
  let best = -1
  for (let n = 0; n < seats.length; n++) if (seats[n].counter === 0 && freeSeat(n) && (best < 0 || Math.abs(n - HIS_SEAT) < Math.abs(best - HIS_SEAT))) best = n
  return best
}
/** the fish done, whether he may set off with it now, and does: his ways laid (in `par`'s frame; the seats are in the bar's, his table in the fire's) */
function setOut(o: THREE.Object3D, par: THREE.Object3D, now: number, scene: THREE.Object3D): boolean {
  if (now - tried < TRY_MS) { if (waits) ownerWaited('meal'); return false }
  tried = now
  waits = false
  const m = SPECIAL.meal, fr = BOSS_BED.frame, home = BOSS_BED.home, bar = MEAL.bar
  if (!m || m.step !== 'carry' || m.began === TRIP.last || !fr || !home || !bar) return false
  if (OWNER_OUT.by !== null || bossAway() || BOSS_TASTE.at || BOSS_DRINK.at || now - OWNER_AT.hereAt > 600 || HOOD_DUTY.wait || CAT_FEED.coming) return false
  const boss = scene.getObjectByName('BossFollow'), seat = seatFor(bar.seats)
  if (!boss || seat < 0) return false
  fr.updateWorldMatrix(true, false); par.updateWorldMatrix(true, false); boss.updateWorldMatrix(true, false); bar.frame.updateWorldMatrix(true, false)
  const at = boss.getWorldPosition(new THREE.Vector3()), homeAt = fr.worldToLocal(at.clone())
  putOut(par)
  // (his ways home, those out the other way about: from the table to his place, from his stool to the table; off to the platter by the fire, back to the table's far end with it)
  const stays = MEAL.near && SHOP.open, by = (at: number) => byTable(at, TABLE.stand, new THREE.Vector3()).setY(homeAt.y), spot = by(MEAL.near ? TABLE.near : TABLE.far), end = stays ? spot : by(TABLE.far)
  const stool = fr.worldToLocal(bar.frame.localToWorld(standAt(bar.seats, seat, bar.frame, new THREE.Vector3())))
  const ways = [[spot, homeAt], [stool, spot], [stool, end], [end, homeAt]].map(([from, to]) => home(from.clone(), to.clone()))
  if (ways.some((w) => !w || w.length < 2)) return false
  const [a, b, c, d] = ways as THREE.Vector3[][]
  for (const w of [a, d]) { w[0].y = w[1].y; w[w.length - 1].y = homeAt.y }
  for (const [w, on] of [[b, a], [c, d]]) { w[0].y = w[1].y; w[w.length - 1].y = on[0].y }
  if (!ownerReady('meal')) { waits = true; return false }
  const own = (way: THREE.Vector3[]) => way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
  const first = own(a).reverse(), then = own(b).reverse(), homeYaw = facing(boss, par), crew = m.kind !== 'self'
  MEAL.fish ??= m.fish.id as SpecialId
  MEAL.t = -1
  TRIP.last = m.began
  TRIP.current = { phase: 'toTable', meal: m.began, crew, seat, t: 0, age: 0, d: 0, yaw: homeYaw, homeYaw, turned: 0, pts: first, cum: runOf(first), first, then, back: own(c), last: own(d),
    rest: MEAL.plate.at.clone(), goes: stays ? null : fr.localToWorld(byTable(TABLE.far, TABLE.lay, new THREE.Vector3())).setY(OWNER_GRILL.top), tableYaw: yawIn(par, fr, -LAY.x, -LAY.z),
    course: hisCourse(), beat: '', took: 0 }
  ownerAway('meal', true)
  STONE_CANDLE.holdFire = SHOP.open
  o.position.copy(first[0])
  o.rotation.set(0, homeYaw, 0)
  return true
}

/** along his way this frame, the gates taken in turn (as his round to the wall fan); whether he's there */
function walk(r: Trip, o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, shade: THREE.Object3D | null, slow: number): boolean {
  const len = r.cum[r.cum.length - 1], k = par.getWorldScale(W).x || 1
  let pace = slow, hold = Infinity
  if (firstLineIn(par, k) && crossingAhead(r.pts, r.cum, FIRST_LINE, r.d, k, CROSS)) {
    const to = CROSS.to - waitLag(CROSS.side, CROSS.to)
    if (!gateGo(GATE_TURNS[0], LANTERN_WALKER, to, CROSS.side, now / 1000, dt, BOSS_TURN)) { pace *= turnPace(to); hold = r.d + (to - FIRST_GATE.hold) / k }
  } else if (secondLineIn(par, k) && crossingAhead(r.pts, r.cum, SECOND_LINE, r.d, k, CROSS)) {
    if (!gateGo(GATE_TURNS[1], LANTERN_WALKER, CROSS.to, CROSS.side, now / 1000, dt)) hold = r.d
  } else gatesLeft(GATE_TURNS, LANTERN_WALKER)
  along(r.pts, r.cum, r.d, AT, GO)
  if (GO.lengthSq() > 1e-10) pace *= setOffPace(Math.atan2(GO.x, GO.z) - r.yaw, r.d * k)
  const was = r.d
  r.d = Math.min(len, r.d + SPEED * dt * pace)
  if (was <= hold) r.d = Math.min(r.d, hold)
  along(r.pts, r.cum, r.d, o.position, GO)
  const there = r.d >= len - 1e-4
  if (!there && GO.lengthSq() > 1e-10) r.yaw = turnEase(r.yaw, Math.atan2(GO.x, GO.z), dt)
  o.rotation.set(0, r.yaw, 0)
  const over = Math.max(0, onFloor(par, r, o.position, dt, o.userData.ownerPose as OwnerPose | undefined))
  if (shade) { shade.position.y = -over / STAFF_SCALE; shade.scale.setScalar(shadeSize(over)) }
  o.updateWorldMatrix(true, false)
  const me = o.getWorldPosition(AT), c = COMMUTERS.get(LANTERN_WALKER)
  if (c) { c.go.copy(GO).transformDirection(par.matrixWorld).setY(0); c.p.copy(me) } else COMMUTERS.set(LANTERN_WALKER, { p: me.clone(), go: new THREE.Vector3() })
  if (there) { COMMUTERS.delete(LANTERN_WALKER); gatesLeft(GATE_TURNS, LANTERN_WALKER) }
  return there
}

/** his way he faces and his left hand's (the world's), and the platter where he has it before him (HELD) */
function before(o: THREE.Object3D) {
  o.updateWorldMatrix(true, false)
  o.getWorldDirection(F).setY(0).normalize()
  S.set(F.z, 0, -F.x)
  o.getWorldPosition(HELD).addScaledVector(F, HOLD.out * GRILL_SCALE).y += HOLD.up * GRILL_SCALE
}
/** both his palms under its ends, wherever it is */
function hold(o: THREE.Object3D, k = 1) {
  const p = MEAL.plate.at
  PALM_R.copy(p).addScaledVector(S, HOLD.half * GRILL_SCALE).y -= HOLD.under * GRILL_SCALE
  PALM_L.copy(p).addScaledVector(S, -HOLD.half * GRILL_SCALE).y -= HOLD.under * GRILL_SCALE
  // (on their way to it: in from before him)
  if (k < 1) for (const [q, way] of [[PALM_R, 1], [PALM_L, -1]] as const) { q.addScaledVector(S, way * 0.1 * (1 - k)).addScaledVector(F, -0.34 * (1 - k)); q.y += 0.1 * Math.sin(Math.PI * k) - 0.1 * (1 - k) }
  o.userData.holdR = PALM_R; o.userData.holdL = PALM_L
  sleevesTo(o)
}
const faced = (yaw: number, par: THREE.Object3D, out: THREE.Quaternion) => par.getWorldQuaternion(out).multiply(Q.setFromAxisAngle(Y, yaw + Math.PI))
/** (its place on the bar before him as he's sat) */
const onBar = (o: THREE.Object3D, out: THREE.Vector3) => { const y = OWNER_GRILL.top; return o.getWorldPosition(out).addScaledVector(F, PLATTER_ON * GRILL_SCALE).setY(y) }
/** the platter `k` of its way between where it stands (`rests`) and before him, lifted clear of its place first */
function between(rests: THREE.Vector3, k: number) { MEAL.plate.at.lerpVectors(rests, HELD, k).y += 0.05 * Math.sin(Math.PI * k) }
const REST = new THREE.Vector3()

/** his meal this frame (`o` lanternRound's figure of him, `par` the frame that's in: the way in's): true while he's out with it */
export function ownerMeal(o: THREE.Object3D, par: THREE.Object3D, dt: number, now: number, scene: THREE.Object3D, shade: THREE.Object3D | null): boolean {
  let r = TRIP.current
  const m = SPECIAL.meal
  if (!r) {
    // (its meal over with nobody there to see him carry it: nothing left out)
    if (MEAL.plate.on && !MEAL.over && (!m || m.step === 'done')) { MEAL.over = true; MEAL.had = 1 }
    if (!m) return false
    // (the platter out as he's come back from the ice with it)
    if (m.step === 'grill' && m.began !== TRIP.last) putOut(par)
    if (!setOut(o, par, now, scene)) return false
    r = TRIP.current!
  }
  r.age += dt
  if (r.age > LONGEST || OWNER_OUT.by !== 'meal') { dropOwnerMeal(o); return false }
  STONE_CANDLE.holdFire = SHOP.open
  o.visible = true
  const ud = o.userData, bar = MEAL.bar, live = !!m && m.began === r.meal && (m.step === 'carry' || m.step === 'eat')
  ud.trayDown = true
  ud.onSteps = 0
  if (!bar) { dropOwnerMeal(o); return false }
  const next = (p: Phase, pts?: THREE.Vector3[]) => { r!.phase = p; r!.t = 0; if (pts) { r!.pts = pts; r!.cum = runOf(pts); r!.d = 0 } }
  r.t += dt
  // (on his way home from it: the crew's back to their work after theirs, and nobody's off for the night yet)
  if (!live) SPECIAL.upTill = Math.max(SPECIAL.upTill, now + 500)
  switch (r.phase) {
    case 'toTable': {
      // (over with before he's got to it: nothing taken)
      if (!live) { next('home', [o.position.clone(), ...r.first.slice(0, Math.max(1, r.cum.findIndex((c) => c >= r!.d))).reverse()]); return true }
      ud.holdR = ud.holdL = undefined
      if (walk(r, o, par, dt, now, shade, 1)) next('take')
      return true
    }
    case 'take': case 'put': {
      // ---- at his table's corner, turned to it: the platter up off it before him, or down on it again
      r.yaw = turnEase(r.yaw, r.tableYaw, dt, 7)
      o.rotation.set(0, r.yaw, 0)
      ud.reachRoom = undefined
      before(o)
      REST.copy(r.rest)
      const taking = r.phase === 'take', s = taking ? TAKE_S : SET_S, u = r.t / s
      const reach = taking ? span(u, 0.06, 0.42) : 1, up = taking ? span(u, 0.48, 1) : 1 - span(u, 0, 0.6), off = taking ? 0 : span(u, 0.68, 1)
      between(REST, up)
      faced(r.tableYaw + Math.atan2(Math.sin(r.yaw - r.tableYaw), Math.cos(r.yaw - r.tableYaw)) * up, par, MEAL.plate.q)
      const bend = 0.2 * Math.max(0, reach - up - off)
      ud.stoop = bend > 0.02 ? { bend, squat: 0, back: 0, nod: -0.05 } : false
      if (off < 1) hold(o, taking ? reach : 1 - off); else ud.holdR = ud.holdL = undefined
      if (!taking && u >= 0.6 && clinked !== r.meal) { clinked = r.meal; plateClink(REST) }
      if (u < 1) return true
      clear(o)
      if (taking) { clinked = -1; next('toSeat', r.then) } else { MEAL.over = true; next('home', MEAL.near ? r.first.slice().reverse() : r.last) }
      return true
    }
    case 'toSeat': case 'toPut': {
      const there = walk(r, o, par, dt, now, shade, 0.86)
      ud.reachRoom = CARRYING
      before(o)
      MEAL.plate.at.copy(HELD)
      faced(r.yaw, par, MEAL.plate.q)
      hold(o)
      if (r.phase === 'toPut') { if (there) next('put'); return true }
      // (over with on his way out with it: back to his table with it)
      if (!live) { const came = r.pts.filter((_, i) => r!.cum[i] < r!.d - 1e-4).reverse(); next('toPut', [o.position.clone(), ...(came.length ? came : [r.pts[0].clone()])]); return true }
      if (!there) return true
      next('pull')
      // (the tasting bowl back in its place: the platter's to go beyond it)
      if (r.goes) { MEAL.near = false; r.rest.copy(r.goes) }
      return true
    }
    case 'pull': case 'step': case 'slide': case 'slideOut': case 'stepDown': case 'push': {
      // ---- onto his stool with it in his hands (the stool drawn out with his foot), or down off it
      const to = barYaw(bar.seats[r.seat])
      r.yaw = turnEase(r.yaw, yawIn(par, bar.frame, Math.sin(to), Math.cos(to)), dt, 7)
      const done = onStool(bar.seats, r.seat, r.phase, r.t, bar.frame, o.position)
      par.worldToLocal(bar.frame.localToWorld(o.position))
      o.rotation.set(0, r.yaw, 0)
      if (shade) { shade.position.y = -o.position.y / STAFF_SCALE; shade.scale.setScalar(shadeSize(Math.max(0, o.position.y))) }
      before(o)
      MEAL.plate.at.copy(HELD)
      faced(r.yaw, par, MEAL.plate.q)
      hold(o)
      if (!done) return true
      if (r.phase === 'pull') next('step')
      else if (r.phase === 'step') next('slide')
      else if (r.phase === 'slide') next('set')
      else if (r.phase === 'slideOut') next('stepDown')
      else if (r.phase === 'stepDown') next('push')
      else next('toPut', r.back)
      return true
    }
    case 'set': case 'lift': {
      // ---- sat: the platter down before him on the bar, or up off it again
      const down = r.phase === 'set' ? span(r.t / SET_S, 0, 0.75) : 1 - span(r.t / SET_S, 0.3, 1), reach = r.phase === 'set' ? 1 - span(r.t / SET_S, 0.8, 1) : span(r.t / SET_S, 0, 0.3)
      ud.reachRoom = undefined
      before(o)
      between(onBar(o, REST), 1 - down)
      faced(r.yaw, par, MEAL.plate.q)
      const bend = 0.14 * Math.min(down, reach)
      ud.stoop = bend > 0.01 ? { bend, squat: 0, back: 0, nod: 0 } : false
      if (reach > 0) hold(o, reach); else ud.holdR = ud.holdL = undefined
      if (r.t < SET_S) return true
      if (r.phase === 'lift') { next('slideOut'); return true }
      plateClink(MEAL.plate.at)
      clear(o)
      if (m?.step === 'carry') mealOn('carry', 'eat', minutesNow())
      if (r.crew && live) STAFF_SAY.say('owner', SERVES)
      next('wait')
      return true
    }
    case 'wait': {
      ud.face = r.crew ? 'happy' : undefined
      ud.reachRoom = SAT_THERE
      if (!live) { next('lift'); return true }
      // (the crew sat down first, and as long as he'll wait for the last of them)
      if (r.crew && MEAL.sat < MEAL.coming && r.t < WAITS) return true
      MEAL.sat = r.crew ? Math.max(0, MEAL.sat) : 0
      MEAL.t = 0
      r.course = r.crew ? hisWith(MEAL.sat) : hisCourse()
      MOUTH.s = -1
      next('eat')
      return true
    }
    case 'eat': {
      MEAL.t += dt
      eats(r, o, dt)
      if (!live || MEAL.t >= lasts(r.course)) {
        clear(o)
        cleared('owner')
        MEAL.t = -1
        next('lift')
        if (live && m!.step === 'eat') mealOn('eat', 'done', minutesNow())
      }
      return true
    }
    case 'home': {
      ud.holdR = ud.holdL = undefined
      if (!walk(r, o, par, dt, now, shade, 1)) return true
      const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw
      r.turned += dt
      r.yaw = turnEase(r.yaw, to, dt)
      o.rotation.set(0, r.yaw, 0)
      if (Math.abs(Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw))) < 0.05 || r.turned > HOME_TURN) dropOwnerMeal(o)
      return true
    }
  }
}

/** him at it this frame: his hands, his chopsticks, his cup, his face; less of the fish */
function eats(r: Trip, o: THREE.Object3D, dt: number) {
  const ud = o.userData, set = settingOf('owner'), { is, k, n } = beatAt(r.course, MEAL.t, BEAT), plate = MEAL.plate, id = MEAL.fish, word = `${is}${n}`, fresh = word !== r.beat
  r.beat = word
  before(o)
  o.localToWorld(LIP_W.copy(LIPS))
  // (his cup by him from the first of it)
  const cup = set.cup
  cup.on = true; cup.k = 1; cup.q.identity()
  o.getWorldPosition(REST).addScaledVector(F, CUP_AT.on * GRILL_SCALE).addScaledVector(S, CUP_AT.side * GRILL_SCALE).setY(OWNER_GRILL.top)
  cup.at.copy(REST)
  set.sticks.on = set.bite.on = false
  ud.sipHead = 0; ud.sipPuff = 0; ud.face = undefined
  ud.holdR = ud.holdL = undefined
  ud.stoop = false
  // (the crew's helpings off it, one after another; his own mouthfuls)
  const crew = r.crew ? MEAL.sat : 0, helps = crew ? Math.min(crew, Math.max(0, Math.floor((MEAL.t - 0.08) / HELP.gap) + 1)) : 0
  if (is === 'pray' || is === 'thanks') {
    const up = Math.min(span(k, 0, 0.24), 1 - span(k, 0.8, 1)), bow = Math.min(span(k, 0.28, 0.46), 1 - span(k, 0.62, 0.8))
    if (fresh) clapT = 0
    if (up > 0.02) {
      o.localToWorld(PALM_R.set(0.034, 0.36 + 0.13 * up, 0.42)); o.localToWorld(PALM_L.set(-0.034, 0.36 + 0.13 * up, 0.42))
      ud.holdR = PALM_R; ud.holdL = PALM_L
    }
    if (k > 0.2 && !clapT) { clapT = 1; clapSound(PALM_R) }
    ud.stoop = bow > 0.02 ? { bend: 0.1 * bow, squat: 0, back: 0, nod: 0.2 * bow } : false
    ud.face = bow > 0.4 ? 'blink' : 'happy'
  } else if (is === 'bite' && id) {
    const b = mouthful(k, BITE), near = b.near, whole = r.crew ? BITES.with : BITES.his
    if (b.took && r.took === n) { r.took = n + 1; bitten(MOUTH, 'tender') }
    // (his chopsticks' tips: over what's next of it, tail's end first; down to it; up to his lips)
    const x = (-0.92 + 1.3 * ((n + 0.5) / whole)) * FISH_HALF * rareK(id)
    TIP.set(-x, 0, 0.02).applyQuaternion(plate.q).add(plate.at).y += 0.02 * GRILL_SCALE + MEAL.half * (1.75 - 0.4 * b.dip) + 0.11 * (1 - b.dip) * (1 - near)
    TIP.lerp(LIP_W, near).y += 0.06 * Math.sin(Math.PI * near)
    HAND.copy(OFF_ON).lerp(OFF_UP, near)
    PALM_L.copy(HAND).multiplyScalar(o.getWorldScale(W).x)
    PALM_L.set(S.x * PALM_L.x + F.x * PALM_L.z, PALM_L.y, S.z * PALM_L.x + F.z * PALM_L.z).add(TIP)
    handFor(TIP, PALM_L)
    ud.holdL = PALM_L
    const st = set.sticks
    st.on = true; st.k = 1; st.at.copy(TIP); sticksTo(TIP, PALM_L, st.q)
    const bite = set.bite
    bite.on = b.has; bite.k = 0.42; bite.at.copy(TIP); bite.q.copy(MEAL.lie.q)
    const bend = 0.13 * b.dip
    ud.stoop = bend > 0.02 ? { bend, squat: 0, back: 0, nod: 0.05 * b.dip } : false
    ud.face = b.chew > 0 ? (n === 0 && k < 0.78 ? 'surprised' : 'happy') : near > 0.72 ? 'drink' : undefined
  } else if (is === 'sip') {
    const s = sipOf(k, DRAW)
    // (his left hand to it, up to his lips, his head back with it)
    cup.at.lerpVectors(REST, HELD.copy(LIP_W).addScaledVector(F, 0.03).setY(LIP_W.y - 0.055), s.up)
    cup.q.setFromAxisAngle(AT.copy(S), -0.95 * s.back)
    PALM_R.copy(cup.at).addScaledVector(S, 0.05).addScaledVector(F, 0.015).y += 0.03
    if (s.reach > 0.02) { PALM_R.lerp(o.localToWorld(AT.set(0.24, 0.34, 0.2)), 1 - s.reach); ud.holdR = PALM_R }
    ud.sipHead = 0.4 * s.back
    ud.face = s.up > 0.6 ? 'drink' : 'happy'
    if (s.back > 0.6 && gulped !== word + r.meal) { gulped = word + r.meal; gulpSound() }
  }
  sleevesTo(o)
  MEAL.had = hadOf(r.took, helps, crew)
  const heard = munch(MOUTH, dt)
  if (heard) tasteHeard(heard, 'tender', LIP_W)
}
let clapT = 0, gulped = ''
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerMeal: TRIP })
