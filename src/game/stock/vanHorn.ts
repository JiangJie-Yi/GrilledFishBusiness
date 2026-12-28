// (item 2022, the owner's 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」) A supplier's truck off again along the road before the shop, and the line at the door stood out over it: it pulls up half its own
// length short of them, gives them a moment, then two short toots; they look round, each in their own time, and step in to the strip between the road and the gravel, in the order they stand;
// it goes by, its driver with a nod for them, and they're back where they stood. Not enough, a long one, and he asks to be let by; twice at the most, then it creeps on, no nearer than a
// hand's breadth to anybody: never stuck there, never through them. From ten at night it's the headlights first, and one small short toot.
//
// Where they really are is what counts, not where a line would be. Pure (BDD `van-horn`); the truck's side of it is guestbar/delivery's, theirs guestbar/vanWay's. The floor's frame: `x` along
// the road, the way the truck goes, `z` out from the shop.
import { OPEN_AT } from '@/game/world/hours'
import { PACE, shortOf, TRUCK, type Drive } from './vanRun'

const LONG = TRUCK.nose + TRUCK.tail
/** the room it wants at its sides (its mirrors): past somebody stood there, past somebody walking by; half as wide as a body; how far on from its nose it looks; how far short of them it pulls
 * up; and the nearest it ever comes to anybody */
export const ROOM = { stood: 0.2, going: 0.05, body: 0.19, ahead: LONG + 0.4, short: LONG / 2, least: 0.06 } as const
/** somebody out there: where, and stood still or on their way */
export type Body = { x: number; z: number; stood: boolean }
/** whether it can't go by them as they are (`nose` where its nose is, `z` its middle): the whole of it, and that room at its sides */
export const inTheWay = (b: Body, nose: number, z: number) =>
  b.x > nose - ROOM.body && b.x < nose + ROOM.ahead && Math.abs(b.z - z) < TRUCK.half + ROOM.body + (b.stood ? ROOM.stood : ROOM.going)
/** ... and whether it'd touch them, gone on past there */
export const wouldTouch = (b: Body, nose: number, z: number) => b.x > nose - ROOM.body && Math.abs(b.z - z) < TRUCK.half + ROOM.body + 0.01
/** how far on it may come (its rear axle's x) for one in its way; and at the very most, creeping */
export const pullUpFor = (x: number) => x - ROOM.body - ROOM.short - TRUCK.nose
export const neverPast = (x: number) => x - ROOM.body - ROOM.least - TRUCK.nose
/** how far on it may come just now for those out there (each the nearest's x, Infinity with none): `stood` in its way, half its length short of them; only `going` by, close up; creeping, as near
 * as it ever comes to anybody (`most`: neverPast's); no shorter than it can pull up in with its brakes stamped on, and never on to them */
export const comesTo = (d: Drive, stood: number, going: number, most: number, creeps: boolean) =>
  Math.max(d.x, Math.min(most, Math.max(d.x + (d.v * d.v) / (2 * PACE.stamp), creeps ? most : Math.min(pullUpFor(stood), shortOf(going)))))

// ---- the driver
/** back in his cab, the last of the afternoon's all handed over, with the shop about to open: he has a rest there, his next call's not till later, and is off once its doors are open and the first of
 * the evening stand in line before them (game/guests/doorLine's opensWith). From when, till when (the shop's minutes) */
export const CAB_REST = { from: OPEN_AT - 15, to: OPEN_AT + 5 } as const
export const restsInCab = (minute: number) => minute >= CAB_REST.from && minute < CAB_REST.to
/** (s) how long he waits for those stood in his way, and for a stream of people walking by; then for the first toot to have done something, and the second; how long clear before he's his
 * patience back; and for one of the shop's own at what he's brought them, no horn at him, before he creeps on past; and how long
 * short of the door's crossing for somebody on its steps, off out over the road: they're letting it by themselves by then, and neither'd ever go (it's stood there 55 s) */
export const PATIENCE = { stood: 1.2, stream: 2.6, again: 3, on: 2.5, clear: 1, ours: 9, steps: 4 } as const
/** two rounds at the most; how fast it creeps on after them (the floor's units a second) */
export const ROUNDS = 2, CREEP = 0.35
/** the neighbours asleep: from ten at night till seven */
export const HUSH_FROM = 22 * 60, HUSH_TO = 7 * 60
export const hushed = (minute: number) => minute >= HUSH_FROM || minute < HUSH_TO
/** what's heard: two short toots; a long one, and his word with it; at night the headlights and one small one (`word`: he says something) */
export type Toot = { kind: 'short' | 'long' | 'hush'; word: boolean }
export type Driver = { waited: number; clear: number; toots: number; creeps: boolean }
export const newDriver = (): Driver => ({ waited: 0, clear: 0, toots: 0, creeps: false })
/** a frame of his sat there: what's in his way (stood, or only walking by; `ours`: only one of the shop's, carrying it in), whether the truck's stood, the shop's minute; the toot he gives, if he does */
export function driverDoes(d: Driver, way: 'stood' | 'going' | 'ours' | null, still: boolean, minute: number, dt: number): Toot | null {
  if (!way) { d.clear += dt; if (d.clear > PATIENCE.clear) d.waited = 0; return null }
  d.clear = 0
  if (!still) return null
  d.waited += dt
  if (way === 'ours') { if (d.waited > PATIENCE.ours) d.creeps = true; return null }
  if (d.waited < (d.toots === 0 ? (way === 'stood' ? PATIENCE.stood : PATIENCE.stream) : d.toots < ROUNDS ? PATIENCE.again : PATIENCE.on)) return null
  d.waited = 0
  if (d.toots >= ROUNDS) { d.creeps = true; return null }
  d.toots++
  return { kind: hushed(minute) ? 'hush' : d.toots === 1 ? 'short' : 'long', word: d.toots > 1 }
}
/** whether it goes on over the door's crossing just now: `on` it already; nobody on it, or on the steps on their way over it, for a moment (`free`, s); asked twice; or stood short of it that long */
export const goesOver = (on: boolean, free: number, d: Driver, held: number) => on || free > 0.3 || d.creeps || held > PATIENCE.steps

// ---- those in its way
/** (s) from the toot to one of them stirring, each their own (`unit` 0..1); and from its tail being by to their going back; how fast they step over (the floor's units a second) */
export const heardIn = (unit: number) => 0.25 + 0.55 * unit
export const backIn = (unit: number) => 0.15 + 0.5 * unit
export const STEP_PACE = 0.95
/** how near one another they stand there; how many places along it either way are tried */
const APART = 0.42, TRIES = 6
/** the line they step in to, for the truck's middle at `z`: its side, the room for its mirrors, and half of them */
export const kerbOf = (z: number) => z - TRUCK.half - ROOM.stood - ROOM.body - 0.01
/** one stood in the line: `k` whose, where */
export type Stood<K> = { k: K; x: number; z: number }
/**
 * Where each of those in its way steps to, in the order they stand (the nearest the door first): straight in to that line if there's room there, else along it, the way the truck's going
 * first, clear of everyone already there (`others`: those staying where they are) and between its ends. One already clear of it isn't in it. (`dir`: -1 for what comes the other way along the
 * road, the owner on his scooter riding home (item 2032): on before it, never across its nose)
 */
export function stepIns<K>(line: readonly Stood<K>[], others: readonly { x: number; z: number }[], z: number, ends: readonly [number, number], dir: 1 | -1 = 1): Map<K, { x: number; z: number }> {
  const kerb = kerbOf(z), out = new Map<K, { x: number; z: number }>(), there = [...others]
  for (const p of [...line].sort((a, b) => a.z - b.z)) {
    if (p.z <= kerb) { there.push(p); continue }
    let at = { x: p.x, z: kerb }, room = -1
    for (let i = 0; i <= TRIES * 2; i++) {
      const x = p.x + (i % 2 ? dir : -dir) * Math.ceil(i / 2) * APART
      if (x < ends[0] || x > ends[1]) continue
      const near = there.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, q.z - kerb)), Infinity)
      // (the first with room; with none anywhere, the one with the most of it: a squeeze, but out of the road)
      if (near >= APART - 0.03) { at = { x, z: kerb }; break }
      if (near > room) { room = near; at = { x, z: kerb } }
    }
    out.set(p.k, at)
    there.push(at)
  }
  return out
}
