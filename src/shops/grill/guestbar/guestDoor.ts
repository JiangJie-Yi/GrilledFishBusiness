// The customers at a door (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」): the toilets' and the shop's front one, slid open by their own hand and shut after them (staff/doorRun).
// How far along their way they may go this frame, their hand on it, their body in it; the beat's their own, data/motions' slideOpen and slideShut.
import * as THREE from 'three'
import { pathLength } from '@/shops/grill/bar'
import type { GearAt } from '@/scene/people/rainGear3D'
import { folkSpec } from '@/scene/people/FolkFigure'
import { PEAK, peakedAs } from '@/scene/people/folkLooks'
import { guestSheet } from '@/scene/people/guestMotionStore'
import { pinAgain, type Pin } from '@/scene/people/pinnedHand'
import { DOOR_FROM, doorPlace, doorYaw, goThrough, leaveDoor, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { clearOfIt, SHOP_ME, type Hands } from '@/game/world/doorHands'
import type { Shown } from './seats'

/** how far out of the wall a toilet's way's point before the door is (bar's toiletsOf: `front`) */
const FRONT_OUT = 0.45
const HOW: How = { hands: 'free' }, ON = new THREE.Vector3(), FACES = new THREE.Vector3(), PIN: Pin = { side: 1, at: new THREE.Vector3(), k: 1, palm: null }
const OUT = { d: 0, door: null as unknown as DoorWalk }
/** the way on, from `a` to `b` (points in the frame `par`), and the customers' own beat; `id`: whose way it is */
const howOn = (par: THREE.Object3D | null, a: THREE.Vector3 | undefined, b: THREE.Vector3 | undefined, hands: Hands, id: number) => {
  // (item 2045: a cap's peak, a pompadour: a little further off it, and on through it once it's right open, their head back round from it: the tip went into the end of it)
  const spec = folkSpec(id), peaked = peakedAs(spec)
  HOW.hands = hands; HOW.size = spec.size; HOW.more = peaked ? PEAK : 0; HOW.broad = peaked
  // (an umbrella, or their bag of food, is in their right hand: their left does it)
  HOW.free = hands === 'one' ? -1 : undefined
  HOW.on = a && b && par ? ON.subVectors(b, a).transformDirection(par.matrixWorld).setY(0) : null
  HOW.open = guestSheet('slideOpen'); HOW.shut = guestSheet('slideShut'); HOW.yet = 0
  return HOW
}

/** a toilet's, this frame, from `was` along their way (the shop's measure): how far along they may go; null: not at it */
export function wcDoorStep(s: Shown, g: THREE.Object3D, was: number, dt: number): { d: number; door: DoorWalk } | null {
  const w = s.wc!, go = s.phase === 'wcGo', n = w.path.length - (go ? 3 : 2), pane = pathLength(w.path.slice(0, n)) + FRONT_OUT
  const to = (go ? pane - was : w.len - was - pane) / SHOP_ME
  if (Math.abs(to) > DOOR_FROM) {
    if (w.door) { leaveDoor(w.door); w.door = null }
    return null
  }
  // (and on from there: round the corner in there, or back along the aisle)
  OUT.door = w.door = goThrough(w.door, w.who === 'm' ? 'wcM' : 'wcF', go, g, to, dt, howOn(g.parent, w.path[go ? n : n - 1], w.path[go ? n + 1 : n - 2], 'free', s.id))
  OUT.d = was + w.door.hold * SHOP_ME
  return OUT
}

/** one (`id`) at the front door, those sat in and the takeaways: where they were along their way the frame before, and what they're at there */
export type AtFront = { id: number; at: number; door: DoorWalk | null }
/**
 * The front door, this frame: `at` where their way has them now (in at it, or going out), `pane` how far along that the leaves are; `ready`: nothing else of theirs to see to before it (an umbrella
 * being closed, someone let by); `one`: something in their other hand; `a`, `b` two points of their way on past it. How far past where they may be that is (0: on they go)
 */
export function frontStep(f: AtFront, g: THREE.Object3D, inward: boolean, at: number, pane: number, ready: boolean, one: boolean, a: THREE.Vector3 | undefined, b: THREE.Vector3 | undefined, dt: number): number {
  const was = Math.min(f.at, at), to = (pane - was) / SHOP_ME
  if (Math.abs(to) > DOOR_FROM) {
    if (f.door) { leaveDoor(f.door); f.door = null }
    f.at = at
    return 0
  }
  const how = howOn(g.parent, a, b, one ? 'one' : 'free', f.id)
  how.yet = ready ? 0 : 0.4
  f.door = goThrough(f.door, 'front', inward, g, to, dt, how)
  const over = Math.max(0, at - was - f.door.hold * SHOP_ME)
  f.at = at - over
  return over
}
/** (item 2045) done at it and turned from it into the shop: a bow now has no leaf before it, nor the wall beside it (off to the shoe cupboard by it they're half turned to it yet) */
export const offTheDoor = (w: DoorWalk | null | undefined, g: THREE.Object3D) => !w || (clearOfIt(w.pass) && g.getWorldDirection(FACES).dot(w.into) < -0.25)
/** stood where they're to be for it, and which way they face (null: their own way); then their hand on it, last of all */
export function standAtDoor(w: DoorWalk | null | undefined, g: THREE.Object3D): number | null {
  if (!w || !g.parent) return null
  doorPlace(w, g.parent, g.position)
  return doorYaw(w, g.parent)
}
/** their hand on it (FolkFigure's gear), and there now as well: the figure's own frame has been, the door's still to go on this one */
export function folkAtDoor(ga: GearAt, g: THREE.Object3D, w: DoorWalk | null | undefined) {
  const on = !!w && (w.grip > 0 || !!w.act)
  if (!on && !ga.door) return
  const d = (ga.door ??= { at: new THREE.Vector3(), k: 0, left: false })
  d.k = on ? w.grip : 0
  d.act = on && w.act ? { id: w.does.does === 'open' ? 'slideOpen' : 'slideShut', t: w.act.t } : null
  if (!on) return
  d.at.copy(w.at); d.left = w.side < 0; d.into = w.into
  if (w.grip >= 0.999) { PIN.at.copy(w.at); g.updateWorldMatrix(true, false); pinAgain(g.getObjectByName(d.left ? 'handR' : 'handL'), PIN) }
}
