/**
 * What's grilled, at its own size on its plate (item 1131): each thing as long there as it really is, by the seat's measure (AT_SEAT_K),
 * whatever size its model came out at the fire. Data in data/foodSize; the drawing measures the model and asks here how much to scale it.
 */
import { AT_SEAT_K, PLATED_M, SEAT_FRAME, WORLD_PER_M } from '@/data/foodSize'

/** how long a thing lies on its plate, in the world's units (0 for what isn't in the table) */
export const platedLen = (id: string) => (PLATED_M[id] ?? 0) * AT_SEAT_K * WORLD_PER_M

/** the same in the bar's own units, as the plates are laid out (game/service/plateSize) */
export const platedBarLen = (id: string) => platedLen(id) / SEAT_FRAME

/** the most and the least a thing's scaled on its plate against how it came out (a model mismeasured, or one the table hasn't, left near
 * its size rather than blown up or shrunk away) */
export const PLATE_K_RANGE: readonly [number, number] = [0.25, 2]

/**
 * How much to scale a thing on its plate against how it'd come out there otherwise, so that it lies at its own size: `drawn` its length in
 * the world's units at the plate's usual size. 1 for what the table hasn't, or nothing measured.
 */
export function plateFoodK(id: string, drawn: number) {
  const want = platedLen(id)
  if (!(want > 0) || !(drawn > 0)) return 1
  return Math.min(PLATE_K_RANGE[1], Math.max(PLATE_K_RANGE[0], want / drawn))
}
