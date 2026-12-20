import type { TalkNeeds } from '@/data/crewLines'

/**
 * (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」) The crew's words to themselves and between two in a quiet moment fit what's
 * going on: with nobody in, nobody says the shop's busy, a table wants its tea or table three's fish is nearly up; with no order being made either,
 * nobody's 「串好了，下一批。」 or 「外送的單又來了。」. The lines that speak of these are marked in data/crewLines (SELF_NEEDS, SELF_TIME_NEEDS,
 * CHAT_NEEDS); the rest (the night outside, sleepy, the change to top up, ramen after close) any time.
 */

/** what's going on: customers in the room (shopState's SHOP.inRoom), orders being made (takeaways, deliveries, the phone's: bar's TAKEOUT) */
export type TalkNow = { guests: number; orders: number }

/** whether a line that speaks of `needs` fits now: of customers, only with customers in; of work in hand, with customers in or an order being made */
export const talkFits = (needs: TalkNeeds | undefined, now: TalkNow) => needs === undefined || now.guests > 0 || (needs === 'work' && now.orders > 0)

/** the lines of `list` that fit now, by their places in it (`needs`); every one fitting, `list` itself */
export function fitting<T>(list: readonly T[], needs: Readonly<Record<number, TalkNeeds>> | undefined, now: TalkNow): readonly T[] {
  if (!needs || now.guests > 0) return list
  const out = list.filter((_, i) => talkFits(needs[i], now))
  return out.length === list.length ? list : out
}
