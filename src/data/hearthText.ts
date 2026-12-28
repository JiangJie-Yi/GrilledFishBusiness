// (item 2025, the owner's 「然後最重要的是前置作業，由此可知營業前備料方法」) What the owner's at as he gets the hearth ready of an afternoon (game/kitchen/hearthPrep's steps), as it's said on
// the little tag over it, and what he says of it himself.
import type { Lang } from './i18n'

type Says = readonly [string, string, string]
/** the nine steps' own numbers, and a name for each part of them (the eighth and the ninth are in two parts) */
export const HEARTH_SAYS = {
  stubs: ['夾走爐裡的炭頭', '残った炭を片づける', 'Clearing out the old charcoal'],
  dig: ['鏟鬆鹽床、挑出硬塊', '塩床を掘って塊を取る', 'Digging out the hard lumps'],
  tube: ['敲通、擦亮通風管', '風筒をたたいて磨く', 'Cleaning the air pipe'],
  sieve: ['舊鹽過篩', '古い塩をふるう', 'Sifting the old salt'],
  pour: ['倒進新鹽', '新しい塩を入れる', 'Pouring in new salt'],
  press: ['用水泥磚壓平', 'ブロックで平らに押す', 'Pressing it flat'],
  comb: ['梳出一圈圈的紋路', '熊手で輪を描く', 'Combing the rings'],
  guard: ['擦亮擋板', '風防を拭く', 'Wiping the guard'],
  tower: ['疊炭塔', '炭を井桁に組む', 'Building the charcoal'],
  light: ['點火', '火を入れる', 'Lighting the fire'],
  last: ['從高處撒一把鹽', '仕上げの塩をまく', 'A last handful of salt'],
} as const satisfies Record<string, Says>
export type HearthStep = keyof typeof HEARTH_SAYS
const of = (s: Says, lang: Lang) => s[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]
export const hearthSays = (step: HearthStep, lang: Lang) => of(HEARTH_SAYS[step], lang)
/** the player's own fire, left burning, cleared away by him before he starts */
const FIRE_CLEARED: Says = ['這爐火先收起來，鹽床要重新鋪。傍晚我再生一爐。', 'この火はいったん片づけて、塩床を敷き直すよ。夕方にまた起こすから。', 'I’ll clear this fire away and lay the salt afresh. I’ll light it again toward evening.']
export const fireCleared = (lang: Lang) => of(FIRE_CLEARED, lang)
