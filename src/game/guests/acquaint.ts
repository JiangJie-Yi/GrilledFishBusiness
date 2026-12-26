import type { Circle } from '@/data/dozeLines'
import { isPupil, kindOf, type GuestKind } from '@/data/guests'
import { schoolmates } from '@/game/guests/dress'
import { keep } from '@/game/system/hotKeep'

/**
 * (item 1540, the owner's 「在後位的客人，看能不能也有些互動，如果是認識的。」) Who among the customers knows whom. The waiting bench's
 * customers each waited on their own, strangers to everyone there; a neighbourhood izakaya's queue is full of people who know each other:
 * two from one office, two grannies of the same street, the night's trades who cross paths at the same late hours, classmates. So each
 * kind of customer belongs to a circle (CIRCLE_OF) and two of one circle may know each other: some of those of the same circle, more of the
 * same kind (two salarymen are likelier colleagues than a salaryman and a civil servant), more again on a day of regulars (game/guests/flow's
 * 'regulars': 「今天多是熟客」). Fixed for the pair, whichever way round (`pairRoll`): the same two always know each other or never do. A
 * tourist knows no one here.
 */
export const CIRCLE_OF: Record<GuestKind, Circle | null> = {
  // (the offices let out: colleagues, the ward office's included)
  salaryman: 'office', officeLady: 'office', civilServant: 'office',
  // (one school's pupils, classmates (item 1946: the same school's, `knows`))
  schoolboy: 'school', schoolgirl: 'school',
  kid: 'kids', kidGirl: 'kids',
  // (the university's, the maid café's part-timers among them)
  collegeStudent: 'campus', maidCoser: 'campus',
  // (the street's own: the regular uncle, the old folk, the mothers, the lady in yukata from round the corner)
  uncle: 'neighbours', grandpa: 'neighbours', grandma: 'neighbours', ama: 'neighbours', housewife: 'neighbours', yukataLady: 'neighbours',
  // (item 1946: and those everyone round here knows: the shrine's maiden, the temple's monk, the postman, the constable, the florist, the fire corps' men, the
  // stable's wrestlers, the sandlot's team)
  shrineMaiden: 'neighbours', monk: 'neighbours', postman: 'neighbours', policeOfficer: 'neighbours', florist: 'neighbours', fireCorps: 'neighbours', wrestler: 'neighbours', ballPlayer: 'neighbours',
  // (the night's trades, who meet at the same late hours: off a shift, on a break, off the stage)
  nurse: 'night', taxiDriver: 'night', constructionWorker: 'night', marketWorker: 'night', offShiftChef: 'night', bandman: 'night', cabinCrew: 'night',
  // (the rough lot and the gyaru they hang about with)
  delinquent: 'rough', bosozoku: 'rough', gyaru: 'rough',
  foreignTourist: null,
}
/** the chance two of one circle know each other; this much more for the same kind; times this on a day of regulars; never more than KNOW_MOST */
export const KNOW_BASE = 0.45
export const KNOW_SAME_KIND = 0.25
export const KNOW_REGULARS = 1.5
export const KNOW_MOST = 0.9

export const circleOf = (id: number): Circle | null => CIRCLE_OF[kindOf(id).kind]

/** how likely two of these kinds know each other (0 if their circles differ) */
export function knowChance(a: GuestKind, b: GuestKind, regulars = false): number {
  const ca = CIRCLE_OF[a]
  if (!ca || ca !== CIRCLE_OF[b]) return 0
  return Math.min(KNOW_MOST, (KNOW_BASE + (a === b ? KNOW_SAME_KIND : 0)) * (regulars ? KNOW_REGULARS : 1))
}

/** the pair's own roll (0..1): the same whichever way round they're asked */
export function pairRoll(a: number, b: number): number {
  const lo = Math.min(a, b), hi = Math.max(a, b)
  let h = Math.imul(lo ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(hi + 0x165667b1, 0x85ebca6b)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  h = Math.imul(h, 0x297a2d39)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

/** whether customers `a` and `b` know each other (`regulars`: today's mostly regulars) */
export function knows(a: number, b: number, regulars = false): boolean {
  if (a === b) return false
  // (item 1946, the owner's 「高中生但有不同學校」: two pupils know each other from school: the same one)
  if (isPupil(a) && isPupil(b) && !schoolmates(a, b)) return false
  return pairRoll(a, b) < knowChance(kindOf(a).kind, kindOf(b).kind, regulars)
}

/** whether today's trade is mostly regulars (game/guests/flow's 'regulars', drawn as the shop opens: shops/grill/Roasting sets it) */
export const REGULARS_DAY = keep(import.meta.hot, 'REGULARS_DAY', { on: false })
