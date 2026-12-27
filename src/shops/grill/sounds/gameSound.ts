// (item 1960) The console upstairs heard low across the room while there's a game on it: each game's own little tune, a square voice over a round bass and a tick, worked out once and
// looped (written for the shop, as the games are); over it what happens in the match (game/staff/dormGame): the count, a blow landed or stopped, a leap, a skewer picked up, how it ended.
import type { GameId } from '@/data/dormGames'
import { OPENING, type Match } from '@/game/staff/dormGame'
import { sharedAudio } from '@/scene/interact/sfx'

let ac: AudioContext | null = null
function ctx() {
  if (!ac) { try { ac = sharedAudio() } catch { ac = null } }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
/** a tune: its pace (an eighth note, s), the note its numbers go from (Hz), its bars of eight in the order they're played: half tones over that note, `.` the last one held on, `-` a rest;
 * under each bar where its bass is */
type Tune = { step: number; root: number; bars: readonly (readonly [string, number])[] }
const TUNES: Record<GameId, Tune> = {
  // (quick and bright: off they go)
  race: { step: 0.142, root: 440, bars: [['0 4 7 9 7 4 7 .', 0], ['9 12 9 7 4 7 4 2', 5], ['0 4 7 9 12 . 9 7', 0], ['9 7 4 2 0 . - -', 7], ['0 4 7 9 7 4 7 .', 0], ['9 12 14 12 9 7 9 .', 5], ['16 14 12 9 7 9 7 4', 7], ['2 4 2 -1 0 . - -', 0]] },
  // (a stage at night: low, tight, on the half tones)
  fight: { step: 0.158, root: 293.7, bars: [['0 0 5 0 7 5 1 0', 0], ['10 . 7 5 7 . . .', 0], ['12 12 10 7 5 7 5 1', 5], ['0 . 1 . 0 . - -', 0], ['0 0 5 0 7 5 1 0', 0], ['13 . 12 10 12 . . .', 1], ['10 7 5 7 5 1 5 1', 5], ['0 0 - 0 0 . - -', 0]] },
  // (a festival's drums and flute, off through the shop)
  coop: { step: 0.176, root: 392, bars: [['7 . 9 7 5 . 2 .', 0], ['5 . 7 5 2 . 0 .', 5], ['7 . 9 12 9 . 7 .', 0], ['5 7 5 2 0 . - -', 7], ['12 . 9 12 14 . 12 .', 5], ['9 12 9 7 5 . 7 .', 5], ['9 . 7 5 2 5 7 5', 7], ['2 . 5 2 0 . - -', 0]] },
}
const RATE = 22050
const up = (hz: number, half: number) => hz * 2 ** (half / 12)
const made = new Map<GameId, AudioBuffer>()
/** a game's tune worked out, the once */
function tuneOf(a: BaseAudioContext, game: GameId): AudioBuffer {
  const had = made.get(game)
  if (had) return had
  const { step, root, bars } = TUNES[game], n = Math.round(step * RATE), all = n * 8 * bars.length, buf = a.createBuffer(1, all, RATE), d = buf.getChannelData(0)
  bars.forEach(([lead, bass], b) => {
    const notes = lead.split(' ')
    let ph = 0
    for (let k = 0; k < 8; k++) {
      if (notes[k] === '-' || notes[k] === '.') continue
      let long = 1
      while (k + long < 8 && notes[k + long] === '.') long++
      const hz = up(root, +notes[k]), at = (b * 8 + k) * n, len = Math.round(n * long * 0.9)
      for (let i = 0; i < len; i++) {
        ph += hz / RATE
        const x = ph % 1, e = Math.min(1, i / 60, (len - i) / 200) * (0.55 + 0.45 * Math.exp(-i / (0.09 * RATE)))
        // (a narrow pulse, its corners taken off)
        d[at + i] += 0.2 * e * (x < 0.25 ? 1 : -0.34) * Math.min(1, x * 24, Math.abs(x - 0.25) * 24 + 0.2)
      }
    }
    let bp = 0
    for (let k = 0; k < 8; k++) {
      const hz = up(root / 4, bass + (k % 4 === 2 ? 7 : k % 4 === 3 ? 12 : 0)), at = (b * 8 + k) * n, len = Math.round(n * 0.8)
      if (k % 2 === 0 || game === 'race') for (let i = 0; i < len; i++) { bp += hz / RATE; const x = bp % 1; d[at + i] += 0.3 * (x < 0.5 ? 4 * x - 1 : 3 - 4 * x) * Math.min(1, i / 50, (len - i) / 300) }
      // (the tick, louder on the off beat)
      const hit = k % 2 ? 0.09 : 0.045, tl = Math.round(0.028 * RATE)
      for (let i = 0; i < tl; i++) d[at + i] += hit * (Math.random() * 2 - 1) * (1 - i / tl) ** 2
    }
  })
  made.set(game, buf)
  return buf
}
/** how loud it comes out across the room, by the television's own (restroomSound's TV_SOUND) */
const LOUD = 0.13

export type Blip = 'count' | 'go' | 'hit' | 'block' | 'leap' | 'pick' | 'win' | 'lose'
type Made = { a: BaseAudioContext; to: GainNode; vol: GainNode; tune: GainNode; src: AudioBufferSourceNode | null; all: AudioNode[] }
export function gameSound(at?: BaseAudioContext) {
  let m: Made | null = null, cur: GameId | null = null
  const make = (): Made | null => {
    const a = at ?? ctx()
    if (!a) return null
    // (out of the set's own small speaker, dulled by the room)
    const to = a.createGain(), low = a.createBiquadFilter(), high = a.createBiquadFilter(), vol = a.createGain(), tune = a.createGain()
    low.type = 'lowpass'; low.frequency.value = 1900; low.Q.value = 0.4
    high.type = 'highpass'; high.frequency.value = 130
    vol.gain.value = LOUD; tune.gain.value = 0
    tune.connect(to); to.connect(low).connect(high).connect(vol).connect(a.destination)
    return { a, to, vol, tune, src: null, all: [to, low, high, vol, tune] }
  }
  const beep = (d: Made, when: number, hz: number, to: number, len: number, loud: number, type: OscillatorType = 'square') => {
    const o = d.a.createOscillator(), g = d.a.createGain(), t = d.a.currentTime + when
    o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + len)
    o.connect(g).connect(d.to); o.start(t); o.stop(t + len + 0.02)
    o.onended = () => g.disconnect()
  }
  return {
    get game() { return m ? cur : null },
    /** to a game's tune, or quiet (null) */
    play(game: GameId | null) {
      if (game === null && !m) { cur = null; return }
      const d = (m ??= make())
      if (!d) return
      const t = d.a.currentTime, old = d.src
      d.src = null; cur = game
      if (old) { d.tune.gain.setTargetAtTime(0, t, 0.03); old.onended = () => old.disconnect(); old.stop(t + 0.12) }
      if (!game) return
      const s = d.a.createBufferSource()
      s.buffer = tuneOf(d.a, game); s.loop = true
      s.connect(d.tune)
      d.tune.gain.cancelScheduledValues(t); d.tune.gain.setValueAtTime(0, t); d.tune.gain.setTargetAtTime(0.5, t + 0.14, 0.05)
      s.start(t + 0.14)
      d.src = s
    },
    blip(k: Blip) {
      const d = m
      if (!d) return
      if (k === 'count') beep(d, 0, 660, 660, 0.12, 0.4)
      else if (k === 'go') beep(d, 0, 990, 990, 0.42, 0.45)
      else if (k === 'hit') { beep(d, 0, 310, 70, 0.16, 0.7); beep(d, 0, 1700, 240, 0.05, 0.4, 'sawtooth') }
      else if (k === 'block') beep(d, 0, 1240, 900, 0.07, 0.3)
      else if (k === 'leap') beep(d, 0, 300, 720, 0.13, 0.32)
      else if (k === 'pick') { beep(d, 0, 988, 988, 0.06, 0.28); beep(d, 0.06, 1319, 1319, 0.13, 0.28) }
      else if (k === 'win') [523, 659, 784, 1047].forEach((hz, i) => beep(d, i * 0.12, hz, hz, i === 3 ? 0.6 : 0.13, 0.42))
      else [440, 349, 262].forEach((hz, i) => beep(d, i * 0.2, hz, hz * 0.97, i === 2 ? 0.6 : 0.2, 0.36, 'triangle'))
    },
    stop() {
      const d = m
      m = null; cur = null
      if (!d) return
      const t = d.a.currentTime
      d.vol.gain.setTargetAtTime(0, t, 0.04); d.src?.stop(t + 0.3)
      window.setTimeout(() => { for (const n of d.all) n.disconnect() }, 500)
    },
  }
}
/** what's to be heard of a match as it goes on from one frame to the next: kept from the last one */
export type Heard = { seed: number; n: number; blow: number; up: [boolean, boolean]; picked: number; boss: number; end: boolean }
export const heardNone = (): Heard => ({ seed: -1, n: -1, blow: -1, up: [false, false], picked: 0, boss: 1, end: false })
export function heardOf(m: Match, h: Heard, say: (k: Blip) => void) {
  if (h.seed !== m.seed) Object.assign(h, heardNone(), { seed: m.seed, n: m.phase === 'title' ? -1 : 4, end: m.phase === 'result', picked: m.picked, boss: m.boss, blow: m.phase === 'play' ? Math.floor(m.k * 1e4) : -1 })
  if (m.phase === 'title') {
    // (three, two, one, off)
    const left = OPENING - m.t, n = left > 1.9 ? 0 : left > 0.55 ? 4 - Math.ceil((left - 0.55) / 0.45) : 4
    if (n > h.n && n > 0) say(n === 4 ? 'go' : 'count')
    h.n = Math.max(h.n, n)
    return
  }
  if (m.phase === 'result') { if (!h.end) say(m.won === -1 ? 'lose' : 'win'); h.end = true; return }
  if (m.game === 'fight') { const on = m.blow.u > 0.42 ? 1 : 0; if (on && !h.blow) say(m.blow.lands ? 'hit' : 'block'); h.blow = on }
  if (m.game === 'coop') {
    for (const i of [0, 1] as const) { const u = m.leap[i] > 0.05; if (u && !h.up[i] && m.bossOn < 1) say('leap'); h.up[i] = u }
    if (m.picked > h.picked) say('pick')
    if (m.boss < h.boss - 0.01) say('hit')
    h.picked = m.picked; h.boss = m.boss
  }
}
