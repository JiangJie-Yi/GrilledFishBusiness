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
 * cord (its handle hangs 0.17 below where the paper starts; drawn out this far, the rest comes out as it's swung out), and away from his
 * side as it comes (`side`, flat, out from his middle: drawn straight up, its paper's top came to 0.657 up behind him, the back of his hair
 * from 0.662); out of its holder's tube (its handle 8 cm down it: 0.05 in his units) */
export const FAN_OUT = { waist: 0.06, holder: 0.09, side: 0.06 }
/**
 * The way it's carried. Between his waist and anywhere: straight up behind his right shoulder first, then over beside his head and down in
 * front of him, clear of his head (his frame's widest thing: 0.285 to either side, from 0.55 up; his right ear to 0.295 out, 0.77 to 0.82
 * up) and of everything beside him at his fire. Beside him, his cook table's chopping board, 0.40 to 0.435 up, from 0.41 out (0.44 by his
 * hip, its corner rounded); the skewers' box behind it from 0.41 out, its skewers to 0.40 up; before him the hearth's rim, its top 0.53 up
 * from 0.64 out, the order printer from 0.56 out; over 0.62 up there's nothing but his head (item 1561's dump of what stands about him,
 * tests/e2e/_fan1561f.mjs; drawn out to 0.62 beside his hip, the fan and his mitt went through the chopping board, the order printer and the
 * hearth's rim). So: up from where it's drawn (`side`: this far out, this much up and forward of it), and into where it's going from
 * `toHand` (beside and behind the fan as he fans, high: down onto it from over his shoulder; nearer, 0.3 out and 0.2 beside it, its paper
 * turning over brushed his ear) or `toHolder` (above and behind its holder's tube: into it from above). Its paper turned flat to his side on
 * the way up (`SIDE_Q`: its face out to his right, its top up), and from there to how it's held where it's going.
 * Between its holder and his hand, over the rack in a bow (`over` up).
 */
export const PATH = { side: new THREE.Vector3(0.33, 0.55, 0), toHand: new THREE.Vector3(0.26, 0.12, -0.35), toHolder: new THREE.Vector3(0.05, 0.25, -0.15), over: 0.12 }
/**
 * The most he's leant while his fan's on its way (drawn, tucked, put down, taken up): as far as he leans fanning or skewering (0.11, 0.14).
 * Its ways are in his frame, so leant further they're lower and further out before him: reaching for a piece the moment he'd done fanning
 * (the kitchen's carry, leant 0.27 at the most as it's eased), his mitt went into the seasonings' ledge on its way to the fan's holder
 */
export const FAN_LEAN = 0.14
const SIDE_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0))

/** a pose of the fan's node: where, turned how, how big */
export type FanPose = { p: THREE.Vector3; q: THREE.Quaternion; s: number }
export const fanPoseOf = (): FanPose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 })
/** what a frame's moves are drawn from: the fan at the fire in his hand as his act has it (`hand`), its holder's pose (his frame, `holder`),
 * his hand's middle as his act has it (`own`, his frame: back to it after), where it was drawn as the move began (`start`: out to the fan
 * from there, not from where his next act's hand has jumped to (at his fire, over the rack, at once)), and his middle (`me`), for which
 * side of the holder he takes it from */
export type FanFrom = { hand: FanPose; holder: FanPose; own: THREE.Vector3; start: THREE.Vector3; me: THREE.Vector3 }

/** scratch */
const S = fanPoseOf(), E = fanPoseOf(), SO = fanPoseOf(), EO = fanPoseOf(), V = new THREE.Vector3(), W = new THREE.Vector3(), C = new THREE.Vector3()
const GS = new THREE.Vector3(), GE = new THREE.Vector3(), C2 = new THREE.Vector3()
/** gripOf's own scratch (its answer often goes into the others) */
const GV = new THREE.Vector3(), GW = new THREE.Vector3(), GQ = new THREE.Quaternion()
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
  if (at === 'waist') out.p.add(V.set(base.p.x, 0, base.p.z).normalize().multiplyScalar(FAN_OUT.side))
  return out
}
/** his hand's middle from the grip in the fan's own frame (turned with it), held at `at` with the fan as `pose` is */
const gripLocal = (at: FanPlace, pose: FanPose, f: FanFrom, out: THREE.Vector3) => {
  if (at === 'hand') return out.copy(HAND_ON.hand).applyQuaternion(GQ.copy(pose.q).invert())
  if (at === 'waist') return out.copy(HAND_ON.waist)
  // (from his side of it: across it toward his middle)
  const z = GW.set(0, 0, 1).applyQuaternion(pose.q).dot(GV.copy(f.me).sub(pose.p)) >= 0 ? 1 : -1
  return out.set(HAND_ON.holder.x, HAND_ON.holder.y, HAND_ON.holder.z * z).multiplyScalar(pose.s)
}
/** the same in his frame */
const gripOf = (at: FanPlace, pose: FanPose, f: FanFrom, out: THREE.Vector3) => gripLocal(at, pose, f, out).applyQuaternion(pose.q)

/** eased both ways (bossFan's) */
const smooth = (k: number) => k * k * (3 - 2 * k)
/** a point `k` of the way along a curve from `a` to `d` drawn toward `b` and then `c`, into `out` (past its end a little, k over 1, along
 * its way in) */
function curve(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, k: number, out: THREE.Vector3) {
  const j = 1 - k, wa = j * j * j, wb = 3 * j * j * k, wc = 3 * j * k * k, wd = k * k * k
  return out.set(a.x * wa + b.x * wb + c.x * wc + d.x * wd, a.y * wa + b.y * wb + c.y * wc + d.y * wd, a.z * wa + b.z * wb + c.z * wc + d.z * wd)
}

/** how a hand goes round him (roundTo): out a little more half way round (`bulge`, a straight way from his front to his back cut into his
 * side, his mitt 3.7 cm into it), and up a little on the way round (`lift`); down to the lower end only once `late` of the way round, or up
 * from it first, the same, and the further round it goes the later (`lateRound`, round 100° or more: beside him, past his hip, is his cook
 * table's chopping board, from 0.41 out, 0.40 to 0.435 up, and his mitt's 0.066 under his hand's middle and out past it; going round from
 * the fire to his waist, down from a third of the way, his mitt went over its edge into it); and out from him, up to somewhere further out,
 * only once it's up (`wide`, of the way: from his side, hanging, up to the fan in its holder, his mitt went into the cook table's side as
 * it came up and out together), or in to him first on its way down from there */
export const ROUND = { bulge: 0.015, lift: 0.05, late: 0.3, lateRound: 0.55, wide: 0.45 }
/** `k` of the way from `a` to `b` round his middle (his frame's up through it), not across: how far round and out eased along together;
 * kept up at the higher end's height (and a little over, ROUND) till it's most of the way round and down to the lower's late, as a hand's
 * drawn back from a table before it goes down to his waist (down with the rest of it, his hand went in under the cook table's edge before
 * him, and through the chopping board beside him); up from the lower end first and round after, the other way; low, kept in to him */
function roundTo(a: THREE.Vector3, b: THREE.Vector3, k: number, out: THREE.Vector3) {
  const ta = Math.atan2(a.x, a.z), ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z)
  let d = Math.atan2(b.x, b.z) - ta
  if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI
  // (round 40° or less, `late`; 100° or more, `lateRound`)
  const L = ROUND.late + (ROUND.lateRound - ROUND.late) * Math.min(1, Math.max(0, (Math.abs(d) - 40 * DEG) / (60 * DEG)))
  const Wd = ROUND.wide, down = b.y < a.y
  const v = down ? smooth(Math.max(0, (k - L) / (1 - L))) : smooth(Math.min(1, k / (1 - L)))
  const w = rb > ra && !down ? smooth(Math.max(0, (k - Wd) / (1 - Wd))) : rb < ra && down ? smooth(Math.min(1, k / (1 - Wd))) : k
  const t = ta + d * k, r = ra + (rb - ra) * w + ROUND.bulge * Math.sin(Math.PI * k)
  return out.set(r * Math.sin(t), a.y + (b.y - a.y) * v + ROUND.lift * Math.sin(Math.PI * k), r * Math.cos(t))
}

/** the fan where it's kept or held, no move under way: its pose into `fan` */
export function fanRest(at: FanPlace, f: FanFrom, fan: FanPose) {
  return place(at, f, fan)
}

/**
 * Mid-move (`beat`, game/staff/bossFan's fanBeat): the fan's pose into `fan`, his hand's middle into `hand` (his frame): out to it from
 * where his hand was as the move began, taken, drawn out along its handle, carried round his side or over the rack (PATH; past his hand a
 * moment as it's drawn), in along its handle (past home and back), a beat on it, and back to his own pose
 */
export function fanMoving(kind: FanMoveKind, beat: FanBeat, f: FanFrom, fan: FanPose, hand: THREE.Vector3) {
  const mv = FAN_MOVES[kind]
  place(mv.from, f, S); place(mv.to, f, E)
  outOf(mv.from, S, SO); outOf(mv.to, E, EO)
  gripLocal(mv.from, SO, f, GS); gripLocal(mv.to, EO, f, GE)
  const c = Math.min(1, Math.max(0, beat.carry))
  if (beat.in > 0) {
    // (in along its handle where it's going: past home a moment (beat.in over 1) and back, pressed down along its handle only, not on into
    // his side)
    fan.q.copy(E.q); fan.s = E.s
    fan.p.lerpVectors(EO.p, E.p, Math.min(1, beat.in))
    if (beat.in > 1 && mv.to !== 'hand') fan.p.add(V.set(0, -(beat.in - 1) * FAN_OUT[mv.to] * E.s, 0).applyQuaternion(E.q))
  } else if (beat.carry > 0 || mv.from === 'hand') {
    // (past its end a moment (carry over 1) as it's drawn into his hand)
    const k = beat.carry
    if (mv.from === 'waist' || mv.to === 'waist') {
      // (round his right side (PATH): beside his hip at the waist's end, the other end's own way in at the other; its paper turned flat to his
      // side half way, and on to how it's held where it's going)
      const w = mv.from === 'waist' ? SO : EO, o = mv.from === 'waist' ? EO : SO, other = mv.from === 'waist' ? mv.to : mv.from
      C.set(PATH.side.x, w.p.y + PATH.side.y, w.p.z + PATH.side.z)
      C2.copy(o.p).add(other === 'hand' ? PATH.toHand : PATH.toHolder)
      if (mv.from === 'waist') curve(SO.p, C, C2, EO.p, k, fan.p); else curve(SO.p, C2, C, EO.p, k, fan.p)
      // (turned at one speed all the way: the way it's turned shared out by how far each part turns it (half the way each, the second much
      // the further, its paper's top went 0.15 of his height a frame drawn; so, 0.10))
      const a1 = SO.q.angleTo(SIDE_Q), a2 = SIDE_Q.angleTo(EO.q), cs = a1 + a2 > 1e-6 ? a1 / (a1 + a2) : 0.5
      if (c < cs) fan.q.slerpQuaternions(SO.q, SIDE_Q, c / cs); else fan.q.slerpQuaternions(SIDE_Q, EO.q, cs < 1 ? (c - cs) / (1 - cs) : 1)
    } else {
      // (over the rack in a bow, between its holder and his hand)
      C.lerpVectors(SO.p, EO.p, 0.5)
      C.y += PATH.over
      const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), d = k * k
      fan.p.set(SO.p.x * a + C.x * b + EO.p.x * d, SO.p.y * a + C.y * b + EO.p.y * d, SO.p.z * a + C.z * b + EO.p.z * d)
      fan.q.slerpQuaternions(SO.q, EO.q, c)
    }
    // (past his hand a moment as it's drawn into it: on along its way in, no lower than it's held there (item 1561: down onto his hand from
    // its holder in a bow, it went on down 1.7 cm past it and into a sweet potato roasting under where he fans))
    if (k > 1 && mv.to === 'hand' && fan.p.y < EO.p.y) fan.p.y = EO.p.y
    fan.s = SO.s + (EO.s - SO.s) * c
  } else {
    // (out along its handle, or still where it was as his hand comes to it)
    fan.q.copy(S.q); fan.s = S.s
    fan.p.lerpVectors(S.p, SO.p, beat.out)
  }
  // ---- his hand: out to it, on it while it's held, a beat on it where it's put, back
  if (beat.reach < 1) roundTo(f.start, V.copy(S.p).add(gripOf(mv.from, S, f, W)), beat.reach, hand)
  // (held: on its handle as it's turned on its way, from where it was taken to where it's held there)
  else if (beat.held) hand.copy(fan.p).add(V.lerpVectors(GS, GE, c).applyQuaternion(fan.q))
  else {
    hand.copy(E.p).add(gripOf(mv.to, E, f, W))
    if (beat.back > 0) roundTo(V.copy(hand), f.own, beat.back, hand)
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
