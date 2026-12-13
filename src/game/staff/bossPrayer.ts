/**
 * (item 1201, the owner's 「下班候老闆偶爾會去拜」) after work, some nights, the owner stops at the shrine on his way to bed: stands before it
 * and prays as one does at a kamidana, 二拝二拍手一拝 (two deep bows, two claps, his prayer with his palms together, one more bow).
 * Which nights: about one in four, never two nights running (a hash of the business day, the same however often it's asked).
 * (item 1243, the owner's 「他說這句時，可以安排在早上拜拜時後」) and every morning before the day's work, the shop shut: to the shrine from
 * his place (or as he comes back to it from his futon), the same 二拝二拍手一拝, asking for a good day's trade (data/bossLines' PRAYERS).
 * (item 1359, the owner's 「…神明是帶來豐收的惠比壽七福神。」) his words to Ebisu by name, one of several (prayerKind, prayerPick), his palms
 * together till they're all said (prayHoldFor: the third bow and the end after it, as long again; prayBeat's `hold`)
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
/** (item 1243) not set off for till this long (ms) after it first came due on the page: the page opened of a morning, he set off on its
 * first frame, before anything was drawn (the shop's places all still at the world's middle), and prayed to the wall across the room */
export const AM_SETTLE_MS = 4000
/**
 * (item 1478, the owner's 「開場時老闆都會這樣走，有點迂迴。」, the third time: items 1387, 1422) whether he sets off for the morning's prayer
 * now, `since` ms after it first came due on the page: AM_SETTLE_MS after, and with the shop's floor map made (`mapMade`) to work his way
 * on, however long that takes. (Item 1422 waited for it 90 s at the most, then went without it: by the middles of the two aisles and their
 * corner, on past the shrine and back to it. A page slow to make it, or out of sight a while as it opened (no frames to make it over, its
 * 90 s counted all the same), sent him that way, on its first frame back in sight.)
 */
export const amPrayGoes = (since: number, mapMade: boolean) => since >= AM_SETTLE_MS && mapMade
/** when his hands meet, each clap (seconds in) */
export const CLAPS = [5.55, 5.9] as const
/** (item 1295, the owner's 「要有拜拜合掌的樣子」) how long he prays after the second clap, his palms together before his chest (合掌), his
 * head a little bowed and his eyes shut (seconds): his prayer said in it, all of it (his hands were together 1.7 s of it, and down again as
 * his words still showed) */
export const PRAY_HOLD = 3.4
/** when each bow begins going down (seconds in): two before the claps, one after his prayer */
export const BOWS = [0.5, 2.75, CLAPS[1] + PRAY_HOLD + 0.65] as const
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
/** how long it all takes, standing there (seconds): his last bow settled, and a moment */
export const PRAY_S = BOWS[2] - BOW.lift + BOW_S + 0.25
/** (item 1359) the third bow's start for a prayer held `hold` seconds after the second clap (BOWS[2] for PRAY_HOLD) */
export const lastBowFor = (hold: number) => CLAPS[1] + hold + 0.65
/** (item 1359) how long it all takes for a prayer held `hold` seconds (PRAY_S for PRAY_HOLD) */
export const praySFor = (hold: number) => lastBowFor(hold) - BOW.lift + BOW_S + 0.25
/** (item 1359) how long his palms stay together after the second clap for words taking `ms` to say (speechPace's typedMs, at his pace):
 * till they're all out, and a beat after; never shorter than PRAY_HOLD (item 1295's) */
export const prayHoldFor = (ms: number) => Math.max(PRAY_HOLD, ms / 1000 + 0.3)
/** (item 1359) which of his prayers (data/bossLines' PRAYERS): of a morning (`morning`), the day asked for; of a night, thanks for it if the
 * shop was open today (`worked`) and someone came in (`guests`), else the next day asked for. (Item 1614: such a night that came out at a
 * loss (`lost`, its closing sheet under nought: game/money/moneyWord's nightLost), no thanks for a good day's trade: the day got through,
 * the next one's trade asked for) */
export const prayerKind = (morning: boolean, worked: boolean, guests: boolean, lost = false): 'morning' | 'night' | 'quiet' | 'lean' =>
  (morning ? 'morning' : worked && guests ? (lost ? 'lean' : 'night') : 'quiet')
/** (item 1359) one of `n` lines (its index) for `r` in 0..1, never `last` (the one said last time; -1 none): each of the others as likely */
export function prayerPick(n: number, r: number, last: number): number {
  if (n <= 1) return 0
  if (last < 0 || last >= n) return Math.min(n - 1, Math.floor(r * n))
  const i = Math.min(n - 2, Math.floor(r * (n - 1)))
  return i >= last ? i + 1 : i
}
/** (item 1295) as he prays, palms together: how far he leans in (of a deep bow's: a few degrees at his waist), and his head bowed besides
 * (of a deep bow's, as his nod is) */
export const PRAY_DIP = 0.12, HEAD_DIP = 0.7
/** how far behind his body his head comes down and up again (seconds): his head bowed by as much as his body was so long before */
export const NOD_LAG = 0.14
// (the third bow after his prayer, as long as it's held (item 1359))
const bowNow = (t: number, hold: number) => { let b = 0; for (let i = 0; i < BOWS.length; i++) { const v = bowAt(t, i === 2 ? lastBowFor(hold) : BOWS[i]); if (Math.abs(v) > Math.abs(b)) b = v } return b }
export type PrayNow = { bow: number; nod: number; join: number; apart: number; clap: number; praying: boolean }
/** prayBeat's, written over each time it's asked (it's asked a few times a frame while he prays: nothing made) */
const PRAY_NOW: PrayNow = { bow: 0, nod: 0, join: 0, apart: 0, clap: 0, praying: false }
/**
 * Where he is in it `t` seconds in: how far bowed (0..1, a little under 0 as he lifts before a bow and comes up past upright); his head's
 * nod on that (`nod`, as much again as the bow, of how far it's bowed: behind as he goes down, still down as he comes up, NOD_LAG); how
 * far his hands have come together before his chest (0 at his sides .. 1 palms together), how far apart they are drawn for a clap (0..1),
 * how far his right hand is down for the claps (0..1); and whether he's praying (from the second clap till his hands come down: item 1295,
 * leant in a little then, his head bowed (PRAY_DIP, HEAD_DIP)). Written into `out` (by default one kept here, the same each
 * time: read it before asking again). `hold`: how long he prays after the second clap (item 1359: as long as his words take, prayHoldFor)
 */
export function prayBeat(t: number, out: PrayNow = PRAY_NOW, hold = PRAY_HOLD): PrayNow {
  // (item 1295: when his prayer's over (seconds in): his palms together till then)
  const HOLD_END = CLAPS[1] + hold
  const bow = bowNow(t, hold), nod = bowNow(t - NOD_LAG, hold) - bow
  // (his hands up together once he's straight from the second bow; together till his prayer's over (item 1295), down again before the
  // third bow begins: not while he's bowed)
  const join = ease((t - (BOWS[1] + BOW_S - BOW.lift)) / 0.4) * (1 - ease((t - HOLD_END) / 0.35))
  // (drawn apart a hand's width before each clap, and in again for it, meeting as it sounds)
  let apart = 0
  for (let i = 0; i < CLAPS.length; i++) apart = Math.max(apart, 1 - Math.abs(t - (CLAPS[i] - 0.12)) / 0.12)
  // (item 1295: his right hand a little lower than his left as he claps (柏手), even with it again as he prays)
  const clap = ease((t - (CLAPS[0] - 0.45)) / 0.15) * (1 - ease((t - (CLAPS[1] + 0.05)) / 0.25))
  // (item 1295: leant in a little and his head bowed as he prays, eased in after the second clap and out before his hands come down)
  const dip = ease((t - CLAPS[1] - 0.1) / 0.5) * (1 - ease((t - (HOLD_END - 0.35)) / 0.35))
  out.bow = bow + PRAY_DIP * dip; out.nod = nod + HEAD_DIP * dip; out.join = join; out.apart = apart * join; out.clap = clap
  out.praying = t >= CLAPS[1] && t < HOLD_END
  return out
}
