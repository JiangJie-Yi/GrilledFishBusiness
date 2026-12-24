// What the wall's digital clock shows (item 1909, the owner's, 2026-12-24: 「呈現時間與溫溼度，時間與現實生活重疊即可」): the hour and the date
// as they are where the player is (their computer's own clock, not the shop's: the cat clock beside it keeps the shop's); how warm and how damp
// the room is, from the shop's weather and what's going on in it. Pure rules.
import type { Forecast, ForecastSky } from './doorTv'

/** the hour as it's shown (24 hours), and the date */
export function clockFace(d: Date) {
  const two = (n: number) => String(n).padStart(2, '0')
  return { hour: two(d.getHours()), minute: two(d.getMinutes()), date: `${d.getMonth() + 1}/${d.getDate()}`, weekday: d.getDay() }
}

/** when it's coldest, a little before day, and when it's warmest, early in the afternoon (hours) */
const COLDEST = 5, WARMEST = 14
/** how warm it is out of doors at this minute of the clock: from the day's low to its high and back down */
export function outDegrees(f: Pick<Forecast, 'hi' | 'lo'>, minute: number) {
  const h = (((minute / 60 - COLDEST) % 24) + 24) % 24, up = WARMEST - COLDEST
  const k = h < up ? h / up : 1 - (h - up) / (24 - up)
  return f.lo + (f.hi - f.lo) * (0.5 - 0.5 * Math.cos(Math.PI * k))
}
/** the air conditioner's for this, and how much of the weather it lets in; what a full room with the fire lit puts on it */
const KEPT_AT = 24, LETS_IN = 0.3, ROOM_HEAT = 4.5
/** how warm the room is (°C, to a tenth): kept near KEPT_AT, a good deal warmer busy with the fire lit (`warm`, game/world/wallFan's: 0..1) */
export const roomDegrees = (out: number, warm: number) => Math.round((KEPT_AT + (out - KEPT_AT) * LETS_IN + ROOM_HEAT * Math.min(1, Math.max(0, warm))) * 10) / 10

/** how damp it is out of doors by the sky (%), as the owner's phone gives it */
const DAMP: Record<ForecastSky, number> = { clear: 56, cloudy: 71, shower: 80, thunder: 82, rain: 88, typhoon: 96 }
export const outDamp = (sky: ForecastSky) => DAMP[sky]
/** how damp the room is (%): the air conditioner takes a good half of it out; the soup, the rice and so many breathing put some back */
export const roomDamp = (sky: ForecastSky, warm: number) => Math.round(45 + (DAMP[sky] - 45) * 0.45 + 6 * Math.min(1, Math.max(0, warm)))
