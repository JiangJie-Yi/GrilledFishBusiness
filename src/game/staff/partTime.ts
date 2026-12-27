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

/**
 * What there is for one of them to go to: goods left at the door carried in; the places left dirty; the sink (the washer, the basin, the used skewers); what's plated, a customer's rice and
 * soup, or a takeaway's box taken out to them; what's lying about (a drink on the floor, a paper cup); the aisle swept
 */
export type PartJob = 'boxes' | 'clear' | 'sink' | 'food' | 'bowls' | 'box' | 'strays' | 'sweep'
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
}

/** with one server in, or none (the other on their break, or gone home), how long what's ready waits before a part-timer takes it out, the one busy (the game's minutes); with two,
 * HELP_AFTER: it's waited too long whoever's it is */
export const SHORT_AFTER = HELPER_AFTER

/**
 * What a part-timer goes to, the first of these that can be had first. Goods at the door with nobody else to carry them in, before the owner has to; the sink, with nothing clean to serve in
 * or no room for the next tray; a place somebody on the bench is waiting for; what's ready and has waited too long for the servers, that which has waited the longest first; the other dirty
 * places; a hand with the boxes; with those done, whatever's ready with no server free for it, however short a while; the washing up; what's lying about; and with nothing at all to do, the
 * broom
 */
export function partJobs(s: PartSees): PartJob[] {
  const out: PartJob[] = []
  if (s.boxes === 'theirs') out.push('boxes')
  if (s.sink === 'now') out.push('sink')
  if (s.dirty > 0 && s.bench) out.push('clear')
  const after = s.servers < 2 ? SHORT_AFTER : HELP_AFTER
  // (stable: as long a wait, the food, then the bowls, then the box)
  const ready = s.free ? [] : ([['food', s.food], ['bowls', s.bowls], ['box', s.box]] as [PartJob, number][]).filter(([, m]) => m >= 0).sort((a, b) => b[1] - a[1])
  for (const [j, m] of ready) if (m >= after) out.push(j)
  if (s.dirty > 0 && !s.bench) out.push('clear')
  if (s.boxes === 'help') out.push('boxes')
  for (const [j, m] of ready) if (m < after) out.push(j)
  if (s.sink === 'due') out.push('sink')
  out.push('strays', 'sweep')
  return out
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
