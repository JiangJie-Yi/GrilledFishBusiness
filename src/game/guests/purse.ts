/**
 * (item 2024, the owner's 「這邊的品項加入一下，價格也參考下。」) Whose purse the dearest dishes are for. At ¥19,800 a lobster isn't drawn off the menu as a skewer is: it's had for an occasion, by those with one and
 * the money for it: a salaryman with a client to treat, somebody with something to celebrate, an old regular doing himself well, a traveller come all this way for it. Never a schoolchild's or a student's, never to take
 * away; and at a shop nobody speaks well of, nobody's. One or two of a night, no more.
 * Pure (BDD `purse`): Roasting's orders are drawn by it (treatPull, in their pull off the menu).
 */
import { kindOf, type GuestKind } from '@/data/guests'
import { DISHES } from '@/data/menu'
import { yen } from '@/data/osaka'
import { unit2 } from '@/game/staff/commute'

/** a dish worth this much or more is a treat: had on an occasion, never by the way */
export const TREAT_FROM = yen(5000)
export const isTreat = (worth: number) => worth >= TREAT_FROM
/** those on the menu that are one by themselves, by their ids (the lobster, the kinki) */
export const TREAT_IDS: ReadonlySet<string> = new Set(DISHES.flatMap((d) => d.items).filter((it) => isTreat(it.price)).map((it) => it.id))
/** whether what's on the menu is one, or a set with one in it (`parts`, its own); not a big set of everyday dishes, whatever it comes to: that sells as it always has */
export const treatIn = (parts: readonly { id: string }[]) => parts.some((p) => TREAT_IDS.has(p.id))

/** what they've come for: somebody to treat for work's sake; something to celebrate; doing themselves well, an old regular; come from far for it */
export type Occasion = 'host' | 'celebrate' | 'regular' | 'traveller'
/** who has which, and how many in a hundred of them who sit down have one that night. Nobody else ever does: no child, no pupil, no student (MINORS among them) */
export const OCCASION_OF: Partial<Record<GuestKind, readonly [occasion: Occasion, share: number]>> = {
  salaryman: ['host', 0.09], civilServant: ['celebrate', 0.04],
  officeLady: ['celebrate', 0.07], housewife: ['celebrate', 0.05], yukataLady: ['celebrate', 0.08], grandma: ['celebrate', 0.06], ama: ['celebrate', 0.06],
  uncle: ['regular', 0.08], grandpa: ['regular', 0.07], offShiftChef: ['regular', 0.05], marketWorker: ['regular', 0.03],
  foreignTourist: ['traveller', 0.12], cabinCrew: ['traveller', 0.1],
}
/** the most of a night, whoever comes in */
export const TREATS_MOST = 2
/** how much a treat draws one with an occasion for it, against an ordinary dish's 1: they've come for it, and it's what they ask for first (its platter holds nothing else: service/plateSize's platterHolds) */
export const TREAT_PULL = 10000

/** how far a shop's name goes with them (its stars, null: none have written of it yet): under three, nobody would; at three four in ten of them, more the better it is, from 3.6 on all who might; over 4.6, a few more */
export const nameFor = (stars: number | null) => (stars === null || stars < 3 ? 0 : stars >= 4.6 ? 1.25 : Math.min(1, 0.4 + (stars - 3)))
/** what occasion customer `id` has tonight (business day `day`), at a shop of so many `stars`; null, none: as most of them, most nights */
export function occasionOf(id: number, day: number, stars: number | null): Occasion | null {
  const o = OCCASION_OF[kindOf(id).kind]
  return o && unit2(id, 2024 + day * 13) < o[1] * nameFor(stars) ? o[0] : null
}
/**
 * How much a treat draws customer `id`'s pick off the menu: nought (never picked) to all but one with an occasion, sat at the bar, who's not had one yet (`treated`), while there have been fewer than TREATS_MOST
 * of the night (`had`)
 */
export const treatPull = (o: { id: number; day: number; stars: number | null; seated: boolean; treated: boolean; had: number }) =>
  (o.seated && !o.treated && o.had < TREATS_MOST && occasionOf(o.id, o.day, o.stars) ? TREAT_PULL : 0)

/** as one's set down, those sat this near whoever it's for look round at it (three stools along, 0.72 each, in the room's units), and how long for (ms) */
export const LOOK_WITHIN = 2.2, LOOK_FOR = 2600
/**
 * Who looks round, the nearest first, each a little after the one before them. By where their stools are, not by the seats' numbers: the fifth and the sixth are across the kitchen from each other, the tenth and the
 * first side by side round the corner
 */
export const whoLooks = (at: { x: number; z: number }, guest: number, near: readonly { id: number; x: number; z: number }[]) =>
  near.filter((g) => g.id !== guest).map((g) => ({ id: g.id, d: Math.hypot(g.x - at.x, g.z - at.z) })).filter((g) => g.d <= LOOK_WITHIN)
    .sort((a, b) => a.d - b.d || a.id - b.id)
    .map((g, i) => ({ id: g.id, after: 250 + 180 * i }))

/** as it's set down (ms after): the one it's for has their word first, before the first mouthful (what they think of it comes three seconds after that); then, once they've all looked round, somebody by them */
export const SERVED_SAYS = 300, SEEN_SAYS = 1700
/** which of those who've looked round (the nearest first) says something: the nearest with nothing else to say just now; all of them talking, the nearest */
export const whoSpeaks = (looked: readonly number[], talking: (id: number) => boolean): number | undefined => looked.find((id) => !talking(id)) ?? looked[0]

/** the night's: how many have been had, and by whom (the customer's number: what for); afresh with each business day (treatsOf) */
export const TREATS = { day: -1, by: new Map<number, Occasion>() }
export const treatsOf = (day: number) => {
  if (TREATS.day !== day) { TREATS.day = day; TREATS.by.clear() }
  return TREATS.by
}
