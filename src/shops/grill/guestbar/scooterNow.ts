// (item 2032) The owner's scooter for those outside its own component (guestbar/scooter): what a click on it does and what it says of itself (the market's, that sets both), whether it's on its
// stand or he has it out, and the places along it that those walking by outside, and the cats, go round. No React.
import { Vector3, type Object3D } from 'three'
import type { Lang } from '@/data/i18n'
import type { Rect } from '@/game/world/groundLayout'
import { keep } from '@/game/system/hotKeep'
import { onBike, STOOD, type Pose, type Ways } from '@/game/stock/scooterRide'
import type { Marks } from './scooterMarks'
import type { Scooter } from './scooterModel'

/** the scooter as its component has it, for whoever rides it (guestbar/marketRide): the thing itself, the room floor's frame and its stand in that, the marks it leaves; the way in's middle (the
 * floor's x); every way it goes from where it stands now (null: it can't be ridden from there), its marks laid along them; and how much of the shop's front there is between who's listening and
 * the street (0 out there .. 1 inside) */
export type ScooterOwn = { bike: Scooter; floor: Object3D; stand: Object3D; marks: Marks; door: number; ways: () => Ways | null; lay: () => void; wall: () => number }
/** where the box of fish goes in the shop (the room floor's units): the market's ice box (`look-icebox`), him stood `ice` before its middle as its lid goes up and so much `nearer` to tip a rare
 * one in; the empty box, or one with nothing rare in it, on the floor against that one's end (+: its own +x), lengthwise along it, `side` from its middle and `out` before that, him `off`
 * from it, and off again `round` its corner: out of the way of whoever goes by there. With no ice box there: on the floor at `x`, `z` (that floor's), him stood toward `from` from it (radians, 0 toward the street) */
export const CRATE_SPOT = { ice: 0.64, nearer: 0.12, side: 0.37, out: 0.03, off: 0.39, round: 0.36, x: -2.7, z: 1.7, from: 0.63 } as const

export const SCOOTER = keep(import.meta.hot, 'SCOOTER', {
  /** a click on it, or on its empty place (the market's card); its words as it's pointed at, short; null: none given */
  click: null as (() => void) | null, tip: null as ((lang: Lang) => string) | null,
  /** on its stand before the shop; the room floor's frame: where it is as he has it out there (null: stood, or away), and what it takes up then ([x0, z0, x1, z1]) */
  stood: true, at: null as Pose | null, on: null as Rect | null,
  /** him on his feet out there (null: not), the room floor's: stood beside it, or on his way to it or from it at (`vx`, `vz`) a second */
  him: null as Readonly<{ x: number; z: number; vx?: number; vz?: number }> | null,
  /** its component's own of it, while it's there; its key off its ring by the till: with him */
  own: null as ScooterOwn | null, keyOut: false,
  /** the market's empty box left on the shop's floor since then (minutesNow; null: none there) */
  boxAt: null as number | null,
  /** places along its street side as it stands, the world's (x, z, x, z ..): those walking by outside go round them (staff/goBy) */
  by: [] as number[],
})

/** how far out from its rear axle's line someone stood against it would be, and how far apart (the floor's units) */
const ALONG = 0.3, OUT = 0.33
/** the places along its street side, stood at `p` */
export function besideIt(p: Readonly<Pose>, put: (x: number, z: number) => void) {
  for (let a = STOOD.along[0] + 0.11; a < STOOD.along[1]; a += ALONG) put(...onBike(p, a, OUT))
}
const ON_IT = [-0.22, 0.1, 0.42, 0.72] as const, V = new Vector3()
/** how far behind him stood there, his back to the street, those walking by keep clear of too */
const BEHIND = 0.12
/** how long anyone so near it (the floor's units) is taken to have waited at most while he has it out there (s, passBy's): nobody squeezes by through it, or through its rider */
const FOR_IT = 0.3, NEAR_IT = 1.8
export function waitedFor(waited: number, x: number, z: number): number {
  const p = SCOOTER.at, floor = SCOOTER.own?.floor
  if (!p || !floor || waited <= FOR_IT) return waited
  floor.worldToLocal(V.set(x, 0, z))
  return Math.hypot(V.x - p.x, V.z - p.z) < NEAR_IT ? FOR_IT : waited
}
/** places on it as people stood there, for the cats, as he has it out: they get out of its way as they do of anyone's (`put`: x, z of the floor's). On its stand it's a thing like any other */
export function alongScooter(put: (x: number, z: number) => void) {
  const p = SCOOTER.at
  if (p) for (const a of ON_IT) put(...onBike(p, a, 0))
}
/** ... and for those walking by outside (the world's x, z): a supplier's driver with his boxes, one of the staff on their way in: along its street side as it stands, or wherever he has it just now */
export function goneRound(put: (x: number, z: number, vx?: number, vz?: number) => void) {
  const p = SCOOTER.at, floor = SCOOTER.own?.floor
  if (SCOOTER.him && floor) {
    const { x, z, vx, vz } = SCOOTER.him, walks = vx !== undefined && vz !== undefined
    floor.localToWorld(V.set(x, 0, walks ? z : z + BEHIND))
    const at = V.x, by = V.z
    if (walks) { floor.localToWorld(V.set(x + vx, 0, z + vz)); put(at, by, V.x - at, V.z - by) } else put(at, by)
  }
  if (p && floor) for (const a of ON_IT) { const [x, z] = onBike(p, a, 0); floor.localToWorld(V.set(x, 0, z)); put(V.x, V.z) }
  else for (let i = 0; i + 1 < SCOOTER.by.length; i += 2) put(SCOOTER.by[i], SCOOTER.by[i + 1])
}
