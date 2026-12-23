/**
 * (item 1877, the owner's 「除非我拖曳紙杯架的紙杯，它可以放到水台上，它跟飲料一樣會有物理丟到地上，但也可以放回去，老闆/員工 如果看到在地上會放回去，
 * 如果剛好在開業或結束營業時，有機率會被打掃得人掃走or放回去。」) A paper cup the player's pulled out of the tube by the water dispenser: stood on
 * its drip tray under a tap, on a table, let fall or thrown on the floor. What it's good for after (clean: back in the tube; had water in it: the
 * bin), what's spilt out of it, who takes one up off the floor and what becomes of it: at any time one of the floor's, or the owner serving,
 * picks it up; while the floor's being swept, before the shop opens and as it's wound up, it's as likely as not swept up instead.
 */
import type { ServeTap } from '@/data/waterLines'
import { TUBE_MOST, binEmptied, binRoom, tossCup, type PaperCups } from './paperCups'

/** the most out at once: the tray's three, and a few about */
export const LOOSE_MOST = 8

/** what's known of one: whether it's had water in it (or been drunk from), and how much is in it now (0 .. tapRun's BRIM) */
export type CupUse = { used: boolean; full: number }
/** as good as new: back in the tube with it */
export const cupClean = (c: CupUse) => !c.used && c.full <= 0
/** where it goes: a clean one back in the tube while there's room, any other in the bin */
export const cupHome = (c: CupUse, cups: PaperCups): 'tube' | 'bin' => (cupClean(c) && cups.tube < TUBE_MOST ? 'tube' : 'bin')
/** put back up into the tube at its foot */
export const backInTube = (c: PaperCups): PaperCups => ({ ...c, tube: Math.min(TUBE_MOST, c.tube + 1) })
/** put there: the tube one more, or the bin (a full one's bag out first) */
export const cupPutAway = (to: 'tube' | 'bin', c: PaperCups): PaperCups => (to === 'tube' ? backInTube(c) : tossCup(binRoom(c) ? c : binEmptied(c)))

/** enough in it to be worth drinking, or giving to someone */
export const cupGood = (full: number) => full >= 0.5
/** spilt out of one that's fallen: this much or more is a puddle to be mopped (or left to dry), less a few drops */
export const PUDDLE_FROM = 0.35
export const spillOf = (full: number): 'puddle' | 'drops' | null => (full >= PUDDLE_FROM ? 'puddle' : full > 0.02 ? 'drops' : null)
/** how long a puddle of water lies before it's dried up by itself, no one come to it (s) */
export const PUDDLE_DRY_S = 75
/** let go of this high over what's under it (the room's units), it lands standing; from higher, or thrown, it goes over */
export const STANDS_FROM = 0.12

/** the free tap whose place on the tray is nearest `x` (the taps' places `at`; `taken`: the ones that can't be stood under) */
export function tapNear(x: number, at: Record<ServeTap, number>, taken: ReadonlySet<ServeTap>): ServeTap | null {
  let best: ServeTap | null = null
  for (const t of ['hot', 'warm', 'cold'] as const) if (!taken.has(t) && (best === null || Math.abs(at[t] - x) < Math.abs(at[best] - x))) best = t
  return best
}
/** the tap a customer goes to: the one they're after, or with a cup of the player's standing under it another that's free (theirs, all three taken: held over it) */
export const tapFree = (want: ServeTap, taken: ReadonlySet<ServeTap>): ServeTap => (!taken.has(want) ? want : (['cold', 'warm', 'hot'] as const).find((t) => !taken.has(t)) ?? want)

/** what one says of itself to those who'd take it up: on the floor or stood somewhere, on the move or in the player's hand, someone gone for it, how long it's lain */
export type CupLies = { at: 'tray' | 'stand' | 'floor' | 'air' | 'hand' | 'staff'; by?: number; still: number }
/** seen lying there (s) before anyone goes for it: the player's own to take back for a moment */
export const CUP_SEEN_S = 1.5
/** whether it's to be taken up: one lying on the floor, any time; one left standing on the tray only as the shop's got ready or wound up (`cleaning`) */
export const cupDue = (c: CupLies, cleaning: boolean) => c.by === undefined && c.still >= CUP_SEEN_S && (c.at === 'floor' || (cleaning && c.at === 'tray'))

/** the share of those lying on the floor, with it about to be swept, that go into the pan */
export const SWEPT_SHARE = 0.5
/** swept up or picked up: `luck` its own (0 .. 1, thrown once as it falls), `sweeping` whether the floor's being swept just now (the shop got ready, or wound up) */
export const cupFate = (luck: number, sweeping: boolean): 'swept' | 'picked' => (sweeping && luck < SWEPT_SHARE ? 'swept' : 'picked')
