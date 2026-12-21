/**
 * (item 1792) The stock keeper at the water dispenser's paper cups (guestbar/stocker), beat by beat, so his hands, the tube's cap, the
 * sleeve and the bin's bag keep time (seconds of his round, the shop's clock).
 *
 * Feeding the tube on the wall: a hand up to its cap and the cap lifted off (held up and out in that hand), the sleeve raised over the
 * tube's top in the other, let go into it (its cups sliding down onto the stack, landing with a little settle), the cap put back on, the
 * hand down. Emptying the cups' bin: bent to it, the bag's top gathered up off its rim, lifted out by its top (the cups in it), a new bag
 * shaken out into the bin, and up again with the full one in his hand, to take back to the stock room's recycling.
 */
type Beats<B extends string> = readonly (readonly [B, number])[]
export type FeedBeat = 'reach' | 'lift' | 'raise' | 'drop' | 'cap' | 'down'
export type BagBeat = 'bend' | 'gather' | 'lift' | 'fresh' | 'up'

/** feeding the tube: each beat and how long it is (s) */
export const FEED_BEATS: Beats<FeedBeat> = [['reach', 0.45], ['lift', 0.4], ['raise', 0.5], ['drop', 0.5], ['cap', 0.5], ['down', 0.35]]
/** emptying the bin: each beat and how long it is (s) */
export const BAG_BEATS: Beats<BagBeat> = [['bend', 0.5], ['gather', 0.4], ['lift', 0.6], ['fresh', 0.8], ['up', 0.3]]

const total = <B extends string>(b: Beats<B>) => b.reduce((n, [, len]) => n + len, 0)
/** when a beat begins (s into the round) */
export function startOfBeat<B extends string>(beats: Beats<B>, beat: B): number {
  let at = 0
  for (const [b, len] of beats) {
    if (b === beat) return at
    at += len
  }
  return at
}
/** the beat `t` seconds in, when it began and how far through it (0..1); past the last, 'done' (k 1) */
export function beatOf<B extends string>(beats: Beats<B>, t: number): { beat: B | 'done'; at: number; k: number } {
  let at = 0
  for (const [beat, len] of beats) {
    if (t < at + len) return { beat, at, k: Math.max(0, (t - at) / len) }
    at += len
  }
  return { beat: 'done', at, k: 1 }
}

/** how long feeding the tube and emptying the bin take (s) */
export const FEED_S = total(FEED_BEATS), BAG_S = total(BAG_BEATS)
/** when the sleeve's let go into the tube and when it's down on the stack (its cups counted in then); when the full bag comes up out of
 * the bin (the bin's count gone with it) and when the new one's in */
export const DROP_AT = startOfBeat(FEED_BEATS, 'drop'), LANDED_AT = startOfBeat(FEED_BEATS, 'cap')
export const BAG_OUT_AT = startOfBeat(BAG_BEATS, 'lift'), BAG_IN_AT = startOfBeat(BAG_BEATS, 'up')

const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/** how far the tube's cap is lifted off `t` seconds into feeding it (0 on .. 1 off and held up out of the way) */
export function capOffAt(t: number): number {
  const b = beatOf(FEED_BEATS, t)
  if (b.beat === 'lift') return smooth(b.k)
  if (b.beat === 'raise' || b.beat === 'drop') return 1
  if (b.beat === 'cap') return 1 - smooth(b.k)
  return 0
}
/** (item 1808: the tube over the bin now, further in from him) how far he's up on his toes and leant in to the tube `t` seconds in (0 .. 1) */
export function feedUpAt(t: number): number {
  const b = beatOf(FEED_BEATS, t)
  return b.beat === 'reach' ? smooth(b.k) : b.beat === 'down' ? 1 - smooth(b.k) : b.beat === 'done' ? 0 : 1
}
/** how far down the tube the sleeve's gone `t` seconds in (0 let go .. 1 on the stack; faster as it goes, the tube draws it), or -1: in his
 * hand still, or its cups part of the stack */
export function feedingAt(t: number): number {
  const b = beatOf(FEED_BEATS, t)
  return b.beat === 'drop' ? b.k : -1
}
/** how far he's bent to the bin `t` seconds into emptying it (0 upright .. 1 down to its rim) */
export function bagBendAt(t: number): number {
  const b = beatOf(BAG_BEATS, t)
  if (b.beat === 'bend') return smooth(b.k)
  if (b.beat === 'gather') return 1
  if (b.beat === 'lift') return 1 - smooth(b.k)
  // (down again a little for the new bag, a hand into the bin's mouth)
  if (b.beat === 'fresh') return 0.6 * Math.sin(Math.PI * b.k)
  return 0
}
