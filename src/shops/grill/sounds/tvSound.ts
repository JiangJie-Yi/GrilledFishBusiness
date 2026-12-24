// The TV over the way in, heard while it's on, made on the spot with WebAudio (no recordings), its parts kept running as the wall fan's are (fanSound): the ballpark's
// crowd, up as something's hit on the screen, the bat, the mitt, the claps; the murmur of whoever's talking (tvTalk); the weather's tune; all of it as a small set
// sounds from across a room, nothing sharp left, the room's echo under it. What and how loud: game/world/tvSound.
import { replaces } from '@/scene/kit/hot'
import { sharedAudio } from '@/scene/interact/sfx'
import { getBgmOff } from '@/ui/kit/bgmStore'
import { AT_PLATE, PITCH_S, pitchOf, type TvShow } from '@/game/world/doorTv'
import { TALK_RATE } from '@/game/world/murmur'
import { CHEER, cheers, CROWD_REST, pitchSound, TALKERS, talker, TV_BEAT, tvLoud, tvMix, tvTuneNote, WALLA, type Voice } from '@/game/world/tvSound'
import { looped, roomEcho, talk } from './tvTalk'

let ac: AudioContext | null = null
function ctx() {
  if (ac?.state === 'running') return ac
  try { ac = sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
type Shot = 'cheer' | 'bat' | 'mitt'
type Rig = { a: BaseAudioContext; out: GainNode; pan: StereoPannerNode; box: AudioNode; crowd: GainNode; walla: GainNode; talk: GainNode; lines: Record<Voice, { on: GainNode; from: AudioBufferSourceNode | null }>
  tune: GainNode; note: GainNode; bells: AudioParam[]; shots: Record<Shot, AudioBuffer>; ends: AudioScheduledSourceNode[] }
/** where it's got to: what it was last put to, the tune's next note (which, and when), the pitch cheered and the one heard at the plate */
const fresh = () => ({ level: 0, pan: 0, show: null as TvShow | null, music: false, n: 0, beat: 0, cheer: -1, plate: -1 })
type Now = ReturnType<typeof fresh>
let set: Rig | null = null
let now: Now = fresh()
const VOICES: readonly Voice[] = ['man', 'woman']

/** `s` long, each sample `f` of its time */
function made(a: BaseAudioContext, s: number, f: (t: number, white: number) => number) {
  const b = a.createBuffer(1, Math.floor(a.sampleRate * s), a.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = f(i / a.sampleRate, Math.random() * 2 - 1)
  return b
}
function build(a: BaseAudioContext): Rig {
  const gain = (v: number) => { const g = a.createGain(); g.gain.value = v; return g }
  const band = (type: BiquadFilterType, f: number, q: number) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b }
  const out = gain(0), pan = a.createStereoPanner(), box = band('highpass', 130, 0.5), cone = band('lowpass', 2300, 0.4)
  box.connect(cone).connect(out).connect(pan).connect(a.destination)
  cone.connect(roomEcho(a)).connect(gain(0.35)).connect(out)
  // ---- the crowd: soft noise, falling off as it goes up, long enough not to be heard coming round; its two ends run into each other; and people talking in it (WALLA,
  // once there's their talk)
  const n = Math.floor(TALK_RATE * 7.3), b = a.createBuffer(1, n, TALK_RATE), d = b.getChannelData(0), m = Math.floor(TALK_RATE * 0.4)
  let p = 0, q = 0
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * 0.92 + w * 0.16; q = q * 0.6 + w * 0.12; d[i] = (p + q) * 0.7 }
  for (let i = 0; i < m; i++) { const k = i / m; d[n - m + i] = d[n - m + i] * Math.sqrt(1 - k) + d[i] * Math.sqrt(k) }
  const loop = a.createBufferSource(), crowd = gain(0), swell = gain(0.8), slow = a.createOscillator(), deep = gain(0.2), walla = gain(0.5)
  loop.buffer = b; loop.loop = true; loop.loopStart = 0.4
  slow.frequency.value = 0.09
  slow.connect(deep).connect(swell.gain)
  loop.connect(band('lowpass', 1100, 0.3)).connect(swell).connect(crowd).connect(box)
  walla.connect(swell)
  // ---- whoever's talking: a line each, begun once their talk's worked out
  const talk = gain(0), lines = { man: { on: gain(0), from: null }, woman: { on: gain(0), from: null } }
  for (const v of VOICES) lines[v].on.connect(talk)
  talk.connect(box)
  // ---- the tune: a soft bell, its note and the one an octave over it
  const bell = a.createOscillator(), over = a.createOscillator(), little = gain(0.16), note = gain(0), tune = gain(0)
  bell.connect(note); over.connect(little).connect(note)
  note.connect(tune).connect(box)
  // ---- the claps of a stand full of people (each clap a hundred hands, not quite together), the drum under them; the bat; the mitt
  const beat = PITCH_S / CHEER.length, at = [...CHEER].flatMap((c, i) => (c === 'x' ? [i * beat] : []))
  let lp = 0
  const shots = {
    cheer: made(a, PITCH_S, (t, w) => {
      lp += (w - lp) * 0.22
      let v = 0
      for (const x of at) { const u = t - x; if (u >= 0 && u < 0.32) v += lp * Math.min(1, u / 0.016) * Math.exp(-u / 0.045) + 0.3 * Math.sin(2 * Math.PI * (150 * u - 60 * u * u)) * Math.min(1, u / 0.008) * Math.exp(-u / 0.07) }
      return v
    }),
    bat: made(a, 0.3, (t, w) => Math.min(1, t / 0.002) * (Math.sin(2 * Math.PI * 560 * t) * Math.exp(-t / 0.03) + 0.5 * Math.sin(2 * Math.PI * 1130 * t) * Math.exp(-t / 0.016) + 0.12 * w * Math.exp(-t / 0.006))),
    mitt: made(a, 0.2, (t, w) => Math.min(1, t / 0.004) * (Math.sin(2 * Math.PI * (210 * t - 300 * t * t)) * Math.exp(-t / 0.035) + 0.3 * w * Math.exp(-t / 0.014))),
  }
  const ends: AudioScheduledSourceNode[] = [loop, slow, bell, over]
  for (const e of ends) e.start()
  return { a, out, pan, box, crowd, walla, talk, lines, tune, note, bells: [bell.frequency, over.frequency], shots, ends }
}
/** the two voices' lines begun, a little of their talk worked out each time it's asked (`whole`: all of it now); with both, the crowd's own */
function speak(s: Rig, whole = false) {
  for (const v of VOICES) {
    const l = s.lines[v]
    if (l.from) continue
    const b = talk(s.a, TALKERS[v], whole)
    if (!b) return
    l.from = looped(s.a, b, 1, whole ? 0 : Math.random() * b.duration)
    l.from.connect(l.on)
    s.ends.push(l.from)
    if (v === 'woman') for (const [who, rate, from] of WALLA) { const x = looped(s.a, talk(s.a, TALKERS[who])!, rate, from); x.connect(s.walla); s.ends.push(x) }
  }
}
function shot(s: Rig, which: Shot, at: number, k: number) {
  const src = s.a.createBufferSource(), g = s.a.createGain()
  src.buffer = s.shots[which]
  g.gain.value = k
  src.connect(g).connect(s.box)
  src.onended = () => g.disconnect()
  src.start(at)
}
/** the parts as loud as the programme has them, its tune written a little ahead of `c` (the context's clock); `t`: the picture's own time, `ball`: a pitch on it
 * (doorTv's atBat); `music`: the shop's own playing */
function run(s: Rig, w: Now, c: number, show: TvShow, t: number, ball: boolean, music: boolean) {
  const mix = tvMix(show, music), who = s.lines[talker(show)]
  if (show !== w.show || music !== w.music) {
    w.show = show
    w.music = music
    s.crowd.gain.setTargetAtTime(1.35 * mix.crowd * CROWD_REST, c, 0.4)
    s.talk.gain.setTargetAtTime(1.05 * mix.talk, c, 0.2)
    for (const v of VOICES) s.lines[v].on.gain.setTargetAtTime(s.lines[v] === who ? 1 : 0, c, 0.15)
    s.tune.gain.setTargetAtTime(0.17 * mix.tune, c, 0.3)
  }
  if (ball) {
    const n = Math.floor(t / PITCH_S), u = t - n * PITCH_S
    if (w.cheer !== n) { w.cheer = n; if (u < 0.3 && cheers(n)) shot(s, 'cheer', c, 0.42) }
    if (w.plate !== n && u >= AT_PLATE) {
      w.plate = n
      const p = pitchSound(pitchOf(n))
      // (come in on halfway through: not heard late)
      if (u < AT_PLATE + 0.3) {
        if (p.bat) shot(s, 'bat', c, 0.4 * p.bat)
        if (p.mitt) shot(s, 'mitt', c, 0.3 * p.mitt)
        if (p.up) {
          const rest = 1.35 * mix.crowd * CROWD_REST
          s.crowd.gain.setTargetAtTime(rest + (1.35 * mix.crowd - rest) * p.up, c + 0.08, 0.22)
          s.crowd.gain.setTargetAtTime(rest, c + 1.2 + 1.2 * p.up, 0.9)
          // (whoever's telling it a little higher, quicker and louder with it)
          if (p.up > 0.5) {
            who.from?.playbackRate.setTargetAtTime(1.08, c + 0.25, 0.15); who.from?.playbackRate.setTargetAtTime(1, c + 3, 0.5)
            who.on.gain.setTargetAtTime(1.35, c + 0.25, 0.15); who.on.gain.setTargetAtTime(1, c + 3, 0.5)
          }
        }
      }
    }
  }
  if (mix.tune === 0) return
  // (behind (the page was hidden, or it was off): from now on, nothing caught up)
  if (w.beat < c) w.beat = c + 0.03
  while (w.beat < c + 0.2) {
    const f = tvTuneNote(w.n++), at = w.beat
    if (f) {
      s.bells[0].setValueAtTime(f, at); s.bells[1].setValueAtTime(f * 2, at)
      s.note.gain.setTargetAtTime(1, at, 0.012); s.note.gain.setTargetAtTime(0, at + 0.06, 0.2)
    }
    w.beat += TV_BEAT
  }
}

/** the TV as it's heard, each frame: on or off, muted, what's on it, how near (0..1) and to which side (-1..1), its picture's time and whether a pitch is on it. Set
 * only as any of it changes */
export function tvHeard(on: boolean, muted: boolean, show: TvShow, near: number, pan: number, t: number, ball: boolean) {
  const level = tvLoud(on, near, muted)
  if (level === 0 && now.level === 0) return
  const a = ctx()
  if (!a) return
  if (set && set.a !== a) { set = null; now = fresh() }
  if (!set) { set = build(a); now = fresh(); now.level = -1 }
  const s = set, c = a.currentTime
  if (Math.abs(level - now.level) > 0.004 || (level === 0) !== (now.level === 0)) { now.level = level; s.out.gain.setTargetAtTime(level, c, level ? 0.15 : 0.04) }
  if (level === 0) return
  if (Math.abs(pan - now.pan) > 0.02) { now.pan = pan; s.pan.pan.setTargetAtTime(pan, c, 0.1) }
  speak(s)
  run(s, now, c, show, t, ball, !getBgmOff())
}
function drop() {
  if (!set) return
  for (const e of set.ends) { try { e.stop() } catch { /* (already stopped) */ } }
  set.pan.disconnect()
  set = null
  now = fresh()
}
/** (in development: how it's set, and `s` seconds of a programme rendered at once, right by the set, to measure: the probe's) */
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tvSound: { now: () => now, set: () => set,
  async render(show: TvShow, s: number, music = true, rate = 48000) {
    const a = new OfflineAudioContext(1, Math.floor(s * rate), rate), r = build(a), w = fresh()
    r.out.gain.value = tvLoud(true, 1)
    speak(r, true)
    for (let x = 0; x < s; x += 1 / 60) run(r, w, x, show, x, show === 'baseball', music)
    return (await a.startRendering()).getChannelData(0)
  } } })
// (let go of when a hot update swaps this module for a new copy)
replaces(import.meta.hot, drop)
