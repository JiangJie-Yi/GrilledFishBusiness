import * as THREE from 'three'
import { clearOf, HEAD_MID } from '@/game/staff/handWay'
import { armsLength, easeReach, edgeOf, facing, newReach, newReachEase, reachFor, REACH_KEYS, SHORT_ARM, topUnder, type BodyReach, type ReachEase, type Room } from '@/game/staff/shortArm'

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
}
const keep = (): Kept => ({ o: null!, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), own: false, by: -1 })
type Part = THREE.Object3D | null | undefined
export type Held = readonly [o: () => Part, by: number]
/** a figure's: its body (its parent the frame it stands in), its two hands and its sleeves' parts (./sleeves, in the same order), what it has that hangs on its body, its head */
export function newFigureReach(body: THREE.Object3D, hands: Part[], arms: Part[], held: readonly Held[] = [], whole: Part[] = []): FigureReach {
  return { body, hands: hands.map((o) => o ?? null), arms: arms.map((o) => o ?? null), held, whole: whole.filter((o) => !!o).map((o) => ({ o: o!, s: new THREE.Vector3(), q: new THREE.Quaternion() })),
    kept: [], n: 0, on: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), to: newReach(), now: newReach(), ease: newReachEase(), room: { top: 0, lean: 0, tall: 0, squat: 0, toes: 0, hop: 0, turn: 0 } }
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

const B = new THREE.Matrix4(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), AX = new THREE.Vector3(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3()
const PIV = new THREE.Vector3(), HEAD = new THREE.Vector3(), FACE = new THREE.Vector3(), FACE0 = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0), NONE = newReach(), TURNED = newReach()
const Q = new THREE.Quaternion(), QO = new THREE.Quaternion(), QN = new THREE.Quaternion()
const SH = [new THREE.Vector3(), new THREE.Vector3()], WR = [new THREE.Vector3(), new THREE.Vector3()], ON: (THREE.Vector3 | null)[] = [null, null], NOW = newReach(), BACK = [new THREE.Vector3(), new THREE.Vector3()]
/** `o`'s own frame in `top`'s (above it): what's between them brought up to date */
function under(o: THREE.Object3D, top: THREE.Object3D, out: THREE.Matrix4) {
  out.identity()
  for (let q: THREE.Object3D | null = o; q && q !== top; q = q.parent) { if (q.matrixAutoUpdate) q.updateMatrix(); out.premultiply(q.matrix) }
  return out
}
const wrist = (arm: Arm, hand: THREE.Object3D, out: THREE.Vector3) => { hand.updateMatrix(); return out.set(arm.Wh[0] - arm.rest[0], arm.Wh[1] - arm.rest[1], arm.Wh[2] - arm.rest[2]).applyMatrix4(hand.matrix) }

/** the body after its hands, this frame, `dt` of the shop's seconds on; `room` how far it may go for them (its `top` under 0: by how high the hands are) */
export function applyReach(f: FigureReach, dt: number, room: Room) {
  const { body, now, to } = f
  if (import.meta.env?.DEV && SHORT_DEV.off) return
  body.updateMatrix()
  B.copy(body.matrix)
  const e = B.elements, size = Math.cbrt(Math.abs(B.determinant()))
  let unit = size, any = false, low = Infinity
  for (let i = 0; i < 2; i++) {
    const hand = f.hands[i], a = f.arms[i], arm = a?.userData.arm as Arm | undefined
    ON[i] = null
    // (one put away: scaled to nothing)
    if (!hand?.parent || !a?.parent || !arm || hand.scale.x < 0.05) continue
    under(a.parent, body, M)
    // (his own figure's hands are in a frame of their own under his body: its size there the figure's measure)
    unit = size * M.getMaxScaleOnAxis()
    SH[i].fromArray(arm.T).applyMatrix4(M)
    ON[i] = wrist(arm, hand, WR[i]).applyMatrix4(under(hand.parent, body, M2)).applyMatrix4(B)
    V.copy(SH[i]).applyMatrix4(B)
    const d = armsLength(facing(NONE, e, FACE), WR[i].x - V.x, WR[i].y - V.y, WR[i].z - V.z)
    if (import.meta.env?.DEV) { a.userData.want = V.distanceTo(WR[i]) / unit; a.userData.wantAt = [WR[i].x - V.x, WR[i].y - V.y, WR[i].z - V.z].map((x) => x / unit); a.userData.high = WR[i].y / unit }
    // (one within an arm of its shoulder's at nothing it can't get to: it stays where it is, and goes along with the body only as far as an arm has it)
    if (d > SHORT_ARM.most * unit) { any = true; low = Math.min(low, WR[i].y / unit) } else ON[i] = null
  }
  let left = 0
  if (any) {
    Object.assign(f.room, room)
    // (what they lean over eased as the hand comes up over it: their feet went back and forward with it)
    f.room.top = room.top >= 0 && room.top > 0 ? room.top : topUnder(low)
    left = reachFor(SH, ON, e, unit, f.room, to)
  } else to.lx = to.lz = to.tall = to.up = to.held = to.turn = 0
  if (import.meta.env?.DEV) SHORT_DEV.seen?.(f, SH, ON, e, unit, left)
  easeReach(f.ease, to, room.toes, dt, now)
  let still = true
  for (const k of REACH_KEYS) if (Math.abs(now[k]) > 1e-4) still = false
  if (import.meta.env?.DEV) for (const a of f.arms) if (a) { a.userData.left = left; a.userData.reachNow = now }
  if (still && !any) return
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
  const thin = 1 - 0.4 * NOW.tall, a = Math.hypot(NOW.lx, NOW.lz), top = f.room.top * unit, edge = a > 1e-6 ? (edgeOf(f.room.top, a) * unit) / a : 0
  body.scale.set(body.scale.x * thin, body.scale.y * (1 + NOW.tall), body.scale.z * thin)
  if (NOW.turn) body.quaternion.multiply(Q.setFromAxisAngle(UPWARD, NOW.turn))
  if (a > 1e-6) {
    Q.setFromAxisAngle(AX.set(NOW.lz / a, 0, -NOW.lx / a), a)
    body.quaternion.premultiply(Q)
    PIV.set(NOW.lx * edge, top, NOW.lz * edge)
    body.position.sub(PIV).applyQuaternion(Q).add(PIV)
  }
  body.position.y += NOW.up * unit
  body.updateMatrix()
  // (their head as big as it is, and facing what it did for the most part as their shoulder goes forward)
  for (const w of f.whole) { w.o.scale.set(w.s.x / thin, w.s.y / (1 + NOW.tall), w.s.z / thin); if (NOW.turn) w.o.quaternion.premultiply(Q.setFromAxisAngle(UPWARD, -0.8 * NOW.turn)) }
  // ---- the hands and what they have where they were in the room
  for (let i = 0; i < f.n; i++) {
    const k = f.kept[i], p = k.o.parent
    if (!p) continue
    under(p, body, M)
    M2.multiplyMatrices(B, M); M3.multiplyMatrices(body.matrix, M)
    if (k.own) { k.o.matrix.premultiply(M2).premultiply(M3.invert()); k.o.matrixWorldNeedsUpdate = true; continue }
    M2.decompose(V, QO, S3); M3.decompose(V, QN, S3)
    k.o.position.applyMatrix4(M2).applyMatrix4(M3.invert())
    k.o.quaternion.premultiply(QO.premultiply(QN.invert()))
  }
  // ---- and what's still past an arm's length back to it, and what it has with it
  for (let i = 0; i < 2; i++) {
    BACK[i].set(0, 0, 0)
    const hand = f.hands[i], ar = f.arms[i], arm = ar?.userData.arm as Arm | undefined
    if (!hand?.parent || !ar?.parent || !arm || hand.scale.x < 0.05) continue
    V.fromArray(arm.T).applyMatrix4(under(ar.parent!, body, M)).applyMatrix4(body.matrix)
    under(hand.parent!, body, M2).premultiply(body.matrix)
    wrist(arm, hand, W).applyMatrix4(M2)
    const d = armsLength(facing(NOW, e, FACE), W.x - V.x, W.y - V.y, W.z - V.z, facing(TURNED, e, FACE0)), most = (SHORT_ARM.most + SHORT_ARM.slack) * unit
    if (d <= most) continue
    BACK[i].subVectors(W, V).multiplyScalar(most / d - 1)
    // (out of their own head and body: for something over it or round behind them, an arm's length that way was in it)
    P3.copy(W).add(BACK[i])
    under(ar.parent!, body, M).premultiply(body.matrix)
    const h = f.whole[0]?.o
    if (h) HEAD.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(under(h, ar.parent!, M3)); else HEAD.set(0, 0.79, 0.015)
    P3.applyMatrix4(M3.copy(M).invert())
    clearOf(P3, HEAD)
    BACK[i].copy(P3.applyMatrix4(M)).sub(W)
    hand.position.applyMatrix4(M2).add(BACK[i]).applyMatrix4(M2.invert())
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
