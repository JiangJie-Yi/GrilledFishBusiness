// (item 2032) The owner's scooter for those outside its own component (guestbar/scooter): what a click on it does and what it says of itself (the market's, that sets both), whether it's on its
// stand or he has it out, and the places along it that those walking by outside, and the cats, go round. No React.
import type { Lang } from '@/data/i18n'
import type { Rect } from '@/game/world/groundLayout'
import { keep } from '@/game/system/hotKeep'
import { onBike, STOOD, type Pose } from '@/game/stock/scooterRide'

export const SCOOTER = keep(import.meta.hot, 'SCOOTER', {
  /** a click on it, or on its empty place (the market's card); its words as it's pointed at, short; null: none given */
  click: null as (() => void) | null, tip: null as ((lang: Lang) => string) | null,
  /** on its stand before the shop; the room floor's frame: where it is as he has it out there (null: stood, or away), and what it takes up then ([x0, z0, x1, z1]) */
  stood: true, at: null as Pose | null, on: null as Rect | null,
  /** places along its street side as it stands, the world's (x, z, x, z ..): those walking by outside go round them (staff/goBy) */
  by: [] as number[],
})

/** how far out from its rear axle's line someone stood against it would be, and how far apart (the floor's units) */
const ALONG = 0.3, OUT = 0.33
/** the places along its street side, stood at `p` */
export function besideIt(p: Readonly<Pose>, put: (x: number, z: number) => void) {
  for (let a = STOOD.along[0] + 0.11; a < STOOD.along[1]; a += ALONG) put(...onBike(p, a, OUT))
}
/** places on it as people stood there, for the cats, as he has it out: they get out of its way as they do of anyone's (`put`: x, z of the floor's). On its stand it's a thing like any other */
export function alongScooter(put: (x: number, z: number) => void) {
  const p = SCOOTER.at
  if (p) for (const a of [-0.1, 0.25, 0.6]) put(...onBike(p, a, 0))
}
