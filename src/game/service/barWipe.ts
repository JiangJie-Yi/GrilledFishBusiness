// (item 1406, the owner's 「員工在擦桌子時，不是平移，而是有種先進來再出去的感覺」) How the floor's servers wipe the bar. The cloth went side to side but
// was drawn 12 cm in toward them on the way, and they went in and out themselves: clearing a place, they stood out behind the stools and lunged
// 35 cm in to the bar's edge as the wipe began and back out as it ended; in the getting ready, in from the aisle and back out to it at every
// place. Now they stand square behind the place, its stool pushed in under the bar, and the cloth only goes from side to side; clearing it, they
// come up to the bar once, their tray down on it beside the place, and leave it once; in the getting ready they went sideways along the bar,
// facing it, wiping as they went, from one end of it to the other (item 1642, the owner's 「很像螃蟹走路，改一下」: left off, the pass below kept
// for GuestBar3D's dev toggle; each place wiped stood square to it, and on to the next they turn to their way). Pure: GuestBar3D says where
// the bar is and draws them.
import type { BarRound } from './barPrep'
import { LAY_MAT, MAT_OUT } from './placemat'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const ease = (k: number) => { const c = clamp01(k); return c * c * (3 - 2 * c) }

// ---- where they stand, and coming up to it and away from it

/** how far back from the bar's middle line they stand at a place to clear it, wipe it, take its paper up or lay a new one: square behind it, its
 * stool tucked in under the bar (its back edge 0.44 from that line, they 0.22 round there; the bar's near edge 0.31 to 0.36, they 0.17) */
export const SQUARE_BACK = 0.68
/** coming up to the bar they slow down over the last of the way, leaving it with their tray still coming up off it they get going over the first
 * (how long that is, the bar's units): at a walk right up to it they'd stop dead against it */
export const BY_BAR = 0.42
/** how much of their walk they go at with `left` still to go to where they stand at the bar */
export const slowIn = (left: number) => (left >= BY_BAR ? 1 : Math.max(0.3, Math.sqrt(Math.max(0, left) / BY_BAR)))
/** how much of their walk they go at `gone` from where they stood at the bar */
export const slowOut = (gone: number) => 0.55 + 0.45 * ease(gone / BY_BAR)
/** on from place to place along the bar (item 1642: turned to their way, back to the bar as they come up to it; item 1406's were sideways,
 * facing it): slower than a walk, and slowing over the last `SIDE_STOP` of it */
export const SIDE_WALK = 0.6, SIDE_STOP = 0.2
export const sidePace = (left: number) => SIDE_WALK * (left >= SIDE_STOP ? 1 : Math.max(0.35, Math.sqrt(Math.max(0, left) / SIDE_STOP)))
/** going along with the papers on their left hand: how far up over the bar's top the hands are by how far back from its middle line they are (0
 * low before them out in the aisle, 1 over it before they're at its edge) */
export const ROUND_UP = { from: 1.04, by: 0.8 }
export const roundUp = (back: number) => 1 - ease((back - ROUND_UP.by) / (ROUND_UP.from - ROUND_UP.by))

// ---- their hands on the bar, and those going by behind them

/** half a hand's height (StaffFigure's mitten, the bar's units): how far over what it's on its middle is. With it 1 to 3 cm over the bar, 2 to 4 cm of
 * the hand was in the bar's top, and the cloth inside it */
export const HAND_UP = 0.048
/** the least a hand's middle is over the bar's top, their tray `k` of the way out to its spot there (putAt): from the tray's rim as it's carried, all of
 * HAND_UP before it's over the bar's edge */
export const handLow = (k: number) => 0.01 + (HAND_UP - 0.01) * ease(k / 0.5)
/** how far from one stood at the bar those going by behind them keep, middle to middle, where the aisle has the room: 0.22 round each of the two where
 * they're widest, and 3 cm between them */
export const BAR_APART = 0.47
/**
 * Where the aisle hasn't the room to go by behind one at the bar (by the door cats' stand, 1.2 from the bar's middle line; they're out to 0.95), those on
 * their way along it wait for them (the bar's units): slowing down over the last `slow` to where they stop, `stop` short of them, each one more in line
 * `gap` further back; one nearer than `by` already goes on; no longer than `most` (s of the shop's)
 */
export const BEHIND = { stop: 0.5, slow: 0.35, gap: 0.6, by: 0.4, most: 8 }
/** how much of their walk they hold back: 0 none of it, 1 stood. `ahead` of them, how far along the aisle the one at the bar is; `inLine`, how many wait
 * between the two; `waited`, how long they have */
export const holdBehind = (ahead: number, inLine: number, waited: number) =>
  ahead < BEHIND.by || waited >= BEHIND.most ? 0 : clamp01(1 - (ahead - BEHIND.stop - inLine * BEHIND.gap) / BEHIND.slow)

// ---- clearing a place with the shop open

/** (item 1421) a place's soy dish stood on its used paper, moved off it as it's cleared: the hand on its side out to it, on it by `up`; the dish
 * lifted over onto the bar before them and down there by `down`; the hand off it and back to where it was by `off` (the other on the used
 * paper meanwhile, or by the tray). The paper's crumpled up after (CRUMPLE_S) and its ball set on the plates (BALL_UP_S) */
export const DISH_OFF = { up: 0.25, down: 0.6, off: 0.75 }
/** (item 1186's crumpled paper, guestbar/paperBall) how long the used paper takes to crumple up in the hands, and its ball to be set over onto
 * the plates on the tray (item 1957: 0.3, it was a ball before it was seen being made one) */
export const CRUMPLE_S = 0.5, BALL_UP_S = 0.22
/** (item 1482) how far in the used paper's crumpled (crumpleAt's `k`) before it's lifted off the bar and turned in the hands */
export const CRUMPLE_FLAT = 0.5
/** (item 1957) gathered in from its sides till this far through it, to so much of its length and its width, folds standing up all over it; its edges then over its middle, a ball from
 * `from` on (roasting/placemats draws it by these) */
export const GATHER = { by: 0.5, x: 0.36, z: 0.44, from: 0.36 } as const
/** the ball it's made into, of its length and its width */
const BALLED = { x: 0.12, z: 0.2 } as const
export interface Crumple { sx: number; sz: number; lift: number; turn: number }
export const newCrumple = (): Crumple => ({ sx: 1, sz: 1, lift: 0, turn: 0 })
/**
 * (item 1186's crumpling, roasting/placemats' ShikiPapers) the used paper as it's crumpled up, `k` 0..1 (bar's SHIKI.swap off): how much
 * of its length (`sx`) and its width (`sz`) are left, gathered in toward its middle, one way faster than the other, then made a ball;
 * how high it's lifted (`lift`, its own measure) and how far it's turned in the hands (`turn`, radians: the place's way).
 * (item 1482) Gathered in flat on the bar first, and only lifted and turned once it's in past CRUMPLE_FLAT (its length and width each half
 * of what they were, or less): lifted and turned from the start, its customer's side rose into the chopstick rest that stands on it a hand's
 * width in from its edge, 3 times in 7 (item 1421's measuring), and its corners swept out past where it lay
 */
export function crumpleAt(k: number, out: Crumple): Crumple {
  const g = ease(k / GATHER.by), b = ease((k - GATHER.from) / (0.96 - GATHER.from))
  out.sx = 1 - (1 - GATHER.x) * g
  out.sz = 1 - (1 - GATHER.z) * g
  out.sx += (BALLED.x - out.sx) * b
  out.sz += (BALLED.z - out.sz) * b
  const up = ease((k - CRUMPLE_FLAT) / (1 - CRUMPLE_FLAT))
  out.lift = 0.03 * up
  out.turn = 0.6 * up * up
  return out
}
/** (item 1421) the dish set back on the new paper: the hand from the paper's corner on its side out to it before them, on it by `up`; the dish
 * over to its place and down there by `down`; the hand back to the corner by the step's end */
export const DISH_BACK = { up: 0.25, down: 0.6 }
/**
 * Clearing a place with the shop open, from their standing at it, their tray down on the bar beside it (s of the shop's): the hand out to the
 * plate; it's lifted over onto the tray; (item 1421) the place's soy dish taken off the used paper by the hand on its side and set down on the
 * bar before them (DISH_OFF), and the paper crumpled up then by the other (guestbar/paperBall: it was as the plate came up, and it and the
 * new one went through the dish, its whole height), its ball put on the plates; the cloth from their waist (item 1407: their right hand's)
 * out onto the place, to its far end on their left; the place wiped, ending on their right; the cloth back in at their waist and the new paper
 * laid; the dish set back on it where it stood (DISH_BACK); the clean pair set on its rest (that and the paper went down while the cloth was
 * still going over the place)
 */
export const CLEAR_BEAT = { reach: 0.3, lift: 0.35, set: 0.25, dish: DISH_OFF.off + CRUMPLE_S + BALL_UP_S, cloth: 0.62, wipe: 1.06, paper: 1.04, back: 0.76, lay: 0.6 }
export type ClearStep = keyof typeof CLEAR_BEAT
const CLEAR_STEPS = Object.keys(CLEAR_BEAT) as ClearStep[]
/** when a step of it begins */
export function clearStart(step: ClearStep): number {
  let at = 0
  for (const s of CLEAR_STEPS) { if (s === step) return at; at += CLEAR_BEAT[s] }
  return at
}
/** (item 1421) when the used paper begins to crumple up (its dish down before them, the hand that took it back), and when its ball's set on the
 * plates on the tray */
export const CRUMPLE_AT = clearStart('dish') + DISH_OFF.off, BALL_UP_AT = CRUMPLE_AT + CRUMPLE_S
const DISH_AT = clearStart('dish'), CLOTH_AT = clearStart('cloth'), PAPER_AT = clearStart('paper'), BACK_AT = clearStart('back'), LAY_AT = clearStart('lay')
/** (item 1421) how far a place's soy dish is from its place (0) to down on the bar before them (1), `t` into it all: taken off as DISH_OFF has it,
 * set back as DISH_BACK has it (to be eased) */
export function dishAway(t: number) {
  if (t >= BACK_AT) return 1 - clamp01((t - BACK_AT - DISH_BACK.up) / (DISH_BACK.down - DISH_BACK.up))
  if (t >= DISH_AT) return clamp01((t - DISH_AT - DISH_OFF.up) / (DISH_OFF.down - DISH_OFF.up))
  return 0
}
/** (item 1421) `t` into it all, with its dish's parts gone by at once where there's no dish to move (none at the place): from the hand's going
 * out for it on to the paper's crumpling (that at the time it would have been), and from the new paper's being down on to the pair; and with no
 * `paper` changed (its paper new, not eaten off since it was laid), the crumpling and its ball too, on to the cloth. (Item 1608) Only `lift`ing
 * what they took up onto the tray (clearWay), done once it's down on it: all the rest of it gone by. (Item 1842) Closing up (`strip`: `dish`, anything of the place's own to take up), done once
 * the paper's ball is on it */
export function clearSkip(t: number, dish: boolean, paper: boolean, way: ClearWay = 'full', mat = true) {
  if (way === 'lift') return t >= DISH_AT ? CLEAR_LEN : t
  if (way === 'strip' && t >= (paper ? CLOTH_AT : dish ? CRUMPLE_AT : DISH_AT)) return CLEAR_LEN
  // (item 1957: no new paper to lay, the shop out of them (`mat`): the cloth tucked in and on to what's next)
  if (!mat && t >= PAPER_AT + CLEAR_BEAT.paper * CLOTH_IN && t < BACK_AT) return dish ? BACK_AT : LAY_AT
  // (nor a used one there, the place having gone without: the dish out of the new one's way, and on to the cloth)
  if (dish) return !paper && t >= CRUMPLE_AT && t < CLOTH_AT ? CLOTH_AT : t
  if (t >= DISH_AT && t < (paper ? CRUMPLE_AT : CLOTH_AT)) return paper ? CRUMPLE_AT : CLOTH_AT
  if (t >= BACK_AT && t < LAY_AT) return LAY_AT
  return t
}
/** how far through a step they are `t` into it: 0 not begun, 1 done */
export const clearAt = (t: number, step: ClearStep) => clamp01((t - clearStart(step)) / CLEAR_BEAT[step])
/** all of it */
export const CLEAR_LEN = CLEAR_STEPS.reduce((a, s) => a + CLEAR_BEAT[s], 0)

// ---- (item 1608) the paper last

/**
 * (item 1608, the owner's 「這邊有點問題居然先收墊紙，餐具還留在上面」, over a place whose paper was gone, its customer's oblong plate, their
 * bowls and their glass still on the bare bar) A place's used paper is taken up only after the last of what was left on it. Clearing a place, a
 * server takes up one thing of it at a time (a plate and what went with it, or the bowls and the pair left as a thing of their own): with `left`
 * more of it still on the place after this one (their other plate; their bowls, cleared as a thing of their own; what's more than this trip's
 * tray takes) it's only lifted onto the tray, `lift`: the paper, the soy dish, the wipe and the clean pair wait for the last of it (the paper was
 * crumpled up as the first was taken, and the rest stood on the bare bar till the new one came down under them, or till the next trip).
 * Otherwise the whole of it, `full` (CLEAR_BEAT); or `closing` up, no wipe, no new paper nor pair, but the place's own things with it, `strip`
 */
export type ClearWay = 'full' | 'lift' | 'strip'
export const clearWay = (left: number, closing: boolean): ClearWay => (left > 0 ? 'lift' : closing ? 'strip' : 'full')
/**
 * (item 1842) Closing up, a place bared in the one visit, the last of what was left on it on the tray first and its paper last (item 1608's order): as that's set down on the tray the hand away from
 * it takes the chopstick rest up (`restUp`) and lays it in the soy dish where that stands (`restIn`); the hand on the dish's side lifts the two onto the tray, as it moves the dish off a paper
 * (DISH_OFF); the other the tissues out of the basket meanwhile (`ballsUp`), onto the used paper (`ballsDown`); and that's crumpled up round them, its ball onto the tray. (Only the plates were
 * lifted, and the rest of it taken up on two rounds more along the bar: with the tray again for the rests and the dishes, those washed by hand at the sink and put away, and once more for the
 * papers. Six seconds a place and both walks, two of the floor's at it for half an hour with the last customer gone)
 */
export const STRIP = { restUp: 0.8, restIn: 1.1, ballsUp: 1.35, ballsDown: 1.62 }
/** (items 1186, 1608) how far the place's used paper's crumpled up `t` into clearing it (bar's SHIKI.swap off): not at all when they're only
 * lifting what they took up onto the tray */
export const paperOff = (t: number, way: ClearWay) => (way === 'lift' ? 0 : clamp01((t - CRUMPLE_AT) / CRUMPLE_S))
/** the cloth's step: their right hand at it at their waist by then, out on the place with it at the end */
export const CLOTH_OUT = 0.48
/** the paper's step: the cloth tucked in at their waist by the first of it, the new paper let down on the place from the second to the third (the other hand
 * has it there, this one back to it), smoothed out then (placemat's LAY_MAT) and the hands drawn back off it; the pair's: the hand at it on the tray by the first of it, it on its rest by the
 * second, the hand back at the tray after */
export const CLOTH_IN = 0.29, PAPER_FROM = LAY_MAT.down[0], PAPER_BY = LAY_MAT.down[1], PAIR_FROM = 0.2, PAIR_BY = 0.72
/** (item 1957) when the left hand's at the apron's pocket for the new one, the right still wiping */
export const MAT_AT = clearStart('paper') - MAT_OUT.s * (1 - MAT_OUT.at)
/** whether the cloth's in their hand, `t` into it all: from its being taken at their waist till it's tucked in there again */
export const clothInHand = (t: number) => clearAt(t, 'cloth') >= CLOTH_OUT && clearAt(t, 'paper') < CLOTH_IN
/** how far the new paper's down on the place, `t` into it all: 0 not begun */
export const paperDown = (t: number) => clamp01((clearAt(t, 'paper') - PAPER_FROM) / (PAPER_BY - PAPER_FROM))
/** how far from the tray to its rest the clean pair is, `t` since they began to lay it */
export const pairOut = (t: number) => clamp01((t / CLEAR_BEAT.lay - PAIR_FROM) / (PAIR_BY - PAIR_FROM))

/**
 * The tray they carry, put down on the bar beside the place as they come up to it and taken up again as they leave: by how far they are from where
 * they stand at it (the bar's units). It's up over the bar's top between `upFrom` and `upBy` from it, before it's near the edge; goes out to its
 * spot over the last `from`; `over` the top a little on the way across, down on it at the end (from `settle` of the way)
 */
export const PUT = { from: 0.42, upFrom: 0.95, upBy: 0.45, over: 0.02, settle: 0.8 }
/** how far out to its spot it is, `d` from where they stand: 0 held before them, 1 on it */
export const putAt = (d: number) => 1 - ease(d / PUT.from)
/** how much of that's left with its spot `turn` round from the way they face (radians): all of it before and beside them, none as they've turned from it (item 2012: it stayed on the bar
 * behind them as they set off, out of their hands; the same as they come up to it: out to it once they've turned to it) */
export const putFacing = (turn: number) => 1 - ease((Math.abs(turn) - 1.35) / 0.75)
/** how far up over the bar's top: 0 as it's carried, 1 up */
export const putUp = (d: number) => 1 - ease((d - PUT.upBy) / (PUT.upFrom - PUT.upBy))
/** how far over the top, `k` of the way out (putAt) */
export const putOver = (k: number) => PUT.over * Math.min(ease(k / 0.3), 1 - ease((k - PUT.settle) / (1 - PUT.settle)))
/** where its middle is from them, `k` of the way from held (`held` straight before them) to its spot, `turn` round from the way they face (radians,
 * their own +x side +) and `far` from them: swung round before them, never nearer than it's held; [to their +x, before them] */
export function trayFrom(k: number, held: number, turn: number, far: number, out: [number, number]): [number, number] {
  const c = clamp01(k), r = held + (far - held) * c, a = turn * c
  out[0] = Math.sin(a) * r
  out[1] = Math.cos(a) * r
  return out
}

// ---- the cloth

/** the cloth over a place: this many strokes from side to side; how far either side of the place's middle its own middle goes (the bar's
 * units: the paper 0.3 either side, the tray's plates 0.26 from it), and how far it bows across the bar half way through a stroke (an arm's
 * swing, not a ruler's) */
export const STROKES = 3, STROKE_REACH = 0.17, STROKE_BOW = 0.012
/** how far the cloth's turned by its way (radians), its leading edge trailing a little */
export const STROKE_TURN = 0.1
/** where the cloth's middle is, and its turn: along the bar, across it (away from the one wiping) */
export interface ClothAt { along: number; across: number; turn: number }
export const newClothAt = (): ClothAt => ({ along: 0, across: 0, turn: 0 })
/** the cloth `p` (0..1) into wiping a place, from its middle: from the end on their left, side to side, done at the one on their right (`right`: which way
 * along the bar that is, +1 or -1), by the waist it goes back to (item 1407) */
export function strokeAt(p: number, right: number, out: ClothAt): ClothAt {
  const a = clamp01(p) * Math.PI * STROKES, s = Math.sin(a)
  out.along = -right * STROKE_REACH * Math.cos(a)
  out.across = STROKE_BOW * s * s
  out.turn = -right * STROKE_TURN * s
  return out
}

// ---- along the bar, in the getting ready

/**
 * Going along the bar wiping it, in the getting ready (the bar's units, s of the game's): how fast; how quickly they get to that, and stop;
 * how far before the first place's middle they begin, and past the last one's they end; how far the cloth goes either side of them, and how
 * long it takes there and back; how long the hand takes out to the bar as they come up to it, and back to them once they're done
 */
export const PASS = { v: 0.32, get: 1.3, lead: 0.12, reach: 0.17, beat: 1.1, hand: 0.35 }
/** how fast they go `dt` on, going at `v`, with `left` still to go to where they stop (Infinity: on past the next place) */
export function passSpeed(v: number, left: number, dt: number): number {
  const most = Math.min(PASS.v, Math.sqrt(2 * PASS.get * Math.max(0, left)))
  return v < most ? Math.min(most, v + PASS.get * dt) : most
}
/** the cloth `t` into going along (`dir`, which way along the bar), from their own middle line: to and fro as they go, from behind them first */
export function passStroke(t: number, dir: number, out: ClothAt): ClothAt {
  const a = (Math.max(0, t) / PASS.beat) * Math.PI * 2, s = Math.sin(a)
  out.along = -dir * PASS.reach * Math.cos(a)
  out.across = STROKE_BOW * s * s
  out.turn = -dir * STROKE_TURN * s
  return out
}
/** how far out on the bar the hand is (0 before them, 1 on the cloth there): `t` since they came up to it, `done` since they were done (-1 not
 * yet) */
export const passHand = (t: number, done: number) => (done >= 0 ? 1 - ease(done / PASS.hand) : ease(t / PASS.hand))

/** where a pass along the bar begins and which way along it goes */
export interface WipePass { seat: number; dir: 1 | -1 }
/** how much further off the end of a stretch next to a place someone else is on is taken to be: they'd be coming on into it */
const BY_OTHER = 100
/**
 * Where a floor server with their cloth begins going along the bar: each counter's places still to wipe, in stretches with none done, no one
 * on them and all to be gone along behind (`can`); the nearest end of one, and from it toward its other; not the end by the place another's on
 * (they're coming on into it), but the other, the two wiping toward each other. `per`: how many places each counter has, in their order.
 * Written into `out` (none made: asked each frame one stands free); false, none
 */
export function passStart(r: BarRound, per: readonly number[], can: (seat: number) => boolean, out: WipePass): boolean {
  let best = Infinity, from = 0
  const free = (s: number) => !r.wiped.has(s) && can(s) && !r.claimed(s)
  for (const n of per) {
    const end = from + n
    for (let a = from; a < end; a++) {
      if (!free(a)) continue
      let b = a
      while (b + 1 < end && free(b + 1)) b++
      const lo = r.far(a) + (a > from && r.claimed(a - 1) ? BY_OTHER : 0), hi = r.far(b) + (b + 1 < end && r.claimed(b + 1) ? BY_OTHER : 0)
      if (lo < best) { best = lo; out.seat = a; out.dir = 1 }
      if (b > a && hi < best) { best = hi; out.seat = b; out.dir = -1 }
      a = b
    }
    from = end
  }
  return best < Infinity
}
/** the place they go on to from `seat`, going `dir`: the next along the same counter, still to wipe, no one on it and to be gone along behind;
 * -1, they stop at this one */
export function passNext(r: BarRound, per: readonly number[], can: (seat: number) => boolean, seat: number, dir: number): number {
  let from = 0
  for (const n of per) {
    if (seat < from + n) {
      const s = seat + dir
      return s >= from && s < from + n && !r.wiped.has(s) && can(s) && !r.claimed(s) ? s : -1
    }
    from += n
  }
  return -1
}
