// The second cook at the chopping board with what he's brought to it (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」). He stood at it
// with his hands under the table's top and his body still, the same for everything, and rods grew out of the food by themselves, as many as there
// were in the same moment. Now each is got ready its own way: vegetables cut, a fish laid straight, meat pushed up together on its way to the rod;
// then the rods out of their holder and each pushed through its food by hand, one after another. All of it in the time it took (game/kitchen/
// chefFlow's PREP_S and PUSH_S): how long he's at it is the kitchen's, only what he does with it is here. Pure; nothing made a frame.
import { PUSH_S } from '@/game/kitchen/chefFlow'
import { easeOf } from './acting'

const clamp = (k: number) => Math.min(1, Math.max(0, k))

/** when his rods go in: `from` of his own time there (s), the first; `each` of them so long going in (s, as the clock on the wall has it) */
export type Pushes = { from: number; each: number }
/** how much of the time he has goes on pushing them in, with one, two, three to do: the rest is for getting them ready, and to the holder and back */
export const PUSHED_OF = [0, 0.38, 0.56, 0.66] as const
/**
 * ... `prep` s of his own he's there, `rate` of those to a second (his pace, the game's speed), `rods` to go in, set to it at `began` of them (turned round to the
 * board: home from the fridge under the table and the sacks he's there before he is): the last of them in just when the one was with one to do.
 * (Pushed in by the wall's clock (item 1825), at double speed too: PUSH_S a rod, less with two or three)
 */
export function pushesOf(prep: number, rate: number, rods: number, began: number, out: Pushes): Pushes {
  const all = Math.max(0, prep - PUSH_S) / rate + PUSH_S, left = Math.max(0, all - began / rate)
  out.each = rods > 0 ? Math.min(PUSH_S, (left * PUSHED_OF[Math.min(3, rods)]) / rods) : 0
  out.from = rods > 0 ? (all - rods * out.each) * rate : prep
  return out
}
/** ... and how long that leaves him to get them ready (s, as seen) */
export const readyFor = (p: Pushes, rate: number, began: number) => Math.max(0, p.from - began) / rate

/** how a food's got ready: cut; stroked straight from its middle to its two ends (a whole fish); pushed up together from its two ends (pieces of meat);
 * pressed down where it lies */
export type Way = 'chop' | 'straighten' | 'gather' | 'press'
export const WAY_OF: Record<'fish' | 'skewer' | 'veg' | 'kitchen', Way> = { fish: 'straighten', skewer: 'gather', veg: 'chop', kitchen: 'press' }
/** how long the knife wants (s, as seen): out of the holder and over, a cut, back into it and out with the rods, till the first goes in; and with none to do */
export const KNIFE_S = 0.75, KNIFE_LOOSE_S = 0.9
/** ... with his right hand at the knife already as his left lays the one thing down (item 1831: laid down from his hand, it left no time for the knife, home from
 * the sacks): over it as it's about to lie, `over` of its own s after he's begun with it; the least a cut takes, and each of the two ways between the holder and the food */
export const HELD = { over: 0.29, cut: 0.14, way: 0.15 } as const
const HELD_S = HELD.over + HELD.cut + 2 * HELD.way
/** the way there's time for, `s` of it: vegetables cut only with time for the knife; pressed together by hand in a rush, or with more than one to do. (All of
 * it done quicker his hands went at 20 m/s at double speed, and there was nothing to be made out of it) */
export const wayIn = (way: Way, rods: number, s: number, held = false): Way => (way === 'chop' && s < (held ? HELD_S : rods > 0 ? KNIFE_S : KNIFE_LOOSE_S) ? 'press' : way)

/**
 * What he does before the first rod goes in, up to what part of that time. With the knife: reaching for it as the other hand puts the food down, over
 * it with it, cutting; by hand: putting it down, at it. Then on to the holder for the rods (the knife back into it), and over to the food
 * with them (on into the first of the first one's going in: `bringBy`). With no rod to push (the ones laid on the net as they are), all of his time at it: so much the more of it on the work
 */
export type BoardStep = 'knife' | 'over' | 'cut' | 'down' | 'set' | 'work' | 'holder' | 'bring' | 'push' | 'done'
type Marks = readonly (readonly [step: BoardStep, until: number])[]
const KNIFE: Marks = [['knife', 0.04], ['over', 0.25], ['cut', 0.51], ['holder', 0.76], ['bring', 1]]
const KNIFE_LOOSE: Marks = [['knife', 0.03], ['over', 0.24], ['cut', 0.78], ['down', 0.98]]
const BY_HAND: Marks = [['set', 0.12], ['work', 0.42], ['holder', 0.72], ['bring', 1]]
const BY_HAND_LOOSE: Marks = [['set', 0.1], ['work', 0.96]]
/** with no time for anything else (less than HAND_S, as seen): put down with the one hand as the other's off for the rods */
const STRAIGHT_ON: Marks = [['holder', 0.5], ['bring', 1]]
export const HAND_S = 0.5
/** the knife in his hand as it's laid down (HELD); the hand at the holder and no time for the knife after all: on with a rod from there */
const WITH_KNIFE: [BoardStep, number][] = [['over', 0], ['cut', 0], ['holder', 0], ['bring', 1]], WITH_KNIFE_LOOSE: [BoardStep, number][] = [['over', 0], ['cut', 0], ['down', 0.98]]
const FROM_HOLDER: Marks = [['holder', 0.4], ['bring', 1]]
/** the steps there's time for, `s` of it, `held` with his right hand at the holder already (the marks are changed in place: used at once) */
export function marksOf(way: Way, rods: number, s: number, held = false): Marks {
  if (way !== 'chop') return rods === 0 ? BY_HAND_LOOSE : held ? FROM_HOLDER : s < HAND_S ? STRAIGHT_ON : BY_HAND
  if (!held) return rods > 0 ? KNIFE : KNIFE_LOOSE
  const m = rods > 0 ? WITH_KNIFE : WITH_KNIFE_LOOSE, go = Math.max(0.2, HELD.way / s)
  m[0][1] = Math.max(0.2, HELD.over / s)
  if (rods > 0) { m[1][1] = 1 - 2 * go; m[2][1] = 1 - go } else m[1][1] = 0.98 - go
  return m
}
/** which of them he's at, and how far through it (0..1) */
export type BoardBeat = { step: BoardStep; k: number }
/** ... `t` s (as seen) into it, `s` of them till the first rod's to go in, `rods` of them */
export function boardBeat(t: number, s: number, rods: number, way: Way, out: BoardBeat, held = false): BoardBeat {
  const at = s > 0 ? t / s : 1, marks = marksOf(way, rods, s, held)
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
/** how long he's at the food itself (s, as seen), with `s` till the first rod's to go in; none of it with no time for it */
export function atItFor(way: Way, s: number, rods: number, held = false) {
  const m = marksOf(way, rods, s, held), i = m.findIndex(([step]) => step === 'cut' || step === 'work')
  return i < 0 ? 0 : (m[i][1] - (i ? m[i - 1][1] : 0)) * s
}
/** and how many strokes that is: fewer with less time to it, none of them any quicker; by hand no more than wanted, each the easier for it */
export const strokesOf = (way: Way, s: number) => way === 'chop' ? Math.max(1, Math.min(STROKES, Math.floor(s / STROKE_S))) : Math.max(1, Math.min(HAND_STROKES, Math.floor(s / HAND_STROKE_S), Math.round(s / 0.3) + 1))

/** a rod's two shoves as the motion of it has them (crewMotions' `skewer`: drawn back, in, drawn back, in): from when to when */
export const SHOVES = [[0.22, 0.46], [0.68, 0.94]] as const
/** with more than one to do, how much of each one's time goes on bringing it from the last one's place to its own (parts of it) */
export const BRING_NEXT = 0.4
/** how far into its going in a rod may still be on its way over to its food: till the first shove of it, however many there are */
export const bringBy = (rods: number) => (rods > 1 ? BRING_NEXT : 0.2)
/** the first one's brought from the holder, over the last of his time before it and on into that: how much of its way it's come as it starts going in
 * (`s` till then, `each` for its going in, as seen) */
export function broughtOf(way: Way, s: number, rods: number, each: number, held = false) {
  const m = marksOf(way, rods, s, held), before = (1 - (m[m.length - 2]?.[1] ?? 0)) * s
  return before > 0 ? before / (before + bringBy(rods) * each) : 0
}
/** how far in the `n`th of `rods` rods is, `u` (0..1) of its going in: in two shoves with one to do; in one, with more */
export function shoved(u: number, n: number, rods: number): number {
  const shove = (k: number, [a, b]: readonly [number, number]) => easeOf('hit', clamp((k - a) / (b - a)))
  if (rods <= 1) return 0.55 * shove(u, SHOVES[0]) + 0.45 * shove(u, SHOVES[1])
  return shove(skewerAt(u, n, rods), SHOVES[n % 2])
}
/** how far on the motion of it is by then: the whole of it for one, a half for each of more */
export const skewerAt = (u: number, n: number, rods: number) => (rods <= 1 ? u : (n % 2) / 2 + clamp(u) / 2)
