// (item 1775, the owner's 「當有特殊增益Buff時，也顯示。」「好比放說，供完神桌的酒後」) The full house's red card (大入, item 209) stamped down
// over the room for one of the crowd's buffs too (game/guests/crowdCap), the moment it comes on with the shop open: not the busy hours' or the
// fine weather's (every night has those), the rest once a business day each, the sake's each time it's offered; those on already as the shop
// opens one card together (開運), not one after another. One card up at a time, in one queue with the full house's, which goes ahead of those
// waiting (never over the one up). Pure rules, tested (tests/bdd/buff-stamps); ui/kit/stampStore keeps the book and the queue, the grill
// (shops/grill/Roasting) tells it the buffs as they change.
import { CROWD_BUFFS, type CrowdBuff } from './crowdCap'
import type { FlowKind } from './flow'

/** the buffs every night has (the busy hours, no rain): never stamped */
export const EVERYDAY: readonly CrowdBuff[] = ['peak', 'dry']
/** the special ones: all but those */
export type SpecialBuff = Exclude<CrowdBuff, 'peak' | 'dry'>
/** the special ones as bits (crowdCap's mask) */
export const SPECIAL_MASK = CROWD_BUFFS.reduce((m, b, i) => (EVERYDAY.includes(b.id) ? m : m | (1 << i)), 0)
/** stamped each time it comes on (each sake offered at the shrine, its three minutes), not once a day */
export const EVERY_TIME: readonly CrowdBuff[] = ['blessed']

/** (item 1875, the owner's 「開運可換樣式」) the pictures the opening's card (開運) comes on, in the round behind it: the day's first sun over the
 * sea, a pair of sea bream (めでたい), a pair of daruma, Mount Fuji */
export const LUCK_LOOKS = ['sunrise', 'tai', 'daruma', 'fuji'] as const
export type LuckLook = (typeof LUCK_LOOKS)[number]
/** which of them each buff calls for: a target met again, the daruma's eye painted in, and a festival's stalls sell them; a full menu and
 * Ebisu's own, the bream; the shop's name and all hands out, the summit; the music, the morning */
const CALLS: Record<SpecialBuff, LuckLook> = { stars: 'fuji', streak: 'daruma', blessed: 'tai', music: 'sunrise', crew: 'fuji', menu: 'tai', busyDay: 'daruma' }
/** the opening's picture: of the sun (any day's) and those its buffs call for, one after another a business day at a time: the same buffs
 * the next day, the next picture; the same day, the same one */
export function luckLook(buffs: readonly SpecialBuff[], day: number): LuckLook {
  const those = LUCK_LOOKS.filter((l) => l === 'sunrise' || buffs.some((b) => CALLS[b] === l))
  return those[((day % those.length) + those.length) % those.length]
}

/** a card: the bar full (game/money/fullHouse); one buff come on (`flow` the day's pattern: a busy day's word is its kind's); the buffs on as
 * the shop opened, together */
export type Stamp = { kind: 'house' } | { kind: 'buff'; buff: SpecialBuff; flow: FlowKind } | { kind: 'luck'; buffs: SpecialBuff[]; look: LuckLook }
/** what's been stamped: the business day it's for (game/world/shopState's SHOP.day), the buffs stamped that day (bits), the buffs on as last
 * told */
export interface StampBook { day: number; done: number; mask: number }
/** nothing stamped yet */
export const NO_STAMPS: StampBook = { day: -1, done: 0, mask: 0 }

/**
 * The cards for the buffs on (`mask`) as told on business day `day`, the shop open (`open`; shut, none, the book as it was). A day not the
 * book's is the shop just opened: all on counted as just come on, more than one of them one card together. Else those come on since the last
 * told: each the first time that day, the sake's every time
 */
export function buffStamps(book: StampBook, mask: number, day: number, open: boolean, flow: FlowKind): { book: StampBook; stamps: Stamp[] } {
  if (!open) return { book, stamps: [] }
  const opening = day !== book.day
  let done = opening ? 0 : book.done
  const risen = mask & ~(opening ? 0 : book.mask) & SPECIAL_MASK
  const on: SpecialBuff[] = []
  for (let i = 0; i < CROWD_BUFFS.length; i++) {
    const bit = 1 << i
    if (!(risen & bit)) continue
    const id = CROWD_BUFFS[i].id as SpecialBuff
    if (done & bit && !EVERY_TIME.includes(id)) continue
    on.push(id)
    done |= bit
  }
  const next = { day, done, mask }
  if (opening && on.length > 1) return { book: next, stamps: [{ kind: 'luck', buffs: on, look: luckLook(on, day) }] }
  return { book: next, stamps: on.map((buff) => ({ kind: 'buff', buff, flow })) }
}

/** where a card goes in the queue (its first the card up): the full house's ahead of those waiting, behind a full house's waiting already,
 * never over the one up; any other at the end */
export function queueAt(queue: readonly { kind: Stamp['kind'] }[], card: { kind: Stamp['kind'] }) {
  if (card.kind !== 'house') return queue.length
  let at = Math.min(1, queue.length)
  while (at < queue.length && queue[at].kind === 'house') at++
  return at
}
