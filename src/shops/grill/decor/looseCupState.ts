// (item 1877, the owner's 「壓水的時候水會直接流，除非我拖曳紙杯架的紙杯，它可以放到水台上…」) The paper cups the player's pulled out of the tube by
// the water dispenser and where each is, the taps held in, the water in the drip tray: what the dispenser (decor/waterDispenser), the cups
// themselves (decor/looseCups: dragged, thrown, filled) and those who take them up off the floor (GuestBar3D's servers) tell each other. A
// module of its own that imports little: read by all of them as they load.
import * as THREE from 'three'
import type { ServeTap } from '@/data/waterLines'
import { cupPutAway, type CupLies } from '@/game/service/looseCups'
import { keep } from '@/game/system/hotKeep'
import { PAPER_CUPS, setPaperCups } from './paperCupState'

export type LooseCup = CupLies & {
  /** its own number, and its chance of being swept up rather than picked up (looseCups' cupFate): thrown once */
  uid: number; luck: number
  /** what's in it: how full (0 .. tapRun's BRIM), out of which tap last; whether it's had any (or been drunk from) */
  full: number; water: ServeTap | null; used: boolean
  /** the tap it stands under on the tray; the business day it was stood on a table */
  tap?: ServeTap; day?: number
  /** its middle, how it's turned (its own +y up through its mouth), how fast it goes and tumbles (about `ax`): the dispenser's place's frame, the
   * room's units */
  m: THREE.Vector3; q: THREE.Quaternion; v: THREE.Vector3; spin: number; ax: THREE.Vector3
  /** the floor (or the table) under it, that frame's height: found where it comes down */
  base: number
  /** over on its side, rolling round the point its slope runs to (a paper cup's a cone: it goes round in a circle): that point, how far round it's
   * gone and how fast, how far it's rolled about its own length */
  roll: { x: number; z: number; a: number; w: number; about: number } | null
  /** what's drawing it (decor/looseCups), its place in the pool */
  drawn: THREE.Object3D | null
  slot: number
}
type Hold = { held: boolean }
const hold = (): Hold => ({ held: false })

export const LOOSE = keep(import.meta.hot, 'LOOSE_CUPS', {
  list: [] as LooseCup[],
  next: 1,
  /** the dispenser's place (decor/looseCups' own group), in whose frame they're moved */
  frame: null as THREE.Object3D | null,
  /** each tap held in by the player; and running for it */
  taps: { hot: hold(), warm: hold(), cold: hold() } as Record<ServeTap, Hold>,
  running: { hot: false, warm: false, cold: false } as Record<ServeTap, boolean>,
  /** how full the drip tray stands (0 .. 1: over its bars) */
  tray: 0,
  /** (performance.now()) when the heater's and the cooler's last had something to do: their lamps lit a while after */
  worked: { hot: -1e9, warm: -1e9, cold: -1e9 } as Record<ServeTap, number>,
  /** the floor's servers taking one up or putting it away at the dispenser: no customer sets off for water meanwhile */
  tidying: 0,
  /** the view held still (`on`) while a tap's held in: the drag's the tap's, not the camera's */
  steady: (() => {}) as (on: boolean) => void,
  /** one pulled out of the tube at the pointer (decor/looseCups' own): the tube calls it */
  pull: null as ((e: { clientX: number; clientY: number }) => boolean) | null,
  /** a customer at the bar a cup held at `ray` would be for (GuestBar3D's: seated, no drink of theirs, no cup there), and where it would stand
   * (the world); one set down before them: whether they've taken it */
  seatAt: (() => null) as (ray: THREE.Ray, out: THREE.Vector3) => number | null,
  giveSeat: (() => false) as (id: number) => boolean,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __loose: LOOSE })

/** the taps with a cup of the player's standing under them */
const UNDER = new Set<ServeTap>()
export function tapsTaken(): ReadonlySet<ServeTap> {
  UNDER.clear()
  for (const c of LOOSE.list) if (c.at === 'tray' && c.tap) UNDER.add(c.tap)
  return UNDER
}
export const cupUnder = (t: ServeTap) => LOOSE.list.find((c) => c.at === 'tray' && c.tap === t)
/** gone: taken in hand to be drunk, dropped in the bin, put back in the tube, swept up */
export function cupGone(c: LooseCup) {
  const i = LOOSE.list.indexOf(c)
  if (i >= 0) LOOSE.list.splice(i, 1)
  if (c.drawn) c.drawn.visible = false
}
/** one let go of into the bin or up into the tube (the counts; the bin draws it falling in: PAPER_CUPS.fall, from where it was let go of, the world) */
export function putAway(c: LooseCup, to: 'tube' | 'bin', from: THREE.Vector3) {
  if (to === 'bin') { PAPER_CUPS.fall.from.copy(from); PAPER_CUPS.fall.at = performance.now() } else PAPER_CUPS.drops++
  setPaperCups(cupPutAway(to, PAPER_CUPS.cups))
  cupGone(c)
}
