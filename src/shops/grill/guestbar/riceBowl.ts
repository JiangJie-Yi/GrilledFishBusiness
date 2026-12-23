// A pot's rice in someone's hands (item 1829), the third cook's, or the owner's of an afternoon (item 1580): the bowl carried to the sack, cut into the rice past the measure
// stood in it with the one hand, the other on the sack's rim; lifted out level over it; washed under the tap; held up beside the cooker as its lid's lifted off, tipped in over
// its rim, the lid put back on, and carried home empty. When each comes is game/staff/riceBowl's; here where it all is this frame, worked out in their own frame from where they
// stand and where the sack, the sink and the cooker are, the hands on it. Nothing's made a frame.
import * as THREE from 'three'
import { WASH_S } from '@/game/kitchen/rice'
import { dipAt, KEPT, keptAt, newPour, newScoop, POUR, pourAt, scoopAt, type RicePhase } from '@/game/staff/riceBowl'
import { TRAY_AT } from '@/scene/people/StaffFigure'
import { GRILL_SCALE } from '@/shops/grill/bar'
import { STAFF_SCALE } from './fixedSizes'
import { BOWL_HOLD, RICE_BOWL as B } from './service'
import { LIFT } from './skewersGo'
import { SERVER_SPEED } from './walking'

/** how far they've the cooker's lid lifted off (0..1: Decor's RICE.lid has it with whoever's filling a bowl) */
export const POT_LID = { v: 0 }

const OF_THEM = 1 / STAFF_SCALE
/** the bowl before them as they go with it (their own units: its foot's middle, how high and how far out); its rim's round and height; a palm's thickness off its side */
const CARRY = { y: TRAY_AT[1] + 0.02 * OF_THEM, z: BOWL_HOLD * OF_THEM }, WIDE = B.rim * OF_THEM, TALL = B.h * OF_THEM
/** a hand on its side, a third of the way up it; and on its rim nearest them, from above, as it's cut into the rice (the bowl's own frame, their units) */
const SIDE = new THREE.Vector3((B.foot + (B.rim - B.foot) / 3 + 0.012) * OF_THEM, TALL / 3, 0), BRIM = new THREE.Vector3(-0.05, TALL + 0.014, -0.86 * WIDE)
/** in the open sack's own frame (the bar's units): its rim's height; where the bowl's cut in, past the measure, its foot that far down; where the other hand holds the rim, on
 * whichever side's theirs */
const SACK = { rim: 0.434, spot: new THREE.Vector3(-0.05, 0.4, 0), hold: new THREE.Vector3(0.045, 0.434, 0.14) }
/** how far the bowl's foot is kept over a rim or a top it goes over; how far a palm is over the sack's rim; how far it's tipped to cut in (radians), and pushed on in the rice as it
 * fills (their units) */
const CLEAR = 0.035, PALM = 0.045, CUT = 0.9, PUSH = 0.045
/** at the cooker (their units): held up before it to their right (their -x), its foot that far over the pot's rim, and more as the lid's lifted; over its mouth from there, so far
 * short of its middle and to their right, and higher; how far it's tipped (radians); the pot's rim and a palm over the lid's knob in their own frames; the hand out ready for it
 * till they're turned to it */
const POT = { side: -0.17, up: 0.05, clear: 0.06, z: 0.39, short: 0.155, right: 0.03, over: 0.12, tip: 1.4, rim: -0.04, knob: new THREE.Vector3(0, 0.145, 0), ready: { x: 0.08, z: 0.07 } }
/** the cooker's counter's top, from the pot's rim's mark (its own units): the bowl over it so near it (their units), as it was carried by it at first; how far under the table
 * at their place it's kept */
const COUNTER = { top: -0.3, by: 1.1, off: 1.7 }, UNDER = 0.12
/** the owner's: his belly and his face come out further than theirs, and his hands are bigger: it's held that much further out as he goes, and more by the time it's up before
 * his chin; at the cooker, and further to its side; that much higher over what it goes over; his palm over the sack's rim and the knob */
const HIS = { out: 0.07, over: 0.07, pot: 0.13, side: -0.08, clear: 0.024, palm: 0.02 }

/** how wide the bowl is inside, that high up it (the bar's units) */
const wideAt = (y: number) => B.foot + ((B.rim - B.foot) * y) / B.h
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const OWN = new THREE.Matrix4(), AT = new THREE.Matrix4(), F = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(), AXIS = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion()
const NOW = newScoop(), TIPPED = newPour(), WET = { out: 0, down: 0 }
const WAY: ReadonlySet<string> = new Set<RicePhase>(['toSack', 'scoopRaw', 'toSink', 'wash', 'toKama', 'load'])
type Was = { on: boolean; his: number }
/** they're off in the middle of it: the bowl put away, the cooker's lid back on */
export function riceBowlOff(pb: THREE.Object3D | null) {
  POT_LID.v = 0
  if (!pb) return
  pb.visible = false
  if (pb.userData.was) (pb.userData.was as Was).on = false
}

/** how high something of the shop's is in their own frame, `up` over its middle (its own units) */
const heightOf = (m: THREE.Object3D, up: number) => P.set(0, up, 0).applyMatrix4(AT.multiplyMatrices(OWN, m.matrixWorld)).y
/** the bowl up to `y` at least, so far (0..1) */
const lift = (y: number, k: number) => { if (k > 0) F.y += Math.max(0, y - F.y) * soft(k) }

/** a frame of the bowl (`pb`, drawn in the bar's frame), `t` s into what they're at, `gone` of the way's `len` (the bar's units); how high the sink's top is there (NaN: none).
 * Their two hands' places into `right` and `left` (their own frame, the right one at -x); false, and the bowl put away, if they're not at it. `o`: their walker, where they stand */
export function riceBowlGoes(o: THREE.Object3D, bar: THREE.Object3D, pb: THREE.Object3D, phase: string, t: number, gone: number, len: number, sinkTop: () => number,
  mark: (name: string) => THREE.Object3D | null | undefined, right: THREE.Vector3, left: THREE.Vector3): boolean {
  const was = (pb.userData.was ??= { on: false, his: 0 }) as Was
  if (WAY.has(phase)) { if (!was.on) { was.on = true; was.his = o.getObjectByName('BossHandR') ? 1 : 0 } } else if (phase !== 'home' && phase !== 'settle') was.on = false
  if (phase === 'settle' && t > KEPT.after) was.on = false
  pb.visible = was.on
  POT_LID.v = 0
  if (!was.on) return false
  const his = was.his, near = (len - gone) / SERVER_SPEED, clear = CLEAR + HIS.clear * his
  o.updateWorldMatrix(true, false)
  OWN.copy(o.matrixWorld).invert()
  // ---- before them, as they go: up from under their table and down there again; over the cooker's counter as they go by it, the sack's rim, the sink's top, the pot's rim
  F.set(0, CARRY.y - UNDER * keptAt(phase as RicePhase, t, near), CARRY.z + HIS.out * his)
  const top = phase === 'toSink' || phase === 'wash' || phase === 'toKama' ? sinkTop() : NaN, load = phase === 'load', home = phase === 'home'
  const sack = phase === 'toSack' || phase === 'scoopRaw' || phase === 'toSink' ? mark('RiceSackOpenSet') : null
  const pot = phase === 'scoopRaw' || phase === 'toSink' || phase === 'wash' ? null : mark('cooker-top')
  const upTo = (LIFT.up - (len - gone - LIFT.end)) / LIFT.up
  let rim = 0, tip = 0, full = phase === 'toSack' ? 0 : 1, grip = 0, off = 0, facing = 0, lid: THREE.Object3D | null | undefined = null
  if (pot) {
    pot.updateWorldMatrix(true, false)
    W.setFromMatrixPosition(pot.matrixWorld).applyMatrix4(OWN)
    rim = heightOf(pot, POT.rim) + POT.up + HIS.clear * his
    lift(heightOf(pot, COUNTER.top) + clear, (COUNTER.off - Math.hypot(W.x, W.z)) / (COUNTER.off - COUNTER.by))
    if (phase !== 'toSack') lift(rim, phase === 'toKama' ? upTo : load ? 1 : home ? 1 - gone / 0.6 : 0)
  }
  if (sack) {
    sack.updateWorldMatrix(true, false)
    lift(heightOf(sack, SACK.rim) + clear, phase === 'toSack' ? upTo : phase === 'scoopRaw' ? 1 : 1 - (gone - 0.1) / 0.5)
  }
  if (Number.isFinite(top)) {
    lift(P.set(0, top, 0).applyMatrix4(AT.multiplyMatrices(OWN, bar.matrixWorld)).y + clear, phase === 'toSink' ? upTo : phase === 'wash' ? 1 : (LIFT.down - (gone - LIFT.hold)) / LIFT.down)
  }
  F.z += HIS.over * his * soft((F.y - CARRY.y) / 0.12)
  AXIS.set(1, 0, 0)
  // ---- at the sack: out over the rice, cut into it, up out of it full
  if (phase === 'scoopRaw' && sack) {
    const n = scoopAt(t, NOW), high = F.y
    off = grip = n.open; full = n.full; tip = CUT * n.tip
    P.copy(SACK.spot).applyMatrix4(AT.multiplyMatrices(OWN, sack.matrixWorld))
    P.z -= PUSH * (1 - n.full)
    F.lerp(P, n.over)
    F.y = high + (P.y - high) * n.down
  }
  // ---- at the sink: down in its basin, swirled in the water: a round of it as the body goes round over it (game/staff/platerActs)
  const basin = phase === 'wash' ? mark('SinkBasinFloor') : null
  if (basin) {
    const n = dipAt(t, WASH_S, WET), r = 0.02 * GRILL_SCALE
    basin.getWorldPosition(W)
    W.x += Math.sin(t * 9) * r; W.z += Math.cos(t * 9) * r; W.y += 0.01 * GRILL_SCALE
    W.applyMatrix4(OWN)
    F.x += (W.x - F.x) * n.out; F.z += (W.z - F.z) * n.out; F.y += (W.y - F.y) * n.down
  }
  // ---- at the cooker: to its side as they come round to face it, over its mouth and tipped in once the lid's up, back before them as they turn away
  if (pot && phase !== 'toSack') {
    const n = pourAt(phase === 'toKama' ? -near : load ? t : home ? POUR.s + t : 9, TIPPED), z = POT.z + HIS.pot * his
    const e = soft(phase === 'toKama' ? 1 - near / 0.34 : load ? 1 : home ? 1 - gone / 0.6 : 0)
    if (phase !== 'toKama') full = n.full
    F.x += (POT.side + HIS.side * his - F.x) * e
    F.z += (z - F.z) * e
    // (the lid and its mouth reached for only once they're turned to them; the bowl up out of the lid's way as the other hand goes for it)
    facing = soft((W.z / Math.max(1e-6, Math.hypot(W.x, W.z)) - 0.8) / 0.17)
    F.y += POT.clear * n.knob
    if (n.over > 0) {
      P.set(W.x - POT.right, rim + POT.over, Math.max(W.z - POT.short, z))
      F.lerp(P, n.over * facing)
      AXIS.set(W.z - F.z, 0, -(W.x - F.x)).normalize()
    }
    tip = POT.tip * n.tip * facing
    off = n.knob
    POT_LID.v = n.lid * facing
    if (off > 0) lid = mark('DenkiLid')
  }
  // ---- the bowl there, the rice in it as full as it is
  pb.position.copy(F).applyMatrix4(AT.copy(bar.matrixWorld).invert().multiply(o.matrixWorld))
  Q.setFromAxisAngle(AXIS, tip)
  pb.quaternion.copy(o.quaternion).multiply(Q)
  const rice = (pb.userData.rice ??= pb.getObjectByName('bowl-rice')) as THREE.Object3D | undefined
  if (rice) {
    // (made to fill the bowl across, as high up it as it's drawn in it (heldRice): lower down, less of it, as wide as the bowl is there)
    const high = (rice.userData.high ??= rice.position.y) as number, y = high * (0.45 + 0.55 * full)
    rice.position.y = y
    rice.scale.setScalar(full > 0.02 ? wideAt(y) / wideAt(high) : 0.0001)
  }
  // ---- their hands: on its sides; the right one over onto its rim to cut into the rice with, the left off it to the sack's rim, or the lid's knob
  right.set(-SIDE.x, SIDE.y, SIDE.z)
  if (grip > 0) right.lerp(BRIM, grip)
  right.applyQuaternion(Q).add(F)
  left.copy(SIDE).applyQuaternion(Q).add(F)
  if (off > 0 && (sack || lid)) {
    if (sack) {
      AT.multiplyMatrices(OWN, sack.matrixWorld)
      P.copy(SACK.hold).applyMatrix4(AT); W.copy(SACK.hold); W.z = -W.z; W.applyMatrix4(AT)
      if (W.x > P.x) P.copy(W)
      P.y += PALM + HIS.palm * his
    } else {
      lid!.updateWorldMatrix(true, false)
      P.copy(POT.knob)
      P.y += HIS.palm * his
      P.applyMatrix4(AT.multiplyMatrices(OWN, lid!.matrixWorld))
      // (out before them on its way to it, till they're turned to it; up over the pot's rim on its way there and back)
      P.x += (POT.ready.x - P.x) * (1 - facing)
      P.z += (POT.z + HIS.pot * his + POT.ready.z - P.z) * (1 - facing)
      left.y += 0.05 * Math.sin(Math.PI * off)
    }
    left.lerp(P, off)
  }
  return true
}
