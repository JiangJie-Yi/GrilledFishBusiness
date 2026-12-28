// (item 1977) A supplier's driver on foot, from his truck through the front door to the stock room and back (guestbar/delivery): along a way in the room floor's frame at his own pace,
// up to it and down again, going by whoever's about (staff/goBy, as the staff on their way in do), behind one going the same way (commute's yieldTo), and stood where he's
// asked to wait: outside the door for those coming out through it, before the stock room till its lane's free. No React.
import * as THREE from 'three'
import { yieldTo } from '@/game/staff/commute'
import { straightOn } from '@/game/staff/passBy'
import { COMMUTERS, inLine } from '@/shops/grill/staff/commuteWalk'
import { doorOnWay, doorPlace, doorYaw, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { comingAlong, faceBy, goBy, goOn, groundOf, nextAhead, offOf, type Ground } from '@/shops/grill/staff/goBy'
import type { Way } from './doorBoxes'

/** a point of his way he may be kept at: whether he's to wait there still (asked with how long he has, s), and the longest he does */
export type Hold = { at: number; wait: (waited: number) => boolean; most: number; waited: number }
export type Walk = {
  way: THREE.Vector3[]; at: number[]; len: number; d: number; v: number; top: number; holds: Hold[]
  /** the points of it between which he's in the doorway: nobody gone round there */
  door: readonly [number, number] | null
  ground: Ground | null
  /** (item 2026) no further along than this, this frame: at a door he's still to open, or to shut after him (staff/doorRun) */
  most?: number
  /** (item 2029) how far along it he's to stand for now, the aisle before him somebody else's; how much of his pace he has there behind one of the staff (aisleTurn) */
  stop?: number
  ease?: number
  /** how long he's been kept behind somebody in it (s) */
  behind: number
}
export function newWalk(way: THREE.Vector3[], top: number, holds: Hold[] = [], door: readonly [number, number] | null = null): Walk {
  const at = [0]
  for (let i = 1; i < way.length; i++) at.push(at[i - 1] + way[i].distanceTo(way[i - 1]))
  return { way, at, len: at[at.length - 1], d: 0, v: 0, top, holds, door, ground: null, behind: 0 }
}
export const holdAt = (at: number, most: number, wait: Hold['wait']): Hold => ({ at, wait, most, waited: 0 })
const FRONT = ['front'] as const
/** (item 2026) through the front door by his own hand as he goes along `w` (`o` his figure, `floor` the way's frame; what's in his arms and whether he's to be back through it, `how`): no further on along it
 * this frame than that has him. Before walkOn; and after it, `stoodBy` */
export function byFront(was: DoorWalk | null, w: Walk, o: THREE.Object3D, floor: THREE.Object3D, dt: number, how: How): DoorWalk | null {
  const at = doorOnWay(was, FRONT, o, w.way, w.d, dt, how, 0, floor)
  w.most = at ? w.d + at.hold / at.per : undefined
  return at
}
/** `p` (that frame's) moved to where the door has him; which way he's to face for it (that frame's yaw), or null: the way he goes */
export function stoodBy(at: DoorWalk | null, floor: THREE.Object3D, p: THREE.Vector3): number | null { doorPlace(at, floor, p); return doorYaw(at, floor) }

const PICK_UP = 7, BRAKE = 9
/** how far before a place he's asked to wait at it's looked at */
const LOOK = 0.8
/** (item 1999) the doorway and its steps: nobody gone round there, so whoever's in it before him goes on first. From how far before it he looks, and going out how far before it they're in it, stood
 * just in from it (the way's own measure); how far behind them he keeps, how much more he slows down over, how far to either side of his way they're in it (the world's); and how long he stands so before he's to come by after
 * all, at that share of his pace. (Item 2029: `soon`: ... or on their way to it yet, that far in from it, before him: off out from the counter's end he went by one of them just in from it, 0.21 apart) */
const BEHIND = { from: 1.4, in: 0.45, soon: 1, keep: 0.82, over: 1.5, half: 0.72, most: 8, by: 0.4 } as const
/** those come in to work, coming at him: he makes room for them as they do for him, half of it each (their pace, the world's a second) */
const AT_HIM: number[] = [], THEIRS = 2.6
const ME = { id: '', p: new THREE.Vector3(), dir: new THREE.Vector3(), was: new THREE.Vector3(), go: new THREE.Vector3(), to: new THREE.Vector3() }
/** (himself, or another at the boxes: those have rules of their own between them, porter's) */
const notHim = (id: string) => id === ME.id || !!COMMUTERS.get(id)?.port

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
  c.foot = 0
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
  if (w.stop !== undefined) end = Math.min(end, Math.max(w.d, w.stop))
  // (behind one of the staff on their way ahead of him)
  along(w)
  floor.localToWorld(offOf(g, ME.p))
  let c = COMMUTERS.get(id)
  const seen = !!c
  if (!c) COMMUTERS.set(id, (c = { p: new THREE.Vector3(), go: new THREE.Vector3(), trip: true }))
  let slow = w.ease ?? 1
  AT_HIM.length = 0
  if (seen && w.v > 0.05 && ME.go.copy(ME.p).sub(c.p).setY(0).lengthSq() > 1e-10) {
    ME.go.normalize()
    for (const [who, o] of COMMUTERS) {
      if (who === id || o.aside) continue
      const gap = ME.to.copy(o.p).sub(ME.p).setY(0).length()
      if (c.port && !o.port && o.foot === undefined && o.go.dot(ME.go) < -0.3 && o.go.dot(ME.to) < 0) straightOn(o.p.x, o.p.z, o.go.x * THEIRS, o.go.z * THEIRS, AT_HIM)
      if (gap < 1e-4 || ((o.go.dot(ME.go) < -0.3 || o.go.dot(ME.to) < -0.5 * gap) && (who > id || (c.port && !o.port)))) continue
      slow = Math.min(slow, yieldTo(gap, ME.go.dot(ME.to) / gap))
    }
  } else ME.go.copy(c.go)
  c.p.copy(ME.p); c.go.copy(ME.go); c.trip = true; c.way = g.way; c.at = w.d * g.perM; c.foot = w.v * g.perM
  // (round those about, but in the doorway: straight through it)
  const inDoor = !!w.door && w.d > w.at[w.door[0]] - 0.05 && w.d < w.at[w.door[1]] + 0.02
  // (item 1999: with a line at the door the stock keeper, off out to sign, walked through one of them stopped in it on their way out, 0.07 of the floor's apart; two bodies are 0.3)
  let kept = false
  if (w.door && w.d > w.at[w.door[0]] - BEHIND.from && w.d < w.at[w.door[1]] + 0.02 && ME.dir.lengthSq() > 1e-8) {
    // (along his way, not as he's stepping aside of it)
    ME.id = id
    const to = ME.to.copy(ME.dir).transformDirection(floor.matrixWorld), outward = w.way[w.door[1]].z > w.way[w.door[0]].z
    const inFrom = (d: number) => Math.max(0.05, (w.at[w.door![0]] - (outward ? d : 0) - w.d) * g.perM)
    const k = Math.min(1, Math.max(0, (nextAhead(ME.p.x, ME.p.z, to.x, to.z, inFrom(BEHIND.in), BEHIND.half, inLine, notHim, inFrom(BEHIND.soon)) - BEHIND.keep) / BEHIND.over))
    kept = k < 1
    w.behind = k < 0.12 ? w.behind + dt : Math.max(0, w.behind - 2 * dt)
    slow = Math.min(slow, w.behind > BEHIND.most ? BEHIND.by : k)
  }
  let by = 1
  if (inDoor || kept) goOn(g, dt)
  else by = goBy(g, w.d, end, w.top, dt, inLine, room, c.port ? id : undefined, AT_HIM)
  const left = Math.max(0, end - w.d), want = Math.min(w.top * slow * by * (inDoor ? 0.8 : 1), Math.sqrt(2 * BRAKE * 0.7 * left))
  w.v = want > w.v ? Math.min(want, w.v + PICK_UP * dt) : Math.max(want, w.v - BRAKE * 1.6 * dt)
  if (left < 4e-3) { w.d = end; w.v = 0 } else w.d = Math.min(end, w.d + Math.max(w.v, Math.min(want, 0.05)) * dt)
  along(w)
  const face = left < 4e-3 ? null : faceBy(g, ME.dir, w.top, by)
  out.copy(offOf(g, ME.p))
  return face
}
const OUT_A = new THREE.Vector3(), OUT_B = new THREE.Vector3()
/** whether anyone's coming out along the first aisle (those on their way home aside), toward one about to go in along it with his arms full */
export function comingOut(w: Way, fl: THREE.Object3D) {
  const a = fl.localToWorld(OUT_A.copy(w.pts[w.cut])), b = fl.localToWorld(OUT_B.copy(w.pts[w.lane - 3]))
  return comingAlong(a.x, a.z, b.x, b.z, 0.8, inLine)
}
/** whether any of the staff's just come in to work, between the front door and the aisles' ends (the floor's frame): let by from where he stands, not met halfway where it's narrow */
export function comersIn(fl: THREE.Object3D) {
  for (const c of COMMUTERS.values()) {
    if (!c.trip || c.dir !== 'in' || c.foot !== undefined) continue
    const p = fl.worldToLocal(OUT_A.copy(c.p))
    if (p.z > 2.3 && p.z < 4.6 && p.x > 0.4 && p.x < 1.7) return true
  }
  return false
}
export const walkedAll = (w: Walk) => w.d >= w.len - 1e-3
/** he's no longer about on foot (in his cab, gone) */
export const offHisFeet = (id: string) => { COMMUTERS.delete(id) }
