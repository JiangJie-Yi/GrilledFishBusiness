import * as THREE from 'three'
import { aimSleeve, newAim, SLEEVE, type BodyRound } from '@/game/staff/armReach'

/*
 * (item 1692; items 1699, 1700: the upper arm only, its cuff open) the owner's sleeves: blender/boss.py's BossArmL and BossArmR, each a short
 * sleeve from his shoulder made hanging toward his wrist as his hand hangs, moved by one part of his one shape (scene/people/rigidSkin) at
 * the shoulder (`BossUpper`). The part turns the sleeve as its matrix is brought up to date (as the renderer brings the room's up to date
 * before drawing it, after every frame's moving of his hands, by whichever of the shop's code moved them): toward where his hand's wrist is
 * now (its rest's wrist carried by the hand's part as it is), by game/staff/armReach's aimSleeve. So nothing that moves his hands has to know
 * of his sleeves. His hands float below them as they always did.
 */

/** his shoulder (the sleeve's top, its turn's middle), the wrist it hangs toward as made (blender/boss.py's T and W, his right; his left the
 * same across him), and its length to its cuff */
export const BOSS_ARM = { T: [0.21, 0.475, 0] as const, W: [0.31, 0.322, 0.05] as const, len: 0.115 }
export const ARM_PARTS = ['BossUpperL', 'BossUpperR'] as const

type ArmSpec = { side: number; T: number[]; W: number[]; a: number[]; q0: number[]; hand: string; body: number[] }
/** what a sleeve's part has found (its hand's part), when it was last turned, the wrist it turned toward then, and whether it had settled
 * there (nothing to do again while the wrist stays put) */
type ArmState = { hand: THREE.Object3D | null; t: number; w: [number, number, number]; still: boolean }

const W_AT = new THREE.Vector3(), M = new THREE.Matrix4(), A = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion()
const Q0 = new THREE.Quaternion()
const AIM = newAim()

/** the sleeve's hang as made (unit, its own -y down it) and its rest turn */
export function armOf(side: number) {
  const T = [BOSS_ARM.T[0] * side, BOSS_ARM.T[1], BOSS_ARM.T[2]], W = [BOSS_ARM.W[0] * side, BOSS_ARM.W[1], BOSS_ARM.W[2]]
  const a = new THREE.Vector3(W[0] - T[0], W[1] - T[1], W[2] - T[2]).normalize()
  const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), a)
  return { T, W, a: a.toArray(), q0: q0.toArray() }
}

/** the sleeve's part: turned each time its matrix is brought up to date (a copy of him (SkeletonUtils' clone) is one of these too) */
export class ArmBone extends THREE.Group {
  /** what it's found of its hand once, and when it was last turned */
  arm?: ArmState
  override updateMatrixWorld(force?: boolean) {
    solveArm(this)
    super.updateMatrixWorld(force)
  }
}

function solveArm(o: ArmBone) {
  const spec = o.userData.arm as ArmSpec | undefined, p = o.parent
  if (!spec || !p) return
  const st = (o.arm ??= { hand: p.getObjectByName(spec.hand) ?? null, t: -1, w: [NaN, 0, 0], still: false })
  const hand = st.hand
  if (!hand) return
  // (the wrist: its rest's carried as his hand is carried now, in his frame; his hand put away (scaled to nothing): the sleeve hangs)
  if (hand.scale.x < 0.05) W_AT.fromArray(spec.W)
  else W_AT.fromArray(spec.W).applyMatrix4(M.compose(hand.position, hand.quaternion, hand.scale))
  const moved = Math.abs(W_AT.x - st.w[0]) + Math.abs(W_AT.y - st.w[1]) + Math.abs(W_AT.z - st.w[2]) > 1e-6
  const now = performance.now() / 1000, first = st.t < 0, dt = first ? 1 : Math.min(0.1, now - st.t)
  st.t = now
  if (!moved && st.still) return
  st.w[0] = W_AT.x; st.w[1] = W_AT.y; st.w[2] = W_AT.z
  const [tx, ty, tz] = spec.T, [ax, ay, az] = spec.a
  aimSleeve(tx, ty, tz, ax, ay, az, W_AT.x, W_AT.y, W_AT.z, BOSS_ARM.len, spec.body as BodyRound, AIM)
  A.fromArray(spec.a)
  Q0.fromArray(spec.q0)
  Q.setFromUnitVectors(A, D.set(AIM.x, AIM.y, AIM.z)).multiply(Q0)
  o.position.set(tx, ty, tz)
  // (eased over (the first time straight there): a hand snapped somewhere, the sleeve swings after it)
  const k = first ? 1 : 1 - Math.exp(-SLEEVE.ease * dt)
  const left = o.quaternion.angleTo(Q)
  if (left < 1e-4) o.quaternion.copy(Q); else o.quaternion.slerp(Q, k)
  st.still = left < 1e-4
  o.scale.set(1, 1, 1)
  if (import.meta.env?.DEV) o.userData.reach = [AIM.turn, AIM.pushed, AIM.deep]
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
 * His sleeves' parts put on him (the template, `at` the parent of his hands' parts, at rest), before his one shape's bones are taken: each
 * at its shoulder, turned as made (its -y down the sleeve); `body` his body's round in that frame.
 */
export function addArmParts(at: THREE.Object3D, body: number[]) {
  for (const side of [-1, 1]) {
    const s = side < 0 ? 'L' : 'R', arm = armOf(side)
    const up = new ArmBone()
    up.name = `BossUpper${s}`
    up.position.fromArray(arm.T)
    up.quaternion.fromArray(arm.q0)
    up.userData.arm = { side, T: arm.T, W: arm.W, a: arm.a, q0: arm.q0, hand: `BossHand${s}`, body } satisfies ArmSpec
    at.add(up)
  }
}
