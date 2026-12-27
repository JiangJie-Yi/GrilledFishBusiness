// The customers' calls (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候。」): now and then one of them at their phone while they wait has a call, come in or made, said low where they sit; or
// they feel it go in their pocket, beg pardon and take it over to the wall by the men's room, out of everybody's way, and come back to their stool. One of them at a time in the whole shop, and a good while from one to the next: it's
// noticed because it's seldom, and nobody'd care to eat among a row of people talking to their hands.
//
// - `ringsAt` whether a spell at the phone is one; `outRate` how likely one waiting gets up for one: each kind its own way, no child ever, hardly ever one in uniform or the monk.
// - `callFor` what's said: a script (data/phoneCalls) that's theirs to say and of the hour, none of them again before the rest.
// - `GUEST_CALLS` who's on one: put in by whoever starts it (their figure, scene/people/FolkFigure; the walk over to the wall, shops/grill/GuestBar3D), played by their figure (game/people/phoneActs' callAt),
//   its words put up by shops/grill/guestbar/GuestCalls. Their food put before them in the middle of it, they say so and ring off.
import type { GuestKind } from '@/data/guests'
import { type CallerIs, type CallScript, PHONE_CALLS } from '@/data/phoneCalls'
import { CALLED, CALL_END_S, CALL_IN_S, CALL_OUT_S } from '@/game/people/phoneActs'
import { unit2 } from '@/game/staff/commute'
import { dealFit, newPack } from '@/game/staff/idleActs'
import { keep } from '@/game/system/hotKeep'

/** whose a call can be, of each kind: what they are, for the scripts that aren't everybody's */
const YOUNG: readonly CallerIs[] = ['child'], GROWN: readonly CallerIs[] = ['child', 'home'], FATHER: readonly CallerIs[] = ['parent', 'home']
export const CALLERS: Partial<Record<GuestKind, readonly CallerIs[]>> = {
  salaryman: ['office', 'home', 'child', 'parent'], officeLady: ['office', 'child', 'home'], civilServant: ['office', 'home', 'parent'], uncle: FATHER, housewife: ['parent', 'home', 'child'], constructionWorker: FATHER, marketWorker: FATHER,
  taxiDriver: ['parent', 'home', 'shifts'], nurse: ['child', 'home', 'shifts'], cabinCrew: ['child', 'shifts'], offShiftChef: ['child', 'home', 'shifts'], florist: GROWN, yukataLady: GROWN, wrestler: YOUNG, ballPlayer: GROWN,
  schoolboy: YOUNG, schoolgirl: YOUNG, collegeStudent: YOUNG, delinquent: YOUNG, bosozoku: YOUNG, maidCoser: YOUNG, gyaru: YOUNG, bandman: YOUNG, shrineMaiden: YOUNG, ama: ['gran', 'home'],
}
/** how many of a kind's spells at the phone are a call; the children's none, those in uniform and the monk next to none. (item 1961: half of what it was: they're at their phones that
 * much more, and there are about as many calls an evening as there were) */
const SHARE = 0.1, SELDOM: ReadonlySet<GuestKind> = new Set(['policeOfficer', 'postman', 'fireCorps', 'monk', 'shrineMaiden']), NEVER: ReadonlySet<GuestKind> = new Set(['kid', 'kidGirl'])
export const callShare = (kind: GuestKind) => (NEVER.has(kind) ? 0 : SELDOM.has(kind) ? 0.02 : SHARE)
export const ringsAt = (kind: GuestKind, id: number, spell: number) => unit2(id * 7 + 3, 1960 + spell) < callShare(kind)
/** how likely one waiting for their food gets up for one, a second of the shop's (about once in ten minutes of anyone's: a few a night) */
const OUT_RATE = 1 / 620
export const outRate = (kind: GuestKind) => OUT_RATE * (callShare(kind) / SHARE)

/** whether it's of the hour (`minute`: the clock's, past midnight on from 24), theirs to say, and so where they are (`seated`: at the bar, their order in) */
export function callFits(c: CallScript, minute: number, kind?: GuestKind, seated = true) {
  const h = minute / 60, late = h < 12 ? h + 24 : h
  return (seated || !c.seated) && (c.from === undefined || late >= c.from) && (c.till === undefined || late < c.till) && (!c.by || !kind || (CALLERS[kind]?.includes(c.by) ?? false))
}

/** how long a call of `n` things to say is (s): each heard, nodded to and said, about LINE_S of it */
export const LINE_S = 5.6
export const callLen = (c: CallScript, way: 'in' | 'out') => (way === 'in' ? CALL_IN_S : CALL_OUT_S) + CALL_END_S + c.says.length * LINE_S

/** one on a call: the call's own (phoneActs' callAt), how far into it (s; their figure's to say), what's said; got up for and taken by the wall (`door`), and whether they're there yet; the last beat their words were put up for, and how many they've said;
 * when their figure last had it in hand (ms), and their food come in the middle of it */
export type GuestCall = { seed: number; at: number; len: number; way: 'in' | 'out'; who: number; script: CallScript; door: boolean; there: boolean; beat: number; said: number; seen: number; cut: boolean }
/** who's on one; the shop's s gone by (`t`, kept by GuestCalls), none begun before `free` of them; the hour (the clock's minute, its too); the scripts' pack; (the checks) whose next spell's one */
export const GUEST_CALLS = keep(import.meta.hot, 'GUEST_CALLS_1951', { on: new Map<number, GuestCall>(), t: 0, free: 0, minute: 18 * 60, pack: newPack(), ask: null as number | null })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __guestCalls: GUEST_CALLS })
/** no other from one's end for this long (the shop's s) */
export const CALLS_GAP = [28, 70] as const
/** the line free: nobody on one, and the last a while ago */
export const lineFree = () => GUEST_CALLS.on.size === 0 && GUEST_CALLS.t >= GUEST_CALLS.free
/** a call begun for `id`, if there's a script of theirs to say; by the wall (`door`) it's begun as they get there (`there`) */
export function ringGuest(id: number, kind: GuestKind, door: boolean, seated = true, r: () => number = Math.random): GuestCall | null {
  const list = PHONE_CALLS.guest, i = dealFit(GUEST_CALLS.pack, list.length, (n) => callFits(list[n], GUEST_CALLS.minute, kind, seated), r)
  if (i < 0) return null
  // (got up for: it's gone in their pocket; sat, four in ten one they make)
  const script = list[i], way = door || r() < 0.6 ? 'in' : 'out'
  const c: GuestCall = { seed: Math.floor(r() * 1e6), at: 0, len: callLen(script, way), way, who: CALLED[script.who], script, door, there: !door, beat: -9, said: 0, seen: performance.now(), cut: false }
  GUEST_CALLS.on.set(id, c)
  return c
}
/** it's over */
export function callOver(id: number, r: () => number = Math.random) {
  if (GUEST_CALLS.on.delete(id)) GUEST_CALLS.free = GUEST_CALLS.t + CALLS_GAP[0] + (CALLS_GAP[1] - CALLS_GAP[0]) * r()
}
