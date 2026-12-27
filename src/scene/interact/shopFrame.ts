import * as THREE from 'three'
import { SHOP_FLOOR_Y, SHOP_MIDDLE } from '@/data/views'
import { bringUnder, heldUnder } from './screenPivot'

/**
 * (item 1809, the owner's 「我發現按數字鍵1的時候，模型可以置中些」「縮放感會一值偏移，有點怪」) Where the free view stands about the whole shop: a rule
 * of how it looks and how far off alone, so turned, brought in and let out again it's back exactly where it was, nothing adding up.
 *
 * The point it's turned and zoomed round is always on the upright through the middle of the shop's plan (data/views' SHOP_MIDDLE, item 1758).
 * As far off as the framing (or further) it's under the ground there, as the framing has it; brought in, it comes up to just over the floor,
 * so it's the shop's own middle that's zoomed into: held under the ground all the way, the shop slid up off the page as it came nearer (its
 * floor's middle 127 px over the middle of the window, 258 px five notches in, 548 px at 9.5 m). And it's drawn in the middle of what's seen
 * but for the framing's `lean`: the shop's outline as far from the window's left as from its right (the near corner's at the right, and with
 * the point dead in the middle the outline stood 79 px right of it at 1920x911), let go of as it's brought in or turned to another side,
 * where the point itself is dead in the middle, as the shop's turned round it.
 */
export type Framed = {
  /** how far off it stood, framed */ off: number
  /** which way it looked round the upright then (radians) */ yaw: number
  /** how far right of the middle of what's seen the point was drawn then (a tangent; minus, left of it) */ lean: number
  /** (item 2016) the point itself, if it's not the shop that's framed: the middle of the room upstairs, the same however near it's brought in */ at?: THREE.Vector3
}

/** brought in to this much of how far off the framing stood, the point's all the way up, and in the middle; and how high over the shop's floor
 * it is there */
const NEAR = 0.35, OVER = 0.5
/** turned this far from the way it was framed, the lean's all gone (radians) */
const TURNED = Math.PI / 3
const P = new THREE.Vector3(), WAY = new THREE.Vector3()

export const yawOf = (pos: THREE.Vector3, target: THREE.Vector3) => Math.atan2(target.x - pos.x, target.z - pos.z)
/** 1 as far off as the framing or further, 0 at NEAR of it or nearer, even by the wheel's notches between */
export const outness = (f: Framed, off: number) => THREE.MathUtils.clamp(1 - Math.log(off / f.off) / Math.log(NEAR), 0, 1)
/** the point it's turned and zoomed round, `off` from it, into `out` */
export const pointAt = (f: Framed, off: number, out: THREE.Vector3) =>
  f.at ? out.copy(f.at) : out.set(SHOP_MIDDLE[0], THREE.MathUtils.lerp(SHOP_FLOOR_Y + OVER, SHOP_MIDDLE[1], outness(f, off)), SHOP_MIDDLE[2])
/** how far right of the middle of what's seen it's drawn (a tangent), `off` from it and looking `yaw` round */
export function leanAt(f: Framed, off: number, yaw: number) {
  const by = yaw - f.yaw
  return f.lean * outness(f, off) * (1 - THREE.MathUtils.smoothstep(Math.abs(Math.atan2(Math.sin(by), Math.cos(by))), 0, TURNED))
}

/** a camera at `pos` looking at `target` put where the rule has it, looking the way it does, `off` from the point: `seenX` the middle of what's
 * seen (−1..1, as the projection has it), `proj` and its inverse the lens's (its view offset and all). Into `pos` and `target` */
export function standAt(f: Framed, pos: THREE.Vector3, target: THREE.Vector3, off: number, proj: THREE.Matrix4, projInv: THREE.Matrix4, seenX: number) {
  WAY.subVectors(target, pos)
  if (WAY.lengthSq() < 1e-12 || !(off > 0)) return
  WAY.normalize()
  const yaw = yawOf(pos, target)
  pointAt(f, off, P)
  target.copy(P)
  pos.copy(P).addScaledVector(WAY, -off)
  bringUnder(P, pos, target, projInv, seenX + proj.elements[0] * leanAt(f, off, yaw), 0)
}
/** whether it's standing where the rule has it (`anyColumn`: across the page anywhere, as while the middle of what's seen's just moved): slid by
 * hand, or gone to look at something else, it isn't */
export const standing = (f: Framed, pos: THREE.Vector3, target: THREE.Vector3, proj: THREE.Matrix4, seenX: number, anyColumn = false) => {
  const off = pos.distanceTo(target)
  return off > 1e-6 && heldUnder(pointAt(f, off, P), pos, target, proj, seenX + proj.elements[0] * leanAt(f, off, yawOf(pos, target)), 0, anyColumn)
}
