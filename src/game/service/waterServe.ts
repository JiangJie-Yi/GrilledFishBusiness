/**
 * (item 1807, the owner's 「桶裝水的型過於平整，然後我要能夠互動觸發。」) The water dispenser worked by the owner: a tap pressed (hot, warm or
 * cold) pulls a paper cup out of the tube on the wall and fills it under that tap (a cup's out of the tank, the bottle glugging as ever:
 * game/service/waterJug), and it goes straight to whoever's waited longest on the bench and hasn't had one: they drink it, and wait a little
 * longer for it. Nobody there to give it to, the owner drinks it himself. One press, the whole of it: nothing to choose after. The cup's
 * dropped in the bin (its bag taken out first if it's full). The three taps go on their own: a cup at each at once.
 *
 * Which tap matters a little: hot goes down best on a cold night, cold on a hot one, warm in between (the day's weather, as the TV over the
 * way in has it: game/world/doorTv). Any's welcome; the right one buys more of their patience.
 */
import type { ServeTap } from '@/data/waterLines'
import { binEmptied, binRoom, tossCup, type PaperCups } from './paperCups'
import { cupsLeft, type Jug } from './waterJug'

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

/** why a tap can't be pressed: a cup still under it, the bottle being changed, no paper cups, no water (none left for one more: `owed`, the
 * cups already pulled and not filled yet) */
export type ServeNo = 'busy' | 'swap' | 'cups' | 'dry'
export function serveNo(s: { under: boolean; swapping: boolean; cups: PaperCups; jug: Jug; owed: number }): ServeNo | null {
  if (s.under) return 'busy'
  if (s.swapping) return 'swap'
  if (s.cups.tube <= 0) return 'cups'
  return cupsLeft(s.jug) <= s.owed ? 'dry' : null
}
/** a used one dropped in the bin by the owner: full, its bag's taken out first */
export const tossOwn = (c: PaperCups): PaperCups => tossCup(binRoom(c) ? c : binEmptied(c))

/** the cup's way, beat by beat (s): pulled out of the tube and over under the tap, turned mouth up; filled; brought to them; drunk; to the bin */
export type ServeBeat = 'pull' | 'pour' | 'bring' | 'drink' | 'toss' | 'done'
export const SERVE_S: Record<Exclude<ServeBeat, 'done'>, number> = { pull: 0.75, pour: 1.7, bring: 0.85, drink: 1.9, toss: 0.7 }
const ORDER = ['pull', 'pour', 'bring', 'drink', 'toss'] as const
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
/** how much is in the cup (0..1): up as the tap runs, down a third with each swallow */
export function serveFull(t: number): number {
  const { beat, k } = serveBeat(t)
  if (beat === 'pull' || beat === 'toss' || beat === 'done') return 0
  if (beat === 'pour') return Math.max(0, Math.min(1, (k - 0.06) / 0.88))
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
