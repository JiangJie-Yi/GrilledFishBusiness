// (item 1084) How many customers are in and how many the shop takes in at once just now (game/guests/crowdCap), and the buffs on (its mask):
// handed over by the grill as it runs its customers, read by the HUD's chip (ui/hud/CrowdChip). Told to those reading it only when it changes.
import { useSyncExternalStore } from 'react'

export type CrowdNow = { n: number; cap: number; mask: number; seats: number }
let now: CrowdNow = { n: 0, cap: 0, mask: 0, seats: 0 }
const subs = new Set<() => void>()

/** the grill's: what it comes to now (nothing done when it's as it was) */
export function setCrowdNow(n: number, cap: number, mask: number, seats: number) {
  if (now.n === n && now.cap === cap && now.mask === mask && now.seats === seats) return
  now = { n, cap, mask, seats }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => { subs.delete(f) }
}
const snapshot = () => now
/** what it comes to now, drawn again as it changes */
export const useCrowdNow = () => useSyncExternalStore(subscribe, snapshot)
