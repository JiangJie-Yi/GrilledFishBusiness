// A sack of rice poured into the bin (item 1952, the owner's 「米袋都倒進去保存」), the stock keeper's round or whoever's about to cook and finds the bin short: when each of it comes is
// game/staff/ricePour's; here where it all is this frame. (Item 2021, 「米袋要這樣放(圖1)，然後可以通過觸發來打開米袋」) The sack's one of those that stand open at the front of the mat, stood up in his
// arms as it stood there; he goes to it and comes away from it by the mat's open side and before the bin (dining/riceSpots' `crew`), nothing of him or of it behind the low screen or round its posts.
// The bin's lid, the sack and its measure are the ones that stand there (kitchen/riceStore), moved with his hands on them; one that's opened by him off the pile goes as the player's own does, one
// that's drawn over the mat to him or shoved out over it slides (dining/riceSacks both), his hands on it. What runs out of it is drawn by guestbar/riceStream, told here where from and where to. In
// his own frame (his right hand at -x), his own units, as guestbar/riceBowl's.
import * as THREE from 'three'
import { RICE_KINDS } from '@/data/rice'
import { sackHolds } from '@/game/kitchen/riceKinds'
import { newSackOpen, OPEN_CREW_S, sackOpenAt } from '@/game/kitchen/sackOpen'
import { ease, startOf, type Beats } from '@/game/staff/binRound'
import { newRicePour, POUR_WALKS, pourAt, pourBeats, pourLasts, riceRuns, type PourBeat, type PourPlan, type RicePour } from '@/game/staff/ricePour'
import { GRILL_COUNTERS } from '@/shops/grill/bar'
import { BIN, LID, lidPose, riceHigh } from '@/shops/grill/dining/riceBin'
import { heightOn, lowOf, measureIn, measureSize, newSackShape, SACK, sackSize, shapeAtRest, slackOf, type SackSize } from '@/shops/grill/dining/riceSackShape'
import { alongYaw, RICE_SPOTS, standsAt } from '@/shops/grill/dining/riceSpots'
import {
  claimsSack, foretells, leavesBin, nextBag, opensSack, pourRuns, RICE_BIN, sackDown, sackIn, sackToOpen, slidesSack, takesBin, takesSack, type Bag,
} from '@/shops/grill/kitchen/riceStore'
import { riceSound } from '@/shops/grill/sounds/riceSound'
import { LEAN_WAIST } from '@/scene/people/StaffFigure'
import { STAFF_SCALE } from './fixedSizes'

const OF_THEM = 1 / STAFF_SCALE, D = Math.PI / 180
/** whoever's at the bin stands so far from its middle, on the side its lid's stood (the bar's units) */
export const BIN_STAND = 0.57
/** the sack stood up in his arms (his own units): how far off the floor its foot is, how far out before his middle its near side; beside the bin, how far to his left its neck comes there */
export const HUG = { off: 0.1, out: 0.284, left: 0.084 } as const
/** over the bin's rim (the bar's units): its turned-down neck let down on that, so far over it (more, with its mouth down in the bin), its mouth so far in past there; the rim's near edge from the bin's middle, the sack stood up
 * beside it and tipped over it, and from what tip on; no nearer his face than this (his own) */
const RIM = { over: 0.012, more: 0.024, in: 0.06, stood: -0.262, tipped: -0.213, by: 52 * D, face: 0.32 } as const
/** the empty before him as it's folded; the folded one round his right side, this far out from his middle, to be tucked in at the back of his waist; put by, down before him at his own place */
const FOLD = [0, 0.5, 0.47] as const, TUCK = { y: 0.34, side: 0.43, back: 0.295, up: 0.2 } as const, PUT = [0, 0.1, 0.42] as const
/** the measure hung at his waist, behind his right hip (how far round to there from his front, how far out, how high), its side flat to him; on its way there by his shoulder: so high, so far out */
const HIP = { round: 125 * D, out: 0.32, y: 0.27, by: 0.41, over: 0.76 } as const
/** a palm's own thickness off the lid's edge; off a sack's cloth; over the measure */
const PALM = 0.012, GRIP = 0.022, ON_CUP = 0.035
/** how long a hand takes from what it was on to what it's on next (s) */
const OVER_S = 0.26

/** what's pouring out of a sack just now, for guestbar/riceStream to draw (the bar's frame); `size`: a sack's 1, a measure's less (guestbar/riceScoop) */
export const RICE_STREAM = { run: 0, out: 0, size: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), across: new THREE.Vector3(1, 0, 0) }

/** one of the ways he goes, turned `from` and `till` at its ends; `faced`: a step at a time, turning from the one to the other (the sack before him; or it's only a step), not the way he goes */
type Way = { c: THREE.CatmullRomCurve3; from: number; till: number; faced: boolean }
/** a hand: what it's on, where it was as it left the last thing, and since when */
type Hand = { on: string; from: THREE.Vector3; at: THREE.Vector3; since: number }
export type PourRun = {
  who: string; t: number; lasts: number; plan: PourPlan; beats: Beats<PourBeat>; now: RicePour
  /** the beat that's been begun on; the walkers' frame; the bin's place and its middle there */
  begun: PourBeat | ''; frame: THREE.Object3D; lid: { at: THREE.Vector3; yaw: number }; bin: THREE.Vector3
  /** the sack that's poured, and the one opened after it; how big that is, how full it was, how much of what it holds goes in; where it stood (in the frame of the group it's drawn in) */
  bag: Bag; next: Bag | null; size: SackSize; had: number; goes: number; stood: { at: THREE.Vector3; turn: THREE.Quaternion }
  way: Way | null; pos: THREE.Vector3; yaw: number
  /** its rice run in, and all in; the emptied sack still on him, tucked in at his back; its measure in the new one; which of its sounds have been made */
  runs: boolean; poured: boolean; tucked: boolean; given: boolean; heard: number
  /** which way he was turned as this beat began */
  faced: number
  /** his hands, and how far his sleeves are drawn out to them */
  right: Hand; left: Hand; reach: number
}

const C0 = GRILL_COUNTERS[0], CREW = RICE_SPOTS.crew
const off = (p: THREE.Vector3, [along, lay]: readonly [number, number]) => p.clone().addScaledVector(C0.along, along).addScaledVector(C0.lay, lay)
const yawOf = (turn: number) => alongYaw(C0) + turn * D
const W = new THREE.Vector3(), Q = new THREE.Quaternion()
const inFrame = (frame: THREE.Object3D, o: THREE.Object3D) => { o.updateWorldMatrix(true, false); frame.updateWorldMatrix(true, false); return frame.worldToLocal(o.getWorldPosition(new THREE.Vector3())).setY(0) }

/** where whoever's at the bin stands, on the side its lid's stood, and turned to it (in `frame`, the walkers'); null while there's none */
export function binPlace(frame: THREE.Object3D | null): { at: THREE.Vector3; yaw: number; bin: THREE.Vector3 } | null {
  const b = RICE_BIN.bin?.root
  if (!b || !frame) return null
  const bin = inFrame(frame, b)
  W.set(0, 0, 1).applyQuaternion(b.getWorldQuaternion(Q)).applyQuaternion(frame.getWorldQuaternion(Q).invert())
  const out = Math.atan2(W.x, W.z) + RICE_BIN.side
  return { at: new THREE.Vector3(bin.x + Math.sin(out) * BIN_STAND, 0, bin.z + Math.cos(out) * BIN_STAND), yaw: out + Math.PI, bin }
}

const hand = (): Hand => ({ on: '', from: new THREE.Vector3(), at: new THREE.Vector3(), since: 0 })
/** he's stood at the bin and goes to pour the next sack into it (null: no sack, or somebody else is at it) */
export function pourBegins(who: string, frame: THREE.Object3D | null): PourRun | null {
  const place = binPlace(frame), bag = nextBag()
  if (!place || !bag?.parts || !frame || !takesBin(who)) return null
  // (none open: one's opened there first)
  const opens = bag.at === 'pile'
  if (!opens) claimsSack(bag)
  // (all of it as it looks from here: how far on they are is told over their head. Seen to again as each of it comes)
  const { amount, left, alone, again } = foretells(bag), plan: PourPlan = { drag: !opens && bag.place === 1, opens, amount, left, again: again ? 2 : 0, shove: alone, none: false }, beats = pourBeats(plan)
  return {
    who, t: 0, plan, beats, lasts: pourLasts(beats), now: newRicePour(), begun: '', frame, lid: { at: place.at, yaw: place.yaw }, bin: place.bin,
    bag, next: null, size: sackSize(bag.kind), had: 1, goes: 1, stood: { at: new THREE.Vector3(), turn: new THREE.Quaternion() }, way: null, pos: place.at.clone(), yaw: place.yaw,
    runs: false, poured: false, tucked: false, given: false, heard: 0, faced: place.yaw, right: hand(), left: hand(), reach: 0,
  }
}

const turned = (a: number, b: number, k: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return a + d * k }
const curve = (...p: THREE.Vector3[]) => new THREE.CatmullRomCurve3(p, false, 'centripetal')
/** the way that's begun on now, from where he is */
function wayOf(run: PourRun, beat: PourBeat): Way {
  const { plan, bin, lid } = run, here = run.pos.clone(), round = CREW.round.map((p) => off(bin, p)), withIt = CREW.withIt.map((p) => off(bin, p))
  const go = (c: THREE.CatmullRomCurve3, till: number, faced = c.points.length < 3): Way => ({ c, from: run.yaw, till, faced })
  if (beat === 'back') return go(curve(here, ...withIt, off(bin, CREW.pour.by)), yawOf(CREW.pour.turn), true)
  if (beat === 'carry') return go(curve(here, ...withIt.reverse(), off(bin, CREW.at.by)), yawOf(CREW.at.turn[0]), true)
  // (from where he's poured it he's a step from the lid; from the front, round again)
  if (beat === 'round') return go(here.distanceTo(lid.at) < 0.45 ? curve(here, lid.at) : curve(here, ...round.reverse(), lid.at), lid.yaw)
  const till = beat === 'go' || (beat === 'to' && plan.opens) ? CREW.at.pile : CREW.at.turn[beat === 'to' && plan.drag ? 1 : 0]
  return go(curve(here, ...(beat === 'to' ? round : round.slice(1)), off(bin, CREW.at.by)), yawOf(till))
}
/** the beats of it again, by what's known now */
function again(run: PourRun) { run.beats = pourBeats(run.plan); run.lasts = pourLasts(run.beats) }
/** a beat's begun: what's become of the sacks meanwhile looked at again, and what's still to come seen to by that (this one too, if it's not what's to be done after all) */
function begins(run: PourRun, beat: PourBeat) {
  const { plan, who } = run
  if (beat === 'open') {
    // (the player's opened one meanwhile: that's the one; or there's nothing left to)
    const b = nextBag()
    if (b?.parts && b.at === 'front') { claimsSack(b); plan.opens = false; plan.drag = b.place === 1 } else if (!b?.parts || !opensSack(b, who)) plan.none = true
    if (b && !plan.none) { run.bag = b; run.size = sackSize(b.kind) }
    if (!plan.opens || plan.none) again(run)
  } else if (beat === 'drag') {
    if (RICE_BIN.front.includes(run.bag) && run.bag.at === 'front') slidesSack(run.bag, 0, who); else { plan.none = true; again(run) }
  } else if (beat === 'cup' || (beat === 'bend' && plan.opens)) {
    if (RICE_BIN.front.includes(run.bag) && run.bag.parts) {
      // (his from now on: where it stands, how much there is in it)
      run.had = run.bag.full
      standsAt(C0, 0, run.size, run.stood.at, run.stood.turn)
      takesSack(run.bag)
    } else { plan.none = true; again(run) }
  } else if (beat === 'carry') { plan.shove = RICE_BIN.front.length === 1; again(run) }
  else if (beat === 'fold') { plan.again = sackToOpen()?.parts ? 2 : 0; again(run) }
  else if (beat === 'go' && !sackToOpen()?.parts) { plan.again = 0; again(run); return }
  else if (beat === 'next') {
    const b = sackToOpen()
    if (b?.parts && opensSack(b, who)) { run.next = b; claimsSack(b) }
    else { plan.again = 1; again(run) }
  } else if (beat === 'shove') {
    // (what's left of it stood back, or the new one: out to where it's seen)
    if (plan.left) sackDown()
    const b = run.next ?? run.bag
    if (RICE_BIN.front.length === 1 && RICE_BIN.front[0] === b) slidesSack(b, 1, who)
  }
  if (!POUR_WALKS.includes(beat)) return
  if (beat === 'round') {
    // (they're the room's own from here)
    if (plan.left && RICE_BIN.arms === run.bag) sackDown()
    if (run.next && run.next.t >= 0 && run.next.by === who) run.next.t = OPEN_CREW_S
    RICE_BIN.claimed = null
  }
  run.way = wayOf(run, beat)
}

/** `dt` s on (his own pace's): where he is and which way he's turned (`run.pos`, `run.yaw`: his walker's to follow); true once it's done, the folded sack at his back */
export function pourGoes(run: PourRun, dt: number): boolean {
  const { plan } = run
  takesBin(run.who)
  // (one the player's opened just now is still on its way to its feet: he waits by it)
  const rising = plan.none ? undefined : plan.opens ? RICE_BIN.front.find((b) => b.t >= 0 && b.by !== run.who) : run.bag.at === 'front' && run.bag.t >= 0 ? run.bag : undefined
  const at = rising ? startOf(run.beats, plan.opens ? 'open' : plan.drag ? 'drag' : 'cup') : Infinity
  run.t = run.t < at && run.t + dt >= at ? at - 1e-4 : Math.min(run.lasts, run.t + dt)
  let n = pourAt(run.beats, run.t, run.now)
  for (let i = 0; i < 6 && n.beat !== run.begun; i++) { run.begun = n.beat; run.faced = run.yaw; begins(run, n.beat); n = pourAt(run.beats, run.t, run.now) }
  const way = run.way
  if (way && POUR_WALKS.includes(n.beat)) {
    way.c.getPointAt(Math.min(1, n.gone), run.pos)
    run.pos.y = 0
    way.c.getTangentAt(Math.min(1, n.gone), W)
    const on = Math.atan2(W.x, W.z)
    // (with the sack, straight out from between the bin and the barrel before he turns, and turned before he's in there again; else the way he goes, as he sets off, and to what he's come for)
    run.yaw = way.faced ? turned(way.from, way.till, n.beat === 'back' ? ease((n.k - 0.27) / 0.52) : n.beat === 'carry' ? ease((n.k - 0.21) / 0.52) : ease(n.k / 0.9)) : turned(turned(way.from, on, ease(n.k / 0.42)), way.till, ease((n.k - 0.58) / 0.42))
  }
  // ---- one opened by him, in his own time; turned to the pile as it comes off that, and with it to where it stands; to the one he draws over to him or shoves out; from the bin, to fold the empty
  const opened = n.beat === 'open' ? run.bag : n.beat === 'next' ? run.next : null
  if (opened) opened.t = n.open * OPEN_CREW_S
  const to = opened ? CREW.at.turn[0] : n.beat === 'drag' ? CREW.at.turn[0] : n.beat === 'shove' ? CREW.at.turn[1] : n.beat === 'fold' ? CREW.pour.fold : null
  if (to !== null) run.yaw = turned(run.faced, yawOf(to), opened ? ease((n.open - 0.1) / 0.3) : ease((n.k - 0.12) / (n.beat === 'fold' ? 0.4 : 0.7)))
  // ---- the bin's side of it: its rice up as the sack's goes down; the sack counted out once it's all in
  if (RICE_BIN.arms === run.bag) RICE_BIN.moved = RICE_BIN.clock
  if (n.out > 0 && !run.runs) {
    run.runs = true
    plan.left = pourRuns()
    plan.amount = RICE_BIN.amount
    run.goes = plan.left ? RICE_BIN.amount / sackHolds(run.bag.kind) : run.had
    again(run)
  }
  if (run.runs && !run.poured) { RICE_BIN.ran = n.out; if (n.out >= 1) { sackIn(); run.poured = true } }
  return run.t >= run.lasts
}

const OWN = new THREE.Matrix4(), HERE = new THREE.Matrix4(), M = new THREE.Matrix4(), CUP = new THREE.Matrix4(), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()
const R = new THREE.Vector3(), L = new THREE.Vector3(), H = new THREE.Vector3(), S = new THREE.Vector3(), CUP_AT = new THREE.Vector3(), CUP_TURN = new THREE.Quaternion(), STREAM = new THREE.Matrix4()
const TURN = new THREE.Quaternion(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QT = new THREE.Quaternion(), QP = new THREE.Quaternion(), SHAPE = newSackShape(), OPENS = newSackOpen()
const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), UPRIGHT = new THREE.Quaternion()
/** how the measure stands askew in the rice (blender/ricesacks.py), taken back off it to hang it straight; at his waist */
const AT_HIP = new THREE.Quaternion().setFromAxisAngle(Y, -HIP.round).multiply(new THREE.Quaternion().setFromAxisAngle(Z, 0.42).multiply(new THREE.Quaternion().setFromAxisAngle(Y, 0.5)).invert())
const set = (v: THREE.Vector3, p: readonly number[]) => v.set(p[0], p[1], p[2])
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** a thing drawn under `part`'s parent put where it is in his frame (`at`, `turn`) */
export function placed(part: THREE.Object3D, o: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) {
  const p = part.parent
  if (!p) return
  p.updateWorldMatrix(true, false)
  part.position.copy(at).applyMatrix4(o.matrixWorld).applyMatrix4(M.copy(p.matrixWorld).invert())
  part.quaternion.copy(p.getWorldQuaternion(QA).invert()).multiply(o.getWorldQuaternion(QB)).multiply(turn)
}
/** a place on him (his own frame, stood straight), bent over with him by `lean` */
function onHim(v: THREE.Vector3, lean: number) { const c = Math.cos(lean), n = Math.sin(lean); return v.set(v.x, v.y * c - v.z * n, v.y * n + v.z * c - LEAN_WAIST * n) }
/** the measure hung at his waist: its middle into `CUP_AT`, how it's turned into `CUP_TURN` */
function atHisHip(lean: number) { onHim(CUP_AT.set(-HIP.out * Math.sin(HIP.round), HIP.y, HIP.out * Math.cos(HIP.round)), lean); CUP_TURN.setFromAxisAngle(X, lean).multiply(AT_HIP) }
/** on its way between a sack's rice (`A`, turned `QA`) and his waist (`k` 0..1): straight up out of the rice, round his right side over the barrel that stands there, and down behind his elbow */
function carried(k: number, lean: number) {
  atHisHip(lean)
  if (k >= 1) return
  B.copy(CUP_AT)
  const from = Math.atan2(-A.x, A.z), a = mix(from, Math.atan2(-B.x, B.z) + (B.x > 0 ? 2 * Math.PI : 0), ease((k - 0.14) / 0.72)), r = mix(mix(Math.hypot(A.x, A.z), HIP.by, ease((k - 0.14) / 0.36)), Math.hypot(B.x, B.z), ease((k - 0.62) / 0.38))
  CUP_AT.set(-r * Math.sin(a), mix(mix(A.y, Math.max(HIP.over, A.y + 0.12), ease(k / 0.4)), B.y, ease((k - 0.58) / 0.42)), r * Math.cos(a))
  QB.copy(CUP_TURN); CUP_TURN.copy(QA).slerp(QB, ease(k))
}
/** where that is (`CUP_AT`, `CUP_TURN`), so big, in the frame of the sack it's drawn as a part of (`all`, placed) */
function measured(all: THREE.Object3D, o: THREE.Object3D, size: number) {
  all.updateWorldMatrix(true, false)
  M.compose(CUP_AT, CUP_TURN, S.setScalar(size * OF_THEM)).premultiply(o.matrixWorld)
  return CUP.copy(all.matrixWorld).invert().multiply(M)
}
/** where a sack's measure is as it's so far down in its rice, into `A` and `QA` (his frame) */
function inRice(all: THREE.Object3D, o: THREE.Object3D, size: SackSize, full: number, down: number) {
  all.updateWorldMatrix(true, false)
  measureIn(size, full, down, A, TURN)
  A.applyMatrix4(all.matrixWorld).applyMatrix4(OWN)
  QA.copy(o.getWorldQuaternion(QB).invert()).multiply(all.getWorldQuaternion(QB)).multiply(TURN)
}
/** the emptied one, `fold` of the way to a packet and on round to his back; the measure at his waist (or, `hung` false, where `CUP_AT` has it) till it's in the next one */
function packed(run: PourRun, o: THREE.Object3D, lean: number, fold = 1, hung = true) {
  const parts = run.bag.parts
  if (!parts) return
  SHAPE.stood = SHAPE.pulled = SHAPE.open = SHAPE.rolled = SHAPE.empty = 1
  SHAPE.over = SHAPE.squash = SHAPE.cup = SHAPE.full = SHAPE.low = 0
  SHAPE.folded = fold
  if (run.given) { parts.shape(SHAPE); return }
  if (hung) atHisHip(lean)
  parts.shape(SHAPE, measured(parts.all, o, measureSize(run.size)))
}
/** the folded sack so far round him (`k` 0..1: from before him, by his right side, to his back), its middle into `v`; its print always out from him */
function roundHim(v: THREE.Vector3, k: number) {
  const a = Math.PI * k, r = k < 0.5 ? mix(FOLD[2], TUCK.side, ease(k * 2)) : mix(TUCK.side, TUCK.back, ease((k - 0.5) * 2))
  return v.set(-r * Math.sin(a), mix(FOLD[1], TUCK.y, ease(k * 1.6)), r * Math.cos(a))
}
/** it at his back, bent over with him by `lean` */
function atHisBack(run: PourRun, o: THREE.Object3D, lean: number, hung = true) {
  if (!run.bag.parts) return
  placed(run.bag.parts.all, o, onHim(roundHim(P, 1), lean), TURN.setFromAxisAngle(X, lean).multiply(QT.setFromAxisAngle(Y, Math.PI)))
  packed(run, o, lean, 1, hung)
}

/** a hand on something (`to`, his own frame), gone over to it from what it was on; `to` is where it is now */
function holds(h: Hand, t: number, on: string, to: THREE.Vector3) {
  if (h.on !== on) { h.from.copy(h.on ? h.at : to); h.on = on; h.since = t }
  return to.copy(h.at.lerpVectors(h.from, to, ease((t - h.since) / OVER_S)))
}

/** the sack's middle in his frame (`P`) and how it's turned (`QP`); and as it's tipped alone, not as it's turned about (`QT`: +x the side it's tipped to, +y to its mouth). `sunk`: how far its
 * rim's been turned down again, to where he has it before his belly */
function sackAt(run: PourRun, o: THREE.Object3D, all: THREE.Object3D, sunk: number) {
  const n = run.now, { w, l } = run.size, cuff = SACK.cuff * w * OF_THEM
  if (n.beat === 'fold') { set(P, FOLD); P.y += TUCK.up * Math.sin(Math.PI * Math.min(1, n.k / 0.44)) * n.up }
  else {
    // (before him; more to his right as he comes by the bin with it, or has it there)
    const beside = n.beat === 'back' ? ease((n.k - 0.45) / 0.55) : n.beat === 'carry' ? 1 - ease(n.k / 0.55) : n.beat === 'heave' || n.beat === 'set' ? 0 : 1
    P.set((HUG.left - cuff) * beside, HUG.off - SACK.foot * l * OF_THEM, HUG.out + mix(SACK.body, SACK.cuff, sunk) * w * OF_THEM)
  }
  QT.setFromAxisAngle(Z, -n.tip)
  if (n.up > 0) {
    // (over the rim: from the bin's middle, to his left and up; its neck let down on the rim, its mouth in over the rice)
    const s = Math.sin(n.tip), c = Math.cos(n.tip), r = SACK.cuff * w, back = RIM.in - SACK.mouth * l
    C.setFromMatrixPosition(HERE)
    C.x += (mix(RIM.stood, RIM.tipped, ease(n.tip / RIM.by)) + back * s - r * c) * OF_THEM
    C.y += (BIN.h + RIM.over + RIM.more * ease((n.tip - 80 * D) / (40 * D)) + back * c + r * s) * OF_THEM
    if (n.beat === 'fold') C.y += TUCK.up * Math.sin(Math.PI * Math.min(1, n.k / 0.44))
    C.z = Math.max(C.z, RIM.face + cuff)
    P.lerp(C, n.up)
  }
  QP.copy(QT)
  const p = all.parent
  if (n.lift >= 1 || !p) return
  // (from where it stood: a little over the straight way there, and turned to him as it comes)
  p.updateWorldMatrix(true, false)
  A.copy(run.stood.at).applyMatrix4(p.matrixWorld).applyMatrix4(OWN)
  QA.copy(o.getWorldQuaternion(QB).invert()).multiply(p.getWorldQuaternion(TURN)).multiply(run.stood.turn)
  P.lerpVectors(A, P, n.lift)
  P.y += 0.05 * Math.sin(Math.PI * Math.min(1, n.lift))
  QP.copy(QA).slerp(UPRIGHT, ease(n.lift))
}

/** what each beat's heard as: the lid lifted off, stood; the measure drawn out of the rice; the sack heaved up; its rice; it shaken, folded; set down again; the lid down on it; what's not
 * empty turned down */
const SOUNDS = [['lid', 0.24, 'lift'], ['lid', 0.74, 'stand'], ['cup', 0.34, 'dip'], ['heave', 0.32, 'heave'], ['tip', 0.7, 'pour'], ['shake', 0.05, 'paper'], ['fold', 0.3, 'fold'], ['set', 0.7, 'set'], ['uncup', 0.72, 'dip'], ['shut', 0.78, 'shut'], ['level', 0.46, 'roll']] as const

/** a frame of it with him stood there (`o`, his walker, placed): the lid, the sack and what's running out of it; his hands on them into `hands` (the world's; `left` his right one, as the
 * figure's own hands are named) and how far his sleeves are drawn out to them (`run.reach`). False when his hands are his own */
export function pourHolds(run: PourRun, o: THREE.Object3D, frame: THREE.Object3D, hands: { left: THREE.Vector3; right: THREE.Vector3 }): boolean {
  const n = run.now, bin = RICE_BIN.bin, beat = n.beat, t = run.t
  RICE_STREAM.run = 0
  run.reach = 0
  if (!bin) return false
  for (let i = 0; i < SOUNDS.length; i++) if (!(run.heard & (1 << i)) && beat === SOUNDS[i][0] && n.k >= SOUNDS[i][1]) { run.heard |= 1 << i; bin.root.getWorldPosition(W); riceSound(W, SOUNDS[i][2], !!RICE_KINDS[run.bag.kind].bag.jute, 1, riceRuns(run.beats)[1] - t) }
  o.updateWorldMatrix(true, false)
  OWN.copy(o.matrixWorld).invert()
  bin.root.updateWorldMatrix(true, false)
  HERE.multiplyMatrices(OWN, bin.root.matrixWorld)
  let on = ''
  // ---- the lid, both hands on its edge either side
  RICE_BIN.lid = n.lid
  bin.lidAt(n.lid, RICE_BIN.side)
  if (n.onLid > 0) {
    lidPose(n.lid, RICE_BIN.side, P)
    A.set(Math.cos(RICE_BIN.side), 0, -Math.sin(RICE_BIN.side))
    R.copy(P).addScaledVector(A, LID.r + PALM).applyMatrix4(HERE)
    L.copy(P).addScaledVector(A, -LID.r - PALM).applyMatrix4(HERE)
    if (R.x > L.x) { C.copy(R); R.copy(L); L.copy(C) }
    on = 'lid'; run.reach = n.onLid
  }
  // ---- the sack: from where it stood into his arms, its mouth over the rim, tipped, shaken, drawn back; the measure out of it and at his waist
  const parts = run.bag.parts, mine = RICE_BIN.arms === run.bag && !!parts, atCup = beat === 'cup' || beat === 'uncup'
  if (mine && !run.tucked && n.fold < 0.42) {
    const sunk = run.plan.left ? ease((t - startOf(run.beats, 'level') - 0.28) / 0.36) : 0
    const { w, l } = run.size, body = SACK.body * w * OF_THEM, neck = SACK.mouth * l * OF_THEM, foot = SACK.foot * l * OF_THEM, full = run.had - run.goes * n.out
    sackAt(run, o, parts.all, sunk)
    if (n.lift <= 0) { parts.all.position.copy(run.stood.at); parts.all.quaternion.copy(run.stood.turn) } else placed(parts.all, o, P, QP)
    // (its rim, turned down as the rice in it went, drawn up again as it's lifted by that; slack where there's nothing in it; turned down to what's left as he rights it to take it back)
    const up = ease((n.lift - 0.12) / 0.5), half = 1 - 0.5 * ease(n.fold / 0.42), long = up * (1 - sunk)
    shapeAtRest(SHAPE, true, false, full)
    SHAPE.low *= 1 - long; SHAPE.empty = slackOf(full) * long
    SHAPE.folded = n.fold
    // (drawn long as it's pulled at and as it comes up; pressed down on its foot as it's stood back)
    SHAPE.squash = beat === 'heave' ? -0.3 * Math.sin(Math.PI * (n.k < 0.3 ? n.k / 0.3 : (n.k - 0.3) / 0.7)) : beat === 'set' ? 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, (n.k - 0.66) / 0.34))) : 0
    // (his hands: by its sides as it stands; as it comes up its foot in the right one, the left under its neck, the side it's tipped to; at its two ends as it's folded)
    R.set(-body - GRIP, 0.45 * foot, 0.05).lerp(H.set(-0.05, foot * half - GRIP - 0.01, 0.045), up).applyQuaternion(QT).add(P)
    L.set(body + GRIP, heightOn(-0.03, SHAPE.low) * l * OF_THEM, 0.05).lerp(H.set(0.02, neck * half + GRIP, 0.045), ease(n.fold / 0.2)).applyQuaternion(QT).add(P)
    if (n.cup > 0 || atCup) {
      SHAPE.cup = 0
      inRice(parts.all, o, run.size, full, 1)
      carried(n.cup, n.lean)
      // (one he's opened and picked up straight away never had it in: it's been at his waist)
      parts.shape(SHAPE, measured(parts.all, o, measureSize(run.size) * (run.plan.opens && beat === 'bend' ? ease(n.k / 0.5) : 1)))
      // (its neck steadied by the left meanwhile)
      if (atCup) { R.copy(CUP_AT); R.y += ON_CUP; L.set(0.8, 0, -0.6).multiplyScalar(SACK.cuff * w * OF_THEM + GRIP).add(P); L.y += heightOn(0.11, SHAPE.low) * l * OF_THEM }
    } else parts.shape(SHAPE)
    if (atCup) { on = 'cup'; run.reach = n.onCup } else if (n.onSack > 0) { on = 'sack'; run.reach = n.onSack }
    // ---- what's running out of it: over its lower lip and down onto the rice (guestbar/riceStream)
    if (n.run > 0) {
      frame.updateWorldMatrix(true, false)
      STREAM.copy(frame.matrixWorld).invert()
      RICE_STREAM.from.set(0.135 * w * OF_THEM, neck + 0.012, 0).applyQuaternion(QT).add(P).applyMatrix4(o.matrixWorld).applyMatrix4(STREAM)
      RICE_STREAM.across.set(0, 0, 1).applyQuaternion(o.quaternion)
      RICE_STREAM.to.set(0, riceHigh(Math.max(0, RICE_BIN.level)), 0).applyMatrix4(bin.root.matrixWorld).applyMatrix4(STREAM)
      RICE_STREAM.run = n.run; RICE_STREAM.out = n.out; RICE_STREAM.size = 1
    }
  } else if (mine && !run.tucked) {
    // ---- folded up small, and round his right side to be tucked in at the back of his waist
    const fold = n.fold, k = Math.max(0, (fold - 0.6) / 0.4), wide = 0.09 * OF_THEM
    onHim(roundHim(P, k), n.lean * k)
    QP.setFromAxisAngle(Y, -Math.PI * k)
    placed(parts.all, o, P, TURN.copy(QP).multiply(QT.setFromAxisAngle(Z, -90 * D * (1 - ease((fold - 0.42) / 0.18)))))
    // (his right on the outside of it, as far round as it reaches; the left let go of it as it leaves his front)
    R.set(-wide * (1 - k), -0.02, 0.03).applyQuaternion(QP).add(P)
    L.set(wide, -0.02, 0.02).add(set(C, FOLD)).lerp(C.set(0.3, 0.33, 0.06), Math.min(1, k * 2.4))
    packed(run, o, n.lean, fold)
    on = 'sack'; run.reach = n.onSack
    if (fold >= 1) run.tucked = true
  }
  // ---- drawn over the mat to him, or shoved out over it: both hands on the near side of its neck
  if (beat === 'drag' || beat === 'shove') {
    const b = beat === 'shove' ? run.next ?? run.bag : run.bag
    if (b.parts) {
      const z = sackSize(b.kind), r = SACK.cuff * z.w * OF_THEM + GRIP
      b.parts.all.updateWorldMatrix(true, false)
      P.setFromMatrixPosition(M.multiplyMatrices(OWN, b.parts.all.matrixWorld)); P.y += heightOn(0.1, lowOf(b.full)) * z.l * OF_THEM
      R.set(-0.8 * r, 0, -0.6 * r).add(P); L.set(0.8 * r, 0, -0.6 * r).add(P)
      on = 'neck'; run.reach = n.onSack
    }
  }
  // ---- one that's opened by him: hands on it all the way, off the pile and down on its foot, the thread, its neck turned down; the measure into it from his waist
  const opened = beat === 'open' ? run.bag : beat === 'next' ? run.next : null
  let given = false
  if (opened?.parts) {
    const { all } = opened.parts, z = sackSize(opened.kind), q = sackOpenAt(n.open, OPENS)
    all.updateWorldMatrix(true, false)
    M.multiplyMatrices(OWN, all.matrixWorld)
    if (q.up < 0.5) {
      // (its mouth's end, and under its near side)
      L.set(0, 0.24 * z.l, 0.02).applyMatrix4(M)
      R.set(-(SACK.body + 0.03) * z.w, -0.02 * z.l, 0.06 * z.t).applyMatrix4(M)
      on = 'pile'
    } else if (q.open <= 0) {
      // (the thread's end, away across its mouth; its neck held)
      R.set(mix(-0.17, 0.2, q.pulled) * z.w, 0.27 * z.l, 0.02).applyMatrix4(M)
      L.set(-(SACK.body + GRIP) * z.w, 0.13 * z.l, 0.03).applyMatrix4(M)
      on = 'thread'
    } else {
      // (his palms either side of its mouth, down with its neck as it's turned)
      const down = Math.min(1, q.rolled), out = (mix(0.13, SACK.cuff, down) * z.w + GRIP) * OF_THEM
      B.set(0, mix(0.27, 0.12, down) * z.l, 0).applyMatrix4(M)
      R.set(B.x - out, B.y, B.z - 0.03); L.set(B.x + out, B.y, B.z - 0.03)
      on = 'neck'
    }
    // (the measure: from his waist to over its rice; let go of there, it's the new one's own: dining/riceSackShape)
    if (beat === 'next' && n.onCup > 0) {
      inRice(all, o, z, 1, Math.min(1, q.cup))
      if (!run.given) carried(n.cup, n.lean); else CUP_AT.copy(A)
      if (q.cup >= 0.25) run.given = true
      R.copy(CUP_AT); R.y += ON_CUP
      given = true
    }
    run.reach = ease(n.k / 0.08) * (1 - ease((n.k - 0.94) / 0.06))
  }
  if (run.tucked && mine) atHisBack(run, o, n.lean, !given)
  if (!on || run.reach <= 0) { run.right.on = run.left.on = ''; return false }
  // (each from the last thing it was on: the left stays on the neck as the right goes for the measure)
  holds(run.right, t, given ? 'cup' : on, R)
  holds(run.left, t, on, L)
  hands.left.copy(R).applyMatrix4(o.matrixWorld)
  hands.right.copy(L).applyMatrix4(o.matrixWorld)
  return true
}

/** the folded sack at his back as he goes home with it (`lean`: how far he's bent) */
export function sackAtHisBack(run: PourRun | null, o: THREE.Object3D, lean = 0) {
  if (!run?.tucked || RICE_BIN.arms !== run.bag) return
  RICE_BIN.moved = RICE_BIN.clock
  o.updateWorldMatrix(true, false)
  atHisBack(run, o, lean)
}
/** he's home: it's put by with the papers, down before him (`k` 0..1: from his back round to his front, his left hand to it there, and down); his hands on it (the world's, as
 * pourHolds has them), and gone out of them at the end */
export function sackPutBy(run: PourRun | null, o: THREE.Object3D, k: number, hands: { left: THREE.Vector3; right: THREE.Vector3 }): boolean {
  const parts = run?.bag.parts
  if (!run?.tucked || !parts || RICE_BIN.arms !== run.bag) return false
  if (k >= 1) { pourEnds(run); return false }
  RICE_BIN.moved = RICE_BIN.clock
  o.updateWorldMatrix(true, false)
  const b = ease((k - 0.4) / 0.6), back = 1 - ease(k / 0.72)
  roundHim(P, back)
  P.y = mix(P.y, PUT[1], b); P.z = mix(P.z, PUT[2], b * (1 - back))
  placed(parts.all, o, P, QP.setFromAxisAngle(Y, -Math.PI * back))
  R.set(-0.09 * OF_THEM * (1 - back), -0.01, 0.03).applyQuaternion(QP).add(P)
  L.set(0.3, 0.33, 0.1).lerp(C.set(0.09 * OF_THEM, -0.01, 0.02).add(P), ease((k - 0.35) / 0.3))
  packed(run, o, 0)
  hands.left.copy(R).applyMatrix4(o.matrixWorld)
  hands.right.copy(L).applyMatrix4(o.matrixWorld)
  return true
}
/** it's over, or he's been taken off it: what's left of it on him gone, a sack that's not empty back where it stood (the lid and the measure see to themselves: dining/riceBin) */
export function pourEnds(run: PourRun | null) {
  RICE_STREAM.run = 0
  if (!run) return
  if (RICE_BIN.arms === run.bag) {
    if (RICE_BIN.pouring) { if (RICE_BIN.ran > 0) sackIn(); else RICE_BIN.pouring = false }
    sackDown()
  }
  leavesBin(run.who)
}
