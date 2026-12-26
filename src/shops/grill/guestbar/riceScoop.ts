// A pot's rice measured out of the rice bin (item 1952, the owner's 「烹飪時會挖米桶的米」), the third cook's hands or the owner's own: the washing bowl round to their left side, the
// bin's lid lifted off by its handle and stood against it, the steel measure off its hook, three of it out of the rice, each shaken level over the rim and tipped into the bowl held out
// over the bin's edge, the measure hung up again and the lid put back. When each of it comes is game/staff/riceBowl's scoopAt; the bowl's and the hands' places are worked out here in
// their own frame (their right hand at -x), as the rest of the pot's way is by guestbar/riceBowl, which this is a part of.
import * as THREE from 'three'
import { ease } from '@/game/staff/binRound'
import type { Scoop } from '@/game/staff/riceBowl'
import { BIN, LID, lidPose, riceHigh } from '@/shops/grill/dining/riceBin'
import { measured, RICE_BIN, takesBin } from '@/shops/grill/kitchen/riceStore'
import { riceSound } from '@/shops/grill/sounds/riceSound'
import { STAFF_SCALE } from './fixedSizes'
import { RICE_STREAM } from './ricePour'

const OF_THEM = 1 / STAFF_SCALE, D = Math.PI / 180
/** the bowl (their own units: how far round to their left from straight before them, how far out, how high its foot): at their side, out of the lid's way; and out over the bin's near
 * edge, its foot so far over the rim. (The owner's belly comes out further.) */
const BOWL = { side: { round: 80 * D, out: 0.345, up: 0.45 }, by: { round: 27 * D, out: 0.47, over: 0.03 }, his: 0.05 }
/** (blender/ricebin.py) the measure in its own frame, hung by its strap's hole at its origin: where it's held, its bowl's middle, its mouth and how wide that is */
const GRIP = new THREE.Vector3(0, -0.026, 0.004), MID = new THREE.Vector3(0, -0.122, 0.036), MOUTH = new THREE.Vector3(0, -0.122, 0.0615), LIP = 0.036
/** how it's pitched (from level, its mouth up): carried, and down into the rice; turned round to their left to the bowl, and rolled over to tip it; how far it's shaken to level it */
const LEVEL = 6 * D, CUT = 60 * D, ROUND = 70 * D, OVER = 122 * D, SHAKE = 0.02
/** its bowl's middle: over the rim, and beyond the bin's own middle; into the rice, from this side of the middle on past it as it fills; over the washing bowl's rim */
const HIGH = 0.075, FAR = -0.03, DEEP = 0.006, FROM = -0.1, PUSH = 0.1, TIPS = 0.075
/** their hand on the lid: over its handle as it's lifted; on its edge, uppermost, by the time it's stood */
const HANDLE = 0.062

const HERE = new THREE.Matrix4(), BACK = new THREE.Matrix4(), M = new THREE.Matrix4(), QH = new THREE.Quaternion(), QB = new THREE.Quaternion(), Q = new THREE.Quaternion(), QY = new THREE.Quaternion(), QZ = new THREE.Quaternion(), QX = new THREE.Quaternion()
const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), HOOK = new THREE.Vector3(), HOOKED = new THREE.Quaternion()
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), W = new THREE.Vector3()
/** which of its sounds have been made, this time at it (a bit each; the measures' own three and three) */
let heard = 0
const SOUNDS = [['lid', 0.18, 'lift'], ['lid', 0.72, 'stand'], ['shut', 4.12, 'shut']] as const

/** the bowl's way: round their body, not through it (`F`: its foot's middle, their own units) */
function round(F: THREE.Vector3, to: { round: number; out: number }, out: number, up: number, k: number, rise: number) {
  const a = Math.atan2(F.x, F.z), r = Math.hypot(F.x, F.z), aa = a + (to.round - a) * k, rr = r + (out - r) * k
  F.set(Math.sin(aa) * rr, F.y + (up - F.y) * rise, Math.cos(aa) * rr)
}
/** the bowl from before them to their left side, so far (0..1), and back */
export const toSide = (F: THREE.Vector3, k: number, his: number) => { if (k > 0) round(F, BOWL.side, BOWL.side.out + BOWL.his * his, BOWL.side.up, k, k) }

/** `t` s into it, `n` how it all is: the bowl's foot moved from before them (`F`), the bin's lid and its measure moved, their right hand's place into `hand`; how far that's off the bowl
 * (0..1). `own`: the shop into their own frame; `bar`: what the bowl and the rice running are drawn in */
export function scoopGoes(n: Scoop, t: number, who: string, own: THREE.Matrix4, o: THREE.Object3D, bar: THREE.Object3D, his: number, bowl: { rim: number; h: number }, F: THREE.Vector3, hand: THREE.Vector3): number {
  const bin = RICE_BIN.bin
  if (!bin) return 0
  takesBin(who)
  measured(n.taken)
  bin.root.updateWorldMatrix(true, false)
  HERE.multiplyMatrices(own, bin.root.matrixWorld)
  BACK.copy(HERE).invert()
  HERE.decompose(P, QH, S)
  QB.copy(QH).invert()
  if (t < 0.1) heard = 0
  for (let i = 0; i < SOUNDS.length; i++) if (!(heard & (1 << i)) && t >= SOUNDS[i][1] && t < SOUNDS[i][1] + 0.4) { heard |= 1 << i; riceSound(bin.root.getWorldPosition(W), SOUNDS[i][2]) }
  if (n.down > 0.6 && !(heard & (8 << n.nth))) { heard |= 8 << n.nth; riceSound(bin.root.getWorldPosition(W), 'dip') }
  if (n.tip > 0.6 && !(heard & (64 << n.nth))) { heard |= 64 << n.nth; riceSound(bin.root.getWorldPosition(W), 'tip') }
  // ---- the bowl: out from their side over the bin's edge (up over its rim first, and back over it as it comes away)
  const rim = P.set(0, BIN.h, 0).applyMatrix4(HERE).y
  round(F, BOWL.by, BOWL.by.out + BOWL.his * his, rim + BOWL.by.over, ease((n.by - 0.3) / 0.7), ease(n.by / 0.5))
  // ---- the lid: by its handle, up and out toward them, and by its upper edge as it's stood; the same back
  RICE_BIN.lid = n.lid
  bin.lidAt(n.lid, RICE_BIN.side)
  const turn = lidPose(n.lid, RICE_BIN.side, A), k = ease((n.lid - 0.5) / 0.45)
  B.set(-Math.sin(RICE_BIN.side), 0, -Math.cos(RICE_BIN.side)).multiplyScalar(LID.r * k)
  B.y = HANDLE + (LID.t - HANDLE) * k
  C.set(Math.cos(RICE_BIN.side), 0, -Math.sin(RICE_BIN.side))
  hand.copy(B.applyQuaternion(Q.setFromAxisAngle(C, turn))).add(A).applyMatrix4(HERE)
  // ---- the measure: where it hangs, and from there into their hand over the rice
  if (n.hook <= 0 && !n.cup) { bin.load.visible = false; return n.handle }
  bin.cupHome()
  HOOK.copy(bin.cup.position); HOOKED.copy(bin.cup.quaternion)
  if (n.cup && n.work > 0) {
    const rice = P.set(0, riceHigh(Math.max(0, RICE_BIN.level)), 0).applyMatrix4(HERE).y, mid = P.set(0, 0, 0).applyMatrix4(HERE).z, left = P.x
    // (its bowl's middle: over the rice, down in it and pushed on, up again, over to the washing bowl)
    A.set(left + SHAKE * n.level, rim + HIGH, mid + FAR)
    B.set(left, rice - DEEP, mid + FROM + PUSH * (1 - n.cut * (1 - n.load)))
    A.lerp(B, n.down)
    B.set(F.x, F.y + bowl.h + TIPS + 0.02 * n.tip, F.z)
    A.lerp(B, n.over)
    const pitch = LEVEL + (CUT - LEVEL) * n.cut
    Q.copy(QY.setFromAxisAngle(Y, ROUND * n.over)).multiply(QZ.setFromAxisAngle(Z, OVER * n.tip)).multiply(QX.setFromAxisAngle(X, pitch - Math.PI / 2))
    // (its own origin from there; into the bin's frame, where it's drawn; from its hook, up and out over the rim before in)
    A.sub(C.copy(MID).multiplyScalar(OF_THEM).applyQuaternion(Q)).applyMatrix4(BACK)
    Q.premultiply(QB)
    const e = n.work, over = ease((e - 0.45) / 0.55), up = ease(e / 0.5)
    bin.cup.position.set(HOOK.x + (A.x - HOOK.x) * over, HOOK.y + (A.y - HOOK.y) * up, HOOK.z + (A.z - HOOK.z) * over)
    C.set(HOOK.x, 0, HOOK.z).normalize()
    bin.cup.position.addScaledVector(C, 0.06 * Math.sin(Math.PI * Math.min(1, e * 1.3)))
    bin.cup.quaternion.copy(HOOKED).slerp(Q, ease(e / 0.6))
  }
  bin.load.visible = n.load > 0.03
  if (bin.load.visible) bin.load.scale.set(1, Math.max(0.05, n.load), 1)
  C.copy(GRIP).applyQuaternion(bin.cup.quaternion).add(bin.cup.position).applyMatrix4(HERE)
  hand.lerp(C, n.hook)
  // ---- what's tipped out of it, down into the bowl (guestbar/riceStream)
  const falls = n.tip > 0.5 && n.load > 0.05 && n.load < 0.97
  if (falls) {
    M.copy(bar.matrixWorld).invert()
    N.set(0, 0, 1).applyQuaternion(bin.cup.quaternion)
    A.set(0, -1, 0).addScaledVector(N, N.y).normalize()
    RICE_STREAM.from.copy(MOUTH).applyQuaternion(bin.cup.quaternion).add(bin.cup.position).addScaledVector(A, LIP).applyMatrix4(bin.root.matrixWorld).applyMatrix4(M)
    RICE_STREAM.to.set(F.x, F.y + bowl.h * (0.35 + 0.4 * n.full), F.z).applyMatrix4(o.matrixWorld).applyMatrix4(M)
    RICE_STREAM.across.set(1, 0, 0).applyQuaternion(o.quaternion)
    RICE_STREAM.size = 0.34; RICE_STREAM.run = 1; RICE_STREAM.out = 0
  } else if (RICE_STREAM.size < 1) RICE_STREAM.run = 0
  return n.handle
}
/** they're done at it, or off in the middle of it: the measure on its hook, nothing in it, nothing running (the lid goes back by itself if it's off: dining/riceBin) */
export function scoopEnds(who: string) {
  if (RICE_STREAM.size < 1) RICE_STREAM.run = 0
  if (RICE_BIN.by !== who) return
  RICE_BIN.by = ''
  const bin = RICE_BIN.bin
  if (bin) { bin.cupHome(); bin.load.visible = false }
}
