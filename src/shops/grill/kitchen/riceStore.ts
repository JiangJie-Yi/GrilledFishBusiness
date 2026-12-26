// (item 1952) The rice bin and the sacks by it as they are just now (game/kitchen/riceBin has the rules): how many sacks stand there, how much is in the bin and how high it's drawn, who's
// at it (a sack being poured in, a pot's rice being measured out: one of them at a time), and what of it each has a hand on. Kept at the save points with the rest of the game. Drawn by
// dining/riceBin and riceSacks, which leave their parts here for whoever's at it to move the frame their hands do (guestbar/ricePour, guestbar/riceBowl). A module of its own that imports
// little: read by all of them as they load.
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'
import { RICE_FULL } from '@/game/kitchen/rice'
import { BIN_MOST, heldNow, inBinPouring, onMat, pouredIn, readRice, RICE_KEY, riceText, SACKS_MOST, tippedOut, wantsPour, type RiceHeld } from '@/game/kitchen/riceBin'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { SHOP } from '@/game/world/shopState'
import { batchOf, ONIGIRI_TRAY, RICE, SUPPLIES } from '@/shops/grill/bar'

/** a sack's parts as they're drawn (dining/riceSacks): the whole of it, moved about; its cloth, the seam across its mouth, what it folds up to; and it made slack, or whole again */
export type SackParts = { all: THREE.Object3D; cloth: THREE.Mesh; seam: THREE.Mesh; fold: THREE.Mesh; mouth: number; foot: number
  /** its mouth open (0..1), its rice gone out of it (0..1) */
  shape: (open: number, empty: number) => void
  /** back where it stands, sewn up and full */
  rest: () => void }
/** the bin's (dining/riceBin): its middle on the floor, its front toward +z; the lid put on it (0) or stood against it on `side` (1); the measure that hangs on it, and the rice in that */
export type BinParts = { root: THREE.Object3D; cup: THREE.Object3D; load: THREE.Object3D; lidAt: (off: number, side: number) => void; cupHome: () => void }

export const RICE_BIN = keep(import.meta.hot, 'RICE_BIN', {
  held: null as RiceHeld | null, read: false,
  /** how many of the sacks stand on the mat by it (less than 0: not told yet) */
  mat: -1,
  /** measured out of the bin and not in the cooker yet (portions): the washing bowl's; and how much there'll be, once it's all out */
  out: 0, pot: 0,
  /** a sack being poured in: its rice out of it so far (0..1); which of the two is in somebody's arms, moved by them (-1: neither) */
  pouring: false, ran: 0, inArms: -1,
  /** how much the bin's drawn with (portions; less than 0, not drawn yet) */
  level: -1,
  /** who's at it, and when they last said so: one who's gone without a word lets go of it; when whoever has set out with it in mind to pour the next sack in last said that; when the
   * sack in somebody's arms was last moved by them. By its own clock (s): the frames there've been, not the time (the page away in the background, nobody's gone) */
  by: '', at: -1e9, coming: -1e9, moved: -1e9, clock: 0,
  /** the lid: how far it's off (0..1), stood which way round the bin (from its front, its own frame: toward the kitchen) */
  lid: 0, side: (-144 * Math.PI) / 180,
  /** the parts, by whoever draws them */
  bin: null as BinParts | null, sacks: [null, null] as (SackParts | null)[],
  /** the business day what's in the cooker was cooked on (less than 0: not known, before today); told how much of the night before's was tipped out (the books: app/domains/orders) */
  potDay: -1, onTip: null as ((n: number) => void) | null,
  /** how many sacks have been poured in since the page opened (a dev's, a probe's) */
  poured: 0,
})
if (!RICE_BIN.read && typeof localStorage !== 'undefined') {
  RICE_BIN.read = true
  try { RICE_BIN.held = readRice(keptText(RICE_KEY)) } catch { /* (storage blocked: told by the stock) */ }
}
keepsInSave(RICE_KEY, () => (RICE_BIN.held ? riceText(RICE_BIN.held) : null))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __riceBin: RICE_BIN })

/** out of the bin already, of the stock: in the washing bowl, in the cooker, on the rice balls' tray */
export const riceOut = () => RICE_BIN.out + (RICE.kama.state === 'cooking' ? RICE.batch : RICE.kama.state === 'done' ? RICE.rice : 0) + ONIGIRI_TRAY.n
/** what's in the bin (portions) */
export const riceInBin = () => (RICE_BIN.held ? inBinPouring(RICE_BIN.held, riceOut(), RICE_BIN.pouring ? RICE_BIN.ran : 0) : 0)
/** the sacks still sewn up; how many of them stand by the bin; the rest, in the warming counter's cupboard */
export const sacksSewn = () => RICE_BIN.held?.sacks ?? 0
export const sacksBy = () => Math.min(sacksSewn(), RICE_BIN.mat < 0 ? SACKS_MOST : RICE_BIN.mat)
export const sacksElsewhere = () => sacksSewn() - sacksBy()
/** which of the two is next: the one stood nearest the bin first, then the one lying past it */
export const nextSack = () => (sacksBy() > 1 ? 1 : 0)

/** gone without a word: this long (s of its clock) since they last said they're at it */
const LET_GO_S = 0.7
export const atBin = () => (RICE_BIN.by && RICE_BIN.clock - RICE_BIN.at < LET_GO_S ? RICE_BIN.by : '')
/** `who`'s at it from now (each frame they are): false if somebody else is */
export function takesBin(who: string) {
  const by = atBin()
  if (by && by !== who) return false
  RICE_BIN.by = who
  RICE_BIN.at = RICE_BIN.clock
  return true
}
export const leavesBin = (who: string) => { if (RICE_BIN.by === who) RICE_BIN.by = '' }

/** somebody's set out to pour the next sack in, or is at it (said each frame of it): nobody else sets out to, and the pot's rice waits for it */
export const comesWithSack = () => { RICE_BIN.coming = RICE_BIN.clock }
export const sackComing = () => RICE_BIN.clock - RICE_BIN.coming < LET_GO_S
/** the next sack to be opened, and nobody at it: the bin down to a pot's worth (the stock keeper's round); short of the pot that's wanted now (whoever's about to cook) */
export const riceRunsLow = () => !!RICE_BIN.held && !!RICE_BIN.bin && !!RICE_BIN.sacks[nextSack()] && !atBin() && !sackComing() && wantsPour(RICE_BIN.held, riceOut())
export const potWantsSack = () => !!RICE_BIN.bin && !!RICE_BIN.sacks[nextSack()] && !sackComing() && sacksBy() > 0 && riceInBin() < RICE_FULL
/** a pot's rice: as much as there is in the bin, up to a pot (nothing drawn in it: as much as there's stock of) */
export const potOf = () => { const n = Math.floor(riceInBin()); return n > 0 ? Math.min(RICE_FULL, n) : batchOf('Onigiri', RICE_FULL) }

/** the pot's worth being measured out: fixed as they begin, so far out of the bin (0..1 of it); then how many portions went in the cooker, out of their bowl */
export function measured(k: number) { if (k <= 0) { RICE_BIN.pot = potOf(); RICE_BIN.out = 0 } else RICE_BIN.out = RICE_BIN.pot * Math.min(1, k) }
export function potIn(): number {
  const n = Math.round(RICE_BIN.out)
  RICE_BIN.out = 0
  return n > 0 ? n : batchOf('Onigiri', RICE_FULL)
}

const today = () => { const c = getClock(); return businessDay(c.day, c.minute) }
/** what's in the cooker (or cooking) was put on today, whoever by: kept on as the doors open */
export const potToday = () => RICE_BIN.potDay === today() && RICE.kama.state !== 'empty'
/** the cooker emptied for the day's own pot (GuestBar3D: as the doors open; as the owner's goes on of an afternoon) */
export function tipsPot() {
  const n = tippedOut(RICE.rice, RICE_BIN.potDay, today())
  RICE.rice = 0
  if (n > 0) RICE_BIN.onTip?.(n)
}

/** a sack's rice all in: it's one fewer, the bin's that much fuller (what it's drawn with as it was: it's been going up all the while) */
export function sackIn() {
  if (!RICE_BIN.held || !RICE_BIN.pouring) return
  RICE_BIN.held = pouredIn(RICE_BIN.held)
  RICE_BIN.pouring = false
  RICE_BIN.ran = 0
  RICE_BIN.poured++
}
/** they were taken off it part way: a sack that's been begun on is in, one that hadn't been back where it stood; what was in their arms down out of them */
export function binDropped() {
  if (RICE_BIN.pouring) { if (RICE_BIN.ran > 0) sackIn(); else RICE_BIN.pouring = false }
  if (RICE_BIN.inArms >= 0) { RICE_BIN.sacks[RICE_BIN.inArms]?.rest(); RICE_BIN.inArms = -1 }
  RICE_BIN.by = ''
}

const SEEN = { stock: NaN, out: NaN, sacks: 0 }
/** a frame of it: the sacks counted as the stock changes, and what the bin's drawn with, gone up and down as rice does, not in a step */
export function riceTick(dt: number) {
  RICE_BIN.clock += dt
  if (RICE.kama.state === 'cooking') RICE_BIN.potDay = today()
  if ((RICE_BIN.by && !atBin()) || (RICE_BIN.inArms >= 0 && RICE_BIN.clock - RICE_BIN.moved > LET_GO_S)) binDropped()
  const stock = SUPPLIES.has('Onigiri')
  if (stock < 0) return
  const out = riceOut(), was = RICE_BIN.held
  // (not while one's being poured: it's still counted a sack till it's all in; what's come or gone meanwhile's seen after)
  if (RICE_BIN.pouring) SEEN.stock = NaN
  else if (!was || stock !== SEEN.stock || out !== SEEN.out) { SEEN.stock = stock; SEEN.out = out; RICE_BIN.held = heldNow(was, stock, out) }
  const sewn = sacksSewn()
  RICE_BIN.mat = onMat(RICE_BIN.mat, SEEN.sacks, sewn, !SHOP.open)
  SEEN.sacks = sewn
  const want = Math.min(BIN_MOST, riceInBin())
  RICE_BIN.level = RICE_BIN.level < 0 ? want : RICE_BIN.level + (want - RICE_BIN.level) * (1 - Math.exp(-dt * (RICE_BIN.pouring ? 12 : 3.5)))
}
