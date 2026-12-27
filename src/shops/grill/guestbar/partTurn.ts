// (Item 2029, the owner's 「工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些」) The part-timers on the floor: which of its places are theirs, where they stand in the kitchen with nothing to do, and, a
// moment free with the shop open, what they set off on (game/staff/partTime's order). The jobs are the floor's servers' own: GuestBar3D's loop hands them over here, its ways and its claims
// with them. And the round of the aisle they take a broom to with customers in.
import { PLACES } from '@/game/staff/handover'
import { partJobs, type PartJob, type PartSees } from '@/game/staff/partTime'
import { SINK_FULL, type Chore } from '@/game/service/plates'
import { keep } from '@/game/system/hotKeep'

/** the floor's list (GuestBar3D's `servers`): its servers' places first, then theirs, from this one on; and everyone who may be walking about there at once, the second cook lent to it the last
 * of them: what each has in their hands is kept by it */
export const FIRST_PART = PLACES.server
export const WALKERS: readonly number[] = Array.from({ length: PLACES.server + PLACES.part + 1 }, (_, i) => i)

/**
 * Where each stands with nothing to do (the first counter's frame, along it and away from it; the bar's units), and the gate they go out by from there: off everybody's way to and from the
 * sink, the racks, the plating place and the fire (measured: the first 0.57 from the nearest of them, by the sink's far end, their work beside them; the second 0.37, by the vegetable crates,
 * a step from the side counter's gate). Stood clear of what's on the floor there as the servers' places are (GuestBar3D's clearHome)
 */
export const PART_AT: readonly { along: number; lay: number; gate: number; face: readonly [number, number] }[] = [
  { along: 2.3, lay: 3.4, gate: 0, face: [0, -1] },
  { along: -0.97, lay: 2.84, gate: 1, face: [1, 0] },
]

/** what the sink wants of them (partTime's `sink`), given what's to be done at it next (plates' nextChore, for the one at the dishes): `now`, a kind of bowl or the skewers run short, the racks
 * bare, or `inSink` (its plates) up to where there's no room for another tray of them */
export const sinkWants = (chore: Chore, short: boolean, racks: number, inSink: number): PartSees['sink'] => (!chore ? null : short || racks <= 0 || inSink >= SINK_FULL ? 'now' : 'due')
/** and which way they go to it for each */
export const SINK_WAY = { wash: 'washGo', unload: 'unloadGo', handwash: 'handGo', unbasket: 'basketGo', skewers: 'skTrayGo' } as const

/** a job set off on: true, they're on their way to it; false, not to be had just now (somebody else on it, or gone) */
export type PartDeeds = Partial<Record<PartJob, () => boolean>>
/** what they set off on, the first of it to be had; null, nothing */
export function partTurn(sees: PartSees, does: PartDeeds): PartJob | null {
  for (const j of partJobs(sees)) if (does[j]?.()) return j
  return null
}

/** the aisle swept with customers in: when it was last swept (the game's minutes: the getting ready's as the doors opened, or a round of theirs begun), whose round it is (their number on the
 * floor's list; -1 nobody's), and whether what's swept was swept so: to be done again from the first as the bar's wound up */
export const PART_ROUND = keep(import.meta.hot, 'PART_ROUND', { at: 0, by: -1, used: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __partRound: PART_ROUND, __partAt: PART_AT })
