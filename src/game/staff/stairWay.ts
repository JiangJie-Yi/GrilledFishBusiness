// (item 1366) The stair up behind the staff's door, and the way up it. dining/staffDoor draws the stair on its doorway's pane (STAFF_STAIRS:
// each point of the pane shaded where the eye's line through it meets the stairwell behind, and the depth of that written too), so whoever
// goes through the door is seen on up it, its walls, its ceiling and its steps in front of them as they come between. Its measure is here,
// for the picture and for the way up alike. Pure.
//
// The staff door's own units (its group in the room), its frame: `x` along the wall from the doorway's middle (the eye's left, looking in,
// is -x), `y` up from the floor, `z` depth back from the doorway's pane into the wall.

/**
 * The stair's measure: its steps (how many; each one's rise; each tread's run, nosing to nosing; how far a tread's nosing stands out over the
 * riser under it); how deep the entry's floor is before the first riser, and the landing past the last; the ceiling flat over the entry so
 * high over the floor, then on up along the stair from so far past the first riser, and flat again over the landing so high over it; the way
 * on at the top, an opening in the left wall over the landing (from so far before the far wall to so far before it, so high), a shoji slid
 * across so much of it from its near side
 */
export const STAIR = {
  steps: 11, rise: 0.19, run: 0.25, nosing: 0.026, entry: 0.55, landing: 0.95,
  ceiling: 2.15, ceilingFlat: 0.55, capOver: 2.1,
  openFrom: 0.85, openTo: 0.1, openH: 1.85, shoji: 0.42,
} as const
/** how deep the stairwell goes: its far wall's depth (the entry, the steps, the landing) */
export const stairDepth = () => STAIR.entry + STAIR.steps * STAIR.run + STAIR.landing
/** the top of the steps over the floor: the landing's floor */
export const stairTop = () => STAIR.steps * STAIR.rise
/** what's underfoot at depth `z` (its height over the floor): the entry's floor, a tread's top (from its nosing back to the next one's), the
 * landing */
export function floorUnder(z: number) {
  if (z < STAIR.entry - STAIR.nosing) return 0
  return Math.min(STAIR.steps, Math.floor((z - STAIR.entry + STAIR.nosing) / STAIR.run) + 1) * STAIR.rise
}
/** the ceiling over depth `z` (its height over the floor): flat over the entry, up along the stair, flat again over the landing */
export function ceilingOver(z: number) {
  const from = STAIR.entry + STAIR.ceilingFlat
  return Math.min(stairTop() + STAIR.capOver, STAIR.ceiling + Math.max(0, z - from) * (STAIR.rise / STAIR.run))
}
/** how high one going up it is at depth `z` (their feet's middle): on the floor till half a tread before the first riser, then up a rise a
 * tread, so that at each tread's middle they're on its top (one foot up on the next, the other on the one before: between, half a rise
 * from either), on the landing from the middle of the last */
export function climbY(z: number) {
  return Math.max(0, Math.min(STAIR.steps, (z - STAIR.entry) / STAIR.run + 0.5)) * STAIR.rise
}
/**
 * How high a round-bottomed figure (the owner: a daruma's round foot, no legs) stands going up or down it at depth `z`, their middle's foot:
 * on the tread under it, hopping up onto the next over the last `hop` of each tread before the next one's nosing, landed on it as their
 * middle comes over that (going down the same backwards: off the edge once their middle's past it). Never lower than what's under their
 * middle, never a step over it; each tread's run as long as a step of his waddle, a hop a step
 */
export function hopY(z: number, hop = 0.4) {
  // (counted in treads: the entry's floor 0, n the n-th tread's top, its fraction how far over it toward the next one's nosing)
  const x = Math.max(0, (z - STAIR.entry + STAIR.nosing) / STAIR.run + 1)
  const n = Math.floor(x)
  if (n >= STAIR.steps) return stairTop()
  const k = Math.min(1, Math.max(0, (x - n - (1 - hop)) / hop))
  return (n + k * k * (3 - 2 * k)) * STAIR.rise
}
/**
 * Going up it with a load in their arms before them (the owner's folded futon of a morning, item 1364): leant back so much (radians) and the
 * load tipped up so much more about its near top edge (its far end up), at the most (carryTilt's whole): its underside then all but along
 * the stair's slope, over the nosings before them all the way up, and its top no higher than their head (the owner's, his futon's, measured:
 * tests/bdd/stair-way's)
 */
export const STAIR_LOAD = { lean: 0.35, tip: 0.3 } as const
/**
 * How much of STAIR_LOAD one carrying a load before them is leant back and tips it at depth `z` (0..1; their feet's middle; the load's near face
 * `near` out before their feet, `len` long, the door's units): as the stair rises under it from its foot (the nosings' line from its near face
 * to its far end, of the stair's slope: from before the door, as its far end comes over the first riser); level again over the last tread,
 * as they come up onto the landing
 */
export function carryTilt(z: number, near: number, len: number) {
  const nose = (x: number) => Math.max(0, STAIR.rise * ((x - STAIR.entry + STAIR.nosing) / STAIR.run + 1))
  const a = z + near, b = a + len
  const up = Math.min(1, Math.max(0, ((nose(b) - nose(a)) / len) * (STAIR.run / STAIR.rise)))
  const off = Math.min(1, Math.max(0, (stairTop() - climbY(z)) / STAIR.rise))
  return Math.min(up, off)
}
/** where the way up turns off the landing: before the middle of what's open of the opening in its left wall (past its shoji) */
export const stairTurnZ = () => stairDepth() - STAIR.openFrom + (STAIR.openFrom - STAIR.openTo) * (1 + STAIR.shoji) / 2
/** a point on a way up or down it (the door's units) */
export type StairPoint = { x: number; y: number; z: number }
/**
 * The way up from behind the door (`from`, on the entry's floor) to the floor above, as points to go straight between (their heights the
 * climb's: straight between them, as climbY): straight on up the stair from there to the middle of its last tread, coming over to its middle
 * as it goes (not turned to its middle at its foot: the owner's way in through the door is a little to one side of it, and turned there with
 * his futon in his arms, its corner swung into the stairwell's wall, item 1364's); on along the landing to before the opening in its left
 * wall; and through it, `past` beyond the wall, where nothing of whoever's gone up shows any more. `halfW`: half the stairwell's width (its
 * walls either side of the doorway's middle)
 */
export function stairUp(from: { x: number; z: number }, halfW: number, past = 0.3): StairPoint[] {
  const last = STAIR.entry + (STAIR.steps - 0.5) * STAIR.run, top = stairTop(), turn = stairTurnZ()
  return [{ x: from.x, y: 0, z: from.z }, { x: 0, y: top, z: last }, { x: 0, y: top, z: turn }, { x: -halfW - past, y: top, z: turn }]
}
/** the same way down from the floor above to behind the door (`to`, on the entry's floor) */
export const stairDown = (to: { x: number; z: number }, halfW: number, past = 0.3) => stairUp(to, halfW, past).reverse()
