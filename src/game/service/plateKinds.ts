/**
 * The shop's clean plates, kind by kind (item 1890, the owner's 「我看這邊的盤子都是圓型，但出餐都是方的?」): the racks and the low rack held a
 * number and showed that many round ones, whatever went out on them. Now each store of clean plates has so many of each kind (game/service/
 * plateSize), the very ones that go out, come back dirty and are washed: taken from one, there's one the fewer of that kind there. How many
 * plates there are, what one carries and when they go for more are as they were (game/service/plates). Pure rules.
 */
import { LOW_FULL, RACK_FULL } from './plates'
import { plateStep, type PlateKind } from './plateSize'

/** the kinds, the biggest first: as one stacks them, the small on the big */
export const PLATE_KINDS: readonly PlateKind[] = ['wide', 'long', 'round', 'mame']
export type Tally = Record<PlateKind, number>
export const noPlates = (): Tally => ({ wide: 0, long: 0, round: 0, mame: 0 })
export const plateTotal = (t: Readonly<Tally>) => t.wide + t.long + t.round + t.mame
export const tallyOf = (kinds: readonly PlateKind[]): Tally => { const t = noPlates(); for (const k of kinds) t[k]++; return t }
/** a store's plates one by one, the biggest first: as they're stacked, from the bottom */
export const stackOf = (t: Readonly<Tally>): PlateKind[] => PLATE_KINDS.flatMap((k) => Array.from({ length: t[k] }, () => k))
export const bigFirst = (kinds: readonly PlateKind[]): PlateKind[] => stackOf(tallyOf(kinds))

/** what the two dish racks hold full (plates' RACK_FULL) and the low rack by the cook table (LOW_FULL): most orders go out on a platter or a long
 * plate (an evening's plates: tests/e2e/_ware1890a.mjs), one or two things alone on a round or a little one */
export const RACK_SET: Readonly<Tally> = { wide: 74, long: 66, round: 36, mame: 24 }
export const LOW_SET: Readonly<Tally> = { wide: 7, long: 6, round: 4, mame: 3 }
/** what the plating place's stack is kept near */
const STACK_MIX: Readonly<Tally> = { wide: 3, long: 3, round: 1, mame: 1 }

/** a store of clean plates: how many of each kind, and in all (`n`; set as a number, as a check sets it from the console, the kinds go with it) */
export type PlateStore = { kinds: Tally; n: number }
export function plateStore(kinds: Readonly<Tally>, mix: Readonly<Tally> = kinds): PlateStore {
  return {
    kinds: { ...kinds },
    get n() { return plateTotal(this.kinds) },
    set n(v: number) {
      const by = Math.round(v) - plateTotal(this.kinds)
      if (by > 0) for (const k of pickKinds(by, { wide: by, long: by, round: by, mame: by }, this.kinds, [], mix)) this.kinds[k]++
      else for (let i = by; i < 0; i++) { const k = mostOf(this.kinds, mix); if (k) this.kinds[k]-- }
    },
  }
}
/** the kind there's most of against `mix`; none, null */
export function mostOf(t: Readonly<Tally>, mix: Readonly<Tally> = STACK_MIX): PlateKind | null {
  let best: PlateKind | null = null
  for (const k of PLATE_KINDS) if (t[k] > 0 && (!best || t[k] / Math.max(0.5, mix[k]) > t[best] / Math.max(0.5, mix[best]))) best = k
  return best
}
/**
 * Which `n` plates one takes from a store (`from`) for a place that has `have`: first the kinds the orders on their way want (`needs`, one a plate:
 * those the place hasn't got for them), then what the place is shortest of against its `mix`. The biggest first, as they're stacked in the hands
 */
export function pickKinds(n: number, from: Readonly<Tally>, have: Readonly<Tally>, needs: readonly PlateKind[] = [], mix: Readonly<Tally> = STACK_MIX): PlateKind[] {
  const left = { ...from }, there = { ...have }, got: PlateKind[] = [], spare = { ...have }
  const take = (k: PlateKind) => { got.push(k); left[k]--; there[k]++ }
  for (const k of needs) {
    if (spare[k] > 0) spare[k]--
    else if (left[k] > 0 && got.length < n) take(k)
  }
  while (got.length < n) {
    let best: PlateKind | null = null
    for (const k of PLATE_KINDS) if (left[k] > 0 && (!best || (there[k] + 0.5) / Math.max(0.01, mix[k]) < (there[best] + 0.5) / Math.max(0.01, mix[best]))) best = k
    if (!best) break
    take(best)
  }
  return bigFirst(got)
}
/** plates out of a store (what isn't there isn't taken), and into it: as many as there's room for (`full`) */
export function takeKinds(store: PlateStore, kinds: readonly PlateKind[]): PlateKind[] {
  const got: PlateKind[] = []
  for (const k of kinds) if (store.kinds[k] > 0) { store.kinds[k]--; got.push(k) }
  return got
}
export function putKinds(store: PlateStore, kinds: readonly PlateKind[], full = Infinity) {
  let n = store.n
  for (const k of kinds) if (n < full) { store.kinds[k]++; n++ }
}
/**
 * A plate of the kind an order's served on (`want`) off the plating place's stack. None of that kind on it, one of what it has most of is changed for one
 * from the nearest store with one (`stores`, the nearest first); none clean anywhere, the stack's one the fewer all the same (it goes out as that
 * kind: the shop has plenty, it doesn't come to it). False: the stack's bare
 */
export function layPlate(stack: PlateStore, want: PlateKind, stores: readonly PlateStore[] = []): boolean {
  if (stack.kinds[want] > 0) { stack.kinds[want]--; return true }
  const other = mostOf(stack.kinds)
  if (!other) return false
  stack.kinds[other]--
  const from = stores.find((s) => s.kinds[want] > 0)
  if (from) { from.kinds[want]--; from.kinds[other]++ }
  return true
}
/** the racks as the day starts: full but for the day's first washing up (`dirty` and in the basket: each its kind) */
export function racksAtStart(out: readonly PlateKind[]): Tally {
  const t = { ...RACK_SET }
  for (const k of out) if (t[k] > 0) t[k]--
  return t
}

/** how many of each kind stand on one of the two racks where they're seen: a pile of platters and one of the little ones on the upper shelf, the long
 * ones and the round ones stood in a row on the lower. The rest of what they hold are put by in the cupboard under them */
export const RACK_SHOWS: Readonly<Tally> = { wide: 13, long: 11, round: 5, mame: 10 }
/** what's seen of the racks' plates (`kinds`), the first rack's and the second's: each one gone is one the fewer there to see (not one of what's put by), the
 * second's first, down to a few; those are kept up from the cupboard as long as it has any */
export function rackShows(kinds: Readonly<Tally>, full: Readonly<Tally> = RACK_SET): [Tally, Tally] {
  const a = noPlates(), b = noPlates()
  for (const k of PLATE_KINDS) {
    const most = 2 * RACK_SHOWS[k], seen = Math.min(most, kinds[k], Math.max(3, most - Math.max(0, full[k] - kinds[k])))
    a[k] = Math.min(RACK_SHOWS[k], seen)
    b[k] = seen - a[k]
  }
  return [a, b]
}
/** how high each of a stack's plates stands over what it's on (the bar's metres), from the bottom */
export function stackHeights(kinds: readonly PlateKind[], out: number[] = []): number[] {
  out.length = kinds.length
  for (let i = 0, y = 0; i < kinds.length; i++) { if (i) y += plateStep(kinds[i - 1], kinds[i]); out[i] = y }
  return out
}
// (told at once if a set and a count part ways)
if (plateTotal(RACK_SET) !== RACK_FULL || plateTotal(LOW_SET) !== LOW_FULL) throw new Error('plateKinds: a set that is not its store full')
