import { paintAhead, paintFirst } from '@/scene/render/paintAhead'
import { LONG_GLAZES, MAME_GLAZES, ROUND_GLAZES, WIDE_GLAZES, mameGlaze, oribeLong, roundGlaze, slipWide } from './wareGlazes'

/** (item 1833) every plate's design painted while the shop loads, not in the middle of a busy evening as the first of its plates is set down; the
 * round, the long and the wide, which stand on the rack from the first, before the shop's made */
for (let i = 0; i < ROUND_GLAZES; i++) paintFirst(() => roundGlaze(i))
for (let i = 0; i < LONG_GLAZES; i++) paintFirst(() => oribeLong(i))
for (let i = 0; i < WIDE_GLAZES; i++) paintFirst(() => slipWide(i))
for (let i = 0; i < MAME_GLAZES; i++) paintAhead(() => mameGlaze(i))
