// (item 1084) How many customers are in and how many the shop takes in at once just now (game/guests/crowdCap), and the buffs on (its mask):
// handed over by the grill as it runs its customers, read by the HUD's chip (ui/hud/CrowdChip). Told to those reading it only when it changes.
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'

export type CrowdNow = { n: number; cap: number; mask: number; seats: number }
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const CROWD = keep(import.meta.hot, 'crowd', { now: { n: 0, cap: 0, mask: 0, seats: 0 } as CrowdNow, subs: new Set<() => void>() })

/** the grill's: what it comes to now (nothing done when it's as it was) */
export function setCrowdNow(n: number, cap: number, mask: number, seats: number) {
  if (CROWD.now.n === n && CROWD.now.cap === cap && CROWD.now.mask === mask && CROWD.now.seats === seats) return
  CROWD.now = { n, cap, mask, seats }
  CROWD.subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  CROWD.subs.add(f)
  return () => { CROWD.subs.delete(f) }
}
const snapshot = () => CROWD.now
/** what it comes to now, drawn again as it changes */
export const useCrowdNow = () => useSyncExternalStore(subscribe, snapshot)
