// (item 2025, the owner's 「照他的擺法調整，烤法也改沒關係。然後最重要的是前置作業，由此可知營業前備料方法」, of the film he showed: a robatayaki in Hakata getting its hearth ready) The hearth made
// ready each afternoon, by the owner himself, before anybody's in: last night's charcoal out of it; its bed of salt dug over and the lumps the night's fat baked hard thrown away; the air
// pipe the fire stands on pulled, knocked clear and rubbed clean; the old salt sifted back; new salt poured in (game/stock/bedSalt); pressed flat with a block; combed into rings from the
// middle out; the guard wiped, the charcoal built up crosswise; lit; and a handful of salt let fall over it from high up. Nine steps, the last two each in two parts, of which the laying of the
// charcoal and the lighting were there already (./fireTend's lightStep) and go on from here.
//
// He's never hurried: begun late, he does each step with fewer strokes, every stroke as unhurried as ever; begun too late for that, he only combs it over. Pure: when, in what order, how
// long, and how the bed stands at any moment of it. How he moves, and the bed itself, are shops/grill's.
import type { HearthStep } from '@/data/hearthText'
import { OPEN_AT } from '@/game/world/hours'
import { SALT } from './hearthBox'
import { KINDLING, LIGHT_AT, STICK_EACH_S } from './fireTend'

export type { HearthStep }
/** which of the nine each is */
export const STEP_NO: Readonly<Record<HearthStep, number>> = { stubs: 1, dig: 2, tube: 3, sieve: 4, pour: 5, press: 6, comb: 7, guard: 8, tower: 8, light: 9, last: 9 }
export const STEPS = 9

// ---- how long each takes (s: the game's minutes at its own speed)
/** where he's stood: at the bed, in the third cook's bay (the irons, the little things on the tray and the sieve all to hand there); before the tools' stand by the bay's mouth, where what's on a
 * pole is; round at its open side, where the sacks of salt lie */
export type HearthSpot = 'bay' | 'stand' | 'sacks'
/** from one of them to another (s) */
const WALK_S = { 'bay stand': 0.9, 'bay sacks': 2, 'stand sacks': 1.6 } as const
export const walkS = (a: HearthSpot, b: HearthSpot) => (a === b ? 0 : (WALK_S as Record<string, number>)[`${a} ${b}`] ?? (WALK_S as Record<string, number>)[`${b} ${a}`])
/** the tool taken up and at the bed with it (`take`), a stroke of it (`each`), how many (as many as there's time for, no fewer than `least`), and the tool put back (`put`); `at`: where it's kept */
type Work = { take: number; each: number; full: number; least: number; put: number; at: HearthSpot }
export const WORK: Readonly<Record<Exclude<HearthStep, 'pour' | 'tower' | 'light' | 'last'>, Work>> = {
  // (a stub or two at a time with the tongs, into the pail)
  stubs: { take: 1.6, each: 2.1, full: 4, least: 4, put: 1.9, at: 'bay' },
  // (the shovel through it and over, out and back, and the last two the lumps lifted out on it)
  dig: { take: 2.6, each: 2.2, full: 6, least: 6, put: 3.1, at: 'stand' },
  // (pulled up out of the salt with the irons, knocked with a mallet over the pail, turned in a cloth, and stood back in)
  tube: { take: 4.15, each: 1, full: 6, least: 3, put: 4.7, at: 'bay' },
  // (a sieveful out of the bed, shaken through over it)
  sieve: { take: 1.8, each: 1.9, full: 4, least: 2, put: 3.35, at: 'bay' },
  // (the new salt pushed out to the edges, and then all of it pressed, a block's width at a time)
  press: { take: 2.6, each: 1.6, full: 8, least: 7, put: 2.6, at: 'stand' },
  // (a ring at a time from the middle out: all of them, or the edge of it's left bare)
  comb: { take: 2.6, each: 4.6, full: 5, least: 5, put: 2.6, at: 'stand' },
  // (one long wipe along it, up and down as it goes)
  guard: { take: 2.8, each: 1.3, full: 3, least: 2, put: 2.8, at: 'stand' },
}
/** a bag: taken up off the stand in both arms, laid on the frame, cut open and tipped in, and folded up and put back there */
export const POUR = { take: 3.9, each: 6.1, put: 3.6 } as const
/** of the digging's strokes, the lumps' */
export const LUMPS = 2
/** something lying on the bed for him to take out of it with the irons (the fire's frame, turned to the table): its middle, which way it points, how long, how thick (its half); `real`: one of the
 * fire's own sticks, as it lies there, not one of last night's burnt short */
export type Lying = { p: readonly [number, number, number]; way: readonly [number, number, number]; long: number; r: number; real?: boolean }
/** last night's, burnt short, the first and the last of them side by side: he has them both at once */
export const STUBS: readonly Lying[] = ([[0.42, 0.13, -0.25, 0.13], [0.34, -0.21, -0.1, 0.16], [0.2, 0.24, -0.5, 0.12], [0.2, -0.05, 0.1, 0.15], [0.4, 0.075, -0.2, 0.11]] as const).map(([x, z, a, long]) =>
  ({ p: [x, SALT.y + 0.026, z], way: [Math.cos(a), 0, Math.sin(a)], long, r: 0.026 }))
/** which of the steps' strokes has the `j`th of them */
export const pickOf = (j: number, strokes: number) => (j < strokes ? j : j - (STUBS.length - 1))
/** the handful of salt at the end: taken up, held high, let fall, his hands together */
export const LAST_S = 4.2

/** one step of it: from when to when (s since he began), its strokes; so much of it at the start getting there with its tool, and at the end putting that back */
export type HearthPart = { id: HearthStep; from: number; to: number; strokes: number; take: number; put: number }
/** `s`: all of it; `kind`: the whole of it; only last night's charcoal out and combed over (`quick`); nothing on it since it was last made ready, and only combed over and the guard wiped
 * (`dust`); nothing at all; `bags` of new salt poured, of so many `wanted` */
export type HearthPlan = { parts: HearthPart[]; s: number; bags: number; wanted: number; kind: 'full' | 'quick' | 'dust' | 'none'
  /** what's to be taken out of the bed, in order; how many sacks there are on the stand to begin with (else as many as he pours) */
  lies: readonly Lying[]; pile?: number }
const nothing = (wanted: number): HearthPlan => ({ parts: [], s: 0, bags: 0, wanted, kind: 'none', lies: [] })

/** the hearth's the owner's to make ready from noon: four hours and a half before the doors open. (From one it was: on to the next day with him abed, he was half an hour getting up, folding
 * his futon away and coming to it, and past FULL_LAST: the rings combed over and no more, whoever watched for it. And from half past twelve: just in from the market as the day began (item 2032),
 * it was past one before he was at it, and the doors opened on a tower not lit yet) */
export const PREP_FROM = OPEN_AT - 270
/** the bed's to be laid by the time the charcoal goes on it */
export const BED_BY = LIGHT_AT
/** building the charcoal up, lighting it and seeing it catch, and the last handful: what's still to come before the doors open; and, as he's seen to take, his way home from the bed and round to
 * the crate, and one thing or another he's called to */
const AFTER_S = KINDLING * STICK_EACH_S + 16 + 27
type Id = keyof typeof WORK
const FULL: readonly Id[] = ['stubs', 'dig', 'tube', 'sieve', 'press', 'comb', 'guard']
const QUICK: readonly Id[] = ['stubs', 'comb'], DUST: readonly Id[] = ['comb', 'guard']
/** the steps laid one after another, each its strokes; the new bags' before it's pressed; he starts wherever the first one's tool is */
function lay(ids: readonly Id[], strokes: Readonly<Record<Id, number>>, bags: number) {
  const parts: HearthPart[] = []
  let at = 0, by: HearthSpot = WORK[ids[0]].at
  const add = (id: HearthStep, w: { take: number; each: number; put: number }, n: number, place: HearthSpot) => {
    const take = w.take + walkS(by, place), to = at + take + n * w.each + w.put
    parts.push({ id, from: at, to, strokes: n, take, put: w.put })
    at = to; by = place
  }
  for (const id of ids) {
    if (id === 'press') for (let k = 0; k < bags; k++) add('pour', POUR, 1, 'sacks')
    add(id, WORK[id], strokes[id], WORK[id].at)
  }
  return { parts, s: at }
}
const strokesOf = (k: 'full' | 'least') => Object.fromEntries(Object.entries(WORK).map(([id, w]) => [id, w[k]])) as Record<Id, number>
/** no later than this for the whole of it (with fewest strokes, and two bags of salt), and for a comb over it */
export const FULL_LAST = Math.floor(OPEN_AT - AFTER_S - lay(FULL, strokesOf('least'), 2).s)
export const QUICK_LAST = Math.floor(OPEN_AT - AFTER_S - lay(QUICK, strokesOf('least'), 0).s)

/**
 * What he does, begun at `minute` (of the day) with `bags` of new salt in the store of the `wanted`. All of it, in as many strokes as there's time for before the charcoal's to go on; begun
 * too late for that, only last night's charcoal out and the rings combed; later still, nothing (none of the bed's touched). No salt: none poured, the old's sifted and does again. `used`: a
 * fire's been on it since he last did it (usedBed); `sticks`: the fire's own still on it, taken out first, one by one
 */
export function planHearth(minute: number, bags: number, wanted = Math.max(1, bags), used = true, sticks: readonly Lying[] = []): HearthPlan {
  if (minute > QUICK_LAST) return nothing(wanted)
  const kind = !used ? 'dust' : minute > FULL_LAST ? 'quick' : 'full', ids = kind === 'dust' ? DUST : kind === 'quick' ? QUICK : FULL
  const poured = kind === 'full' ? Math.max(0, Math.min(bags, wanted)) : 0
  const strokes = strokesOf('full'), least = strokesOf('least')
  strokes.stubs = least.stubs += sticks.length
  // (a stroke off whichever has most over its least, till it fits)
  let s = lay(ids, strokes, poured).s
  const room = Math.max(0, BED_BY - minute)
  while (s > room) {
    const id = ids.reduce((a, b) => (strokes[b] / least[b] > strokes[a] / least[a] ? b : a))
    if (strokes[id] <= least[id]) break
    strokes[id]--
    s -= WORK[id].each
  }
  return { ...lay(ids, strokes, poured), bags: poured, wanted, kind, lies: kind === 'dust' ? [] : [...sticks, ...STUBS] }
}

// ---- where he's got to
/** the step he's at, `t` s in: fetching what it takes, at the `stroke`th stroke of it (0 the first), or putting it back; `k` how far through that */
export type HearthNow = { i: number; id: HearthStep | null; phase: 'take' | 'work' | 'put'; stroke: number; k: number }
export const newHearthNow = (): HearthNow => ({ i: -1, id: null, phase: 'take', stroke: 0, k: 0 })
export function hearthAt(plan: HearthPlan, t: number, out: HearthNow = newHearthNow()): HearthNow {
  const i = plan.parts.findIndex((p) => t < p.to)
  if (i < 0) { out.i = plan.parts.length; out.id = null; out.phase = 'put'; out.stroke = 0; out.k = 1; return out }
  const p = plan.parts[i], u = Math.max(0, t - p.from), long = p.to - p.from
  out.i = i; out.id = p.id
  if (u < p.take) { out.phase = 'take'; out.stroke = 0; out.k = u / p.take } else if (u >= long - p.put) { out.phase = 'put'; out.stroke = p.strokes - 1; out.k = Math.min(1, (u - long + p.put) / p.put) } else {
    const x = ((u - p.take) / (long - p.take - p.put)) * p.strokes
    out.phase = 'work'; out.stroke = Math.min(p.strokes - 1, Math.floor(x)); out.k = x - out.stroke
  }
  return out
}
/** how far through the whole of a step's strokes that is (0 while its tool's fetched, 1 as it's put back) */
const through = (n: HearthNow, strokes: number) => (n.phase === 'take' ? 0 : n.phase === 'put' ? 1 : (n.stroke + n.k) / strokes)

// ---- the bed
/** how the hearth's bed stands, each from none to all of it: last night's charcoal lying in it; the crust of baked fat round the middle; how rough it lies (dug over, furrows and lumps);
 * the air pipe out of it, and the soot on the pipe; new salt in a heap in the middle, not spread yet; how full it is; the rings combed in it, from the middle out; how clean the guard is */
export type Bed = { stubs: number; crust: number; rough: number; tubeUp: number; soot: number; heap: number; fill: number; rings: number; guard: number }
/** as it is with everything done */
export const freshBed = (): Bed => ({ stubs: 0, crust: 0, rough: 0, tubeUp: 0, soot: 0, heap: 0, fill: 1, rings: 1, guard: 1 })
/** a new shop's: a fire tried on it the night before (so there's all of it to do the first afternoon too) */
export const TRIED = 0.35
export const firstBed = (): Bed => wornBed(freshBed(), TRIED)
/** whether there's been a fire on it since it was last made ready */
export const usedBed = (b: Readonly<Bed>) => b.stubs > 0.02 || b.crust > 0.02
/** how worn it is (0..1) with a fire on it these `lit` minutes of the game's, so many pieces cooked over it: his own fish at noon, a third of the way, most of that in its first half hour; a
 * night's business, all of it */
export const wearOf = (lit: number, cooked: number) => (lit <= 0 ? 0 : Math.min(1, 0.25 * Math.min(1, lit / 25) + lit / 1000 + cooked / 200))
/** how much of it goes out with the lumps; how rough it still lies sifted, not pressed yet; how low it may get with no new salt day after day */
export const LUMPS_FILL = 0.3, SIFTED = 0.45, FILL_LEAST = 0.4
/** how far through a bag's own time it's cut open and begins to tip out, and is empty: what's left of it, the heap settles where it's to be spread from */
export const TIP = [0.53, 0.86] as const
/** after so much of a night over it (0..1: a busy one's customers): its rings gone round the fire, the crust baked in it, soot in the pipe, the guard spattered */
export const wornBed = (b: Readonly<Bed>, night: number): Bed => {
  const k = Math.min(1, Math.max(0, night))
  return { ...b, stubs: Math.max(b.stubs, Math.min(1, k * 3)), crust: Math.max(b.crust, k), soot: Math.max(b.soot, Math.min(1, k * 1.5)), rings: Math.min(b.rings, 1 - 0.75 * k), guard: Math.min(b.guard, 1 - 0.7 * k) }
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** what `part` does to the bed it finds, `n` into it (into `b`) */
function work(b: Bed, part: HearthPart, n: HearthNow, plan: HearthPlan) {
  const k = through(n, part.strokes)
  switch (part.id) {
    case 'stubs': b.stubs *= 1 - k; break
    case 'dig': {
      const lumps = Math.min(LUMPS, part.strokes - 1), dug = part.strokes - lumps, x = k * part.strokes, over = Math.min(1, x / dug), out = Math.max(0, (x - dug) / lumps)
      b.rough = mix(b.rough, 1, over); b.rings *= 1 - over
      b.crust *= 1 - out; b.fill = mix(b.fill, Math.max(FILL_LEAST, b.fill - LUMPS_FILL), out)
      break
    }
    // (pulled out, seen to over the bed, and stood back in the middle of it: the sifted salt goes round it)
    case 'tube': b.tubeUp = n.phase === 'take' ? n.k : n.phase === 'put' ? 1 - n.k : 1; b.soot *= 1 - k; break
    case 'sieve': b.rough = mix(b.rough, SIFTED, k); break
    case 'pour': {
      const up = n.phase === 'work' ? Math.min(1, Math.max(0, (n.k - TIP[0]) / (TIP[1] - TIP[0]))) : n.phase === 'put' ? 1 : 0
      b.heap = mix(b.heap, 1, up / plan.bags)
      b.fill = Math.min(1, b.fill + (LUMPS_FILL / plan.wanted) * up)
      break
    }
    // (the heap out to the edges first, and then all of it down flat)
    case 'press': b.heap *= Math.max(0, 1 - k * 2.2); b.rough *= 1 - k; break
    case 'comb': b.rings = mix(b.rings, 1, k); b.rough *= 1 - k; break
    case 'guard': b.guard = mix(b.guard, 1, k); break
  }
}
const DONE: HearthNow = { i: 0, id: null, phase: 'put', stroke: 0, k: 1 }, SEEN = newHearthNow()
/** the bed `t` s into the plan, as he found it `from` (into `out`): each step finds it as the ones before left it */
export function bedAt(plan: HearthPlan, t: number, from: Readonly<Bed>, out: Bed = freshBed()): Bed {
  Object.assign(out, from)
  hearthAt(plan, t, SEEN)
  for (let i = 0; i < plan.parts.length && i <= SEEN.i; i++) {
    const p = plan.parts[i]
    DONE.stroke = p.strokes - 1
    work(out, p, i < SEEN.i ? DONE : SEEN, plan)
  }
  return out
}
/** how many of its bags have been tipped in by then: each comes off the stock as it's cut open */
export function bagsBy(plan: HearthPlan, t: number) {
  let n = 0
  for (const p of plan.parts) if (p.id === 'pour' && t >= p.from + p.take + POUR.each * TIP[0]) n++
  return n
}

// ---- when
/**
 * Whether he's to be at it now. `minute` of the day; `done`: seen to today already; `open`: the shop; `free`: he's nothing else in hand (abed, at the till, his own fish on the fire, a cat at
 * the door); `cooking`: the player's at the hearth themselves (it's theirs while the shop's shut: he waits). `no`: not today, or not any more; `wait`: his to do, as soon as he can
 */
export function hearthDue(s: { minute: number; done: boolean; open: boolean; free: boolean; cooking: boolean }): 'no' | 'wait' | 'go' {
  if (s.done || s.open || s.minute < PREP_FROM || s.minute > QUICK_LAST) return 'no'
  return s.free && !s.cooking ? 'go' : 'wait'
}
/** as many sticks as he'd take for what's left of the night's, or of his own fish's fire; more of them, it's a fire the player's laid */
export const STICKS_MOST = 9
/** how long the player's let it be before he takes it for done with (s) */
export const LEFT_S = 30
/**
 * Whether the `laid` sticks on it are a fire of the player's own for him to keep off: as long as they're at it, `left` s gone by since they last had a hand in it or anything cooking on it;
 * for the day with nobody hired (`crew`), as then he lights none himself (item 1858), if they've had a hand in it at all today (`today`: else it's the one his own fish was done on). (One lit of
 * a morning to try a dish out on, or his own at noon, kept him from the bed the whole day, nobody near it for hours)
 */
export const playersFire = (s: { laid: number; left: number; crew: boolean; today: boolean }) => s.laid > STICKS_MOST && (s.left < LEFT_S || (!s.crew && s.today))
/** the hours gone by in one go (on to the next day, the guide's skip), the clock at `minute` now: how far he'd have got, begun on time (s); past the plan's end, it's done */
export const hearthBy = (minute: number) => Math.max(0, minute - PREP_FROM)
/** the last handful of salt: the fire caught (most of its charcoal red), the doors not open yet, nothing of anybody's on it, once a day */
export const LIT_BY = 0.6
export const lastDue = (s: { laid: number; red: number; open: boolean; done: boolean; food: boolean }) => !s.open && !s.done && !s.food && s.laid > 0 && s.red >= s.laid * LIT_BY
