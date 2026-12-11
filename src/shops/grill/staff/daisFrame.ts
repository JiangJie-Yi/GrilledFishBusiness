// (item 1457) The kitchen's dais (roasting/kitchen's DAIS_CORNERS, DAIS_LEVELS) in the frame of whoever's walked by it on a way of their own, found again
// each time it's wanted (a frame's moved in the editor): the owner on his way (staff/Boss) and his figure out to the stone lantern (guestbar/lanternRound).
// Its corners and its block's top (where one stands on it on one's way, floorAt's, and none of one's to be under: the edge of what's drawn; its boards are a
// hair over it, a plane), its boards' top (walked by the keys, the owner's on them; at one's own place on the dais), the customers' floor round it
import * as THREE from 'three'
import { type Dais, OWNER_BOTTOM, daisStand, wayLevel } from '@/game/world/daisEdge'
import { DAIS_CORNERS, DAIS_LEVELS } from '@/shops/grill/roasting/kitchen'

export const DAIS_PTS: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]]
export const DAIS_STAND: Dais = { pts: DAIS_PTS, top: 0 }
export const DAIS_BOARDS = { y: 0 }
export const DAIS_FLOOR = { y: 0 }
const V = new THREE.Vector3()
/** the dais into `par`'s frame, from the kitchen's (`f`: BOSS_BED.frame, roasting/kitchen's) */
export function daisIn(f: THREE.Object3D, par: THREE.Object3D) {
  for (let i = 0; i < 4; i++) {
    par.worldToLocal(f.localToWorld(V.copy(DAIS_CORNERS[i])))
    DAIS_PTS[i][0] = V.x; DAIS_PTS[i][1] = V.z
  }
  DAIS_STAND.top = par.worldToLocal(f.localToWorld(V.set(0, DAIS_LEVELS.top, 0))).y
  DAIS_BOARDS.y = par.worldToLocal(f.localToWorld(V.set(0, DAIS_LEVELS.boards, 0))).y
  DAIS_FLOOR.y = par.worldToLocal(f.localToWorld(V.set(0, DAIS_LEVELS.floor, 0))).y
}
const RAISED: Dais = { pts: DAIS_PTS, top: 0 }
/** on the floor's level near the dais, how high the owner stands at (x, z), upright (`size`: the frame's units to one of his): the customers' floor away
 * from it, the dais's top over it (`up` higher: on his way, as far as he's come off its boards or gone onto them, floorWay's), as high between as his round
 * bottom lets him be (game/world/daisEdge's daisStand). After daisIn */
export function daisGround(x: number, z: number, size = 1, up = 0) {
  RAISED.top = DAIS_STAND.top + up
  return Math.max(DAIS_FLOOR.y, daisStand(OWNER_BOTTOM, x, z, size, RAISED))
}
/** how far over the dais's block one's way has them `d` along it, if it's on the floor's level there (game/world/daisEdge's wayLevel), else -1. After daisIn */
export const floorWay = (pts: readonly THREE.Vector3[], d: number) => wayLevel(pts, d, DAIS_FLOOR.y, DAIS_STAND.top, DAIS_BOARDS.y)
