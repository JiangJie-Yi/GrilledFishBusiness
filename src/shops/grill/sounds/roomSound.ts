// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What's heard of the room upstairs' own things (game/staff/dormThings), made on the spot with WebAudio as the rest of the shop's sounds
// are: each as it's clicked or used (many of them the shop's own: a cord, a door, a tap), and those that go on for as long as the thing does (the gas under the kettle and its whistle, the
// washing machine turning, the radio's three stations, the fan or the stove, what comes in at the open window). Nothing's running while nothing's on; all of it let go of as the room's gone
// down from.
import * as THREE from 'three'
import type { Deed, Rang, ThingId } from '@/game/staff/dormThings'
import type { Talker } from '@/game/world/murmur'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { fanPullSound } from './fanSound'
import { noiseBuffer } from './noiseBank'
import { noteFlick, tissuePull } from './paperSound'
import { bagRustle, bagThud, blindSound, clothFlap, coolerDoorSound, drainGurgle, hangShojiSound, latchSound, lightSwitchSound, plateClink, plipSound, remoteSound, slideDoorSound, tapRunning, tapTurnSound, tvSwitchSound,
  washSplash, washerBeep, washerChime, washerStart } from './restroomSound'
import { ringLights, torchOut } from './torchSound'
import { looped, roomEcho, talk } from './tvTalk'
import { tapPourSound } from './waterJugSound'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
function ping(a: AudioContext, t: number, hz: number, gain: number, decay: number, to: AudioNode, type: OscillatorType = 'sine') {
  const o = a.createOscillator(), g = a.createGain()
  o.type = type; o.frequency.value = hz
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  o.connect(g).connect(to)
  o.start(t); o.stop(t + decay + 0.02)
}
/** a way out for one short sound, as near and as far to one side as it's heard; null: nothing to be heard of it */
function outAt(at: THREE.Vector3, gain: number) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02) return null
  const g = a.createGain(), p = a.createStereoPanner()
  g.gain.value = gain * near; p.pan.value = pan
  g.connect(p).connect(a.destination)
  return { a, t: a.currentTime, g }
}
/** a burst of noise through a band */
function brush(at: THREE.Vector3, key: string, gain: number, seconds: number, hz: number, q: number, shape: (x: number) => number, smooth = 0.3) {
  const o = outAt(at, gain)
  if (!o) return
  const s = o.a.createBufferSource(), f = o.a.createBiquadFilter()
  s.buffer = noiseBuffer(o.a, seconds, shape, smooth, { key: `room-${key}`, ways: 3 })
  f.type = 'bandpass'; f.frequency.value = hz * (0.92 + 0.16 * Math.random()); f.Q.value = q
  s.connect(f).connect(o.g)
  s.start(o.t)
}

// ---------------------------------------------------------------- one at a time
/** the wall clock asked the time: its two soft strikes */
function chime(at: THREE.Vector3) {
  const o = outAt(at, 0.3)
  if (!o || !gate('room-clock', 500)) return
  for (const [k, hz] of [[0, 659.3], [0.62, 523.3]] as const) { ping(o.a, o.t + k, hz, 0.5, 1.9, o.g); ping(o.a, o.t + k, hz * 2.76, 0.1, 0.7, o.g); ping(o.a, o.t + k, hz * 5.4, 0.035, 0.25, o.g) }
}
/** the bath's panel: its key; full: a short tune of its own, six notes up and home again */
const FULL = [[0, 587.3], [0.2, 740], [0.4, 880], [0.72, 784], [0.92, 740], [1.12, 1174.7]] as const
function panelKey(at: THREE.Vector3) { const o = outAt(at, 0.13); if (o) ping(o.a, o.t, 1975.5, 0.4, 0.09, o.g) }
function filledTune(at: THREE.Vector3) {
  const o = outAt(at, 0.17)
  if (!o || !gate('room-bath-tune', 3000)) return
  for (const [k, hz] of FULL) { ping(o.a, o.t + k, hz, 0.42, k > 1 ? 0.9 : 0.34, o.g, 'triangle'); ping(o.a, o.t + k, hz * 2, 0.07, 0.2, o.g) }
}
/** the fridge left open: two short high pips */
function fridgePips(at: THREE.Vector3) { const o = outAt(at, 0.1); if (o) for (const k of [0, 0.22]) ping(o.a, o.t + k, 2489, 0.4, 0.1, o.g) }
/** a page or a card turned; something set right on a shelf; a spoon in a cup; coals stirred */
const pages = (at: THREE.Vector3) => brush(at, 'page', 0.2, 0.2, 3400, 0.7, (x) => Math.min(1, x * 9) * (1 - x) ** 1.4 * (0.6 + 0.4 * Math.sin(x * 40)))
function knockWood(at: THREE.Vector3, k = 1) { const o = outAt(at, 0.24 * k); if (o) { ping(o.a, o.t, 260, 0.6, 0.07, o.g, 'triangle'); ping(o.a, o.t + 0.004, 620, 0.2, 0.035, o.g) } }
function coals(at: THREE.Vector3) {
  brush(at, 'coal', 0.16, 0.5, 2100, 0.8, (x) => (Math.sin(x * 70) > 0.55 ? 1 : 0.12) * (1 - x))
  const o = outAt(at, 0.12)
  if (o) for (const k of [0.05, 0.17, 0.31]) ping(o.a, o.t + k, 1500 + 900 * Math.random(), 0.4, 0.09, o.g)
}

/** clicked: what's heard of it at once */
export function clickSound(id: ThingId, did: string, at: THREE.Vector3) {
  const near = heard(at).near
  switch (id) {
    case 'lamp': fanPullSound(near, true); return
    case 'window': if (did === 'paper') hangShojiSound(near, 0.5); else slideDoorSound(did === 'open', near * 0.8, 0.5); return
    case 'curtain': blindSound(did === 'drawn', near, 0.6); clothFlap(at, 0.4); return
    case 'closet': slideDoorSound(did === 'open', near * 0.8, 0.5); return
    case 'bed0': case 'bed1': case 'bed2': clothFlap(at, 0.5); return
    case 'kettle': if (did === 'lit') ringLights(at); else if (did === 'doused') torchOut(at); else knockWood(at, 0.6); return
    case 'snacks': bagRustle(at, 0.6); return
    case 'noodles': bagRustle(at, 0.35); return
    case 'fridge': coolerDoorSound(did === 'open', near * 0.8); return
    case 'pudding': plateClink(at); return
    case 'books': case 'calendar': pages(at); return
    case 'clock': chime(at); return
    case 'air': lightSwitchSound(did === 'on'); return
    case 'hibachi': coals(at); return
    case 'washer':
      if (did === 'start') washerStart(at)
      else if (did === 'running') washerBeep(at)
      else if (did === 'open' || did === 'shut') latchSound(at)
      else washerChime(at)
      return
    case 'tub': panelKey(at); if (did.startsWith('salts')) washSplash(at); if (did === 'stop') drainGurgle(near * 0.4, 0.8); return
    case 'plant': plipSound(near, true); return
    case 'duty': knockWood(at); return
    case 'bin': bagRustle(at, 0.8); return
    case 'vacuum': knockWood(at, 0.8); return
    case 'radio': if (did === 'off') tvSwitchSound(false); else stationHiss(at); return
    case 'ledger': noteFlick(); pages(at); return
    case 'desk': lightSwitchSound(did === 'on'); return
    case 'sink': tapTurnSound(did !== 'off', near); return
    case 'own0': case 'own1': case 'own2': knockWood(at, 0.7)
  }
}
/** between two stations */
function stationHiss(at: THREE.Vector3) { remoteSound(); brush(at, 'tune', 0.12, 0.35, 1900, 0.6, (x) => Math.min(1, x * 12) * (1 - x) ** 1.2, 0.05) }

/** done by one of those living there, or come about by itself (`at`: where) */
export function deedSound(what: Deed | Rang, at: THREE.Vector3) {
  const near = heard(at).near
  switch (what) {
    case 'on': case 'low': fanPullSound(near, true); return
    case 'shut': slideDoorSound(false, near * 0.8, 0.5); return
    case 'opened': slideDoorSound(true, near * 0.8, 0.5); return
    case 'mopped': clothFlap(at, 0.35); return
    case 'boil': ringLights(at); return
    case 'off': torchOut(at); return
    case 'poured': tapPourSound(at, 'cold', 1.1); return
    case 'snack': bagRustle(at, 0.4); return
    case 'refill': bagRustle(at, 1); return
    case 'door': coolerDoorSound(true, near * 0.8); return
    case 'doorTo': coolerDoorSound(false, near * 0.8); return
    case 'pudding': plateClink(at); return
    case 'cup': bagRustle(at, 0.4); return
    case 'watered': plipSound(near, true); return
    case 'tied': bagRustle(at, 1); bagThud(at); return
    case 'radio': stationHiss(at); return
    case 'rinsed': plateClink(at); return
    case 'tapOff': tapTurnSound(false, near); return
    case 'unload': case 'gathered': clothFlap(at, 0.5); return
    // (its door to, its timer set for the morning)
    case 'loaded': latchSound(at); washerBeep(at); return
    case 'run': panelKey(at); return
    case 'seen': case 'own': pages(at); return
    case 'warmed': coals(at); return
    case 'swept': case 'tossed': return
    case 'boils': tissuePull(); return
    case 'washed': washerChime(at); return
    case 'filled': filledTune(at); return
    case 'splash': washSplash(at); return
    case 'beep': fridgePips(at); return
    case 'spins': return
  }
}

// ---------------------------------------------------------------- for as long as it goes on
type Voice = { vol: GainNode; srcs: AudioScheduledSourceNode[]; nodes: AudioNode[]; level: number; idle: number; frame?: (t: number, k: number) => void }
const VOICES = new Map<string, Voice>()
type Made = { srcs: AudioScheduledSourceNode[]; nodes?: AudioNode[]; frame?: (t: number, k: number) => void }
/** one that goes on at `level` (0: quiet; quiet for a while, let go of), made by `make` the first time it's heard; `k`: how it's going just now */
function going(key: string, level: number, make: (a: AudioContext, to: GainNode) => Made, k = 1, ease = 0.18) {
  let v = VOICES.get(key)
  const a = ctx()
  if (!a || (!v && level <= 0.002)) return
  if (!v) {
    const vol = a.createGain()
    vol.gain.value = 0
    vol.connect(a.destination)
    const m = make(a, vol)
    v = { vol, srcs: m.srcs, nodes: [vol, ...(m.nodes ?? [])], level: 0, idle: 0, frame: m.frame }
    VOICES.set(key, v)
  }
  if (Math.abs(v.level - level) > 0.004 || (level === 0 && v.level !== 0)) { v.level = level; v.vol.gain.setTargetAtTime(level, a.currentTime, ease) }
  v.idle = level > 0 ? 0 : v.idle + 1
  if (level > 0) v.frame?.(a.currentTime, k)
  else if (v.idle > 240) let_(key, v)
}
function let_(key: string, v: Voice) {
  VOICES.delete(key)
  const t = v.vol.context.currentTime
  v.vol.gain.setTargetAtTime(0, t, 0.05)
  const last = v.srcs[0]
  if (last) last.onended = () => { for (const n of [...v.nodes, ...v.srcs]) n.disconnect() }
  for (const s of v.srcs) s.stop(t + 0.3)
}
/** noise going round, its two ends run into each other */
const ROUND = new Map<string, AudioBuffer>()
function round(a: AudioContext, key: string, seconds: number, smooth: number) {
  let b = ROUND.get(key)
  if (!b || b.sampleRate !== a.sampleRate) {
    const n = Math.floor(a.sampleRate * seconds), m = Math.floor(a.sampleRate * 0.06), d = new Float32Array(n)
    let last = 0
    for (let i = 0; i < n; i++) { last = last * smooth + (Math.random() * 2 - 1) * (1 - smooth); d[i] = last }
    for (let i = 0; i < m; i++) d[n - m + i] = d[n - m + i] * (1 - i / m) + d[i] * (i / m)
    b = a.createBuffer(1, n, a.sampleRate)
    b.copyToChannel(d, 0)
    ROUND.set(key, b)
  }
  const s = a.createBufferSource()
  s.buffer = b; s.loop = true
  s.start(0, Math.random() * seconds)
  return s
}
const band = (a: AudioContext, type: BiquadFilterType, hz: number, q = 0.7) => { const f = a.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; return f }
const amp = (a: AudioContext, v: number) => { const g = a.createGain(); g.gain.value = v; return g }
const tone = (a: AudioContext, type: OscillatorType, hz: number) => { const o = a.createOscillator(); o.type = type; o.frequency.value = hz; o.start(); return o }

/** the gas: a small steady hiss, the water over it murmuring as it warms (`k`: how hot) */
const gas = (a: AudioContext, to: GainNode): Made => {
  const n = round(a, 'air', 2.3, 0.2), f = band(a, 'bandpass', 2600, 0.5), g = amp(a, 0.5), w = round(a, 'deep', 3, 0.93), wg = amp(a, 0)
  n.connect(f).connect(g).connect(to); w.connect(wg).connect(to)
  return { srcs: [n, w], nodes: [f, g, wg], frame: (t, k) => wg.gain.setTargetAtTime(Math.max(0, k - 0.45) * 7, t, 0.4) }
}
/** on the boil: a little whistle in its spout, not quite steady, over the bubbling (`k`: how long it's been, up to 1) */
const whistle = (a: AudioContext, to: GainNode): Made => {
  const o = tone(a, 'sine', 1980), p = tone(a, 'sine', 2966), pg = amp(a, 0.28), wob = tone(a, 'sine', 5.6), wg = amp(a, 22), n = round(a, 'air', 2.3, 0.2), f = band(a, 'bandpass', 3100, 1.4), ng = amp(a, 0.9)
  wob.connect(wg); wg.connect(o.frequency); wg.connect(p.frequency)
  o.connect(to); p.connect(pg).connect(to); n.connect(f).connect(ng).connect(to)
  return { srcs: [o, p, wob, n], nodes: [pg, wg, f, ng], frame: (t, k) => { o.frequency.setTargetAtTime(1700 + 330 * k, t, 0.5); p.frequency.setTargetAtTime(2550 + 500 * k, t, 0.5) } }
}
/** the washing machine: its motor, the water in it going over and over (`k`: 1 as it spins it dry) */
const machine = (a: AudioContext, to: GainNode): Made => {
  const hum = tone(a, 'triangle', 52), hg = amp(a, 0.5), n = round(a, 'deep', 3, 0.93), nf = band(a, 'lowpass', 620), ng = amp(a, 2.2), turn = tone(a, 'sine', 0.46), tg = amp(a, 1.5)
  turn.connect(tg).connect(ng.gain)
  hum.connect(hg).connect(to); n.connect(nf).connect(ng).connect(to)
  return { srcs: [hum, n, turn], nodes: [hg, nf, ng, tg], frame: (t, k) => { hum.frequency.setTargetAtTime(52 + 96 * k, t, 1.2); hg.gain.setTargetAtTime(0.5 + 0.3 * k, t, 0.6); turn.frequency.setTargetAtTime(0.46 + 5 * k, t, 0.8) } }
}
/** the fan's air, beaten by its blades; the stove's low breath */
const breeze = (a: AudioContext, to: GainNode): Made => {
  const n = round(a, 'air', 2.3, 0.2), f = band(a, 'bandpass', 430, 0.6), g = amp(a, 1), beat = tone(a, 'sine', 11), bg = amp(a, 0.28), hum = tone(a, 'sine', 99), hg = amp(a, 0.1)
  beat.connect(bg).connect(g.gain)
  n.connect(f).connect(g).connect(to); hum.connect(hg).connect(to)
  return { srcs: [n, beat, hum], nodes: [f, g, bg, hg] }
}
const stove = (a: AudioContext, to: GainNode): Made => {
  const n = round(a, 'deep', 3, 0.93), f = band(a, 'lowpass', 340), g = amp(a, 3), slow = tone(a, 'sine', 0.23), sg = amp(a, 0.8)
  slow.connect(sg).connect(g.gain)
  n.connect(f).connect(g).connect(to)
  return { srcs: [n, slow], nodes: [f, g, sg] }
}

/** the radio on the safe: a small wooden box's sound, nothing low in it nor high, the room's own echo under it */
function cabinet(a: AudioContext, to: GainNode) {
  const lo = band(a, 'highpass', 260, 0.7), hi = band(a, 'lowpass', 2700, 0.6), body = band(a, 'peaking', 820, 1.1), echo = roomEcho(a), wet = amp(a, 0.22)
  body.gain.value = 5
  lo.connect(hi).connect(body).connect(to); body.connect(echo).connect(wet).connect(to)
  return { into: lo as AudioNode, nodes: [lo, hi, body, echo, wet] as AudioNode[] }
}
/** its first station's tune, the shop's own: a slow night piece in three, five notes to its scale; [the beat, the note from the A under middle C, how long it's held (beats)], over the chords' low notes */
const TUNE: readonly (readonly [number, number, number])[] = [
  [0, 12, 2], [2, 10, 1], [3, 7, 3], [6, 5, 1], [7, 7, 1], [8, 10, 1], [9, 7, 3], [12, 12, 2], [14, 15, 1], [15, 17, 2], [17, 15, 1], [18, 12, 4], [24, 17, 2], [26, 15, 1], [27, 12, 2], [29, 10, 1],
  [30, 7, 2], [32, 10, 1], [33, 12, 3], [36, 10, 1], [37, 7, 1], [38, 5, 1], [39, 3, 3], [42, 0, 1], [43, 3, 1], [44, 5, 1], [45, 0, 3],
]
const UNDER: readonly (readonly [number, number, number])[] = [[0, -12, 7], [6, -9, 3], [12, -12, 7], [18, -5, 7], [24, -9, 7], [30, -5, 2], [36, -7, 5], [42, -12, 7]]
const TUNE_BEATS = 48, BEAT_S = 0.74
const night = (a: AudioContext, to: GainNode): Made => {
  const box = cabinet(a, to), hiss = round(a, 'air', 2.3, 0.2), hf = band(a, 'highpass', 1800), hg = amp(a, 0.02), hz = (n: number) => 220 * 2 ** (n / 12)
  hiss.connect(hf).connect(hg).connect(box.into)
  let from = a.currentTime + 0.3, k = 0, u = 0
  /** (a plucked string: struck, a bright edge gone at once, dying away) */
  const pluck = (t: number, n: number, long: number, v: number) => {
    const o = a.createOscillator(), e = a.createOscillator(), g = a.createGain(), eg = a.createGain(), d = 0.7 + long * BEAT_S * 0.8
    o.type = 'triangle'; o.frequency.value = hz(n); e.type = 'sine'; e.frequency.value = hz(n) * 3.01
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    eg.gain.setValueAtTime(0.0001, t); eg.gain.exponentialRampToValueAtTime(v * 0.3, t + 0.005); eg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    o.connect(g).connect(box.into); e.connect(eg).connect(box.into)
    o.start(t); e.start(t); o.stop(t + d + 0.03); e.stop(t + 0.22)
  }
  return {
    srcs: [hiss], nodes: [hf, hg, ...box.nodes],
    // (written a little ahead of the clock; left off for a while, taken up again from its top)
    frame(t) {
      if (from + TUNE[k][0] * BEAT_S < t - 0.5) { from = t + 0.2; k = u = 0 }
      while (from + UNDER[u][0] * BEAT_S < t + 0.4) { const [at, n, long] = UNDER[u]; for (const [i, up] of [0, 7, 12].entries()) pluck(from + at * BEAT_S + i * 0.05, n + up, long, 0.13); if (++u === UNDER.length) { u = 0; break } }
      while (from + TUNE[k][0] * BEAT_S < t + 0.4) { const [at, n, long] = TUNE[k]; pluck(from + at * BEAT_S, n, long, 0.34); if (++k === TUNE.length) { k = 0; u = 0; from += TUNE_BEATS * BEAT_S; break } }
    },
  }
}
/** its other two: somebody talking (worked out a little at a time: heard a second or two after it's turned to), over a soft chord, or over a crowd that swells */
const speaking = (who: Talker, chord: readonly number[], crowd: number) => (a: AudioContext, to: GainNode): Made => {
  const box = cabinet(a, to), voice = amp(a, 0.9), srcs: AudioScheduledSourceNode[] = [], nodes: AudioNode[] = [voice, ...box.nodes]
  voice.connect(box.into)
  const hiss = round(a, 'air', 2.3, 0.2), hf = band(a, crowd ? 'bandpass' : 'highpass', crowd ? 620 : 1800, 0.5), hg = amp(a, crowd || 0.02)
  hiss.connect(hf).connect(hg).connect(box.into)
  srcs.push(hiss); nodes.push(hf, hg)
  const pads = amp(a, 0.05)
  pads.connect(box.into); nodes.push(pads)
  for (const hz of chord) { const o = tone(a, 'triangle', hz); o.connect(pads); srcs.push(o) }
  let line: AudioBufferSourceNode | null = null, cheer = a.currentTime + 6
  return {
    srcs, nodes,
    frame(t) {
      if (!line) { const b = talk(a, who); if (b) { line = looped(a, b, 1, Math.random() * b.duration); line.connect(voice); srcs.push(line) } }
      if (crowd && t > cheer) { cheer = t + 7 + 12 * Math.random(); hg.gain.setTargetAtTime(crowd * 2.4, t, 0.35); hg.gain.setTargetAtTime(crowd, t + 1.8, 0.9) }
    },
  }
}
const STATIONS = [night, speaking({ hz: 205, syllable: 0.18, phrase: [6, 12], rest: [0.4, 0.8], seed: 22 }, [262, 330, 392], 0), speaking({ hz: 134, syllable: 0.175, phrase: [8, 15], rest: [0.4, 1.1], seed: 23 }, [], 0.3)]

/** in at the open window: the town a long way off; insects of a warm night, cicadas of a hot day, sparrows else by day. `k`: which (0 none, 1 a warm night, 2 a hot day, 3 a day) */
const outdoors = (a: AudioContext, to: GainNode): Made => {
  const n = round(a, 'deep', 3, 0.93), f = band(a, 'lowpass', 420), g = amp(a, 2.6), slow = tone(a, 'sine', 0.07), sg = amp(a, 0.9), life = amp(a, 1)
  slow.connect(sg).connect(g.gain)
  n.connect(f).connect(g).connect(to); life.connect(to)
  let next = a.currentTime + 1
  return {
    srcs: [n, slow], nodes: [f, g, sg, life],
    frame(t, k) {
      if (!k || t < next) return
      if (k === 1) {
        // (a bell cricket: a clear high trill, two or three to a call)
        next = t + 1.6 + 2.6 * Math.random()
        const hz = 4050 + 260 * Math.random(), calls = 2 + Math.floor(Math.random() * 2)
        for (let c = 0; c < calls; c++) for (let i = 0; i < 9; i++) ping(a, t + c * 0.46 + i * 0.036, hz, 0.055 * Math.sin(((i + 0.5) / 9) * Math.PI), 0.034, life)
      } else if (k === 2) {
        next = t + 4 + 5 * Math.random()
        const s = a.createBufferSource(), b = band(a, 'bandpass', 4600, 4), e = amp(a, 0), trill = a.createOscillator(), tg = amp(a, 0.05), d = 2.6 + 1.6 * Math.random()
        s.buffer = ROUND.get('air')!; s.loop = true
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.12, t + d * 0.6); e.gain.linearRampToValueAtTime(0, t + d)
        trill.type = 'square'; trill.frequency.value = 31; trill.connect(tg).connect(e.gain)
        s.connect(b).connect(e).connect(life)
        s.onended = () => { for (const x of [s, b, e, trill, tg]) x.disconnect() }
        s.start(t); trill.start(t); s.stop(t + d + 0.05); trill.stop(t + d + 0.05)
      } else {
        next = t + 3 + 7 * Math.random()
        for (let c = 0, m = 2 + Math.floor(Math.random() * 3), hz = 3300 + 900 * Math.random(); c < m; c++) {
          const o = a.createOscillator(), e = a.createGain(), at = t + c * (0.13 + 0.05 * Math.random())
          o.frequency.setValueAtTime(hz * 1.25, at); o.frequency.exponentialRampToValueAtTime(hz * 0.86, at + 0.07)
          e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(0.05, at + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, at + 0.085)
          o.connect(e).connect(life); o.start(at); o.stop(at + 0.1)
        }
      }
    },
  }
}

/** how the room's things are going just now, for what's heard of them: each as near as it is to the view (0..1), 0 not going */
export type RoomHeard = {
  gas: number; heat: number; boils: number; washer: number; dry: number; fan: number; stove: number; tap: number; bath: number
  /** the radio's station (0 off), how near it is */
  station: number; radio: number
  /** in at the window or the balcony's door, and what's to be heard out there (outdoors' `k`) */
  out: number; what: number
}
/** each frame */
export function roomHeard(h: Readonly<RoomHeard>) {
  going('gas', h.gas * 0.03, gas, h.heat)
  going('whistle', h.boils * 0.034, whistle, Math.min(1, h.boils > 0 ? h.heat : 0), 0.7)
  going('washer', h.washer * 0.075, machine, h.dry)
  going('fan', h.fan * 0.1, breeze)
  going('stove', h.stove * 0.05, stove)
  going('out', h.out * 0.1, outdoors, h.what, 0.35)
  tapRunning('dorm-sink', h.tap * 0.55); tapRunning('dorm-bath', h.bath * 0.4)
  for (let k = 0; k < STATIONS.length; k++) going(`radio${k + 1}`, h.station === k + 1 ? h.radio * RADIO[k] : 0, STATIONS[k])
}
/** how loud each of the stations is */
const RADIO = [0.42, 0.24, 0.26]
/** the room gone down from: all of it let go of */
export function hushRoom() {
  tapRunning('dorm-sink', 0); tapRunning('dorm-bath', 0)
  for (const [k, v] of [...VOICES]) let_(k, v)
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __roomVoices: () => [...VOICES].map(([k, v]) => [k, +v.level.toFixed(3)]) })
