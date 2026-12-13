// (item 1555, the owner's 「因地方狹窄彼此過去時會有擠壓身形讓彼此過的感覺」) A figure squeezing past someone where it's tight (game/guests/squeezePast):
// put on whoever moves them (their walker's group, bar's FIGURES) by the shop (shops/grill/guestbar/passSqueeze), drawn on the figure's own frame
// (StaffFigure's and FolkFigure's outer group, which nothing else turns or sizes): turned about their feet, leant off the other about their way,
// drawn in (narrower, the belly in, a touch taller); and the hands drawn in before them, a tray up a little, by the figures themselves.

import * as THREE from 'three'
import type { PassOut } from '@/game/guests/squeezePast'

/** what the shop's put on one (squeezePast's PassOut), and what their figure says back: sat (neither squeezing nor squeezed past); something held
 * before them that the shop lays things on (a server's tray: what's on it is the shop's to place), so it's whoever moves them that turns them, the
 * tray and all, and lifts the tray (GuestBar3D's servers) */
export type PassPose = PassOut & { sat: boolean; held: boolean }
export const newPassPose = (): PassPose => ({ k: 0, turn: 0, lean: 0, shrink: 0, tuck: 0, up: 0, sat: false, held: false })
/** by whoever moves them (their walker's group) */
export const PASS_POSES = new WeakMap<object, PassPose>()

/** the pose on a figure (its frame `o`): the nearest of what holds it, a few up, the shop's put one on */
export function passPoseOf(o: THREE.Object3D): PassPose | undefined {
  let q = o.parent
  for (let n = 0; q && n < 4; q = q.parent, n++) { const p = PASS_POSES.get(q); if (p) return p }
  return undefined
}

/** drawn in all the way: this much narrower across, front to back, and taller (of their size) */
export const SHRINK = { x: 0.07, z: 0.1, y: 0.03 }
const UP_Y = new THREE.Vector3(0, 1, 0), AHEAD_Z = new THREE.Vector3(0, 0, 1)
const Q_TURN = new THREE.Quaternion(), Q_LEAN = new THREE.Quaternion()

/**
 * The pose on the figure's own frame `o`: how much of each it can take now (0..1, eased by the figure: sat none; at a job with the hands, drawn in
 * only; a tray held, not turned): the turn, the lean, the drawing in. None (or no pose): as it stands. Nothing new made.
 */
export function applyPassPose(o: THREE.Object3D, p: PassPose | undefined, turn: number, lean: number, shrink: number) {
  const a = p ? p.turn * turn : 0, l = p ? p.lean * lean : 0, s = p ? p.shrink * shrink : 0
  if (a === 0 && l === 0) { if (o.quaternion.w !== 1) o.quaternion.identity() }
  else {
    // (turned about their feet, then leant about the way they face (their walker's): off the other, whichever way they're turned)
    Q_TURN.setFromAxisAngle(UP_Y, a)
    Q_LEAN.setFromAxisAngle(AHEAD_Z, l)
    o.quaternion.multiplyQuaternions(Q_LEAN, Q_TURN)
  }
  if (s === 0) { if (o.scale.x !== 1 || o.scale.y !== 1 || o.scale.z !== 1) o.scale.set(1, 1, 1) }
  else o.scale.set(1 - SHRINK.x * s, 1 + SHRINK.y * s, 1 - SHRINK.z * s)
}
