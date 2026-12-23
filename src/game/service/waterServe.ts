/**
 * (item 1807, the owner's 「桶裝水的型過於平整，然後我要能夠互動觸發。」) A cup of water filled at the dispenser and given away: to someone waiting
 * on the bench (they drink it, and wait a little longer for it), or drunk by the owner himself; the empty dropped in the bin (its bag taken
 * out first if it's full). (Item 1877, the owner's 「壓水的時候水會直接流，除非我拖曳紙杯架的紙杯，它可以放到水台上」: a press pulled the cup, filled
 * it and brought it by itself; the tap only runs now (tapRun) and the cup's the player's to take, place, and give or drink (looseCups), this
 * what comes of it after.)
 *
 * Which tap matters a little: hot goes down best on a cold night, cold on a hot one, warm in between (the day's weather, as the TV over the
 * way in has it: game/world/doorTv). Any's welcome; the right one buys more of their patience.
 */
import type { ServeTap } from '@/data/waterLines'
import { binEmptied, binRoom, tossCup, type PaperCups } from './paperCups'
import { tapRuns } from './tapRun'
import type { Jug } from './waterJug'

export type { ServeTap }
export const SERVE_TAPS: readonly ServeTap[] = ['hot', 'warm', 'cold']

/** how warm it is out there of an evening (the forecast's high and low): nearer the low */
export const eveningTemp = (f: { hi: number; lo: number }) => Math.round(f.lo + (f.hi - f.lo) * 0.3)
/** as cold as this or colder, hot's best; as hot as this or hotter, cold is */
export const COLD_NIGHT = 18, HOT_NIGHT = 26
export const bestTap = (temp: number): ServeTap => (temp <= COLD_NIGHT ? 'hot' : temp >= HOT_NIGHT ? 'cold' : 'warm')

/** how much of the bench's whole wait a cup gives back, and the night's best one */
export const SERVE_BACK = 0.25, SERVE_BEST = 0.4
/** their wait's start moved on by that (a share of `limit`, how long they'd wait in all), never past now */
export const servedSince = (since: number, now: number, limit: number, best: boolean) => Math.min(now, since + (best ? SERVE_BEST : SERVE_BACK) * limit)
/** who's to have it: the first on the bench (`ids`, in the order they came) who hasn't had one and can take it (`can`: sat there, awake); null, no one */
export const serveTo = (ids: readonly number[], had: ReadonlySet<number>, can: (id: number) => boolean): number | null =>
  ids.find((id) => !had.has(id) && can(id)) ?? null

/** why nothing would come of pressing a tap: a customer filling theirs at it, the bottle being changed, no water left */
export type ServeNo = 'busy' | 'swap' | 'dry'
export const serveNo = (s: { theirs: boolean; swapping: boolean; jug: Jug }): ServeNo | null => (s.theirs ? 'busy' : s.swapping ? 'swap' : tapRuns(s.jug) ? null : 'dry')
/** a used one dropped in the bin by the owner: full, its bag's taken out first */
export const tossOwn = (c: PaperCups): PaperCups => tossCup(binRoom(c) ? c : binEmptied(c))

/** the cup's way, beat by beat (s): brought to them from where it was let go of; drunk; to the bin */
export type ServeBeat = 'bring' | 'drink' | 'toss' | 'done'
export const SERVE_S: Record<Exclude<ServeBeat, 'done'>, number> = { bring: 0.85, drink: 1.9, toss: 0.7 }
const ORDER = ['bring', 'drink', 'toss'] as const
/** when a beat begins (s) */
export function serveAt(beat: ServeBeat): number {
  let at = 0
  for (const b of ORDER) { if (b === beat) return at; at += SERVE_S[b] }
  return at
}
/** the beat it's at `t` seconds in, and how far through it (0..1) */
export function serveBeat(t: number): { beat: ServeBeat; k: number } {
  let at = 0
  for (const b of ORDER) { if (t < at + SERVE_S[b]) return { beat: b, k: Math.max(0, (t - at) / SERVE_S[b]) }; at += SERVE_S[b] }
  return { beat: 'done', k: 1 }
}
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/** how fast its bringing goes by for how far it's brought (m): across the room no quicker than BRING_MPS (6 m in 1.4 s; near by, the beat's own) */
export const BRING_MPS = 4.4
export const bringPace = (metres: number) => Math.min(1, (SERVE_S.bring * BRING_MPS) / Math.max(0.01, metres))
/** how many swallows it goes down in, and how far through the drink each is */
// (item 1868: as each goes down at their lips: benchSip, three mouthfuls (game/guests/gulp's gulpsDown); 1.6 s of it all, and at the lips a third of it)
export const GULPS = [0.37, 0.55, 0.73] as const
/** how much of what was in the cup's still in it (0..1): down a third with each swallow */
export function serveFull(t: number): number {
  const { beat, k } = serveBeat(t)
  if (beat === 'toss' || beat === 'done') return 0
  if (beat === 'bring') return 1
  return Math.max(0, 1 - GULPS.reduce((n, g) => n + ease((k - g + 0.05) / 0.12), 0) / GULPS.length)
}

/** a customer's sip of it on the bench (FolkFigure's: the hand out to the cup by SIP_IN, put back down at SIP_OUT): its whole length, so the cup's in
 * their hand just as long as the drink beat; how far into it they are `t` seconds into the cup's way (-1: not) */
export const SIP_IN = 0.2, SIP_OUT = 0.86
const BENCH_LIPS = [0.2, 0.84] as const
export const BENCH_SIP_S = SERVE_S.drink / (SIP_OUT - SIP_IN)
export function benchSip(t: number): number {
  const k = (t - (serveAt('drink') - SIP_IN * BENCH_SIP_S)) / BENCH_SIP_S
  if (k < 0 || k >= 1) return -1
  // (item 1868: at their lips from BENCH_LIPS's first to its last of the drink beat, as the figure has it there from 0.42 to 0.66 of a sip)
  const x = (k - SIP_IN) / (SIP_OUT - SIP_IN), [a, b] = BENCH_LIPS
  return x <= 0 || x >= 1 ? k : x < a ? SIP_IN + (0.42 - SIP_IN) * (x / a) : x < b ? 0.42 + 0.24 * ((x - a) / (b - a)) : 0.66 + (SIP_OUT - 0.66) * ((x - b) / (1 - b))
}

/** the bottle knocked (a press on it): its rocking on its seat (radians, `t` seconds after), dying away; and the water in it, slower to settle */
export const ROCK = 0.042
export const rockAt = (t: number) => (t < 0 || t > 1.6 ? 0 : ROCK * Math.exp(-t / 0.34) * Math.sin(2 * Math.PI * 2.6 * t))
export const sloshAt = (t: number) => (t < 0 || t > 2.6 ? 0 : 0.085 * Math.exp(-t / 0.62) * Math.sin(2 * Math.PI * 1.55 * t - 0.5) * Math.min(1, t / 0.12))
/** and its bubbles after (s) */
export const KNOCK_BUBBLES = [0.08, 0.3, 0.46, 0.8] as const
