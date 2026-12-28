/**
 * (Item 2029, the owner's 「增加兩個工讀生的位置，因為是工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些但能力值不會太高(魅力除外)，薪水條件也不會太高，一般會希望能供住。」) The part-timers (工讀生,
 * アルバイト): two at the most, both in on the one night if they're down for it. They walk, carry and wash as the floor's servers do (GuestBar3D's one loop); only what they go to first is
 * their own, and it's here.
 *
 * What holds the shop back is places left dirty, not the cooking (item 1902): so a customer's place first, once they've gone, then the washing up it makes, then the floor. The food's the
 * servers' to carry; a part-timer lends a hand with it only where they can't keep up, or one of them's out on their break. Never the fire, the skewers, the seasoning or the till.
 */
import { HELP_AFTER, HELPER_AFTER } from '@/game/kitchen/kitchenCrew'
import { dutyOf, SINK_FULL, type Duty } from '@/game/service/plates'
import type { StockChore } from '@/game/stock/stocker'

/**
 * What there is for one of them to go to: goods left at the door carried in; the places left dirty; the sink (the washer, the basin, the used skewers); with no stock keeper in, his round (the
 * toilets' paper, the bins, the fridges, the water: stockPresses); what's plated, a customer's rice and soup, or a takeaway's box taken out to them; what's lying about (a drink on the floor, a
 * paper cup); the aisle swept
 */
export type PartJob = 'boxes' | 'clear' | 'sink' | 'stock' | 'food' | 'bowls' | 'box' | 'strays' | 'sweep'
export type PartSees = {
  /** (item 1999) goods standing at the door: theirs to carry in (nobody in whose job it is), or a hand with it; null none */
  boxes?: 'theirs' | 'help' | null
  /** how many places are dirty, their customers gone and nobody on the way to them; whether somebody's on the bench waiting for a seat */
  dirty: number
  bench: boolean
  /** the floor's servers: how many are in (not one on their break or off home), and whether one of them has a hand free */
  servers: number
  free: boolean
  /** how long the oldest of each has waited (the game's minutes; -1 none): the plate at the plating place, a customer's rice and soup (to be filled, or filled and stood at the counter),
   * a takeaway's customer for the box that's packed for them */
  food: number
  bowls: number
  box: number
  /** what the sink wants: `now`, no clean bowls left of a kind, or no room in it for another tray of dirty plates; `due`, a load for the washer, one done in it, the skewers to wash */
  sink: 'now' | 'due' | null
  /** with no stock keeper in, what he'd be seeing to: whether it presses (stockPresses), and how long it's waited (the game's minutes). None: nothing, or he's in, or it's the other part-timer's */
  stock?: { now: boolean; waited: number } | null
}

/** with one server in, or none (the other on their break, or gone home), how long what's ready waits before a part-timer takes it out, the one busy (the game's minutes); with two,
 * HELP_AFTER: it's waited too long whoever's it is */
export const SHORT_AFTER = HELPER_AFTER
/** what of the stock keeper's round doesn't press goes after the washing up, till it's waited so long (the game's minutes): there's always another load, and it'd never have its turn */
export const STOCK_LATE = 20

/**
 * What a part-timer goes to, the first of these that can be had first. Goods at the door with nobody else to carry them in, before the owner has to; the sink, with nothing clean to serve in
 * or no room for the next tray; a place somebody on the bench is waiting for; what of the stock keeper's round presses, with him not in; what's ready and has waited too long for the servers,
 * that which has waited the longest first; the other dirty places; a hand with the boxes; with those done, whatever's ready with no server free for it, however short a while; the washing up,
 * and the rest of the stock keeper's round after it, or before it once that's waited long enough; what's lying about; and with nothing at all to do, the broom
 */
export function partJobs(s: PartSees): PartJob[] {
  const out: PartJob[] = []
  if (s.boxes === 'theirs') out.push('boxes')
  if (s.sink === 'now') out.push('sink')
  if (s.dirty > 0 && s.bench) out.push('clear')
  if (s.stock?.now) out.push('stock')
  const after = s.servers < 2 ? SHORT_AFTER : HELP_AFTER
  // (stable: as long a wait, the food, then the bowls, then the box)
  const ready = s.free ? [] : ([['food', s.food], ['bowls', s.bowls], ['box', s.box]] as [PartJob, number][]).filter(([, m]) => m >= 0).sort((a, b) => b[1] - a[1])
  for (const [j, m] of ready) if (m >= after) out.push(j)
  if (s.dirty > 0 && !s.bench) out.push('clear')
  if (s.boxes === 'help') out.push('boxes')
  for (const [j, m] of ready) if (m < after) out.push(j)
  const due = !!s.stock && !s.stock.now, late = due && s.stock!.waited >= STOCK_LATE
  if (late) out.push('stock')
  if (s.sink === 'due') out.push('sink')
  if (due && !late) out.push('stock')
  out.push('strays', 'sweep')
  return out
}

/**
 * With no stock keeper in, his round (game/stock/stocker's stockerChore) is a part-timer's: whether the next of it presses, somebody being held up by it: what's asked for at the drinks' panel
 * (`asked`), a toilet's paper, the water, the paper cups, the rice, a bin by the sink that's full, a drink with none left out in the fridges (`gone`, so many places standing empty that could be
 * filled). The rest (the fridges topped up, the tissues, the used cups) when there's a moment
 */
export const stockPresses = (c: NonNullable<StockChore>, asked: boolean, gone: number) =>
  asked || c.kind === 'roll' || c.kind === 'jug' || c.kind === 'cups' || c.kind === 'rice' || c.kind === 'bin' || (c.kind === 'drinks' && gone > 0)
/** out on that round, one job of it done: whether the rest's left for now and they come back to the floor: goods stood at the door for them to carry in, nothing clean to serve in or no room
 * in the sink, a dirty place somebody on the bench is waiting for, or two of them dirty in any case */
export const calledBack = (s: Pick<PartSees, 'boxes' | 'dirty' | 'bench' | 'sink'>) => s.boxes === 'theirs' || s.sink === 'now' || s.dirty >= 2 || (s.dirty > 0 && s.bench)
/** (with item 1999) who's in first of all those a day begins with, for what the vans have put down by the front door that afternoon: the stock keeper; with none, the first part-timer */
export function portersOf(wanted: readonly { id: string; role: string }[]): string[] {
  const keepers = wanted.filter((w) => w.role === 'stock')
  return (keepers.length ? keepers : wanted.filter((w) => w.role === 'part').slice(0, 1)).map((w) => w.id)
}
/** whose of the part-timers in it is (their places in order, null for an empty one; `off`, on their way home or out on their break): the second's, the first of them kept for the floor */
export function stockBy<W extends { off?: boolean }>(places: readonly (W | null | undefined)[]): W | null {
  for (let i = places.length - 1; i >= 0; i--) { const w = places[i]; if (w && !w.off) return w }
  return null
}

/**
 * What the floor's server `k` of `servers` is on with `parts` part-timers in and at it (none on a break, none off home): the floor, both of them, the seating and the serving first and the
 * sink his; with none, or the sink so full (`sink`) that he's not keeping up with it, one on the floor and one at the dishes as they always were (plates' dutyOf)
 */
export const dutyBeside = (k: number, servers: number, parts: number, sink: number): Duty => (parts > 0 && sink < SINK_FULL ? 'floor' : dutyOf(k, servers))

/**
 * With nothing else to do and customers in, whether they fetch the broom: so many of the game's minutes since the aisle was last swept (`since`: the getting ready's, or a round of theirs),
 * and as many stretches of it at least with nobody at them nor eating near by (`ready`): not to the stock room and back for the one
 */
export const SWEEP_EVERY = 60, SWEEP_WORTH = 3
export const sweepsNow = (since: number, ready: number) => since >= SWEEP_EVERY && ready >= SWEEP_WORTH
