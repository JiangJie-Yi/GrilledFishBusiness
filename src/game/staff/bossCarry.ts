/**
 * (item 1915, the owner's 「嗯?怎移動會?」: his sleeve out through the cook table beside the big bowl) The owner carried by the pointer: how high
 * he's held as he goes, in the world's metres. He jumped most of a metre back as he was taken hold of (his feet put where the pointer met the
 * floor, not where it had hold of him), into the counter before him; and held a hand's breadth off the floor he went through whatever stood there.
 *
 * Now where he was taken hold of stays under the pointer, he's held where he'd be put down (the nearest place he'd stand clear, never in a counter),
 * and taken from one place to another over what stands between, he's lifted over it: not on over it till he's high enough, let down again past it.
 */
export const CARRY_HOLD = {
  /** off the floor, nothing there; over a counter and what's on it (the counters' tops 0.74 up, the chopping board on them 0.79, the bowl 0.9) */
  low: 0.27, over: 0.98,
  /** as high as this he may go over one */
  clear: 0.82,
  /** how quick he's lifted, and let down again (a second) */
  up: 14, down: 7,
  /** how far out from his middle he is, his hands at his sides; and what he stands on */
  round: 0.5, feet: 0.27,
  /** let go within this of where he was taken up, he's there still */
  still: 0.3,
} as const

/** how high he's held a frame on; `over`: something stands where he is or where he's next */
export function heldUp(up: number, over: boolean, dt: number): number {
  const to = over ? CARRY_HOLD.over : CARRY_HOLD.low
  return up + (to - up) * (1 - Math.exp(-dt * (to > up ? CARRY_HOLD.up : CARRY_HOLD.down)))
}
/** whether he may go on to where he's next (`over`: something stands there), as high as he is */
export const mayGoOver = (up: number, over: boolean): boolean => !over || up >= CARRY_HOLD.clear

type P = [number, number]
/** where he's held as he's carried, and put down if he's let go now: where he was, the pointer hardly moved (`off`, how far, the world's metres); a seat it's by; else the nearest place he'd
 * stand (`spot`); none near, where he was held last */
export const carriedTo = (a: { off: number; from: P; seat: P | null; spot: P | null; last: P }): P => (a.off < CARRY_HOLD.still ? a.from : a.seat ?? a.spot ?? a.last)
