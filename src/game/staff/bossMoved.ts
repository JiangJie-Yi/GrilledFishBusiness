// (item 1619, the owner's 「被位移的時候不應該這樣說，要有的風趣的回覆」) Which of data/bossMoved's lines the owner says as he's let go where he's
// been carried (staff/Boss's takeUp and its let-go, items 635, 652). Put where he can't stand: that. Taken up again soon after he was last
// let go: the run's line (the second time, the third, the fourth; on from there either of the last two), by then the joke's on it being
// again. Else by what he was at as he was taken up: his fish on the fire, his fire with nothing on it, a seat; else any of the rest. Never
// the line he said last.
import { BOSS_MOVED, type MovedSet } from '@/data/bossMoved'

/** a let-go within this long (s, real time: it's the player's hand) of the one before is the same run */
export const MOVED_AGAIN_S = 45
/** how long (seconds) his muttering to himself waits after his word on being put down: long enough to be read through (a line
 * types out in about a second), so the next thing he mutters doesn't come over it */
export const MOVED_QUIET_S = 4
/** how many of a run's times are kept (the count stops mattering past the last fixed line) */
const RUN_KEPT = 5
/** what he was at as he was taken up: at his fire with something on it, at it with nothing on it, sat down, anything else */
export type MovedFrom = 'fish' | 'grill' | 'seat' | 'other'
/** of the run's lines, the first few said in turn (the second time, the third, the fourth); the rest any of them */
const AGAIN_IN_TURN = BOSS_MOVED.again.length - 2

/** the run of let-gos (their times, s) with one more at `now`: on from the last one if that was within MOVED_AGAIN_S, else a new run */
export function movedRun(run: readonly number[], now: number): number[] {
  const last = run[run.length - 1]
  if (last === undefined || now < last || now - last > MOVED_AGAIN_S) return [now]
  return [...run.slice(1 - RUN_KEPT), now]
}

/** a line's key, as `last` has it */
export const movedKey = (set: MovedSet, i: number) => `${set}:${i}`

/**
 * which line (set, index) he says as he's let go: `kind` 'cant' put where he can't stand, 'moved' put down off his round; `from` what he was
 * at as he was taken up; `count` the let-gos in this run, this one counted (movedRun's length); `last` the line he said last (movedKey);
 * `rnd` [0, 1)
 */
export function movedLine(kind: 'cant' | 'moved', from: MovedFrom, count: number, last: string | null, rnd: () => number): { set: MovedSet; i: number } {
  const pick = (set: MovedSet, first = 0) => {
    const opts: number[] = []
    for (let i = first; i < BOSS_MOVED[set].length; i++) if (movedKey(set, i) !== last) opts.push(i)
    if (!opts.length) opts.push(first)
    return { set, i: opts[Math.min(opts.length - 1, Math.floor(rnd() * opts.length))] }
  }
  if (kind === 'cant') return pick('cant')
  if (count >= 2) {
    const k = count - 2
    if (k < AGAIN_IN_TURN && movedKey('again', k) !== last) return { set: 'again', i: k }
    return pick('again', AGAIN_IN_TURN)
  }
  return pick(from === 'fish' ? 'fish' : from === 'grill' ? 'grill' : from === 'seat' ? 'seat' : 'moved')
}
