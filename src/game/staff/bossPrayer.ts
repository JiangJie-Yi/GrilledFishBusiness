/**
 * (item 1201, the owner's 「下班候老闆偶爾會去拜」) after work, some nights, the owner stops at the shrine on his way to bed: stands before it
 * and prays as one does at a kamidana, 二拝二拍手一拝 (two deep bows, two claps, a moment's prayer with his hands together, one more bow).
 * Which nights: about one in four, never two nights running (a hash of the business day, the same however often it's asked).
 * (item 1243, the owner's 「他說這句時，可以安排在早上拜拜時後」) and every morning before the day's work, the shop shut: to the shrine from
 * his place (or as he comes back to it from his futon), the same 二拝二拍手一拝, asking for a good day's trade (data/bossLines' MORNING_PRAYER).
 */
import { MORNING_FROM, PREP_FROM } from './talkTime'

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
/** (item 1243) whether the morning's prayer is due: in the morning (game/talkTime's: from 08:00, his night's sleep on his futon over by
 * then or soon after, till the afternoon's getting ready at noon), once a calendar day (`done`: the day it was last set off for) */
export const morningPrayDue = (day: number, minute: number, done: number) => minute >= MORNING_FROM && minute < PREP_FROM && done !== day
/** how long it all takes, standing there (seconds) */
export const PRAY_S = 10
/** when his hands meet, each clap (seconds in) */
export const CLAPS = [5.55, 5.9] as const
/** when each bow begins going down (seconds in): two before the claps, one after his prayer */
export const BOWS = [0.5, 2.75, 7.8] as const
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const ease = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u) }
/** quick to begin with, slowing to its end */
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3
/** slow to begin with and to end (smootherstep) */
const easeInOut = (t: number) => { const u = clamp01(t); return u * u * u * (u * (u * 6 - 15) + 10) }
/**
 * (item 1274, the owner's 「鞠躬的樣子過於生硬」) a bow from `t0`, how far bowed (0 upright .. 1 bowed deep; a little under 0 before it and
 * after it): a moment's lift first, his chest up (0.2 s before it); down, quick at first and slowing as he comes to the bottom (0.6 s);
 * held there, sinking a touch deeper (0.5 s); up again, slow to begin with, quicker, slowing (0.65 s), a touch past upright; and settled
 * (0.25 s). It was down in 0.35 s and up in 0.3, eased the same both ways and held at once: a stick tipped over and back
 */
export const BOW = { lift: 0.2, down: 0.6, hold: 0.5, up: 0.65, settle: 0.25, before: -0.06, sink: 0.03, past: -0.03 }
export function bowAt(t: number, t0: number): number {
  const B = BOW, d = t - t0
  if (d < -B.lift) return 0
  if (d < 0) return B.before * ease((d + B.lift) / B.lift)
  if (d < B.down) return B.before + (1 - B.before) * easeOut(d / B.down)
  const held = d - B.down
  if (held < B.hold) return 1 + B.sink * ease(held / B.hold)
  const up = held - B.hold
  if (up < B.up) return 1 + B.sink + (B.past - 1 - B.sink) * easeInOut(up / B.up)
  return B.past * (1 - ease((up - B.up) / B.settle))
}
/** how long a bow takes from its lift to its settling */
export const BOW_S = BOW.lift + BOW.down + BOW.hold + BOW.up + BOW.settle
/** how far behind his body his head comes down and up again (seconds): his head bowed by as much as his body was so long before */
export const NOD_LAG = 0.14
const bowNow = (t: number) => { let b = 0; for (let i = 0; i < BOWS.length; i++) { const v = bowAt(t, BOWS[i]); if (Math.abs(v) > Math.abs(b)) b = v } return b }
export type PrayNow = { bow: number; nod: number; join: number; apart: number; praying: boolean }
/** prayBeat's, written over each time it's asked (it's asked a few times a frame while he prays: nothing made) */
const PRAY_NOW: PrayNow = { bow: 0, nod: 0, join: 0, apart: 0, praying: false }
/**
 * Where he is in it `t` seconds in: how far bowed (0..1, a little under 0 as he lifts before a bow and comes up past upright); his head's
 * nod on that (`nod`, as much again as the bow, of how far it's bowed: behind as he goes down, still down as he comes up, NOD_LAG); how
 * far his hands have come together before his chest (0 at his sides .. 1 palms together), how far apart they are drawn for a clap (0..1);
 * and whether he's said his prayer (from the second clap till he bows again). Written into `out` (by default one kept here, the same each
 * time: read it before asking again)
 */
export function prayBeat(t: number, out: PrayNow = PRAY_NOW): PrayNow {
  const bow = bowNow(t), nod = bowNow(t - NOD_LAG) - bow
  // (his hands up together once he's straight from the second bow, and down again before the third begins: not while he's bowed)
  const join = ease((t - (BOWS[1] + BOW_S - BOW.lift)) / 0.4) * (1 - ease((t - (BOWS[2] - BOW.lift - 0.45)) / 0.35))
  // (drawn apart a hand's width before each clap, and in again for it)
  let apart = 0
  for (let i = 0; i < CLAPS.length; i++) apart = Math.max(apart, 1 - Math.abs(t - (CLAPS[i] - 0.12)) / 0.12)
  out.bow = bow; out.nod = nod; out.join = join; out.apart = apart * join; out.praying = t >= CLAPS[1] && t < BOWS[2] - BOW.lift
  return out
}
