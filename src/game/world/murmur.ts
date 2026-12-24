// Someone talking on a television, as it's heard from across a room: no words to be made out, only how talk goes (item 1921; the TVs' voices had been a buzz through
// two vowel bands three times over, and each time it was heard for what it was: the owner's 「二樓電視聲也很怪」 (677), 「聽起來感覺很不舒服」). Made here a sample at a
// time, as a voice is: soft pulses of a throat, never quite even, through a mouth going from one shape to the next, shut for a moment by its consonants, a breath let
// by; the pitch of each syllable its tone's, as the news is read in Taipei, falling as the phrase goes, a rest after it; then what a wall and a room leave of it.
// Pure: numbers in, samples out (sounds/tvSound and the television upstairs loop them).

/** who's talking: how high (Hz), how long a syllable (s), how many to a phrase, how long the rests between (s); `seed` what's said */
export type Talker = { hz: number; syllable: number; phrase: readonly [number, number]; rest: readonly [number, number]; seed: number }
/** samples a second: what's left of it is all under 1,500 Hz */
export const TALK_RATE = 8000
/** how loud it's made (its own average, of full scale) */
export const LEVEL = 0.13

/** the mouth's shapes along each ending (the first two bands, Hz, a man's), `n` closed by the nose: a, ai, ao, ei, ou, i, u, e, an, ang, ian, ong, ie, uo, ing */
const ENDS: readonly { f: readonly (readonly [number, number])[]; n?: true }[] = [
  { f: [[740, 1250]] }, { f: [[730, 1300], [380, 2000]] }, { f: [[710, 1150], [460, 820]] }, { f: [[480, 1850], [340, 2100]] }, { f: [[500, 900], [360, 790]] },
  { f: [[300, 2150]] }, { f: [[340, 760]] }, { f: [[480, 1200]] }, { f: [[690, 1400], [480, 1500]], n: true }, { f: [[690, 1150], [480, 980]], n: true },
  { f: [[330, 2100], [590, 1800], [430, 1750]], n: true }, { f: [[420, 820], [400, 860]], n: true }, { f: [[330, 2100], [520, 1850]] }, { f: [[390, 790], [520, 920]] },
  { f: [[310, 2100], [380, 1500]], n: true }]
/** each tone from its start to its end (semitones about the voice's own): level, rising, low, falling, light */
const TONES: readonly (readonly [number, number, number])[] = [[3.2, 3.2, 3.1], [-1.8, 0, 2.8], [-2.4, -5.2, -3.6], [4.8, 1.2, -4.4], [-0.6, -1.4, -2]]
/** how a syllable starts: shut (s), a breath after (s), how much of the voice goes on through it */
const STARTS: readonly { shut: number; breath: number; through: number }[] = [
  { shut: 0.055, breath: 0.006, through: 0 }, { shut: 0.05, breath: 0.045, through: 0 }, { shut: 0, breath: 0.09, through: 0 }, { shut: 0.035, breath: 0.055, through: 0 },
  { shut: 0.055, breath: 0, through: 0.38 }, { shut: 0.04, breath: 0, through: 0.55 }]
const pick = (r: number, w: readonly number[]) => { let s = 0; for (let i = 0; i < w.length; i++) { s += w[i]; if (r < s) return i } return w.length - 1 }
const START_W = [0.22, 0.1, 0.19, 0.2, 0.11, 0.18], TONE_W = [0.21, 0.23, 0.16, 0.33, 0.07]

/** `seconds` of it, each talker as loud (LEVEL, all told), a piece at a time: each turn of the generator another quarter of a second or so done; it goes round (its end a
 * rest, as its start is) */
export function* murmur(who: Talker, seconds: number): Generator<number, Float32Array<ArrayBuffer>> {
  let s = (who.seed * 2654435761) >>> 0 || 1
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 }
  const N = Math.floor(seconds * TALK_RATE), out = new Float32Array(N), dt = 1 / TALK_RATE
  // ---- what's said: each syllable's start, length and parts
  type Syl = { t: number; len: number; start: number; end: number; tone: number; down: number; loud: number }
  const said: Syl[] = []
  let t = 0.15
  while (t < seconds - 1.2) {
    const n = who.phrase[0] + Math.floor(rnd() * (who.phrase[1] - who.phrase[0] + 1))
    for (let i = 0; i < n && t < seconds - 0.7; i++) {
      const last = i === n - 1, tone = pick(rnd(), TONE_W), len = who.syllable * (0.82 + rnd() * 0.36) * (last ? 1.35 : tone === 4 ? 0.75 : 1)
      said.push({ t, len, start: pick(rnd(), START_W), end: Math.floor(rnd() * ENDS.length), tone, down: 1.6 - (3.4 * i) / n, loud: (0.8 + rnd() * 0.3) * (last ? 0.8 : 1) * (tone === 4 ? 0.7 : 1) })
      t += len
      // (a word's end, a breath's room within the phrase)
      if (!last && rnd() < 0.13) t += 0.06 + rnd() * 0.08
    }
    t += who.rest[0] + rnd() * (who.rest[1] - who.rest[0])
  }
  // ---- and said: where the pitch, the voice, the breath and the mouth are going, eased towards at each sample
  let sum = 0, k = -1, phase = 0, amp = 0, air = 0, f0 = who.hz, f1 = 450, f2 = 1300, wob = 0, wobTo = 0, wobIn = 0
  let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, l1 = 0, l2 = 0, m1 = 0, m2 = 0, shim = 1
  const up = who.hz > 160 ? 1.15 : 1
  const eP = 1 - Math.exp(-dt / 0.022), eU = 1 - Math.exp(-dt / 0.014), eD = 1 - Math.exp(-dt / 0.011), eF = 1 - Math.exp(-dt / 0.026), eB = 1 - Math.exp(-dt / 0.008)
  let toP = who.hz, toA = 0, toB = 0, to1 = 450, to2 = 1300, cB1 = 0, cC1 = 0, cB2 = 0, cC2 = 0
  const r1 = Math.exp(-Math.PI * 95 * dt), r2 = Math.exp(-Math.PI * 130 * dt), r3 = Math.exp(-Math.PI * 200 * dt), cB3 = 2 * r3 * Math.cos(2 * Math.PI * 2550 * dt), cC3 = -r3 * r3
  // (what's left of it across a room: two gentle poles)
  const far = 1 - Math.exp(-2 * Math.PI * 620 * dt), far2 = 1 - Math.exp(-2 * Math.PI * 900 * dt)
  for (let i = 0; i < N; i++) {
    const at = i * dt
    if (i % 16 === 0) {
      while (k + 1 < said.length && at >= said[k + 1].t) k++
      const y = said[k], u = y ? at - y.t : 0
      if (!y || u > y.len) { toA = 0; toB = 0 }
      else {
        const st = STARTS[y.start], e = ENDS[y.end], body = Math.max(0, u - st.shut - st.breath), x = Math.min(1, body / Math.max(0.05, y.len - st.shut - st.breath))
        const tn = TONES[y.tone], semi = y.down + (x < 0.5 ? tn[0] + (tn[1] - tn[0]) * x * 2 : tn[1] + (tn[2] - tn[1]) * (x * 2 - 1))
        toP = who.hz * 2 ** (semi / 12)
        const seg = x * (e.f.length - 1), j = Math.min(e.f.length - 1, Math.floor(seg)), g = e.f[j], h = e.f[Math.min(e.f.length - 1, j + 1)], q = seg - j
        to1 = (g[0] + (h[0] - g[0]) * q) * up; to2 = (g[1] + (h[1] - g[1]) * q) * up
        toA = u < st.shut + st.breath * 0.7 ? st.through * y.loud : y.loud * (e.n && x > 0.62 ? 0.55 : 1 - 0.35 * x * x)
        toB = u >= st.shut && u < st.shut + st.breath ? 0.5 * y.loud : 0.03 * toA
      }
      if (--wobIn <= 0) { wobTo = (rnd() - 0.5) * 0.024; wobIn = 6 + Math.floor(rnd() * 10) }
      wob += (wobTo - wob) * 0.2
      cB1 = 2 * r1 * Math.cos(2 * Math.PI * f1 * dt); cC1 = -r1 * r1
      cB2 = 2 * r2 * Math.cos(2 * Math.PI * f2 * dt); cC2 = -r2 * r2
    }
    f0 += (toP - f0) * eP; f1 += (to1 - f1) * eF; f2 += (to2 - f2) * eF
    amp += (toA - amp) * (toA > amp ? eU : eD); air += (toB - air) * eB
    phase += f0 * (1 + wob) * dt
    if (phase >= 1) { phase -= 1; shim = 0.95 + rnd() * 0.1 }
    // (the throat's pulse: opening, closing softly, shut; what's heard is how fast it changes)
    const g = phase < 0.42 ? 0.5 * Math.sin((Math.PI * phase) / 0.42) / 0.42 : phase < 0.66 ? -0.5 * Math.sin((Math.PI * (phase - 0.42)) / 0.24) / 0.24 : 0
    const w = rnd() * 2 - 1, x0 = g * amp * shim * 0.6 + w * air * (0.45 + 0.55 * (phase < 0.66 ? 1 : 0))
    const v1 = (1 - cB1 - cC1) * x0 + cB1 * a1 + cC1 * a2; a2 = a1; a1 = v1
    const v2 = (1 - cB2 - cC2) * v1 + cB2 * b1 + cC2 * b2; b2 = b1; b1 = v2
    const v3 = (1 - cB3 - cC3) * v2 + cB3 * c1 + cC3 * c2; c2 = c1; c1 = v3
    l1 += (v3 - l1) * far; l2 += (l1 - l2) * far2
    // (and nothing under a small speaker's bottom)
    m1 += (l2 - m1) * 0.075; m2 = l2 - m1
    out[i] = m2
    sum += m2 * m2
    if (i % 2048 === 2047) yield i / N
  }
  const loud = LEVEL / Math.sqrt(sum / N || 1)
  for (let i = 0; i < N; i++) out[i] *= loud
  return out
}
