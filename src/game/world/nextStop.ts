// Where the button under the clock takes the shop while it's shut (item 327, the owner's 「下班後就直接馬上轉到下一個上班日(做個button)作為切換使用」): to the next business day, not the hours sat
// through. (Item 2025, his 「最重要的是前置作業」) It set it down at four, half an hour before the doors open, the hearth long made ready by then and nobody ever seen at it: now it's two in the
// afternoon, as the owner starts on it (kitchen/hearthPrep); and from there the button goes on to four, for whoever has seen it enough. Pure.
import { PREP_FROM } from '@/game/kitchen/hearthPrep'
import { OPEN_AT } from './hours'

/** the last half hour before the doors open: the shop's to be opened, no button */
export const DOORS_FROM = OPEN_AT - 30
type When = { day: number; minute: number }
/** where it goes from `c`; null with nowhere to go */
export function nextStop(c: Readonly<When>): When | null {
  if (c.minute < PREP_FROM) return { day: c.day, minute: PREP_FROM }
  if (c.minute < DOORS_FROM) return { day: c.day, minute: DOORS_FROM }
  return c.minute < OPEN_AT ? null : { day: c.day + 1, minute: PREP_FROM }
}
/** whether it's the second of the two: past the afternoon's work, on the same day */
export const skipsPrep = (c: Readonly<When>) => c.minute >= PREP_FROM && c.minute < DOORS_FROM
