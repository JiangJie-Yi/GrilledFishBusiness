import { getClock } from '@/ui/kit/clockStore'
import { paused } from '@/scene/kit/speed'

/** closing up, by the game's minutes past closing time: those still in hurried out (a quarter of an hour), the shop shut whoever's left (half
 * an hour) (item 787: half an hour and an hour, and the staff went home after six, an hour and a half's overtime and night pay a night) */
export const CLOSE_HURRY = 15
export const CLOSE_HARD = 30
/** (item 838) and those already up and paying, walking out, waited for this much more before the staff go (the cashier stays for them) */
export const CLOSE_LAST = 20
/** where the clock's put when the day's sheet is put away: the next day's getting ready, half an hour before opening (16:30) */
export const PREP_AT = 16 * 60
export const gameMinutes = () => getClock().day * 1440 + getClock().minute
/** (item 1833) a watch on the wall's clock that stops while the game stands still (its editor open, the day's sheet up, a phone's card over the shop): `gone`
 * how long (ms) since it was started, or `again`; asked every so often, the time since the last asking counted by how the game is now */
export function gameWatch() {
  let gone = 0, last = performance.now()
  return {
    gone: () => { const now = performance.now(); if (!paused()) gone += now - last; last = now; return gone },
    again: () => { gone = 0; last = performance.now() },
  }
}
/** the charcoal burns down from full to out in 90 minutes (the fire level is stepped every 200ms) */
export const FIRE_BURN_PER_TICK = 1 / (90 * 60 * 5)
