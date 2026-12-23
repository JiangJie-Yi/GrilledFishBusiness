// (item 1810, the owner's 「倉庫若有飲水機水桶，要實際畫上」) The stock room's rack for the water dispenser's spare bottles (blender/jugrack.py):
// as many lie in it as there are in stock, one fewer as the stock keeper takes one to change the dispenser's, the empty put back on it till
// the water company takes it as it brings the next. Pure: dining/jugRack draws it, guestbar/stocker takes from it and puts back, and no
// more are bought than it holds (app/domains/chef's buyJug, the stock's panel).
import { JUG_PACK } from './jugStock'

/** where a bottle lies, in the order the places fill (the last one filled is the first taken): its axis's place along the rack from its middle,
 * and how high (the room's units; blender/jugrack.py's PLACES). Item 1820, the owner's 「不會有人這樣架」 (it was hung over the milk crates): a
 * rack on the floor, two by two, the full ones, the heavy ones, low first. (Item 1877: the bottles a tenth bigger, the tiers that much further apart) */
export const RACK_PLACES: readonly { x: number; y: number }[] = [{ x: -0.13, y: 0.158 }, { x: 0.13, y: 0.158 }, { x: -0.13, y: 0.43 }, { x: 0.13, y: 0.43 }]
/** how far out from the wall a bottle's foot lies, its neck to the room */
export const RACK_FOOT = 0.012
export const RACK_MOST = RACK_PLACES.length

/** the full ones on it: the stock's, less one that's off it and not counted out yet (in the stock keeper's arms) */
export const rackFull = (stock: number, out = 0) => Math.max(0, Math.min(RACK_MOST, stock) - out)
/** the place the next one's taken from (-1: none) */
export const rackNext = (stock: number) => Math.min(RACK_MOST, stock) - 1
/** the place an empty's put back in: the empties lie from its other end, on the upper tier first (they're light), clear of the full ones
 * filling it from this one (none moves as another's taken); -1: no room */
export const rackBack = (stock: number, empties: number) => (rackFull(stock) + empties < RACK_MOST ? RACK_MOST - 1 - empties : -1)
/** the empties on it once the stock's gone from `was` to `now`: taken away with a delivery */
export const rackEmpties = (empties: number, was: number, now: number) => (now > was ? 0 : Math.max(0, Math.min(empties, RACK_MOST - rackFull(now))))
/** room on it for that many packs more */
export const rackFits = (stock: number, packs: number) => Math.max(0, stock) + packs * JUG_PACK.jugs <= RACK_MOST
