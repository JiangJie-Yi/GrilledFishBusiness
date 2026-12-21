// (item 1775) The red cards stamped down over the room (ui/hud/StampCard), one at a time: the full house's (大入, item 209) and the crowd's
// buffs' as they come on (game/guests/buffStamps' rules). A queue: its first is the card up, let go as its animation ends, and the next comes
// up; the full house's goes ahead of those waiting. Those listening told as each one comes up (App: its thump and the owner's word in the log).
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'
import { NO_STAMPS, buffStamps, queueAt, type Stamp } from '@/game/guests/buffStamps'
import type { FlowKind } from '@/game/guests/flow'

/** a card in the queue: what it's for, its own number (drawn anew for each), and (item 1812) how many of the shrine's blessings came before it
 * (its picture and its words take turns) */
export type StampUp = Stamp & { key: number; nth: number }
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever was
// told by the copy before hearing nothing more, and the day's buffs stamped again)
const STAMPS = keep(import.meta.hot, 'stamps', { queue: [] as StampUp[], seq: 0, blessings: 0, book: NO_STAMPS, subs: new Set<() => void>(), up: new Set<(s: StampUp) => void>() })

const push = (s: Stamp) => {
  const card: StampUp = { ...s, key: ++STAMPS.seq, nth: s.kind === 'buff' && s.buff === 'blessed' ? STAMPS.blessings++ : 0 }
  const at = queueAt(STAMPS.queue, card)
  STAMPS.queue = [...STAMPS.queue.slice(0, at), card, ...STAMPS.queue.slice(at)]
  if (at === 0) STAMPS.up.forEach((f) => f(card))
  STAMPS.subs.forEach((f) => f())
}
/** the bar full (App's, game/money/fullHouse) */
export const stampHouse = () => push({ kind: 'house' })
/** the grill's: the shop's own buffs (crowdCap's mask, not the checks' all-on), the business day (SHOP.day), whether that day's the one open
 * (SHOP.counted), the day's pattern: the cards for those come on, into the queue (nothing done when it's as last told) */
export function stampBuffs(mask: number, day: number, open: boolean, flow: FlowKind) {
  const b = STAMPS.book
  if (!open || (day === b.day && mask === b.mask)) return
  const r = buffStamps(b, mask, day, open, flow)
  STAMPS.book = r.book
  for (const s of r.stamps) push(s)
}
/** the card up let go (its animation over): the next one up */
export function stampDone(key: number) {
  if (STAMPS.queue[0]?.key !== key) return
  STAMPS.queue = STAMPS.queue.slice(1)
  const next = STAMPS.queue[0]
  if (next) STAMPS.up.forEach((f) => f(next))
  STAMPS.subs.forEach((f) => f())
}
/** told as each card comes up; returns the letting go */
export function onStampUp(f: (s: StampUp) => void) {
  STAMPS.up.add(f)
  return () => { STAMPS.up.delete(f) }
}
const subscribe = (f: () => void) => {
  STAMPS.subs.add(f)
  return () => { STAMPS.subs.delete(f) }
}
const head = () => STAMPS.queue[0] ?? null
/** the card up (none: null), drawn again as it changes */
export const useStampUp = () => useSyncExternalStore(subscribe, head)
// (dev: the queue and the book, for the checks (tests/e2e/_buff1775))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stamps: STAMPS })
