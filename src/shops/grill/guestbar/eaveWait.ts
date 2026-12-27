// (item 1974, the owner's 「下雨天的時候，人會在等待時候會在階梯避雨，而非外面」, the two stone steps before the door ringed) A takeaway's customer waiting out before the door for the corner by
// the till, in the rain (game/guests/eaveWait's rules):
// - come in it, straight up onto the steps, to the side of the way in, and stood there, their back to the door's shut leaves: what's over them put away first (a hood back by itself,
//   guestbar's hoodStep; a folding umbrella shut and into their bag), the water brushed off them, then watching it, rubbing their hands, a hand held out past the eave to feel it;
// - caught by it out where they wait on a dry evening (or over at the menu board), at a run, their hands over their head; under a folding umbrella that was up already, at a walk;
// - it over a while, a hand out to see, a word, and back out to where they'd wait;
// - their turn come, in at the door from there.
// Their place on their way in is GuestBar3D's (the visitors' \`t\` held at it, as at the one further out); on their way between the two, theirs is set here.
import * as THREE from 'three'
import { EAVE_ROUND, EAVE_STAND, EAVE_S, FEEL, dryNow, eaveNow, newEaveNow, wantsEave, type EaveNow } from '@/game/guests/eaveWait'
import { outPastEave, wetNow } from '@/game/guests/eaveRain'
import { COVER_UP_S, DASH, newShakeOff, shakeOff, soakStep } from '@/game/guests/soak'
import { FOLD_AWAY_S, umbFoldAwayBeat } from '@/game/guests/rainGear'
import { GAZE } from '@/game/world/shopState'
import { DOOR_LANE, doorAt, type Counter } from '@/shops/grill/bar'
import { umbrellaSound } from '@/shops/grill/sounds/restroomSound'
import type { GearAt } from '@/scene/people/rainGear3D'
import type { EavePose } from '@/scene/people/eavePose'
import { FLUNG } from './doorRain'
import { laneFrom, leaveBoard, newWalk, walkOn, wayTo, type BoardLead, type BoardWaiter, type Walk } from './menuRead'
import { RAIN_NOW } from './shopFront'

/** the way in by the steps' side, as GuestBar3D's doorLead has the one by the place further out; and the way they face, stood there; how far out from the doorway they are */
export type EaveLead = { via: THREE.Vector3[]; outside: THREE.Vector3; round: THREE.Vector3; outD: number; viaWaitD: number; yaw: number; door: THREE.Vector3; ahead: THREE.Vector3; aside: THREE.Vector3 }
export function eaveLead(cs: Counter[], pts: THREE.Vector3[]): EaveLead {
  const round = doorAt(cs, EAVE_ROUND.x, EAVE_ROUND.z), at = doorAt(cs, EAVE_STAND.x, EAVE_STAND.z)
  const ahead = doorAt(cs, 0, 1).sub(doorAt(cs, 0, 0)), aside = doorAt(cs, 1, 0).sub(doorAt(cs, 0, 0))
  const outD = pts[0].distanceTo(round) + round.distanceTo(at), t = EAVE_STAND.turn
  return { via: [pts[0], round, at, ...pts.slice(1)], outside: at, round, outD, viaWaitD: outD + at.distanceTo(pts[1]), door: doorAt(cs, DOOR_LANE.x, DOOR_LANE.in), ahead, aside,
    yaw: Math.atan2(ahead.x * Math.cos(t) + aside.x * Math.sin(t), ahead.z * Math.cos(t) + aside.z * Math.sin(t)) }
}

export type EaveAt = {
  /** on their way to the steps, stood on them, on their way back out */
  stage: 'go' | 'on' | 'back'
  walk: Walk
  /** (s) stood there, and dry while they have been; a folding umbrella being put away; whether the water's still to be brushed off them */
  s: number; dry: number; put: number; wet: boolean
  now: EaveNow; pose: EavePose; gaze: { x: number; z: number; y: number; until: number; walk: boolean }
  /** drops flung as their hand's shaken; a word said as they came, and as they go */
  flung: number; said: number
}
export type EaveWaiter = BoardWaiter & { gear: GearAt | null; fold?: number; foldC?: number; late?: boolean; eave?: EaveAt; eaves?: boolean }
const begin = (stage: EaveAt['stage']): EaveAt => ({ stage, walk: newWalk(), s: 0, dry: 0, put: 0, wet: true, now: newEaveNow(), pose: { beat: 'turn', t: 0, on: 0 },
  gaze: { x: 0, z: 0, y: 0, until: 0, walk: true }, flung: 0, said: 0 })
/** whether one's on their way to the steps or back out from them just now, walking (their figure walks, not stood) */
export const eaveWalks = (v: EaveWaiter | undefined) => !!v?.eave && v.eave.stage !== 'on' && v.eave.walk.vel > 0.02

const P = new THREE.Vector3(), W = new THREE.Vector3(), SHAKEN = newShakeOff()
/** let be: their pose, their look, what their hands were at */
function let_(v: EaveWaiter, e: EaveAt) {
  if (v.gear) { v.gear.eave = null; v.gear.cover = v.gear.twist = 0; v.gear.brush = -1 }
  e.gaze.until = 0
  if (GAZE.get(v.id) === e.gaze) GAZE.delete(v.id)
  v.eave = undefined
}
/** their look at a point off where they stand (the way in's own frame: along the front, out to the street, up) */
function look(v: EaveWaiter, e: EaveAt, dry: EaveLead, o: THREE.Object3D | undefined, x: number, z: number, y: number) {
  const bar = o?.parent
  if (!bar) return
  bar.localToWorld(W.copy(dry.outside).addScaledVector(dry.aside, x).addScaledVector(dry.ahead, z).setY((o?.position.y ?? 0) + y))
  e.gaze.x = W.x; e.gaze.y = W.y; e.gaze.z = W.z
  e.gaze.until = performance.now() + 250
  GAZE.set(v.id, e.gaze)
}

/**
 * (GuestBar3D, each frame, for a takeaway on the way in by the places out there (\`via\`), once their place on it's worked out) Whether this has them, up on the steps out of the rain or on
 * their way to them or back: their place, their facing, their hands and their look; not, they're as they were (the menu board's: menuRead's boardWait). \`cs\`: the counters; \`bare\`: rain
 * things with nothing in them, for one with none; \`say\`: a word of theirs; \`doorZ\`: how far out from the doorway a point is
 */
export function eaveWait(v: EaveWaiter, lead: BoardLead, dry: EaveLead | null, sp: number, step: number, o: THREE.Object3D | undefined, cs: Counter[], bare: () => GearAt,
  say: (id: number, what: 'in' | 'dry') => void, doorZ: (p: THREE.Vector3) => number): boolean {
  if (!dry || !lead.outside) return false
  const rain = RAIN_NOW.k, wet = wetNow(rain)
  let e = v.eave
  if (!e) {
    if (!v.outside || v.cut) return false
    // (come in it: there already, their way in was by it; else, as it comes on, over to it from where they are)
    if (v.eaves) e = v.eave = begin('on')
    else {
      if (!wantsEave(rain, false, 0)) return false
      e = v.eave = begin('go')
      laneFrom(cs)
      leaveBoard(v, v.pos)
      wayTo(e.walk, v.pos, dry.round, dry.outside)
    }
  }
  const ga = (v.gear ??= bare()), up = ga.umb >= 0 || (ga.coat >= 0 && ga.worn)
  if (e.stage === 'go' || e.stage === 'back') {
    // (their turn come meanwhile: on to where they were going first, and in from there)
    const to = e.stage === 'go', run = to && !up
    v.t = (to ? lead.outD : dry.outD) / sp
    if (run) {
      ga.cover = Math.min(1, (ga.cover ?? 0) + step / COVER_UP_S)
      ga.soak = soakStep(ga.soak ?? 0, outPastEave(doorZ(v.pos)) ? rain : 0, false, step)
    }
    if (walkOn(e.walk, v, sp * (run ? DASH : 1), step, o)) {
      v.eaves = to
      v.t = (to ? dry.outD : lead.outD) / sp
      if (to) { e.stage = 'on'; e.s = e.dry = 0 } else { let_(v, e); return true }
    }
    return true
  }
  // (their turn: in at the door from there)
  if (!v.outside) { let_(v, e); return false }
  v.pos.copy(dry.outside).setY(0)
  v.yaw = dry.yaw
  e.pose.on = Math.min(1, e.pose.on + step / 0.5)
  // (a folding umbrella shut and put back in their bag first)
  if (v.fold !== undefined) {
    const was = e.put
    e.put += step
    umbFoldAwayBeat(Math.min(e.put, FOLD_AWAY_S), ga.pose)
    ga.umb = e.put < FOLD_AWAY_S ? v.foldC ?? 0 : -1
    if (was < 0.2 && e.put >= 0.2 && o) umbrellaSound(o.getWorldPosition(P), 'close')
    if (e.put >= FOLD_AWAY_S) { v.fold = undefined; v.late = false; ga.swap = undefined }
    return true
  }
  e.s += step
  e.dry = wet ? 0 : e.dry + step
  const n = e.dry > 0 ? dryNow(e.dry, e.now) : eaveNow(e.s, v.id, e.wet, e.now)
  e.pose.beat = n.beat; e.pose.t = n.t
  ga.eave = e.pose
  // (shaken off them as they come under it, then brushed down their front: soak's shakeOff, as one run in with nothing)
  if (n.beat === 'brush') {
    const q = shakeOff(n.t, SHAKEN)
    ga.cover = (ga.cover ?? 0) > 0 ? q.cover : 0
    ga.twist = 0.7 * q.twist; ga.brush = q.brush
    if (o && q.fling > 0) fling(e, o, 26 * q.fling * step, 0.62, 0, q.fling)
    if (!(e.said & 1)) { e.said |= 1; if (o) umbrellaSound(o.getWorldPosition(P), 'shake'); say(v.id, 'in') }
  } else if (ga.cover || ga.twist || (ga.brush ?? -1) >= 0) { ga.cover = ga.twist = 0; ga.brush = -1 }
  // (the hand they held out shaken dry)
  if (n.beat === 'feel' && n.t > FEEL.flick && n.t < FEEL.flick + 0.4 && o) fling(e, o, 14 * step, 0.4, 0.3, 0.5)
  if (n.beat !== 'turn' && !(e.said & 1)) { e.said |= 1; say(v.id, 'in') }
  // (their look: up at the rain and out along the street; down at their hands, or at the drops in the one held out; round to the door)
  const k = n.t / EAVE_S[n.beat]
  if (n.beat === 'watch') look(v, e, dry, o, k < 0.55 ? 0.7 : -0.9, 2.2, k < 0.55 ? 1.9 : 0.55)
  else if (n.beat === 'rub') look(v, e, dry, o, 0.12, 0.7, 0.3)
  else if (n.beat === 'feel') look(v, e, dry, o, n.t < FEEL.in ? 0.1 : 0, 0.75, n.t < FEEL.in ? 0.5 : 0.25)
  else if (n.beat === 'hug') look(v, e, dry, o, k < 0.5 ? -0.8 : 1.4, 1.8, 0.6)
  else if (n.beat === 'peek') {
    v.yaw = Math.atan2(dry.door.x - v.pos.x, dry.door.z - v.pos.z)
    look(v, e, dry, o, 0.8, -0.9, 0.6)
  }
  // (over a while: a word, and back out to where they'd wait)
  if (!wantsEave(rain, true, e.dry)) {
    say(v.id, 'dry')
    e.stage = 'back'
    ga.eave = null
    ga.cover = ga.twist = 0; ga.brush = -1
    e.gaze.until = 0
    laneFrom(cs)
    wayTo(e.walk, v.pos, dry.round, lead.outside)
  }
  return true
}
/** a few drops flung off them, so many (a part of one carried over to the next frame), from so high up, so far before them */
function fling(e: EaveAt, o: THREE.Object3D, many: number, y: number, z: number, hard: number) {
  e.flung += many
  const n = Math.floor(e.flung)
  if (n < 1) return
  e.flung -= n
  FLUNG.at?.(o.localToWorld(P.set(-0.12, y, z)), n, hard)
}
