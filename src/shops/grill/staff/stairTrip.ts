// (item 1366) The owner up the stair behind the staff's door and down it again (game/staff/stairWay's, in the door's own units): his way
// on it in his parent's frame, put where the door is; how high he stands as he goes (a hop a tread); how far back behind the door's pane he
// is; how far he leans back and tips his futon up (item 1364's, in his arms) as he takes it up; and his drawing while he's at it, in turn
// with the stair's (STAIR_DRAWN, STAIR_SEEN), his shadow off while he's wholly through (out on the lot behind the wall, where he really is).
//
// The stair's frame: `x` along the doorway (the eye's left looking in is -x), `y` up from its floor, `z` back from the pane (the door's
// group: its x, from the pane at -0.004, is the stair's depth; its z is the stair's along).

import * as THREE from 'three'
import { carryTilt, hopY, stairDown, stairUp } from '@/game/staff/stairWay'

/** the door's pane, back from its group's middle into the room (dining/staffDoor's stair pane, at -0.004) */
const PANE = -0.004
/** how far past the opening's wall at the top his middle goes before he's gone (the door's units): his half across, his mittens out (0.3
 * measured, tests/e2e/_bosssize.mjs outside git), and a margin */
export const STAIR_PAST = 0.4
/**
 * The stair behind the staff's door drawn after everything else that's opaque, in turn (the groups' order: three draws a group's meshes in
 * its order): its picture, the doorway marked where it's seen (STAIR_DRAWN, dining/staffDoor's); the depth of what it shows there (+1);
 * whoever's going through the door or up or down it (the owner's groups, +2), seen there before the steps, the walls, the ceiling behind
 * them and hidden by those before them; the pane's own depth back again and the mark gone (+3), for what's see-through, drawn after, to be
 * hidden by it as before
 */
export const STAIR_DRAWN = 2000
/** (Boss's, each frame) whether the owner's at the staff's door going through it or on the stair behind (`through`: the stair drawn in turn
 * with him, STAIR_DRAWN), and wholly through it (`deep`): drawn then only where its doorway's seen (dining/staffDoor), not where he really
 * is, out on the lot behind that wall */
export const STAIR_SEEN = { through: false, deep: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stairSeen: STAIR_SEEN })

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
const DS = new THREE.Vector3()
/** how far into the stair's lean and tip (game/staff/stairWay's STAIR_LOAD, carryTilt) one going up it with a load before them is (0..1), `back`
 * behind the door's pane (onStair's): the load's near face `near` out before their feet, `len` long, the world's */
export function carryTiltAt(door: THREE.Object3D, back: number, near: number, len: number) {
  const k = 1 / (door.getWorldScale(DS).x || 1)
  return carryTilt(back, near * k, len * k)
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
