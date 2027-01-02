import * as THREE from 'three'
import { OWNER_IN_STAFF, PEOPLE_SCALE, STAFF_SCALE } from './fixedSizes'
import { rimmedOblong } from '@/scene/people/trayGeometry'
import { OBON_FIG } from '@/game/service/obon'
import { SERVE_TOP, newStationPose } from '@/shops/grill/kitchen/SakeStation'
import { RICE_BEATS, SOUP_BEATS, beatsLength } from '@/game/kitchen/sides'
import { AT_THE_POT, FILLING, type Room } from '@/game/staff/shortArm'

// (item 1524: the people's and the staff's scales are in fixedSizes, which imports nothing; handed on from here as they were)
export { OWNER_IN_STAFF, PEOPLE_SCALE, STAFF_SCALE }
export const OWNER_HAND = new THREE.Vector3()
/** the sake station's pour as it's drawn this frame (item 177): the bottle and the tokkuri's poses, and the pourer's hands in the world (on
 * while the pour's on); where the tokkuri's server holds their tray, and the way they face */
export const STATION_POSE = newStationPose()
export const SAKE_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }
export const SAKE_HANDS_ON = { v: false }
/** the hands of the one filling a bowl of rice or of soup (items 205, 206: SideBowls' poses), in the world, and whether one's filling now */
export const BOWL_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3(), room: FILLING as Room }
export const BOWL_HANDS_ON = { v: false }
/** (item 387) the plater's hands stirring the soup (the world's): the right on the dipper over the pot's near rim, the left on its rim (item 2012: how they come to it) */
export const STIR_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3(), room: AT_THE_POT }
export const STIR_HANDS_ON = { v: false }
/** (item 392) the plater's hands grating daikon at the rice-ball counter's grater (the world's): the right on the daikon, up and down the
 * grater, the left holding the grater's near end */
export const GRATE_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }
export const GRATE_ON = { v: false }
/** a customer's bowls left at the serving counter for a server (the counter's own frame: its left end, clear of the takeaways in its middle
 * and the sake at its right), and where the one setting them down or taking them up stands */
// (0.04 further left since the counter's 0.1 longer (items 254, 286))
// (item 660, the Tester window's: the soup bowl stood over the cloth's left edge (the cloth x -0.235 to 0.185 on the top, -0.5 to 0.5), its
// foot half on the cloth, a 3.5 mm step under it: both bowls (each about 0.1 across) now on the bare slats to the cloth's left, the soup 1.5 cm
// clear of it, the rice 1.8 cm left of the soup and 1.6 cm in from the top's end; the one taking them up stood between them)
export const BOWL_PASS = { rice: new THREE.Vector3(-0.42, SERVE_TOP, -0.035), soup: new THREE.Vector3(-0.30, SERVE_TOP, -0.035), front: new THREE.Vector3(-0.36, 0, 0.47) }
export const RICE_LEN = beatsLength(RICE_BEATS), SOUP_LEN = beatsLength(SOUP_BEATS)
/** seconds: the bowls set down at the counter; taken up onto a tray; set down at a place */
export const BOWL_PUT_S = 0.5, BOWL_UP_S = 0.45, BOWL_SET_S = 0.6
/** (item 207) how many sets a server takes out on one tray (the second to a seat along the same counter after the first): one at a time, the plater waited for
 * each customer's to be carried out before he could fill the next, and in a rush those who'd asked for rice and soup sat on half an hour after their fish, waiting
 * for them (where they wait at the counter, two rows at its left end: game/service/passSpots) */
export const TRAY_SETS = 2
/** (item 207) how long (the shop's minutes) customers' bowls wait at the counter before they're taken ahead of food ready at the plating place */
export const BOWLS_LATE = 6
export const SAKE_TRAY = new THREE.Vector3()
export const SAKE_TRAY_YAW = { v: 0 }
export const OWNER_BONE = new THREE.Vector3()
/** the owner's tray: a server's rimmed lacquered one (scene/trayGeometry, item 249: a flat black disc, it read as "a black plate"); item 1420:
 * the servers' oblong one (game/service/obon, 38 by 28), what's on it laid as on theirs (it was a round one 25 cm across, 30 cm plates on it) */
export const OWNER_TRAY_GEO = rimmedOblong(OBON_FIG.w, OBON_FIG.d, OBON_FIG.h, OBON_FIG.t, OBON_FIG.corner)
/** (item 2044) the point of a round lid's rim nearest `from` (the shop's frame), where it is just now, in `out`; its own box found once */
const LID_BOX = new WeakMap<THREE.Object3D, THREE.Box3>(), RIM_AT = new THREE.Vector3(), LID_M = new THREE.Matrix4()
export const LID_BY = new THREE.Vector3()
export function lidEdge(lid: THREE.Object3D, from: THREE.Vector3, out: THREE.Vector3) {
  let box = LID_BOX.get(lid)
  if (!box) {
    box = new THREE.Box3()
    LID_M.copy(lid.matrixWorld).invert()
    const part = new THREE.Box3(), to = new THREE.Matrix4()
    lid.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); if (g.boundingBox) box!.union(part.copy(g.boundingBox).applyMatrix4(to.multiplyMatrices(LID_M, o.matrixWorld))) })
    LID_BOX.set(lid, box)
  }
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, r = Math.min(box.max.x - box.min.x, box.max.z - box.min.z) / 2
  let best = Infinity
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    RIM_AT.set(cx + Math.cos(a) * r, box.min.y + 0.01, cz + Math.sin(a) * r).applyMatrix4(lid.matrixWorld)
    const d = RIM_AT.distanceToSquared(from)
    if (d < best) { best = d; out.copy(RIM_AT) }
  }
  return out
}
