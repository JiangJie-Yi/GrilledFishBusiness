// (items 1879, 1979) What's in the treasure chest (data/treasures) and where it lies in it. What the shop's own books have earned it is worked out from what
// they already keep, nothing new counted; what customers give, what friends send and what the owner finds come by the rules below: who, how often, never
// the same twice. Once got, one stays got (the books keep sixty days, a rating goes down again): the day it was, and who gave it, kept with it.
import { kindOf, type GuestKind } from '@/data/guests'
import { TREASURE_BY, TREASURES, type Source, type TreasureId } from '@/data/treasures'
import { SAKE_NOTES } from '@/game/kitchen/sakeTasting'
import type { DayRecord } from '@/game/money/daySummary'

/** the chest's squares: twelve across, seven down (all there is to get takes 63 of the 84: room to lay them as one likes) */
export const TREASURE_COLS = 12, TREASURE_ROWS = 7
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
/** how far along one the books earn is: so many of so many (there at `n >= of`); none for one that's given, sent or found */
export function treasureAt(id: TreasureId, b: TreasureBooks): { n: number; of: number } | null {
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
  return null
}
/** where one lies: the square its top left corner's in, from the chest's own */
export type Spot = readonly [x: number, y: number]
/** one got: the day it was (null: the shop's own, or got before the day was noted), who gave it, where it lies, and whether it's not been looked at yet */
export type Kept = { day: number | null; by?: GuestKind; at?: Spot; fresh?: true }
export type Got = Partial<Record<TreasureId, Kept>>
const idsIn = (got: Got) => TREASURES.filter((t) => t.id in got).map((t) => t.id)

// ---------------------------------------------------------------- where they lie
const inside = (id: TreasureId, [x, y]: Spot) => { const [w, h] = TREASURE_BY[id].size; return x >= 0 && y >= 0 && x + w <= TREASURE_COLS && y + h <= TREASURE_ROWS }
const meet = (a: TreasureId, [ax, ay]: Spot, b: TreasureId, [bx, by]: Spot) => {
  const [aw, ah] = TREASURE_BY[a].size, [bw, bh] = TREASURE_BY[b].size
  return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah
}
/** those under `id` laid at `at` */
const under = (got: Got, id: TreasureId, at: Spot) => idsIn(got).filter((o) => o !== id && got[o]!.at && meet(id, at, o, got[o]!.at!))
/** one laid somewhere else in the chest: as it all lies then; on another (one alone, and room for that where this was), the two change places; null, it
 * doesn't go there */
export function laid(got: Got, id: TreasureId, at: Spot): Got | null {
  const mine = got[id]
  if (!mine || !inside(id, at)) return null
  const there = under(got, id, at), next = { ...got, [id]: { ...mine, at } }
  if (!there.length) return next
  if (there.length > 1 || !mine.at) return null
  const [o] = there, back = mine.at
  if (!inside(o, back) || meet(id, at, o, back) || under(next, o, back).length) return null
  return { ...next, [o]: { ...got[o]!, at: back } }
}
/** the first place there's room for one, a column at a time from the left */
function roomFor(got: Got, id: TreasureId): Spot | null {
  for (let x = 0; x < TREASURE_COLS; x++) for (let y = 0; y < TREASURE_ROWS; y++) if (inside(id, [x, y]) && !under(got, id, [x, y]).length) return [x, y]
  return null
}
/** all of them laid afresh, the biggest first from the left */
export function tidied(got: Got): Got {
  const area = (id: TreasureId) => TREASURE_BY[id].size[0] * TREASURE_BY[id].size[1]
  const order = idsIn(got).sort((a, b) => area(b) - area(a) || TREASURE_BY[b].size[1] - TREASURE_BY[a].size[1] || TREASURE_BY[b].grade - TREASURE_BY[a].grade)
  const next: Got = Object.fromEntries(order.map((id) => { const { at: _, ...k } = got[id]!; return [id, k] }))
  for (const id of order) { const at = roomFor(next, id); if (at) next[id] = { ...next[id]!, at } }
  return next
}
/** each with a place of its own: those without one (new, or from before they had any) put where there's room, or, the room there is in the wrong pieces, all
 * of them laid afresh */
export function settled(got: Got): Got {
  let next = got
  for (const id of idsIn(got)) {
    const at = next[id]!.at
    if (at && inside(id, at) && !under(next, id, at).length) continue
    const { at: _, ...k } = next[id]!
    next = { ...next, [id]: k }
    const free = roomFor(next, id)
    if (!free) return tidied(got)
    next[id] = { ...k, at: free }
  }
  return next
}

// ---------------------------------------------------------------- how they come
/** one put in with the rest: `fresh` till it's been looked at */
export const put = (got: Got, id: TreasureId, day: number | null, by?: GuestKind): Got => (id in got ? got : settled({ ...got, [id]: { day, ...(by && { by }), fresh: true } }))
/** those the books have earned by now put in with those got already (never taken out again); `fresh`: which are new */
export function gather(got: Got, b: TreasureBooks, day: number | null): { got: Got; fresh: TreasureId[] } {
  const fresh = TREASURES.map((t) => t.id).filter((id) => { const at = treasureAt(id, b); return !(id in got) && !!at && at.n >= at.of })
  for (const id of fresh) got = put(got, id, TREASURE_BY[id].from === 'shop' ? null : id === 'photo' ? Math.min(...b.days.map((d) => d.day)) : day)
  return { got, fresh }
}
/** a number from 0 to 1 of its own for each of `a`, `b` */
const roll = (a: number, b: number) => { let h = Math.imul(a ^ 0x5bd1e995, 0x2c1b3c6d) ^ Math.imul(b + 0x9e37, 0x297a2d39); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296 }
/** customers' gifts: how pleased (stars) one is who gives one, and how pleased will do when none's come for `sure` days (or never yet); how likely it is of each
 * pleased customer who's of the sort to; none before `first` have eaten here (the shop's first evening has enough to it already); one a day at the most */
export const GIFT = { stars: 4, soon: 3.4, chance: 0.05, sure: 3, first: 3 } as const
/** the last day something came that way (null, never) */
export const lastBy = (from: Source, got: Got) => idsIn(got).reduce<number | null>((d, id) => { const k = got[id]!; return TREASURE_BY[id].from === from && k.day !== null ? Math.max(d ?? 0, k.day) : d }, null)
/** what a customer who's eaten, and rates it `stars`, has for the owner as they go, the `served`th to have eaten here; most have nothing */
export function giftOf(v: { id: number; stars: number; served: number }, day: number, got: Got): TreasureId | null {
  const last = lastBy('gift', got)
  if (v.served < GIFT.first || (last !== null && last >= day)) return null
  const due = last === null || day - last >= GIFT.sure
  if (v.stars < (due ? GIFT.soon : GIFT.stars) || (!due && roll(v.id, day) >= GIFT.chance)) return null
  const { kind } = kindOf(v.id), may = TREASURES.filter((t) => t.from === 'gift' && !(t.id in got) && day >= (t.day ?? 1) && t.givers!.includes(kind))
  return may.length ? may[Math.floor(roll(v.id, 7) * may.length)].id : null
}
/** how likely something turns up on a day there's something that might: found by the owner as he sweeps up, sent by a friend; and how long after a tourist's been
 * their card comes */
export const TURNS = { found: 0.55, post: 0.4, card: 3 } as const
/** what the owner finds as he sweeps up at the end of `day`, or what's come by post as he opens on it; `served` how many have eaten here by then (no two shops'
 * days alike), `tourist` the first day one was in (none yet: null) */
export function turnsUp(from: 'found' | 'post', day: number, got: Got, served: number, tourist: number | null = null): TreasureId | null {
  // (one a day at the most, however often he opens and shuts)
  if ((lastBy(from, got) ?? -1) >= day || roll(day * 8191 + served, from === 'found' ? 31 : 32) >= TURNS[from]) return null
  return TREASURES.find((t) => t.from === from && !(t.id in got) && day >= (t.day ?? 1) && (t.id !== 'postcard' || (tourist !== null && day - tourist >= TURNS.card)))?.id ?? null
}
/** what the lucky ones are worth together: so many more customers (1.01 a hundredth more) */
export const LUCK = 0.01
export const luckOf = (got: Got) => 1 + LUCK * idsIn(got).filter((id) => TREASURE_BY[id].lucky).length

// ---------------------------------------------------------------- as it's kept
/** one as it was written: since item 1979 its day, who gave it and where it lies; before, its day alone */
function keptOf(v: unknown): Kept {
  if (!v || typeof v !== 'object') return { day: Number.isFinite(v) ? (v as number) : null }
  const o = v as Record<string, unknown>, at = o.at as number[]
  return { day: Number.isFinite(o.day) ? (o.day as number) : null, ...(typeof o.by === 'string' && { by: o.by as GuestKind }), ...(Array.isArray(at) && at.length === 2 && at.every(Number.isInteger) && { at: [at[0], at[1]] as const }), ...(o.fresh === true && { fresh: true as const }) }
}
/** the chest: what's in it, and the first day a tourist from abroad ate here (null, none yet; their postcard comes some days after) */
export type Chest = { got: Got; tourist: number | null }
/** as kept (JSON): only what the chest knows, each with a place of its own */
export function readTreasures(raw: string | null): Got | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Record<string, unknown> | null
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null
    return settled(Object.fromEntries(TREASURES.filter((t) => t.id in v).map((t) => [t.id, keptOf(v[t.id])])) as Got)
  } catch {
    return null
  }
}
export const chestText = (c: Chest) => JSON.stringify({ ...c.got, ...(c.tourist !== null && { tourist: c.tourist }) })
export function readChest(raw: string | null): Chest {
  const got = readTreasures(raw)
  const t = got && (JSON.parse(raw!) as Record<string, unknown>).tourist
  return { got: got ?? {}, tourist: Number.isFinite(t) ? (t as number) : null }
}
