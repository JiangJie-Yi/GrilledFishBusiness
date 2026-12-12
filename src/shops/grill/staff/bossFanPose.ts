/**
 * (item 1561, the owner's 「扇子請配在老闆腰間，有時會放在桌上」) where the owner's uchiwa is drawn, and his right hand with it, as game/staff/
 * bossFan has it: tucked in at his waist, in his hand at the fire, stood in its holder on the cook table (Decor's Fan), and on its way
 * between them. All in his model's own frame (the glb's: +z his front, his right hand, BossHandR, at +x; the node his fan's drawn on,
 * BossFan, at its grip, its paper up its +y, its face (the crest) out along its +z: scene/uchiwa's uchiwaInHand). Nothing made a frame.
 */
import * as THREE from 'three'
import { FAN_MOVES, type FanBeat, type FanMoveKind, type FanPlace } from '@/game/staff/bossFan'

const DEG = Math.PI / 180
/**
 * At his waist: on his right hand's side and round toward his back (`turn` from his front, 140°: the front-oblique band his hands swing
 * through as he walks and runs, 65° to 115°, kept clear), its handle down behind his apron's cord (painted on his body at 0.291 up), its
 * paper up against his side and leant in with it (`lean`, his body narrowing up from its widest at 0.298), its top rolled a little toward
 * his spine (`roll`: the paper's lower front corner up out of the way of his hand swinging back as he runs), its face (the crest) out.
 * The grip `grip` up and `out` from his middle: its handle's top, where the paper starts, 4 to 6 mm off his body where it's widest (the
 * paper flat on a round body: 8 to 17 mm off it up its middle, its back edge 8 cm off his back), its paper from 0.31 to 0.557 up (his head
 * from 0.551, the back of his hair from 0.662). Measured on the glb's own vertices (offline, tests' p1561/tuck2.mjs): his right mitt, grown
 * as drawn (HAND_BIG), 10.5 cm from it at the back of a walk's swing, 4.2 cm running, 13 cm through his stretch
 */
export const FAN_WAIST = { turn: 140 * DEG, grip: 0.2, out: 0.2865, lean: 8 * DEG, roll: 10 * DEG }
/** the fan's node at his waist: where (his frame) and turned how */
export const WAIST_P = new THREE.Vector3(), WAIST_Q = new THREE.Quaternion()
{
  const T = FAN_WAIST.turn, B = FAN_WAIST.lean, G = FAN_WAIST.roll
  const u = new THREE.Vector3(Math.sin(T), 0, Math.cos(T)), t = new THREE.Vector3(Math.cos(T), 0, -Math.sin(T))
  const y = new THREE.Vector3(-u.x * Math.sin(B), Math.cos(B), -u.z * Math.sin(B)), z = new THREE.Vector3(u.x * Math.cos(B), Math.sin(B), u.z * Math.cos(B))
  const x = new THREE.Vector3().crossVectors(y, z)
  // (its top rolled round its face's normal toward his back: `t`, the way round him toward his spine)
  y.multiplyScalar(Math.cos(G)).addScaledVector(x, (x.dot(t) > 0 ? 1 : -1) * Math.sin(G)).normalize()
  x.crossVectors(y, z).normalize()
  WAIST_Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
  WAIST_P.copy(u).multiplyScalar(FAN_WAIST.out).setY(FAN_WAIST.grip)
}
/**
 * Where his hand's middle is (REST.R moved by BossHandR's place) from the fan's grip, held there: at the fire, as it always was (2 cm behind
 * it, his frame's, Boss's fan pose); at his waist, its handle taken from outside (`waist`, the fan's own frame: out past its face, a little
 * down its handle; his mitt clear of his side); stood in its holder, its handle above the tube's mouth from his side of it (`holder`: up
 * its handle; across, the side he's on)
 */
export const HAND_ON = { hand: new THREE.Vector3(0, 0, -0.02), waist: new THREE.Vector3(0, -0.012, 0.058), holder: new THREE.Vector3(0, 0.07, 0.05) }
/** how far it's drawn out along its handle (its own +y, his frame's units) before it's carried, and pushed in along it at the end: out of his
 * cord (its handle hangs 0.17 below where the paper starts; drawn out this far, the rest comes out as it's swung up) and out of its holder's
 * tube (its handle 8 cm down it: 0.05 in his units) */
export const FAN_OUT = { waist: 0.1, holder: 0.09 }
/** the way it's carried between two places bowed out: round his right side, between his waist and anywhere (`side`, out to his right; a
 * little up, `lift`), over what's between, between its holder and his hand (`over`) */
const BOW = { side: 0.3, lift: 0.08, over: 0.12 }

/** a pose of the fan's node: where, turned how, how big */
export type FanPose = { p: THREE.Vector3; q: THREE.Quaternion; s: number }
export const fanPoseOf = (): FanPose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 })
/** what a frame's moves are drawn from: the fan at the fire in his hand as his act has it (`hand`), its holder's pose (his frame, `holder`),
 * his hand's middle as his act has it (`own`, his frame), and his middle (`me`), for which side of the holder he takes it from */
export type FanFrom = { hand: FanPose; holder: FanPose; own: THREE.Vector3; me: THREE.Vector3 }

/** scratch */
const S = fanPoseOf(), E = fanPoseOf(), SO = fanPoseOf(), EO = fanPoseOf(), V = new THREE.Vector3(), W = new THREE.Vector3(), C = new THREE.Vector3()
const GS = new THREE.Vector3(), GE = new THREE.Vector3()
/** gripOf's own scratch (its answer often goes into the others) */
const GV = new THREE.Vector3(), GW = new THREE.Vector3()
const place = (at: FanPlace, f: FanFrom, out: FanPose) => {
  if (at === 'hand') { out.p.copy(f.hand.p); out.q.copy(f.hand.q); out.s = f.hand.s }
  else if (at === 'waist') { out.p.copy(WAIST_P); out.q.copy(WAIST_Q); out.s = 1 }
  else { out.p.copy(f.holder.p); out.q.copy(f.holder.q); out.s = f.holder.s }
  return out
}
/** drawn out of where it's kept, along its handle */
const outOf = (at: FanPlace, base: FanPose, out: FanPose) => {
  out.q.copy(base.q); out.s = base.s
  out.p.copy(base.p)
  if (at !== 'hand') out.p.add(V.set(0, FAN_OUT[at] * base.s, 0).applyQuaternion(base.q))
  return out
}
/** his hand's middle from the grip, held at `at` with the fan as `pose` is (his frame) */
const gripOf = (at: FanPlace, pose: FanPose, f: FanFrom, out: THREE.Vector3) => {
  if (at === 'hand') return out.copy(HAND_ON.hand)
  if (at === 'waist') return out.copy(HAND_ON.waist).applyQuaternion(pose.q)
  // (from his side of it: across it toward his middle)
  const z = GW.set(0, 0, 1).applyQuaternion(pose.q).dot(GV.copy(f.me).sub(pose.p)) >= 0 ? 1 : -1
  return out.set(HAND_ON.holder.x, HAND_ON.holder.y, HAND_ON.holder.z * z).multiplyScalar(pose.s).applyQuaternion(pose.q)
}

/** the fan where it's kept or held, no move under way: its pose into `fan` */
export function fanRest(at: FanPlace, f: FanFrom, fan: FanPose) {
  return place(at, f, fan)
}

/**
 * Mid-move (`beat`, game/staff/bossFan's fanBeat): the fan's pose into `fan`, his hand's middle into `hand` (his frame): out to it from his
 * own pose, taken, drawn out along its handle, carried bowed round his side or over the table (past his hand a moment as it's drawn), in
 * along its handle (past home and back), a beat on it, and back to his own pose
 */
export function fanMoving(kind: FanMoveKind, beat: FanBeat, f: FanFrom, fan: FanPose, hand: THREE.Vector3) {
  const mv = FAN_MOVES[kind]
  place(mv.from, f, S); place(mv.to, f, E)
  outOf(mv.from, S, SO); outOf(mv.to, E, EO)
  gripOf(mv.from, SO, f, GS); gripOf(mv.to, EO, f, GE)
  const c = Math.min(1, Math.max(0, beat.carry))
  if (beat.in > 0) {
    // (in along its handle where it's going: past home a moment (beat.in over 1) and back)
    fan.q.copy(E.q); fan.s = E.s
    fan.p.lerpVectors(EO.p, E.p, beat.in)
  } else if (beat.carry > 0 || mv.from === 'hand') {
    // (bowed round his right side between his waist and anywhere, over the table between its holder and his hand: a curve through a
    // point out from the straight way's middle; past its end a moment (carry over 1) as it's drawn into his hand)
    C.lerpVectors(SO.p, EO.p, 0.5)
    if (mv.from === 'waist' || mv.to === 'waist') C.set(Math.max(SO.p.x, EO.p.x) + BOW.side, C.y + BOW.lift, C.z)
    else C.y += BOW.over
    const k = beat.carry, a = (1 - k) * (1 - k), b = 2 * k * (1 - k), d = k * k
    fan.p.set(SO.p.x * a + C.x * b + EO.p.x * d, SO.p.y * a + C.y * b + EO.p.y * d, SO.p.z * a + C.z * b + EO.p.z * d)
    fan.q.slerpQuaternions(SO.q, EO.q, c)
    fan.s = SO.s + (EO.s - SO.s) * c
  } else {
    // (out along its handle, or still where it was as his hand comes to it)
    fan.q.copy(S.q); fan.s = S.s
    fan.p.lerpVectors(S.p, SO.p, beat.out)
  }
  // ---- his hand: out to it, on it while it's held, a beat on it where it's put, back
  if (beat.reach < 1) hand.copy(f.own).lerp(V.copy(S.p).add(gripOf(mv.from, S, f, W)), beat.reach)
  else if (beat.held) hand.copy(fan.p).add(V.lerpVectors(GS, GE, c))
  else {
    hand.copy(E.p).add(gripOf(mv.to, E, f, W))
    if (beat.back > 0) hand.lerp(f.own, beat.back)
  }
  return fan
}

/** (scratch) */
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3()
/** the held fan's shape (scene/uchiwa's uchiwaInHand: its grip at its node, 0.97 the size it stands in its holder at, stood up off the
 * glb's lie) undone: the node that draws it where the stood one is (Decor's Fan group, drawn at 1.6) is that one's matrix times this */
const HELD_INV = new THREE.Matrix4().makeTranslation(0, 0.97 * 0.235, 0).multiply(new THREE.Matrix4().makeScale(0.97, 0.97, 0.97))
  .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).invert()
/**
 * The pose (in `frame`, his fan node's parent) his fan's node takes to be drawn just where the one stood in its holder is (`stood`, Decor's
 * Fan's group): the moment it's taken up or let go, one's hidden and the other shown where it was, no jump. Into `out`
 */
export function holderPose(stood: THREE.Object3D, frame: THREE.Object3D, out: FanPose) {
  stood.updateWorldMatrix(true, false)
  frame.updateWorldMatrix(true, false)
  M.multiplyMatrices(stood.matrixWorld, HELD_INV)
  M2.copy(frame.matrixWorld).invert().multiply(M)
  M2.decompose(P, Q, SC)
  out.p.copy(P); out.q.copy(Q); out.s = (SC.x + SC.y + SC.z) / 3
  return out
}
