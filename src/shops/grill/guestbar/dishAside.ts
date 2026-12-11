import { keep } from '@/game/system/hotKeep'

/** (item 1421) the places whose soy dish is off its paper a moment as that's changed with the shop open (GuestBar3D's clearTake): lifted before
 * the used one's crumpled up, set down on the bar before the server and back on the new one once it's laid. Drawn where GuestBar3D has it
 * meanwhile (SETTING_OFF's dishAt; at its place till it has); the place's setting isn't off it for all that (SETTING_OFF's dish: nothing's
 * set out for it again, nor is the place kept from the next customer for it) */
export const DISHES_ASIDE = keep(import.meta.hot, 'DISHES_ASIDE', new Set<number>())
