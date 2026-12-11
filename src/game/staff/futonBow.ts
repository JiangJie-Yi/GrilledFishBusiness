import { footLift } from './bossGait'

/**
 * (item 1378, the owner's 「不准穿模」 after item 1364's 「還沒修的」) the owner bowed over his futon as he lays it out of a night: he stands a
 * step back off its foot (FOLD_BACK, where he folds it of a morning), and bows about his feet as far as the stack before him lets him, all of
 * him kept clear of it. Stood 0.14 off it, bowed 0.5 whatever it was like, his belly went 15 cm into the folded stack as he spread it out
 * and his left mitten 16 (13 as he put the pillow down)
 */
/** (items 1364, 1378) how far back off his futon's foot he stands to lay it out of a night and to fold it and take it up of a morning (the
 * bar's units): 0.14 off it, upright, his front was in the folded stack already */
export const FOLD_BACK = 0.36
/** (item 1364) how far he's bowed over his futon to fold it and take it up (radians), FOLD_BACK off its foot (from where he stood to lay it,
 * 0.14 off it, bowed over it as it folded his belly went 27 cm into the stack; from there, bowed, the front of him is 2 cm short of its near
 * edge) */
export const FOLD_BOW = 0.45
/** something before him, in his feet's frame (the world's metres): how far ahead of his feet its near end and its far end are, and how high its
 * top is over his feet */
export type Ahead = { near: number; far: number; top: number }
const flat = () => 0
/**
 * How far he can bow over what's before him (rad, turned forward about his feet): his side's outline upright (`front`: each [height, how far
 * ahead of his feet the front-most of him is there], his feet's frame, the world's metres) turned forward, each of its points kept `gap` clear
 * of each of `ahead` (over its top, short of its near end or past its far end) at every bow from upright down to it (`step` apart); no further
 * than `most`. Not clear of it even upright: 0. (item 1455) `lift`: how much higher than his feet all of him is, bowed so far (the world's
 * metres; bowLift: up on the front of his round foot)
 */
export function bowOver(front: readonly (readonly [number, number])[], ahead: readonly Ahead[], gap: number, most: number, step = 0.01,
  lift: (a: number) => number = flat): number {
  let ok = 0
  for (let i = 1; i * step <= most + 1e-9; i++) {
    const a = i * step, c = Math.cos(a), s = Math.sin(a), l = lift(a)
    for (const [y, z] of front) {
      const up = y * c - z * s + l, on = y * s + z * c
      for (const b of ahead) if (on > b.near - gap && on < b.far + gap && up < b.top + gap) return ok
    }
    ok = a
  }
  return Math.min(ok, most)
}

/**
 * (item 1455, the owner's 「不准穿模」, found as item 1441 was measured) bowed over his futon he's up on the front of his round foot, as he is
 * leant into his run (bossGait's footLift): how much higher than his feet he stands bowed `a` (rad), the world's metres, `size` his figure's
 * scale (his own frame's units in the world's: 1.68 in the shop). Bowed about the middle of his foot, its front went 5.6 to 5.9 cm into the
 * floor as he folded it, 6.4 to 6.8 as he laid it out
 */
export const bowLift = (a: number, size: number) => footLift(a, 0, 1, 1) * size
const ease = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c) }
/** (item 1455) of folding it (bossStamina's RISE_S.fold, 1 s), how much he takes to bow into it, up onto the front of his round foot as he
 * goes: in 0.15 of it his height came up 1.4 cm a frame at the most, in 0.3 0.74 (a walking frame of his: 0.94) */
export const FOLD_IN = 0.3
/** how far he's bowed `k` through folding it (0..1): into it over FOLD_IN, eased; then held there */
export const foldBow = (k: number) => FOLD_BOW * ease(k / FOLD_IN)
/** (item 1455) how quickly he comes up from a deeper bow than folding it has him (rad a second): wanted as he lays it out (bowed deeper over
 * it once it's spread), he's at folding it straight from there (the rise's sit and stand skipped); bowed from upright again, he stood up
 * straight in a frame first, 8 cm down off the front of his round foot */
export const UNBOW = 1.5
/** a frame of his bow as he folds it, `dt` s, `k` through it, bowed `was` the frame before: folding's own (foldBow); bowed deeper than that
 * already, no further down than he is, and up to FOLD_BOW no quicker than UNBOW */
export function foldBowStep(was: number, k: number, dt: number) {
  const want = foldBow(k)
  if (!(was > want)) return want
  return was > FOLD_BOW ? Math.max(FOLD_BOW, was - UNBOW * dt) : was
}
/** (items 1378, 1455) how quickly his bow comes to how far he can bow as he lays it out (a second: eased after it), and a frame of it, `dt` s,
 * from `was`: never past `most` */
export const LAY_EASE = 5
export const layBowStep = (was: number, most: number, dt: number) => Math.min(most, was + (most - was) * Math.min(1, dt * LAY_EASE))
/** (item 1475) a frame of his bow as he rolls it up again at its head, wanted as he lays it out, `dt` s, bowed `was` the frame before, `lim` as
 * far as what's before him lets him (as he lays it out): to as far as he folds it from (the rise's lift has him so as it begins), from deeper
 * no quicker than UNBOW, from not so far down eased into it as he lays it out (layBowStep); never past `lim`. Put straight at it, wanted half
 * way through he came up 0.12 in a frame, 3 cm down off the front of his round foot */
export function unlayBowStep(was: number, lim: number, dt: number) {
  const most = Math.min(FOLD_BOW, lim)
  return was > most ? Math.min(lim, Math.max(most, was - UNBOW * dt)) : layBowStep(was, most, dt)
}
// (item 1475: up straight from his bow as he steps onto it from its head now, no pillow put down first: layFromHead's straightBow, as long
// as item 1455's pillowBow took (from a fifth of the pillow's 0.5 s): from half way through that, his height came down 1.3 cm a frame at the
// most off the front of his round foot; over 0.4 s, 0.95)
