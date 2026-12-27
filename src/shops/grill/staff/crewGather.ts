// (item 2032, the owner's 「特殊魚貨可拿來…烤給員工犒賞(提升親密值)」) The crew round the bar for a rare fish of the owner's: as it's getting done over the coals those free of their work leave it, one
// after another, round by the gate or across the room to the stools either side of his, up onto them; each their little dish down before them, their helping off his platter onto it, all of
// them their hands together at once, and at it each in their own time (game/staff/mealBeats, mealPose), with a word of theirs; and back to their work after. They're walked as one going to
// wake a colleague is (./dozeVisit): from the room's last moment before it's drawn, on top of where their work has them, that waiting meanwhile (mealPace).
import * as THREE from 'three'
import { bitten, emptyMouth, munch, type Mouthful } from '@/game/guests/chew'
import { feastLine } from '@/game/staff/crewTreat'
import { DOZE_SEEN } from '@/game/staff/dozeNudge'
import { CANDIDATES } from '@/game/staff/hiring'
import { AT_BAR, beatAt, BITES, CALLED_AT, crewCourse, HELP, type Course, type MealBeat } from '@/game/staff/mealBeats'
import { dishOut, mealPose, type Tips } from '@/game/staff/mealPose'
import { natureOf } from '@/game/staff/nature'
import { newPose, type HomePose } from '@/game/staff/poseKit'
import { keep } from '@/game/system/hotKeep'
import { STAFF_SAY } from '@/game/world/shopState'
import { tick } from '@/scene/kit/speed'
import { shadeSize } from '@/game/staff/doorSteps'
import { blobOf, layBlob } from '@/scene/effects/BlobShadow'
import { SHOWN_WALKERS } from '@/scene/people/staffWalkers'
import { BOSS_BED, GRILL_COUNTERS, GRILL_SCALE, inKitchen, OWNER_GRILL, type Seat } from '@/shops/grill/bar'
import { barYaw, DISH_FLOOR, DISH_ON, eased, freeSeat, onStool, standAt, sticksTo, stoolHome, type StoolStep } from '@/shops/grill/guestbar/barSeat'
import { cleared, MEAL, settingOf } from '@/shops/grill/kitchen/mealNow'
import { LAID } from '@/shops/grill/guestbar/rareFish'
import { toBar } from '@/shops/grill/roasting/kitchen'
import { chewHeard } from '@/shops/grill/sounds/chewSound'
import { clapSound, plateClink } from '@/shops/grill/sounds/restroomSound'
import { crewAtMeal, SPECIAL } from '@/shops/grill/stock/specialNow'
import { COMMUTERS } from './commuteWalk'
import { OWNER_WAY } from './ownerWay'

/** (ms) a figure's place this old: gone (not drawn just now: home, hidden) */
const STALE = 500
/** one of them off to it so long after the one before (s, the game's); how quickly they go (the world's m a second), and turn (radians a second) */
const APART = 0.8, PACE = 2.5, TURN_RATE = 7
/** how far from where they stand, and from their stool, the way found may start and end: the rest a straight step */
const END_STEP = 1.2
/** the owner's own stool, kept for him; their dish put down and taken up (s) */
const HIS_SEAT = 2, DISH_S = 0.95, DISH_UP_S = 0.5

type Phase = 'go' | StoolStep | 'sit' | 'clear' | 'back' | 'turn'
type Come = {
  id: string; o: THREE.Object3D; meal: number; phase: Phase; t: number; seat: number
  path: THREE.Vector3[]; cum: number[]; d: number; rise: number
  /** where they are and which way they face (the world's) */
  at: THREE.Vector3; yaw: number
  /** their own place and way this frame (their parent's frame), and as drawn after the guard: what was added to them */
  started: boolean; baseL: THREE.Vector3; baseYaw: number; base: THREE.Vector3; homeYaw: number; drawn: THREE.Vector3; drawnYaw: number; off: THREE.Vector3
  /** at it: how long they've been sat, which helping's theirs (-1 not told yet), their own number, their own course and pose, what they're chewing */
  sat: number; ord: number; seed: number; course: Course | null; pose: HomePose; tips: Tips; mouth: Mouthful; n: number; said: boolean
}
const COMES = keep(import.meta.hot, 'CREW_GATHER_2032', new Map<string, Come>())
/** who's been to which meal already (its beginning) */
const CAME = keep(import.meta.hot, 'CREW_CAME_2032', { meal: -1, ids: new Set<string>(), next: 0 })
const FRAME = { ms: -1, t: 0, dt: 0 }

const W_AT = new THREE.Vector3(), Q_AT = new THREE.Vector3(), GO = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3(), HAND = new THREE.Vector3(), TIP = new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0), BEAT: MealBeat = { is: 'wait', k: 0, n: 0 }
const turnTo = (from: number, to: number, most: number) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return Math.abs(d) <= most ? to : from + Math.sign(d) * most }
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)

function kitchenAt(c: THREE.Vector3) {
  const fr = BOSS_BED.frame
  return !!fr && inKitchen(GRILL_COUNTERS, toBar(fr.worldToLocal(Q_AT.copy(c))))
}
/** the way from their work (`base`) to where they stand by the stool (`stand`) (the world's), round all there is: across the kitchen and out by the gate as the owner goes, or over the
 * room's floor; none found, null */
function wayTo(base: THREE.Vector3, stand: THREE.Vector3): THREE.Vector3[] | null {
  const fr = BOSS_BED.frame
  if (!fr) return null
  fr.updateWorldMatrix(true, false)
  let path: THREE.Vector3[] | null
  if (kitchenAt(base)) {
    // (the owner's way home from there, the other way about; his hands' way along it kept his)
    const hands = OWNER_WAY.hands, pts = BOSS_BED.home?.(fr.worldToLocal(stand.clone()), fr.worldToLocal(base.clone())) ?? null
    OWNER_WAY.hands = hands
    path = pts ? pts.map((p) => fr.localToWorld(p.clone())).reverse() : null
    if (path && path.length > 1) { path[path.length - 1].y = stand.y; path[0].y = path[1].y }
  } else {
    const pts = BOSS_BED.route?.(base.clone(), stand.clone()) ?? null
    path = pts ? pts.map((p) => p.clone().setY(stand.y)) : null
  }
  if (!path || path.length < 2) return null
  const e = path[path.length - 1]
  if (flat(path[0], base) > END_STEP || flat(e, stand) > END_STEP) return null
  if (flat(path[0], base) > 0.05) path.unshift(base.clone().setY(path[0].y))
  if (flat(e, stand) > 0.05) path.push(stand.clone())
  return path
}
const laid = (v: Come, path: THREE.Vector3[]) => {
  v.path = path; v.d = 0; v.cum = [0]
  for (let i = 1; i < path.length; i++) v.cum.push(v.cum[i - 1] + flat(path[i], path[i - 1]))
}
/** the nearest places to his nobody has, one each */
function seatOf(seats: readonly Seat[]) {
  const mid = seats[HIS_SEAT] ?? seats[0]
  let best = -1, far = Infinity
  for (let n = 0; n < seats.length; n++) {
    if (n === HIS_SEAT || !freeSeat(n) || [...COMES.values()].some((c) => c.seat === n)) continue
    const d = seats[n].stool.distanceTo(mid.stool)
    if (d < far) { far = d; best = n }
  }
  return best
}

/** those free of their work called over, one at a time */
function call(meal: number, who: readonly string[]) {
  const bar = MEAL.bar!
  if (CAME.meal !== meal) { CAME.meal = meal; CAME.ids.clear(); CAME.next = 0 }
  if (FRAME.t < CAME.next) return
  let pick: string | null = null, near = Infinity
  bar.frame.updateWorldMatrix(true, false)
  const mid = bar.frame.localToWorld(W_AT.copy(bar.seats[HIS_SEAT].stool))
  for (const id of who) {
    const s = DOZE_SEEN.get(id), o = SHOWN_WALKERS.get(id)
    if (CAME.ids.has(id) || COMES.has(id) || !s || !o?.parent || o.userData.dozeVisit || o.userData.aside || FRAME.ms - s.seen > STALE || s.busy || !s.awake) continue
    const d = Math.hypot(s.x - mid.x, s.z - mid.z)
    if (d < near) { near = d; pick = id }
  }
  if (!pick) return
  const seat = seatOf(bar.seats), o = SHOWN_WALKERS.get(pick)!
  if (seat < 0) return
  const base = o.getWorldPosition(new THREE.Vector3()), stand = bar.frame.localToWorld(standAt(bar.seats, seat, bar.frame, new THREE.Vector3()))
  const path = wayTo(base, stand)
  CAME.next = FRAME.t + APART
  // (no way over found just now: asked again later)
  if (!path) { CAME.next = FRAME.t + 0.4; return }
  CAME.ids.add(pick)
  let seed = 0
  for (const c of pick) seed = (seed * 31 + c.charCodeAt(0)) % 997
  const v: Come = { id: pick, o, meal, phase: 'go', t: 0, seat, path, cum: [], d: 0, rise: base.y - path[0].y, at: base.clone(), yaw: 0, started: false, baseL: new THREE.Vector3(), baseYaw: 0,
    base: base.clone(), homeYaw: 0, drawn: new THREE.Vector3(), drawnYaw: NaN, off: new THREE.Vector3(), sat: 0, ord: -1, seed: seed / 997, course: null, pose: newPose(),
    tips: { x: 0, y: 0, z: 0, out: 0, has: false }, mouth: emptyMouth(), n: 0, said: false }
  laid(v, path)
  COMES.set(pick, v)
  AT_BAR.add(pick)
  o.userData.dozeVisit = true
}

/** let go of one of them: their own frame's again */
function letGo(v: Come) {
  const ud = v.o.userData
  delete ud.dozeVisit
  ud.home = null; ud.face = undefined; ud.sat = undefined
  COMMUTERS.delete(`meal:${v.id}`)
  AT_BAR.delete(v.id)
  cleared(v.id)
  under(v.o, 0)
  if (v.phase !== 'go' && v.phase !== 'back' && v.phase !== 'turn') stoolHome(v.seat)
  COMES.delete(v.id)
}

/** their soft shadow on the floor `h` under them (the world's), smaller for it, with them up on a stool */
function under(o: THREE.Object3D, h: number) {
  const blob = blobOf(o)
  if (blob) layBlob(blob, h / (o.getWorldScale(HAND).y || 1), shadeSize(h / GRILL_SCALE))
}
/** along their way this frame; whether they're there */
function walk(v: Come, quick: number): boolean {
  const len = v.cum[v.cum.length - 1]
  v.d = Math.min(len, v.d + PACE * quick * FRAME.dt)
  let i = 1
  while (i < v.path.length - 1 && v.cum[i] < v.d) i++
  const a = v.path[i - 1], b = v.path[i], L = v.cum[i] - v.cum[i - 1], k = L > 1e-6 ? Math.min(1, Math.max(0, (v.d - v.cum[i - 1]) / L)) : 1
  v.at.lerpVectors(a, b, k)
  // (off whatever they stand on at their work, going and coming)
  const left = v.phase === 'go' ? v.d : len - v.d
  v.at.y += v.rise * Math.max(0, 1 - left / 0.35)
  GO.subVectors(b, a).setY(0)
  if (GO.lengthSq() > 1e-8) v.yaw = turnTo(v.yaw, Math.atan2(GO.x, GO.z), TURN_RATE * FRAME.dt)
  // (the bar's gates swing for them)
  const key = `meal:${v.id}`, c = COMMUTERS.get(key)
  if (c) { c.p.copy(v.at); c.go.copy(GO) } else COMMUTERS.set(key, { p: v.at.clone(), go: GO.clone() })
  const there = v.d >= len - 1e-4
  if (there) COMMUTERS.delete(key)
  return there
}

/** one of them this frame: where they are, what they're at */
function step(v: Come) {
  const m = SPECIAL.meal, live = crewAtMeal() && m!.began === v.meal, o = SHOWN_WALKERS.get(v.id), bar = MEAL.bar, seen = DOZE_SEEN.get(v.id)
  // (gone: home, or the figure of them another)
  if (!o?.parent || o !== v.o || !bar || !seen || FRAME.ms - seen.seen > 1500) { letGo(v); return }
  const p = o.parent, ud = o.userData
  if (v.started && o.position.distanceToSquared(v.drawn) < 1e-12) o.position.sub(v.off)
  if (v.started && Math.abs(o.rotation.y - v.drawnYaw) < 1e-9) o.rotation.y = v.baseYaw
  v.baseL.copy(o.position); v.baseYaw = o.rotation.y
  p.updateWorldMatrix(true, false)
  const pYaw = Math.atan2(p.matrixWorld.elements[8], p.matrixWorld.elements[10])
  v.base.copy(o.position).applyMatrix4(p.matrixWorld)
  v.homeYaw = v.baseYaw + pYaw
  if (!v.started) { v.started = true; v.yaw = v.homeYaw }
  v.t += FRAME.dt
  const st = bar.seats[v.seat], quick = live ? 1 : 1.15, next = (ph: Phase) => { v.phase = ph; v.t = 0 }
  // (stood up from where they sit at their work: the till's chair)
  ud.sat = 0
  if (!live) SPECIAL.upTill = SPECIAL.crewUp = FRAME.ms + 500
  const goBack = () => {
    // (home to where their work has them now, off the stool or from where they'd got to)
    const from = v.phase === 'go' ? v.at.clone().setY(v.path[Math.min(v.path.length - 1, 1)].y) : bar.frame.localToWorld(standAt(bar.seats, v.seat, bar.frame, new THREE.Vector3()))
    const way = wayTo(v.base, from) ?? [v.base.clone().setY(from.y), from]
    v.rise = v.base.y - way[0].y
    laid(v, way.reverse())
    next('back')
  }
  bar.frame.updateWorldMatrix(true, false)
  const toBarYaw = () => { GO.set(Math.sin(barYaw(st)), 0, Math.cos(barYaw(st))).transformDirection(bar.frame.matrixWorld); return Math.atan2(GO.x, GO.z) }
  switch (v.phase) {
    case 'go':
      if (!live) { goBack(); break }
      if (walk(v, quick)) next('pull')
      break
    case 'pull': case 'step': case 'slide': case 'slideOut': case 'stepDown': case 'push': {
      v.yaw = turnTo(v.yaw, toBarYaw(), TURN_RATE * FRAME.dt)
      const done = onStool(bar.seats, v.seat, v.phase, v.t, bar.frame, v.at)
      bar.frame.localToWorld(v.at)
      if (!done) break
      if (v.phase === 'push') goBack()
      else { if (v.phase === 'slide') v.sat = 0; next(v.phase === 'pull' ? 'step' : v.phase === 'step' ? 'slide' : v.phase === 'slide' ? 'sit' : v.phase === 'slideOut' ? 'stepDown' : 'push') }
      break
    }
    case 'sit': case 'clear': {
      v.yaw = turnTo(v.yaw, toBarYaw(), TURN_RATE * FRAME.dt)
      v.sat += FRAME.dt
      eats(v, o, live)
      // (done, all of them: their dish taken up, one after another off their stools)
      if (v.phase === 'sit' && !live && v.t > 0.2 + v.seed * 0.9) next('clear')
      else if (v.phase === 'clear' && v.t > DISH_UP_S) { ud.home = null; ud.face = undefined; cleared(v.id); next('slideOut') }
      break
    }
    case 'back':
      if (walk(v, quick)) next('turn')
      break
    case 'turn':
      v.at.copy(v.base)
      v.yaw = turnTo(v.yaw, v.homeYaw, TURN_RATE * FRAME.dt)
      if (Math.abs(Math.atan2(Math.sin(v.yaw - v.homeYaw), Math.cos(v.yaw - v.homeYaw))) < 0.02) { letGo(v); return }
      break
  }
  o.position.copy(p.worldToLocal(W_AT.copy(v.at)))
  o.rotation.y = v.yaw - pYaw
  if (v.phase !== 'go' && v.phase !== 'back' && v.phase !== 'turn') under(o, Math.max(0, v.at.y - bar.frame.localToWorld(W_AT.set(0, 0, 0)).y))
  o.updateMatrixWorld(true)
}

/** sat at it: their dish, their helping, their hands and chopsticks, their word (the figure's own pose as StaffFigure draws it the frame after; what's in its hands with it) */
function eats(v: Come, o: THREE.Object3D, live: boolean) {
  const ud = o.userData, set = settingOf(v.id), t = MEAL.t, down = v.phase === 'clear' ? 1 - Math.min(1, v.t / DISH_UP_S) : Math.min(1, Math.max(0, (v.sat - 0.2) / DISH_S))
  if (t >= 0 && !v.course && live) { v.course = crewCourse(MEAL.sat, v.seed); v.ord = 0; for (const c of COMES.values()) if (c !== v && c.ord >= v.ord) v.ord = c.ord + 1 }
  if (v.course && t >= 0) beatAt(v.course, t, BEAT)
  else { BEAT.is = v.course ? 'done' : 'wait'; BEAT.k = BEAT.n = 0 }
  mealPose(v.pose, { beat: BEAT, t: v.sat, laid: v.phase === 'clear' ? 0.5 * (1 + down) * 0.98 : down, seed: v.seed }, v.tips)
  ud.home = v.pose; ud.trayDown = true
  ud.face = v.pose.face ?? undefined
  F.set(Math.sin(v.yaw), 0, Math.cos(v.yaw)); S.set(F.z, 0, -F.x)
  // (their dish: out from under their hand as it goes down onto the bar)
  const dish = set.dish, was = dish.on
  dish.k = Math.max(0.001, v.phase === 'clear' ? eased(down) : dishOut(down)); dish.on = dish.k > 0.02
  dish.at.copy(v.at).addScaledVector(F, DISH_ON * GRILL_SCALE).setY(OWNER_GRILL.top)
  dish.q.setFromAxisAngle(Y, v.yaw + Math.PI)
  if (dish.on && !was) plateClink(dish.at)
  // (their helping: over from the platter in its turn; smaller by each mouthful)
  const food = set.food, over = v.ord >= 0 && t >= 0 ? (t - HELP.gap * v.ord) / HELP.s : -1, bite = BEAT.is === 'bite', took = bite ? BEAT.n + (BEAT.k > 0.21 ? 1 : 0) : over >= 1 && v.n ? v.n : 0
  if (took > v.n) { v.n = took; bitten(v.mouth, 'tender') }
  food.on = over > 0 && v.n < BITES.crew && dish.on
  if (food.on) {
    const k = eased(over)
    food.k = 1 - 0.17 * v.n
    food.q.copy(dish.q).multiply(LAID)
    W_AT.copy(dish.at).y += DISH_FLOOR * GRILL_SCALE + MEAL.half * 0.96 * food.k
    food.at.lerpVectors(MEAL.lie.at, W_AT, k).y += 0.24 * Math.sin(Math.PI * Math.min(1, Math.max(0, over)))
  }
  // (their chopsticks, a piece of it at their tips: in the frame their hands are drawn in)
  const st = set.sticks, body = (ud.homeBody as THREE.Object3D | undefined) ?? o
  st.on = v.tips.out > 0.5
  set.bite.on = st.on && v.tips.has
  if (st.on) {
    body.updateWorldMatrix(true, false)
    body.localToWorld(TIP.set(v.tips.x, v.tips.y, v.tips.z)); body.localToWorld(HAND.set(v.pose.l.x, v.pose.l.y, v.pose.l.z))
    st.k = 1; st.at.copy(TIP); sticksTo(TIP, HAND, st.q)
    set.bite.k = 0.36; set.bite.at.copy(TIP); set.bite.q.copy(food.q)
  }
  if (BEAT.is === 'pray' && BEAT.k > 0.22 && !v.said && v.ord === 0 && v.n === 0) { v.said = true; clapSound(dish.at) }
  if (bite && BEAT.n === (v.ord % 2) && BEAT.k > 0.62 && !(SAID.has(v.id))) {
    SAID.add(v.id)
    const w = Object.values(CANDIDATES).flat().find((c) => c.id === v.id), l = feastLine(w && natureOf(w), v.meal + Math.floor(v.seed * 97))
    STAFF_SAY.say(v.id, { zh: [l.zh], ja: [l.ja], en: [l.en] })
  }
  const heard = munch(v.mouth, FRAME.dt)
  if (heard) chewHeard(9000 + v.seat, heard, 'tender', body.localToWorld(TIP.set(0, 0.7, 0.26)), 0.95 + v.seed * 0.12)
}
const SAID = new Set<string>()

/** the frame's (HearthGuard's, before the stepping aside and its guard): those wanted at it called over, each of them moved on */
export function crewGather() {
  // (with the platter out for this one: how far done it is is this one's then, not the last one's)
  const m = SPECIAL.meal, on = crewAtMeal() && !!MEAL.bar && ((m!.step === 'grill' && MEAL.plate.on && !MEAL.over && MEAL.r >= CALLED_AT) || m!.step === 'carry' || m!.step === 'eat')
  if (!COMES.size && !on) { if (MEAL.coming) MEAL.coming = MEAL.sat = 0; if (SAID.size) SAID.clear(); return }
  const ms = performance.now()
  FRAME.dt = FRAME.ms < 0 ? 0 : tick(Math.min(0.1, Math.max(0, (ms - FRAME.ms) / 1000)))
  FRAME.ms = ms
  FRAME.t += FRAME.dt
  // (nobody more once they've begun)
  if (on && MEAL.t < 0) call(m!.began, m!.who)
  COMES.forEach(step)
  if (MEAL.t >= 0) return
  MEAL.coming = COMES.size
  let sat = 0
  for (const v of COMES.values()) if (v.phase === 'sit' && v.sat > DISH_S + 0.3) sat++
  MEAL.sat = sat
}
/** (HearthGuard's, after its guard) each as drawn: what was added to their own place and way, for the next frame */
export function crewGatherDrawn() {
  if (!COMES.size) return
  for (const v of COMES.values()) { v.drawn.copy(v.o.position); v.drawnYaw = v.o.rotation.y; v.off.subVectors(v.drawn, v.baseL) }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __crewGather: { comes: COMES, came: CAME } })
