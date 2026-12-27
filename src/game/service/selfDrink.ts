import { CLOSE_AT } from '@/game/world/hours'

/**
 * (item 1300, the owner's 「在閉店時，會隨機觸發去拿飲料喝」) With the shop shut, those in it now and then fetch themselves something to
 * drink from the fridges and drink it there: the owner while the floor's his (no server on), now and then, at no set time; the floor's
 * servers some nights once their night's work is done, before they go home (in the getting ready before the doors open they're at work to
 * the last minute); (item 1992) and in a quiet moment with the doors open (game/staff/drinkTab's quietFor), some nights. Never two at the fridge together, nor one straight after another; at most twice a night for him, once for each of
 * them. What each likes, of what's in the fridges. Taken out of the stock and booked at what the bottle cost: his as the shop's own use, theirs
 * on their own account (app/domains/drinkTab).
 */

/** who's having it */
export type SipWho = 'owner' | 'staff'
/** a server as they look (data/staff's Look): what they like goes by it */
export type SipLook = { female: boolean; age: 'young' | 'middle' | 'old' }

/** at most so many a night */
export const SIP_MOST: Record<SipWho, number> = { owner: 2, staff: 1 }
/** the game's minutes from the night's first look at it to the first (not the moment they're free), and from one to the next */
export const SIP_FIRST: readonly [number, number] = [40, 160]
export const SIP_AGAIN: readonly [number, number] = [150, 330]
/** the game's minutes at the least from one person's to the next's: never two at the fridge together, nor one straight after another */
export const SIP_APART = 50

/** the shop's night it is: from one closing (04:30) to the next (the game's minutes, from the first day's midnight) */
export const sipNight = (minutes: number) => Math.floor((minutes - CLOSE_AT) / 1440)
/** the owner's hours after closing (till ten in the morning: his night's done, a can of beer); the rest of the day tea */
export const ownerLate = (minuteOfDay: number) => minuteOfDay >= CLOSE_AT && minuteOfDay < 10 * 60

/** one person's night: how many they've had, the game's minute the next may be had from, and their own throw of the dice for the night (the
 * staff's: whether they'll have one after work) */
export type SipPlan = { night: number; had: number; next: number; roll: number }
const between = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u

/** their plan as it stands at `minutes` (`u`: a random 0..1): a new night, a new plan, none had and the first a while off */
export function sipPlanAt(plan: SipPlan | undefined, minutes: number, u: number): SipPlan {
  const night = sipNight(minutes)
  return plan && plan.night === night ? plan : { night, had: 0, next: minutes + between(SIP_FIRST, u), roll: u }
}
/** whether it's time they had one: not past the night's most, their time come, and no one else's lately (`lastAny`: the game's minute the
 * last anyone's was taken) */
export const sipDue = (plan: SipPlan, who: SipWho, minutes: number, lastAny: number) =>
  plan.had < SIP_MOST[who] && minutes >= plan.next && minutes - lastAny >= SIP_APART
/** one had: counted, and the next a good while off */
export const sipHad = (plan: SipPlan, minutes: number, u: number): SipPlan => ({ ...plan, had: plan.had + 1, next: minutes + between(SIP_AGAIN, u) })
/** (the staff) their night's work done and the shop shut, a drink before they go home: some nights (SIP_AFTER_WORK of them, by their roll
 * for the night), none had tonight, and none of the others had one tonight (`staffNight`: the night one of them last did): one of them at
 * the fridge while the rest go */
export const SIP_AFTER_WORK = 0.55
/** (item 1992) and in a quiet moment while it's open: this many of their nights, by the same roll */
export const SIP_QUIET = 0.75
export const sipAfterWork = (plan: SipPlan, staffNight: number) => plan.had < SIP_MOST.staff && plan.roll < SIP_AFTER_WORK && plan.night !== staffNight

/** the drinking's beats (their pace's seconds): up to the mouth, held there tipped up drinking, down again before the chest, and a rest
 * before the next mouthful; the last a short one before they're off with the empty */
// (item 1868: held up for three mouthfuls one after another, 1.3 before)
export const SIP_UP = 0.5, SIP_HOLD = 1.6, SIP_DOWN = 0.5, SIP_LAST_REST = 0.9
export const SIP_REST: readonly number[] = [2.2, 2.6]
export type SipBeat = { i: number; beat: 'up' | 'hold' | 'down' | 'rest'; k: number; last: boolean }
const restAfter = (i: number, n: number) => (i === n - 1 ? SIP_LAST_REST : SIP_REST[Math.min(i, SIP_REST.length - 1)])
/** where `t` is (their pace's seconds into the drinking of `n` mouthfuls): which mouthful, which beat and how far into it (0..1), put in
 * `out` (asked every frame: none made anew); null once it's all drunk */
export function sipBeat(t: number, n: number, out: SipBeat): SipBeat | null {
  let at = 0
  for (let i = 0; i < n; i++) {
    out.i = i
    out.last = i === n - 1
    const rest = restAfter(i, n)
    if (t < at + SIP_UP) { out.beat = 'up'; out.k = (t - at) / SIP_UP; return out }
    at += SIP_UP
    if (t < at + SIP_HOLD) { out.beat = 'hold'; out.k = (t - at) / SIP_HOLD; return out }
    at += SIP_HOLD
    if (t < at + SIP_DOWN) { out.beat = 'down'; out.k = (t - at) / SIP_DOWN; return out }
    at += SIP_DOWN
    if (t < at + rest) { out.beat = 'rest'; out.k = (t - at) / rest; return out }
    at += rest
  }
  return null
}
/** how long `n` mouthfuls take (their pace's seconds) */
export function sipLength(n: number) {
  let s = 0
  for (let i = 0; i < n; i++) s += SIP_UP + SIP_HOLD + SIP_DOWN + restAfter(i, n)
  return s
}
/** how far each mouthful tips the drink up from upright toward them (radians): a little further each time, the last right up, emptying it */
export const sipTip = (i: number, n: number) => (i === n - 1 ? 1.62 : 0.95 + 0.3 * i)
/** the drinks that hiss as they're opened (a can's tab, a soda's cap, the ramune's marble) */
export const SIP_FIZZ: ReadonlySet<string> = new Set(['beerCan', 'highball', 'chuhai', 'cola', 'ramune', 'yuzuSoda', 'lacticSoda'])

/** what each likes, the first liked best: the owner after closing a can of beer or a highball (on the alcohol's top shelf: item 1991,
 * he jumps for it), else a ramune, or tea; in the day tea or
 * coffee; the young a soda (the young women a cultured soda, a yuzu soda, juice), the others coffee or tea, the old tea */
export const SIP_LIKES = {
  ownerLate: ['beerCan', 'highball', 'ramune', 'oolong'],
  owner: ['greenTea', 'oolong', 'blackCoffee', 'barleyTea'],
  youngMan: ['cola', 'ramune', 'sports', 'yuzuSoda'],
  youngWoman: ['lacticSoda', 'yuzuSoda', 'appleJuice', 'yogurt'],
  man: ['blackCoffee', 'coffee', 'greenTea', 'oolong'],
  woman: ['cafeAuLait', 'greenTea', 'barleyTea', 'yakult'],
  old: ['greenTea', 'barleyTea', 'oolong'],
} as const
/** what any of them would have if what they like's not there: nothing with alcohol in it (the staff are at work, or about to be), nothing
 * that's poured into a glass (the sake, the soju, the big bottles of beer) */
export const SIP_SOFT = ['oolong', 'greenTea', 'barleyTea', 'sports', 'cola', 'ramune', 'yuzuSoda', 'lacticSoda', 'coffee', 'blackCoffee',
  'cafeAuLait', 'milk', 'yakult', 'yogurt', 'appleJuice', 'vegJuice'] as const

/** what they'll have of what's in the fridges (`has`): the first of what they like that's there, else any soft drink that is; none at all, nothing */
export function sipChoice(who: SipWho, look: SipLook | null, late: boolean, has: (id: string) => boolean): string | null {
  const likes: readonly string[] = who === 'owner' ? (late ? SIP_LIKES.ownerLate : SIP_LIKES.owner)
    : !look ? SIP_LIKES.man
    : look.age === 'old' ? SIP_LIKES.old
    : look.age === 'young' ? (look.female ? SIP_LIKES.youngWoman : SIP_LIKES.youngMan)
    : look.female ? SIP_LIKES.woman : SIP_LIKES.man
  return likes.find(has) ?? SIP_SOFT.find(has) ?? null
}
