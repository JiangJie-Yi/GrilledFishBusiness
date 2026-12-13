import * as THREE from 'three'
import { BOSS_CATCH, STAFF_CALL_OVER, STAFF_NUDGE } from '@/data/dozeLines'
import { STAFF_DOZE, type DozePhase, type DozeWake } from '@/game/staff/doze'
import {
  BESIDE, DOZE_SEEN, LOOK_S, NUDGE_CLOCK, NUDGES, SEE_R, newNudge, noticeAfter, nudgeBy, nudgeStep, pickWaker, pressedOf, type Nudge, type NudgeHow,
  type Seen, type Seer,
} from '@/game/staff/dozeNudge'
import { keep } from '@/game/system/hotKeep'
import { CREW_LOAD, OWNER_AT, RUSH, STAFF_GAZE, STAFF_SAY, STAFF_TIRED } from '@/game/world/shopState'
import { tick } from '@/scene/kit/speed'
import { SHOWN_WALKERS } from '@/scene/people/staffWalkers'
import { BOSS_BED, GRILL_COUNTERS, KITCHEN_ROUTE, inKitchen } from '@/shops/grill/bar'
import { toBar } from '@/shops/grill/roasting/kitchen'
import { OWNER_WAY } from './ownerWay'

/**
 * (item 1613, the owner's 「然後同事看到會搖醒」) One of the staff seen asleep at their post woken by a colleague (game/staff/dozeNudge says who
 * and how): looked round for once they've slept long enough to be seen (noticeAfter), the one going walked over to them and back as they're
 * drawn. Each frame from the room's last moment before it's drawn (Roasting's HearthGuard: after every frame of the shop's own has put each
 * of them where their work has them, and before the stepping aside and the table's guard), the walker of the one going (StaffFigure's
 * shown figure's parent, scene/people/staffWalkers) put along their way from their own place (the kitchen's floor round all that stands on
 * it and the people there, as the owner goes home (BOSS_BED.home); the room's on the shop's map (BOSS_BED.route)), turned to where they're
 * going and to the one asleep, and back. Their own frame goes on putting them at their place meanwhile (their work's paused: nudgePace),
 * or doesn't (a figure only put as it moves): what was added is taken off again first, as the stepping aside does (hearthGuard's AWAYS).
 * StaffFigure does the rest: the hand on the shoulder and its shakes, the one asleep rocked by them, their start and sorry, the nod back.
 */

/** (ms) a figure's place this old: gone (not drawn just now: home, hidden) */
const STALE = 500
/** (s, the game's) how often one asleep's looked round for again while no one can go */
const RETRY = 0.6
/** (m, the world's) the room a body takes (round), and how far clear of the others there where the one going stands */
const BODY_R = 0.17, CLEAR_OF = 0.42
/** (radians a second, the game's) how quickly they turn to where they're going, to the one asleep, and back to their work */
const TURN_RATE = 7
/** (m along their way) how far they step down off what they stand on at their place (the third cook's duckboard) going, and up onto it back */
const STEP_OFF = 0.35
/** (m) moved off their place by their own frame this far meanwhile (a job of theirs that doesn't wait): let go of where they are */
const LOST = 0.25
/** (m) how far from where they stand, and from where they'll stand, the way found may start and end (the map's nearest free squares): the rest
 * a straight step */
const END_STEP = 0.8
/** where they stand to round the one asleep: the side they come from first, then round either way */
const ANGLES = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, Math.PI]

type Visit = {
  n: Nudge
  /** what moves them (their walker); none for a call (or the owner's) */
  o: THREE.Object3D | null
  /** their way over (the world's) and its running lengths */
  path: THREE.Vector3[]
  cum: number[]
  /** set off yet; where they stood at their own place as they did (the world's) and how far that was up off the way's start (a board) */
  started: boolean
  home: THREE.Vector3
  rise: number
  /** their own place and way this frame (their parent's frame), and as drawn after the guard: what was added to them */
  baseL: THREE.Vector3
  baseYaw: number
  drawn: THREE.Vector3
  drawnYaw: number
  off: THREE.Vector3
  /** which way they face (the world's) */
  yaw: number
  /** back where they started and turned to their work again: let go of */
  settled: boolean
}
const VISITS = keep(import.meta.hot, 'DOZE_VISITS_1613', new Map<string, Visit>())
/** (the game's s) when each one asleep may next be looked round for */
const TRIED = keep(import.meta.hot, 'DOZE_TRIED_1613', new Map<string, number>())
/** this frame's: the real time (ms), the game's (s) and its step, the shop pressed or not */
const FRAME = { ms: -1, t: 0, dt: 0, pressed: false }
/** (in development, for the checks: each visit as it begins and ends, `__dozeVisits`) */
const LOG: { by: string; to: string; how: NudgeHow; at: number; len: number; phase: string; t: number }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dozeVisits: { log: LOG, visits: VISITS, nudges: NUDGES, seen: DOZE_SEEN } })
const note = (n: Nudge, phase: string) => {
  if (!import.meta.env?.DEV) return
  LOG.push({ by: n.by, to: n.to, how: n.how, at: n.at, len: n.len, phase, t: performance.now() })
  if (LOG.length > 200) LOG.splice(0, 50)
}

const W_AT = new THREE.Vector3(), D_AT = new THREE.Vector3(), C_AT = new THREE.Vector3(), Q_AT = new THREE.Vector3(), BASE_W = new THREE.Vector3()
const P_AT = new THREE.Vector3(), P_DIR = new THREE.Vector3()
const SEERS: Seer[] = []
const WAYS = new Map<string, { path: THREE.Vector3[]; cum: number[]; len: number } | null>()

/** whether the world's point `c` is in the kitchen (on its raised floor) */
function kitchenAt(c: THREE.Vector3) {
  const fr = BOSS_BED.frame
  return !!fr && inKitchen(GRILL_COUNTERS, toBar(fr.worldToLocal(Q_AT.copy(c))))
}
/** whether one could stand at `c` (the world's): clear of the others there (the owner, the staff but these two) and of all that stands on
 * the floor, a body's width round it (the kitchen's own floor's things, or the shop's map) */
function clearAt(c: THREE.Vector3, kitchen: boolean, by: string, to: string) {
  if (FRAME.ms - OWNER_AT.hereAt < 1500 && Math.hypot(OWNER_AT.x - c.x, OWNER_AT.z - c.z) < CLEAR_OF) return false
  for (const [k, s] of DOZE_SEEN) if (k !== by && k !== to && FRAME.ms - s.seen < STALE && Math.hypot(s.x - c.x, s.z - c.z) < CLEAR_OF) return false
  if (!kitchen) return !!BOSS_BED.round && BOSS_BED.round(c, BODY_R)
  const fr = BOSS_BED.frame, inside = KITCHEN_ROUTE.inside
  if (!fr || !inside) return false
  for (let k = 0; k < 5; k++) {
    const a = (k / 4) * Math.PI * 2
    Q_AT.set(c.x + (k ? Math.sin(a) * BODY_R : 0), c.y, c.z + (k ? Math.cos(a) * BODY_R : 0))
    const q = toBar(fr.worldToLocal(Q_AT)).setY(0)
    if (!inKitchen(GRILL_COUNTERS, q) || inside(q) > 0) return false
  }
  return true
}
/** their way over from where they stand (`w`) to beside the one asleep (`s`) (the world's), its length; none (null): no way (one of them in
 * the kitchen and the other not, nowhere clear to stand by them, no way found) */
function wayOver(w: Seen, s: Seen, by: string, to: string) {
  const fr = BOSS_BED.frame
  if (!fr) return null
  fr.updateWorldMatrix(true, false)
  W_AT.set(w.x, w.y, w.z)
  D_AT.set(s.x, s.y, s.z)
  const kitchen = kitchenAt(D_AT)
  if (kitchenAt(W_AT) !== kitchen) return null
  const a0 = Math.atan2(W_AT.x - D_AT.x, W_AT.z - D_AT.z)
  let stand: THREE.Vector3 | null = null
  for (const da of ANGLES) {
    C_AT.set(D_AT.x + Math.sin(a0 + da) * BESIDE, W_AT.y, D_AT.z + Math.cos(a0 + da) * BESIDE)
    if (clearAt(C_AT, kitchen, by, to)) { stand = C_AT.clone(); break }
  }
  if (!stand) return null
  let path: THREE.Vector3[] | null = null
  if (kitchen) {
    // (the owner's way home laid for them (his hands' way along it kept his: it's laid as his is))
    const hands = OWNER_WAY.hands
    const pts = BOSS_BED.home?.(fr.worldToLocal(W_AT.clone()), fr.worldToLocal(stand.clone())) ?? null
    OWNER_WAY.hands = hands
    path = pts ? pts.map((p) => fr.localToWorld(p)) : null
  } else {
    // (the room's floor: flat, at their own height)
    const pts = BOSS_BED.route?.(W_AT.clone(), stand.clone()) ?? null
    path = pts ? pts.map((p) => p.clone().setY(W_AT.y)) : null
  }
  if (!path || path.length < 2) return null
  // (from where they stand to where they'll stand: the way's own ends a step from them (the map's nearest free squares) gone to straight)
  const e = path[path.length - 1]
  if (Math.hypot(path[0].x - W_AT.x, path[0].z - W_AT.z) > END_STEP || Math.hypot(e.x - stand.x, e.z - stand.z) > END_STEP) return null
  if (Math.hypot(path[0].x - W_AT.x, path[0].z - W_AT.z) > 0.05) path.unshift(W_AT.clone())
  else path[0].copy(W_AT)
  if (Math.hypot(e.x - stand.x, e.z - stand.z) > 0.05) path.push(stand.clone().setY(e.y))
  else e.set(stand.x, e.y, stand.z)
  const cum = [0]
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z))
  return { path, cum, len: cum[cum.length - 1] }
}
function wayFor(by: string, to: string, s: Seen) {
  const w = DOZE_SEEN.get(by), o = SHOWN_WALKERS.get(by)
  // (one stepping aside for the owner just now (hearthGuard's AWAYS) left to it)
  if (!w || !o?.parent || o.userData.aside) return Infinity
  const way = wayOver(w, s, by, to)
  WAYS.set(by, way)
  return way ? way.len : Infinity
}
/** the point `d` along a visit's way and the way's heading there (into P_AT, P_DIR) */
function along(v: Visit, d: number) {
  const { path, cum } = v
  let i = 1
  while (i < path.length - 1 && cum[i] < d) i++
  const a = path[i - 1], b = path[i], L = cum[i] - cum[i - 1]
  const k = L > 1e-6 ? Math.min(1, Math.max(0, (d - cum[i - 1]) / L)) : 1
  P_AT.lerpVectors(a, b, k)
  P_DIR.subVectors(b, a)
}
const turnTo = (from: number, to: number, most: number) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return Math.abs(d) <= most ? to : from + Math.sign(d) * most
}

/** one going to `to` (asleep, `s`): `by` (a colleague, or the owner: 'owner'), and how */
function start(by: string, to: string, how: NudgeHow, len: number, s: Seen) {
  const boss = by === 'owner'
  const n = newNudge(by, to, how, FRAME.t, len, boss)
  NUDGES.set(to, n)
  const way = how === 'walk' ? WAYS.get(by) ?? null : null
  const o = how === 'call' || boss ? null : SHOWN_WALKERS.get(by) ?? null
  VISITS.set(by, { n, o, path: way?.path ?? [], cum: way?.cum ?? [], started: false, home: new THREE.Vector3(), rise: 0, baseL: new THREE.Vector3(), baseYaw: 0,
    drawn: new THREE.Vector3(), drawnYaw: NaN, off: new THREE.Vector3(), yaw: NaN, settled: false })
  if (o) o.userData.dozeVisit = true
  // (a look over at them first, the double take; a call's made looking at them)
  if (!boss) STAFF_GAZE.set(by, { x: s.x, z: s.z, from: FRAME.ms, until: FRAME.ms + (LOOK_S + (how === 'call' ? 2.5 : 0.4)) * 1000 })
  note(n, 'start')
}
/** one asleep (its phase `st`), looked round for someone to wake them */
function lookRound(st: { phase: DozePhase; by: DozeWake | null }, id: string) {
  if (st.phase !== 'doze' || NUDGES.has(id)) return
  const s = DOZE_SEEN.get(id)
  if (!s || FRAME.ms - s.seen > STALE || s.napFor < noticeAfter(s.seed, s.naps) || FRAME.t < (TRIED.get(id) ?? -1)) return
  TRIED.set(id, FRAME.t + RETRY)
  // (the others shown, how far each is, awake and free at their post; not one already off to someone)
  SEERS.length = 0
  for (const [k, w] of DOZE_SEEN) {
    if (k === id || FRAME.ms - w.seen > STALE || VISITS.has(k) || nudgeBy(k)) continue
    SEERS.push({ id: k, d: Math.hypot(w.x - s.x, w.z - s.z), awake: w.awake, free: w.free && !w.busy, standing: w.standing })
  }
  WAYS.clear()
  const pick = pickWaker(SEERS, FRAME.pressed, (k) => wayFor(k, id, s))
  if (pick) { start(pick.id, id, pick.how, pick.len, s); return }
  // (none of them can: the owner, about the shop and free (not at his fire's work), calls over from where he is if he sees them)
  if (!VISITS.has('owner') && FRAME.ms - OWNER_AT.hereAt < 1500 && FRAME.ms - OWNER_AT.freeAt < 1500 && Math.hypot(OWNER_AT.x - s.x, OWNER_AT.z - s.z) <= SEE_R)
    start('owner', id, 'call', 0, s)
}

/** a visit's frame: its steps (game/staff/dozeNudge's), their words, and where they're drawn */
function stepVisit(v: Visit, by: string) {
  const n = v.n, was = n.phase
  const w = DOZE_SEEN.get(by)
  const seen = n.boss ? FRAME.ms - OWNER_AT.hereAt < 1500 : !!w && FRAME.ms - w.seen < STALE
  // (still theirs to move: the same figure shown, not taken up by a job of theirs meanwhile)
  const mine = !v.o || (!!v.o.parent && SHOWN_WALKERS.get(by) === v.o && !w?.busy)
  if (n.phase !== 'done') nudgeStep(n, FRAME.t, FRAME.dt, { asleep: STAFF_DOZE.get(n.to)?.phase === 'doze', pressed: FRAME.pressed, ok: seen && mine, pace: STAFF_TIRED.has(by) ? 0.85 : 1 })
  if (n.phase !== was) {
    note(n, n.phase)
    // (the hand on their shoulder: a word with it; a call over, as it's made)
    if (n.phase === 'shake') STAFF_SAY.say(by, STAFF_NUDGE)
    if (n.how === 'call' && n.woke && was === 'look') STAFF_SAY.say(by, n.boss ? BOSS_CATCH : STAFF_CALL_OVER)
  }
  if (v.o && !v.settled) place(v)
  // (over (or let go of where they were, place's 'lost'): the one asleep theirs again to be looked round for; the one gone, once home and
  // turned back to their work, their own frame's)
  if (n.phase !== 'done') return
  if (NUDGES.get(n.to) === n) NUDGES.delete(n.to)
  if (!v.o || v.settled) {
    if (v.o) delete v.o.userData.dozeVisit
    VISITS.delete(by)
  }
}
/** where a visit has the one going drawn this frame: along their way, turned to it or to the one asleep, from their own place as their own
 * frame put them (what was added last frame taken off first, if their frame didn't put them again) */
function place(v: Visit) {
  const o = v.o!, p = o.parent, n = v.n
  if (!p) { v.settled = true; return }
  if (v.started && o.position.distanceToSquared(v.drawn) < 1e-12) o.position.sub(v.off)
  if (v.started && Math.abs(o.rotation.y - v.drawnYaw) < 1e-9) o.rotation.y = v.baseYaw
  v.baseL.copy(o.position)
  v.baseYaw = o.rotation.y
  p.updateWorldMatrix(true, false)
  const base = BASE_W.copy(o.position).applyMatrix4(p.matrixWorld)
  const pYaw = Math.atan2(p.matrixWorld.elements[8], p.matrixWorld.elements[10]), homeYaw = v.baseYaw + pYaw
  if (!v.started) {
    v.started = true
    v.home.copy(base)
    v.yaw = homeYaw
    v.rise = v.path.length ? base.y - v.path[0].y : 0
  }
  // (taken off their place by their own frame meanwhile: let go of there)
  if (Math.hypot(base.x - v.home.x, base.z - v.home.z) > LOST) { n.phase = 'done'; v.settled = true; note(n, 'lost'); return }
  const to = DOZE_SEEN.get(n.to)
  const walking = n.how === 'walk' && v.path.length > 1 && n.gone > 0
  let want = homeYaw
  if (walking) {
    along(v, n.gone)
    P_AT.y += v.rise * Math.max(0, 1 - n.gone / STEP_OFF)
    if (n.phase === 'go') want = Math.atan2(P_DIR.x, P_DIR.z)
    else if (n.phase === 'back') want = n.gone < 0.3 ? homeYaw : Math.atan2(-P_DIR.x, -P_DIR.z)
  } else P_AT.copy(base)
  if ((n.phase === 'shake' || n.phase === 'after') && to) want = Math.atan2(to.x - P_AT.x, to.z - P_AT.z)
  v.yaw = turnTo(v.yaw, want, TURN_RATE * FRAME.dt)
  // (home and turned to their work again: let go of, their own frame's from the next)
  if (n.phase === 'done' && !walking && Math.abs(Math.atan2(Math.sin(v.yaw - homeYaw), Math.cos(v.yaw - homeYaw))) < 0.02) { v.settled = true; return }
  o.position.copy(p.worldToLocal(P_AT))
  o.rotation.y = v.yaw - pYaw
  o.updateMatrixWorld(true)
}
/** each visit as drawn after the guard (HearthGuard's, its last): what was added to their own place and way, for the next frame */
function drawnOf(v: Visit) {
  if (!v.o || !v.started) return
  v.drawn.copy(v.o.position)
  v.drawnYaw = v.o.rotation.y
  v.off.subVectors(v.drawn, v.baseL)
}

/** (item 1613, HearthGuard's onBeforeRender, before the stepping aside and its guard) the frame's: those asleep looked round for, the visits
 * stepped on, those going drawn on their way */
export function dozeVisits() {
  const ms = performance.now()
  FRAME.dt = FRAME.ms < 0 ? 0 : tick(Math.min(0.1, Math.max(0, (ms - FRAME.ms) / 1000)))
  FRAME.ms = ms
  NUDGE_CLOCK.t += FRAME.dt
  FRAME.t = NUDGE_CLOCK.t
  if (!STAFF_DOZE.size && !VISITS.size) return
  FRAME.pressed = pressedOf(CREW_LOAD.value, ms - RUSH.at)
  if (STAFF_DOZE.size) STAFF_DOZE.forEach(lookRound)
  if (VISITS.size) VISITS.forEach(stepVisit)
}
/** (HearthGuard's, after its guard) */
export function dozeVisitsDrawn() {
  if (VISITS.size) VISITS.forEach(drawnOf)
}
