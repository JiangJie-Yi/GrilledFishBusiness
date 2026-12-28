/**
 * The hearth's places (the owner's, 2026-11-10: in a rush the fire was crowded with skewers standing anywhere round it, the board heaped,
 * the plating place piled up and spilling over): fixed places, so many and no more, and what waits when they're full.
 *
 * - Round the fire, RING_SLOTS places for skewers standing in the ash, each at its own bearing about the fire's middle (in the dish's own
 *   frame, degrees from +x toward +z), clear of the camera's line onto the fire and of where the plate stood (AVOID). A skewer goes on only
 *   into a free one; with all of them taken, none goes on and the cook at the board waits with what he's brought.
 * - On the board, BOARD_SLOTS raw skewers at most, side by side; the second cook brings no more than there's room for.
 * - The grill net's own three places are the net's (menu.ts netSpots).
 */

/** how many skewers stand round the fire at most */
export const RING_SLOTS = 8
/** how many raw pieces wait on the board at most (item 115, the owner's, 2026-11-15: "ten at most, 10/10; not queued up one on another":
 * it was four, the rest waiting unseen in the fridge in a queue) */
export const BOARD_SLOTS = 10
/** the bearings kept clear round the fire (the camera's line onto it, the plate's old place; the uchiwa fan stood by the hearth's edge
 * (item 104, the owner's, 2026-11-14: two corn skewers stood right in front of it, at 80° and 116°, as the camera sees it); and, item 2025, the grill
 * net in its corner with the embers raked out to it, and beside it, -48, the third cook's way in from his bay with the charcoal: so they all stand on
 * the guests' side and the left, as in the owner's video), and by how much each side */
// (item 1090: the fan's bearing 97 now, the ledge it hangs from in on the smaller hearth's face: 85 it was)
export const AVOID = [54, -48, 97, 3]
/** the fan's bearing (in AVOID) */
export const FAN_AZ = 97
export const AVOID_BY = 26

/** the gap between two bearings, in degrees, 0..180 */
export const gapDeg = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180)

/**
 * The places' bearings: as evenly as they go over what's clear of AVOID, the larger stretch taking the more (the two stretches between the
 * two kept clear, each place a stretch's end or shared out along it)
 */
export const RING_AZ: readonly number[] = (() => {
  // (the clear stretches, each from one kept-clear bearing's edge round to the next's)
  const edges = [...AVOID].sort((a, b) => a - b)
  const runs: [number, number][] = edges.map((a, i) => {
    const b = edges[(i + 1) % edges.length] + (i + 1 === edges.length ? 360 : 0)
    return [a + AVOID_BY, b - AVOID_BY] as [number, number]
    // (kept-clear bearings near together leave no stretch between them: none goes there)
  }).filter(([a, b]) => b > a)
  const total = runs.reduce((s, [a, b]) => s + Math.max(0, b - a), 0)
  // (shared out by length, each at least one; the rest by the largest leftover)
  const want = runs.map(([a, b]) => (Math.max(0, b - a) / total) * RING_SLOTS)
  const n = want.map((w) => Math.max(1, Math.floor(w)))
  while (n.reduce((s, x) => s + x, 0) < RING_SLOTS) {
    let best = 0
    for (let i = 1; i < runs.length; i++) if (want[i] - n[i] > want[best] - n[best]) best = i
    n[best]++
  }
  const out: number[] = []
  runs.forEach(([a, b], i) => {
    if (n[i] === 1) out.push((a + b) / 2)
    else for (let k = 0; k < n[i]; k++) out.push(a + ((b - a) * k) / (n[i] - 1))
  })
  return out.map((d) => ((d % 360) + 540) % 360 - 180)
})()

/** the first free place round the fire (by its number), or null: all taken */
export function freeRingSlot(taken: ReadonlySet<number>): number | null {
  for (let k = 0; k < RING_SLOTS; k++) if (!taken.has(k)) return k
  return null
}

/** how many more raw skewers the board has room for, with `onBoard` on it and `coming` on their way to it */
export const boardRoom = (onBoard: number, coming = 0) => Math.max(0, BOARD_SLOTS - onBoard - coming)

/** (item 1831) one lying on the board: how wide it is across its stick and how thick (the fire's metres) */
export type OnBoard = { w: number; t: number }
/** how far apart two lie on it, and the steepest they lean on one another */
export const BOARD_AIR = 0.012, BOARD_LEAN = (75 * Math.PI) / 180
/**
 * (Item 1831: raw, a fish is up to 33 cm across; they were laid 14 apart whatever they were, each in the next one's side) How one column of the
 * board's skewers lies on it, from its back to its front over `deep` of it: flat, side by side, while there's room; with more, each leaning
 * back on the one behind it, all as steep as it takes and no steeper (`lean`, radians; their faces to the cook), as a cook lines them up in a
 * tray. `at`: how far the middle of each one's outline, leaning so, is from the column's middle, toward the front
 */
export function boardColumn(col: readonly OnBoard[], deep: number): { lean: number; at: number[] } {
  if (!col.length) return { lean: 0, at: [] }
  const front: number[] = []
  let a = 0, total = 0
  for (; ; a = Math.min(BOARD_LEAN, a + Math.PI / 180)) {
    const s = Math.sin(a), c = Math.cos(a)
    // (each one's front edge on the board; how far it is to the next one's: past the whole of it, or its underside on this one's face)
    front[0] = col[0].w * c
    for (let i = 1; i < col.length; i++) {
      const t = col[i - 1].t
      front[i] = front[i - 1] + BOARD_AIR + Math.min(t * s + col[i].w * c, s > 0 ? t / s : Infinity)
    }
    total = front[col.length - 1] + col[col.length - 1].t * s
    if (total <= deep || a >= BOARD_LEAN) break
  }
  // (no room even so: closer, a little into one another)
  const k = Math.min(1, deep / total), s = Math.sin(a), c = Math.cos(a)
  return { lean: a, at: col.map(({ w, t }, i) => (front[i] + (t * s - w * c) / 2 - total / 2) * k) }
}
