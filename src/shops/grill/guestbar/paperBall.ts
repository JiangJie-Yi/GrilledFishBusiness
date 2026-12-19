import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BALL_UP_AT, BALL_UP_S, CRUMPLE_AT, CRUMPLE_S } from '@/game/service/barWipe'
import { NO_RAY } from '@/scene/interact/pickable'
import { INK } from './part'

/**
 * (item 1186, the owner's 「然後客人離開在收桌上的墊紙時，是縮小再不見，這樣不太對，應該是有揉捏的感覺，把它捏成紙團或直接收走，最後記得進垃圾桶。」)
 * A place's used paper (敷紙, item 1157) as it's cleared: crumpled up in the server's hands once its plate's lifted off it (item 1421: and its
 * soy dish; barTableware's ShikiPapers
 * gathers the sheet in toward its middle as SHIKI.swap's `off` runs, and the ball grows there, squeezed three times as it forms), set on the
 * plates on the tray, carried to the sink with them and tossed into the rubbish bin there, its lid up for it. GuestBar3D places the balls
 * (one instanced draw, one a place); what the paper adds to the bin is binThrow's (service), as it was before. Times in the clearing's own
 * seconds (clearTake's `t`, game/service/barWipe's CLEAR_BEAT: the plate reached for in 0.3, lifted onto the tray in 0.35; item 1421: the
 * place's soy dish then moved off the paper, and the paper crumpled up after it; the ball on the plates as the cloth goes out); at the sink in
 * the tip's (`drop`: its plates into the basin in 0.45).
 */
/** the ball's size (the bar's frame: a 0.6 by 0.34 sheet of washi, crumpled; at 0.042 it stood over the plates like a second dish) */
export const BALL_R = 0.034
/** when the sheet's crumpling starts and how long it takes; when the made ball's set on the plates on the tray, and how long that takes (off the
 * bar before the wipe's first stroke comes by). (Item 1421: it began as the plate was a little up off it, the place's soy dish still stood on
 * it; now once that's off it, before them on the bar: barWipe's) */
export { CRUMPLE_AT, CRUMPLE_S, BALL_UP_AT, BALL_UP_S }
/** at the sink: how long its toss takes, off the plates into the rubbish bin's mouth and down into it (the plates go into the basin meanwhile) */
export const TOSS_S = 0.42
/** how far up the plates' top is over where the stack's bottom one sits (a round plate's depth), and the ball's rest on it */
const PLATE_TOP = 0.0198

/** a crumpled ball of paper: an icosphere of 80 faces, each corner pushed in or out a little by where it is (the same for a corner every face
 * shares, so it holds together), a touch flattened; its faces lit each flat (crumpled creases); the sphere's own UVs, the sheet's print in
 * patches over it */
export const PAPER_BALL_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1)
  const p = g.attributes.position as THREE.BufferAttribute
  const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s) }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 0.8 + 0.32 * hash(Math.round(x * 1000), Math.round(y * 1000), Math.round(z * 1000))
    p.setXYZ(i, x * k * BALL_R, y * k * 0.86 * BALL_R, z * k * BALL_R)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  // (item 1239: drawn with the papers' material (barTableware's SHIKI_MAT), which reads each copy's print, 0 or 1: a crumpled one's A, the
  // print in patches over it either way)
  g.setAttribute('shikiSide', new THREE.InstancedBufferAttribute(new Float32Array(64), 1))
  return g
})()

/** (item 1670, the owner's 「衛生紙球要有黑邊」) the balls' ink line, as round everything else at the bar: their shape welded (its faces' corners
 * shared, so the line isn't broken at its creases), pushed out BALL_INK along its smoothed normals, drawn by its back faces in the shop's ink */
const BALL_INK = 0.0026
const BALL_INK_GEO = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', PAPER_BALL_GEO.attributes.position)
  const w = mergeVertices(g, 1e-6)
  w.computeVertexNormals()
  const p = w.attributes.position as THREE.BufferAttribute, n = w.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * BALL_INK, p.getY(i) + n.getY(i) * BALL_INK, p.getZ(i) + n.getZ(i) * BALL_INK)
  w.deleteAttribute('normal')
  w.computeBoundingSphere()
  return w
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

/** the ball's scale as it's crumpled (c: the crumpling's progress, 0..1): none till the sheet's been gathered a third of the way in, then
 * grown, and squeezed in the hands three times as it forms (squashed and drawn up by turns, less each time as it firms) */
export function ballSqueeze(c: number, out: THREE.Vector3) {
  const f = Math.min(1, Math.max(0, (c - 0.3) / 0.7)), g = f * f * (3 - 2 * f)
  const q = Math.sin(c * Math.PI * 6) * 0.24 * (1 - 0.65 * f)
  return out.set(g * (1 + q), g * (1 - q), g * (1 + q * 0.6))
}

/** (item 1406) how far from a plate's middle the balls are put with a bottle stood on it (service's GLASS_ON, 3 cm off its middle), on the side away from
 * it: the hand that puts them there clear of it too (put in the middle, the ball was in the bottle, and 2 cm of the hand) */
const BALL_BY = 0.075
/** where a ball rests on the tray's plates (the bar's frame): over the stack's top plate, `j` of `n` balls side by side across the tray (its
 * right, as the server faces `yaw`); with a bottle on the plate (`by`: which way it is from the plate's middle), across from it */
export function ballOnTray(tray: THREE.Vector3, plates: number, yaw: number, j: number, n: number, by: { x: number; z: number } | null, out: THREE.Vector3) {
  const across = (j - (n - 1) / 2) * BALL_R * 1.7, y = tray.y + 0.006 + Math.max(0, plates - 1) * 0.026 + PLATE_TOP + BALL_R * 0.78
  if (by) return out.set(tray.x - by.x * BALL_BY + by.z * across, y, tray.z - by.z * BALL_BY - by.x * across)
  return out.set(tray.x + Math.cos(yaw) * across, y, tray.z - Math.sin(yaw) * across)
}

/** where a ball not out is put (nothing drawn) */
export const BALL_NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** each place's ball's own turn (as it lies), made once */
export const BALL_TURN = Array.from({ length: 16 }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 1.3, i * 2.1 + 0.4, i * 0.7)))
