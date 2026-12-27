// The rice-ball counter with nobody cooking at it (item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」, his picture of half past nine in the morning: the shop
// shut, three rice balls, the toppings and half a daikon lying out on it with nobody there). Nothing to eat's out on it now with the shop shut: the last of the orders made, it's put away
// by the third cook (the second with no third in, the owner with neither), and set out again before the doors open, by the second. The rice balls left over go home with whoever puts it
// away: never into the fridge (item 1896: cold rice goes hard), and what they were made of comes off the stock then, as the shop's own use. How each is done is
// game/staff/counterRound's; what state it's in and who's at it, shops/grill/kitchen/counterStore's. Pure rules.
import { OPEN_AT } from '@/game/world/hours'
import { coversIn } from '@/game/kitchen/gas'
import type { Ends } from '@/game/staff/counterRound'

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

// ---- (item 1989, 「而且都沒人在，食材就這樣裸露。」 again: the fryer's oil stood open all night, and the pot with last night's soup in it) the fryer and the soup's pot, shut and opened with the counter
/** whether the oil's covered: with the counter put away; never with anything frying, nor for so long after the player's taken the cover off with a click in the shut shop */
export const LIFTED_S = 60
export const oilCovered = (s: { out: boolean; frying: boolean; lifted: boolean }) => !s.out && !s.frying && !s.lifted
/** whether the pot's lid is right over it, its ladle laid on that: with the counter put away and nothing in the pot; its lid not lifted off by the player */
export const potShut = (s: { out: boolean; soup: number; lidOff: boolean }) => !s.out && s.soup <= 0 && !s.lidOff
/** what the round has to see to at them as the counter's put away (`away`) or set out: put away, what's left of the soup poured out and the pot shut, but for a pot the owner's put on for the
 * evening to come (`over`: it's not that), and the oil covered, not before it's cooled enough; set out, whichever's shut opened */
export const endsFor = (away: boolean, s: { soup: number; over: boolean; oil: number; covered: boolean; shut: boolean; tap: boolean; fire: boolean }): Ends =>
  away ? { soup: s.over ? s.soup : 0, pot: s.over || s.soup <= 0, fryer: true, rests: coversIn(s.oil), tap: s.tap && !s.fire } : { soup: 0, pot: s.shut, fryer: s.covered, rests: 0, tap: !s.tap }
/** (item 2003: the soup's gas has a cock of its own in the cupboard under it, for anybody's hand: `tap` above, open; `fire`, a pot that's to be on the fire yet. Shut off with the counter put away, opened as it's
 * set out) in the open shop, the counter set out: shut, with the soup to be on the fire: somebody's to go and open it again */
export const tapWanted = (s: { open: boolean; leaving: boolean; out: boolean; tap: boolean; fire: boolean }) => s.open && !s.leaving && s.out && !s.tap && s.fire
/** whether the only cook in puts it away before they lend the floor a hand with the closing up: still out, nobody else at it (`taken`), nobody waiting for a bowl of the soup; the shop left, for as
 * long as they're kept in for it (`kept`). (The floor could have them in the very frame they'd said the kitchen was done, and then on from one thing there to the next till the shop was left: some
 * nights nobody was seen putting it away, it was only found so) */
export const careFirst = (s: { out: boolean; taken: boolean; soupAsked: boolean; leaving: boolean; kept: boolean }) => s.out && !s.taken && !s.soupAsked && (!s.leaving || s.kept)

/** how long it may lie as it isn't meant to be with nobody coming to it, before it's seen to have been seen to (s of the game): shut, the owner on his own a while, he's his fire to leave
 * first; open, before anyone's to make something at it */
export const CARE_WAITS = { shut: 45, open: 60, /** (item 2003) the soup's gas shut off in the open shop: opened all the same, everybody busy */ tap: 15 } as const
/** the hours skipped over, or the page opened: so long after, all's still taken to be as it would be by then (s of the game): the shop shut, the fire out, only a moment later */
export const SETTLE_S = 3
/** whether it's simply taken as done: the hours only just skipped over, the page opened afresh, the shop shut on it with every cook gone home, or nobody come to it in all that time */
export function careByItself(s: { to: CounterState; open: boolean; skipped: boolean; hadCooks: boolean; waited: number }): boolean {
  if (s.skipped) return s.to === 'away' || s.open
  if (!s.open && s.to === 'away' && s.hadCooks) return true
  return s.waited > (s.open ? CARE_WAITS.open : CARE_WAITS.shut)
}
