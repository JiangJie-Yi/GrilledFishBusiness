// The soup's pot from one day to the next (item 1989, the owner's 「而且都沒人在，食材就這樣裸露。」; game/kitchen/soup has the rules): which evening what's in it is for, so that what's left of tonight's is
// poured away as the kitchen's put away (kitchen/counterStore) and the owner's own, put on of an afternoon with the shop shut, isn't; and the pot emptied, what was in it on the books
// (app/domains/orders). A module of its own that imports little, as riceStore is.
import { keep } from '@/game/system/hotKeep'
import { emptyPot, soupDay, soupIn, soupOver, type SoupPot } from '@/game/kitchen/soup'
import { SHOP } from '@/game/world/shopState'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { SOUP } from '@/shops/grill/bar'

export const SOUP_DAYS = keep(import.meta.hot, 'SOUP_DAYS', {
  /** the evening the pot's soup is for; the last one the shop was open for; how the pot was at the last look */
  pot: -1, last: -1, was: 'empty' as SoupPot['state'],
  /** told how many bowls were poured away (the books: app/domains/orders) */
  onToss: null as ((n: number) => void) | null,
})
const evening = () => { const c = getClock(); return businessDay(c.day, c.minute) }

/** a frame of it (counterStore's careTick) */
export function soupTick() {
  if (SHOP.open) SOUP_DAYS.last = evening()
  if (SOUP.pot.state !== 'empty' && SOUP_DAYS.was === 'empty') SOUP_DAYS.pot = soupDay({ open: SHOP.open, day: getClock().day, evening: evening(), last: SOUP_DAYS.last })
  SOUP_DAYS.was = SOUP.pot.state
}
/** how many bowls are in the pot */
export const soupLeft = () => soupIn(SOUP.pot, SOUP.left, SOUP.batch)
/** there's soup in it and its evening's done (or gone by) */
export const soupStale = () => soupLeft() > 0 && soupOver(SOUP_DAYS.pot, { evening: evening(), last: SOUP_DAYS.last })
/** as the doors open: what's in it was put on for this evening, and stays */
export const soupToday = () => SOUP.pot.state !== 'empty' && SOUP_DAYS.pot >= evening()
/** the pot emptied: what was in it on the books, if anything was */
export function tipsSoup() {
  const n = soupLeft()
  SOUP.pot = emptyPot()
  SOUP.left = 0
  SOUP_DAYS.was = 'empty'
  if (n > 0) SOUP_DAYS.onToss?.(n)
}
