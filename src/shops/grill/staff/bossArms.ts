import * as THREE from 'three'
import { newReach, reach, type BodyRound } from '@/game/staff/armReach'

/*
 * (item 1692) the owner's arms: blender/boss.py's BossArmL and BossArmR, each a tube made straight from his shoulder to his wrist as his
 * hand hangs, moved by two parts of his one shape (scene/people/rigidSkin): its upper arm (`BossUpper`, at the shoulder) and its forearm
 * (`BossFore`, at the elbow), the rings round the elbow shared between the two smoothly. The upper arm's part solves the arm as its matrix
 * is brought up to date (as the renderer brings the room's up to date before drawing it, after every frame's moving of his hands, by
 * whichever of the shop's code moved them): the wrist where his hand is now (its rest's wrist carried by the hand's part as it is), the
 * elbow by game/staff/armReach. So nothing that moves his hands has to know of his arms.
 */

/** his shoulder and his wrist as made (blender/boss.py's S and W, his right; his left the same across him), the arm's radius at the
 * elbow, and where down it (of its length, from the shoulder) the elbow's shared between upper arm and forearm */
export const BOSS_ARM = { S: [0.19, 0.46, 0] as const, W: [0.31, 0.322, 0.05] as const, round: 0.044, share: [0.38, 0.62] as const }
export const ARM_PARTS = ['BossUpperL', 'BossForeL', 'BossUpperR', 'BossForeR'] as const

type ArmSpec = { side: number; S: number[]; W: number[]; L: number; q0: number[]; a: number[]; hand: string; fore: string; body: number[] }
/** what an upper arm's part has found of its arm (its hand's part, its forearm's), its elbow's turn and reach out last time, when that was,
 * the wrist it reached to then, and whether it had settled there (nothing to do again while the wrist stays put) */
type ArmState = { hand: THREE.Object3D | null; fore: THREE.Object3D | null; was: [number, number]; t: number; w: [number, number, number]; still: boolean }

const W_AT = new THREE.Vector3(), M = new THREE.Matrix4(), A = new THREE.Vector3(), U = new THREE.Vector3(), Q = new THREE.Quaternion()
const Q0 = new THREE.Quaternion()
const R = newReach()

/** the arm's way as made, its rest turn (its own -y down it), its length */
export function armOf(side: number) {
  const S = [BOSS_ARM.S[0] * side, BOSS_ARM.S[1], BOSS_ARM.S[2]], W = [BOSS_ARM.W[0] * side, BOSS_ARM.W[1], BOSS_ARM.W[2]]
  const a = new THREE.Vector3(W[0] - S[0], W[1] - S[1], W[2] - S[2]), L = a.length()
  a.divideScalar(L)
  const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), a)
  return { S, W, L, a: a.toArray(), q0: q0.toArray() }
}

/** the upper arm's part: the arm solved each time its matrix is brought up to date (a copy of him (SkeletonUtils' clone) is one of these too) */
export class ArmBone extends THREE.Group {
  /** what it's found of its arm once (its hand's part, its forearm's), and its elbow's turn last frame */
  arm?: ArmState
  override updateMatrixWorld(force?: boolean) {
    solveArm(this)
    super.updateMatrixWorld(force)
  }
}

function solveArm(o: ArmBone) {
  const spec = o.userData.arm as ArmSpec | undefined, p = o.parent
  if (!spec || !p) return
  const st = (o.arm ??= { hand: p.getObjectByName(spec.hand) ?? null, fore: p.getObjectByName(spec.fore) ?? null, was: [0, 0], t: -1, w: [NaN, 0, 0], still: false })
  const hand = st.hand, fore = st.fore
  if (!hand || !fore) return
  // (his hand put away (scaled to nothing): his arm with it)
  if (hand.scale.x < 0.05) { o.scale.setScalar(0); fore.scale.setScalar(0); st.still = false; return }
  // (the wrist: its rest's carried as his hand is carried now, in his frame)
  M.compose(hand.position, hand.quaternion, hand.scale)
  W_AT.fromArray(spec.W).applyMatrix4(M)
  const moved = Math.abs(W_AT.x - st.w[0]) + Math.abs(W_AT.y - st.w[1]) + Math.abs(W_AT.z - st.w[2]) > 1e-6
  const now = performance.now() / 1000, dt = st.t < 0 ? 1 : Math.min(0.1, now - st.t)
  st.t = now
  if (!moved && st.still) return
  st.w[0] = W_AT.x; st.w[1] = W_AT.y; st.w[2] = W_AT.z
  const [sx, sy, sz] = spec.S
  reach(sx, sy, sz, W_AT.x, W_AT.y, W_AT.z, spec.L, spec.side, BOSS_ARM.round, spec.body as BodyRound, st.was, dt, R)
  st.still = Math.abs(R.turn - st.was[0]) + Math.abs(R.out - st.was[1]) < 1e-5 && dt > 0
  st.was[0] = R.turn
  st.was[1] = R.out
  A.fromArray(spec.a)
  Q0.fromArray(spec.q0)
  o.position.set(sx, sy, sz)
  U.set(R.ex - sx, R.ey - sy, R.ez - sz).normalize()
  o.quaternion.copy(Q.setFromUnitVectors(A, U)).multiply(Q0)
  o.scale.set(1, R.up, 1)
  fore.position.set(R.ex, R.ey, R.ez)
  U.set(W_AT.x - R.ex, W_AT.y - R.ey, W_AT.z - R.ez)
  if (U.lengthSq() < 1e-10) U.copy(A); else U.normalize()
  fore.quaternion.copy(Q.setFromUnitVectors(A, U)).multiply(Q0)
  fore.scale.set(1, R.fore, 1)
  if (import.meta.env?.DEV) o.userData.reach = [R.up, R.fore, R.deep, R.turn, R.out]
}

/** his round up him from the vertices of his body's shape and his head's (his frame): the widest at each 2 cm of height, for his arms
 * to keep out of (his head's too: raised over it in a stretch, they went up through its sides) */
export function bodyRound(shapes: readonly (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[], step = 0.02): number[] {
  let lo = Infinity, hi = -Infinity
  for (const pos of shapes) for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y) }
  if (!(hi > lo)) return []
  const n = Math.max(2, Math.ceil((hi - lo) / step) + 1), r = new Array<number>(n).fill(0)
  for (const pos of shapes) {
    for (let i = 0; i < pos.count; i++) {
      const k = Math.round((pos.getY(i) - lo) / step)
      r[k] = Math.max(r[k], Math.hypot(pos.getX(i), pos.getZ(i)))
    }
  }
  const out: number[] = []
  for (let k = 0; k < n; k++) if (r[k] > 0) out.push(lo + k * step, r[k])
  return out
}

/**
 * His arms' parts put on him (the template, `at` the parent of his hands' parts, at rest), before his one shape's bones are taken: the upper
 * arms' and the forearms', each at its rest (along the arm as made, its -y down it); `body` his body's round in that frame.
 */
export function addArmParts(at: THREE.Object3D, body: number[]) {
  for (const side of [-1, 1]) {
    const s = side < 0 ? 'L' : 'R', arm = armOf(side)
    const up = new ArmBone(), fore = new THREE.Group()
    up.name = `BossUpper${s}`
    fore.name = `BossFore${s}`
    up.position.fromArray(arm.S)
    fore.position.set(arm.S[0] + arm.a[0] * arm.L / 2, arm.S[1] + arm.a[1] * arm.L / 2, arm.S[2] + arm.a[2] * arm.L / 2)
    up.quaternion.fromArray(arm.q0)
    fore.quaternion.fromArray(arm.q0)
    up.userData.arm = { side, S: arm.S, W: arm.W, L: arm.L, q0: arm.q0, a: arm.a, hand: `BossHand${s}`, fore: fore.name, body } satisfies ArmSpec
    // (the upper arm before its forearm: it sets the forearm's place before the forearm's matrix is brought up to date)
    at.add(up, fore)
  }
}

/** how much of an arm's vertex (his frame) goes with its forearm: 0 down to the elbow's share, 1 past it, smooth between */
export function foreShare(side: number) {
  const arm = armOf(side), [b0, b1] = BOSS_ARM.share
  return (x: number, y: number, z: number) => {
    const t = ((x - arm.S[0]) * arm.a[0] + (y - arm.S[1]) * arm.a[1] + (z - arm.S[2]) * arm.a[2]) / arm.L
    const k = Math.min(1, Math.max(0, (t - b0) / (b1 - b0)))
    return k * k * (3 - 2 * k)
  }
}
