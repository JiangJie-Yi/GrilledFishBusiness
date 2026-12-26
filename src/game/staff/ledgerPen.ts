/**
 * (item 1949, the owner's 「筆記本的字有點敷衍。」) His pen over his account book as he goes through it with the shop shut: it scribbled down the page over whatever
 * was there. Down the lines on its right page one by one, along each from what it is to its sum, its nib just off the paper, a touch at the sum: right; twice
 * under the total; down to the first blank line, a word for tomorrow written on it, lifted between its words, his hand low and off the rest of the page; a
 * look over it all, his pen held away; and from the top again. Never drawn up the page across what's written: off the paper on its way back. Pure:
 * where on the page, in the page's own lines and widths (shops/grill/staff/bossLedger has the paper)
 */

/** where the nib is: on which line from the page's top (a part of one, on the way from it to the next), how far across from the words' start to the sums' end (0..1),
 * how far lifted off the paper (0: on it) */
export type PenAt = { row: number; across: number; up: number }

/** a line gone over: down to it, along it; under the total, the way to each of the two strokes, the stroke; down to the blank line; the writing on it; the look
 * over it all (the first of it the pen on its way off); back up (s) */
const DOWN_S = 0.24, ALONG_S = 0.42, HOP_S = 0.2, RULE_S = 0.34, FOOT_S = 0.6, WRITE_S = 7.4, LOOK_S = 1.8, OFF_S = 0.5, BACK_S = 0.8
/** how far off the paper it goes along a line; from one to the next; on its longer ways, down to the blank line and back up */
const OVER = 0.22, HOP = 0.4, HIGH = 0.7, BACK = 0.4
/** across: where a line's words begin, where its sum is; the strokes under the total */
const START = 0.04, SUM = 0.86, RULE = 0.6, RULES = [0.2, 0.32]
/** what he writes: how far across it goes in all; its words, each with the lift after it (a part of a word's time); its letters' strokes a second, how tall (parts of a line) */
const WIDE = 0.62, WORDS = 5, LIFTED = 0.2, STROKES = 3.4, TALL = 0.2
/** where the pen's held while he looks it over, from the line he wrote on: out past the page's edge, below what's written */
const AWAY_ROW = 0.9, AWAY_ACROSS = 1.2, AWAY_UP = 0.9

const ease = (k: number) => k * k * (3 - 2 * k)
const put = (o: PenAt, row: number, across: number, up: number) => { o.row = row; o.across = across; o.up = up; return o }
/** `k` of the way from one place to another, up over it by `high` at its middle */
const between = (o: PenAt, k: number, r0: number, a0: number, u0: number, r1: number, a1: number, u1: number, high: number) => {
  const e = ease(Math.min(1, k))
  return put(o, r0 + (r1 - r0) * e, a0 + (a1 - a0) * e, u0 + (u1 - u0) * e + high * Math.sin(Math.PI * Math.min(1, k)))
}
/** how long going through all of it takes (s) */
export const passOf = (rows: number, summed: boolean) => rows * (DOWN_S + ALONG_S) - DOWN_S + (summed ? RULES.length * (HOP_S + RULE_S) : 0) + FOOT_S + WRITE_S + LOOK_S + BACK_S
/** the line he writes on: the first blank one, past the total if there's one */
export const blankOf = (rows: number, summed: boolean) => rows + (summed ? 1 : 0) + 0.1

/** where it is `t` s into going over a page of `rows` lines, their total under them (`summed`) or none; put in `out` */
export function penOver(t: number, rows: number, summed: boolean, out: PenAt = { row: 0, across: 0, up: 0 }): PenAt {
  let s = Math.max(0, t) % passOf(rows, summed)
  for (let k = 0; k < rows; k++) {
    // (at the first of them already, from the last time through)
    if (k) {
      if (s < DOWN_S) return between(out, s / DOWN_S, k - 1, SUM, 0, k, START, OVER, HOP)
      s -= DOWN_S
    }
    if (s < ALONG_S) { const u = s / ALONG_S; return put(out, k, START + (SUM - START) * ease(u), OVER * (1 - ease(Math.max(0, u * 4 - 3)))) }
    s -= ALONG_S
  }
  // (from where it is as each thing's begun)
  let row = rows - 1, across = SUM
  if (summed) {
    for (let k = 0; k < RULES.length; k++) {
      const at = rows + RULES[k]
      if (s < HOP_S) return between(out, s / HOP_S, row, across, 0, at, RULE, 0, HOP)
      s -= HOP_S
      if (s < RULE_S) return between(out, s / RULE_S, at, RULE, 0, at - 0.02, 1, 0, 0)
      s -= RULE_S
      row = at - 0.02; across = 1
    }
  }
  const foot = blankOf(rows, summed)
  if (s < FOOT_S) return between(out, s / FOOT_S, row, across, 0, foot, 0, 0, HIGH)
  s -= FOOT_S
  if (s < WRITE_S) {
    // (a word at a time: along it on the paper, up and down as it goes, as tall as a letter; lifted over to the next)
    const u = (s / WRITE_S) * WORDS, word = Math.floor(u), w = u - word, on = 1 - LIFTED, off = Math.max(0, (w - on) / LIFTED)
    const along = off ? on * 0.92 + off * (1 - on * 0.92) : w * 0.92, tall = TALL * Math.min(1, w * 6) * (1 - off)
    return put(out, foot - tall * (0.5 - 0.5 * Math.cos(s * STROKES * Math.PI * 2)), (WIDE * (word + along)) / WORDS, off ? HOP * Math.sin(Math.PI * off) : 0)
  }
  s -= WRITE_S
  if (s < LOOK_S) return between(out, s / OFF_S, foot, WIDE, 0, foot + AWAY_ROW, AWAY_ACROSS, AWAY_UP, 0)
  return between(out, (s - LOOK_S) / BACK_S, foot + AWAY_ROW, AWAY_ACROSS, AWAY_UP, 0, START, OVER, BACK)
}
