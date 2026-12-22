/**
 * The rain on the shop front's roof (item 1611, the owner's 「雨水落下時，屋頂也會有滑落感，它包含的是整個前段區」): how much of it is seen
 * running down the tiles' troughs and how fast, how wet and dark the tiles look, how often a trough's end lets a drop go off the eave.
 * By how hard it's raining (`k`, 0..1: guestbar/shopFront's RAIN_NOW, eased) and how damp the ground still is (`damp`, 0..1:
 * game/world/puddles' groundWet, eased: guestbar/ground's GROUND_WET). The roof's own shape and its water's ways are guestbar/roofShape's.
 */

/** under this the rain's no more than a trace: nothing runs on the tiles */
export const ROOF_TRACE = 0.02

/** how much of the water running down the troughs shows (0 none .. 1 a downpour's): even a light rain soon runs on a tiled roof (it's
 * sloped and hard, nothing soaks in), so it comes up quickly at first and more slowly toward the heaviest */
export function roofFlow(k: number) {
  if (!(k > ROOF_TRACE)) return 0
  return Math.min(1, Math.pow((k - ROOF_TRACE) / (1 - ROOF_TRACE), 0.7))
}

/** how fast its trickles run down the troughs (the doorway's units a second: about half a metre a second in a light rain, the more water the
 * quicker), and the rate a downpour's are at */
export const FLOW_SLOW = 0.55, FLOW_FAST = 1.0
export const roofFlowSpeed = (k: number) => FLOW_SLOW + (FLOW_FAST - FLOW_SLOW) * Math.min(1, Math.max(0, k))

/** how wet the tiles look (0 dry .. 1 soaked): wet through within the first of the rain (even a light one: three times its strength), and
 * drying again as the ground round the shop does after it (its damp, worked out from the clock: the same however the clock got there) */
export const roofWet = (k: number, damp: number) => Math.min(1, Math.max(0, 3 * k, damp))

/** how much darker the wet tiles are (their colour times this): fired clay a good shade darker soaked, as the stones out front are (the
 * earth's 0.6, the gravel's 0.78: guestbar/ground), never near black */
export const WET_DARK = 0.26
export const wetShade = (wet: number) => 1 - WET_DARK * Math.min(1, Math.max(0, wet))

/** a trough's end lets its next drop go after this many seconds: `r` 0..1 a random draw for the spread, `share` how much water reaches it
 * (1 a whole trough of the front's eave, its run all the way down; a small roof's pan a good deal less), the harder the rain the sooner */
export const DRIP_GAP = { min: 0.3, max: 0.95 }
export function dripGap(k: number, share: number, r: number) {
  const base = DRIP_GAP.min + (DRIP_GAP.max - DRIP_GAP.min) * Math.min(1, Math.max(0, r))
  return base / ((0.3 + 1.3 * Math.min(1, Math.max(0, k))) * Math.max(0.05, share))
}

/** (item 1821: the rain stopped, the roof's water and its drips stopped that moment) how long water's still coming off the roof after it (the
 * clock's minutes), less and less of it; how much there is now (0..1, as the rain that hard would have running), from how hard it rained so many
 * minutes ago: the rain now, or what's still to come down of the last three quarters of an hour's, whichever's more */
export const RUNOFF = 45, RUNOFF_STEP = 3
export function runoff(rain: (ago: number) => number) {
  let most = 0
  for (let ago = 0; ago < RUNOFF; ago += RUNOFF_STEP) { const left = 1 - ago / RUNOFF; most = Math.max(most, rain(ago) * left * left) }
  return most
}

/** a drop gathering at the edge before it lets go (s): it swells there, then falls */
export const BEAD_S = 0.22
