// (item 1977) A supplier's driver on foot, from his truck through the front door to the stock room and back (guestbar/delivery): along a way in the room floor's frame at his own pace,
// up to it and down again, going by whoever's about (staff/goBy, as the staff on their way in do), behind one going the same way (commute's yieldTo), and stood where he's
// asked to wait: outside the door for those coming out through it, before the stock room till its lane's free. No React.
import * as THREE from 'three'
import { yieldTo } from '@/game/staff/commute'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { faceBy, goBy, goOn, groundOf, offOf, type Ground } from '@/shops/grill/staff/goBy'

/** a point of his way he may be kept at: whether he's to wait there still (asked with how long he has, s), and the longest he does */
export type Hold = { at: number; wait: (waited: number) => boolean; most: number; waited: number }
export type Walk = {
  way: THREE.Vector3[]; at: number[]; len: number; d: number; v: number; top: number; holds: Hold[]
  /** the points of it between which he's in the doorway: nobody gone round there */
  door: readonly [number, number] | null
  ground: Ground | null
  /** (item 2026) no further along than this, this frame: at a door he's still to open, or to shut after him (staff/doorRun) */
  most?: number
}
export function newWalk(way: THREE.Vector3[], top: number, holds: Hold[] = [], door: readonly [number, number] | null = null): Walk {
  const at = [0]
  for (let i = 1; i < way.length; i++) at.push(at[i - 1] + way[i].distanceTo(way[i - 1]))
  return { way, at, len: at[at.length - 1], d: 0, v: 0, top, holds, door, ground: null }
}
export const holdAt = (at: number, most: number, wait: Hold['wait']): Hold => ({ at, wait, most, waited: 0 })

const PICK_UP = 7, BRAKE = 9
/** how far before a place he's asked to wait at it's looked at */
const LOOK = 0.8
const ME = { p: new THREE.Vector3(), dir: new THREE.Vector3(), was: new THREE.Vector3(), go: new THREE.Vector3(), to: new THREE.Vector3() }
/** those on such a way themselves: they keep behind one another */
export const onTrip = (id: string) => !!COMMUTERS.get(id)?.trip

/** where he's got to along it, and the way's direction there (into ME) */
function along(w: Walk) {
  let i = 1
  while (i < w.way.length - 1 && w.d > w.at[i]) i++
  const a = w.way[i - 1], b = w.way[i], seg = w.at[i] - w.at[i - 1]
  ME.p.copy(a).lerp(b, seg > 1e-6 ? Math.min(1, (w.d - w.at[i - 1]) / seg) : 1)
  ME.dir.copy(b).sub(a).setY(0)
}
/** he's stood here (the floor's frame): known to those who'd go by him, and to those who make way for one of the staff on such a way */
export function stoodAt(id: string, floor: THREE.Object3D, x: number, z: number) {
  let c = COMMUTERS.get(id)
  if (!c) COMMUTERS.set(id, (c = { p: new THREE.Vector3(), go: new THREE.Vector3(), trip: true }))
  floor.localToWorld(c.p.set(x, 0, z))
  c.go.set(0, 0, 0)
  c.way = undefined
}
/**
 * `dt` seconds along it, he being `id` in COMMUTERS, `floor` the way's frame, `room` where there's room for a step aside (the world's x and z). Where he is into `out`; the way
 * he's to face (that frame's yaw; null: as he is) given back
 */
export function walkOn(w: Walk, id: string, dt: number, floor: THREE.Object3D, room: (x: number, z: number) => boolean, out: THREE.Vector3): number | null {
  const g = (w.ground ??= groundOf(w.way, (v) => floor.localToWorld(v.clone())))
  // (the first place before him he's to wait at just now)
  let end = Math.min(w.len, w.most ?? Infinity)
  for (const h of w.holds) {
    const left = w.at[h.at] - w.d
    if (left < -1e-3 || left > LOOK) continue
    if (h.waited < h.most && h.wait(h.waited)) { end = Math.min(end, w.at[h.at]); if (left < 0.03) h.waited += dt; break }
  }
  // (behind one of the staff on their way ahead of him)
  along(w)
  floor.localToWorld(offOf(g, ME.p))
  let c = COMMUTERS.get(id)
  const seen = !!c
  if (!c) COMMUTERS.set(id, (c = { p: new THREE.Vector3(), go: new THREE.Vector3(), trip: true }))
  let slow = 1
  if (seen && w.v > 0.05 && ME.go.copy(ME.p).sub(c.p).setY(0).lengthSq() > 1e-10) {
    ME.go.normalize()
    for (const [who, o] of COMMUTERS) {
      if (who === id) continue
      const gap = ME.to.copy(o.p).sub(ME.p).setY(0).length()
      if (gap < 1e-4 || ((o.go.dot(ME.go) < -0.3 || o.go.dot(ME.to) < -0.5 * gap) && who > id)) continue
      slow = Math.min(slow, yieldTo(gap, ME.go.dot(ME.to) / gap))
    }
  } else ME.go.copy(c.go)
  c.p.copy(ME.p); c.go.copy(ME.go); c.trip = true; c.way = g.way; c.at = w.d * g.perM
  // (round those about, but in the doorway: straight through it)
  const inDoor = !!w.door && w.d > w.at[w.door[0]] - 0.05 && w.d < w.at[w.door[1]] + 0.02
  let by = 1
  if (inDoor) goOn(g, dt)
  else by = goBy(g, w.d, end, w.top, dt, onTrip, room)
  const left = Math.max(0, end - w.d), want = Math.min(w.top * slow * by * (inDoor ? 0.8 : 1), Math.sqrt(2 * BRAKE * 0.7 * left))
  w.v = want > w.v ? Math.min(want, w.v + PICK_UP * dt) : Math.max(want, w.v - BRAKE * 1.6 * dt)
  if (left < 4e-3) { w.d = end; w.v = 0 } else w.d = Math.min(end, w.d + Math.max(w.v, Math.min(want, 0.05)) * dt)
  along(w)
  const face = left < 4e-3 ? null : faceBy(g, ME.dir, w.top, by)
  out.copy(offOf(g, ME.p))
  return face
}
export const walkedAll = (w: Walk) => w.d >= w.len - 1e-3
/** he's no longer about on foot (in his cab, gone) */
export const offHisFeet = (id: string) => { COMMUTERS.delete(id) }
