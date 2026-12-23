// (item 1879) Which of the treasures (data/treasures) the shop's got: worked out from what its own books already keep, nothing new counted.
// Once got, one stays got (the books keep sixty days, a rating goes down again): the day it was, kept with it.
import { TREASURES, type TreasureId } from '@/data/treasures'
import { SAKE_NOTES } from '@/game/kitchen/sakeTasting'
import type { DayRecord } from '@/game/money/daySummary'

/** the chest's squares: four across, three down */
export const TREASURE_COLS = 4, TREASURE_ROWS = 3
/** what the books tell: the days' sheets, the customers all told, the rating and how many reviews it's of, how many of the sakes the owner's
 * tasted, whether the staff's been on a trip, whether the bar's been full */
export type TreasureBooks = { days: readonly Pick<DayRecord, 'day' | 'revenue' | 'made'>[]; guests: number; stars: number | null; reviews: number; tasted: number; trip: boolean; house: boolean }
/** what each takes */
export const TREASURE_AT = { daruma: 3, hundred: 100, thousand: 1000, soroban: 30000, stars: 4.5, reviews: 30, ledger: 30 } as const

/** the longest run of days the target was met on, a day it wasn't opened not breaking it (as game/money/dayGoal's goalStreak counts) */
export function bestRun(days: TreasureBooks['days']): number {
  let run = 0, best = 0
  for (const d of [...days].sort((a, b) => a.day - b.day)) { run = d.made ? run + 1 : 0; best = Math.max(best, run) }
  return best
}
/** how far along one is: so many of so many (there at `n >= of`) */
export function treasureAt(id: TreasureId, b: TreasureBooks): { n: number; of: number } {
  const once = (yes: boolean) => ({ n: yes ? 1 : 0, of: 1 })
  switch (id) {
    case 'koban': case 'omamori': return once(true)
    case 'photo': return once(b.days.length > 0)
    case 'ooiri': return once(b.house)
    case 'daruma': return { n: bestRun(b.days), of: TREASURE_AT.daruma }
    case 'hundred': return { n: b.guests, of: TREASURE_AT.hundred }
    case 'thousand': return { n: b.guests, of: TREASURE_AT.thousand }
    case 'soroban': return { n: b.days.reduce((n, d) => Math.max(n, d.revenue), 0), of: TREASURE_AT.soroban }
    // (its stars count for nothing till there are reviews enough: one happy customer's five isn't a medal)
    case 'stars': return { n: b.reviews >= TREASURE_AT.reviews ? b.stars ?? 0 : 0, of: TREASURE_AT.stars }
    case 'choko': return { n: b.tasted, of: SAKE_NOTES.length }
    case 'kokeshi': return once(b.trip)
    case 'ledger': return { n: b.days.length, of: TREASURE_AT.ledger }
  }
}
/** the treasures got, and the day each was (null: the shop's own, or got before the day was noted) */
export type Got = Partial<Record<TreasureId, number | null>>
/** those the books have earned by now put in with those got already (never taken out again); `fresh`: which are new */
export function gather(got: Got, b: TreasureBooks, day: number | null): { got: Got; fresh: TreasureId[] } {
  const fresh = TREASURES.map((t) => t.id).filter((id) => { const at = treasureAt(id, b); return !(id in got) && at.n >= at.of })
  if (!fresh.length) return { got, fresh }
  const own = (id: TreasureId) => id === 'koban' || id === 'omamori'
  return { got: { ...got, ...Object.fromEntries(fresh.map((id) => [id, own(id) ? null : id === 'photo' ? Math.min(...b.days.map((d) => d.day)) : day])) }, fresh }
}
/** as kept (JSON): only the chest's own, each with a day or none */
export function readTreasures(raw: string | null): Got | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Record<string, unknown> | null
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null
    return Object.fromEntries(TREASURES.filter((t) => t.id in v).map((t) => [t.id, Number.isFinite(v[t.id]) ? v[t.id] : null])) as Got
  } catch {
    return null
  }
}
