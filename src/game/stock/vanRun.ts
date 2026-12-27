// (item 1977) A van's call at the shop, as far as it's worked out without a picture: how it comes along the road, goes on past where it stops and backs up to it, and
// waits for whoever's crossing before the door as it leaves; how many boxes its driver takes at a time; which places by the back door the lots go down on. Seen in
// guestbar/delivery.
//
// The road's one lane, one way: along x (the room floor's: the shop's left end at -5, the way in at 1.3), in at the left and away at the right, so the driver's door
// is to the shop and the truck's tail to the left, where there's room to unload. A truck's place is where its rear axle is: it reaches `nose` before it (+x) and
// `tail` behind it.
import { boxesLeft, type Box, type BoxKind, type Order } from './deliveries'

export const TRUCK = { nose: 1.556, tail: 0.452, half: 0.43 } as const
/** either side of the way in, those coming and going cross the road (`half`); how far short of them a truck waits, how far past its place it goes on before it backs up
 * to it, how far past the ground's end before it's on it and after */
export const KEEPS = { half: 0.58, short: 0.12, past: 0.72, off: 0.45 } as const
/** along the road: where it comes in from (none of it over the shop's ground yet), its place, how far it goes on past that first, where it waits with its nose just
 * short of the crossing (`cross`: from where to where), and where none of it's over the ground any more */
export type Road = { from: number; stop: number; past: number; hold: number; cross: readonly [number, number]; gone: number }
/** `ends`: the ground's two ends along it; `bay`: the place to stand's (game/world/yard's parking): its nose at the end nearer the door, the rest behind it to unload
 * in; `door`: the way in's middle */
export function roadOf(ends: readonly [number, number], bay: readonly [number, number], door: number): Road {
  const stop = bay[1] - TRUCK.nose, cross = [door - KEEPS.half, door + KEEPS.half] as const
  return { from: ends[0] - TRUCK.nose - KEEPS.off, stop, past: stop + KEEPS.past, hold: cross[0] - KEEPS.short - TRUCK.nose, cross, gone: ends[1] + TRUCK.tail + KEEPS.off }
}
/** how fast it drives (the floor's units a second), backs up, picks up speed and brakes (a second, a second) */
export const PACE = { road: 2.7, back: 0.52, up: 1.5, brake: 1.9 } as const

/** where it is, how fast it's going (never less than 0: `to` says which way) and how hard it's picking up speed (+) or braking (-) just now */
export type Drive = { x: number; v: number; a: number }
/** come along at a town's pace already */
export const newDrive = (road: Road): Drive => ({ x: road.from, v: PACE.road * 0.8, a: 0 })
/** a frame of driving to `to`, no faster than `top`: up to speed and down again to stand right there; true once it does */
export function driveTo(d: Drive, to: number, top: number, dt: number): boolean {
  // (the same however long the frame: in steps of a sixtieth)
  for (let left = Math.min(dt, 0.5); left > 1e-6; left -= 1 / 60) {
    const h = Math.min(left, 1 / 60), gap = to - d.x, far = Math.abs(gap)
    if (far < 2e-3) { d.x = to; d.v = 0; d.a = 0; return true }
    // (as fast as it can still stop from by there)
    const most = Math.min(top, Math.sqrt(2 * PACE.brake * 0.8 * far))
    const v = d.v < most ? Math.min(most, d.v + PACE.up * h) : Math.max(most, d.v - PACE.brake * 1.6 * h)
    d.a = (v - d.v) / h
    d.v = Math.max(v, 0.04)
    d.x += Math.sign(gap) * Math.min(far, d.v * h)
  }
  return false
}
/** whether any of it's on the crossing: they wait for it there, not it for them */
export const onCrossing = (d: Drive, road: Road) => d.x + TRUCK.nose > road.cross[0] && d.x - TRUCK.tail < road.cross[1]
/** how far on it may go for someone stood or walking at `x` on the road ahead of it */
export const shortOf = (x: number) => x - 0.42 - TRUCK.nose

/** so long before it's due it comes in at the road's end (the shop's minutes: a second each), to be standing there about when it was said */
export const SETS_OFF = 5
/** the van to be at the door just now: the first that's due, one at a time (null: none is) */
export const calledFor = (list: readonly Order[], now: number): Order | null => {
  const o = list[0]
  return o && now >= o.due - SETS_OFF ? o : null
}

// ---- its load
/** what each kind weighs to him; at the most he takes ARMS' worth at a time: two boxes, one on the other, or one heavy one */
export const HEFT: Record<BoxKind, number> = { foam: 1, carton: 1, crate: 1, coal: 2, jug: 2 }
export const ARMS = 2
/** the lots an order's boxes still to come in go in by, in turn: each their places in the order, the lower one first */
export function lotsOf(boxes: readonly Box[]): number[][] {
  const lots: number[][] = []
  let load = ARMS
  boxes.forEach((b, k) => {
    if (b.in) return
    const w = HEFT[b.kind]
    if (load + w > ARMS) { lots.push([]); load = 0 }
    lots[lots.length - 1].push(k)
    load += w
  })
  return lots
}
/** the most lots a van ever has, and so how many places there are for them: in the truck, two abreast, those by its doors first; by the back door the same, the
 * far ones first (he never has to step over one), and of two abreast the one by the cartons (he comes in at the other side) */
export const LOTS_MOST = 4
/** a lot's place in the truck: across it (its left +) and along it from its rear axle */
export const truckPlace = (lot: number): [across: number, along: number] => [lot % 2 ? -0.165 : 0.165, lot < 2 ? -0.27 : -0.035]
/** a lot's place on the stock room's floor: along the wall from the back door's middle, and in from the back wall's face */
export const floorPlace = (lot: number): [along: number, off: number] => [lot % 2 ? -0.17 : 0.17, lot < 2 ? 0.115 : 0.345]

/** half as wide as he is round his middle (his boxes less); how far back from their middle one sat on a stool comes (the floor's units) */
export const HIS_HALF = 0.216, SAT_BACK = 0.16
/**
 * His line down the first aisle from one place in it to another further in (x across it, the wall's side the greater; z along it, less further in): as straight as it goes between
 * those sat at the counter (`seats`, where each of their stools stands sat on) and what stands against the wall (`wall`, from where to where along it, and how far out it comes;
 * the lucky cats' stand furthest), as a string's pulled taut between them; with no room, half way. Its bends, in turn, both ends in
 */
export function aisleLine(from: readonly [number, number], to: readonly [number, number], seats: readonly (readonly [number, number])[], wall: readonly { z0: number; z1: number; x: number }[]): [number, number][] {
  const n = Math.max(2, Math.round((from[1] - to[1]) / 0.05)), z = (i: number) => from[1] + ((to[1] - from[1]) * i) / n, near = HIS_HALF + SAT_BACK
  const lo: number[] = [], hi: number[] = []
  for (let i = 0; i <= n; i++) {
    let l = -Infinity, h = Infinity
    for (const [sx, sz] of seats) { const d = z(i) - sz; if (Math.abs(d) < near) l = Math.max(l, sx + Math.sqrt(near * near - d * d)) }
    for (const w of wall) { const d = Math.max(w.z0 - z(i), z(i) - w.z1, 0); if (d < HIS_HALF) h = Math.min(h, w.x - Math.sqrt(HIS_HALF * HIS_HALF - d * d)) }
    if (l > h) l = h = (l + h) / 2
    lo.push(l); hi.push(h)
  }
  const put = (i: number, v: number) => Math.min(hi[i], Math.max(lo[i], v)), first = put(0, from[0])
  lo[n] = hi[n] = put(n, to[0])
  // (from each bend as far straight on as there's room; where there's none, round the one that's in its way first)
  const line: [number, number][] = [[first, z(0)]]
  for (let a = 0, at = first; a < n; ) {
    let least = -Infinity, most = Infinity, low = n, high = n, next = n
    for (let j = a + 1; j <= n; j++) {
      const l = (lo[j] - at) / (j - a), h = (hi[j] - at) / (j - a)
      if (l > most) { next = high; break }
      if (h < least) { next = low; break }
      if (l >= least) { least = l; low = j }
      if (h <= most) { most = h; high = j }
    }
    at = next === high ? hi[next] : lo[next]
    a = next
    line.push([at, z(a)])
  }
  return line
}

/** about how long he still has at it (s), for whoever's waiting: a lot's there and back, and his seeing to the doors at the end */
export const LOT_S = 16
export const stillFor = (o: Order) => (boxesLeft(o) ? lotsOf(o.boxes).length * LOT_S : 0)

/** up and down again, smoothly: 0 at 0, 1 at 1 */
export const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }
