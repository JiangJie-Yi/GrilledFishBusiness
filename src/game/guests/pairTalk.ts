import type { PairLine } from '@/data/lines'
import { MOTIONS } from '@/data/motions'
import { echoAfter } from '@/game/world/speechPace'
import { BLESS_TALK } from '@/game/play/blessing'

/**
 * (item 1526, the owner's 「客人的互動要更真實一點」) Two who came in together (a couple, or a grown-up with a child: Roasting's `partner`),
 * sat side by side, talk now and then: one says something, the other answers once it's been said and heard (speechPace's echoAfter). They
 * were turned to each other with their mouths going together all evening and nothing said (GuestBar3D's talkSide). Before their food's come,
 * what they'd talk about waiting for it; with it, about it; a child opens most of a family's, the grown-up answers (data/lines' pairTalk).
 */
export type PairChat = {
  /** when the next one's due (game seconds); how many they've had; the last line used (an index into the language's pairTalk) */
  next: number; count: number; last: number
  /** the answer to come: by whom, what, when it's due (ms, performance.now()) */
  reply?: { id: number; text: string; at: number }
  /** (item 1723) how far the exchange has got: 0 the first said, 1 the answer said (a three-way one's last word to come) */
  step?: number
}
/** the first a few seconds after they're both sat (their orders said first), then one every so often, a few in a visit (game seconds) */
export const PAIR_FIRST = [6, 12] as const
export const PAIR_GAP = [22, 40] as const
export const PAIR_MOST = 4
/** an answer still not said this long after it was due (the other gone off, or saying something else) is let go (ms) */
export const REPLY_LATE = 3000

export const newPairChat = (bothSat: number, r: number): PairChat => ({ next: bothSat + PAIR_FIRST[0] + r * (PAIR_FIRST[1] - PAIR_FIRST[0]), count: 0, last: -1 })
/** whether they're to open one at `clockS` (game seconds): its time's come, not too many yet, and the last one answered. (item 2027: `glad`, with Ebisu's blessing on the shop, sooner after
 * the last, and more of them) */
export const pairDue = (c: PairChat, clockS: number, glad = false) =>
  c.count < PAIR_MOST + (glad ? BLESS_TALK.more : 0) && !c.reply && clockS >= c.next - (glad ? PAIR_GAP[0] * (1 - BLESS_TALK.gap) : 0)

/** which of `lines` they say next (its index, -1 none): one for them (a couple's or a family's; about their food once it's come), not the
 * one they said last, by `r` (0 to 1); (item 1723) and only those `ok` lets through (the moment's, not said lately). `who`: which of them they are
 * (item 1946: or whether a family; else a couple) */
export function pickPair(lines: readonly PairLine[], who: PairLine['kind'] | boolean, eat: boolean, last: number, r: number, ok?: (l: PairLine) => boolean): number {
  let n = 0
  const kind = who === true ? 'family' : who || 'couple'
  const can = (i: number) => lines[i].kind === kind && lines[i].eat === eat && i !== last && (!ok || ok(lines[i]))
  for (let i = 0; i < lines.length; i++) if (can(i)) n++
  if (!n) return -1
  let k = Math.min(n - 1, Math.floor(r * n))
  for (let i = 0; i < lines.length; i++) if (can(i) && k-- === 0) return i
  return -1
}

/** who opens it, of `a` and `b` (`aKid`, `bKid`: whether each is a child): the line's `by`; either, by `r` */
export function opener(by: PairLine['by'], a: number, b: number, aKid: boolean, bKid: boolean, r: number): number {
  if (by === 'kid' && aKid !== bKid) return aKid ? a : b
  if (by === 'grown' && aKid !== bKid) return aKid ? b : a
  return r < 0.5 ? a : b
}

/** one opened at `clockS` (game seconds), `nowMs`: `line` said by its opener (at their `pace` and `breath`); the answer due once it's been
 * said and heard, by `other`; the next one a while on (`r` 0 to 1) */
export function pairOpened(c: PairChat, index: number, line: string, other: number, answer: string, clockS: number, nowMs: number, r: number, pace = 1, breath = 1) {
  c.count++
  c.last = index
  c.step = 0
  c.next = clockS + PAIR_GAP[0] + r * (PAIR_GAP[1] - PAIR_GAP[0])
  c.reply = { id: other, text: answer, at: nowMs + echoAfter(line, pace, breath) }
}
/** the answer at `nowMs`: 'say' it now; 'wait' (not yet, or they're saying something else, or not sat); 'drop' it, REPLY_LATE past due */
export function pairReply(c: PairChat, nowMs: number, free: boolean): 'say' | 'wait' | 'drop' | null {
  if (!c.reply) return null
  if (nowMs < c.reply.at) return 'wait'
  if (nowMs > c.reply.at + REPLY_LATE) return 'drop'
  return free ? 'say' : 'wait'
}

/** (item 1526) their food come, whether `id` puts their hands together for it and says so (開動了, いただきます) before the chopsticks: a
 * child nearly always, others about half the time, each the same way every time (by their id) */
export const ITADAKI = { kid: 0.85, grown: 0.5 } as const
export const saysItadaki = (id: number, kid: boolean) => ((Math.imul(id + 7, 2654435761) >>> 0) % 1000) / 1000 < (kid ? ITADAKI.kid : ITADAKI.grown)
/** how long the hands are together (ms), from GuestBar3D's `gassho` (put a beat after the food's come, their cheer at it first): item 1529's
 * action. (item 1827: a second, from 0.6: up with their arms, down, and once more, before the hands go together) */
export const GASSHO_MS = MOTIONS.gassho.ms
export const GASSHO_LEAD = 1000
/** the word said as their hands meet (ms after GASSHO_LEAD), not before them */
export const GASSHO_SAY = 300
/** hands still full this long after their food came (a drink, their phone, a book going away): none */
export const GASSHO_WAIT = 4000
/** whether their hands are together for their food (or about to be) at `nowMs`: `gassho` as GuestBar3D keeps it. (item 1947: by the shop's clock, in ms, as
 * their meal is: nothing's eaten meanwhile, and in a shop run at four times the pace the food had stood before them ten of its seconds) */
export const gasshoOn = (gassho: number | undefined, nowMs: number) => gassho !== undefined && gassho >= 0 && nowMs < gassho + GASSHO_MS
