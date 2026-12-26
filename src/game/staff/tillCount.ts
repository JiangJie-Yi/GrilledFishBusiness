// (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」) The owner taking the
// till's drawer up after closing, sat in the cashier's chair: what's over the float (game/money/till's floatOf) in each compartment and
// cup taken out into his bank bag, and what's short of it put in from the bag, a compartment at a time, his hand going to each. Pure timing;
// staff/Boss.tsx puts his hands, the bag and the money in his hand, guestbar/register draws the drawer and says where each compartment is.
import { isNote } from '@/data/cash'
import type { Currency } from '@/data/currency'
import { floatOf, kindsIn, type Denom, type DrawerCash } from '@/game/money/till'

/** one compartment or cup to see to: its denomination (item 1978: and whose money, `note` if it's a note), and how many of it come out (below nought: that
 * many put in from the bag) */
export type TillStep = { k: Denom; n: number; cur: Currency; note: boolean }
/** the compartments and cups not at the float, in the order he goes to them: the notes first, the biggest first (as they're counted), then
 * the coins, the biggest first */
export function tillSteps(d: DrawerCash, float: Readonly<DrawerCash> = floatOf(d.cur)): TillStep[] {
  return kindsIn(d).filter((k) => d[k] !== float[k]).map((k) => ({ k, n: d[k] - float[k], cur: d.cur, note: isNote(k, d.cur) }))
}

/** how long each beat takes (s of the game's) */
export const TILL_BEAT = {
  /** sat down: the bag out of his breast and laid on the counter by the drawer, as the drawer comes out (the register's spring) */
  bagOut: 0.8,
  /** notes out: his hand down into the compartment; taking hold of what's over the float (out of the drawer at its middle); up before him,
   * the bundle turned across and his other hand at its far end (then counted: COUNT_FLICK a note); over the bag; let down into it */
  reach: 0.4, grip: 0.16, lift: 0.34, bag: 0.36, drop: 0.16,
  /** coins out: his hand into the cup and the coins scooped up toward him (out of the drawer at its middle), then over the bag and into it */
  scoop: 0.22,
  /** put in (short of the float): his hand to the bag; the money taken out of it (in his hand at its middle); over the compartment; put
   * down in it (into the drawer at its middle) */
  pick: 0.2, carry: 0.36, put: 0.2,
  /** done: the drawer pushed home (his hand to its front and in); the bag taken up off the counter and put back in his breast */
  shut: 0.5, bagIn: 0.75,
}
/** a flick of his thumb a note as he counts them, at least FLICKS_MIN, at most FLICKS_MAX (a thick bundle riffled through quicker) */
export const COUNT_FLICK = 0.16
export const FLICKS_MIN = 2, FLICKS_MAX = 5
export const countFlicks = (n: number) => Math.max(FLICKS_MIN, Math.min(FLICKS_MAX, Math.abs(n)))
export type TillBeat = 'reach' | 'grip' | 'lift' | 'count' | 'bag' | 'drop' | 'scoop' | 'pick' | 'carry' | 'put'

/** the beats at one compartment, in order, each with how long it takes */
export function stepBeats(st: TillStep): [TillBeat, number][] {
  const B = TILL_BEAT
  if (st.n < 0) return [['bag', B.bag], ['pick', B.pick], ['carry', B.carry], ['put', B.put]]
  if (st.note) return [['reach', B.reach], ['grip', B.grip], ['lift', B.lift], ['count', countFlicks(st.n) * COUNT_FLICK], ['bag', B.bag], ['drop', B.drop]]
  return [['reach', B.reach], ['scoop', B.scoop], ['bag', B.bag], ['drop', B.drop]]
}
/** how long a compartment takes */
export const stepLen = (st: TillStep) => stepBeats(st).reduce((a, [, s]) => a + s, 0)
/** when a beat begins in a compartment (s from its start); -1 if it isn't one of its beats */
export function beatStart(st: TillStep, beat: TillBeat) {
  let at = 0
  for (const [b, s] of stepBeats(st)) { if (b === beat) return at; at += s }
  return -1
}
/** which beat he's at `t` into a compartment, and how far through it (0..1); before it the first, past it the last at its end */
export function stepAt(st: TillStep, t: number): { beat: TillBeat; k: number } {
  const beats = stepBeats(st)
  let at = 0
  for (const [b, s] of beats) {
    if (t < at + s) return { beat: b, k: Math.max(0, (t - at) / s) }
    at += s
  }
  return { beat: beats[beats.length - 1][0], k: 1 }
}
/** the beat in which the money changes hands at a compartment: taken hold of in it (notes), scooped up out of it (coins), put down in it */
export const moneyBeat = (st: TillStep): TillBeat => (st.n < 0 ? 'put' : st.note ? 'grip' : 'scoop')
/** when the money leaves the drawer (or goes into it) at a compartment, s from its start: half way through that beat */
export function moneyAt(st: TillStep) {
  const b = moneyBeat(st)
  return beatStart(st, b) + (stepBeats(st).find(([x]) => x === b)?.[1] ?? 0) / 2
}
/** whether money's in his hand `t` into a compartment: taken out, from its taking hold till it's gone down into the bag; put in, from its
 * coming out of the bag (half way through the pick) till it's put down in the drawer */
export function inHand(st: TillStep, t: number) {
  if (st.n < 0) return t >= beatStart(st, 'pick') + TILL_BEAT.pick / 2 && t < moneyAt(st)
  return t >= moneyAt(st) && t < stepLen(st)
}
/** the whole of it: the bag out, every compartment, the drawer pushed home and the bag put away (s) */
export const tillLen = (steps: TillStep[]) => TILL_BEAT.bagOut + steps.reduce((a, st) => a + stepLen(st), 0) + TILL_BEAT.shut + TILL_BEAT.bagIn
