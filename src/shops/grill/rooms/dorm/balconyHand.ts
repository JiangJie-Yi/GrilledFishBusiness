// (item 2026, the owner's 「前門就開了，很不合邏輯，請製作開門的動作」: every door there is, the balcony's glass one of item 2015 too) Whoever goes out onto the balcony or comes in from it: stopped before its door,
// slid open by their own hand (a shoulder to it, the washing in their arms), gone through, slid shut after them: as at any of the shop's (staff/doorRun). Its place in the room, and one of them at it.
import * as THREE from 'three'
import { DOORWAY, type Pt } from '@/game/staff/dormPlaces'
import { throughDoor } from '@/game/staff/dormHome'
import { DOORS, type DoorId } from '@/game/world/doorHands'
import type { Pin } from '@/scene/people/pinnedHand'
import { doorHands, doorOnWay, doorPlace, doorYaw, leaveDoor, newPin, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'

/** (narrower than the shop's doors: whoever goes through it waits till it's right open.) The room's metres: its leaf's own line, the middle of the way through it, the floor; how far it slides; a figure's own measure up here (DormRoom's FIG_SCALE) */
export const BALCONY_DOOR = { x: 1.832, z: (DOORWAY.z0 + DOORWAY.z1) / 2, floor: 0.055, slide: 0.6, scale: 0.823 }

const DOOR: readonly DoorId[] = ['balcony'], HOW: How = { hands: 'free', broad: true }
/** how quick they're back on their own way, called off from it half way (metres a second); how quick they turn */
const BACK_V = 0.6, TURN = 9
const turned = (by: number) => Math.atan2(Math.sin(by), Math.cos(by))
/** one of them: where they are at it; the way they're on, as it was last given, its points; which way they're turned, whether that's not yet their way's own; how far off their way they still are */
export type AtBalcony = { w: DoorWalk | null; pin: Pin; way: readonly Pt[] | null; path: THREE.Vector3[]; yaw: number; turns: boolean; off: THREE.Vector3 }
export const newAtBalcony = (): AtBalcony => ({ w: null, pin: newPin(), way: null, path: [], yaw: 0, turns: false, off: new THREE.Vector3() })
const P = new THREE.Vector3()
/** (item 2045) the staff bow to the doors up here only so much of how they do downstairs: nearer to them as they stand, hair that's big or stands out was 4 to 6 cm in the glass as they bowed to it */
export const BOW = 0.35
/**
 * A frame of one of them on their way (`way`, `len` long, `s` along it; none: not on any), `o` stood where that has them and turned `yaw`: moved to where they're to be for the door and turned to it, `fig`
 * (their figure's own group) with its hand on it. How far along their way they may go yet (Infinity: as far as they like). `full`: something in their arms; `back`: they're out only for a moment, and
 * leave it open for that; `middleOf`: doorHands' (the owner's own hands)
 */
export function atBalcony(b: AtBalcony, o: THREE.Object3D, fig: THREE.Object3D, way: readonly Pt[] | null, s: number, len: number, full: boolean, yaw: number, dt: number, back = false,
  middleOf?: (o: THREE.Object3D, hand: THREE.Object3D) => THREE.Vector3): number {
  if (b.way !== way) { b.way = way; b.path = way && throughDoor(way) ? way.map((p) => new THREE.Vector3(p.x, 0, p.z)) : [] }
  const par = o.parent
  if (!par || !b.path.length) { leaveDoor(b.w); b.w = null } else {
    HOW.hands = full ? 'full' : 'free'; HOW.left = (len - s) / BALCONY_DOOR.scale; HOW.back = back
    b.w = doorOnWay(b.w, DOOR, o, b.path, s, dt, HOW)
    if (b.w && !full && !middleOf) b.w.said.amp = DOORS.balcony.weight * BOW
  }
  if (b.w && par) { P.copy(o.position); doorPlace(b.w, par, o.position); b.off.copy(o.position).sub(P) } else if (b.off.lengthSq() > 0) {
    // (called off from it with their hand to it, or done by it: from where they were stood back to their way)
    const l = b.off.length(), to = Math.max(0, l - dt * BACK_V)
    b.off.multiplyScalar(to / l); o.position.add(b.off)
  }
  if (b.w) b.turns = true
  if (b.turns) {
    const to = (b.w && par ? doorYaw(b.w, par) : null) ?? yaw
    b.yaw += turned(to - b.yaw) * Math.min(1, dt * TURN)
    b.turns = !!b.w || Math.abs(turned(yaw - b.yaw)) > 0.02
    o.rotation.y = b.yaw
  } else b.yaw = yaw
  doorHands(fig, b.w, b.pin, middleOf)
  return b.w ? s + b.w.hold / b.w.per : Infinity
}
