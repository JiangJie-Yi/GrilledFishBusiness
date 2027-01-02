// (item 1952) The rice bin and the sacks by it as they are just now (game/kitchen/riceBin has the rules): how many sacks stand there, how much is in the bin and how high it's drawn, who's
// at it (a sack being poured in, a pot's rice being measured out: one of them at a time), and what of it each has a hand on. Kept at the save points with the rest of the game. Drawn by
// dining/riceBin and riceSacks, which leave their parts here for whoever's at it to move the frame their hands do (guestbar/ricePour, guestbar/riceBowl). A module of its own that imports
// little: read by all of them as they load.
// (Item 2021, the owner's 「米袋要這樣放(圖1)，然後可以通過觸發來打開米袋」) Each sack that's seen is one of its own here (`Bag`): lying sewn up at the back, opened and stood at the front, or in
// somebody's arms, so it's the very one clicked that opens and the very one poured that goes. Of two at the front, the one nearer the bin (place 0) is always the one used next: whoever takes
// it can't get at the other past it. One on its own stands at the far place (1), before the pile, where it's seen from the room, and there's room to get to it.
import { useSyncExternalStore } from 'react'
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'
import { RICE_PLAIN, type RiceId } from '@/data/rice'
import { RICE_FULL, setOn, type Kama } from '@/game/kitchen/rice'
import {
  asKept, asNext, bareFor, BIN_MOST, CRUMBS, heldNow, inBin, inBinPouring, LYING_MOST, nextOpen, nextSewn, OPEN_MOST, oneOpen, onMat, onMore, opened, openIn, pouredIn, pourOf, readUsual, RICE_KEY, riceText, sacksCame, sewnIn, tippedOut, wantsPour,
  type RiceHeld,
} from '@/game/kitchen/riceBin'
import { pure, riceIn, RICE_LEAST, RICE_STOCK, sackHolds, tidy, type RiceMix } from '@/game/kitchen/riceKinds'
import { OPEN_S } from '@/game/kitchen/sackOpen'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { SHOP } from '@/game/world/shopState'
import { batchOf, ONIGIRI_TRAY, RICE, STORE_PASS, SUPPLIES } from '@/shops/grill/bar'

/** how a sack's made up (each 0..1 unless said): stood on its foot, from lying on its back; its seam pulled off; its mouth open, and its neck rolled down outside; that turned on
 * down as what's in it goes (how far, on the model); its rice gone out of it; flat and folded up; pressed down on itself as it lands (less than 0: drawn up) */
export type SackShape = { stood: number; pulled: number; open: number; rolled: number; low: number; empty: number; folded: number; squash: number
  /** lying, hung down round the one it's on (1) */
  over: number
  /** the wooden measure stood in its rice: down in it (1), up over it, not there (0); and how much rice there is in it */
  cup: number; full: number }
/** a sack's parts as they're drawn (dining/riceSacks): the whole of it, moved about, its middle where the lying one's is; how wide and how long it is beside a 5 kg one (what's where along it:
 * dining/riceSackShape's SACK) */
export type SackParts = { all: THREE.Object3D; wide: number; long: number
  /** made up so, this frame; the measure where `cup` has it (its own middle, in the sack's frame), when it's in somebody's hand */
  shape: (s: Readonly<SackShape>, cup?: THREE.Matrix4 | null) => void
  /** gone from under the pointer that was on it, if it was: no longer lit, nor named */
  leaves: () => void }
/** (item 2021) one of the sacks that's seen */
export type Bag = { id: number; kind: RiceId; at: 'pile' | 'front' | 'arms'
  /** which place of those there it has: from the bottom of the pile up; at the front, from the bin (less than 0: not given one yet) */
  place: number
  /** how many lay on it as it was opened */
  under: number
  /** how much of what it holds is in it (0..1) */
  full: number
  /** being opened: how far on in it (s of the shop's own time; less than 0: it isn't), and by whom ('': the player); or who's sliding it over the mat to its other place just now */
  t: number; by: string
  /** come since the page opened, and not seen down on the pile yet */
  comes: boolean
  parts: SackParts | null }
/** the bin's (dining/riceBin): its middle on the floor, its front toward +z; the lid put on it (0) or stood against it on `side` (1); the measure that hangs on it, and the rice in that */
export type BinParts = { root: THREE.Object3D; cup: THREE.Object3D; load: THREE.Object3D; lidAt: (off: number, side: number) => void; cupHome: () => void }

export const RICE_BIN = keep(import.meta.hot, 'RICE_BIN', {
  held: null as RiceHeld | null, read: false,
  /** (item 2021) the rice that's bought in as a rule */
  usual: RICE_PLAIN as RiceId,
  /** how many of the sacks lie on the mat by it (less than 0: not told yet) */
  mat: -1,
  /** (item 2021) those seen: lying, from the bottom up; at the front, as they were opened (`held.open`, one for one); the one in somebody's arms, till it's put by */
  pile: [] as Bag[], front: [] as Bag[], arms: null as Bag | null, next: 1,
  /** (item 2021) one on its way over from the stock room in somebody's arms (guestbar/sackRound); when they last said they were seeing to it; how long there's been none by the bin to pour and
   * nobody bringing one (s) */
  brought: null as Bag | null, brings: -1e9, lacks: 0,
  /** (item 2021) the opened one somebody's set out to pour, till it's empty or stood back; the one that lies there the player's clicked meanwhile, opened once that's done */
  claimed: null as Bag | null, wants: null as Bag | null,
  /** measured out of the bin and not in the cooker yet (portions): the washing bowl's; how much there'll be, once it's all out; and what it is */
  out: 0, pot: 0, potMix: undefined as RiceMix | undefined,
  /** a sack being poured in: its rice out of it so far (0..1 of what's to go in, `amount`), on what was in there (`was`, portions) */
  pouring: false, ran: 0, amount: 0, was: 0,
  /** how much the bin's drawn with (portions; less than 0, not drawn yet) */
  level: -1,
  /** who's at it, and when they last said so: one who's gone without a word lets go of it; when whoever has set out with it in mind to pour the next sack in last said that; when the
   * sack in somebody's arms was last moved by them. By its own clock (s): the frames there've been, not the time (the page away in the background, nobody's gone) */
  by: '', at: -1e9, coming: -1e9, moved: -1e9, clock: 0,
  /** the lid: how far it's off (0..1), stood which way round the bin (from its front, its own frame: toward the kitchen) */
  lid: 0, side: (-144 * Math.PI) / 180,
  /** the bin's parts, by whoever draws it */
  bin: null as BinParts | null,
  /** the business day what's in the cooker was cooked on (less than 0: not known, before today); told how much of the night before's was tipped out, and of which rice (the books:
   * app/domains/orders) */
  potDay: -1, onTip: null as ((n: number, mix: RiceMix | undefined) => void) | null,
  /** how many sacks have been poured in, and opened, since the page opened (a dev's, a probe's) */
  poured: 0, opens: 0,
  /** up by one each time the sacks change (opened, poured, brought in, used next), and who's told; as how much there is of any of it does as well (a bowl dished up, a measure out of the bin) */
  ver: 0, subs: new Set<() => void>(), left: 0, readers: new Set<() => void>(),
})
if (!RICE_BIN.read && typeof localStorage !== 'undefined') {
  RICE_BIN.read = true
  try { const text = keptText(RICE_KEY); RICE_BIN.held = asKept(text); RICE_BIN.usual = readUsual(text) } catch { /* (storage blocked: told by the stock) */ }
}
keepsInSave(RICE_KEY, () => (RICE_BIN.held ? riceText(RICE_BIN.held, RICE_BIN.usual) : null))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __riceBin: RICE_BIN })

/** (item 2021) where all the shop's rice is (portions): sewn up, in the opened ones, in the bin; what's of the stock and in none of them is out of it: washed, cooked, in the case. (What's run
 * out of a sack that's being poured is the bin's already, and not that sack's as well) */
export function riceWhere() {
  const h = RICE_BIN.held, ran = RICE_BIN.pouring ? RICE_BIN.ran * RICE_BIN.amount : 0
  return { sewn: h ? sewnIn(h).reduce((n, id) => n + sackHolds(id), 0) : 0, open: h ? tidy(openIn(h).reduce((n, s) => n + s.left, 0) - ran) : 0, bin: riceInBin() }
}
/** (item 2021) how many of a rice there are sewn up, and stood open */
export function sacksKept(kind: RiceId) {
  const h = RICE_BIN.held
  return { sewn: h ? sewnIn(h).filter((id) => id === kind).length : 0, open: h ? openIn(h).filter((s) => s.kind === kind).length : 0 }
}
/** out of the bin already, of the stock: in the washing bowl, in the cooker, in the rice balls' case (each of them by its weight) */
export const riceOut = () => tidy(RICE_BIN.out + (RICE.kama.state === 'cooking' ? RICE.batch : RICE.kama.state === 'done' ? RICE.rice : 0) + ONIGIRI_TRAY.n * riceIn(RICE_STOCK))
/** what's in the bin (portions) */
export const riceInBin = () => (RICE_BIN.held ? (RICE_BIN.pouring ? inBinPouring(RICE_BIN.held, riceOut(), RICE_BIN.ran, RICE_BIN.amount) : inBin(RICE_BIN.held, riceOut())) : 0)
/** the sacks still sewn up; how many of them lie by the bin; the rest, in the warming counter's cupboard */
export const sacksSewn = () => RICE_BIN.held?.sacks ?? 0
export const sacksBy = () => Math.min(sacksSewn(), RICE_BIN.mat < 0 ? LYING_MOST : RICE_BIN.mat)
export const sacksElsewhere = () => sacksSewn() - sacksBy()
/** (item 2021) which rice the one brought out of there next is */
export const kindElsewhere = (): RiceId => (RICE_BIN.held && sewnIn(RICE_BIN.held)[sacksBy()]) || RICE_BIN.usual

// ---- (item 2021) the rice there is now, which of them it is
/** what's in the bin; with nothing in it, the next sack's */
export function binMix(): RiceMix | undefined {
  const h = RICE_BIN.held
  if (!h || riceInBin() >= RICE_LEAST) return h?.mix
  const i = nextOpen(h)
  return i >= 0 ? pure(openIn(h)[i].kind) : h.sacks ? pure(sewnIn(h)[Math.max(0, nextSewn(h, sacksBy(), RICE_BIN.usual))]) : h.mix
}
/** what's dished up now: the cooker's, or, with none cooked, what the next pot will be */
export const riceNow = (): RiceMix | undefined => (RICE.kama.state !== 'empty' ? RICE.mix : binMix())
/** `goods`' bags in (an order carried in): sewn up on the pile, their weight in the same stock as ever (the caller's to add, at the same stroke) */
export function sacksIn(kinds: readonly RiceId[], stock: number) {
  if (!kinds.length) return
  RICE_BIN.held = sacksCame(RICE_BIN.held ?? heldNow(null, stock, riceOut()), kinds)
  tell()
}
/** (item 2021) whether there's one in the stock room yet, and room for it by the bin */
export const sackWaits = () => RICE_BIN.mat >= 0 && !!RICE_BIN.bin && sacksElsewhere() > 0 && sacksBy() < LYING_MOST
/** the next of them taken up there, in somebody's arms till it's laid on the pile (null: none) */
export function bringsSack(): Bag | null {
  if (!sackWaits()) return null
  if (!RICE_BIN.brought) { RICE_BIN.brought = bagOf(kindElsewhere(), 'arms', 0, false); tell() }
  return RICE_BIN.brought
}
/** it's laid on those there; or (`down` false) let go of on the way, and in the stock room as it was */
export function laysSack(down = true) {
  const B = RICE_BIN, b = B.brought
  if (!b) return
  B.brought = null
  if (down && sackWaits() && kindElsewhere() === b.kind) { b.at = 'pile'; b.place = B.pile.length; b.comes = true; B.mat = onMore(sacksBy(), sacksSewn(), LYING_MOST); B.pile = [...B.pile, b] }
  tell()
}
/** the rice to be bought in as a rule from now on */
export function setUsual(kind: RiceId) { RICE_BIN.usual = kind; tell() }

// ---- the sacks that are seen
const bagOf = (kind: RiceId, at: Bag['at'], place: number, comes: boolean): Bag => ({ id: RICE_BIN.next++, kind, at, place, under: 0, full: 1, t: -1, by: '', comes, parts: null })
/** those there already kept for as many of `kinds` as they are, in turn; new ones for the rest */
function matched(had: readonly Bag[], kinds: readonly RiceId[], make: (kind: RiceId) => Bag): Bag[] {
  let k = 0
  return kinds.map((kind) => {
    const i = had.findIndex((b, j) => j >= k && b.kind === kind)
    if (i < 0) return make(kind)
    k = i + 1
    return had[i]
  })
}
/** the sacks seen made to agree with those kept (each frame; nothing's done while they do): whether there was anything to do */
function seesTo(h: RiceHeld): boolean {
  const B = RICE_BIN, by = sacksBy(), S = AGREED
  if (S.held === h && S.by === by && S.pile === B.pile && S.front === B.front && S.arms === B.arms && S.pouring === B.pouring) return false
  const lying = sewnIn(h).slice(0, by), open = openIn(h)
  let news = false
  if (B.pile.length !== lying.length || B.pile.some((b, i) => b.kind !== lying[i])) { news = true; B.pile = matched(B.pile, lying, (kind) => bagOf(kind, 'pile', 0, false)) }
  B.pile.forEach((b, i) => { b.at = 'pile'; b.place = i; b.full = 1 })
  if (B.front.length !== open.length || B.front.some((b, i) => b.kind !== open[i].kind)) { news = true; B.front = matched(B.front, open.map((s) => s.kind), (kind) => bagOf(kind, 'front', -1, false)) }
  B.front.forEach((b, i) => {
    if (b !== B.arms) b.at = 'front'
    if (!(B.pouring && b === B.arms)) b.full = open[i].left / sackHolds(b.kind)
  })
  // (their places: of two the next one's nearest the bin, the other past it; one on its own stays where it is)
  const i = nextOpen(h)
  if (B.front.length > 1) B.front.forEach((b, k) => { b.place = k === i ? 0 : 1 })
  else if (B.front.length && B.front[0].place < 0) B.front[0].place = 1
  S.held = h; S.by = by; S.pile = B.pile; S.front = B.front; S.arms = B.arms; S.pouring = B.pouring
  return news
}
/** what they were as they last agreed */
const AGREED = { held: null as RiceHeld | null, by: -1, pile: null as Bag[] | null, front: null as Bag[] | null, arms: null as Bag | null, pouring: false }
/** the sack that's to be used next: at the front, or, none opened, the one that'll be (null: there's none) */
export function nextBag(): Bag | null {
  const h = RICE_BIN.held
  if (!h) return null
  const i = nextOpen(h)
  return i >= 0 ? RICE_BIN.front[i] ?? null : RICE_BIN.pile[nextSewn(h, sacksBy(), RICE_BIN.usual)] ?? null
}
/** the one to be opened and stood there once the front's bare, by whoever's just emptied the last: the one the player's asked for meanwhile, or one of the rice that's bought in as a rule
 * (another's the player's own, bought for when they say so: null) */
export function sackToOpen(): Bag | null {
  const h = RICE_BIN.held, asked = RICE_BIN.wants
  if (!h || openIn(h).length) return null
  if (asked && RICE_BIN.pile.includes(asked)) return asked
  const b = RICE_BIN.pile[nextSewn(h, sacksBy(), RICE_BIN.usual)]
  return b?.kind === RICE_BIN.usual ? b : null
}
/** as it looks before `b` is poured: how much of it goes in; whether that leaves some in it; whether it's the only one there; and whether another's to be opened once it's empty */
export function foretells(b: Bag): { amount: number; left: boolean; alone: boolean; again: boolean } {
  const h = RICE_BIN.held, amount = h ? pourOf(h, riceOut()) : 0, alone = !RICE_BIN.front.some((x) => x !== b), left = bagHas(b) - amount >= CRUMBS
  return { amount, left, alone, again: alone && !left && RICE_BIN.pile.some((x) => x !== b && (x.kind === RICE_BIN.usual || x === RICE_BIN.wants)) }
}
/** all of them, for whoever draws them */
export function eachBag(f: (b: Bag) => void) {
  const { pile, front, arms, brought } = RICE_BIN
  for (const b of pile) f(b)
  for (const b of front) f(b)
  if (brought) f(brought)
  if (arms && !front.includes(arms)) f(arms)
}
export const bagBy = (id: number): Bag | null => { let at: Bag | null = null; eachBag((b) => { if (b.id === id) at = b }); return at }
/** what's in one, in portions (going down as it runs out of the one that's being poured) */
export const bagHas = (b: Bag) => tidy(b.full * sackHolds(b.kind) - (RICE_BIN.pouring && b === RICE_BIN.arms ? RICE_BIN.ran * RICE_BIN.amount : 0))

/**
 * (item 2021, 「通過觸發來打開米袋」) One of those lying there opened, `by` whom ('': the player's click): its seam pulled off, stood at the front, its neck rolled down (dining/riceSacks plays
 * it, game/kitchen/sackOpen's). The player's is the one used next, before what was open already: they opened it to have it. False: there are two at the front already, or it isn't lying there;
 * or somebody's at the one there is, no room beside them, and it's opened as soon as they're done (`wants`)
 */
export function opensSack(b: Bag, by = ''): boolean {
  const B = RICE_BIN, k = B.pile.indexOf(b), after = B.held && k >= 0 ? opened(B.held, k) : null
  if (!after) return false
  if (B.claimed) { B.wants = b; return false }
  if (B.wants === b) B.wants = null
  const next = by === '' && openIn(after).length > 1 ? asNext(after, openIn(after).length - 1) : after
  b.under = B.pile.length - 1 - k
  B.held = next
  B.pile = B.pile.filter((x) => x !== b)
  B.front = [...B.front, b]
  B.opens++
  // (one of the crew's hands reach no further than the near place)
  b.at = 'front'; b.place = by && B.front.length === 1 ? 0 : -1; b.t = 0; b.by = by; b.comes = false
  // (one gone from the mat: what's counted there with it)
  if (B.mat > 0) B.mat--
  SEEN.sacks = next.sacks
  seesTo(next)
  tell()
  return true
}
/** whether somebody's at one of those at the front, or on their way to it: which is next has to wait */
export const sackBusy = () => !!RICE_BIN.claimed
/** one of them's somebody's now (the bin's theirs already): they've set out to pour it */
export const claimsSack = (b: Bag) => { RICE_BIN.claimed = b; tell() }
/** ... slid over the mat to the other place at the front, their hands on it (one on its own: dining/riceSacks moves it) */
export function slidesSack(b: Bag, place: 0 | 1, by: string) { if (b.t >= 0) b.t = -1; b.place = place; b.by = by; b.under = 0 }
/** ... and in their arms: they move it from now on */
export function takesSack(b: Bag) {
  RICE_BIN.arms = b; RICE_BIN.moved = RICE_BIN.clock
  b.at = 'arms'; b.t = -1; b.by = ''; b.under = 0
}
/** the player's word: this one next (it changes places with the one that was) */
export function sackNext(b: Bag) {
  const B = RICE_BIN, i = B.front.indexOf(b)
  if (!B.held || i < 0 || B.claimed) return false
  B.held = asNext(B.held, i)
  seesTo(B.held)
  tell()
  return true
}

/** told when the sacks change (opened, poured, brought in, used next) */
function tell() { RICE_BIN.ver++; RICE_BIN.subs.forEach((f) => f()); tellLeft() }
/** told how much there is of it: the stock's shelf, a sack's own card (their figures all of one moment, and the same as the stock's) */
function tellLeft() { TOLD.at = RICE_BIN.clock; TOLD.stale = false; RICE_BIN.left++; RICE_BIN.readers.forEach((f) => f()) }
/** when that was last told (by the store's clock), and whether it's changed since; no oftener than this (s) */
const TOLD = { at: -1, stale: false }, TELLS_S = 0.2
const onSacks = (f: () => void) => { RICE_BIN.subs.add(f); return () => { RICE_BIN.subs.delete(f) } }
const onLeft = (f: () => void) => { RICE_BIN.readers.add(f); return () => { RICE_BIN.readers.delete(f) } }
/** drawn again as they do */
export const useSacks = () => useSyncExternalStore(onSacks, () => RICE_BIN.ver)
/** drawn again as they do, and as any of the rice is used */
export const useRiceLeft = () => useSyncExternalStore(onLeft, () => RICE_BIN.left)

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
export const leavesBin = (who: string) => { if (RICE_BIN.by === who) { RICE_BIN.by = ''; if (RICE_BIN.claimed) { RICE_BIN.claimed = null; tell() } } }

/** somebody's set out to pour the next sack in, or is at it (said each frame of it): nobody else sets out to, and the pot's rice waits for it */
export const comesWithSack = () => { RICE_BIN.coming = RICE_BIN.clock }
export const sackComing = () => RICE_BIN.clock - RICE_BIN.coming < LET_GO_S
/** the next sack to be opened, and nobody at it: the bin down to a pot's worth (the stock keeper's round); short of the pot that's wanted now (whoever's about to cook) */
export const riceRunsLow = () => !!RICE_BIN.held && !!RICE_BIN.bin && !!nextBag()?.parts && !atBin() && !sackComing() && wantsPour(RICE_BIN.held, riceOut())
export const potWantsSack = () => !!RICE_BIN.bin && !!nextBag()?.parts && !sackComing() && riceInBin() < RICE_FULL
/** a pot's rice: as much as there is in the bin, up to a pot (nothing drawn in it: as much as there's stock of) */
export const potOf = () => { const n = riceInBin(); return n >= RICE_LEAST ? Math.min(RICE_FULL, n) : batchOf(RICE_STOCK, RICE_FULL) }

/** the pot's worth being measured out: fixed as they begin, so far out of the bin (0..1 of it); then how many portions went in the cooker, out of their bowl */
export function measured(k: number) {
  if (k <= 0) { RICE_BIN.pot = potOf(); RICE_BIN.potMix = binMix(); RICE_BIN.out = 0 } else RICE_BIN.out = tidy(RICE_BIN.pot * Math.min(1, k))
}
export function potIn(): number {
  const n = RICE_BIN.out
  RICE_BIN.out = 0
  RICE.mix = n > 0 ? RICE_BIN.potMix : binMix()
  return n > 0 ? n : potOf()
}
/** a pot set on with nobody there to measure it out (the player's own click; a night gone by at a stroke): straight out of the bin */
export function potOn(): Kama {
  RICE.batch = potOf()
  RICE.mix = binMix()
  return setOn()
}

const today = () => { const c = getClock(); return businessDay(c.day, c.minute) }
/** what's in the cooker (or cooking) was put on today, whoever by: kept on as the doors open */
export const potToday = () => RICE_BIN.potDay === today() && RICE.kama.state !== 'empty'
/** the cooker emptied for the day's own pot (GuestBar3D: as the doors open; as the owner's goes on of an afternoon) */
export function tipsPot() {
  const n = tippedOut(RICE.rice, RICE_BIN.potDay, today())
  RICE.rice = 0
  if (n > 0) RICE_BIN.onTip?.(n, RICE.mix)
}

/** a sack's begun to run in: how much of it goes in, all there's room for (`RICE_BIN.amount`; guestbar/ricePour). Whether there's some left in it then */
export function pourRuns(): boolean {
  const h = RICE_BIN.held
  if (!h || RICE_BIN.pouring) return false
  RICE_BIN.was = riceInBin()
  RICE_BIN.amount = pourOf(h, riceOut())
  RICE_BIN.ran = 0
  RICE_BIN.pouring = true
  const i = nextOpen(h)
  return i >= 0 && openIn(h)[i].left - RICE_BIN.amount >= CRUMBS
}
/** what's to go in is all in: the bin that much fuller (what it's drawn with as it was: it's been going up all the while), the sack that much lighter, one fewer if that was all of it */
export function sackIn() {
  const B = RICE_BIN
  if (!B.held || !B.pouring) return
  const from = B.arms, i = from ? B.front.indexOf(from) : -1
  B.held = pouredIn(B.held, B.amount, B.was)
  B.pouring = false
  B.ran = 0
  B.poured++
  if (from) {
    const left = openIn(B.held)
    if (left.length < B.front.length) { B.front = B.front.filter((_, k) => k !== i); from.full = 0; B.claimed = null } else from.full = left[i].left / sackHolds(from.kind)
  }
  tell()
}
/** the sack in their arms set down where it stands, what's left in it; an empty one put by, gone */
export function sackDown() {
  const b = RICE_BIN.arms
  RICE_BIN.arms = RICE_BIN.claimed = null
  if (b && RICE_BIN.front.includes(b)) b.at = 'front'
  if (b) tell()
}
/** they were taken off it part way: a sack that's been begun on is in, one that hadn't been back where it stood; what was in their arms down out of them */
export function binDropped() {
  if (RICE_BIN.pouring) { if (RICE_BIN.ran > 0) sackIn(); else RICE_BIN.pouring = false }
  if (RICE_BIN.arms) sackDown()
  RICE_BIN.by = ''
  RICE_BIN.claimed = null
}

const SEEN = { stock: NaN, out: NaN, sacks: 0 }
/** a frame of it: the sacks counted as the stock changes, and what the bin's drawn with, gone up and down as rice does, not in a step */
export function riceTick(dt: number) {
  RICE_BIN.clock += dt
  if (RICE.kama.state === 'cooking') RICE_BIN.potDay = today()
  if ((RICE_BIN.by && !atBin()) || (RICE_BIN.arms && RICE_BIN.clock - RICE_BIN.moved > LET_GO_S)) binDropped()
  const stock = SUPPLIES.has(RICE_STOCK)
  if (stock < 0) return
  const out = riceOut(), was = RICE_BIN.held
  // (not while one's being poured: it's still counted a sack till it's all in; what's come or gone meanwhile's seen after)
  if (RICE_BIN.pouring) { SEEN.stock = NaN; TOLD.stale = true }
  else if (!was || stock !== SEEN.stock || out !== SEEN.out) { SEEN.stock = stock; SEEN.out = out; TOLD.stale = true; const h = heldNow(was, stock, out); RICE_BIN.held = was ? h : oneOpen(h) }
  const sewn = sacksSewn()
  // (item 2021: those come in since are somebody's to bring; the bin in want meanwhile, none by it, and nobody bringing one: there after a while all the same)
  const h = RICE_BIN.held!, bare = sewn > 0 && RICE_BIN.mat === 0 && !openIn(h).length && wantsPour(h, out) && !(RICE_BIN.clock - RICE_BIN.brings < 1)
  RICE_BIN.lacks = bare ? (RICE_BIN.lacks || 0) + dt : 0
  RICE_BIN.mat = onMat(RICE_BIN.mat, SEEN.sacks, sewn, bare && RICE_BIN.lacks > bareFor(SHOP.open, getClock().minute, performance.now() - STORE_PASS.at < 1000), LYING_MOST)
  SEEN.sacks = sewn
  if (seesTo(RICE_BIN.held!)) tell()
  else if (TOLD.stale && RICE_BIN.clock - TOLD.at >= TELLS_S) tellLeft()
  // (the one the player's asked for while somebody was at the front, and hasn't been opened by them: now they're done)
  if (RICE_BIN.wants && !atBin()) { const b = RICE_BIN.wants; RICE_BIN.wants = null; if (RICE_BIN.front.length < OPEN_MOST) opensSack(b) }
  const want = Math.min(BIN_MOST, riceInBin())
  RICE_BIN.level = RICE_BIN.level < 0 ? want : RICE_BIN.level + (want - RICE_BIN.level) * (1 - Math.exp(-dt * (RICE_BIN.pouring ? 12 : 3.5)))
}
/** how long being opened takes the player's own hand (s) */
export const SACK_OPENS_S = OPEN_S
