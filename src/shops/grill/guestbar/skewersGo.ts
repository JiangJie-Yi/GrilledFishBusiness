// The used skewers in someone's hands (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」), the third cook's, a server's, or the owner's serving by himself: taken by their
// handles out of the used ones' bucket with the hand on its outer side, the other on the edge of the table it hangs from; carried in both before their chest, their
// points out, higher than the tables they go by; up level over the sink's top, rubbed down under the tap, and let down into the clean ones' the way they came out. When each comes is game/staff/skewerBunch's; here where they are this frame,
// worked out in their own frame from where they stand and where the buckets are, the hands on them. The very rods of the buckets (kitchen/SkewerStore), as sooty till
// they're washed. Nothing's made a frame.
import * as THREE from 'three'
import { SKEWER_WASH_S } from '@/game/kitchen/skewers'
import { SCRUB_ROUNDS } from '@/game/staff/crewActs'
import { BUNCH, bunchAt, newBunch, newRinse, rinseAt, type BunchPhase } from '@/game/staff/skewerBunch'
import { GRILL_SCALE, SKEWERS } from '@/shops/grill/bar'
import { SOOTY, STEEL } from '@/shops/grill/kitchen/skewerRods'
import { SKEWER_SCALE } from '@/shops/grill/roasting/barPlaces'
import { SERVER_SPEED } from './walking'

/** at most this many drawn of those in hand */
export const MOST = 12
/** how far up the rods from their own middle the hand has them, just under their fish */
export const GRIP = 0.066
/** in the buckets' own units (their foot's middle, +z out from the table): how high in one the rods stand (their own middle); up till their points are clear of its rim; the
 * other hand's place on the table's edge over it */
const STANDS = 0.11, RISE = 0.145, EDGE = new THREE.Vector3(0, 0.277, -0.105)
/** in their own units: the grip as they go with them, and how far the rods lean (radians: their points out before them, a little down), all of them over the cook table's top (0.484),
 * whichever way round they turn by it; stood upright before them, just off a bucket; how far
 * to each side of the rods the hands are in both, and the one alone, round them from their outer side and a little from beyond; over the sink's top, and further out then, their
 * chin down over it */
const ARMS = new THREE.Vector3(0, 0.56, 0.395), LEAN = 1.3, STOOD = new THREE.Vector3(0, 0.6, 0.33), ROUND = 0.072, ALONE = { x: 0.05, z: 0.04 }, OVER_TOP = 0.1, OVER_OUT = 0.035
/** under the tap (its stream 0.67 out before them, its mouth 0.2 over the sink's top): the grip from that top up, how far out and to the hand at -x that has it, the rods' points
 * a little down; the other hand on them from so far along to so far, its middle that far over them and to its own side; how high the shake of them has them after */
const TAP = { x: -0.012, y: 0.078, z: 0.5, lean: 1.36, held: 0.036, from: 0.115, to: 0.19, over: 0.044, side: 0.028, shake: 0.05 }
/** the owner's, serving with nobody hired: his face comes that much further out than theirs, and more by the sink's top, and as he goes up to a bucket with them stood upright;
 * his hands bigger, held that much higher over the table, and round the rods; a little lower under the tap, his hand on them clear of its mouth */
const HIS = { up: 0.03, out: 0.085, over: 0.03, stood: 0.06, round: 0.013, low: 0.018 }
/** what's carried by a counter lifted over its top (the bar's units, along the way): over the last `up` of the way there, let down over the first `down` of the way from it, all
 * the way up `end` before they're there and `hold` past it; how long the bunch and the other hand are changing over as one thing's done and the next begun (s) */
export const LIFT = { up: 1.1, end: 0.25, hold: 0.25, down: 1.6 }
const CHANGE_S = 0.3

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const OWN = new THREE.Matrix4(), AT = new THREE.Matrix4(), F = new THREE.Vector3(), P = new THREE.Vector3(), ONE = new THREE.Vector3(), OTHER = new THREE.Vector3(), X_AXIS = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion()
const NOW = newBunch(), WET = newRinse()
/** where the bunch and the other hand were last (their own frame), what they're changing over from, which hand has it alone (1 the one at +x), and whether it's the owner's (1) */
type Was = { phase: BunchPhase | null; at: THREE.Vector3; other: THREE.Vector3; from: THREE.Vector3; fromOther: THREE.Vector3; k: number; side: 1 | -1; his: 0 | 1 }
const newWas = (): Was => ({ phase: null, at: new THREE.Vector3(), other: new THREE.Vector3(), from: new THREE.Vector3(), fromOther: new THREE.Vector3(), k: 1, side: 1, his: 0 })

/** a frame of the bunch (`mesh`, drawn in the bar's frame), `t` s into what they're at, `gone` of the way's `len` (the bar's units); `top`: the sink's top's height there (NaN: none).
 * Their two hands' places into `right` and `left` (their own frame, the right one at -x), if they're told any. `o`: their walker, stood where they are; its body's told how far
 * on in the washing it is */
export function skewersGo(o: THREE.Object3D, bar: THREE.Object3D, mesh: THREE.InstancedMesh, phase: BunchPhase, t: number, gone: number, len: number, top: number,
  mark: (name: string) => THREE.Object3D | null | undefined, dt: number, right: THREE.Vector3, left: THREE.Vector3): boolean {
  const was = (mesh.userData.was ??= newWas()) as Was
  const n = bunchAt(phase, t, (len - gone) / SERVER_SPEED, NOW), washing = phase === 'wash'
  o.updateWorldMatrix(true, false)
  OWN.copy(o.matrixWorld).invert()
  let lean = 0, told = n.told
  if (was.phase !== phase) was.his = o.getObjectByName('BossHandR') ? 1 : 0
  const his = was.his, round = ROUND + HIS.round * his
  const b = phase === 'toTray' || phase === 'take' ? mark('skewer-tray') : phase === 'put' ? mark('skewer-holder') : null
  // (before them as they go; level, up over the sink's top, by it)
  const over = !Number.isFinite(top) ? 0 : washing ? 1 : phase === 'toSink' ? soft((LIFT.up - (len - gone - LIFT.end)) / LIFT.up) : phase === 'toHolder' ? soft((LIFT.down - (gone - LIFT.hold)) / LIFT.down) : 0
  F.lerpVectors(ARMS, STOOD, n.stood)
  // (out from their face by the time it's up by it)
  F.y += HIS.up * (1 - n.stood) * his
  F.z += (HIS.out + HIS.stood * n.stood) * his + (OVER_OUT + HIS.over * his) * soft(over * 4)
  lean = (LEAN + (Math.PI / 2 - LEAN) * over) * n.level
  let deck = 0
  if (over > 0) {
    AT.multiplyMatrices(OWN, bar.matrixWorld)
    deck = P.set(0, top, 0).applyMatrix4(AT).y
    F.y += Math.max(0, deck + OVER_TOP - F.y) * over
  }
  if (b) {
    AT.multiplyMatrices(OWN, b.matrixWorld)
    F.lerp(P.set(0, STANDS + GRIP + RISE * n.up, 0).applyMatrix4(AT), n.at)
    // (the hand on the bucket's outer side has them: the other's in the table's front there)
    if (was.phase !== phase) was.side = AT.elements[8] >= 0 ? 1 : -1
    OTHER.copy(EDGE).applyMatrix4(AT)
    // (out to it only once they've turned to it)
    if (!n.held && F.z < 0.5 * Math.hypot(F.x, F.z)) told = false
  }
  if (was.phase !== phase) {
    // (to the tap and from it out of the very hold they go with: eased from where they were, they went down with them off the step, into the sink's top)
    was.k = was.phase && (phase === 'toSink' || phase === 'put') ? 0 : 1
    was.from.copy(was.at); was.fromOther.copy(was.other)
    was.phase = phase
  }
  const e = soft((was.k = Math.min(1, was.k + dt / (phase === 'put' ? BUNCH.over : CHANGE_S))))
  if (e < 1 && phase !== 'put') F.lerpVectors(was.from, F, e)
  if (washing) {
    // (out under the tap from there and in again: the grip in the hand at -x, the other to and fro along the rods; their back and their head with it)
    const w = rinseAt(t, WET), k = w.at, s = TAP.from + (TAP.to - TAP.from) * w.along
    right.set(F.x - round, F.y, F.z); left.set(F.x + round, F.y, F.z)
    F.lerp(P.set(TAP.x, deck + TAP.y - HIS.low * his, TAP.z), k)
    lean += (TAP.lean - lean) * k
    F.y += TAP.shake * w.shake
    right.lerp(P.set(F.x - TAP.held, F.y, F.z), k); right.y = F.y
    // (down before it's out under the tap's mouth, and up only in from it again)
    const y = left.y, low = Math.min(1, k * 1.8)
    left.lerp(P.set(F.x + TAP.side, 0, F.z + Math.sin(lean) * s), k)
    left.y = y + (F.y - Math.cos(lean) * s + TAP.over - y) * low + TAP.shake * w.shake * (1 - low)
    was.other.copy(was.side > 0 ? right : left)
    o.userData.scrub = w.rounds / SCRUB_ROUNDS
  }
  was.at.copy(F)
  if (!washing) {
    if (!b) OTHER.set(F.x - was.side * round, F.y, F.z)
    if (e < 1) OTHER.lerpVectors(was.fromOther, OTHER, e)
    was.other.copy(OTHER)
    ONE.set(F.x + was.side * (round + (ALONE.x - round) * n.stood), F.y, F.z + ALONE.z * n.stood)
    right.copy(was.side > 0 ? OTHER : ONE)
    left.copy(was.side > 0 ? ONE : OTHER)
  }
  mesh.visible = n.held
  if (n.held) {
    mesh.count = Math.min(MOST, Math.max(1, SKEWERS.s.carrying))
    mesh.material = phase === 'toHolder' || phase === 'put' || (washing && t > SKEWER_WASH_S / 2) ? STEEL : SOOTY
    mesh.position.copy(F).applyMatrix4(AT.copy(bar.matrixWorld).invert().multiply(o.matrixWorld))
    mesh.quaternion.copy(o.quaternion).multiply(Q.setFromAxisAngle(X_AXIS, -lean))
    // (as loose as they stand in the bucket till the hand's closed on them, and as it opens)
    const loose = phase === 'take' ? 1 - soft((t - BUNCH.grip) / 0.1) : phase === 'put' ? soft((t - BUNCH.down + 0.1) / 0.1) : 0, s = SKEWER_SCALE / GRILL_SCALE
    mesh.scale.set(s * (1 + 0.3 * loose), s, s * (1 + 0.3 * loose))
  }
  return told
}
