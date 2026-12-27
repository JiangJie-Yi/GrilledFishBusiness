// (Item 2029, the owner's 「工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些」) The stock keeper's round with no stock keeper in: a part-timer's. What he sees to (the toilets' paper, the bins, the fridges filled from the
// back, the water, the paper cups, the tissues, the rice: game/stock/stocker's stockerChore) is walked and acted by his own loop, guestbar/stocker, out of his place in the stock room. So one of
// them off to it is walked by the floor's loop (GuestBar3D) to the aisle before its doorway, and from that spot on by that one; come out of it again, they're the floor's from where they stand.
// Two figures of the one person, one of them shown at a time, nothing of them jumping from the one to the other (scene/people/figureCarry). When they go, and when they're called back, is
// game/staff/partTime's.
import * as THREE from 'three'
import { stockPresses } from '@/game/staff/partTime'
import type { StockChore } from '@/game/stock/stocker'
import { keep } from '@/game/system/hotKeep'

export const PART_STOCK = keep(import.meta.hot, 'PART_STOCK', {
  /** whose the round is tonight; null, nobody's (a stock keeper's in, or no part-timer) */
  id: null as string | null,
  /** what there's to see to: since when (the game's minutes; -1 nothing), and whether it presses */
  since: -1, presses: false,
  /** they're on it (`on`, from the floor's loop handing them over till they're out again), drawn by the round's own loop (`in`); wanted back on the floor as soon as what's in hand is done */
  on: false, in: false, call: false,
  /** where they were handed over, and where they come back out to (the bar's frame), and the way they face there; the floor's own figure of them, put by meanwhile */
  at: new THREE.Vector3(), yaw: 0, fig: null as THREE.Object3D | null,
  /** how many jobs of it they've set about since they came in to it: one at the least, whoever calls */
  did: 0,
  /** how many of the floor's frames since the round's loop last ran */
  idle: 0,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __partStock: PART_STOCK })
/** the round's loop gone that long with them on it (taken down, a hot update): the floor's again (its frames) */
const LOST = 30

/** the round's loop, about once a second with them on the floor: what its next chore would be; `asked`, drinks asked for at the panel; `gone`, how many places of that fridge stand empty; `now`,
 * the game's minute */
export function stockTold(id: string, next: StockChore, asked: boolean, gone: number, now: number) {
  PART_STOCK.id = id
  if (!next) { PART_STOCK.since = -1; PART_STOCK.presses = false; return }
  if (PART_STOCK.since < 0) PART_STOCK.since = now
  PART_STOCK.presses = stockPresses(next, asked, gone)
}
/** what there's of it for `id`, as partTime's PartSees has it (`now`, the game's minute) */
export const stockDue = (id: string | undefined, now: number) =>
  (id && PART_STOCK.id === id && PART_STOCK.since >= 0 ? { now: PART_STOCK.presses, waited: now - PART_STOCK.since } : null)

/** the floor's loop hands them over where they stand (`at`, facing `yaw`), `fig` its figure of them */
export function stockLent(at: THREE.Vector3, yaw: number, fig: THREE.Object3D | null) {
  PART_STOCK.at.copy(at); PART_STOCK.yaw = yaw; PART_STOCK.fig = fig
  PART_STOCK.on = true; PART_STOCK.in = false; PART_STOCK.call = false; PART_STOCK.did = PART_STOCK.idle = 0
}
/** each of the floor's frames with them on it: still at it; false, the floor's again, from PART_STOCK.at */
export function stockAtIt() {
  if (PART_STOCK.on && ++PART_STOCK.idle > LOST) PART_STOCK.on = PART_STOCK.in = false
  return PART_STOCK.on
}
/** the round's loop done with them, stood at `at` facing `yaw`: the floor's figure of them there in this one's place, whichever of the two loops runs first */
export function stockBack(at: THREE.Vector3, yaw: number) {
  const P = PART_STOCK, f = P.fig
  P.at.copy(at); P.yaw = yaw
  P.on = P.in = false
  P.since = -1; P.presses = false
  if (f) { f.position.copy(at); f.rotation.y = yaw; f.visible = true }
}
/** the round's nobody's any more (its loop taken down: `id`, whose it was) */
export function stockOver(id: string) {
  if (PART_STOCK.id !== id) return
  if (PART_STOCK.fig && PART_STOCK.in) PART_STOCK.fig.visible = true
  Object.assign(PART_STOCK, { id: null, since: -1, presses: false, on: false, in: false, call: false })
}
/** whether the floor's figure of `id` is put by, the round's own shown */
export const offOnStock = (id: string | undefined) => PART_STOCK.in && !!id && PART_STOCK.id === id
