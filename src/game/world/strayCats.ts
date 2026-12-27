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
 * (Item 1615, the owner's 「貓咪躲雨應該是跑到階梯上，然後它應該是沿著邊邊走。」, item 1281 said again: sat on the gravel before the steps,
 * the rain's rings all round it, it didn't look kept out of anything) Its dry spot is up on the way in's upper step now, sat along it at
 * its end away from the customers' way in and out (before the door's shut leaves: dryWays, wayToShelter). At its end by the stone lantern,
 * from the bins' end in off the street past the recycling cart, along the building's foot, under the menu board between its legs (its back
 * foot stands too near the foot to go behind it), round the stone lantern's front (its base is against the steps' end and the building's
 * foot: nothing behind it) and up onto the step in a leap from the gravel, both steps at once, landing along it; at its other end, by the
 * bamboo's pot, from the door's end the same way round. One from the other end comes along the street, across the customers' way out there,
 * and straight in. The rain over, it turns out to the step's edge (its rump kept off the riser behind) and jumps down onto the gravel, on
 * its way (wayFromShelter).
 * (Item 1367, the owner's 「貓咪走路太呆版有時候會跑、跳或是跳上垃圾桶上」「玩耍或是在地上打滾給老闆摸」) And now and then livelier
 * (game/world/catPlay): up onto the dumpster's lids instead of a sniff at them, sat up there a while looking out over the street, and down
 * again ('perch'); a leaf blown along the earth played with ('play'), or a roll on its back in the dust ('roll'), in place of a groom or
 * a look round.
 */
import { skyAt } from './clock'
import { RAIN_GEAR } from './weather'
import { BEG_WAIT, begSpot } from './catFeed'
import { LEAP_G, PERCH, PLAY_RUN, PLAY_S, ROLL_REACH, catLeap, perchSpots, type CatLid, type Leap } from './catPlay'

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
 * stands to sniff at it (`sniffZ`: its nose at the dumpster's front, its feet on the earth past the curb); (item 1615) the way in's steps
 * (`steps`) and the dry spots up on them it sits out the rain on, with the ways there (`dry`: dryWays; none, it has nowhere to keep dry
 * before the shop), and where along the front the customers go in and out at the door (`doorWay`: the middle of its open way, the leaves
 * slid over to the other side; none, the door's middle); (item 1367) the dumpster's lids, as it jumps up onto them (`lid`: none, it never
 * does)
 */
export type CatStreet = { laneZ: number; curbZ: number; sideX: [number, number]; backZ: number; round: number; door: [number, number]
  bins: [number, number]; sniffZ: number; steps?: CatSteps | null; dry?: CatDry[] | null; doorWay?: number; lid?: CatLid | null
  /** (item 1465) the building's front (its z): who's listening behind it hears the street through the wall */
  front?: number
  /** (item 1976) the ground's height under a point and whether a cat can stand there, where the street isn't the front's (the yard behind:
   * game/world/yardCats) */
  ground?: (x: number, z: number) => number; walkable?: (x: number, z: number) => boolean
  /** (item 1974) the menu board as it goes under it, and the dry spots there and the ways to them (boardWays) */
  board?: CatBoard; boards?: CatDry[] | null }
/** a stop on its way: what it does, where along the front (x), for how long (s of the game's pace); (item 1976) how far out it stands to sniff at what's
 * there (`z`: none, the street's sniffZ) */
export type CatStop = { kind: CatStopKind; x: number; secs: number; gap?: number; z?: number }
/** a visit: which cat; which side it comes in from and goes out by (0 the bins' end, 1 the door's); its stops in the order it comes to them;
 * turning back, where along the front it turns; (item 1204) whether it's come to be fed at the door; (item 1976) whether it's to the yard behind */
export type CatVisit = { coat: CatCoat; from: 0 | 1; to: 0 | 1; stops: CatStop[]; turn: number | null; beg?: boolean; yard?: boolean }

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
      const z = s.kind === 'perch' ? st.lid!.front + PERCH.from : s.z ?? st.sniffZ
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
 * cover: as hard as has the customers coming in under umbrellas (weather's rainGear: item 1764, as soon as it's seen, RAIN_GEAR); how little
 * before it's over for a cat (not on and off as it hovers about the one line: half that); how long it's been that before one sat out under
 * the eave comes out (s: a lull isn't the end of it) */
export const RAIN_WET = RAIN_GEAR, RAIN_DRY = RAIN_GEAR / 2, DRY_S = 4
/** whether it's raining, for a cat, as it was (`was`) */
export const catWet = (rain: number, was: boolean) => (was ? rain >= RAIN_DRY : rain >= RAIN_WET)
/** sat out under the eave: how long at most while it keeps on (s, of the game's pace; then it hurries on through it, as one passing in the
 * rain ducks in a while and goes on: a rain day's lasts the night); how long it takes to turn to sit once it's there, to shake the wet off,
 * and, the rain over, to look round before it comes out (s); its pace coming out (of its walk's); how far round toward the street from
 * along the step it sits (radians: it sits along it, facing on the way it came up onto it, turned out a little, its head turned out to the
 * rain: the step's too narrow to sit facing out, 0.2 from its riser to its edge and a cat sat 0.34 from its nose to its tail laid behind
 * it; item 1615: up on the upper step, 0.1 round (1281's 0.37, on the gravel, would have its rump in the riser and its tail off the edge),
 * tests/e2e/_steps1615a.mjs) */
export const SHELTER_S: [number, number] = [50, 90]
export const TURN_S = 0.7, SHAKE_S = 0.9, PEEK_S = 2.4, OUT_PACE = 0.7, SIT_OUT = 0.1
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
 * rain, tests/e2e/_rain1281crowd.mjs: at RUN_NEAR one in a hundred seconds sent it out); only one come right up to it does. (Item 1615:
 * up on the step, its spot 0.38 from the way in's middle, and the same from the moment it's up there) */
export const SHELTER_NEAR = 0.3
/** (item 1615) a hop on a cat's way, up onto the way in's upper step or down off it: how far along the way it springs (`at`) and lands (`to`),
 * and the heights of what it springs from and lands on (its paws') */
export type CatHop = { at: number; to: number; y0: number; y1: number }
/** (item 1615) a stretch of a way it turns on the spot over (up on the step, turned out to its edge to jump down): its root along the way,
 * facing away from where its hind end stays (`hind`) */
export type CatPivot = { at: number; to: number; hind: CatPoint }
/** (item 1615) a way, the hops on it (up onto the way in's steps and down off them; none along the street) and where it turns on the spot */
export type CatWay = { pts: CatPoint[]; hops: CatHop[]; pivots: CatPivot[] }
/** (item 1615) the way in's two stone steps as a cat goes up and down them (the floor's frame): their stretch along the front (`x`), the
 * riser up to the genkan's stone behind the upper one (`back`, its face), the upper tread's edge (`mid`) and the lower's (`foot`), their tops
 * (`top`: the upper's, the lower's) and the gravel's round them (`ground`) */
export type CatSteps = { x: [number, number]; back: number; mid: number; foot: number; top: [number, number]; ground: number }
/** (item 1615) a box on the gravel (the floor's frame) */
export type CatBox = { x: [number, number]; z: [number, number] }
/** (item 1615) what stands before the shop between the bins and the steps, as a cat keeps to the building's foot and goes round it on its
 * way to them (the floor's frame): the plinth's foot (`wall`, its z), where along it it's clear to walk from (`from`: past the recycling
 * cart's end); the menu board, an A-frame (its middle, its turn, how far its feet stand from its middle across it and front to back, half a
 * foot's size); the stone lantern's base and the bamboo's pot (their boxes); (item 2032) how far along the front the tail of the owner's scooter comes, parked before the board (`bike`) */
export type CatFront = { wall: number; from: number; board: { x: number; z: number; turn: number; feet: [number, number]; foot: number }
  lantern: CatBox; pot: CatBox; bike?: number }
/** (item 1615) a dry spot up on the way in's upper step, and the way there: which way it sits along the step (`face`, 1 toward the door's
 * end: the spot at the step's end toward the bins'), its way over the ground from where it leaves the front's line (`way`: its first on
 * that line, its last where it springs up onto the step), the points of that way it can come in to or go out from straight across from
 * the front's line (`cut`, their indices), and where it sits (`sit`) */
// (item 1974, the owner's 「貓咪除了會在階梯以外也會在菜單勘板下避雨」: `board`: one under the menu board, lain facing `yaw` (boardWays))
// (item 2032: `slant`: the one of them it comes slanting in to, from how far along the front's line)
export type CatDry = { face: 1 | -1; way: CatPoint[]; cut: number[]; sit: CatPoint; board?: true; yaw?: number; slant?: { at: number; x: number } }
/** (item 1974) the menu board as a cat goes under it: its middle, its two mouths (toward the bins, toward the steps), how it faces lain there (on toward the steps, back toward the
 * bins); clear of the board's front foot out of the far one, where it comes round to or from it; and before the stone lantern's near front corner */
export type CatBoard = { mid: CatPoint; mouth: CatPoint; exit: CatPoint; yaw: number; back: number; round: CatPoint; corner: CatPoint }
/** (item 1615) where it sits up on the step: this far in along it from the step's end (its rump clear of the end; the stone lantern's top
 * over the end beside it), this far out from the riser behind it (its flank clear of the riser, its tail laid round on the street's side
 * to the step's edge: sat along it, SIT_OUT round, tests/e2e/_steps1615a.mjs) */
export const SIT_IN = 0.238, SIT_OFF = 0.092
/** (item 1615) up onto it: where it springs from, this far along from the step's end and out from the lower step's edge (on the gravel,
 * squared up to its leap, its chest 2 cm short of the lower step's face); where it lands, this far short of where it sits (along the step:
 * a cat some 0.23 from its hind heels to its forepaws' toes and a step 0.2 deep, turned along it in the air as it comes down onto it) */
export const TAKE_IN = 0.02, TAKE_OUT = 0.135, LAND_SHORT = 0.04
/** (item 1615) down off it: its front turned out toward the step's edge about its hind paws (this far behind its root: they stay where
 * they are, its rump off the riser), to this far round from straight out toward the way it sat facing (radians: as far as it fits on the
 * step, 0.2 deep, a cat 0.25 from its rump to its forepaws' toes: its toes at the edge, its rump 2.5 cm off the riser), and down onto the
 * gravel straight out in a leap (turned out to it in the air), this far out from the lower step's edge (its rump 3 cm clear of it as it
 * lands) */
export const PIVOT_BACK = 0.11, OUT_TURN = 1.1, DOWN_OUT = 0.18
/** (item 1615) along the building's foot, this far out from the plinth's foot (its middle: its flank 2.2 cm off the plinth's foot, 3 cm off
 * its face at the gravel, more above as it leans back) */
export const WALL_OFF = 0.065
/** (item 1615) in off the front's line to it past the recycling cart: from this far short of where along the foot it's clear from (`from`),
 * slanting in this steeply (radians off the front's line), round onto the foot on an arc this wide, a point every IN_STEP (radians) round
 * it. Trotting, its heading comes round a little behind its way's (guestbar/strayCat: eased toward it at 10 a second), its nose 0.19 before
 * it: run straight in at the foot and turned along it there, its head went 6 cm into the plinth's face; slanted in and brought round wide,
 * its nose stays out of it, its rump off the cart's end (tests/e2e/_sim1615.mjs, the board's and the lantern's own triangles) */
export const IN_BACK = 0.15, IN_SLANT = 1.257, IN_ROUND = 0.55, IN_STEP = 0.21
/** (item 1615) out from the foot to under the menu board, slanting out this far along the front for each out from the foot; under it on a
 * line through its middle turned half as far as it is (the line along the front ran 8 cm off its middle at either mouth, by the one board
 * going in and the other coming out: its trailing tail swept the near foot), from this far before its middle to this far past it */
export const OUT_SLANT = 1.2, UNDER_IN = 0.38, UNDER_OUT = 0.28
/** (item 2032, the owner's 「門口的機車」) with his scooter parked before the board, its tail 0.26 short of the board's near foot: along the building's foot behind it to just past its tail (`out`), out
 * between the two of them (`via`: from the board's middle) and in under the board this near its middle (`in`); from the front's line slanting in to there from this far short of it (`slant`: run
 * straight in, its nose was at the foot). Against the scooter's own triangles, trotting: its nose, its sides and its tail's tip 4 cm clear of it and of the feet at the least */
export const BY_BIKE = { out: 0.01, via: { x: -0.372, z: -0.053 }, in: 0.27, slant: 0.217 } as const
/** (item 1615) round the stone lantern's near front corner: this far on along its front past the corner, this far out from it (out from
 * under the board straight to there, its tail clear of the board's near foot behind it as it comes round), along its front to the steps' end */
export const ROUND_ON = 0.02, LANTERN_OFF = 0.11
/** (item 1615) to the bamboo's pot: in off the front's line along the bed's end this far in from its end (the gravel's curb at the bed's end
 * just past it: the cat's flank 6 cm off it), and round toward the steps on an arc this wide, level with where it springs from at its end
 * (run straight down to 12 cm before the pot's front and turned there, its head was in the pot: its nose 0.19 before it) */
export const POT_IN = 0.05, POT_ROUND = 0.2
/** (item 1615) going along the front's line or in off it, in the open, this much further for it than along the building's foot (to the dry
 * spot it keeps to the foot from the bins' end; caught out in front of the steps, in straight to them) */
const OPEN_COST = 1.5
/** (item 1615) this far either side of the way to a dry spot at most, it's on it (the floor's units: anywhere else in from the curb, out onto
 * the front's line first) */
const ON_ROUTE = 0.08

/** (item 1974) lain under the menu board: this far on past its middle the way it faces (its body in under the two boards, its head at the near one's end, to look out past it); how far
 * past its far mouth, along the front and out from the board's middle, it comes round clear of the board's front foot and the stone lantern; how likely one comes to it as to the steps
 * (someone stood on them out of the rain: always) */
export const BOARD_SIT = 0.08, BOARD_ROUND = { x: 0.44, z: 0.1 } as const, BOARD_SHARE = 0.5
/** (item 1974) how near its line under it a cat is under the board */
const UNDER_NEAR = 0.1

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
/** how far along a way till it's back along a side strip to `z` (out of the rain round its corner) for good; all of it if it never is */
function lenToBack(st: CatStreet, pts: readonly CatPoint[], z: number) {
  // (item 1615: back along a side strip, past the building's end: not up on the steps or along the building's foot before it, as far back.
  // Counted to where it's that far back for good: counted to where it first was, one caught by the rain on its own strip already out of it
  // had both ways none at all, and the bins' end's won: the door's end's cat ran the whole front in the rain to the far corner)
  const out = (p: CatPoint) => p.z <= z && (p.x <= st.sideX[0] + 0.06 || p.x >= st.sideX[1] - 0.06)
  let i = pts.length - 1
  while (i >= 0 && out(pts[i])) i--
  if (i < 0) return 0
  if (i === pts.length - 1) return wayLen(pts)
  const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z)
  return wayLen(pts.slice(0, i + 1)) + (a.z > z ? (l * (a.z - z)) / Math.max(1e-9, a.z - b.z) : l)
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
 * at the dumpster, on the gravel) straight out to it */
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
/** (item 1615) the steps' top under a point (the floor's frame): the upper step's, the lower's; off them, -Infinity */
export function stepTop(sp: CatSteps, x: number, z: number) {
  if (x < sp.x[0] || x > sp.x[1] || z < sp.back || z > sp.foot) return -Infinity
  return z <= sp.mid ? sp.top[0] : sp.top[1]
}
/** a way's length to each of its points */
function lengthsOf(pts: readonly CatPoint[]) {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
  return cum
}
const plain = (pts: CatPoint[]): CatWay => ({ pts, hops: [], pivots: [] })
/** ways one after another (each on from where the last ends, straight from there to its start), their hops and turns on the spot where they
 * are along it all */
function joinWays(...ws: CatWay[]): CatWay {
  const pts: CatPoint[] = [], hops: CatHop[] = [], pivots: CatPivot[] = []
  for (const w of ws) {
    if (!w.pts.length) continue
    const off = pts.length ? wayLen(pts) + Math.hypot(w.pts[0].x - pts[pts.length - 1].x, w.pts[0].z - pts[pts.length - 1].z) : 0
    for (const h of w.hops) hops.push({ at: h.at + off, to: h.to + off, y0: h.y0, y1: h.y1 })
    for (const v of w.pivots) pivots.push({ at: v.at + off, to: v.to + off, hind: v.hind })
    pts.push(...w.pts)
  }
  return { pts: dedupe(pts), hops, pivots }
}
/** (item 1615) the dry spots up on the way in's upper step and the ways to them, round what stands before the shop (`fr`): at the step's end
 * by the stone lantern, sat facing on along it (toward the door's end), the way there from the bins' end: in off the front's line past the
 * recycling cart's end, slanting in and round onto the building's foot, along it (WALL_OFF out from the plinth's foot) to short of the menu
 * board, out round its near foot and under it between its two boards (under the iron stays between its legs either side, its feet clear
 * either side), round the lantern's near front corner and along its front to before the steps' end, where it leaps up onto the upper step
 * (both at once); it can come in to it from the front's line there too, and at the board's near mouth (not round the lantern's corner: run
 * straight in to it, its nose went into the lantern as it turned). At the step's other end by the bamboo's pot, sat facing back along it, the
 * way there from the door's end: in off the front's line along the bed's end, round before the pot's front to before the steps' end, and up;
 * or straight in to there. Only the one of them away from the customers' way in and out (`st.doorWay`: the farther from it, before the
 * door's shut leaves; both, as far from either or none given): a cat from the other end comes along the front's line, across their way out
 * there, and in to it from there */
export function dryWays(st: CatStreet, sp: CatSteps, fr: CatFront): CatDry[] {
  const b = fr.board, L = fr.lantern, P = fr.pot, wz = fr.wall + WALL_OFF
  const take = (f: 1 | -1) => ({ x: (f === 1 ? sp.x[0] : sp.x[1]) + f * TAKE_IN, z: sp.foot + TAKE_OUT })
  const sit = (f: 1 | -1) => ({ x: (f === 1 ? sp.x[0] : sp.x[1]) + f * SIT_IN, z: sp.back + SIT_OFF })
  // (in past the cart: slanting in off the front's line, then round onto the building's foot (its arc's end on the foot's line, its start
  // where the slant meets it))
  const a = IN_SLANT, rise = IN_ROUND * (1 - Math.cos(a)), x0 = fr.from - IN_BACK
  const cx = x0 + (st.laneZ - wz - rise) / Math.tan(a) + IN_ROUND * Math.sin(a), n = Math.max(1, Math.round(a / IN_STEP))
  const bend = Array.from({ length: n + 1 }, (_, k) => {
    const t = a * (1 - k / n)
    return { x: cx - IN_ROUND * Math.sin(t), z: wz + IN_ROUND * (1 - Math.cos(t)) }
  })
  // (under the board, on its line through its middle half its turn round: in at its near mouth, out at its far one; out to it from the
  // building's foot, slanting out from short of it)
  const th = b.turn / 2, under = (t: number) => ({ x: b.x + t * Math.cos(th), z: b.z - t * Math.sin(th) })
  // (item 2032: round the scooter's tail, parked before it)
  const parked = fr.bike !== undefined, mouth = under(parked ? -BY_BIKE.in : -UNDER_IN), exit = under(UNDER_OUT)
  const outTo: CatPoint[] = parked ? [{ x: fr.bike! + BY_BIKE.out, z: wz }, { x: b.x + BY_BIKE.via.x, z: b.z + BY_BIKE.via.z }] : [{ x: mouth.x - (mouth.z - wz) * OUT_SLANT, z: wz }]
  const near: CatPoint[] = [{ x: x0, z: st.laneZ }, ...bend, ...outTo, mouth, exit,
    { x: L.x[0] + ROUND_ON, z: L.z[1] + LANTERN_OFF }, take(1)]
  // (down the bed's end, round toward the steps a quarter turn, on to where it springs)
  const px = P.x[1] - POT_IN, t1 = take(-1), arc = Array.from({ length: 7 }, (_, k) => {
    const t = (Math.PI / 2) * (k / 6)
    return { x: px - POT_ROUND + POT_ROUND * Math.cos(t), z: t1.z + POT_ROUND - POT_ROUND * Math.sin(t) }
  })
  const far: CatPoint[] = [{ x: px, z: st.laneZ }, ...arc, t1]
  const ways: CatDry[] = [{ face: 1, way: near, cut: [0, near.length - 4, near.length - 1], sit: sit(1), ...(parked && { slant: { at: near.length - 4, x: mouth.x - BY_BIKE.slant } }) },
    { face: -1, way: far, cut: [0, far.length - 1], sit: sit(-1) }]
  // (with item 1664, the door slid open on its other side and the customers up and down the steps' other half: the owner's ringed spot, the
  // upper step's end by the lantern, was the one before the shut leaves, clear of them; sat at the end they go up by, it'd be sent off
  // into the rain by every one that came)
  const way = st.doorWay
  if (way === undefined) return ways
  const off = (d: CatDry) => Math.abs(d.sit.x - way), most = Math.max(...ways.map(off))
  return ways.filter((d) => off(d) > most - 1e-6)
}
/** (item 1974) the menu board as it goes under it (dryWays' line under it, half its turn round) */
export function boardUnder(fr: CatFront): CatBoard {
  const b = fr.board, L = fr.lantern, th = b.turn / 2, under = (t: number) => ({ x: b.x + t * Math.cos(th), z: b.z - t * Math.sin(th) })
  return { mid: { x: b.x, z: b.z }, mouth: under(fr.bike === undefined ? -UNDER_IN : -BY_BIKE.in), exit: under(UNDER_OUT), yaw: Math.PI / 2 + th, back: th - Math.PI / 2,
    round: { x: b.x + BOARD_ROUND.x, z: b.z + BOARD_ROUND.z }, corner: { x: L.x[0] + ROUND_ON, z: L.z[1] + LANTERN_OFF } }
}
/** (item 1974) the dry spots under the menu board and the ways to them: in at its mouth toward the bins, from their end (dryWays' way to the step as far as that; or straight in to it
 * from the front's line), lain facing on toward the steps; and in at the other, from the front's line short of the stone lantern or from the steps, lain facing back */
export function boardWays(st: CatStreet, sp: CatSteps, fr: CatFront): CatDry[] {
  const B = boardUnder(fr), near = dryWays({ ...st, doorWay: undefined }, sp, fr)[0], m = near.cut[1], c = Math.sin(B.yaw), s = Math.cos(B.yaw)
  const sit = (f: 1 | -1) => ({ x: B.mid.x + f * BOARD_SIT * c, z: B.mid.z + f * BOARD_SIT * s })
  return [{ face: 1, way: near.way.slice(0, m + 1), cut: [0, m], sit: sit(1), board: true, yaw: B.yaw, slant: near.slant },
    { face: -1, way: [{ x: B.round.x, z: st.laneZ }, B.round, B.exit], cut: [0], sit: sit(-1), board: true, yaw: B.back }]
}
/** (item 1974) whether a cat's under the board there */
export function underBoard(st: CatStreet, p: CatPoint) {
  const B = st.board
  return !!B && nearestOn([B.mouth, B.exit], p).off < UNDER_NEAR
}
/** (item 1974) out from under the board from where it is, on the way it's facing (never turned round in there: its tail would sweep the feet): out at that mouth, clear of its foot,
 * onto the front's line and off by that side (0 the bins' end, 1 the door's) */
function boardOut(st: CatStreet, p: CatPoint, side: 0 | 1, yaw: number): CatWay {
  const B = st.board!, out = Math.sin(yaw) >= 0 ? [p, B.exit, B.round] : [p, B.mouth], last = out[out.length - 1]
  return joinWays(plain(out), plain(wayOut(st, { x: last.x, z: st.laneZ }, side)))
}
/** (item 1615) the way to a dry spot from where it leaves the front's line: over the ground to where it springs, the leap up onto the step,
 * along it to where it sits; its length to each of its points and to the spot (`sitAt`) */
function routeOf(sp: CatSteps, d: CatDry) {
  // (item 1974: under the board, no leap)
  if (d.board) { const pts = [...d.way, d.sit], cum = lengthsOf(pts); return { pts, cum, sitAt: cum[cum.length - 1], hops: [] as CatHop[], pivots: [] as CatPivot[], d } }
  const land = { x: d.sit.x - d.face * LAND_SHORT, z: d.sit.z }, n = d.way.length
  const pts = [...d.way, land, d.sit], cum = lengthsOf(pts)
  return { pts, cum, sitAt: cum[cum.length - 1], hops: [{ at: cum[n - 1], to: cum[n], y0: sp.ground, y1: sp.top[0] }], pivots: [] as CatPivot[], d }
}
type Route = ReturnType<typeof routeOf>
/** the point `d` along a way (its length to each of its points: `cum`) */
function pointOn(pts: readonly CatPoint[], cum: readonly number[], d: number): CatPoint {
  let i = 1
  while (i < pts.length - 1 && cum[i] < d) i++
  const l = cum[i] - cum[i - 1] || 1e-9, k = Math.min(1, Math.max(0, (d - cum[i - 1]) / l))
  return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k }
}
/** the stretch of a way from `d0` along it to `d1` (back along it if that's less), with the hops on it (back along it, each turned about: up
 * where it was down) */
function sliceWay(w: Route, d0: number, d1: number): CatWay {
  const { pts, cum } = w, fwd = d1 >= d0, out: CatPoint[] = [pointOn(pts, cum, d0)]
  const idx = pts.map((_, i) => i)
  for (const i of fwd ? idx : idx.reverse()) {
    if (fwd ? cum[i] > d0 + 1e-9 && cum[i] < d1 - 1e-9 : cum[i] < d0 - 1e-9 && cum[i] > d1 + 1e-9) out.push(pts[i])
  }
  out.push(pointOn(pts, cum, d1))
  const lo = Math.min(d0, d1), hi = Math.max(d0, d1)
  const hops = w.hops.filter((h) => h.at >= lo - 1e-6 && h.to <= hi + 1e-6)
    .map((h) => (fwd ? { at: h.at - d0, to: h.to - d0, y0: h.y0, y1: h.y1 } : { at: d0 - h.to, to: d0 - h.at, y0: h.y1, y1: h.y0 }))
  return { pts: dedupe(out), hops: fwd ? hops : hops.reverse(), pivots: [] }
}
/** where along a way a point is nearest it (its length from its start), and how far off it the point is */
function nearestOn(pts: readonly CatPoint[], p: CatPoint) {
  let at = 0, off = Infinity, d = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, L = Math.sqrt(l2)
    const k = l2 > 0 ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0
    const q = Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z)
    if (q < off) { off = q; at = d + L * k }
    d += L
  }
  return { at, off }
}
/** (item 1615) how far along the way to a dry spot (routeOf) a cat is on it, in from the curb (on the gravel along the building's foot or
 * round what stands there, up on the step: under its leap, where it springs from, or up on the step where it lands); null, it isn't on it */
function alongRoute(st: CatStreet, sp: CatSteps, R: Route, p: CatPoint) {
  if (p.z >= st.curbZ) return null
  const n = nearestOn(R.pts, p)
  if (n.off > ON_ROUTE) return null
  const h = R.hops.find((q) => n.at > q.at && n.at < q.to)
  return h ? (stepTop(sp, p.x, p.z) > -Infinity ? h.to : h.at) : n.at
}
/** (item 1615) the dry spot nearest a point along the front, and its way there */
function nearestDry(sp: CatSteps, dry: readonly CatDry[], p: CatPoint) {
  let best = dry[0]
  for (const d of dry) if (Math.abs(d.sit.x - p.x) < Math.abs(best.sit.x - p.x)) best = d
  return routeOf(sp, best)
}
/** (item 1615) the way to a dry spot on the steps from where it is: up on the step already (turned out to jump down off it when it came on to
 * rain again, or put down there), back to the nearer spot, turned back about its hind paws if it's at it, else along the step to it, to sit
 * facing on the way it went (never turned round up there); on the way to one, on along it there; on the gravel before the steps (come down
 * off them, and the rain on again as it went out), straight back to where it springs up at the nearer end; else onto the front's line and
 * along it to where it comes in to the way to one (whichever's least far that way, out in the open further for it than along the building's foot:
 * from the bins' end in past the recycling cart, along the building's foot; from in front of the steps or the lantern, straight in), in to
 * it and along it. Which way along the front it sits facing there (`face`, 1 toward the door's end); none, with no dry spot */
// (item 1974: `board`: to one under the menu board instead: from up on the steps, down off them (`yaw`: which way it's facing there) and, as from the ground before them, round the
// stone lantern's front and in at its near mouth; from elsewhere as to the step's. How it faces lain there, `yaw`)
export function wayToShelter(st: CatStreet, p: CatPoint, board = false, yaw?: number): Sheltered | null {
  const sp = st.steps, B = board && st.boards?.length ? st.board : undefined, dry = B ? st.boards! : st.dry
  if (!sp || !dry?.length) return null
  const lain = (d: CatDry) => (d.board ? { face: d.face, board: d.board, yaw: d.yaw } : { face: d.face })
  const up = stepTop(sp, p.x, p.z) > -Infinity
  if (B) {
    if (up || (p.z < st.curbZ && p.x > B.corner.x)) {
      const f = yaw === undefined ? 1 : Math.sin(yaw) >= 0 ? 1 : -1, d = dry[1]
      return { ...joinWays(up ? dropOff(sp, p, hindOf(p, yaw ?? shelterYaw(f)), f) : plain([p]), plain([B.corner, B.round, B.exit, d.sit])), ...lain(d) }
    }
  } else if (up) {
    const d = nearestDry(sp, dry, p).d, hind = hindOf(d.sit, shelterYaw(d.face)), pts = dedupe([p, d.sit]), l = wayLen(pts)
    if (Math.hypot(p.x - hind.x, p.z - hind.z) < 1.5 * PIVOT_BACK) return { pts, hops: [], pivots: l > 0 ? [{ at: 0, to: l, hind }] : [], face: d.face }
    return { ...plain(pts), face: d.sit.x >= p.x ? 1 : -1 }
  }
  const routes = dry.map((d) => routeOf(sp, d))
  for (const R of routes) {
    const on = alongRoute(st, sp, R, p)
    if (on !== null) return { ...joinWays(plain([p]), sliceWay(R, on, R.sitAt)), ...lain(R.d) }
  }
  if (!B && p.z < st.curbZ && p.z >= sp.foot && p.x >= sp.x[0] && p.x <= sp.x[1]) {
    const R = nearestDry(sp, dry, p)
    return { ...joinWays(plain([p]), sliceWay(R, R.cum[R.d.way.length - 1], R.sitAt)), face: R.d.face }
  }
  const front = toFront(st, p), q = front[front.length - 1]
  let best: { R: Route; i: number } | null = null, far = Infinity
  for (const R of routes) for (const i of R.d.cut) {
    const c = R.pts[i], len = OPEN_COST * (wayLen(front) + Math.abs(q.x - c.x) + Math.abs(st.laneZ - c.z)) + R.sitAt - R.cum[i]
    if (len < far) { far = len; best = { R, i } }
  }
  const { R, i } = best!, c = R.pts[i]
  return { ...joinWays(plain([...front, { x: R.d.slant?.at === i ? R.d.slant.x : c.x, z: st.laneZ }]), sliceWay(R, R.cum[i], R.sitAt)), ...lain(R.d) }
}
/** (item 1615) a way to a dry spot, and which way it's facing there; (item 1974) under the menu board, how (`yaw`) */
export type Sheltered = CatWay & { face: 1 | -1; board?: true; yaw?: number }
/** (item 1974) as far as the gravel of downOff's */
function dropOff(sp: CatSteps, p: CatPoint, hind: CatPoint, face: 1 | -1): CatWay {
  const drop = { x: hind.x + PIVOT_BACK * face * Math.sin(OUT_TURN), z: hind.z + PIVOT_BACK * Math.cos(OUT_TURN) }
  const pts = [p, drop, { x: drop.x, z: sp.foot + DOWN_OUT }], cum = lengthsOf(pts)
  return { pts, hops: [{ at: cum[1], to: cum[2], y0: sp.top[0], y1: sp.ground }], pivots: [{ at: 0, to: cum[1], hind }] }
}
/** (item 1615) down off the upper step from `p` on it, its front turned out toward its edge about its hind paws (`hind`) to OUT_TURN round
 * from straight out toward the way it's facing along it (`face`): straight out onto the gravel in a leap and out onto the front's line,
 * round that side's corner and out */
function downOff(st: CatStreet, sp: CatSteps, p: CatPoint, hind: CatPoint, face: 1 | -1, side: 0 | 1): CatWay {
  const w = dropOff(sp, p, hind, face)
  return joinWays(w, plain(wayOut(st, w.pts[2], side)))
}
/** where its hind paws are, up on the step at `p` facing `yaw` (PIVOT_BACK behind it) */
const hindOf = (p: CatPoint, yaw: number): CatPoint => ({ x: p.x - PIVOT_BACK * Math.sin(yaw), z: p.z - PIVOT_BACK * Math.cos(yaw) })
/** (item 1615) the way out from a dry spot, the rain over or had enough of it (`face`: which spot, as it sits facing there; or from where it
 * is up on the step, `p`, facing `yaw`): its front turned out toward the step's edge (never turned round up there: the step's too narrow,
 * its rump would swing into the riser), down onto the gravel in a leap, out onto the front's line and on along it the way it sat facing,
 * round that end's corner and out along its strip */
export function wayFromShelter(st: CatStreet, face: 1 | -1, p?: CatPoint, yaw?: number): CatWay {
  // (item 1974: from under the menu board, on out the way it's facing)
  if (p && underBoard(st, p)) { const y = yaw ?? (face === 1 ? st.board!.yaw : st.board!.back); return boardOut(st, p, Math.sin(y) >= 0 ? 1 : 0, y) }
  const sp = st.steps, at = p ?? st.dry?.find((q) => q.face === face)?.sit
  if (!sp || !at || stepTop(sp, at.x, at.z) === -Infinity) return plain([])
  const y = yaw ?? shelterYaw(face), f = Math.sin(y) >= 0 ? 1 : -1
  return downOff(st, sp, at, hindOf(at, y), f, f === 1 ? 1 : 0)
}
/** (item 1615) the way off the street by a side (0 the bins' end, 1 the door's) from where it is (someone come too close, or in its way too
 * long): up on the step, down off it from where it is (its yaw there, `yaw`, which way along it it's facing; without, as at the nearer
 * dry spot) and along the front's line; on its way to a dry spot over the ground, back or on along it to the nearest point it can go out
 * from straight to the front's line (not out from under the menu board), and out; else as wayOut */
export function wayOff(st: CatStreet, p: CatPoint, side: 0 | 1, yaw?: number): CatWay {
  const sp = st.steps
  // (item 1974: out from under the menu board, on the way it's facing)
  if (underBoard(st, p)) return boardOut(st, p, side, yaw ?? (side === 1 ? st.board!.yaw : st.board!.back))
  if (sp && st.dry?.length) {
    if (stepTop(sp, p.x, p.z) > -Infinity) {
      const f = yaw === undefined ? nearestDry(sp, st.dry, p).d.face : Math.sin(yaw) >= 0 ? 1 : -1
      return downOff(st, sp, p, hindOf(p, yaw ?? shelterYaw(f)), f, side)
    }
    for (const d of st.dry) {
      const R = routeOf(sp, d), on = alongRoute(st, sp, R, p)
      if (on === null || on > R.hops[0].at + 1e-6) continue
      let best = R.d.cut[0], far = Infinity
      for (const i of R.d.cut) if (Math.abs(R.cum[i] - on) < far) { far = Math.abs(R.cum[i] - on); best = i }
      return joinWays(plain([p]), sliceWay(R, on, R.cum[best]), plain(wayOut(st, R.pts[best], side)))
    }
  }
  return plain(wayOut(st, p, side))
}
/** (item 1281) caught out in the rain where it is: off to the nearest cover, by how far it has to go to be out of it: up on the steps under
 * the eave (item 1615: a dry spot there), or round one corner or the other and away (OUT_OF_RAIN along its strip: out of the rain, on its
 * way home): its way there (and the hops on it), whether it's under the eave at the end of it, and which way along the front it's facing
 * there */
// (item 1974: `board`: the menu board its cover there, in place of the steps)
export function rainCover(st: CatStreet, p: CatPoint, yaw?: number, board = false): Sheltered & { under: boolean } {
  const eave = wayToShelter(st, p, board, yaw)
  let best: (Sheltered & { under: boolean }) | null = eave ? { ...eave, under: true } : null
  let far = eave ? wayLen(eave.pts) : Infinity
  for (const side of [0, 1] as const) {
    const w = wayOff(st, p, side, yaw), len = lenToBack(st, w.pts, st.laneZ - st.round - OUT_OF_RAIN)
    if (len < far) { best = { ...w, under: false, face: side === 1 ? 1 : -1 }; far = len }
  }
  return best!
}
/** (item 1281) one that comes by while it's raining: which cat, where it comes in and goes out (as any visit), no stops on the way: in along
 * its side strip and on along the front, straight to a dry spot (item 1615: the one at the steps' end away from the customers' way, along
 * the building's foot from its own end of the front; from the other end, along the front's line across their way and in from there); with
 * none, on past and out, or back; its way (and the hops on it), whether it's to a dry spot, and which way it sits facing there */
// (item 1974: `board`: to under the menu board)
export function planRainVisit(rnd: () => number, st: CatStreet, board = false): Sheltered & { v: CatVisit; under: boolean } {
  const { coat, from, to } = planCatVisit(rnd, st)
  const k = from === 0 ? 1 : -1
  const v: CatVisit = { coat, from, to, stops: [], turn: to === from ? st.sideX[from] + k * (st.round + 0.6) : null }
  const inWay = sideWay(st, from, false), eave = wayToShelter(st, inWay[inWay.length - 1], board)
  if (eave) return { v, ...joinWays(plain(inWay), eave), under: true, face: eave.face, board: eave.board, yaw: eave.yaw }
  return { v, pts: catWay(v, st).pts, hops: [], pivots: [], under: false, face: to === 1 ? 1 : -1 }
}

// ---- (item 1615) a hop up or down a step

/** (item 1615) up a step: gathered to spring (s: longer the higher it goes, quicker hurrying through the rain), its top this far over the step
 * it lands on, its progress along through it u^HOP_UP_P (up near straight close before the step, and over onto it at the top: its forepaws
 * clear of the step's edge till they're over it, tests/bdd/stray-cats), its front thrown up as it springs (HOP_TILT) and level again as it
 * comes over. Down: a look down off the edge first (none hurrying), its top a little over where it springs from, out over the edge quickest
 * at first, its front down. Landed, its legs giving under it a moment (HOP_LAND, s) */
export const HOP_GATHER = { up: 0.18, upHurry: 0.08, perUp: 0.8, down: 0.32, downHurry: 0.04 }
export const HOP_OVER = { up: 0.04, down: 0.02 }, HOP_UP_P = 2.2, HOP_DOWN_P = 1.8, HOP_TILT = { up: 0.6, down: 0.45 }, HOP_LAND = 0.2
/** how long it's gathered before it springs (s) */
export const hopGather = (h: CatHop, hurry: boolean) =>
  h.y1 > h.y0 ? (hurry ? HOP_GATHER.upHurry : HOP_GATHER.up) + HOP_GATHER.perUp * (h.y1 - h.y0) : hurry ? HOP_GATHER.downHurry : HOP_GATHER.down
/** its leap (catPlay's catLeap: how quick it's off and how long it's in the air), along its way from where it springs to where it lands */
export const hopLeap = (h: CatHop): Leap => catLeap(h.at, h.y0, h.to, h.y1, h.y1 > h.y0 ? HOP_OVER.up : HOP_OVER.down)
const smooth01 = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c) }
/** `t` (s) into a hop's leap: how far along its way it is (`s`), its lowest point's height (`y`), its pitch (`th`, + its front up) and how
 * far through it (`u`) */
export function hopAt(l: Leap, t: number) {
  const tt = Math.min(l.T, Math.max(0, t)), u = tt / l.T
  const y = l.y0 + l.v0 * tt - (LEAP_G * tt * tt) / 2
  const k = l.up ? Math.pow(u, HOP_UP_P) : 1 - Math.pow(1 - u, HOP_DOWN_P)
  const th = l.up ? HOP_TILT.up * (u < 0.15 ? smooth01(u / 0.15) : 1 - smooth01((u - 0.15) / 0.65)) : -HOP_TILT.down * smooth01(u / 0.45)
  return { s: l.z0 + (l.z1 - l.z0) * k, y, th, u }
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
