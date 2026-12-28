// (item 1366) The stair up behind the staff's door, and the way up it. dining/staffDoor draws the stair on its doorway's pane (STAFF_STAIRS:
// each point of the pane shaded where the eye's line through it meets the stairwell behind, and the depth of that written too), so whoever
// goes through the door is seen on up it, its walls, its ceiling and its steps in front of them as they come between. Its measure is here,
// for the picture and for the way up alike. Pure.
//
// The staff door's own units (its group in the room), its frame: `x` along the wall from the doorway's middle (the eye's left, looking in,
// is -x), `y` up from the floor, `z` depth back from the doorway's pane into the wall.
import type { Said } from './crewActs'

/**
 * The stair's measure: its steps (how many; each one's rise; each tread's run, nosing to nosing; how far a tread's nosing stands out over the
 * riser under it); how deep the entry's floor is before the first riser, and the landing past the last; the ceiling flat over the entry so
 * high over the floor, then on up along the stair from so far past the first riser, and flat again over the landing so high over it; the way
 * on at the top, an opening in the left wall over the landing (from so far before the far wall to so far before it, so high), a shoji slid
 * across so much of it from its near side. (Item 1391: the opening from the landing's near edge to all but the far wall, its shoji slid all
 * but open, what's left open of it (stairOpen) 0.78 across: the staff and the owner, their hands at their sides 0.7 across, go through it
 * clear of the shoji and of its far post. It was from 0.85 before the far wall to 0.1 before it, the shoji 0.42 across it, what was left
 * open narrower than they are: they went through the shoji and the post, 0.15 (tests/e2e/_stairs1391.mjs outside git; no view in the game
 * sees up there, item 1366's.)
 */
export const STAIR = {
  steps: 11, rise: 0.19, run: 0.25, nosing: 0.026, entry: 0.55, landing: 0.95,
  ceiling: 2.15, ceilingFlat: 0.55, capOver: 2.1,
  openFrom: 0.95, openTo: 0.05, openH: 1.85, shoji: 0.1,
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
 * (item 1391) How a round-bottomed figure hops up it or down it (hopY): each hop `hop` of a tread's run long, over `lead` of a run before their
 * middle comes over the nosing they're hopping up to (coming down, the same backwards). Their bottom (no legs: round, and deeper front to back
 * than a tread's run) can't stand on one tread: as soon as the next nosing up comes under it (going up, its front; coming down, its back) it
 * rests on that, so they're up level with it before their middle's over it. Each as measured, the lowest of their bottom every 0.02 before and
 * behind their feet (tests/e2e/_stairbottom.mjs at work, _stairs1391.mjs on the stair, outside git; tests/bdd/stair-way has them): the owner
 * flat to 0.08 either side of his feet, 0.02 up at 0.1, 0.05 at 0.16, 0.14 at 0.22, behind him much the same to 0.2; the staff (six of
 * them) as low as 0.01 out to 0.2 before their feet (at work, leant into a walk), 0.12 at 0.22, 0.08 at 0.24, 0.14 at 0.28, behind them as
 * the owner. Fitted so that no part of them is in a tread, and as little over the nosing they rest on as a hop allows (most of the way none;
 * mid-hop the owner 0.09 at the most, the staff 0.07). Item 1366's
 * hop (0.4 long, landed as their middle came over the nosing) left the front of them (coming down, the back) in the next tread up, 0.17 to
 * 0.19 deep. (Item 1440: `load`, the owner's up it leant back with his futon in his arms (STAIR_LOAD): the front of his foot comes up with
 * his lean, so the next nosing comes under him later, and nearer his middle. Hopping as upright he never came down on a tread, 0.09 over them
 * on the average, 18 cm, and 0.17 at the most; a heave a tread, all but the whole of its run long and on it as his middle comes to its nosing,
 * he's 0.017 over them on the average and 0.063 at the most (hurrying, 0.075), on them three tenths of the way, no part of him in one)
 */
export type StairGait = { hop: number; lead: number }
export const newStairActs = (): Said => ({ id: 'climb', t: 0, free: 0, freeL: 0 })
/** (item 2026) what they do with the whole of them on it, `z` behind its door's pane (hopY's), `up` it or down it (crewMotions' `climb` and `descend`, a round to two treads, onto each as they
 * land on it); null before it and once they're up. `out`: whose it is (one of these each, its numbers changed in place) */
export function stairActs(out: Said, z: number, up: boolean, gait: StairGait): Said | null {
  const x = (z - STAIR.entry + STAIR.nosing) / STAIR.run + 1 + gait.lead
  if (!(x > 0.2) || x >= STAIR.steps + 0.5) return null
  out.id = up ? 'climb' : 'descend'
  // (going down it `x` falls, and each is landed on as the hop down to it ends, a hop's share into the one before)
  out.t = (up ? x : STAIR.steps + 2 - gait.hop - x) / 2
  return out
}
export const STAIR_GAIT = { owner: { hop: 0.46, lead: 0.68 }, crew: { hop: 0.72, lead: 0.77 }, load: { hop: 0.9, lead: 0.1 } } as const satisfies Record<string, StairGait>
/**
 * How high a round-bottomed figure (the owner: a daruma's round foot, no legs; the staff: a plump body rounding off underneath) stands going up
 * or down it at depth `z`, their middle's foot: a hop a tread, as `gait` hops (STAIR_GAIT); never lower than the tread under their middle
 */
export function hopY(z: number, gait: StairGait = STAIR_GAIT.owner) {
  // (counted in treads: the entry's floor 0, n the n-th tread's top, its fraction how far over it toward the next one's nosing; and `lead` of
  // a tread on, each hop that much sooner)
  const x = Math.max(0, (z - STAIR.entry + STAIR.nosing) / STAIR.run + 1 + gait.lead)
  const n = Math.floor(x)
  if (n >= STAIR.steps) return stairTop()
  const k = Math.min(1, Math.max(0, (x - n - (1 - gait.hop)) / gait.hop))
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
/**
 * (item 1440) How much of the owner's walk's bounce (up at each step) is left at depth `z`: all of it in the room, less and less over the last
 * 0.3 before the door's pane, none from there on, his hop a tread his step up; out of the door, the same the other way. Cut off at the pane
 * (item 1366's) he dropped 4.5 cm in a frame in the doorway, 9 hurrying, and coming out of it jumped up as much
 */
export const bounceLeft = (z: number) => Math.min(1, Math.max(0, -z / 0.3))
/**
 * (item 1440) The owner's round foot, leant on: a ball's, this big round (the door's units), so that leant `a` about its middle the back of it
 * (leant forward, its front) is STAIR_HEEL * (1 - cos a) down under his feet. As measured: how much higher he'd to stand for none of him to be
 * in the floor, every frame from before the door to the stair's foot with his futon in his arms, walking and hurrying, leant back up to 0.35,
 * is that or up to 0.003 less (tests/e2e/_heel1440.mjs outside git)
 */
export const STAIR_HEEL = 0.31
/**
 * (item 1440) How much higher than his feet (hopY, as `gait` hops) he stands at depth `z`, leant `lean` (radians, as three turns about x: back,
 * less than 0): rocked onto the back of his foot (leant forward, its front), that on the floor, not in it. Leant about its middle (item
 * 1366's), by the stair's foot with his futon (carryTilt) the back of it was 0.018 in the floor, 3.6 cm, in sight of the room; hurrying out
 * again, leant into his run, its front 0.011, and so on the landing. None once he's as high off the floor as that on his first hop, nor up the
 * stair: over a nosing, the back of his foot's out past it, over the tread before. On the landing as on the floor, less nearer its edge (what
 * he's leant on is 0.065 out from his middle, past the edge from there). Leant forward in the room he walks as everywhere else in it (what he's
 * lifted there leant into his run: bossGait's footLift, item 1441): lifted only as his bounce goes (bounceLeft)
 */
export function heelLift(lean: number, z: number, gait: StairGait = STAIR_GAIT.owner) {
  const all = STAIR_HEEL * (1 - Math.cos(lean)), past = z - (STAIR.entry - STAIR.nosing + (STAIR.steps - 1) * STAIR.run)
  const up = past > 0 ? all * Math.min(1, past / 0.065) : Math.max(0, all - hopY(z, gait))
  return lean < 0 ? up : up * (1 - bounceLeft(z))
}
/** the opening's frame at the top, dark wood, either side of it and over it (of its width; of its height) */
export const OPEN_FRAME = 0.03
/** what's open of the opening at the top (its depths): from past its shoji (or its near post) to its far post */
export function stairOpen() {
  const a = stairDepth() - STAIR.openFrom, w = STAIR.openFrom - STAIR.openTo
  return { from: a + w * Math.max(STAIR.shoji, OPEN_FRAME), to: a + w * (1 - OPEN_FRAME) }
}
/** where the way up turns off the landing: before the middle of what's open of the opening in its left wall */
export const stairTurnZ = () => { const o = stairOpen(); return (o.from + o.to) / 2 }
/** (item 1391) how far the widest of those who go up it reach out before their middle (the door's units: the staff, their fronts and hands,
 * 0.44; tests/e2e/_stairfront.mjs outside git) */
export const STAIR_REACH = 0.44
/** a point on a way up or down it (the door's units) */
export type StairPoint = { x: number; y: number; z: number }
/**
 * The way up from behind the door (`from`, on the entry's floor) to the floor above, as points to go straight between (their heights the
 * climb's: straight between them, as climbY): straight on up the stair from there to the middle of its last tread, coming over to its middle
 * as it goes (not turned to its middle at its foot: the owner's way in through the door is a little to one side of it, and turned there with
 * his futon in his arms, its corner swung into the stairwell's wall, item 1364's); on along the landing to before the opening in its left
 * wall, a little to that side (item 1391: come down through it along the landing to its middle, the widest of the staff were 0.03 into its
 * right wall before they turned down the stair; as far over as their reach, STAIR_REACH, and a margin, leave the right wall clear); and
 * through it, `past` beyond the wall, where nothing of whoever's gone up shows any more. `halfW`: half the stairwell's width (its walls
 * either side of the doorway's middle)
 */
export function stairUp(from: { x: number; z: number }, halfW: number, past = 0.3): StairPoint[] {
  const last = STAIR.entry + (STAIR.steps - 0.5) * STAIR.run, top = stairTop(), turn = stairTurnZ(), tx = Math.min(0, halfW - STAIR_REACH - 0.03)
  return [{ x: from.x, y: 0, z: from.z }, { x: 0, y: top, z: last }, { x: tx, y: top, z: turn }, { x: -halfW - past, y: top, z: turn }]
}
/** the same way down from the floor above to behind the door (`to`, on the entry's floor) */
export const stairDown = (to: { x: number; z: number }, halfW: number, past = 0.3) => stairUp(to, halfW, past).reverse()
