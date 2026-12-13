/**
 * The front's roofs as blender/facade.py and blender/fishroof.py build them, for the rain on them (item 1611, the owner's 「雨水落下時，屋頂也會
 * 有滑落感，它包含的是整個前段區」 over a picture of the front's eave seen from its end in the rain: the streaks falling past it, nothing on it):
 * where the tiles' troughs run, the way the water takes down each one, where it lets go of the eave, and how high the roof is under the rain
 * falling on it. Numbers only, in the models' own frames: the front's (the doorway's frame, before the front's let down: shopFront's
 * FACADE_DROP) and a little roof's (its origin the top of the arm it stands on: lanterns' FishLanternSide). They mirror the scripts'
 * measures: change them there, change them here (tests/bdd/roof-rain.test.ts; outside git, tests/e2e/_roof1611.mjs: rays down onto the
 * model's tiles down six troughs found them where these say within 0.3 mm; _roofclear1611.mjs: every point of the water's strips 2.3 mm or
 * more off the models' own triangles (facade.glb, fishRoof.glb read as they are), no edge of either through the other).
 *
 * Water runs downhill, so where it goes is the roof's shape. Down the straight eave either side, each trough's water runs the course faces and
 * over each lapped edge onto the next, over the end tiles and down the bargeboard's face, and drips off its foot. Over the doorway the eave
 * sweeps up (軒唐破風), higher at its edge than the roof's back: there its courses rise toward the edge, and the water on each runs back down
 * it to its top, against the lap over it, fills the troughs' backs and spills over the rolls sideways, off the hump either side, to the
 * shoulders' troughs, which take it down to the edge (the busiest drips). What falls on the arch's own top runs down its curve along the
 * bargeboard to where it's come down either side, and pours off there.
 */

export type P3 = [number, number, number]

// --- the front's eave (blender/facade.py) ---------------------------------------------------------------------------------------
const EAVE_X = [-0.95, 0.716] as const
const EAVE_Z = [0.237, 1.06] as const
const KARA_X = -0.12, KARA_HW = 0.64, KARA_H = 0.28, KARA_P = 1.3, KARA_FROM = 0.5
const ROOF_T = 0.05
const NT = Math.round((EAVE_X[1] - EAVE_X[0]) / 0.128)
/** a tile's width across the front */
export const TILE_W = (EAVE_X[1] - EAVE_X[0]) / NT
const NC = 6
const PROF_U = [0, 0.34, 0.68, 0.84], PROF_H = [0.024, 0.01, 0.024, 0.042]
/** each course's lower edge lapped up over the next */
export const LAP = 0.012
/** where the tiles' columns are set out from (a trough's hollow on the crown) */
const X0 = KARA_X - 0.34 * TILE_W - Math.ceil((KARA_X - 0.34 * TILE_W - EAVE_X[0]) / TILE_W) * TILE_W
/** the band's foot rail over the roof's back (雨押さえ, FacadeFrame's), out to here: the tiles go on in under it */
export const FLASHING_Z = 0.36
/** the end tiles' band along the edge (軒平瓦, FacadeEaveTiles): its back and front faces, its top over the boards' top at the edge */
export const BAND = { z0: EAVE_Z[1] - 0.004, z1: EAVE_Z[1] + 0.022, top: 0.03 }
/** the bargeboard along the front of the eave (唐破風板, FacadeGable): its back and front faces, its top and its foot under the boards' top */
export const BARGE = { z0: EAVE_Z[1] + 0.024, z1: EAVE_Z[1] + 0.046, top: -0.002, foot: -0.077 }

export const under = (z: number) => 2.56 - (0.16 * (z - 0.2)) / 0.8
/** the swept-up edge's height over the straight eave at x (軒唐破風) */
export function bell(x: number) {
  const s = Math.abs(x - KARA_X) / KARA_HW
  return s >= 1 ? 0 : KARA_H * Math.pow((1 + Math.cos(Math.PI * s)) / 2, KARA_P)
}
export const lift = (x: number, z: number) => (z <= KARA_FROM ? 0 : bell(x) * Math.pow((z - KARA_FROM) / (EAVE_Z[1] - KARA_FROM), 1.6))
/** the boards' top at (x, z) */
export const boardTop = (x: number, z: number) => under(z) + ROOF_T + lift(x, z)
/** the point h over the boards' top at (x, z), out along its normal across the front (the tiles stand square to the sweep) */
export function surf(x: number, z: number, h: number): [number, number] {
  const d = 1e-4, k = (boardTop(x + d, z) - boardTop(x - d, z)) / (2 * d), n = Math.hypot(1, k)
  return [x - (h * k) / n, boardTop(x, z) + h / n]
}
/** how high the line of points h over the boards' top (along their normal, at z) is where it passes x */
export function surfYAt(x: number, z: number, h: number) {
  let x0 = x
  for (let i = 0; i < 8; i++) x0 += x - surf(x0, z, h)[0]
  return surf(x0, z, h)[1]
}
/** the tiles' height over the boards at x across the front: a trough's two sides and its hollow, a roll's crest */
export function profH(x: number) {
  const u = ((((x - X0) / TILE_W) % 1) + 1) % 1
  for (let j = 0; j < 4; j++) {
    const u0 = PROF_U[j], u1 = j < 3 ? PROF_U[j + 1] : 1, h0 = PROF_H[j], h1 = j < 3 ? PROF_H[j + 1] : PROF_H[0]
    if (u <= u1) return h0 + ((h1 - h0) * (u - u0)) / (u1 - u0)
  }
  return PROF_H[0]
}
/** the courses' edges down the slope (z): six courses */
export const COURSES = Array.from({ length: NC + 1 }, (_, c) => EAVE_Z[0] + ((EAVE_Z[1] - EAVE_Z[0]) * c) / NC)
/** every trough's hollow across the front (x): the whole of each between the eave's two ends, from its south end to its north */
export const TROUGHS: number[] = []
for (let i = 0; i < NT + 3; i++) {
  const a = X0 + i * TILE_W, m = a + 0.34 * TILE_W, b = a + 0.68 * TILE_W
  if (a > EAVE_X[0] + 0.008 && b < EAVE_X[1] - 0.008) TROUGHS.push(m)
}
/** the ridge plate's plinth on the crown (FacadeOnita's base: between the rolls either side of the crown, 2 mm in from their round ends, from
 * z1 - 0.03 out to the bargeboard, its foot into the end tiles and the board's top) */
const ROLLS_X = Array.from({ length: NT + 3 }, (_, i) => X0 + (i + 0.84) * TILE_W)
export const PLINTH_X = [
  Math.max(KARA_X - 0.048, ...ROLLS_X.filter((x) => x < KARA_X).map((x) => x + 0.026)),
  Math.min(KARA_X + 0.048, ...ROLLS_X.filter((x) => x > KARA_X).map((x) => x - 0.026)),
] as const
export const PLINTH_Z = EAVE_Z[1] - 0.03
/** the rain's way by the door's bamboo (x along the front, in the doorway's frame): no drop falls through it (doorRain's streaks keep out of it
 * as well, up to 1.4 out to the street) */
export const BAMBOO_X = [0.38, 1.02] as const

/** how high the roof is over (x, z) in the front's frame, for the rain falling on it: over the rolls' crests (a streak ends there, not in a
 * tile), or null where it isn't over the roof */
export function roofTopAt(x: number, z: number) {
  if (x < EAVE_X[0] || x > EAVE_X[1] || z < EAVE_Z[0] || z > EAVE_Z[1]) return null
  return boardTop(x, z) + PROF_H[3] + LAP
}

// --- the water's ways --------------------------------------------------------------------------------------------------------------
/** how far the water's film is off what it runs on (along the tiles' normal across the front, as the model sets its tiles off the boards;
 * tests/e2e/_roofclear1611.mjs, outside git, measured how near it comes to the model's own faces) */
export const FILM = 0.005
/** how far either side of a trough's hollow its water reaches (in tiles: the trough's sides are 0.34 of one off it) */
const ACROSS = 0.17
/** how far out past a lapped edge the water spills onto the next course (its fall clear of the lap's corner) */
export const OVER_LAP = 0.008
/** a course face rising more than this toward the edge along a trough holds the water back: it runs back down it to the course's top, against
 * the lap over it (less, the water's own depth and the rain behind it carry it over) */
export const POOL_RISE = 0.008
/** a row across the water: its two edges and its middle; how far the water's come to it (along its middle) and how full of water it is
 * there (0..1: the light it shows) */
export type FlowRow = { pts: [P3, P3, P3]; s: number; full: number }
/** a way the water runs: its rows, from where it starts; where it lets go, if it does (null: it runs on into another), and how much water
 * that is against a plain trough's (`share`) */
export type Flow = { rows: FlowRow[]; drip: P3 | null; share: number }

const smooth = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
const dist3 = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** rows with how far along each is (its middle's way), each as full as `full(s, i, end)` says */
function along(ways: [P3, P3, P3][], full: (s: number, i: number, end: number) => number): FlowRow[] {
  let s = 0
  const rows = ways.map((pts, i) => { if (i > 0) s += dist3(ways[i - 1][1], pts[1]); return { pts, s, full: 0 } })
  rows.forEach((r, i) => { r.full = full(r.s, i, s) })
  return rows
}
/** the point h over course c's face (along the boards' normal across the front) where it's over the tiles' profile at xx, at z: straight
 * between its top row and its lapped lower one, as the model has it (a row at a time, the sweep's curve between) */
function onFace(c: number, xx: number, z: number, h: number): P3 {
  const za = COURSES[c], zb = COURSES[c + 1], t = (z - za) / (zb - za)
  const [ax, ay] = surf(xx, za, profH(xx) + h), [bx, by] = surf(xx, zb, profH(xx) + LAP + h)
  return [ax + (bx - ax) * t, ay + (by - ay) * t, z]
}
/** how much course c rises toward the edge along the trough at x, its lapped foot over its top (the swept-up middle, 軒唐破風) */
export const riseOf = (c: number, x: number) => onFace(c, x, COURSES[c + 1], 0)[1] - onFace(c, x, COURSES[c], 0)[1]
/** whether course c rises toward the edge along the trough at x: its water runs back to its top */
export const rises = (c: number, x: number) => riseOf(c, x) > POOL_RISE
/** a roll's height over the trough beside it: water held back deeper than this spills over it sideways */
export const ROLL = PROF_H[3] - PROF_H[1]
/** the courses whose tops gather the hump's water at the crown, held back deeper than the rolls: it spills over them sideways (a course that
 * rises less, its water fills its top and runs on over its foot) */
export const CORNER_COURSES = Array.from({ length: NC }, (_, c) => c).filter((c) => c > 0 && riseOf(c, KARA_X) > ROLL)
/** a row across the trough at x on course c's face at z */
const acrossTrough = (c: number, x: number, z: number): [P3, P3, P3] =>
  [-ACROSS, 0, ACROSS].map((du) => onFace(c, x + du * TILE_W, z, FILM)) as [P3, P3, P3]
const START_Z = FLASHING_Z + 0.005, END_Z = BAND.z0 - 0.003

/** the water down the trough whose hollow is at x, in the front's frame (before it's let down): from in front of the band's foot rail, down
 * each course on its own straight face and over each lapped edge onto the next; if a course rises toward the edge, onto its top and no
 * further (there it runs off sideways: cornerFlow); otherwise on over the end tiles' band, down its face, over the bargeboard's top and down
 * its face to its foot, where it drips off */
export function troughFlow(x: number): Flow {
  const ways: [P3, P3, P3][] = []
  let held = -1
  for (let c = 0; c < NC; c++) {
    if (COURSES[c + 1] <= START_Z) continue
    if (c > 0 && rises(c, x)) { ways.push(acrossTrough(c, x, COURSES[c] + OVER_LAP)); held = c; break }
    ways.push(acrossTrough(c, x, c === 0 || COURSES[c] < START_Z ? Math.max(COURSES[c], START_Z) : COURSES[c] + OVER_LAP), acrossTrough(c, x, Math.min(COURSES[c + 1], END_Z)))
  }
  const runs = ways.length
  let drip: P3 | null = null
  if (held < 0) {
    // (over the edge straight down where it reaches it: its three points' x, each surface's height there)
    const xs = ways[runs - 1].map((p) => p[0])
    const edge = (zAt: number, h: number): [P3, P3, P3] => [0, 1, 2].map((i) => [xs[i], surfYAt(xs[i], EAVE_Z[1], h), zAt]) as [P3, P3, P3]
    // (up over the end tiles' band at its back, across its top, off its front edge onto the bargeboard's top (the round end tiles beside it,
    // between the troughs), across that and down its face: 3 mm and more off them (_roofclear1611.mjs); where it ran down the band's face, 1.5)
    ways.push(edge(END_Z, BAND.top + FILM), edge(BAND.z1 - 0.004, BAND.top + FILM), edge(BAND.z1 + 0.004, BAND.top + FILM - 0.006),
      edge(BARGE.z0 + 0.01, BARGE.top + FILM), edge(BARGE.z1 + 0.003, BARGE.top + FILM), edge(BARGE.z1 + 0.003, BARGE.foot))
    drip = [xs[1], surfYAt(xs[1], EAVE_Z[1], BARGE.foot) - 0.004, BARGE.z1 + 0.004]
  }
  // (fuller the further it's come down (more water gathered on the way), coming in from under the flashing; the curtain down the eave's front
  // full, a little less at its foot as it leaves in drops; held at a course's top, into the water standing there: all of it where it stays,
  // half where it's taken on sideways, cornerFlow's)
  const fade = held < 0 ? 0 : CORNER_COURSES.includes(held) ? 0.5 : 1
  const rows = along(ways, (s, i, end) => (i < runs ? smooth(0, 0.1, s) * (0.5 + 0.5 * Math.min(1, s / 0.75)) : i === ways.length - 1 ? 0.85 : 1)
    * (1 - fade * smooth(end - 0.03, end, s)))
  return { rows, drip, share: 1 }
}

/** on a course that rises toward the edge (the swept-up middle), the water down the trough at x runs back: from the course's lapped foot to
 * its top, against the lap over it (into the water standing there: half of it where it's taken on sideways, cornerFlow's) */
export function backFlow(c: number, x: number): Flow {
  // (from in front of the end tiles' band on the last course, and of the ridge plate's plinth on the crown's)
  const plinth = x + ACROSS * TILE_W > PLINTH_X[0] && x - ACROSS * TILE_W < PLINTH_X[1]
  const z0 = Math.min(COURSES[c + 1] - 0.004, END_Z - 0.003, plinth ? PLINTH_Z - 0.005 : Infinity), z1 = COURSES[c] + OVER_LAP, n = 3
  const fade = CORNER_COURSES.includes(c) ? 0.5 : 1
  const ways = Array.from({ length: n + 1 }, (_, i) => acrossTrough(c, x, z0 + ((z1 - z0) * i) / n))
  return { rows: along(ways, (s, _i, end) => smooth(0, 0.03, s) * (0.35 + 0.35 * (s / end)) * (1 - fade * smooth(end - 0.025, end, s))), drip: null, share: 0 }
}

/** how far in front of the lap over a course its corner's water runs (z), either side of it */
const CORNER_Z = 0.015, CORNER_W = 0.011
/** the troughs' indices either side of the crown's (TROUGHS) */
const CROWN = TROUGHS.findIndex((x) => Math.abs(x - KARA_X) < 1e-6)
/** where the water gathered at a rising course's top runs out to along it (`side` -1 south, 1 north): the first trough out from the crown
 * whose course doesn't rise, which takes it down to the edge (null where it never stops rising: not on this front) */
export function cornerEnd(c: number, side: -1 | 1) {
  for (let j = CROWN + side; j >= 0 && j < TROUGHS.length; j += side) if (!rises(c, TROUGHS[j])) return TROUGHS[j]
  return null
}
/** the water gathered at the top of course c, where it rises more than the rolls (against the lap over it), running off sideways (`side` -1
 * south, 1 north) from the crown out over the rolls, as each trough's back fills and spills over into the next one down, to the shoulder's
 * trough (cornerEnd), which takes it on down to the edge (null: a course that doesn't hold it back so) */
export function cornerFlow(c: number, side: -1 | 1): Flow | null {
  const end = cornerEnd(c, side)
  if (end === null || riseOf(c, KARA_X) <= ROLL) return null
  // (its places across the front: every corner of the tiles' profile between, and no more than 2 cm apart)
  const x0 = KARA_X + side * 0.006, xs: number[] = [x0]
  const corners: number[] = []
  for (let i = -2; i < NT + 3; i++) for (const u of PROF_U) corners.push(X0 + (i + u) * TILE_W)
  corners.filter((x) => (x - x0) * side > 0.002 && (end - x) * side > 0.002).sort((a, b) => (a - b) * side).concat(end).forEach((x) => {
    const last = xs[xs.length - 1], n = Math.ceil(Math.abs(x - last) / 0.02)
    for (let k = 1; k <= n; k++) xs.push(last + ((x - last) * k) / n)
  })
  const z = COURSES[c] + CORNER_Z
  const ways = xs.map((x) => [onFace(c, x, z - CORNER_W, FILM), onFace(c, x, z, FILM), onFace(c, x, z + CORNER_W, FILM)] as [P3, P3, P3])
  return { rows: along(ways, (s, _i, all) => smooth(0, 0.04, s) * (0.45 + 0.4 * (s / all))), drip: null, share: 0 }
}

/** the arch's own water (`side` -1 its south half, 1 its north): what falls on the bargeboard's top in front of the round end tiles runs
 * from beside the ridge plate's plinth down the arch's curve to where it's come down near the straight eave (ARCH_SPILL out from the crown),
 * then over the board's front and down its face; and pours off its foot there */
export const ARCH_SPILL = 0.47
const ARCH_Z = [BARGE.z1 - 0.015, BARGE.z1 - 0.009, BARGE.z1 - 0.003] as const
export function archFlow(side: -1 | 1): Flow {
  const x0 = side < 0 ? PLINTH_X[0] - 0.004 : PLINTH_X[1] + 0.004, x1 = KARA_X + side * ARCH_SPILL
  const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 0.02))
  const ways: [P3, P3, P3][] = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = surfYAt(x, EAVE_Z[1], BARGE.top + FILM)
    ways.push([[x, y, ARCH_Z[0]], [x, y, ARCH_Z[1]], [x, y, ARCH_Z[2]]])
  }
  const runs = ways.length
  // (over the board's front edge and down its face, a finger's width of it: across it along the front now)
  const wide = 0.01, face = (zAt: number, h: number): [P3, P3, P3] =>
    [-wide, 0, wide].map((d) => [x1 + d, surfYAt(x1 + d, EAVE_Z[1], h), zAt]) as [P3, P3, P3]
  ways.push(face(BARGE.z1 + 0.003, BARGE.top + FILM), face(BARGE.z1 + 0.003, BARGE.foot))
  const rows = along(ways, (s, i) => i < runs ? smooth(0, 0.06, s) * (0.4 + 0.3 * (i / (runs - 1))) : i === runs ? 0.75 : 0.65)
  return { rows, drip: [x1, surfYAt(x1, EAVE_Z[1], BARGE.foot) - 0.004, BARGE.z1 + 0.004], share: 0.5 }
}

/** all the front's water: down every trough (and back down the hump's rising courses), along the corners of the hump's courses off to its
 * shoulders, along the arch's top; the shoulders' troughs given the water the corners bring them */
export function frontFlows(): Flow[] {
  const out: Flow[] = []
  const brought = new Map<number, number>()
  for (const c of CORNER_COURSES) for (const side of [-1, 1] as const) {
    const f = cornerFlow(c, side)
    if (!f) continue
    out.push(f)
    const end = cornerEnd(c, side)!
    brought.set(end, (brought.get(end) ?? 0) + 1)
  }
  for (const x of TROUGHS) {
    const f = troughFlow(x)
    f.share = 1 + 0.6 * (brought.get(x) ?? 0)
    out.push(f)
    for (let c = 1; c < NC; c++) if (rises(c, x)) out.push(backFlow(c, x))
  }
  out.push(archFlow(-1), archFlow(1))
  return out
}

/** where the front's water lets go of its eave (its frame before it's let down) and how much water comes to each (1 a plain trough's): every
 * trough's end that reaches the edge and the arch's two ends, but over the door's bamboo (no drop falls through it) */
export function frontDrips() {
  const out: { at: P3; share: number }[] = []
  for (const f of frontFlows()) if (f.drip && !(f.drip[0] > BAMBOO_X[0] && f.drip[0] < BAMBOO_X[1])) out.push({ at: f.drip, share: f.share })
  return out
}

// --- the little roofs over the side fish lanterns (blender/fishroof.py) ----------------------------------------------------------
const FISH_PITCH = (26 * Math.PI) / 180
/** half its width (ridge to eave, along the front), half its depth (gable to gable), the boards' underside at the ridge, the slab's upright
 * thickness, the ridge cap's half width, the rolls down each slope (in its picture: the pans between them), the slope */
export const FISH_ROOF = { w2: 0.11, d2: 0.17, u0: 0.04 + 0.022, t: 0.016 / Math.cos(FISH_PITCH), cap: 0.016, rolls: 5, tan: Math.tan(FISH_PITCH) }
const fishUnder = (x: number) => FISH_ROOF.u0 - Math.abs(x) * FISH_ROOF.tan
export const fishTop = (x: number) => fishUnder(x) + FISH_ROOF.t
/** the pans' middles across a little roof (z): between its rolls */
export const FISH_PANS = Array.from({ length: FISH_ROOF.rolls - 1 }, (_, k) => -FISH_ROOF.d2 + ((k + 1) * 2 * FISH_ROOF.d2) / FISH_ROOF.rolls)
/** a pan's water across it, either side of its middle */
const FISH_ACROSS = 0.014
/** how much water reaches a little roof's pan's end against a trough's of the front's (its catchment: a pan's share of a short slope against
 * a tile's width the eave's whole depth down) */
export const FISH_SHARE = (((2 * FISH_ROOF.d2) / FISH_ROOF.rolls) * FISH_ROOF.w2) / (TILE_W * (EAVE_Z[1] - FLASHING_Z))
/** the water down one slope's pan (`side` -1 the slope toward -x, 1 toward +x) at z, in the little roof's frame: from just past the ridge
 * cap's foot down the slope, over the eave's corner and down its edge (its round ends' face) to its foot, where it drips off */
export function fishFlow(side: -1 | 1, z: number): Flow {
  const sn = Math.sin(FISH_PITCH), cs = Math.cos(FISH_PITCH), { w2, cap } = FISH_ROOF
  const row = (x: number, y: number): [P3, P3, P3] => [[x, y, z - FISH_ACROSS], [x, y, z], [x, y, z + FISH_ACROSS]]
  const onSlope = (x: number) => row(side * (x + sn * FILM), fishTop(x) + cs * FILM)
  const rows = along([onSlope(cap + 0.008), onSlope(w2 - 0.004), row(side * (w2 + 0.003), fishTop(w2) + 0.002), row(side * (w2 + 0.003), fishUnder(w2))],
    (_s, i) => [0, 0.8, 0.9, 0.75][i])
  return { rows, drip: [side * (w2 + 0.003), fishUnder(w2) - 0.003, z], share: FISH_SHARE }
}
/** where a drip off the till's side little roof lands (the doorway's frame's y, look-door's), by its slope (-1 out past the front's end, 1
 * toward the doorway) and pan (FISH_PANS): measured, tests/e2e/_roofab1611.mjs (outside git: rays down from under its eave onto what's
 * solid there, its pieces where they stand by default): the front's foot, the stone plinth before it, the gravel, and the rim of the stone
 * lantern's hat (null: the gravel, doorRain's ground) */
export const FISH_LANDS: Record<-1 | 1, (number | null)[]> = { [-1]: [0.02, -0.323, null, null], 1: [0.02, -0.323, null, 0.487] }
