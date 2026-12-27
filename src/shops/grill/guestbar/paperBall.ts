import * as THREE from 'three'
import { BALL_UP_AT, BALL_UP_S, CRUMPLE_AT, CRUMPLE_S } from '@/game/service/barWipe'
import { NO_RAY } from '@/scene/interact/pickable'
import { BALL_R, ballGeometry } from '@/shops/grill/roasting/placemats'
import { INK } from './part'

/**
 * (item 1186, the owner's 「然後客人離開在收桌上的墊紙時，是縮小再不見，這樣不太對，應該是有揉捏的感覺，把它捏成紙團或直接收走，最後記得進垃圾桶。」)
 * A place's used paper (敷紙, item 1157) as it's cleared: crumpled up in the server's hands once its plate's lifted off it (item 1421: and its
 * soy dish; roasting/placemats' ShikiPapers gathers the sheet in as SHIKI.swap's `off` runs, folds standing up all over it, till it's a ball), set on the
 * tray by the plates (item 1831: where the round's clearing left it room, game/service/clearedTray's looseOn), carried to the sink with them and tossed into the rubbish bin there, its lid up for it. GuestBar3D places the balls
 * (one instanced draw, one a place); what the paper adds to the bin is binThrow's (service), as it was before. Times in the clearing's own
 * seconds (clearTake's `t`, game/service/barWipe's CLEAR_BEAT: the plate reached for in 0.3, lifted onto the tray in 0.35; item 1421: the
 * place's soy dish then moved off the paper, and the paper crumpled up after it; the ball on the plates as the cloth goes out); at the sink in
 * the tip's (`drop`: its plates into the basin in 0.45).
 */
/** when the sheet's crumpling starts and how long it takes; when the made ball's set on the plates on the tray, and how long that takes (off the
 * bar before the wipe's first stroke comes by). (Item 1421: it began as the plate was a little up off it, the place's soy dish still stood on
 * it; now once that's off it, before them on the bar: barWipe's) */
export { CRUMPLE_AT, CRUMPLE_S, BALL_UP_AT, BALL_UP_S, BALL_R }
/** at the sink: how long its toss takes, off the plates into the rubbish bin's mouth and down into it (the plates go into the basin meanwhile) */
export const TOSS_S = 0.42
/** how far up a ball's middle is over what it lies on (its underside pushed in) */
export const BALL_REST = BALL_R * 0.78

/** (item 1957) a crumpled ball of paper: the sheet itself as its crumpling leaves it (roasting/placemats), about its own middle, so the one's the other as it's taken over here: it was
 * another shape that grew where the sheet shrank. One of its copies for each place's; which print it's of, told as it's made (tellSheet) */
export const PAPER_BALL_GEO = ballGeometry(16)

/** (item 1670, the owner's 「衛生紙球要有黑邊」) the balls' ink line, as round everything else at the bar: their shape pushed out BALL_INK from its
 * middle, drawn by its back faces in the shop's ink (item 1957: the sheet's plain back outside, its faces turned round for it) */
const BALL_INK = 0.0026
const BALL_INK_GEO = (() => {
  const g = new THREE.BufferGeometry()
  const p = (PAPER_BALL_GEO.attributes.position as THREE.BufferAttribute).clone(), at = PAPER_BALL_GEO.index!.array, back: number[] = [], v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.setLength(v.length() + BALL_INK); p.setXYZ(i, v.x, v.y, v.z) }
  for (let i = 0; i < at.length; i += 3) back.push(at[i], at[i + 2], at[i + 1])
  g.setAttribute('position', p)
  g.setIndex(back)
  g.computeBoundingSphere()
  return g
})()
const BALL_INK_MAT = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
/** (item 1670) give the balls' instanced mesh its line, once: one more instanced draw, on the balls' own instance matrices (the very same
 * buffer, so it's moved, grown, squeezed and tossed with them, nothing to keep in step); in the scene from the start with them */
export function inkBalls(balls: THREE.InstancedMesh) {
  const ink = new THREE.InstancedMesh(BALL_INK_GEO, BALL_INK_MAT, balls.count)
  ink.instanceMatrix = balls.instanceMatrix
  ink.frustumCulled = false
  ink.raycast = NO_RAY
  ink.name = 'paper-balls-ink'
  ink.userData.inked = true
  balls.add(ink)
}

/** where a ball not out is put (nothing drawn) */
export const BALL_NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** each place's ball's own turn (as it lies), made once */
export const BALL_TURN = Array.from({ length: 16 }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 1.3, i * 2.1 + 0.4, i * 0.7)))
