import * as THREE from 'three'
import { HEAD_MID, roundHim } from '@/game/staff/handWay'
import { alongArm, armsLength, easeReach, edgeFor, facing, headDown, letGo, LOST, newReach, newReachEase, POSED, reachFor, REACH_KEYS, SHORT_ARM, tellsOf, topUnder, type BodyReach, type ReachEase, type Room } from '@/game/staff/shortArm'
import { BROUGHT } from './pinnedHand'

/*
 * (item 2012, the owner's 「人物手會伸長的BUG要修掉，手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」) The last thing done to every figure in a
 * frame, whatever moved its hands: a hand further from its shoulder than an arm goes has the body after it (game/staff/shortArm: leant over, up on its toes, drawn out, jumping), the
 * hand and what it has left where they are in the room; and one still too far off then comes back to an arm's length. So nothing that moves a figure's hands has to know how long its
 * arms are, and none is ever drawn out. Taken off again first thing the next frame: whatever eases from where the body and the hands were has them as it left them itself.
 */

type Kept = { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; m: THREE.Matrix4; own: boolean; by: number }
type Arm = { T: number[]; Wh: number[]; rest: number[] }
export type FigureReach = {
  body: THREE.Object3D; hands: (THREE.Object3D | null)[]; arms: (THREE.Object3D | null)[]
  /** what of what hangs on the body stays where it is in the room as the body goes (what's in its hands, lying before it), and which hand has it (0, 1; 2 the two of them; -1 neither); what
   * isn't drawn out with it (its head) */
  held: readonly Held[]; whole: { o: THREE.Object3D; p: THREE.Vector3; s: THREE.Vector3; q: THREE.Quaternion }[]
  kept: Kept[]; n: number; on: boolean; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3
  to: BodyReach; now: BodyReach; ease: ReachEase; room: Room
  /** how much each hand (0, 1) is at something of the room's, not at their own head; how much of each is let go of; and hangs at their side, going along with them */ far: [number, number]; loose: [number, number]; hung: [number, number]
  /** (item 2026) the way into what a hand of theirs is on, if that's something upright before them (a door's leaf: ./pinnedHand's `into`; whoever draws them says so, each frame) */ into: THREE.Vector3 | null
  /** a hand (0, 1) that's at nothing, held as they pose it: it goes along with them (whoever moves them says so, each frame) */ own: [boolean, boolean]
  /** how much of the lean and the turn their head keeps out of, as it's eased (the room's `look`) */ look: number
  /** (item 2044) how much of the turn along their arms the hands have, eased in as the room asks for it (`straight`) and out again */ line: number
}
const keep = (): Kept => ({ o: null!, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), own: false, by: -1 })
type Part = THREE.Object3D | null | undefined
export type Held = readonly [o: () => Part, by: number]
/** a figure's: its body (its parent the frame it stands in), its two hands and its sleeves' parts (./sleeves, in the same order), what it has that hangs on its body, its head */
export function newFigureReach(body: THREE.Object3D, hands: Part[], arms: Part[], held: readonly Held[] = [], whole: Part[] = []): FigureReach {
  return { body, hands: hands.map((o) => o ?? null), arms: arms.map((o) => o ?? null), held, whole: whole.filter((o) => !!o).map((o) => ({ o: o!, p: new THREE.Vector3(), s: new THREE.Vector3(), q: new THREE.Quaternion() })),
    kept: [], n: 0, on: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), to: newReach(), now: newReach(), ease: newReachEase(), room: { top: 0, lean: 0, tall: 0, squat: 0, toes: 0, hop: 0, turn: 0 }, far: [1, 1], loose: [0, 0], hung: [0, 0], into: null, own: [false, false], look: LOOK, line: 0 }
}
/** its body and hands as they were before the last frame's (`hands` false: they've been put afresh since, by whatever poses them) */
export function undoReach(f: FigureReach, hands = true) {
  if (!f.on) return
  f.on = false
  f.body.position.copy(f.p); f.body.quaternion.copy(f.q); f.body.scale.copy(f.s)
  if (hands) for (let i = 0; i < f.n; i++) {
    const k = f.kept[i]
    if (k.own) k.o.matrix.copy(k.m)
    else { k.o.position.copy(k.p); k.o.quaternion.copy(k.q); k.o.scale.copy(k.s) }
  }
  for (const w of f.whole) { w.o.position.copy(w.p); w.o.scale.copy(w.s); w.o.quaternion.copy(w.q) }
}

/** (dev: `__shortArm.off` has every hand where it's put, as before item 2012, for a picture of the two; `seen` told each figure's shoulders and far hands every frame) */
export const SHORT_DEV: { off: boolean; seen?: (f: FigureReach, s: THREE.Vector3[], w: (THREE.Vector3 | null)[], b: ArrayLike<number>, unit: number, left: number) => void } = { off: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __shortArm: SHORT_DEV })

const B = new THREE.Matrix4(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), AX = new THREE.Vector3(), S3 = new THREE.Vector3(), W3 = new THREE.Vector3(), P3 = new THREE.Vector3()
const OWNED = new THREE.Vector3(), HEAD = new THREE.Vector3(), FACE = new THREE.Vector3(), FACE0 = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0), NONE = newReach(), TURNED = newReach()
const Q = new THREE.Quaternion(), QO = new THREE.Quaternion(), QN = new THREE.Quaternion(), QH = new THREE.Quaternion(), M4 = new THREE.Matrix4()
const SH = [new THREE.Vector3(), new THREE.Vector3()], WR = [new THREE.Vector3(), new THREE.Vector3()], ON: (THREE.Vector3 | null)[] = [null, null], NOW = newReach(), BACK = [new THREE.Vector3(), new THREE.Vector3()], DOWN = [0, 0]
/** `o`'s own frame in `top`'s (above it): what's between them brought up to date */
function under(o: THREE.Object3D, top: THREE.Object3D, out: THREE.Matrix4) {
  out.identity()
  for (let q: THREE.Object3D | null = o; q && q !== top; q = q.parent) { if (q.matrixAutoUpdate) q.updateMatrix(); out.premultiply(q.matrix) }
  return out
}
/** (a hand this near the middle of their own head is at their mouth, their cheek, their hat: it goes with their head; further off than the other it's the room's) */
const OWN = { at: 0.36, off: 0.5 } as const
/** (and one this near where it hangs, their measure, hangs; further off than the other it's at something) */
const HUNG = { at: 0.08, off: 0.16 } as const
/** how much of the lean and the turn after a hand their head keeps out of (a room's own, else: `look`): they look at what they're at, not at the counter */
const LOOK = 0.65
/** (item 2044) a hand turned along its arm (shortArm's alongArm): its wrist `w` put round behind it, `s` the shoulder, both in the room, `m` the hand's parent's frame there; `turn`: and the hand
 * itself. Whether it is */
/** how long the turn takes, in and out (s) */
const LINE_S = 0.2
const C3 = new THREE.Vector3(), OFF = new THREE.Vector3(), ROUND = { x: 0, y: 0, z: 0, a: 0 }, QR = new THREE.Quaternion(), QP = new THREE.Quaternion(), S4 = new THREE.Vector3(), P4 = new THREE.Vector3()
function straighten(hand: THREE.Object3D, s: THREE.Vector3, w: THREE.Vector3, m: THREE.Matrix4, unit: number, k: number, turn: boolean) {
  C3.copy(hand.position).applyMatrix4(m)
  if (alongArm(s, C3, OFF.subVectors(w, C3), unit, k, ROUND).a < 1e-4) return false
  QR.setFromAxisAngle(AX.set(ROUND.x, ROUND.y, ROUND.z), ROUND.a)
  w.copy(C3).add(OFF.applyQuaternion(QR))
  if (turn) { m.decompose(P4, QP, S4); hand.quaternion.premultiply(QP).premultiply(QR).premultiply(QP.invert()) }
  return true
}
const wrist = (arm: Arm, hand: THREE.Object3D, out: THREE.Vector3) => { hand.updateMatrix(); return out.set(arm.Wh[0] - arm.rest[0], arm.Wh[1] - arm.rest[1], arm.Wh[2] - arm.rest[2]).applyMatrix4(hand.matrix) }

/** the body after its hands, this frame, `dt` of the shop's seconds on; `room` how far it may go for them (its `top` under 0: by how high the hands are) */
export function applyReach(f: FigureReach, dt: number, room: Room) {
  const { body, now, to } = f
  for (let i = 0; i < 2; i++) { const h = f.hands[i]; if (h) BROUGHT.get(h)?.set(0, 0, 0) }
  if (import.meta.env?.DEV && SHORT_DEV.off) return
  if (import.meta.env?.DEV) for (const a of f.arms) if (a) a.userData.gap = 0
  f.line = Math.max(0, Math.min(1, f.line + (room.straight ? dt : -dt) / LINE_S))
  body.updateMatrix()
  B.copy(body.matrix)
  const e = B.elements, size = Math.cbrt(Math.abs(B.determinant()))
  let unit = size, any = false, along = false, low = 0, lows = 0, lost = 0, head = false
  for (let i = 0; i < 2; i++) {
    const hand = f.hands[i], a = f.arms[i], arm = a?.userData.arm as Arm | undefined
    ON[i] = null; f.loose[i] = f.hung[i] = 0
    // (one put away: scaled to nothing)
    if (!hand?.parent || !a?.parent || !arm || hand.scale.x < 0.05 || f.own[i]) continue
    under(a.parent, body, M)
    // (his own figure's hands are in a frame of their own under his body: its size there the figure's measure)
    unit = size * M.getMaxScaleOnAxis()
    SH[i].fromArray(arm.T).applyMatrix4(M)
    ON[i] = wrist(arm, hand, WR[i])
    // (their other hand, down at their side with nothing to do: it stayed behind in the room, up to half their height off them, as they leant in over the till)
    f.hung[i] = 1 - THREE.MathUtils.smoothstep(Math.hypot(WR[i].x - arm.Wh[0], WR[i].y - arm.Wh[1], WR[i].z - arm.Wh[2]), HUNG.at, HUNG.off)
    WR[i].applyMatrix4(under(hand.parent, body, M2)).applyMatrix4(B)
    V.copy(SH[i]).applyMatrix4(B)
    if (f.line > 0 && straighten(hand, V, WR[i], M4.multiplyMatrices(B, M2), unit, (1 - f.hung[i]) * f.line, false)) along = true
    const d = armsLength(facing(NONE, e, FACE), WR[i].x - V.x, WR[i].y - V.y, WR[i].z - V.z)
    const h = f.whole[0]?.o
    f.far[i] = h && room.own ? THREE.MathUtils.smoothstep(HEAD.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(under(h, body, M3)).applyMatrix4(B).distanceTo(WR[i]) / unit, OWN.at, OWN.off) : 1
    if (import.meta.env?.DEV) { a.userData.want = V.distanceTo(WR[i]) / unit; a.userData.wantAt = [WR[i].x - V.x, WR[i].y - V.y, WR[i].z - V.z].map((x) => x / unit); a.userData.high = WR[i].y / unit }
    // (put at something the other end of the shop from them: at their side)
    if (d > LOST * unit) { lost |= 1 << i; ON[i] = null; continue }
    if (d > SHORT_ARM.most * unit && f.far[i] < 1) head = true
    // (walked away from: the body's after it no more, and it's down at their side in the end. The pose's own hands (a stretch) aren't at anything)
    if (room.lean > POSED.lean && !room.keeps) { const s = FACE.x * (WR[i].z - V.z) - FACE.z * (WR[i].x - V.x); f.loose[i] = letGo(s / unit, (FACE.x * (WR[i].x - V.x) + FACE.z * (WR[i].z - V.z)) / unit) }
    // (one within an arm of its shoulder's at nothing it can't get to: it stays where it is, and goes along with the body only as far as an arm has it)
    const at = f.far[i] * (1 - f.loose[i])
    if (d > SHORT_ARM.most * unit && at > 0.02) {
      const by = tellsOf(WR[i].y / unit, d / unit - SHORT_ARM.most)
      any = true; low += (WR[i].y / unit) * by; lows += by
      if (at < 1) WR[i].lerp(V.lerp(WR[i], (SHORT_ARM.most * unit) / d), 1 - at)
    } else ON[i] = null
  }
  let left = 0
  if (any) {
    low /= lows
    Object.assign(f.room, room)
    f.room.edge = edgeFor(room, low); f.room.slow = room.slow; f.room.step = room.step; f.room.back = room.back; f.room.flat = room.flat; f.room.limit = room.limit; f.room.within = room.within
    f.room.round = 0
    if (room.flat && f.into && body.parent) { V.copy(f.into).applyQuaternion(body.parent.getWorldQuaternion(Q).invert()); f.room.round = Math.atan2(V.x, V.z) }
    f.room.top = room.top > 0 ? room.top : topUnder(low)
    left = reachFor(SH, ON, e, unit, f.room, to)
  } else to.lx = to.lz = to.tall = to.up = to.turn = to.on = to.by = to.air = to.airOn = to.airX = to.airZ = 0
  if (import.meta.env?.DEV) SHORT_DEV.seen?.(f, SH, ON, e, unit, left)
  easeReach(f.ease, to, dt, now, room.slow)
  let still = true
  for (const k of REACH_KEYS) if (Math.abs(now[k]) > 1e-4) still = false
  if (import.meta.env?.DEV) for (const a of f.arms) if (a) { a.userData.left = left; a.userData.reachNow = now }
  if (still && !any && !along && !lost && !head && !f.loose[0] && !f.loose[1]) return
  // ---- all of it as it is, for the next frame to have back
  f.on = true
  f.p.copy(body.position); f.q.copy(body.quaternion); f.s.copy(body.scale)
  f.n = 0
  const take = (o: Part, by: number) => {
    if (!o || !o.visible || (o.matrixAutoUpdate && o.scale.x < 1e-3)) return
    const k = (f.kept[f.n] ??= keep())
    f.n++
    k.o = o; k.own = !o.matrixAutoUpdate; k.by = by
    if (k.own) k.m.copy(o.matrix); else { k.p.copy(o.position); k.q.copy(o.quaternion); k.s.copy(o.scale) }
  }
  for (const h of f.hands) take(h, -1)
  for (const [o, by] of f.held) take(o(), by)
  for (const w of f.whole) { w.p.copy(w.o.position); w.s.copy(w.o.scale); w.q.copy(w.o.quaternion) }
  // ---- the body: drawn out from its foot, leant from there, stepped and up
  Object.assign(NOW, now)
  TURNED.turn = NOW.turn
  const thin = 1 - 0.4 * NOW.tall, a = Math.hypot(NOW.lx, NOW.lz)
  body.scale.set(body.scale.x * thin, body.scale.y * (1 + NOW.tall), body.scale.z * thin)
  if (NOW.turn) body.quaternion.multiply(Q.setFromAxisAngle(UPWARD, NOW.turn))
  if (a > 1e-6) body.quaternion.premultiply(Q.setFromAxisAngle(AX.set(NOW.lz / a, 0, -NOW.lx / a), a))
  body.position.y += NOW.up * unit
  body.position.z += NOW.on * unit
  body.position.x += NOW.by * unit
  body.updateMatrix()
  // (their head as big as it is, and facing what it did for the most part as their shoulder goes forward)
  // (their own way out of the lean: from the body as it is now back toward how it was)
  f.look += ((room.look ?? LOOK) - f.look) * Math.min(1, dt * 8)
  QO.copy(body.quaternion).slerp(f.q, f.look); Q.copy(body.quaternion).invert().multiply(QO)
  for (const w of f.whole) { w.o.scale.set(w.s.x / thin, w.s.y / (1 + NOW.tall), w.s.z / thin); w.o.quaternion.premultiply(Q) }
  QH.copy(Q)
  // ---- the hands and what they have where they were in the room
  for (let i = 0; i < f.n; i++) {
    const k = f.kept[i], p = k.o.parent
    if (!p || (f.own[0] && (k.by === 0 || k.o === f.hands[0])) || (f.own[1] && (k.by === 1 || k.o === f.hands[1]))) continue
    // (one at their own head goes with that: round the neck as it's turned up out of the lean)
    const by = k.by === 0 || k.o === f.hands[0] ? 0 : k.by === 1 || k.o === f.hands[1] ? 1 : k.by
    const far = by === 2 ? (f.far[0] + f.far[1]) / 2 : by >= 0 ? f.far[by] : 1, hung = by === 0 || by === 1 ? f.hung[by] : 0, neck = f.whole[0]?.o
    if (hung > 0.999) continue
    if (far < 0.999 && neck) {
      if (k.own) V.setFromMatrixPosition(k.o.matrix); else V.copy(k.p)
      // (as far off it as it was: their head isn't drawn out with them)
      if (neck.parent === p) { V.sub(neck.position); V.x /= thin; V.y /= 1 + NOW.tall; V.z /= thin; V.applyQuaternion(QH).add(neck.position) }
      OWNED.copy(V)
    }
    under(p, body, M)
    M2.multiplyMatrices(B, M); M3.multiplyMatrices(body.matrix, M)
    if (k.own) {
      M4.copy(k.o.matrix).premultiply(M2).premultiply(M3.invert())
      if (far < 0.999) { V.setFromMatrixPosition(M4); M4.copy(k.o.matrix).setPosition(V.lerp(OWNED, 1 - far)) }
      if (hung) { V.setFromMatrixPosition(M4).lerp(OWNED.setFromMatrixPosition(k.m), hung); M4.setPosition(V) }
      k.o.matrix.copy(M4); k.o.matrixWorldNeedsUpdate = true; continue
    }
    M2.decompose(V, QO, S3); M3.decompose(V, QN, S3)
    k.o.position.applyMatrix4(M2).applyMatrix4(M3.invert())
    k.o.quaternion.premultiply(QO.premultiply(QN.invert()))
    if (far < 0.999) { k.o.position.lerp(OWNED, 1 - far); k.o.quaternion.slerp(QN.copy(k.q).premultiply(QH), 1 - far) }
    if (hung) { k.o.position.lerp(k.p, hung); k.o.quaternion.slerp(k.q, hung) }
  }
  if (lost) for (let i = 0; i < 2; i++) if (lost & (1 << i)) { f.hands[i]!.position.fromArray((f.arms[i]!.userData.arm as Arm).rest); f.hands[i]!.quaternion.identity() }
  // ---- a glass at their mouth further off than their arm goes: their head down to it, and the glass with that
  const own = room.own ?? 0, neck = f.whole[0]?.o
  let duck = 0
  if (head && own && neck?.parent) {
    for (let i = 0; i < 2; i++) {
      const hand = f.hands[i], ar = f.arms[i], arm = ar?.userData.arm as Arm | undefined
      if (!hand?.parent || !ar?.parent || !arm || hand.scale.x < 0.05 || f.far[i] >= 1) continue
      V.fromArray(arm.T).applyMatrix4(under(ar.parent, body, M)).applyMatrix4(body.matrix)
      wrist(arm, hand, W).applyMatrix4(under(hand.parent, body, M2)).applyMatrix4(body.matrix)
      duck = Math.max(duck, (1 - f.far[i]) * headDown(armsLength(facing(NOW, e, FACE), W.x - V.x, W.y - V.y, W.z - V.z, facing(TURNED, e, FACE0)) / unit, (W.y - V.y) / unit, SHORT_ARM.most * (1 + own)))
    }
    if (duck > 1e-5) { under(neck.parent, body, M).premultiply(body.matrix); neck.position.applyMatrix4(M); neck.position.y -= duck * unit; neck.position.applyMatrix4(M.invert()) }
  }
  // ---- and what's still past an arm's length back to it, and what it has with it
  // (item 2040: how far each hand's brought, in its own parent's frame, kept for whoever puts it on something once more after this: ./pinnedHand's pinAgain)
  for (let i = 0; i < 2; i++) { const h = f.hands[i]; if (!h) continue; let by = BROUGHT.get(h); if (!by) BROUGHT.set(h, (by = new THREE.Vector3())); by.copy(h.position).negate() }
  for (let i = 0; i < 2; i++) {
    BACK[i].set(0, 0, 0)
    DOWN[i] = -duck * unit * (1 - f.far[i])
    const hand = f.hands[i], ar = f.arms[i], arm = ar?.userData.arm as Arm | undefined
    if (!hand?.parent || !ar?.parent || !arm || hand.scale.x < 0.05) continue
    V.fromArray(arm.T).applyMatrix4(under(ar.parent!, body, M)).applyMatrix4(body.matrix)
    under(hand.parent!, body, M2).premultiply(body.matrix)
    wrist(arm, hand, W).applyMatrix4(M2)
    if (f.line > 0) straighten(hand, V, W, M2, unit, (1 - f.hung[i]) * f.line, true)
    W.y += DOWN[i]
    // (one at their own head's the pose's: a glass at their mouth, a hand up on their hat, further off than that)
    const d = armsLength(facing(NOW, e, FACE), W.x - V.x, W.y - V.y, W.z - V.z, facing(TURNED, e, FACE0)), most = (SHORT_ARM.most + SHORT_ARM.slack) * (1 + own * (1 - f.far[i])) * unit
    if (d <= most && !f.loose[i]) {
      if (!DOWN[i]) continue
      BACK[i].y = DOWN[i]
      hand.position.applyMatrix4(M2).add(BACK[i]).applyMatrix4(M2.invert())
      if (import.meta.env?.DEV) ar.userData.gap = 0
      continue
    }
    if (d > most) BACK[i].subVectors(W, V).multiplyScalar(most / d - 1)
    // (out of their own head and body, as far as what it's at is itself: for something over it or round behind them, an arm's length that way was in it; put right out of it, one a hair
    // too far from something before their chin was thrown a head's width off that)
    P3.copy(W).add(BACK[i])
    under(ar.parent!, body, M).premultiply(body.matrix)
    const h = f.whole[0]?.o
    if (h) HEAD.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(under(h, ar.parent!, M3)); else HEAD.set(0, 0.79, 0.015)
    P3.applyMatrix4(M3.copy(M).invert())
    W3.copy(W).applyMatrix4(M3)
    // (and still an arm's length off: put out of their head alone, a hand after something past it was up on their brow, twice as far)
    S3.fromArray(arm.T)
    for (let n = 0; n < 6; n++) {
      roundHim(P3, W3, W3, HEAD)
      // (in the room's measure: in their own, drawn out tall and thin, one out before them was a quarter further off than it is, and stopped that much short of its thing)
      AX.copy(P3).applyMatrix4(M).sub(V)
      const far = armsLength(FACE, AX.x, AX.y, AX.z, FACE0)
      if (far <= most + 1e-6) break
      P3.sub(S3).multiplyScalar((most - SHORT_ARM.slack * unit) / far).add(S3)
    }
    // (and one let go of down to where it hangs)
    if (f.loose[i]) { P3.lerp(S3.fromArray(arm.Wh), f.loose[i]); hand.quaternion.slerp(QN.identity(), f.loose[i]) }
    BACK[i].copy(P3.applyMatrix4(M)).sub(W)
    if (import.meta.env?.DEV) ar.userData.gap = BACK[i].length() / unit
    BACK[i].y += DOWN[i]
    hand.position.applyMatrix4(M2).add(BACK[i]).applyMatrix4(M2.invert())
  }
  for (let i = 0; i < 2; i++) { const h = f.hands[i]; if (h) BROUGHT.get(h)?.add(h.position) }
  if (BACK[0].lengthSq() + BACK[1].lengthSq() < 1e-10) return
  for (let i = 0; i < f.n; i++) {
    const k = f.kept[i], p = k.o.parent
    if (k.by < 0 || !p) continue
    if (k.by === 2) P3.addVectors(BACK[0], BACK[1]).multiplyScalar(0.5); else P3.copy(BACK[k.by])
    under(p, body, M2).premultiply(body.matrix)
    if (k.own) { V.setFromMatrixPosition(k.o.matrix).applyMatrix4(M2).add(P3).applyMatrix4(M2.invert()); k.o.matrix.setPosition(V); k.o.matrixWorldNeedsUpdate = true } else k.o.position.applyMatrix4(M2).add(P3).applyMatrix4(M2.invert())
  }
}

const TAKEN_Q = new THREE.Quaternion(), TAKEN_V = new THREE.Vector3(), LEVEL = new THREE.Quaternion()
/**
 * What they've just taken from a drinks fridge, `h`: hung in the one hand (`hung`, their right) and in the other (`hand`) till it's `across` (0..1), so where that one is, in the first's own frame, `at` off it.
 * Placed after applyReach, by where the two are with their arms as short as they are: by where they'd been put before that, it was off to the side of the hand, out through the fridge's. And `lag` (the body's
 * frame), how far short of its place on the shelf the hand stopped: it comes off there after the hand, not into it all at once
 */
export function holdTaken(h: THREE.Object3D, hung: THREE.Object3D, hand: THREE.Object3D, across: number, at: THREE.Vector3, lag: THREE.Vector3) {
  TAKEN_Q.copy(hung.quaternion).invert()
  h.position.copy(TAKEN_V.copy(hand.position).sub(hung.position).multiplyScalar(1 - across).add(lag).applyQuaternion(TAKEN_Q))
  h.quaternion.copy(TAKEN_Q.multiply(hand.quaternion)).slerp(LEVEL, across)
  h.position.add(TAKEN_V.copy(at).applyQuaternion(h.quaternion))
}
