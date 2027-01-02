// What the owner's own rounds out over the floor share (guestbar/lanternRound's to the stone lantern; item 1884: guestbar/fanRound's to the wall fan, its
// figure of him the same one): his way as points and running lengths, which way he faces, how high the floor has him.
import * as THREE from 'three'
import { type Dais, daisOut } from '@/game/world/daisEdge'
import { BOSS_BED } from '@/shops/grill/bar'
import { DAIS_BOARDS, DAIS_FLOOR, DAIS_PTS, DAIS_STAND, daisIn, floorWay } from '@/shops/grill/staff/daisFrame'
import { type OwnerPose, ownerOverDais } from './doorStand'

const V1 = new THREE.Vector3(), L_A = new THREE.Vector3(), L_B = new THREE.Vector3()
/** (item 1843) which way `o` faces, in `par`'s frame */
export function facing(o: THREE.Object3D, par: THREE.Object3D) {
  o.getWorldDirection(V1)
  L_A.setFromMatrixPosition(o.matrixWorld); L_B.copy(L_A).add(V1)
  par.worldToLocal(L_A); par.worldToLocal(L_B)
  return Math.atan2(L_B.x - L_A.x, L_B.z - L_A.z)
}

/**
 * (item 2046) One of his ways home (BOSS_BED.home's, its frame's) brought right to `home`, his own figure's place: over the kitchen's floor they stop at the clear floor before it, and setting off on a round
 * from there, or let go back to himself there, he was put 0.37 on in a frame. That floor keeps its own height, his place its own (on its boards).
 */
export function rightHome(way: THREE.Vector3[], home: THREE.Vector3) {
  const e = way[way.length - 1]
  if (Math.hypot(e.x - home.x, e.z - home.z) > 0.02) way.push(home.clone())
  else e.y = home.y
  return way
}
/** a way's points' running lengths, up and down with it (item 1430: over the steps he's as much slower along as he goes up or down them, not
 * down a step in the time the flat of it takes) */
export function runOf(pts: THREE.Vector3[]) {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
  return cum
}
/** where along a way `d` is: its point and the way it goes there */
export function along(pts: THREE.Vector3[], cum: number[], d: number, at: THREE.Vector3, go: THREE.Vector3) {
  let i = 1
  while (i < pts.length - 1 && cum[i] < d) i++
  const a = pts[i - 1], b = pts[i], seg = cum[i] - cum[i - 1]
  const k = seg > 1e-6 ? Math.min(1, Math.max(0, (d - cum[i - 1]) / seg)) : 1
  at.copy(a).lerp(b, k)
  go.copy(b).sub(a).setY(0)
}


/** (item 1457) the kitchen's dais in his frame where his way has him on it: its block's top, or its boards' at his place (staff/daisFrame's) */
const ON_DAIS: Dais = { pts: DAIS_PTS, top: 0 }
/**
 * (item 1457) His feet's height (`at`'s y, the way in's frame) on the floor's level, the customers' or the kitchen's dais's: up onto the dais and down off it
 * as his round bottom has him, none of it in its edge, leant, rocked and squashed as his figure is (guestbar/doorStand's ownerOverDais). His way's height it
 * was, straight from a point on the one to the next on the other, and his front went into the dais's edge as he came up to it (5.6 cm on the way out,
 * tests/e2e/_hands1452.mjs outside git), his back as he stepped down off it. How far over the customers' floor that has him while his middle's off the dais
 * (his soft shadow's there); -1 off the floor's level (the door's steps and the street: his way's own heights). His place's on its boards: as far as he's
 * come off them or gone onto them (floorWay's), the dais's top that much higher, not the customers' floor
 */
export function onFloor(par: THREE.Object3D, r: { pts: THREE.Vector3[]; d: number; yaw: number }, at: THREE.Vector3, dt: number, pose: OwnerPose | undefined) {
  const f = BOSS_BED.frame
  if (!f) return -1
  daisIn(f, par)
  const lv = floorWay(r.pts, r.d)
  if (lv < 0) return -1
  ON_DAIS.top = DAIS_STAND.top + lv
  at.y = Math.max(DAIS_FLOOR.y, ownerOverDais(ON_DAIS, Math.max(0, DAIS_BOARDS.y - ON_DAIS.top), at.x, at.z, r.yaw, dt, pose))
  return daisOut(DAIS_STAND, at.x, at.z) > 0 ? at.y - DAIS_FLOOR.y : 0
}
