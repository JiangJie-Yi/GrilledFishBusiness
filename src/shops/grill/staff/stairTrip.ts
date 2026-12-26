// (item 1366) The owner up the stair behind the staff's door and down it again (game/staff/stairWay's, in the door's own units): his way
// on it in his parent's frame, put where the door is; how high he stands as he goes (a hop a tread); how far back behind the door's pane he
// is; how far he leans back and tips his futon up (item 1364's, in his arms) as he takes it up; and his drawing while he's at it, in turn
// with the stair's (STAIR_DRAWN, STAIR_SEEN), his shadow off while he's wholly through (out on the lot behind the wall, where he really is).
//
// The stair's frame: `x` along the doorway (the eye's left looking in is -x), `y` up from its floor, `z` back from the pane (the door's
// group: its x, from the pane at -0.004, is the stair's depth; its z is the stair's along).

import * as THREE from 'three'
import { STAIR_GAIT, carryTilt, heelLift, hopY, stairDown, stairUp, type StairGait } from '@/game/staff/stairWay'

/** the door's pane, back from its group's middle into the room (dining/staffDoor's stair pane, at -0.004) */
const PANE = -0.004
/** how far past the opening's wall at the top his middle goes before he's gone (the door's units): his half across, his mittens out (0.3
 * measured, tests/e2e/_bosssize.mjs outside git), and a margin */
export const STAIR_PAST = 0.4
/**
 * The stair behind the staff's door drawn after everything else that's opaque, in turn (the groups' order: three draws a group's meshes in
 * its order): its picture, the doorway marked where it's seen (STAIR_DRAWN, dining/staffDoor's); the depth of what it shows there (+1);
 * whoever's going through the door or up or down it and isn't wholly through yet (+2: stairTurn's), seen there before the steps, the walls,
 * the ceiling behind them and hidden by those before them, and in the room where they still are; the doorway held (+3: what's drawn next
 * only where it's seen, dining/staffDoor's); whoever's wholly through (+4), seen only there, not out on the lot behind the wall where they
 * really are; the pane's own depth back again and the mark gone (+5), for what's see-through, drawn after, to be hidden by it as before.
 * (Item 1391: the owner was the only one up it and was held to the doorway as he was wholly through, all of what's drawn at +2 with him;
 * one of the staff at the door behind another wholly through would have been cut off at the doorway's edge, the half still in the room)
 */
export const STAIR_DRAWN = 2000
/** (item 1391) the turn one at the staff's door or on the stair behind it is drawn in (STAIR_DRAWN's): wholly through it or not */
export const stairTurn = (deep: boolean) => STAIR_DRAWN + (deep ? 4 : 2)
/** (dining/staffDoor's, each frame and as it's drawn) whether anyone's at the staff's door going through it or on the stair behind (`through`:
 * the stair drawn in turn with them, STAIR_DRAWN), and anyone wholly through it (`deep`): drawn then only where its doorway's seen, not where
 * they really are, out on the lot behind that wall. Item 1391: all of them (atStair), the owner's alone overwritten each frame before */
export const STAIR_SEEN = { through: false, deep: false }
/** (item 1391) each one at the staff's door or on the stair behind it (the owner, those of the staff who live upstairs): their id, whether
 * wholly through, and the door's frame they last said so in (DOOR_FRAME). A few at most: a list looked through by index, nothing new made a
 * frame (a Map's iterator was, each frame the door asked, anyone there or not) */
const AT_STAIR: { id: string; deep: boolean; at: number }[] = []
/** (item 1391) the door's frames, one each time it asks in its own frame (stairSeenNow(true), dining/staffDoor's useFrame) */
let DOOR_FRAME = 0
/** (item 1391) one not heard from in more of the door's frames than this is let go of: gone mid-way (drawn afresh, the page left), or not
 * drawn. By the door's frames, not the clock: by 250 ms, a frame of a third of a second (as one of them came in to work) let everyone go
 * for a frame, the doorway not held, whoever was wholly through hidden by the door's pane (tests/e2e/_stairs1391.mjs outside git) */
const STAIR_STALE = 2
const claimOf = (id: string) => {
  for (let k = 0; k < AT_STAIR.length; k++) if (AT_STAIR[k].id === id) return k
  return -1
}
/** (item 1391; each one's own, each frame) `id` at the staff's door or on the stair behind it (`on`: within a step of its pane, in front or
 * behind), and wholly through it (`deep`); not, let go of */
export function atStair(id: string, on: boolean, deep: boolean) {
  const k = claimOf(id)
  if (!on) { if (k >= 0) AT_STAIR.splice(k, 1); return }
  if (k >= 0) { AT_STAIR[k].deep = deep; AT_STAIR[k].at = DOOR_FRAME } else AT_STAIR.push({ id, deep, at: DOOR_FRAME })
}
/** (item 1391) STAIR_SEEN as everyone has it just now; `frame`: asked in the door's own frame (once a frame), a frame of its on */
export function stairSeenNow(frame = false) {
  if (frame) DOOR_FRAME++
  let through = false, deep = false
  for (let k = AT_STAIR.length - 1; k >= 0; k--) {
    const c = AT_STAIR[k]
    if (DOOR_FRAME - c.at > STAIR_STALE) { AT_STAIR.splice(k, 1); continue }
    through = true
    if (c.deep) deep = true
  }
  STAIR_SEEN.through = through; STAIR_SEEN.deep = deep
  return STAIR_SEEN
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stairSeen: STAIR_SEEN, __atStair: AT_STAIR })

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
/** (item 1950) a point of the world's put into the stair's frame; one of the stair's out in the world */
export function worldInStair(door: THREE.Object3D, p: THREE.Vector3, out: THREE.Vector3) {
  door.worldToLocal(W.copy(p))
  return out.set(W.z, W.y, W.x - PANE)
}
export const stairInWorld = (door: THREE.Object3D, x: number, y: number, z: number, out: THREE.Vector3) => door.localToWorld(out.set(z + PANE, y, x))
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
 * stands there (`par`'s frame): a hop a tread (hopY), as `gait` hops (the owner's, or the staff's: item 1391) */
export function onStair(door: THREE.Object3D, par: THREE.Object3D, p: THREE.Vector3, out: { y: number; back: number }, gait: StairGait = STAIR_GAIT.owner) {
  const q = inStair(door, par, p, Q)
  out.back = q.z
  q.y = hopY(q.z, gait)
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
const OS = new THREE.Vector3()
/** (item 1440) how much higher than his feet he stands, leant `lean` (game/staff/stairWay's heelLift), `back` behind the door's pane, hopping as
 * `gait` does (onStair's), in `o`'s own frame (his) */
export function heelLiftAt(door: THREE.Object3D, o: THREE.Object3D, back: number, lean: number, gait: StairGait = STAIR_GAIT.owner) {
  return heelLift(lean, back, gait) * door.getWorldScale(DS).y / (o.getWorldScale(OS).y || 1)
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
