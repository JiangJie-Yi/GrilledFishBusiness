// (item 2000, the owner's 「原本是僅有"火烤造台"這個視角可以操作灶台，這個部份拿掉，變成任何合情況皆可(營業期間除外…)」) Whether the player's at the hearth just now. The hearth's own view
// used to say so, the only one it was worked from: the owner stayed by it, his hood was on, the lids were off. Worked from any view since, the player's hands say it:
// Roasting tells of them here each frame (game/kitchen/mode's handsBusy).
import { handsBusy } from '@/game/kitchen/mode'
import { keep } from '@/game/system/hotKeep'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import { getClock } from '@/ui/kit/clockStore'

const HANDS = keep(import.meta.hot, 'HANDS', {
  busy: false,
  /** when something was last in hand, or cooking (performance.now()) */
  doneAt: -1e9,
  /** the day anything of it was last in hand */
  day: -1,
  told: new Set<() => void>(),
})

/** (for React's useSyncExternalStore) told as the player sets to at the hearth, and as they've done */
export const onHands = (f: () => void) => { HANDS.told.add(f); return () => { HANDS.told.delete(f) } }
/** the player's hands at the hearth just now, from whatever view */
export const handsNow = () => HANDS.busy
/** how long since the player last had a hand in it, or anything of theirs cooking on it (s) */
export const handsLeft = () => (performance.now() - HANDS.doneAt) / 1000
/** whether they've had a hand in it today */
export const handsToday = () => HANDS.day === getClock().day

/** this frame: the shop open, something of the hearth's in the player's hand, how much of theirs is cooking */
export function handsTick(open: boolean, inHand: boolean, cooking: number, now: number) {
  if (inHand || cooking > 0) HANDS.doneAt = now
  if (inHand) HANDS.day = getClock().day
  const busy = handsBusy({ open, inHand, cooking, since: now - HANDS.doneAt })
  if (busy === HANDS.busy) return
  HANDS.busy = busy
  for (const f of HANDS.told) f()
}

/** the player at the hearth: at its own view, or their hands at it from any other */
export const atHearth = () => VIEW_NOW.id === 'grill' || HANDS.busy
