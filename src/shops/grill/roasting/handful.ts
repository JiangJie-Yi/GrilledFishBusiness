// (item 1965, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」) What the head chef does with two skewers in his tongs on the one trip (which two, and the ways: game/kitchen/handful):
// the first taken as ever (tongsCarry), he goes straight on to the one beside it and closes on that too, their rods together and the first one's top leaning off the other's, so what's on
// them doesn't touch; round with the both of them, the second set down in its place, and on to the first one's own beside it. With one, it's all tongsCarry's, as it was (its TWO).
import * as THREE from 'three'
import { apart, fanned, hopS, hopWay, WAITS } from '@/game/kitchen/handful'
import { shoulderTo, sideways, WAY } from '@/game/staff/tongsWay'
import { TONGS_AIM, TONGS_TIP } from '@/shops/grill/staff/bossTongs'
import { CHEF_CARRY } from './crew'
import type { Piece } from './piece'
import { hurry } from './rush'
import { aimAt, beat, gripTo, holdOf, inTeeth, leanTo, letGo, lineOf, lookAt, NOW, onIt, setOver, standTo, takeUp, TEETH, TWO, type TongHold } from './tongsCarry'

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const UP = new THREE.Vector3(0, 1, 0)

/** the other one of a trip, as the grill has it (Roasting): which, asked as the first's in his tongs (null: he goes with the one); whether it can be taken yet; taken, his teeth on it (false: it's
 * not to be, after all); and one in his tongs beside the one he has as big as it's drawn this frame */
export type Other = { which: () => Piece | null; now: (q: Piece) => boolean; take: (q: Piece) => boolean; sized: (q: Piece) => void }
/** where he is with them. `step`: 'asked', the first being taken up, another to come; 'hop', on to that with the first in his tongs; 'two', round with both; 'last', the one set down and on to the
 * other's place. `key`, the one CHEF_CARRY has at that step (any other key: he's let go of them); `other`, the one it hasn't; `s`, how long this step takes him; how they lie in his tongs
 * (`gap`, `lean`: handful's fanned), and as far as they're open on them */
export const PAIR = {
  step: 'none' as 'none' | 'asked' | 'hop' | 'two' | 'last', key: null as string | null, other: null as Piece | null, ask: null as Other | null,
  s: 0, gap: 0, lean: 0, open: 0, round: 0, leant: 0,
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __handful: PAIR })
/** `p` just taken up (tongsCarry's takeUp), and another to go with it */
export function alsoTake(p: Piece, ask: Other) { PAIR.step = 'asked'; PAIR.key = p.key; PAIR.other = null; PAIR.ask = ask }
/** whether it's still lying on the board though it's his to put on: his tongs on their way to it, or (with another to come) it only just up in them */
export const toBeLifted = (p: Piece) => CHEF_CARRY.key === p.key && CHEF_CARRY.kind === 'toFire' && CHEF_CARRY.phase === 'reach'
const alone = () => { PAIR.step = 'none'; PAIR.key = null; PAIR.other = null; PAIR.ask = null }

/** how far out from its rod what's on one goes, by each STEP (the fire's metres) up it from where he holds it: `out`, to the side of its face (up as it lies, away from the fire as it's put on),
 * `inn`, to the other; worked out once for each */
const STEP = 0.03
type Girth = { out: number[]; inn: number[] }
const GIRTHS = new WeakMap<THREE.Object3D, Girth>()
const INV = new THREE.Matrix4(), M4 = new THREE.Matrix4(), V = new THREE.Vector3()
function girthOf(p: Piece): Girth {
  const kept = GIRTHS.get(p.node)
  if (kept) return kept
  const h = holdOf(p), n = p.node, s = ((n.userData.home as { s?: THREE.Vector3 } | undefined)?.s ?? n.scale).x
  const g: Girth = { out: [], inn: [] }
  n.updateWorldMatrix(true, true)
  INV.copy(n.matrixWorld).invert()
  n.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m.name.endsWith('_outline') || (m.material as THREE.Material)?.name?.startsWith('BambooSkewer')) return
    const at = m.geometry.attributes.position
    M4.multiplyMatrices(INV, m.matrixWorld)
    for (let i = 0; i < at.count; i++) {
      V.fromBufferAttribute(at, i).applyMatrix4(M4).sub(h.at)
      const k = Math.floor((V.dot(h.u ?? UP) * s) / STEP)
      if (k < 0 || k > 60) continue
      while (g.out.length <= k) { g.out.push(0); g.inn.push(0) }
      g.out[k] = Math.max(g.out[k], -V.z * s); g.inn[k] = Math.max(g.inn[k], V.z * s)
    }
  })
  // (few points to the plainest of them: with none just there, as thick as either side of there)
  for (const l of [g.out, g.inn]) for (let k = 1; k + 1 < l.length; k++) l[k] = Math.max(l[k], Math.min(l[k - 1], l[k + 1]))
  GIRTHS.set(n, g)
  return g
}
const most = (l: readonly number[]) => { let t = 0; for (const x of l) t = Math.max(t, x); return t }

/** how far the face of one standing at `at`, turned `q`, looks away from the middle of the fire there (1), or in at it (-1): one beside it there is out of the others' way; to neither, it'd be
 * where its neighbour stands */
export function faceOut(at: THREE.Vector3, q: THREE.Quaternion) {
  V.set(0, 0, -1).applyQuaternion(q)
  return (V.x * at.x + V.z * at.z) / (Math.hypot(at.x, at.z) || 1)
}
/** two that go together off the fire: turned over alike, and the second's face out or in, room beside it there */
export const goOff = (a: Piece, b: Piece) => {
  const x = faceOut(a.node.position, a.node.quaternion), y = faceOut(b.node.position, b.node.quaternion)
  return Math.abs(y) > 0.5 && (Math.abs(x) < 0.5 || x * y > 0)
}
/** whether one can have the other beside it as it's put on the fire */
export const goOn = (b: Piece) => faceOut(b.homeP, b.homeQ) > 0.5

/** the way on with one, from as he set off with it (hop: to the next; last: to its own place) */
const HOP = { from: new THREE.Vector3(), to: new THREE.Vector3(), n: new THREE.Vector3(), off: 0, up: 0, down: 0 }
/** so far up off the ash with one beside another there; so far over its place; (s) so long at the most past his time till his teeth are on the next, or it's in its place */
const OUT_OF_ASH = 0.12, DOWN = 0.06, CLOSE_S = 0.35, SET_S = 0.25
/** the two rods side by side where they cross in his tongs, not one through the other */
const ASIDE = 0.007
const U = new THREE.Vector3(), N = new THREE.Vector3(), N1 = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), AS = new THREE.Vector3()
const D = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3(), G = new THREE.Vector3(), HB = new THREE.Vector3(), L = new THREE.Vector3(), TOOTH = new THREE.Vector3()
const QF = new THREE.Quaternion()
/** where the first is and how it's turned in his tongs, as it was drawn last on the way to the next */
const HAD = new THREE.Vector3(), HAD_Q = new THREE.Quaternion()

/** how the other one lies beside the one turned `q`, its rod along U: where it's held, from where that is, into D; its turn, into QF; how far from there the middle of his teeth is with both
 * between them, into S, and how far apart they are on them (their rods `w` thick). As the tongs lie just now, the rods both across them where they're gripped */
function beside(f: THREE.Object3D, q: THREE.Quaternion, w: number) {
  N.set(0, 0, -1).applyQuaternion(q)
  AS.crossVectors(U, N).normalize()
  QF.setFromAxisAngle(AS, PAIR.lean).multiply(q)
  D.copy(N).multiplyScalar(PAIR.gap).addScaledVector(AS, ASIDE)
  if (!TONGS_TIP.on) { S.copy(D).multiplyScalar(0.5); return w + PAIR.gap }
  f.worldToLocal(Z.copy(TONGS_TIP.at)).sub(f.worldToLocal(X.copy(TONGS_TIP.grip))).normalize()
  X.crossVectors(U, Z).normalize(); Y.crossVectors(Z, X)
  // (along its rod, till that's where the arms cross it: they come down at what stands, up at what's nearer him)
  const along = U.dot(Y), so = soft((Math.abs(along) - 0.25) / 0.3)
  if (so > 0) D.addScaledVector(U, so * THREE.MathUtils.clamp(-D.dot(Y) / along, -0.05, 0.07))
  const across = D.dot(X)
  S.copy(X).multiplyScalar(across / 2).addScaledVector(Z, Math.max(0, D.dot(Z)))
  return Math.abs(across) + w
}
/** so thick a rod is as it's drawn */
const thick = (p: Piece, h: TongHold) => (h.w * p.node.scale.x) / (h.s || 1)
/** put with where he holds it at `at`, turned `q` */
function put(p: Piece, h: TongHold, at: THREE.Vector3, q: THREE.Quaternion) {
  p.node.quaternion.copy(q)
  p.node.position.copy(at).sub(gripTo(p, h, q, G))
}

/** the first's in his tongs (tongsCarry): on to the other with it, if there's one to go with it */
TWO.next = (p, h) => {
  if (PAIR.step !== 'asked' || PAIR.key !== p.key || !PAIR.ask) { alone(); return false }
  const q = h.u && TEETH.on ? PAIR.ask.which() : null
  if (!q || !holdOf(q).u) { alone(); return false }
  const C = CHEF_CARRY, a = girthOf(p), b = girthOf(q), fan = fanned(a.inn, b.out, STEP)
  PAIR.step = 'hop'; PAIR.other = q; PAIR.gap = fan.gap; PAIR.lean = fan.lean
  HOP.from.copy(C.from).add(gripTo(p, h, C.fromQ, G))
  gripTo(q, holdOf(q), q.node.quaternion, HOP.to).add(q.node.position)
  PAIR.s = hopS(HOP.from.distanceTo(HOP.to)) * hurry()
  // (off it the way their faces are, the two as thick as they are; out of the ash first, off the fire)
  HOP.n.set(0, 0, -1).applyQuaternion(C.fromQ).add(N1.set(0, 0, -1).applyQuaternion(q.node.quaternion)).normalize()
  HOP.off = most(a.inn) + most(b.out) + 0.015; HOP.up = C.kind === 'toPlate' ? OUT_OF_ASH : 0.02; HOP.down = 0
  PAIR.round = NOW.round0; PAIR.leant = C.lean
  HAD.copy(C.from); HAD_Q.copy(C.fromQ)
  C.t = 0
  return true
}

TWO.drop = () => { alone(); TONGS_AIM.two = false; TONGS_AIM.also = null }

/** each frame, first: `p` the one CHEF_CARRY has */
TWO.between = (p, h, dest, destQ, all, at) => {
  TONGS_AIM.two = false; TONGS_AIM.also = null
  settle()
  if (PAIR.step === 'none' || PAIR.step === 'asked') return null
  const q = PAIR.other
  if (PAIR.key !== p.key) { alone(); return null }
  if (q && (q.eaten || q.trash >= 0 || !q.wasPresent)) { if (PAIR.step === 'hop') goOnWith(p, h, dest, destQ, all, at, HAD, HAD_Q); alone(); return null }
  if (PAIR.step === 'hop') return hop(p, h, q!, dest, destQ, all, at)
  if (PAIR.step === 'last') return last(p, h, dest, destQ, all, at)
  if (CHEF_CARRY.phase === 'reach') {
    // (both of them in his tongs already: round with them, over what stands in the way by the thickness of the other too)
    const wide = h.wide
    h.wide += (PAIR.gap + most(girthOf(q!).inn)) / (p.node.scale.x || 1)
    goOnWith(p, h, dest, destQ, all, at)
    h.wide = wide
  }
  // (the other's own way over by itself held back meanwhile (Roasting's), from where it is if he's to let go of it)
  if (CHEF_CARRY.kind === 'toFire') { q!.homeFlight = 0; q!.node.userData.onPlate = true } else q!.flight = 0
  return null
}
/** over to where it goes, from where it is in his tongs (`from`, `fromQ`; none: where he took it up) */
function goOnWith(p: Piece, h: TongHold, dest: THREE.Vector3, destQ: THREE.Quaternion, all: readonly Piece[], at: (key: string) => THREE.Vector3, from?: THREE.Vector3, fromQ?: THREE.Quaternion) {
  const C = CHEF_CARRY
  if (from) C.from.copy(from)
  if (fromQ) C.fromQ.copy(fromQ)
  setOver(p, h, dest, destQ, all, at)
  NOW.round0 = PAIR.round
  C.phase = 'carry'; C.t = 0
}

/** on to the next one, `q`, with the first in his tongs: off its place, over the others there, in beside it (they lie as they'll be carried by then), and his teeth on past the first's rod and
 * closed on both */
function hop(p: Piece, h: TongHold, q: Piece, dest: THREE.Vector3, destQ: THREE.Quaternion, all: readonly Piece[], at: (key: string) => THREE.Vector3): 'on' | null {
  const C = CHEF_CARRY, n = p.node, f = n.parent!, hq = holdOf(q), qq = q.node.quaternion, k = Math.min(1, C.t / PAIR.s)
  gripTo(q, hq, qq, HB).add(q.node.position)
  lineOf(q, hq, qq, UP, U)
  const w = thick(p, h), both = beside(f, qq, (w + thick(q, hq)) / 2), on = soft((k - 0.66) / 0.34)
  HOP.to.copy(HB).add(D)
  hopWay(k, HOP, P)
  T.copy(HB).add(S).lerp(P, 1 - on)
  n.quaternion.slerpQuaternions(C.fromQ, QF, soft((k - 0.08) / 0.5))
  // (between their arms as they come in: its own rod, then the next one's too)
  aimAt(f, T, lineOf(p, h, n.quaternion, UP, L).lerp(U, on))
  n.position.copy(TEETH.on ? TEETH.at : T).add(P).sub(T).sub(gripTo(p, h, n.quaternion, G))
  inTeeth(p, h)
  TONGS_AIM.two = true
  TONGS_AIM.rod = PAIR.open = w + (both - w) * soft((k - 0.55) / 0.3) + 0.012 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.55) / 0.45)))
  standTo(HB, C.stand); C.face.copy(HB); C.hold = true
  lookAt(f, HB)
  C.lean = PAIR.leant + (leanTo(HB) - PAIR.leant) * soft(k / 0.7)
  HAD.copy(n.position); HAD_Q.copy(n.quaternion)
  const round = sideways(shoulderTo(C.stand, HB, V), HB, U)
  beat('reach', 1 - 0.45 * Math.sin(Math.PI * k), PAIR.round + (round - PAIR.round) * soft(k / 0.7))
  const over = C.t - PAIR.s
  if (!onIt(over, CLOSE_S)) return 'on'
  if (!PAIR.ask!.now(q) && over < WAITS) return 'on'
  PAIR.round = round
  if (PAIR.ask!.now(q) && PAIR.ask!.take(q)) {
    // (his now, with the first beside it: from here on it's the one that's carried)
    takeUp(q, C.kind)
    PAIR.step = 'two'; PAIR.key = q.key; PAIR.other = p
    return 'on'
  }
  // (not done yet, or no place for it: on with the one)
  goOnWith(p, h, dest, destQ, all, at, HAD, HAD_Q)
  alone()
  return 'on'
}

/** the other beside the one he's carrying, as it is this frame */
TWO.ride = (p, h, eased) => {
  const q = PAIR.other
  if (PAIR.step !== 'two' || !q) return
  const n = p.node, f = n.parent!, hq = holdOf(q)
  lineOf(p, h, n.quaternion, UP, U)
  PAIR.ask!.sized(q)
  PAIR.open = beside(f, n.quaternion, (thick(p, h) + thick(q, hq)) / 2)
  // (his teeth's middle between the two rods, not on the one)
  n.position.addScaledVector(S, eased - 1)
  f.localToWorld(TONGS_AIM.at.copy(f.worldToLocal(V.copy(TONGS_AIM.at)).add(S)))
  TONGS_AIM.two = true; TONGS_AIM.rod = PAIR.open; TONGS_AIM.also = q.node
  put(q, hq, gripTo(p, h, n.quaternion, HB).add(n.position).add(D), QF)
  q.fromP.copy(q.node.position); q.fromQ.copy(q.node.quaternion)
}

/** the one he let go of, slid the last hair to its place from where that was, as with one (his tongs are off to the other's meanwhile) */
const SETTLE = { p: null as Piece | null, at: new THREE.Vector3(), q: new THREE.Quaternion() }
function settle() {
  const n = SETTLE.p?.node
  if (!n) return
  const e = PAIR.step === 'last' ? soft(CHEF_CARRY.t / 0.12) : 1
  if (e < 1) { n.position.lerpVectors(SETTLE.at, n.position, e); n.quaternion.slerpQuaternions(SETTLE.q, n.quaternion, e) } else SETTLE.p = null
}
/** the one set down: on with the other to its own place */
TWO.then = (p) => {
  const q = PAIR.other, C = CHEF_CARRY
  if (PAIR.step !== 'two' || !q) return
  SETTLE.p = p; SETTLE.at.copy(C.from); SETTLE.q.copy(C.fromQ)
  const hq = holdOf(q), f = q.node.parent!
  gripTo(q, hq, q.node.quaternion, HOP.from).add(q.node.position)
  TOOTH.copy(TEETH.on ? TEETH.at : HOP.from).sub(HOP.from)
  C.key = q.key; C.phase = 'carry'; C.t = 0
  C.from.copy(q.node.position); C.fromQ.copy(q.node.quaternion)
  PAIR.step = 'last'; PAIR.key = q.key; PAIR.other = null; PAIR.s = 0; PAIR.round = NOW.round1; PAIR.leant = C.lean
  NOW.step = 'over'
  aimAt(f, V.copy(HOP.from).add(TOOTH), lineOf(q, hq, q.node.quaternion, UP, L))
  inTeeth(q, hq)
  TONGS_AIM.rod = PAIR.open
}
/** with the one left, back off the one just set down, over and down into its own place */
function last(p: Piece, h: TongHold, dest: THREE.Vector3, destQ: THREE.Quaternion, all: readonly Piece[], at: (key: string) => THREE.Vector3): 'on' | 'set' {
  const C = CHEF_CARRY, n = p.node, f = n.parent!
  gripTo(p, h, destQ, HOP.to).add(dest)
  if (!PAIR.s) {
    // (as far off the one just set down, till it's past it, as the two are thick: as it came)
    const far = HOP.from.distanceTo(HOP.to)
    PAIR.s = hopS(far) * hurry()
    HOP.n.set(0, 0, -1).applyQuaternion(C.fromQ).add(N1.set(0, 0, -1).applyQuaternion(destQ)).normalize()
    HOP.down = DOWN
    // (over what's on the table between them, if it's a way off)
    HOP.up = Math.max(C.kind === 'toFire' ? OUT_OF_ASH : 0.02, (WAY.low - Math.min(HOP.from.y, HOP.to.y)) * soft((far - 0.45) / 0.3))
  }
  const k = Math.min(1, C.t / PAIR.s), w = thick(p, h), back = 1 - soft(k / 0.3)
  hopWay(k, HOP, P)
  T.copy(P).addScaledVector(TOOTH, back)
  n.quaternion.slerpQuaternions(C.fromQ, destQ, soft((k - 0.1) / 0.62))
  aimAt(f, T, lineOf(p, h, n.quaternion, UP, L))
  n.position.copy(TEETH.on ? TEETH.at : T).addScaledVector(TOOTH, -back).sub(gripTo(p, h, n.quaternion, G))
  inTeeth(p, h)
  TONGS_AIM.two = true
  TONGS_AIM.rod = w + (PAIR.open - w) * back
  standTo(dest, C.stand); C.face.copy(dest); C.hold = true
  lookAt(f, dest)
  C.lean = PAIR.leant + (leanTo(dest) - PAIR.leant) * soft(k / 0.7)
  const round = sideways(shoulderTo(C.stand, HOP.to, V), HOP.to, lineOf(p, h, destQ, UP, N1))
  beat('place', 1 - 0.7 * Math.sin(Math.PI * k), PAIR.round + (round - PAIR.round) * soft(k / 0.7))
  C.phase = k > 0.5 ? 'place' : 'carry'
  if (C.kind === 'toPlate') n.userData.placeK = soft((k - 0.45) / 0.5)
  if (k < 1 || !onIt(C.t - PAIR.s, SET_S)) return 'on'
  C.phase = 'back'; C.t = 0
  n.userData.placeK = 0
  C.from.copy(n.position); C.fromQ.copy(n.quaternion)
  alone()
  letGo(p, h, destQ, round, all, at('box'))
  return 'set'
}
/** (dev) how near what's on the two in his tongs comes to one another: how far apart their rods would have to be for it, against how far they are */
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __handfulFit: (a: Piece, b: Piece) => { const x = girthOf(a), y = girthOf(b), g = fanned(x.inn, y.out, STEP); return { ...g, wants: apart(x.inn, y.out, STEP, g.lean), a: most(x.inn), b: most(y.out) } } })
