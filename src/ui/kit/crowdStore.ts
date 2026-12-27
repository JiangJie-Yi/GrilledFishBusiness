// (item 1084) How many customers are in and how many the shop takes in at once just now (game/guests/crowdCap), and the buffs on (its mask):
// handed over by the grill as it runs its customers, read by the HUD's chip (ui/hud/CrowdChip). Told to those reading it only when it changes.
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'

/** (item 1945) `her`, `him`: how strongly the women who come and the men are drawn by whoever's on the floor or at the till (game/staff/charm's Pull, in hundredths), and by whom most */
export type CrowdNow = { n: number; cap: number; mask: number; seats: number; her: number; him: number; herBy: string; himBy: string }
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const CROWD = keep(import.meta.hot, 'crowd', { now: { n: 0, cap: 0, mask: 0, seats: 0, her: 0, him: 0, herBy: '', himBy: '' } as CrowdNow, subs: new Set<() => void>() })

/** the grill's: what it comes to now (nothing done when it's as it was) */
export function setCrowdNow(n: number, cap: number, mask: number, seats: number, pull: { her: number; him: number; herBy: string; himBy: string }) {
  const w = CROWD.now, her = Math.round(pull.her * 100), him = Math.round(pull.him * 100)
  if (w.n === n && w.cap === cap && w.mask === mask && w.seats === seats && w.her === her && w.him === him && w.herBy === pull.herBy && w.himBy === pull.himBy) return
  CROWD.now = { n, cap, mask, seats, her, him, herBy: pull.herBy, himBy: pull.himBy }
  CROWD.subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  CROWD.subs.add(f)
  return () => { CROWD.subs.delete(f) }
}
const snapshot = () => CROWD.now
/** what it comes to now, drawn again as it changes */
export const useCrowdNow = () => useSyncExternalStore(subscribe, snapshot)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __crowdNow: snapshot })
