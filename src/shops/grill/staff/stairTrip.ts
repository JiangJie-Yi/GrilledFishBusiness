// (item 1366) The owner up the stair behind the staff's door and down it again (game/staff/stairWay's, in the door's own units): his way
// on it in his parent's frame, put where the door is; how high he stands as he goes (a hop a tread); how far back behind the door's pane he
// is; how far his futon's tipped up along the steps out before him (item 1364's, in his arms); and his drawing while he's at it, in turn
// with the stair's (bar's STAIR_DRAWN), his shadow off while he's wholly through (out on the lot behind the wall, where he really is).
//
// The stair's frame: `x` along the doorway (the eye's left looking in is -x), `y` up from its floor, `z` back from the pane (the door's
// group: its x, from the pane at -0.004, is the stair's depth; its z is the stair's along).

import * as THREE from 'three'
import { climbY, hopY, stairDown, stairUp } from '@/game/staff/stairWay'

/** the door's pane, back from its group's middle into the room (dining/staffDoor's stair pane, at -0.004) */
const PANE = -0.004
/** how far past the opening's wall at the top his middle goes before he's gone (the door's units): his half across, his mittens out (0.3
 * measured, tests/e2e/_bosssize.mjs outside git), and a margin */
export const STAIR_PAST = 0.4

/** the staff door's group in the scene `o` is in (named 'staff-door', dining/staffDoor), looked up once a scene */
const DOORS = new WeakMap<THREE.Object3D, THREE.Object3D>()
export function staffDoorOf(o: THREE.Object3D): THREE.Object3D | null {
  let root = o
  while (root.parent) root = root.parent
  let g = DOORS.get(root)
  if (!g || !g.parent) {
    g = root.getObjectByName('staff-door')
    if (g) DOORS.set(root, g)
  }
  return g ?? null
}
const W = new THREE.Vector3()
/** a point in `par`'s frame put into the stair's */
export function inStair(door: THREE.Object3D, par: THREE.Object3D, p: THREE.Vector3, out: THREE.Vector3) {
  door.worldToLocal(par.localToWorld(W.copy(p)))
  return out.set(W.z, W.y, W.x - PANE)
}
/** a point in the stair's frame put into `par`'s */
export function fromStair(door: THREE.Object3D, par: THREE.Object3D, q: THREE.Vector3, out: THREE.Vector3) {
  return par.worldToLocal(door.localToWorld(out.set(q.z + PANE, q.y, q.x)))
}
/** the way on from behind the door (`doorIn`, `par`'s frame, on the floor behind its pane) up the stair, through the opening at its top and
 * on past its wall (stairUp), `par`'s frame; the first point (behind the door) left off, it's the way's already. `halfW`: half the doorway */
export function stairWayUp(door: THREE.Object3D, par: THREE.Object3D, doorIn: THREE.Vector3, halfW: number) {
  const q = inStair(door, par, doorIn, new THREE.Vector3())
  return stairUp({ x: q.x, z: q.z }, halfW, STAIR_PAST).slice(1).map((s) => fromStair(door, par, new THREE.Vector3(s.x, s.y, s.z), new THREE.Vector3()))
}
/** the way down from past the opening's wall at its top to behind the door (`doorIn`), `par`'s frame; `doorIn` itself left off */
export function stairWayDown(door: THREE.Object3D, par: THREE.Object3D, doorIn: THREE.Vector3, halfW: number) {
  const q = inStair(door, par, doorIn, new THREE.Vector3())
  return stairDown({ x: q.x, z: q.z }, halfW, STAIR_PAST).slice(0, -1).map((s) => fromStair(door, par, new THREE.Vector3(s.x, s.y, s.z), new THREE.Vector3()))
}
const Q = new THREE.Vector3(), Q2 = new THREE.Vector3()
/** where he is on it (`p`, `par`'s frame): how far back behind the door's pane (the stair's units; before it, less than 0), and how high he
 * stands there (`par`'s frame): a hop a tread (hopY) */
export function onStair(door: THREE.Object3D, par: THREE.Object3D, p: THREE.Vector3, out: { y: number; back: number }) {
  const q = inStair(door, par, p, Q)
  out.back = q.z
  q.y = hopY(q.z)
  out.y = fromStair(door, par, q, Q2).y
  return out
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), DS = new THREE.Vector3()
/** how far his futon in his arms is tipped up (radians, its far end up) as he goes on the stair: along the steps under it, from its near end
 * (`near` out before him) to its far end (`far`), both the world's; level before the stair's foot and over the landing. `p`: where he is,
 * `yaw` his heading, both `par`'s frame */
export function futonTip(door: THREE.Object3D, par: THREE.Object3D, p: THREE.Vector3, yaw: number, near: number, far: number) {
  const k = 1 / (door.getWorldScale(DS).x || 1), ps = par.getWorldScale(DS).x || 1
  const fx = Math.sin(yaw) / ps, fz = Math.cos(yaw) / ps
  const a = inStair(door, par, A.set(p.x + fx * near, p.y, p.z + fz * near), A)
  const b = inStair(door, par, B.set(p.x + fx * far, p.y, p.z + fz * far), B)
  const run = (far - near) * k
  return run > 1e-6 ? Math.atan2(climbY(b.z) - climbY(a.z), run) : 0
}
/** each group in `o` (and `o`) drawn in this order (three draws a mesh in its nearest group's): 0 their own again. Once a change */
export function drawnInTurn(o: THREE.Object3D, order: number) {
  if ((o.userData.stairOrder ?? 0) === order) return
  o.userData.stairOrder = order
  o.traverse((c) => {
    if (!(c as THREE.Group).isGroup && c !== o) return
    if (c.userData.ownOrder === undefined) c.userData.ownOrder = c.renderOrder
    c.renderOrder = order === 0 ? c.userData.ownOrder : order
  })
}
/** each mesh in `o` casting its shadow as it would (`on`), or none. Once a change */
export function shadowsCast(o: THREE.Object3D, on: boolean) {
  if ((o.userData.stairShade ?? true) === on) return
  o.userData.stairShade = on
  o.traverse((c) => {
    const m = c as THREE.Mesh
    if (!m.isMesh) return
    if (on) { if (m.userData.ownCast !== undefined) m.castShadow = m.userData.ownCast }
    else { m.userData.ownCast = m.castShadow; m.castShadow = false }
  })
}
