// (item 1686, the owner's 「新增天氣颱風天，雨會被斜著吹，傘會被吹開花。」) The typhoon's wind at the shop front as it's drawn: how hard it
// blows (game/world/weather's windAt, eased), how much of that is its gust just now (gustAt, eased: on quickly, off slower), and which way
// along the front it goes (windDir: +1 toward the way in's +x). Set once a frame with the rain (shopFront's doorLight); read by the rain
// (doorRain, slanted by it), the customers' umbrellas (GuestBar3D: blown inside out in a gust), the noren, the door's bamboo, the fish
// lantern and the menu board out front (each its own sway, more in it). All 0 on any day but a typhoon's.
import { businessDay, gustAt, weatherOf, windAt, windDir } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import * as THREE from 'three'

export const WIND_NOW = { k: 0, gust: 0, dir: 1 }
/** the way it blows in the world (level, unit): the way in's frame's +x by `dir`, set by the way in each frame (entrance.tsx) */
export const WIND_W = new THREE.Vector3(1, 0, 0)
/** how quickly the drawn wind follows the weather's (a second's share): a gust's on in a third of a second as the clock has it */
const FOLLOW = 5

/** the wind now, eased over `dt` (s) toward the clock's */
export function windNow(dt: number) {
  const c = getClock(), day = businessDay(c.day, c.minute), w = weatherOf(day), f = Math.min(1, dt * FOLLOW)
  WIND_NOW.k += (windAt(w, c.minute) - WIND_NOW.k) * f
  WIND_NOW.gust += (gustAt(w, c.minute) - WIND_NOW.gust) * f
  WIND_NOW.dir = windDir(day)
}

/** how much more the street's air stirs what hangs or stands out in it in the wind (1 none; the noren's, the bamboo's, the fish's) */
export const AIR_MORE = 1.4
export const airMul = () => 1 + AIR_MORE * WIND_NOW.k

/** (item 1686) how far across the rain past the windows is driven for a unit down (scene/effects/rainGlsl's uRainSlant) */
export const WINDOW_SLANT = 0.55
export const windowSlant = () => WIND_NOW.dir * WINDOW_SLANT * WIND_NOW.k
