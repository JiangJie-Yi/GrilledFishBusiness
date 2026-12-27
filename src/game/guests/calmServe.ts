/**
 * A customer kept waiting seen to, step by step (item 2023, the owner's, 2026-12-27: 「這邊給個回饋感不夠，如果送小菜會真的有人料理有人端去送。」). A press of
 * game/guests/calm's ways gave the patience back at the kitchen's next beat and said a line; the small dish was charged and out of stock there and
 * then, and never made, never carried, never before them.
 *
 * Now each way has its steps, seen as they're done (CALM_STEPS: the strip over their head, guestbar/calmStrip): a word, by whoever of the shop's nearest
 * and free; an apology, somebody gone over to them to bow; a dish on the house, an order like any other (bar's KITCHEN, `treat`): made at its station by
 * whoever makes it, set on the serving counter, carried out and set before them, eaten, only free of charge and ahead of what's ordered; a child's drink,
 * their own way to the fridge as it was (item 1293). What it gives back comes as it's done (GIVEN): the dish's in two halves, one on the word of it (they
 * wait for it), one once it's before them; all of it together what calm.ts says, as it always was.
 *
 * Pure: one such dish's way (Treat), each step taken once whatever the game's speed is; what it takes out of stock and what it costs the shop, once,
 * as the cook takes its food up; the kitchen's queue; how long one being seen to stays past the end of their patience.
 */
import { CALM, type CalmKind } from './calm'
import type { Face } from './guestFace'

/** the steps of each way, in their order */
export type CalmStep = 'word' | 'walk' | 'bow' | 'make' | 'carry' | 'there' | 'fetch' | 'got'
export const CALM_STEPS: Record<CalmKind, readonly CalmStep[]> = {
  greet: ['word'],
  sorry: ['walk', 'bow'],
  side: ['make', 'carry', 'there'],
  drink: ['fetch', 'got'],
}

/** of what a way gives back (calm's `back`), how much comes on the word of it; the rest once it's done */
const TOLD: Record<CalmKind, number> = { greet: 0, sorry: 0, side: 0.5, drink: 1 }
/** (item 2023) the share of their whole patience each way gives back, and when */
export const GIVEN: Record<CalmKind, { told: number; done: number }> = {
  greet: { told: CALM.greet.back * TOLD.greet, done: CALM.greet.back * (1 - TOLD.greet) },
  sorry: { told: CALM.sorry.back * TOLD.sorry, done: CALM.sorry.back * (1 - TOLD.sorry) },
  side: { told: CALM.side.back * TOLD.side, done: CALM.side.back * (1 - TOLD.side) },
  drink: { told: CALM.drink.back * TOLD.drink, done: CALM.drink.back * (1 - TOLD.drink) },
}
/** their wait's start moved on by `share` of their patience (`limit`), never past now (calm's calmedSince, by a share of its own) */
export const calmedBy = (since: number, now: number, limit: number, share: number) => Math.min(now, since + share * limit)

/** (the customers' clock, s) how long past the end of their patience somebody being seen to stays for it: nobody walks out on the one bowing to them, nor
 * on a dish on its way; no longer than this, whatever's holding it up */
export const CALM_HOLD: Record<CalmKind, number> = { greet: 8, sorry: 30, side: 70, drink: 0 }
export const staysFor = (over: number, kind: CalmKind | null) => kind !== null && over <= CALM_HOLD[kind]

/** how one just seen to looks for a while (a face of game/guests/guestFace's, none before they've eaten), so many steps easier than they did: from cross by way of a
 * flat face to a smile, or from in tears; with no face to ease (their patience hardly gone), a smile */
const EASIER: readonly (readonly Face[])[] = [['rage', 'cross', 'flat', 'smile'], ['cry', 'sad', 'flat', 'smile']]
export function easedFace(was: Face | null, up: number): Face | null {
  if (was === 'love' || up <= 0) return was
  const way = was === null ? null : EASIER.find((w) => w.includes(was))
  return way ? way[Math.min(way.length - 1, way.indexOf(was!) + up)] : 'smile'
}
/** how many steps each way eases them by, and for how long (ms) */
export const EASED_STEPS: Record<CalmKind, number> = { greet: 1, sorry: 2, side: 2, drink: 2 }
export const EASED_MS = 5000
export type Eased = { face: Face | null; until: number }

/** where a dish on the house has got to: asked for, being made, on the serving counter, in somebody's hands, before them; or let go of (they went first,
 * the shop shut, nothing left to make it of) */
export type TreatStage = 'asked' | 'making' | 'ready' | 'carried' | 'served' | 'off'
export type Treat = {
  guest: number
  seat: number
  /** the dish (data/kitchenDishes) */
  dish: string
  stage: TreatStage
  /** its food out of stock and its cost the shop's: once, as the cook takes it up */
  taken: boolean
  /** who's at it just now (one of the staff, 'owner'); null, nobody yet */
  by: string | null
}
export const newTreat = (guest: number, seat: number, dish: string): Treat => ({ guest, seat, dish, stage: 'asked', taken: false, by: null })
/** still to come: neither before them nor let go of */
export const treatOn = (t: Treat | undefined): t is Treat => !!t && t.stage !== 'served' && t.stage !== 'off'
/** which of its three steps (CALM_STEPS' `side`) it's at */
export const treatStep = (s: TreatStage) => (s === 'asked' || s === 'making' ? 0 : s === 'served' ? 2 : 1)

/** put in the kitchen's queue ahead of everything ordered, behind those on the house before it (whoever's at something finishes it first: the queue's only
 * looked at as a cook's free) */
export function queueTreat<T extends { treat?: boolean }>(want: T[], x: T) {
  let n = 0
  while (n < want.length && want[n].treat) n++
  want.splice(n, 0, x)
}

/** the cook takes its food up (`by`): whether it's now that it comes out of stock and is booked: the first time only (put back in the queue and begun
 * again, it was already) */
export function takeUp(t: Treat, by: string | null): boolean {
  if (t.stage !== 'asked') return false
  t.stage = 'making'
  t.by = by
  if (t.taken) return false
  return (t.taken = true)
}
/** made and set on the serving counter; nobody has it now */
export function setOut(t: Treat) { if (t.stage === 'making') { t.stage = 'ready'; t.by = null } }
/** taken up off the counter by `by`, on its way to them */
export function carryOut(t: Treat, by: string | null) { if (t.stage === 'ready' || t.stage === 'carried') { t.stage = 'carried'; t.by = by } }
/** set before them: what of their patience it gives back, once */
export function handOver(t: Treat): number {
  if (!treatOn(t)) return 0
  t.stage = 'served'
  return GIVEN.side.done
}
/** they've gone, the shop's shut, or there's nothing to make it of: nothing more of it. Not begun yet, it's out of the queue and has cost nothing; begun, it
 * goes as any dish does whose customer's gone, what it took stays taken. Whether there was anything to let go of */
export function letGo(t: Treat): boolean {
  if (!treatOn(t)) return false
  t.stage = 'off'
  t.by = null
  return true
}
/** nowhere to be found in the kitchen any more though it's on its way (whoever had it sent home, a hot update): back in the queue, `taken` kept, so begun
 * again it's not booked again */
export function backInQueue(t: Treat, found: boolean): boolean {
  if (found || !treatOn(t) || t.stage === 'asked') return false
  t.stage = 'asked'
  t.by = null
  return true
}

/** (ms) an apology waits this long for one of the floor's to come free before the owner makes it from his place, none of them free not at all; and this long at the most for anyone, said
 * then by whoever's nearest from where they are */
export const OWNER_AFTER = 2500, SORRY_MOST = 14000
/** who makes an apology nobody's off to yet, `waited` since it was asked for (or since they were last off their seat): nobody while they're off it, at the fridge or the toilet (nobody bows
 * to an empty stool); one of the floor's as they come free; the owner from his place; or a word of it called over by the nearest */
export function sorryBy(s: { away: boolean; waited: number; ownerIdle: boolean; anyFree: boolean }): 'nobody' | 'floor' | 'owner' | 'call' {
  if (s.away) return 'nobody'
  if (s.ownerIdle && (s.waited > OWNER_AFTER || !s.anyFree)) return 'owner'
  return s.waited > SORRY_MOST ? 'call' : 'floor'
}

/** one of the shop's who could see to them: how far off they are, whether their hands are free, and (the owner) worth coming that much further */
export type Free = { id: string; far: number; free: boolean }
/** the owner's word counts for more than the nearest server's: his from this much further off (m) */
export const OWNER_FIRST = 0.9
/** who says a word to them: the nearest with their hands free; nobody free, the nearest at all (over what they're at: a nod and the word) */
export function whoGreets(list: readonly Free[]): Free | null {
  let best: Free | null = null, at = Infinity
  for (const free of [true, false]) {
    for (const x of list) {
      const d = x.far - (x.id === 'owner' ? OWNER_FIRST : 0)
      if (x.free === free && d < at) { best = x; at = d }
    }
    if (best) return best
  }
  return best
}
