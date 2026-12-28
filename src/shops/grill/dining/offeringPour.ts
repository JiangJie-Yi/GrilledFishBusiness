/**
 * (Item 2027, the owner's 「取消扣掉1000，改成會扣掉店內的清酒1瓶」) The offering at the shrine as it's played, frame by frame: a bottle of the shop's own sake comes up to the shelf's right end, as
 * from the player's hand, and is poured into the flask brought out before it (the flask stood under the vase's leaves, there's no room to pour there); it's set down at the shelf's front corner
 * while the flask fills the three cups, the last of them full just as the golden light springs out (game/play/omiki's POUR_S, item 2020: when that comes hasn't moved); and there it stands
 * for as long as the blessing does, then it's taken away. The flask goes home once the light's up.
 *
 * All of it in the shelf's own frame (x out from the wall to the room below nought, z along it to the right, its top at y 0), its places given: each may have been moved by hand in edit mode.
 * Pure: the shrine draws by it (altar), tests/bdd/omiki goes through it.
 */
import { POUR_S } from '@/game/play/omiki'

export type Place = { x: number; y: number; z: number }
/** where one of the two is: its foot, how far it's tipped toward the shelf's right end (below nought, its left; radians), and how big (1 its own, 0 not there) */
export type Held = Place & { tip: number; size: number }
/** where the flask and the bottle stand, and the middle cup (its rim), how far the two either side of it are */
export type PourPlaces = { flask: Place; bottle: Place; cup: Place; apart: number }
/** what's poured into: a cup from the left, the flask, nothing */
export type Into = 0 | 1 | 2 | 'flask' | null
export type PourNow = { flask: Held; bottle: Held; into: Into; /** how strong the stream is (0..1), and where it falls: from the lip it leaves down to what it's poured into */ flow: number
  stream: { x: number; z: number; top: number; foot: number }; /** how full each cup is */ cups: [number, number, number]; /** how full the bottle is */ level: number }

/** how high the flask's mouth is over its foot, and the bottle's, open (the shelf's units: the bottle in the shop's, over altar's ALTAR_SCALE) */
export const FLASK_H = 0.15, BOTTLE_H = 0.256
/** their mouths' own half widths there: what's poured leaves each at its lower lip */
const LIP = 0.0143, FLASK_LIP = 0.012
/** when each part of it is over (s from the click): the flask brought out and the bottle come up to it; the flask filled; the bottle set down; the flask at the first cup. The three cups then share
 * what's left till the light */
export const OUT_S = 0.42, FILLED_S = 1.12, DOWN_S = 1.6, CUPS_S = 1.5
export const EACH_S = (POUR_S - CUPS_S) / 3
/** the flask goes home once the light's up: over the lantern and down (till the middle one), then in under the vase's leaves; and how long the bottle takes to be gone, the blessing over */
export const HOME_S = [4, 4.55, 5] as const, AWAY_S = 0.55
/** how much of it is left in the bottle, the flask filled out of it: seen as it comes upright again (tipped right over, what's in it is all down its neck) */
export const BOTTLE_LEFT = 0.3
/** from one cup on to the next (s); how far over it the flask's held; how it leans, brought out, held ready and pouring */
const GLIDE = 0.2, OVER = 0.065, LEAN = 0.1, READY = 0.85, POURS = 1.1
/** when it runs into a cup, from when that one's turn begins (s): once the flask's over it and tipped, till just before it's moved on */
const RUNS = (i: number) => (i ? GLIDE + 0.02 : 0.08), STOPS = EACH_S - 0.07
/** how long each of them's poured into (s), for its sound */
export const pourLasts = (into: Exclude<Into, null>) => (into === 'flask' ? FILLED_S - OUT_S : STOPS - RUNS(into))
/** how the bottle's tipped as it begins to pour and as it's done */
const TIP_FROM = 1.66, TIP_TO = 2.08
/** how far beside a cup the flask's foot is, its mouth over it */
const BESIDE = FLASK_H * Math.sin(POURS)

const unit = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k)
const smooth = (x: number, a: number, b: number) => { const k = unit((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const smoother = (x: number, a: number, b: number) => { const k = unit((x - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10) }
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
/** along a curve from `a` to `d`, leaving it for `b`, coming at it from `c` (each as far off its own end) */
function along(o: Place, a: Place, bx: number, by: number, bz: number, d: Place, cx: number, cy: number, cz: number, k: number) {
  const m = 1 - k, p = m * m * m, q = 3 * m * m * k, r = 3 * m * k * k, s = k * k * k
  o.x = p * a.x + q * (a.x + bx) + r * (d.x + cx) + s * d.x
  o.y = p * a.y + q * (a.y + by) + r * (d.y + cy) + s * d.y
  o.z = p * a.z + q * (a.z + bz) + r * (d.z + cz) + s * d.z
}
const put = (o: Place, x: number, y: number, z: number) => { o.x = x; o.y = y; o.z = z }

const AT_FILL: Place = { x: 0, y: 0, z: 0 }, AT_CUP: Place = { x: 0, y: 0, z: 0 }, AT_POUR: Place = { x: 0, y: 0, z: 0 }, FROM: Place = { x: 0, y: 0, z: 0 }
/** where the flask's held to be filled: out before the cups' stand's right end, clear of all that's on the shelf */
const fillAt = (p: PourPlaces) => put(AT_FILL, p.cup.x - 0.075, p.cup.y + 0.03, p.cup.z + 0.1)
/** where its foot is as it pours into cup `i`: over the cups before it, tipped to the right, so never over the oranges */
const cupAt = (o: Place, p: PourPlaces, i: number) => put(o, p.cup.x, p.cup.y + OVER, p.cup.z + (i - 1) * p.apart - BESIDE)
/** where the bottle's foot is, tipped `tip` to the left, its lower lip a little over the flask's mouth */
function pourAt(o: Place, tip: number) {
  const mx = AT_FILL.x, my = AT_FILL.y + FLASK_H * Math.cos(LEAN) + 0.014 + LIP * Math.sin(tip), mz = AT_FILL.z + FLASK_H * Math.sin(LEAN) + LIP * Math.cos(tip)
  put(o, mx, my - BOTTLE_H * Math.cos(tip), mz + BOTTLE_H * Math.sin(tip))
}

export const newPour = (): PourNow => ({ flask: { x: 0, y: 0, z: 0, tip: 0, size: 1 }, bottle: { x: 0, y: 0, z: 0, tip: 0, size: 0 }, into: null, flow: 0, stream: { x: 0, z: 0, top: 0, foot: 0 }, cups: [0, 0, 0], level: 1 })
/** whether anything of it still moves `t` s from the click, or `gone` s from the blessing's end (below nought, it isn't over) */
export const pourMoves = (t: number, gone: number) => t < HOME_S[2] + 0.1 || (gone >= 0 && gone < AWAY_S + 0.1)

/** all of it `t` s from the click; `gone` s since the blessing went, below nought while it stands (or is on its way) */
export function pourNow(t: number, gone: number, p: PourPlaces, out: PourNow): PourNow {
  const { flask: f, bottle: b, stream } = out
  fillAt(p)
  out.into = null
  out.flow = 0
  const over = gone >= 0
  // (each cup fills as the stream's on it, and stands full while the blessing does)
  for (let i = 0; i < 3; i++) out.cups[i] = over ? 0 : smooth(t, CUPS_S + i * EACH_S + RUNS(i) + 0.04, CUPS_S + (i + 1) * EACH_S - 0.04)
  // ── the flask ──
  if (over || t >= HOME_S[2]) { put(f, p.flask.x, p.flask.y, p.flask.z); f.tip = 0 }
  else if (t < OUT_S) {
    // (out from under the leaves first, then up and across before the little lantern)
    const k = smoother(t, 0, OUT_S)
    along(f, p.flask, -0.23, 0.01, 0.0025, AT_FILL, -0.08, 0.06, 0.1, k)
    f.tip = LEAN * k
  } else if (t < FILLED_S) {
    // (filled: a little lower as it's heavier)
    const k = smooth(t, OUT_S, FILLED_S)
    put(f, AT_FILL.x, AT_FILL.y - 0.007 * k, AT_FILL.z)
    f.tip = LEAN
    out.into = 'flask'
    out.flow = smooth(t, OUT_S, OUT_S + 0.1) * (1 - smooth(t, FILLED_S - 0.12, FILLED_S))
    // (from the bottle's lip, over the middle of the flask's mouth, to a little way down its neck)
    const my = f.y + FLASK_H * Math.cos(LEAN)
    stream.x = f.x
    stream.z = f.z + FLASK_H * Math.sin(LEAN)
    stream.top = my + 0.016 + 0.007 * k
    stream.foot = my - 0.012
  } else if (t < CUPS_S) {
    const k = smoother(t, FILLED_S, CUPS_S)
    put(FROM, AT_FILL.x, AT_FILL.y - 0.007, AT_FILL.z)
    cupAt(AT_CUP, p, 0)
    along(f, FROM, -0.02, 0.06, -0.08, AT_CUP, -0.07, 0.05, 0.04, k)
    f.tip = lerp(LEAN, READY, k)
  } else if (t < HOME_S[0]) {
    const tt = t - CUPS_S, i = Math.min(2, Math.floor(tt / EACH_S)), inIt = tt - i * EACH_S
    const go = i ? smoother(inIt, 0, GLIDE) : 1
    cupAt(AT_CUP, p, i)
    put(f, AT_CUP.x, AT_CUP.y + Math.sin(Math.PI * go) * 0.014, AT_CUP.z - (1 - go) * p.apart)
    const flows = tt < 3 * EACH_S ? smooth(inIt, RUNS(i), RUNS(i) + 0.1) * (1 - smooth(inIt, STOPS - 0.1, STOPS)) : 0
    if (flows > 0) { out.into = i as 0 | 1 | 2; out.flow = flows }
    // (tipped first, then it runs, and stopped before it's tipped back: what's poured falls in the cup, never short of it. A hair's wavering in the hand; and the last one poured, it comes
    // upright again as it waits to go home)
    const tips = tt < 3 * EACH_S ? smooth(inIt, RUNS(i) - 0.08, RUNS(i) + 0.04) * (1 - smooth(inIt, STOPS - 0.03, EACH_S)) : 0
    f.tip = READY + (POURS - READY) * tips + Math.sin(t * 9) * 0.01 * tips - (READY - 0.45) * smooth(t, POUR_S, HOME_S[0])
    stream.x = f.x
    stream.z = f.z + FLASK_H * Math.sin(f.tip) - FLASK_LIP * Math.cos(f.tip)
    stream.top = f.y + FLASK_H * Math.cos(f.tip) - FLASK_LIP * Math.sin(f.tip)
    stream.foot = p.cup.y - 0.004
  } else {
    // (home: up over the oranges and the lantern, down behind the bottle, clear of it and of the leaves over its place, and in under them, as low as it came out)
    const k = 2 * smoother(t, HOME_S[0], HOME_S[2])
    put(FROM, p.flask.x - 0.05, p.flask.y + 0.17, p.flask.z - 0.0075)
    if (k < 1) { cupAt(AT_CUP, p, 2); along(f, AT_CUP, -0.03, 0.1, 0.08, FROM, 0, 0.105, -0.02, k) }
    else along(f, FROM, 0, -0.105, 0.002, p.flask, -0.055, 0.004, -0.005, k - 1)
    f.tip = 0.45 * (1 - smooth(k, 0, 0.9))
  }
  // ── the bottle ──
  out.level = lerp(1, BOTTLE_LEFT, over ? 1 : smooth(t, FILLED_S + 0.1, DOWN_S))
  const rest = p.bottle
  if (over) {
    // (taken off the shelf toward the room, and out of sight)
    const k = smoother(gone, 0, AWAY_S)
    put(FROM, rest.x - 0.3, rest.y + 0.06, rest.z + 0.1)
    along(b, rest, 0, 0.1, 0, FROM, 0.1, 0.1, 0, k)
    b.tip = 0
    b.size = 1 - smooth(gone, AWAY_S * 0.5, AWAY_S)
  } else if (t < OUT_S) {
    // (up from before the shelf, as from the player's hand, tipping as it comes over the flask)
    const k = smoother(t, 0, OUT_S)
    pourAt(AT_POUR, TIP_FROM)
    put(FROM, AT_POUR.x - 0.32, AT_POUR.y - 0.3, AT_POUR.z + 0.1)
    along(b, FROM, 0.02, 0.24, 0.02, AT_POUR, -0.02, 0.07, 0.04, k)
    b.tip = -TIP_FROM * smooth(t, OUT_S * 0.2, OUT_S)
    b.size = 0.3 + 0.7 * smooth(t, 0, OUT_S * 0.45)
  } else if (t < FILLED_S) {
    const tip = lerp(TIP_FROM, TIP_TO, smooth(t, OUT_S, FILLED_S))
    pourAt(b, tip)
    b.tip = -tip
    b.size = 1
  } else if (t < DOWN_S) {
    // (upright again and down on the corner)
    const k = smoother(t, FILLED_S, DOWN_S)
    pourAt(AT_POUR, TIP_TO)
    along(b, AT_POUR, 0, 0.05, 0.05, rest, -0.02, 0.1, 0.014, k)
    b.tip = -TIP_TO * (1 - smooth(t, FILLED_S, FILLED_S + (DOWN_S - FILLED_S) * 0.86))
    b.size = 1
  } else {
    // (set down: it rocks a moment on its foot, never into the board)
    const s = t - DOWN_S
    b.tip = s < 0.5 ? 0.045 * Math.exp(-9 * s) * Math.sin(26 * s) : 0
    put(b, rest.x, rest.y + 0.028 * Math.abs(Math.sin(b.tip)), rest.z)
    b.size = 1
  }
  return out
}
