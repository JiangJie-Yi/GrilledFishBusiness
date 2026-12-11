import type { Sky } from './clock'

/**
 * (item 1473, the owner's 「目前燈光還不算好看」) The colour of the light about the room indoors in the shop, by the part of the day and the
 * room's switch: the room's fill (the sky's soft light and the sun's given back from all round, scene/render/indoorSun) is drawn toward it,
 * its brightness kept. By night with the lamps lit, their warm light off the wood and the plaster (it was the moon's blue-grey: the moon's
 * fill stands for the lamps' light about the room, item 1223, and it had the moon's colour, the room cold round its warm lamps); with them
 * out, the moon's cool blue; by day the daylight's own, a touch cool (with the lamps' orange over it the day had read as evening, warmer
 * than the night); at dusk the shade of the evening, a cool lilac, the low sun's gold in at the windows and the lamps' warm about them (the
 * one against the other, as an evening looks; it was the day's light a little warmer); at dawn the morning's pale lilac.
 *
 * `colour` the light's colour (sRGB), `amount` how far (0..1) the fill is drawn to it, `gain` how much brighter it's made (1: as it was),
 * `window` how much of the light out of doors comes in by the windows at the least, of what it is out there (0: the room's own share by
 * them, as before): at dusk the low sun straight in at them; by night with the lamps out the moon's light, more by a window than away
 * from it (it was as dark by the round window as in the room's far corner). `keep` how much the light by a window keeps its own colour
 * (the sun's, the moon's: 1 all of it, the room's colour only away from them; 0 the room's colour by the windows too, as by night with
 * the lamps lit, their light all over).
 */
export type IndoorTone = { colour: string; amount: number; gain: number; window: number; keep: number }

const LIT: Record<Sky, IndoorTone> = {
  day: { colour: '#f2f5ff', amount: 0.45, gain: 1, window: 0, keep: 1 },
  dawn: { colour: '#eeeafc', amount: 0.45, gain: 1, window: 0, keep: 1 },
  dusk: { colour: '#dcdcff', amount: 0.55, gain: 0.9, window: 1.4, keep: 1 },
  night: { colour: '#ffdcb4', amount: 0.8, gain: 1.15, window: 0, keep: 0 },
}
const OUT: Record<Sky, IndoorTone> = {
  day: { colour: '#eef2ff', amount: 0.5, gain: 1, window: 0, keep: 1 },
  dawn: { colour: '#e8e8fb', amount: 0.5, gain: 1, window: 0, keep: 1 },
  dusk: { colour: '#d4d8ff', amount: 0.6, gain: 0.9, window: 1.4, keep: 1 },
  night: { colour: '#9fb2ff', amount: 0.8, gain: 1.25, window: 0.9, keep: 1 },
}
/** the light about the room now (the same object for the same hour and switch) */
export const indoorTone = (sky: Sky, on: boolean): IndoorTone => (on ? LIT : OUT)[sky]

/** how warm a colour (sRGB, `#rrggbb`) is: its red less its blue, -1..1 (0 a grey) */
export function warmthOf(colour: string) {
  const n = parseInt(colour.slice(1, 7), 16)
  return (((n >> 16) & 255) - (n & 255)) / 255
}

/**
 * The paper pendants' own light by the part of the day (shops/grill/dining/pendant): `share` of its full strength, `reach` how far it goes
 * (world units). By day weak beside the daylight (at full strength their orange had the day looking like evening); by night a little
 * stronger than it was and reaching further, a wider pool round each, the tables between the lamps out of the dark.
 */
const PENDANT: Record<Sky, { share: number; reach: number }> = {
  day: { share: 0.5, reach: 3.4 },
  dawn: { share: 0.7, reach: 3.6 },
  dusk: { share: 0.85, reach: 3.9 },
  night: { share: 1.05, reach: 4.3 },
}
export const pendantByHour = (sky: Sky) => PENDANT[sky]
