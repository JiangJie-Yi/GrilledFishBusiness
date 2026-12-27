// (item 1431) Everyone else over the door's steps and the genkan's edges (the owner has his own: game/staff/doorSteps, item 1430): the
// customers, the takeaways and riders, those for the bench, the staff on their way in and home, the stock keeper out with the bins' bags.
// Each stood as high as the floor right under their middle (bar's genkanY), and they're 0.4 across: their middle past a step's edge, they were
// down the whole of it with their back still over it, and coming in their front was in the next one up, up to 0.24 in the stone. Pure.
//
// The way in's own frame and units (shops/grill/bar's doorAt, half the world's): `x` along the front (the till at its -x end), `z` out to the
// street, heights over the room's floor. Who's where in it: shops/grill/guestbar/doorStand.
import { keep } from '@/game/system/hotKeep'
import { PAY_STEP } from './payStep'

/** something underfoot there: from where to where, how high one stands on it, and how high their soft shadow lies while their middle's over it */
export type Slab = { x0: number; x1: number; z0: number; z1: number; top: number; shade: number }
const slab = (x0: number, x1: number, z0: number, z1: number, top: number, shade = top): Slab => ({ x0, x1, z0, z1, top, shade })
const FAR = 99
/** how wide the genkan, the door's sill and its two steps are: from the till's edge to the wall */
const WIDE = [-0.73, 0.505] as const
/** the genkan's edge by the till: the room's floor goes on past it, up to the till, as high as the genkan's front edge; nobody steps up there */
export const TILL_EDGE = { x: -0.712, from: -0.834, to: 0.46 } as const
/** (item 1977) how high the ground is there itself: for one walking on it further along the front than the steps and the genkan reach */
export function groundTop(x: number, z: number) {
  for (let i = 0; i < DOOR_GROUND.length; i++) {
    const s = DOOR_GROUND[i]
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s.top
  }
  return 0
}
/**
 * What's underfoot, the highest first (as drawn there, every face of it laid on a grid of 0.005: tests/e2e/_tops1431.mjs outside git): the beam
 * the room's floor ends in, a hair over it, and the floor; the genkan's rug, the sliding door's rail, the genkan's stones, the door's sill and
 * the band of stone under it; the two stone steps; the curb of the gravel bed, before it and at its side; the stepping stone in the bed and the one
 * out past it; the bed; the street's earth. Where everyone already stood as high as it's drawn (bar's genkanY), as high as they did; the
 * genkan's stones 0.0075 higher (their bottoms were in the stones as they leant into a step), and what genkanY leaves out
 */
// (the shadows: all over the genkan as high as its rug, or the rail and the sill would be over them; all over the bed and its curb as high as the
// stepping stone in it, as the owner's: on the curb, a quarter as wide as the shadow, most of it would hang in the air either side)
// (item 1953: and the small step before the till over all of them, its treads)
export const DOOR_GROUND: readonly Slab[] = [
  ...PAY_STEP.treads.map((t) => slab(PAY_STEP.x0, t.x, PAY_STEP.z0, PAY_STEP.z1, t.top)),
  slab(-FAR, FAR, -0.889, -0.834, 0.002),
  slab(-FAR, FAR, -FAR, -0.889, 0),
  slab(-0.705, 0.24, -0.834, -0.11, -0.086),
  slab(...WIDE, 0.385, 0.431, -0.0865, -0.086),
  slab(...WIDE, -0.834, 0.385, -0.0925, -0.086),
  slab(...WIDE, 0.431, 0.461, -0.098, -0.086),
  slab(...WIDE, 0.461, 0.471, -0.118, -0.228),
  slab(...WIDE, 0.471, 0.671, -0.228),
  slab(...WIDE, 0.671, 0.881, -0.341),
  slab(-FAR, 0.585, 1.291, 1.341, -0.418, -0.4435),
  slab(0.535, 0.585, 0.6, 1.341, -0.418, -0.4435),
  slab(-0.265, 0.04, 0.975, 1.205, -0.4435),
  slab(-0.22, 0.075, 1.38, 1.605, -0.4435),
  slab(-FAR, 0.535, 0.471, 1.291, -0.45, -0.4435),
  slab(-FAR, FAR, -FAR, FAR, -0.462),
]
/** where it's these that are underfoot: from the room's floor just in from the genkan (by the till too) to the street before it; in the genkan, between the
 * till's edge and the wall (a customer's never up on the till's side of that edge, whichever way they've stepped aside) */
// (by the till too for the staff: by genkanY the genkan's 0.02 wider there than it's drawn, and one walking along its beam to the till went 0.03 down into it
// for a frame; pressed or worn out, their front edge was up to 0.025 in the boards)
export const atDoorGround = (x: number, z: number, body: Body) => z > -1.15 && z < 2.6 && (z < 0.471 ? x > (body === 'guest' || z < TILL_EDGE.from ? -1.05 : TILL_EDGE.x) && x < WIDE[1] : x > -1.1 && x < 1.1)

/**
 * A grown-up's round bottom (no legs to them), theirs and the staff's: how far up off where they stand it is, so far from under their middle ([how
 * far, how far up]; further out than the last of them, on up at LIFT). 0.004 to 0.008 under the rings of their bodies as modelled
 * (tests/e2e/_rings1431.mjs outside git; tests/bdd/door-ground has them as measured); one drawn smaller (a child, a grandmother), as much less
 */
const SOLES = {
  guest: [[0.066, 0], [0.173, 0.068]],
  staff: [[0.066, 0], [0.128, 0.026], [0.173, 0.068]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>
export type Body = keyof typeof SOLES
/** how steep they go up a step or down it at the most (how far up, over how far along) */
const LIFT = 2
/** how far they lean forward as they walk (FolkFigure's and StaffFigure's, radians): leant, what's before them is that much lower */
export const WALK_LEAN = 0.08
/** how much of their lean as it was the frame before is there still, at the least: they straighten up by an eighth a frame as they stop */
export const LEAN_KEPT = 0.85
/** how far forward a takeaway's little bow of thanks at the till has them, `k` of the way through it (FolkFigure's `bow`; radians) */
export const thanksLean = (k: number) => (k > 0 && k < 1 ? Math.sin(Math.PI * k) * 0.24 : 0)
/** how much higher one leant so far about their feet is (a grown-up), than stood up straight: as much as their front would be in the floor, the lowest of
 * their rings there (the innermost, the flat of their bottom, is off the floor enough for a walk's lean already) */
function leantUp(body: Body, lean: number) {
  const s: readonly (readonly [number, number])[] = SOLES[body]
  let up = s[0][0] * Math.max(0, lean - WALK_LEAN)
  for (let i = 1; i < s.length; i++) up = Math.max(up, s[i][0] * lean - s[i][1])
  return up
}
/**
 * What hangs low on some of the customers, its underside as modelled, a grown-up's, in their own frame (tests/e2e/_hung1431.mjs outside git): its middle (x to
 * their left, z before them), how far it goes each way from it, and how far up it is: 0.005 under it as drawn, with their weight on the foot that has it the lowest
 * (stood, they sway by 0.035 from one to the other: FolkFigure's WEIGHT_SWAY). A guitar's bag comes down to
 * 0.076 off the floor and goes 0.31 behind them, half as far again as their back: on their bottom alone they were down a step with it still in the edge, up to 0.065
 */
export type Hung = { x: number; z: number; w: number; l: number; up: number }
const HUNG: Record<string, Hung> = {
  guitar: { x: -0.02, z: -0.253, w: 0.12, l: 0.054, up: 0.069 },
  // (item 1864: the shopping bags are in the hand now, held up over the steps with it (FolkFigure's TOTE_OVER), as a briefcase is)
  randoseru: { x: 0, z: -0.285, w: 0.11, l: 0.085, up: 0.151 },
  backpack: { x: 0, z: -0.26, w: 0.13, l: 0.07, up: 0.157 },
  // (item 1946: slung across the back and hanging at the hip: a school's enamel bag, the postman's; the foot of a bat's case)
  bagShirasagi: { x: 0.045, z: -0.352, w: 0.135, l: 0.055, up: 0.175 },
  postbag: { x: 0.05, z: -0.35, w: 0.142, l: 0.065, up: 0.178 }, postbagGreen: { x: 0.05, z: -0.35, w: 0.142, l: 0.065, up: 0.178 },
  batcase: { x: -0.1, z: -0.33, w: 0.06, l: 0.05, up: 0.135 },
}
/** how far up the sides of what hangs on them, from its underside, a step's edge may be */
const SIDES = 0.1
/** what one with these on them has hanging low (scene/people/FolkFigure's `acc`), if anything */
export const hungOn = (acc: readonly string[]): Hung | null => { for (const a of acc) if (HUNG[a]) return HUNG[a]; return null }
/** each customer's, by their id, changed in place every frame: how far they're leant forward as they're drawn (`tilt`, radians) and what hangs low on them
 * (`hung`), their figure's own (scene/people/FolkFigure; the staff's lean is on whoever moves them, StaffFigure's `tilt`); how far up their figure's to
 * hold its hands (`up`, handsUp), the shop's */
// (item 1800: and where their head is in the world and which way they face (sat, the way their seat does; atan2(x, z)), as last drawn: whether the
// TV's to be seen from there (shops/grill/roasting/tvRound))
export const FOLK_STANCE = keep(import.meta.hot, 'FOLK_STANCE', new Map<number, { tilt: number; up: number; hung: Hung | null; x: number; y: number; z: number; facing: number }>())
/** how far up one holds their hands there, out so far (0 at their sides as ever, 1): up from before the steps till they're on the room's floor. At their
 * sides, a briefcase went 0.07 into the step ahead of them, a child's hand into the sill */
export const handsUp = (z: number) => Math.min(1, Math.max(0, Math.min((1.9 - z) / 0.4, (z + 1.15) / 0.2)))

/**
 * How far up off where they stand their bottom is, (dx, dz) from under their middle, leant (leanX, leanZ: which way and how far, radians). Leant, they're
 * turned about their feet: each ring of them over that way by as much as it's up, and its points down by as much as they're out that way
 */
export function soleUp(body: Body, size: number, dx: number, dz: number, leanX = 0, leanZ = 0) {
  const s: readonly (readonly [number, number])[] = SOLES[body], x = dx / size, z = dz / size, ll = leanX * leanX + leanZ * leanZ, low = x * leanX + z * leanZ
  let a = s[0]
  if (x * x + z * z <= a[0] * a[0]) return -size * low
  for (let i = 1; ; i++) {
    // (between two rings, `k` up for each out: how far out, r, is the ring that (x, z) is on, gone over with the lean: |(x, z) - up * lean| = r)
    const b = s[i], k = b ? (b[1] - a[1]) / (b[0] - a[0]) : LIFT, at0 = a[1] - k * a[0]
    const qx = x - at0 * leanX, qz = z - at0 * leanZ, qq = qx * qx + qz * qz, ql = k * (qx * leanX + qz * leanZ), d = ql * ql + (1 - k * k * ll) * qq
    // (leant so far that their back's past upright (a worn-out one's bow goodbye, 0.57), none of them is that far behind: nothing to be in)
    const to = d < 0 ? 0 : ql + Math.sqrt(d), r = to > 0 ? qq / to : Infinity
    if (!b || r <= b[0]) return size * (Math.max(0, at0 + k * r) * (1 + ll) - low)
    a = b
  }
}

/**
 * How high one stands there: as low as their bottom lets them be with none of it in what's under it, so always rested on something. Going out, on
 * the step behind them till their back's off its edge, then down to the next; coming in, up on the next before their middle's there, as
 * their front comes to it. `leanX`, `leanZ`: how they're leant; `behind`: how much of it their back's sure to be higher by
 */
export function doorStandY(x: number, z: number, body: Body, size: number, leanX: number, leanZ: number, behind = LEAN_KEPT) {
  let y = -Infinity
  for (let i = 0; i < DOOR_GROUND.length; i++) {
    const s = DOOR_GROUND[i]
    if (s.top <= y) break
    const dx = x < s.x0 ? s.x0 - x : x > s.x1 ? s.x1 - x : 0, dz = z < s.z0 ? s.z0 - z : z > s.z1 ? s.z1 - z : 0
    const k = dx * leanX + dz * leanZ < 0 ? behind : 1
    y = Math.max(y, s.top - Math.max(0, soleUp(body, size, dx, dz, k * leanX, k * leanZ)))
  }
  return y + size * leantUp(body, Math.sqrt(leanX * leanX + leanZ * leanZ))
}

/**
 * How high one stands there for what hangs low on them to be in nothing: on the highest of what's under any of it. `faceX`, `faceZ`: the way they face;
 * `leanX`, `leanZ`: which way they're leant and how far (radians), all of it turned about their feet with them
 */
export function hungStandY(x: number, z: number, h: Hung, size: number, faceX: number, faceZ: number, leanX: number, leanZ: number) {
  const up = h.up * size, ax = Math.abs(faceX), az = Math.abs(faceZ)
  const lean = Math.sqrt(leanX * leanX + leanZ * leanZ), ux = lean > 0 ? leanX / lean : 0, uz = lean > 0 ? leanZ / lean : 0, sin = Math.sin(lean), cos = Math.cos(lean)
  /** how much of the way they're leant is across them, and along the way they face */
  const la = Math.abs(faceZ * ux - faceX * uz), lf = Math.abs(faceX * ux + faceZ * uz)
  // (its middle from under theirs (to their left: (faceZ, -faceX)), and how far over it goes with the lean: its sides further the higher up them, as far up
  // as a step's edge may come: SIDES)
  const dx = (h.x * faceZ + h.z * faceX) * size, dz = (h.z * faceZ - h.x * faceX) * size, on = dx * ux + dz * uz, more = (SIDES * size * sin) / 2
  const go = on * (cos - 1) + up * sin + more, cx = x + dx + go * ux, cz = z + dz + go * uz, w = h.w * size + more * la, l = h.l * size + more * lf
  // (the part of it furthest over that way is the lowest)
  const off = up * cos - (on + size * (h.w * la + h.l * lf)) * sin
  for (let i = 0; i < DOOR_GROUND.length; i++) {
    const s = DOOR_GROUND[i], sx = (s.x1 - s.x0) / 2, sz = (s.z1 - s.z0) / 2, mx = (s.x0 + s.x1) / 2 - cx, mz = (s.z0 + s.z1) / 2 - cz
    // (two oblongs, one turned against the other, are apart if they are along one of their four sides)
    if (Math.abs(mx) < sx + az * w + ax * l && Math.abs(mz) < sz + ax * w + az * l
      && Math.abs(mx * faceZ - mz * faceX) < w + sx * az + sz * ax && Math.abs(mx * faceX + mz * faceZ) < l + sx * ax + sz * az) return s.top - off
  }
  return -Infinity
}

/**
 * How near the till one's drawn at the nearest, down in the genkan and `y` high there: their side off its edge (TILL_EDGE), which comes a tenth up
 * them; -Infinity where there's no edge by them. Up on the room's floor already (or coming up to it), as near as they like
 */
export function tillOff(z: number, y: number, body: Body, size: number, leanX: number) {
  const up = -y
  if (z < TILL_EDGE.from || z > TILL_EDGE.to || up <= 0) return -Infinity
  // (how far out from their middle they come at the edge's height: the ring of them that's as high there, leant that way, gone over with it)
  const s: readonly (readonly [number, number])[] = SOLES[body], lean = Math.max(0, -leanX), h = up / size
  let a = s[0], r = -1
  for (let i = 1; r < 0; i++) {
    const b = s[i], k = b ? (b[1] - a[1]) / (b[0] - a[0]) : LIFT, at = k > lean ? a[0] + (h - a[1] + lean * a[0]) / (k - lean) : Infinity
    if (!b || at <= b[0]) r = at
    else a = b
  }
  // (and from nothing at the room's height up)
  return TILL_EDGE.x + Math.min(size * (r + lean * (h + lean * r)), up * 4)
}

/** how fast one comes down a step (a second, the bar's units): a step's 0.13 in a little over a tenth of a second (item 410) */
export const STEP_Y_RATE = 1.2
/** how high they're shown `dt` after they were `was` high: up at once (held back, as both ways were, they'd be in the step), down no faster than
 * STEP_Y_RATE (a slow frame at x2 took two steps at once, a drop of 0.24 in a frame) */
export const settleTo = (was: number, to: number, dt: number) => Math.max(to, was - STEP_Y_RATE * dt)

/** how high what's right under their middle is, for their soft shadow: on it, not at their feet (between two steps they rest on the higher, the
 * lower a step's height under them) */
export function shadeAt(x: number, z: number) {
  for (let i = 0; i < DOOR_GROUND.length; i++) {
    const s = DOOR_GROUND[i]
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s.shade
  }
  return 0
}

/**
 * Where they stop about the door, each on one level with the whole of their bottom (tests/bdd/door-ground): one coming in, at the sliding door on the
 * lower step (`back` further out than bar's DOOR_LANE.wait: there, 0.14 from the upper one's front, they were in it); the second takeaway, to the side
 * of the way in (`aside` from it, `street` out: at 1.4 they were in the corner of the bed's curb); those for the bench out of their shoes on the
 * genkan's rug (`shoes` back along their way from where they step up out of it: at 0.13 their front was in the edge)
 */
export const DOOR_STOPS = { back: 0.07, aside: 0.5, street: 1.48, shoes: 0.26 } as const
/**
 * The bench's customers' pairs on the genkan's rug, each where they step out of them, by their place on the benches: how far to the side of their way
 * (toward the till), how far on toward the door from the first. A pair is 0.16 across at its toes and 0.17 long: none on another. Two abreast and three
 * deep as they were (item 1356), drawn back off the edge with them: the one nearest those paying, 0.18 from them, the last place's, for a full bench (it
 * was the second's); the others', and their ways on to the bench, 0.21 from them and more (0.23 at the nearest before)
 */
// (item 1953: laid out again about the small step before the till (PAY_STEP): a body clear of it, and the first three out of the way across to it, that
// those paying go and come by (they walked over the first pair); the third and the fifth past the rug's edge, on the stone (SHOES_Y))
export const SHOE_ROW: readonly (readonly [number, number])[] = [[0.074, 0.36], [0.24, 0.4], [0.074, 0.6], [0.1, 0.18], [0.24, 0.6], [0.1, 0]]
/** how high a pair lies there at the least: on the genkan's stone, past its rug (bar's genkanY has it 0.01 lower than it's drawn) */
export const SHOES_Y = -0.088
