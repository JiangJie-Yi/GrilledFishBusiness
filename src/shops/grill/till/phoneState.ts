// The shop's phone on the counter (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」「收銀員還有任務就是接電話外帶及外送平台的訂單。」): what's ringing on
// it and who's at it. Roasting rings it and puts what's taken on it through to the kitchen; GuestBar3D moves it on (phoneStep), those at the counter going to
// it between one payment or bag and the next, a stand-in called round if there's nobody there; till/OrderPhone draws it and puts their hands to it.
import { BUSY_END, BUSY_TAKEN_AT, busyStep, holdsPay, takesBusy } from '@/game/guests/busyCall'
import { keep } from '@/game/system/hotKeep'
import { answers, phoneEnd, RING_S, TAKEN_AT, takesItself, type Names } from '@/game/guests/phoneOrders'
import { seatFor, type CounterSeat } from '@/game/staff/counterCrew'
import { TILL_STATE } from '@/shops/grill/bar'
import { phoneMark } from '@/ui/kit/phoneStore'
import { bagOf, seatIn } from './bagOver'
import { COUNTER_WHO, PAYING, stoolIn } from './paying'

/** one ringing: whose (their number), how it came, how many dishes they'd like, how long it's rung (the shop's seconds) */
export type Ring = { id: number; by: 'call' | 'app'; want: number; t: number }
/**
 * Whoever's at it: where their hands are (the chair's or the stool's; null, the player's own press, no one's hand to it), who they are (a figure's id; `stand`:
 * come round to stand in at the till, not sat there), how long since their hand set out (the shop's seconds: game/guests/phoneOrders' TAP and CALL), whether
 * it's taken yet, and how much of what they say they've said. `busy` (item 1545): taken up in the middle of a payment, wedged at the shoulder while it goes on
 * (game/guests/busyCall's clock, not CALL's)
 */
export type AtPhone = { seat: CounterSeat | null; who: string; stand: boolean; t: number; taken: boolean; said: number; busy: boolean }
export const PHONE = keep(import.meta.hot, 'ORDER_PHONE', {
  ring: null as Ring | null,
  at: null as AtPhone | null,
  /** taken on it, for the kitchen: Roasting's next look puts it through */
  take: null as Ring | null,
  /** what came of the last one taken: its dishes (none: nothing of what they'd like to be had, or, item 1837, nothing that can be made in time: `late`) and the
   * minute it was told for; when (performance.now()) */
  got: null as { id: number; by: 'call' | 'app'; dishes: readonly Names[]; told: number; at: number; late?: boolean } | null,
  /** the last one nobody took, and when (performance.now()) */
  missed: null as { id: number; by: 'call' | 'app'; at: number } | null,
  /** the player's clicked on it, ringing */
  asked: false,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __phone: PHONE })

/** whose it is, of those sat at the counter; null, nobody there for it */
export const phoneSeat = (): CounterSeat | null => { const s = seatFor('phone', stoolIn()); return seatIn(s) ? s : null }
/** whether somebody's to be called round to it, nobody there: a call; an app's order goes through by itself (item 1965: phoneOrders' takesItself) */
export const phoneCalls = () => PHONE.ring?.by === 'call' && !phoneSeat()
/** whether whoever's at `seat` is on it now */
export const onPhone = (seat: CounterSeat) => PHONE.at?.seat === seat
/** whether they're on it, or it's ringing for them (they go to it once they're done with what they're at: no one's called up to them before it); nobody there, whoever's called round to a call */
export const phoneFirst = (seat: CounterSeat) => onPhone(seat) || (!!PHONE.ring && !PHONE.at && (phoneSeat() ?? (phoneCalls() ? 'chair' : null)) === seat)
/** at a payment now */
const paying = (seat: CounterSeat) => TILL_STATE.k >= 0 && PAYING.seat === seat
/** not at a payment or a bag */
const free = (seat: CounterSeat) => !paying(seat) && !bagOf(seat)
/** (item 1545) the payment's held for whoever's at it taking up a call in the middle of it: their hand's at the phone, not back at the payment yet
 * (GuestBar3D's payment's clock) */
export const phoneHoldsPay = () => !!PHONE.at?.busy && holdsPay(PHONE.at.t)

/**
 * The phone moved on by `dt` (the shop's seconds). `clear`: nobody's on their last steps up to the till. `stand`: who's come round to stand in at the till and is
 * there behind it ('' nobody). Says what's happened: 'rings' (nobody there for it: someone's to be called round, to a call), 'missed' (whoever rang has given up), or nothing
 */
export function phoneStep(dt: number, clear: boolean, stand: string): 'rings' | 'missed' | null {
  const P = PHONE, r = P.ring
  if (!r) { P.at = null; P.asked = false; return null }
  if (P.at) {
    const a = P.at
    // (gone from their seat: not taken yet, it rings on for someone else; taken, it's done with)
    if (a.seat && !(a.stand ? stand : seatIn(a.seat))) { P.at = null; if (a.taken) P.ring = null; return null }
    // (item 1545: one taken up in the middle of a payment waits at the shoulder till it's done)
    a.t = a.busy ? busyStep(a.t, dt, !!a.seat && paying(a.seat)) : a.t + dt
    if (!a.taken && a.t >= (a.busy ? BUSY_TAKEN_AT : TAKEN_AT[r.by])) { a.taken = true; P.take = r }
    if (a.t >= (a.busy ? BUSY_END : phoneEnd(r.by))) { P.at = null; P.ring = null }
    P.asked = false
    return null
  }
  r.t += dt
  const seat = phoneSeat(), mine = seat ?? (stand ? 'chair' : null)
  if (mine && clear && free(mine) && (P.asked || answers(r.t, true))) {
    P.at = { seat: mine, who: seat ? COUNTER_WHO[seat] : stand, stand: !seat, t: 0, taken: false, said: 0, busy: false }
    return null
  }
  // (clicked on with everyone at something, or nobody there: the player's own hand to it; item 1965: or an app's, nobody there: no one's)
  if (P.asked || takesItself(r.by, r.t, !!mine)) { P.at = { seat: null, who: '', stand: false, t: 0, taken: false, said: 0, busy: false }; P.asked = false; return null }
  // (item 1545: rung on while whoever's sat there is at a payment: a call's taken up anyway, at a still moment in it (guestbar/register's
  // PAYING.still: the bill rung up, their money not out yet), and talked on as they go on with it)
  if (seat && paying(seat) && takesBusy(r.by, r.t, PAYING.still, !!bagOf(seat))) {
    P.at = { seat, who: COUNTER_WHO[seat], stand: false, t: 0, taken: false, said: 0, busy: true }
    return null
  }
  if (r.t >= RING_S) {
    P.ring = null
    P.missed = { id: r.id, by: r.by, at: performance.now() }
    phoneMark(r.id, { state: 'missed' })
    return 'missed'
  }
  return mine ? null : 'rings'
}
/** the shop shut, or closing with nobody at it: nothing on it, what was ringing let go */
export function phoneStop() {
  if (PHONE.ring && !PHONE.at?.taken) phoneMark(PHONE.ring.id, { state: 'missed' })
  PHONE.ring = PHONE.take = null
  PHONE.at = null
  PHONE.asked = false
}
