// The third cook at the board before the fryer (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板，尤其是正在燒烤的時候」): he stood there
// eight to eighteen seconds an order with his hands going at nothing, and nothing lay on the board. Now what he makes is made there. Chips: a potato up from
// under the counter, its skin off in four slices as it's rolled round, cut into slabs, rolled over onto its side and cut across into sticks, onto the heap,
// one after another as many as there are portions. Tempura: a sweet potato sliced, the prawns nicked along their bellies and pressed out straight, all of it
// into the batter and stirred. Then off to the fryer with it in his hands, and into its basket. How long he's at it is the kitchen's (station's prepSeconds):
// all of that filled here, no more. Pure numbers; nothing made a frame, but a job's plan as it's begun.
// Everything in his own units, in the frame he stands in square to the board: +x his left, +z before him.
import type { CrewMotionId } from './crewMotions'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
const mix = (a: number, b: number, k: number) => a + (b - a) * k

type Place = { x: number; y: number; z: number }
const place = (): Place => ({ x: 0, y: 0, z: 0 })
const put = (p: Place, x: number, y: number, z: number) => { p.x = x; p.y = y; p.z = z; return p }

// ---- the time he has, and what he does with it

export type PrepKind = 'chips' | 'tempura'
export const PREP_OF: Record<string, PrepKind | undefined> = { Fries: 'chips', Tempura: 'tempura' }
/** the knife fetched and the first of it up from under the counter; another potato, its skin sliced off and taken away, slabs, over on its side, sticks, onto the
 * heap; the sweet potato sliced, the rest of it away and the prawns out, nicked; the knife back; pressed straight; the batter out, the lot of it in, stirred; up in
 * his hands with it */
export type PrepStep = 'start' | 'set' | 'peel' | 'clear' | 'slab' | 'over' | 'stick' | 'heap' | 'slice' | 'swap' | 'nick' | 'down' | 'press' | 'bowl' | 'fill' | 'stir' | 'up'
/** one of them, for the `nth` portion, from when to when (s of his), in how many strokes */
export type PrepPart = { step: PrepStep; nth: number; from: number; to: number; strokes: number }
/** those that take what they take (s) */
const FIXED = { start: 0.7, swap: 0.85, down: 0.5, bowl: 0.65, fill: 0.95, up: 0.4 } as const
/** the others, by how much of what's left they get: a portion's chips; a portion's tempura (and the stirring, less of it the more there is to cut) */
const CHIPS: readonly (readonly [PrepStep, number])[] = [['set', 0.55], ['peel', 1.45], ['clear', 0.75], ['slab', 1.1], ['over', 0.35], ['stick', 1.1], ['heap', 0.55]]
const TEMPURA = { slice: 0.84, nick: 1, press: 0.9 } as const, stirred = (n: number) => 0.38 - 0.04 * n
/** the slices of sweet potato a portion of tempura has; the most portions at a go (station's kitchenBatch) */
export const SLICES_EACH = 2, MOST = 3
/** as many strokes as there's time for at `each` s of it, no fewer than `least` nor more than `most` */
const strokesIn = (s: number, each: number, least: number, most: number) => Math.min(most, Math.max(least, Math.floor(s / each)))

/** what he does over the `of` s he has for `n` portions of it, in order */
export function planPrep(kind: PrepKind, n: number, of: number): PrepPart[] {
  const plan: PrepPart[] = []
  let at = 0
  const add = (step: PrepStep, nth: number, s: number, strokes = 1) => { plan.push({ step, nth, from: at, to: at + s, strokes }); at += s }
  add('start', 0, FIXED.start)
  if (kind === 'chips') {
    // (the first potato's up as the knife's fetched)
    const each = CHIPS.reduce((a, [, w]) => a + w, 0), one = (of - FIXED.start - FIXED.down - FIXED.up) / (n * each - CHIPS[0][1])
    for (let i = 0; i < n; i++) for (const [step, w] of CHIPS) {
      if (step === 'set' && !i) continue
      add(step, i, w * one, step === 'peel' ? 4 : step === 'slab' || step === 'stick' ? strokesIn(w * one, 0.27, 2, 4) : 1)
    }
    add('down', n - 1, FIXED.down)
  } else {
    const left = of - FIXED.start - FIXED.swap - FIXED.down - FIXED.bowl - FIXED.fill - FIXED.up, one = ((1 - stirred(n)) * left) / (n * (TEMPURA.slice + TEMPURA.nick + TEMPURA.press))
    add('slice', 0, TEMPURA.slice * n * one, SLICES_EACH * n)
    add('swap', 0, FIXED.swap)
    for (let i = 0; i < n; i++) add('nick', i, TEMPURA.nick * one, strokesIn(TEMPURA.nick * one, 0.3, 3, 5))
    add('down', 0, FIXED.down)
    for (let i = 0; i < n; i++) add('press', i, TEMPURA.press * one, strokesIn(TEMPURA.press * one, 0.42, 2, 3))
    add('bowl', 0, FIXED.bowl)
    add('fill', 0, FIXED.fill)
    add('stir', 0, stirred(n) * left)
  }
  add('up', n - 1, of - at)
  return plan
}
/** which of them he's at, `t` s in */
export function partOf(plan: readonly PrepPart[], t: number): number {
  let i = 0
  while (i < plan.length - 1 && t >= plan[i].to) i++
  return i
}

// ---- what lies on the board, and where

/** the things there are to be seen (people/boardFood makes them, a part each of the cook's own mesh): the potato's skin in four strips, the potato in five slabs, the
 * same on its side in five rows of sticks, the heap of them; the sweet potato, its slices, a prawn's front and its tail, the bowl, the batter in it, what's been put in that */
export const SKIN = 0, SLAB = 4, ROW = 9, HEAP = 14, LOG = 15, SLICE = 16, PRAWN = 22, BOWL = 28, BATTER = 29, COATED = 30, PREP_PIECES = 31
/** the potato: half as long as it is (the way the blade points), half as wide and half as high; on its side the last two are each other's */
export const POTATO = { long: 0.038, wide: 0.0275, high: 0.026 } as const
/** the sweet potato: half as high as it is, how long what's put on the board, how thick a slice; a prawn's half as long as it is, half as high; how much of a bend a prawn has
 * in it (radians, each half) */
export const YAM = { high: 0.021, long: 0.1, slice: 0.009 } as const, SHRIMP = { long: 0.036, high: 0.0105, bend: 0.5 } as const
/** the bowl: how high its rim is, how far out; the batter's top in it */
export const PREP_BOWL = { high: 0.036, wide: 0.048, batter: 0.026 } as const
/** where one is and how it lies: its middle (the heap's and the bowl's foot; what's in the bowl, the batter's top), rolled over about the way it points (its top to his right),
 * turned about the upright, how large (0: not there) */
export type Lies = Place & { roll: number; turn: number; k: number }
export type PrepNow = {
  piece: Lies[]
  /** his right hand and his left */
  right: Place; left: Place
  /** the knife in his right: how much of it's there, how far round to his left it points, its point down, over on its side, how far under the hand's middle; and whether the
   * counter's own lies where it does with no one at it */
  knife: { k: number; yaw: number; tip: number; roll: number; low: number }; lies: boolean
  /** the long chopsticks in it: how much of them, and where their tips are */
  sticks: { k: number; tip: Place }
  /** what he looks at; how his body goes, and how far on in that */
  look: Place; act: CrewMotionId; t: number; amp: number
}
export const newPrep = (): PrepNow => ({
  piece: Array.from({ length: PREP_PIECES }, () => ({ ...place(), roll: 0, turn: 0, k: 0 })), right: place(), left: place(),
  knife: { k: 0, yaw: 0, tip: 0, roll: 0, low: 0 }, lies: true, sticks: { k: 0, tip: place() }, look: place(), act: 'chop', t: 0, amp: 1,
})

/** the board's top; the middle of what's cut on it, at the board's own (nearer, his hands were in his face); the way the blade points, a little to his left (straight ahead, the
 * hand behind it was under his chin) */
export const BOARD_Y = 0.624, FOOD_AT = { x: -0.004, z: 0.5 } as const, BLADE_YAW = 0.45
const C = Math.cos(BLADE_YAW), S = Math.sin(BLADE_YAW), QUARTER = Math.PI / 2
/** a place by the food: `x` across the blade to his left, `y` up off the board, `z` along the blade away from him */
const at = (p: Place, x: number, y: number, z: number) => put(p, FOOD_AT.x + C * x + S * z, BOARD_Y + y, FOOD_AT.z - S * x + C * z)
/** a piece laid there */
function lay(p: Lies, x: number, y: number, z: number, roll = 0, turn = 0, k = 1) { at(p, x, y, z); p.roll = roll; p.turn = BLADE_YAW + turn; p.k = k }

/** half as big as a hand is round. The hand's middle over the board with the edge on it (its point a little down), and how far behind the food's; how high it's held off it
 * between */
export const PALM = 0.067
const KNIFE = { up: 0.058, back: 0.15, tip: 0.13, off: 0.07 } as const
/** where the counter's own knife lies along the back of the board, the middle of its handle; how large it is beside the one in his hand */
const LYING = { x: -0.043, y: 0.63, z: 0.574 } as const, LYING_K = 0.5
/** down at his side before the counter's front: what's wanted comes up from there in his hand, and goes back there */
const SIDE = { x: 0.262, y: 0.47, z: 0.19 } as const
/** his left hand's middle on what's cut, by its left end, clear of the blade; on the prawns' tails */
const HOLD = { x: 0.0545, y: 0.075, z: -0.005 } as const, TAILS = { x: 0.094, y: 0.07, z: -0.005 } as const
/** the heap's foot; how large it is with so many potatoes' in it. The bowl's foot, before the prawns (on his left, his hand at its side was in the bowl of hand water) */
const HEAP_AT: Place = { x: -0.096, y: BOARD_Y, z: 0.485 }, HEAP_K = [0, 0.8, 0.93, 1.05] as const, BOWL_AT: Place = { x: 0.045, y: BOARD_Y, z: 0.4 }
/** how much there is in the batter by how many portions */
const COATED_K = [0, 0.8, 0.92, 1] as const
/** where the slices come to lie, leant one on the next */
const SLICED = { x: -0.04, each: -0.0115, z: -0.012, back: -0.0065, lean: 0.7 } as const
/** what he's made, up in his two hands (its foot), from the board to the fryer */
export const IN_HANDS: Record<PrepKind, Place> = { chips: { x: 0, y: 0.742, z: 0.41 }, tempura: { x: 0, y: 0.7, z: 0.405 } }
/** his right hand and his left at that, off its foot: either side of it on the board; and with it up in them (under the chips, round the bowl) */
const GRASP: Record<PrepKind, { by: readonly Place[]; up: readonly Place[] }> = {
  chips: { by: [{ x: 0.01, y: 0.073, z: -0.082 }, { x: 0.075, y: 0.069, z: 0.01 }], up: [{ x: -0.066, y: -0.045, z: -0.005 }, { x: 0.066, y: -0.045, z: 0 }] },
  tempura: { by: [{ x: -0.088, y: 0.067, z: -0.02 }, { x: 0.075, y: 0.068, z: -0.06 }], up: [{ x: -0.078, y: 0.012, z: -0.005 }, { x: 0.078, y: 0.012, z: 0 }] },
}
function grasp(p: Place, foot: Place, kind: PrepKind, hand: 0 | 1, up: number) {
  const a = GRASP[kind].by[hand], b = GRASP[kind].up[hand]
  return put(p, foot.x + mix(a.x, b.x, up), foot.y + mix(a.y, b.y, up), foot.z + mix(a.z, b.z, up))
}

// ---- the knife

/** when in a stroke of the `chop` motion the edge is on the board (crewMotions), and in one of the `press` motion his weight's on it; how long a piece takes to fall away (s) */
export const LANDS = 0.86, PRESSED = 0.36
const FALL_S = 0.15
/** how far what the `n`th of a part's strokes cut has fallen away by now (0..1) */
const fallen = (p: PrepPart, n: number, t: number) => soft((t - (p.from + ((n + LANDS) * (p.to - p.from)) / p.strokes)) / FALL_S)
/** the stroke that makes the `c`th of `cuts` cuts, with `strokes` for them; and the cut a stroke's at (the last of its own) */
const strokeFor = (c: number, cuts: number, strokes: number) => Math.ceil(((c + 1) * strokes) / cuts) - 1
const cutOf = (n: number, cuts: number, strokes: number) => Math.min(cuts - 1, Math.floor(((n + 1) * cuts) / strokes + 1e-9) - 1)
/** the cuts: down the potato's right side as it's peeled; through it as it stands, and on its side; the sweet potato's; a prawn's nicks from its front to its tail */
const PEEL_X = -POTATO.wide - 0.001, slabCut = (c: number) => (-0.6 + 0.4 * c) * POTATO.wide, rowCut = (c: number) => (-0.6 + 0.4 * c) * POTATO.high
const YAM_CUT = -0.016, nickAt = (n: number, of: number) => -0.024 + (0.044 * n) / Math.max(1, of - 1)

const A = place(), B = place(), D = place(), S1 = place(), S2 = place()
/** a hand on its way from one place to another, round before him and not through his own chin or the counter's edge: across, then in to him, then down (or the other way about:
 * up, out, across); `up` over that at its middle, `out` of it to his left */
function go(p: Place, a: Place, b: Place, k: number, up: number, out = 0) {
  const x = clamp01(k), rising = b.y > a.y, high = rising ? b : a, low = rising ? a : b, u = rising ? 1 - x : x, by = 4 * x * (1 - x)
  return put(p, mix(high.x, low.x, soft(u / 0.62)) + out * by, mix(high.y, low.y, soft((u - 0.4) / 0.6)) + up * by, mix(high.z, low.z, soft((u - 0.1) / 0.66)))
}
const side = (p: Place, s: 1 | -1) => put(p, s * SIDE.x, SIDE.y, SIDE.z)
/** over the lying knife's handle, his palm down on it; by the board, his hand empty */
const overKnife = (p: Place) => put(p, LYING.x, BOARD_Y + PALM + 0.004, LYING.z), idle = (p: Place) => put(p, -0.15, 0.825, 0.36)
/** his right hand with the blade down across the food at `x`; `up` off it */
const blade = (p: Place, x: number, up: number) => at(p, x, KNIFE.up + up, -KNIFE.back)

/** nothing about but what he puts there this frame */
function bare(o: PrepNow) {
  for (const p of o.piece) p.k = 0
  o.sticks.k = o.knife.k = 0
  o.lies = true
}
/** the knife in his hand over the food, as it cuts */
function inHand(o: PrepNow) { const kn = o.knife; kn.k = 1; kn.yaw = BLADE_YAW; kn.tip = KNIFE.tip; kn.roll = kn.low = 0; o.lies = false }
/** ... held off, up over `x`; `off` of the way up and out to his right, clear of his other hand and over the rice balls' case there */
function held(o: PrepNow, x: number, up: number, off: number) {
  const p = blade(o.right, x, up)
  p.x -= 0.095 * off * off; p.y += 0.1 * off * (2 - off); p.z -= 0.006 * off
  inHand(o)
}
/** out of where it lies to over the food at `x`, `up` off the board there (0..1), or back */
function knifeFrom(o: PrepNow, k: number, x: number, up: number) {
  go(o.right, overKnife(S1), blade(S2, x, up), k, 0.05)
  const e = soft(k / 0.8), kn = o.knife
  kn.k = mix(LYING_K, 1, e); kn.yaw = mix(QUARTER, BLADE_YAW, e); kn.tip = KNIFE.tip * e; kn.roll = QUARTER * (1 - soft(k / 0.5)); kn.low = (S1.y - LYING.y) * (1 - soft(k / 0.35))
  o.lies = false
}
/** a stroke of it (`n` of them so far): across from `was` to `now` while it's up (its lift the `chop` motion's own); down to the first of them from over the food */
function stroke(o: PrepNow, n: number, was: number, now: number, amp: number) {
  const u = n - Math.floor(n)
  blade(o.right, mix(was, now, soft((u - 0.28) / 0.32)), n < 1 ? KNIFE.off * (1 - soft(u / 0.4)) : 0)
  inHand(o)
  o.act = 'chop'; o.t = n; o.amp = amp
}
/** his right hand to the lying knife, and up over `x` with it */
const FETCHED = 0.5
function begin(o: PrepNow, k: number, x: number) {
  o.act = 'take'; o.t = k < FETCHED ? (0.49 * k) / FETCHED : 0.49 + (0.51 * (k - FETCHED)) / (1 - FETCHED); o.amp = 0.6
  if (k < FETCHED) go(o.right, idle(S1), overKnife(S2), k / FETCHED, 0.07); else knifeFrom(o, (k - FETCHED) / (1 - FETCHED), x, KNIFE.off)
}
/** the knife back where it lay from over `x`, and his hand off it to `to` */
const LAID = 0.55
function back(o: PrepNow, k: number, x: number, up: number, to: Place) {
  o.act = 'plate'; o.t = k < LAID ? (0.5 * k) / LAID : 0.5 + (0.5 * (k - LAID)) / (1 - LAID); o.amp = 0.6
  if (k < LAID) knifeFrom(o, 1 - k / LAID, x, up); else go(o.right, overKnife(S1), to, (k - LAID) / (1 - LAID), 0.07)
}
/** how much over a straight way his left hand goes between the board and his side: over the rim of the bowl of hand water on his left, what's in his hand with it; how much
 * out of it, round his bowed face; and his right, over the near end of the case the rice balls stand in (item 1972; a tray before) */
const OVER_RIM = 0.09, ROUND_FACE = 0.07, OVER_TRAY = 0.155
/** his left hand down to his side for something and up with it to `to`: down there by `down` of the way (from `from`; there already, if none). Whether it has it by now */
function fetch(o: PrepNow, k: number, from: Place | null, to: Place, down: number): boolean {
  side(S1, 1)
  if (k < down) { if (from) go(o.left, from, S1, k / down, OVER_RIM, ROUND_FACE); else put(o.left, S1.x, S1.y, S1.z); return false }
  go(o.left, S1, to, (k - down) / (1 - down), OVER_RIM, ROUND_FACE)
  return true
}
/** so many pieces from `i` on, as they lie with his hand at `h`, gone with it to where it is */
function gone(o: PrepNow, i: number, n: number, h: Place, k = 1) {
  for (let q = i; q < i + n; q++) { const p = o.piece[q]; p.x += o.left.x - h.x; p.y += o.left.y - h.y; p.z += o.left.z - h.z; p.k *= k }
}
/** a piece drawn into a hand at `h` (`k` of the way there), `dy` under its middle */
function gripped(p: Lies, h: Place, k: number, dy: number) { p.x = mix(p.x, h.x, k); p.y = mix(p.y, h.y + dy, k); p.z = mix(p.z, h.z, k) }

// ---- the potato

/** how far each of its five pieces has come away: how many cuts there are to its left (the last of them still falling) */
const LOOSE = [0, 0, 0, 0, 0]
/** ... `t` s in, by the cuts of a part; `shut` of the way pushed up together again */
function loosen(p: PrepPart, t: number, shut = 0) {
  for (let i = 0; i < 5; i++) {
    let s = 0
    for (let c = i; c < 4; c++) s += fallen(p, strokeFor(c, 4, p.strokes), t)
    LOOSE[i] = s * (1 - shut)
  }
}
/** one of a row of upright pieces come away from the rest by `s` cuts: off to his right by `by` a cut and over by `lean`, about its foot on that side (at `x`; its middle `half` up),
 * drawn a little toward him with the knife */
function fan(p: Lies, x: number, half: number, s: number, by: number, lean: number) {
  const a = lean * s
  // (its own middle, the potato's, about that foot)
  lay(p, x - by * s - x * Math.cos(a) - half * Math.sin(a), -x * Math.sin(a) + half * Math.cos(a), -0.005 * s, a)
}
/** how high its middle is over the board, rolled so far: on one of its flat sides, or up over its corners between two of them */
const rolled = (roll: number) => mix(POTATO.high, POTATO.wide, Math.abs(Math.sin(roll))) + 0.0045 * Math.abs(Math.sin(2 * roll))
/** its slabs, rolled over by `roll` (whole, then) */
function slabs(o: PrepNow, roll: number) {
  const y = rolled(roll)
  for (let i = 0; i < 5; i++) { if (roll) lay(o.piece[SLAB + i], 0, y, 0, roll); else fan(o.piece[SLAB + i], (-1 + 0.4 * i) * POTATO.wide, POTATO.high, LOOSE[i], 0.003, 0.06) }
}
/** on its side in five rows of sticks, those come away over further than the slabs were */
function rows(o: PrepNow) { for (let i = 0; i < 5; i++) fan(o.piece[ROW + i], (-1 + 0.4 * i) * POTATO.high, POTATO.wide, LOOSE[i], 0.0045, 0.14) }
/** its skin: on it, rolled as it is; what the part `p` has cut off by now lying in a little stack on his right, each strip in the last */
function skins(o: PrepNow, p: PrepPart | null, t: number, roll: number) {
  for (let i = 0; i < 4; i++) {
    const k = p ? fallen(p, i, t) : 0
    lay(o.piece[SKIN + i], mix(0, -0.054, k), mix(rolled(roll), POTATO.wide * 1.08 + 0.0042 * i, k) + 0.01 * Math.sin(Math.PI * k), mix(0, 0.002 + 0.003 * (i % 2 ? 1 : -1), k), (k > 0 ? QUARTER * (i - 3) : roll) + QUARTER * k, 0.07 * (i - 1.5) * k)
  }
}
/** all of it in his left hand, or as he put it down */
function whole(o: PrepNow) {
  LOOSE.fill(0)
  slabs(o, -3 * QUARTER); skins(o, null, 0, -3 * QUARTER)
  gone(o, 0, ROW, hold(A, 0))
}
/** his left hand on what's cut, clear of the blade at `x` */
const holdX = (x: number) => Math.max(HOLD.x, x + PALM + 0.005)
const hold = (p: Place, x: number) => at(p, holdX(x), HOLD.y, HOLD.z)
/** the heap of `m` potatoes' */
function heap(o: PrepNow, m: number, foot: Place = HEAP_AT) { const p = o.piece[HEAP]; put(p, foot.x, foot.y, foot.z); p.roll = p.turn = 0; p.k = m }
const heapOf = (n: number) => HEAP_K[Math.min(MOST, n)]

function chips(o: PrepNow, n: number, plan: readonly PrepPart[], i: number, t: number) {
  const p = plan[i], was = plan[Math.max(0, i - 1)], { step, nth, strokes } = p, k = clamp01((t - p.from) / (p.to - p.from)), u = k * strokes, j = Math.min(strokes - 1, Math.floor(u)), f = u - j
  heap(o, heapOf(nth))
  switch (step) {
    case 'start':
      begin(o, k, PEEL_X)
      if (fetch(o, k, null, hold(B, 0), 0.4)) whole(o)
      break
    case 'set':
      held(o, PEEL_X, KNIFE.off, 0)
      o.act = 'take'; o.t = k; o.amp = 0.5
      if (fetch(o, k, hold(A, 0), hold(B, 0), 0.45)) whole(o)
      break
    case 'peel': {
      // (rolled a quarter round under his left hand between the slices, new skin from its top to its right side)
      const roll = QUARTER * (j + (j > 0 ? soft(f / 0.42) - 1 : 0) - 3), over = j > 0 ? Math.sin(Math.PI * clamp01(f / 0.42)) : 0
      stroke(o, u, PEEL_X, PEEL_X, 0.85)
      LOOSE.fill(0)
      slabs(o, roll); skins(o, p, t, roll)
      at(o.left, HOLD.x - 0.012 * over, HOLD.y + 0.016 * over, HOLD.z)
      break
    }
    case 'clear': {
      // (the skins gathered up in his left hand, under the raised knife, and away)
      held(o, mix(PEEL_X, slabCut(0), soft(k)), KNIFE.off * soft(k / 0.16), soft((k - 0.04) / 0.2) * (1 - soft((k - 0.72) / 0.28)))
      o.act = 'gather'; o.t = 0.42 * soft(k / 0.32) + 0.58 * soft((k - 0.32) / 0.68); o.amp = 0.6
      LOOSE.fill(0)
      slabs(o, 0)
      at(D, -0.05, PALM + 0.004, -0.012)
      if (k < 0.32) go(o.left, hold(A, 0), D, k / 0.32, 0.04); else if (k < 0.68) go(o.left, D, side(B, 1), (k - 0.32) / 0.36, OVER_RIM, ROUND_FACE); else go(o.left, side(A, 1), hold(B, 0), (k - 0.68) / 0.32, OVER_RIM, ROUND_FACE)
      if (k < 0.66) {
        const g = soft((k - 0.22) / 0.1)
        skins(o, was, t, 0)
        for (let q = SKIN; q < SKIN + 4; q++) { gripped(o.piece[q], o.left, g, 0); o.piece[q].k = 1 - 0.3 * g }
      }
      break
    }
    case 'slab': case 'stick': {
      const cut = step === 'slab' ? slabCut : rowCut, c = cutOf(j, 4, strokes), w = j > 0 ? cutOf(j - 1, 4, strokes) : 0
      stroke(o, u, cut(w), cut(c), 1)
      loosen(p, t)
      if (step === 'slab') slabs(o, 0); else rows(o)
      hold(o.left, cut(mix(w, c, soft((f - 0.28) / 0.32))))
      break
    }
    case 'over': {
      // (pushed up together again and rolled over onto its side, his hand on it)
      const shut = soft(k / 0.42), r = soft((k - 0.42) / 0.55), e = Math.sin(Math.PI * soft(k))
      held(o, mix(slabCut(3), rowCut(0), soft(k)), KNIFE.off * soft(k / 0.3), 0.7 * Math.sin(Math.PI * k))
      o.act = 'gather'; o.t = k; o.amp = 0.7
      loosen(was, t, shut)
      if (r < 1) slabs(o, QUARTER * r); else { LOOSE.fill(0); rows(o) }
      at(o.left, mix(holdX(slabCut(3)), holdX(rowCut(0)), k) * (1 - 0.6 * e), HOLD.y + 0.02 * e, HOLD.z)
      break
    }
    case 'heap': {
      // (swept over to his right under his left hand onto the others, and that hand back)
      held(o, mix(rowCut(3), PEEL_X, soft(k)), KNIFE.off * soft(k / 0.22), soft(k / 0.2) * (1 - soft((k - 0.74) / 0.26)))
      o.act = 'gather'; o.t = k; o.amp = 0.8
      hold(A, rowCut(3)); put(D, HEAP_AT.x + 0.014, BOARD_Y + PALM + 0.012, HEAP_AT.z + 0.004)
      if (k < 0.55) go(o.left, A, D, k / 0.55, 0.012); else go(o.left, D, hold(B, 0), (k - 0.55) / 0.45, 0.03)
      if (k < 0.5) { loosen(was, t); rows(o); const g = soft((k - 0.12) / 0.3); for (let q = ROW; q < ROW + 5; q++) gripped(o.piece[q], o.left, g, -0.04) }
      heap(o, mix(heapOf(nth), heapOf(nth + 1), soft((k - 0.4) / 0.12)))
      break
    }
    case 'down':
      heap(o, heapOf(n))
      back(o, k, PEEL_X, KNIFE.off, idle(A))
      go(o.left, hold(A, 0), grasp(B, HEAP_AT, 'chips', 1, 0), (k - 0.45) / 0.55, 0.02)
      break
    default: takeUp(o, 'chips', n, k)
  }
}

// ---- the sweet potato, the prawns and the batter

/** a prawn's middle along the blade: the `i`th of `n` side by side, more of them a little nearer him (his left hand off the bowl of hand water) */
const prawnZ = (i: number, n: number) => 0.027 * (i - (n - 1) / 2) - 0.005 * (n - 1)
/** the prawns, the first `straight` of them pressed out straight (the last of those on its way) */
function prawns(o: PrepNow, n: number, straight: number) {
  for (let i = 0; i < n; i++) for (let tail = 0; tail < 2; tail++) {
    const a = SHRIMP.bend * (1 - clamp01(straight - i))
    // (bent away from him: the middle of it out, its two ends back)
    lay(o.piece[PRAWN + 2 * i + tail], 0, SHRIMP.high, prawnZ(i, n) + 0.5 * SHRIMP.long * Math.sin(a), 0, tail ? a : -a)
  }
}
/** the sweet potato's cut face with `fed` of its slices past the blade; his left hand on its other end */
const yamFace = (all: number, fed: number) => YAM_CUT + YAM.slice * (all - 1 - fed), yamHand = (p: Place, face: number) => at(p, Math.max(YAM_CUT + PALM + 0.004, face + 0.056), 0.072, -0.004)
/** the slices: those the part `p` has cut by now lying in their row, the rest still on the end of it, `fed` of them past the blade */
function slices(o: PrepNow, all: number, p: PrepPart | null, t: number, fed: number) {
  for (let i = 0; i < all; i++) {
    const k = p ? fallen(p, i, t) : 0, a = SLICED.lean * k
    lay(o.piece[SLICE + i], mix(YAM_CUT + YAM.slice * (i - fed - 0.5), SLICED.x + SLICED.each * i, k), YAM.high * Math.cos(a) + 0.5 * YAM.slice * Math.sin(a), (SLICED.z + SLICED.back * i) * k, a)
  }
}
/** the bowl with its batter, its foot at `h`; `full` of what's been put in it, turned round by the stirring; tipped over to his right by `tip` */
function bowl(o: PrepNow, h: Place, full: number, round: number, tip = 0) {
  for (let i = BOWL; i <= COATED; i++) {
    // (the batter and what's in it by the batter's top)
    const p = o.piece[i], up = i === BOWL ? 0 : PREP_BOWL.batter
    put(p, h.x - up * Math.sin(tip), h.y + up * Math.cos(tip), h.z)
    p.roll = tip; p.turn = i === BOWL ? 0 : -round; p.k = i === COATED ? full : 1
  }
}
/** his two hands on a prawn's two halves (`z` along the blade), `u` of a press: down on it and out toward its ends */
function pressing(o: PrepNow, u: number, z: number) {
  const on = soft(u / PRESSED) * (1 - soft((u - 0.5) / 0.5)), x = 0.05 + 0.012 * on, y = PALM + 0.014 * (1 - on)
  at(o.right, -x - 0.014, y, z); at(o.left, x + 0.02, y, z)
}
/** his right hand over the bowl, letting go what's in it */
const overBowl = (p: Place) => put(p, BOWL_AT.x - 0.014, BOARD_Y + PREP_BOWL.high + PALM + 0.012, BOWL_AT.z)
/** a round of the batter (s); how far out he goes round it; the way the chopsticks come up out of it to his hand, how long they are (people/cookingSticks: up past the rice balls'
 * case); out from under the counter with them by GOT s, off back there with them the last of it (s) */
const STIR = { s: 0.42, r: 0.021, x: -0.11, y: 0.15, z: 0.07, got: 0.62, off: 0.45 } as const

function tempura(o: PrepNow, n: number, plan: readonly PrepPart[], i: number, t: number) {
  const p = plan[i], was = plan[Math.max(0, i - 1)], { step, nth, strokes } = p, s = t - p.from, k = clamp01(s / (p.to - p.from)), u = k * strokes, j = Math.min(strokes - 1, Math.floor(u)), f = u - j, all = SLICES_EACH * n
  // (what's been cut lies there till it's in the batter)
  if (step === 'nick' || step === 'down' || step === 'press' || step === 'bowl') slices(o, all, SLICING, 9, all)
  switch (step) {
    case 'start':
      begin(o, k, YAM_CUT)
      if (fetch(o, k, null, yamHand(B, yamFace(all, 0)), 0.4)) {
        slices(o, all, null, 0, 0); lay(o.piece[LOG], yamFace(all, 0), YAM.high, 0)
        gone(o, LOG, 1 + all, yamHand(A, yamFace(all, 0)))
      }
      break
    case 'slice': {
      const fed = j + (j > 0 ? soft(f / 0.42) - 1 : 0)
      stroke(o, u, YAM_CUT, YAM_CUT, 1.1)
      slices(o, all, p, t, fed); lay(o.piece[LOG], yamFace(all, fed), YAM.high, 0)
      yamHand(o.left, yamFace(all, fed))
      break
    }
    case 'swap': {
      // (what's left of it away, and up with the prawns)
      held(o, mix(YAM_CUT, nickAt(0, 2), soft(k)), KNIFE.off * soft(k / 0.2), 0)
      slices(o, all, was, t, all - 1)
      yamHand(A, yamFace(all, all - 1)); at(B, TAILS.x, TAILS.y, TAILS.z)
      o.act = 'take'; o.t = clamp01((k - 0.1) / 0.8); o.amp = 0.5
      if (k < 0.44) { go(o.left, A, side(D, 1), k / 0.44, OVER_RIM, ROUND_FACE); lay(o.piece[LOG], yamFace(all, all - 1), YAM.high, 0); gone(o, LOG, 1, A) }
      else { go(o.left, side(D, 1), B, (k - 0.44) / 0.56, OVER_RIM, ROUND_FACE); prawns(o, n, 0); gone(o, PRAWN, 2 * n, B) }
      break
    }
    case 'nick':
      stroke(o, nth > 0 ? u + 1 : u, j > 0 ? nickAt(j - 1, strokes) : nth > 0 ? nickAt(1, 2) : nickAt(0, 2), nickAt(j, strokes), 0.6)
      o.t = u
      prawns(o, n, 0)
      at(o.left, TAILS.x, TAILS.y, TAILS.z)
      break
    case 'down':
      prawns(o, n, 0)
      pressing(o, 0, prawnZ(0, n)); put(D, o.right.x, o.right.y, o.right.z); put(B, o.left.x, o.left.y, o.left.z)
      back(o, k, nickAt(1, 2), 0, D)
      go(o.left, at(A, TAILS.x, TAILS.y, TAILS.z), B, (k - 0.5) / 0.5, 0.01)
      break
    case 'press':
      prawns(o, n, nth + soft((u - PRESSED + 0.12) / (strokes - 0.6)))
      pressing(o, f, j ? prawnZ(nth, n) : mix(prawnZ(Math.max(0, nth - 1), n), prawnZ(nth, n), soft(f / 0.3)))
      o.act = 'press'; o.t = u; o.amp = 0.8
      break
    case 'bowl':
      // (his left down for the bowl of batter, his right on the prawns)
      prawns(o, n, n)
      pressing(o, 0, prawnZ(n - 1, n)); put(A, o.left.x, o.left.y, o.left.z); put(D, o.right.x, o.right.y, o.right.z)
      go(o.right, D, at(B, 0, PALM + 0.012, 0), k / 0.5, 0.01)
      o.act = 'take'; o.t = k; o.amp = 0.6
      if (fetch(o, k, A, grasp(B, BOWL_AT, 'tempura', 1, 0), 0.42)) { bowl(o, BOWL_AT, 0, 0); gone(o, BOWL, 3, B) }
      break
    case 'fill': {
      // (the prawns over into it in his right hand, and then the slices)
      const second = k >= 0.44, q = second ? (k - 0.44) / 0.56 : k / 0.44, down = second ? 0.38 : 0.12
      overBowl(D)
      if (second) at(B, SLICED.x + 0.5 * SLICED.each * (all - 1), PALM + 0.004, -0.028); else at(B, 0, PALM + 0.004, 0)
      if (q < down) go(o.right, second ? D : at(A, 0, PALM + 0.012, 0), B, q / down, second ? 0.03 : 0); else go(o.right, B, D, (q - down) / (0.78 - down), 0.02)
      if (!second) prawns(o, n, n)
      slices(o, all, SLICING, 9, all)
      const from = second ? SLICE : PRAWN, g = soft((q - down + 0.1) / 0.12), drop = 0.075 * soft((q - 0.78) / 0.14)
      for (let m = from; m < from + (second ? all : 2 * n); m++) { gripped(o.piece[m], o.right, g, -0.014 - drop); if (q > 0.92) o.piece[m].k = 0 }
      const full = COATED_K[Math.min(MOST, n)], into = soft((q - 0.78) / 0.12)
      bowl(o, BOWL_AT, second ? mix(0.72, full, into) : 0.72 * into, 0)
      grasp(o.left, BOWL_AT, 'tempura', 1, 0)
      o.act = 'gather'; o.t = k * 2; o.amp = 0.6
      break
    }
    case 'stir': {
      // (the long chopsticks up from under the counter; round and round with them; and back)
      const left = p.to - t, r = Math.min(Math.max(0, s - STIR.got), Math.max(0, p.to - p.from - STIR.got - STIR.off)) / STIR.s, a = 2 * Math.PI * r, tip = o.sticks.tip
      bowl(o, BOWL_AT, COATED_K[Math.min(MOST, n)], 0.6 * a)
      grasp(o.left, BOWL_AT, 'tempura', 1, 0)
      put(tip, BOWL_AT.x + STIR.r * Math.sin(a), BOARD_Y + 0.014, BOWL_AT.z + STIR.r * Math.cos(a))
      put(B, tip.x + STIR.x, tip.y + STIR.y, tip.z + STIR.z); side(D, -1)
      if (s < 0.3) go(o.right, overBowl(A), D, s / 0.3, OVER_TRAY)
      else if (s < STIR.got) go(o.right, D, B, (s - 0.3) / (STIR.got - 0.3), OVER_TRAY)
      else if (left > STIR.off) put(o.right, B.x, B.y, B.z)
      else if (left > 0.18) go(o.right, B, D, (STIR.off - left) / (STIR.off - 0.18), OVER_TRAY)
      else go(o.right, D, grasp(A, BOWL_AT, 'tempura', 0, 0), (0.18 - left) / 0.18, OVER_TRAY)
      o.sticks.k = soft((s - 0.3) / 0.08) * soft((left - 0.18) / 0.08)
      // (from standing up out of his hand to the way he has them over the bowl)
      const e = s < STIR.got ? soft((s - 0.4) / 0.2) : soft((left - 0.24) / 0.18)
      put(tip, mix(o.right.x + 0.03, tip.x, e), mix(o.right.y + 0.19, tip.y, e), mix(o.right.z + 0.04, tip.z, e))
      o.act = 'stir'; o.t = r / 3; o.amp = 0.7 * soft((s - 0.3) / 0.4)
      break
    }
    default: takeUp(o, 'tempura', n, k)
  }
  if (step === 'fill' || step === 'stir') put(o.look, BOWL_AT.x, BOARD_Y, BOWL_AT.z)
}
/** a part all of whose strokes are long done */
const SLICING: PrepPart = { step: 'slice', nth: 0, from: 0, to: 1, strokes: 1 }

// ---- up in his hands with it, and into the fryer's basket

/** what he's made, its foot at `h`; his hands either side of it, `under` it so far */
function carried(o: PrepNow, kind: PrepKind, n: number, h: Place, under: number) {
  if (kind === 'chips') heap(o, heapOf(n), h); else bowl(o, h, COATED_K[Math.min(MOST, n)], 0)
  grasp(o.right, h, kind, 0, under); grasp(o.left, h, kind, 1, under)
}
/** up off the board with it, `k` of the way */
function takeUp(o: PrepNow, kind: PrepKind, n: number, k: number) {
  const from = kind === 'chips' ? HEAP_AT : BOWL_AT, to = IN_HANDS[kind], u = soft((k - 0.25) / 0.75)
  // (drawn over before him along the board, then up: off to the side the tray's rice balls are in his hand's way)
  carried(o, kind, n, put(D, mix(from.x, to.x, soft(u / 0.6)), mix(from.y, to.y, soft((u - 0.25) / 0.75)) + 0.04 * u * (1 - u), mix(from.z, to.z, soft((u - 0.1) / 0.66))), soft((k - 0.45) / 0.45))
  // (his right in to it over the first of it: off the knife)
  if (kind === 'chips' && k < 0.3) go(o.right, idle(A), put(B, o.right.x, o.right.y, o.right.z), k / 0.3, 0.035)
  o.act = 'take'; o.t = 0.45 + 0.55 * k; o.amp = 0.6
}

/** `t` s into it: where everything on the board is and his two hands with it, into `o` */
export function prepAt(kind: PrepKind, n: number, plan: readonly PrepPart[], t: number, o: PrepNow): PrepNow {
  bare(o)
  at(o.look, 0, 0.03, 0)
  const i = partOf(plan, t)
  if (kind === 'chips') chips(o, n, plan, i, t); else tempura(o, n, plan, i, t)
  return o
}
/** on his way to the fryer with it */
export function prepCarried(kind: PrepKind, n: number, o: PrepNow): PrepNow {
  bare(o)
  carried(o, kind, n, IN_HANDS[kind], 1)
  put(o.look, IN_HANDS[kind].x, IN_HANDS[kind].y, IN_HANDS[kind].z)
  return o
}
/** at the fryer, s after he's there: over the basket with it; it's all in (before the basket goes down: platerActs' basketAt); the bowl's away under the counter; his left hand's
 * where it stays; what's in the basket is under the oil */
export const TIPPED = { over: 0.2, in: 0.42, away: 0.8, rest: 1.1, done: 0.95 } as const
/** how far what's in the batter reaches down under that one's top (boardFood) */
const COATED_FOOT = 0.0145
/** ... tipped out of his left hand there, `t` s in, into the basket, whose floor's middle is at `into` (his own frame there): what's falling into it, what lies in it; his left hand
 * then to `rest`. That one alone (his right's on the basket's grip) */
export function prepTipped(kind: PrepKind, n: number, t: number, into: Place, rest: Place, o: PrepNow): PrepNow {
  bare(o)
  const over = soft(t / TIPPED.over), tip = 1.9 * soft((t - 0.12) / 0.2) * (1 - soft((t - 0.46) / 0.2)), fall = soft((t - 0.2) / (TIPPED.in - 0.2)), from = IN_HANDS[kind]
  const h = put(D, mix(from.x, into.x + 0.05, over), mix(from.y, into.y + 0.13, over) + 0.03 * Math.sin(Math.PI * over), mix(from.z, into.z, over))
  const food = o.piece[kind === 'chips' ? HEAP : COATED], full = kind === 'chips' ? heapOf(n) : COATED_K[Math.min(MOST, n)]
  // (out of the bowl as it's tipped: it was in the batter's top)
  let x = h.x, y = h.y, foot = 0
  if (kind === 'tempura') {
    x -= PREP_BOWL.batter * Math.sin(tip); y += PREP_BOWL.batter * Math.cos(tip); foot = COATED_FOOT * full
    // (and the bowl away, empty; his hand at its left side, however it's tipped)
    const off = soft((t - 0.5) / (TIPPED.away - 0.5)), g = GRASP.tempura.up[1]
    side(A, 1); go(B, h, A, off, 0.05)
    bowl(o, B, 0, 0, tip)
    for (let i = BOWL; i <= BATTER; i++) o.piece[i].k = 1 - soft((off - 0.75) / 0.25)
    o.piece[BATTER].k *= 1 - 0.5 * fall
    put(o.left, B.x + g.x * Math.cos(tip) - g.y * Math.sin(tip), B.y + g.x * Math.sin(tip) + g.y * Math.cos(tip), B.z + g.z)
    if (t > TIPPED.away) { put(S1, o.left.x, o.left.y, o.left.z); go(o.left, S1, rest, (t - TIPPED.away) / (TIPPED.rest - TIPPED.away), 0.02) }
  } else {
    // (opened over it, and back)
    const g = GRASP.chips.up[1], e = soft(t / 0.16), open = soft((t - 0.14) / 0.2), off = soft((t - 0.5) / (TIPPED.away - 0.5))
    put(o.left, mix(h.x + g.x * (1 - e) + 0.03 * open, rest.x, off), mix(h.y + g.y + 0.035 * open, rest.y, off) + 0.05 * Math.sin(Math.PI * off), mix(h.z, rest.z, off))
  }
  put(food, mix(x, into.x, fall), mix(y, into.y + foot, fall * fall), mix(h.z, into.z, fall))
  food.roll = 0.9 * Math.sin(Math.PI * fall); food.turn = 0
  food.k = t < TIPPED.done ? full : 0
  put(o.look, into.x, into.y, into.z)
  return o
}
