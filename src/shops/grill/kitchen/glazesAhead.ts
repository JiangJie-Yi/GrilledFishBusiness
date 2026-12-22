import { paintAhead } from '@/scene/render/paintAhead'
import { LONG_GLAZES, MAME_GLAZES, ROUND_GLAZES, mameGlaze, oribeLong, roundGlaze } from './wareGlazes'

/** (item 1833) every plate's design painted while the shop loads, not in the middle of a busy evening as the first of its plates is set down */
for (let i = 0; i < ROUND_GLAZES; i++) paintAhead(() => roundGlaze(i))
for (let i = 0; i < MAME_GLAZES; i++) paintAhead(() => mameGlaze(i))
for (let i = 0; i < LONG_GLAZES; i++) paintAhead(() => oribeLong(i))
