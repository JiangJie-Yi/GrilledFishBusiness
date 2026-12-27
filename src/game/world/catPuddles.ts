/**
 * Stray cats and the puddles (item 1341, the owner's 「下雨後應該會有水坑」: the puddles before the door lay across the line along the
 * strip of earth the cats walk and sit on, and one sat in one): a cat keeps its paws dry. Its way steps aside round the puddles on it, out
 * on the side that takes it least far where there's earth to walk on, and back onto its line past them (dodgeWater, dodgeWay); its stops
 * (sat by the door looking in, a groom, a look round, a sniff at the bins) moved along to the nearest dry ground, or left out where there's
 * none near (dryVisit); and it doesn't sit by the door to be fed while the ground there's wet, his way out to it along the strip, where
 * he'd crouch, the plate's and its own (begDry): it waits till it's dried. Pure: the puddles' water as boxes on the earth
 * (game/world/puddles' PuddleWater, guestbar/ground's WATER_GROUND), the floor's frame the street's (game/world/strayCats).
 */
import type { PuddleWater } from './puddles'
import { DOOR_CLEAR, stopReach, type CatPoint, type CatStop, type CatStreet, type CatVisit } from './strayCats'
import { PERCH } from './catPlay'

/** a cat's half width, and how far it keeps its side from the water (the street's units: a cat some 12 cm across) */
export const CAT_HALF = 0.04, WATER_KEEP = 0.03
/** how far round where it sits its body reaches (sat, its tail laid round it), kept that and WATER_KEEP clear of the water */
export const SIT_REACH = 0.13
/** how far before and after the water it's as far aside as it needs, and how much further along it takes for each of how far aside it
 * steps (its way out and back in again: 1.6, a step aside eased over some 60 degrees off its line) */
export const ASIDE_CLEAR = 0.08, ASIDE_SLOPE = 1.6
/** how far apart along its way it's looked at, how far aside it looks for dry ground at most, and in what steps */
const LOOK_STEP = 0.03, ASIDE_MOST = 0.35, ASIDE_STEP = 0.01
/** how far along its line a stop's looked for dry ground, either way, and in what steps */
export const DRY_SEARCH = 0.9, DRY_STEP = 0.02
/** how far round where it turns back it keeps clear of the water (its side, and a little: it doesn't sit there) */
export const TURN_REACH = CAT_HALF + WATER_KEEP + 0.02
/** how far either side of the strip's line his way out to feed it keeps clear of the water (his feet and a little) */
export const BEG_KEEP = 0.12

/** how far (x, z) is from a puddle's water (0 in it) */
export function waterDist(p: PuddleWater, x: number, z: number) {
  const c = Math.cos(p.turn), sn = Math.sin(p.turn), dx = x - p.x, dz = z - p.z
  const u = Math.abs(dx * c - dz * sn) - p.hx, v = Math.abs(dx * sn + dz * c) - p.hz
  return Math.hypot(Math.max(u, 0), Math.max(v, 0))
}
/** whether (x, z) is within `keep` of any of the water */
export function nearWater(water: readonly PuddleWater[], x: number, z: number, keep: number) {
  for (const p of water) if (waterDist(p, x, z) < keep) return true
  return false
}

type Look = { x: number; z: number; nx: number; nz: number; s: number; v: number }

/**
 * A way stepped round the puddles on it: looked at every LOOK_STEP along it, where it would take a cat within WATER_KEEP of the water (its
 * side, CAT_HALF out from its line), aside as little as clears it, all along that stretch on the one side that takes it least far where
 * it can walk (`walkable`: the earth, clear of the building, the gravel bed and its curb; its outer side too); as far aside as that from
 * ASIDE_CLEAR before the water to as far past it, easing out to it and back onto its line over ASIDE_SLOPE times as far as it steps aside
 * (stretches near each other on one side gone round as one); where neither side has room, as it was. Corners and all: aside across its
 * way, round a bend across both its legs. Its points, and where each of the way's own is among them (its stops' places)
 */
export function dodgeWater(pts: readonly CatPoint[], water: readonly PuddleWater[], walkable?: (x: number, z: number) => boolean): { pts: CatPoint[]; at: number[] } {
  const W = CAT_HALF + WATER_KEEP
  if (pts.length < 2 || !water.length) return { pts: pts.map((p) => ({ x: p.x, z: p.z })), at: pts.map((_, i) => i) }
  // (looked at along it: each leg in steps, its own points among them, across it to its left)
  const look: Look[] = [], atLook: number[] = [0]
  let s = 0
  look.push({ x: pts[0].x, z: pts[0].z, nx: 0, nz: 0, s: 0, v: 0 })
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z)
    if (L < 1e-9) { atLook.push(look.length - 1); continue }
    const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, n = Math.max(1, Math.ceil(L / LOOK_STEP))
    // (a point between two legs across the both of them)
    const last = look[look.length - 1]
    if (last.nx === 0 && last.nz === 0) { last.nx = -dz; last.nz = dx } else {
      const mx = last.nx - dz, mz = last.nz + dx, m = Math.hypot(mx, mz) || 1
      last.nx = mx / m; last.nz = mz / m
    }
    for (let k = 1; k <= n; k++) look.push({ x: a.x + (b.x - a.x) * (k / n), z: a.z + (b.z - a.z) * (k / n), nx: -dz, nz: dx, s: s + (L * k) / n, v: k === n ? i : -1 })
    s += L
    atLook.push(look.length - 1)
  }
  // (how far aside each needs to be, either side: 0 dry where it is, Infinity no dry ground it can walk on near)
  const clear = (x: number, z: number) => !nearWater(water, x, z, W)
  const walks = (x: number, z: number, nx: number, nz: number) => !walkable || (walkable(x, z) && walkable(x + nx * CAT_HALF, z + nz * CAT_HALF))
  const need = (p: Look, side: 1 | -1) => {
    for (let y = ASIDE_STEP; y <= ASIDE_MOST + 1e-9; y += ASIDE_STEP) {
      const x = p.x + p.nx * side * y, z = p.z + p.nz * side * y
      if (clear(x, z) && walks(x, z, p.nx * side, p.nz * side)) return y
    }
    return Infinity
  }
  const want = new Float64Array(look.length)
  for (let k = 0; k < look.length; ) {
    if (clear(look[k].x, look[k].z)) { k++; continue }
    // (a wet stretch: aside all along it on the side that takes it least far)
    let e = k
    while (e < look.length && !clear(look[e].x, look[e].z)) e++
    let best = 0, most = Infinity
    for (const side of [1, -1] as const) {
      let m = 0
      for (let j = k; j < e && m < Infinity; j++) m = Math.max(m, need(look[j], side))
      if (m < most) { most = m; best = side }
    }
    if (best) for (let j = k; j < e; j++) want[j] = best * need(look[j], best as 1 | -1)
    k = e
  }
  // (eased out to it and back: as far aside, each side's own, as the furthest aside near it less the way back onto its line past it)
  const off = new Float64Array(look.length)
  const reach = ASIDE_CLEAR + ASIDE_MOST * ASIDE_SLOPE
  for (let k = 0; k < look.length; k++) {
    let up = 0, down = 0
    for (let j = 0; j < look.length; j++) {
      if (!want[j]) continue
      const d = Math.abs(look[k].s - look[j].s)
      if (d > reach) continue
      const y = Math.abs(want[j]) - Math.max(0, d - ASIDE_CLEAR) / ASIDE_SLOPE
      if (y <= 0) continue
      if (want[j] > 0) up = Math.max(up, y)
      else down = Math.max(down, y)
    }
    off[k] = up - down
  }
  // (its points: its own, and the ones aside)
  const out: CatPoint[] = [], at: number[] = new Array(pts.length).fill(0)
  const idx = new Int32Array(look.length).fill(-1)
  for (let k = 0; k < look.length; k++) {
    const p = look[k]
    const keep = p.v >= 0 || off[k] !== 0 || (k > 0 && off[k - 1] !== 0) || (k < look.length - 1 && off[k + 1] !== 0)
    if (!keep) continue
    idx[k] = out.length
    out.push({ x: p.x + p.nx * off[k], z: p.z + p.nz * off[k] })
  }
  for (let i = 0; i < pts.length; i++) at[i] = idx[atLook[i]]
  return { pts: out, at }
}

/**
 * A way (its points, its stops each at its length along it: game/world/strayCats' catWay) stepped round the puddles on it (dodgeWater), its
 * stops at their places on it
 */
export function dodgeWay(pts: readonly CatPoint[], stopAt: readonly number[], water: readonly PuddleWater[], walkable?: (x: number, z: number) => boolean) {
  if (!water.length || pts.length < 2) return { pts: pts.map((p) => ({ x: p.x, z: p.z })), stopAt: [...stopAt] }
  const { pts: out, at } = dodgeWater(pts, water, walkable)
  const cum = lengths(pts), now = lengths(out)
  return {
    pts: out,
    stopAt: stopAt.map((d) => {
      let j = 0
      while (j < cum.length - 1 && cum[j] < d - 1e-6) j++
      return Math.abs(cum[j] - d) < 1e-4 ? now[at[j]] : (d * now[now.length - 1]) / (cum[cum.length - 1] || 1)
    }),
  }
}
const lengths = (pts: readonly CatPoint[]) => {
  const out = [0]
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
  return out
}

/** where along its line (x, at z) a cat stops with all round where it sits (SIT_REACH) clear of the water by WATER_KEEP (or as far round
 * it as `reach`): where it is, or the nearest within DRY_SEARCH either way and within `lo`..`hi`; null, none near */
export function dryStopX(x: number, z: number, water: readonly PuddleWater[], lo = -Infinity, hi = Infinity, reach = SIT_REACH + WATER_KEEP): number | null {
  const dry = (cx: number) => cx >= lo - 1e-9 && cx <= hi + 1e-9 && !nearWater(water, cx, z, reach)
  if (dry(x)) return x
  for (let k = 1; k * DRY_STEP <= DRY_SEARCH + 1e-9; k++) {
    for (const s of [1, -1]) if (dry(x + s * k * DRY_STEP)) return x + s * k * DRY_STEP
  }
  return null
}

/**
 * A visit's stops on dry ground (its sniff at the bins, its sit by the door, its groom or its look): each moved along to the nearest dry
 * spot it could be at (on its side of the door's way, within its reach along the front; along the bins' front for its sniff), or left out
 * where there's none near; in the order it comes to them still, none on top of another. Turning back at its last, or where it would have
 * turned moved off the water (its feet clear of it, TURN_REACH, as it turns round on its way); none near on its side of the door's way
 * (it would turn round in the water), on past the door's way instead and out the other side. Come to be fed, as it was (begDry: it isn't,
 * where the ground's wet). (Item 1367) Up onto the dumpster's lids only where it springs from (and lands coming down) is dry; a leaf played
 * with or a roll in the dust, the whole stretch it takes moved along to dry ground
 */
export function dryVisit(v: CatVisit, st: CatStreet, water: readonly PuddleWater[]): CatVisit {
  if (!water.length || v.beg) return v
  const [d0, d1] = st.door
  const ends: [number, number] = [st.sideX[0] + st.round, st.sideX[1] - st.round]
  // (its side of the door's way, within its reach: turning back, never across it)
  const sideOf = (x: number): [number, number] => (x < d0 ? [ends[0], d0 - DOOR_CLEAR] : [d1 + DOOR_CLEAR, ends[1]])
  const stops: CatStop[] = []
  for (const s of v.stops) {
    if (s.kind === 'sniff') {
      // (item 1976: at one thing of its own, its front where it is: there or not at all)
      const x = s.z !== undefined ? (nearWater(water, s.x, s.z, SIT_REACH + WATER_KEEP) ? null : s.x) : dryStopX(s.x, st.sniffZ, water, st.bins[0] + 0.05, st.bins[1] - 0.05)
      if (x !== null) stops.push({ ...s, x })
    } else if (s.kind === 'sit' || s.kind === 'groom' || s.kind === 'look') {
      // (item 1976: sat before the back door's steps, along them)
      const [lo, hi] = v.yard && s.kind === 'sit' ? st.door : sideOf(s.x), x = dryStopX(s.x, st.laneZ, water, lo, hi)
      if (x !== null) stops.push({ ...s, x })
    } else if (s.kind === 'perch') {
      if (st.lid && !nearWater(water, s.x, st.lid.front + PERCH.from, SIT_REACH + WATER_KEEP)) stops.push(s)
    } else if (s.kind === 'play' || s.kind === 'roll') {
      // (its stretch's middle moved along, all of it on its side of the door's way, all round it clear of the water)
      const [below, above] = stopReach(s.kind, v.from), shift = (above - below) / 2, half = (above + below) / 2
      const [lo, hi] = sideOf(s.x), m = dryStopX(s.x + shift, st.laneZ, water, lo + half, hi - half, half + SIT_REACH + WATER_KEEP)
      if (m !== null) stops.push({ ...s, x: m - shift })
    } else stops.push(s)
  }
  stops.sort((a, b) => (v.from === 0 ? a.x - b.x : b.x - a.x))
  // (none on top of the one before it: the stretches they take (item 1367) apart)
  const apart = (a: CatStop, b: CatStop) => {
    const [a0, a1] = stopReach(a.kind, v.from), [b0, b1] = stopReach(b.kind, v.from)
    return Math.max(b.x - b0 - (a.x + a1), a.x - a0 - (b.x + b1))
  }
  const kept = stops.filter((s, i) => i === 0 || apart(stops[i - 1], s) > 2 * SIT_REACH)
  let turn = v.turn
  if (v.to === v.from) {
    if (kept.length) turn = kept[kept.length - 1].x
    // (item 1976: in the yard, none to turn back from: through it and out)
    else if (v.yard) return { ...v, stops: kept, to: v.from === 0 ? 1 : 0, turn: null }
    else if (turn !== null) {
      const [lo, hi] = sideOf(turn), t = dryStopX(turn, st.laneZ, water, lo, hi, TURN_REACH)
      // (nowhere dry to turn round on its side of the door's way: on past it, round the water, and out the other side)
      if (t === null) return { ...v, stops: kept, to: v.from === 0 ? 1 : 0, turn: null }
      turn = t
    }
  }
  return { ...v, stops: kept, turn }
}

/** whether one could sit at `catX` on the strip's line (z `laneZ`) to be fed with the ground dry: along the line from his way out down the
 * door's middle (`wayX`) to it, past where he crouches and the plate, clear of the water by `keep`; round where it sits, as at a stop */
export function begDry(water: readonly PuddleWater[], laneZ: number, catX: number, wayX: number, keep = BEG_KEEP) {
  if (!water.length) return true
  const lo = Math.min(catX, wayX) - SIT_REACH, hi = Math.max(catX, wayX) + SIT_REACH
  for (let x = lo; x <= hi + 1e-9; x += DRY_STEP) if (nearWater(water, x, laneZ, keep)) return false
  return !nearWater(water, catX, laneZ, SIT_REACH + WATER_KEEP)
}
