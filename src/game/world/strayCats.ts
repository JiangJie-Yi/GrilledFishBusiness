/**
 * Stray cats (item 1192, the owner's 「外面偶爾會有野貓經過」): now and then one of the neighbourhood's cats comes by on the street before the
 * shop, along the strip of earth past the gravel bed's curb: in round the building's corner from along its side, along the front, and on
 * round the other corner, or back the way it came. It stops now and then: to sniff at the bins (the rubbish's smell), to sit by the door
 * and look in (the grilled fish), to groom, or just to look round. Never into the shop nor onto its gravel; someone in its way (a customer
 * crossing to the door, the stock keeper out to the bins) it waits for, and one coming close sends it trotting off. Pure: when the next
 * one comes (catGap), its visit (planCatVisit), the way it walks (catWay) and whether it goes on, waits or runs (catYield).
 * (Item 1281, the owner's 「下雨時，貓咪會快速跑到屋內或是掩體處」) In the rain no cat strolls: caught out in it, one's off at a trot to the
 * nearest cover (rainCover): under the eave over the door, where it sits along the steps, shakes the wet off and sits watching it come down,
 * or round a corner of the building and away (home, under some house's floor); one that comes by while it's raining trots in straight to
 * the eave (planRainVisit). Once it's over (a while dry: catWet, DRY_S) it gets up, looks round and comes out slowly, on its way; with no
 * end to it, it's had enough after a while and hurries on through it (shelterNext).
 * (Item 1367, the owner's 「貓咪走路太呆版有時候會跑、跳或是跳上垃圾桶上」「玩耍或是在地上打滾給老闆摸」) And now and then livelier
 * (game/world/catPlay): up onto the dumpster's lids instead of a sniff at them, sat up there a while looking out over the street, and down
 * again ('perch'); a leaf blown along the earth played with ('play'), or a roll on its back in the dust ('roll'), in place of a groom or
 * a look round.
 */
import { skyAt } from './clock'
import { BEG_WAIT, begSpot } from './catFeed'
import { PERCH, PLAY_RUN, PLAY_S, ROLL_REACH, perchSpots, type CatLid } from './catPlay'

export type CatCoat = 'chatora' | 'kijitora' | 'mike' | 'hachiware'
/** the neighbourhood's cats by their coats: a ginger tabby, a brown tabby, a calico and a black-and-white */
export const CAT_COATS: readonly CatCoat[] = ['chatora', 'kijitora', 'mike', 'hachiware']
/** (item 1204: 'beg', sat by the door calling to be fed: game/world/catFeed; item 1208: 'fight', its place facing off with another, and 'glare',
 * where it stands glaring after the one it's chased off: game/world/catFight; item 1367: 'perch', up on the dumpster's lids (its x where it
 * sits up there), 'play', a leaf played with (its x where it's done: it begins catPlay's PLAY_RUN short of it), 'roll', a roll in the dust) */
export type CatStopKind = 'sniff' | 'sit' | 'groom' | 'look' | 'beg' | 'fight' | 'glare' | 'perch' | 'play' | 'roll'

/**
 * The street before the shop as a cat walks it (the floor's frame: x along the front, toward the door; z out to the street): the line along
 * the front's strip of earth (`laneZ`), the curb's outer edge before it (`curbZ`: nothing past it toward the shop), the lines along the two
 * side strips (`sideX`, past the building's ends) and how far back along them one comes in from (`backZ`), how round it takes the corners
 * (`round`); the door's way across the strip (`door`, where people cross); the dumpster's stretch along the front (`bins`) and where a cat
 * stands to sniff at it (`sniffZ`: its nose at the dumpster's front, its feet on the earth past the curb); (item 1281) where under the eave
 * over the door it sits out the rain (`shelter`: on the gravel before the door's steps, clear of them, of the stone lantern beside them and
 * of the way in; none, it has nowhere to keep dry before the shop); (item 1367) the dumpster's lids, as it jumps up onto them (`lid`: none,
 * it never does)
 */
export type CatStreet = { laneZ: number; curbZ: number; sideX: [number, number]; backZ: number; round: number; door: [number, number]
  bins: [number, number]; sniffZ: number; shelter?: CatPoint | null; lid?: CatLid | null
  /** (item 1465) the building's front (its z): who's listening behind it hears the street through the wall */
  front?: number }
/** a stop on its way: what it does, where along the front (x), for how long (s of the game's pace) */
export type CatStop = { kind: CatStopKind; x: number; secs: number; gap?: number }
/** a visit: which cat; which side it comes in from and goes out by (0 the bins' end, 1 the door's); its stops in the order it comes to them;
 * turning back, where along the front it turns; (item 1204) whether it's come to be fed at the door */
export type CatVisit = { coat: CatCoat; from: 0 | 1; to: 0 | 1; stops: CatStop[]; turn: number | null; beg?: boolean }

/** game minutes from the game's start to the first one (seen soon, the owner's way of looking at a thing), and between one and the next by
 * the light when the last went: oftener by night (the cats about, the fish on the grill), seldom by day */
export const FIRST_CAT: [number, number] = [20, 60]
const GAPS: Record<'night' | 'twilight' | 'day', [number, number]> = { night: [150, 270], twilight: [180, 300], day: [240, 420] }
export function catGap(minute: number, rnd: () => number) {
  const sky = skyAt(minute)
  const [lo, hi] = GAPS[sky === 'night' ? 'night' : sky === 'day' ? 'day' : 'twilight']
  return lo + rnd() * (hi - lo)
}

/** how long each stop lasts (s, at least and at most), and how far from the door's way a cat sits or grooms (clear of who comes and goes);
 * (item 1367) sat up on the dumpster's lids (the leaps up and down besides), its play with a leaf (catPlay's beats), its roll (its wriggle
 * on its back the most of it: catPlay's rollAt) */
export const STOP_SECS: Record<CatStopKind, [number, number]> = { sniff: [3, 6], sit: [6, 10], groom: [6, 10], look: [1.5, 3], beg: [BEG_WAIT, BEG_WAIT],
  fight: [0, 0], glare: [0, 0], perch: [10, 18], play: [PLAY_S, PLAY_S], roll: [6, 8] }
export const DOOR_CLEAR = 0.38
/** (item 1367) of the visits that'd sniff at the dumpster, how many jump up onto its lids instead; of the ones stopping a third time (a
 * groom or a look round, before), how many play or roll instead (the draw's shares: groom, look, play, the rest roll), and of each, how
 * many do it (as many of them as before groom or look); how far it keeps the stretch it plays or rolls along clear of its other stops */
export const PERCH_SHARE = 0.4, THIRD = { groom: 0.3, look: 0.55, play: 0.8 }, THIRD_DO: Partial<Record<CatStopKind, number>> = { groom: 0.3,
  look: 0.45, play: 0.6, roll: 0.5 }, STOP_GAP = 0.3
/** (item 1367) how far along the front a stop takes either way from its place (toward the front's start, and toward its end), coming from
 * `from`: a play's run up to its place, from the way it came; a roll lain out round it; the rest, just where they are */
export function stopReach(kind: CatStopKind, from: 0 | 1): [number, number] {
  const run = kind === 'play' ? PLAY_RUN : kind === 'roll' ? ROLL_REACH : 0, on = kind === 'roll' ? ROLL_REACH : 0
  return from === 0 ? [run, on] : [on, run]
}
const pick = <T,>(rnd: () => number, xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]
const span = (rnd: () => number, [a, b]: [number, number]) => a + rnd() * (b - a)

/** a cat's visit: which of them, where it comes in and goes out (most pass on by; some turn back), and up to two stops along the front; (item
 * 1204) come to be fed (`beg`), its one stop by the door on its own side, sat calling there (game/world/catFeed's begSpot), and back the way
 * it came or on past the door's way once it's eaten; (item 1292) its stop where the plate's ground is clear (`clear`, at x on the strip's
 * line), the plate's middle `gap` from it */
export function planCatVisit(rnd: () => number, st: CatStreet, beg = false, clear?: (x: number) => boolean): CatVisit {
  const coat = pick(rnd, CAT_COATS)
  const from: 0 | 1 = rnd() < 0.62 ? 0 : 1
  const to: 0 | 1 = rnd() < 0.7 ? (from === 0 ? 1 : 0) : from
  if (beg) {
    const { cat: { x }, gap } = begSpot(st.door, st.laneZ, from, rnd(), [st.sideX[0] + st.round, st.sideX[1] - st.round], clear)
    return { coat, from, to, stops: [{ kind: 'beg', x, secs: BEG_WAIT, gap }], turn: to === from ? x : null, beg: true }
  }
  const [d0, d1] = st.door
  // (how far along the front it gets: the whole front passing on; turning back from the bins' end, short of the door's way (it never
  // crosses it to come back); from the door's end, as far as the door)
  // (and never out past its corners, rounded onto the front's line)
  const ends: [number, number] = [st.sideX[0] + st.round, st.sideX[1] - st.round]
  const reach: [number, number] = to !== from ? ends : from === 0 ? [ends[0], Math.max(ends[0], d0 - DOOR_CLEAR)] : [Math.min(ends[1], d1 + DOOR_CLEAR), ends[1]]
  const stops: CatStop[] = []
  const inReach = (x: number) => x >= reach[0] && x <= reach[1]
  // (the bins: sniffed along their middle; the door: sat by on the side it came from, looking in; a groom or a look anywhere clear of the
  // door's way)
  const binsX = st.bins[0] + (0.2 + rnd() * 0.6) * (st.bins[1] - st.bins[0])
  if (inReach(binsX) && rnd() < 0.55) {
    // (item 1367: some of them up onto the dumpster's lids instead, sat up there a while (where on them nearest; none, as before))
    const spots = st.lid ? perchSpots(st.lid).filter(inReach) : []
    if (spots.length && rnd() < PERCH_SHARE) {
      const x = spots.reduce((b, p) => (Math.abs(p - binsX) < Math.abs(b - binsX) ? p : b))
      stops.push({ kind: 'perch', x, secs: span(rnd, STOP_SECS.perch) })
    } else stops.push({ kind: 'sniff', x: binsX, secs: span(rnd, STOP_SECS.sniff) })
  }
  const doorX = from === 0 ? d0 - DOOR_CLEAR - rnd() * 0.15 : d1 + DOOR_CLEAR + rnd() * 0.15
  if (inReach(doorX) && rnd() < 0.5) stops.push({ kind: 'sit', x: doorX, secs: span(rnd, STOP_SECS.sit) })
  if (stops.length < 2) {
    // (item 1367: or a leaf played with, or a roll in the dust)
    const r = rnd()
    const kind: CatStopKind = r < THIRD.groom ? 'groom' : r < THIRD.look ? 'look' : r < THIRD.play ? 'play' : 'roll'
    if (rnd() < (THIRD_DO[kind] ?? 0)) {
      // (the stretch it takes (`below` toward the front's start, `above` toward its end) clear of its reach's ends (a groom or a look 0.3 in))
      const [below, above] = stopReach(kind, from), edge = kind === 'groom' || kind === 'look' ? 0.3 : 0.15
      const lo = reach[0] + edge + below, hi = reach[1] - edge - above
      let x = from === 0 ? lo + rnd() * Math.max(0, hi - lo) : hi - rnd() * Math.max(0, hi - lo)
      // (all of it clear of the door's way: moved off it to the side it's the less far to)
      const L = d0 - DOOR_CLEAR, R = d1 + DOOR_CLEAR
      if (x + above > L && x - below < R) x = x + above - L < R - (x - below) ? L - above : R + below
      // (and clear of the stop before it or after it on its way)
      const clear = stops.every((s) => s.x < x - below - STOP_GAP || s.x > x + above + STOP_GAP)
      if (inReach(x - below) && inReach(x + above) && clear) stops.push({ kind, x, secs: span(rnd, STOP_SECS[kind]) })
    }
  }
  // (in the order it comes to them)
  stops.sort((a, b) => (from === 0 ? a.x - b.x : b.x - a.x))
  const kept = stops.slice(0, 2)
  // (turning back: at its last stop, or a little along the front, never past its reach)
  const k = from === 0 ? 1 : -1
  const turn = to !== from ? null : kept.length ? kept[kept.length - 1].x
    : Math.min(reach[1], Math.max(reach[0], st.sideX[from] + k * (st.round + 0.3 + rnd() * 0.8)))
  return { coat, from, to, stops: kept, turn }
}

export type CatPoint = { x: number; z: number }
/** the way along a side strip (0 the bins' end, 1 the door's), the floor's frame: in from backZ along it to the corner and a quarter round onto
 * the front's line; `outward`, the other way (from the front's line round the corner and out along it) */
export function sideWay(st: CatStreet, s: 0 | 1, outward: boolean): CatPoint[] {
  const x = st.sideX[s], k = s === 0 ? 1 : -1
  const pts: CatPoint[] = [{ x, z: st.backZ }, { x, z: st.laneZ - st.round }]
  for (let i = 1; i <= 3; i++) {
    const a = (i / 4) * (Math.PI / 2)
    pts.push({ x: x + k * st.round * (1 - Math.cos(a)), z: st.laneZ - st.round + st.round * Math.sin(a) })
  }
  pts.push({ x: x + k * st.round, z: st.laneZ })
  return outward ? pts.reverse() : pts
}
/** the way a visit walks (the floor's frame): in along its side strip from backZ, round the corner onto the front's line, along it (a step in
 * toward the bins where it sniffs at them, the curb's edge before it), and round the far corner and out along that side, or back round the
 * one it came by; with each stop's distance along it */
export function catWay(v: CatVisit, st: CatStreet): { pts: CatPoint[]; stopAt: number[] } {
  const side = (s: 0 | 1, outward: boolean) => sideWay(st, s, outward)
  const pts: CatPoint[] = [...side(v.from, false)]
  const stopAt: number[] = []
  const len = () => { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); return d }
  for (const s of v.stops) {
    if (s.kind === 'sniff' || (s.kind === 'perch' && st.lid)) {
      // (in toward the dumpster, its nose at its front, and back out to the line after; (item 1367) up onto its lids, in to where it springs
      // from, before it, and out from where it lands coming down)
      const z = s.kind === 'perch' ? st.lid!.front + PERCH.from : st.sniffZ
      pts.push({ x: s.x - (v.from === 0 ? 0.12 : -0.12), z: st.laneZ }, { x: s.x, z })
      stopAt.push(len())
      pts.push({ x: s.x + (v.from === 0 ? 0.12 : -0.12), z: st.laneZ })
    } else {
      pts.push({ x: s.x, z: st.laneZ })
      stopAt.push(len())
    }
  }
  if (v.to !== v.from) pts.push(...side(v.to, true))
  else {
    // (turned round where it got to (its last stop, or a little along) and back the way it came)
    const turnX = v.turn ?? st.sideX[v.from]
    const last = pts[pts.length - 1]
    if (Math.abs(last.x - turnX) > 1e-3 || Math.abs(last.z - st.laneZ) > 1e-3) pts.push({ x: turnX, z: st.laneZ })
    pts.push(...side(v.from, true))
  }
  // (no point twice running)
  const out: CatPoint[] = []
  for (const p of pts) if (!out.length || Math.hypot(p.x - out[out.length - 1].x, p.z - out[out.length - 1].z) > 1e-4) out.push(p)
  return { pts: out, stopAt }
}

/** within this of a cat (the floor's units, about 75 cm: at 0.32 a customer striding at it came to 0.28 of it, its nose at their feet before
 * it was off) someone sends it off at a trot; ahead of it, this far along its way and this far to either side, it waits for them */
export const RUN_NEAR = 0.42, WAIT_AHEAD = 0.9, WAIT_SIDE = 0.4
/** what a cat does about the people near it (each where they stand, the floor's frame): runs from one too close (within `near`), waits for
 * one in its way ahead (`dir` its heading, of length one), else goes on */
export function catYield(cat: CatPoint, dir: CatPoint, people: readonly CatPoint[], near = RUN_NEAR): 'go' | 'wait' | 'run' {
  let wait = false
  for (const p of people) {
    const dx = p.x - cat.x, dz = p.z - cat.z
    if (Math.hypot(dx, dz) < near) return 'run'
    const along = dx * dir.x + dz * dir.z, across = Math.abs(dx * dir.z - dz * dir.x)
    if (along > 0 && along < WAIT_AHEAD && across < WAIT_SIDE) wait = true
  }
  return wait ? 'wait' : 'go'
}

// ---- (item 1281) keeping out of the rain

/** how hard it has to rain (weather's rainAt as the shop front has it, eased: guestbar/shopFront's RAIN_NOW) for a cat out there to make for
 * cover: as hard as has the customers coming in under umbrellas (weather's rainGear); how little before it's over for a cat (not on and off
 * as it hovers about the one line); how long it's been that before one sat out under the eave comes out (s: a lull isn't the end of it) */
export const RAIN_WET = 0.15, RAIN_DRY = 0.08, DRY_S = 4
/** whether it's raining, for a cat, as it was (`was`) */
export const catWet = (rain: number, was: boolean) => (was ? rain >= RAIN_DRY : rain >= RAIN_WET)
/** sat out under the eave: how long at most while it keeps on (s, of the game's pace; then it hurries on through it, as one passing in the
 * rain ducks in a while and goes on: a rain day's lasts the night); how long it takes to turn to sit once it's there, to shake the wet off,
 * and, the rain over, to look round before it comes out (s); its pace coming out (of its walk's); how far round toward the street from
 * along the steps it sits (radians: it sits along them, facing on the way it came in, turned out a little, its head turned out to the
 * rain: the eave's too narrow to sit facing out, the steps' face to its drip line 0.23 and a cat sat 0.34 from its nose to its tail laid
 * behind it; along them 0.14 across, tests/e2e/_rain1281fit.mjs) */
export const SHELTER_S: [number, number] = [50, 90]
export const TURN_S = 0.7, SHAKE_S = 0.9, PEEK_S = 2.4, OUT_PACE = 0.7, SIT_OUT = 0.37
/** its heading sat under the eave (its yaw: 0 facing out to the street, + toward the door's end), facing on along the front (`face`, 1 toward
 * the door's end) */
export const shelterYaw = (face: 1 | -1) => face * (Math.PI / 2 - SIT_OUT)
/** how long one sits it out at most while it keeps raining (s) */
export const shelterMost = (rnd: () => number) => span(rnd, SHELTER_S)
/** out of the rain round a corner: this far along its side strip past the corner (the rain falls on the front's strip, not along the
 * building's sides: guestbar/doorRain) */
export const OUT_OF_RAIN = 0.5
/** sat out of the rain under the eave, how near someone comes before it runs out into it (the floor's units, as RUN_NEAR: nearer than
 * that, as it'd rather stay dry): the customers in and out down the way in pass it 0.42 off at their nearest, its near side (open in the
 * rain, tests/e2e/_rain1281crowd.mjs: at RUN_NEAR one in a hundred seconds sent it out); only one come right up to it does */
export const SHELTER_NEAR = 0.3
/** the way in to the spot under the eave: from the front's line this far along from it (on the side it comes from), slanting in across the
 * curb to a point this far along and out from it (clear of the door's steps and the stone lantern either side of it: the nearest of it
 * 1 cm off the steps' face as it comes up to them, tests/e2e/_rain1281fit2.mjs), and in to it along the front, as it'll sit (it never
 * turns round there: its rump would swing into the steps); out from it the same way on, mirrored */
export const APPROACH = 0.38, TURN_IN: [number, number] = [0.17, 0.1]

/** no point twice running */
function dedupe(pts: CatPoint[]) {
  const out: CatPoint[] = []
  for (const p of pts) if (!out.length || Math.hypot(p.x - out[out.length - 1].x, p.z - out[out.length - 1].z) > 1e-4) out.push(p)
  return out
}
/** how long a way is */
export function wayLen(pts: readonly CatPoint[]) {
  let d = 0
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
  return d
}
/** how far along a way till it's back along a side strip to `z` (out of the rain round its corner); all of it if it never is */
function lenToBack(pts: readonly CatPoint[], z: number) {
  if (pts[0].z <= z) return 0
  let d = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.z - a.z)
    if (b.z <= z) return d + (l * (a.z - z)) / Math.max(1e-9, a.z - b.z)
    d += l
  }
  return d
}
/** which side strip a point's on (along it, short of its corner), if any */
function sideOf(st: CatStreet, p: CatPoint): 0 | 1 | null {
  for (const s of [0, 1] as const) if (Math.abs(p.x - st.sideX[s]) < 0.06 && p.z < st.laneZ - st.round + 1e-3) return s
  return null
}
/** a way joined from a point: the nearest point on it (on one of its legs), and the rest of it on from there */
function joinAt(p: CatPoint, way: readonly CatPoint[]): CatPoint[] {
  let best = 1, far = Infinity, at: CatPoint = way[0]
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz
    const k = l2 > 0 ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0
    const q = { x: a.x + dx * k, z: a.z + dz * k }, d = Math.hypot(q.x - p.x, q.z - p.z)
    if (d < far) { far = d; best = i; at = q }
  }
  return [at, ...way.slice(best)]
}
/** from where it is onto the front's line: up its side strip to its corner and round onto it; from anywhere on the front (past the curb, in
 * at the dumpster, under the eave) straight out to it */
function toFront(st: CatStreet, p: CatPoint): CatPoint[] {
  const s = sideOf(st, p)
  return dedupe(s !== null ? [p, ...joinAt(p, sideWay(st, s, false))] : [p, { x: p.x, z: st.laneZ }])
}
/** (item 1281) the way out by a side (0 the bins' end, 1 the door's) from where it is: along that side's strip already, on out along it; else
 * onto the front's line, along it, round that corner and out along its strip (to where a visit comes in from) */
export function wayOut(st: CatStreet, p: CatPoint, side: 0 | 1): CatPoint[] {
  if (sideOf(st, p) === side) return dedupe([p, { x: st.sideX[side], z: st.backZ }])
  const front = toFront(st, p)
  return dedupe([...front, ...joinAt(front[front.length - 1], sideWay(st, side, true))])
}
/** (item 1281) the way to the dry spot under the eave from where it is: onto the front's line, along it to APPROACH from the spot on the side
 * it's coming from (from nearer than that, slanting in from where it is; from right by it, along to there first), in across the curb to
 * TURN_IN from it and in to it along the front; and which way along the front it's facing at the end of it, as it'll sit (`face`, 1 toward
 * the door's end); none, with no eave to keep under */
export function wayToShelter(st: CatStreet, p: CatPoint): { pts: CatPoint[]; face: 1 | -1 } | null {
  const sh = st.shelter
  if (!sh) return null
  const front = toFront(st, p), q = front[front.length - 1], k = q.x >= sh.x ? 1 : -1, far = Math.abs(q.x - sh.x)
  const lane = far > APPROACH || far < TURN_IN[0] + 0.12 ? [{ x: sh.x + k * APPROACH, z: st.laneZ }] : []
  return { pts: dedupe([...front, ...lane, { x: sh.x + k * TURN_IN[0], z: sh.z + TURN_IN[1] }, { x: sh.x, z: sh.z }]), face: k === 1 ? -1 : 1 }
}
/** (item 1281) the way out from the spot under the eave, on the way it's facing (`face`): out across the curb as it came in (mirrored) onto
 * the front's line, along it, round that end's corner and out along its strip (never turned round there first: its rump would swing into
 * the steps) */
export function wayFromShelter(st: CatStreet, face: 1 | -1): CatPoint[] {
  const sh = st.shelter
  if (!sh) return []
  const lane = { x: sh.x + face * APPROACH, z: st.laneZ }
  return dedupe([{ x: sh.x, z: sh.z }, { x: sh.x + face * TURN_IN[0], z: sh.z + TURN_IN[1] }, lane, ...joinAt(lane, sideWay(st, face === 1 ? 1 : 0, true))])
}
/** (item 1281) caught out in the rain where it is: off to the nearest cover, by how far it has to go to be out of it: under the eave (its spot
 * there), or round one corner or the other and away (OUT_OF_RAIN along its strip: out of the rain, on its way home): its way there, whether
 * it's under the eave at the end of it, and which way along the front it's facing there */
export function rainCover(st: CatStreet, p: CatPoint): { pts: CatPoint[]; under: boolean; face: 1 | -1 } {
  const eave = wayToShelter(st, p)
  let best: { pts: CatPoint[]; under: boolean; face: 1 | -1 } | null = eave ? { pts: eave.pts, under: true, face: eave.face } : null
  let far = eave ? wayLen(eave.pts) : Infinity
  for (const side of [0, 1] as const) {
    const pts = wayOut(st, p, side), len = lenToBack(pts, st.laneZ - st.round - OUT_OF_RAIN)
    if (len < far) { best = { pts, under: false, face: side === 1 ? 1 : -1 }; far = len }
  }
  return best!
}
/** (item 1281) one that comes by while it's raining: which cat, where it comes in and goes out (as any visit), no stops on the way: in along
 * its side strip and on along the front, straight to the eave (with none, on past and out, or back); its way, whether it's to the eave, and
 * which way it's facing there */
export function planRainVisit(rnd: () => number, st: CatStreet): { v: CatVisit; pts: CatPoint[]; under: boolean; face: 1 | -1 } {
  const { coat, from, to } = planCatVisit(rnd, st)
  const k = from === 0 ? 1 : -1
  const v: CatVisit = { coat, from, to, stops: [], turn: to === from ? st.sideX[from] + k * (st.round + 0.6) : null }
  const inWay = sideWay(st, from, false), eave = wayToShelter(st, inWay[inWay.length - 1])
  if (eave) return { v, pts: dedupe([...inWay, ...eave.pts]), under: true, face: eave.face }
  return { v, pts: catWay(v, st).pts, under: false, face: to === 1 ? 1 : -1 }
}
/** (item 1281) what one keeping out of the rain under the eave is at: trotting there, turning to sit along the steps, shaking the wet off, sat
 * watching it come down; the rain over, up and looking round */
export type ShelterStage = 'go' | 'turn' | 'shake' | 'sit' | 'peek'
/** its next, from how long it's been at this one (`t`, s), whether it's there yet, whether it's raining (catWet) and how long it hasn't been,
 * and how long it'll sit it out at most: on to the next, or 'out' (the rain over: out slowly, on its way) or 'leave' (had enough, and it's
 * still coming down: on through it at a trot); (item 1720) frightened by thunder (`calm`: how long more, s: game/world/catFright), it
 * sits it out pressed low however dry it is or long it's been, and looks out only once that's over */
export function shelterNext(stage: ShelterStage, s: { t: number; there: boolean; wet: boolean; dryFor: number; most: number; calm?: number }): ShelterStage | 'out' | 'leave' {
  if ((s.calm ?? 0) > 0 && (stage === 'sit' || stage === 'peek')) return 'sit'
  if (stage === 'go') return s.there ? 'turn' : 'go'
  if (stage === 'turn') return s.t >= TURN_S ? 'shake' : 'turn'
  if (stage === 'shake') return s.t >= SHAKE_S ? 'sit' : 'shake'
  if (stage === 'sit') return !s.wet && s.dryFor >= DRY_S ? 'peek' : s.wet && s.t >= s.most ? 'leave' : 'sit'
  return s.wet ? 'sit' : s.t >= PEEK_S ? 'out' : 'peek'
}
