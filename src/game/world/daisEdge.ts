// (item 1457) Up onto the kitchen's dais and down off it, through the bar's gates: how high one stands for none of their round bottom (no legs to any of
// them: a daruma's) to be in its edge, leant, rocked and squashed as they are just then. Before, it was the floor's height right under their middle: their
// front went into the dais's edge as they came up to it and their back as they stepped down off it (the owner's, 2 to 4.7 cm through his gates; walked by
// the keys, 8; his stand-in out to the stone lantern, 7). Pure: one frame and its units throughout, whichever (where their feet's middle is, the dais's
// corners and its top), the figure's own size given in them.
import { FOOT } from '@/game/staff/bossGait'

/**
 * A round bottom as modelled: rings round its middle, [how far out, how far up off their feet], innermost first; flat inside the first, straight from
 * one to the next; past the last, on up at `lift` (how far up for each out) as far out as `reach`
 */
export type Bottom = { rings: readonly (readonly [number, number])[]; lift: number; reach: number }

/**
 * How one stands: their feet's middle (x, z); the way they face, as three turns a group about the up (they face (sin yaw, cos yaw)); leant forward about
 * their own x and rocked to a side about their own z (three's rotation.x and .z, its XYZ order: rocked first, then leant), drawn `wide` and `tall` times
 * their own size (squashed); and how many of the frame's units one of their own is
 */
export type Stance = { x: number; z: number; yaw: number; lean: number; rock: number; wide: number; tall: number; size: number }

/** a raised floor: its corners (x, z) in order round it (convex: the dais is a rectangle), and how high its top is */
export type Dais = { pts: readonly (readonly [number, number])[]; top: number }

/**
 * The owner's, his own frame's units (Boss's body: game/staff/bossGait's FOOT, as modelled: tests/e2e/_shape1457.mjs outside git found the lowest of him
 * past each line from 0.08 out to 0.21 just as those rings have it, every way round alike); past it on up at 2 (as modelled, 2.8: 0.115 at 0.22, 0.142
 * at 0.23), to 0.3
 */
export const OWNER_BOTTOM: Bottom = { rings: FOOT, lift: 2, reach: 0.3 }
/**
 * The staff's, the bar's units (scene/people/StaffFigure's, servers, cooks and the stock keeper alike): tests/e2e/_shapeStaff1457.mjs outside git found the
 * lowest of them past each line as these rings have it out to 0.17, every way round alike (tests/bdd/door-ground's, as measured for item 1431), one in a
 * yukata lower in front of that (0.086 at 0.18, 0.107 at 0.19); on up at 2 past it (0.128 at 0.20), to 0.25. (Some have something at their side, 0.108
 * up out to 0.23: over the dais's top however they lean as they walk, rocked toward it too)
 */
export const STAFF_BOTTOM: Bottom = { rings: [[0.0659, 0.0082], [0.1276, 0.0305], [0.1729, 0.0716], [0.19, 0.107]], lift: 2, reach: 0.25 }

/** upright, as they stand still */
export const upright = (x: number, z: number, size: number): Stance => ({ x, z, yaw: 0, lean: 0, rock: 0, wide: 1, tall: 1, size })

// (the turned body's own axes in the frame, each times its scale: its x, its up, its z; set by `turnOf`, kept to save making them each frame)
const AX = [0, 0, 0], AY = [0, 0, 0], AZ = [0, 0, 0]
function turnOf(s: Stance) {
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cx = Math.cos(s.lean), sx = Math.sin(s.lean), cz = Math.cos(s.rock), sz = Math.sin(s.rock)
  // (three's Ry(yaw) * Rx(lean) * Rz(rock), column by column)
  const w = s.wide * s.size, t = s.tall * s.size
  // Rx*Rz: col1 (cz, cx*sz, sx*sz), col2 (-sz, cx*cz, sx*cz), col3 (0, -sx, cx); then Ry: (a, b, c) -> (cy*a + sy*c, b, -sy*a + cy*c)
  AX[0] = (cy * cz + sy * sx * sz) * w; AX[1] = cx * sz * w; AX[2] = (-sy * cz + cy * sx * sz) * w
  AY[0] = (-cy * sz + sy * sx * cz) * t; AY[1] = cx * cz * t; AY[2] = (sy * sz + cy * sx * cz) * t
  AZ[0] = sy * cx * w; AZ[1] = -sx * w; AZ[2] = cy * cx * w
}

/**
 * The lowest any of their bottom comes (over their feet, the frame's units) of all of it as far as `g` or further out the way (nx, nz) (a unit
 * vector), turned as `turnOf` last left it; Infinity if none of it's that far out. The bottom's a lathe of cones, so it's worked out, not
 * looked for: the lowest of each ring that's far enough out, where each ring crosses the line `g` out, and where the line's cut through
 * each cone between two rings is lowest. A body's points that are far enough out are in turn on one of those, or above one of them
 */
function lowestPast(b: Bottom, nx: number, nz: number, g: number) {
  // (how far out that way each of the body's own axes goes, and how far up)
  const w1 = AX[0] * nx + AX[2] * nz, w2 = AY[0] * nx + AY[2] * nz, w3 = AZ[0] * nx + AZ[2] * nz
  const e1 = AX[1], e2 = AY[1], e3 = AZ[1], W = Math.hypot(w1, w3), E = Math.hypot(e1, e3), tw = Math.atan2(w3, w1)
  let low = Infinity
  const rs = b.rings, n = rs.length
  const last = rs[n - 1], end = Math.max(last[0], b.reach)
  for (let i = 0; i <= n; i++) {
    // (each ring, the last the cone's past them going on up at `lift` as far as it reaches)
    const r = i < n ? rs[i][0] : end, h = i < n ? rs[i][1] : last[1] + b.lift * (end - last[0])
    // (its lowest point, if that's far enough out; level, any of it that is)
    if (E > 1e-12) {
      const c = -e1 / E, s = -e3 / E
      if (r * (w1 * c + w3 * s) + h * w2 >= g) low = Math.min(low, h * e2 - r * E)
    } else if (r * W + h * w2 >= g) low = Math.min(low, h * e2)
    // (where it crosses the line)
    if (r * W > 1e-12) {
      const k = (g - h * w2) / (r * W)
      if (k >= -1 && k <= 1) {
        const d = Math.acos(k)
        low = Math.min(low, r * (e1 * Math.cos(tw + d) + e3 * Math.sin(tw + d)) + h * e2, r * (e1 * Math.cos(tw - d) + e3 * Math.sin(tw - d)) + h * e2)
      }
    }
    if (i === 0 || (i === n && end <= last[0])) continue
    // (the cone from the ring before to this one, up `k` for each out from `a` at its middle: where the line's cut through it is lowest. Along the
    // cut, at the turn `f` round, it's `(g - a w2) P(f) / Q(f) + a e2` (P and Q each a sine and a constant): the lowest where P'Q - PQ' is nothing,
    // al + be sin f + ga cos f = 0)
    const r0 = rs[i - 1][0], h0 = rs[i - 1][1]
    if (r - r0 < 1e-12) continue
    const k = (h - h0) / (r - r0), a = h0 - k * r0
    const al = e3 * w1 - e1 * w3, be = k * (e2 * w1 - e1 * w2), ga = k * (e3 * w2 - e2 * w3), R = Math.hypot(be, ga)
    if (R < 1e-12 || R < Math.abs(al)) continue
    const ps = Math.atan2(be, ga), dd = Math.acos(-al / R)
    low = Math.min(low, onCut(ps + dd, w1, w2, w3, e1, e2, e3, k, a, g, r0, r), onCut(ps - dd, w1, w2, w3, e1, e2, e3, k, a, g, r0, r))
  }
  return low
}
/** how high the line's cut through a cone (up `k` for each out from `a`) is at the turn `f` round, if that's on it between `r0` and `r1` out */
function onCut(f: number, w1: number, w2: number, w3: number, e1: number, e2: number, e3: number, k: number, a: number, g: number, r0: number, r1: number) {
  const cf = Math.cos(f), sf = Math.sin(f), Q = w1 * cf + w3 * sf + k * w2
  if (Math.abs(Q) < 1e-12) return Infinity
  const rr = (g - a * w2) / Q
  return rr >= r0 - 1e-9 && rr <= r1 + 1e-9 ? rr * (e1 * cf + e3 * sf + k * e2) + a * e2 : Infinity
}

/**
 * How high their feet must be (the frame's) for none of their bottom to be in the dais as they stand: as high as its top less the lowest of them over
 * it. Over it is within each of its edges: worked out for each edge on its own, all of them past that edge's line, and the least of those
 * (exactly, where the lowest of them past the edge nearest is beside that edge, not round its corner). -Infinity: none of them reaches it.
 * `rim`: how much higher than its top none of them may be while their middle's off it (its boards, a hair over its block: drawn as a plane over it,
 * to its edge), all of it with their middle as far off it as the flat of their bottom's wide, none with it at the edge or on it (where they stand on
 * the block's top as ever): not a frame's jump in how high they're drawn
 */
export function daisNeed(b: Bottom, s: Stance, d: Dais, rim = 0) {
  turnOf(s)
  const ps = d.pts, n = ps.length
  // (which way round the corners go: their edges' insides are to the left or to the right of them)
  let area = 0
  for (let i = 0; i < n; i++) { const p = ps[i], q = ps[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1] }
  const side = area > 0 ? 1 : -1
  let low = -Infinity, off = -Infinity
  for (let i = 0; i < n; i++) {
    const p = ps[i], q = ps[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez)
    if (len < 1e-12) continue
    // (its inward normal, and how far past its line (inward) from their middle it is)
    const nx = (-ez / len) * side, nz = (ex / len) * side, g = (p[0] - s.x) * nx + (p[1] - s.z) * nz
    low = Math.max(low, lowestPast(b, nx, nz, g))
    off = Math.max(off, g)
  }
  const flat = b.rings[0][0] * s.size
  return d.top + (rim > 0 && off > 0 ? rim * Math.min(1, off / flat) : 0) - low
}

/**
 * How high they stand there, upright (their bottom's middle as far over their feet as ever, flat on the dais's top over it): their feet's height for
 * their bottom to be no lower than over level floor, and no more of it in the dais's edge than nothing. -Infinity away from it. `size`: as Stance's
 */
export function daisStand(b: Bottom, x: number, z: number, size: number, d: Dais) {
  return daisNeed(b, upright(x, z, size), d) + b.rings[0][1] * size
}

/**
 * As daisNeed, but no deeper in the dais than their lean has them in any floor: leant far enough forward (or rocked), the front of their bottom's flat comes
 * down under their feet, in whatever they stand on (the staff's, worn out or hurried, as the shop's always had them: their feet on the floor, not their
 * lowest); as much in the dais's top as they're up on it, and no more in its edge, and they're not lifted over its top for it either
 */
export function daisNeedLeant(b: Bottom, s: Stance, d: Dais, rim = 0) {
  const need = daisNeed(b, s, d, rim)
  // (turned as daisNeed left it: the lowest of all of it)
  return need + Math.min(0, lowestPast(b, 1, 0, -Infinity))
}

const POSED: Stance = { x: 0, z: 0, yaw: 0, lean: 0, rock: 0, wide: 1, tall: 1, size: 1 }
/**
 * How high one stands by the dais (-Infinity away from it) leant anywhere from `least` to `most`, rocked `rock` give or take `by` (as their figure was the frame
 * before, and as far more or less as it may have gone by now), `wide` and `tall` as Stance's: as high as daisStand has them upright, and as high as none of
 * their bottom is in the dais's edge at the furthest of those (daisNeedLeant: no deeper in it than their lean has them in any floor; `rim`, its boards)
 */
export function daisPosed(b: Bottom, x: number, z: number, yaw: number, size: number, d: Dais, rim: number, least: number, most: number, rock: number, by: number,
  wide = 1, tall = 1) {
  let y = daisStand(b, x, z, size, d)
  const k = POSED
  k.x = x; k.z = z; k.yaw = yaw; k.size = size; k.wide = wide; k.tall = tall
  for (let i = 0; i < 4; i++) {
    k.lean = i < 2 ? most : least; k.rock = rock + (i % 2 ? by : -by)
    y = Math.max(y, daisNeedLeant(b, k, d, rim))
  }
  return y
}

/** how far (x, z) is off the dais past the furthest of its edges' lines (more than 0: off it, beside an edge as far as that; 0 or less: over it, as far in from the
 * nearest edge) */
export function daisOut(d: Dais, x: number, z: number) {
  const ps = d.pts, n = ps.length
  let area = 0
  for (let i = 0; i < n; i++) { const p = ps[i], q = ps[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1] }
  const side = area > 0 ? 1 : -1
  let off = -Infinity
  for (let i = 0; i < n; i++) {
    const p = ps[i], q = ps[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez)
    if (len < 1e-12) continue
    off = Math.max(off, ((p[0] - x) * -ez + (p[1] - z) * ex) * side / len)
  }
  return off
}
/** whether (x, z) is over the dais (within all its edges) */
export const overDais = (d: Dais, x: number, z: number) => daisOut(d, x, z) <= 0

/**
 * How far over the dais's block one's way has them `d` along it (its points, the frame's; how far along, as straight from each to the next), where that
 * stretch of it is on the floor's level: from one of its points on the customers' floor (`floor`) or the dais's block's top (`top`) to the next, nothing;
 * on its boards (`boards`: at one's own place on the dais), as far as they're come from or gone to them of their height over the block. Off it (a step, a
 * stair, the street): -1. There how high one stands is the floor's, up onto the dais and down off it as daisStand has it; not the way's own height
 */
export function wayLevel(pts: readonly { x: number; y: number; z: number }[], d: number, floor: number, top: number, boards: number) {
  const level = (y: number) => (Math.abs(y - floor) < 1e-4 || Math.abs(y - top) < 1e-4 ? 0 : Math.abs(y - boards) < 1e-4 ? boards - top : NaN)
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], seg = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    if (d <= seg || i === pts.length - 1) {
      const la = level(a.y), lb = level(b.y), t = seg > 1e-9 ? Math.min(1, Math.max(0, d / seg)) : 1
      return Number.isNaN(la) || Number.isNaN(lb) ? -1 : la + (lb - la) * t
    }
    d -= seg
  }
  return -1
}
