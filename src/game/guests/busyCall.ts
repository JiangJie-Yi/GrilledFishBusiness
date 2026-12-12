// (item 1545, the owner's 「有時候在忙的時候，店員會邊處理收銀及邊接電話，示意情境可以自由發揮。」) A call taken at the counter by whoever's in
// the middle of a payment: rung on a while with nobody else for it (game/guests/phoneOrders' ANSWER_S is for one who's free), they take it up
// at a still moment in the payment (the bill rung up and said, their money not out yet: both hands idle), the payment held the moment it
// takes: up with their other hand, wedged between ear and shoulder and let go of, and that hand's back at the payment; a word into it as it
// goes on (「請稍等一下」), the caller kept waiting till it's done. Then up to it again with that hand, held at the ear: sorry to have kept
// them, what they'd like heard, said back with the time, put down. An app's order isn't taken so: its button wants a hand and a look, it
// waits for them. Pure: till/phoneState moves it on, till/phoneHands puts the hand and the phone, till/OrderPhone says the words.

/** how long it's rung while they're at a payment before they take it anyway (the shop's seconds) */
export const BUSY_RING = 3.5
/**
 * How it goes (the shop's seconds from as their hand sets out to it): out to it as it lies, gripped, up to the shoulder, let go of there,
 * the hand back to the payment, a word into it; held there till the payment's done; up to it again, gripped, to the ear in the hand, sorry
 * to have kept them, what they'd like heard, said back, put down, let go of, the hand home
 */
export const BUSY = { out: 0.45, grip: 0.14, up: 0.55, let: 0.12, back: 0.4, hello: 1.7, take: 0.35, regrip: 0.12, ear: 0.3, sorry: 1.2,
  hear: 1.7, say: 2.7, down: 0.55, letGo: 0.14, home: 0.45 } as const
const UP_AT = BUSY.out + BUSY.grip
/** when it's wedged at the shoulder */
export const WEDGED_AT = UP_AT + BUSY.up
const LET_AT = WEDGED_AT + BUSY.let
/** their hand back at the payment from it: the payment's held till then (it's taken up at a still moment in it, both hands idle) */
export const HANDS_BACK_AT = LET_AT + BUSY.back
/** where it waits while the payment's on: the word said, both hands back at it */
export const HOLD_AT = HANDS_BACK_AT + BUSY.hello
const TAKE_AT = HOLD_AT + BUSY.take, HELD_AT = TAKE_AT + BUSY.regrip
/** at the ear in the hand again */
export const EAR_AT = HELD_AT + BUSY.ear
/** what they'd like heard from here (the order's down: game/guests/phoneOrders' TAKEN_AT for a call taken at once) */
export const BUSY_TAKEN_AT = EAR_AT + BUSY.sorry
/** said back to them */
export const BUSY_BACK_AT = BUSY_TAKEN_AT + BUSY.hear
const DOWN_AT = BUSY_BACK_AT + BUSY.say, LAID_AT = DOWN_AT + BUSY.down, LET_GO_AT = LAID_AT + BUSY.letGo
/** done with */
export const BUSY_END = LET_GO_AT + BUSY.home
/** the word into it as it's wedged (「請稍等一下」), and sorry to have kept them as it's back at the ear */
export const BUSY_HELLO_AT = WEDGED_AT + 0.05, BUSY_SORRY_AT = EAR_AT + 0.05

/**
 * Whether whoever's at a payment takes it anyway: a call (an app's order waits for their hands), rung BUSY_RING, at a still moment in the
 * payment (`still`: the bill rung up, their money not out yet, both hands idle), their hands not at a bag
 */
export const takesBusy = (by: 'call' | 'app', rung: number, still: boolean, bagging: boolean) => by === 'call' && still && !bagging && rung >= BUSY_RING
/** whether the payment's held for it: their hand's at the phone, not back at the payment yet */
export const holdsPay = (t: number) => t < HANDS_BACK_AT

/** its own clock on by `dt`: up to HOLD_AT and kept there while they're still at the payment (`paying`); on once it's done */
export const busyStep = (t: number, dt: number, paying: boolean) => (paying && t <= HOLD_AT ? Math.min(t + dt, HOLD_AT) : t + dt)

/** how long till they're done with it, the payment still to take `payLeft` (the shop's seconds) */
export const busyLeft = (t: number, payLeft: number) => (t <= HOLD_AT ? Math.max(HOLD_AT - t, payLeft) + (BUSY_END - HOLD_AT) : BUSY_END - t)

const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/**
 * Where it's at: how far their other hand's out at it (from where the payment has it; 0 while it's at the payment), the phone in that hand
 * (`held`) or wedged at the shoulder by itself (`wedged`), how far it's up off the marble (`up`), how far on from the shoulder to the ear
 * in the hand (`ear`), and whether it's done with
 */
export type BusyNow = { hand: number; held: boolean; wedged: boolean; up: number; ear: number; done: boolean }
export const newBusyNow = (): BusyNow => ({ hand: 0, held: false, wedged: false, up: 0, ear: 0, done: false })
export function busyAt(t: number, now: BusyNow): BusyNow {
  now.done = t >= BUSY_END
  now.hand = Math.max(ease(0, BUSY.out, t) * (1 - ease(LET_AT, HANDS_BACK_AT, t)), ease(HOLD_AT, TAKE_AT, t) * (1 - ease(LET_GO_AT, BUSY_END, t)))
  now.held = (t >= BUSY.out + BUSY.grip * 0.5 && t < WEDGED_AT + BUSY.let * 0.5) || (t >= TAKE_AT + BUSY.regrip * 0.5 && t < LAID_AT + BUSY.letGo * 0.5)
  now.wedged = t >= WEDGED_AT + BUSY.let * 0.5 && t < TAKE_AT + BUSY.regrip * 0.5
  now.up = ease(UP_AT, WEDGED_AT, t) * (1 - ease(DOWN_AT, LAID_AT, t))
  now.ear = ease(HELD_AT, EAR_AT, t)
  return now
}
