// (Item 1764, the owner's 「下雨天人在外面應該要撐傘」) Out before the shop in the rain: where the eave over the way in ends, and what one out past
// it with nothing over them does as it's raining: they stop where they are and put something over them (an umbrella out of the stand that's
// in their hand opened, else a folding one out of their bag, a takeaway's customer's or a rider's too), then walk on. Checked every frame for
// those coming in, going out and come for a takeaway, so rain that comes on after they've set out (their things settled as they were put in,
// as they came to the door) catches them all the same. Pure rules: the shop (GuestBar3D) asks, the figure takes the pose (rainGear's beats).

import { RAIN_GEAR } from '@/game/world/weather'
import { FOLD_S, UMB_TAKE_S, umbOutS } from './rainGear'

/** the eave's front edge over the way in, out from the doorway (its own frame, look-door's: z out to the street; measured,
 * tests/e2e/_eave834.mjs, 1.06 to 1.11 along it): guestbar/doorRain's rain falls past it, none under it */
export const EAVE_Z = 1.11
/** whether it's raining enough to want something over them: as soon as a drop's drawn (game/world/weather's RAIN_GEAR) */
export const wetNow = (rain: number) => rain >= RAIN_GEAR
/** whether a point `z` out from the doorway (its own frame) is out past the eave, in the rain */
export const outPastEave = (z: number) => z > EAVE_Z
/** (item 1823) how far short of the eave's edge one going out puts their hood up: up before they're out from under it, at the fastest walk (hoodStep's
 * HOOD_S; guestbar's SPEED by game/guests' walkSpeedOf) */
export const HOOD_LEAD = 1
/**
 * (Item 1823) whether one with a raincoat on wants its hood up, it raining `rain` hard: as soon as a drop's drawn, as an umbrella; a takeaway's
 * customer or a rider, in it the whole of their visit (`z`: how far out from the doorway they are), only out past the eave, or on their way out to
 * its edge (`going`): pushed back as they come in under it
 */
export const hoodWanted = (rain: number, z = Infinity, going = false) => wetNow(rain) && z > EAVE_Z - (going ? HOOD_LEAD : 0)
/** how much of a figure must be faded in for it to be seen opening an umbrella (stopped for it, heard): one fainter than that, far off at the
 * street's end, has it up at once, unheard. Its rain things are drawn faded with it from GEAR_SHOWN (scene/people/rainGear3D) */
export const UMB_SEEN = 0.5

/**
 * What one out before the shop does about the rain this moment, `z` out from the doorway (its own frame), it raining `rain` hard:
 * - 'stop': stop where they are and open one (its beat, heard), then on;
 * - 'open': it's open (or on) as they come into sight, no beat and no sound: they're not seen (held at the start of their way, or faded);
 * - null: nothing to do: dry, under the eave, something over them already (`covered`: a raincoat on, an umbrella open or being opened), or
 *   busy at something else there (`busy`: at a cat, up to it or with it; on their way back from it they're caught as anywhere).
 */
export type RainCatch = 'stop' | 'open' | null
export function rainCatch(z: number, rain: number, covered: boolean, seen: boolean, busy = false): RainCatch {
  if (covered || busy || !wetNow(rain) || !outPastEave(z)) return null
  return seen ? 'stop' : 'open'
}
/**
 * How long (s) one caught out past the eave stands where they are putting theirs up before they walk on (the shop holds their walk while
 * the beat's clock is under it): the stand's long one already in their hand opened (the rest of umbOutBeat past UMB_TAKE_S: turned tip up,
 * opened), else a folding one out of their bag (umbFoldBeat). Its whole beat: they walk on under it open, never with it opening
 */
export const catchHoldS = (fromStand: boolean) => (fromStand ? umbOutS(true) - UMB_TAKE_S : FOLD_S)
