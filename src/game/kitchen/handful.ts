// (item 1965, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」) Two skewers in the head chef's tongs on the one trip. From six till one his hands were never still, and there
// were two on a fire with places for eight, five or six on the board waiting for it three quarters of an hour: a trip there and back for each of them, putting it on and taking it off.
// Pure: which two go together, the places round the fire for them, how they lie side by side in his tongs, and the way from the one to the next. What he does with them is
// roasting/handful's (shops/grill).
import { gapDeg, RING_AZ, RING_SLOTS } from './fireSlots'

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }

/** (degrees) no further round the fire than this from one place straight on to another with one in his tongs */
export const NEXT_TO = 100
/** whether place `b` round the fire is next to `a`: near enough, and nothing standing between them (`taken`) */
export function nextTo(a: number, b: number, taken: ReadonlySet<number>): boolean {
  const gap = gapDeg(RING_AZ[a], RING_AZ[b])
  if (a === b || gap > NEXT_TO) return false
  for (const k of taken) if (k !== a && k !== b && gapDeg(RING_AZ[a], RING_AZ[k]) + gapDeg(RING_AZ[k], RING_AZ[b]) < gap + 1) return false
  return true
}
/** two free places next to one another round the fire, the first there are, the nearest to one another; null: none, one goes on by itself */
export function twoPlaces(taken: ReadonlySet<number>): [number, number] | null {
  for (let a = 0; a < RING_SLOTS; a++) {
    if (taken.has(a)) continue
    let near = -1
    for (let b = 0; b < RING_SLOTS; b++) {
      if (!taken.has(b) && nextTo(a, b, taken) && (near < 0 || gapDeg(RING_AZ[a], RING_AZ[b]) < gapDeg(RING_AZ[a], RING_AZ[near]))) near = b
    }
    if (near >= 0) return [a, near]
  }
  return null
}

/** which of the others waiting goes on the fire with the first: the one that takes most nearly as long there (`takes`, s), to be salted, glazed and taken off with it too; of those alike, the
 * first in the orders. The first is always the one whose turn it is: none waits for more than its own turn */
export function goesWith<P>(first: P, others: readonly P[], takes: (p: P) => number): P | undefined {
  let best: P | undefined, off = Infinity
  for (const p of others) { const d = Math.abs(takes(p) - takes(first)); if (d < off) { best = p; off = d } }
  return best
}

/** (s) one that's to be done this soon as he has the first in his tongs comes off with it; he waits for it at it so long at the most (nothing's taken off under done), and then goes on
 * with the one */
export const SOON = 1, WAITS = 0.45
/** (s) how long till one is done, `r` of the way through and to come off at `at`, `takes` s the whole of it on the fire as it burns now */
export const doneIn = (r: number, at: number, takes: number) => Math.max(0, (at - r) * takes)
/** which of the others comes off with the first: of those done the furthest on (`on`), with none of them the soonest done (`left` s), no later than SOON; none: the first by itself */
export function offWith<P>(others: readonly P[], left: (p: P) => number, on: (p: P) => number): P | undefined {
  let best: P | undefined, wait = SOON, far = 0
  for (const p of others) {
    const s = left(p), r = on(p)
    if (s > SOON || (best && (s > wait || (s === wait && r <= far)))) continue
    best = p; wait = s; far = r
  }
  return best
}

/** two in his tongs: their rods this near one another where they hold them, at the least and at the most; the one's top leaning so far away from the other's at the most (radians); and
 * so much air between what's on them */
export const RODS = 0.03, RODS_MOST = 0.12, FAN = 0.5, AIR = 0.004
/** how far apart their rods are to be where they're held for what's on them not to touch, the one leaning `lean` away: `a`, how far out from its rod toward the other what's on it goes,
 * by each `step` up from where it's held; `b`, the other's toward it */
export function apart(a: readonly number[], b: readonly number[], step: number, lean: number): number {
  const s = Math.sin(lean), c = Math.cos(lean)
  let gap = 0
  for (let i = 0; i < a.length; i++) {
    const x = (i + 0.5) * step, up = x * c + a[i] * s, k = Math.round(up / step - 0.5)
    const t = Math.max(b[k - 1] ?? 0, b[k] ?? 0, b[k + 1] ?? 0)
    if (t > 0) gap = Math.max(gap, a[i] * c + t + AIR - x * s)
  }
  return gap
}
/** how two lie in his tongs: their rods together, the one's top leaning away from the other's no more than what's on them asks for; only what's thick has the rods further apart too */
export function fanned(a: readonly number[], b: readonly number[], step: number): { gap: number; lean: number } {
  let lean = 0
  while (lean < FAN && apart(a, b, step, lean) > RODS) lean = Math.min(FAN, lean + 0.02)
  return { gap: Math.min(RODS_MOST, Math.max(RODS, apart(a, b, step, lean))), lean }
}

type P3 = { x: number; y: number; z: number }
/** straight on with one in his tongs, from `from` to `to`: to the next one beside it, or from beside the one just set down to its own place. Off what it stood by first, the way its face is
 * (`n`), so far (`off`: as thick as the two are) and `up` (its rod out of the ash), over, and in again there; onto its place from `down` over it */
export type Hop = { from: P3; to: P3; n: P3; off: number; up: number; down: number }
/** (s) at his ease, by how far it is */
export const hopS = (far: number) => Math.min(0.66, 0.27 + 0.42 * far)
/** `k` (0..1) of the way */
export function hopWay(k: number, h: Hop, out: P3): P3 {
  const over = soft((k - 0.16) / 0.6), clear = soft(k / 0.32) * (1 - soft((k - 0.64) / 0.34))
  const up = h.up * clear + h.down * soft((k - 0.3) / 0.4) * (1 - soft((k - 0.8) / 0.2))
  out.x = h.from.x + (h.to.x - h.from.x) * over + h.n.x * h.off * clear
  out.y = h.from.y + (h.to.y - h.from.y) * over + h.n.y * h.off * clear + up
  out.z = h.from.z + (h.to.z - h.from.z) * over + h.n.z * h.off * clear
  return out
}
