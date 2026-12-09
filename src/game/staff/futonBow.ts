/**
 * (item 1378, the owner's 「不准穿模」 after item 1364's 「還沒修的」) the owner bowed over his futon as he lays it out of a night: he stands a
 * step back off its foot (FOLD_BACK, where he folds it of a morning), and bows about his feet as far as the stack before him lets him, all of
 * him kept clear of it. Stood 0.14 off it, bowed 0.5 whatever it was like, his belly went 15 cm into the folded stack as he spread it out
 * and his left mitten 16 (13 as he put the pillow down)
 */
/** (items 1364, 1378) how far back off his futon's foot he stands to lay it out of a night and to fold it and take it up of a morning (the
 * bar's units): 0.14 off it, upright, his front was in the folded stack already */
export const FOLD_BACK = 0.36
/** something before him, in his feet's frame (the world's metres): how far ahead of his feet its near end and its far end are, and how high its
 * top is over his feet */
export type Ahead = { near: number; far: number; top: number }
/**
 * How far he can bow over what's before him (rad, turned forward about his feet): his side's outline upright (`front`: each [height, how far
 * ahead of his feet the front-most of him is there], his feet's frame, the world's metres) turned forward, each of its points kept `gap` clear
 * of each of `ahead` (over its top, short of its near end or past its far end) at every bow from upright down to it (`step` apart); no further
 * than `most`. Not clear of it even upright: 0
 */
export function bowOver(front: readonly (readonly [number, number])[], ahead: readonly Ahead[], gap: number, most: number, step = 0.01): number {
  let ok = 0
  for (let i = 1; i * step <= most + 1e-9; i++) {
    const a = i * step, c = Math.cos(a), s = Math.sin(a)
    for (const [y, z] of front) {
      const up = y * c - z * s, on = y * s + z * c
      for (const b of ahead) if (on > b.near - gap && on < b.far + gap && up < b.top + gap) return ok
    }
    ok = a
  }
  return Math.min(ok, most)
}
