// (item 1947, the owner's 「人物在吃東西的時候，明明是在喝飲品，但食物卻在減少; 被咬的感覺可以更真實、自然。」) A customer's meal: one thing at a time. A mouthful's
// of what's off the fire, of their rice or of a dish from the stove, a sip's of their drink, a mouthful of soup's of their soup; only what they're at lessens,
// and only as they're at it: taken up off the plate as the tips close on it, less by a bite as the teeth meet. It was three clocks (a portion off the fire gone in
// eight seconds from its first moment, rice and soup in twelve from being set down) that ran on whatever their hands were doing: a bowl of soup up in both
// hands, the fish going down on its plate.
//
// What's next, as it's eaten in Japan (三角食べ): their rice and their small dishes by turns between the mouthfuls of what's off the fire, a drink once there's
// something to wash down, their mouth empty and nothing left in the tips.
//
// Pure. GuestBar3D (guestbar/eating) tells each customer's on every frame; Roasting has the portion before them as far eaten as it says, SideBowls and Stove their
// rice, their soup and their dishes; scene/people/FolkFigure's hand goes by its clock, and roasting/morsel draws what's in the tips.
import { keep } from '@/game/system/hotKeep'

/** what a mouthful's of */
export type Act = 'grill' | 'rice' | 'side'

/** a mouthful's beats, of the whole of it (0..1; FolkFigure's hand goes by them): the tips close on it; the teeth meet; of a whole piece the half still in the
 * tips goes in after, once the first's been chewed a little; and it's off the lips, the one or the other */
export const PICK_K = 0.26, TEETH_K = 0.52, LAST_K = 0.74
/** where that is in the phases the figure and the chewing go by (game/guests/chew's AT_MOUTH: a mouthful runs from x.38, the hand at rest, to the next) */
export const PHASE_AT = 0.38

/** what's one thing in one piece (a rice ball, a slice of radish) goes in this many mouthfuls; a fillet in one more, a whole fish in two, a flake at a time */
export const CUTS = 4
const CUTS_OF: Record<string, number> = { Salmon: 5, Buri: 5, Gindara: 5, Squid: 5, Aji: 6, ExtraFish: 6, Hokke: 6, Mackerel: 6, Nodoguro: 6, Saury: 6,
  // (item 2024: the two ayu's three flakes each and their tails' end, the two opened sardines' the same; a lobster's tail, three mouthfuls out of each half of it, and its miso)
  Kinki: 6, OdoriAyu: 7, IseEbi: 7, ToroIwashi: 7,
  Threadfin: 6, Tachiuo: 6, Karasumi: 4, Sakuradai: 6, Amadai: 6, TunaKama: 6, Unagi: 5, Kue: 6 }
export const cutsOf = (id: string) => CUTS_OF[id] ?? CUTS
/** how a portion of `n` pieces goes, mouthful by mouthful: how many are gone by the end of each. A big one is two mouthfuls, its other half held in the tips
 * between them; thin ones and small go two at a time; what's all one (`n` 1) in as many as it's `cuts` */
const PLANS: readonly (readonly number[])[] = [[], [], [0.5, 1, 1.5, 2], [0.5, 1, 2, 3], [1, 2, 3, 4], [1, 2, 3, 4, 5], [1, 2, 3, 4, 6], [2, 4, 6, 7], [2, 4, 6, 8]]
const MADE = new Map<number, readonly number[]>()
export function mouthfuls(n: number, cuts = CUTS): readonly number[] {
  if (n > 1 && n < PLANS.length) return PLANS[n]
  const key = n > 1 ? n : -cuts
  let p = MADE.get(key)
  if (!p) { p = n > 1 ? Array.from({ length: Math.ceil(n / 2) }, (_, i) => Math.min(n, 2 * (i + 1))) : Array.from({ length: cuts }, (_, i) => (i + 1) / cuts); MADE.set(key, p) }
  return p
}
const planOf = (m: Pick<Meal, 'chunks' | 'cuts'>) => mouthfuls(m.chunks, m.cuts)
/** how long a mouthful takes (s): a portion in five a little less for each; their rice and what's in their small dishes less again. (Six seconds and a bit of it
 * to a portion: with their rice, a sip and a word between them, their dinner's over about when it always was) */
export const mouthfulS = (count: number) => (count >= 5 ? 1.3 : 1.55)
export const SMALL_S = 1.25
/** (one of two bites a little longer; a whole hand roll longer still) */
const sideS = (id: string) => (id === 'HandRoll' ? 2.2 : TWO_BITES.has(id) ? 1.55 : SMALL_S)

/** what's in the tips, of a portion's pieces in the order they're eaten: from the `from`th to before the `to`th (alike: none), `gone` of them eaten so far (in
 * pieces) */
export type InTips = { from: number; to: number; gone: number }
/** through a portion of `n` pieces (or of one, in `cuts` mouthfuls): `done` mouthfuls had and `k` (0..1) through the next; `held`: the half that's left of
 * one still in the tips */
export function inTips(n: number, done: number, k: number, held: boolean, out: InTips, cuts = CUTS): InTips {
  const plan = mouthfuls(n, cuts), was = done > 0 ? plan[Math.min(done, plan.length) - 1] : 0
  if (done >= plan.length) { out.from = out.to = out.gone = n; return out }
  const next = plan[done], first = twice(was, next) ? was + (next - was) / 2 : next
  out.from = Math.floor(was + 1e-6)
  out.to = k >= PICK_K || held ? Math.ceil(next - 1e-6) : out.from
  out.gone = k < TEETH_K ? was : k < LAST_K ? first : next
  return out
}
/** whether a mouthful from `was` to `next` pieces is two bites: a whole one, or two */
const twice = (was: number, next: number) => next - was > 0.75
/** and whether the one they're at is (the other half goes in after) */
export const secondBite = (m: Pick<Meal, 'of' | 'piece' | 'done' | 'chunks' | 'cuts' | 'dish' | 'ids'>) => (m.of === 'side' ? TWO_BITES.has(m.ids[m.dish] ?? '')
  : m.of === 'grill' && m.piece !== '' && m.done < planOf(m).length && twice(m.done > 0 ? planOf(m)[m.done - 1] : 0, planOf(m)[m.done]))

/** a bowl's last grains, a dish's last crumbs: nothing left to eat of it */
export const CRUMBS = 0.08
/** their rice's in four mouthfuls, their soup in two long ones; a dish from the stove's in as many as it's pieces, or four */
export const RICE_BITES = 4, SOUP_SIPS = 2
const SIDE_BITES: Record<string, number> = { Tamagoyaki: 5, Omurice: 5, Fries: 5, Edamame: 5, Tempura: 6, HandRoll: 2 }
export const sideBites = (id: string) => SIDE_BITES[id] ?? 4
/** (a slice of rolled omelette, a prawn in batter, a few chips, a hand roll: too big to go in whole, two bites of one mouthful) */
const TWO_BITES = new Set(['Tamagoyaki', 'Tempura', 'Fries', 'HandRoll'])
/** a hand roll and beans in their pods are eaten out of the hand, as a rice ball is */
const HAND_DISHES = new Set(['HandRoll', 'Edamame'])
export const handDish = (id: string | undefined) => id !== undefined && HAND_DISHES.has(id)
/** how many mouthfuls off the fire in a row before their rice or a small dish has a turn; and how many of anything before a drink, before some soup */
export const ROW = 2, DRY = 6, SUP_DRY = 2
/** and how many mouthfuls of a dish eaten with the hand, once it's begun on */
export const HAND_RUN = 3

export type Meal = {
  /** what this mouthful's of (null: between two), and which of the dishes from the stove */
  of: Act | null
  dish: number
  /** how many mouthfuls they've had, and how far through this one (0..1); how many times their teeth have met on something */
  no: number
  k: number
  bit: number
  /** in a row of what's off the fire; since their last drink or mouthful of soup; and what the last that wasn't off the fire was */
  row: number
  dry: number
  last: Act | null
  /** how many in a row out of a dish eaten with the hand (HAND_RUN of them before the chopsticks are taken up again) */
  run: number
  /** the portion off the fire they're at ('' none): how many pieces it's in (all one: in how many mouthfuls), how many mouthfuls of it they've had; what's left
   * of one still in the tips between two of them (or all of it, eaten out of the hand: a rice ball, `inHand`) */
  piece: string
  chunks: number
  cuts: number
  done: number
  held: boolean
  inHand: boolean
  /** what's left of their rice, their soup and each dish from the stove (0..1), and which dishes */
  rice: number
  soup: number
  sides: number[]
  ids: string[]
  /** when that rice and that soup were set down (`serve`: another bowl's a full one); how long they've had something to eat and no hand for it (s); and how long
   * they've held off the next mouthful for a word of theirs (s) */
  riceAt: number
  soupAt: number
  stuck: number
  hush: number
  /** (item 2037) and how long for something else due of their hand (s) */
  due: number
  /** when the last mouthful of soup that's been counted was begun (the caller's own mark) */
  supAt: number
}
export const newMeal = (): Meal => ({ of: null, dish: 0, no: 0, k: 0, bit: 0, row: 0, dry: 0, last: null, run: 0, piece: '', chunks: 1, cuts: CUTS, done: 0, held: false, inHand: false,
  rice: 0, soup: 0, sides: [], ids: [], riceAt: -1, soupAt: -1, stuck: 0, hush: 0, due: 0, supAt: -1 })
const NO_DISHES: readonly string[] = []
/** what's at their place besides, as it's set down and taken away: their rice and their soup (when each was set down, or none), their dishes from the stove (in
 * the order they came) */
export function serve(m: Meal, riceAt: number | undefined, soupAt: number | undefined, dishes: readonly string[] = NO_DISHES) {
  if ((riceAt ?? -1) !== m.riceAt) { m.riceAt = riceAt ?? -1; m.rice = riceAt === undefined ? 0 : 1 }
  if ((soupAt ?? -1) !== m.soupAt) { m.soupAt = soupAt ?? -1; m.soup = soupAt === undefined ? 0 : 1 }
  for (let i = 0; i < dishes.length; i++) if (m.ids[i] !== dishes[i]) { m.ids[i] = dishes[i]; m.sides[i] = 1 }
  if (m.ids.length > dishes.length) m.ids.length = m.sides.length = dishes.length
}

/** the clock the figure's hand and jaw go by (chew's phases) */
export const mealPhase = (m: Meal) => m.no + PHASE_AT + m.k

/** a portion begun (`key`): in `chunks` pieces (all one: in `cuts` mouthfuls), `eaten` (0..1) of it gone already (a page loaded in the middle of it) */
export function beginPiece(m: Meal, key: string, chunks: number, eaten: number, inHand = false, cuts = CUTS) {
  m.piece = key
  m.chunks = Math.max(1, chunks)
  m.cuts = cuts
  m.inHand = inHand
  m.held = false
  const plan = planOf(m)
  m.done = 0
  while (m.done < plan.length - 1 && plan[m.done] / m.chunks <= eaten + 1e-3) m.done++
}
const TIPS: InTips = { from: 0, to: 0, gone: 0 }
/** how much of the portion they're at is gone (0..1): less by a bite as the teeth meet */
export const pieceEaten = (m: Meal) => tipsOf(m).gone / m.chunks
/** what of it's in the tips now (the one object, told afresh) */
export const tipsOf = (m: Meal) => inTips(m.chunks, m.done, m.of === 'grill' ? m.k : 0, m.held, TIPS, m.cuts)
/** all of it had, the last mouthful over */
export const pieceDone = (m: Meal) => m.done >= planOf(m).length
/** where one they won't finish is put down (`stopAt`, 0..1 of it): the nearest whole mouthful to it, some eaten and some left */
export function stopsAt(m: Meal, stopAt: number) {
  const plan = planOf(m)
  let best = plan[0]
  for (let i = 0; i < plan.length - 1; i++) if (Math.abs(plan[i] / m.chunks - stopAt) < Math.abs(best / m.chunks - stopAt) - 1e-6) best = plan[i]
  return best / m.chunks
}
/** the portion's done with (eaten, or put down) */
export function endPiece(m: Meal) { m.piece = ''; m.inHand = m.held = false; if (m.of === 'grill') { m.of = null; m.k = 0 } }

/** what's before them this frame: whether they can go on with it (`ready`: the chopsticks in hand, or the hand free for a rice ball, and at nothing else);
 * whether something else is due (`wait`: a drink, their soup, the soy, up off their stool), no new mouthful begun; `hurry`, the shop shutting */
export type Table = { ready: boolean; wait: boolean; hurry: boolean }

/** a word of theirs being said, the next mouthful waits on it, but not for long (s, of the shop's): they say it and eat on (a long one at five times the pace had
 * their food going cold before them) */
export const HUSH_S = 1.5
/** whether it does this frame (`dt` on): `talking`, a word of theirs up */
export function hushed(m: Meal, talking: boolean, dt: number) {
  m.hush = !talking ? 0 : m.of === null ? m.hush + dt : m.hush
  return talking && m.hush < HUSH_S
}

/** (item 2037) something else due of their hand (their drink, a bottle to open, up off their stool), the next mouthful waits on it too, but not for ever (s, of the
 * shop's): one whose drink was never taken up sat before what they'd begun on till morning */
export const DUE_S = 10
/** whether it does this frame (`dt` on): `due`, something is */
export function waitsDue(m: Meal, due: boolean, dt: number) {
  m.due = !due ? 0 : m.of === null ? m.due + dt : m.due
  return due && m.due < DUE_S
}

const sideLeft = (m: Meal) => { for (let i = 0; i < m.sides.length; i++) if (m.sides[i] > CRUMBS) return i; return -1 }
/** something of their rice, their soup or their dishes still to eat, or the last of it on its way to the mouth */
export const sidesLeft = (m: Meal) => m.rice > CRUMBS || m.soup > CRUMBS || sideLeft(m) >= 0 || m.of === 'rice' || m.of === 'side'

/** which of their dishes they're at, or go to next (-1: none left) */
export const dishAt = (m: Meal) => (m.of === 'side' ? m.dish : sideLeft(m))

/** what their next mouthful's of: none, nothing before them (their soup's drunk, not eaten) */
export function nextOf(m: Meal, hurry = false): Act | null {
  const grill = m.piece !== '' && !pieceDone(m), rice = m.rice > CRUMBS, side = sideLeft(m) >= 0
  // (their fingers in the beans already: a few of them before the chopsticks are taken up again)
  if (side && !m.held && !hurry && m.run > 0 && m.run < HAND_RUN && handDish(m.ids[sideLeft(m)])) return 'side'
  if (grill && (m.held || hurry || m.row < ROW || (!rice && !side))) return 'grill'
  if (rice && (!side || m.last !== 'rice')) return 'rice'
  return side ? 'side' : grill ? 'grill' : null
}

/** something before them to eat (their soup's drunk, not eaten): a mouthful under way, or a next one there */
export const toEat = (m: Meal | undefined) => !!m && (m.of !== null || m.held || nextOf(m) !== null)

/** what they're at, or at next, is eaten out of the hand (a rice ball, a hand roll): their chopsticks left on the rest for it */
export const byHand = (m: Meal | undefined) => {
  if (!m) return false
  const act = m.held ? 'grill' : m.of ?? nextOf(m)
  return act === 'grill' ? m.inHand && m.piece !== '' : act === 'side' && handDish(m.ids[dishAt(m)])
}
/** between two mouthfuls, nothing in the tips: the hand free for something else */
export const between = (m: Meal | undefined) => !m || (m.of === null && !m.held)
/** whether a drink (or, `least` SUP_DRY, a mouthful of soup) fits now: between two mouthfuls, and with more before them only once there's something to wash
 * down (with their food just set down and their chopsticks still on the rest, one sip after another had it going cold) */
export const drinkFits = (m: Meal | undefined, least = DRY) => between(m) && (!m || m.dry >= least || nextOf(m) === null)
/** they've had a drink; a mouthful of soup (`SOUP_SIPS` to the bowl) */
export function drank(m: Meal) { m.dry = 0 }
export function supped(m: Meal) { m.dry = 0; m.soup = less(m.soup, SOUP_SIPS) }

const over = (m: Meal) => {
  if (m.of === 'grill') {
    m.row++
    if (m.piece) {
      const plan = planOf(m)
      m.done = Math.min(plan.length, m.done + 1)
      m.held = m.done < plan.length && (m.inHand || (m.chunks > 1 && plan[m.done - 1] % 1 > 1e-6))
    }
  } else { m.row = 0; m.last = m.of }
  m.run = m.of === 'side' && handDish(m.ids[m.dish]) ? m.run + 1 : 0
  m.no++; m.dry++; m.of = null; m.k = 0
}
/** a frame on (`dt`, the shop's seconds): the mouthful under way further along, its food less as the teeth meet; over, the next one chosen */
export function stepMeal(m: Meal, dt: number, t: Table) {
  if (!t.ready) {
    // (the hand's gone to something else, or they're up off their stool: bitten off, it's had; not yet, it's back on its plate)
    if (m.of !== null && m.k >= TEETH_K) over(m)
    m.of = null; m.k = 0; m.held = false
    return
  }
  if (m.of === null) {
    if (t.wait && !m.held) return
    m.of = nextOf(m, t.hurry)
    m.k = 0
    if (m.of === null) return
    if (m.of === 'side') m.dish = sideLeft(m)
  }
  const was = m.k
  m.k = Math.min(1, m.k + (dt / (m.of === 'grill' ? mouthfulS(planOf(m).length) : m.of === 'side' ? sideS(m.ids[m.dish] ?? '') : SMALL_S)) * (t.hurry ? 3 : 1))
  if (was < LAST_K && m.k >= LAST_K && secondBite(m)) m.bit++
  if (was < TEETH_K && m.k >= TEETH_K) {
    m.bit++
    if (m.of === 'rice') m.rice = less(m.rice, RICE_BITES)
    else if (m.of === 'side') m.sides[m.dish] = less(m.sides[m.dish] ?? 0, sideBites(m.ids[m.dish] ?? ''))
  }
  if (m.k >= 1) over(m)
}
/** what's to be seen in their bowl of soup: less as it goes down (`down`, 0..1 of this mouthful) */
export const soupSeen = (m: Meal, down: number) => (down > 0 ? m.soup + (less(m.soup, SOUP_SIPS) - m.soup) * Math.min(1, down) : m.soup)
const less = (left: number, bites: number) => { const x = left - 1 / bites; return x < CRUMBS ? 0 : x }

/** what's to be seen in their bowl of rice, or on a dish: a mouthful less from when it's in the tips */
export const riceSeen = (m: Meal) => (m.of === 'rice' && m.k >= PICK_K && m.k < TEETH_K ? less(m.rice, RICE_BITES) : m.rice)
export const sideSeen = (m: Meal, i: number) => {
  const x = m.sides[i] ?? 1
  return m.of === 'side' && m.dish === i && m.k >= PICK_K && m.k < TEETH_K ? less(x, sideBites(m.ids[i] ?? '')) : x
}

/** each customer at their meal, by their id; and how much is left of each bowl and dish set at a place, by its key (`rice:3`, `soup:3`, `dish:3:0`) */
export const MEALS = keep(import.meta.hot, 'MEALS', new Map<number, Meal>())
export const LEFT = keep(import.meta.hot, 'LEFT', new Map<string, number>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __meals: MEALS, __left: LEFT })
