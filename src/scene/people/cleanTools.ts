import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { colourVertices } from '@/scene/render/StaticBatch'
import { mopStroke, sweepStroke, type Pt } from '@/game/service/floorCare'
import { WET } from '@/scene/effects/WetFloor'

/**
 * The floor's long cleaning things in a figure's hands (item 1710, the owner's 「增加等身高的掃把與拖把。」, a red ring round a server's palm-
 * sized hand broom and dustpan in a shot from over the room): blender/cleantools.py's long broom (as tall as they are), long-handled dustpan
 * and mop, in their own upright frame (the floor at y 0, forward +z, their right +x; a figure ~0.9 tall). Each piece one geometry with its
 * colours in its points (one program for all of them, CLEAN_MAT), shared by every figure; where they're kept, dining/sweepKit.
 * - Sweeping: stood a little bent, both hands on the broom's handle (the right above, toward the chest), its foot swept across the floor
 *   before them toward the dustpan stood on its own at their left front, its mouth to the broom (game/service/floorCare's sweepStroke).
 * - Carrying: the broom upright in the right hand, the dustpan upright in the left by its pole, both hands up at the belly, their feet clear
 *   of the floor; taken up off the wall and put back there turned round (`broomLay` 1: the broom clipped to the pan's pole behind it, the
 *   pan's mouth to them, as the set stands against the wall).
 * - Mopping: both hands on the mop's handle, its head worked over the floor in a figure eight (floorCare's mopStroke), leaving the boards wet
 *   where it goes (scene/effects/WetFloor); carried upright in the right hand; wrung out in its bucket's wringer (`mopAt`, the world's point
 *   its head's at there).
 */
export const CLEAN_URL = import.meta.env.BASE_URL + 'models/cleantools.glb'
/** the pieces, by their roots' names in the model */
export type CleanPiece = 'LongBroom' | 'LongPan' | 'Mop' | 'MopBucket' | 'MopLever'
/** the model's units in a figure's frame: the broom's (and the mop's) 1.0 as tall as a server stands (measured 1.08 to 1.15 of their frame to their head's
 * or hat's top, the owner's 1.10: the owner's ruler the size it's seen at, docs/MODELING) */
export const TOOL_K = 1.05
/** the long things' material: their plain colours in their points (one program) */
export const CLEAN_MAT = new THREE.MeshToonMaterial({ vertexColors: true })
const GEOS = new WeakMap<THREE.Object3D, Map<string, THREE.BufferGeometry>>()
const PIECE_M = new THREE.Matrix4()
/**
 * A piece of the model as one geometry in a figure's frame (TOOL_K), its parts' colours in its points; made once a model and kept (never
 * disposed: shared by every figure and the stock room's wall for the page's life)
 */
export function toolGeometry(scene: THREE.Object3D, piece: CleanPiece): THREE.BufferGeometry {
  let byName = GEOS.get(scene)
  if (!byName) GEOS.set(scene, (byName = new Map()))
  const had = byName.get(piece)
  if (had) return had
  const root = scene.getObjectByName(piece)
  const parts: THREE.BufferGeometry[] = []
  if (root) {
    root.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      const p = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k)
      p.applyMatrix4(PIECE_M.multiplyMatrices(inv, m.matrixWorld)).scale(TOOL_K, TOOL_K, TOOL_K)
      colourVertices(p, (mats[0] as THREE.MeshStandardMaterial).color)
      parts.push(p)
    })
  }
  const g = parts.length ? mergeGeometries(parts)! : new THREE.BufferGeometry()
  for (const p of parts) p.dispose()
  g.computeBoundingSphere()
  byName.set(piece, g)
  return g
}
/** a piece in a figure's hands: its own mesh of the shared geometry, hidden till it's used, no shadow onto the figure's own front, no rays */
export function toolMesh(scene: THREE.Object3D, piece: CleanPiece): THREE.Mesh {
  const m = new THREE.Mesh(toolGeometry(scene, piece), CLEAN_MAT)
  m.castShadow = true
  m.raycast = () => {}
  m.visible = false
  return m
}

/** where the dustpan's held by its pole (its own frame, figure units): a third of the way up it, as it's carried upright */
export const PAN_HOLD = new THREE.Vector3(0, 0.38 * TOOL_K, -0.149 * TOOL_K)
/** where the broom's and the mop's handles are held as they're carried upright: as high up them as the hand is off the floor, less a few
 * centimetres, so their feet just clear it */
export const BROOM_HOLD = 0.36 * TOOL_K
/** the broom clipped to the dustpan's pole, as the set stands against the wall (in the pan's frame): behind it, a little to its own -x (the
 * holder's right as it faces them), upright, its foot at the pan's */
export const BROOM_ON_PAN = new THREE.Vector3(-0.06 * TOOL_K, 0.004, -0.2 * TOOL_K)
/**
 * (item 1710) the set (the dustpan, the broom clipped behind it) as it stands against the stock room's wall, one geometry in the pan's frame
 * (figure units); its colours in its points (CLEAN_MAT)
 */
export function sweepSetGeometry(scene: THREE.Object3D) {
  const pan = toolGeometry(scene, 'LongPan').clone(), broom = toolGeometry(scene, 'LongBroom').clone()
  broom.translate(BROOM_ON_PAN.x, BROOM_ON_PAN.y, BROOM_ON_PAN.z)
  const out = mergeGeometries([pan, broom])!
  pan.dispose()
  broom.dispose()
  return out
}

/** how far along the broom's (and the mop's) handle from its foot the two hands are, sweeping (the right the higher) */
const HAND_ALONG = { lower: 0.44 * TOOL_K, upper: 0.64 * TOOL_K }
/** where the handle leans up toward as they sweep or mop (their right, at the chest): its foot moves, this stays */
const SWEEP_TOP = new THREE.Vector3(0.17, 0.62, 0.17)
const MOP_TOP = new THREE.Vector3(0.12, 0.6, 0.15)
/** how far the broom's foot reaches out before their feet (glass on the floor: where they stand for it is this short of it, GuestBar3D's
 * spillPath) */
export const SWEEP_TIP = 0.54
/** the dustpan stood on the floor at their left front as they sweep, turned so its mouth is to the broom (its +z to their +x) */
const PAN_SWEEP = new THREE.Vector3(-0.235, 0, 0.5), PAN_SWEEP_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2)
const OWNER_SWEEP = { foot: new THREE.Vector3(), dir: new THREE.Vector3(), upper: new THREE.Vector3(), lower: new THREE.Vector3(), pan: new THREE.Vector3() }
const STROKE: Pt = { x: 0, y: 0, z: 0 }
/** sweeping `t` seconds in, in their upright frame: the broom's foot, its handle's way up, the right hand (`upper`) and the left (`lower`)
 * on it, the dustpan stood on the floor (`pan`). Shared vectors: read them at once */
export function ownerSweepPose(t: number) {
  const f = OWNER_SWEEP, s = sweepStroke(t, STROKE)
  f.foot.set(s.x, s.y, s.z)
  f.dir.copy(SWEEP_TOP).sub(f.foot).normalize()
  f.upper.copy(f.foot).addScaledVector(f.dir, HAND_ALONG.upper)
  f.lower.copy(f.foot).addScaledVector(f.dir, HAND_ALONG.lower)
  f.pan.copy(PAN_SWEEP)
  return f
}
const MOP_POSE = { foot: new THREE.Vector3(), dir: new THREE.Vector3(), upper: new THREE.Vector3(), lower: new THREE.Vector3() }
/** mopping `t` seconds in, in their upright frame: the mop's head on the floor, its handle's way up, the two hands on it (shared vectors) */
export function mopPose(t: number) {
  const f = MOP_POSE, s = mopStroke(t, STROKE)
  f.foot.set(s.x, 0, s.z)
  f.dir.copy(MOP_TOP).sub(f.foot).normalize()
  f.upper.copy(f.foot).addScaledVector(f.dir, HAND_ALONG.upper)
  f.lower.copy(f.foot).addScaledVector(f.dir, HAND_ALONG.lower)
  return f
}
/** the hands as the long things are carried (their upright frame): up at the belly either side, a little out before them */
export const CARRY_L = new THREE.Vector3(-0.27, 0.42, 0.12), CARRY_R = new THREE.Vector3(0.27, 0.43, 0.12)
/** (item 1820) the same along a lane one body wide (the stock room's, `narrow`): the pan (0.15 either side of its pole) before their left foot, the broom
 * or the mop (its head 0.1 round) before their right. At their sides they reached 0.42 and 0.37 out from their middle, and went along it 8 cm in the
 * stock and 6 cm in the fridges' plinth. And how much higher they're held in there (`toolsUp`), to turn round and over what's at its far end: their
 * feet over the plinth (0.19 high in the room), the sets stood there and the can's rim */
export const CARRY_L_IN = new THREE.Vector3(-0.14, 0.42, 0.27), CARRY_R_IN = new THREE.Vector3(0.16, 0.43, 0.36), CARRY_UP = 0.25
/** where a hand carrying the long things is (`right`: theirs, +x), as their holder's userData has it (`narrow`, `toolsUp`: 0 .. 1), into `out` */
export function carryHand(out: THREE.Vector3, right: boolean, job?: { narrow?: number; toolsUp?: number }) {
  out.copy(right ? CARRY_R : CARRY_L)
  if (job?.narrow) out.lerp(right ? CARRY_R_IN : CARRY_L_IN, job.narrow)
  if (job?.toolsUp) out.y += CARRY_UP * job.toolsUp
  return out
}
/** how far the stoop is while they sweep or mop, a little bent (the hand broom had them bent double, item 1129) */
export const SWEEP_STOOP = 0.24

const UP_Y = new THREE.Vector3(0, 1, 0), X_AXIS = new THREE.Vector3(1, 0, 0)
const SET_LEVEL = new THREE.Quaternion(), SET_HOLDER = new THREE.Quaternion(), SET_YAW = new THREE.Quaternion(), SET_FWD = new THREE.Vector3()
/**
 * The turn that keeps what's held level in the world in its holder's frame: the holder's lean and rock undone, its heading kept (item 1304)
 */
export function levelIn(holder: THREE.Object3D | null, out: THREE.Quaternion) {
  if (!holder) return out.identity()
  holder.getWorldQuaternion(SET_HOLDER)
  SET_FWD.set(0, 0, 1).applyQuaternion(SET_HOLDER)
  SET_YAW.setFromAxisAngle(UP_Y, Math.atan2(SET_FWD.x, SET_FWD.z))
  return out.copy(SET_HOLDER).invert().multiply(SET_YAW)
}
/** how far the dustpan's tipped forward about the hand to empty it into the can (its mouth down), at the most: at this, held over the can by its pole
 * (bar's KIT.can.hand), its mouth is over the can's opening, just clear of its rim (item 1820: tipped 1.05 it swung back toward them, and held
 * lower it stood in the floor before the can, 6 cm down) */
export const PAN_TIP = 0.5
/** the broom's head across the handle's lean as it's swept (its width level, its face to where it's swept) (scratch) */
const HEAD_X = new THREE.Vector3(), HEAD_Z = new THREE.Vector3(), HEAD_M = new THREE.Matrix4()
const TURN_Q = new THREE.Quaternion(), TURN_HALF = new THREE.Quaternion().setFromAxisAngle(UP_Y, Math.PI / 2), SET_Q = new THREE.Quaternion()
const SET_B = new THREE.Vector3(), SET_HANG = new THREE.Vector3(), SET_G = new THREE.Vector3()
/** what a holder's userData says of their sweeping things */
export type SweepJob = { sweep?: number; broom?: boolean; broomLay?: number; panTip?: number; broomDown?: boolean; narrow?: number; toolsUp?: number }
/**
 * The dustpan and the broom as their holder's userData has them (hand positions in the frame they're drawn in): swept with (`sweep`: the
 * broom in the pose, the pan stood on the floor); carried (`broom`): the pan upright in the left hand by its pole, tipped forward about it
 * over the can (`panTip`), the broom upright in the right, or clipped behind the pan (`broomLay` 1, as they stand against the wall: the
 * pan turned with its mouth to them), eased between; level in the world however their holder leans (levelIn)
 */
export function poseSweepSet(broom: THREE.Object3D, pan: THREE.Object3D, job: SweepJob | undefined, handL: THREE.Vector3, handR: THREE.Vector3) {
  if (job?.sweep !== undefined) {
    const p = ownerSweepPose(job.sweep)
    broom.visible = true
    pan.visible = true
    broom.position.copy(p.foot)
    // (its head's width level, across the way the handle leans, its face pushing the glass over toward the pan (item 1328))
    HEAD_X.crossVectors(UP_Y, p.dir).normalize()
    HEAD_Z.crossVectors(HEAD_X, p.dir)
    broom.quaternion.setFromRotationMatrix(HEAD_M.makeBasis(HEAD_X, p.dir, HEAD_Z))
    pan.position.copy(p.pan)
    pan.quaternion.copy(PAN_SWEEP_Q)
    return
  }
  const carried = !!job?.broom
  broom.visible = carried
  pan.visible = carried
  if (!carried) return
  const lay = Math.min(1, Math.max(0, job?.broomLay ?? 0)), e = lay * lay * (3 - 2 * lay)
  levelIn(pan.parent, SET_LEVEL)
  // (the pan turned round as it's taken off the wall or put back (its mouth to them there), tipped forward over the can)
  TURN_Q.setFromAxisAngle(UP_Y, Math.PI * e)
  pan.quaternion.setFromAxisAngle(X_AXIS, Math.min(1, Math.max(0, job?.panTip ?? 0)) * PAN_TIP).premultiply(TURN_Q).premultiply(SET_LEVEL)
  pan.position.copy(handL).sub(SET_G.copy(PAN_HOLD).applyQuaternion(pan.quaternion))
  // (the broom: upright in the right hand, its head along the way they go (across them, it stood out into their side); clipped to the pan)
  SET_Q.copy(SET_LEVEL).multiply(TURN_HALF)
  SET_HANG.set(0, -BROOM_HOLD, 0).applyQuaternion(SET_LEVEL).add(handR)
  if (e <= 0) { broom.position.copy(SET_HANG); broom.quaternion.copy(SET_Q); return }
  SET_B.copy(BROOM_ON_PAN).applyQuaternion(pan.quaternion).add(pan.position)
  broom.position.lerpVectors(SET_HANG, SET_B, e)
  broom.quaternion.copy(SET_Q).slerp(pan.quaternion, e)
}
/** what a holder's userData says of the mop: carried (`mop`), worked over the floor (`mopping`, seconds in), its head at the world's point
 * `mopAt` (wrung out in its bucket's wringer, or taken up out of it and put back), upright */
export type MopJob = { mop?: boolean; mopping?: number; mopAt?: THREE.Vector3 }
const MOP_W = new THREE.Vector3()
/** how big a wet patch the mop's head leaves, in its own frame (its strips splay 0.095 out from the handle at the model's 1.0, TOOL_K on):
 * in the world as big as the mop's drawn */
const WET_R = 0.11 * TOOL_K, MOP_S3 = new THREE.Vector3()
/**
 * The mop as its holder's userData has it (hands in the frame it's drawn in); while it's worked over the floor, the boards left wet under its
 * head (WET, at the page's clock)
 */
export function poseMop(mop: THREE.Object3D, job: MopJob | undefined, handR: THREE.Vector3, scale = 1) {
  if (job?.mopping !== undefined) {
    const p = mopPose(job.mopping)
    mop.visible = true
    mop.position.copy(p.foot)
    mop.quaternion.setFromUnitVectors(UP_Y, p.dir)
    mop.getWorldPosition(MOP_W)
    WET.y = MOP_W.y
    WET.leave(MOP_W.x, MOP_W.z, WET_R * mop.getWorldScale(MOP_S3).x * scale)
    return
  }
  mop.visible = !!job?.mop || !!job?.mopAt
  if (!mop.visible) return
  levelIn(mop.parent, SET_LEVEL)
  mop.quaternion.copy(SET_LEVEL)
  if (job?.mopAt && mop.parent) { mop.parent.updateWorldMatrix(true, false); mop.position.copy(mop.parent.worldToLocal(MOP_W.copy(job.mopAt))); return }
  mop.position.set(0, -BROOM_HOLD, 0).applyQuaternion(SET_LEVEL).add(handR)
}
