/**
 * The cat that lives behind the shop (item 2010, the owner's 「貓咪不會從側邊出現或消失，然後因為垃圾桶移到後方，所以有6成比例的活動地點都在後院，有時候會翻找廚餘桶，
 * 並窩在紙箱內or紙箱回收區。」): out all day and night, one thing after another in the yard (YARD_PART of its time: tallyOn, goesOut): asleep on the flat cardboard, in the
 * box at play (game/world/catBox), rummaging in the food drum from the stack beside it, sat on the low wall or the dumpster's lids, a sniff at the bins,
 * before the back door's steps, about the slab; and in between a walk round the house along its side to the front, what it does there as ever
 * (game/world/strayCats: a sit by the door, come to be fed), and back round it. Never faded in or out, nor come from or gone to anywhere: the big carton on its side
 * among the cardboard, its lid hung over its mouth, is the one place it's out of sight, shut in it (denFlap), and only there is it put away or another of
 * the four let out in its place (or the two that are to fight, one after the other: game/world/catFight).
 *
 * Everything here's in the yard's street's frame (game/world/yardCats: the floor's turned half round, x along the back, z out from the house to the lane), the strips
 * by the building's two sides carried on in it round to where a visit to the front begins (`front`). Pure.
 */
import type { Rect } from './groundLayout'
import { BOX_SPOT } from './catBox'
import { PERCH, perchSpots } from './catPlay'
import { PAPER, PAPER_PUT, SLAB_Y, YARD_WALL, movedPaper, paperRects, roofOver, type PaperMove, type YardPlan } from './yard'
import { RUN_NEAR, STOP_SECS, THIRD, WAIT_AHEAD, WAIT_SIDE, shelterYaw, stopReach, type CatHop, type CatPoint, type CatStopKind } from './strayCats'
import { NOSE_OUT, type YardNose, type YardStreet } from './yardCats'

// ---- what it does, and for how long

/** where it can be off to: shut in the big carton, in the box, asleep on the stack, at the food drum from the stack, sat under the roof, a sniff at the drum or at the
 * other bins, up on the dumpster's lids, on the low wall, before the back door's steps, about the slab; round to the front */
export type HomePlace = 'den' | 'box' | 'pile' | 'rummage' | 'under' | 'drum' | 'bins' | 'lids' | 'wall' | 'steps' | 'slab' | 'front'
/** the ones the roof keeps dry (the only ones in the rain) */
export const DRY: readonly HomePlace[] = ['den', 'box', 'pile', 'rummage', 'under']
export const dryPlace = (p: HomePlace) => DRY.includes(p)
/** how long at each (s of the game's pace; the box's its own: catBox's boxStay; the rummage's its beats': RUM_S) */
export const HOME_SECS: Record<Exclude<HomePlace, 'box' | 'rummage' | 'slab' | 'front'>, readonly [number, number]> = {
  den: [1.2, 1.2], pile: [35, 95], under: [14, 30], drum: [4, 7], bins: [3, 6], lids: [14, 28], wall: [16, 36], steps: [8, 16],
}
/** how much it likes each by day (asleep the most of it) and after dark (up and about), and how long till it's back at one it's been at (s) */
const LIKES: Record<'day' | 'night', Record<Exclude<HomePlace, 'front'>, number>> = {
  day: { den: 1.9, box: 2.4, pile: 4, rummage: 0.8, under: 0.8, drum: 0.5, bins: 0.3, lids: 1.2, wall: 1.3, steps: 0.4, slab: 1 },
  night: { den: 1.9, box: 1.8, pile: 1.8, rummage: 1.7, under: 0.5, drum: 0.9, bins: 0.6, lids: 1.4, wall: 1.7, steps: 1.3, slab: 1.6 },
}
export const REST: Record<Exclude<HomePlace, 'front'>, number> = { den: 200, box: 120, pile: 45, rummage: 200, under: 60, drum: 90, bins: 120, lids: 120, wall: 90, steps: 120, slab: 25 }
/** what it goes by: by day or not, raining, the last place it was, how long since it was at each (s; none: not yet), whether each can be done now (someone by it, a lid
 * up, the box not to be gone to), whether it's wanted in the carton (two are to fight) */
export type HomeNow = { day: boolean; wet: boolean; last: HomePlace | null; since: (p: HomePlace) => number; ok: (p: HomePlace) => boolean; den?: boolean }
export function nextHome(rnd: () => number, n: HomeNow): Exclude<HomePlace, 'front'> {
  if (n.den && n.ok('den')) return 'den'
  const like = LIKES[n.day ? 'day' : 'night'], all = (Object.keys(like) as Exclude<HomePlace, 'front'>[]).filter((p) => p !== n.last && n.ok(p) && (!n.wet || dryPlace(p)))
  const due = all.filter((p) => n.since(p) >= REST[p])
  const from = due.length ? due : all
  if (!from.length) return n.wet ? 'under' : 'slab'
  let r = rnd() * from.reduce((s, p) => s + like[p], 0)
  for (const p of from) { r -= like[p]; if (r < 0) return p }
  return from[from.length - 1]
}

/** how much of its time it's in the yard (the owner's 「有6成比例的活動地點都在後院」) */
export const YARD_PART = 0.6
/** how long it's been in the yard and out of it (s), the older of it forgotten past a day's worth */
export type HomeTally = { yard: number; away: number }
const TALLY_S = 1440
export function tallyOn(t: HomeTally, yard: boolean, s: number) {
  if (yard) t.yard += s; else t.away += s
  const all = t.yard + t.away
  if (all > TALLY_S) { t.yard *= TALLY_S / all; t.away *= TALLY_S / all }
}
/** whether it's off round to the front now it's done with what it was at: once the yard's had its share and a little over (it's down to the share as it comes back);
 * sooner with the owner free to feed it; in the rain only once the yard's had much more than it (a dash round to the steps' eave or the menu board); never
 * straight after the last (`since`, s) */
export const GO_AT = { usual: 0.61, fed: 0.58, wet: 0.8 } as const, TRIP_REST = 50
export function goesOut(t: HomeTally, o: { wet: boolean; free: boolean; since: number }) {
  return o.since >= TRIP_REST && t.yard >= (o.wet ? GO_AT.wet : o.free ? GO_AT.fed : GO_AT.usual) * (t.yard + t.away)
}
/** which side of the house it goes round by (0 the yard's street's own first, the door's end of the front: the shorter way to the door): mostly that */
export const tripSide = (rnd: () => number): 0 | 1 => (rnd() < 0.68 ? 0 : 1)

/** in the carton, out of sight: how long (the game's minutes) before it, or another, is out again; how many times it's another */
export const DEN_REST: readonly [number, number] = [5, 14]
export const DEN_SWAP = 0.75
/** (in the yard, seen from anywhere) the one place it may be put away in, or a coat put on in */
export const hides = (p: HomePlace) => p === 'den'

// ---- where each is, and its ways there

/** the yard as it lives in it: the lane's line and the two sides', how round it takes their corners, how far round along them a visit to the front begins; the big carton (its
 * mouth, how far in it lies), the box, the stack (its top's height, where it springs up to it from and lands, where it sleeps), the drum's middle and its rim on the stack's side, the
 * wall (its line, its top, its runs), dry spots under the roof, the bins it sniffs at, the lids' spots, the steps' stretch, the slab's height; what's under the roof; which of the
 * cardboard it can get to where it stands now (`there`: the carton, the stack, the stack beside the drum) */
export type HomeMap = {
  there: { den: boolean; pile: boolean; drum: boolean }
  lane: number; round: number; sides: readonly [number, number]; front: number; slab: number; roof: Rect
  den: { x: number; mouth: number; deep: number }; box: number; drum: CatPoint
  pile: { x: readonly [number, number]; z: readonly [number, number]; top: number; off: number; on: number; nest: CatPoint }; rim: CatPoint
  wall: { z: number; top: number; x: readonly (readonly [number, number])[] }; under: readonly CatPoint[]; noses: readonly YardNose[]; lids: readonly number[]; lidZ: number; steps: readonly [number, number]
}
/** how far before the edge it springs from, up onto the stack and off it; how far in it lands; how far in from the edge it walks to jump down */
const SPRING = 0.17, LAND_IN = 0.1, TAKE_OFF = 0.07
/** its body's middle this far short of the drum's rim as it's up at it, its forepaws on it (guestbar/strayCat's boxPerch: 0.115 from the box's front) */
export const RIM_REACH = 0.118
/** how square the cardboard's still to stand for it to live in it, moved in the shop's editor (radians; its size; off the slab); how far before the carton's mouth it turns in to it;
 * how far from the plan's place the stack may be for the drum's rim to be in reach of it */
const SQUARE = { turn: 0.05, size: 0.03, up: 0.03 } as const, TURN_IN = 0.2, BY_DRUM = 0.04
/** `st` the yard's street with the cardboard stood as `by` has it (null: there's none): its home goes with it, as far as it can get to it: stood square on the slab with its front to
 * the lane, short of it, and nothing between */
export function homeMap(p: YardPlan, st: YardStreet, front: number, by: PaperMove | null = PAPER_PUT): HomeMap {
  const R = paperRects(p), put = by ?? PAPER_PUT, pile = movedPaper(p, R.pile, put), den = movedPaper(p, R.den, put), D = p.boxes.drum, C = p.boxes.cart, r = roofOver(p), mouth = -den[1]
  const z = [-pile[1] - (PAPER.pile.z[1] - PAPER.pile.z[0]), -pile[1]] as const, x = [-pile[2], -pile[0]] as const, mid = (x[0] + x[1]) / 2
  // (the drum's round, its rim's middle over its box's: its box is out to its bails across, to its pedal before and its lid's loop behind)
  const cx = -(D[0] + D[2]) / 2, rimR = 0.157, nz = -(D[1] + D[3]) / 2 + 0.018
  // (in from the lane to `to`, and clear on as far as `edge`)
  const square = !!by && Math.abs(by.turn) < SQUARE.turn && Math.abs(by.size - 1) < SQUARE.size && Math.abs(by.up) < SQUARE.up, denX = -(den[0] + den[2]) / 2
  const reached = (at: number, to: number, edge: number) => {
    if (!square || to > st.laneZ || at < st.sideX[0] + st.round + CUT || at > st.sideX[1] - st.round - CUT) return false
    for (let q = st.laneZ; q > edge; q -= 0.04) for (const o of [-0.06, 0, 0.06]) if (!st.walkable(at + o, q)) return false
    return true
  }
  const onPile = reached(mid, z[1] + SPRING, z[1] + 0.05)
  const under = [{ x: -(R.pile[0] + R.pile[2]) / 2, z: -r[1] - 0.13 }, { x: -(C[0] + C[2]) / 2 - 0.2, z: -r[1] - 0.14 }, { x: -(C[0] + C[2]) / 2 + 0.25, z: -r[1] - 0.14 }], open = under.filter((u) => st.walkable(u.x, u.z))
  return {
    there: { den: reached(denX, mouth + TURN_IN, mouth + 0.05), pile: onPile, drum: onPile && Math.abs(put.x) < BY_DRUM && Math.abs(put.z) < BY_DRUM },
    lane: st.laneZ, round: st.round, sides: st.sideX, front, slab: SLAB_Y, roof: [-r[2], -r[3], -r[0], -r[1]],
    den: { x: denX, mouth, deep: mouth - 0.278 }, box: -(p.paper.x[0] + PAPER.box[0]), drum: { x: cx, z: nz - 0.018 },
    pile: { x, z, top: SLAB_Y + PAPER.pile.top, off: z[1] + SPRING, on: z[1] - LAND_IN, nest: { x: mid, z: z[1] - 0.17 } },
    rim: { x: cx - Math.sqrt(rimR * rimR - 0.018 * 0.018), z: nz },
    wall: { z: -(p.wall.z[0] + p.wall.z[1]) / 2, top: SLAB_Y + YARD_WALL.high, x: p.wall.runs.map(([a, b]) => [-b, -a] as const) },
    under: open.length ? open : under,
    noses: st.noses, lids: st.lid ? perchSpots(st.lid) : [], lidZ: st.lid ? st.lid.front + PERCH.from : st.laneZ, steps: st.door,
  }
}
/** under the roof over the recycling (in from its edges by the drops off them) */
export const underRoof = (m: HomeMap, x: number, z: number) => x > m.roof[0] + 0.05 && x < m.roof[2] - 0.05 && z > m.roof[1] && z < m.roof[3] - 0.05
/** whether it's in the dry at a place: the stack only while it stands under the roof */
export const dryAt = (m: HomeMap, p: HomePlace) => dryPlace(p) && (p !== 'pile' || underRoof(m, m.pile.nest.x, m.pile.nest.z))
/** in the yard at all: past the house's back line (what's tallied) */
export const inTheYard = (st: YardStreet, z: number) => z > (st.front ?? 0)

/** what it's off to: the place, where it'll be, what it does there and for how long (s), which way along the back it's to face there (none: as it comes); round to the front,
 * which side by */
export type Errand = { place: HomePlace; x: number; z: number; kind: CatStopKind; secs: number; side?: 0 | 1 }
const span = (rnd: () => number, [a, b]: readonly [number, number]) => a + rnd() * (b - a)
const pick = <T,>(rnd: () => number, xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]
/** the slab's stretches to play, roll, groom or look about on: along the lane between the dumpster and the building's far corner, before the wall */
export function errandTo(rnd: () => number, m: HomeMap, place: HomePlace, side: 0 | 1 = 0): Errand {
  const at = (x: number, z: number, kind: CatStopKind, secs: number): Errand => ({ place, x, z, kind, secs, side: place === 'front' ? side : undefined })
  switch (place) {
    case 'front': return at(m.sides[side], m.front, 'look', 0)
    case 'den': return at(m.den.x, m.den.deep, 'den', span(rnd, HOME_SECS.den))
    case 'box': return at(m.box + BOX_SPOT.sniff.x, m.lane, 'look', 0)
    case 'pile': return at(m.pile.nest.x + (rnd() - 0.5) * 0.06, m.pile.nest.z, 'nap', span(rnd, HOME_SECS.pile))
    case 'rummage': return at(m.rim.x - RIM_REACH - RUM.step, m.rim.z, 'rummage', rumLen)
    case 'under': { const u = pick(rnd, m.under); return at(u.x, u.z, 'watch', span(rnd, HOME_SECS.under)) }
    case 'drum': case 'bins': {
      const n = place === 'drum' ? m.noses[0] : pick(rnd, m.noses.slice(1))
      return at(span(rnd, n.x), n.front + NOSE_OUT, 'sniff', span(rnd, HOME_SECS[place]))
    }
    case 'lids': return m.lids.length ? at(pick(rnd, m.lids), m.lidZ, 'perch', span(rnd, HOME_SECS.lids)) : at(m.box, m.lane, 'look', 2)
    case 'wall': return at(span(rnd, [-0.9, 1.1]), m.wall.z, 'watch', span(rnd, HOME_SECS.wall))
    case 'steps': return at(m.steps[0] + (0.25 + 0.5 * rnd()) * (m.steps[1] - m.steps[0]), m.lane, 'sit', span(rnd, HOME_SECS.steps))
    default: {
      const r = rnd(), kind: CatStopKind = r < THIRD.groom ? 'groom' : r < THIRD.look ? 'look' : r < THIRD.play ? 'play' : 'roll'
      const [lo, hi] = stopReach(kind, 0), reach = Math.max(lo, hi)
      return at(span(rnd, [m.sides[0] + m.round + 0.25 + reach, m.steps[0] - 0.45 - reach]), m.lane, kind, span(rnd, STOP_SECS[kind]))
    }
  }
}

/** where it is: on the ground, up on the stack or on the wall, or in the carton; which way along the back it's facing (up on the wall it goes on that way) */
export type HomeAt = CatPoint & { on: 'ground' | 'pile' | 'wall' | 'den'; face?: 1 | -1 }
/** what it's on there */
export function homeOn(m: HomeMap, x: number, z: number): HomeAt['on'] {
  if (m.there.den && Math.abs(x - m.den.x) < 0.2 && z < m.den.mouth) return 'den'
  if (m.there.pile && x > m.pile.x[0] - TOP_OVER && x < m.pile.x[1] + TOP_OVER && z > m.pile.z[0] && z < m.pile.z[1]) return 'pile'
  return Math.abs(z - m.wall.z) < 0.06 && m.wall.x.some(([a, b]) => x > a && x < b) ? 'wall' : 'ground'
}
/** how far over the stack's edges its top's taken to go on (its hind paws right on the edge as it's up at the drum's rim) */
export const TOP_OVER = 0.045
/** the ground's height with the stack's top and the wall's (none: neither) */
export function homeTop(m: HomeMap, x: number, z: number): number | null {
  const on = homeOn(m, x, z)
  return on === 'pile' ? m.pile.top : on === 'wall' ? m.wall.top : null
}

/** its way from where it is to there, its hops on it (up onto the stack or the wall, down off them), where along it it stops (none: its end) and the stretches it goes at a
 * trot (the house's long sides: nothing there for it), in lengths along it */
export type HomeWay = { pts: CatPoint[]; hops: CatHop[]; stop: number; jogs: [number, number][] }
/** how far along the lane from a place it turns off it to it; how near a side's strip it is to be on it; how far along the strips past the lane's corner it starts to trot */
const CUT = 0.13, ON_SIDE = 0.45, JOG_FROM = 0.5
/** how far along the lane it comes at the box from, to turn off to it (catBox's boxTurnOff): right by it, a few steps off along the lane first */
const BOX_RUN = 0.5
export function homeWay(m: HomeMap, from: HomeAt, to: Errand): HomeWay {
  const pts: CatPoint[] = [{ x: from.x, z: from.z }], hops: CatHop[] = [], jogs: [number, number][] = []
  let len = 0
  const end = () => pts[pts.length - 1]
  const go = (x: number, z: number) => { const l = end(), d = Math.hypot(x - l.x, z - l.z); if (d > 1e-4) { pts.push({ x, z }); len += d } }
  const hop = (x: number, z: number, y0: number, y1: number) => { const at = len; go(x, z); hops.push({ at, to: len, y0, y1 }) }
  const jog = (x: number, z: number) => { const a = len; go(x, z); if (len - a > 1.5) jogs.push([a + 0.25, len - 0.25]) }
  const sideOf = (p: CatPoint): 0 | 1 | null => (p.z >= m.lane - m.round - 0.02 ? null : Math.abs(p.x - m.sides[0]) < ON_SIDE ? 0 : Math.abs(p.x - m.sides[1]) < ON_SIDE ? 1 : null)
  const corner = (s: 0 | 1, out: boolean) => {
    const k = s === 0 ? 1 : -1, arc: CatPoint[] = []
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * (Math.PI / 2); arc.push({ x: m.sides[s] + k * m.round * (1 - Math.cos(a)), z: m.lane - m.round + m.round * Math.sin(a) }) }
    for (const q of out ? arc.reverse() : arc) go(q.x, q.z)
  }
  const top = to.place === 'pile' || to.place === 'rummage'
  const goal = to.place === 'front' ? { x: m.sides[to.side ?? 0], z: m.lane } : to
  // ---- off where it is, to the lane
  if (from.on === 'pile' && top) { if (to.place === 'rummage') go(m.pile.x[1] - 0.09, to.z); go(to.x, to.z); return { pts, hops, stop: len, jogs } }
  const dir = (a: number, b: number) => (b >= a ? 1 : -1)
  if (from.on === 'pile') {
    const x = Math.min(m.pile.x[1] - 0.1, Math.max(m.pile.x[0] + 0.1, from.x))
    go(x, m.pile.z[1] - TAKE_OFF); hop(x, m.pile.off + 0.03, m.pile.top, m.slab)
  } else if (from.on === 'wall') {
    const run = m.wall.x.find(([a, b]) => from.x > a && from.x < b) ?? m.wall.x[0]
    let k = from.face ?? dir(from.x, goal.x)
    if (from.x + k * 0.3 > run[1] - 0.05 || from.x + k * 0.3 < run[0] + 0.05) k = -k as 1 | -1
    go(from.x + k * 0.05, m.wall.z); hop(from.x + k * 0.2, m.lane, m.wall.top, m.slab)
  } else if (from.on === 'den') go(m.den.x, m.den.mouth + TURN_IN)
  const s0 = from.on === 'ground' ? sideOf(from) : null
  if (s0 !== null) {
    // (along the building's side: on along it, if that's where it's going)
    if (to.place === 'front' && to.side === s0) { jog(m.sides[s0], m.front); return { pts, hops, stop: len, jogs } }
    if (from.z < m.lane - m.round - JOG_FROM) jog(m.sides[s0], m.lane - m.round - 0.05)
    corner(s0, false)
  } else if (Math.abs(end().z - m.lane) > 0.02) {
    const d = goal.x - end().x
    go(end().x + Math.sign(d) * Math.min(CUT, Math.abs(d)), m.lane)
  }
  // ---- along it, and in to the place
  if (to.place === 'front') {
    const s = to.side ?? 0
    corner(s, true)
    jog(m.sides[s], m.front)
    return { pts, hops, stop: len, jogs }
  }
  const x0 = end().x, k = dir(x0, to.x), near = Math.abs(to.x - x0) < CUT
  if (to.place === 'pile' || to.place === 'rummage') {
    const x = to.place === 'pile' ? Math.min(m.pile.x[1] - 0.1, Math.max(m.pile.x[0] + 0.1, to.x)) : m.pile.x[1] - 0.16
    if (Math.abs(x - x0) > CUT) go(x - dir(x0, x) * CUT, m.lane)
    go(x, m.pile.off); hop(x, m.pile.on, m.slab, m.pile.top)
    if (to.place === 'rummage') go(m.pile.x[1] - 0.09, to.z + 0.03)
    go(to.x, to.z)
  } else if (to.place === 'wall') {
    if (Math.abs(to.x - x0) > 0.4) go(to.x - k * 0.34, m.lane)
    go(to.x - k * 0.22, m.lane + 0.05); hop(to.x - k * 0.14, m.wall.z, m.slab, m.wall.top); go(to.x, m.wall.z)
  } else if (to.place === 'den') {
    if (!near) go(to.x - k * CUT, m.lane)
    go(to.x, m.den.mouth + TURN_IN); go(to.x, to.z)
  } else if (to.z < m.lane - 0.02) {
    if (!near) go(to.x - k * CUT, m.lane)
    go(to.x, to.z)
  } else {
    if (to.place === 'box' && Math.abs(to.x - x0) < BOX_RUN) go(to.x - k * BOX_RUN, m.lane)
    go(to.x, m.lane)
  }
  const stop = len
  // (on a little past the box's front, its way back onto it from there)
  if (to.place === 'box') go(to.x + k * 0.35, m.lane)
  return { pts, hops, stop, jogs }
}

/** along the house's long sides at a trot: how far up from its walk to its gallop (catPlay's rompPace, as its runs have it), eased into over so much of the stretch and out of it again */
export const JOG = { pace: 0.3, ramp: 0.3 } as const
/** how much of it it's at, `s` along its way (0..1) */
export function jogAt(jogs: readonly (readonly [number, number])[], s: number) {
  for (const [a, b] of jogs) if (s > a && s < b) return ease(Math.min(s - a, b - s) / JOG.ramp)
  return 0
}

/** which way along the back it lies or sits there: along the stack, along the wall as it came, along the bins (turned out to the lane a little) */
export const homeYaw = (place: HomePlace, along: 1 | -1) => (place === 'pile' ? along * (Math.PI / 2 - 0.35) : place === 'under' ? shelterYaw(along) : place === 'rummage' ? Math.PI / 2 : null)
/** how near its way someone stood is in it (the floor's units: half a person's width, its own, and a little) */
export const BARRED = 0.3
/** whether anyone's in its way along `pts`, from where it is at their start: not one behind it, nor beside it */
export function wayBarred(pts: readonly CatPoint[], people: readonly CatPoint[]): boolean {
  for (const q of people) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], dx = pts[i].x - a.x, dz = pts[i].z - a.z, u = ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1e-9)
    if (i === 1 && u <= 0) continue
    const k = Math.min(1, Math.max(0, u))
    if (Math.hypot(q.x - a.x - dx * k, q.z - a.z - dz * k) < BARRED) return true
  }
  return false
}
/** whether someone's right before it, the way it's going (`dir`, of length one): it stops there, whatever it was off to or from */
export const headOn = (at: CatPoint, dir: CatPoint, people: readonly CatPoint[]) => people.some((q) => {
  const dx = q.x - at.x, dz = q.z - at.z, along = dx * dir.x + dz * dir.z
  return along > 0 && along < RUN_NEAR && Math.abs(dx * dir.z - dz * dir.x) < BARRED
})
/** its way on into the carton from where it is */
export const wayIn = (m: HomeMap, at: HomeAt): CatPoint[] => homeWay(m, at, { place: 'den', x: m.den.x, z: m.den.deep, kind: 'den', secs: 0 }).pts
/** which way along the back is away from someone near it; on a side's strip, round into the yard (they're on the front's side of it) or back out along it to the front */
export function awayFrom(m: HomeMap, at: HomeAt, near: CatPoint): 1 | -1 {
  if (at.on === 'ground' && at.z < m.lane - m.round) for (const s of [0, 1] as const) if (Math.abs(at.x - m.sides[s]) < ON_SIDE) return near.z > at.z === (s === 0) ? -1 : 1
  return near.x > at.x ? -1 : 1
}
/** someone come too close to it in the yard (`near`): where it's off to, away from them: into the carton if neither they nor anyone (`people`) is between it and that, else round the
 * corner on its other side (0, 1) */
export function fleeTo(m: HomeMap, at: HomeAt, near: CatPoint, people: readonly CatPoint[], denOk: boolean): 'den' | 0 | 1 {
  if (denOk && Math.hypot(near.x - m.den.x, near.z - m.den.mouth) > 1.1 && !wayBarred(wayIn(m, at), people)) return 'den'
  return awayFrom(m, at, near) === -1 ? 0 : 1
}
/** nowhere to run to that way (`away`): up onto the low wall a little way off, out of the lane, for them to go by; null, none of it there */
const ASIDE = { off: 0.45, least: -0.06, most: 1, in: 0.1 } as const
export function asideAt(m: HomeMap, at: CatPoint, away: 1 | -1): number | null {
  let best: number | null = null
  for (const [a, b] of m.wall.x) {
    const x = Math.min(b - ASIDE.in, Math.max(a + ASIDE.in, at.x + away * ASIDE.off)), off = (x - at.x) * away
    if (off > ASIDE.least && off < ASIDE.most && (best === null || off < (best - at.x) * away)) best = x
  }
  return best
}
/** one trotting home round the house to the carton (the two that fought: `dir`, the way on along its way, of length one): on; stood still for someone in its way ahead; back off the way it
 * came from them as they come on, till they're `SHY_OFF` away (someone that way too: stood between them) */
export type HomeYield = 'go' | 'wait' | 'back'
export const SHY_OFF = 1.15
export function homeYield(at: CatPoint, dir: CatPoint, people: readonly CatPoint[], was: HomeYield): HomeYield {
  let out: HomeYield = 'go'
  for (const p of people) {
    const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz), along = dx * dir.x + dz * dir.z
    if (was === 'back' && d < SHY_OFF) { out = 'back'; break }
    if (along <= 0 || Math.abs(dx * dir.z - dz * dir.x) > WAIT_SIDE) continue
    if (d < RUN_NEAR) { out = 'back'; break }
    if (along < WAIT_AHEAD) out = 'wait'
  }
  return out === 'back' && headOn(at, { x: -dir.x, z: -dir.z }, people) ? 'wait' : out
}
/** how near someone comes before it's off (the floor's units): busy at the leftovers it knows it shouldn't be at, from well off; lying up, only right by it */
export const HOME_NEAR: Partial<Record<HomePlace, number>> = { rummage: 1.05, pile: 0.3, under: 0.3, wall: 0.24, den: 0 }

// ---- the carton's hung lid

/** its hinge's height and its length (blender/cardboardarea.py), as far as it's pushed up, how high the cat goes in under it, and how far its nose and its rump are from its middle */
export const DEN_FLAP = { hinge: 0.277, len: 0.267, open: 1.24, over: 0.19, nose: 0.17, rump: 0.15 } as const
/** how far the lid's pushed (radians: + in, - out) by a cat whose middle's `inside` past the mouth, going in (1) or coming out (-1): from its nose at it, resting on its
 * back, till its rump's through; 0, hung shut */
export function denFlap(inside: number, going: 1 | -1): number {
  const F = DEN_FLAP, lead = going * inside + F.nose, rump = going * inside - F.rump
  if (lead <= 0 || rump > 0) return 0
  return going * Math.min(F.open, Math.atan2(lead, F.hinge - F.over))
}

// ---- in the food drum

/** its beats at the food drum (s): up on its hind legs, its forepaws onto the rim; a sniff, and a paw under the lid's lip; in over the rim to its waist, the lid up on its back;
 * its head down in it digging, its rump and its tail in the air; out again with what it's found; down on the stack with it (the lid claps to behind it); round to the lane;
 * eating it; its paw licked */
export const RUM_S = { rise: 0.8, look: 1.7, in: 0.65, dig: 5.4, out: 0.75, down: 0.55, turn: 0.9, eat: 7, lick: 3.4 } as const
export type RumStage = keyof typeof RUM_S
export const RUM_STAGES = Object.keys(RUM_S) as RumStage[]
export type RumAt = { stage: RumStage; k: number; t: number }
export function rumAt(t: number, out: RumAt = { stage: 'rise', k: 0, t: 0 }) {
  let s = 0
  for (const st of RUM_STAGES) {
    if (t < s + RUM_S[st] || st === 'lick') { out.stage = st; out.t = t - s; out.k = Math.min(1, Math.max(0, (t - s) / RUM_S[st])); return out }
    s += RUM_S[st]
  }
  return out
}
export const rumFrom = (stage: RumStage) => RUM_STAGES.slice(0, RUM_STAGES.indexOf(stage)).reduce((s, k) => s + RUM_S[k], 0)
export const rumLen = RUM_STAGES.reduce((s, k) => s + RUM_S[k], 0)
/** its measures there (the floor's units, worked out from its own skin as it's posed: its belly over the rim, clear of it all the way in and out): how far on to the drum it
 * steps as it gets up at it, how far back from there it's down after (all four of its paws on the cardboard); its hips' height as it stands up at it, and in it (over the rim, and short of it); how much of the
 * leftover sardine there is none of as it's pulled out (its tail's left: guestbar/catFish's bites, from the head); how far up the lid is on its paw and on its back
 * (radians); how far round from the lane it eats */
export const RUM = { step: 0.085, back: 0.22, hip: 0.056, over: 0.114, short: 0.038, fish: 0.5, lip: 0.36, lid: 0.8, turn: 0.35 } as const
/** the fish it has in its mouth: how long what's left of it takes to eat (`gone` of it: from there, not from the half it came out as), and how much is gone with `left` (s) of that to go */
export const eatSecs = (gone: number) => (RUM_S.eat * (1 - gone)) / (1 - RUM.fish)
export const goneBy = (left: number) => 1 - ((1 - RUM.fish) * Math.max(0, left)) / RUM_S.eat
const ease = (u: number) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k) }
/** how far in over the rim it is, each 0 stood at it .. 1 in to its waist: its hips up first (`y`), then on over it (`a`), its body tipped from up to down (`b`) */
export function rumIn(stage: RumStage, k: number, out = { y: 0, a: 0, b: 0 }) {
  const w = stage === 'in' ? k : stage === 'dig' ? 1 : stage === 'out' ? 1 - k : 0
  out.y = ease(1.8 * w); out.a = ease((w - 0.35) / 0.65); out.b = ease((w - 0.1) / 0.9)
  return out
}
/** how far on to the drum (+) it is from where it came up to it */
export const rumOff = (stage: RumStage, k: number) => (stage === 'rise' ? RUM.step * ease(k) : stage === 'look' || stage === 'in' || stage === 'dig' || stage === 'out' ? RUM.step
  : RUM.step - RUM.back * (stage === 'down' ? ease(k) : 1))
/** how far up it holds the lid (radians); null, not holding it (let go of, it falls shut) */
export function rumLid(stage: RumStage, k: number, t: number): number | null {
  if (stage === 'look') return k < 0.55 ? null : RUM.lip * ease((k - 0.55) / 0.45)
  if (stage === 'in') return RUM.lip + (RUM.lid - RUM.lip) * ease(1.6 * k)
  if (stage === 'dig') return RUM.lid + 0.035 * Math.sin(t * 7.3)
  return stage === 'out' && k < 0.85 ? RUM.lid - (RUM.lid - RUM.lip) * ease(k / 0.85) : null
}
/** whether it's in it past getting straight off (someone near: out of it first) */
export const rumDeep = (stage: RumStage) => stage === 'in' || stage === 'dig' || stage === 'out'
