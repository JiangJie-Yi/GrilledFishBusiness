// A takeaway's bag on its way over the counter (item 1409, game/guests/bagGive): whose of the two at the counter it is, how they turn and lean to it, and
// the till's own frame its way's in. GuestBar3D moves it on and puts the hands to it (bar's BAG_HANDS); whoever's sat there follows them (roasting/crewWalk,
// staff/Boss), and guestbar/register leaves them be at the tablet meanwhile.
import type * as THREE from 'three'
import { manned, seatFor, type CounterSeat } from '@/game/staff/counterCrew'
import { cashierIn } from '@/shops/grill/bar'
import { stoolIn } from './paying'

/** whose bag it is now (null: none on its way), how far they're turned from how they sit, how far they lean, and whether their hands are at it */
export const BAG_OVER = { seat: null as CounterSeat | null, turn: 0, lean: 0, hands: false }
export const bagOf = (seat: CounterSeat) => BAG_OVER.seat === seat
export function bagDone() { BAG_OVER.seat = null; BAG_OVER.turn = BAG_OVER.lean = 0; BAG_OVER.hands = false }
/** whose the bags are with those sat there now, whether they are, and whether one of the two's sat there */
export const bagSeat = () => seatFor('bag', stoolIn())
export const bagsIn = () => manned('bag', cashierIn(), stoolIn())
export const seatIn = (seat: CounterSeat) => (seat === 'stool' ? stoolIn() : cashierIn())
/** the till's own frame (guestbar/register's RegisterLive: x along the counter, z to whoever's sat at it), and its counter's top in it */
export const TILL_FRAME = { root: null as THREE.Object3D | null, top: 0 }
