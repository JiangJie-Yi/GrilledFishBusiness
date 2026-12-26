/**
 * (Item 1929, the owner's 「人沒撐傘會淋濕」) How wet one out in the rain with nothing over them gets, and how they dry. None did, however hard it rained:
 * those caught by it on their way (game/guests/eaveRain's rainCatch) stood getting their umbrella out as dry as in the shop, and since item 1764
 * everyone had something over them, so there was no one to see it on.
 *
 * Pure rules: the shop (GuestBar3D) keeps how wet each is, the figure (FolkFigure) shows it: drops' marks on their shoulders first, one by one,
 * run together and on down them; their hair darker and flat to the light; the drops that fly off them as they shake it off at the door.
 */
import type { GuestKind } from '@/data/guests'
import { unit2 } from '@/game/staff/commute'
import { rainAt, RAIN_GEAR, type Weather } from '@/game/world/weather'

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** (s) out in the hardest rain till they're wet through (as much longer as it rains less hard); to dry from there in the shop's warmth, by the
 * grill; and out under something, or under the eave */
export const SOAK_S = 7, DRY_S = 75, DRY_OUT_S = 160
/** how wet they are (0 dry .. 1 wet through) `dt` s on: `rain` how hard it's raining on them (0: they're covered, or in), `inside` in the shop */
export function soakStep(wet: number, rain: number, inside: boolean, dt: number): number {
  return clamp(rain > 0 ? wet + (Math.min(1, rain) / SOAK_S) * dt : wet - dt / (inside ? DRY_S : DRY_OUT_S))
}

// ---- those who come with nothing: they run in, a hand over their head, wet already
/** the rain come on this lately (the clock's minutes), it's caught those who'd set out before it: how many of those who'd have had an umbrella have
 * none then, and once it's been raining a while */
export const JUST_CAME = 25, BARE_CAUGHT = 0.34, BARE_USUAL = 0.09
/** how likely each kind is to have none, against the rest (1): the young and the careless; never the children, the elderly, or one who's always got
 * one */
export const BARE_KIND: Partial<Record<GuestKind, number>> = {
  delinquent: 1.8, collegeStudent: 1.6, schoolboy: 1.6, bosozoku: 1.5, bandman: 1.5, foreignTourist: 1.5, uncle: 1.2, gyaru: 0.8, schoolgirl: 0.8, housewife: 0.4,
  officeLady: 0.5, yukataLady: 0, civilServant: 0.3, nurse: 0.5, kid: 0, grandma: 0, grandpa: 0, ama: 0,
  kidGirl: 0, policeOfficer: 0, postman: 0.5, shrineMaiden: 0.3, monk: 0.5, cabinCrew: 0.2, florist: 0.6, ballPlayer: 1.5,
}
/** how long it's been raining at `minute` (the clock's minutes, looked back a step at a time to `most`) */
export function rainingFor(w: Weather, minute: number, most = JUST_CAME, step = 5): number {
  for (let m = 0; m < most; m += step) if (rainAt(w, (minute - m + 24 * 60) % (24 * 60)) < RAIN_GEAR) return m
  return most
}
/** whether customer `id`, who'd have come under an umbrella, has come without: never on a typhoon's day (everyone's been told) */
export function comesBare(id: number, kind: GuestKind, w: Weather, minute: number): boolean {
  if (w.sky === 'typhoon') return false
  const share = rainingFor(w, minute) < JUST_CAME ? BARE_CAUGHT : BARE_USUAL
  return unit2(id, 29) < Math.min(0.75, share * (BARE_KIND[kind] ?? 1))
}
/** how wet they are as they come into sight, having run some way in it */
export const wetOnTheWay = (rain: number) => 0.4 + 0.6 * clamp(rain) ** 0.7
/** how much quicker than a walk they run in */
export const DASH = 1.5
/** how far along their way in one of them is, `raw` on at a walk: DASH times that as far as the eave (`far` on), at a walk from there */
export const dashed = (raw: number, far: number) => (raw * DASH < far ? raw * DASH : raw + far * (1 - 1 / DASH))
/** (s) the shop's own clear umbrella lent to one of them going out into it, till it's brought back and stands in the stand again */
export const LOAN_BACK_S = 90
/** whether it stands there to be lent, `now` s on the bar's clock, the last one gone at `gone`; not while another who's to have it is still on their way
 * to it (`kept`): the shop has the one */
export const loanStands = (now: number, gone: number, kept = false) => !kept && now - gone > LOAN_BACK_S
/** going home with none, the shop's one lent already: how far along their way out `raw` on at a walk is, run from `from` on (the eave, or where the rain
 * caught them), as they ran in; and (s) their hands up over their head again as they set off into it */
export const dashedOut = (raw: number, from: number) => (raw <= from ? raw : from + (raw - from) * DASH)
export const COVER_UP_S = 0.22

/** (s) shaking it off, under the eave before the door: they stop, shiver it off them from the shoulders, the head after, then brush their front down */
export const SHAKE_OFF_S = 1.35
/** that beat at `t` s: `twist` how far they're turned (-1 .. 1 of the most, to and fro, dying away), `fling` how hard the drops fly off them (0..1),
 * `brush` their hands down their front (0..1 of the way, twice over; -1 not at it), `cover` how much of the hand's still over the head it came in under */
export type ShakeOff = { twist: number; fling: number; brush: number; cover: number }
const ss = (x: number, a: number, b: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u) }
export function shakeOff(t: number, p: ShakeOff): ShakeOff {
  p.cover = 1 - ss(t, 0, 0.22)
  const s = t - 0.18, on = s > 0 && s < 0.62 ? Math.sin((s / 0.62) * Math.PI) ** 0.6 : 0
  p.twist = on ? on * Math.sin(s * Math.PI * 2 * 6.5) : 0
  p.fling = on
  // (down their front, and once more)
  const b = t - 0.78
  p.brush = b <= 0 || b >= 0.57 ? -1 : b < 0.27 ? ss(b, 0, 0.24) : ss(b, 0.3, 0.54)
  return p
}
export const newShakeOff = (): ShakeOff => ({ twist: 0, fling: 0, brush: -1, cover: 0 })
