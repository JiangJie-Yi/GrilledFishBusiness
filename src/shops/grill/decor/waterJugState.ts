// (item 1777) The water dispenser's bottle as the shop has it just now (game/service/waterJug): what's in it and in the tank under its taps,
// kept at the save points with the rest of the game (JUG_KEY, game/system/savePoint), and what the customers at it (GuestBar3D's 'water'
// errand), the stock keeper changing it (guestbar/stocker) and the dispenser drawing it (decor/waterDispenser) tell each other. A module of its
// own that imports little: read by all three as they load.
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'
import { JUG_KEY, freshJug, jugText, readJug, type Jug } from '@/game/service/waterJug'

export const WATER_JUG = keep(import.meta.hot, 'WATER_JUG', {
  /** what's in the bottle on the seat and in the tank under the taps (litres) */
  jug: freshJug() as Jug,
  read: false,
  /** how many times it's been changed since the page opened: a customer who found the taps dry doesn't try again till it's been changed */
  swaps: 0,
  /** litres glugging down into the tank just now from the bottle (its water drawn easing down to what's left, bubbles up through it), and
   * when the last glug began (performance.now()) */
  glug: 0,
  glugAt: -1e9,
  /** the dispenser's own bottle off its seat: in the stock keeper's hands, drawn as his */
  off: false,
  /** the stock keeper on his way to it with a full one, or at it: no customer sets off for water meanwhile (those already up for it he waits
   * for, on the last stretch in), and it isn't changed at a click (his full one would come for a bottle just put on) */
  busy: false,
  /** customers on a water errand just now (on their way to it, at it, coming back with a cup): he waits for them */
  guests: 0,
  /** the bottle on its seat (the dispenser's group for it, kept by the dispenser): its world matrix is where his swap's full one ends */
  seat: null as THREE.Object3D | null,
  /** (item 1807) when it was last knocked at a click (performance.now()): rocked on its seat, its water slopping, a few bubbles up through it */
  knockAt: -1e9,
  /** (item 1810) the stock room's rack of spares (dining/jugRack), kept by it: where its bottles lie; how many were in stock when it last looked
   * (-1: not known yet); one off it in the stock keeper's arms, not counted out of the stock till it's on the dispenser (1; 2 as it's
   * counted out: the count's seen to go down a moment after); the empties on it, till the next delivery takes them away (game/stock/jugRack) */
  rack: null as THREE.Object3D | null,
  stock: -1,
  out: 0 as 0 | 1 | 2,
  empties: 0,
  /** (its swaps count when) the stock keeper last said it's empty and there's no spare to put on: once for each time it runs dry */
  saidDry: -1,
})
if (!WATER_JUG.read && typeof localStorage !== 'undefined') {
  WATER_JUG.read = true
  try { WATER_JUG.jug = readJug(keptText(JUG_KEY)) } catch { /* (storage blocked: a full one) */ }
}
// (kept at the save points (a new game's start, each day's end) with the rest of the game, not as each cup's drawn)
keepsInSave(JUG_KEY, () => jugText(WATER_JUG.jug))
// (what's in it told to those following it (the stock's panel), kept over a hot update as bar.ts's listeners are (item 1751))
const jugSubs = keep(import.meta.hot, 'jugSubs', new Set<() => void>())
export const onJug = (f: () => void) => { jugSubs.add(f); return () => { jugSubs.delete(f) } }
/** what's in the bottle and the tank now: a cup drawn, a new bottle put on */
export function setJug(j: Jug) { WATER_JUG.jug = j; jugSubs.forEach((f) => f()) }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __jug: WATER_JUG })
