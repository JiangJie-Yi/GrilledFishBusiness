import { springTo, type Sprung } from './bodyFollow'

// (item 2012, the owner's 「人物手會伸長的BUG要修掉，手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」, said a second time) Everybody's
// arms are short, and stay so whatever they're after: a hand goes no further from its shoulder than an arm goes, and what's further off than that is had with the
// body: leant over to it, up on their toes and drawn out tall, and jumped for if it's higher still; bent and squat for what's low. Everything that moved a hand had
// put it at the thing itself, however far that was from the shoulder, and drawn the sleeve out after it, up to 7.6 times its length.
// Pure: from where the two shoulders and the two wrists are, in the frame they stand in (their feet at 0, +z before them, a grown-up 1.07 tall).

/** shoulder to wrist (the figures' measure): as an arm hangs; as far as it goes to a side, up and down; and out before them, where the round of their chest is 0.22 of it; how
 * much over that isn't seen (a hand on its way); and how many times its own length a sleeve's drawn out to its hand at the most (item 2040) */
export const SHORT_ARM = { hang: 0.19, most: 0.27, ahead: 0.34, slack: 0.012, sleeve: 1.75 } as const

/** how the body's had after a hand: leant from their feet (`lx` to its left, `lz` forward: radians), drawn out (`tall`, of its height), up on its toes (`up`), turned (`turn`: that hand's shoulder put forward,
 * radians), a step nearer (`on` forward: up to the counter before them; `by` to their left); and a jump for it: `air` off the floor, at the top of it `airOn` further on and `airX`, `airZ` further leant */
export type BodyReach = { lx: number; lz: number; tall: number; up: number; turn: number; on: number; by: number; air: number; airOn: number; airX: number; airZ: number }
export const newReach = (): BodyReach => ({ lx: 0, lz: 0, tall: 0, up: 0, turn: 0, on: 0, by: 0, air: 0, airOn: 0, airX: 0, airZ: 0 })
export const REACH_KEYS = ['lx', 'lz', 'tall', 'up', 'turn', 'on', 'by'] as const
/** (the owner lay over the corner of his table like a skittle knocked down, 55 degrees and his feet in the air; a server flat over the bar) nobody leans any further than `most` any way for anything, what
 * they're leant already as they're posed in it, and he at his fire no further than `hearth`; and they do it from their feet, the front of their round (`rim` before its middle) on the floor. Off the floor
 * only for as long as a jump has it. What that's short of is had by a step first, then up on their toes, and he at his fire has the length of what's in his hand */
export const LEAN = { most: Math.PI / 6, hearth: (25 * Math.PI) / 180, rim: 0.13 } as const
/** (item 2040, the owner's 「老闆這樣身長真得很怪，顧客也會有」) and nobody's drawn out longer than they are, whatever they're after (of their height; item 2012 had it at 0.15) */
export const TALLER = 0
/** (item 2040, his 「跳躍的部份先取消」) whether anybody jumps for what's out of their reach: 1 they do, as high as their room says; 0, for now, nobody does */
export const JUMPS: 0 | 1 = 0

/** how far each of its ways may go, by what they're at. `top`: how high what's before them comes (a counter's top: what's of them under it can't go forward, so they bend over
 * it); `lean` (radians), `tall` drawn out and `squat` pressed down, `toes` (sat: up off their seat), and a `hop` off the floor for what none of that reaches (0: they don't); and
 * `turn`, how far round for one hand's thing before them (their shoulder put forward to it) */
/** `slow`: how late they are going back from it (s): sat at their food they stay over it between bites */
export type Room = { slow?: number; /** leant no further than this in all, as they're posed and after it (none: LEAN's `most`) */ limit?: number; top: number; lean: number; tall: number; squat: number; toes: number; hop: number; turn: number
  /** how far off the near edge of what's before them is from their middle, where that's known (the bar they're sat at, the till): they go up to it, and lean in over it with their front at it */ edge?: number
  /** and how far back from it they may be moved, their feet out from under them as they lean (sat: along their stool) */ back?: number
  /** how far they may step nearer to it (without an edge known: any way; with one, along it) */ step?: number
  /** (the pose's own: a glass at their mouth, a hand up on their hat) how much further than an arm one at their own head may be, their body not going after it; none: what's by their head, bent over it, is a
   * thing as any other */ own?: number
  /** how much of the lean and the turn their head keeps out of (none given: most of it) */ look?: number
  /** it's on something upright before them (a shut door, a wall): along it and up, and no nearer it than their head has room for; never leant to it, their head would be through it */ flat?: boolean
  /** (item 2026) and how far round to their left that is from the way they face, stood side on to it (radians; none: square before them) */ round?: number
  /** the notch they're stood in: no further than its sides */ within?: Within
  /** what they have in hand they never let go of, however far off it's put (his tongs, out over the fire) */ keeps?: boolean
  /** (item 2044) their hand turned along its arm as it goes out (alongArm): its wrist behind it, not over it */ straight?: boolean }
/** the notch they stand in: where in it they are (off their place at the middle of it, along it and in toward what's before it) and how they're turned there; how far along it either way, and in, their middle may be (their measure) */
export type Within = { x: number; z: number; yaw: number; side: number; fore: number }
const AT_HEAD = 0.22
/** stood, after something (a hook on the wall, a shelf): a step to it, and all the rest */
export const REACHING: Room = { top: 0, lean: 0.75, tall: TALLER, squat: 0.2, toes: 0.07, hop: 0.75 * JUMPS, turn: 0.7, step: 0.25, own: AT_HEAD }
/** in at an open fridge: a step in to it, upright, side-on with that arm's shoulder first, up on their toes and drawn out: their head's wider than its opening (a child's isn't: they lean in), so
 * it's by its front they stop (fridgeHands' HEAD); in the air already if they jump (game/guests/fridgeHop); nothing under them to lie over (`top`); their eyes on the drink (a cap's peak round
 * with their shoulder went out through the fridge's side) */
export const FETCHING: Room = { ...REACHING, top: 0.01, lean: 0.03, tall: TALLER, toes: 0.1, hop: 0, turn: 1.4, step: 0.12, look: 1 }, CHILD_FETCHING: Room = { ...FETCHING, lean: 0.4 }
/** at the way in's sliding door, a hand on its leaf: a step to a side along with it (leant to it, their head and the peak of their cap went in through it) */
export const AT_THE_DOOR: Room = { ...REACHING, top: 0.01, lean: 0.12, toes: 0.1, hop: 0, step: 0.45, look: 1, flat: true }
/** at something else upright before them: their coat held up by its shoulders and up to its hook on the wall, the handle of their door in the shoe cupboard. On their toes, drawn out, off the floor if it takes
 * that (leant to it, they were through the coat, their head in the wall or the cupboard) */
export const AT_A_FRONT: Room = { ...AT_THE_DOOR, step: 0.3, hop: REACHING.hop, toes: REACHING.toes, look: undefined }
/** (how near that leaf or wall their middle may be, off where the hand is on it: their head's round, a hand's breadth short of it) */
const FLAT_BY = 0.3
/** sat: from the waist up, off their seat a little; and the pose's own (a stretch, a wave, a cheer: nothing they're after): their arms are as long as they are */
export const SAT: Room = { top: 0, lean: 0.6, tall: TALLER, squat: 0.1, toes: 0.05, hop: 0, turn: 0.6, own: AT_HEAD }
/** sat at the bar (or stood at the till), its top `top` over what they're on and its edge `edge` before their middle: pulled up to it, up off their seat and over it */
export const overEdge = (top: number, edge: number): Room => ({ top, edge, lean: LEAN.most, tall: TALLER, squat: 0, toes: 0.1, hop: 0, turn: 0.8, step: 0.18, back: 0.25, slow: 0.4, own: AT_HEAD })
/** stood at the till, its top as high as a little one's chin: up at it on their toes, and a jump for what's far over it, as high as has a child's hand over its screen (at 0.45 it stayed 0.2 off what they paid with;
 * `top` and `edge` as they're sat at the bar) */
export const atTill = (top: number, edge: number): Room => ({ ...overEdge(top, edge), tall: TALLER, toes: 0.07, hop: 0.6 * JUMPS, back: 0.35, straight: true })
export const POSED: Room = { top: 0, lean: 0.06, tall: TALLER, squat: 0, toes: 0, hop: 0, turn: 0, own: AT_HEAD }
/** someone of the shop's after something: on a counter for the most part, its edge this far off their middle and its top just under their hands; with both their hands at it (a board, a sink, a broom),
 * not off the floor; at home upstairs or on their phone (`AT_HOME`), it's as much at their own head; by the bar, in between two of its customers (the way in to it straight before them, as far as that: GuestBar3D's besideSeat); and on their way with something held out before them */
export const AT_WORK: Room = { top: 0, edge: 0.4, back: 0.35, lean: LEAN.most, tall: TALLER, squat: 0.2, toes: 0.07, hop: 0.6 * JUMPS, turn: 0.7, step: 0.3, slow: 0.25 }
export const WORKING: Room = { ...AT_WORK, hop: 0 }, AT_HOME: Room = { ...WORKING, own: AT_HEAD }, BY_THE_BAR: Room = { ...WORKING, top: 0.57, edge: 0.74, tall: TALLER, step: 0.12, slow: 0.4 }
const AT_BAR = { far: 0.55, least: 0.1, between: { ...BY_THE_BAR } as Room, before: { ...WORKING, top: BY_THE_BAR.top, tall: BY_THE_BAR.tall } as Room }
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
export const AT_THE_FREEZER: Room = { ...WORKING, top: 0.77, edge: 0.5, lean: 0.2, tall: TALLER, squat: 0 }
/** at the soup's pot, stirring it or (item 2045) filling a bowl from it: its rim up at their brow: drawn up long at it on their toes, short of the rim (leant after the ladle, their head was over the pot and its lid through their hair; bent over the counter with a bowl, as at the cooker, their hair was in through its side) */
export const AT_THE_POT: Room = { ...WORKING, top: 0.9, edge: 0.3, lean: 0.12, squat: 0, toes: 0.1, straight: true }
/** (item 2045) a bowl filled from it: they come to a stand so far short of it (the bar's units), and step up to it with their hands out to the ladle; the filled bowl in their hands, back off it again: walking up with a tray
 * and off with the bowl they lean a little, and stood right at it their hair was in through its side each time */
export const POT_OFF = 0.045, FILL_POT: Room = { ...AT_THE_POT, edge: 0.355 }
/** (item 2044) a bowl filled at the cooker or the pot: the counter's top as high as their chin (0.6), its edge 0.29 before them; up at it on their toes, and over it */
export const FILLING: Room = { ...WORKING, top: 0.6, edge: 0.29, toes: 0.1, straight: true }
/** (where he is in his notch, told every frame: staff/Boss; as far along it and in as his tongs have him stand: roasting/tongsCarry's standTo) */
export const HIS_NOTCH: Within = { x: 0, z: 0, yaw: 0, side: 0.19, fore: 0.045 }
/** the owner in his notch at the fire: the seasonings' ledge as high as his shoulder, the fire past it: stood up at it on his toes (bent over it he's no nearer, for all that it had him off the
 * floor and drawn out half as long again most of the night); the rest's his tongs' (bossTongs' tongsTo) */
export const AT_THE_FIRE: Room = { top: 0.63, edge: 0.26, limit: LEAN.hearth, lean: LEAN.hearth, tall: TALLER, squat: 0, toes: 0.07, hop: 0, turn: 0.7, step: 0.3, slow: 0.25, keeps: true, within: HIS_NOTCH }
/** and with no fire on (its lids, the hood's cord): in over it, and a jump for what's further */
export const OVER_THE_LEDGE: Room = { ...AT_THE_FIRE, back: 0.35, hop: 0.6 * JUMPS }
/** (their chest turned to what they hold out to a side of them: a tray, by the bins) */
export const CARRYING: Room = { top: 0, lean: 0.15, tall: TALLER, squat: 0, toes: 0, hop: 0, turn: 0.6, own: AT_HEAD }
/** at the bins, a tray out to a side of them on the one hand, the other at what's on it: their chest round to it, and no step into it */
export const AT_THE_BINS: Room = { ...CARRYING, turn: 1.2, lean: 0.3, tall: TALLER, slow: 0.25 }
/** and held up over something (the sink's top) on the way: drawn up tall under it */
export const LIFTING: Room = { ...CARRYING, tall: TALLER, toes: 0.07, slow: 0.3 }
/** drawing open or shutting a drinks fridge's door: after its handle as it comes round, a step with it */
export const AT_THE_LEAF: Room = { ...REACHING, top: 0.01, lean: 0.4, hop: 0, step: 0.35 }
/** the owner down on his haunches before his safe: its dial, its handle and round with its door as that comes, in with the bag: that shoulder to it and a shuffle along, no nearer its front than his head has
 * room for */
export const AT_THE_SAFE: Room = { ...AT_THE_DOOR, lean: 0.25, turn: 0.9, tall: TALLER, toes: 0, step: 0.28 }
/** at home upstairs: stood; sat at the low table, its top and its edge (game/staff/poseKit's TOP, EDGE) as near them as the bar's are to a guest, hardly shuffling on their cushion; sat with nothing before
 * them; lying, as they're posed (a comic past their head had them drawn out along the mat for it). At the table they come back as from anything else (`slow` 0, for not staying over it as at the bar, was a
 * spring with no time to it: no number came out of it, and whoever had leant in for a cup was gone from the room with their hands till they got up) */
const AT_THE_TABLE: Room = { ...overEdge(0.298, 0.279), toes: 0.04, step: 0.05, back: 0.08, slow: undefined }
export const homeRoom = (stance: 'stand' | 'sit' | 'belly' | 'back', atTable: boolean): Room => (stance === 'stand' ? AT_HOME : stance !== 'sit' ? POSED : atTable ? AT_THE_TABLE : SAT)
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
/** (and a step nearer: their feet go under them; a step back, to lean in over what's before them, comes with the lean, or it'd have them in it) */
const STEP_LATE = 0.13

type P3 = { x: number; y: number; z: number }
const R = { x: 0, y: 0, z: 0 }, F = { x: 0, y: 0, z: 0 }, G = { x: 0, y: 0, z: 0 }
/** the body's own frame in the frame it stands in, as nothing's done to it (a three matrix's elements: columns) */
export type Placed = ArrayLike<number>
export const UPRIGHT: Placed = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
/** (x, y, z) turned as they lean: about the axis across the way they do, k = (lz, 0, -lx) / a */
function leant(q: BodyReach, a: number, x: number, y: number, z: number, out: P3) {
  const kx = q.lz / a, kz = -q.lx / a, c = Math.cos(a), s = Math.sin(a), d = (kx * x + kz * z) * (1 - c)
  out.x = x * c - kz * y * s + kx * d
  out.y = y * c + (kz * x - kx * z) * s
  out.z = z * c + kx * y * s + kz * d
}
/** where a point of the body is (in the frame it stands in) with it at `q`: drawn out from its foot, as it's posed (`b`), leant from there, stepped and up; `unit` the figure's measure there */
export function movedBy(q: BodyReach, b: Placed, unit: number, px: number, py: number, pz: number, out: P3): P3 {
  const thin = 1 - 0.4 * q.tall
  const co = Math.cos(q.turn), si = Math.sin(q.turn), x = (px * co + pz * si) * thin, a = Math.hypot(q.lx, q.lz)
  pz = (pz * co - px * si) * thin; px = x; py *= 1 + q.tall
  out.x = b[0] * px + b[4] * py + b[8] * pz
  out.y = b[1] * px + b[5] * py + b[9] * pz
  out.z = b[2] * px + b[6] * py + b[10] * pz
  if (a > 1e-6) leant(q, a, out.x, out.y, out.z, out)
  out.x += b[12] + q.by * unit; out.y += b[13] + q.up * unit; out.z += b[14] + q.on * unit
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
  const n = Math.max(dx * f.x + dy * f.y + dz * f.z, dx * g.x + dy * g.y + dz * g.z), flat = SHORT_ARM.most / SHORT_ARM.ahead
  return Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - n * n + (n > 0 ? n * n * flat * flat : n * n)))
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

/** (item 2044) from how far off their shoulder (their measure) a hand begins to turn along its arm, and by where it's round */
const ALONG = [0.18, 0.28] as const
/**
 * The turn that has a hand along its arm: hanging by them its wrist is over it, and out to a pot's rim, as high as their chin, it was so still, their wrist to go a hand higher than what
 * the hand's at. `s` their shoulder, `c` the hand's middle, `o` the wrist off that as it's posed, `k` how much of it (0..1). Its axis and angle, in `out`
 */
export function alongArm(s: P3, c: P3, o: P3, unit: number, k: number, out: { x: number; y: number; z: number; a: number }) {
  const dx = s.x - c.x, dy = s.y - c.y, dz = s.z - c.z, d = Math.hypot(dx, dy, dz), l = Math.hypot(o.x, o.y, o.z)
  out.a = 0
  k *= ramp(d / unit, ALONG[0], ALONG[1])
  if (k <= 0 || d < 1e-6 || l < 1e-6) return out
  let x = o.y * dz - o.z * dy, y = o.z * dx - o.x * dz, z = o.x * dy - o.y * dx
  const c0 = (o.x * dx + o.y * dy + o.z * dz) / (d * l), n = Math.hypot(x, y, z)
  if (n < 1e-9) { if (c0 > 0) return out; x = 1; y = z = 0 } else { x /= n; y /= n; z /= n }
  out.x = x; out.y = y; out.z = z; out.a = Math.acos(Math.max(-1, Math.min(1, c0))) * k
  return out
}

/** how far past an arm the furthest of the hands they're after is with them at `q` (their measure) */
function past(s: readonly P3[], w: readonly (P3 | null)[], b: Placed, unit: number, q: BodyReach) {
  let over = -1
  facing(q, b, F); UP.turn = q.turn; facing(UP, b, G)
  for (let i = 0; i < s.length; i++) {
    const p = w[i]
    if (!p) continue
    movedBy(q, b, unit, s[i].x, s[i].y, s[i].z, R)
    over = Math.max(over, armsLength(F, p.x - R.x, p.y - R.y, p.z - R.z, G) / unit - SHORT_ARM.most)
  }
  return over
}
const ramp = (v: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** what they're after: the way to it along the floor (a unit), how much of it is up or down (-1..1); something up by their `face`; a counter before them as high as their shoulder; which way round
 * they'd turn for it (one hand's thing before them: its shoulder forward; both hands' to a side of them: their chest to it; one out to that side: not at all); how far they're leant already, as
 * they're posed (`tilt` from their feet, `over` to their left, `bent` at their waist), and how high their foot is; `most` they're to lean for it; how far to a side of its shoulder and before it (one hand's:
 * `side`), and how far out before their middle and to its left (their measure) */
const AT = { x: 0, z: 0, rise: 0, high: 0, face: false, wall: false, turn: 0, tilt: 0, over: 0, bent: 0, foot: 0, fore: 0, most: 9, limit: LEAN.most as number, off: 0, ahead: 0, side: 0, deep: 0, aside: 0 }
/** what the body does for it, `effort` 0..1: for something out before them it's leant first and drawn out then; for something high drawn out from the start and hardly leant; for
 * something low squat and leant; over a counter as high as their shoulder up first, or it's their chest against it */
function posture(effort: number, room: Room, out: BodyReach) {
  out.air = out.airOn = out.airX = out.airZ = 0
  if (room.edge !== undefined && AT.z > 0) return overIt(effort, room, out)
  const high = Math.max(0, AT.rise), low = Math.max(0, -AT.rise), from = AT.wall ? 0.25 : AT.turn ? 0.12 : 0
  out.turn = AT.turn * room.turn * ramp(effort, 0, 0.55)
  const lean = Math.min(room.lean * (1 - 0.75 * high * high), leanLeft()) * ramp(effort, from, 0.85)
  out.lx = AT.x * lean; out.lz = AT.z * lean
  out.tall = low > 0.3 ? -room.squat * Math.min(1, low * 1.4) * ramp(effort, 0, 0.9) : room.tall * ramp(effort, AT.wall ? 0 : 0.45 * (1 - high), 1)
  out.up = low > 0.3 ? 0 : onFoot(room.toes * ramp(effort, AT.wall ? 0 : 0.6 * (1 - high), 1), lean)
  // (their front where it was at what's before them, their feet back from under them; those who don't step don't)
  const step = (room.step ?? 0) * ramp(effort, 0.15, 0.8), back = room.step ? room.top * Math.sin(lean) : 0
  out.on = AT.z * (step - back); out.by = AT.x * (step - back)
  if (AT.face) out.on = Math.min(out.on, FACE_STEP)
  if (room.within) keepIn(room.within, out)
  if (room.flat) {
    // (along it and up to it, whichever way they're turned: stepped on the way they faced, a shoulder to it, their head was in it)
    const c = Math.cos(room.round ?? 0), s = Math.sin(room.round ?? 0), along = AT.off * c - AT.ahead * s, away = AT.x * c - AT.z * s
    const on = Math.max(0, Math.min(step, AT.deep * c + AT.aside * s - FLAT_BY)), by = Math.max(-step, Math.min(step, along))
    out.lx = away * lean * c; out.lz = 0 - away * lean * s
    out.on = on * c - by * s; out.by = on * s + by * c
  }
}
/** as high as has the front of their round foot on the floor, leant `lean` from it; `toes` up on them at the most */
const onFoot = (toes: number, lean: number) => Math.max(toes, LEAN.rim * Math.sin(lean))
/** how much further than they're leant as it is, the way of what they're after, to be leant no more than AT.limit in all (to a side, too) */
function leanLeft() {
  const by = AT.over * AT.x + (AT.tilt + AT.bent) * AT.z, l = AT.limit * AT.limit - AT.over * AT.over - (AT.tilt + AT.bent) ** 2
  return l <= 0 ? 0 : Math.max(0, Math.min(AT.most, Math.sqrt(l + by * by) - by))
}
/** no further along the notch they stand in, or in under what's before it, than there's room for them */
function keepIn(n: Within, out: BodyReach) {
  const c = Math.cos(n.yaw), s = Math.sin(n.yaw)
  const x = Math.max(-n.side, Math.min(n.side, n.x + out.by * c + out.on * s)) - n.x, z = Math.min(Math.max(0, n.fore - n.z), out.on * c - out.by * s)
  out.by = x * c - z * s; out.on = x * s + z * c
}
/** the middle of their head over their feet, its size; how high up them they bend at the waist (StaffFigure's STOOP_AT); how much of a lean their head keeps out of (bodyReach's LOOK); how far a counter's top
 * comes out over the cabinet under it; how much its edge presses into their belly */
const HEAD = { neck: 0.5, up: 0.29, r: 0.27 } as const, WAIST = 0.32, HEAD_UP = 0.65, UNDER = 0.06, SOFT = 0.03
/** something `rise` over them or more, is had stood up, drawn out for it, leant no more than `lean` if that has it, the least first (the cord of the hood's lamp: they lay over the fire for it); something up by their `face`,
 * no more than `up` (a rice cooker's lid, a ladle in a pot: their head was in it) */
const TALL = { rise: 0.3, face: 0.85, lean: [0.12, 0.35, 0.65, 9], up: [0.12, 0.35] } as const, FREE = [9] as const
/** (and no nearer the edge of what it stands on than this, their head round: not drawn up over it, it was in it) */
const FACE_OFF = 0.23, FACE_STEP = 0.17
/** a counter's top this high up them is by their shoulder (from the one to the other) */
const SHOULDER = [0.34, 0.5] as const
/** how far before their foot their front is as high as a counter's top, `top` over it: leant `a` more than they're posed, drawn out to `tall` times their height; their belly's round there, or their chin's */
function front(a: number, tall: number, top: number) {
  const thin = 1.4 - 0.4 * tall, lean = AT.tilt + a, hip = WAIST * tall, over = AT.bent > 0.02 && top > hip * Math.cos(lean)
  const from = over ? hip * Math.sin(lean) : 0, up = over ? top - hip * Math.cos(lean) : top, l = over ? lean + AT.bent : lean, c = Math.cos(l), s = Math.sin(l)
  let r = 0.2 * thin
  for (let k = 0; k < 2; k++) { const h = (((up + r * s) / c + (over ? hip : 0)) / tall - EGG.up) / EGG.half; r = EGG.r * thin * Math.sqrt(Math.max(0.2, 1 - h * h)) }
  const neck = HEAD.neck * tall - (over ? hip : 0), face = l - HEAD_UP * a, chin = neck * c + HEAD.up * Math.cos(face) - up
  // (their belly's widest under its top: that much of it goes in under the top, over the cabinet)
  const wide = EGG.r * thin, below = EGG.up * tall * Math.cos(lean) - wide * Math.sin(lean) < top
  const belly = Math.max(from + (up * s + r) / c, below ? EGG.up * tall * Math.sin(lean) + wide * Math.cos(lean) - UNDER : 0)
  return chin < HEAD.r ? Math.max(belly, from + neck * s + HEAD.up * Math.sin(face) + Math.sqrt(HEAD.r * HEAD.r - Math.max(0, chin) ** 2)) : belly
}
/** how far over they lean (from upright) to have their shoulder furthest on past the edge of a counter `top` over their foot, their front at it and their feet on the floor: the higher it is up them the less */
function overBest(top: number, tall: number) {
  const s = 0.475 * tall
  let a = 0.4
  for (let k = 0; k < 3; k++) a = Math.acos(Math.cbrt(Math.max(0.35, Math.min(1, (top + 0.17 * Math.sin(a)) / s))))
  return a
}
/** (a counter whose edge is known) up to it, drawn out on their toes till their shoulder's over its top, and leant in over it as far as that has them further, their front at its edge; `air` off the floor */
function overIt(effort: number, room: Room, out: BodyReach, air = 0) {
  // (one up by their shoulder: drawn out first, and leant in then; a lower one, and what's on it: leant to it first, drawn out at once their hands only went further off it)
  const up = Math.max(AT.high, ramp(room.top - AT.foot, SHOULDER[0], SHOULDER[1])), from = 0.45 * (1 - up)
  out.turn = AT.turn * room.turn * ramp(effort, 0, 0.5)
  out.tall = room.tall * ramp(effort, from, from + 0.5 + 0.3 * AT.high)
  const tall = 1 + out.tall, best = overBest(room.top - AT.foot - room.toes - air, 1 + room.tall) - AT.tilt - AT.bent
  const a = Math.min(room.lean, leanLeft(), Math.max(0, best)) * ramp(effort, 0.2 * up + 0.3 * AT.high, 0.8 + 0.2 * up)
  out.lx = AT.x * a; out.lz = AT.z * a
  out.up = onFoot(room.toes * ramp(effort, 0.45, 1), a) + air
  // (something up by their face, a pot's lid, a freezer's: drawn up to it from where they stand first, and only then a step nearer and leant in: up to it at once, their face was in it)
  let near = room.edge! + SOFT - AT.fore - front(a * AT.z, tall, Math.max(0, room.top - AT.foot - out.up))
  if (AT.face) near = Math.min(near, room.edge! - FACE_OFF)
  out.on = near > 0 ? near * ramp(effort, 0.5 * AT.high, 0.35 + 0.5 * AT.high) : Math.max(near, -(room.back ?? 0))
  // (and along it, that shoulder square before the thing as they're turned: from out to a side of it their arms go no nearer)
  const step = room.step ?? 0
  out.by = Math.max(-step, Math.min(step, AT.off + AT.side * 0.21 * (1 - (1.4 - 0.4 * tall) * Math.cos(out.turn)))) * ramp(effort, 0, 0.45)
  if (room.within) keepIn(room.within, out)
}
/** what's still this far past an arm's had well enough (the near side of a plate); further off, a jump's worth it */
export const NEAR_ENOUGH = 0.1
/** (both hands at something, the one further out than the other: how far round they turn to have that one's shoulder forward, the other's drawn back with it) */
const deepen = (w: readonly (P3 | null)[], unit: number) => (w[0] && w[1] ? Math.atan2(w[1].z - w[0].z, Math.max(0.3 * unit, w[1].x - w[0].x)) : 0)
const ENOUGH = 1e-3, BEST = newReach(), UP = newReach()
/**
 * The body after its hands: `s` the two shoulders (the body's own frame), `w` the two wrists as the pose has them (the frame it stands in; none: that hand's at nothing, or within
 * an arm of its shoulder); each wrist stays where it is, and the body goes no further than it takes for both to be an arm's length off at most: from where it stands, up to the counter before it
 * and in over it, its feet on the floor; then off the floor, no higher than it takes. What's still past an arm after it all is told (0: had)
 */
export function reachFor(s: readonly P3[], w: readonly (P3 | null)[], b: Placed, unit: number, room: Room, out: BodyReach): number {
  out.lx = out.lz = out.tall = out.up = out.turn = out.on = out.by = out.air = out.airOn = out.airX = out.airZ = 0
  const first = past(s, w, b, unit, out)
  let left = first
  if (left <= ENOUGH) return 0
  // ---- the way to what's out of reach, each hand's by how far it is
  let x = 0, y = 0, z = 0, high = 0, top = 0, hands = 0, side = 0, mx = 0, mz = 0
  facing(out, b, F)
  for (let i = 0; i < s.length; i++) {
    const p = w[i]
    if (!p) continue
    movedBy(out, b, unit, s[i].x, s[i].y, s[i].z, R)
    const over = Math.max(0, armsLength(F, p.x - R.x, p.y - R.y, p.z - R.z) - SHORT_ARM.most * unit)
    x += (p.x - R.x) * over; y += (p.y - R.y) * over; z += (p.z - R.z) * over; high = Math.max(high, R.y / unit); top = Math.max(top, p.y / unit); hands++; side = Math.sign(s[i].x); mx += p.x - R.x; mz += p.z - R.z; AT.deep = (p.z - b[14]) / unit; AT.aside = (p.x - b[12]) / unit
  }
  AT.off = mx / hands / unit; AT.ahead = mz / hands / unit; AT.side = hands === 1 ? side : 0
  const m = Math.hypot(x, z)
  AT.x = m > 1e-9 ? x / m : 0; AT.z = m > 1e-9 ? z / m : 0
  AT.rise = y / (m + Math.abs(y) + 1e-9)
  AT.high = ramp(AT.rise, TALL.rise, TALL.rise + 0.15)
  AT.wall = room.top > high - 0.05; AT.face = top > TALL.face
  // (how far it's out before their chest, of the way to it)
  // (both hands' to a side of them: as far round as it is; crossed over to it, the hand from the other side was what couldn't get there)
  // (what they step aside for they needn't turn to)
  const aside = room.edge === undefined || Math.abs(AT.off) < 1e-6 ? 1 : 1 - Math.min(1, (room.step ?? 0) / Math.abs(AT.off))
  AT.turn = hands === 1 && m > 1e-9 ? -side * Math.max(0, Math.min(1, ((x * F.x + z * F.z) / m - 0.2) / 0.5)) : hands > 1 && room.turn > 0 ? Math.max(-1, Math.min(1, (Math.atan2(mx * F.z - mz * F.x, mx * F.x + mz * F.z) * aside - deepen(w, unit)) / room.turn)) : 0
  AT.tilt = Math.max(0, Math.atan2(b[6], b[5])); AT.over = Math.atan2(b[4], b[5])
  const size = Math.hypot(b[4], b[5], b[6]) / unit, chest = ((s[0].y + s[s.length - 1].y) / 2) * size - WAIST, fore = ((s[0].z + s[s.length - 1].z) / 2) * size
  AT.bent = fore > 0.02 ? Math.min(1.2, Math.atan2(fore, Math.max(0.02, chest))) : 0
  AT.foot = b[13] / unit; AT.fore = b[14] / unit; AT.limit = room.limit ?? LEAN.most
  // ---- as little of it as it takes
  // (something up over them: stood up for it before they lean)
  let best = 0, most = 9
  for (const lean of AT.face ? TALL.up : AT.rise > TALL.rise ? TALL.lean : FREE) {
    AT.most = lean
    let was = 0, short = first, at = 0
    for (let n = 1; n <= 12; n++) {
      posture(n / 12, room, out)
      const l = past(s, w, b, unit, out)
      // (not to be had: as far as they go for it, so it's seen they'd have it)
      if (l < short + 0.006) { short = Math.min(short, l); at = n / 12 }
      if (l <= ENOUGH) {
        let a = was, c = n / 12
        for (let k = 0; k < 5; k++) { const mid = (a + c) / 2; posture(mid, room, out); if (past(s, w, b, unit, out) <= ENOUGH) c = mid; else a = mid }
        posture(c, room, out)
        return 0
      }
      was = n / 12
    }
    if (short < left - 0.01) { left = short; best = at; most = lean }
  }
  AT.most = most
  posture(best, room, out)
  Object.assign(BEST, out)
  // ---- off the floor: when it's worth it
  if (room.hop > 0 && left > NEAR_ENOUGH && (AT.rise > 0.25 || (room.edge !== undefined && AT.z > 0))) {
    const over = room.edge !== undefined && AT.z > 0, up = BEST.up, on = BEST.on, lx = BEST.lx, lz = BEST.lz
    if (over) AT.most = 9
    for (let air = 0.05; air <= room.hop + 1e-6; air += 0.05) for (let n = 0; n < (over ? 1 : 3); n++) {
      if (over) overIt(1, room, out, air)
      else { Object.assign(out, BEST); out.lx = lx * (1 - n * 0.4); out.lz = lz * (1 - n * 0.4); out.on = on; out.up = up + air }
      const l = past(s, w, b, unit, out)
      if (l < left - (air - BEST.air) * (over ? 0.15 : 0.35)) {
        left = l
        const { on: airOn, lx: ax, lz: az } = out
        // (from the floor as they were, and that much further at the top of it)
        if (over) { AT.most = most; posture(best, room, out); AT.most = 9 }
        else { out.lx = lx; out.lz = lz; out.up = up }
        out.air = air; out.airOn = airOn - out.on; out.airX = ax - out.lx; out.airZ = az - out.lz
        Object.assign(BEST, out)
        if (l <= ENOUGH) return 0
      }
    }
  }
  Object.assign(out, BEST)
  return Math.max(0, left)
}

/** a jump for something: crouched for it first, off the floor as long as its height has it, a squash as they land; one after another while it's still up there, so many and
 * then a breath on their toes (s) */
export const JUMP = { crouch: 0.09, dip: 0.12, air: 0.3, more: 0.36, land: 0.2, squash: 0.13, times: 3, rest: 1.1, least: 0.03 } as const
/** the body as it's drawn: brought to where the hands have it a little late, with some weight to it. `t`: s into what it's at of a jump (`at`: 0 not in one, 1 crouched, 2 off the
 * floor, 3 landing, 4 having a breath), `high` how high this one goes, `on`, `x`, `z` how much further on and leant with it, `n` how many so far */
export type ReachEase = { v: Record<(typeof REACH_KEYS)[number], Sprung>; at: 0 | 1 | 2 | 3 | 4; t: number; high: number; on: number; x: number; z: number; n: number }
export const newReachEase = (): ReachEase => ({ v: Object.fromEntries(REACH_KEYS.map((k) => [k, { v: 0, d: 0 }])) as ReachEase['v'], at: 0, t: 0, high: 0, on: 0, x: 0, z: 0, n: 0 })
export function easeReach(e: ReachEase, to: BodyReach, dt: number, out: BodyReach, slow = REACH_LATE) {
  for (const k of REACH_KEYS) out[k] = springTo(e.v[k], to[k], Math.abs(to[k]) < Math.abs(e.v[k].v) - 1e-3 ? slow : k === 'by' || (k === 'on' && to.on > e.v.on.v) ? STEP_LATE : REACH_LATE, dt)
  out.air = out.airOn = out.airX = out.airZ = 0
  const need = to.air
  e.t += dt
  if (e.at === 0) { if (need > JUMP.least) { e.at = 1; e.t = 0; e.high = need } else e.n = 0 }
  if (e.at === 1) {
    if (need > JUMP.least) { e.high = Math.max(e.high, need); e.on = to.airOn; e.x = to.airX; e.z = to.airZ }
    if (e.t >= JUMP.crouch) { e.at = 2; e.t -= JUMP.crouch; e.n++ } else out.tall -= JUMP.dip * Math.sin((Math.PI / 2) * (e.t / JUMP.crouch))
  }
  if (e.at === 2) {
    const s = e.t / (JUMP.air + JUMP.more * e.high)
    if (s >= 1) { e.at = 3; e.t = 0 } else {
      const k = 4 * s * (1 - s)
      out.up += e.high * k; out.on += e.on * k; out.lx += e.x * k; out.lz += e.z * k
      out.tall -= JUMP.dip * Math.max(0, 1 - s * 8)
    }
  }
  if (e.at === 3) {
    if (e.t >= JUMP.land) { e.at = need > JUMP.least ? (e.n >= JUMP.times ? 4 : 1) : 0; e.t = 0; e.high = Math.max(0, need) } else out.tall -= JUMP.squash * Math.sin(Math.PI * (e.t / JUMP.land) ** 0.8)
  }
  if (e.at === 4 && (e.t >= JUMP.rest || need <= JUMP.least)) { e.at = 0; e.n = 0 }
  return out
}
