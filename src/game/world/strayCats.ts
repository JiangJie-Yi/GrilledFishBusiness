/**
 * Stray cats (item 1192, the owner's 「外面偶爾會有野貓經過」): now and then one of the neighbourhood's cats comes by on the street before the
 * shop, along the strip of earth past the gravel bed's curb: in round the building's corner from along its side, along the front, and on
 * round the other corner, or back the way it came. It stops now and then: to sniff at the bins (the rubbish's smell), to sit by the door
 * and look in (the grilled fish), to groom, or just to look round. Never into the shop nor onto its gravel; someone in its way (a customer
 * crossing to the door, the stock keeper out to the bins) it waits for, and one coming close sends it trotting off. Pure: when the next
 * one comes (catGap), its visit (planCatVisit), the way it walks (catWay) and whether it goes on, waits or runs (catYield).
 */
import { skyAt } from './clock'
import { BEG_WAIT, begSpot } from './catFeed'

export type CatCoat = 'chatora' | 'kijitora' | 'mike' | 'hachiware'
/** the neighbourhood's cats by their coats: a ginger tabby, a brown tabby, a calico and a black-and-white */
export const CAT_COATS: readonly CatCoat[] = ['chatora', 'kijitora', 'mike', 'hachiware']
/** (item 1204: 'beg', sat by the door calling to be fed: game/world/catFeed; item 1208: 'fight', its place facing off with another, and 'glare',
 * where it stands glaring after the one it's chased off: game/world/catFight) */
export type CatStopKind = 'sniff' | 'sit' | 'groom' | 'look' | 'beg' | 'fight' | 'glare'

/**
 * The street before the shop as a cat walks it (the floor's frame: x along the front, toward the door; z out to the street): the line along
 * the front's strip of earth (`laneZ`), the curb's outer edge before it (`curbZ`: nothing past it toward the shop), the lines along the two
 * side strips (`sideX`, past the building's ends) and how far back along them one comes in from (`backZ`), how round it takes the corners
 * (`round`); the door's way across the strip (`door`, where people cross); the dumpster's stretch along the front (`bins`) and where a cat
 * stands to sniff at it (`sniffZ`: its nose at the dumpster's front, its feet on the earth past the curb)
 */
export type CatStreet = { laneZ: number; curbZ: number; sideX: [number, number]; backZ: number; round: number; door: [number, number]
  bins: [number, number]; sniffZ: number }
/** a stop on its way: what it does, where along the front (x), for how long (s of the game's pace) */
export type CatStop = { kind: CatStopKind; x: number; secs: number }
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

/** how long each stop lasts (s, at least and at most), and how far from the door's way a cat sits or grooms (clear of who comes and goes) */
const STOP_SECS: Record<CatStopKind, [number, number]> = { sniff: [3, 6], sit: [6, 10], groom: [6, 10], look: [1.5, 3], beg: [BEG_WAIT, BEG_WAIT],
  fight: [0, 0], glare: [0, 0] }
export const DOOR_CLEAR = 0.38
const pick = <T,>(rnd: () => number, xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]
const span = (rnd: () => number, [a, b]: [number, number]) => a + rnd() * (b - a)

/** a cat's visit: which of them, where it comes in and goes out (most pass on by; some turn back), and up to two stops along the front; (item
 * 1204) come to be fed (`beg`), its one stop by the door on its own side, sat calling there (game/world/catFeed's begSpot), and back the way
 * it came or on past the door's way once it's eaten */
export function planCatVisit(rnd: () => number, st: CatStreet, beg = false): CatVisit {
  const coat = pick(rnd, CAT_COATS)
  const from: 0 | 1 = rnd() < 0.62 ? 0 : 1
  const to: 0 | 1 = rnd() < 0.7 ? (from === 0 ? 1 : 0) : from
  if (beg) {
    const x = begSpot(st.door, st.laneZ, from, rnd(), [st.sideX[0] + st.round + 0.1, st.sideX[1] - st.round - 0.1]).cat.x
    return { coat, from, to, stops: [{ kind: 'beg', x, secs: BEG_WAIT }], turn: to === from ? x : null, beg: true }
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
  if (inReach(binsX) && rnd() < 0.55) stops.push({ kind: 'sniff', x: binsX, secs: span(rnd, STOP_SECS.sniff) })
  const doorX = from === 0 ? d0 - DOOR_CLEAR - rnd() * 0.15 : d1 + DOOR_CLEAR + rnd() * 0.15
  if (inReach(doorX) && rnd() < 0.5) stops.push({ kind: 'sit', x: doorX, secs: span(rnd, STOP_SECS.sit) })
  if (stops.length < 2) {
    const kind: CatStopKind = rnd() < 0.45 ? 'groom' : 'look'
    if (rnd() < (kind === 'groom' ? 0.3 : 0.45)) {
      let x = reach[0] + 0.3 + rnd() * Math.max(0, reach[1] - reach[0] - 0.6)
      // (clear of the door's way)
      if (x > d0 - DOOR_CLEAR && x < d1 + DOOR_CLEAR) x = x - d0 < d1 - x ? d0 - DOOR_CLEAR : d1 + DOOR_CLEAR
      if (inReach(x)) stops.push({ kind, x, secs: span(rnd, STOP_SECS[kind]) })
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
    if (s.kind === 'sniff') {
      // (in toward the dumpster, its nose at its front, and back out to the line after)
      pts.push({ x: s.x - (v.from === 0 ? 0.12 : -0.12), z: st.laneZ }, { x: s.x, z: st.sniffZ })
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
/** what a cat does about the people near it (each where they stand, the floor's frame): runs from one too close, waits for one in its way
 * ahead (`dir` its heading, of length one), else goes on */
export function catYield(cat: CatPoint, dir: CatPoint, people: readonly CatPoint[]): 'go' | 'wait' | 'run' {
  let wait = false
  for (const p of people) {
    const dx = p.x - cat.x, dz = p.z - cat.z
    if (Math.hypot(dx, dz) < RUN_NEAR) return 'run'
    const along = dx * dir.x + dz * dir.z, across = Math.abs(dx * dir.z - dz * dir.x)
    if (along > 0 && along < WAIT_AHEAD && across < WAIT_SIDE) wait = true
  }
  return wait ? 'wait' : 'go'
}
