/**
 * (item 1201, the owner's 「下班候老闆偶爾會去拜」) after work, some nights, the owner stops at the shrine on his way to bed: stands before it
 * and prays as one does at a kamidana, 二拝二拍手一拝 (two deep bows, two claps, a moment's prayer with his hands together, one more bow).
 * Which nights: about one in four, never two nights running (a hash of the business day, the same however often it's asked).
 */
const roll = (day: number) => {
  let h = Math.imul(day ^ 0x5bd1e995, 0x27d4eb2d)
  h ^= h >>> 15
  h = Math.imul(h, 0x165667b1)
  h ^= h >>> 13
  return (h >>> 0) % 100
}
export function praysTonight(day: number): boolean {
  return roll(day) < 38 && roll(day - 1) >= 38
}
/** how long it all takes, standing there (seconds) */
export const PRAY_S = 7.4
/** when his hands meet, each clap (seconds in) */
export const CLAPS = [3.45, 3.8] as const
const ease = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }
/** a bow from `t0`: down by `t0 + 0.35`, held, up again by `t0 + 0.9` (0 upright .. 1 bowed deep) */
const bowAt = (t: number, t0: number) => ease((t - t0) / 0.35) * (1 - ease((t - t0 - 0.6) / 0.3))
/**
 * Where he is in it `t` seconds in: how far bowed (0..1), how far his hands have come together before his chest (0 at his sides .. 1 palms
 * together), how far apart they are drawn for a clap (0..1); and whether he's said his prayer (from the second clap till he bows again)
 */
export function prayBeat(t: number): { bow: number; join: number; apart: number; praying: boolean } {
  const bow = Math.max(bowAt(t, 0.5), bowAt(t, 1.6), bowAt(t, 5.4))
  const join = ease((t - 2.75) / 0.4) * (1 - ease((t - 4.95) / 0.35))
  // (drawn apart a hand's width before each clap, and in again for it)
  const apart = Math.max(...CLAPS.map((c) => Math.max(0, 1 - Math.abs(t - (c - 0.12)) / 0.12)))
  return { bow, join, apart: apart * join, praying: t >= CLAPS[1] && t < 5.4 }
}
