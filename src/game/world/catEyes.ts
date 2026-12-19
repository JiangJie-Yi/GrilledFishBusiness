// (item 1662, the owner's 「晚上貓的眼睛會發光」) The cat wall clock's eyes after dark (shops/grill/decor/CatClock): a cat's eyeshine, the
// light caught at the back of its eyes given back a pale gold, its pupils still black. Nothing by day; coming on as the dusk falls and gone
// as the dawn comes up, with the game's daylight (game/world/clock's SKIES); a little brighter with the room's lamps out, as a cat's eyes
// shine most in the dark (BDD cat-eyes). Pure: the clock's minute and the room's switch.
import { SKIES, DAY_MINUTES, type Sky } from './clock'

const from = (sky: Sky) => SKIES.find((s) => s.sky === sky)!.from
/** (game minutes) the dusk's start and the night's, the dawn's start and the day's */
const DUSK = from('dusk'), NIGHT = from('night'), DAWN = from('dawn'), DAY = from('day')
const ease = (a: number, b: number, m: number) => { const k = Math.min(1, Math.max(0, (m - a) / (b - a))); return k * k * (3 - 2 * k) }

/** how dark it's grown out of doors at a minute of the day: 0 by day, 1 by night; eased up through the dusk, down through the dawn */
export function darkness(minute: number): number {
  const m = ((minute % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  if (m >= DUSK) return ease(DUSK, NIGHT, m)
  if (m >= DAY) return 0
  if (m >= DAWN) return 1 - ease(DAWN, DAY, m)
  return 1
}

/** the eyes' shine at its fullest (the strength of their painted glow, added to them as their own light): the room's lamps lit, soft, a
 * glow in the eyes rather than a light; with them out, brighter, never glaring */
export const EYESHINE_LIT = 0.45, EYESHINE_DARK = 0.75

/** how brightly the cat clock's eyes shine at a minute of the day, the room's lamps on or off (`roomOn`: the `room` circuit's switch) */
export const eyeshine = (minute: number, roomOn: boolean) => darkness(minute) * (roomOn ? EYESHINE_LIT : EYESHINE_DARK)
