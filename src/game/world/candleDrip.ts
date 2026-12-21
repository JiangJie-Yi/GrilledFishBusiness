// (item 1811, the owner's 「燃燒時會滴」) The wax running down the stone lantern's candle as it burns: pure, tested (tests/bdd/stone-candle). What's
// run and set on its side: a few ridges down it, each further down the more of it's burnt (runLen); the wax on its stand round its foot,
// wider as it burns (poolAt); and one drop at a time on its way, over and over: gathered at the rim, let go, down the side slowing on the
// colder wax, and spread into the wax at the foot (dripAt).

/** the ridges round it: where each is (turns about its axis), how far down the candle's height it gets by the time it's burnt down (a share),
 * and how much of it must be burnt before it starts */
export const RUNS: readonly { a: number; far: number; from: number }[] = [
  { a: 0.06, far: 0.92, from: 0 }, { a: 0.24, far: 0.6, from: 0.06 }, { a: 0.41, far: 0.98, from: 0.02 }, { a: 0.6, far: 0.72, from: 0.12 },
  { a: 0.77, far: 0.95, from: 0.04 }, { a: 0.91, far: 0.5, from: 0.2 },
]
/** how far down the side (a share of the candle's height as it stands now) ridge `i` has got with `burnt` of a new one gone (0..1): quick at
 * first (it's the first hour's wax that shows), then slower */
export function runLen(i: number, burnt: number) {
  const r = RUNS[i], k = (burnt - r.from) / (1 - r.from)
  return k <= 0 ? 0 : r.far * Math.min(1, Math.sqrt(k * 1.6))
}
/** the wax set round its foot: 0 none, 1 as wide as its stand holds */
export const poolAt = (burnt: number) => Math.min(1, Math.max(0, burnt) * 1.35)

/** (seconds) from one drop to the next, and its parts: gathering at the rim, running down, spreading at the foot */
export const DRIP_S = 5.2
const GATHER = 1.5, RUN = 1.7, SPREAD = 0.6
/** the drop as it is `t` seconds into the candle's burning: which ridge it goes down (`run`), how big it is (0..1), how far down it is (0 the
 * rim .. 1 the end of its way), and how far it's spread at the end (0..1); null between two */
export function dripAt(t: number): { run: number; size: number; down: number; spread: number } | null {
  if (t < 0) return null
  const n = Math.floor(t / DRIP_S), s = t - n * DRIP_S, run = (n * 5 + 2) % RUNS.length
  if (s < GATHER) { const k = s / GATHER; return { run, size: k * k * (3 - 2 * k), down: 0, spread: 0 } }
  if (s < GATHER + RUN) {
    // (let go slowly, quickest a third of the way down, slowing as it cools)
    const k = (s - GATHER) / RUN
    return { run, size: 1, down: k * k * (3 - 2 * k) * (1 - 0.25 * k) + 0.25 * k * k, spread: 0 }
  }
  if (s < GATHER + RUN + SPREAD) return { run, size: 1, down: 1, spread: (s - GATHER - RUN) / SPREAD }
  return null
}
