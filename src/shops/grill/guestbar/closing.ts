/**
 * (Item 1842) The closing up shared out between those still in, as the 3D's servers go about it (GuestBar3D): which of what they're at is part of it, and of which of its rounds along the
 * bar (game/service/closing); and what the stock keeper goes by for the night's bag (stocker).
 */
import type { Vector3 } from 'three'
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

/** someone of the floor done with something out on it, on to what's next from there: the way from where they stand out to the aisle (`lead`), whose counter's it is (`c`), the place they're at
 * (`s`, -1 none: come out of the stock room); whether their tray's in their hands (for the plates or the settings; without it, the rest) */
export type OnFloor = { lead: Vector3[]; c: number; s: number; tray: boolean }

/** done at a place with the next one's only being cleared just now, how long they stand by for it there (seconds at their pace) before they go back */
export const FOLLOW_MOST = 8

/** at a place along the bar for it, or on their way there: whoever else comes along the first counter's aisle meanwhile keeps behind them (closing's oneWay) */
export const AT_BAR: ReadonlySet<string> = new Set(['go', 'set', 'bowlGo', 'bowlSet', 'sakeGo', 'sakeSet', 'toAgain', 'againUp', 'clearGo', 'clearTake', 'askGo', 'askAt', 'sorryGo', 'sorryAt',
  'chGo', 'chTake', 'stoolGo', 'stoolPush', 'closeGo', 'closeTake', 'tidyGo', 'tidy', 'mopTidyGo', 'mopTidy'])
/** serving someone, or on the way back from it: free for the next one in a moment, not somewhere along the closing up (closing's mayWindUp keeps one free for that) */
export const SERVING: ReadonlySet<string> = new Set(['idle', 'toWait', 'fetch', 'pickup', 'go', 'set', 'back', 'toBox', 'boxTake', 'toTill', 'hand', 'toStand', 'standPut', 'toSakePass', 'sakePour', 'sakeUp',
  'sakeGo', 'sakeSet', 'toBowlPass', 'bowlUp', 'toRiceFill', 'bowlRice', 'toSoupFill', 'bowlSoup', 'bowlGo', 'bowlSet', 'toBowlWith', 'bowlWith', 'toAgain', 'againUp', 'againBack', 'sorryGo', 'sorryAt'])
/** at something of it yet that will take them as long as a drink of their own takes one of the others (item 1300, closing's sipsBeforeHome): the settings taken up, or being washed; the broom or
 * the mop fetched, or out along the aisle; their cloth in the sink */
export const LONG_YET: ReadonlySet<string> = new Set(['chGo', 'chTake', 'chSinkGo', 'chTip', 'chWash', 'kitGo', 'kitWait', 'kitIn', 'kitTake', 'tidyGo', 'tidy', 'mopTo', 'mopTake', 'mopTidyGo', 'mopTidy', 'clothSinkGo', 'clothWash'])
/** on their way to the sink with what they've cleared: the one place to stand at it taken, they wait for it this long behind whoever has it (their pace's seconds), not in it on top of them */
export const TO_SINK: ReadonlySet<string> = new Set(['clearBack', 'chSinkGo', 'clothSinkGo']), SINK_QUEUE = 20
/** going home with the shop left: how long after they're done they set off (their pace's seconds; the crew who went before them each in their own time), and how briskly: at the walk they've
 * served at (GuestBar3D's SERVER_SPEED) */
export const OFF_AFTER = 0.3, OFF_STEP = 2.1
/** out of the stock room along its lane to somewhere on the floor: whoever has the lane lets go of it once they're past the aisle before its doorway */
export const OFF_LANE: ReadonlySet<string> = new Set(['sweepGo', 'tidyGo', 'mopGo', 'mopTidyGo', 'back', 'strayGo', 'cupGo', 'prepGo', 'stoolGo', 'closeGo', 'menuFor'])

/** the floor winding the bar up, each frame: whether it is; how many places somebody's at yet; how many plates left there aren't in the bins and the sink yet */
export const WINDING = keep(import.meta.hot, 'WINDING', { on: false, at: 0, sat: 0, scraps: 0 })
