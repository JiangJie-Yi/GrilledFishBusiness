/**
 * The auto-run's prices (item 1858, the owner's 「我希望自動營運模式可以聰明一點，精打細算一些，必要時調整價格，這個加入進去。」): looked at once a day with the shop shut, by how the last nights went.
 * Dearer only when it's needed and can be asked: losing money with the seats full, as the kitchen can't put out any more dishes, only better paid ones. A little at a time, never far over
 * the going price, and back to it once the shop pays its way or the seats are empty. A dish the player's priced themselves is theirs: not touched.
 */
import type { Entry } from '@/data/recipes'
import { onYenGrid } from '@/data/osaka'
import type { DayRecord } from './daySummary'

/** how much of the going price they go up or down in a day, and the most they go to */
export const PRICE_STEP = 0.05, PRICE_MOST = 1.15
/** customers a night: from this many the ten seats are full most of it; under this many they aren't (item 1965: 28 and 18 with eight of them) */
export const FULL_NIGHT = 32, QUIET_NIGHT = 20
/** what a night leaves (NT$) with the shop doing well */
export const DOING_WELL = 3000
/** the nights gone by it goes by */
export const PRICE_NIGHTS = 3

export type PriceWhy = 'losing' | 'well' | 'quiet'
const tidy = (x: number) => Math.round(x * 100) / 100
/** where the prices go today from `at` (1: the going price), and why; `why` null: left as they are */
export function priceTurn(nights: readonly Pick<DayRecord, 'day' | 'profit' | 'guests'>[], at: number): { to: number; why: PriceWhy | null } {
  const last = [...nights].sort((a, b) => a.day - b.day).slice(-PRICE_NIGHTS), stay = { to: at, why: null }
  if (!last.length) return stay
  const mean = (of: (n: Pick<DayRecord, 'profit' | 'guests'>) => number) => last.reduce((n, x) => n + of(x), 0) / last.length
  const guests = mean((n) => n.guests), profit = mean((n) => n.profit)
  if (guests >= FULL_NIGHT && profit < 0) return at < PRICE_MOST ? { to: tidy(Math.min(PRICE_MOST, at + PRICE_STEP)), why: 'losing' } : stay
  if (at > 1 && (guests < QUIET_NIGHT || profit > DOING_WELL)) return { to: tidy(Math.max(1, at - PRICE_STEP)), why: guests < QUIET_NIGHT ? 'quiet' : 'well' }
  return stay
}

/** a dish the auto-run may price: not one the player has (`own`), nor one put on the menu at a price of theirs, off the going one */
export const mayPrice = (e: Entry, fair: number) => !e.own && (!!e.auto || (fair > 0 && Math.abs(e.price / fair - 1) <= 0.03))
/** what the menu's at now, of the going price, and the day it was last moved (-1: never) */
export const priceLevel = (menu: readonly Entry[]) => {
  const moved = menu.find((e) => e.auto)
  return { at: moved?.auto?.at ?? 1, day: moved?.auto?.day ?? -1 }
}
/** the menu at `to` of the going price from `day`, the player's own as they are; how many were moved and how many left to the player */
export function repriced(menu: readonly Entry[], fairOf: (e: Entry) => number, to: number, day: number): { menu: Entry[]; moved: number; kept: number } {
  let moved = 0, kept = 0
  const next = menu.map((e) => {
    const fair = fairOf(e)
    if (!mayPrice(e, fair)) { kept++; return e }
    moved++
    const { auto: _was, ...plain } = e
    return to === 1 ? { ...plain, price: fair } : { ...plain, price: onYenGrid(fair * to), auto: { at: to, day } }
  })
  return { menu: next, moved, kept }
}
