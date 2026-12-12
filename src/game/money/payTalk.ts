/**
 * (item 1526, the owner's 「客人的互動要更真實一點」) What's said over a payment at the till goes in turn: the carrier asked for as they step up,
 * their answer, what it comes to, the money taken, the change, the thanks each way (GuestBar3D's payWords). Each line has its moment in the
 * payment's own time (`at`), and is said there only once the line before it has been said and heard (`free`: speechPace's echoAfter, when
 * the last one's out and a beat after). tests/e2e/_guest1526.mjs, before: an answer up 0.27 s after the question at x2, a question and its
 * answer up together on another payment, the total said over the answer.
 *
 * Where a line's late, the paying waits for it, but only at its still moments (`holdAt`: rung up, their money not yet out; their change
 * taken, the thanks to come; the end of it), never with a hand halfway; before one of those the line is just said late, as soon as it may
 * be, the hands going on. Held at the end too, so nothing that's due goes unsaid as they turn away.
 */
import { ECHO_BEAT } from '@/game/world/speechPace'

export type TalkTurn = 'say' | 'hold' | 'wait' | 'early'
/** a line's turn at `pos` of the payment (u or k, as `at` and `holdAt` are), the last one heard by `free`, at `now` (ms) */
export function talkTurn(pos: number, at: number, holdAt: number, free: number, now: number): TalkTurn {
  if (pos < at) return 'early'
  if (now >= free) return 'say'
  return pos >= holdAt ? 'hold' : 'wait'
}
/** how far short of a payment's end the paying waits, with anything still to be said (its own time) */
export const END_HOLD = 0.02

/**
 * (item 1526) until when `id` is still saying something, or being spoken to (ms): their last word all said and a beat (ECHO_BEAT), whoever
 * said it for them (`who`: the same person under another id, the till's words being the owner's with no cashier hired); a customer's line
 * to them (`hearing`, by who they are: the payer's to the cashier, a takeaway customer's to whoever has their bag) all said and a beat. A
 * word of theirs waits for it: the till's line had been cut off by a welcome of the cashier's half way through it (one bubble a speaker,
 * the newer in the older's place), a takeaway customer's thanks said over 「久等了！您的外帶，請慢用～」, a question to the next one over it
 */
export function busyUntil(words: readonly { id: string; out: number }[], id: string, who: (id: string) => string, now: number,
  hearing?: ReadonlyMap<string, number>): number {
  const me = who(id)
  let end = 0
  for (const w of words) if (w.out + ECHO_BEAT > end && who(w.id) === me) end = w.out + ECHO_BEAT
  const h = hearing?.get(me)
  if (h !== undefined && h > now && h + ECHO_BEAT > end) end = h + ECHO_BEAT
  return end
}
/** a staff word that's had to wait this long past its time for them to be free isn't said: the moment for it's gone */
export const WORD_LATE = 3000
