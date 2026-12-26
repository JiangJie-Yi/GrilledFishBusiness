import type { Sky } from './clock'

/*
 * The shop's lights, on its wall switches (the owner's): the room's, by the way in (the paper pendants, the bar's cove light, the warm spot
 * over the fire: off, the room falls dark, by day the sky through the windows still lighting it a little, by night hardly at all); beside it
 * the lanterns at the door's; and one by each toilet's door, its lights. The exit sign is the emergency light: no switch puts it out. The
 * stock room's bare bulb on its own pull switch (item 729, the owner's 「這邊是鎢絲燈泡，用拉的」): pulled, it alone goes on or off. The andon on
 * the cook table on its own too (item 1231, the owner's 「行燈的光，是分開控制」): a click on it lights it or puts it out, the room's lights on or
 * off (item 1127 had put it on the room's circuit, out with the lamps whatever its own click).
 */
export type RoomLights = { on: boolean; door: boolean; wc: { m: boolean; f: boolean }; store: boolean; andon: boolean }
/** the switches: the room's, the door's lanterns', the men's toilet's, the women's, the stock room bulb's pull, the andon's own */
export type Circuit = 'room' | 'door' | 'wcM' | 'wcF' | 'store' | 'andon'

export const LIGHTS_DEFAULT: RoomLights = { on: true, door: true, wc: { m: true, f: true }, store: true, andon: true }

/** whether this switch's lights are on */
export const lightOn = (s: RoomLights, c: Circuit) =>
  (c === 'room' ? s.on : c === 'door' ? s.door : c === 'store' ? s.store : c === 'andon' ? s.andon : s.wc[c === 'wcM' ? 'm' : 'f'])

/** a switch pressed: its lights on go off, off go on; the others as they were */
export function switchLights(s: RoomLights, c: Circuit = 'room'): RoomLights {
  if (c === 'room') return { ...s, on: !s.on }
  if (c === 'door') return { ...s, door: !s.door }
  if (c === 'store') return { ...s, store: !s.store }
  if (c === 'andon') return { ...s, andon: !s.andon }
  const k = c === 'wcM' ? 'm' : 'f'
  return { ...s, wc: { ...s.wc, [k]: !s.wc[k] } }
}

/** whether the door's lanterns are lit by the shop's own doing (the owner's: shut, or the room's lights off for the night, they still shone
 * on): from its opening till its last order, as a shop lights its lanterns to open and takes them in to close; their switch by the way in
 * puts them out or lights them in between */
export const lanternsLit = (open: boolean, closing: boolean) => open && !closing

/** how dark a toilet's rooms fall with its light off (0: as lit; the shade laid over them): by day its window lets the daylight in, so only a
 * little dimmer (the owner's, 2026-11-11: by day it fell black as night, unnatural); at dusk and dawn half way; by night dark */
export const wcDarkness = (on: boolean, sky: Sky) => (on ? 0 : sky === 'night' ? 0.62 : sky === 'day' ? 0.18 : 0.4)

/** the exit sign: the emergency light, lit whatever the switches are */
export const exitSignLit = (_s: RoomLights) => true

/** how much of their glow the lamps give (their haloes and pools of light; how strong that is by day and by night is each lamp's own): all
 * of it with the switch on, none off */
export const lampGlow = (on: boolean) => (on ? 1 : 0)

/** how much of the room's usual light is left (1: all of it): with the lights off, the daylight by day, little by night */
export const roomDim = (on: boolean, night: boolean) => (on ? 1 : night ? 0.3 : 0.75)
/**
 * (item 1338, the owner's 「店內光源不夠精準」) What the room's switch leaves of the light indoors in the shop, away from its windows (1: all of
 * it): by night the moon's soft fill in there (scene/render/indoorSun, item 721) and the sky's stand for the lamps' own light about the
 * room, and fall with them (roomDim); by day the sun's share is the daylight's own, the lamps on or off, and the sky's fill falls a little.
 * `win`: the sun's and the sky's by the windows: by day all the daylight in at them, whatever the switch; by night as the room's, the lamps'
 * stand-in by a window as away from it. Indoors only: the moon, the sky and the sun out of doors (the street, the eaves, the dorm upstairs)
 * and their shadows are as they are whatever the shop's switch is (they all fell with it, the street put out with the shop's lamps)
 */
export const indoorShare = (on: boolean, night: boolean) => ({ sun: night ? roomDim(on, night) : 1, sky: roomDim(on, night), win: night ? roomDim(on, night) : 1 })

/** how the room is for the customers: lit, dim (the lights off by day: the daylight's enough, just), or dark (off by night) */
export type RoomMood = 'lit' | 'dim' | 'dark'
export const roomMood = (on: boolean, night: boolean): RoomMood => (on ? 'lit' : night ? 'dark' : 'dim')

/** whether anyone comes in: nobody walks into a dark shop (it looks shut) */
export const comesIn = (m: RoomMood) => m !== 'dark'

/** how long the customers will wait in it, against as long as they would (1): a dim room wears on them a little, a dark one a lot */
export const patienceIn = (m: RoomMood) => (m === 'dark' ? 0.35 : m === 'dim' ? 0.8 : 1)

/** how much of the bright studio polished metal reflects (scene/studio): all of it by day with the lights on, less by night, little with the
 * lights off, hardly any by night with them off (else the gold and brass shone in the dark with nothing to shine with) */
export const studioLight = (on: boolean, night: boolean) => (on ? (night ? 0.6 : 1) : night ? 0.1 : 0.5)
/** (item 1944) and what stands out of doors: by the sky's light, whatever the shop's lamps are at */
export const yardLight = (night: boolean) => (night ? 0.2 : 1)
/**
 * How dark the key light's shadows fall (1: black where its light's cut off). By day the room's full of light, the sky's through the windows
 * and the lamps' besides, so the sun's shadows are light, what's in them still showing (black, they looked cut out of the picture). By night
 * faint. (Item 1338) Out of doors only since item 721 (the sun's light and its shadows are taken off indoors): the shop's switch doesn't
 * change them (with its lamps off they went deeper, the moon's plain, as the lamps filled them in when they fell indoors)
 */
// (item 378, the owner's, 2026-11-19: 「白天的陰影感要明確」: by day they were faint (0.5) and blurred wide (8), straight under what cast them:
// the day read as flat; they were made deep (0.72) and clear-edged (3), thrown across the floor by a sun in at the window. Item 706, the
// owner's, 2026-11-26: 「門口有陰影我可以接受，但是內能否白天不要有硬陰影，這樣很怪」: inside, by day, cut that hard they read wrong, as no
// room under a roof's are: still thrown across the floor from the window's side, the sun's light and shade on each thing as it was, but
// lighter (0.6, 0.68 with the lamps off) and soft-edged (shadowSoft))
// (item 834, the owner's 「下雨時，門口會有表現，也會有陰影變化」: `rain` 0..1 how hard it's raining (eased, guestbar/shopFront's RAIN_NOW):
// under the rain's cloud the sun's (or the moon's) light thins and its shadows go faint and soft, as an overcast day's do; back as it stops)
export const shadowDepth = (night: boolean, rain = 0) => (night ? 0.28 : 0.6) * (1 - RAIN_SHADOW * rainOf(rain))
/** how far the shadows' edges blur (in the shadow map's texels, about 1.4 cm each across the shop): by day wide (12, item 706: a soft
 * shade, not a hard line, inside the shop), by night a little (the moon's and the lamps' under them); wider under rain (item 834) */
export const shadowSoft = (night: boolean, rain = 0) => (night ? 5 : 12) + RAIN_SOFT * rainOf(rain)
/** (item 834) at the hardest rain: how much of the shadows' depth goes, how many texels more their edges blur, how much of the key light's
 * own light goes */
export const RAIN_SHADOW = 0.6, RAIN_SOFT = 10, RAIN_SUN = 0.4
const rainOf = (r: number) => Math.min(1, Math.max(0, r))
/** (item 1686) how much more of it goes in a typhoon's wind, its clouds the darker the harder it blows */
export const WIND_SUN = 0.25
/** (item 834) the key light's strength under rain, of its own; (item 1686) less again in a typhoon's wind (`wind` 0..1, windNow's, eased) */
export const keyUnderRain = (rain: number, wind = 0) => 1 - RAIN_SUN * rainOf(rain) - WIND_SUN * rainOf(wind)
/**
 * Where the key light shines from (a unit vector toward it). By day the sun high (about 55 degrees) out past the round window (item 378: it
 * was straight overhead, every shadow right under what cast it, and the day read as flat): its shadows thrown a little across the floor,
 * each thing's shape there by it. By night the moon, high up out past the round window (`window`: which way the window faces out, level;
 * none found, straight down), its shadows short and falling away from the window. At dusk the evening sun, lower, in through the round
 * window too, its shadows long; at dawn the early sun from the room's other side, lower than the day's, higher than dusk's (low enough to
 * throw the shadows across the floor, high enough that the room's still lit, not all in its walls' shade).
 */
const KEY_RISE: Record<Sky, [out: number, up: number]> = { day: [10, 14], night: [6, 18], dusk: [14, 11], dawn: [-11, 12] }
export function keyLightFrom(sky: Sky, window: [number, number] | null): [number, number, number] {
  if (!window) return [0, 1, 0]
  const [out, up] = KEY_RISE[sky]
  const l = Math.hypot(window[0], window[1]) || 1
  const v = [(window[0] / l) * out, up, (window[1] / l) * out]
  const n = Math.hypot(v[0], v[1], v[2])
  return [v[0] / n, v[1] / n, v[2] / n]
}
/**
 * What a lamp looks like switched off, its paper or frosted glass (a colour laid over a plain paper picture): grey-white in the daylight by day,
 * a dim grey by night; never the warm yellow of its light (once its lit picture was only darkened, and stayed yellow).
 */
export const unlitShade = (night: boolean) => (night ? '#58585b' : '#d4d2cd')

export const writeLights = (s: RoomLights) => JSON.stringify(s)

/** the switches as they were left (each on, if nothing's kept for it or it can't be read; an old browser kept only the room's, one before item
 * 729 not the stock room bulb's, one before item 1231 not the andon's) */
export function readLights(text: string | null): RoomLights {
  const fresh = (): RoomLights => ({ ...LIGHTS_DEFAULT, wc: { ...LIGHTS_DEFAULT.wc } })
  try {
    const raw = JSON.parse(text ?? 'null') as { on?: unknown; door?: unknown; wc?: { m?: unknown; f?: unknown }; store?: unknown; andon?: unknown } | null
    if (!raw || typeof raw.on !== 'boolean') return fresh()
    const b = (v: unknown) => (typeof v === 'boolean' ? v : true)
    return { on: raw.on, door: b(raw.door), wc: { m: b(raw.wc?.m), f: b(raw.wc?.f) }, store: b(raw.store), andon: b(raw.andon) }
  } catch {
    return fresh()
  }
}
