// The shallow drawer under the bar at each place (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」): who puts their phone in it while they eat (most of
// those still at it as their food's set before them, not those who can't leave it alone), who walks off without it, and what's become of one left behind: found by whoever clears the place next, or by the
// player, the drawer pulled out; kept at the till; fetched by whoever's it is the next evening. Pure (BDD `seat-drawer`): guestbar/seatTrays has where the drawer and what's in it are.
import { kindOf } from '@/data/guests'
import { unit2 } from '@/game/staff/commute'
import { hasPhoneOut } from './qrOrder'

/** in how many of the visits of one who's at their phone as their food comes it's put in the drawer, not back in the pocket: three in four; never those who're on it all evening */
const STOWS = 0.75, GLUED = new Set(['gyaru', 'collegeStudent', 'schoolgirl', 'schoolboy'])
export const stowsPhone = (id: number) => hasPhoneOut(id) && !GLUED.has(kindOf(id).kind) && unit2(id, 19661) < STOWS
/**
 * Whether it goes in now: as the first of their food's before them (`food`), the phone in their hand yet (`inHand`: most are at it, waiting for that), their hands at nothing else (`busy`).
 * Not once they'd ordered: put away then, those who'd used it to order had nothing to wait with
 */
export const stowsNow = (id: number, s: { food: boolean; inHand: boolean; busy: boolean }) => s.food && s.inHand && !s.busy && stowsPhone(id)
/** of those whose phone's still in it as they get up (paid at the till: their phone's needed for nothing), how many forget it: one in four */
const FORGETS = 0.25
export const forgetsPhone = (id: number) => unit2(id, 19662) < FORGETS

/** a phone left behind: whose, the place it was at; where it is (in the drawer yet; kept at the till; back with them), the day it was found on */
export type LostPhone = { id: number; seat: number; at: 'drawer' | 'till' | 'back'; day: number }
/** found: from the drawer to the till. False: it's been found already */
export function phoneFound(p: LostPhone, day: number): boolean {
  if (p.at !== 'drawer') return false
  p.at = 'till'; p.day = day
  return true
}
/** come for: whoever's it is, in the next evening's first hours; those kept at the till since a day before `day` */
export const phonesDue = (all: readonly LostPhone[], day: number) => all.filter((p) => p.at === 'till' && p.day < day)

/**
 * The phone into the drawer once it's done with, `t` s in (the bar's clock): the left hand over to the drawer's pull and it out, the phone down into it in the right, the drawer pushed home;
 * and out of it again: the right hand to the pull, the drawer out, in for the phone and up with it before their eyes, the left sending the drawer home the while. `out`, how far out the
 * drawer is; `way`, how far the phone's on its way in (0 before their eyes, 1 lying in it); `right`, what the right hand's at, `back`, how far it's back on the bar's edge from that; `left`,
 * how far the left's over at the pull (0 on the bar's edge); `on`, how far their hands are at it at all
 */
export type DrawerBeat = { out: number; way: number; right: 'phone' | 'pull'; back: number; left: number; on: number }
export const PHONE_IN_S = 2.1, PHONE_OUT_S = 2.05
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
export function phoneIn(t: number, o: DrawerBeat): DrawerBeat {
  o.out = ss(t, 0.35, 0.8) * (1 - ss(t, 1.5, 1.88))
  o.way = ss(t, 0.65, 1.45)
  o.right = 'phone'
  o.back = ss(t, 1.45, 1.85)
  o.left = ss(t, 0, 0.35) * (1 - ss(t, 1.88, PHONE_IN_S - 0.02))
  o.on = 1 - ss(t, 1.92, PHONE_IN_S)
  return o
}
export function phoneOut(t: number, o: DrawerBeat): DrawerBeat {
  o.out = ss(t, 0.35, 0.75) * (1 - ss(t, 1.5, 1.88))
  o.way = 1 - ss(t, 0.95, 1.6)
  o.right = t < 0.8 ? 'pull' : 'phone'
  o.back = 0
  o.left = ss(t, 1.05, 1.45) * (1 - ss(t, 1.88, PHONE_OUT_S - 0.02))
  o.on = ss(t, 0, 0.3)
  return o
}
export const newDrawerBeat = (): DrawerBeat => ({ out: 0, way: 0, right: 'phone', back: 0, left: 0, on: 0 })
/** those whose phone's in the drawer at their place just now, or on its way into it: not in their hand to look at as they sit (scene/people/FolkFigure's idle hands) */
export const PHONES_AWAY = new Set<number>()
