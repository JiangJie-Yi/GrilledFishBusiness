// (item 2026, the owner's 「一些細節動作可以加入到編輯器內，不會只有表情也含動作」) What a customer does with the whole of them at the small moments of their visit: their shoes, the stool, a fridge's
// door, the till's tray (data/motions' shoes, sitDown, standUp, fridge, pay, as the motion editor has them). Where their hands are and where they stand in each is the shop's, as before; this is
// told of it each frame, with how far on it is, and their figure (FolkFigure) lays the motion over them.
import type { MotionId } from '@/data/motions'
import type { GearAt } from '@/scene/people/rainGear3D'

/** `t` of the way through `id` (0..1); before it and after, nothing. One record each, its numbers changed in place */
export function actsOn(ga: GearAt, id: MotionId, t: number) {
  if (!(t > 0 && t < 1)) { if (ga.act?.id === id) ga.act.t = 1; return }
  const a = (ga.act ??= { id, t, at: 0 })
  a.id = id; a.t = t; a.at = performance.now()
}
/** where in a payment (till/paying's PAYING.u) their money's looked out, and their hand back from the tray it's laid in */
export const PAYS_U = [0.26, 0.62] as const
