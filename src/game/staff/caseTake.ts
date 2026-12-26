// Rice balls made ahead, out of their case for the fire (item 1972, the owner's 「食材就這樣裸露」: they stand under glass now, and were gone from in there with nobody's hand in it while the
// second cook stood at the cooker). He stands before it, his left hand held out over the board, palm up: his right lifts the glass over onto the case's roof, takes them out by its open side
// one after another, the nearest first, and stands them in a row on that palm, and lets the glass down again; then both hands under them, and off. In the counter's own frame, like the
// counter's putting away (counterRound); numbers only, laid out once as he begins.
import { ease } from './binRound'
import { CASE_S, caseLid, fromSide, glide, type TrayPlaces } from './counterRound'

/** where he stands to it, square on, and how far he bends to it */
export const TAKES_AT = { x: 0.62, z: 0.97, lean: 0.05 } as const
/** his hands up from his sides first (s); one of them: his hand on it by, down on the other by */
const LEAD = 0.18, EACH = 0.62, GOT = 0.17, DOWN = 0.5, OPEN = LEAD + CASE_S.up
/** his left palm over the board: how far along, how high, how far out (nearer the back the more of them: clear of his chin); how high over it one's middle stands; how far apart two are */
const PALM = { x: 0.36, y: 1.14, z: 0.27, near: 0.352, up: 0.148, each: 0.148 } as const
/** both hands under them as he goes, so far either side of the middle; the right one on the lid, from and till when (counterRound's caseLid) */
const UNDER = 0.09, OPENS = [0.17, 0.56] as const, SHUTS = [0.15, 0.52] as const
/** his hand on one: by its side at the case's mouth; over its top as it's set down */
const BY = [-0.135, 0.055, 0] as const, OVER = [-0.01, 0.205, 0.04] as const

type Row = readonly number[]
export type TakeOut = { want: number; lasts: number; z: number; balls: readonly (readonly Row[])[] }
/** so many of the `n` in the case; where they stand in it (`tray`) */
export function takeOutPlan(want: number, n: number, tray: TrayPlaces): TakeOut {
  const w = Math.max(0, Math.min(want, n, tray.z.length)), z = Math.min(PALM.z, PALM.near - ((w - 1) / 2) * PALM.each), up = PALM.y + PALM.up
  const balls = Array.from({ length: w }, (_, i) => {
    const j = Math.min(n, tray.z.length) - 1 - i, from = OPEN + i * EACH, to = z + ((w - 1) / 2 - i) * PALM.each, turn = tray.turn[j], zAt = (k: number) => tray.z[j] + (to - tray.z[j]) * k
    return [
      [from + GOT, tray.x, tray.up, tray.z[j], turn], [from + 0.26, tray.x - 0.07, tray.up + 0.012, zAt(0.06), turn], [from + 0.34, 0.66, 1.17, zAt(0.4), turn * 0.6],
      [from + 0.42, 0.48, 1.27, zAt(0.8), turn * 0.2], [from + DOWN, PALM.x, up, to, 0],
    ]
  })
  return { want: w, lasts: OPEN + w * EACH + CASE_S.shut, z, balls }
}
/** a moment of it: how far over the lid is; his two hands; how many he has hold of or on his palm by now, where each is (x, y, z, its turn); and whether all of them are on it */
export type TakeOutNow = { lid: number; right: number[]; left: number[]; got: number; balls: number[][]; all: boolean }
export const newTakeOut = (): TakeOutNow => ({ lid: 0, right: [0, 0, 0], left: [0, 0, 0], got: 0, balls: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], all: false })
/** how far out his left palm is `t` s into it: under the first as it comes, on a little toward the back for each after it, under the middle of them all along */
export function palmAt(p: TakeOut, t: number): number {
  let z = p.z + ((p.want - 1) / 2) * PALM.each
  for (let i = 1; i < p.want; i++) z -= (PALM.each / 2) * ease((t - OPEN - i * EACH - 0.27) / 0.21)
  return z
}
const ROW = [0, 0, 0, 0, 0], A = [0, 0, 0], B = [0, 0, 0], HIM: Row = [0, TAKES_AT.x, TAKES_AT.z, 0, TAKES_AT.lean]

/** his right hand's holds: 0 the lid, up; 1.. each of them; then the lid, down; then under them */
const holds = (p: TakeOut) => p.want + 3
const holdFrom = (p: TakeOut, i: number) => (i === 0 ? LEAD + OPENS[0] : i <= p.want ? OPEN + (i - 1) * EACH + GOT : i === p.want + 1 ? p.lasts - CASE_S.shut + SHUTS[0] : p.lasts)
const holdTill = (p: TakeOut, i: number) => (i === 0 ? LEAD + OPENS[1] : i <= p.want ? OPEN + (i - 1) * EACH + DOWN : i === p.want + 1 ? p.lasts - CASE_S.shut + SHUTS[1] : Infinity)
function holdAt(p: TakeOut, i: number, t: number, out: number[]) {
  if (i === 0) caseLid(t - LEAD, true, out)
  else if (i === p.want + 1) caseLid(t - p.lasts + CASE_S.shut, false, out)
  else if (i > p.want) { out[0] = PALM.x + UNDER; out[1] = PALM.y; out[2] = p.z }
  else {
    glide(p.balls[i - 1], t, ROW)
    const k = ease((t - holdFrom(p, i) - 0.05) / 0.2)
    for (let c = 0; c < 3; c++) out[c] = ROW[c + 1] + BY[c] + (OVER[c] - BY[c]) * k
  }
  return out
}
export function takeOut(p: TakeOut, t: number, o: TakeOutNow): TakeOutNow {
  const shut = p.lasts - CASE_S.shut
  o.lid = t < OPEN ? caseLid(t - LEAD, true, A) : t < shut ? 1 : caseLid(t - shut, false, A)
  o.got = 0
  for (let i = 0; i < p.want; i++) {
    if (t >= holdFrom(p, i + 1)) o.got = i + 1
    glide(p.balls[i], t, ROW)
    for (let c = 0; c < 4; c++) o.balls[i][c] = ROW[c + 1]
  }
  o.all = p.want > 0 && t >= holdTill(p, p.want)
  // ---- his left: up from his side and out over the board, there under them; over to its own side of the middle as the other comes in beside it
  A[0] = PALM.x - UNDER * ease((t - p.lasts + 0.22) / 0.22); A[1] = PALM.y; A[2] = palmAt(p, t)
  fromSide(HIM, false, A, Math.min(1, t / 0.75), o.left)
  // ---- his right: from one hold to the next, a little up over the straight way
  const R = o.right, m = holds(p)
  let i = 0
  while (i < m - 1 && t > holdTill(p, i)) i++
  const from = holdFrom(p, i)
  if (t >= from) holdAt(p, i, t, R)
  else if (i === 0) fromSide(HIM, true, holdAt(p, 0, from, A), t / from, R)
  else {
    const till = holdTill(p, i - 1), k = ease((t - till) / (from - till))
    holdAt(p, i - 1, till, A); holdAt(p, i, from, B)
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2])
    for (let c = 0; c < 3; c++) R[c] = A[c] + (B[c] - A[c]) * k
    R[1] += Math.min(0.12, d * 0.2) * Math.sin(Math.PI * k)
  }
  return o
}
/** the middle of his palms under them (the counter's frame), into `out`; and in his own as he goes off with them, `k` of the way (0..1) in before him from there: to his right, up off the
 * floor, out (the counter's measure) */
export const palmOf = (p: TakeOut, out: number[]) => { out[0] = PALM.x; out[1] = PALM.y; out[2] = p.z; return out }
export const goesWith = (p: TakeOut, k: number, out: number[]) => { const e = ease(k); out[0] = (PALM.x - TAKES_AT.x) * (1 - e); out[1] = PALM.y; out[2] = TAKES_AT.z - p.z; return out }
export const APART = UNDER
