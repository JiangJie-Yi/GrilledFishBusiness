// (item 1792) The paper cups by the water dispenser as the shop has them just now (game/service/paperCups): how many are in the tube on the
// wall and in the bin beside the dispenser, kept at the save points with the rest of the game (CUPS_KEY, game/system/savePoint), and what the
// customers pulling them (GuestBar3D's 'water' errand), the stock keeper feeding the tube and emptying the bin (guestbar/stocker) and the
// tube and the bin themselves (decor/cupTube) tell each other. A module of its own that imports little: read by all three as they load.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'
import { CUPS_KEY, cupsText, freshPaperCups, readCups, type PaperCups } from '@/game/service/paperCups'

export const PAPER_CUPS = keep(import.meta.hot, 'PAPER_CUPS', {
  /** how many are in the tube and in the bin */
  cups: freshPaperCups() as PaperCups,
  read: false,
  /** how many times a sleeve's been fed in since the page opened: a customer who found the tube empty doesn't try again till then */
  feeds: 0,
  /** how far the bottom cup's come out of the tube as a customer pulls it (0 in it .. 1 free; 0 when nobody's pulling), and when it was last
   * told (performance.now()): one not told it for a while (the customer taken off the errand mid-pull) is back in the tube */
  slide: 0,
  slideAt: -1e9,
  /** how many times the stack's dropped a step since the page opened (a cup pulled free): the tube settles it from a step up each time */
  drops: 0,
  /** the stock keeper on his way to the tube to feed it or to the bin to empty it, or at it: no customer sets off for water meanwhile */
  doing: null as 'feed' | 'empty' | null,
  /** the tube's cap: how far it's lifted off (0 on .. 1 off, in his hand) */
  capOff: 0,
  /** a sleeve going in at the top (0 held over it .. 1 its cups down on the stack; below 0 none) */
  feeding: -1,
  /** the bin's bag up out of it in the stock keeper's hands (the bin drawn empty, its bag his) */
  bagOut: false,
  /** a cup let go of over the bin (the world's point it fell from, when: performance.now()); it lands on the heap */
  fall: { from: new THREE.Vector3(), at: -1e9 },
  /** the tube's group and the bin's (kept by them): their marks for the customers' and the stock keeper's places */
  tube: null as THREE.Object3D | null,
  bin: null as THREE.Object3D | null,
  /** (its feeds when) the stock keeper last said the tube's low and there's no sleeve to feed it: once each time it runs low */
  saidLow: -1,
})
if (!PAPER_CUPS.read && typeof localStorage !== 'undefined') {
  PAPER_CUPS.read = true
  try { PAPER_CUPS.cups = readCups(keptText(CUPS_KEY)) } catch { /* (storage blocked: a sleeve in the tube) */ }
}
// (kept at the save points (a new game's start, each day's end) with the rest of the game, not as each cup's pulled)
keepsInSave(CUPS_KEY, () => cupsText(PAPER_CUPS.cups))
// (what's in them told to those following it (the stock's panel), kept over a hot update as bar.ts's listeners are (item 1751))
const cupSubs = keep(import.meta.hot, 'paperCupSubs', new Set<() => void>())
export const onPaperCups = (f: () => void) => { cupSubs.add(f); return () => { cupSubs.delete(f) } }
/** how many are in the tube and the bin now: a cup pulled or dropped in, a sleeve fed, the bin emptied */
export function setPaperCups(c: PaperCups) { PAPER_CUPS.cups = c; cupSubs.forEach((f) => f()) }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __cups: PAPER_CUPS })

/** (item 2045) the cups customers have in their hands at the dispenser, by who: where each is as it's drawn (its foot) */
export const HELD_CUP = new Map<number, THREE.Object3D>()
