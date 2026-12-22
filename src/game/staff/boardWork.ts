// The second cook at the chopping board with what he's brought to it (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」). He stood at it
// with his hands under the table's top and his body still, the same for everything, and rods grew out of the food by themselves, as many as there
// were in the same moment. Now each is got ready its own way: vegetables cut, a fish laid straight, meat pushed up together on its way to the rod;
// then the rods out of their holder and each pushed through its food by hand, one after another. All of it in the time it took (game/kitchen/
// chefFlow's PREP_S and PUSH_S): how long he's at it is the kitchen's, only what he does with it is here. Pure; nothing made a frame.
import { PUSH_S } from '@/game/kitchen/chefFlow'
import { easeOf } from './acting'

const clamp = (k: number) => Math.min(1, Math.max(0, k))

/** when his rods go in: `from` of his own time at it (s), the first; `each` of them so long going in (s, as the clock on the wall has it) */
export type Pushes = { from: number; each: number }
/** the most of his time at it that goes on pushing them in: the rest is for getting them ready */
export const PUSHED_OF = 0.6
/**
 * ... `prep` s of his own he's at it, `rate` of those to a second (his pace, the game's speed), `rods` to go in: the last of them in just when the one
 * was with one to do. (Pushed in by the wall's clock (item 1825), at double speed too: PUSH_S a rod, less with two or three)
 */
export function pushesOf(prep: number, rate: number, rods: number, out: Pushes): Pushes {
  const all = Math.max(0, prep - PUSH_S) / rate + PUSH_S
  out.each = rods > 0 ? Math.min(PUSH_S, (all * PUSHED_OF) / rods) : 0
  out.from = rods > 0 ? Math.max(0, (all - rods * out.each) * rate) : prep
  return out
}

/** how a food's got ready: cut; stroked straight from its middle to its two ends (a whole fish); pushed up together from its two ends (pieces of meat);
 * pressed down where it lies */
export type Way = 'chop' | 'straighten' | 'gather' | 'press'
export const WAY_OF: Record<'fish' | 'skewer' | 'veg' | 'kitchen', Way> = { fish: 'straighten', skewer: 'gather', veg: 'chop', kitchen: 'press' }

/**
 * What he does before the first rod goes in, up to what part of that time. With the knife: reaching for it as the other hand puts the food down, over
 * it with it, cutting; by hand: putting it down, at it. Then on to the holder for the rods (the knife let go of on his way), and over to the
 * food with them. With no rod to push (the ones laid on the net as they are), all of his time at it: so much the more of it on the work
 */
export type BoardStep = 'knife' | 'over' | 'cut' | 'down' | 'set' | 'work' | 'holder' | 'bring' | 'push' | 'done'
type Marks = readonly (readonly [step: BoardStep, until: number])[]
const KNIFE: Marks = [['knife', 0.15], ['over', 0.3], ['cut', 0.6], ['holder', 0.8], ['bring', 1]]
const KNIFE_LOOSE: Marks = [['knife', 0.1], ['over', 0.2], ['cut', 0.86], ['down', 0.98]]
const BY_HAND: Marks = [['set', 0.14], ['work', 0.46], ['holder', 0.7], ['bring', 1]]
const BY_HAND_LOOSE: Marks = [['set', 0.1], ['work', 0.96]]
export const marksOf = (way: Way, rods: number): Marks => (way === 'chop' ? (rods > 0 ? KNIFE : KNIFE_LOOSE) : rods > 0 ? BY_HAND : BY_HAND_LOOSE)
/** which of them he's at, and how far through it (0..1) */
export type BoardBeat = { step: BoardStep; k: number }
/** ... `t` s of his own time into it, the first rod's at `from`, `rods` of them */
export function boardBeat(t: number, from: number, rods: number, way: Way, out: BoardBeat): BoardBeat {
  const at = from > 0 ? t / from : 1, marks = marksOf(way, rods)
  let was = 0
  for (const [step, until] of marks) {
    if (at < until) { out.step = step; out.k = clamp((at - was) / (until - was)); return out }
    was = until
  }
  out.step = rods > 0 ? 'push' : 'done'
  out.k = 1
  return out
}

/** the least a stroke takes (s, as seen), the knife's and a bare hand's; the most of them there are to one go, of each */
export const STROKE_S = 0.13, HAND_STROKE_S = 0.15, STROKES = 6, HAND_STROKES = 4
/** how long he's at the food itself (s, as seen), the first rod `from` s of his own into it, `rate` of those to a second */
export function atItFor(way: Way, from: number, rate: number, rods: number) {
  const m = marksOf(way, rods), i = m.findIndex(([step]) => step === 'cut' || step === 'work')
  return ((m[i][1] - (i ? m[i - 1][1] : 0)) * from) / rate
}
/** and how many strokes that is: fewer with less time to it, none of them any quicker; by hand no more than wanted, each the easier for it */
export const strokesOf = (way: Way, s: number) => way === 'chop' ? Math.max(1, Math.min(STROKES, Math.floor(s / STROKE_S))) : Math.max(1, Math.min(HAND_STROKES, Math.floor(s / HAND_STROKE_S), Math.round(s / 0.3) + 1))

/** a rod's two shoves as the motion of it has them (crewMotions' `skewer`: drawn back, in, drawn back, in): from when to when */
export const SHOVES = [[0.22, 0.46], [0.68, 0.94]] as const
/** with more than one to do, how much of each one's time goes on bringing it from the last one's place to its own (parts of it) */
export const BRING_NEXT = 0.4
/** how far in the `n`th of `rods` rods is, `u` (0..1) of its going in: in two shoves with one to do; in one, with more */
export function shoved(u: number, n: number, rods: number): number {
  const shove = (k: number, [a, b]: readonly [number, number]) => easeOf('hit', clamp((k - a) / (b - a)))
  if (rods <= 1) return 0.55 * shove(u, SHOVES[0]) + 0.45 * shove(u, SHOVES[1])
  return shove(skewerAt(u, n, rods), SHOVES[n % 2])
}
/** how far on the motion of it is by then: the whole of it for one, a half for each of more */
export const skewerAt = (u: number, n: number, rods: number) => (rods <= 1 ? u : (n % 2) / 2 + clamp(u) / 2)
