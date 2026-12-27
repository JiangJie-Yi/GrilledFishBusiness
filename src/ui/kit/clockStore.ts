// The game's clock as it runs (game/clock): moved on by the app's second, read by the clock under the round buttons and by the app for
// the time of day (only what each reads redraws it: the clock's face each minute, the app at dusk and dawn, a new day at midnight).
import { useSyncExternalStore } from 'react'
import { START, tick, type Clock } from '@/game/world/clock'
import { keep } from '@/game/system/hotKeep'
import { dressFor } from '@/game/guests/dress'

// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const CLOCK_NOW = keep(import.meta.hot, 'clock', { clock: START as Clock, subs: new Set<() => void>() })
const subscribe = (f: () => void) => { CLOCK_NOW.subs.add(f); return () => { CLOCK_NOW.subs.delete(f) } }

export const getClock = () => CLOCK_NOW.clock
export function setClock(c: Clock) {
  if (c === CLOCK_NOW.clock) return
  CLOCK_NOW.clock = c
  // (item 1946: which month the customers dress for)
  dressFor(c.day, c.minute)
  CLOCK_NOW.subs.forEach((f) => f())
}
/** (item 1977) told each time the clock moves on or is set, at once (what the time skipped over brings: the vans) */
export const onClock = subscribe
/** the game's minutes from day 0 just now (the staff's clocking in, item 336) */
export const minutesNow = () => CLOCK_NOW.clock.day * 1440 + CLOCK_NOW.clock.minute
/** on by so many real seconds (already sped up by the game's speed) */
export const advanceClock = (seconds: number) => setClock(tick(CLOCK_NOW.clock, seconds))
/** one thing about the clock, redrawing only when that changes (a number, a string: compared as they are) */
export function useClock<T extends string | number | boolean>(pick: (c: Clock) => T): T {
  return useSyncExternalStore(subscribe, () => pick(CLOCK_NOW.clock))
}
