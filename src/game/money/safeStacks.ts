// (item 2013, the owner's 「保險箱要做的跟藏寶箱一樣」) The money in the safe upstairs as it lies on its squares: what's there (safeBox's safeHolds, no more and
// no less) in the notes and coins of the currency shown, the biggest note strapped by the hundred, the rest in the fewest pieces.
import { CASH } from '@/data/cash'
import type { Currency } from '@/data/currency'
import { STASH_COLS, stashRules, type Size, type Spot } from '@/game/play/stash'

/** notes to a strap */
export const STRAP = 100
/** the most piles of straps there's room for: more than that, each pile's of more straps */
export const PILES = 8
/** `n` pieces of `v` (in the currency's smallest coin, as data/cash's), lying together; `straps`: how many hundreds of them, strapped */
export type SafeStack = { id: string; v: number; n: number; straps?: number; note: boolean }

/** `units` (the currency's smallest coin) as it lies: the straps, the loose notes, the coins, the biggest first */
export function safeStacks(units: number, cur: Currency): SafeStack[] {
  const { notes, coins } = CASH[cur], out: SafeStack[] = []
  let left = Math.max(0, Math.round(units))
  const straps = Math.floor(left / (notes[0] * STRAP)), each = Math.ceil(straps / PILES)
  for (let i = 0, rest = straps; rest > 0; i++) { const s = Math.min(each, rest); rest -= s; out.push({ id: `s${i}`, v: notes[0], n: s * STRAP, straps: s, note: true }) }
  left -= straps * STRAP * notes[0]
  for (const v of [...notes, ...coins]) {
    const n = Math.floor(left / v)
    left -= n * v
    if (n) out.push({ id: `${notes.includes(v) ? 'n' : 'c'}${v}`, v, n, note: notes.includes(v) })
  }
  return out
}
export const stacksTotal = (list: readonly SafeStack[]) => list.reduce((sum, s) => sum + s.v * s.n, 0)

/** the squares a pile takes: notes three by two, a row of coins two by one */
export const sizeOfStack = (id: string): Size => (id[0] === 'c' ? [2, 1] : [3, 2])
type Lies = Readonly<Record<string, { at?: Spot }>>
const RULES = stashRules<string, { at?: Spot }>(sizeOfStack, Object.keys)

/** laid out tidily: the notes four to a row from the top left, the coins in a row under them */
export function tidyStacks(list: readonly SafeStack[]): Record<string, { at: Spot }> {
  const notes = list.filter((s) => s.note), coins = list.filter((s) => !s.note), under = Math.ceil(notes.length / 4) * 2
  return Object.fromEntries([...notes.map((s, i) => [s.id, { at: [(i % 4) * 3, Math.floor(i / 4) * 2] }] as const),
    ...coins.map((s, i) => [s.id, { at: [(i * 2) % STASH_COLS, under] }] as const)]) as Record<string, { at: Spot }>
}
/** where each lies now: as they were laid out by hand (`by`), if every one of them still has its place and nothing's on another; or tidily */
export function placedStacks(list: readonly SafeStack[], by: Lies): Record<string, { at: Spot }> {
  const kept = Object.fromEntries(list.map((s) => [s.id, by[s.id] ?? {}])) as Record<string, { at?: Spot }>
  const fits = list.every(({ id }) => { const { at } = kept[id]; return at && RULES.inside(id, at) && !RULES.under(kept, id, at).length })
  return fits ? kept as Record<string, { at: Spot }> : tidyStacks(list)
}
/** one laid somewhere else: as they all lie then, or null, it doesn't go there (game/play/stash's laid) */
export const layStack = (lies: Record<string, { at: Spot }>, id: string, at: Spot) => RULES.laid(lies, id, at) as Record<string, { at: Spot }> | null
