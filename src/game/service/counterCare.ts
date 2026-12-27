// The rice-ball counter with nobody cooking at it (item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」, his picture of half past nine in the morning: the shop
// shut, three rice balls, the toppings and half a daikon lying out on it with nobody there). Nothing to eat's out on it now with the shop shut: the last of the orders made, it's put away
// by the third cook (the second with no third in, the owner with neither), and set out again before the doors open, by the second. The rice balls left over go home with whoever puts it
// away: never into the fridge (item 1896: cold rice goes hard), and what they were made of comes off the stock then, as the shop's own use. How each is done is
// game/staff/counterRound's; what state it's in and who's at it, shops/grill/kitchen/counterStore's. Pure rules.
import { OPEN_AT } from '@/game/world/hours'

export type CounterState = 'out' | 'away'
export type CounterSeen = {
  /** the shop's open, no more taken in (closing), everyone off home (leaving) */
  open: boolean; closing: boolean; leaving: boolean
  /** nothing more to come out of the kitchen tonight */
  done: boolean
  /** the cooks in at their places; the hour, for an owner with none */
  cooks: number; minute: number
}
/** an owner on his own sets it out from so long before the doors open (the game's minutes); not opened, from then on for so long */
export const OWNER_SETS = { before: 40, after: 180 } as const
/** how it's to be just now (null: as it is). Shut, a cook in at their place is there to get the day ready; none's there at night, they've gone */
export function counterWants(s: CounterSeen): CounterState | null {
  if (s.open) return s.closing || s.leaving ? (s.done || s.leaving ? 'away' : null) : 'out'
  return s.cooks > 0 || (s.minute >= OPEN_AT - OWNER_SETS.before && s.minute < OPEN_AT + OWNER_SETS.after) ? 'out' : 'away'
}
/** one of the cooks in: whether they're the third, whether they've nothing else in hand just now */
export type CareCook = { id: string; third: boolean; free: boolean }
export const CARE_OWNER = 'owner'
/** whose job it is, of the cooks in: putting it away the third's, setting it out the second's; the other's with that one busy, or not in; nobody's yet ('') with both of them busy; the
 * owner's with neither in. (Item 1965: and putting it away as the shop closes his with only the one cook in, his own fire out (`owner`, he's there to): it's half an hour's work, and the floor's
 * short of a hand just then) */
export function careWho(to: CounterState, cooks: readonly CareCook[], owner = false): string {
  if (!cooks.length || (owner && to === 'away' && cooks.length < 2)) return CARE_OWNER
  const free = cooks.filter((c) => c.free)
  return (free.find((c) => c.third === (to === 'away')) ?? free[0])?.id ?? ''
}

/** how long it may lie as it isn't meant to be with nobody coming to it, before it's seen to have been seen to (s of the game): shut, the owner on his own a while, he's his fire to leave
 * first; open, before anyone's to make something at it */
export const CARE_WAITS = { shut: 45, open: 60 } as const
/** the hours skipped over, or the page opened: so long after, all's still taken to be as it would be by then (s of the game): the shop shut, the fire out, only a moment later */
export const SETTLE_S = 3
/** whether it's simply taken as done: the hours only just skipped over, the page opened afresh, the shop shut on it with every cook gone home, or nobody come to it in all that time */
export function careByItself(s: { to: CounterState; open: boolean; skipped: boolean; hadCooks: boolean; waited: number }): boolean {
  if (s.skipped) return s.to === 'away' || s.open
  if (!s.open && s.to === 'away' && s.hadCooks) return true
  return s.waited > (s.open ? CARE_WAITS.open : CARE_WAITS.shut)
}
