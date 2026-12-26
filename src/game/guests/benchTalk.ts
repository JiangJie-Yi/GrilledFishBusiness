import type { BenchLine, Circle } from '@/data/dozeLines'
import type { GuestKind } from '@/data/guests'
import { echoAfter } from '@/game/world/speechPace'

/**
 * (item 1540, the owner's 「在後位的客人，看能不能也有些互動，如果是認識的。」) Two who know each other (game/guests/acquaint) sat side by
 * side on the waiting bench: a beat after the second sits (MEET_AFTER) the one already there looks up and sees who it is (the "!", a wave,
 * 「咦？你也來啦！」) and the other answers; then they talk while they wait, now and then (CHAT_FIRST, CHAT_GAP), a few times (CHAT_MOST),
 * their circle's things and anyone's, laughing at some, nodding along to the rest; and when one's called to a stool they say goodbye. One
 * asleep there when their friend sits down is nudged awake for it (the sleepy greeting), and one asleep when they're called is nudged by a
 * friend awake beside them (guestbar/benchLife). Talking, neither nods off (game/guests/benchDoze's napDue: `chatting`).
 */
export type BenchPair = {
  /** the two (`a` sat first), their circle; when they're to see each other (s, the bench's clock) and whether they have */
  a: number; b: number; circle: Circle; meet: number; met: boolean
  /** when the next word's due (s); how many they've had; the last line said (an index into BENCH_CHAT) */
  next: number; count: number; last: number
  /** the answer to come: by whom, what, when it's due (ms, performance.now()), and whether they both laugh at it */
  reply?: { id: number; text: string; at: number; laugh: boolean }
}
/** after the second sits, the first sees them (s); the first word after their hellos; between words (s); words in a wait */
export const MEET_AFTER = [1.2, 2.6] as const
export const CHAT_FIRST = [3, 6] as const
export const CHAT_GAP = [9, 16] as const
export const CHAT_MOST = 4
/** an answer this late (ms past due: the other called off, or saying something else) is let go */
export const BENCH_REPLY_LATE = 3000

/** whether places `p` and `q` on the benches are side by side: on the same bench (`each` places to a bench), next to each other */
export const sideBySide = (p: number, q: number, each: number) => Math.floor(p / each) === Math.floor(q / each) && Math.abs(p - q) === 1

/** a pair of `a` (sat first) and `b` (sat at `sat`, s), of `circle`: they see each other a beat later (`r` 0 to 1) */
export const newBenchPair = (a: number, b: number, circle: Circle, sat: number, r: number): BenchPair =>
  ({ a, b, circle, meet: sat + MEET_AFTER[0] + r * (MEET_AFTER[1] - MEET_AFTER[0]), met: false, next: Infinity, count: 0, last: -1 })

/** whether they see each other now (`t`, s) */
export const meetDue = (p: BenchPair, t: number) => !p.met && t >= p.meet
/** whether a word's due now: met, nothing waiting to be answered, not talked out */
export const chatDue = (p: BenchPair, t: number) => p.met && !p.reply && p.count < CHAT_MOST && t >= p.next
/** whether they're still talking (neither nods off): met and not talked out, or an answer still to come; or about to see each other */
export const chatting = (p: BenchPair) => !!p.reply || p.count < CHAT_MOST

/** the line for them of `lines` (its index, -1 none): their circle's or anyone's (`circle` none: the circle's own only if `own`), not the one
 * said last, by `r` (0 to 1); (item 1946) one for `by` to open with and `to` to answer (their kinds: a shrine maiden isn't asked after her grandchildren) */
export function pickBenchLine(lines: readonly BenchLine[], circle: Circle, last: number, r: number, own = false, by?: GuestKind, to?: GuestKind): number {
  let n = 0
  for (let i = 0; i < lines.length; i++) if (fits(lines[i], circle, own, by, to) && i !== last) n++
  if (!n) return -1
  let k = Math.min(n - 1, Math.floor(r * n))
  for (let i = 0; i < lines.length; i++) if (fits(lines[i], circle, own, by, to) && i !== last && k-- === 0) return i
  return -1
}
const fits = (l: BenchLine, circle: Circle, own: boolean, by?: GuestKind, to?: GuestKind) => (own ? l.circle === circle : !l.circle || l.circle === circle)
  && (!l.by || !by || l.by.includes(by)) && (!l.to || !to || l.to.includes(to))

/** their hellos said at `t` (s), `nowMs`: `line` by its sayer; the answer due once it's been said and heard, by `other`; the first word a
 * little after (`r` 0 to 1) */
export function benchMet(p: BenchPair, line: string, other: number, answer: string, t: number, nowMs: number, r: number) {
  p.met = true
  p.next = t + CHAT_FIRST[0] + r * (CHAT_FIRST[1] - CHAT_FIRST[0])
  p.reply = { id: other, text: answer, at: nowMs + echoAfter(line), laugh: false }
}
/** a word said at `t`, `nowMs` (BENCH_CHAT's `index`): the answer due as above; the next a while on */
export function benchSaid(p: BenchPair, index: number, line: string, other: number, answer: string, laugh: boolean, t: number, nowMs: number, r: number) {
  p.count++
  p.last = index
  p.next = t + CHAT_GAP[0] + r * (CHAT_GAP[1] - CHAT_GAP[0])
  p.reply = { id: other, text: answer, at: nowMs + echoAfter(line), laugh }
}
/** the answer at `nowMs`: 'say' it now; 'wait' (not yet, or they're busy: asleep, saying something else); 'drop' it, BENCH_REPLY_LATE past */
export function benchReply(p: BenchPair, nowMs: number, free: boolean): 'say' | 'wait' | 'drop' | null {
  if (!p.reply) return null
  if (nowMs < p.reply.at) return 'wait'
  if (nowMs > p.reply.at + BENCH_REPLY_LATE) return 'drop'
  return free ? 'say' : 'wait'
}
/** which of the two opens a word (`r` 0 to 1): either */
export const benchOpener = (p: BenchPair, r: number) => (r < 0.5 ? p.a : p.b)
