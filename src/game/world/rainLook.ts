/**
 * (Item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」) How each of the rain's details goes by how hard it rains (`k`, 0 dry .. 1 the
 * hardest: game/world/weather's rainAt, eased as the shop front has it: guestbar/shopFront's RAIN_NOW). The numbers are here together: the
 * rain before the shop (guestbar/doorRain), past its windows (scene/effects/rainGlsl) and over the sun's and the moon's light in at them
 * (dining/roundWindow), heard inside (sounds/restroomSound's rainAmbience),
 * the stray cats out in it (guestbar/strayCat) and those stopped at the menu board (guestbar/menuRead). The roof's runoff and the puddles have
 * their own (roofRain, puddles), the umbrellas and raincoats theirs (game/guests/rainGear), the light the room's (roomLights).
 *
 * Before it, much of that was the same in any rain: a tenth of the streaks of a downpour, but each as long, as thick and as quick as its; past
 * the windows as many streaks as ever, only fainter (at 10 % not to be seen); the sound the same hiss turned down.
 */
const clamp = (k: number) => Math.min(1, Math.max(0, k))
const mix = (a: number, b: number, k: number) => a + (b - a) * clamp(k)
type Range = readonly [number, number]

// ---- before the shop: the streaks, and the little splashes where they land
/** the hardest rain's streaks over the strip before the shop (360 before: from the street a downpour was a few dozen lines), and how many of them
 * fall (0..1): a drizzle has more than its share, fine and slow, or it's a few lone lines */
export const STREAKS = 900
export const streakShare = (k: number) => Math.pow(clamp(k), 0.85)
/** a streak's length, its width and its pace of the hardest rain's before (1 as they all were), and how plain it is: from the lightest rain's
 * (fine, short, drifting down) to the hardest's (long, thick, driving) */
export const STREAK = { long: [0.45, 1.25], wide: [0.6, 1.25], pace: [0.5, 1.1], lit: [0.42, 0.75] } as const satisfies Record<string, Range>
export const streakLong = (k: number) => mix(...STREAK.long, k)
export const streakWide = (k: number) => mix(...STREAK.wide, k)
export const streakPace = (k: number) => mix(...STREAK.pace, k)
export const streakLit = (k: number) => mix(...STREAK.lit, k)
/** of the streaks that come down on open ground, how many leave a splash that's seen (the rest between them), and how big one is */
export const LAND_ODDS = 0.3, LAND_SIZE = [0.55, 1] as const satisfies Range
export const landSize = (k: number) => mix(...LAND_SIZE, k)
/** an open umbrella out in it: where its tip is, how far out its rim is from under it and how far down (any one frame's units); (item 1929) `ax`, `az`
 * how far its shaft leans (its way up, a unit long: its x and z; none said, straight up): the staff's lie back on the shoulder, and the splashes on
 * theirs hung over its low side and sank into its high one */
export type Canopy = { x: number; y: number; z: number; r: number; drop: number; ax?: number; az?: number }
/** how high its cloth is over (x, z), or null past its rim: a streak ends there, none of it on whoever's under it */
export function canopyOver(c: Canopy, x: number, z: number): number | null {
  const ax = c.ax ?? 0, az = c.az ?? 0, ay = Math.sqrt(Math.max(0.01, 1 - ax * ax - az * az))
  // (its rim's plane, `drop` down its shaft from the tip; over that, its dome)
  const px = x - c.x + ax * c.drop, pz = z - c.z + az * c.drop, py = -(ax * px + az * pz) / ay, d2 = px * px + py * py + pz * pz
  return d2 < c.r * c.r ? c.y - ay * c.drop + py + (1 - Math.sqrt(d2) / c.r) * c.drop * ay : null
}
/** how many drops a second run off its rim, as wet as it is (0..1: the rain's, a few seconds behind it) */
export const RIM_DRIPS = 16
export const rimDrips = (wet: number) => RIM_DRIPS * clamp(wet)
/** (s) how long it takes to be as wet as the rain is hard, and to have dripped off once it's out of it */
export const CANOPY_WET = 0.8, CANOPY_DRY = 5

// ---- a runner's heels out there (the owner's puffs of dust, scene/effects/DustPuffs: a child running in, the staff out to the bins)
/** no dust off wet ground: none while it rains, nor after it while the earth's still this damp (puddles' groundWet) */
export const DUSTY_DAMP = 0.2
export const raisesDust = (rain: number, damp: number) => rain <= 0.02 && damp < DUSTY_DAMP
/** what each footfall throws up instead while it rains on it: how many drops, how fast they hop up (the doorway's units a second), and how big
 * the ring is where it came down (of a drip's off the eave) */
export const STEP = { drops: [1, 4], hop: [1.4, 2.5], ring: [0.7, 1.3] } as const satisfies Record<string, Range>
/** that's at a run (the children's, the cooks' late for work); at a walk, everyone else's out there, how much of it: the ring a little smaller, the
 * drops fewer and lower (none in a drizzle, one off each heel from a light rain on, two in a downpour) */
export const WALKED = { drops: 0.5, hop: 0.7, ring: 0.8 } as const
export const stepDrops = (k: number, run = true) => (k > 0.02 ? Math.floor(Math.round(mix(...STEP.drops, k)) * (run ? 1 : WALKED.drops)) : 0)
export const stepHop = (k: number, run = true) => mix(...STEP.hop, k) * (run ? 1 : WALKED.hop)
export const stepRing = (k: number, run = true) => mix(...STEP.ring, k) * (run ? 1 : WALKED.ring)

// ---- the leaves of the bamboo by the door under the drops (decor/BarFurnish; the fish lantern beside it already swings the more for the rain)
/** how much further they shiver than in the dry street's air (0 none more: kept under what the typhoon's gusts have, which they've room for) and how
 * much quicker */
export const LEAF = { far: [0, 2.2], pace: [1, 2] } as const satisfies Record<string, Range>
export const leafFar = (k: number) => mix(...LEAF.far, k)
export const leafPace = (k: number) => mix(...LEAF.pace, k)

// ---- the cloud it falls from, over the sun and the moon (it poured at dusk with the sun's gold shaft slanting in at the round window, its patch on the
// floor and the sun itself low in the sky out there; by night the moon's)
/** how much of the sun's or the moon's own light comes through it: all of it dry, a pale half through light rain, none in the hardest */
export const sunThrough = (k: number) => (1 - clamp(k)) ** 2
/** how much of the sky's picture past the windows it's over (the sun or the moon in it, the stars, the clouds' lit edges): gone from the sky sooner
 * than their light is from the room (scene/effects/rainGlsl's uCloud) */
export const cloudOver = (k: number) => 1 - sunThrough(k) ** 2
/** how bright what the whole sky lights stays under it (a window's paper, its frosted glass): a little duller, never dark */
export const SKY_UNDER = 0.8
export const skyUnder = (k: number) => mix(1, SKY_UNDER, k)
/** how far the light out of doors loses the sun's own colour (or the moon's) to the cloud's grey: a downpour at dusk isn't gold; never all of it, the
 * hour still to be told by it (app/Scene's key light) */
export const SUN_GREYED = 0.75
export const sunGreyed = (k: number) => SUN_GREYED * (1 - sunThrough(k))

// ---- past the windows (the shader's: the same numbers put in it as it's made)
/** of the cells the streaks fall through, how many have one; how long, how plain and how quick one is, of the layer's own */
export const PANE = { many: [0.14, 0.74], long: [0.5, 1.2], lit: [0.5, 1], pace: [0.6, 1.1] } as const satisfies Record<string, Range>
export const paneMany = (k: number) => mix(...PANE.many, k)
/** how fast its time runs, for the shader's uRainT (the views' own clocks: turned up and down with no jump) */
export const panePace = (k: number) => mix(...PANE.pace, k)

// ---- heard inside
/** how loud it is (0..1), how bright its hiss (the low-pass's, Hz, shut up inside) and how much its single drops tick over it: a drizzle's mostly
 * drops ticking, softly; a downpour a full bright roar with few to be told apart */
export const VOICE = { bright: [560, 1500], tick: [1.1, 0.35] } as const satisfies Record<string, Range>
export const rainLoud = (k: number) => Math.pow(clamp(k), 0.85)
export const rainBright = (k: number) => mix(...VOICE.bright, k)
export const rainTick = (k: number) => mix(...VOICE.tick, k)

// ---- out in it
/** a stray cat's pace in it (of its rain trot) and how long it'll sit it out under the eave (of strayCats' SHELTER_S): the harder it rains the
 * quicker it's in and the longer it stays */
export const catHurry = (k: number) => mix(0.8, 1.2, k)
export const catStay = (k: number) => mix(0.6, 1.4, k)
