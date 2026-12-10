// The owner put at the till by the player (items 1103, 1104, the owner's 「老闆也可以拖至收銀台，且會發亮。」): whether he's over it, which of
// its two seats he takes, whose payments he takes from it, and how long he minds it. Rules kept out of the 3D (staff/Boss.tsx) so
// they can be tested.
import { seatFor, type CounterSeat } from '@/game/staff/counterCrew'

/** the till's two seats (guestbar/register.tsx): the cashier's chair squarely behind the register, and the helper's stool along from it */
export type TillSeat = 'cashier' | 'helper'

/**
 * How near the till he must be held for it to be where he's put (the till's own frame, across the floor: x along the bar, z back toward its
 * seats, the counter's middle at 0): over its counter's back half (toward its seats) or `TILL_EDGE` past it, or within `TILL_REACH` of either
 * of its seats (where the player put him in the owner's picture: between the two, behind the counter). Not over its front half, the
 * customers' side: let go there, he'd have gone through the counter to the seat behind it
 */
export const TILL_EDGE = 0.1, TILL_REACH = 0.5
/** whether he's held where letting him go puts him at the till (its counter `w` x `d`, its seats where they are, all in its own frame) */
export function overTill(x: number, z: number, w: number, d: number, seats: readonly (readonly [number, number])[], edge = TILL_EDGE, reach = TILL_REACH) {
  if (Math.abs(x) <= w / 2 + edge && z >= 0 && z <= d / 2 + edge) return true
  return seats.some(([sx, sz]) => Math.hypot(x - sx, z - sz) <= reach)
}

/** which seat he sits on, so many cashiers on tonight: the cashier's chair with none (free all night: the till's his); with one, the helper's
 * stool beside hers (her chair's hers, whether she's in it just now or on her way back to it); with two (item 1409) both are theirs, and
 * there's no seat for him */
export const tillSeatFor = (cashiers: number): TillSeat | null => (cashiers >= 2 ? null : cashiers === 1 ? 'helper' : 'cashier')
/** whether the seat he's on is a cashier's now, one taken on (or put on tonight's rota) since he sat down: up off it, what he's at seen through */
export const seatTaken = (seat: TillSeat, cashiers: number) => cashiers > (seat === 'cashier' ? 0 : 1)

/** the counter's place it is (game/staff/counterCrew) */
export const counterSeat = (seat: TillSeat): CounterSeat => (seat === 'cashier' ? 'chair' : 'stool')
/** whether a payment's his to take: in the cashier's chair, alone there, all of them; on the stool by the tablet (item 1409) those by card, the
 * cashier beside him the cash (he only kept her company) */
export const ringsUp = (seat: TillSeat, card: boolean) => seatFor(card ? 'card' : 'cash', seat === 'helper') === counterSeat(seat)

/**
 * How long he minds the till (s): the least, and how much more at random, with the shop open and shut (with it open a little longer than a
 * sit on the waiting bench, 8 to 13 s: put there to see people out, he stays to); the most while people keep coming up to pay (the fire
 * wants him back: the kitchen waits for him meanwhile); and how much longer at the very most for the one he's at then (item 1409)
 */
export const TILL_MIND = { open: [15, 10] as const, shut: [40, 25] as const, most: 90, last: 20 }

/**
 * Whether his while at the till is up: `sat` seconds there, `stay` his while (TILL_MIND), how many are still to pay (on their way out and not
 * yet past the till: TILL_STATE.queue) and whether he's at one now (`atOne`: a payment of his, or a takeaway's bag). Never in the middle of
 * one (item 1409: his hands are at their change and their invoice). In the chair, alone there, not while anyone's still to pay (put there to
 * see them out, he sees them out), but at `most` whoever's still to; on the stool, the cashier there for the rest, his while; on either, as
 * soon as it's a cashier's (`taken`: seatTaken)
 */
export function tillMindOver(sat: number, stay: number, seat: TillSeat, toPay: number, atOne: boolean, taken = false, most = TILL_MIND.most) {
  if (atOne && sat < most + TILL_MIND.last) return false
  if (sat >= most || taken) return true
  if (sat < stay) return false
  return seat !== 'cashier' || toPay <= 0
}
