// (item 1983, the owner's 「她第一個到(員工)，卻說大家好。」) Who's there to hear what one of them says to the shop as they say it: the first of the staff in for the day's
// getting ready said good evening to everybody with only the owner there, and so did the last one off home, 「大家辛苦了」 to him alone. What's said to each: data/commuteLines' `to`.
import type { Heard } from '@/data/commuteLines'
import { dutyDay, ON_DUTY, PREP_CREW, SHOP } from '@/game/world/shopState'

/** who hears it: the owner, there for it (`owner`: not himself saying it), and `others` besides */
export const heardBy = (owner: boolean, others: number): Heard => (others + (owner ? 1 : 0) > 1 ? 'all' : owner ? 'owner' : others > 0 ? 'one' : 'nobody')

/** whether he's there to hear it: `up` and about, or at his place `ms` ago (off up the stair a moment ago, or to his futon); not out on the road (item 2032: the first of them in told an
 * empty shop 「老闆，我來上班囉！」, him at the market) */
export const ownerHears = (up: boolean, ms: number, out: boolean) => !out && (up || ms < 8000)

/** how many of the staff but `id` are in the shop: at their place, or in at the door on the way to it; not those gone home or up to their rooms, nor those still to come */
export function staffIn(id: string): number {
  const there = new Set([...ON_DUTY.in.keys(), ...ON_DUTY.coming])
  // (come in for this day's getting ready: kept so till the next one's (game/world/shopState's PREP_CREW))
  if (PREP_CREW.day === dutyDay(SHOP.open)) for (const x of PREP_CREW.came) there.add(x)
  let n = 0
  for (const x of there) if (x !== id && !ON_DUTY.out.has(x)) n++
  return n
}
