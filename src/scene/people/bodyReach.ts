import * as THREE from 'three'
import { HEAD_MID, roundHim } from '@/game/staff/handWay'
import { armsLength, easeReach, edgeFor, facing, LOST, newReach, newReachEase, reachFor, REACH_KEYS, SHORT_ARM, topUnder, type BodyReach, type ReachEase, type Room } from '@/game/staff/shortArm'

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
  held: readonly Held[]; whole: { o: THREE.Object3D; s: THREE.Vector3; q: THREE.Quaternion }[]
  kept: Kept[]; n: number; on: boolean; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3
  to: BodyReach; now: BodyReach; ease: ReachEase; room: Room
  /** what they lean over, as it's eased; how much each hand (0, 1) is at something of the room's, not at their own head */ top: number; far: [number, number]
  /** a hand (0, 1) that's at nothing, held as they pose it: it goes along with them (whoever moves them says so, each frame) */ own: [boolean, boolean]
}
const keep = (): Kept => ({ o: null!, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), own: false, by: -1 })
type Part = THREE.Object3D | null | undefined
export type Held = readonly [o: () => Part, by: number]
/** a figure's: its body (its parent the frame it stands in), its two hands and its sleeves' parts (./sleeves, in the same order), what it has that hangs on its body, its head */
export function newFigureReach(body: THREE.Object3D, hands: Part[], arms: Part[], held: readonly Held[] = [], whole: Part[] = []): FigureReach {
  return { body, hands: hands.map((o) => o ?? null), arms: arms.map((o) => o ?? null), held, whole: whole.filter((o) => !!o).map((o) => ({ o: o!, s: new THREE.Vector3(), q: new THREE.Quaternion() })),
    kept: [], n: 0, on: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), to: newReach(), now: newReach(), ease: newReachEase(), room: { top: 0, lean: 0, tall: 0, squat: 0, toes: 0, hop: 0, turn: 0 }, top: 0, far: [1, 1], own: [false, false] }
}
/** its body and hands as they were before the last frame's */
export function undoReach(f: FigureReach) {
  if (!f.on) return
  f.on = false
  f.body.position.copy(f.p); f.body.quaternion.copy(f.q); f.body.scale.copy(f.s)
  for (let i = 0; i < f.n; i++) {
    const k = f.kept[i]
    if (k.own) k.o.matrix.copy(k.m)
    else { k.o.position.copy(k.p); k.o.quaternion.copy(k.q); k.o.scale.copy(k.s) }
  }
  for (const w of f.whole) { w.o.scale.copy(w.s); w.o.quaternion.copy(w.q) }
}

/** (dev: `__shortArm.off` has every hand where it's put, as before item 2012, for a picture of the two; `seen` told each figure's shoulders and far hands every frame) */
export const SHORT_DEV: { off: boolean; seen?: (f: FigureReach, s: THREE.Vector3[], w: (THREE.Vector3 | null)[], b: ArrayLike<number>, unit: number, left: number) => void } = { off: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __shortArm: SHORT_DEV })

const B = new THREE.Matrix4(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), AX = new THREE.Vector3(), S3 = new THREE.Vector3(), W3 = new THREE.Vector3(), P3 = new THREE.Vector3()
const AHEAD = new THREE.Vector3(0, 0, 1), OWNED = new THREE.Vector3(), PIV = new THREE.Vector3(), HEAD = new THREE.Vector3(), FACE = new THREE.Vector3(), FACE0 = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0), NONE = newReach(), TURNED = newReach()
const Q = new THREE.Quaternion(), QO = new THREE.Quaternion(), QN = new THREE.Quaternion(), QH = new THREE.Quaternion(), M4 = new THREE.Matrix4()
const SH = [new THREE.Vector3(), new THREE.Vector3()], WR = [new THREE.Vector3(), new THREE.Vector3()], ON: (THREE.Vector3 | null)[] = [null, null], NOW = newReach(), BACK = [new THREE.Vector3(), new THREE.Vector3()]
/** `o`'s own frame in `top`'s (above it): what's between them brought up to date */
function under(o: THREE.Object3D, top: THREE.Object3D, out: THREE.Matrix4) {
  out.identity()
  for (let q: THREE.Object3D | null = o; q && q !== top; q = q.parent) { if (q.matrixAutoUpdate) q.updateMatrix(); out.premultiply(q.matrix) }
  return out
}
/** (a hand this near the middle of their own head is at their mouth, their cheek, their hat: it goes with their head; further off than the other it's the room's) */
const OWN = { at: 0.36, off: 0.5, more: 0.7 } as const
/** how much of the lean and the turn after a hand their head keeps out of: they look at what they're at, not at the counter */
const LOOK = 0.65
const wrist = (arm: Arm, hand: THREE.Object3D, out: THREE.Vector3) => { hand.updateMatrix(); return out.set(arm.Wh[0] - arm.rest[0], arm.Wh[1] - arm.rest[1], arm.Wh[2] - arm.rest[2]).applyMatrix4(hand.matrix) }

/** the body after its hands, this frame, `dt` of the shop's seconds on; `room` how far it may go for them (its `top` under 0: by how high the hands are) */
export function applyReach(f: FigureReach, dt: number, room: Room) {
  const { body, now, to } = f
  if (import.meta.env?.DEV && SHORT_DEV.off) return
  if (import.meta.env?.DEV) for (const a of f.arms) if (a) a.userData.gap = 0
  body.updateMatrix()
  B.copy(body.matrix)
  const e = B.elements, size = Math.cbrt(Math.abs(B.determinant()))
  let unit = size, any = false, low = Infinity, lost = 0
  for (let i = 0; i < 2; i++) {
    const hand = f.hands[i], a = f.arms[i], arm = a?.userData.arm as Arm | undefined
    ON[i] = null
    // (one put away: scaled to nothing)
    if (!hand?.parent || !a?.parent || !arm || hand.scale.x < 0.05 || f.own[i]) continue
    under(a.parent, body, M)
    // (his own figure's hands are in a frame of their own under his body: its size there the figure's measure)
    unit = size * M.getMaxScaleOnAxis()
    SH[i].fromArray(arm.T).applyMatrix4(M)
    ON[i] = wrist(arm, hand, WR[i]).applyMatrix4(under(hand.parent, body, M2)).applyMatrix4(B)
    V.copy(SH[i]).applyMatrix4(B)
    const d = armsLength(facing(NONE, e, FACE), WR[i].x - V.x, WR[i].y - V.y, WR[i].z - V.z)
    const h = f.whole[0]?.o
    f.far[i] = h ? THREE.MathUtils.smoothstep(HEAD.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(under(h, body, M3)).applyMatrix4(B).distanceTo(WR[i]) / unit, OWN.at, OWN.off) : 1
    if (import.meta.env?.DEV) { a.userData.want = V.distanceTo(WR[i]) / unit; a.userData.wantAt = [WR[i].x - V.x, WR[i].y - V.y, WR[i].z - V.z].map((x) => x / unit); a.userData.high = WR[i].y / unit }
    // (put at something the other end of the shop from them: at their side)
    if (d > LOST * unit) { lost |= 1 << i; ON[i] = null; continue }
    // (one within an arm of its shoulder's at nothing it can't get to: it stays where it is, and goes along with the body only as far as an arm has it)
    if (d > SHORT_ARM.most * unit && f.far[i] > 0.02) {
      any = true; low = Math.min(low, WR[i].y / unit)
      if (f.far[i] < 1) WR[i].lerp(V.lerp(WR[i], (SHORT_ARM.most * unit) / d), 1 - f.far[i])
    } else ON[i] = null
  }
  let left = 0
  if (any) {
    Object.assign(f.room, room)
    // (what they lean over eased as the hand comes up over it: their feet went back and forward with it)
    f.room.edge = edgeFor(room, low); f.room.slow = room.slow; f.room.step = room.step; f.room.over = room.over; f.room.back = room.back; f.room.slide = room.slide; f.room.bend = room.bend
    f.room.top = room.top > 0 ? room.top : topUnder(low)
    left = reachFor(SH, ON, e, unit, f.room, to)
  } else to.lx = to.lz = to.tall = to.up = to.held = to.turn = to.on = to.by = to.piv = 0
  if (import.meta.env?.DEV) SHORT_DEV.seen?.(f, SH, ON, e, unit, left)
  easeReach(f.ease, to, room.toes, dt, now, room.slow)
  f.top = any && Math.hypot(now.lx, now.lz) < 0.02 ? f.room.top : f.top + (f.room.top - f.top) * (1 - Math.exp(-dt / 0.1))
  let still = true
  for (const k of REACH_KEYS) if (Math.abs(now[k]) > 1e-4) still = false
  if (import.meta.env?.DEV) for (const a of f.arms) if (a) { a.userData.left = left; a.userData.reachNow = now }
  if (still && !any && !lost) return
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
  for (const w of f.whole) { w.s.copy(w.o.scale); w.q.copy(w.o.quaternion) }
  // ---- the body: drawn out from its foot, then turned about the top of what's before it, stepped and up
  Object.assign(NOW, now)
  TURNED.turn = NOW.turn
  const thin = 1 - 0.4 * NOW.tall, a = Math.hypot(NOW.lx, NOW.lz), top = f.top * unit, edge = a > 1e-6 ? (NOW.piv * unit) / a : 0
  body.scale.set(body.scale.x * thin, body.scale.y * (1 + NOW.tall), body.scale.z * thin)
  if (NOW.turn) body.quaternion.multiply(Q.setFromAxisAngle(UPWARD, NOW.turn))
  if (a > 1e-6) {
    Q.setFromAxisAngle(AX.set(NOW.lz / a, 0, -NOW.lx / a), a)
    body.quaternion.premultiply(Q)
    PIV.set(NOW.lx * edge, top, NOW.lz * edge)
    body.position.sub(PIV).applyQuaternion(Q).add(PIV)
  }
  body.position.y += NOW.up * unit
  body.position.z += NOW.on * unit
  body.position.x += NOW.by * unit
  body.updateMatrix()
  // (their head as big as it is, and facing what it did for the most part as their shoulder goes forward)
  // (their own way out of the lean: from the body as it is now back toward how it was)
  QO.copy(body.quaternion).slerp(f.q, LOOK); Q.copy(body.quaternion).invert().multiply(QO)
  for (const w of f.whole) { w.o.scale.set(w.s.x / thin, w.s.y / (1 + NOW.tall), w.s.z / thin); w.o.quaternion.premultiply(Q) }
  QH.copy(Q)
  // ---- the hands and what they have where they were in the room
  for (let i = 0; i < f.n; i++) {
    const k = f.kept[i], p = k.o.parent
    if (!p || (f.own[0] && (k.by === 0 || k.o === f.hands[0])) || (f.own[1] && (k.by === 1 || k.o === f.hands[1]))) continue
    // (one at their own head goes with that: round the neck as it's turned up out of the lean)
    const far = k.by === 2 ? (f.far[0] + f.far[1]) / 2 : k.by >= 0 ? f.far[k.by] : k.o === f.hands[0] ? f.far[0] : k.o === f.hands[1] ? f.far[1] : 1, neck = f.whole[0]?.o
    if (far < 0.999 && neck) {
      if (k.own) V.setFromMatrixPosition(k.o.matrix); else V.copy(k.p)
      if (neck.parent === p) V.sub(neck.position).applyQuaternion(QH).add(neck.position)
      OWNED.copy(V)
    }
    under(p, body, M)
    M2.multiplyMatrices(B, M); M3.multiplyMatrices(body.matrix, M)
    if (k.own) {
      M4.copy(k.o.matrix).premultiply(M2).premultiply(M3.invert())
      if (far < 0.999) { V.setFromMatrixPosition(M4); M4.copy(k.o.matrix).setPosition(V.lerp(OWNED, 1 - far)) }
      k.o.matrix.copy(M4); k.o.matrixWorldNeedsUpdate = true; continue
    }
    M2.decompose(V, QO, S3); M3.decompose(V, QN, S3)
    k.o.position.applyMatrix4(M2).applyMatrix4(M3.invert())
    k.o.quaternion.premultiply(QO.premultiply(QN.invert()))
    if (far < 0.999) { k.o.position.lerp(OWNED, 1 - far); k.o.quaternion.slerp(QN.copy(k.q).premultiply(QH), 1 - far) }
  }
  if (lost) for (let i = 0; i < 2; i++) if (lost & (1 << i)) { f.hands[i]!.position.fromArray((f.arms[i]!.userData.arm as Arm).rest); f.hands[i]!.quaternion.identity() }
  // ---- and what's still past an arm's length back to it, and what it has with it
  for (let i = 0; i < 2; i++) {
    BACK[i].set(0, 0, 0)
    const hand = f.hands[i], ar = f.arms[i], arm = ar?.userData.arm as Arm | undefined
    if (!hand?.parent || !ar?.parent || !arm || hand.scale.x < 0.05) continue
    V.fromArray(arm.T).applyMatrix4(under(ar.parent!, body, M)).applyMatrix4(body.matrix)
    under(hand.parent!, body, M2).premultiply(body.matrix)
    wrist(arm, hand, W).applyMatrix4(M2)
    // (one at their own head's the pose's: a glass at their mouth, a hand up on their hat, further off than that)
    const d = armsLength(facing(NOW, e, FACE), W.x - V.x, W.y - V.y, W.z - V.z, facing(TURNED, e, FACE0)), most = (SHORT_ARM.most + SHORT_ARM.slack) * (1 + OWN.more * (1 - f.far[i])) * unit
    if (d <= most) continue
    BACK[i].subVectors(W, V).multiplyScalar(most / d - 1)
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
      const far = armsLength(AHEAD, P3.x - S3.x, P3.y - S3.y, P3.z - S3.z)
      if (far <= SHORT_ARM.most + SHORT_ARM.slack) break
      P3.sub(S3).multiplyScalar(SHORT_ARM.most / far).add(S3)
    }
    BACK[i].copy(P3.applyMatrix4(M)).sub(W)
    hand.position.applyMatrix4(M2).add(BACK[i]).applyMatrix4(M2.invert())
    // (dev: how far it's left from what it's at)
    if (import.meta.env?.DEV) ar.userData.gap = BACK[i].length() / unit
  }
  if (BACK[0].lengthSq() + BACK[1].lengthSq() < 1e-10) return
  for (let i = 0; i < f.n; i++) {
    const k = f.kept[i], p = k.o.parent
    if (k.by < 0 || !p) continue
    if (k.by === 2) P3.addVectors(BACK[0], BACK[1]).multiplyScalar(0.5); else P3.copy(BACK[k.by])
    under(p, body, M2).premultiply(body.matrix)
    if (k.own) { V.setFromMatrixPosition(k.o.matrix).applyMatrix4(M2).add(P3).applyMatrix4(M2.invert()); k.o.matrix.setPosition(V); k.o.matrixWorldNeedsUpdate = true } else k.o.position.applyMatrix4(M2).add(P3).applyMatrix4(M2.invert())
  }
}
