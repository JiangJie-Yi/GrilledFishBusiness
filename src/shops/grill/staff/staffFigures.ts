// (item 1264: moved out of StaffWords.tsx as they were, item 845's, for staff/closedTalk too (whom the owner turns to); a component file
// exporting more than components loses React's fast refresh) finding one of the staff's figures in the room
import type * as THREE from 'three'

/** (item 845) every figure the scene has for one of the staff: the second cook has two while he's out for the floor (his own at the board,
 * Roasting's, and the one GuestBar3D walks), the third cook as the plater too; into `into` */
export function figuresOf(scene: THREE.Object3D, id: string, into: THREE.Object3D[]) {
  into.length = 0
  scene.traverse((q) => { if (q.userData.staffId === id) into.push(q) })
  return into
}
/** shown, it and all it's in, and not faded out of a doorway */
export const chainShown = (o: THREE.Object3D) => {
  // (item 1391: nor wholly through the staff's door, up the stair behind it or down it (roasting/crewWalk's): behind the wall over the door)
  for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible || (q.userData.fade ?? 1) < 0.5 || q.userData.stairDeep) return false
  return true
}
/** of them the one shown just now (the stand-in out walking, item 845: the first found was the one at the board, hidden, and what he said out
 * on the floor never showed), else the first still in the scene */
export function shownOf(list: THREE.Object3D[]) {
  for (const q of list) if (q.parent && chainShown(q)) return q
  for (const q of list) if (q.parent) return q
  return null
}
/** one of them gone from the scene (let go of at once, looked for again) */
export const anyGone = (list: THREE.Object3D[]) => {
  for (const q of list) if (!q.parent) return true
  return false
}
