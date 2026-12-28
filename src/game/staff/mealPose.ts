// (item 2032, the owner's 「特殊魚貨可拿來…烤給員工犒賞(提升親密值)」) How one of the crew holds themselves on their stool at the bar over a rare fish (game/staff/mealBeats' course), in their figure's own
// frame, with poseKit's words: their little dish set down before them, their hands together over it, the chopsticks in their right to their helping and up to their lips, the other hand
// on the dish's rim. Pure.
import type { HomePose } from './poseKit'
import { abs, at, bump, clamp, floor, mix, O, PI, rest, seg, sin, to, write } from './poseKit'
import { mouthful, type MealBeat, type Mouthful } from './mealBeats'

/** the bar's top before one sat at it, and their dish's middle on it (z): their own frame */
export const BAR = { top: 0.286, dish: 0.425 } as const
/** where the chopsticks' tips are: on their helping, at their lips; and where the hand is from them there */
const ON_DISH = [0, 0.322, 0.425] as const, AT_LIPS = [-0.012, 0.63, 0.302] as const
const HAND_ON = [-0.085, 0.115, -0.075] as const, HAND_UP = [-0.105, -0.035, 0.105] as const

export type AtBar = {
  beat: MealBeat
  /** how long they've been sat (s), and since their dish was set down before them (0..1: their hand going out with it) */
  t: number; laid: number
  /** their own number (0..1) */
  seed: number
}
/** where the tips are and whether there's a piece at them; `out` 1 with the chopsticks in hand */
export type Tips = { x: number; y: number; z: number; out: number; has: boolean }
const M: Mouthful = { near: 0, dip: 0, has: false, took: false, chew: 0 }

export function mealPose(out: HomePose, m: AtBar, tips: Tips): HomePose {
  write(out)
  const { is, k, n } = m.beat, breath = sin(m.t * 1.7 + m.seed * 9)
  // (their hands on the bar's edge, looking on)
  rest(0)
  O.a.hn = 0.05; O.a.ht = 0.05 * sin(m.t * 0.8 + m.seed * 6); O.a.sway = 0.012 * breath
  tips.out = 0; tips.has = false
  if (m.laid < 1) {
    // (their dish put down: out from before them, and back)
    const g = bump(m.laid, 0, 0.45, 0.6, 1)
    to(O.l, g, -0.07, 0.36, 0.39, -0.3); O.a.bend = 0.07 * g; O.l.on = 1
    return O
  }
  if (is === 'pray' || is === 'thanks') {
    // (palms together before them, the head down over them)
    const g = bump(k, 0, 0.24, 0.8, 1), bow = bump(k, 0.26, 0.45, 0.6, 0.78)
    to(O.l, g, -0.024, 0.47, 0.335, -1.15); to(O.r, g, 0.024, 0.47, 0.335, -1.15)
    O.l.on = O.r.on = 1 - g
    O.a.bend = 0.1 * bow; O.a.hn = 0.05 + 0.2 * bow
    O.face = bow > 0.35 ? 'blink' : is === 'thanks' ? 'happy' : null
    return O
  }
  if (is === 'done') return O
  // (the sticks in hand from the first of it to the last, the other hand at the dish's side)
  const eats = is === 'bite', b = eats ? mouthful(k, M) : null, near = b?.near ?? 0
  tips.out = 1
  tips.has = !!b?.has
  tips.x = mix(ON_DISH[0], AT_LIPS[0], near) - 0.02 * sin(near * PI)
  tips.y = mix(ON_DISH[1] + 0.055 * (1 - (b?.dip ?? 0)), AT_LIPS[1], near)
  tips.z = mix(ON_DISH[2], AT_LIPS[2], near) + 0.035 * sin(near * PI)
  at(O.l, tips.x + mix(HAND_ON[0], HAND_UP[0], near), tips.y + mix(HAND_ON[1], HAND_UP[1], near), tips.z + mix(HAND_ON[2], HAND_UP[2], near), mix(-0.5, -0.9, near), 0.35)
  at(O.r, 0.105, 0.355, 0.352, -0.35, 0.3, 1)
  O.a.bend = 0.05 + 0.06 * (b?.dip ?? 0) + 0.05 * near; O.a.hn = 0.12 + 0.08 * (b?.dip ?? 0) - 0.06 * near
  if (b && b.chew > 0) {
    // (chewing it: the cheeks going, a nod to themselves; the first of it a surprise, how good it is)
    const c = b.chew, u = k * 14
    O.a.squash = 0.016 * c * abs(sin(u)); O.a.hs = 0.05 * c * sin(u * 0.5)
    if (n === 0) { O.a.up = 0.02 * bump(k, 0.6, 0.68, 0.72, 0.8); O.face = k < 0.78 ? 'surprised' : 'happy' } else O.face = (n + floor(m.seed * 3)) % 3 === 2 ? 'laugh' : 'happy'
    O.a.hn += 0.07 * c * clamp(sin(u * 0.6))
  } else if (near > 0.75) O.face = 'drink'
  return O
}
/** (their hand out at their dish as it's set down or taken up: the dish as big as that) */
export const dishOut = (laid: number) => seg(laid, 0.3, 0.52)
