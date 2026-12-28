/**
 * (item 1889, the owner's 「洗碗機我看到都忽略」) A load put in the dish washer under the sink, beat by beat (until then the plates went out of the sink
 * and into it by themselves, half a second each, while whoever it was circled their hands in the basin, and its door shut by itself): its door
 * drawn down by its bar and its basket out with it (`open`); each thing taken up, a rinse under the tap, and over into its place in the basket
 * (`item`); the door swung up (`shut`); the button pressed (`press`), and it washes. And taking them out: its door down, a cloud of steam, and
 * the plates over onto the tray two at a time, and (item 2026, every door there is by somebody's hand) its door swung up again by its bar: it had shut
 * by itself behind them as they went off with the plates. In the seconds of whoever's at it.
 */
export type LoadBeat = 'open' | 'item' | 'shut' | 'press'
export const BEAT_S: Readonly<Record<LoadBeat, number>> = { open: 0.45, item: 0.6, shut: 0.4, press: 0.3 }
/** a whole load of `n` things: from the door's bar to the button */
export const loadS = (n: number) => BEAT_S.open + n * BEAT_S.item + BEAT_S.shut + BEAT_S.press

const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how far through its beat a thing's up off where it lay and under the tap, and is taken away from under it again */
export const UNDER_BY = 0.3, UNDER_TILL = 0.46
/** a thing `k` of its beat through (0..1): how far from where it lay to under the tap (`rinse`), how far on from there into its place (`over`, a little
 * arc up between: `arc` 0..1..0), and whether the tap's stream is on it */
export function itemAt(k: number): { rinse: number; over: number; arc: number; wet: boolean } {
  const over = ease((k - UNDER_TILL) / (1 - UNDER_TILL))
  return { rinse: ease(k / UNDER_BY), over, arc: Math.sin(Math.PI * over), wet: k >= UNDER_BY * 0.8 && k <= UNDER_TILL }
}

/** taking a load out: the door down first, then two plates at a time, each pair so long, onto the tray; the door up again last */
export const TAKE_OPEN = 0.45, TAKE_PAIR = 0.3, TAKE_SHUT = 0.45
/** when the last of `n` are on it, and their hand's on the door's bar again; and when it's shut */
export const tookS = (n: number) => TAKE_OPEN + Math.ceil(n / 2) * TAKE_PAIR + 0.05
export const takeS = (n: number) => tookS(n) + TAKE_SHUT
/** the `i`th plate of those being taken out `t` seconds in: 0 in its place in the basket .. 1 on the tray */
export const takenAt = (t: number, i: number) => ease((t - TAKE_OPEN - Math.floor(i / 2) * TAKE_PAIR) / TAKE_PAIR)
/** (item 1955) and off the draining rack by the sink, a trip's worth, two at a time again, each pair so long: the hand out to them for the first
 * OFF_HAND of it, and only then over with it onto the tray (they went onto it all at once, 0.6 s in, no hand on them) */
export const OFF_PAIR = 0.56, OFF_HAND = 0.36
export const offS = (n: number) => Math.ceil(n / 2) * OFF_PAIR + 0.06
/** `t` seconds in, the `i`th of them: how far the hand's out to it from the tray, and how far it's come itself: 0 in its bay .. 1 on the tray */
export const offHand = (t: number, i: number) => ease((t / OFF_PAIR - Math.floor(i / 2)) / OFF_HAND)
export const offOver = (t: number, i: number) => ease((t / OFF_PAIR - Math.floor(i / 2) - OFF_HAND) / (1 - OFF_HAND))
