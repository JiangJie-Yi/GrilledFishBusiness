import * as THREE from 'three'
import { SHOP_FLOOR, SHOP_OUTLINE } from '@/data/views'

// (item 1641, the owner's 「再轉的時候，有時候3D鏡頭會卡卡，會需要 Reset；這有解法?」) What keeps the view turnable by hand without the reset
// button (app/Scene's orbit controls):
// - a fixed view (every one but the free view, upstairs and the owner's own eyes; the grill's hold while the kitchen's tried out is no fixed
//   view) did nothing at a drag, its controls off, and only the eye button's menu brought the turning back: a press the controls take there
//   (`letsGo`: not one a carry took first, the owner, the cat, a drink, a plate) moved LET_GO_PX lets it go into the free view where the
//   camera is, and the drag goes on turning it; under that it's a click, and the view is as it was;
// - the orbit's pivot slid by hand (the right button) went under the floor and off over the street (the window's probe: y -2.23, 19.6 off),
//   and a turn then swung the shop out of the picture round a point in the ground: kept over the shop's plot, ground to roofs (`keepPivot`);
// - the lens: a fixed view's own eased to the free view's as it's let go, the camera backed off or brought in along its line with it
//   (`lensRatio`), so nothing zooms in or out as the drag begins.

/** (item 1758) the nearest the orbit controls and the wheel let the camera come to what it looks at, standing `dist` off it and `rise` over
 * it, what it looks at `under` under the floor (the free view's, as deep as the shop's middle: 3.36 under the shop's floor, data/views'
 * SHOP_FLOOR_Y): `near` (as near as they let it come to anything) past where the line between them comes up through the floor, the camera
 * as high over the floor as it was with the middle on it (`near` times the line's rise over its length); one on the floor or over it, `near` */
export const nearOver = (near: number, dist: number, rise: number, under: number) => (under > 0 && rise > 1e-6 ? near + (under * dist) / rise : near)

/** (item 1758) how much of the shop's floor is over a place under it: 1 well in under it, 0 out in the street or the yard (nothing there for the
 * line to come up through: the lantern, the box, the cat before the door looked at as near as ever), by degrees over the metre and a half along its
 * edge, so a pivot slid in under the wall eases the camera off, not at once */
const FLOOR_EDGE = 1.5
export function underShop(x: number, z: number) {
  const c = Math.cos(SHOP_FLOOR.turn), s = Math.sin(SHOP_FLOOR.turn), dx = x - SHOP_FLOOR.x, dz = z - SHOP_FLOOR.z
  const inside = Math.min(SHOP_FLOOR.half[0] - Math.abs(dx * c + dz * s), SHOP_FLOOR.half[1] - Math.abs(dz * c - dx * s))
  return THREE.MathUtils.clamp(inside / FLOOR_EDGE, 0, 1)
}

/** how far (px) a press on a fixed view moves before it's a drag that lets the view go: under it, a click */
export const LET_GO_PX = 6

/** whether a press on the view lets a fixed view go into the free one: on a fixed view and not through the owner's eyes, taken by the
 * controls (a carry that took the press turned them off first), moved `moved` px from where it was pressed */
export const letsGo = (p: { fixed: boolean; follow: boolean; taken: boolean; moved: number }) => p.fixed && !p.follow && p.taken && p.moved >= LET_GO_PX

/** (item 1950) `then` as the press `e` is let go, if it was a click, not the beginning of a drag */
export function tapped(e: PointerEvent, then: () => void) {
  const { clientX, clientY, pointerId } = e
  const off = () => { window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', off, true) }
  const up = (u: PointerEvent) => {
    if (u.pointerId !== pointerId) return
    off()
    if (Math.hypot(u.clientX - clientX, u.clientY - clientY) < LET_GO_PX) then()
  }
  window.addEventListener('pointerup', up, true)
  window.addEventListener('pointercancel', off, true)
}

/** where the orbit's pivot may be slid to by hand (world units): over the shop's plot, a metre round its outline (data/views' SHOP_OUTLINE:
 * its corners, walls' and roofs' tops), from its ground to its highest roof */
export const PAN_BOX = (() => {
  const box = new THREE.Box3()
  for (const [x, y, z] of SHOP_OUTLINE) box.expandByPoint(new THREE.Vector3(x, y, z))
  box.min.x -= 1; box.min.z -= 1; box.max.x += 1; box.max.z += 1
  return box
})()

/** the pivot slid from `prev` to `next`, kept in `box` (into `out`): one inside it stays in, at its edge where it'd have gone past; one
 * already outside it (a view's own aim, a pivot left there before) may come back toward it, never go further off */
export function keepPivot(prev: THREE.Vector3, next: THREE.Vector3, box: THREE.Box3, out = new THREE.Vector3()) {
  return out.set(
    THREE.MathUtils.clamp(next.x, Math.min(box.min.x, prev.x), Math.max(box.max.x, prev.x)),
    THREE.MathUtils.clamp(next.y, Math.min(box.min.y, prev.y), Math.max(box.max.y, prev.y)),
    THREE.MathUtils.clamp(next.z, Math.min(box.min.z, prev.z), Math.max(box.max.z, prev.z)))
}

/** how much further off what it looks at the camera stands for the same picture of it, its lens changed from `fromFov` to `toFov` (vertical,
 * degrees): a narrower lens further back, a wider one nearer */
export const lensRatio = (fromFov: number, toFov: number) =>
  Math.tan(THREE.MathUtils.degToRad(fromFov) / 2) / Math.tan(THREE.MathUtils.degToRad(toFov) / 2)
