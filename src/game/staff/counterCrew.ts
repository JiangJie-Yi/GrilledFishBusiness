// Who at the counter does what (item 1409, the owner's 「櫃台總共可以雇用兩位。」「收銀員還有任務就是接電話外帶及外送平台的訂單。」): one there does it
// all; with two, one's on the register and one on the tablet. Rules kept out of the 3D so they can be tested.

/** the most at the counter on a shift, and how many the one-click hiring and the auto-run take on (the second's the player's to take on) */
export const COUNTER_MAX = 2, COUNTER_WANT = 1
/** the counter's two places, as they're filled: the chair behind the register, and the low stool along from it behind the tablet */
export type CounterSeat = 'chair' | 'stool'
export const COUNTER_SEATS: readonly CounterSeat[] = ['chair', 'stool']
/** what there's to do at the counter: cash into the register and the change; a card on the reader and its invoice; the phone (a takeaway rung
 * in, a delivery app's order); a takeaway's bag over the till */
export type CounterJob = 'cash' | 'card' | 'phone' | 'bag'
/** whose it is: one in the chair does it all; with someone on the stool (`stool`), by the tablet, the cards and the phone are theirs, the money and
 * the bags (their table's behind the chair) the chair's */
export const seatFor = (job: CounterJob, stool: boolean): CounterSeat => (stool && (job === 'card' || job === 'phone') ? 'stool' : 'chair')
/** whether whose it is is sat there: if not, it waits for someone called round to stand in at the register */
export const manned = (job: CounterJob, chair: boolean, stool: boolean) => (seatFor(job, stool) === 'stool' ? stool : chair)
/** how long a payment takes with so many at the counter (×): with two, one's ringing up while the other does the rest of it */
export const PAY_TWO = 0.8
export const payPace = (crew: number) => (crew >= COUNTER_MAX ? PAY_TWO : 1)
