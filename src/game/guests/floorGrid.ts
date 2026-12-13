// (item 1555, the owner's 「在開發模式下會看的到地板格子，為方便人多時去計算，會有人多交疊的狀況」) The floor in cells one body wide (stepAside's BODY: two in
// one cell are touching), square to the first counter (its along and lay, from its middle), and how many stand in each this frame: counted once a
// frame for everyone about (no list made, nothing new but the first time), read by the squeeze past each other (squeezePast: how many more are
// about where two meet) and drawn in developer mode (shops/grill/editor/FloorGrid). Pure: where everyone is, and drawing it, are the shop's.
//
// The bar's measure (half the world's).

import { BODY } from './stepAside'

/** a cell's side: one body's width, so two in a cell are touching */
export const CELL = BODY
/** the cell a length along (or across) is in */
export const cellOf = (v: number) => Math.floor(v / CELL)
/** a cell's middle, along (or across) */
export const cellMid = (i: number) => (i + 0.5) * CELL
/** a cell's two indices as one key (each within ±32767 cells) */
export const cellKey = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768)

/** how many cells a frame's count can hold (a table this big, at most three quarters full: a cell per person, and more people than this aren't about) */
export const TALLY_SLOTS = 256
const FULL = (TALLY_SLOTS * 3) >> 2
/** the count of one frame: who's in which cell, by a table kept from frame to frame (cleared, not made again) */
export type Tally = {
  /** each slot's cell (its key; -1 empty), how many are in it */
  keys: Float64Array; counts: Uint16Array
  /** the slots in use, in the order they were first used, and how many */
  used: Int16Array; n: number
  /** everyone counted, and how many cells have two in them, three or more */
  people: number; two: number; more: number
}
export const newTally = (): Tally => ({ keys: new Float64Array(TALLY_SLOTS).fill(-1), counts: new Uint16Array(TALLY_SLOTS), used: new Int16Array(TALLY_SLOTS), n: 0, people: 0, two: 0, more: 0 })

/** a new frame's count: nobody in it */
export function tallyClear(t: Tally) {
  for (let u = 0; u < t.n; u++) { const s = t.used[u]; t.keys[s] = -1; t.counts[s] = 0 }
  t.n = 0; t.people = 0; t.two = 0; t.more = 0
}

/** the slot a cell's kept in (its own, or the empty one it'd go in) */
function slotOf(t: Tally, key: number) {
  // (the two halves of the key mixed: cells next to each other far apart in the table)
  let s = (Math.imul(Math.floor(key / 65536), 0x9e3779b1) ^ Math.imul(key % 65536, 0x85ebca6b)) >>> 24
  while (t.keys[s] !== -1 && t.keys[s] !== key) s = (s + 1) & (TALLY_SLOTS - 1)
  return s
}

/** one more counted at (along, lay): how many are in their cell now (with them; 0: the table's full, not counted) */
export function tallyAdd(t: Tally, along: number, lay: number): number {
  const key = cellKey(cellOf(along), cellOf(lay)), s = slotOf(t, key)
  if (t.keys[s] === -1) {
    if (t.n >= FULL) return 0
    t.keys[s] = key
    t.used[t.n++] = s
  }
  const c = ++t.counts[s]
  t.people++
  if (c === 2) t.two++
  else if (c === 3) { t.two--; t.more++ }
  return c
}

/** how many are in a cell (by its indices) */
export function tallyAt(t: Tally, i: number, j: number): number {
  const key = cellKey(i, j), s = slotOf(t, key)
  return t.keys[s] === key ? t.counts[s] : 0
}

/** how many are in the cell (along, lay) is in and the eight round it */
export function crowdNear(t: Tally, along: number, lay: number): number {
  const i = cellOf(along), j = cellOf(lay)
  let n = 0
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += tallyAt(t, i + a, j + b)
  return n
}

/** how crowded a cell is: 0 one or nobody, 1 two (touching), 2 three or more (in each other) */
export const crowdLevel = (n: number): 0 | 1 | 2 => (n >= 3 ? 2 : n === 2 ? 1 : 0)

/** the u-th cell in use (in the order first counted): its indices and how many are in it (`out`, no new list) */
export function tallyCell(t: Tally, u: number, out: { i: number; j: number; n: number }) {
  const s = t.used[u], key = t.keys[s]
  out.i = Math.floor(key / 65536) - 32768
  out.j = (key % 65536) - 32768
  out.n = t.counts[s]
  return out
}
