/**
 * (item 1569, the owner's 「然後老闆睡眠時，會翻身說夢話。」) asleep on his futon, the owner turns over now and then and talks in his sleep:
 * - over onto one side and, a while after, back onto his back; the other side the next time (to the room, to the wall, by turns): his round
 *   body rolled about its length under the quilt (the ball of him: no deeper into the mattress for it), his face round on its pillow to that
 *   side (to the wall: the back of his head to the room), heaved up a little as he goes over and the quilt with him;
 * - a few words out of a dream (data/sleepTalk), over his head where his Zz rise (and no Zz meanwhile).
 * At no fixed beat: each next one between its `every` (seconds), on his side for `hold`. A turn eased over `move` seconds: a little the other
 * way first (the push off), over, a touch past where it stops and back (settling into it).
 * Pure: Boss's frame (and the room upstairs's copy of him) turns him from it.
 */
import { sleepLineAfter, SLEEP_TALK_LINES } from '@/data/sleepTalk'

export const TOSS = {
  /** between turns over onto his side (s), and how long he lies on it before he turns back (s) */
  every: [20, 50] as const, hold: [14, 36] as const,
  /** how long a turn takes (s); his body's roll on his side (radians about his length) */
  move: 1.4, roll: 0.3,
  /** his face round on its pillow on his side (radians, the room's way +): to the room further than on his back, to the wall as far the
   * other way */
  room: 0.75, wall: 0.55,
  /** how far up he heaves as he goes over, of his breath's rise (Boss's: 0.02 a breath), the quilt with him */
  heave: 0.012,
  /** the push the other way first (of the turn) and the settle past where it stops (of the turn) */
  push: 0.12, settle: 0.1,
}
/** (item 1635) how he turns over as TOSS's, its times any (lying awake: game/staff/bossWorry's RESTLESS_TOSS) */
export type TossSet = Omit<typeof TOSS, 'every' | 'hold'> & { every: readonly [number, number]; hold: readonly [number, number] }
/** between words in his sleep (s); how long they stay up (s) */
export const SLEEP_TALK = { every: [24, 70] as const, up: 4.5 }

/** the next one `every` from now, `r` (0..1) of the way between its two */
export const nextIn = (every: readonly [number, number], r: number) => every[0] + (every[1] - every[0]) * Math.min(1, Math.max(0, r))

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

/** how far over he is (-1 on his side to the wall .. 0 on his back .. 1 to the room) `t` seconds into turning from `from` to `to`: a little
 * the other way first, eased over, a touch past and back; `to` from `move` on */
export function rollAt(from: number, to: number, t: number, s: TossSet = TOSS) {
  const k = Math.min(1, Math.max(0, t / s.move))
  if (k >= 1) return to
  const d = to - from
  // (the push: back the other way over the first fifth; over from there to a touch past where it stops; settled onto it by the end)
  const push = k < 0.2 ? -s.push * Math.sin(Math.PI * smooth(k / 0.2)) : 0
  const over = smooth((k - 0.1) / 0.7) * (1 + s.settle) - s.settle * smooth((k - 0.75) / 0.25)
  return from + d * (over + push)
}

/** how far up he heaves (0..1, of TOSS.heave) `t` seconds into a turn: up as he goes over, down as he settles */
export const heaveAt = (t: number, s: TossSet = TOSS) => (t >= 0 && t < s.move ? Math.sin(Math.PI * (t / s.move)) : 0)

/** his face's turn on its pillow (radians, the room's way +) at `r` over (-1..1), on his back `back` (Boss's SLEEP_TURN: to the room) */
export const faceTurn = (r: number, back: number, s = TOSS) => (r >= 0 ? back + (s.room - back) * r : back - (s.wall + back) * -r)

/** the next side he turns to from `was` (where he lies now: 0 his back) and `last` (the side he was last on, -1 or 1): back onto his back
 * from his side; from his back onto the other side from the last */
export const nextSide = (was: number, last: number) => (was !== 0 ? 0 : last > 0 ? -1 : 1)

/** his turning over and his words asleep as they stand: where he's turning from and to, how long since it began, the side he was last on,
 * till the next turn and the next words (s), the last words' index */
export type TossNow = { from: number; to: number; t: number; last: number; next: number; talk: number; line: number }

/** a new night's: on his back, settled; his first turn and words a while off (`r1`, `r2` 0..1; `r3` the side he'll turn to first). (Item
 * 1635: `s` how he turns over: lying awake, game/staff/bossWorry's RESTLESS_TOSS) */
export const tossStart = (r1: number, r2: number, r3: number, s: Pick<TossSet, 'every' | 'move'> = TOSS): TossNow => ({
  from: 0, to: 0, t: s.move, last: r3 < 0.5 ? 1 : -1, next: nextIn(s.every, r1), talk: nextIn(SLEEP_TALK.every, r2), line: -1,
})

/** on `dt` seconds (`r` 0..1 for when the next comes): turned over once it's time (not stirred meanwhile: `still`); true as he begins a turn.
 * (Item 1635: `s` how he turns over, as tossStart's) */
export function tossOn(n: TossNow, dt: number, still: boolean, r: number, s: Pick<TossSet, 'every' | 'hold' | 'move'> = TOSS) {
  n.t += dt
  if (!still) return false
  n.next -= dt
  if (n.next > 0 || n.t < s.move) return false
  n.from = n.to
  n.to = nextSide(n.from, n.last)
  if (n.to !== 0) n.last = n.to
  n.t = 0
  n.next = nextIn(n.to !== 0 ? s.hold : s.every, r)
  return true
}

/** on `dt` seconds: his next words asleep once it's time (`r` which, `r2` when the next), else null */
export function talkOn(n: TossNow, dt: number, still: boolean, r: number, r2: number, lang: 'zh' | 'ja' | 'en') {
  if (!still) return null
  n.talk -= dt
  if (n.talk > 0) return null
  const i = sleepLineAfter(n.line, r)
  n.line = i
  n.talk = nextIn(SLEEP_TALK.every, r2)
  return SLEEP_TALK_LINES[i][lang]
}
