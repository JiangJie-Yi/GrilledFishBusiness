// (item 1781, the owner's 「門口外排的客人，會參考菜單。」, a shot of the shop's front at night: the second takeaway customer stood waiting out on
// the earth by the door's bamboo for the corner by the till, the menu board on its gravel across the steps from them) Those waiting out
// before the door read the menu board there: one with a while still to wait goes over to it, stands before it reading (a finger down its
// lines, a hand to their chin, a nod at what they fancy, its picture in a little thought bubble over them) and is back at their place
// before it's their turn; one with only moments to wait only turns their head to it. One coming in from the street may read it as they
// pass (a turn of the head); sat in, they're likelier to have what caught their eye there first, not sure to (their other dishes as
// anyone's). Riders (on the clock), those who've given up waiting and those hurried out at closing don't. Pure rules: the takeaways'
// walk over and back, the glances and the thought bubbles are shops/grill/guestbar/menuRead's; the first dish's pull is Roasting's.

import { rainWord } from '@/game/world/weather'
import { wetNow } from './eaveRain'

/** where an order's got to, for how long its customer has to wait at the least: still on the fire; packed (carried out of the kitchen to
 * the stand); its customer up at the till (called up to it, handed it, paying, thanking); on their way out past the corner by it */
export type OrderStage = 'cooking' | 'packed' | 'up' | 'out'
/** the least time left (s, the game's) of the wait of the one out before the door, by where the order before theirs has got to: still on
 * the fire, as packed (it may be packed any moment); packed, while it's carried out to the stand and its customer's called up; its
 * customer up at the till, while they're handed it, pay and thank; out past the corner, none. Measured on busy evenings at x2 (item 1781,
 * tests/e2e/_menuread1781.mjs and _menuread1781check.mjs outside git, three evenings: from its bag packed to the next one's turn 42, 50,
 * 60, 60, 84, 98 and 118 s, from its customer's walk up to the till 16, 19, 20, 20, 20, 23 and 25 s, from their going out at once):
 * half the least of those, or less */
export const STAGE_LEAST: Readonly<Record<OrderStage, number>> = { cooking: 20, packed: 20, up: 8, out: 0 }
/** the same with a rider before them: handed their bag at the till and off with it (nothing to pay: the app's), out of the corner a
 * couple of seconds after they're called up to it (measured: 2.3 and 2.5 s; from their bag packed, 30 and 41 s). Too short a time to be
 * back in from the board: one over there heads back as the rider's bag is packed (`packed` as `up` is for anyone else's, HEAD_BACK_AT);
 * still on the fire, as anyone else's (it's packed no sooner for being a rider's), and the least from its packing on, 30 s, is three
 * times their walk back and more */
export const RIDER_LEAST: Readonly<Record<OrderStage, number>> = { cooking: STAGE_LEAST.cooking, packed: STAGE_LEAST.up, up: 1, out: 0 }
/** their own bag packed: they may be let in out of turn for it the moment it's on the stand (GuestBar3D's cutIn, item 1403), past one in the
 * corner whose own order's still on the fire (not past one whose bag's packed, or who's up at the till: their turn's theirs then) */
export const MINE_PACKED_LEAST = 0
/** the least time left at which one over at the board heads back to their place: the order before theirs called up to the till, or their
 * own packed */
export const HEAD_BACK_AT = STAGE_LEAST.up

/** the least time (s) till one waiting out before the door is let in: as soon as the one in the corner by the till before them is out of
 * it (`ahead`: none, let in now; `rider`, that one's a rider), or their own bag's packed and they're let in out of turn for it (only past
 * one whose order's still on the fire: MINE_PACKED_LEAST. Busy, a phoned order's often packed before its customer's there: stood out
 * there with it packed, behind one whose bag's packed too, they'd only glanced at the board, 68 s) */
export function turnLeast(ahead: OrderStage | null, mine: OrderStage, rider = false): number {
  const a = ahead ? (rider ? RIDER_LEAST : STAGE_LEAST)[ahead] : 0
  const m = mine !== 'cooking' && ahead === 'cooking' ? MINE_PACKED_LEAST : Infinity
  return Math.min(a, m)
}

/** how long they've stood waiting out there before they go over to it, or turn to it (s): a beat at the door first, turned to it */
export const BOARD_SETTLE_S = 1.6
/** the least a read is worth the walk for (s, there) */
export const READ_LEAST_S = 3
/** how long a read lasts at most, by who it is (s; the least of it READ_SHORT_S): their lines read, a pause over them, a nod */
export const READ_LONG_S = 11, READ_SHORT_S = 7
/** the spare they keep in hand: back at their place at least this long (s) before their turn could come */
export const BACK_SPARE_S = 1
/** how many times one reads it in a visit at most, and how long after the last before they'd go again (s) */
export const BOARD_READS_MOST = 2, BOARD_AGAIN_S = 15
/** the most stood reading it at once: two side by side, each their own place before it; in the rain one (two umbrellas open side by side
 * would be in each other) */
export const BOARD_MOST = 2, BOARD_MOST_RAIN = 1
/** (item 1821) how many, it raining this hard (0..1): one as soon as umbrellas are up (two of them from 15 % on, before: under that, two open
 * ones in each other), none stood out in a downpour to read (a glance over at it from the door) */
export const boardMost = (rain: number) => (!wetNow(rain) ? BOARD_MOST : rainWord(rain) === 'pour' ? 0 : BOARD_MOST_RAIN)

export type BoardAsk = {
  /** the least time till their turn (s): turnLeast */
  least: number
  /** their walk over to it, and back to their place (s) */
  there: number; back: number
  /** a rider (on the clock), one who's given up waiting, hurried out at closing */
  rider: boolean; angry: boolean; hurry: boolean
  /** how many stand before it reading just now, and how many may */
  readers: number; most: number
  /** how many times they've read it this visit, and how long since they last came back from it (s) */
  reads: number; since: number
  /** whether they've turned their head to it already this visit */
  glanced: boolean
  /** how long they've stood waiting out there (s) */
  stood: number
}
export type BoardChoice = 'read' | 'glance' | 'none'

/**
 * What one waiting out before the door does about the menu board just now: go over to read it (a place before it free, and at least
 * READ_LEAST_S of reading in it before they'd head back: HEAD_BACK_AT), only turn their head to it (once: a few moments to wait, or nowhere
 * to stand), or nothing (a rider, given up, hurried out; a beat at the door first; read it enough this visit).
 * Only one who'd be back at their place with BACK_SPARE_S in hand within HEAD_BACK_AT goes: they start back the moment the one before them
 * is called up to the till (or their own bag's packed: boardStay), and are back however soon their turn comes after it
 */
export function boardChoice(a: BoardAsk): BoardChoice {
  if (a.rider || a.angry || a.hurry || a.stood < BOARD_SETTLE_S) return 'none'
  const again = a.reads < BOARD_READS_MOST && (a.reads === 0 || a.since >= BOARD_AGAIN_S)
  if (again && a.readers < a.most && a.back + BACK_SPARE_S <= HEAD_BACK_AT && a.least - HEAD_BACK_AT >= a.there + READ_LEAST_S) return 'read'
  return a.glanced ? 'none' : 'glance'
}

/** whether one reading it reads on a moment more: while the order before theirs is on the fire or packed, their own still on it; the moment
 * the one before them is called up to the till, or their own bag's packed, back to their place (boardChoice sent only those who'll be back
 * in HEAD_BACK_AT); nor once they've given up or are hurried out */
export const boardStay = (least: number, back: number, angry: boolean, hurry: boolean) =>
  !angry && !hurry && least > HEAD_BACK_AT && least >= back + BACK_SPARE_S

/** the places before it: one either side (two reading side by side, far enough apart not to be in each other), and its middle */
export const SPOT_LEFT = 0, SPOT_RIGHT = 1, SPOT_MID = 2
/** which place before it one coming over takes (`taken` and `dist`, how far each is from them, by SPOT_LEFT, SPOT_RIGHT, SPOT_MID): its middle
 * if nobody's reading it (square on to it, as near its lines as from either side); else of the two either side, the free one nearer them;
 * -1 with `most` there already */
export function boardSpot(taken: readonly boolean[], dist: readonly number[], most: number): number {
  let n = 0
  for (let i = 0; i < taken.length; i++) if (taken[i]) n++
  if (n >= most) return -1
  if (n === 0) return SPOT_MID
  if (taken[SPOT_LEFT]) return taken[SPOT_RIGHT] ? -1 : SPOT_RIGHT
  if (taken[SPOT_RIGHT]) return SPOT_LEFT
  return dist[SPOT_LEFT] <= dist[SPOT_RIGHT] ? SPOT_LEFT : SPOT_RIGHT
}

/** how long one reads it, by who they are (`r` their own 0..1): READ_SHORT_S to READ_LONG_S */
export const readLength = (r: number) => READ_SHORT_S + (READ_LONG_S - READ_SHORT_S) * Math.max(0, Math.min(1, r))

/** one in so many coming in from the street to sit (or wait on the bench) reads it as they pass: a turn of the head to it */
export const BOARD_LOOK = 0.35
export const looksAtBoard = (r: number) => r < BOARD_LOOK
/** the dish on it that catches their eye: any of those on it alike (the board puts each before the eye as much as another, the less
 * ordered ones as the fish), none on an empty board */
export const boardEye = <T>(dishes: readonly T[], r: number): T | null =>
  dishes.length ? dishes[Math.min(dishes.length - 1, Math.max(0, Math.floor(r * dishes.length)))] : null
/** how many times as much the dish that caught their eye draws their first pick (game/kitchen/orderPick's pull): likelier, not sure */
export const BOARD_PULL = 2
/** a pick's pull for one who's read the board: `eye` (the dish that caught their eye there) BOARD_PULL times as much while `first` (none
 * picked yet), every pick after it as anyone's */
export const boardPull = <T>(pull: (t: T) => number, eye: (t: T) => boolean, first: () => boolean) =>
  (t: T) => (first() && eye(t) ? pull(t) * BOARD_PULL : pull(t))
