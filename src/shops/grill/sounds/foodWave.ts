// (items 1933, 1934, the owner's 「吃東西的聲音不太像，包含一些細節咀嚼之類的」 and 「烤東西滋滋作響的聲音也是」) The waves of food, worked out sample by sample (no
// recordings): a bite, the chews after it, the swallow, a slurp of soup; fat crackling over the coals, and hissing as it drips on them. Each was a stretch of
// smooth noise, louder and softer: a bite like a page turned, the fire like a radio between stations. What's heard of either is thousands of separate little
// cracks: a crust's walls giving one after another, a bubble of fat bursting; each a ring of a millisecond or less, most of them faint, a few loud, thick and
// thin by turns; and with a mouthful the soft wet side of it, the lips shut over it, less of a crunch and more of that each time the teeth come down.
// Numbers only (no React, three or WebAudio): sounds/chewSound and fireAmbience play them, tests/bdd/food-sound looks at them as they are.

import { CHEW_SHUT, type Bite } from '@/game/guests/chew'

export type Rnd = () => number

/** a random number spread as a bell is, 0 its middle */
const bell = (r: Rnd) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
/** a pitch between two, as evenly as pitches are heard */
const between = (lo: number, hi: number, r: Rnd) => lo * (hi / lo) ** r()

/** one crack laid into `out` at `at` (samples; round to its start again past its end, `loop`): struck at once, ringing at `hz` and a bit over it, gone in
 * `die` seconds */
function crack(out: Float32Array, at: number, rate: number, hz: number, die: number, amp: number, over: number, loop = false) {
  const w = (2 * Math.PI * Math.min(hz, rate * 0.42)) / rate, w2 = Math.min(Math.PI * 0.9, w * over), k = Math.exp(-1 / (rate * die)), n = Math.ceil(rate * die * 6)
  for (let i = 0, e = amp, j = Math.floor(at); i < n; i++, j++, e *= k) {
    if (j >= out.length) { if (!loop) return; j -= out.length }
    out[j] += e * (0.7 * Math.cos(w * i) + 0.3 * Math.cos(w2 * i))
  }
}
/** a low knock (the teeth meeting, the throat): from one pitch down to another, in with no click */
function knock(out: Float32Array, at: number, rate: number, from: number, to: number, die: number, amp: number) {
  const n = Math.ceil(rate * die * 5)
  for (let i = 0, j = Math.floor(at), a = 0; i < n && j < out.length; i++, j++) {
    const x = i / n
    a += (2 * Math.PI * from * (to / from) ** x) / rate
    out[j] += amp * Math.sin(a) * Math.exp(-i / (rate * die)) * Math.min(1, i / (rate * 0.0025))
  }
}
/** something wet pressed: noise through a narrow band sliding `from` one pitch `to` another, swelling and sinking over `secs`, its film breaking in little
 * bubbles, `bubbles` a second */
function squish(out: Float32Array, at: number, rate: number, secs: number, from: number, to: number, amp: number, bubbles: number, r: Rnd, q = 2.6) {
  const n = Math.ceil(rate * secs), sink = Math.exp(-1 / (rate * 0.011))
  let low = 0, band = 0, b = 0.6, next = 0
  for (let i = 0, j = Math.floor(at); i < n && j < out.length; i++, j++) {
    const x = i / n, f = 2 * Math.sin((Math.PI * from * (to / from) ** x) / rate)
    if (--next <= 0) { b = 0.3 + 0.9 * r(); next = rate / (bubbles * (0.4 + 1.2 * r())) }
    b *= sink
    low += f * band
    const high = r() * 2 - 1 - low - band / q
    band += f * high
    out[j] += band * amp * Math.sin(Math.PI * x) ** 1.3 * (0.3 + b)
  }
}
/** the lips shut over it (or not quite): what's over `hz` softened, in place */
function muffle(out: Float32Array, rate: number, hz: number) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / rate)
  for (let i = 0, a = 0, b = 0; i < out.length; i++) { a += (out[i] - a) * k; b += (a - b) * k; out[i] = b }
}

type Teeth = { cracks: number; over: number; lo: number; hi: number; die: [number, number]; amp: number; jaw: number; wet: number; slide: [number, number] }
/** a bite of each: how many cracks and over how long (s), how high (Hz) and how long each rings (ms), how loud; the teeth's knock; its wet side and where that slides */
const BITES: Record<Bite, Teeth> = {
  crisp: { cracks: 52, over: 0.13, lo: 1200, hi: 5600, die: [0.3, 1.4], amp: 0.34, jaw: 0.2, wet: 0.1, slide: [700, 1500] },
  tender: { cracks: 18, over: 0.13, lo: 700, hi: 2900, die: [0.5, 1.8], amp: 0.17, jaw: 0.18, wet: 0.3, slide: [420, 1150] },
  chewy: { cracks: 9, over: 0.17, lo: 420, hi: 1700, die: [0.9, 2.8], amp: 0.18, jaw: 0.24, wet: 0.26, slide: [300, 820] },
  soft: { cracks: 30, over: 0.12, lo: 650, hi: 2300, die: [0.4, 1.1], amp: 0.07, jaw: 0.15, wet: 0.24, slide: [340, 860] },
}
/** the cracks of one closing of the teeth: thick as they come down on it, thinning out after; most faint, a few loud */
function crunch(out: Float32Array, at: number, rate: number, t: Teeth, n: number, amp: number, high: number, r: Rnd) {
  for (let i = 0; i < n; i++) {
    const u = r() ** 1.8
    crack(out, at + u * t.over * rate, rate, between(t.lo, t.hi, r) * high, (t.die[0] + (t.die[1] - t.die[0]) * r()) / 1000,
      Math.min(2.6, Math.exp(0.75 * bell(r))) * amp * (1 - 0.55 * u), 1.45 + 0.9 * r())
  }
}
/** the teeth through it: the crust or the fibres giving, the jaw's knock, the piece coming away; the mouth still open round it */
export function biteWave(rate: number, kind: Bite, r: Rnd): Float32Array {
  const t = BITES[kind], out = new Float32Array(Math.ceil(rate * 0.3))
  crunch(out, rate * 0.004, rate, t, t.cracks, t.amp, 1, r)
  squish(out, rate * 0.03, rate, 0.16, t.slide[0], t.slide[1] * 1.25, t.wet, 70, r)
  // (springing back, it comes away all at once: a last snap)
  if (kind === 'chewy') crack(out, rate * 0.19, rate, between(800, 1300, r), 0.0035, 0.3, 1.7)
  muffle(out, rate, kind === 'crisp' ? 8500 : 5200)
  knock(out, 0, rate, 205 * (0.92 + 0.16 * r()), 110, 0.02, t.jaw)
  return out
}
/** the `k`th chew (0 the first) of a mouthful, the lips shut: the crunch of it less each time (the pieces small and wet by now), the wet side more; and the
 * tongue coming off it as the jaw opens again */
export function chewWave(rate: number, kind: Bite, k: number, r: Rnd): Float32Array {
  const t = BITES[kind], out = new Float32Array(Math.ceil(rate * 0.3)), left = 0.66 ** (k + 1)
  crunch(out, rate * 0.006, rate, t, Math.max(3, Math.round(t.cracks * left)), t.amp * (0.45 + 0.75 * left), 0.72, r)
  squish(out, rate * 0.01, rate, 0.12 + 0.05 * r(), t.slide[0] * 0.85, t.slide[1] * (0.8 + 0.3 * r()), t.wet * (0.95 + 0.22 * Math.min(4, k)), 48, r)
  muffle(out, rate, kind === 'crisp' ? 3000 : 2300)
  // (the tongue and the lips off it: two or three little clicks, a breath of air with them)
  for (let i = 0, n = 2 + Math.floor(2 * r()); i < n; i++) crack(out, rate * (CHEW_SHUT + 0.03 * r()), rate, between(850, 2100, r), 0.0022, 0.05 + 0.05 * r(), 1.5)
  squish(out, rate * CHEW_SHUT, rate, 0.05, 900, 1700, 0.05 * (1 + t.wet), 90, r)
  knock(out, 0, rate, 170 * (0.92 + 0.16 * r()), 95, 0.018, t.jaw * 0.62)
  return out
}
/** what's chewed going down: the throat's soft knock, a little click after it as it opens again, hardly any wet */
export function swallowWave(rate: number, r: Rnd): Float32Array {
  const out = new Float32Array(Math.ceil(rate * 0.34))
  squish(out, 0, rate, 0.09, 520, 300, 0.12, 40, r)
  knock(out, rate * 0.05, rate, 175 * (0.94 + 0.12 * r()), 78, 0.036, 0.34)
  crack(out, rate * 0.165, rate, 420, 0.0045, 0.1, 1.8)
  knock(out, rate * 0.17, rate, 120, 210, 0.022, 0.12)
  muffle(out, rate, 1900)
  return out
}
/** a mouthful of hot soup drawn in off the bowl's rim (ズズッ): air and soup through the lips together, their flutter in it, higher as it comes, stopped short */
export function slurpWave(rate: number, r: Rnd): Float32Array {
  const secs = 0.38 + 0.12 * r(), out = new Float32Array(Math.ceil(rate * (secs + 0.05))), n = Math.ceil(rate * secs)
  let low = 0, band = 0, low2 = 0, band2 = 0, lip = 0.6, to = 0.6, next = 0
  for (let i = 0; i < n; i++) {
    const x = i / n, f = 2 * Math.sin((Math.PI * (620 + 1050 * x * x)) / rate), f2 = 2 * Math.sin((Math.PI * (2700 + 900 * x)) / rate)
    // (the lips' flutter: shut and open 26 to 40 times a second, never evenly)
    if (--next <= 0) { to = to > 0.5 ? 0.1 + 0.2 * r() : 0.7 + 0.5 * r(); next = rate / (2 * (26 + 14 * r())) }
    lip += (to - lip) * 0.004 * (48000 / rate)
    const s = r() * 2 - 1
    low += f * band; band += f * (s - low - band / 3.2)
    low2 += f2 * band2; band2 += f2 * (s - low2 - band2 / 1.4)
    out[i] = (band * 0.2 + band2 * 0.09) * lip * Math.min(1, x / 0.14) * Math.min(1, (1 - x) / 0.07)
  }
  return out
}

/** a little store of single cracks, each an eighth of a thing to work out as laying one in: fat's bubbles by the thousand are laid from these */
function grains(rate: number, many: number, lo: number, hi: number, short: number, long: number, r: Rnd) {
  return Array.from({ length: many }, () => {
    const die = short * (long / short) ** r(), g = new Float32Array(Math.ceil(rate * die * 6))
    crack(g, 0, rate, between(lo, hi, r), die, r() < 0.5 ? 1 : -1, 1.4 + r())
    return g
  })
}
/** a drop's steam: noise in a band about `hz`, softened over it; kept from one stretch to the next */
function steamer(rate: number) {
  let low = 0, band = 0, a = 0, b = 0
  return (s: number, hz: number) => {
    const f = 2 * Math.sin((Math.PI * Math.min(rate * 0.15, hz)) / rate), k = 1 - Math.exp((-2 * Math.PI * 1.35 * hz) / rate)
    low += f * band; band += f * (s - low - band / 0.9)
    a += (band - a) * k; b += (a - b) * k
    return b
  }
}
/** (this is a generator: a tenth of a second of it a step, for the browser's idle moments) `secs` of food over the coals, for the two ears, its end running into
 * its start: fat's bubbles bursting on its skin, thousands a second, each its own size and side; over them the loud ones, a crackle; and it comes in gusts
 * (滋、滋滋), a patch of fat running out and its steam off it, up at once and spent in a moment, never a steady hiss */
export function* cracklingWave(rate: number, secs: number, r: Rnd): Generator<void, [Float32Array, Float32Array]> {
  const n = Math.ceil(rate * secs), L = new Float32Array(n), R = new Float32Array(n), step = Math.ceil(rate / 10)
  const fine = grains(rate, 48, 2600, 10500, 0.00009, 0.0004, r), loud = grains(rate, 28, 1500, 6800, 0.0003, 0.0016, r)
  // (its thick and thin: slow swells, whole ones in the loop; and gusts, each up at once and gone in a sixth of a second or so)
  const swell = [1, 2, 3, 5].map((k) => [k, r() * 7, 0.13 + 0.1 * r()] as const), gusts: [number, number, number][] = []
  for (let t = 0; t < secs; t += -Math.log(1 - r()) / 3.4) gusts.push([t, 0.05 + 0.22 * r() * r(), 0.35 + 1.25 * r()])
  // (how thick it is each 4 ms of it, worked out once)
  const part = Math.ceil(rate / 250), thick = Float32Array.from({ length: Math.ceil(n / part) + 1 }, (_, i) => {
    const t = (i * part) / rate
    let m = 0.7
    for (const [k, ph, a] of swell) m += a * Math.sin((2 * Math.PI * k * t) / secs + ph)
    for (const [at, die, a] of gusts) { const u = (t - at + secs) % secs; if (u < die * 6) m += a * Math.min(1, u / 0.006) * Math.exp(-u / die) }
    return Math.max(0.2, m)
  })
  const lay = (g: Float32Array, at: number, amp: number) => {
    const p = r() * Math.PI / 2, l = amp * Math.cos(p), q = amp * Math.sin(p)
    for (let i = 0, j = at; i < g.length; i++, j = j + 1 === n ? 0 : j + 1) { L[j] += g[i] * l; R[j] += g[i] * q }
  }
  const left = steamer(rate), right = steamer(rate)
  for (let s = 0, dance = 1, to = 1, next = 0; s < n; s += step) {
    for (let at = s; at < Math.min(n, s + step); at += part) {
      const m = thick[Math.floor(at / part)], len = Math.min(part, n - at), v = 0.042 * m ** 1.6, hz = 3600 + 900 * Math.min(3, m)
      // (its steam, skittering)
      for (let i = at; i < at + len; i++) {
        if (--next <= 0) { to = 0.45 + 0.85 * r(); next = rate / (20 + 40 * r()) }
        dance += (to - dance) * 0.008 * (48000 / rate)
        const both = r() * 1.4 - 0.7
        L[i] += v * dance * left(both + r() * 1.4 - 0.7, hz); R[i] += v * dance * right(both + r() * 1.4 - 0.7, hz)
      }
      // (its bubbles, and the loud ones)
      for (let i = 0, k = Math.floor((3400 * m * len) / rate + r()); i < k; i++) lay(fine[Math.floor(r() * fine.length)], at + Math.floor(r() * len), 0.03 * Math.min(6, Math.exp(0.8 * bell(r))) * Math.sqrt(m))
      if (r() < (44 * m * m * len) / rate) lay(loud[Math.floor(r() * loud.length)], at + Math.floor(r() * len), 0.07 * Math.min(4.5, Math.exp(0.75 * bell(r))))
    }
    yield
  }
  return [L, R]
}
/** a drop of fat (or of the glaze) landing on the coals: 滋——: struck in cracks, then its steam rushing off, skittering as the drop dances on it, lower and
 * softer as it's spent; `big` 0..1, how much of it; and the coal's flame up a moment, a soft low puff */
export function dripWave(rate: number, big: number, r: Rnd): Float32Array {
  const secs = 0.55 + 0.75 * big + 0.2 * r(), out = new Float32Array(Math.ceil(rate * secs)), n = out.length, die = 0.13 + 0.17 * big
  const steam = steamer(rate)
  let puff = 0, puff2 = 0, dance = 1, to = 1, next = 0
  for (let i = 0; i < n; i++) {
    const t = i / rate, x = i / n
    if (--next <= 0) { to = 0.35 + 0.95 * r(); next = rate / (24 + 50 * r()) }
    dance += (to - dance) * 0.01 * (48000 / rate)
    const s = r() * 2 - 1
    puff += (s - puff) * 0.014; puff2 += (puff - puff2) * 0.014
    out[i] = (steam(s, 3200 + 3000 * Math.exp(-t / 0.18)) * 0.3 * Math.min(1, t / 0.005) * (0.65 * Math.exp(-t / die) + 0.35 * Math.exp(-t / (die * 3))) * dance + puff2 * 2.6 * big * Math.min(1, t / 0.03) * Math.exp(-t / 0.1)) * (1 - x) ** 0.6
  }
  const hits = Math.round(26 + 60 * big)
  for (let i = 0; i < hits; i++) {
    const t = -Math.log(1 - r()) * die * 1.5
    if (t < secs * 0.9) crack(out, t * rate, rate, between(1900, 8200, r), 0.00025 + 0.0011 * r() * r(), 0.1 * Math.min(5, Math.exp(0.8 * bell(r))) * Math.exp(-t / (die * 3)), 1.4 + r())
  }
  return out
}
/** a spit of fat, or two or three together (パチッ): `short` ones */
export function spitWave(rate: number, r: Rnd): Float32Array {
  const out = new Float32Array(Math.ceil(rate * 0.07))
  for (let i = 0, n = 1 + Math.floor(3.4 * r() * r()), t = 0; i < n; i++, t += 0.004 + 0.022 * r()) crack(out, t * rate, rate, between(1700, 5200, r), 0.0005 + 0.0014 * r(), i ? 0.35 + 0.4 * r() : 0.8, 1.5 + r())
  return out
}
