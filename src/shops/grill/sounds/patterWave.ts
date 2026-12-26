// (item 1929, the owner's 「雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」, 「打在這些物件也會有不同變化」) The waves of rain landing on things, worked out sample by sample (no
// recordings): drop after drop, each its own place on it and its own weight, most of them light and a few heavy. What a thing's made of is in how each rings: a
// hollow bin's lid booms low and a while on; an iron one (item 1944) rings, high and clear, a moment more; cloth stretched on ribs thuds and is still; vinyl hangs loose and crackles, all edge; a board knocks; granite ticks.
// Numbers only (no React, three or WebAudio): sounds/rainPatter plays them, tests/bdd/rain-hit looks at them as they are.
import type { Rained } from '@/game/world/rainHit'

export type Rnd = () => number
/** what's heard landed on (hair and clothes drink it) */
export const PATTERED = ['plastic', 'metal', 'cloth', 'vinyl', 'wood', 'stone'] as const satisfies readonly Rained[]
export type Pattered = (typeof PATTERED)[number]

/** of each: the drops a second; its body, how high (Hz, from the least to the most), how long it rings (s) and how loud; and the tick of the water on it, the same */
type Ring = { hz: readonly [number, number]; die: number; amp: number }
const MADE: Record<Pattered, { drops: number; body: Ring; tick: Ring }> = {
  plastic: { drops: 20, body: { hz: [165, 320], die: 0.02, amp: 0.8 }, tick: { hz: [900, 1900], die: 0.0014, amp: 0.2 } },
  metal: { drops: 24, body: { hz: [1300, 2300], die: 0.013, amp: 0.5 }, tick: { hz: [3200, 5800], die: 0.0012, amp: 0.4 } },
  cloth: { drops: 40, body: { hz: [330, 620], die: 0.0065, amp: 0.7 }, tick: { hz: [1100, 2700], die: 0.0014, amp: 0.36 } },
  vinyl: { drops: 26, body: { hz: [900, 1700], die: 0.0016, amp: 0.25 }, tick: { hz: [2600, 5600], die: 0.0007, amp: 0.7 } },
  wood: { drops: 18, body: { hz: [430, 780], die: 0.005, amp: 0.7 }, tick: { hz: [1500, 2600], die: 0.0009, amp: 0.2 } },
  stone: { drops: 20, body: { hz: [1500, 2400], die: 0.0012, amp: 0.3 }, tick: { hz: [2400, 5000], die: 0.0006, amp: 0.4 } },
}
/** how loud each wave's made (its root mean square), so one's as loud as another as they're played */
const EVEN = 0.1

/** a ring laid in at `at` (samples), on past the end into the start again: up over a third of its first turn (no click of its own), then dying away */
function ring(out: Float32Array, at: number, rate: number, hz: number, die: number, amp: number) {
  const w = (2 * Math.PI * hz) / rate, n = Math.ceil(rate * die * 7), up = Math.max(1, rate / hz / 3)
  for (let i = 0, j = Math.floor(at) % out.length; i < n; i++, j++) {
    if (j >= out.length) j = 0
    out[j] += amp * Math.min(1, i / up) * Math.exp(-i / (rate * die)) * Math.sin(w * i)
  }
}
/** `secs` of the rain on it, its end running on into its start */
export function patterWave(on: Rained, rate: number, secs: number, r: Rnd): Float32Array {
  const w = new Float32Array(Math.floor(rate * secs)), m = MADE[on as Pattered]
  if (!m) return w
  const n = Math.round(m.drops * secs), between = ([lo, hi]: readonly [number, number]) => lo * (hi / lo) ** r()
  for (let i = 0; i < n; i++) {
    // (one after another, never quite in time; one in some a heavy one, lower and louder)
    const at = ((i + 0.95 * r()) / n) * w.length, big = r() ** 3, loud = 0.16 + 0.84 * big
    ring(w, at, rate, between(m.body.hz) * (1.12 - 0.24 * big), m.body.die * (0.8 + 0.5 * big), m.body.amp * loud)
    ring(w, at, rate, between(m.tick.hz), m.tick.die, m.tick.amp * (0.35 + 0.65 * loud))
  }
  let sum = 0
  for (const v of w) sum += v * v
  const by = EVEN / Math.sqrt(sum / w.length)
  // (the heaviest of them held under the most a sound can be)
  for (let i = 0; i < w.length; i++) w[i] = Math.tanh(w[i] * by)
  return w
}
