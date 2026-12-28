import { springTo, type Sprung } from './bodyFollow'

// (item 2012, the owner's 「人物手會伸長的BUG要修掉，手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」, said a second time) Everybody's
// arms are short, and stay so whatever they're after: a hand goes no further from its shoulder than an arm goes, and what's further off than that is had with the
// body: leant over to it, up on their toes and drawn out tall, and jumped for if it's higher still; bent and squat for what's low. Everything that moved a hand had
// put it at the thing itself, however far that was from the shoulder, and drawn the sleeve out after it, up to 7.6 times its length.
// Pure: from where the two shoulders and the two wrists are, in the frame they stand in (their feet at 0, +z before them, a grown-up 1.07 tall).

/** shoulder to wrist (the figures' measure): as an arm hangs; as far as it goes to a side, up and down; and out before them, where the round of their chest is 0.22 of it; how
 * much over that isn't seen (a hand on its way) */
export const SHORT_ARM = { hang: 0.19, most: 0.3, ahead: 0.4, slack: 0.012 } as const
/** how many times its own length a sleeve's drawn out to its hand at the most: to the wrist of a hand as far out before them as an arm goes, and no further whatever it's at */
export const SLEEVE_MOST = 3.2
const FLAT = SHORT_ARM.most / SHORT_ARM.ahead

/** how the body's had after a hand: leant (`lx` to its left, `lz` forward: radians), drawn out (`tall`, of its height), up (`up`: on its toes, or off the floor; `held` of it with its belly on a counter: it
 * stays up there, no jump), turned (`turn`: that hand's shoulder put forward, radians), a step nearer (`on` forward: up to the counter before them; `by` to their left); `piv` how far before their middle they bend */
export type BodyReach = { lx: number; lz: number; tall: number; up: number; held: number; turn: number; on: number; by: number; piv: number }
export const newReach = (): BodyReach => ({ lx: 0, lz: 0, tall: 0, up: 0, held: 0, turn: 0, on: 0, by: 0, piv: 0 })
export const REACH_KEYS = ['lx', 'lz', 'tall', 'up', 'turn', 'on', 'by', 'piv'] as const

/** how far each of its ways may go, by what they're at. `top`: how high what's before them comes (a counter's top: what's of them under it can't go forward, so they bend over
 * it); `lean` (radians), `tall` drawn out and `squat` pressed down, `toes`, and a `hop` off the floor for what none of that reaches (0: they don't); and
 * `turn`, how far round for one hand's thing before them (their shoulder put forward to it) */
/** `slow`: how late they are going back from it (s): sat at their food they stay over it between bites */
export type Room = { slow?: number; top: number; lean: number; tall: number; squat: number; toes: number; hop: number; turn: number
  /** how far off the near edge of what's before them is from their middle, where that's known (the bar they're sat at, the till): they go up to it and over it, their belly on it */ edge?: number
  /** and how far back from it they may be moved, bent in over it already (sat: along their stool) */ back?: number
  /** how far they may step nearer to it (without an edge known: any way; with one, along it) */ step?: number
  /** how far up off the floor they go over that edge, their belly on it (a jump's `hop`); then how far they slide on over it, their feet in the air, and how far bent for that (`lean`, else) */
  over?: number; slide?: number; bend?: number
  /** (the pose's own: a glass at their mouth, a hand up on their hat) how much further than an arm one at their own head may be, their body not going after it; none: what's by their head, bent over it, is a
   * thing as any other */ own?: number
  /** how much of the lean and the turn their head keeps out of (none given: most of it) */ look?: number
  /** it's on something upright before them (a shut door, a wall): along it and up, and no nearer it than their head has room for; never leant to it, their head would be through it */ flat?: boolean
  /** (item 2026) and how far round to their left that is from the way they face, stood side on to it (radians; none: square before them) */ round?: number
  /** what they have in hand they never let go of, however far off it's put (his tongs, out over the fire) */ keeps?: boolean }
const AT_HEAD = 0.1
/** stood, after something (a hook on the wall, a shelf): a step to it, and all the rest */
export const REACHING: Room = { top: 0, lean: 0.75, tall: 0.3, squat: 0.2, toes: 0.07, hop: 0.75, turn: 0.7, step: 0.25, own: AT_HEAD }
/** in at an open fridge: sideways, that arm's shoulder first, and drawn out long: their head's wider than its opening (a child's isn't: they lean in); in the air already if they jump
 * (game/guests/fridgeHop); nothing under them to lie over (`top`); their eyes on the drink (a cap's peak round with their shoulder went out through the fridge's side) */
export const FETCHING: Room = { ...REACHING, top: 0.01, lean: 0.2, tall: 0.42, hop: 0, turn: 0.95, step: 0, look: 1 }, CHILD_FETCHING: Room = { ...FETCHING, lean: 0.4 }
/** at the way in's sliding door, a hand on its leaf: a step to a side along with it (leant to it, their head and the peak of their cap went in through it) */
export const AT_THE_DOOR: Room = { ...REACHING, top: 0.01, lean: 0.12, hop: 0, step: 0.45, look: 1, flat: true }
/** at something else upright before them: their coat held up by its shoulders and up to its hook on the wall, the handle of their door in the shoe cupboard. On their toes, drawn out, off the floor if it takes
 * that (leant to it, they were through the coat, their head in the wall or the cupboard) */
export const AT_A_FRONT: Room = { ...AT_THE_DOOR, step: 0.3, hop: REACHING.hop, look: undefined }
/** (how near that leaf or wall their middle may be, off where the hand is on it: their head's round, a hand's breadth short of it) */
const FLAT_BY = 0.3
/** sat: from the waist up, off their seat a little; and the pose's own (a stretch, a wave, a cheer: nothing they're after): their arms are as long as they are */
export const SAT: Room = { top: 0, lean: 0.6, tall: 0.28, squat: 0.1, toes: 0.05, hop: 0, turn: 0.6, own: AT_HEAD }
/** sat at the bar (or stood at the till), its top `top` over what they're on and its edge `edge` before their middle: pulled up to it, up off their seat and over it */
export const overEdge = (top: number, edge: number): Room => ({ top, edge, lean: 0.95, tall: 0.4, squat: 0, toes: 0.06, hop: 0.45, over: 0.35, slide: 0.35, bend: 1.2, turn: 0.8, step: 0.18, back: 0.25, slow: 0.4, own: AT_HEAD })
/** stood at the till, its top as high as a little one's chin: up on it by their arms more than lying over it (`top` and `edge` as they're sat at the bar) */
export const atTill = (top: number, edge: number): Room => ({ ...overEdge(top, edge), lean: 0.7, tall: 0.5, over: 0.3, slide: 0.2, bend: 0.85 })
export const POSED: Room = { top: 0, lean: 0.06, tall: 0.05, squat: 0, toes: 0, hop: 0, turn: 0, own: AT_HEAD }
/** bent right over a counter it's nearer its edge they go over, this far before their middle (at `whole` of a lean and more: a little one's from the waist) */
const EDGE = { at: 0.1, whole: 0.5, high: [0.45, 0.51] } as const
/** someone of the shop's after something: on a counter for the most part, its edge this far off their middle and its top just under their hands; with both their hands at it (a board, a sink, a broom),
 * not off the floor; drawn out more than bent (bent right over the bar for the far end of a place they cleared, a server lay out flat over it, their feet as high as its top, all the while
 * they were at it); at home upstairs or on their phone (`AT_HOME`), it's as much at their own head; by the bar, in between two of its customers (the way in to it straight before them, as far as that: GuestBar3D's besideSeat); and on their way with something held out before them */
export const AT_WORK: Room = { top: 0, edge: 0.4, lean: 0.8, tall: 0.5, squat: 0.2, toes: 0.07, hop: 0.6, over: 0.3, slide: 0.2, bend: 0.95, turn: 0.7, step: 0.3, slow: 0.25 }
export const WORKING: Room = { ...AT_WORK, hop: 0 }, AT_HOME: Room = { ...WORKING, own: AT_HEAD }, BY_THE_BAR: Room = { ...WORKING, top: 0.57, edge: 0.74, step: 0.12, slow: 0.4 }
const AT_BAR = { far: 0.55, least: 0.1, between: { ...BY_THE_BAR } as Room, before: { ...WORKING, top: BY_THE_BAR.top } as Room }
/** stood by the bar with its near edge `edge` before them, however far off they came to stand (drawn in towards it by what stands against the wall across from it, a step aside for someone): in between two
 * of its customers, or right at it with something to do there (`room`, what they'd have anywhere else). One room of each, its edge written in: it's asked for every frame */
export function byTheBar(edge: number, room: Room): Room {
  const r = edge > AT_BAR.far ? AT_BAR.between : room === AT_WORK || room === WORKING ? AT_BAR.before : undefined
  if (!r) return room
  r.edge = Math.max(AT_BAR.least, edge)
  return r
}
/** at the ingredient freezer, its rim as high as their mouth (crew's FZ_STAND before it): drawn up long, their head up over the rim and short of the lid their one hand holds up, their other in over
 * the rim (bent over it as over a counter, their head was up through the lid) */
export const AT_THE_FREEZER: Room = { ...WORKING, top: 0.77, edge: 0.5, lean: 0.2, bend: 0.2, squat: 0, over: 0.07, slide: 0 }
/** at the soup's pot, stirring it: its rim up at their brow: drawn up long at it on their toes, short of the rim (leant after the ladle, their head was over the pot and its lid through their hair) */
export const AT_THE_POT: Room = { ...WORKING, top: 0.9, edge: 0.32, lean: 0.12, bend: 0.12, squat: 0, over: 0.1, slide: 0 }
/** the owner in his notch at the fire: the seasonings' ledge as high as his shoulder, the fire past it: stood up at it on his toes (bent over it he's no nearer, for all that it had him off the
 * floor and drawn out half as long again most of the night); the rest's his tongs' (bossTongs' tongsTo) */
export const AT_THE_FIRE: Room = { top: 0.63, edge: 0.26, lean: 0.35, tall: 0.3, squat: 0, toes: 0.07, hop: 0, over: 0.07, turn: 0.7, step: 0.12, slow: 0.25, keeps: true }
/** and with no fire on (its lids, the hood's cord): right over it */
export const OVER_THE_LEDGE: Room = { ...AT_THE_FIRE, lean: 0.95, tall: 0.5, slide: 0.35, bend: 1.2 }
/** (their chest turned to what they hold out to a side of them: a tray, by the bins) */
export const CARRYING: Room = { top: 0, lean: 0.15, tall: 0.05, squat: 0, toes: 0, hop: 0, turn: 0.6, own: AT_HEAD }
/** at the bins, a tray out to a side of them on the one hand, the other at what's on it: their chest round to it, and no step into it */
export const AT_THE_BINS: Room = { ...CARRYING, turn: 1.2, lean: 0.3, tall: 0.3, slow: 0.25 }
/** and held up over something (the sink's top) on the way: drawn up tall under it */
export const LIFTING: Room = { ...CARRYING, tall: 0.3, toes: 0.07, slow: 0.3 }
/** drawing open or shutting a drinks fridge's door: after its handle as it comes round, a step with it */
export const AT_THE_LEAF: Room = { ...REACHING, top: 0.01, lean: 0.4, hop: 0, step: 0.35 }
/** a hand put further off than this is at something where they aren't (gone home from their board, their hands left at it): it hangs at their side */
export const LOST = 1.9
/** and one at something they've walked away from, or that's off past all they can lean and step: let go of (0 not at all .. 1 it hangs at their side), by how far off its shoulder it is along the
 * floor, further straight out before them (`dz`, the way they face) than to a side of them or behind (a cook's hands were still at his board, out behind his back, two seconds into his way across the
 * kitchen). Something high up isn't: they jump for that */
const LET_GO = { side: 0.85, ahead: 0.45, over: 0.25 } as const
export function letGo(dx: number, dz: number): number {
  const d = Math.hypot(dx, dz), from = LET_GO.side + LET_GO.ahead * Math.max(0, d > 1e-9 ? dz / d : 0)
  return ramp(d, from, from + LET_GO.over)
}
/** a glass at their mouth, a hand up at their brow, further off than their arm goes: how far they bring their head down to it (their measure), `d` its distance as an arm goes, `up` how much of that is
 * up from the shoulder, `most` how far it may be: no more than `DUCK`, their neck drawn in */
const DUCK = 0.1
export function headDown(d: number, up: number, most: number): number {
  if (d <= most || up <= 0) return 0
  const flat = Math.max(0, d * d - up * up)
  return Math.min(DUCK, up, up - Math.sqrt(Math.max(0, most * most - flat)))
}
/** how far in their belly a point of the body's own frame is (their round body: `up` its middle, `half` its height, `r` round it there); under 0, how far clear of it, over and under it -1 */
const EGG = { up: 0.3, half: 0.36, r: 0.27 } as const
export function inBelly(x: number, y: number, z: number): number {
  const h = (y - EGG.up) / EGG.half
  return Math.abs(h) < 1 ? EGG.r * Math.sqrt(1 - h * h) - Math.hypot(x, z) : -1
}
/** bent in over the bar with their tray before them: how much further out than it's carried it's to be, just clear of their belly, with it `push` further out already and `deep` in them (inBelly) */
export const trayPast = (push: number, deep: number) => Math.max(0, Math.min(0.45, push + deep + 0.015))
/** how late the body is after its hands (s of the shop's) */
export const REACH_LATE = 0.075
/** (and a step nearer: their feet go under them) */
const STEP_LATE = 0.13

type P3 = { x: number; y: number; z: number }
const R = { x: 0, y: 0, z: 0 }, F = { x: 0, y: 0, z: 0 }, G = { x: 0, y: 0, z: 0 }
/** the body's own frame in the frame it stands in, as nothing's done to it (a three matrix's elements: columns) */
export type Placed = ArrayLike<number>
export const UPRIGHT: Placed = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
/** how far before their middle they bend (the figures' measure): over a counter `top` high, `a` leant */
export const edgeOf = (top: number, a: number) => EDGE.at * Math.min(1, a / EDGE.whole) * Math.max(0, Math.min(1, (top - EDGE.high[0]) / (EDGE.high[1] - EDGE.high[0])))
/** (x, y, z) turned as they lean: about the axis across the way they do, k = (lz, 0, -lx) / a */
function leant(q: BodyReach, a: number, x: number, y: number, z: number, out: P3) {
  const kx = q.lz / a, kz = -q.lx / a, c = Math.cos(a), s = Math.sin(a), d = (kx * x + kz * z) * (1 - c)
  out.x = x * c - kz * y * s + kx * d
  out.y = y * c + (kz * x - kx * z) * s
  out.z = z * c + kx * y * s + kz * d
}
/** where a point of the body is (in the frame it stands in) with it at `q`: drawn out from its foot, as it's posed (`b`), turned about `top` up it, stepped and up; `unit` the
 * figure's measure there */
export function movedBy(q: BodyReach, top: number, b: Placed, unit: number, px: number, py: number, pz: number, out: P3): P3 {
  const thin = 1 - 0.4 * q.tall
  const co = Math.cos(q.turn), si = Math.sin(q.turn), x = (px * co + pz * si) * thin
  pz = (pz * co - px * si) * thin; px = x; py *= 1 + q.tall
  const a = Math.hypot(q.lx, q.lz), e = a > 1e-6 ? (q.piv * unit) / a : 0, ex = q.lx * e, ez = q.lz * e
  out.x = b[0] * px + b[4] * py + b[8] * pz + b[12] - ex
  out.y = b[1] * px + b[5] * py + b[9] * pz + b[13] - top * unit
  out.z = b[2] * px + b[6] * py + b[10] * pz + b[14] - ez
  if (a > 1e-6) leant(q, a, out.x, out.y, out.z, out)
  out.x += ex + q.by * unit; out.y += (top + q.up) * unit; out.z += ez + q.on * unit
  return out
}
/** the way their chest faces with them at `q` (length 1) */
export function facing(q: BodyReach, b: Placed, out: P3): P3 {
  const n = Math.hypot(b[8], b[9], b[10]) || 1, a = Math.hypot(q.lx, q.lz), co = Math.cos(q.turn) / n, si = Math.sin(q.turn) / n
  out.x = b[8] * co + b[0] * si; out.y = b[9] * co + b[1] * si; out.z = b[10] * co + b[2] * si
  if (a > 1e-6) leant(q, a, out.x, out.y, out.z, out)
  return out
}
/** how far a hand is off its shoulder, as an arm goes (`dx`.. from the one to the other): before them it goes further than to a side, the way their chest faces (`f`) or, leant
 * over, the way they would stood up (`g`), whichever it's nearer to */
export function armsLength(f: P3, dx: number, dy: number, dz: number, g: P3 = f) {
  const n = Math.max(dx * f.x + dy * f.y + dz * f.z, dx * g.x + dy * g.y + dz * g.z)
  return Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - n * n + (n > 0 ? n * n * FLAT * FLAT : n * n)))
}

/** (their measure: a wrist that's at something on a counter) */
const ON_TOP = [0.38, 0.98] as const
/** the edge they go up to and over: the one that's known, or the one taken for granted (a room with no top of its own: at work) for what's as high as something on a counter only */
export const edgeFor = (room: Room, y: number) => (room.top > 0 || (y >= ON_TOP[0] && y <= ON_TOP[1]) ? room.edge : undefined)
/** how much a hand `y` up, `over` past an arm, tells of what's before them: one at something on a counter does; one over their head, or down at the floor, only with no other to go by; and more the further
 * it has to go (one up at the rice cooker's lid, the other down at the shelf under it and all but there: gone by the lower, they'd bent down into the cooker) */
export const tellsOf = (y: number, over: number) => (over + 1e-6) * (0.02 + ramp(y, ON_TOP[0] - 0.04, ON_TOP[0] + 0.04) * (1 - ramp(y, ON_TOP[1] - 0.08, ON_TOP[1])))
/** how high what they lean over comes, by the hands out past an arm (its wrist's height, their measure): a thing's on something, just under the hand; one on the
 * floor, or over their head (on a wall, a hook), isn't */
export const topUnder = (y: number) => (y < 0.25 ? 0 : y < 0.4 ? (y - 0.25) / 0.15 * 0.31 : y < 0.75 ? y - 0.09 : Math.max(0.45, 0.66 - (y - 0.75)))

/** how far past an arm the furthest of the hands they're after is with them at `q` (their measure) */
function past(s: readonly P3[], w: readonly (P3 | null)[], b: Placed, unit: number, top: number, q: BodyReach) {
  let over = -1
  facing(q, b, F); UP.turn = q.turn; facing(UP, b, G)
  for (let i = 0; i < s.length; i++) {
    const p = w[i]
    if (!p) continue
    movedBy(q, top, b, unit, s[i].x, s[i].y, s[i].z, R)
    over = Math.max(over, armsLength(F, p.x - R.x, p.y - R.y, p.z - R.z, G) / unit - SHORT_ARM.most)
  }
  return over
}
const ramp = (v: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** what they're after: the way to it along the floor (a unit), how much of it is up or down (-1..1); a counter before them as high as their shoulder; which way round
 * they'd turn for it (one hand's thing before them: its shoulder forward; both hands' to a side of them: their chest to it; one out to that side: not at all); `most` they're to lean for it; how far
 * to a side of its shoulder and before it, and how far out before their middle and to its left (their measure) */
const AT = { x: 0, z: 0, rise: 0, high: 0, wall: false, turn: 0, tilt: 0, on: 0, most: 9, off: 0, ahead: 0, deep: 0, aside: 0 }
/** what the body does for it, `effort` 0..1: for something out before them it's leant first and drawn out then; for something high drawn out from the start and hardly leant; for
 * something low squat and leant; over a counter as high as their shoulder up first, or it's their chest against it */
function posture(effort: number, room: Room, out: BodyReach) {
  if (room.edge !== undefined && AT.z > 0) return overIt(effort, room, out)
  const high = Math.max(0, AT.rise), low = Math.max(0, -AT.rise), from = AT.wall ? 0.25 : AT.turn ? 0.12 : 0
  out.turn = AT.turn * room.turn * ramp(effort, 0, 0.55)
  const lean = room.lean * (1 - 0.75 * high * high) * ramp(effort, from, 0.85)
  out.lx = AT.x * lean; out.lz = AT.z * lean
  out.tall = low > 0.3 ? -room.squat * Math.min(1, low * 1.4) * ramp(effort, 0, 0.9) : room.tall * ramp(effort, AT.wall ? 0 : 0.45 * (1 - high), 1)
  out.up = low > 0.3 ? 0 : room.toes * ramp(effort, AT.wall ? 0 : 0.6 * (1 - high), 1)
  const step = (room.step ?? 0) * ramp(effort, 0.15, 0.8)
  out.on = AT.z * step; out.by = AT.x * step
  if (room.flat) {
    // (along it and up to it, whichever way they're turned: stepped on the way they faced, a shoulder to it, their head was in it)
    const c = Math.cos(room.round ?? 0), s = Math.sin(room.round ?? 0), along = AT.off * c - AT.ahead * s, away = AT.x * c - AT.z * s
    const on = Math.max(0, Math.min(step, AT.deep * c + AT.aside * s - FLAT_BY)), by = Math.max(-step, Math.min(step, along))
    out.lx = away * lean * c; out.lz = 0 - away * lean * s
    out.on = on * c - by * s; out.by = on * s + by * c
  }
  out.held = 0
  out.piv = edgeOf(room.top, lean)
}
/** where their belly is before their middle, and the middle of their head over their feet, its size: what's to be over the counter's top before they lean in over it (their shoulder a
 * little over it too: a little one's kneeling up on the stool). `AT.tilt`: how far they're leant already, as they're posed; `AT.on`: from there up to its edge */
const BELLY = 0.2, HEAD = { neck: 0.5, up: 0.29, r: 0.27 } as const, OVER_IT = 0.05
/** a counter this high comes to their shoulder: drawn out over it first, and leant in then (leant at once, they were up off the floor for it); something `rise` over them or more's had stood up,
 * drawn out for it, leant no more than `lean` if that has it, the least first (the cord of the hood's lamp: they lay over the fire for it) */
const AT_SHOULDER = 0.42, TALL = { rise: 0.3, lean: [0.35, 0.65] } as const
/** (a counter whose edge is known) up to it, drawn out and up till their head and shoulder are over its top as they bend over it, their belly on its edge; and `more` (0 to 1) slid on over it, their feet in the air */
function overIt(effort: number, room: Room, out: BodyReach, more = 0) {
  const high = room.top > AT_SHOULDER, a = Math.max(0, Math.min(AT.most, room.lean + ((room.bend ?? room.lean) - room.lean) * more) - AT.tilt) * ramp(effort, (high ? 0.2 : 0.1) + 0.3 * AT.high, high ? 1 : 0.9), c = Math.cos(a + AT.tilt), top = room.top, over = room.over ?? 0, slid = (room.slide ?? 0) * more
  out.turn = AT.turn * room.turn * ramp(effort, 0, 0.5)
  out.lx = AT.x * a; out.lz = AT.z * a
  out.tall = room.tall * (high ? ramp(effort, 0, 0.5) : ramp(effort, 0.1, 0.8))
  // (something up by their face, a pot's lid, a freezer's: drawn up to it from where they stand first, and only then a step nearer and leant in: up to it at once, their face was in it)
  out.on = AT.on * ramp(effort, 0.5 * AT.high, 0.35 + 0.5 * AT.high)
  out.by = AT.x * (room.step ?? 0) * ramp(effort, 0.1, 0.7)
  out.piv = (room.edge! - AT.on) * Math.min(1, a / 0.3)
  // (turning over on its edge has them up by itself)
  const lift = top * (1 - Math.cos(a)) + out.piv * Math.sin(a), tall = 1 + out.tall
  const need = Math.max(top + HEAD.r - (HEAD.neck * tall + HEAD.up) * c, top + OVER_IT - 0.475 * tall * c) - lift
  // (off the floor only as they're bent over it: stood up at it, on their toes and drawn out)
  out.up = Math.max(0, Math.min(room.toes + Math.max(0, over - room.toes) * ramp(a + AT.tilt, 0.2, 0.55), Math.max(need, room.toes * ramp(effort, 0.5, 1)))) * ramp(effort, 0, 0.3) + slid * c
  if (!room.slide) out.up = Math.max(out.up, over * more)
  out.on += slid * Math.sin(a + AT.tilt)
  out.held = out.up
}
const ENOUGH = 1e-3, BEST = newReach(), UP = newReach()
/**
 * The body after its hands: `s` the two shoulders (the body's own frame), `w` the two wrists as the pose has them (the frame it stands in; none: that hand's at nothing, or within
 * an arm of its shoulder); each wrist stays where it is, and the body goes no further than it takes for both to be an arm's length off at most: from where it stands; then right over
 * the counter before it, its belly on it; then off the floor, no higher than it takes. What's still past an arm after it all is told (0: had)
 */
export function reachFor(s: readonly P3[], w: readonly (P3 | null)[], b: Placed, unit: number, room: Room, out: BodyReach): number {
  out.lx = out.lz = out.tall = out.up = out.held = out.turn = out.on = out.by = out.piv = 0
  let left = past(s, w, b, unit, room.top, out)
  if (left <= ENOUGH) return 0
  // ---- the way to what's out of reach, each hand's by how far it is
  let x = 0, y = 0, z = 0, high = 0, hands = 0, side = 0, mx = 0, mz = 0
  facing(out, b, F)
  for (let i = 0; i < s.length; i++) {
    const p = w[i]
    if (!p) continue
    movedBy(out, room.top, b, unit, s[i].x, s[i].y, s[i].z, R)
    const over = Math.max(0, armsLength(F, p.x - R.x, p.y - R.y, p.z - R.z) - SHORT_ARM.most * unit)
    x += (p.x - R.x) * over; y += (p.y - R.y) * over; z += (p.z - R.z) * over; high = Math.max(high, R.y / unit); hands++; side = Math.sign(s[i].x); mx += p.x - R.x; mz += p.z - R.z; AT.deep = (p.z - b[14]) / unit; AT.aside = (p.x - b[12]) / unit
  }
  AT.off = mx / hands / unit; AT.ahead = mz / hands / unit
  const m = Math.hypot(x, z)
  AT.x = m > 1e-9 ? x / m : 0; AT.z = m > 1e-9 ? z / m : 0
  AT.rise = y / (m + Math.abs(y) + 1e-9)
  AT.high = ramp(AT.rise, TALL.rise, TALL.rise + 0.15)
  AT.wall = room.top > high - 0.05
  // (how far it's out before their chest, of the way to it)
  // (both hands' to a side of them: as far round as it is; crossed over to it, the hand from the other side was what couldn't get there)
  AT.turn = hands === 1 && m > 1e-9 ? -side * Math.max(0, Math.min(1, ((x * F.x + z * F.z) / m - 0.2) / 0.5)) : hands > 1 && room.turn > 0 ? Math.max(-1, Math.min(1, Math.atan2(mx * F.z - mz * F.x, mx * F.x + mz * F.z) / room.turn)) : 0
  AT.tilt = Math.max(0, Math.atan2(b[6], b[5]))
  AT.on = room.edge === undefined ? 0 : Math.max(-(room.back ?? 0), room.edge - BELLY - b[14] / unit - room.top * Math.tan(Math.min(1, AT.tilt)))
  // ---- as little of it as it takes
  let was = 0, best = 0
  AT.most = 9
  if (room.edge !== undefined && AT.z > 0 && AT.rise > TALL.rise) {
    for (const lean of TALL.lean) for (let n = 1; n <= 8; n++) {
      AT.most = lean
      posture(n / 8, room, out)
      if (past(s, w, b, unit, room.top, out) > ENOUGH) continue
      let a = (n - 1) / 8, c = n / 8
      for (let k = 0; k < 5; k++) { const mid = (a + c) / 2; posture(mid, room, out); if (past(s, w, b, unit, room.top, out) <= ENOUGH) c = mid; else a = mid }
      posture(c, room, out)
      return 0
    }
    AT.most = 9
  }
  for (let n = 1; n <= 12; n++) {
    posture(n / 12, room, out)
    const l = past(s, w, b, unit, room.top, out)
    // (not to be had: as far as they go for it, so it's seen they'd have it)
    if (l < left + 0.006) { left = Math.min(left, l); best = n / 12 }
    if (l <= ENOUGH) {
      let a = was, c = n / 12
      for (let k = 0; k < 5; k++) { const mid = (a + c) / 2; posture(mid, room, out); if (past(s, w, b, unit, room.top, out) <= ENOUGH) c = mid; else a = mid }
      posture(c, room, out)
      return 0
    }
    was = n / 12
  }
  posture(best, room, out)
  Object.assign(BEST, out)
  // ---- slid on over it, their belly on it still
  if (room.edge !== undefined && AT.z > 0) {
    for (let n = 1; n <= 8; n++) {
      overIt(1, room, out, n / 8)
      const l = past(s, w, b, unit, room.top, out)
      if (l < left - 0.004) { left = l; Object.assign(BEST, out); if (l <= ENOUGH) return 0 }
    }
    Object.assign(out, BEST)
    return Math.max(0, left)
  }
  // ---- off the floor: when it's worth it
  if (AT.rise > 0.25) for (let up = room.toes + 0.05; up <= room.hop + 1e-6; up += 0.05) {
    posture(1, room, out)
    const lx = out.lx, lz = out.lz
    for (let n = 0; n < 3; n++) {
      out.lx = lx * (1 - n * 0.4); out.lz = lz * (1 - n * 0.4); out.up = up
      const l = past(s, w, b, unit, room.top, out)
      if (l < left - (up - BEST.up) * 0.35) { left = l; Object.assign(BEST, out); if (l <= ENOUGH) return 0 }
    }
  }
  Object.assign(out, BEST)
  return Math.max(0, left)
}

/** a jump for something: crouched for it first, off the floor as long as its height has it, a squash as they land; one after another while it's still up there, so many and
 * then a breath on their toes (s) */
export const JUMP = { crouch: 0.09, dip: 0.12, air: 0.3, more: 0.36, land: 0.2, squash: 0.13, times: 3, rest: 1.1, least: 0.03 } as const
/** the body as it's drawn: brought to where the hands have it a little late, with some weight to it. `t`: s into what it's at of a jump (`at`: 0 not in one, 1 crouched, 2 off the
 * floor, 3 landing, 4 having a breath), `high` how high this one goes, `n` how many so far */
export type ReachEase = { v: Record<(typeof REACH_KEYS)[number], Sprung>; at: 0 | 1 | 2 | 3 | 4; t: number; high: number; n: number }
export const newReachEase = (): ReachEase => ({ v: Object.fromEntries(REACH_KEYS.map((k) => [k, { v: 0, d: 0 }])) as ReachEase['v'], at: 0, t: 0, high: 0, n: 0 })
export function easeReach(e: ReachEase, to: BodyReach, toes: number, dt: number, out: BodyReach, slow = REACH_LATE) {
  const stay = Math.max(to.held, Math.min(to.up, toes))
  for (const k of REACH_KEYS) { const v = k === 'up' ? stay : to[k]; out[k] = springTo(e.v[k], v, Math.abs(v) < Math.abs(e.v[k].v) - 1e-3 ? slow : k === 'on' || k === 'by' ? STEP_LATE : REACH_LATE, dt) }
  out.held = 0
  const need = to.up - stay
  e.t += dt
  if (e.at === 0) { if (need > JUMP.least) { e.at = 1; e.t = 0; e.high = need } else e.n = 0 }
  if (e.at === 1) {
    e.high = Math.max(e.high, need)
    if (e.t >= JUMP.crouch) { e.at = 2; e.t -= JUMP.crouch; e.n++ } else out.tall -= JUMP.dip * Math.sin((Math.PI / 2) * (e.t / JUMP.crouch))
  }
  if (e.at === 2) {
    const s = e.t / (JUMP.air + JUMP.more * e.high)
    if (s >= 1) { e.at = 3; e.t = 0 } else { out.up += e.high * 4 * s * (1 - s); out.tall -= JUMP.dip * Math.max(0, 1 - s * 8) }
  }
  if (e.at === 3) {
    if (e.t >= JUMP.land) { e.at = need > JUMP.least ? (e.n >= JUMP.times ? 4 : 1) : 0; e.t = 0; e.high = Math.max(0, need) } else out.tall -= JUMP.squash * Math.sin(Math.PI * (e.t / JUMP.land) ** 0.8)
  }
  if (e.at === 4 && (e.t >= JUMP.rest || need <= JUMP.least)) { e.at = 0; e.n = 0 }
  return out
}
