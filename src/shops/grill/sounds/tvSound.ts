// The TV over the way in, heard while it's on, made on the spot with WebAudio (no recordings), its parts kept running as the wall fan's are
// (fanSound): the ballpark's crowd (soft noise in a band, swelling and settling), whoever's talking (a voice's buzz through its mouth's two resonances,
// a syllable at a time: no words) and the weather's tune, all through a small set's narrow speaker. What and how loud: game/world/tvSound.
import { replaces } from '@/scene/kit/hot'
import { sharedAudio } from '@/scene/interact/sfx'
import type { TvShow } from '@/game/world/doorTv'
import { TV_BEAT, tvLoud, tvMix, tvSyllable, tvTuneNote, type Syllable } from '@/game/world/tvSound'

let ac: AudioContext | null = null
function ctx() {
  if (ac?.state === 'running') return ac
  try { ac = sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
type Rig = { a: AudioContext; out: GainNode; pan: StereoPannerNode; crowd: GainNode; talk: GainNode; voice: GainNode; buzz: OscillatorNode; m1: BiquadFilterNode; m2: BiquadFilterNode; tune: GainNode; note: GainNode; bell: OscillatorNode; ends: AudioScheduledSourceNode[] }
let set: Rig | null = null
/** (what it was last put to, and the next syllable and the next note: which, and when) */
const now = { level: 0, pan: 0, show: null as TvShow | null, k: 0, at: 0, n: 0, beat: 0 }
const SYL: Syllable = { pitch: 0, f1: 0, f2: 0, len: 0, wait: 0 }

function build(a: AudioContext): Rig {
  const gain = (v: number) => { const g = a.createGain(); g.gain.value = v; return g }
  const band = (type: BiquadFilterType, f: number, q: number) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b }
  const osc = (type: OscillatorType, f: number) => { const o = a.createOscillator(); o.type = type; o.frequency.value = f; return o }
  const out = gain(0), pan = a.createStereoPanner(), box = band('highpass', 220, 0.7), cone = band('lowpass', 4200, 0.7)
  box.connect(cone).connect(out).connect(pan).connect(a.destination)
  // ---- the crowd: its two ends run into each other, no click as it loops
  const n = Math.floor(a.sampleRate * 3.1), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0), m = Math.floor(a.sampleRate * 0.1)
  let last = 0
  for (let i = 0; i < n; i++) { last = last * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = last }
  for (let i = 0; i < m; i++) d[n - m + i] = d[n - m + i] * (1 - i / m) + d[i] * (i / m)
  const loop = a.createBufferSource(), crowd = gain(0), swell = gain(0.8), slow = osc('sine', 0.13), deep = gain(0.2)
  loop.buffer = b
  loop.loop = true
  slow.connect(deep).connect(swell.gain)
  loop.connect(band('bandpass', 900, 0.6)).connect(swell).connect(crowd).connect(box)
  // ---- the voice
  const buzz = osc('sawtooth', 130), m1 = band('bandpass', 500, 5), m2 = band('bandpass', 1500, 7), high = gain(0.55), voice = gain(0), talk = gain(0)
  buzz.connect(m1).connect(voice)
  buzz.connect(m2).connect(high).connect(voice)
  voice.connect(talk).connect(box)
  // ---- the tune
  const bell = osc('triangle', 523), note = gain(0), tune = gain(0)
  bell.connect(note).connect(tune).connect(box)
  const ends = [loop, slow, buzz, bell]
  for (const e of ends) e.start()
  return { a, out, pan, crowd, talk, voice, buzz, m1, m2, tune, note, bell, ends }
}

/** the TV as it's heard, each frame: on or off, what's on it, how near (0..1) and to which side (-1..1). Set only as any of it changes, its talk and
 * its tune written a little ahead */
export function tvHeard(on: boolean, show: TvShow, near: number, pan: number) {
  const level = tvLoud(on, near)
  if (level === 0 && now.level === 0) return
  const a = ctx()
  if (!a) return
  if (set && set.a !== a) { set = null; now.show = null }
  if (!set) { set = build(a); now.at = now.beat = 0; now.level = -1 }
  const s = set, t = a.currentTime
  if (Math.abs(level - now.level) > 0.004 || (level === 0) !== (now.level === 0)) { now.level = level; s.out.gain.setTargetAtTime(level, t, level ? 0.12 : 0.03) }
  if (level === 0) return
  if (Math.abs(pan - now.pan) > 0.02) { now.pan = pan; s.pan.pan.setTargetAtTime(pan, t, 0.1) }
  const mix = tvMix(show)
  if (show !== now.show) {
    now.show = show
    s.crowd.gain.setTargetAtTime(0.5 * mix.crowd, t, 0.25)
    s.talk.gain.setTargetAtTime(1.5 * mix.voice, t, 0.1)
    s.tune.gain.setTargetAtTime(0.16 * mix.tune, t, 0.2)
  }
  // (behind (the page was hidden, or it was off): from now on, nothing caught up)
  if (now.at < t) now.at = t + 0.03
  while (now.at < t + 0.2) {
    const y = tvSyllable(now.k++, SYL), at = now.at
    s.buzz.frequency.setTargetAtTime(y.pitch, at, 0.025)
    s.m1.frequency.setTargetAtTime(y.f1, at, 0.02)
    s.m2.frequency.setTargetAtTime(y.f2, at, 0.02)
    s.voice.gain.setTargetAtTime(1, at, 0.018)
    s.voice.gain.setTargetAtTime(0, at + y.len, 0.025)
    now.at += y.wait
  }
  if (mix.tune === 0) return
  if (now.beat < t) now.beat = t + 0.03
  while (now.beat < t + 0.2) {
    const f = tvTuneNote(now.n++), at = now.beat
    if (f) { s.bell.frequency.setValueAtTime(f, at); s.note.gain.setTargetAtTime(1, at, 0.008); s.note.gain.setTargetAtTime(0, at + 0.04, 0.12) }
    now.beat += TV_BEAT
  }
}
function drop() {
  if (!set) return
  for (const e of set.ends) { try { e.stop() } catch { /* (already stopped) */ } }
  set.pan.disconnect()
  set = null
  now.level = 0
  now.show = null
}
/** (in development: how loud it is out of the set, measured: the probe's) */
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tvSound: { now, set: () => set } })
// (let go of when a hot update swaps this module for a new copy)
replaces(import.meta.hot, drop)
