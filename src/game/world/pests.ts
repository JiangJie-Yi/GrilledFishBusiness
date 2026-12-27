/**
 * Pests (item 1181, the owner's 「增加一些要素，如果環境太髒亂可以會有蟑螂+老鼠，會影響評價。」): how messy the shop is makes its grime (grimeOf:
 * dirty plates piled in the sink, places left uncleared, the bins by the sink heaped past full, dirty toilets, water on the floor). Past
 * what a working evening always has (GRIME_OK) it draws cockroaches, then rats, the more and the longer it stays so (pestStep's pressure,
 * pestsOf); cleaned up, the pressure falls and they go. A customer who sees one minds it (game/guests/reputation's 'pest').
 */
import { keep } from '@/game/system/hotKeep'

/** what's messy in the shop just now */
export type Mess = {
  /** dirty plates waiting in the sink */
  sinkPlates: number
  /** places left with their dirty plates on them (dirtyPlaces) */
  uncleared: number
  /** how full the two bins by the sink are (of 1; OVER heaped) */
  rubbish: number; recycle: number
  /** the toilets' dirt, both together (each 1 - its clean, 0..1) */
  toiletDirt: number
  /** water spilt on the floor, not yet mopped */
  spills: number
}
/** (item 1988) the places of a mess, by seat: those with a customer's plate on them yet, or what they left beside it. A bare one's no mess (its settings put away as the shop shuts, or not laid
 * out yet): the places nobody's seated at were counted, eight of them after every closing, more than a busy evening's mess, and a counter wiped clean had cockroaches by the next afternoon,
 * a new game's very first one too */
export function dirtyPlaces(plates: Iterable<{ seat: number; phase: string; t: number }>, left: Iterable<number>, out = new Set<number>()) {
  out.clear()
  for (const p of plates) if (p.phase === 'dirty' || (p.phase === 'clear' && p.t < 0)) out.add(p.seat)
  for (const n of left) out.add(n)
  return out
}
/** how messy the shop is (0 spotless): a pile in the sink past what a wash takes, places left dirty past a couple, a bin heaped past full,
 * the toilets' dirt, the floor's spills; a busy evening's ordinary mess stays under GRIME_OK */
export function grimeOf(m: Mess) {
  return 0.025 * Math.max(0, m.sinkPlates - 8)
    + 0.06 * Math.max(0, m.uncleared - 2)
    + 1.2 * Math.max(0, m.rubbish - 0.95)
    + 0.6 * Math.max(0, m.recycle - 0.95)
    + 0.35 * Math.max(0, m.toiletDirt)
    + 0.04 * Math.max(0, m.spills)
}
/** the grime a shop at work always has: under it the pests go, over it they come */
export const GRIME_OK = 0.3
/** the pressure's rise a game minute for each unit of grime over GRIME_OK; its fall a game minute under it (and faster the cleaner) */
export const PEST_RISE = 0.012, PEST_FALL = 0.02
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
/** the pests' pressure (0..1) after `minutes` of the game at a grime */
export function pestStep(p: number, grime: number, minutes: number) {
  if (minutes <= 0) return p
  const d = grime > GRIME_OK ? (grime - GRIME_OK) * PEST_RISE * minutes : -(PEST_FALL + (GRIME_OK - grime) * 0.02) * minutes
  return clamp(p + d, 0, 1)
}
/** how many of each are about at a pressure: a cockroach from a quarter, more as it climbs; a rat once it's well up */
export function pestsOf(p: number): { roaches: number; rats: number } {
  return { roaches: p >= 0.75 ? 3 : p >= 0.5 ? 2 : p >= 0.25 ? 1 : 0, rats: p >= 0.9 ? 2 : p >= 0.65 ? 1 : 0 }
}
/** (item 1976, the owner's 「將垃圾桶往後院移動」) the pressure a rat's about the bins in the yard behind from: the first sign of them, well before one's in among
 * the customers (none of whom sees it out there) */
export const YARD_RAT = 0.3
/** whether it's out there: by night, with no cat about the bins nor anyone at them (`busy`) */
export const yardRat = (p: number, night: boolean, busy: boolean) => night && !busy && p >= YARD_RAT
/** how near a running pest has to come to a customer to be seen by them (the bar's units) */
export const SEEN_WITHIN = 2.2
/** (item 1827) when each customer who's seen one saw it (performance.now(), by their id): their figure's in a flurry over it (scene/people/
 * FolkFigure; GuestBar3D writes it, with what they say) */
export const PEST_SEEN = keep(import.meta.hot, 'PEST_SEEN', new Map<number, number>())
/** (item 1408) a running cockroach's six legs go three and three (`three`: 0 its left front, right middle and left back; 1 the others), one
 * three swung forward off the floor while the other, down, pushes back: how far forward a leg is (-1 right back, 1 right forward) and how
 * far up off the floor (0 on it, 1 at its highest), `phase` into its stride (radians) */
export const legSwing = (phase: number, three: number) => -Math.cos(phase + three * Math.PI)
export const legLift = (phase: number, three: number) => Math.max(0, Math.sin(phase + three * Math.PI))
/** (item 1997, the owner's 「老鼠模型太過簡陋」) a rat that's stopped for `stop` seconds, `t` of them in: its nose goes down to the floor to sniff about; one stopped as
 * long as RAT_UP_FROM is up on its haunches after that, its nose in the air, and down on all fours again before it's off (each 0..1) */
export const RAT_UP_FROM = 1.3
export function ratStop(t: number, stop: number): { sniff: number; up: number } {
  const ease = (a: number, b: number) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }
  if (t <= 0 || t >= stop) return { sniff: 0, up: 0 }
  const off = 1 - ease(stop - 0.16, stop)
  if (stop < RAT_UP_FROM) return { sniff: ease(0, 0.18) * off, up: 0 }
  const up = ease(0.5, 0.86) * (1 - ease(stop - 0.4, stop - 0.08))
  return { sniff: ease(0, 0.18) * off * (1 - up), up }
}
