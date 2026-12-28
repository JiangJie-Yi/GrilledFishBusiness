// One of the staff on their way home (or upstairs) as the shop shuts, or in as it opens (game/commute's rules): finishing up where they
// stand first, then their way at their own pace, giving way to whoever's just ahead; going out, a pause at the door turned back to the
// room with a nod, and through it fading; coming in, through the door fading in, and on to their place. Each walker (Roasting's crew,
// GuestBar3D's servers and stock keeper) steps its own along in its own frame; where they all are in the world is kept here, to keep apart.
// (Item 1391: those who live upstairs, by the staff's door, not faded: on up the stair behind it past the nod, and down it coming in.)
import type { TripDoor } from './tripDoor'
import * as THREE from 'three'
import { delayOf, FADE_S, NOD_S, paceOf, yieldTo } from '@/game/staff/commute'
import { DOOR_IN, doorFree } from '@/game/staff/passBy'
import { clockIn, clockOut, comingIn, ON_DUTY, ON_WAY, PREP_CREW, STAFF_TALK, SWITCH_SPOT } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { minutesNow } from '@/ui/kit/clockStore'
import { getLights, pressLightSwitch } from '@/scene/render/lightsStore'
import { LIGHTS_ON } from '@/data/commuteLines'
import type { Lang } from '@/data/i18n'
import { lightSwitchSound } from '@/shops/grill/sounds/restroomSound'
import { alsoToDoor, byItsFirst, doorGoers, faceBy, goBy, goOn, groundOf, offBy, offOf, waitsOutside, type Ground } from './goBy'
import { GATE_LINES, GATE_TURN, GATE_TURNS, gatesGo } from '@/game/staff/gateTurn'

/** where everyone on their way is just now (the world), and which way they're going, by id (item 1393: `trip`, one of the staff's walk in or out;
 * not the owner's round of the lanterns; `port`, item 1999: one of them carrying in what's by the front door, at their work: come in long since; `foot`: one of those, or a supplier's driver, how fast they're going just now (the world's); `way`, `at`: their way and how far along it they are, the world's, for those stood in it to stand aside) */
export const COMMUTERS = new Map<string, { p: THREE.Vector3; go: THREE.Vector3; trip?: boolean; way?: THREE.Vector3[]; at?: number; dir?: 'in' | 'out'; port?: boolean; aside?: boolean; foot?: number }>()
/** (item 1975) whether one of the staff has set off out, what they were at done: clocked off from then, their walk to the door no part of the day's work (a quarter of an hour of the game's
 * clock, and three quarters of it for the last of them as the whole shop goes out one after another at closing time) */
export const goingHome = (id: string) => { const c = COMMUTERS.get(id); return !!c?.trip && c.dir === 'out' }
/** (in development: each one's walk just now, by id) */
const TRIPS = import.meta.env?.DEV && typeof window !== 'undefined' ? new Map<string, Trip>() : null
if (TRIPS) Object.assign(window, { __trips: TRIPS })

export type Trip = {
  id: string
  dir: 'out' | 'in'
  /** the way, in the walker's own frame: out, from where they stand to the door and a step through it; in, from a step outside the door in */
  way: THREE.Vector3[]
  len: number
  /** how far along, and seconds since it began */
  d: number
  t: number
  /** seconds before they set off; their pace */
  wait: number
  pace: number
  /** seconds into the nod at the door */
  nod: number
  /** (item 2026) no further along than this this frame: at a door they've still to open, or to shut after them (staff/doorRun) */
  most?: number
  /** (staff/tripDoor) at one just now, not by it yet; and their hand on it */
  atDoor?: boolean; hand?: TripDoor
  /** (item 2039) at the front door, stood in line behind someone else on their way in at it: that one goes first */
  lined?: boolean
  /** going out: how long (s) they've been in the doorway, fading */
  door?: number
  /** (item 1393) off today with others coming in (offTrip): not set off till those on their way in are in at their places; how long (s) they've
   * waited for them */
  lets?: number
  /** (item 1391) a way on up the stair behind the staff's door or down it first (those who live upstairs): its point a step before the door
   * (its index; going out the nod's there, turned back to the room, then on through the door and up the stair, not faded out; coming in, down
   * from the top of the stair and through the door to it and on, not faded in), and how far along the way that is */
  stair?: number
  toDoor?: number
  done: boolean
  /** where they were in the world last step (which way they're going, for giving way) */
  last: THREE.Vector3 | null
  /** (item 1393) their way as it lies in the world, and how they're going by the people about (goBy) */
  ground?: Ground
  /** (item 1393) coming in: how long (s) they've waited outside the front door for it to be free */
  held?: number
  /** (item 1459) let on after waiting at one of the bar's gates: how much of getting going again (s) is still to come */
  gateEase?: number
  /** coming in to a dark shop, the first through the front door goes to the switch by it (the owner's): where they stand at it, where
   * they'll take up their way again (their own frame), where they are just now, how far into pressing it */
  lamp?: { phase: 'to' | 'press' | 'back' | 'done'; at: THREE.Vector3; back: THREE.Vector3; pos: THREE.Vector3; face: number; t: number; pressed: boolean }
}

const lengthOf = (w: THREE.Vector3[]) => w.reduce((s, p, i) => (i ? s + p.distanceTo(w[i - 1]) : 0), 0)
/** `stair` (item 1391): the way's point a step before the staff's door, the way on through it and up the stair behind it past there (out) or
 * down it and through the door to there first (in) */
export function makeTrip(id: string, dir: 'out' | 'in', way: THREE.Vector3[], wait: number, pace: number, stair?: number): Trip {
  // (item 1026: on their way in to work, so on duty for the pointer)
  if (dir === 'in') comingIn(id)
  const st = stair !== undefined && stair > 0 && stair < way.length - 1 ? stair : undefined
  return { id, dir, way, len: lengthOf(way), d: 0, t: 0, wait, pace, nod: 0, done: false, last: null, stair: st, toDoor: st !== undefined ? lengthOf(way.slice(0, st + 1)) : undefined }
}
/** (item 1393) one off today with the shop going on without them, out along `way` from their place: each at their own moment after what they were
 * at's done, as at its shutting, and after those on their way in are in (shopState's ON_WAY) */
export const offTrip = (id: string, way: THREE.Vector3[], stair?: number): Trip => ({ ...makeTrip(id, 'out', way, delayOf(id, PREP_CREW.day), paceOf(id), stair), lets: 0 })
/** how long (s) they wait for them at the most */
const LETS_MOST = 30
/** (item 1393) one on their way in no longer wanted today: whether they turn back there (turnBack), no one else coming in behind them to walk into;
 * else on to their place first, and out from there */
export const mayTurnBack = (id: string) => { for (const x of ON_DUTY.coming) if (x !== id) return false; return true }
/** (item 1393) one on their way in no longer wanted today: turned round where they are and back out the way they came */
export function turnBack(tr: Trip): Trip {
  // (off at the light switch by the door: from there; and the switch let go for the next one in)
  const p = tr.lamp && tr.lamp.phase !== 'done' ? tr.lamp.pos.clone() : along(tr.way, tr.d).p
  if (SWITCH_SPOT.by === tr.id) SWITCH_SPOT.by = ''
  let left = tr.d, i = 1
  while (i < tr.way.length - 1 && left > tr.way[i].distanceTo(tr.way[i - 1])) { left -= tr.way[i].distanceTo(tr.way[i - 1]); i++ }
  const back = [p, ...tr.way.slice(0, i).reverse()], st = tr.stair
  return makeTrip(tr.id, 'out', back, 0.3, tr.pace, st !== undefined && st < i ? back.length - 1 - st : undefined)
}
/** (item 1393) those on such a way themselves: not gone round, kept behind (yieldTo) */
/** those kept behind on such a way, not gone round: on one themselves (but one of them carrying in what's by the front door, item 1999: gone round as anyone at work is) */
export const inLine = (id: string) => { const c = COMMUTERS.get(id); return !!c?.trip && !c.port }
/** a point and the way's direction so far along it */
function along(w: THREE.Vector3[], d: number) {
  let left = d
  for (let i = 1; i < w.length; i++) {
    const seg = w[i].distanceTo(w[i - 1])
    if (left <= seg || i === w.length - 1) {
      const k = seg > 1e-6 ? Math.min(1, left / seg) : 1
      return { p: w[i - 1].clone().lerp(w[i], k), dir: w[i].clone().sub(w[i - 1]) }
    }
    left -= seg
  }
  return { p: w[w.length - 1].clone(), dir: new THREE.Vector3(0, 0, 1) }
}

export type TripPose = {
  /** where to stand (the walker's frame), facing (a yaw, or null to keep it), how much of them shows (0..1), drawn at all */
  p: THREE.Vector3; yaw: number | null; vis: number; shown: boolean
  /** how far into their nod (0..1..0); stretching while they finish up */
  nod: number; stretch: boolean; walking: boolean
  /** (item 2026) through that nod (0..1): a bow, as game/staff/crewMotions has it (StaffFigure's `job.bow`) */
  bow?: number
  /** (item 1393) at the front door on their way out, turned to the room or going through it: it's to stay open for them (shopFront's DOOR_BOUND) */
  door?: boolean
}
/** how fast anyone in the shop turns round at most (rad/s): right round in about half a second, as a person turns (item 242) */
export const TURN_RATE = 6
/** a facing turned toward the way it's to face, the short way round, over `dt` seconds: `rate` of what's left each second, eased (frame by
 * frame the same whatever the frame rate), and never faster than TURN_RATE, so a turn right round takes half a second and its last part
 * slows into place (item 242: a share of what was left each frame, dt x 10, turned them right round in one frame on a slow frame or at
 * double speed: the cooks snapped round 180° over a hundred times a minute; a cap of so much a frame (item 183) still turned them faster
 * the faster the frames came) */
export const turnEase = (cur: number, want: number, dt: number, rate = 10) => {
  const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur))
  const most = TURN_RATE * dt
  return cur + Math.max(-most, Math.min(most, d * (1 - Math.exp(-dt * rate))))
}
/** a facing turned toward the way they're to face, quickly but not at once (setting off from where they'd stood, they snapped round to the
 * way in a frame, as much as 90°): turnEase */
export const turnToward = (cur: number, want: number, dt: number) => turnEase(cur, want, dt)
/** a turn as it's shown (item 183, the owner's: "the staff are far too stiff"): the same as turnToward now (turnEase) */
export const turnSmooth = turnToward
/** (item 1820) the same beside something close by them (`shut`: the way they'd face it), as along the stock room's lane, one body wide: turning right
 * round past it, the short way or not, they go round the other way, and what they hold out before them isn't swept through it. Turned to it, or from
 * facing it (within SHUT_BY of it), the short way as ever */
const SHUT_BY = 0.45
export const turnClear = (cur: number, want: number, shut: number, dt: number) => {
  const d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)), s = Math.atan2(Math.sin(shut - cur), Math.cos(shut - cur))
  return d * s <= 0 || Math.abs(s) < SHUT_BY || Math.abs(d) < Math.abs(s) + SHUT_BY ? turnEase(cur, want, dt) : cur - Math.sign(d) * TURN_RATE * dt
}

/** (item 2026: the world's) how much of the way out there they fade over, going, and coming in */
const FADE_OVER = 1
/** (item 1393) the last of them to set off in through the front door, and when; how near it (the world's) one's at it (shopState's staffAtDoor) */
const LAST_IN = { tr: null as Trip | null, at: 0 }, DOOR_NEAR = 2.2
/** (item 1999) how far one with a van's boxes, or its driver, has to go to the front door, on his way through it just now, or about the first of this way on from it (after doorGoers); Infinity: none */
function boxesThere(g: Ground) {
  let far = Infinity
  for (const c of COMMUTERS.values()) {
    if (c.foot === undefined) continue
    if (c.way) far = Math.min(far, alsoToDoor(c.way, c.at ?? 0, c.foot))
    if (far > DOOR_IN.first && byItsFirst(g, c.p.x, c.p.z, c.foot > 0.3 ? c.go : null, DOOR_IN.first, DOOR_IN.by)) far = DOOR_IN.first
  }
  return far
}
/** (item 1393) outside the front door, unseen: whether it's their turn to come in (passBy's doorFree), nobody in their way on from it */
function mayComeIn(tr: Trip, ground: Ground, speed: number, dt: number) {
  const l = LAST_IN.tr, now = performance.now(), waited = tr.held ?? 0
  const before = l && l !== tr && !l.done && l.ground && COMMUTERS.has(l.id) && now - LAST_IN.at < 8000 ? l.d * l.ground.perM : Infinity
  const goers = doorGoers(ground, inLine), boxes = boxesThere(ground)
  if (!doorFree(goers, before, waited, boxes)) return false
  goBy(ground, 0, tr.len, speed * tr.pace, dt, inLine)
  if (waitsOutside(ground) && waited < DOOR_IN.most) return false
  LAST_IN.tr = tr; LAST_IN.at = now
  return true
}
/**
 * A step along a trip: `dt` seconds, `speed` everyone's walking pace in the walker's frame, `world` the walker's frame to the world (for
 * giving way). Out: finishing up, then the way to the door, the nod, the step through it fading; in: unseen till their moment, through
 * the door fading in, on to their place.
 */
export function tripStep(tr: Trip, dt: number, speed: number, world: (v: THREE.Vector3) => THREE.Vector3): TripPose {
  tr.t += dt
  TRIPS?.set(tr.id, tr)
  // (item 1393: the way's taken, for those who'd go the other way along it; and one off today stood by till those on their way in are by)
  if (!tr.done) {
    const now = performance.now()
    if (tr.lets !== undefined && tr.d === 0 && now - ON_WAY.in < 250 && tr.lets < LETS_MOST) { tr.lets += dt; tr.t = Math.min(tr.t, tr.wait * 0.3) }
    if (tr.dir === 'in') ON_WAY.in = now
    else ON_WAY.out = now
  }
  const n = tr.way.length
  // (the last stretch going out, the first coming in: through the doorway)
  // (item 1391: by the staff's door, the stair behind it: from its plane on up it going out, down it to there coming in)
  const st = tr.stair, toDoor = tr.toDoor ?? 0
  const doorLen = st !== undefined ? tr.len - toDoor : n > 1 ? tr.way[n - 1].distanceTo(tr.way[n - 2]) : 0
  const inLen = st !== undefined ? toDoor : n > 1 ? tr.way[1].distanceTo(tr.way[0]) : 0
  const lamp = lampStep(tr, dt, speed, world, inLen)
  if (lamp) return lamp
  if (tr.t < tr.wait) {
    const p = tr.way[0].clone()
    return { p, yaw: null, vis: tr.dir === 'out' ? 1 : 0, shown: tr.dir === 'out', nod: 0, stretch: tr.dir === 'out' && tr.t > tr.wait * 0.35, walking: false }
  }
  if (tr.done) return { p: tr.way[n - 1].clone(), yaw: null, vis: tr.dir === 'out' ? 0 : 1, shown: tr.dir === 'in', nod: 0, stretch: false, walking: false }
  const ground = tr.ground ??= groundOf(tr.way, world)
  // (item 1393: not in through the front door till it's free)
  if (tr.dir === 'in' && tr.d === 0 && st === undefined && !mayComeIn(tr, ground, speed, dt)) {
    tr.held = (tr.held ?? 0) + dt
    tr.last = null
    COMMUTERS.delete(tr.id)
    return { p: tr.way[0].clone(), yaw: null, vis: 0, shown: false, nod: 0, stretch: false, walking: false }
  }
  // (item 2039: not while they're stood behind a customer at it: he let whoever of the staff's at it by first, they stood in line for him to go in, and neither did till he'd
  // walked out unfed, everyone after them kept outside)
  if (st === undefined && !tr.lined && (tr.dir === 'in' ? tr.d - inLen : tr.len - doorLen - tr.d) * ground.perM < DOOR_NEAR) ON_WAY.door = performance.now()
  const atDoor = tr.dir === 'out' && tr.d >= tr.len - doorLen - 1e-4
  if (atDoor && tr.nod < NOD_S) {
    // (turned back to the room, a nod: then through the door)
    tr.nod += dt
    const at = st ?? n - 2
    const back = tr.way[Math.max(0, at - 1)].clone().sub(tr.way[at])
    goOn(ground, dt)
    const p = offOf(ground, tr.way[at].clone())
    const k = Math.min(1, tr.nod / NOD_S)
    // (item 1393: the front door kept open for them: stood there, they were nobody going through it, and it slid shut on them, pushed them a hand's
    // breadth aside, and let them go back 0.3 m in a frame as they turned to go)
    return { p, yaw: Math.atan2(back.x, back.z), vis: 1, shown: true, nod: Math.sin(Math.PI * k), bow: k, stretch: false, walking: false, door: st === undefined }
  }
  // (giving way to whoever's just ahead on their own way)
  // (face to face, only the one of the two whose name comes later gives way: both did, and the two crept past each other; item 1393: and each in
  // front of the other with their ways crossing)
  // (not in the doorway, though: one held up there by whoever was through it before them (or a place left of someone gone) stood in it
  // faded to nothing, never out, and the shop waited its 40 s for them to go)
  // (item 1391: up the stair behind the staff's door, not faded: giving way to one before them on it as anywhere, not to walk into them)
  let slow = 1
  const me = world(offOf(ground, along(tr.way, tr.d).p))
  const go = tr.last ? me.clone().sub(tr.last).setY(0) : new THREE.Vector3()
  if (go.lengthSq() > 1e-10 && !(atDoor && st === undefined)) {
    go.normalize()
    for (const [id, o] of COMMUTERS) {
      if (id === tr.id) continue
      const to = o.p.clone().sub(me).setY(0), gap = to.length()
      if (gap < 1e-4) continue
      if ((o.go.dot(go) < -0.3 || o.go.dot(to) < -0.5 * gap) && (id > tr.id || o.port)) continue
      slow = Math.min(slow, yieldTo(gap, go.dot(to.divideScalar(gap))))
    }
  }
  tr.last = me
  COMMUTERS.set(tr.id, { p: me, go, trip: true, way: ground.way, at: tr.d * ground.perM, dir: tr.dir })
  // (through the doorway at an easy pace, slower than across the room)
  const inDoor = tr.dir === 'out' ? atDoor : tr.d < inLen
  // (item 1393: the shop's people about gone by, not through: round them where there's room, waited for where there's none (goBy); not in the
  // doorway, to stand in it half faded: coming in, the way on from it's looked at before they're through it (mayComeIn))
  let by = 1
  if (tr.dir === 'out' ? atDoor : tr.d < inLen && st === undefined) goOn(ground, dt)
  else by = goBy(ground, tr.d, tr.dir === 'out' ? tr.len - doorLen : tr.len, speed * tr.pace, dt, inLine)
  // (item 1459: a step outside one of the bar's gates while someone's coming through it the other way, or just ahead the same way)
  // (let on after waiting: up to their pace again over a fifth of a second)
  const through = !GATE_LINES.length || gatesGo(GATE_TURNS, tr.id, ground.way, ground.at, GATE_LINES, tr.d, ground.perM, performance.now() / 1000, dt)
  if (!through) tr.gateEase = GATE_TURN.ease
  else if (tr.gateEase) tr.gateEase = Math.max(0, tr.gateEase - dt)
  const gate = through ? 1 - (tr.gateEase ?? 0) / GATE_TURN.ease : 0
  tr.d = Math.min(tr.len, Math.max(tr.d, Math.min(tr.most ?? Infinity, tr.d + dt * speed * tr.pace * slow * by * gate * (inDoor ? 0.7 : 1))))
  const { p, dir } = along(tr.way, tr.d)
  offOf(ground, p)
  let vis = 1
  if (tr.dir === 'out' && atDoor && st === undefined) {
    // (a fade no quicker than FADE_S, however short the doorway or quick the game: through it, they stand on there till they're gone (they
    // were let go at the doorway's far end half seen, a blink out of sight, the owner saw them vanish))
    // (item 2026: only the last of the way, out past the door shut behind them: they'd faded out in the doorway, and into sight in it coming in)
    const over = Math.min(doorLen, FADE_OVER / ground.perM), far = tr.d - (tr.len - over)
    if (far > 0) tr.door = (tr.door ?? 0) + dt
    vis = far > 0 ? Math.max(0, 1 - far / Math.max(1e-4, over), 1 - (tr.door ?? 0) / FADE_S) : 1
  }
  if (tr.dir === 'in' && tr.d < inLen && st === undefined) vis = Math.min(1, (tr.d * ground.perM) / Math.max(1e-4, Math.min(inLen * ground.perM, FADE_OVER)))
  // (item 1393: in at their place itself, not stepped aside from it)
  if ((tr.d >= tr.len && (tr.dir !== 'out' ? offBy(ground) < 0.01 : vis <= 0 || st !== undefined)) || (tr.dir === 'out' && atDoor && st === undefined && (tr.door ?? 0) >= FADE_S && vis <= 0.02)) {
    tr.done = true
    COMMUTERS.delete(tr.id)
    // (in at their place: clocked in; out of the door or up the stair: clocked out (item 336: paid from then till then, not from the opening))
    if (tr.dir === 'in') clockIn(tr.id, minutesNow())
    else clockOut(tr.id)
  }
  return { p, yaw: faceBy(ground, dir, speed * tr.pace, by), vis: tr.done ? (tr.dir === 'out' ? 0 : 1) : vis, shown: !(tr.done && tr.dir === 'out'), nod: 0, stretch: false, walking: true, door: atDoor && st === undefined && !tr.done }
}
/** a step through a door: the point that far on past `door` from `from` (out through it), for the way's last stretch */
export const through = (from: THREE.Vector3, door: THREE.Vector3, by: number) => door.clone().add(door.clone().sub(from).setY(0).normalize().multiplyScalar(by))
export { FADE_S }

/** how near the switch (the world's) someone just in at the door must be for it to be on their way */
const SWITCH_NEAR = 3.2
/** where they stand at it: this far out from the wall (the world's); how long the press takes (s), the light going on part way into it */
const SWITCH_STAND = 0.5
const PRESS_S = 0.6
/** a claim on the switch let go if it's not been seen to (a walker gone mid-way) */
const CLAIM_S = 30
/** the walker's frame from the world (the inverse of `world`, an affine map: from where it puts the origin and the three axes) */
function inverseOf(world: (v: THREE.Vector3) => THREE.Vector3) {
  const o = world(new THREE.Vector3())
  const m = new THREE.Matrix4().makeBasis(world(new THREE.Vector3(1, 0, 0)).sub(o), world(new THREE.Vector3(0, 1, 0)).sub(o), world(new THREE.Vector3(0, 0, 1)).sub(o))
  m.setPosition(o)
  return m.invert()
}
/**
 * Coming in at the opening to a dark shop (the room's lights off): the first through the front door says so, walks over to the switch by
 * it, turns to the wall and leans in to press it (the lights coming on), and walks back onto their way. Null when it's not their turn.
 */
function lampStep(tr: Trip, dt: number, speed: number, world: (v: THREE.Vector3) => THREE.Vector3, inLen: number): TripPose | null {
  const now = performance.now()
  if (!tr.lamp) {
    const S = SWITCH_SPOT
    // (item 2026: the door shut behind them first)
    if (tr.dir !== 'in' || tr.done || tr.t < tr.wait || tr.d < inLen || tr.atDoor || !S.at || getLights().on) return null
    if (S.by && S.by !== tr.id && now - S.since < CLAIM_S * 1000) return null
    const here = along(tr.way, tr.d).p, me = world(here.clone())
    if (Math.hypot(me.x - S.at.x, me.z - S.at.z) > SWITCH_NEAR) return null
    const inv = inverseOf(world)
    const stand = new THREE.Vector3(S.at.x + S.front.x * SWITCH_STAND, me.y, S.at.z + S.front.z * SWITCH_STAND).applyMatrix4(inv)
    const wall = new THREE.Vector3(S.at.x, me.y, S.at.z).applyMatrix4(inv).sub(stand)
    S.by = tr.id
    S.since = now
    tr.lamp = { phase: 'to', at: stand, back: here.clone(), pos: here.clone(), face: Math.atan2(wall.x, wall.z), t: 0, pressed: false }
    const lang = (document.documentElement.lang.startsWith('ja') ? 'ja' : document.documentElement.lang.startsWith('en') ? 'en' : 'zh') as Lang
    const pool = LIGHTS_ON[lang]
    STAFF_TALK.push(crewWord(now, tr.id, pool[Math.floor(Math.random() * pool.length)], 3600, now))
  }
  const L = tr.lamp
  if (L.phase === 'done') return null
  const pose = (walking: boolean, yaw: number | null, nod = 0): TripPose => {
    const w = world(L.pos.clone())
    COMMUTERS.set(tr.id, { p: w, go: new THREE.Vector3(), trip: true, dir: tr.dir })
    return { p: L.pos.clone(), yaw, vis: 1, shown: true, nod, stretch: false, walking }
  }
  const walkTo = (to: THREE.Vector3) => {
    const d = to.clone().sub(L.pos)
    const step = dt * speed * tr.pace
    const yaw = Math.atan2(d.x, d.z)
    if (d.length() <= step) { L.pos.copy(to); return { yaw, there: true } }
    L.pos.addScaledVector(d.normalize(), step)
    return { yaw, there: false }
  }
  if (L.phase === 'to') {
    const { yaw, there } = walkTo(L.at)
    if (there) L.phase = 'press'
    return pose(true, yaw)
  }
  if (L.phase === 'press') {
    L.t += dt
    const k = Math.min(1, L.t / PRESS_S)
    // (part way into reaching for it, the click and the lights; someone else may have put them on meanwhile)
    if (k > 0.45 && !L.pressed) {
      L.pressed = true
      if (!getLights().on) { pressLightSwitch('room'); lightSwitchSound(true) }
    }
    if (k >= 1) L.phase = 'back'
    return pose(false, L.face, Math.sin(Math.PI * k))
  }
  const { yaw, there } = walkTo(L.back)
  if (there) { L.phase = 'done'; SWITCH_SPOT.by = '' }
  return pose(true, yaw)
}
