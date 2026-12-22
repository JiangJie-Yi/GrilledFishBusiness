/**
 * (Item 1842) The closing up shared out between those still in, as the 3D's servers go about it (GuestBar3D): which of what they're at is part of it, and of which of its rounds along the
 * bar (game/service/closing); and what the stock keeper goes by for the night's bag (stocker).
 */
import { keep } from '@/game/system/hotKeep'
import type { Round } from '@/game/service/closing'

/** what's gone about at the closing's pace (closing's CLOSE_PACE), the way there and back with it: clearing the places and the bins, the rounds along the bar and the sink after them, the stools,
 * the cloths, the sweep and the mop */
export const CLOSE_JOBS: ReadonlySet<string> = new Set(['clearGo', 'clearTake', 'clearBack', 'tossGo', 'tossWait', 'tossIn', 'toss', 'drop', 'closeGo', 'closeTake',
  'chGo', 'chTake', 'chSinkGo', 'chTip', 'chWash', 'unloadCarry', 'unloadPut', 'stoolGo', 'stoolPush', 'clothSinkGo', 'clothWash', 'clothGo', 'clothWait', 'clothIn', 'clothHook',
  'kitGo', 'kitWait', 'kitIn', 'kitTake', 'kitHold', 'kitPut', 'kitHang', 'tidyGo', 'tidy', 'mopTo', 'mopTake', 'mopTidyGo', 'mopTidy', 'wring', 'mopPut', 'back'])

const AT_PLACE = new Map<string, Round>([['closeGo', 'papers'], ['closeTake', 'papers'], ['chGo', 'sets'], ['chTake', 'sets'], ['stoolGo', 'stools'], ['stoolPush', 'stools'], ['tidyGo', 'sweep'], ['tidy', 'sweep']])
/** the round someone's at a place for, or on their way there for (`fetching`: the broom first); null, none of them */
export const roundOf = (phase: string, fetching: boolean): Round | null => (fetching ? 'sweep' : AT_PLACE.get(phase) ?? null)

/** done at a place with the next one's only being cleared just now, how long they stand by for it there (seconds at their pace) before they go back */
export const FOLLOW_MOST = 8
/** out of the stock room along its lane to somewhere on the floor: whoever has the lane lets go of it once they're past the aisle before its doorway */
export const OFF_LANE: ReadonlySet<string> = new Set(['sweepGo', 'tidyGo', 'mopGo', 'mopTidyGo', 'back', 'strayGo', 'prepGo', 'stoolGo', 'closeGo'])

/** the floor winding the bar up, each frame: whether it is; how many places somebody's at yet; how many plates left there aren't in the bins and the sink yet */
export const WINDING = keep(import.meta.hot, 'WINDING', { on: false, at: 0, sat: 0, scraps: 0 })
